# @sscs/web

React frontend for Software Supply Chain Security.

## Local development

From the repository root:

```bash
npm run build --workspace=@sscs/shared
npm run dev --workspace=@sscs/api
npm run dev --workspace=@sscs/web
```

The Vite dev server proxies `/api` to `http://localhost:3001`. Copy `.env.example` to `.env` only when the API is hosted on another origin. After sign-in, the app opens the project list, inbox, and account pages.

## Scripts

| Command                               | Purpose                                 |
| ------------------------------------- | --------------------------------------- |
| `npm run dev --workspace=@sscs/web`   | Start Vite on port 5173                 |
| `npm run test --workspace=@sscs/web`  | Run unit and integration tests          |
| `npm run lint --workspace=@sscs/web`  | Lint the frontend                       |
| `npm run build --workspace=@sscs/web` | Typecheck and create a production build |
