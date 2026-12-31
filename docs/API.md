# GridCraft API (v4.0.0)

Base URL: `/api/v1`. Except for health and OAuth routes, endpoints require the
authenticated GridCraft session cookie.

## Storage model

Each user has one public GitHub repository named `gridcraft-artworks`. Albums
are root-level folders; Stories are folders inside albums; artwork is stored as
JSON files inside Story folders. `album.json` and `story.json` contain metadata.
GridCraft Issues and Pull Requests, including their comments and reviews, are
stored in GridCraft's SQLite database and do not create GitHub issues or pull
requests. Forking copies an album folder into the current user's library.

## Authentication and health

- `GET /api/v1/health` — application health and version.
- `GET /api/v1/auth/github` — start GitHub OAuth (browser redirect).
- `GET /api/v1/auth/github?format=json` — return `{ "url", "state" }` instead of
  redirecting; also used when `Accept: application/json` is sent.
- `GET /api/v1/auth/github/callback` — validate OAuth state, initialize the
  user's artwork library, and establish a session.
- `GET /api/v1/auth/me` — current session profile.
- `POST /api/v1/auth/logout` — clear the session.
- `POST /api/v1/auth/disconnect` — revoke the GitHub token and clear the session.

## Albums and artwork files

Path parameter `:repo` is the album folder slug inside the owner's
`gridcraft-artworks` repository (not a separate GitHub repository name).

Read endpoints that load GitHub tree/file content accept an optional
`?branch=` query (or `branch` in the JSON body for writes) to select the
library branch; when omitted, the repository default branch is used.

- `GET /api/v1/albums?page=1&per_page=30` — list indexed albums; the current
  user's artwork repository is synchronized before listing.
- `POST /api/v1/albums` — create an album folder and `album.json` in the user's
  artwork repository. Body: `{ "name": "...", "description": "..." }`.
- `GET /api/v1/albums/:owner/:repo` — fetch an album and its manifest.
- `PATCH /api/v1/albums/:owner/:repo` — update album metadata.
- `DELETE /api/v1/albums/:owner/:repo` — delete the album folder after
  confirmation with `{ "confirmName": "..." }`.
- `GET /api/v1/albums/:owner/:repo/tree` — album files and folders.
- `GET /api/v1/albums/:owner/:repo/commits` — recent GitHub commit history.
- `POST /api/v1/albums/:owner/:repo/initialize` — re-run library/album index
  initialization for an existing `gridcraft-artworks` setup.

Story endpoints:

- `GET|POST /api/v1/albums/:owner/:repo/stories` — list or create Story folders.
- `GET|PUT|DELETE /api/v1/albums/:owner/:repo/stories/:storyId` — read,
  update, or delete a Story manifest.
- `POST /api/v1/albums/:owner/:repo/stories/:storyId/frames` — add a frame.
- `PATCH /api/v1/albums/:owner/:repo/stories/:storyId/frames/order` — reorder
  frames.

Artwork endpoints use the nested route
`/api/v1/albums/:owner/:repo/stories/:storyId/artworks`:

- `GET|POST` — list artworks in a Story or create an artwork JSON file.
- `GET|PUT|PATCH|DELETE /:artworkId` — read, save, rename, or delete an artwork.
- `GET /:artworkId/commits` — artwork file history.

Saves and deletes require the current file SHA to prevent stale writes. Only
the album owner can modify its files.

On creation, omit `cells` for a blank canvas. When supplying pixels on creation
or saving an artwork, include exactly `gridSize * gridSize` cells. For example,
a 16×16 grid with 255 cells returns HTTP 400 (`VALIDATION_ERROR`) with a
message giving the supplied count (255) and the required count (256).

## GridCraft Issues

- `GET /api/v1/albums/:owner/:repo/issues` — list with `state`, `author`,
  `assignee`, comma-separated `labels`, text `q`, `page`, and `per_page`.
- `POST /api/v1/albums/:owner/:repo/issues` — create with `title`, optional
  Markdown `body`, `labels`, and `assignees`.
- `GET /api/v1/albums/:owner/:repo/issues/:number?page=1` — issue plus a
  paginated comments page.
- `PATCH /api/v1/albums/:owner/:repo/issues/:number` — update `title`, `body`,
  or `state` (`open` or `closed`).
- `POST /api/v1/albums/:owner/:repo/issues/:number/comments` — add a comment
  using `{ "body": "..." }`.

The issue author or album owner may edit an issue. Any signed-in user may
comment.

## GridCraft Pull Requests

- `GET /api/v1/albums/:owner/:repo/pulls?state=open&page=1&per_page=20` — list
  GridCraft pull requests associated with an album.
- `POST /api/v1/albums/:owner/:repo/pulls` — create a request with `title`,
  optional `body`, and source `headOwner` and `headAlbum` (or `head` as
  `owner/album`). The source album must belong to the submitting user.
- `GET /api/v1/albums/:owner/:repo/pulls/:number` — request details, file
  changes, comments, and reviews.
- `PATCH /api/v1/albums/:owner/:repo/pulls/:number` — update title/body/state.
- `POST /api/v1/albums/:owner/:repo/pulls/:number/comments` — add a comment.
- `POST /api/v1/albums/:owner/:repo/pulls/:number/reviews` — submit
  `{ "event": "COMMENT|APPROVE|REQUEST_CHANGES", "body": "..." }`.
- `PUT /api/v1/albums/:owner/:repo/pulls/:number/merge` — merge proposed file
  changes. Only the base album owner may merge; the service checks file
  snapshots and rejects stale changes.

These are GridCraft database records. GitHub is used only to read and write the
underlying artwork-library files.

## Forks and branches

- `POST /api/v1/albums/:owner/:repo/forks` — copy an album and its contents
  into the current user's `gridcraft-artworks` repository.
- `GET /api/v1/forks?page=1&per_page=30` — list the current user's copied albums.
- `/api/v1/albums/:owner/:repo/branches` — branch operations against the
  owner's shared artwork library.
- `/api/v1/albums/:owner/:repo/compare?base=...&head=...` — compare library
  branches.

## Errors

Errors use `{ "error": { "code": "...", "message": "..." } }`. Setup-related
codes may also include `installUrl` (link to install or update
`gridcraft-auth`).

For schema validation errors, the message identifies the first invalid field.
Array positions start at zero. For example, if the second Story frame lasts
only 10 ms, the API returns HTTP 400 with the following body.

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "frames[1].durationMs must be at least 20."
  }
}
```

Malformed JSON returns HTTP 400 with code `REQUEST_FAILED` and the message
`Request body must be valid JSON.`

| Code | HTTP status | Meaning |
| --- | --- | --- |
| `CONFLICT` | 409 | Stale GitHub file write (SHA mismatch) or merge conflict. |
| `VALIDATION_ERROR` | 400 | Invalid payload or Zod/schema validation failure. |
| `PAYLOAD_TOO_LARGE` | 413 | Request body exceeds the 2 MB limit. |
| `RATE_LIMITED` | 429 (or 403 when GitHub rate-limit remaining is 0) | GitHub API rate limit exceeded. |
| `LIBRARY_SETUP_REQUIRED` | 409 | Artwork library missing or cannot be created; create public `gridcraft-artworks` and install the App. Includes `installUrl`. |
| `APP_NOT_INSTALLED` | 403 | `gridcraft-auth` is not installed on `gridcraft-artworks`. Includes `installUrl`. |
| `APP_PERMISSION_DENIED` | 403 | App lacks Contents read/write (or a permission update is pending). Includes `installUrl`. |

Other common statuses: `401` unauthorized, `403` forbidden, `404` not found,
`500` internal error.
