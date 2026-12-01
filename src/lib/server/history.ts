import type { D1Database } from "@cloudflare/workers-types";
import { bangkokToday, previousMonth } from "../domain/calendar";
import {
  historyMonths,
  HISTORY_START,
  historyMetrics,
  type HistoryMonth,
} from "../domain/history";
export async function historicalMetrics(
  db: D1Database,
  end: string,
  year?: string,
  categoryId?: string,
) {
  const months = historyMonths(end, year),
    first = months[0];
  const baseline = first === "1000-01" ? "0999-12" : previousMonth(first);
  if (
    categoryId &&
    !(await db
      .prepare("SELECT id FROM categories WHERE id=?")
      .bind(categoryId)
      .first())
  )
    throw new TypeError("ไม่พบหมวดนี้");
  const [markers, totals, snapshots, budgets, actuals] = await db.batch<
    Record<string, string | number>
  >([
    db
      .prepare("SELECT month FROM months WHERE month BETWEEN ? AND ?")
      .bind(baseline, months[months.length - 1]),
    db
      .prepare(
        `SELECT t.month,SUM(CASE WHEN t.type='income' THEN t.amount_satang ELSE 0 END) AS income,
      SUM(CASE WHEN c.kind='expense' THEN t.amount_satang ELSE 0 END) AS expense,
      SUM(CASE WHEN c.kind='saving' THEN t.amount_satang ELSE 0 END) AS saving,
      SUM(CASE WHEN t.recurring_template_id IS NOT NULL AND t.occurred_on>? THEN t.amount_satang ELSE 0 END) AS future
      FROM transactions t LEFT JOIN categories c ON c.id=t.category_id WHERE t.month BETWEEN ? AND ? GROUP BY t.month`,
      )
      .bind(bangkokToday(), baseline, months[months.length - 1]),
    db
      .prepare(
        "SELECT month,value_satang AS value FROM portfolio_snapshots WHERE month BETWEEN ? AND ?",
      )
      .bind(baseline, months[months.length - 1]),
    db
      .prepare(
        "SELECT month,SUM(amount_satang) AS value FROM budgets WHERE month BETWEEN ? AND ? AND (? IS NULL OR category_id=?) GROUP BY month",
      )
      .bind(baseline, months[months.length - 1], categoryId ?? null, categoryId ?? null),
    db
      .prepare(
        "SELECT month,SUM(amount_satang) AS value FROM transactions WHERE type='expense' AND month BETWEEN ? AND ? AND (? IS NULL OR category_id=?) GROUP BY month",
      )
      .bind(baseline, months[months.length - 1], categoryId ?? null, categoryId ?? null),
  ]);
  for (const result of [totals, snapshots, budgets, actuals])
    for (const row of result.results)
      for (const value of Object.values(row))
        if (typeof value === "number" && !Number.isSafeInteger(value))
          throw new RangeError("ยอดรวมเกินขอบเขตที่แสดงได้");
  const rows: HistoryMonth[] = [baseline, ...months].map((month) => {
    const initialized = month >= HISTORY_START && markers.results.some((r) => r.month === month),
      t = month >= HISTORY_START ? totals.results.find((r) => r.month === month) : undefined,
      s = month >= HISTORY_START ? snapshots.results.find((r) => r.month === month) : undefined;
    const amount = (key: string) =>
      initialized || t ? Number(t?.[key] ?? 0) : null;
    return {
      month,
      initialized,
      incomeSatang: amount("income"),
      expenseSatang: amount("expense"),
      savingSatang: amount("saving"),
      valueSatang: s ? Number(s.value) : null,
      budgetSatang: initialized
        ? Number(budgets.results.find((r) => r.month === month)?.value ?? 0)
        : null,
      actualSatang:
        initialized || t
          ? Number(actuals.results.find((r) => r.month === month)?.value ?? 0)
          : null,
      futureRecurringSatang: Number(t?.future ?? 0),
      savingsRate: null,
      mom: null,
      growth: null,
      adjustedGrowth: null,
    };
  });
  return { months: historyMetrics(rows), categoryId: categoryId ?? null };
}
