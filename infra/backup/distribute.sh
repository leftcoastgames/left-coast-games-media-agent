#!/usr/bin/env bash
# distribute.sh — copy the newest restic snapshot to the secondaries
# (Cloudflare R2 + the laptop), keep the 3 most recent per remote.
# Free-tier guard: abort if the local repo exceeds MAX_MB (R2 free = 10 GB;
# this script can never push you past it).
#
# Deployed to: ~/opt/web/media/backup/distribute.sh  (rsync from repo infra/backup/)
# Runs via the deploying account's cron at 04:00. Fail-soft by design: a
# failed leg logs and the script continues, so `set -e` stays off. Secrets
# come from shared/r2.env — never committed.
set -u

MEDIA="$HOME/opt/web/media"
BK="$MEDIA/backup"
KEY="$BK/.restic-key"
LOG="$BK/distribute.log"
MAX_MB=5000
KEEP=3
LAPTOP_SSH="${LAPTOP_SSH:-laptop}"
# BASE = the media mount (LCG_DATA_ROOT's parent), sourced from the deploy .env
set -a; . "$MEDIA/.env"; set +a
REPO="$(dirname "${LCG_DATA_ROOT:?LCG_DATA_ROOT missing — set it in $MEDIA/.env}")/backups/restic"

# restic: prefer the vendored static binary, fall back to PATH
if [ -x "$BK/bin/restic" ]; then RESTIC="$BK/bin/restic"; else RESTIC="$(command -v restic)"; fi

# Append a timestamped line to the distribute log.
log(){ echo "$(date '+%F %T') $*" >> "$LOG"; }
log "=== distribute start"
size=$(du -sm "$REPO" 2>/dev/null | cut -f1)
if [ "${size:-0}" -gt "$MAX_MB" ]; then
  log "ABORT: repo ${size}MB exceeds the ${MAX_MB}MB free-tier guard"
  exit 1
fi
set -a; . "$HOME/projects/shared/r2.env" 2>/dev/null; set +a
export AWS_ACCESS_KEY_ID="${R2_ACCESS_KEY_ID:-}" AWS_SECRET_ACCESS_KEY="${R2_SECRET_ACCESS_KEY:-}"
export RESTIC_PASSWORD_FILE="$KEY"
SID=$("$RESTIC" snapshots -r "$REPO" --latest 1 --json </dev/null 2>/dev/null | python3 -c 'import sys,json;print(json.load(sys.stdin)[0]["short_id"])' 2>/dev/null)
if [ -z "$SID" ]; then log "ABORT: no snapshot to distribute"; exit 1; fi
log "distributing snapshot $SID"

dest_r2="s3:${R2_ENDPOINT:?}/${R2_BUCKET:?}"
if "$RESTIC" copy --from-repo "$REPO" --from-password-file "$KEY" -r "$dest_r2" "$SID" --retry-lock 900s </dev/null >> "$LOG" 2>&1; then
  RESTIC_PASSWORD_FILE="$KEY" "$RESTIC" forget -r "$dest_r2" --keep-last "$KEEP" --prune </dev/null >> "$LOG" 2>&1
  log "R2: copied + forget --keep-last $KEEP ok"
else
  log "R2: copy FAILED"
fi

if timeout 10 ssh -o BatchMode=yes -o ConnectTimeout=8 "$LAPTOP_SSH" true 2>/dev/null; then
  dest_lp="sftp:$LAPTOP_SSH:$HOME/projects/shared/backups/restic"
  if "$RESTIC" copy --from-repo "$REPO" --from-password-file "$KEY" -r "$dest_lp" "$SID" --retry-lock 900s </dev/null >> "$LOG" 2>&1; then
    RESTIC_PASSWORD_FILE="$KEY" "$RESTIC" forget -r "$dest_lp" --keep-last "$KEEP" --prune </dev/null >> "$LOG" 2>&1
    log "laptop: copied + forget --keep-last $KEEP ok"
  else
    log "laptop: copy FAILED"
  fi
else
  log "laptop: unreachable — skipped (catches the next night)"
fi

# PC leg: add a third sftp destination when that machine rejoins the tailnet.
log "=== distribute done"
