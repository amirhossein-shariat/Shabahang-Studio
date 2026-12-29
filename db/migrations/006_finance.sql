-- Bank accounts, customer invoices with their instalments, and the owner's own A4 invoice tool. Nothing is hard-deleted.
CREATE TABLE bank_accounts (
  id         BIGSERIAL PRIMARY KEY,
  data       JSONB       NOT NULL,              -- {label, holder, bank, card, sheba, on}
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- the default destination: one row with client_id 0 for everyone, or one per customer
CREATE TABLE account_defaults (
  client_id  BIGINT PRIMARY KEY,
  account_id BIGINT NOT NULL REFERENCES bank_accounts(id)
);
CREATE TABLE client_invoices (
  id         BIGSERIAL PRIMARY KEY,
  client_id  BIGINT      NOT NULL REFERENCES users(id),
  data       JSONB       NOT NULL,              -- src/lib/finance.ts: InvoiceDoc
  created_by BIGINT      REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
CREATE INDEX client_invoices_client_idx ON client_invoices (client_id);
-- every earlier version of an invoice or an account
CREATE TABLE finance_history (
  id      BIGSERIAL PRIMARY KEY,
  target  TEXT        NOT NULL,
  actor_id BIGINT,
  command TEXT        NOT NULL,
  at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  data    JSONB       NOT NULL
);

-- The owner's A4 invoice tool (CEO only)
CREATE TABLE owner_invoices (
  number     BIGINT PRIMARY KEY,
  data       JSONB       NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
CREATE TABLE owner_docs (
  key        TEXT PRIMARY KEY,                  -- settings | contacts
  data       JSONB       NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
