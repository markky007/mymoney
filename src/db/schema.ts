import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { MAX_SATANG } from "../lib/domain/money";

const maxSatang = sql.raw(String(MAX_SATANG));

export const categories = sqliteTable(
  "categories",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    kind: text("kind", { enum: ["expense", "saving"] }).notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    archivedAt: text("archived_at"),
  },
  (t) => [
    check("category_kind", sql`${t.kind} IN ('expense','saving')`),
    check("category_name", sql`length(trim(${t.name})) BETWEEN 1 AND 100`),
  ],
);

export const months = sqliteTable(
  "months",
  {
    month: text("month").primaryKey(),
    initializedAt: text("initialized_at").notNull(),
  },
  (t) => [
    check(
      "month_key",
      sql`length(${t.month}) = 7 AND ${t.month} GLOB '[1-9][0-9][0-9][0-9]-[0-1][0-9]' AND substr(${t.month},6,2) BETWEEN '01' AND '12'`,
    ),
  ],
);

export const budgets = sqliteTable(
  "budgets",
  {
    id: text("id").primaryKey(),
    month: text("month")
      .notNull()
      .references(() => months.month, { onDelete: "restrict" }),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    amountSatang: integer("amount_satang").notNull(),
  },
  (t) => [
    uniqueIndex("budget_month_category").on(t.month, t.categoryId),
    check(
      "budget_amount",
      sql`typeof(${t.amountSatang}) = 'integer' AND ${t.amountSatang} BETWEEN 0 AND ${maxSatang}`,
    ),
  ],
);

export const recurringTemplates = sqliteTable(
  "recurring_templates",
  {
    id: text("id").primaryKey(),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    amountSatang: integer("amount_satang").notNull(),
    dayOfMonth: integer("day_of_month").notNull(),
    note: text("note").notNull().default(""),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
  },
  (t) => [
    check(
      "template_amount",
      sql`typeof(${t.amountSatang}) = 'integer' AND ${t.amountSatang} BETWEEN 1 AND ${maxSatang}`,
    ),
    check(
      "template_day",
      sql`typeof(${t.dayOfMonth}) = 'integer' AND ${t.dayOfMonth} BETWEEN 1 AND 31`,
    ),
    check("template_active", sql`${t.active} IN (0,1)`),
    check("template_note", sql`length(${t.note}) <= 500`),
  ],
);

export const transactions = sqliteTable(
  "transactions",
  {
    id: text("id").primaryKey(),
    type: text("type", { enum: ["income", "expense"] }).notNull(),
    incomeKind: text("income_kind", { enum: ["salary", "extra"] }),
    categoryId: text("category_id").references(() => categories.id, {
      onDelete: "restrict",
    }),
    amountSatang: integer("amount_satang").notNull(),
    occurredOn: text("occurred_on").notNull(),
    month: text("month")
      .notNull()
      .references(() => months.month, { onDelete: "restrict" }),
    note: text("note").notNull().default(""),
    recurringTemplateId: text("recurring_template_id").references(
      () => recurringTemplates.id,
      { onDelete: "restrict" },
    ),
  },
  (t) => [
    check(
      "transaction_relation",
      sql`(${t.type} = 'income' AND ${t.incomeKind} IS NOT NULL AND ${t.incomeKind} IN ('salary','extra') AND ${t.categoryId} IS NULL AND ${t.recurringTemplateId} IS NULL) OR (${t.type} = 'expense' AND ${t.incomeKind} IS NULL AND ${t.categoryId} IS NOT NULL)`,
    ),
    check(
      "transaction_amount",
      sql`typeof(${t.amountSatang}) = 'integer' AND ${t.amountSatang} BETWEEN 0 AND ${maxSatang} AND (${t.amountSatang} > 0 OR (${t.type} = 'income' AND ${t.incomeKind} = 'salary'))`,
    ),
    check(
      "transaction_date",
      sql`length(${t.occurredOn}) = 10 AND ${t.occurredOn} GLOB '[1-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]' AND date(${t.occurredOn}, '+0 days') IS NOT NULL AND date(${t.occurredOn}, '+0 days') = ${t.occurredOn} AND ${t.month} = substr(${t.occurredOn},1,7)`,
    ),
    check("transaction_note", sql`length(${t.note}) <= 500`),
    uniqueIndex("salary_per_month")
      .on(t.month)
      .where(sql`${t.type} = 'income' AND ${t.incomeKind} = 'salary'`),
    uniqueIndex("recurring_per_month").on(t.recurringTemplateId, t.month),
    index("transaction_month_category").on(t.month, t.categoryId),
  ],
);

