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
key="$target"
# Notes and documents alone change nothing on the site: take them without a rebuild
last="$(cat "$state" 2>/dev/null || true)"
if [ -n "$last" ] && git diff --quiet "$last" "$target" -- . ':!docs' ':!*.md' 2>/dev/null; then
  git merge -q --ff-only "$target"; echo "$target" > "$state"; echo "documents only, no rebuild"; exit 0
fi
# Give up after 3 failed attempts (network hiccups get retried, broken code does not loop forever)
[ "$(grep -c "$key" "$failed" 2>/dev/null || true)" -ge 3 ] 2>/dev/null && exit 0
trap 'echo "$key" >> "$failed"; echo "deploy of $key FAILED" >&2' ERR
echo "deploying $key"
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
