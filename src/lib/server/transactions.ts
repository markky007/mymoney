import type { D1Database } from "@cloudflare/workers-types";
import { monthOf, parseMonth } from "../domain/calendar";
import { assertSatang } from "../domain/money";
import { validateTransaction } from "../domain/contracts";
import { commitMutation, requestHash } from "./mutations";
import { conflict, notFound } from "./http";

import type { Entry } from "../domain/models";
export const entryQuery = `SELECT t.recurring_template_id AS recurringTemplateId,t.id,t.type,t.income_kind AS incomeKind,t.category_id AS categoryId,c.name AS categoryName,
 c.kind,c.archived_at AS archivedAt,t.occurred_on AS occurredOn,t.month,t.amount_satang AS amountSatang,t.note
 FROM transactions t LEFT JOIN categories c ON c.id=t.category_id`;
import { entryTotals } from "../domain/totals";
export async function listEntries(db: D1Database, params: URLSearchParams) {
  const month = parseMonth(params.get("month") ?? "");
  const type = params.get("type"),
    kind = params.get("kind"),
    categoryId = params.get("categoryId");
  if (
    (type && type !== "expense" && type !== "income") ||
    (kind && kind !== "expense" && kind !== "saving") ||
    (type === "income" && (kind || categoryId))
  )
    throw new TypeError("ตัวกรองไม่สอดคล้องกัน");
  if (categoryId) {
    const category = await db
      .prepare("SELECT kind FROM categories WHERE id=?")
      .bind(categoryId)
      .first<{ kind: string }>();
    if (!category || (kind && category.kind !== kind))
      throw new TypeError("หมวดไม่ตรงกับตัวกรอง");
  }
  const filters = ["t.month=?"],
    values = [month as string];
  if (type) {
    filters.push("t.type=?");
    values.push(type);
  }
  if (kind) {
    filters.push("c.kind=?");
    values.push(kind);
  }
  if (categoryId) {
    filters.push("t.category_id=?");
    values.push(categoryId);
  }
  const entries = (
    await db
      .prepare(
        `${entryQuery} WHERE ${filters.join(" AND ")} ORDER BY t.occurred_on DESC,t.id DESC`,
      )
      .bind(...values)
      .all<Entry>()
  ).results;
  const any = await db
    .prepare(
      "SELECT 1 AS found FROM transactions WHERE month=? AND income_kind IS NOT 'salary' LIMIT 1",
    )
    .bind(month)
    .first();
  return { entries, totals: entryTotals(entries), hasMonthlyEntries: !!any };
}
export async function saveEntry(
  db: D1Database,
  key: string,
  id: string,
  raw: unknown,
  editing = false,
) {
  const input = validateTransaction(raw);
  if (input.incomeKind === "salary")
    throw new TypeError("แก้เงินเดือนผ่านส่วนรายได้ของเดือน");
  const month = monthOf(input.occurredOn);
  const operation = `transaction.${editing ? "update" : "create"}:${id}`;
  const hash = await requestHash(JSON.stringify(input));
  if (
    await db
      .prepare("SELECT key FROM mutation_receipts WHERE key=?")
      .bind(key)
      .first()
  )
    return commitMutation(db, {
      key,
      operation,
      requestHash: hash,
      response: {},
      statements: [],
    });
  const old = editing
    ? await db.prepare(`${entryQuery} WHERE t.id=?`).bind(id).first<Entry>()
    : null;
  if (editing && !old) throw notFound();
  if (old?.incomeKind === "salary")
    throw new TypeError("แก้เงินเดือนผ่านส่วนรายได้ของเดือน");
  if (
    !(await db
      .prepare("SELECT month FROM months WHERE month=?")
      .bind(month)
      .first())
  )
    throw conflict("กรุณาเปิดเดือนปลายทางก่อนบันทึก");
  if (input.categoryId) {
    const category = await db
      .prepare("SELECT archived_at AS archivedAt FROM categories WHERE id=?")
      .bind(input.categoryId)
      .first<{ archivedAt: string | null }>();
    if (!category) throw notFound();
    if (category.archivedAt && old?.categoryId !== input.categoryId)
      throw conflict("เพิ่มหรือย้ายรายการเข้าหมวดที่เก็บถาวรไม่ได้");
  }
  const values = [
    input.type,
    input.incomeKind,
    input.categoryId,
    input.amountSatang,
    input.occurredOn,
    month,
    input.note,
  ];
  const statement = editing
    ? db
        .prepare(
          "UPDATE transactions SET type=?,income_kind=?,category_id=?,amount_satang=?,occurred_on=?,month=?,note=?,recurring_template_id=CASE WHEN month!=? OR ?='income' THEN NULL ELSE recurring_template_id END WHERE id=?",
        )
        .bind(...values, month, input.type, id)
    : db
        .prepare(
          "INSERT INTO transactions(type,income_kind,category_id,amount_satang,occurred_on,month,note,id) VALUES (?,?,?,?,?,?,?,?)",
        )
        .bind(...values, id);
  return commitMutation(db, {
    key,
    operation,
    requestHash: hash,
    response: { id, month, previousMonth: old?.month ?? null },
    statements: [statement],
  });
}
export async function deleteEntry(db: D1Database, key: string, id: string) {
  const mutation = {
    key,
    operation: `transaction.delete:${id}`,
    requestHash: await requestHash("{}"),
    response: { id },
  };
  if (
    await db
      .prepare("SELECT key FROM mutation_receipts WHERE key=?")
      .bind(key)
      .first()
  )
    return commitMutation(db, { ...mutation, statements: [] });
  const entry = await db
    .prepare("SELECT income_kind FROM transactions WHERE id=?")
    .bind(id)
    .first<{ income_kind: string | null }>();
  if (!entry) throw notFound();
  if (entry.income_kind === "salary")
    throw new TypeError("เงินเดือนต้องแก้เป็นศูนย์ผ่านส่วนรายได้ ไม่ลบรายการ");
  return commitMutation(db, {
    ...mutation,
    statements: [db.prepare("DELETE FROM transactions WHERE id=?").bind(id)],
  });
}
export async function saveSalary(
  db: D1Database,
  key: string,
  month: string,
  value: unknown,
) {
  parseMonth(month);
  if (typeof value !== "number") throw new TypeError("เงินเดือนไม่ถูกต้อง");
  const amountSatang = assertSatang(value);
  if (
    !(await db
      .prepare("SELECT month FROM months WHERE month=?")
      .bind(month)
      .first())
  )
    throw notFound();
  return commitMutation(db, {
    key,
    operation: `salary.update:${month}`,
    requestHash: await requestHash(JSON.stringify({ amountSatang })),
    response: { month, amountSatang },
    statements: [
      db
        .prepare(
          "UPDATE transactions SET amount_satang=? WHERE month=? AND income_kind='salary'",
        )
        .bind(amountSatang, month),
    ],
  });
}
