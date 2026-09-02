#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OPENAPI="$ROOT/cable/openapi/cable.openapi.json"
if [ ! -f "$OPENAPI" ]; then
  "$ROOT/cable/scripts/export-openapi.sh"
fi
APOLLO_OUT="$ROOT/apollo-redux/src/api/generated"
MERCURY_OUT="$ROOT/mercury_redux/src/api/generated"
mkdir -p "$APOLLO_OUT" "$MERCURY_OUT"
if command -v npx >/dev/null 2>&1; then
  npx --yes openapi-typescript "$OPENAPI" -o "$APOLLO_OUT/cable-api.d.ts"
  cp "$APOLLO_OUT/cable-api.d.ts" "$MERCURY_OUT/cable-api.d.ts"
  echo "Generated TypeScript clients in apollo-redux and mercury_redux"
else
  echo "Node/npx required for client generation" >&2
  exit 1
fi
