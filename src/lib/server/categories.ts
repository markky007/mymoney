import type { D1Database } from "@cloudflare/workers-types";
import { commitMutation, requestHash } from "./mutations";
import { conflict, notFound } from "./http";

import type { Category } from "../domain/models";
export const categoryQuery = `SELECT c.id,c.name,c.kind,c.sort_order AS sortOrder,c.archived_at AS archivedAt,
 (EXISTS(SELECT 1 FROM budgets WHERE category_id=c.id) OR EXISTS(SELECT 1 FROM transactions WHERE category_id=c.id)
 OR EXISTS(SELECT 1 FROM recurring_templates WHERE category_id=c.id) OR EXISTS(SELECT 1 FROM recurring_versions WHERE category_id=c.id)) AS referenced FROM categories c`;
export async function listCategories(db: D1Database) {
  return (
    await db.prepare(`${categoryQuery} ORDER BY sort_order,id`).all<Category>()
  ).results;
}
function categoryInput(input: Record<string, unknown>) {
  if (
    typeof input.name !== "string" ||
    [...input.name.trim()].length < 1 ||
    [...input.name.trim()].length > 100
  )
    throw new TypeError("ชื่อหมวดต้องมี 1–100 ตัวอักษร");
  if (input.kind !== "expense" && input.kind !== "saving")
    throw new TypeError("ชนิดหมวดไม่ถูกต้อง");
  return { name: input.name.trim(), kind: input.kind };
}
export async function changeCategory(
  db: D1Database,
  key: string,
  action: string,
  id: string,
  input: Record<string, unknown>,
) {
  const payload: Partial<{ name: string; kind: string }> =
    action === "create" || action === "update" ? categoryInput(input) : {};
  // Check receipts before historical validation so a successful delete can be replayed.
  const operation = `category.${action}:${id}`;
  const hash = await requestHash(JSON.stringify(payload));
  const receipt = await db
    .prepare("SELECT key FROM mutation_receipts WHERE key=?")
    .bind(key)
    .first();
  if (receipt)
    return commitMutation(db, {
      key,
      operation,
      requestHash: hash,
      response: {},
      statements: [],
    });
  const row =
    action === "create"
      ? null
      : await db
          .prepare(`${categoryQuery} WHERE c.id=?`)
          .bind(id)
          .first<Category>();
  if (action !== "create" && !row) throw notFound();
  if (
    action === "update" &&
    row?.referenced &&
    "kind" in payload &&
    row.kind !== payload.kind
  )
    throw conflict("เปลี่ยนชนิดไม่ได้เพราะหมวดมีประวัติแล้ว ให้สร้างหมวดใหม่");
  if (action === "delete" && row?.referenced)
    throw conflict("ลบหมวดที่มีงบ รายการ หรือรายการประจำไม่ได้ ใช้เก็บถาวรแทน");
  const statements = [];
  if (action === "create")
    statements.push(
      db
        .prepare(
          "INSERT INTO categories(id,name,kind,sort_order) SELECT ?,?,?,COALESCE(MAX(sort_order),-1)+1 FROM categories",
        )
        .bind(id, payload.name, payload.kind),
    );
  if (action === "update")
    statements.push(
      db
        .prepare("UPDATE categories SET name=?,kind=? WHERE id=?")
        .bind(payload.name, payload.kind, id),
    );
  if (action === "archive")
    statements.push(
      db
        .prepare(
          "UPDATE categories SET archived_at=COALESCE(archived_at,?) WHERE id=?",
        )
        .bind(new Date().toISOString(), id),
      db
        .prepare("UPDATE recurring_templates SET active=0 WHERE category_id=?")
        .bind(id),
      db
        .prepare(
          "UPDATE recurring_versions SET active=0 WHERE template_id IN (SELECT id FROM recurring_templates WHERE category_id=?) OR category_id=?",
        )
        .bind(id, id),
    );
  if (action === "delete")
    statements.push(db.prepare("DELETE FROM categories WHERE id=?").bind(id));
  if (!statements.length) throw new TypeError("การแก้หมวดไม่ถูกต้อง");
  return commitMutation(db, {
    key,
    operation,
    requestHash: hash,
    response: { id },
    statements,
  });
}
export async function reorderCategories(
  db: D1Database,
  key: string,
  input: unknown,
) {
  if (
    !Array.isArray(input) ||
    input.some((id) => typeof id !== "string") ||
    new Set(input).size !== input.length
  )
    throw new TypeError("ลำดับหมวดไม่ถูกต้อง");
  const mutation = {
    key,
    operation: "categories.reorder",
    requestHash: await requestHash(JSON.stringify(input)),
    response: { ids: input },
  };
  if (
    await db
      .prepare("SELECT key FROM mutation_receipts WHERE key=?")
      .bind(key)
      .first()
  )
    return commitMutation(db, { ...mutation, statements: [] });
  const rows = await listCategories(db);
  if (
    rows.length !== input.length ||
    rows.some((row) => !input.includes(row.id))
  )
    throw conflict("รายการหมวดเปลี่ยนแล้ว กรุณาโหลดใหม่ก่อนเรียง");
  return commitMutation(db, {
    ...mutation,
    statements: input.map((id, index) =>
      db
        .prepare("UPDATE categories SET sort_order=? WHERE id=?")
        .bind(index, id),
    ),
  });
}
