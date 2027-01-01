ALTER TABLE live_services
  ADD COLUMN scheduled_for DATETIME NULL,
  ADD COLUMN description VARCHAR(1000) NULL;

UPDATE live_services
SET scheduled_for = created_at
WHERE scheduled_for IS NULL;
