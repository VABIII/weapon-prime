#!/usr/bin/env bash
# CLM warm sync: prod Postgres dump + MinIO filesystem mirror → /srv/clm/mirror
set -euo pipefail

ENV_FILE="${ENV_FILE:-/etc/clm/warm-sync.env}"
if [[ -f "$ENV_FILE" ]]; then
  # shellcheck source=/dev/null
  source "$ENV_FILE"
fi

POSTGRES_CONTAINER="${POSTGRES_CONTAINER:-cable-db}"
POSTGRES_USER="${POSTGRES_USER:-vern}"
POSTGRES_DB="${POSTGRES_DB:-cabledb}"
PROD_MINIO_PATH="${PROD_MINIO_PATH:-/srv/clm/prod/minio}"
MIRROR_PG_PATH="${MIRROR_PG_PATH:-/srv/clm/mirror/pg}"
MIRROR_MINIO_PATH="${MIRROR_MINIO_PATH:-/srv/clm/mirror/minio}"
SYNC_STATUS_FILE="${SYNC_STATUS_FILE:-/srv/clm/mirror/last_sync.json}"
DUMP_RETENTION_DAYS="${DUMP_RETENTION_DAYS:-7}"

log() { echo "[clm-warm-sync] $(date -Iseconds) $*"; }

mkdir -p "$MIRROR_PG_PATH" "$MIRROR_MINIO_PATH"
STARTED_AT="$(date -Iseconds)"
TS="$(date +%Y%m%d_%H%M%S)"
DUMP_FILE="$MIRROR_PG_PATH/cabledb_${TS}.dump"
PG_OK=false
MINIO_OK=false
PG_BYTES=0
MINIO_BYTES=0

log "Starting warm sync"

if docker ps --format '{{.Names}}' | grep -qx "$POSTGRES_CONTAINER"; then
  if docker exec "$POSTGRES_CONTAINER" pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB" > "$DUMP_FILE"; then
    PG_OK=true
    PG_BYTES="$(wc -c < "$DUMP_FILE" | tr -d ' ')"
    log "Postgres dump OK: $DUMP_FILE ($PG_BYTES bytes)"
    find "$MIRROR_PG_PATH" -name 'cabledb_*.dump' -mtime +"$DUMP_RETENTION_DAYS" -delete 2>/dev/null || true
  else
    log "ERROR: pg_dump failed"
    rm -f "$DUMP_FILE"
  fi
else
  log "WARN: Postgres container '$POSTGRES_CONTAINER' not running — skipping dump"
fi

if [[ -d "$PROD_MINIO_PATH" ]]; then
  if rsync -a --delete "$PROD_MINIO_PATH/" "$MIRROR_MINIO_PATH/"; then
    MINIO_OK=true
    MINIO_BYTES="$(du -sb "$MIRROR_MINIO_PATH" 2>/dev/null | cut -f1 || echo 0)"
    log "MinIO rsync OK: $MINIO_BYTES bytes"
  else
    log "ERROR: MinIO rsync failed"
  fi
else
  log "WARN: Prod MinIO path missing: $PROD_MINIO_PATH"
fi

COMPLETED_AT="$(date -Iseconds)"
OVERALL_OK=false
if $PG_OK && $MINIO_OK; then OVERALL_OK=true; fi

mkdir -p "$(dirname "$SYNC_STATUS_FILE")"
cat > "$SYNC_STATUS_FILE" <<EOF
{
  "startedAt": "$STARTED_AT",
  "completedAt": "$COMPLETED_AT",
  "success": $OVERALL_OK,
  "postgres": { "ok": $PG_OK, "dumpFile": "$DUMP_FILE", "bytes": $PG_BYTES },
  "minio": { "ok": $MINIO_OK, "bytes": $MINIO_BYTES, "path": "$MIRROR_MINIO_PATH" }
}
EOF

log "Warm sync complete success=$OVERALL_OK status=$SYNC_STATUS_FILE"
if ! $OVERALL_OK; then exit 1; fi
