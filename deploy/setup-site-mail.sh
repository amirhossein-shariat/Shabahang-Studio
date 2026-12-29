#!/usr/bin/env bash
# Connects the website's automatic emails to our own mail server. Run once on the server.
# Creates noreply@DOMAIN with a random password that goes straight into .env (never shown).
set -euo pipefail
cd "$(dirname "$0")/.."
DOMAIN=$(grep '^DOMAIN=' .env | cut -d= -f2- | tr -d '"')
[ -n "$DOMAIN" ] || { echo "DOMAIN missing in .env"; exit 1; }
if grep -qE '^SMTP_HOST=[^ #]+' .env; then
  echo "SMTP is already configured in .env; only testing."
else
  addr="noreply@$DOMAIN"
  pass=$(openssl rand -hex 24)
  if docker compose exec -T mail setup email list | grep -q "$addr"; then
    docker compose exec -T mail setup email update "$addr" "$pass"
  else
    docker compose exec -T mail setup email add "$addr" "$pass"
  fi
  umask 077
  { grep -v '^SMTP_' .env; printf 'SMTP_HOST=mail.%s\nSMTP_PORT=465\nSMTP_SECURE=1\nSMTP_USER=%s\nSMTP_PASS=%s\nSMTP_FROM=%s\n' "$DOMAIN" "$addr" "$pass" "$addr"; } > .env.new
  mv .env.new .env
  docker compose up -d app jobs
fi
sleep 20
docker compose exec -T app node -e '
const e = process.env;
require("nodemailer").createTransport({ host: e.SMTP_HOST, port: Number(e.SMTP_PORT), secure: e.SMTP_SECURE === "1", auth: { user: e.SMTP_USER, pass: e.SMTP_PASS }, connectionTimeout: 15000 })
  .verify().then(() => console.log("OK: the website can send email."), (x) => { console.log("FAILED:", x.message); process.exit(1); });
'
