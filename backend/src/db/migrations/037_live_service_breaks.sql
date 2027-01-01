ALTER TABLE live_services
  MODIFY COLUMN status ENUM('scheduled', 'live', 'break', 'ended', 'disabled')
    NOT NULL DEFAULT 'scheduled';

ALTER TABLE live_services
  ADD COLUMN break_started_at TIMESTAMP NULL,
  ADD COLUMN break_ends_at TIMESTAMP NULL;
