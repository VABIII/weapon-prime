#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CABLE_API="$ROOT/cable/CableApi"
OUT="$ROOT/cable/openapi/cable.openapi.json"
mkdir -p "$(dirname "$OUT")"
cd "$CABLE_API"
dotnet build -c Release >/dev/null
dotnet run --no-build -c Release --urls "http://127.0.0.1:5050" &
PID=$!
trap 'kill $PID 2>/dev/null || true' EXIT
for i in $(seq 1 30); do
  if curl -sf "http://127.0.0.1:5050/swagger/v1/swagger.json" -o "$OUT"; then
    echo "OpenAPI written to $OUT"
    exit 0
  fi
  sleep 1
done
echo "Failed to fetch OpenAPI from Cable API" >&2
exit 1
