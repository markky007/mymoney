export const MAX_SATANG = 9_999_999_999;

export function assertSatang(value: number, allowZero = true): number {
  if (
    !Number.isSafeInteger(value) ||
    value < (allowZero ? 0 : 1) ||
    value > MAX_SATANG
  ) {
    throw new RangeError("จำนวนเงินอยู่นอกขอบเขตที่กำหนด");
  }
  return value;
}

export function parseMoney(input: string, allowZero = true): number {
  if (!/^(0|[1-9]\d*)(\.\d{1,2})?$/.test(input)) {
    throw new TypeError("ใช้ตัวเลขทศนิยมไม่เกินสองตำแหน่ง");
  }
  const [baht, fraction = ""] = input.split(".");
  const satang = BigInt(baht) * 100n + BigInt(fraction.padEnd(2, "0"));
  if (satang > BigInt(MAX_SATANG)) throw new RangeError("จำนวนเงินเกินเพดาน");
  return assertSatang(Number(satang), allowZero);
}

export function formatMoney(satang: number): string {
  if (!Number.isSafeInteger(satang))
    throw new RangeError("จำนวนสตางค์ต้องเป็นจำนวนเต็มที่ปลอดภัย");
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(satang / 100);
}
