-- Mobile number asked at sign-up, only for getting in touch (no SMS, no sign-in by number). Older accounts have none.
ALTER TABLE users ADD COLUMN phone TEXT CHECK (length(phone) <= 16);
