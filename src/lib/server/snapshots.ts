import type { D1Database } from "@cloudflare/workers-types";
import { parseMonth } from "../domain/calendar";
import { assertSatang } from "../domain/money";
import { validateNote } from "../domain/contracts";
import { commitMutation, requestHash } from "./mutations";
export async function readSnapshot(db: D1Database, value: string) {
  return db
    .prepare(
      "SELECT month,value_satang AS valueSatang,note FROM portfolio_snapshots WHERE month=?",
    )
    .bind(parseMonth(value))
    .first<{ month: string; valueSatang: number; note: string }>();
}
export async function saveSnapshot(
  db: D1Database,
  key: string,
  value: string,
  input: Record<string, unknown>,
) {
  const month = parseMonth(value);
  if (typeof input.valueSatang !== "number" || typeof input.note !== "string")
    throw new TypeError("ข้อมูลมูลค่าพอร์ตไม่ถูกต้อง");
  const response = {
    month,
    valueSatang: assertSatang(input.valueSatang),
    note: validateNote(input.note),
  };
  return commitMutation(db, {
    key,
    operation: `snapshot.save:${month}`,
    requestHash: await requestHash(JSON.stringify(response)),
    response,
    statements: [
      db
        .prepare(
          "INSERT INTO portfolio_snapshots(id,month,value_satang,note) VALUES (?,?,?,?) ON CONFLICT(month) DO UPDATE SET value_satang=excluded.value_satang,note=excluded.note",
        )
        .bind(`snapshot:${month}`, month, response.valueSatang, response.note),
    ],
  });
}
