#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

TEST_DATABASE_URL="${TEST_DATABASE_URL:-postgresql://postgres:postgres@localhost:5432/sscs_test?schema=public}"
export DATABASE_URL="$TEST_DATABASE_URL"
export JWT_SECRET="${JWT_SECRET:-test-jwt-secret-value}"
export INVITE_SECRET="${INVITE_SECRET:-test-invite-secret-value}"
export CRON_SECRET="${CRON_SECRET:-test-cron-secret}"
export NODE_ENV=test
export CORS_ORIGIN="${CORS_ORIGIN:-http://localhost:5173}"

if [[ "$TEST_DATABASE_URL" == *"sscs_test"* ]]; then
  PGPASSWORD="${PGPASSWORD:-postgres}" psql -h localhost -U postgres -d postgres -tc "SELECT 1 FROM pg_database WHERE datname='sscs_test'" | grep -q 1 \
    || PGPASSWORD="${PGPASSWORD:-postgres}" psql -h localhost -U postgres -d postgres -c "CREATE DATABASE sscs_test;"
fi

npm run build --workspace=@sscs/shared
npm run prisma:generate --workspace=@sscs/api
npx prisma migrate deploy --schema apps/api/prisma/schema.prisma
npm run test --workspace=@sscs/api
