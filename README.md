# Software Supply Chain Security

Web MVP that imports a project’s npm dependencies from `package.json`, resolves exact versions, checks them against OSV for known vulnerabilities, stores results in PostgreSQL, and raises in-app alerts when a new advisory matches a version you already use.

## Stack

- Turborepo + npm workspaces
- `apps/api` — Node.js, TypeScript, Express
- `apps/web` — React, TypeScript, Vite

## Setup

```bash
npm install
cp apps/api/.env.example apps/api/.env
npm run dev
```

| App | URL |
|-----|-----|
| Web | http://localhost:5173 |
| API health | http://localhost:3001/api/health |

## Workspace layout

```text
apps/
  api/   Express API
  web/   React UI
```
