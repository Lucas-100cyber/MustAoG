CREATE TABLE IF NOT EXISTS cells (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_cells_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO cells (name)
SELECT DISTINCT TRIM(cell_group)
FROM users
WHERE cell_group IS NOT NULL AND TRIM(cell_group) <> '';

CREATE TABLE IF NOT EXISTS cell_leaders (
  cell_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  position ENUM('chair', 'secretary', 'treasurer') NOT NULL,
  assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (cell_id, position),
  UNIQUE KEY uq_cell_leader_user (cell_id, user_id),
  CONSTRAINT fk_cell_leaders_cell FOREIGN KEY (cell_id) REFERENCES cells(id) ON DELETE CASCADE,
  CONSTRAINT fk_cell_leaders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO cell_leaders (cell_id, user_id, position)
SELECT c.id, MIN(u.id), 'chair'
FROM cells c
JOIN users u ON TRIM(u.cell_group) = c.name
WHERE u.status = 'active' AND u.role = 'cell-admin'
GROUP BY c.id;

CREATE TABLE IF NOT EXISTS cell_posts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  cell_id BIGINT UNSIGNED NOT NULL,
  author_id BIGINT UNSIGNED NOT NULL,
  post_type ENUM('story', 'announcement') NOT NULL,
  title VARCHAR(150) NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_cell_posts_feed (cell_id, created_at),
  CONSTRAINT fk_cell_posts_cell FOREIGN KEY (cell_id) REFERENCES cells(id) ON DELETE CASCADE,
  CONSTRAINT fk_cell_posts_author FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cell_post_comments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  post_id BIGINT UNSIGNED NOT NULL,
  author_id BIGINT UNSIGNED NOT NULL,
  body VARCHAR(1000) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_cell_post_comments_post (post_id, created_at),
  CONSTRAINT fk_cell_post_comments_post FOREIGN KEY (post_id) REFERENCES cell_posts(id) ON DELETE CASCADE,
  CONSTRAINT fk_cell_post_comments_author FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cell_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  cell_id BIGINT UNSIGNED NOT NULL,
  created_by BIGINT UNSIGNED NOT NULL,
  title VARCHAR(150) NOT NULL,
  details TEXT NULL,
  location VARCHAR(200) NULL,
  semester VARCHAR(80) NOT NULL,
  starts_at DATETIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_cell_events_calendar (cell_id, starts_at),
  CONSTRAINT fk_cell_events_cell FOREIGN KEY (cell_id) REFERENCES cells(id) ON DELETE CASCADE,
  CONSTRAINT fk_cell_events_author FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cell_contributions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  cell_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  note VARCHAR(300) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_cell_contributions_member (cell_id, user_id, created_at),
  CONSTRAINT fk_cell_contributions_cell FOREIGN KEY (cell_id) REFERENCES cells(id) ON DELETE CASCADE,
  CONSTRAINT fk_cell_contributions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cell_broadcasts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  cell_id BIGINT UNSIGNED NOT NULL,
  sent_by BIGINT UNSIGNED NOT NULL,
  title VARCHAR(120) NOT NULL,
  body VARCHAR(500) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_cell_broadcasts_feed (cell_id, created_at),
  CONSTRAINT fk_cell_broadcasts_cell FOREIGN KEY (cell_id) REFERENCES cells(id) ON DELETE CASCADE,
  CONSTRAINT fk_cell_broadcasts_sender FOREIGN KEY (sent_by) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
