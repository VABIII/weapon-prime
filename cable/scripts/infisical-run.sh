#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/cable"
if command -v infisical >/dev/null 2>&1; then
  infisical run --projectId "${INFISICAL_PROJECT_ID:-}" --env "${INFISICAL_ENV:-dev}" -- "$@"
else
  echo "Infisical CLI not found; running without secret injection." >&2
  exec "$@"
fi
