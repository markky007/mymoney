import type { D1Database } from "@cloudflare/workers-types";
import { assertSatang } from "../domain/money";
import { commitMutation, requestHash } from "./mutations";

import type { Settings } from "../domain/models";

export async function readSettings(db: D1Database): Promise<Settings> {
  const row = await db
    .prepare("SELECT value FROM settings WHERE key = 'default_salary_satang'")
    .first<{ value: string }>();
  return {
    defaultSalarySatang: assertSatang(row ? Number(row.value) : 0),
    currency: "THB",
    timezone: "Asia/Bangkok",
  };
}

export async function updateDefaultSalary(
  db: D1Database,
  key: string,
  amountSatang: number,
): Promise<Settings> {
  const defaultSalarySatang = assertSatang(amountSatang);
  const response: Settings = {
    defaultSalarySatang,
    currency: "THB",
    timezone: "Asia/Bangkok",
  };
  return commitMutation(db, {
    key,
    operation: "settings.update",
    requestHash: await requestHash(JSON.stringify({ defaultSalarySatang })),
    response,
    statements: [
      db
        .prepare(
          "INSERT INTO settings (key, value) VALUES ('default_salary_satang', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        )
        .bind(String(defaultSalarySatang)),
    ],
  });
}
