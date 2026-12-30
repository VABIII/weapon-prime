#!/usr/bin/env bash
# Start CLM backend on weapon-x after shutdown or reboot.
# Order: Docker daemon → Postgres + MinIO containers → Cable API systemd unit.
set -euo pipefail

COMPOSE_DIR="${CLM_COMPOSE_DIR:-/srv/clm/prod/compose}"
COMPOSE_FILE="${COMPOSE_DIR}/docker-compose.prod.yml"
CABLE_UNIT="${CLM_CABLE_UNIT:-clm-cable-api.service}"
MAX_WAIT="${CLM_PG_WAIT_SEC:-60}"

log() { echo "[clm-stack-start] $*"; }
fail() { echo "[clm-stack-start] ERROR: $*" >&2; exit 1; }

if [[ ! -f "$COMPOSE_FILE" ]]; then
  fail "Compose file not found: $COMPOSE_FILE"
fi

log "Ensuring Docker is running..."
if command -v systemctl >/dev/null 2>&1; then
  if ! sudo systemctl start docker; then
    fail "Could not start docker.service. Use: ssh -t vabiii@192.168.40.186 '/srv/clm/prod/compose/scripts/clm-stack-start.sh'"
  fi
fi

log "Starting Postgres + MinIO..."
cd "$COMPOSE_DIR"
docker compose -f docker-compose.prod.yml up -d

log "Waiting for Postgres (up to ${MAX_WAIT}s)..."
elapsed=0
until docker exec cable-db pg_isready -U vern -d cabledb >/dev/null 2>&1; do
  sleep 2
  elapsed=$((elapsed + 2))
  if (( elapsed >= MAX_WAIT )); then
    fail "Postgres did not become ready within ${MAX_WAIT}s"
  fi
done

log "Starting Cable API ($CABLE_UNIT)..."
if ! sudo systemctl start "$CABLE_UNIT"; then
  fail "Could not start $CABLE_UNIT. Use: ssh -t vabiii@192.168.40.186 '/srv/clm/prod/compose/scripts/clm-stack-start.sh'"
fi

log "Waiting for Cable health..."
elapsed=0
until curl -sf http://127.0.0.1:5265/api/health >/dev/null 2>&1; do
  sleep 2
  elapsed=$((elapsed + 2))
  if (( elapsed >= MAX_WAIT )); then
    sudo systemctl status "$CABLE_UNIT" --no-pager || true
    fail "Cable API health check failed"
  fi
done

curl -sf http://127.0.0.1:9000/minio/health/live >/dev/null
log "CLM stack is up."
log "  Cable API:  http://127.0.0.1:5265/api/health"
log "  MinIO:      http://127.0.0.1:9000/minio/health/live"
log "  LAN API:    http://192.168.40.186:5265 (from Windows Apollo)"
