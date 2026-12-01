import { describe, expect, it } from "vitest";
import {
  assertSatang,
  formatMoney,
  MAX_SATANG,
  parseMoney,
} from "../../src/lib/domain/money";

describe("satang boundary", () => {
  it("parses exact decimals", () => {
    expect(parseMoney("0.01")).toBe(1);
    expect(parseMoney("1.1")).toBe(110);
    expect(parseMoney("99999999.99")).toBe(MAX_SATANG);
    expect(parseMoney("0")).toBe(0);
    expect(parseMoney("0.1") + parseMoney("0.2")).toBe(30);
  });
  it.each([
    "-1",
    "+1",
    " 1",
    "1 ",
    "01",
    "1e2",
    "1,000",
    "NaN",
    "0.001",
    "1.",
    "",
    "100000000",
    "999999999999999999999999",
  ])("rejects %s", (value) => {
    expect(() => parseMoney(value)).toThrow();
  });
  it("enforces integer and positive boundaries", () => {
    for (const value of [
      NaN,
      Infinity,
      0.1,
      -1,
      MAX_SATANG + 1,
      Number.MAX_SAFE_INTEGER + 1,
    ]) {
      expect(() => assertSatang(value)).toThrow();
    }
    expect(() => parseMoney("0", false)).toThrow();
    expect(formatMoney(-12345)).toContain("123.45");
  });
});
