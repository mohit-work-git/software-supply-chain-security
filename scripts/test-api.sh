#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

export DATABASE_URL="${TEST_DATABASE_URL:-postgresql://postgres:postgres@localhost:5432/sscs?schema=public}"
export JWT_SECRET="${JWT_SECRET:-test-jwt-secret-value}"
export CRON_SECRET="${CRON_SECRET:-test-cron-secret}"
export NODE_ENV=test
export CORS_ORIGIN="${CORS_ORIGIN:-http://localhost:5173}"

npm run build --workspace=@sscs/shared
npm run prisma:generate --workspace=@sscs/api
npx prisma migrate deploy --schema apps/api/prisma/schema.prisma
npm run test --workspace=@sscs/api
