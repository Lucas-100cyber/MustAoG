CREATE TABLE IF NOT EXISTS birthday_record_likes (
  record_id BIGINT UNSIGNED NOT NULL,
  user_id VARCHAR(64) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (record_id, user_id),
  CONSTRAINT fk_birthday_record_likes_record
    FOREIGN KEY (record_id) REFERENCES role_records (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
