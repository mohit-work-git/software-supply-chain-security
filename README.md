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

The API stores users, projects, dependencies, advisories, findings, and scans in PostgreSQL.

- Passwords are hashed with bcrypt. They are never stored or logged in plain text.
- Login emails a 6-digit OTP. `POST /api/auth/login/otp` then issues a JWT. Protected routes require `Authorization: Bearer <token>`. Logout, password reset, and account deletion revoke existing tokens.
- If SMTP is not configured, the API logs the email instead of sending it.

| Method | Path |
|--------|------|
| GET | `/api/health` |
| POST | `/api/auth/register` |
| POST | `/api/auth/login` |
| POST | `/api/auth/login/otp` |
| POST | `/api/auth/login/otp/resend` |
| POST | `/api/auth/password/forgot` |
| POST | `/api/auth/password/reset` |
| POST | `/api/auth/logout` |
| GET | `/api/auth/me` |
| DELETE | `/api/auth/me` |
| POST | `/api/projects` |
| GET | `/api/projects` |
| GET | `/api/projects/:projectId` |
| PATCH | `/api/projects/:projectId` |
| POST | `/api/projects/:projectId/archive` |
| DELETE | `/api/projects/:projectId` |
| POST | `/api/projects/import` |
| GET | `/api/projects/:projectId/audit-logs` |
| GET | `/api/projects/:projectId/dependencies` |
| POST | `/api/projects/:projectId/scans` |
| GET | `/api/projects/:projectId/scans` |
| GET | `/api/projects/:projectId/findings` |
| PATCH | `/api/findings/:findingId` |

## Workspace layout

```text
apps/
  api/
    prisma/                 Database schema and migrations
    src/
      app.ts                Express app factory
      index.ts              Process entry
      config/               Env loading
      crypto/               Password hashing and JWT
      db/                   Prisma client
      logger/               Pino logger
      middleware/           Auth, validation, errors
      adapters/             SMTP, npm registry, and OSV
      modules/              Auth, projects, import, scans, and findings
    tests/
  web/                      React UI
packages/
  shared/
```
