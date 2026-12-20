#!/usr/bin/env bash
set -euo pipefail

# Daily PostgreSQL backup to Cloudflare R2 with 30-day local + remote retention
# Cron example (02:30 IST daily):
# 30 21 * * * /var/www/dropply-web/scripts/backup-db.sh >> /var/log/dropply-backup.log 2>&1

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$(dirname "$SCRIPT_DIR")"

if [ -f "$APP_DIR/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  source "$APP_DIR/.env"
  set +a
fi

BACKUP_DIR="/var/backups/dropply-pg"
RETENTION_DAYS=30
TIMESTAMP="$(date -u +%Y%m%d-%H%M%S)"
FILENAME="dropply-db-${TIMESTAMP}.sql.gz"
FILEPATH="${BACKUP_DIR}/${FILENAME}"

mkdir -p "$BACKUP_DIR"

# Strip query params like ?schema=public&connection_limit=5 for pg_dump
PG_DUMP_URL="${DATABASE_URL%%\?*}"

echo "[$(date -u)] Starting PostgreSQL backup..."
pg_dump "$PG_DUMP_URL" | gzip -9 > "$FILEPATH"

if [ ! -s "$FILEPATH" ]; then
  echo "[$(date -u)] ERROR: Backup file is empty!" >&2
  exit 1
fi

# Upload to Cloudflare R2 if AWS CLI & R2 credentials are configured
if command -v aws >/dev/null 2>&1 && [ -n "${R2_ACCOUNT_ID:-}" ] && [ -n "${R2_ACCESS_KEY_ID:-}" ] && [ -n "${R2_SECRET_ACCESS_KEY:-}" ]; then
  R2_ENDPOINT="https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com"
  R2_BUCKET="${R2_PRIVATE_BUCKET:-dropply-private}"

  AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" \
  AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY" \
  aws s3 cp "$FILEPATH" "s3://${R2_BUCKET}/backups/postgres/${FILENAME}" \
    --endpoint-url "$R2_ENDPOINT" \
    --region auto

  echo "[$(date -u)] Uploaded to R2 s3://${R2_BUCKET}/backups/postgres/${FILENAME}"

  # Prune R2 backups older than 30 days
  CUTOFF_DATE="$(date -u -d "-${RETENTION_DAYS} days" +%Y-%m-%dT%H:%M:%S)"
  AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" \
  AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY" \
  aws s3api list-objects-v2 \
    --bucket "$R2_BUCKET" \
    --prefix "backups/postgres/" \
    --endpoint-url "$R2_ENDPOINT" \
    --region auto \
    --query "Contents[?LastModified<='${CUTOFF_DATE}'].Key" \
    --output text | tr '\t' '\n' | while read -r old_key; do
      if [ -n "$old_key" ] && [ "$old_key" != "None" ]; then
        AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" \
        AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY" \
        aws s3 rm "s3://${R2_BUCKET}/${old_key}" \
          --endpoint-url "$R2_ENDPOINT" \
          --region auto
      fi
    done
else
  echo "[$(date -u)] Skipping R2 upload (aws cli or R2 credentials not set)."
fi

# Prune local backups older than 30 days
find "$BACKUP_DIR" -type f -name "dropply-db-*.sql.gz" -mtime +"$RETENTION_DAYS" -delete
echo "[$(date -u)] Backup complete: $FILEPATH"
