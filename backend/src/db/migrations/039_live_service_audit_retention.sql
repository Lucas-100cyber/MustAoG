ALTER TABLE live_service_audit
  DROP FOREIGN KEY fk_live_service_audit_service,
  MODIFY COLUMN live_service_id BIGINT UNSIGNED NULL;
