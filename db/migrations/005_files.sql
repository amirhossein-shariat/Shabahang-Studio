-- Attachments, voice messages and payment receipts. Kept in the database so the encrypted backups cover them.
CREATE TABLE files (
  id         BIGSERIAL PRIMARY KEY,
  owner_id   BIGINT      NOT NULL REFERENCES users(id),
  kind       TEXT        NOT NULL CHECK (kind IN ('attach','voice','receipt')),
  name       TEXT        NOT NULL,
  mime       TEXT        NOT NULL,
  size       INTEGER     NOT NULL CHECK (size BETWEEN 1 AND 3145728),
  data       BYTEA       NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX files_owner_idx ON files (owner_id, created_at);

ALTER TABLE messages ADD COLUMN file_id BIGINT REFERENCES files(id);
CREATE UNIQUE INDEX messages_file_idx ON messages (file_id) WHERE file_id IS NOT NULL;

CREATE OR REPLACE FUNCTION messages_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.id = OLD.id AND NEW.u1 = OLD.u1 AND NEW.u2 = OLD.u2 AND NEW.sender_id = OLD.sender_id
     AND NEW.body = OLD.body AND NEW.created_at = OLD.created_at AND NEW.file_id IS NOT DISTINCT FROM OLD.file_id THEN
    RETURN NEW;                                       -- only «seen» may change
  END IF;
  RAISE EXCEPTION 'messages are permanent';
END $$;
