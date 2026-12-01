import { describe, expect, it } from "vitest";
import { csvCell, serializeCsv } from "../../src/lib/server/exports";
describe("export CSV boundary", () => {
  it("quotes Thai, commas, quotes and newlines with UTF-8 BOM", () => {
    const csv = serializeCsv("categories", [
      {
        id: "1",
        name: 'ไทย,\"ทดสอบ\"\nบรรทัด',
        kind: "expense",
        sort_order: 0,
        archived_at: null,
      },
    ]);
    expect(csv).toContain('"ไทย,""ทดสอบ""\nบรรทัด"');
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv.endsWith("\r\n")).toBe(true);
  });
  it("neutralizes formulas including leading whitespace/control characters", () => {
    for (const value of ["=1+1", "+1", "-1", "@SUM(1)", " \t=1", "\r@1"])
      expect(csvCell(value)).toBe(`"'${value}"`);
    expect(csvCell(100)).toBe('"100"');
  });
});
