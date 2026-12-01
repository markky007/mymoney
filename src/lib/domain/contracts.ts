import type { CalendarDate, Month } from "./calendar";
import { parseDate } from "./calendar";
import { assertSatang } from "./money";

export type CategoryKind = "expense" | "saving";
export type IncomeKind = "salary" | "extra";
export type TransactionInput = {
  occurredOn: CalendarDate;
  amountSatang: number;
  note: string;
} & (
  | { type: "income"; incomeKind: IncomeKind; categoryId: null }
  | { type: "expense"; incomeKind: null; categoryId: string }
);

export type ApiErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "VALIDATION"
  | "CONFLICT"
  | "NOT_FOUND"
  | "INTERNAL";
export type ApiResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: {
        code: ApiErrorCode;
        message: string;
        fields?: Record<string, string>;
      };
    };
export type LoadState<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: T };
export type MonthState =
  | { month: Month; initialized: false; salarySatang: null }
  | { month: Month; initialized: true; salarySatang: number };
export interface FilteredTotals {
  incomeSatang: number;
  expenseSatang: number;
  savingSatang: number;
}

export function validateNote(value: string): string {
  if ([...value].length > 500) throw new RangeError("โน้ตไม่เกิน 500 ตัวอักษร");
  return value;
}

export function validateTransaction(value: unknown): TransactionInput {
  if (!value || typeof value !== "object")
    throw new TypeError("รายการไม่ถูกต้อง");
  const input = value as Record<string, unknown>;
  if (
    typeof input.occurredOn !== "string" ||
    typeof input.amountSatang !== "number" ||
    typeof input.note !== "string"
  )
    throw new TypeError("ข้อมูลรายการไม่ครบ");
  const base = {
    occurredOn: parseDate(input.occurredOn),
    note: validateNote(input.note),
    amountSatang: assertSatang(
      input.amountSatang,
      input.type === "income" && input.incomeKind === "salary",
    ),
  };
  if (
    input.type === "income" &&
    input.categoryId === null &&
    (input.incomeKind === "salary" || input.incomeKind === "extra")
  ) {
    return {
      ...base,
      type: "income",
      incomeKind: input.incomeKind,
      categoryId: null,
    };
  }
  if (
    input.type === "expense" &&
    input.incomeKind === null &&
    typeof input.categoryId === "string" &&
    input.categoryId.length > 0
  ) {
    return {
      ...base,
      type: "expense",
      incomeKind: null,
      categoryId: input.categoryId,
    };
  }
  throw new TypeError("ประเภทและหมวดไม่สอดคล้องกัน");
}
