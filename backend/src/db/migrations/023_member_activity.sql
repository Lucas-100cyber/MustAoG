CREATE TABLE IF NOT EXISTS member_activity_days (
  user_id BIGINT UNSIGNED NOT NULL,
  activity_date DATE NOT NULL,
  active_seconds INT UNSIGNED NOT NULL DEFAULT 0,
  last_active_at DATETIME NOT NULL,
  PRIMARY KEY (user_id, activity_date),
  INDEX idx_member_activity_date (activity_date),
  CONSTRAINT fk_member_activity_days_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS member_service_attendance (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  service_id VARCHAR(64) NOT NULL,
  service_title VARCHAR(150) NOT NULL,
  checked_in_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_member_service_attendance (user_id, service_id),
  INDEX idx_member_attendance_service (service_id),
  CONSTRAINT fk_member_service_attendance_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
