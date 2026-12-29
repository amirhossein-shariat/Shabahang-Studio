-- Projects (stages, reports, deliveries, rating) and in-panel messages. Nothing is hard-deleted.
CREATE TABLE projects (
  id          BIGSERIAL PRIMARY KEY,
  client_id   BIGINT      NOT NULL REFERENCES users(id),
  title       TEXT        NOT NULL,
  service     TEXT        NOT NULL,
  data        JSONB       NOT NULL,                    -- src/lib/projects.ts: ProjectDoc
  rev         BIGINT      NOT NULL DEFAULT 1,
  created_by  BIGINT      REFERENCES users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at  TIMESTAMPTZ
);
CREATE INDEX projects_client_idx ON projects (client_id);

CREATE TABLE project_staff (
  project_id BIGINT NOT NULL REFERENCES projects(id),
  user_id    BIGINT NOT NULL REFERENCES users(id),
  PRIMARY KEY (project_id, user_id)
);

-- The project as it was BEFORE a change.
CREATE TABLE project_history (
  id         BIGSERIAL PRIMARY KEY,
  project_id BIGINT      NOT NULL REFERENCES projects(id),
  rev        BIGINT      NOT NULL,
  actor_id   BIGINT,
  command    TEXT        NOT NULL,
  at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  data       JSONB       NOT NULL
);
CREATE INDEX project_history_idx ON project_history (project_id, id DESC);

ALTER TABLE panel_notes ADD COLUMN project_id BIGINT REFERENCES projects(id);

-- One thread per pair of people (u1 < u2). Messages cannot be edited or removed.
CREATE TABLE messages (
  id         BIGSERIAL PRIMARY KEY,
  u1         BIGINT      NOT NULL REFERENCES users(id),
  u2         BIGINT      NOT NULL REFERENCES users(id),
  sender_id  BIGINT      NOT NULL,
  body       TEXT        NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  seen_at    TIMESTAMPTZ,
  CHECK (u1 < u2),
  CHECK (sender_id IN (u1, u2))
);
CREATE INDEX messages_pair_idx ON messages (u1, u2, id);
CREATE INDEX messages_u2_idx ON messages (u2);

CREATE FUNCTION messages_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.id = OLD.id AND NEW.u1 = OLD.u1 AND NEW.u2 = OLD.u2 AND NEW.sender_id = OLD.sender_id
     AND NEW.body = OLD.body AND NEW.created_at = OLD.created_at THEN
    RETURN NEW;                                       -- only «seen» may change
  END IF;
  RAISE EXCEPTION 'messages are permanent';
END $$;
CREATE TRIGGER messages_permanent BEFORE UPDATE OR DELETE ON messages FOR EACH ROW EXECUTE FUNCTION messages_guard();
