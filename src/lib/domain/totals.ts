import type { Entry } from "./models";
export function sumSafe(values: number[]) {
  const sum = values.reduce((total, value) => total + BigInt(value), 0n);
  if (
    sum > BigInt(Number.MAX_SAFE_INTEGER) ||
    sum < BigInt(Number.MIN_SAFE_INTEGER)
  )
    throw new RangeError("ยอดรวมเกินขอบเขตที่แสดงได้");
  return Number(sum);
}
export function entryTotals(entries: Entry[]) {
  return {
    incomeSatang: sumSafe(
      entries.filter((t) => t.type === "income").map((t) => t.amountSatang),
    ),
    expenseSatang: sumSafe(
      entries.filter((t) => t.kind === "expense").map((t) => t.amountSatang),
    ),
    savingSatang: sumSafe(
      entries.filter((t) => t.kind === "saving").map((t) => t.amountSatang),
    ),
  };
}
