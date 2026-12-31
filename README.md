# GridCraft 🎨
**Current release:** `v4.0.0`\
**Platform direction:** A visual art and collaboration workspace backed by each creator's GitHub artwork library.

GridCraft stores each creator's work in one public `gridcraft-artworks` repository. A folder represents an album, a nested folder represents a Story, and JSON files inside a Story represent editable canvas artwork. GridCraft stores its own issues, pull requests, comments, and reviews in its database; these are not GitHub Issues or Pull Requests.

> **Upgrading from v3.x?** v4.0.0 replaces the repository-per-album model used in v3.5–v3.11. Albums are now folders inside your single `gridcraft-artworks` repository rather than separate GitHub repositories, and GridCraft issues and pull requests no longer use GitHub's. See the [Changelog](CHANGELOG.md) for details.

---

## Try GridCraft

[Open the live app](https://gridcraft-by-me.vercel.app/) to start drawing without signing in:

1. Open the pixel editor, choose a color, and click or drag across the canvas. You can also import an image.
2. Use the eye button to switch between editing and preview.
3. Export a PNG when you are ready. Sign in with GitHub to save editable artwork to an album and use collaboration features.

| Pixel editor | Preview |
| --- | --- |
| ![A red pixel heart on the drawing grid with editing controls](docs/screenshots/editor.jpg) | ![The same pixel heart in preview with grid lines hidden](docs/screenshots/preview.jpg) |

See the [user manual and FAQ](Manual.md) for drawing tools, saving, and troubleshooting.

---

## Storage and collaboration

- **One artwork library per creator** — each creator has a single public `gridcraft-artworks` repository; albums are folders within it. On first sign-in GridCraft adds its library structure to that repository.
- **Album → Story → artwork** — Story folders and JSON canvas artwork are nested under the album folder; saves update GitHub files with stale-write protection.
- **GridCraft Issues and Pull Requests** — collaboration records, comments, and reviews are stored by GridCraft in SQLite, independently from GitHub's issue and pull-request features. Creating or reviewing one does not create anything on GitHub.
- **Album forks** — copy an album folder and all of its contents into the current creator's artwork library.
- **Version history** — GitHub provides file storage, commit history, and optional branch workflows.

---

## Before you sign in

GridCraft does not create your artwork repository for you. Before signing in with GitHub, set up your library:

1. Create a **public** GitHub repository named `gridcraft-artworks`.
2. Add a `README.md` file to the repository.
3. Install the `gridcraft-auth` GitHub App on your `gridcraft-artworks` repository and accept its permissions: **Contents** (read and write) and **Metadata** (read-only). GitHub Issues and Pull Requests permissions are not needed.

For detailed instructions, see the [GitHub App Setup Guide](docs/GITHUB_APP_SETUP.md).

---

## Features

- **GitHub Authentication** - Sign in seamlessly with GitHub via GitHub App `gridcraft-auth`
- **Multiple Grid Sizes** - Draw on a 16×16, 32×32, 64×64, or 128×128 canvas
- **Full RGB Color Support** - Choose any color using an intuitive RGB color picker
- **Drawing Tools** - Paint brush, eraser, flood fill, transparent fill, and clear canvas
- **History & Undo/Redo** - Keep up to 15 history steps
- **Artwork library** - Create, rename, delete, and save artwork to GitHub with commit history and conflict handling when the remote file has changed
- **Album Stories** - Create and play sequences of repository artworks, set timing/looping, and export animated GIFs
- **Branch collaboration** - Keep alternate artwork versions in GitHub branches
- **Issues and pull requests** - Track feedback and propose album changes inside GridCraft, with comments and reviews
- **Album forks** - Copy an album into your own artwork library
- **Export & Import** - Download artwork as PNG or import images/SVGs onto the canvas
- **Dual Themes** - Dark and light mode toggle, remembered in your browser

---

## Keyboard Shortcuts

Shortcuts work while the drawing grid is visible and focus is not in a text field. In preview they show a "Can't edit while preview" notice.

| Action | Windows / Linux | macOS |
| --- | --- | --- |
| Undo | `Ctrl + Z` | `Cmd + Z` |
| Redo | `Ctrl + Shift + Z` or `Ctrl + Y` | `Cmd + Shift + Z` or `Cmd + Y` |
| Paint brush | `A` | `A` |
| Fill enclosed cells | `B` | `B` |
| Fill transparent cells | `C` | `C` |
| Clear canvas | `D` | `D` |
| Eraser | `E` | `E` |
| Move between grid cells | Arrow keys | Arrow keys |
| Start or end of the current row | `Home` or `End` | `Home` or `End` |
| First or last canvas cell | `Ctrl + Home` or `Ctrl + End` | `Control + Home` or `Control + End` |
| Apply the selected tool | `Enter` or `Space` | `Enter` or `Space` |

When editing a saved artwork inside an album, undo/redo and the `A`, `B`, and `E` tool shortcuts are available. The [user manual](Manual.md#keyboard-shortcuts) explains grid navigation in more detail.

---

## Getting Started

**Requirements:** Node.js 24.x (required by the backend's built-in `node:sqlite` module) and npm.

### 1. Install dependencies

Run from the repository root (a single install covers the frontend, Express backend, and NestJS backend):

```bash
npm install
```

### 2. Configure environment

Copy the example environment configuration:

```bash
cp .env.example .env
# PowerShell: Copy-Item .env.example .env
```

Keep `.env` out of commits. The local pixel canvas works without GitHub credentials; sign-in, saving to GitHub, and collaboration features require the `gridcraft-auth` GitHub App OAuth credentials (`GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`). Also set two distinct secrets, `SESSION_SECRET` and `TOKEN_ENCRYPTION_KEY`:

```bash
openssl rand -hex 32   # run twice, once for each secret
```

In development the secrets fall back to built-in values, but production refuses to start unless both are set, distinct, and at least 32 characters. `GITHUB_APP_ID`, `GITHUB_PRIVATE_KEY`, and `GITHUB_WEBHOOK_SECRET` are not used by the current release. GridCraft stores its album index, issues, and pull requests in SQLite; set `GRIDCRAFT_DATABASE_PATH` to change the file location (default `server/data/gridcraft.sqlite`). See [Environment variables](docs/ENVIRONMENT.md) for the full list.

### 3. Run development and build commands

```bash
npm run dev              # Express backend (http://localhost:4000) + Vite frontend (http://localhost:5173)
npm run dev:client       # Vite frontend only (proxies /api to http://localhost:4000)
npm run dev:server       # Express backend only (http://localhost:4000)
npm run dev:server:nest  # Build and boot the NestJS backend on http://localhost:4001
npm run build            # Production frontend build (Vite)
npm run preview          # Preview the production frontend build locally
```

See [server-nest/README.md](server-nest/README.md) for NestJS-specific build, start, and parity notes.

### 4. Run tests

```bash
npm test             # Client unit tests and crypto tests
npm run test:client  # Client unit tests only
npm run test:server  # Backend integration tests
npm run test:server:nest  # Build and run NestJS parity tests
npm test                                               # Client unit tests + server crypto tests
npm run test:client                                    # Client unit tests only
npm run test:server                                    # Express backend integration tests
node --test --test-concurrency=1 server/tests/*.test.mjs  # Express backend tests run serially
npm run test:server:nest                               # NestJS vs. Express parity test suite
```

### Troubleshooting

- **Wrong Node.js version:** Ensure `node -v` is **24.x** (matching `"engines"` in `package.json`).
- **Missing or invalid `.env` values:** Confirm `.env` exists and that `SESSION_SECRET` and `TOKEN_ENCRYPTION_KEY` are distinct 32+ character strings in production.
- **Port already in use (`4000` or `5173`):** Stop the other process using that port before running `npm run dev`.
- **SQLite database path errors:** Verify the parent directory of `GRIDCRAFT_DATABASE_PATH` (default `server/data/gridcraft.sqlite`) exists and is writable.
- **Missing `node:sqlite` or engine errors:** Confirm you are running Node.js 24.x (`node -v`), as the backend relies on the built-in `node:sqlite` module.
- **`database is locked` during `npm run test:server`:** Re-run the backend integration tests serially with `node --test --test-concurrency=1 server/tests/*.test.mjs`.
- **Blank page or broken `/api` requests:** Open `http://localhost:5173` while `npm run dev` is running rather than opening `index.html` directly. If you run `npm run dev:client` alone, authentication and API-backed features still require the backend.
- **NestJS server fails to locate `.env` or SQLite:** Run `npm run dev:server:nest` and `npm run test:server:nest` from the repository root, not inside `server-nest/`.
- **Sign-in or GitHub saving fails locally:** Verify `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` are set in `.env` and match your [GitHub App setup](docs/GITHUB_APP_SETUP.md). Local drawing on the canvas works without credentials.

---

## Documentation

- [Roadmap & Plan](PLAN.md) — Product requirements and implementation roadmap
- [Changelog](CHANGELOG.md) — Version-by-version release history
- [Architecture](docs/ARCHITECTURE.md) — High-level architecture, security, and session design
- [API Reference](docs/API.md) — Backend endpoints and response models
- [GitHub App Setup](docs/GITHUB_APP_SETUP.md) — Guide to configuring the `gridcraft-auth` app
- [Environment Variables](docs/ENVIRONMENT.md) — Required variables, production secret rules, and the database path
- [User Manual](Manual.md) — Step-by-step editor guide

---

## Contributing and security

- [Contributing guide](CONTRIBUTING.md) — branch naming, setup, and pull request expectations
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security policy](SECURITY.md) — only the 4.x line is supported; report vulnerabilities privately

---

## License

MIT
