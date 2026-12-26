#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

if [[ ! -f apps/api/.env ]]; then
  cp apps/api/.env.example apps/api/.env
fi

if command -v docker >/dev/null 2>&1; then
  docker compose up -d
fi

npm install
npm run build --workspace=@sscs/shared
npm run prisma:generate --workspace=@sscs/api
npx prisma migrate deploy --schema apps/api/prisma/schema.prisma
