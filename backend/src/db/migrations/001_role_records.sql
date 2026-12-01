CREATE TABLE role_records (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  section ENUM('announcements', 'birthdays', 'services', 'cell', 'profile') NOT NULL,
  created_by_role ENUM(
    'member',
    'cell-admin',
    'church-admin',
    'department-director',
    'superadmin',
    'program-coordinator',
    'secretary'
  ) NOT NULL,
  payload JSON NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_role_records_section_created (section, created_at),
  INDEX idx_role_records_section_role_created (section, created_by_role, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
