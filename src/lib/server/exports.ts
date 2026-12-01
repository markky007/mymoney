import type { D1Database } from "@cloudflare/workers-types";

export const exportColumns = {
  transactions: [
    "id",
    "type",
    "income_kind",
    "category_id",
    "amount_satang",
    "occurred_on",
    "month",
    "note",
    "recurring_template_id",
  ],
  budgets: ["id", "month", "category_id", "amount_satang"],
  portfolio_snapshots: ["id", "month", "value_satang", "note"],
  categories: ["id", "name", "kind", "sort_order", "archived_at"],
} as const;
export type CsvTable = keyof typeof exportColumns;
export function csvCell(value: unknown): string {
  let text = value == null ? "" : String(value);
  if (typeof value === "string" && /^[\s\u0000-\u001f]*[=+@-]/u.test(text))
    text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}
export function serializeCsv(table: CsvTable, rows: Record<string, unknown>[]) {
  const columns = exportColumns[table];
  return (
    "\uFEFF" +
    [
      columns.join(","),
      ...rows.map((row) =>
        columns.map((column) => csvCell(row[column])).join(","),
      ),
    ].join("\r\n") +
    "\r\n"
  );
}
export async function readExport(db: D1Database) {
  const tables = [
    ...Object.keys(exportColumns),
    "settings",
    "recurring_templates",
    "months",
    "mutation_receipts",
    "recurring_versions",
    "recurring_occurrences",
  ];
  // D1 batch executes in one transaction, so every table has the same read boundary.
  const results = await db.batch<Record<string, unknown>>(
    tables.map((table) => db.prepare(`SELECT * FROM ${table} ORDER BY 1`)),
  );
  return {
    schema_version: 1,
    exported_at: new Date().toISOString(),
    timezone: "Asia/Bangkok",
    money_unit: "satang",
    tables: Object.fromEntries(
      tables.map((table, index) => [table, results[index].results]),
    ),
  };
}
