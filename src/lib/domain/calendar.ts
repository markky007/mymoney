export const TIMEZONE = "Asia/Bangkok";
export type Month = string & { readonly __month: unique symbol };
export type CalendarDate = string & { readonly __date: unique symbol };

export function parseMonth(value: string): Month {
  if (!/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(value))
    throw new TypeError("เดือนไม่ถูกต้อง");
  return value as Month;
}

export function daysInMonth(month: string): number {
  parseMonth(month);
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number, 0)).getUTCDate();
}

export function parseDate(value: string): CalendarDate {
  if (
    !/^[1-9]\d{3}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value) ||
    Number(value.slice(8)) > daysInMonth(value.slice(0, 7))
  ) {
    throw new TypeError("วันที่ไม่ถูกต้อง");
  }
  return value as CalendarDate;
}

export function monthOf(value: string): Month {
  return parseMonth(parseDate(value).slice(0, 7));
}

export function previousMonth(value: string): Month {
  parseMonth(value);
  const [year, month] = value.split("-").map(Number);
  return parseMonth(
    month === 1
      ? `${year - 1}-12`
      : `${year}-${String(month - 1).padStart(2, "0")}`,
  );
}

export function nextMonth(value: string): Month {
  parseMonth(value);
  const [year, month] = value.split("-").map(Number);
  return parseMonth(
    month === 12
      ? `${year + 1}-01`
      : `${year}-${String(month + 1).padStart(2, "0")}`,
  );
}

export function clampDay(month: string, day: number): CalendarDate {
  if (!Number.isInteger(day) || day < 1 || day > 31)
    throw new RangeError("วันต้องอยู่ระหว่าง 1–31");
  return parseDate(
    `${parseMonth(month)}-${String(Math.min(day, daysInMonth(month))).padStart(2, "0")}`,
  );
}

export function bangkokToday(now = new Date()): CalendarDate {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)!.value;
  return parseDate(`${get("year")}-${get("month")}-${get("day")}`);
}

export function defaultDate(month: string, now = new Date()): CalendarDate {
  const today = bangkokToday(now);
  return parseMonth(month) === monthOf(today) ? today : clampDay(month, 1);
}

export function formatMonth(month: string): string {
  return new Intl.DateTimeFormat("th-TH-u-ca-gregory", {
    timeZone: TIMEZONE,
    month: "long",
    year: "numeric",
  }).format(new Date(`${parseMonth(month)}-01T00:00:00+07:00`));
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat("th-TH-u-ca-gregory", {
    timeZone: TIMEZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${parseDate(date)}T00:00:00+07:00`));
}
