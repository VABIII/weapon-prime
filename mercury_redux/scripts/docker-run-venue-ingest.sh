#!/usr/bin/env bash
set -euo pipefail
VENUE="${1:?venue key required}"
MERCURY_DIR="${MERCURY_DIR:-/srv/clm/prod/compose/mercury_redux}"
PLAYWRIGHT_IMAGE="${PLAYWRIGHT_IMAGE:-mcr.microsoft.com/playwright:v1.56.0-noble}"
docker run --rm \
  --network host \
  -v "${MERCURY_DIR}:/app" \
  -w /app \
  --env-file "${MERCURY_DIR}/.env" \
  "${PLAYWRIGHT_IMAGE}" \
  sh -c "npm ci --silent && node --env-file=.env --import tsx scripts/run-mercury-venue-ingest.ts ${VENUE}"