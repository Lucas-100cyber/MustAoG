CREATE TABLE IF NOT EXISTS member_learning_game_stats (
  user_id BIGINT UNSIGNED NOT NULL,
  game_key VARCHAR(32) NOT NULL,
  xp INT UNSIGNED NOT NULL DEFAULT 0,
  streak INT UNSIGNED NOT NULL DEFAULT 0,
  best_streak INT UNSIGNED NOT NULL DEFAULT 0,
  plays INT UNSIGNED NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, game_key),
  INDEX idx_member_learning_game_user (user_id, updated_at),
  CONSTRAINT fk_member_learning_game_stats_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
