CREATE TABLE IF NOT EXISTS birthday_record_comments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  record_id BIGINT UNSIGNED NOT NULL,
  user_id VARCHAR(64) NOT NULL,
  member_name VARCHAR(120) NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_birthday_record_comments_record_created (record_id, created_at, id),
  CONSTRAINT fk_birthday_record_comments_record
    FOREIGN KEY (record_id) REFERENCES role_records (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
