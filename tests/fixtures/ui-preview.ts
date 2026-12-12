import type { Category, Entry, Summary } from "../../src/lib/domain/models";
import type { History } from "../../src/lib/domain/history";

// Synthetic display fixtures are intercepted in the browser; no financial data is written.
export const month = "2026-11";
export const categories: Category[] = [
  ["อาหารและเครื่องดื่ม", "expense"], ["ที่พักและสาธารณูปโภค", "expense"],
  ["เดินทาง", "expense"], ["ช้อปปิ้งและพักผ่อน", "expense"],
  ["เงินสำรองฉุกเฉิน", "saving"], ["ลงทุนระยะยาว", "saving"],
].map(([name, kind], i) => ({ id: `demo-${i}`, name, kind: kind as Category["kind"], sortOrder: i, archivedAt: null, referenced: 1 }));
export const entries: Entry[] = categories.map((c, i) => ({
  id: `entry-${i}`, type: "expense", incomeKind: null, categoryId: c.id,
  categoryName: c.name, kind: c.kind, archivedAt: null, month,
  occurredOn: `2026-11-${String(20 - i).padStart(2, "0")}`,
  amountSatang: [125050, 1200000, 180000, 245000, 500000, 1000000][i],
  note: i === 0 ? "ข้อมูลสมมติสำหรับตรวจ UI · ค่าอาหารประจำสัปดาห์" : "",
}));
export const summary: Summary = {
  month, initialized: true, salarySatang: 5000000, incomeSatang: 5500000,
  extraSatang: 500000, expenseSatang: 2750000, savingSatang: 1500000,
  budgetSatang: 4800000, expenseBudgetSatang: 3300000,
  expenseRemainingSatang: 550000, unallocatedSatang: 200000,
  rows: categories.map((c, i) => {
    const budget = [800000, 1400000, 300000, 800000, 500000, 1000000][i];
    const actual = [650000, 1300000, 250000, 550000, 500000, 1000000][i];
    return { categoryId: c.id, name: c.name, kind: c.kind, archivedAt: null,
      budgetSatang: budget, actualSatang: actual, remainingSatang: budget - actual,
      percentage: actual / budget * 100 };
  }), recent: entries.slice(0, 3),
};
export const history: History = {
  categoryId: null,
  months: Array.from({length: 12}, (_, i) => ({
    // The product tracks history from 2026-12, so the twelve fixture months start there.
    month: `${2026 + Math.floor((11 + i) / 12)}-${String(((11 + i) % 12) + 1).padStart(2, "0")}`, initialized: true,
    incomeSatang: 5500000, expenseSatang: 2200000 + i * 50000,
    savingSatang: 1500000, valueSatang: i === 5 ? null : 15000000 + i * 1500000,
    budgetSatang: 4800000, actualSatang: 3700000 + i * 50000,
    remainingSatang: 1100000 - i * 50000, remainingRate: .2,
    futureRecurringSatang: 0, savingsRate: 1500000 / 5500000,
    mom: i === 0 ? null : .03, growth: i === 0 || i === 6 ? null : .06,
    adjustedGrowth: i === 0 || i === 6 ? null : .01,
  })),
};

