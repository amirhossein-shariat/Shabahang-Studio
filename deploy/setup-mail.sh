#!/usr/bin/env bash
# One-shot mail setup. Safe to re-run. Usage (as root):  bash deploy/setup-mail.sh [extra-name ...]
# Creates info@DOMAIN (plus any extra names, e.g. "amirhossein") and asks you to type each mailbox password.
set -euo pipefail
trap 'echo "FAILED at line $LINENO: $BASH_COMMAND" >&2' ERR
[ "$(id -u)" = 0 ] || { echo "run as root"; exit 1; }
cd "$(dirname "$0")/.."
[ -f .env ] || { echo ".env not found"; exit 1; }
DOMAIN="$(sed -n 's/^DOMAIN=//p' .env)"
files=(-f docker-compose.yml -f docker-compose.mail.yml)
dc() { docker compose "${files[@]}" "$@"; }

echo "== 1/5 firewall"
for p in 25 465 587 993; do ufw allow "$p/tcp" >/dev/null; done

echo "== 2/5 can this server send mail? (outbound port 25)"
if timeout 10 bash -c '</dev/tcp/gmail-smtp-in.l.google.com/25' 2>/dev/null; then out25=open; else out25=blocked; fi
echo "outbound 25: $out25"

echo "== 3/5 certificate for mail.$DOMAIN"
docker compose up -d caddy
cert="/data/caddy/certificates/acme-v02.api.letsencrypt.org-directory/mail.$DOMAIN/mail.$DOMAIN.crt"
for i in $(seq 1 36); do docker compose exec -T caddy test -f "$cert" && break; sleep 5; done
docker compose exec -T caddy test -f "$cert" || { echo "no certificate yet for mail.$DOMAIN; run this script again in a few minutes"; exit 1; }

echo "== 4/5 mailboxes"
dc pull mail
for name in info "$@"; do
  if dc run --rm --no-deps -T mail setup email list 2>/dev/null | grep -q "$name@$DOMAIN"; then
    echo "$name@$DOMAIN already exists"
  else
    echo "Type a NEW password for $name@$DOMAIN (nothing is shown while you type):"
    dc run --rm --no-deps mail setup email add "$name@$DOMAIN"
  fi
done

echo "== 5/5 start and signing key (DKIM)"
dc up -d mail mail-backup
sleep 20
key="/tmp/docker-mailserver/opendkim/keys/$DOMAIN/mail.txt"
if ! dc exec -T mail test -f "$key"; then
  dc exec -T mail setup config dkim keysize 2048 domain "$DOMAIN"
  # A plain restart does not reload the new key into OpenDKIM; recreate the container.
  dc up -d --force-recreate mail
fi
# From now on every `docker compose` command (including automatic deploys) includes the mail services.
grep -q '^COMPOSE_FILE=' .env || echo 'COMPOSE_FILE=docker-compose.yml:docker-compose.mail.yml' >> .env

# Public values only (they belong in DNS anyway); readable at https://mail.DOMAIN/status.txt
{
  echo "outbound25=$out25"
  echo "dkim=$(dc exec -T mail cat "$key" | grep -o '"[^"]*"' | tr -d '"\n')"
} > deploy/mail-public/status.txt
chmod 644 deploy/mail-public/status.txt
dc ps mail
echo "DONE. outbound 25: $out25"
