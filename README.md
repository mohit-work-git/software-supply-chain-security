# Software Supply Chain Security

Web MVP that imports a project’s npm dependencies from `package.json`, resolves exact versions, checks them against OSV for known vulnerabilities, stores results in PostgreSQL, and raises in-app alerts when a new advisory matches a version you already use.

## Stack

- Turborepo + npm workspaces
- `apps/api` — Node.js, TypeScript, Express, Prisma, PostgreSQL
- `apps/web` — React, TypeScript, Vite
- `packages/shared` — DTO schemas and enums used by API, web, and CLI
- `packages/cli` — `add` command that posts local manifest contents to the API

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

The API stores users, projects, dependencies, advisories, findings, scans, alerts, and audit logs in PostgreSQL.

- Passwords are hashed with bcrypt. They are never stored or logged in plain text.
- Login emails a 6-digit OTP. `POST /api/auth/login/otp` then issues a JWT. Protected routes require `Authorization: Bearer <token>`. Logout, password reset, and account deletion revoke existing tokens.
- New vulnerability findings and contributor package-change requests create in-app alerts and send the same notice by email.
- Request bodies are validated at the boundary. Failures return a structured `{ error: { code, message } }`.
- Logs go through Pino and redact authorization headers, passwords, and tokens.

Main routes:

| Method | Path |
|--------|------|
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
| POST | `/api/projects/import` |
| POST | `/api/projects/join` |
| DELETE | `/api/projects/:projectId` |
| GET | `/api/projects/:projectId/contributors` |
| POST | `/api/projects/:projectId/contributors` |
| DELETE | `/api/projects/:projectId/contributors/:userId` |
| GET | `/api/projects/:projectId/invite-key` |
| POST | `/api/projects/:projectId/invite-key/rotate` |
| POST | `/api/projects/:projectId/invites` |
| GET | `/api/projects/:projectId/scans` |
| GET | `/api/projects/:projectId/audit-logs` |
| PUT | `/api/projects/:projectId/manifest` |
| GET | `/api/projects/:projectId/dependencies` |
| POST | `/api/projects/:projectId/scans` |
| GET | `/api/projects/:projectId/findings` |
| PATCH | `/api/findings/:findingId` |
| GET | `/api/notifications` |
| POST | `/api/approvals/:approvalId/approve` |
| POST | `/api/approvals/:approvalId/reject` |
| GET | `/api/alerts` |
| POST | `/api/alerts/:alertId/read` |

A scheduled job rescans active projects every `DEFAULT_RESCAN_INTERVAL_HOURS` (default 6) using stored versions.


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
      errors/               Shared API error types
      modules/              Feature modules
      adapters/             OSV, npm registry, and email
      jobs/                 Scheduled rescan
    tests/
packages/
  shared/
  cli/
```

## Docs

Phase-wise plan and visual diagrams live in [`docs/`](docs/). Open [`docs/index.html`](docs/index.html).
