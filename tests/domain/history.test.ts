import { describe, expect, it } from "vitest";
import {
  change,
  historyMetrics,
  historyMonths,
  totalKnown,
  type HistoryMonth,
} from "../../src/lib/domain/history";
const row = (
  month: string,
  expense: number | null,
  value: number | null,
  saving: number | null = 10,
  income: number | null = 100,
): HistoryMonth => ({
  month,
  initialized: expense !== null,
  expenseSatang: expense,
  valueSatang: value,
  savingSatang: saving,
  incomeSatang: income,
  budgetSatang: null,
  actualSatang: null,
  futureRecurringSatang: 0,
  mom: null,
  growth: null,
  adjustedGrowth: null,
  savingsRate: null,
});
describe("historical metrics", () => {
  it("uses calendar windows including year boundary", () => {
    expect(historyMonths("2026-12")).toEqual(["2026-12"]);
    expect(historyMonths("2026-02")).toEqual(["2026-12"]);
    expect(historyMonths("2026-12", "2024")).toEqual(["2026-12"]);
    expect(historyMonths("2027-02")).toEqual(["2026-12", "2027-01", "2027-02"]);
    expect(historyMonths("2027-12", "2027")).toHaveLength(12);
    expect(() => historyMonths("2026-02", "202")).toThrow();
  });
  it("calculates from immediate previous month and income including extras", () => {
    const result = historyMetrics([
      row("2025-12", 100, 1000),
      row("2026-01", 150, 1200, 50, 250),
    ]);
    expect(result[0]).toMatchObject({
      mom: 0.5,
      growth: 0.2,
      adjustedGrowth: 0.15,
      savingsRate: 0.2,
    });
  });
  it("preserves snapshot gaps and zero bases", () => {
    const rows = historyMetrics([
      row("2026-01", 0, 1000),
      row("2026-02", 20, null),
      row("2026-03", 0, 0),
      row("2026-04", null, 100),
    ]);
    expect(rows[0].mom).toBeNull();
    expect(rows.map((r) => r.growth)).toEqual([null, null, null]);
    expect(rows[1].mom).toBe(-1);
    expect(rows[2].mom).toBeNull();
    expect(change(0, 100)).toBe(-1);
    expect(change(null, 100)).toBeNull();
  });
  it("distinguishes unknown totals from explicit zero and refuses unsafe sums", () => {
    expect(totalKnown([null, null])).toBeNull();
    expect(totalKnown([null, 0])).toBe(0);
    expect(() => totalKnown([Number.MAX_SAFE_INTEGER, 1])).toThrow();
  });
  it("does not invent savings rate with zero or missing income", () => {
    expect(
      historyMetrics([row("2026-01", 0, 0), row("2026-02", 0, 0, 0, 0)])[0]
        .savingsRate,
    ).toBeNull();
  });
});
