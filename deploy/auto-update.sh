#!/usr/bin/env bash
# Pull-based deploy, run by a systemd timer: when the checked-out branch moves on GitHub, or the CEO publishes new
# texts from the panel («مدیریت صفحات»), rebuild and restart.
# The image is built before anything is replaced, so a failed build leaves the running site untouched.
set -euo pipefail
cd "$(dirname "$0")/.."
exec 9>/run/lock/shabahang-update.lock
flock -n 9 || exit 0
state=.git/shabahang-deployed
failed=.git/shabahang-failed
content_state=.git/shabahang-content
db() { docker compose exec -T db psql -U shabahang -d shabahang -Atc "$1" </dev/null; }
branch="$(git rev-parse --abbrev-ref HEAD)"
# GitHub being unreachable must not hold back publishing
if git fetch -q origin "$branch"; then target="$(git rev-parse FETCH_HEAD)"; else target="$(git rev-parse HEAD)"; fi
live="$(cat "$content_state" 2>/dev/null || echo 0)"
# Latest published release; if the database cannot be asked (or has no such table yet) nothing changes
release="$(db 'SELECT COALESCE(max(id),0) FROM content_releases' 2>/dev/null || true)"
[[ "$release" =~ ^[0-9]+$ ]] || release="$live"
[ "$(cat "$state" 2>/dev/null || true)" = "$target" ] && [ "$release" = "$live" ] && exit 0
key="$target:$release"
# Give up after 3 failed attempts (network hiccups get retried, broken code does not loop forever)
[ "$(grep -c "$key" "$failed" 2>/dev/null || true)" -ge 3 ] 2>/dev/null && exit 0
trap 'echo "$key" >> "$failed"; echo "deploy of $key FAILED" >&2' ERR
echo "deploying $key"
caddy_before="$(sha256sum Caddyfile)"
git merge -q --ff-only "$target"
mkdir -p content
if [ "$release" != 0 ] && { [ "$release" != "$live" ] || [ ! -f content/published.json ]; }; then
  db "SELECT json_build_object('release', id, 'date', to_char(at, 'YYYY-MM-DD'), 'patch', patch, 'pages', pages) FROM content_releases WHERE id = $release" > content/published.json.tmp
  [ -s content/published.json.tmp ]
  mv content/published.json.tmp content/published.json
fi
if ! docker compose build migrate; then
  # A release that does not build must not hold back code updates: try again with the last texts that did
  [ "$release" != "$live" ] # same texts as before: then the code itself is broken, and the trap records it
  echo "build failed with release $release, retrying with release $live" >&2
  echo "$key" >> "$failed"
  rm -f content/published.json
  [ ! -f content/published.ok.json ] || cp content/published.ok.json content/published.json
  docker compose build migrate
  release="$live"
fi
[ ! -f content/published.json ] || cp content/published.json content/published.ok.json
docker compose up -d
[ "$caddy_before" = "$(sha256sum Caddyfile)" ] || docker compose up -d --force-recreate caddy
echo "$target" > "$state"
echo "$release" > "$content_state"
[ "$key" != "$target:$release" ] || rm -f "$failed"
docker image prune -f >/dev/null || true
docker builder prune -f --filter until=168h >/dev/null || true
echo "deployed $target (texts: release $release)"
