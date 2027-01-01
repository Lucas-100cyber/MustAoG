ALTER TABLE live_service_participants
  ADD COLUMN can_share_screen TINYINT(1) NOT NULL DEFAULT 0;
