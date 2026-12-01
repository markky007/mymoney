// Synthetic fixture from task.md §12; never loaded by application startup.
export const referenceMonth = {
  salarySatang: 5_000_000,
  extraSatang: 500_000,
  expenseBudgetSatang: 3_300_000,
  savingBudgetSatang: 1_500_000,
  expenseSatang: 2_750_000,
  savingSatang: 1_500_000,
  previousExpenseSatang: 3_000_000,
  previousPortfolioSatang: 30_000_000,
  portfolioSatang: 31_800_000,
};
export const unequalSavingMonth = {
  ...referenceMonth,
  savingSatang: 1_200_000,
};
