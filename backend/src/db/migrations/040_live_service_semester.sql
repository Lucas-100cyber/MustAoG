ALTER TABLE live_services
  ADD COLUMN semester VARCHAR(80) NULL;

UPDATE live_services ls
JOIN academic_semesters s ON s.is_active = TRUE
SET ls.semester = s.name;
