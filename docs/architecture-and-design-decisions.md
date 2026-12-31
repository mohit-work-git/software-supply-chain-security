# Architecture & Design Decisions

We used a hybrid structure: a Turborepo monorepo at the repo root, a layered Node API, and a page-plus-feature React frontend. Shared DTOs and enums live in `packages/shared` so the API and web app stay on one contract.

## Folder & code organization

```text
apps/api          Express API
apps/web          React frontend
packages/shared   DTOs, enums, and validation limits used by both apps
```

**Monorepo.** The product is one API and one web app that share types. npm workspaces plus Turborepo keep install, build, and lint in one place without splitting the contract across repos.

**API: layered, grouped by domain.** Each domain lives under `apps/api/src/modules/<domain>` with routes, controller, service, and schemas. Controllers read the request and call services. Services own the business rules. Prisma access stays in `repositories`. Outbound systems sit behind adapters: OSV, npm registry, email, and Gemini. That split fits this project because scans, findings, invites, and alerts have real rules, and the external APIs need to be replaceable in tests.

**Web: pages for screens, features for domain logic.** `pages` holds route screens and their local hooks, copy, and styles. `features` holds cross-page domain code such as session, auth API, and project schemas. Shared UI sits in `components`. This keeps a screen readable while login, project access, and API parsing stay in one place.

## Key tech choices

| Choice | Why this, not the alternative |
|---|---|
| Node.js 22, TypeScript, Express | The assignment is an HTTP API with a small surface. Express keeps routing and middleware explicit. NestJS would add a heavier framework around the same layers we already enforce by folder. |
| Prisma + PostgreSQL | Projects, members, dependencies, findings, and alerts are relational, with uniqueness rules such as one finding per dependency and advisory. Postgres handles those constraints and transactions. SQLite would be simpler to start, but this app already runs concurrent scans, membership checks, and scheduled rescans against shared data. |
| React + Vite | The UI is a signed-in workspace, not a content site. Vite gives a fast SPA. Next.js would add server rendering we do not need, because the API already owns auth and data. |
| OSV | Scans need a public vulnerability source keyed by package and exact version. OSV covers npm without us hosting an advisory database. |
| Gemini, server-side | Finding explanations are generated from stored scan facts. The API key stays on the server. The model does not call OSV and does not change finding status. |
| Email OTP + JWT | Registration, login, and password reset confirm inbox ownership with a 6-digit code, then issue a JWT for later requests. |

## AI steering

Default generated API code often puts Prisma queries and `fetch` calls to OSV inside route handlers. We kept that out. Routes call controllers, controllers call services, services talk to repositories and adapter interfaces such as `IVulnerabilitySource` and `IVulnerabilityExplainer`. Tests can swap those adapters without hitting the network, and a failed OSV call can mark the scan failed without rewriting findings from the route layer.

The same rule applies to AI explanations: `FindingExplanationService` reads stored finding facts and calls the explainer adapter. Gemini does not become a second vulnerability scanner.

## Master prompt

The project spec came from `Software Supply Chain Vulnerability Monitor 3.docx`. After a phased plan, the stack was set to Node.js, TypeScript, Express, Prisma, and React. The prompt that created the initial setup was:

> first lets setup the app, both node and the react app, we can use turbo-repo so that everything is start at once, just do the required setup and add .gitignore file, and in the gitignore file add the docs folder and in the doc folder add the UML Diagram, and other diagrams in it, also the architectural flow and everything else

That setup created the Turborepo apps, the gitignore, and the local planning diagrams. Later work filled in auth, projects, import, scans, alerts, the React UI, and on-demand Gemini explanations inside the structure above.
