import { parseMonth, previousMonth } from "./calendar";
import { sumSafe } from "./totals";
export interface HistoryMonth {
  month: string;
  initialized: boolean;
  incomeSatang: number | null;
  expenseSatang: number | null;
  savingSatang: number | null;
  valueSatang: number | null;
  budgetSatang: number | null;
  actualSatang: number | null;
  remainingSatang?: number | null;
  remainingRate?: number | null;
  futureRecurringSatang: number;
  savingsRate: number | null;
  mom: number | null;
  growth: number | null;
  adjustedGrowth: number | null;
}
export interface History {
  months: HistoryMonth[];
  categoryId: string | null;
}
export const HISTORY_START = "2026-12";

export function historyMonths(end: string, year?: string): string[] {
  parseMonth(end);
  end = end < HISTORY_START ? HISTORY_START : end;
  if (year !== undefined) {
    if (!/^[1-9]\d{3}$/.test(year)) throw new TypeError("ปีไม่ถูกต้อง");
    year = year < "2026" ? "2026" : year;
    return Array.from(
      { length: 12 },
      (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`,
    ).filter((month) => month >= HISTORY_START);
  }
  const months = [end];
  for (let i = 1; i < 12; i++) months.unshift(previousMonth(months[0]));
  return months.filter((month) => month >= HISTORY_START);
}
export function change(
  current: number | null,
  baseline: number | null,
  contribution = 0,
): number | null {
  return current === null || baseline === null || baseline === 0
    ? null
    : (current - baseline - contribution) / baseline;
}
export function historyMetrics(rows: HistoryMonth[]): HistoryMonth[] {
  return rows.slice(1).map((row, i) => ({
    ...row,
    remainingSatang:
      row.budgetSatang === null || row.actualSatang === null
        ? null
        : row.budgetSatang - row.actualSatang,
    remainingRate:
      !row.budgetSatang || row.actualSatang === null
        ? null
        : (row.budgetSatang - row.actualSatang) / row.budgetSatang,
    savingsRate:
      row.savingSatang === null || !row.incomeSatang
        ? null
        : row.savingSatang / row.incomeSatang,
    mom: change(row.expenseSatang, rows[i].expenseSatang),
    growth: change(row.valueSatang, rows[i].valueSatang),
    adjustedGrowth:
      row.savingSatang === null
        ? null
        : change(row.valueSatang, rows[i].valueSatang, row.savingSatang),
  }));
}
export function totalKnown(values: (number | null)[]): number | null {
  return values.every((v) => v === null)
    ? null
    : sumSafe(values.filter((v): v is number => v !== null));
}
