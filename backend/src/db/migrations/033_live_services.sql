CREATE TABLE IF NOT EXISTS live_services (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  service_record_id BIGINT UNSIGNED NULL,
  room_name VARCHAR(160) NOT NULL,
  title VARCHAR(160) NOT NULL,
  created_by BIGINT UNSIGNED NOT NULL,
  facilitator_id BIGINT UNSIGNED NOT NULL,
  status ENUM('scheduled', 'live', 'ended') NOT NULL DEFAULT 'scheduled',
  started_at TIMESTAMP NULL,
  ended_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_live_services_room_name (room_name),
  INDEX idx_live_services_status (status),
  INDEX idx_live_services_facilitator (facilitator_id),
  CONSTRAINT fk_live_services_creator FOREIGN KEY (created_by) REFERENCES users(id),
  CONSTRAINT fk_live_services_facilitator FOREIGN KEY (facilitator_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS live_service_comments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  live_service_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  message VARCHAR(1000) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_live_comments_service_created (live_service_id, created_at),
  CONSTRAINT fk_live_comments_service FOREIGN KEY (live_service_id) REFERENCES live_services(id) ON DELETE CASCADE,
  CONSTRAINT fk_live_comments_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS live_service_hands (
  live_service_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  raised_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (live_service_id, user_id),
  INDEX idx_live_hands_service (live_service_id, raised_at),
  CONSTRAINT fk_live_hands_service FOREIGN KEY (live_service_id) REFERENCES live_services(id) ON DELETE CASCADE,
  CONSTRAINT fk_live_hands_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
