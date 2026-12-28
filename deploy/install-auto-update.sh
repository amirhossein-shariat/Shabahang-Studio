#!/usr/bin/env bash
# Installs the timer that runs deploy/auto-update.sh every 5 minutes. Run once, as root; safe to re-run.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "run as root"; exit 1; }
repo="$(cd "$(dirname "$0")/.." && pwd)"
cat > /etc/systemd/system/shabahang-update.service <<UNIT
[Unit]
Description=Deploy new commits of Shabahang Studio
After=network-online.target docker.service
Wants=network-online.target

[Service]
Type=oneshot
Environment=HOME=/root
ExecStart=/usr/bin/env bash $repo/deploy/auto-update.sh
UNIT
cat > /etc/systemd/system/shabahang-update.timer <<UNIT
[Unit]
Description=Check for new commits every 5 minutes

[Timer]
OnBootSec=3min
OnUnitInactiveSec=5min

[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload
systemctl enable --now shabahang-update.timer
echo "AUTO-UPDATE ON (log: journalctl -u shabahang-update)"
