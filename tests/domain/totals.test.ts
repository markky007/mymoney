import { describe, expect, it } from "vitest";
import { entryTotals, sumSafe } from "../../src/lib/domain/totals";
import type { Entry } from "../../src/lib/domain/models";
const entry = (
  type: Entry["type"],
  kind: Entry["kind"],
  amountSatang: number,
): Entry => ({
  id: "synthetic",
  type,
  kind,
  incomeKind: type === "income" ? "extra" : null,
  categoryId: kind ? "synthetic" : null,
  categoryName: null,
  archivedAt: null,
  occurredOn: "2026-12-01",
  month: "2026-12",
  amountSatang,
  note: "",
});
describe("separate income, expense and saving totals", () => {
  it("keeps savings out of expenses and income", () => {
    expect(
      entryTotals([
        entry("income", null, 5000),
        entry("expense", "expense", 123),
        entry("expense", "saving", 234),
      ]),
    ).toEqual({ incomeSatang: 5000, expenseSatang: 123, savingSatang: 234 });
  });
  it("handles successful empty collections and zero salary", () => {
    expect(entryTotals([])).toEqual({
      incomeSatang: 0,
      expenseSatang: 0,
      savingSatang: 0,
    });
    expect(entryTotals([entry("income", null, 0)]).incomeSatang).toBe(0);
  });
  it("allows aggregate totals above the per-input ceiling", () => {
    expect(sumSafe([9_999_999_999, 9_999_999_999])).toBe(19_999_999_998);
    expect(sumSafe([Number.MAX_SAFE_INTEGER, 1, -1])).toBe(
      Number.MAX_SAFE_INTEGER,
    );
    expect(() => sumSafe([Number.MAX_SAFE_INTEGER, 1])).toThrow(RangeError);
  });
});
