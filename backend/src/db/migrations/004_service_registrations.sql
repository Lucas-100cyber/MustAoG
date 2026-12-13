CREATE TABLE IF NOT EXISTS service_registrations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  service_id VARCHAR(64) NOT NULL,
  activity_name VARCHAR(150) NOT NULL,
  convener_id VARCHAR(64) NOT NULL,
  convener_name VARCHAR(120) NOT NULL,
  member_id VARCHAR(64) NOT NULL,
  member_name VARCHAR(120) NOT NULL,
  member_email VARCHAR(254) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_service_member (service_id, member_id),
  INDEX idx_convener_created (convener_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
