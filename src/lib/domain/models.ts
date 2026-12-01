export interface Category {
  id: string;
  name: string;
  kind: "expense" | "saving";
  sortOrder: number;
  archivedAt: string | null;
  referenced: number;
}
export interface Entry {
  id: string;
  type: "expense" | "income";
  incomeKind: "salary" | "extra" | null;
  categoryId: string | null;
  categoryName: string | null;
  kind: "expense" | "saving" | null;
  recurringTemplateId?: string | null;
  archivedAt: string | null;
  occurredOn: string;
  month: string;
  amountSatang: number;
  note: string;
}
export interface BudgetRow {
  categoryId: string;
  name: string;
  kind: "expense" | "saving";
  archivedAt: string | null;
  budgetSatang: number;
  actualSatang: number;
  remainingSatang: number;
  percentage: number | null;
}
export interface Settings {
  defaultSalarySatang: number;
  currency: "THB";
  timezone: "Asia/Bangkok";
}
export interface Summary {
  month: string;
  initialized: boolean;
  salarySatang: number | null;
  incomeSatang: number;
  expenseSatang: number;
  savingSatang: number;
  budgetSatang: number;
  expenseBudgetSatang: number;
  expenseRemainingSatang: number;
  extraSatang: number;
  unallocatedSatang: number | null;
  futureRecurringCount?: number;
  futureRecurringSatang?: number;
  rows: BudgetRow[];
  recent: Entry[];
}
export interface EntryList {
  entries: Entry[];
  totals: { incomeSatang: number; expenseSatang: number; savingSatang: number };
  hasMonthlyEntries: boolean;
}
