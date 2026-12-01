CREATE TABLE `recurring_occurrences` (
	`template_id` text NOT NULL,
	`month` text NOT NULL,
	`transaction_id` text NOT NULL,
	`generation_token` text NOT NULL,
	FOREIGN KEY (`template_id`) REFERENCES `recurring_templates`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`month`) REFERENCES `months`(`month`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `occurrence_template_month` ON `recurring_occurrences` (`template_id`,`month`);--> statement-breakpoint
CREATE TABLE `recurring_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`template_id` text NOT NULL,
	`effective_month` text NOT NULL,
	`category_id` text NOT NULL,
	`amount_satang` integer NOT NULL,
	`day_of_month` integer NOT NULL,
	`note` text NOT NULL,
	`active` integer NOT NULL,
	FOREIGN KEY (`template_id`) REFERENCES `recurring_templates`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "version_month" CHECK(length("recurring_versions"."effective_month")=7 AND "recurring_versions"."effective_month" GLOB '[1-9][0-9][0-9][0-9]-[0-1][0-9]' AND substr("recurring_versions"."effective_month",6,2) BETWEEN '01' AND '12'),
	CONSTRAINT "version_amount" CHECK(typeof("recurring_versions"."amount_satang")='integer' AND "recurring_versions"."amount_satang" BETWEEN 1 AND 9999999999),
	CONSTRAINT "version_day" CHECK(typeof("recurring_versions"."day_of_month")='integer' AND "recurring_versions"."day_of_month" BETWEEN 1 AND 31),
	CONSTRAINT "version_note" CHECK(length("recurring_versions"."note")<=500),
	CONSTRAINT "version_active" CHECK("recurring_versions"."active" IN (0,1))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `version_template_month` ON `recurring_versions` (`template_id`,`effective_month`);
--> statement-breakpoint
INSERT INTO recurring_versions SELECT id||':legacy',id,'1000-01',category_id,amount_satang,day_of_month,note,active FROM recurring_templates;
--> statement-breakpoint
INSERT INTO recurring_occurrences SELECT recurring_template_id,month,id,'legacy' FROM transactions WHERE recurring_template_id IS NOT NULL;
--> statement-breakpoint
CREATE TRIGGER category_kind_version_history BEFORE UPDATE OF kind ON categories
WHEN NEW.kind != OLD.kind AND EXISTS(SELECT 1 FROM recurring_versions WHERE category_id=OLD.id)
BEGIN SELECT RAISE(ABORT, 'category kind is locked by history'); END;
--> statement-breakpoint
CREATE TRIGGER version_archived_insert BEFORE INSERT ON recurring_versions
WHEN NEW.active=1 AND EXISTS(SELECT 1 FROM categories WHERE id=NEW.category_id AND archived_at IS NOT NULL)
BEGIN SELECT RAISE(ABORT, 'category is archived'); END;
--> statement-breakpoint
CREATE TRIGGER version_archived_update BEFORE UPDATE ON recurring_versions
WHEN NEW.active=1 AND EXISTS(SELECT 1 FROM categories WHERE id=NEW.category_id AND archived_at IS NOT NULL)
BEGIN SELECT RAISE(ABORT, 'category is archived'); END;
