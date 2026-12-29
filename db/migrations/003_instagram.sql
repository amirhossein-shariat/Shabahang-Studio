-- Phase 2: Instagram workspaces (executor desk + customer section). Nothing is hard-deleted:
-- ending a package sets ended_at, content is soft-deleted inside the document, and previous versions are kept in ig_history.
CREATE TABLE ig_workspaces (
  id          BIGSERIAL PRIMARY KEY,
  client_id   BIGINT      NOT NULL REFERENCES users(id),
  plan        TEXT        NOT NULL CHECK (plan IN ('bronze','silver','gold')),
  months      INT         NOT NULL CHECK (months IN (1,3,6,12)),
  start_date  TEXT        NOT NULL,                    -- Jalali "1405-10-8"
  data        JSONB       NOT NULL,                    -- the workspace document (src/lib/ig/model.ts: IgClient)
  rev         BIGINT      NOT NULL DEFAULT 1,
  created_by  BIGINT      REFERENCES users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at    TIMESTAMPTZ
);
CREATE UNIQUE INDEX ig_workspaces_one_active ON ig_workspaces (client_id) WHERE ended_at IS NULL;

-- Which executors may open which workspace (admin and CEO may open all).
CREATE TABLE ig_staff (
  workspace_id BIGINT NOT NULL REFERENCES ig_workspaces(id),
  user_id      BIGINT NOT NULL REFERENCES users(id),
  PRIMARY KEY (workspace_id, user_id)
);

-- The document as it was BEFORE a change (version history / recovery from mistakes or sabotage).
CREATE TABLE ig_history (
  id           BIGSERIAL PRIMARY KEY,
  workspace_id BIGINT      NOT NULL REFERENCES ig_workspaces(id),
  rev          BIGINT      NOT NULL,
  actor_id     BIGINT,
  command      TEXT        NOT NULL,
  at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  data         JSONB       NOT NULL
);
CREATE INDEX ig_history_ws_idx ON ig_history (workspace_id, id DESC);

-- In-panel notifications.
CREATE TABLE panel_notes (
  id           BIGSERIAL PRIMARY KEY,
  user_id      BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  workspace_id BIGINT      REFERENCES ig_workspaces(id),
  text         TEXT        NOT NULL,
  link         TEXT,
  sticky       BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at      TIMESTAMPTZ
);
CREATE INDEX panel_notes_user_idx ON panel_notes (user_id, id DESC);
