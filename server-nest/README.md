# GridCraft server (NestJS)

NestJS implementation of the GridCraft API. Route-for-route and response-for-response
identical to the Express backend in `../server` — that one is kept until the swap is approved.

## Run

Nest binds port **4001** (`NEST_PORT` to override) so it can run next to Express on 4000.
Run from the repository root: `.env`, the SQLite path and the Vite proxy are all
resolved relative to the root.

```bash
npm run dev:server:nest     # build + boot on http://localhost:4001
npm run build:server:nest   # tsc -> server-nest/dist
npm run start:server:nest   # boot the built output
npm run test:server:nest    # parity harness against the Express server
```

The Vite dev proxy still points at 4000 (`vite.config.js`). To serve the frontend from
Nest instead, change that target to 4001 — nothing else in the frontend needs to change.

## Troubleshooting

- **Dependencies:** All packages live in the repository root `package.json`. Run `npm install` at the root rather than inside `server-nest/`.
- **Node.js version:** Use Node.js 24.x (the shared services use the built-in `node:sqlite` module).
- **Relative paths:** Always run the npm scripts from the repository root so `.env` and `server/data/gridcraft.sqlite` resolve correctly.
- **Missing `dist/main.js`:** Run `npm run build:server:nest` before `npm run start:server:nest` (`dev:server:nest` and `test:server:nest` run the build step automatically).

## Structure

| Path | What it is |
| --- | --- |
| `src/main.ts` | Bootstrap: trust proxy, global exception filter, `NEST_PORT` (4001) |
| `src/app.module.ts` | Module imports + middleware chain (cors → cookieParser → json 2 MB → logger → session → auth scope) |
| `src/config`, `src/utils`, `src/validators`, `src/services` | Copied verbatim from `../server/src` (no Express there). JSON files are emitted by `tsc` with `allowJs`, not type-checked |
| `src/common` | Session middleware, auth scope, require-auth guard, request logger, error normaliser, exception filter |
| `src/modules/<feature>` | Nest controller + module per feature: health, auth, albums, stories, artworks, branches, issues, pulls, forks |
| `tests/parity.test.mjs` | Boots both backends and diffs 62 requests (status, JSON body, redirects, cookies, cache headers) |

## Behaviour notes

- **Errors** keep the legacy envelope `{ error: { code, message, installUrl? } }` and codes
  (`VALIDATION_ERROR`, `PAYLOAD_TOO_LARGE`, `UNAUTHORIZED`, `NOT_FOUND`, `CONFLICT`, …),
  including the `Resource not found: <METHOD> <path>` message for unmatched routes.
- **Status codes** are pinned with `@HttpCode(...)`. Nest defaults POST to 201; Express
  defaulted to 200. Creation endpoints stay 201.
- **Auth scope**: Express called `router.use(requireAuth)` on the whole `/api/v1/albums`
  router and on `/api/v1/forks`, so unknown methods under those prefixes answered 401
  before routing. `AuthScopeMiddleware` restores that; `Cache-Control: no-store` on
  `/api/v1/auth/*` is also set there, because it must apply to guard-rejected requests too.
- **Services are shared code**: they read the same `.env`, the same
  `server/data/gridcraft.sqlite` and the same GitHub App credentials, so sessions, GitHub
  logins, artwork files, issues and pull requests are the same data as the Express server.
