CREATE TABLE IF NOT EXISTS church_leadership_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  member_name VARCHAR(120) NOT NULL,
  member_email VARCHAR(254) NOT NULL,
  changed_by_user_id BIGINT UNSIGNED NOT NULL,
  changed_by_name VARCHAR(120) NOT NULL,
  previous_role VARCHAR(40) NOT NULL,
  new_role VARCHAR(40) NOT NULL,
  action ENUM('assigned', 'reassigned', 'removed') NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_church_leadership_history_created (created_at, id),
  INDEX idx_church_leadership_history_user (user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
