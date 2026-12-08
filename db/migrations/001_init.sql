-- Shabahang Studio: phase 1 schema (accounts, sessions, security, audit, contact, outbox).
-- Rules from CLAUDE.md: nothing is silently lost (soft delete), audit log is append-only, secrets never stored in plain text.

CREATE TABLE users (
  id               BIGSERIAL PRIMARY KEY,
  username         TEXT        NOT NULL,                       -- as typed (display)
  username_lower   TEXT        NOT NULL UNIQUE,                -- uniqueness key
  email            TEXT        NOT NULL,
  email_lower      TEXT        NOT NULL UNIQUE,
  email_verified_at TIMESTAMPTZ,
  display_name     TEXT        NOT NULL,
  password_hash    TEXT        NOT NULL,
  role             TEXT        NOT NULL DEFAULT 'client' CHECK (role IN ('client','staff','admin','ceo')),
  status           TEXT        NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','disabled')),
  totp_secret_enc  TEXT,                                       -- AES-256-GCM encrypted (see src/server/crypto.ts)
  totp_enabled_at  TIMESTAMPTZ,
  totp_last_step   BIGINT,                                     -- replay protection: last accepted 30s step
  must_change_password BOOLEAN NOT NULL DEFAULT FALSE,         -- true after an admin-issued temporary password
  failed_logins    INT         NOT NULL DEFAULT 0,
  last_login_at    TIMESTAMPTZ,
  last_login_ip    TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at       TIMESTAMPTZ                                  -- soft delete (only the CEO may set it)
);
CREATE INDEX users_status_idx ON users (status, created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE sessions (
  id           BIGSERIAL PRIMARY KEY,
  token_hash   TEXT        NOT NULL UNIQUE,                    -- sha256 of the cookie token; the token itself is never stored
  user_id      BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at   TIMESTAMPTZ NOT NULL,                           -- absolute expiry
  ip           TEXT,
  user_agent   TEXT,
  revoked_at   TIMESTAMPTZ
);
CREATE INDEX sessions_user_idx ON sessions (user_id) WHERE revoked_at IS NULL;

-- One-time tokens: email verification and password reset. Only the hash is stored.
CREATE TABLE email_tokens (
  id         BIGSERIAL PRIMARY KEY,
  user_id    BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose    TEXT        NOT NULL CHECK (purpose IN ('verify_email','reset_password')),
  token_hash TEXT        NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Every login / signup / reset attempt, for lockout and rate limiting (pruned by tools/maintenance).
CREATE TABLE attempts (
  id         BIGSERIAL PRIMARY KEY,
  kind       TEXT        NOT NULL,                              -- login | signup | forgot | contact | totp
  subject    TEXT,                                              -- lower-cased username / email, may be null
  ip         TEXT        NOT NULL,
  ok         BOOLEAN     NOT NULL,
  at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX attempts_ip_idx ON attempts (kind, ip, at DESC);
CREATE INDEX attempts_subject_idx ON attempts (kind, subject, at DESC);

-- Append-only, hash-chained audit log: who, when, what, on what. Cannot be updated or deleted (trigger below).
CREATE TABLE audit_log (
  id         BIGSERIAL PRIMARY KEY,
  at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  actor_id   BIGINT,
  action     TEXT        NOT NULL,
  target     TEXT,
  ip         TEXT,
  meta       JSONB       NOT NULL DEFAULT '{}'::jsonb,
  prev_hash  TEXT        NOT NULL,
  hash       TEXT        NOT NULL
);
CREATE INDEX audit_at_idx ON audit_log (at DESC);
CREATE TABLE audit_head (id INT PRIMARY KEY CHECK (id = 1), last_hash TEXT NOT NULL);
INSERT INTO audit_head VALUES (1, 'GENESIS');

CREATE FUNCTION audit_immutable() RETURNS trigger AS $$
BEGIN RAISE EXCEPTION 'audit_log is append-only'; END; $$ LANGUAGE plpgsql;
CREATE TRIGGER audit_no_update BEFORE UPDATE OR DELETE ON audit_log FOR EACH ROW EXECUTE FUNCTION audit_immutable();
CREATE TRIGGER audit_no_truncate BEFORE TRUNCATE ON audit_log FOR EACH STATEMENT EXECUTE FUNCTION audit_immutable();

-- Contact form messages (never lost: status only moves forward, no hard delete from the app).
CREATE TABLE contact_messages (
  id         BIGSERIAL PRIMARY KEY,
  name       TEXT        NOT NULL,
  reach      TEXT        NOT NULL,
  service    TEXT,
  message    TEXT        NOT NULL,
  lang       TEXT,
  ip         TEXT,
  status     TEXT        NOT NULL DEFAULT 'new' CHECK (status IN ('new','read','answered','archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Outgoing e-mail queue: written first, sent after; failures stay visible and can be retried.
CREATE TABLE outbox (
  id         BIGSERIAL PRIMARY KEY,
  to_addr    TEXT        NOT NULL,
  subject    TEXT        NOT NULL,
  body       TEXT        NOT NULL,
  status     TEXT        NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','sent','failed')),
  tries      INT         NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  sent_at    TIMESTAMPTZ
);
CREATE INDEX outbox_status_idx ON outbox (status, created_at);
