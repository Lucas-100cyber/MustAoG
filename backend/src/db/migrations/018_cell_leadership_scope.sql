ALTER TABLE church_leadership_history
  ADD COLUMN cell_id BIGINT UNSIGNED NULL AFTER action;

ALTER TABLE church_leadership_history
  ADD COLUMN cell_name VARCHAR(100) NULL AFTER cell_id;
