#!/usr/bin/env bash
# One-shot install on a fresh Ubuntu 24.04 server. Safe to re-run: an existing .env is never overwritten.
# Usage (as root):  bash deploy/setup.sh [domain]
set -euo pipefail
trap 'echo "FAILED at line $LINENO: $BASH_COMMAND" >&2' ERR
[ "$(id -u)" = 0 ] || { echo "run as root"; exit 1; }
cd "$(dirname "$0")/.."
DOMAIN="${1:-shabahangstudio.ir}"
export DEBIAN_FRONTEND=noninteractive

echo "== 1/6 packages"
apt-get update -q
apt-get install -y -q docker.io docker-compose-v2 docker-buildx openssl ufw curl

echo "== 2/6 swap (the build needs more than 2GB)"
if ! swapon --show | grep -q .; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "== 3/6 docker registry mirror (Docker Hub refuses Iranian IPs)"
if [ ! -f /etc/docker/daemon.json ]; then
  mkdir -p /etc/docker
  echo '{"registry-mirrors":["https://docker.arvancloud.ir","https://mirror.gcr.io"]}' > /etc/docker/daemon.json
fi
systemctl enable --now docker
systemctl restart docker

echo "== 4/6 secrets"
if [ ! -f .env ]; then
  umask 077
  # hex only: these values are placed inside database URLs
  cat > .env <<ENV
DOMAIN=$DOMAIN
DB_PASSWORD=$(openssl rand -hex 32)
APP_DB_PASSWORD=$(openssl rand -hex 32)
APP_SECRET=$(openssl rand -hex 32)
BACKUP_PASSPHRASE=$(openssl rand -hex 32)
ENV
fi

echo "== 5/6 firewall"
# The port of the current SSH session is the one that must stay open; `sshd -T` can fail (no /run/sshd with
# socket activation) and must not abort the script under `set -e`.
SSH_PORT="$(echo "${SSH_CONNECTION:-}" | awk '{print $4}')"
[ -n "$SSH_PORT" ] || SSH_PORT="$( { sshd -T 2>/dev/null || true; } | awk '/^port /{p=$2} END{print p}')"
ufw default deny incoming
ufw allow "${SSH_PORT:-22}/tcp"
ufw allow 80/tcp
ufw allow 443
ufw --force enable

echo "== 6/6 build and start (several minutes)"
# Build the app image first: `app` and `jobs` reuse it, and Compose would otherwise try to pull it from Docker Hub.
docker compose build migrate
docker compose up -d
docker compose ps
bash deploy/install-auto-update.sh
echo
echo "DONE. Next, create the CEO account:"
echo "  cd $(pwd) && docker compose exec app node --no-warnings tools/create-user.ts --username OWNER --email you@example.com --name 'Your Name' --role ceo"
echo "Keep a private copy of APP_SECRET and BACKUP_PASSPHRASE from $(pwd)/.env"
