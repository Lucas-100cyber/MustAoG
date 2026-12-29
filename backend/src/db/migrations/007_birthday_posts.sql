CREATE TABLE IF NOT EXISTS birthday_posts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  birthday_date DATE NOT NULL,
  member_name VARCHAR(120) NOT NULL,
  photo LONGTEXT NULL,
  caption VARCHAR(280) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_birthday_post_user_date (user_id, birthday_date),
  INDEX idx_birthday_post_date (birthday_date, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
