#!/usr/bin/env bash
# Quick health/status for CLM stack on weapon-x.
set -euo pipefail

COMPOSE_DIR="${CLM_COMPOSE_DIR:-/srv/clm/prod/compose}"
CABLE_UNIT="${CLM_CABLE_UNIT:-clm-cable-api.service}"
LAN_IP="${CLM_LAN_IP:-192.168.40.186}"

section() { echo; echo "=== $* ==="; }

section "Docker containers"
docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}' 2>/dev/null | grep -E 'NAMES|cable-' || docker ps

section "Cable API systemd"
systemctl is-active "$CABLE_UNIT" 2>/dev/null || echo "unit not found"
systemctl status "$CABLE_UNIT" --no-pager 2>/dev/null | head -5 || true

section "Health checks"
curl -sf "http://127.0.0.1:5265/api/health" && echo " cable-api: OK" || echo " cable-api: FAIL"
curl -sf "http://127.0.0.1:9000/minio/health/live" && echo " minio: OK" || echo " minio: FAIL"

section "Event count (approx)"
curl -sf "http://127.0.0.1:5265/api/events" | grep -o '"eventId"' | wc -l | xargs -I{} echo " events in API payload: {}"

section "Mercury timer (optional)"
systemctl is-active mercury-scrape.timer 2>/dev/null || echo "mercury-scrape.timer not enabled"

section "LAN URLs (from Windows)"
echo "  API:    http://${LAN_IP}:5265/api/health"
echo "  MinIO:  http://${LAN_IP}:9000"
echo "  Apollo: http://localhost:5173 (run start-apollo-dev.ps1 on Windows)"
