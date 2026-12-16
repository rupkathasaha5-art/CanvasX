# API and architecture

Express serves the API. Mongoose stores users, projects and export records. The session determines ownership for project and export queries, including nested routes. Editor, asset and download features are planned for later milestones.

## Identity and storage

Passwords use Argon2id. Registration and login share a per-process limit of 20 unsuccessful attempts per IP per 15 minutes. Successful authentication rotates the session ID and sets a signed HttpOnly, SameSite=Lax cookie with a seven-day lifetime. Production enables Secure. Logout deletes the MongoDB session and clears the cookie.

See [models.js](../server/models.js) for collection definitions and indexes. Users have a normalized unique email, private password hash, display name and bio. Project and export records include an owner, timestamps and a project revision. Future asset records will associate validated image metadata and storage references with their owner.

## HTTP API

Use same-origin requests under `/api`. Send `X-CanvasX: 1` on every write, including logout and deletion. This CSRF defense depends on keeping cross-origin requests disabled. Use `Content-Type: application/json` for bodies (1 MB maximum). All routes except health, registration and login require the session cookie.

| Method and path | Request and result |
| --- | --- |
| GET /health | Returns `{"status":"ok"}` |
| POST /auth/register | Email, password (8–128 characters) and `displayName` create an account and return the profile (201) |
| POST /auth/login | `email` and `password` return the profile |
| POST /auth/logout | Ends the session (204) |
| GET, PATCH /me | Get the profile or edit `displayName` and/or `bio` (up to 2,000 characters) |
| GET /projects | Returns summaries in descending modification order. Each `preview` lists up to four section types in document order. |
| POST /projects | Supply `name` and optional `document` to create a project with revision zero (201) |
| GET, PATCH /projects/:id | Read a project by `_id` or send its current `revision` with a new name and/or complete document. Returns the updated project with an incremented revision |
| DELETE /projects/:id | Removes a project and its history (204) |
| GET /exports | Lists the user's export history, newest first |
| GET, POST /projects/:id/exports | List project history or record the current `revision` and `format` (`html` or `zip`) for an owned project (201) |

Errors use `{"error":{"code":"…","message":"…"}}`. Expect 400 for invalid input, 401 for missing authentication, 403 for rejected writes, 404 for absent or inaccessible projects, 409 for email or revision conflicts, 413 for oversized requests and 429 for throttling. A stale save requires reloading and reconciling edits.

Export events represent client-reported successes. The API checks ownership, revision and format. It cannot verify a browser download. File creation and artifact storage are future work. Project deletion and history cleanup use separate writes, so interruption can leave history records behind.

## Documents, blocks and rendering

A version 1 document contains `{ schemaVersion: 1, blocks: [...] }`. Each block has a stable `id`, a `type` and three groups of properties.

- `content` holds plain text, illustration choices and ordered entries such as publications. React escapes text. Link destinations accept HTTP, HTTPS and mailto.
- `style` stores foreground and background hex colors and text alignment.
- `layout` stores a width of 4–12 columns, a left offset and 8–80 pixels of padding. Each section occupies its own row and offset plus width cannot exceed 12. The canvas overrides width and offset below 481 pixels without changing saved values.

The API checks known block shapes, rejects duplicate IDs and unsupported document versions, and retains unrecognized types as opaque JSON. Manual saves use revision checks. Undo and redo keep up to 80 edits in memory.

To add a block, define its defaults and validation in [shared/blocks.js](../shared/blocks.js). Register its React view and icon in [Blocks.jsx](../src/editor/Blocks.jsx). The inspector generates controls from strings and arrays of objects using the first default item as the entry schema. Extend the inspector for new field kinds. Add a round-trip test and exercise the renderer in Chrome.

Add a category by declaring a template name, category and ordered list of registered types in [model.js](../src/editor/model.js). Each application creates fresh IDs and independent content. The template dialog and canvas share the section renderer.

Preview and export will consume the same normalized document and block rendering definitions. Export resolves owned assets, embeds or bundles them with fonts, styles and permitted scripts, sanitizes URLs and content, then creates a client-side Blob download. Offline and preview parity tests must cover each registered block; ZIP can be introduced when asset packaging needs it. The server must not trust client-provided export history or asset ownership.
