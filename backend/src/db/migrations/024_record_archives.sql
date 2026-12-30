CREATE TABLE IF NOT EXISTS record_archive_items (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  section ENUM('announcements', 'services') NOT NULL,
  record_id BIGINT UNSIGNED NOT NULL,
  created_by_role VARCHAR(40) NOT NULL,
  payload JSON NOT NULL,
  record_created_at DATETIME NOT NULL,
  archived_at DATETIME NOT NULL,
  purge_at DATETIME NOT NULL,
  semester VARCHAR(80) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_record_archive_item (section, record_id),
  INDEX idx_record_archive_purge (purge_at),
  INDEX idx_record_archive_section (section, archived_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS service_semester_logs (
  service_id BIGINT UNSIGNED NOT NULL,
  semester VARCHAR(80) NOT NULL,
  title VARCHAR(150) NOT NULL,
  service_date DATE NULL,
  service_time VARCHAR(16) NULL,
  location VARCHAR(200) NULL,
  status ENUM('upcoming', 'archived', 'expired', 'removed') NOT NULL DEFAULT 'upcoming',
  archived_at DATETIME NULL,
  PRIMARY KEY (service_id),
  INDEX idx_service_semester_log (semester, service_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO service_semester_logs (
  service_id, semester, title, service_date, service_time, location
)
SELECT
  id,
  COALESCE(NULLIF(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.semester')), ''), 'Unassigned'),
  COALESCE(NULLIF(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.title')), ''), 'Untitled service'),
  CASE
    WHEN JSON_UNQUOTE(JSON_EXTRACT(payload, '$.date')) REGEXP '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      THEN STR_TO_DATE(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.date')), '%Y-%m-%d')
    ELSE NULL
  END,
  NULLIF(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.time')), ''),
  COALESCE(
    NULLIF(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.location')), ''),
    NULLIF(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.venue')), '')
  )
FROM role_records
WHERE section = 'services';
