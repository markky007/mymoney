CREATE TRIGGER transaction_archived_insert BEFORE INSERT ON transactions
WHEN EXISTS(SELECT 1 FROM categories WHERE id=NEW.category_id AND archived_at IS NOT NULL)
BEGIN SELECT RAISE(ABORT, 'category is archived'); END;
--> statement-breakpoint
CREATE TRIGGER transaction_archived_update BEFORE UPDATE OF category_id ON transactions
WHEN NEW.category_id IS NOT OLD.category_id AND EXISTS(SELECT 1 FROM categories WHERE id=NEW.category_id AND archived_at IS NOT NULL)
BEGIN SELECT RAISE(ABORT, 'category is archived'); END;
--> statement-breakpoint
CREATE TRIGGER budget_archived_insert BEFORE INSERT ON budgets
WHEN EXISTS(SELECT 1 FROM categories WHERE id=NEW.category_id AND archived_at IS NOT NULL)
AND NOT EXISTS(SELECT 1 FROM budgets WHERE month=NEW.month AND category_id=NEW.category_id)
BEGIN SELECT RAISE(ABORT, 'category is archived'); END;
--> statement-breakpoint
CREATE TRIGGER template_archived_insert BEFORE INSERT ON recurring_templates
WHEN NEW.active=1 AND EXISTS(SELECT 1 FROM categories WHERE id=NEW.category_id AND archived_at IS NOT NULL)
BEGIN SELECT RAISE(ABORT, 'category is archived'); END;
--> statement-breakpoint
CREATE TRIGGER template_archived_update BEFORE UPDATE ON recurring_templates
WHEN NEW.active=1 AND EXISTS(SELECT 1 FROM categories WHERE id=NEW.category_id AND archived_at IS NOT NULL)
BEGIN SELECT RAISE(ABORT, 'category is archived'); END;
