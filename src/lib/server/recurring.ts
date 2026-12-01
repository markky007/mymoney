import type { D1Database } from "@cloudflare/workers-types";
import {
  bangkokToday,
  clampDay,
  monthOf,
  parseMonth,
} from "../domain/calendar";
import { assertSatang } from "../domain/money";
import { validateNote } from "../domain/contracts";
import { commitMutation, requestHash } from "./mutations";
import { conflict, notFound } from "./http";

export interface Template {
  id: string;
  category_id: string;
  amount_satang: number;
  day_of_month: number;
  note: string;
  active: number;
  effective_month?: string;
}
export function nextEffectiveMonth(today = bangkokToday()) {
  const month = monthOf(today),
    year = Number(month.slice(0, 4)),
    number = Number(month.slice(5));
  return parseMonth(
    number === 12
      ? `${year + 1}-01`
      : `${year}-${String(number + 1).padStart(2, "0")}`,
  );
}
export function occurrenceDate(month: string, day: number) {
  return clampDay(month, day);
}
export async function listTemplates(db: D1Database) {
  return (
    await db
      .prepare(
        `SELECT t.*, (SELECT MAX(effective_month) FROM recurring_versions v WHERE v.template_id=t.id) effective_month FROM recurring_templates t ORDER BY t.id`,
      )
      .all<Template>()
  ).results;
}
export async function saveTemplate(
  db: D1Database,
  key: string,
  id: string | null,
  input: Record<string, unknown>,
) {
  if (
    typeof input.categoryId !== "string" ||
    typeof input.amountSatang !== "number" ||
    typeof input.dayOfMonth !== "number" ||
    !Number.isInteger(input.dayOfMonth) ||
    input.dayOfMonth < 1 ||
    input.dayOfMonth > 31 ||
    typeof input.note !== "string" ||
    typeof input.active !== "boolean"
  )
    throw new TypeError("ข้อมูลรายการประจำไม่ถูกต้อง");
  const amount = assertSatang(input.amountSatang, false),
    note = validateNote(input.note);
  const operation = `template.save:${id ?? "new"}`,
    hash = await requestHash(
      JSON.stringify({
        categoryId: input.categoryId,
        amountSatang: amount,
        dayOfMonth: input.dayOfMonth,
        note,
        active: input.active,
      }),
    );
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
  if (
    id &&
    !(await db
      .prepare("SELECT id FROM recurring_templates WHERE id=?")
      .bind(id)
      .first())
  )
    throw notFound();
  const category = await db
    .prepare("SELECT archived_at FROM categories WHERE id=?")
    .bind(input.categoryId)
    .first<{ archived_at: string | null }>();
  if (!category || category.archived_at)
    throw conflict("เลือกหมวดที่ยังไม่เก็บถาวร");
  const templateId = id ?? `template:${key}`,
    effective = nextEffectiveMonth();
  return commitMutation(db, {
    key,
    operation,
    requestHash: hash,
    response: { id: templateId, effectiveMonth: effective },
    statements: [
      db
        .prepare(
          `INSERT INTO recurring_templates(id,category_id,amount_satang,day_of_month,note,active) VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET category_id=excluded.category_id,amount_satang=excluded.amount_satang,day_of_month=excluded.day_of_month,note=excluded.note,active=excluded.active`,
        )
        .bind(
          templateId,
          input.categoryId,
          amount,
          input.dayOfMonth,
          note,
          Number(input.active),
        ),
      db
        .prepare(
          `INSERT INTO recurring_versions(id,template_id,effective_month,category_id,amount_satang,day_of_month,note,active) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(template_id,effective_month) DO UPDATE SET category_id=excluded.category_id,amount_satang=excluded.amount_satang,day_of_month=excluded.day_of_month,note=excluded.note,active=excluded.active`,
        )
        .bind(
          `${templateId}:${effective}`,
          templateId,
          effective,
          input.categoryId,
          amount,
          input.dayOfMonth,
          note,
          Number(input.active),
        ),
    ],
  });
}
export async function generateRecurring(db: D1Database, value: string) {
  const month = parseMonth(value);
  const versions = (
    await db
      .prepare(
        `SELECT v.* FROM recurring_versions v JOIN categories c ON c.id=v.category_id WHERE c.archived_at IS NULL AND v.active=1 AND v.effective_month=(SELECT MAX(w.effective_month) FROM recurring_versions w WHERE w.template_id=v.template_id AND w.effective_month<=?)`,
      )
      .bind(month)
      .all<Template & { template_id: string }>()
  ).results;
  for (const version of versions) {
    const token = crypto.randomUUID(),
      id = `recurring:${version.template_id}:${month}`;
    await db.batch([
      db
        .prepare(
          `INSERT INTO recurring_occurrences(template_id,month,transaction_id,generation_token) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM categories WHERE id=? AND archived_at IS NULL) AND EXISTS(SELECT 1 FROM recurring_versions WHERE id=? AND active=1 AND category_id=? AND amount_satang=? AND day_of_month=? AND note=?) ON CONFLICT(template_id,month) DO NOTHING`,
        )
        .bind(
          version.template_id,
          month,
          id,
          token,
          version.category_id,
          version.id,
          version.category_id,
          version.amount_satang,
          version.day_of_month,
          version.note,
        ),
      db
        .prepare(
          `INSERT INTO transactions(id,type,category_id,amount_satang,occurred_on,month,note,recurring_template_id) SELECT ?,'expense',?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM recurring_occurrences WHERE template_id=? AND month=? AND generation_token=?)`,
        )
        .bind(
          id,
          version.category_id,
          version.amount_satang,
          occurrenceDate(month, version.day_of_month),
          month,
          version.note,
          version.template_id,
          version.template_id,
          month,
          token,
        ),
    ]);
  }
}
