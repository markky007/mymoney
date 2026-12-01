import type { D1Database } from "@cloudflare/workers-types";
import { bangkokToday, parseMonth } from "../domain/calendar";
import { assertSatang } from "../domain/money";
import { commitMutation, requestHash } from "./mutations";
import { conflict, notFound, objectInput } from "./http";
import { entryQuery } from "./transactions";
import { entryTotals, sumSafe } from "../domain/totals";

import type { BudgetRow, Entry } from "../domain/models";
export async function monthlySummary(db: D1Database, month: string) {
  parseMonth(month);
  const [marker, budgetResult, entryResult] = await db.batch([
    db.prepare("SELECT month FROM months WHERE month=?").bind(month),
    db
      .prepare(
        `SELECT c.id AS categoryId,c.name,c.kind,c.archived_at AS archivedAt,COALESCE(b.amount_satang,0) AS budgetSatang
      FROM categories c LEFT JOIN budgets b ON b.category_id=c.id AND b.month=?
      WHERE c.archived_at IS NULL OR b.id IS NOT NULL OR EXISTS(SELECT 1 FROM transactions WHERE category_id=c.id AND month=?)
      ORDER BY c.sort_order,c.id`,
      )
      .bind(month, month),
    db
      .prepare(
        `${entryQuery} WHERE t.month=? ORDER BY t.occurred_on DESC,t.id DESC`,
      )
      .bind(month),
  ]);
  const entries = entryResult.results as unknown as Entry[];
  const rows = (
    budgetResult.results as unknown as Omit<
      BudgetRow,
      "actualSatang" | "remainingSatang" | "percentage"
    >[]
  ).map((row) => {
    const actualSatang = sumSafe(
      entries
        .filter((t) => t.categoryId === row.categoryId)
        .map((t) => t.amountSatang),
    );
    return {
      ...row,
      actualSatang,
      remainingSatang: row.budgetSatang - actualSatang,
      percentage:
        row.budgetSatang === 0 ? null : (actualSatang / row.budgetSatang) * 100,
    };
  });
  const initialized = marker.results.length > 0;
  const salarySatang = initialized
    ? (entries.find((t) => t.incomeKind === "salary")?.amountSatang ?? 0)
    : null;
  const budgetSatang = sumSafe(rows.map((r) => r.budgetSatang));
  const expenseBudgetSatang = sumSafe(
    rows.filter((r) => r.kind === "expense").map((r) => r.budgetSatang),
  );
  const totals = entryTotals(entries);
  return {
    month,
    initialized,
    salarySatang,
    ...totals,
    budgetSatang,
    expenseBudgetSatang,
    expenseRemainingSatang: sumSafe([
      salarySatang ?? 0,
      -totals.expenseSatang,
      -totals.savingSatang,
    ]),
    extraSatang: sumSafe(
      entries
        .filter((t) => t.incomeKind === "extra")
        .map((t) => t.amountSatang),
    ),
    unallocatedSatang:
      salarySatang === null ? null : salarySatang - budgetSatang,
    futureRecurringCount: entries.filter(
      (t) => t.recurringTemplateId && t.occurredOn > bangkokToday(),
    ).length,
    futureRecurringSatang: sumSafe(
      entries
        .filter((t) => t.recurringTemplateId && t.occurredOn > bangkokToday())
        .map((t) => t.amountSatang),
    ),
    rows,
    recent: entries.filter((t) => t.incomeKind !== "salary").slice(0, 5),
  };
}
export async function saveBudgets(
  db: D1Database,
  key: string,
  month: string,
  raw: unknown,
) {
  parseMonth(month);
  if (!Array.isArray(raw) || raw.length > 1000)
    throw new TypeError("งบต้องเป็นรายการหมวดไม่เกิน 1,000 หมวด");
  const rows = raw
    .map((value) => {
      const row = objectInput(value);
      if (
        typeof row.categoryId !== "string" ||
        typeof row.amountSatang !== "number"
      )
        throw new TypeError("งบไม่ถูกต้อง");
      return {
        categoryId: row.categoryId,
        amountSatang: assertSatang(row.amountSatang),
      };
    })
    .sort((a, b) => a.categoryId.localeCompare(b.categoryId));
  if (new Set(rows.map((row) => row.categoryId)).size !== rows.length)
    throw new TypeError("หมวดงบซ้ำกัน");
  if (
    !(await db
      .prepare("SELECT month FROM months WHERE month=?")
      .bind(month)
      .first())
  )
    throw notFound();
  const mutation = {
    key,
    operation: `budget.save:${month}`,
    requestHash: await requestHash(JSON.stringify(rows)),
    response: { month },
  };
  if (
    await db
      .prepare("SELECT key FROM mutation_receipts WHERE key=?")
      .bind(key)
      .first()
  )
    return commitMutation(db, { ...mutation, statements: [] });
  const available = (await monthlySummary(db, month)).rows;
  if (
    rows.some(
      (row) => !available.some((item) => item.categoryId === row.categoryId),
    )
  )
    throw conflict("หมวดงบเปลี่ยนแล้ว กรุณาโหลดข้อมูลใหม่");
  return commitMutation(db, {
    ...mutation,
    statements: rows.map((row) =>
      db
        .prepare(
          `INSERT INTO budgets(id,month,category_id,amount_satang) VALUES (?,?,?,?)
    ON CONFLICT(month,category_id) DO UPDATE SET amount_satang=excluded.amount_satang`,
        )
        .bind(
          `${month}:${row.categoryId}`,
          month,
          row.categoryId,
          row.amountSatang,
        ),
    ),
  });
}
