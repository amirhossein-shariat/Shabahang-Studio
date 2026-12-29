#!/bin/sh
# Encrypted (AES-256) archive of mail data; keeps 7 days.
# Open with: openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass env:BACKUP_PASSPHRASE -in FILE | tar xz
set -eu
f=/backups/mail-$(date +%Y%m%d-%H%M).tar.gz.enc
if tar -C /src -czf /tmp/mail.tgz . ; then
  openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -pass env:BACKUP_PASSPHRASE -in /tmp/mail.tgz -out "$f.tmp"
  mv "$f.tmp" "$f"
  echo "mail backup ok: $f"
fi
rm -f /tmp/mail.tgz
find /backups -name 'mail-*.enc' -mtime +7 -delete
