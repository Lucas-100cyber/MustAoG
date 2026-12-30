ALTER TABLE users
  MODIFY cell_group VARCHAR(100) NULL;

UPDATE users
SET role = 'cell-admin'
WHERE role = 'cell-director';

DELETE FROM cell_leaders
WHERE user_id IN (
  SELECT id FROM users WHERE role = 'cell-admin'
);

UPDATE users
SET cell_group = NULL
WHERE role = 'cell-admin';
