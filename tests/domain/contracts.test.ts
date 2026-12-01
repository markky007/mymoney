import { expect, it } from "vitest";
import {
  validateNote,
  validateTransaction,
} from "../../src/lib/domain/contracts";

it("keeps saving as expense with category, and income without category", () => {
  const base = { occurredOn: "2026-11-30", amountSatang: 1, note: "" };
  expect(
    validateTransaction({
      ...base,
      type: "expense",
      incomeKind: null,
      categoryId: "saving-category",
    }).type,
  ).toBe("expense");
  expect(
    validateTransaction({
      ...base,
      amountSatang: 0,
      type: "income",
      incomeKind: "salary",
      categoryId: null,
    }).amountSatang,
  ).toBe(0);
  expect(() =>
    validateTransaction({
      ...base,
      type: "income",
      incomeKind: "extra",
      categoryId: "bad",
    }),
  ).toThrow();
  expect(() =>
    validateTransaction({
      ...base,
      amountSatang: 0,
      type: "expense",
      incomeKind: null,
      categoryId: "a",
    }),
  ).toThrow();
  expect(() =>
    validateTransaction({
      ...base,
      amountSatang: 0,
      type: "income",
      incomeKind: "extra",
      categoryId: null,
    }),
  ).toThrow();
});

it("counts Unicode code points in notes", () => {
  expect(validateNote("😀".repeat(500))).toHaveLength(1000);
  expect(() => validateNote("ก".repeat(501))).toThrow();
});
