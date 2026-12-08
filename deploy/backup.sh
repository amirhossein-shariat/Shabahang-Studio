#!/bin/sh
# Encrypted (AES-256) pg_dump; keeps 14 days. Restore: see docs/DEPLOY.md
set -eu
f=/backups/shabahang-$(date +%Y%m%d-%H%M).sql.gz.enc
pg_dump -h db -U shabahang shabahang | gzip -9 | openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -pass env:BACKUP_PASSPHRASE -out "$f.tmp"
mv "$f.tmp" "$f"
find /backups -name 'shabahang-*.enc' -mtime +14 -delete
echo "backup ok: $f"
