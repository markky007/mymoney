import type { D1Database } from "@cloudflare/workers-types";
import { describe, expect, it } from "vitest";
import type { Entry } from "../../src/lib/domain/models";
import { monthlySummary } from "../../src/lib/server/summary";

function entry(overrides: Partial<Entry>): Entry {
  return {
    id: "entry", type: "expense", incomeKind: null, categoryId: null,
    categoryName: null, kind: null, archivedAt: null,
    occurredOn: "2026-12-01", month: "2026-12", amountSatang: 0, note: "",
    ...overrides,
  };
}

function database(entries: Entry[], initialized = true) {
  return {
    prepare: () => ({ bind: () => ({}) }),
    batch: async () => [
      { results: initialized ? [{ month: "2026-12" }] : [] },
      { results: [
        { categoryId: "expense", name: "ใช้จ่าย", kind: "expense", archivedAt: null, budgetSatang: 3_300_000 },
        { categoryId: "saving", name: "เก็บ", kind: "saving", archivedAt: null, budgetSatang: 1_500_000 },
      ] },
      { results: entries },
    ],
  } as unknown as D1Database;
}

describe("monthly remaining expense budget", () => {
  it.each([
    { expense: 0, saving: 0, remaining: 5_000_000 },
    { expense: 2_750_000, saving: 0, remaining: 2_250_000 },
    { expense: 2_750_000, saving: 1_200_000, remaining: 1_050_000 },
    { expense: 4_000_000, saving: 1_500_000, remaining: -500_000 },
  ])("subtracts recorded expenses $expense and savings $saving from salary", async ({ expense, saving, remaining }) => {
    const summary = await monthlySummary(database([
      entry({ type: "income", incomeKind: "salary", amountSatang: 5_000_000 }),
      entry({ type: "income", incomeKind: "extra", amountSatang: 500_000 }),
      entry({ categoryId: "expense", kind: "expense", amountSatang: expense }),
      entry({ categoryId: "saving", kind: "saving", amountSatang: saving }),
    ]), "2026-12");

    expect(summary.expenseRemainingSatang).toBe(remaining);
    expect(summary.expenseBudgetSatang).toBe(3_300_000);
    expect(summary.unallocatedSatang).toBe(200_000);
    expect(summary.rows.find((row) => row.kind === "saving")?.remainingSatang).toBe(1_500_000 - saving);
  });

  it("starts at zero for an uninitialized month", async () => {
    const summary = await monthlySummary(database([], false), "2026-12");
    expect(summary.salarySatang).toBeNull();
    expect(summary.expenseRemainingSatang).toBe(0);
  });
});
