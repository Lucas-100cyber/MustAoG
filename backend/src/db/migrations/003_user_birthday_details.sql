ALTER TABLE users
  ADD COLUMN date_of_birth DATE NULL AFTER ministry,
  ADD COLUMN birthday_photo LONGTEXT NULL AFTER date_of_birth,
  ADD COLUMN birthday_caption VARCHAR(280) NULL AFTER birthday_photo;
