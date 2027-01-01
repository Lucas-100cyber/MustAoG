CREATE TABLE IF NOT EXISTS live_service_participants (
  live_service_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  left_at TIMESTAMP NULL,
  PRIMARY KEY (live_service_id, user_id),
  INDEX idx_live_participants_active (live_service_id, left_at),
  CONSTRAINT fk_live_participants_service FOREIGN KEY (live_service_id)
    REFERENCES live_services(id) ON DELETE CASCADE,
  CONSTRAINT fk_live_participants_user FOREIGN KEY (user_id)
    REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
