-- Profile photos (kept in «files», so backups cover them and nothing is deleted) and «online now».
ALTER TABLE files DROP CONSTRAINT files_kind_check;
ALTER TABLE files ADD CONSTRAINT files_kind_check CHECK (kind IN ('attach','voice','receipt','avatar'));
ALTER TABLE users ADD COLUMN avatar_file_id BIGINT REFERENCES files(id);
ALTER TABLE users ADD COLUMN last_active_at TIMESTAMPTZ;
