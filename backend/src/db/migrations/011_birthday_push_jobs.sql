CREATE TABLE IF NOT EXISTS birthday_push_jobs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  event_key VARCHAR(190) NOT NULL,
  recipient_user_id BIGINT UNSIGNED NULL,
  title VARCHAR(120) NOT NULL,
  body VARCHAR(280) NOT NULL,
  target_url VARCHAR(512) NOT NULL,
  status ENUM('pending', 'sent') NOT NULL DEFAULT 'pending',
  attempts INT UNSIGNED NOT NULL DEFAULT 0,
  next_attempt_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  sent_at TIMESTAMP NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_birthday_push_event (event_key),
  INDEX idx_birthday_push_pending (status, next_attempt_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
