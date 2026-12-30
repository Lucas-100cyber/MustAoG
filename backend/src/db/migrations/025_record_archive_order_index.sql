CREATE INDEX idx_record_archive_order
  ON record_archive_items (section, archived_at, record_id);
