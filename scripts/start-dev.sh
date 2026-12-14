#!/usr/bin/env bash
# Starts the dev stack: Postgres (docker), backend (mvnw, background), frontend (vite).
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if command -v docker >/dev/null 2>&1; then
  docker compose up -d db
else
  echo "Docker not found - skipping DB. Make sure PostgreSQL is running on localhost:5433."
fi

echo "Starting backend (log: backend/backend.log)..."
(cd backend && ./mvnw spring-boot:run > backend.log 2>&1) &
BACKEND_PID=$!
trap 'kill $BACKEND_PID 2>/dev/null || true' EXIT

cd frontend
[ -d node_modules ] || npm install
npm run dev
