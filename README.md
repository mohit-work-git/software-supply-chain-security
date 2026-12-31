# Software Supply Chain Security

API that imports a project’s npm dependencies from `package.json`, resolves exact versions, checks them against OSV for known vulnerabilities, stores results in PostgreSQL, and raises in-app alerts when a new advisory matches a stored version.

## Stack

- Turborepo + npm workspaces
- `apps/api` — Node.js 22, TypeScript, Express, Prisma, PostgreSQL
- `apps/web` — React frontend
- `packages/shared` — DTOs and enums used by the API

Architecture, stack choices, AI steering, and the initial setup prompt are in [`docs/architecture-and-design-decisions.md`](docs/architecture-and-design-decisions.md).

## Prerequisites

- Node.js 22+
- PostgreSQL 16, either local or via Docker

## Setup

```bash
./scripts/setup.sh
```

That copies `apps/api/.env.example` to `apps/api/.env` when needed, starts Postgres with Docker Compose when Docker is available, installs dependencies, builds the shared package, and applies Prisma migrations.

You can also run the same steps by hand:

```bash
docker compose up -d
npm install
cp apps/api/.env.example apps/api/.env
npm run build --workspace=@sscs/shared
npm run prisma:migrate --workspace=@sscs/api
```

Edit `apps/api/.env` and set `JWT_SECRET` and `INVITE_SECRET` to long random values. Set `DATABASE_URL` if Postgres is not using the example credentials.

## Run the API

```bash
./scripts/dev-api.sh
```

To run the web app in a second terminal:

```bash
npm run dev --workspace=@sscs/web
```

| Service | URL |
|---------|-----|
| API health | http://localhost:3001/api/health |
| Web app | http://localhost:5173 |

Auth emails a 6-digit OTP for registration, login, and password reset. When SMTP is unset, the API logs the message so local OTP flows still work.

## Tests and lint

```bash
./scripts/test-api.sh
npm run lint --workspace=@sscs/api
```

`./scripts/test-api.sh` uses `TEST_DATABASE_URL` when set, otherwise local Postgres at `postgresql://postgres:postgres@localhost:5432/sscs_test`. The script creates `sscs_test` when that default database is missing.

## Environment

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Signing key for access tokens |
| `INVITE_SECRET` | HMAC and encryption key for invite keys |
| `CORS_ORIGIN` | Allowed browser origin |
| `CRON_SECRET` | Bearer secret for `GET` and `POST` `/api/jobs/rescan` |
| `OSV_BASE_URL` | OSV API base URL |
| `NPM_REGISTRY_URL` | npm registry base URL |
| `GEMINI_API_KEY` | Optional server-side key for on-demand AI vulnerability explanations |
| `GEMINI_MODEL` | Gemini model used for explanations (default `gemini-3.5-flash-lite`) |
| `SMTP_*` | Optional mail delivery |
| `DEFAULT_RESCAN_INTERVAL_HOURS` | Local scheduled rescan interval |

## Backend routes

| Method | Path |
|--------|------|
| GET | `/api/health` |
| POST | `/api/auth/register` |
| POST | `/api/auth/register/otp` |
| POST | `/api/auth/register/otp/resend` |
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
| GET | `/api/projects/:projectId` |
| PATCH | `/api/projects/:projectId` |
| DELETE | `/api/projects/:projectId` |
| POST | `/api/projects/:projectId/archive` |
| GET | `/api/projects/:projectId/contributors` |
| POST | `/api/projects/:projectId/contributors` |
| DELETE | `/api/projects/:projectId/contributors/:userId` |
| GET | `/api/projects/:projectId/invite-key` |
| POST | `/api/projects/:projectId/invite-key/rotate` |
| POST | `/api/projects/:projectId/invites` |
| PUT | `/api/projects/:projectId/manifest` |
| GET | `/api/projects/:projectId/dependencies` |
| POST | `/api/projects/:projectId/scans` |
| GET | `/api/projects/:projectId/scans` |
| GET | `/api/projects/:projectId/findings` |
| GET | `/api/projects/:projectId/audit-logs` |
| PATCH | `/api/findings/:findingId` |
| POST | `/api/findings/:findingId/explain` |
| GET | `/api/notifications` |
| POST | `/api/approvals/:approvalId/approve` |
| POST | `/api/approvals/:approvalId/reject` |
| GET | `/api/alerts` |
| POST | `/api/alerts/:alertId/read` |
| GET | `/api/jobs/rescan` |
| POST | `/api/jobs/rescan` |

Collection routes accept `page` (default 1) and `limit` (default 50, max 100) and return `{ items, page, limit, total }`. `GET /api/notifications` accepts `alertsPage` and `approvalsPage` to paginate each list separately; both default to `page`.

Invite keys are stored as lookup hashes. The owner can still read the current key because it is encrypted at rest with `INVITE_SECRET`. Rotating `INVITE_SECRET` invalidates existing invite lookup and decryption. `POST /api/projects/:projectId/contributors` emails the current invite key; membership is created only after the invitee joins with that key.

Importing a manifest under an existing project name returns 409 Conflict and leaves that project unchanged. Use `PUT /api/projects/:projectId/manifest` to update an existing project's dependencies. A new project and its dependencies are saved together.

When a lockfile is imported, every `packages` entry under `node_modules` is stored, including nested installs, up to 500 packages. Scans query those resolved versions, not only direct `package.json` dependencies.

`DELETE /api/auth/me` requires `{ "password": "..." }`. An incorrect password returns 400 and keeps the user signed in.

User and project names can contain up to 100 characters. Passwords can contain up to 72 UTF-8 bytes.

The OpenAPI contract lives in [`apps/api/src/openapi/openapi.yaml`](apps/api/src/openapi/openapi.yaml).
