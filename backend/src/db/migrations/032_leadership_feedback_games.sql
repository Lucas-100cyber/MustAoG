ALTER TABLE role_records
  MODIFY COLUMN created_by_role ENUM(
    'member',
    'cell-admin',
    'church-admin',
    'department-director',
    'superadmin',
    'program-coordinator',
    'secretary',
    'treasurer',
    'chair',
    'vice-chair',
    'vice-secretary',
    'cell-director',
    'media-director',
    'chief-usher',
    'prayer-director'
  ) NOT NULL;

CREATE TABLE IF NOT EXISTS feedback_reports (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NULL,
  category ENUM('feedback', 'issue', 'complaint') NOT NULL DEFAULT 'feedback',
  subject VARCHAR(160) NOT NULL,
  message VARCHAR(4000) NOT NULL,
  status ENUM('open', 'in_progress', 'resolved') NOT NULL DEFAULT 'open',
  admin_reply VARCHAR(4000) NULL,
  resolved_by BIGINT UNSIGNED NULL,
  resolved_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_feedback_status_created (status, created_at),
  INDEX idx_feedback_user_created (user_id, created_at),
  CONSTRAINT fk_feedback_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_feedback_resolver
    FOREIGN KEY (resolved_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS game_rooms (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  game_type VARCHAR(60) NOT NULL DEFAULT 'bible-quiz',
  scope ENUM('open', 'cell') NOT NULL DEFAULT 'open',
  cell_id BIGINT UNSIGNED NULL,
  created_by BIGINT UNSIGNED NULL,
  invite_code CHAR(8) NOT NULL,
  status ENUM('open', 'closed') NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  closed_at TIMESTAMP NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_game_room_invite_code (invite_code),
  INDEX idx_game_room_scope (scope, cell_id, status),
  CONSTRAINT fk_game_room_cell
    FOREIGN KEY (cell_id) REFERENCES cells(id) ON DELETE SET NULL,
  CONSTRAINT fk_game_room_creator
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS game_room_members (
  room_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  score INT UNSIGNED NOT NULL DEFAULT 0,
  joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (room_id, user_id),
  INDEX idx_game_room_members_user (user_id),
  CONSTRAINT fk_game_room_members_room
    FOREIGN KEY (room_id) REFERENCES game_rooms(id) ON DELETE CASCADE,
  CONSTRAINT fk_game_room_members_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS department_offices (
  department_id BIGINT UNSIGNED NOT NULL,
  position ENUM('chair', 'secretary', 'treasurer') NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  assigned_by BIGINT UNSIGNED NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (department_id, position),
  UNIQUE KEY uq_department_office_member (department_id, user_id),
  INDEX idx_department_office_user (user_id),
  CONSTRAINT fk_department_office_department
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE,
  CONSTRAINT fk_department_office_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_department_office_assigner
    FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
