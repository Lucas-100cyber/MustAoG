CREATE TABLE IF NOT EXISTS live_service_audit (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  live_service_id BIGINT UNSIGNED NOT NULL,
  service_record_id BIGINT UNSIGNED NULL,
  title VARCHAR(160) NOT NULL,
  facilitator_id BIGINT UNSIGNED NULL,
  facilitator_name VARCHAR(160) NOT NULL,
  scheduled_for DATETIME NULL,
  started_at DATETIME NULL,
  ended_at DATETIME NULL,
  status ENUM('scheduled', 'live', 'break', 'ended', 'disabled') NOT NULL,
  participant_count INT UNSIGNED NOT NULL DEFAULT 0,
  unique_participant_count INT UNSIGNED NOT NULL DEFAULT 0,
  audit_payload JSON NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_live_service_audit (live_service_id),
  INDEX idx_live_service_audit_ended (ended_at),
  INDEX idx_live_service_audit_facilitator (facilitator_id),
  CONSTRAINT fk_live_service_audit_service
    FOREIGN KEY (live_service_id) REFERENCES live_services(id) ON DELETE CASCADE,
  CONSTRAINT fk_live_service_audit_facilitator
    FOREIGN KEY (facilitator_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
