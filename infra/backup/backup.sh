#!/usr/bin/env bash
# backup.sh — the LCG media-agent nightly backup (Step 5)
# =============================================================================
#   pg_dump all app DBs  ->  restic backup  ->  restic forget/prune
#
# Deployed to: ~/opt/web/media/backup/backup.sh   (rsync from repo infra/backup/)
# Runs via the deploying account's cron at 03:30 — no sudo anywhere.
# Repo: <media-mount>/backups/restic   (restic, encrypted with its password)
# BASE resolves from LCG_DATA_ROOT in the deploy .env, so the tracked copy
# stays machine-generic — rsyncing it over the deployed one is safe.
#
# Contents of a snapshot:
#   ~/opt/web/media/                     compose + .env (mode 600) + init + dumps
#   <media-mount>/services/n8n/config     <- n8n ENCRYPTION KEY (crown jewel)
#   <media-mount>/services/postiz-config
#   <media-mount>/{captures,media,derivatives}   (masters, grows over time)
# Deliberately NOT backed up: raw pg cluster (restored from dumps), redis
# (queues rebuild), postiz-uploads + derivatives outputs (transient).
#
# Space cap (repo lives on the media mount): WARN at 5 GiB, REFUSE at 8 GiB.
# Retention: 7 daily / 4 weekly / 6 monthly, then prune.
# =============================================================================
set -euo pipefail

MEDIA="$HOME/opt/web/media"
BKDIR="$MEDIA/backup"
# BASE = the media mount (LCG_DATA_ROOT's parent), sourced from the deploy .env
set -a; . "$MEDIA/.env"; set +a
BASE="$(dirname "${LCG_DATA_ROOT:?LCG_DATA_ROOT missing — set it in $MEDIA/.env}")"
REPO="$BASE/backups/restic"
PWFILE="$BKDIR/.restic-key"
DUMPS="$BKDIR/dumps"
LOGTAG="[lcg-backup]"
WARN_BYTES=$((5 * 1024 * 1024 * 1024))
MAX_BYTES=$((8 * 1024 * 1024 * 1024))
KEEP_DAILY=7
KEEP_WEEKLY=4
KEEP_MONTHLY=6

# restic: prefer the vendored static binary, fall back to PATH
if [ -x "$BKDIR/bin/restic" ]; then RESTIC="$BKDIR/bin/restic"; else RESTIC="$(command -v restic)"; fi

export RESTIC_REPOSITORY="$REPO"
export RESTIC_PASSWORD_FILE="$PWFILE"

# Log a timestamped line with the backup tag.
say() { echo "$LOGTAG $(date '+%F %T') $*"; }

# --- single instance ---------------------------------------------------------
mkdir -p "$DUMPS"
exec 9>"$BKDIR/lock"
flock -n 9 || { say "already running — skipping"; exit 0; }

# --- cap guard ---------------------------------------------------------------
if [ -d "$REPO/data" ]; then
  size=$(du -sb "$REPO" | cut -f1)
  say "repo usage: $(du -sh "$REPO" | cut -f1)"
  if [ "$size" -gt "$MAX_BYTES" ]; then say "REFUSING: repo exceeds 8 GiB cap — prune manually"; exit 1; fi
  if [ "$size" -gt "$WARN_BYTES" ]; then say "WARNING: repo exceeds 5 GiB"; fi
fi

# --- 1) database dumps (custom format, restorable via pg_restore) ------------
for db in postiz n8n temporal temporal_visibility; do
  if docker exec postgres pg_dump -U lcg -Fc -d "$db" > "$DUMPS/$db.dump" 2>"$DUMPS/$db.err"; then
    say "dump $db OK ($(du -h "$DUMPS/$db.dump" | cut -f1))"
  else
    say "dump $db FAILED:"; cat "$DUMPS/$db.err"; exit 1
  fi
done
find "$DUMPS" -name '*.dump' -mtime +7 -delete   # restic keeps the history

# --- 2) restic backup --------------------------------------------------------
"$RESTIC" backup \
  "$MEDIA" \
  "$BASE/services/n8n/config" \
  "$BASE/services/postiz-config" \
  "$BASE/captures" \
  "$BASE/media" \
  "$BASE/derivatives" \
  --tag lcg-nightly 2>&1 | grep -E 'snapshot|Files:|Added|processed' | tail -5

# --- 3) retention ------------------------------------------------------------
"$RESTIC" forget \
  --keep-daily "$KEEP_DAILY" --keep-weekly "$KEEP_WEEKLY" --keep-monthly "$KEEP_MONTHLY" \
  --prune 2>&1 | tail -3

say "backup complete"
