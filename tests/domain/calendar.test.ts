import { describe, expect, it } from "vitest";
import {
  bangkokToday,
  clampDay,
  defaultDate,
  formatMonth,
  monthOf,
  parseDate,
  parseMonth,
  previousMonth,
  nextMonth,
  formatDate,
} from "../../src/lib/domain/calendar";

describe("Bangkok calendar", () => {
  it("validates leap days and clamps recurring days", () => {
    expect(clampDay("2024-02", 31)).toBe("2024-02-29");
    expect(clampDay("2026-02", 31)).toBe("2026-02-28");
    expect(clampDay("2026-04", 31)).toBe("2026-04-30");
    expect(() => clampDay("2026-04", 0)).toThrow();
    expect(() => clampDay("2026-04", 1.5)).toThrow();
    expect(previousMonth("2026-01")).toBe("2025-12");
    expect(nextMonth("2026-12")).toBe("2027-01");
    expect(nextMonth("2026-05")).toBe("2026-06");
    expect(formatDate("2026-11-20")).toBe("20 พ.ย. 2026");
    expect(monthOf("2026-12-31")).toBe("2026-12");
  });
  it.each([
    "2026-02-29",
    "2026-04-31",
    "2026-00-01",
    "2026-13-01",
    "2026-1-01",
    "2026-01-00",
    "0000-01-01",
    "2026-01-01T00:00:00Z",
  ])("rejects %s", (value) => {
    expect(() => parseDate(value)).toThrow();
  });
  it("uses Bangkok midnight and Gregorian Thai labels", () => {
    const now = new Date("2026-12-31T17:00:00Z");
    expect(bangkokToday(now)).toBe("2027-01-01");
    expect(bangkokToday(new Date("2026-12-31T16:59:59Z"))).toBe("2026-12-31");
    expect(defaultDate("2027-01", now)).toBe("2027-01-01");
    expect(defaultDate("2026-02", now)).toBe("2026-02-01");
    expect(formatMonth("2026-11")).toBe("พฤศจิกายน 2026");
    expect(() => parseMonth("2026-1")).toThrow();
  });
});
