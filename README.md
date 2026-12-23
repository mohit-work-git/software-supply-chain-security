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

## Postman

The OpenAPI contract lives in [`apps/api/src/openapi/openapi.yaml`](apps/api/src/openapi/openapi.yaml). Import these two files in the Postman app:

- [`postman/SSCS API.postman_collection.json`](postman/SSCS%20API.postman_collection.json)
- [`postman/Local.postman_environment.json`](postman/Local.postman_environment.json)

The `postman/collections` folder is the Git/CLI YAML layout. Postman’s Import dialog rejects that folder.

1. Start the API (`npm run dev --workspace=@sscs/api`).
2. In Postman, click **Import** and choose the two JSON files above.
3. Select the **Local** environment.
4. Run **Register a user**. Paste the 6-digit code from the email into the `otp` environment variable, then run **Verify registration OTP**. That request creates the account and saves `bearerToken`. Login still works the same way: **Log in and send an email OTP**, paste the new code, then **Verify login OTP**.
5. Run **Import package.json and optional package-lock.json**. Import saves `projectId`.
6. Run the remaining project, findings, alerts, and AI requests.
7. Run **Cleanup** last. Logout, password reset, project deletion, and account deletion revoke access.

Change `email` in the Local environment if that account already exists and you want a fresh user. Invite contributor needs **Register contributor**, then **Verify contributor registration OTP**, first. Create a project with `contributorPackagePermission`: `CANNOT_MODIFY`, `APPROVAL_REQUIRED`, or `CAN_MODIFY`.

Useful scripts:

```bash
npm run lint
npm run test
```

## Backend

The API stores users, projects, dependencies, advisories, findings, scans, alerts, and audit logs in PostgreSQL.

- Passwords are hashed with bcrypt. They are never stored or logged in plain text.
- Register emails a 6-digit OTP. The account is created only after `POST /api/auth/register/otp` succeeds, which also issues a JWT. Login emails a 6-digit OTP. `POST /api/auth/login/otp` then issues a JWT. Protected routes require `Authorization: Bearer <token>`. Logout, password reset, and account deletion revoke existing tokens.
- New vulnerability findings and contributor package-change requests create in-app alerts and send the same notice by email.
- Request bodies are validated at the boundary. Failures return a structured `{ error: { code, message } }`.
- Logs go through Pino and redact authorization headers, passwords, and tokens.

Main routes:

| Method | Path |
|--------|------|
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
| GET | `/api/findings/:findingId/explanation` |
| GET | `/api/notifications` |
| POST | `/api/approvals/:approvalId/approve` |
| POST | `/api/approvals/:approvalId/reject` |
| GET | `/api/alerts` |
| POST | `/api/alerts/:alertId/read` |
| POST | `/api/ai/query` |
| GET | `/api/jobs/rescan` |

A scheduled job rescans active projects every `DEFAULT_RESCAN_INTERVAL_HOURS` (default 6) using stored versions. On Vercel, that in-process job is replaced by a daily cron call to `GET /api/jobs/rescan`, which requires `Authorization: Bearer <CRON_SECRET>`. Hobby plans allow one cron run per day. Change the schedule in `vercel.json` to `0 */6 * * *` on Pro if you want the 6-hour interval.

## Vercel

The repository deploys as one Vercel project. The web app is served from `apps/web/dist`, and `/api/*` is handled by the Express app as a Vercel Function.

1. Create a Vercel project from this repository. Leave the Root Directory as the repository root.
2. Set these environment variables before the first deploy: `DATABASE_URL`, `JWT_SECRET`, `CRON_SECRET`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, and `GROK_API_KEY` if you want live AI explanations.
3. Use a pooled PostgreSQL URL, such as the Neon pooler, for `DATABASE_URL`.
4. Deploy. The build generates Prisma Client, runs `prisma migrate deploy`, and builds the shared package, API, and web app.
5. Open `/api/health` on the deployment URL and confirm it returns `"status": "ok"`.

Package import and project scans can take longer than the Hobby function time limit. Use a plan that allows the 60-second function duration set in `vercel.json` when those requests need more than 10 seconds.

Finding explanations and inventory questions use Grok when `GROK_API_KEY` is set. Official xAI keys start with `xai-` and are created at [console.x.ai](https://console.x.ai). If the Grok call fails, the API falls back to an explanation built from stored advisory facts.

## Workspace layout

```text
apps/
  api/
    prisma/                 Database schema and migrations
    src/
      app.ts                Express app factory
      index.ts              Process entry
      serverless.ts         Vercel Express export
      config/               Env loading
      crypto/               Password hashing and JWT
      db/                   Prisma client
      logger/               Pino logger
      middleware/           Auth, validation, errors
      errors/               Shared API error types
      modules/              Feature modules
      adapters/             OSV, npm registry, email, AI providers
      jobs/                 Scheduled rescan
    tests/
packages/
  shared/
  cli/
```

## Docs

Phase-wise plan and visual diagrams live in [`docs/`](docs/). Open [`docs/index.html`](docs/index.html).
