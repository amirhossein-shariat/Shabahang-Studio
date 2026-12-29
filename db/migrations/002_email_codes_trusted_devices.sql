-- 6-digit e-mail codes (sign-up confirmation, password reset): one live code per user and purpose, keyed hash only.
CREATE TABLE email_codes (
  user_id    BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose    TEXT        NOT NULL CHECK (purpose IN ('verify_email','reset_password')),
  code_hash  TEXT        NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts   INT         NOT NULL DEFAULT 0,
  used_at    TIMESTAMPTZ,
  PRIMARY KEY (user_id, purpose)
);

-- "Remember this device for 30 days": skips the authenticator code (never the password).
-- fingerprint ties the trust to the current password and 2FA secret, so changing either cancels it.
CREATE TABLE trusted_devices (
  id          BIGSERIAL PRIMARY KEY,
  token_hash  TEXT        NOT NULL UNIQUE,
  user_id     BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  fingerprint TEXT        NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  ip          TEXT,
  user_agent  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX trusted_devices_user_idx ON trusted_devices (user_id);