export const portfolioSnapshots = sqliteTable(
  "portfolio_snapshots",
  {
    id: text("id").primaryKey(),
    month: text("month").notNull().unique(),
    valueSatang: integer("value_satang").notNull(),
    note: text("note").notNull().default(""),
  },
  (t) => [
    check(
      "snapshot_month",
      sql`length(${t.month}) = 7 AND ${t.month} GLOB '[1-9][0-9][0-9][0-9]-[0-1][0-9]' AND substr(${t.month},6,2) BETWEEN '01' AND '12'`,
    ),
    check(
      "snapshot_value",
      sql`typeof(${t.valueSatang}) = 'integer' AND ${t.valueSatang} BETWEEN 0 AND ${maxSatang}`,
    ),
    check("snapshot_note", sql`length(${t.note}) <= 500`),
  ],
);

export const settings = sqliteTable(
  "settings",
  {
    key: text("key").primaryKey(),
    value: text("value").notNull(),
  },
  (t) => [
    check(
      "settings_default_salary",
      sql`${t.key} = 'default_salary_satang' AND length(${t.value}) BETWEEN 1 AND 10 AND ${t.value} NOT GLOB '*[^0-9]*' AND (${t.value} = '0' OR substr(${t.value},1,1) != '0') AND CAST(${t.value} AS INTEGER) BETWEEN 0 AND ${maxSatang}`,
    ),
  ],
);

export const mutationReceipts = sqliteTable(
  "mutation_receipts",
  {
    key: text("key").primaryKey(),
    operation: text("operation").notNull(),
    requestHash: text("request_hash").notNull(),
    responseJson: text("response_json").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (t) => [check("receipt_json", sql`json_valid(${t.responseJson})`)],
);

export const recurringVersions = sqliteTable(
  "recurring_versions",
  {
    id: text("id").primaryKey(),
    templateId: text("template_id")
      .notNull()
      .references(() => recurringTemplates.id, { onDelete: "restrict" }),
    effectiveMonth: text("effective_month").notNull(),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    amountSatang: integer("amount_satang").notNull(),
    dayOfMonth: integer("day_of_month").notNull(),
    note: text("note").notNull(),
    active: integer("active", { mode: "boolean" }).notNull(),
  },
  (t) => [
    uniqueIndex("version_template_month").on(t.templateId, t.effectiveMonth),
    check(
      "version_month",
      sql`length(${t.effectiveMonth})=7 AND ${t.effectiveMonth} GLOB '[1-9][0-9][0-9][0-9]-[0-1][0-9]' AND substr(${t.effectiveMonth},6,2) BETWEEN '01' AND '12'`,
    ),
    check(
      "version_amount",
      sql`typeof(${t.amountSatang})='integer' AND ${t.amountSatang} BETWEEN 1 AND ${maxSatang}`,
    ),
    check(
      "version_day",
      sql`typeof(${t.dayOfMonth})='integer' AND ${t.dayOfMonth} BETWEEN 1 AND 31`,
    ),
    check("version_note", sql`length(${t.note})<=500`),
    check("version_active", sql`${t.active} IN (0,1)`),
  ],
);
export const recurringOccurrences = sqliteTable(
  "recurring_occurrences",
  {
    templateId: text("template_id")
      .notNull()
      .references(() => recurringTemplates.id, { onDelete: "restrict" }),
    month: text("month")
      .notNull()
      .references(() => months.month, { onDelete: "restrict" }),
    transactionId: text("transaction_id").notNull(),
    generationToken: text("generation_token").notNull(),
  },
  (t) => [uniqueIndex("occurrence_template_month").on(t.templateId, t.month)],
);
