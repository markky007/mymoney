CREATE TRIGGER category_kind_history
BEFORE UPDATE OF kind ON categories
WHEN NEW.kind != OLD.kind AND (
  EXISTS (SELECT 1 FROM budgets WHERE category_id = OLD.id) OR
  EXISTS (SELECT 1 FROM transactions WHERE category_id = OLD.id) OR
  EXISTS (SELECT 1 FROM recurring_templates WHERE category_id = OLD.id)
)
BEGIN
  SELECT RAISE(ABORT, 'category kind is locked by history');
END;
