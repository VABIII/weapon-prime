#!/usr/bin/env bash
# Stop CLM backend on weapon-x (Cable API first, then Docker infra).
# Data persists on /srv/clm/prod bind mounts — this does not delete volumes.
set -euo pipefail

COMPOSE_DIR="${CLM_COMPOSE_DIR:-/srv/clm/prod/compose}"
CABLE_UNIT="${CLM_CABLE_UNIT:-clm-cable-api.service}"

log() { echo "[clm-stack-stop] $*"; }
fail() { echo "[clm-stack-stop] ERROR: $*" >&2; exit 1; }

if docker ps --format '{{.Names}}' 2>/dev/null | grep -q '^mercury'; then
  log "Warning: a container with 'mercury' in the name is still running — stop it separately if needed."
fi

if systemctl list-unit-files "$CABLE_UNIT" >/dev/null 2>&1; then
  if systemctl is-active --quiet "$CABLE_UNIT" 2>/dev/null; then
    log "Stopping Cable API ($CABLE_UNIT)..."
    if ! sudo systemctl stop "$CABLE_UNIT"; then
      fail "Could not stop $CABLE_UNIT. Run via interactive SSH: ssh -t vabiii@192.168.40.186 '/srv/clm/prod/compose/scripts/clm-stack-stop.sh'"
    fi
  else
    log "Cable API ($CABLE_UNIT) already stopped."
  fi
else
  log "Unit $CABLE_UNIT not installed — skipping."
fi

log "Stopping Postgres + MinIO containers..."
cd "$COMPOSE_DIR"
docker compose -f docker-compose.prod.yml down

log "CLM stack stopped."
