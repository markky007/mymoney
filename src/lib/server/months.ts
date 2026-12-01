import type { D1Database } from "@cloudflare/workers-types";
import { parseMonth, previousMonth } from "../domain/calendar";
import { commitMutation, requestHash } from "./mutations";

export async function prepareMonth(db: D1Database, key: string, value: string) {
  const month = parseMonth(value);
  const previous = month === "1000-01" ? "" : previousMonth(month);
  const response = { month, initialized: true };
  const mutation = {
    key,
    operation: `month.prepare:${month}`,
    requestHash: await requestHash(JSON.stringify({ month })),
    response,
  };
  const exists = () =>
    db.prepare("SELECT month FROM months WHERE month=?").bind(month).first();
  if (await exists())
    return commitMutation(db, { ...mutation, statements: [] });
  try {
    return await commitMutation(db, {
      ...mutation,
      statements: [
        db
          .prepare("INSERT INTO months(month,initialized_at) VALUES (?,?)")
          .bind(month, new Date().toISOString()),
        db
          .prepare(
            `INSERT INTO transactions(id,type,income_kind,amount_satang,occurred_on,month)
        VALUES (?,'income','salary',COALESCE((SELECT CAST(value AS INTEGER) FROM settings WHERE key='default_salary_satang'),0),?,?)`,
          )
          .bind(`salary:${month}`, `${month}-01`, month),
        db
          .prepare(
            `INSERT INTO budgets(id,month,category_id,amount_satang)
        SELECT ?||':'||c.id,?,c.id,COALESCE(b.amount_satang,0) FROM categories c
        LEFT JOIN budgets b ON b.category_id=c.id AND b.month=? WHERE c.archived_at IS NULL`,
          )
          .bind(month, month, previous),
      ],
    });
  } catch (error) {
    if (!(await exists())) throw error;
    // A concurrent initializer won; only record this caller's receipt, preserving all existing values.
    return commitMutation(db, { ...mutation, statements: [] });
  }
}
