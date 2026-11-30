CREATE TABLE `budgets` (
	`id` text PRIMARY KEY NOT NULL,
	`month` text NOT NULL,
	`category_id` text NOT NULL,
	`amount_satang` integer NOT NULL,
	FOREIGN KEY (`month`) REFERENCES `months`(`month`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "budget_amount" CHECK(typeof("budgets"."amount_satang") = 'integer' AND "budgets"."amount_satang" BETWEEN 0 AND 9999999999)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `budget_month_category` ON `budgets` (`month`,`category_id`);--> statement-breakpoint
CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`archived_at` text,
	CONSTRAINT "category_kind" CHECK("categories"."kind" IN ('expense','saving')),
	CONSTRAINT "category_name" CHECK(length(trim("categories"."name")) BETWEEN 1 AND 100)
);
--> statement-breakpoint
CREATE TABLE `months` (
	`month` text PRIMARY KEY NOT NULL,
	`initialized_at` text NOT NULL,
	CONSTRAINT "month_key" CHECK(length("months"."month") = 7 AND "months"."month" GLOB '[1-9][0-9][0-9][0-9]-[0-1][0-9]' AND substr("months"."month",6,2) BETWEEN '01' AND '12')
);
--> statement-breakpoint
CREATE TABLE `mutation_receipts` (
	`key` text PRIMARY KEY NOT NULL,
	`operation` text NOT NULL,
	`request_hash` text NOT NULL,
	`response_json` text NOT NULL,
	`created_at` text NOT NULL,
	CONSTRAINT "receipt_json" CHECK(json_valid("mutation_receipts"."response_json"))
);
--> statement-breakpoint
CREATE TABLE `portfolio_snapshots` (
	`id` text PRIMARY KEY NOT NULL,
	`month` text NOT NULL,
	`value_satang` integer NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	CONSTRAINT "snapshot_month" CHECK(length("portfolio_snapshots"."month") = 7 AND "portfolio_snapshots"."month" GLOB '[1-9][0-9][0-9][0-9]-[0-1][0-9]' AND substr("portfolio_snapshots"."month",6,2) BETWEEN '01' AND '12'),
	CONSTRAINT "snapshot_value" CHECK(typeof("portfolio_snapshots"."value_satang") = 'integer' AND "portfolio_snapshots"."value_satang" BETWEEN 0 AND 9999999999),
	CONSTRAINT "snapshot_note" CHECK(length("portfolio_snapshots"."note") <= 500)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `portfolio_snapshots_month_unique` ON `portfolio_snapshots` (`month`);--> statement-breakpoint
CREATE TABLE `recurring_templates` (
	`id` text PRIMARY KEY NOT NULL,
	`category_id` text NOT NULL,
	`amount_satang` integer NOT NULL,
	`day_of_month` integer NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "template_amount" CHECK(typeof("recurring_templates"."amount_satang") = 'integer' AND "recurring_templates"."amount_satang" BETWEEN 1 AND 9999999999),
	CONSTRAINT "template_day" CHECK(typeof("recurring_templates"."day_of_month") = 'integer' AND "recurring_templates"."day_of_month" BETWEEN 1 AND 31),
	CONSTRAINT "template_active" CHECK("recurring_templates"."active" IN (0,1)),
	CONSTRAINT "template_note" CHECK(length("recurring_templates"."note") <= 500)
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	CONSTRAINT "settings_default_salary" CHECK("settings"."key" = 'default_salary_satang' AND length("settings"."value") BETWEEN 1 AND 10 AND "settings"."value" NOT GLOB '*[^0-9]*' AND ("settings"."value" = '0' OR substr("settings"."value",1,1) != '0') AND CAST("settings"."value" AS INTEGER) BETWEEN 0 AND 9999999999)
);
--> statement-breakpoint
CREATE TABLE `transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`income_kind` text,
	`category_id` text,
	`amount_satang` integer NOT NULL,
	`occurred_on` text NOT NULL,
	`month` text NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`recurring_template_id` text,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`month`) REFERENCES `months`(`month`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`recurring_template_id`) REFERENCES `recurring_templates`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "transaction_relation" CHECK(("transactions"."type" = 'income' AND "transactions"."income_kind" IS NOT NULL AND "transactions"."income_kind" IN ('salary','extra') AND "transactions"."category_id" IS NULL AND "transactions"."recurring_template_id" IS NULL) OR ("transactions"."type" = 'expense' AND "transactions"."income_kind" IS NULL AND "transactions"."category_id" IS NOT NULL)),
	CONSTRAINT "transaction_amount" CHECK(typeof("transactions"."amount_satang") = 'integer' AND "transactions"."amount_satang" BETWEEN 0 AND 9999999999 AND ("transactions"."amount_satang" > 0 OR ("transactions"."type" = 'income' AND "transactions"."income_kind" = 'salary'))),
	CONSTRAINT "transaction_date" CHECK(length("transactions"."occurred_on") = 10 AND "transactions"."occurred_on" GLOB '[1-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]' AND date("transactions"."occurred_on", '+0 days') IS NOT NULL AND date("transactions"."occurred_on", '+0 days') = "transactions"."occurred_on" AND "transactions"."month" = substr("transactions"."occurred_on",1,7)),
	CONSTRAINT "transaction_note" CHECK(length("transactions"."note") <= 500)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `salary_per_month` ON `transactions` (`month`) WHERE "transactions"."type" = 'income' AND "transactions"."income_kind" = 'salary';--> statement-breakpoint
CREATE UNIQUE INDEX `recurring_per_month` ON `transactions` (`recurring_template_id`,`month`);--> statement-breakpoint
CREATE INDEX `transaction_month_category` ON `transactions` (`month`,`category_id`);