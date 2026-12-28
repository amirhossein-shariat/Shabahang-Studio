#!/usr/bin/env bash
# Pull-based deploy, run by a systemd timer: when the checked-out branch moves on GitHub, rebuild and restart.
# The image is built before anything is replaced, so a failed build leaves the running site untouched.
set -euo pipefail
cd "$(dirname "$0")/.."
exec 9>/run/lock/shabahang-update.lock
flock -n 9 || exit 0
state=.git/shabahang-deployed
failed=.git/shabahang-failed
branch="$(git rev-parse --abbrev-ref HEAD)"
git fetch -q origin "$branch"
target="$(git rev-parse FETCH_HEAD)"
[ "$(cat "$state" 2>/dev/null || true)" = "$target" ] && exit 0
# Give up on a commit after 3 failed attempts (network hiccups get retried, broken code does not loop forever)
[ "$(grep -c "$target" "$failed" 2>/dev/null || true)" -ge 3 ] 2>/dev/null && exit 0
trap 'echo "$target" >> "$failed"; echo "deploy of $target FAILED" >&2' ERR
echo "deploying $target"
caddy_before="$(sha256sum Caddyfile)"
git merge -q --ff-only "$target"
docker compose build migrate
docker compose up -d
[ "$caddy_before" = "$(sha256sum Caddyfile)" ] || docker compose up -d --force-recreate caddy
echo "$target" > "$state"
rm -f "$failed"
docker image prune -f >/dev/null || true
docker builder prune -f --filter until=168h >/dev/null || true
echo "deployed $target"
