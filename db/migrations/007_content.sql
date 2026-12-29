-- «مدیریت صفحات»: the CEO's draft, saved versions and published releases. Releases and versions are only ever added.
-- JSON (not JSONB) on purpose: the order of the fields is the order the editor shows them in.
CREATE TABLE content_draft (
  id         INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  data       JSON       NOT NULL,              -- {sources: changed sources, custom: new pages}
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE content_versions (
  id      BIGSERIAL PRIMARY KEY,
  at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  actor_id BIGINT,
  note    TEXT        NOT NULL,
  changes INT         NOT NULL DEFAULT 0,
  data    JSON       NOT NULL                  -- {sources: all sources, custom}
);
CREATE TABLE content_releases (
  id      BIGSERIAL PRIMARY KEY,
  at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  actor_id BIGINT,
  patch   JSON       NOT NULL,                 -- everything that differs from the texts in the code
  pages   JSON       NOT NULL,                 -- published new pages
  custom  JSON       NOT NULL                  -- the same pages as the editor keeps them
);
