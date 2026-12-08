#!/bin/sh
# Usage: BACKUP_PASSPHRASE=... sh deploy/restore.sh deploy/backups/shabahang-XXXX.sql.gz.enc
# Restores into the running compose database (stop the app first: docker compose stop app). Test this monthly on a spare server.
set -eu
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass env:BACKUP_PASSPHRASE -in "$1" | gunzip | docker compose exec -T db psql -U shabahang -d shabahang -v ON_ERROR_STOP=1
