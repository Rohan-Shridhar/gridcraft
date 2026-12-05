# Environment variables

Copy `.env.example` to `.env` for local development. Never commit real secrets.

## Required application variables

| Variable | Required | Example | Notes |
| --- | --- | --- | --- |
| `FRONTEND_URL` | Yes (prod) | `http://localhost:5173` | Frontend origin; no trailing slash. Used for OAuth redirects and CORS. |
| `BACKEND_URL` | Yes (prod) | `http://localhost:4000` | API origin; must match the GitHub App callback base URL. |
| `GITHUB_CLIENT_ID` | Yes | `Iv1.…` | OAuth client ID from the `gridcraft-auth` GitHub App. |
| `GITHUB_CLIENT_SECRET` | Yes | `…` | OAuth client secret from the GitHub App. |
| `SESSION_SECRET` | Yes (prod) | `openssl rand -hex 32` | Signs session cookies. In production must be ≥ 32 characters. |
| `TOKEN_ENCRYPTION_KEY` | Yes (prod) | `openssl rand -hex 32` | AES-256-GCM key for GitHub tokens in HttpOnly cookies. In production must be ≥ 32 characters. |
| `GRIDCRAFT_DATABASE_PATH` | No | `server/data/gridcraft.sqlite` | SQLite file path. Defaults to `server/data/gridcraft.sqlite` locally, or `/tmp/gridcraft.sqlite` on Vercel. |

## Production secret rules

When `NODE_ENV=production` or `VERCEL_ENV=production`, the server **refuses to start** if `SESSION_SECRET` or `TOKEN_ENCRYPTION_KEY` is:

- missing,
- shorter than 32 characters,
- still set to the built-in development fallback, or
- **identical** to the other secret.

Generate two distinct values, for example:

```bash
openssl rand -hex 32
openssl rand -hex 32
```

## Unused GitHub App fields

These appear in `.env.example` for App metadata but are **not used** by the
current runtime for OAuth user flows:

| Variable | Required | Example | Notes |
| --- | --- | --- | --- |
| `GITHUB_APP_ID` | Unused | `123456` | Not read for the current OAuth session path. |
| `GITHUB_PRIVATE_KEY` | Unused | PEM string | Not used by the current backend. |
| `GITHUB_WEBHOOK_SECRET` | Unused | `…` | Webhooks are not handled in the current release. |

`GITHUB_APP_SLUG` (default `gridcraft-auth`) **is** used to build App install
URLs for setup errors.
