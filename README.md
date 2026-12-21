# Software Supply Chain Security

Web MVP that imports a project’s npm dependencies from `package.json`, resolves exact versions, checks them against OSV for known vulnerabilities, stores results in PostgreSQL, and raises in-app alerts when a new advisory matches a version you already use.

## Stack

- Turborepo + npm workspaces
- `apps/api` — Node.js, TypeScript, Express, Prisma, PostgreSQL
- `apps/web` — React, TypeScript, Vite
- `packages/shared` — DTO schemas and enums used by API, web, and CLI

## Setup

PostgreSQL must be running locally. This machine can use Homebrew Postgres, or Docker:

```bash
# Homebrew
brew services start postgresql@16

# or Docker
docker compose up -d
```

Then:

```bash
npm install
cp apps/api/.env.example apps/api/.env
npm run build --workspace=@sscs/shared
npm run prisma:migrate --workspace=@sscs/api
npm run dev
```

| App | URL |
|-----|-----|
| Web | http://localhost:5173 |
| API health | http://localhost:3001/api/health |

## Backend

The API currently exposes a health check and is wired to PostgreSQL through Prisma.

| Method | Path |
|--------|------|
| GET | `/api/health` |

## Workspace layout

```text
apps/
  api/
    prisma/                 Database schema and migrations
    src/
      app.ts                Express app factory
      index.ts              Process entry
      config/               Env loading
      db/                   Prisma client
      logger/               Pino logger
      middleware/           Errors
      modules/health/       Health check
    tests/
  web/                      React UI
packages/
  shared/
```
