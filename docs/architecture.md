# API and architecture

Express serves the API. Mongoose stores users, projects, uploaded images and export records. The session determines ownership for project, asset and export queries, including nested routes.

In production, [the Express server](../server/production.js) also serves the built application at the client routes. It exposes only the entry point and hashed assets. See [release configuration](release.md) for the same-host TLS proxy, session requirements and operational checks.

## Identity and storage

Passwords use Argon2id. Registration and login share a per-process limit of 20 unsuccessful attempts per IP per 15 minutes. Successful authentication rotates the session ID and sets a signed HttpOnly, SameSite=Lax cookie with a seven-day lifetime. Production enables Secure. Logout deletes the MongoDB session and clears the cookie.

See [models.js](../server/models.js) for collection definitions and indexes. Users have a normalized unique email, private password hash, display name and bio. Project and export records include an owner, timestamps and a project revision. Assets store the owner and project ID with either WebP bytes or a Cloudinary public ID. Replaced and removed images remain available for undo until the project is deleted.

With `CLOUDINARY_URL` configured, [the server adapter](../server/cloudinary.js) uploads authenticated WebP images. After verifying ownership the API fetches bytes via a signed URL, keeping credentials and URLs out of clients and exports. Deleting a project marks it as deleting, blocks new edits, then removes cloud assets in batches before removing local records. Retry deletion after a storage error. Cloudinary and MongoDB writes are not atomic, so an interrupted upload may leave an orphaned image.

## HTTP API

Use same-origin requests under `/api`. Send `X-CanvasX: 1` on every write, including logout and deletion. This CSRF defense depends on keeping cross-origin requests disabled. Use `Content-Type: application/json` for bodies (1 MB maximum) except raw image uploads. All routes except health, registration and login require the session cookie.

| Method and path | Request and result |
| --- | --- |
| GET /health | Returns `{"status":"ok"}` while Mongoose is connected or 503 when disconnected |
| POST /auth/register | Email, password (8–128 characters) and `displayName` create an account and return the profile (201) |
| POST /auth/login | `email` and `password` return the profile |
| POST /auth/logout | Ends the session (204) |
| GET, PATCH /me | Get the profile or edit `displayName` and/or `bio` (up to 2,000 characters) |
| GET /projects | Returns summaries in descending modification order. Each `preview` lists up to four section types in document order. |
| POST /projects | Supply `name` and optional `document` to create a project with revision zero (201) |
| GET, PATCH /projects/:id | Read a project by `_id` or send its current `revision` with a new name and/or complete document. Returns the updated project with an incremented revision |
| DELETE /projects/:id | Removes a project, its images and history (204) |
| POST /projects/:id/images | Send raw image bytes with the corresponding JPEG, PNG or WebP MIME type. Returns an image ID (201). |
| GET /images/:assetId | Returns an owned WebP image or 404 |
| GET /exports | Lists the user's export history, newest first |
| GET /exports/:exportId/snapshot | Returns the exported name and document only for an owned, downloadable revision whose project still exists |
| GET, POST /projects/:id/exports | List project history or record the current `revision` and `format` (`html` or `zip`) for an owned project (201) |

Errors use `{"error":{"code":"…","message":"…"}}`. Expect 400 for invalid input, 401 for missing authentication, 403 for rejected writes, 404 for absent or inaccessible projects, 409 for email or revision conflicts, 413 for oversized requests and 429 for throttling. A stale save requires reloading and reconciling edits.

After initiating the download, the client records an export. The browser does not report whether the user finished saving the file. The server checks the owner and revision, then copies the saved name and document into HTML export records. List queries omit snapshots. History downloads rebuild that revision using the current renderer and original image references, so a later renderer change may affect the result. Project deletion and cleanup use separate writes, so interruption can leave history records behind.

## Documents, blocks and rendering

A version 1 document contains `{ schemaVersion: 1, blocks: [...] }`. Each block has a stable `id`, a `type` and three groups of properties.

- `content` holds plain text, illustrations and ordered entries such as publications. Editable text can also store `{tag, size, runs}`. Size zero uses responsive defaults. Each run contains text and optional bold, italic, underline and link attributes. ProseMirror handles editing, pastes use plain text and React renders validated runs. Links accept HTTP, HTTPS and mailto.
- Hero content and gallery entries can include `photo: {id, alt, width, align}`. Width is a percentage of the image slot. The API verifies that every referenced asset belongs to this user and project. Sharp checks format and dimensions, rotates the image and limits the longest edge to 2,048 pixels. Uploads are limited to 5 MiB and 25 megapixels.
- `style` stores foreground and background hex colors, text alignment and optional typeface and line spacing.
- `layout` stores a width of 4–12 columns, a fractional left offset and 8–80 pixels of padding. Offset plus width cannot exceed 12. Without `top`, sections stack in document order. A desktop drop records desired top positions in whole CSS pixels. [placement.js](../src/editor/placement.js) converts them to CSS grid tracks shared by the editor, preview and export. Sections can share vertical space when their horizontal ranges are disjoint. Tracks grow to fit content. Canvases up to 480 pixels wide stack sections without changing the saved coordinates.

The API checks known block shapes, rejects duplicate IDs and unsupported document versions, and retains unrecognized types as opaque JSON. [Autosave](../src/editor/useAutosave.js) waits 900 ms after edits and serializes revision-checked writes. Changes made during a save remain pending for the next write. Failed snapshots remain in memory for retry. Undo and redo keep up to 80 edits in memory.

To add a block, define its defaults and validation in [shared/blocks.js](../shared/blocks.js). Register its React view and icon in [Blocks.jsx](../src/editor/Blocks.jsx). The inspector generates controls from strings and arrays of objects using the first default item as the entry schema. Extend the inspector for new field kinds. Add a round-trip test and exercise the renderer in Chrome.

Add a category by declaring a template name, category and ordered list of registered types in [model.js](../src/editor/model.js). Each application creates fresh IDs and independent content. The template dialog and canvas share the section renderer.

## Preview, accessibility and export

[Publishing.jsx](../src/editor/Publishing.jsx) opens a sandboxed preview and uses the same HTML for download. [export.jsx](../src/editor/export.jsx) renders registered sections in a detached document, embeds owned WebP assets and WOFF2 fonts as data URLs, and includes the font licenses. The current sections use native links and inline SVG. The resulting single HTML file needs no script, server or ZIP. Its content security policy blocks scripts and remote resources. Missing assets and unsupported sections stop generation before a history record is requested.

The editor and standalone stylesheet share [folio.css](../src/editor/folio.css). When adding a block, check its heading order, image references and responsive layout in the offline browser test. [accessibility.js](../src/editor/accessibility.js) uses relative luminance and a 4.5:1 normal-text threshold, checks uploaded image descriptions, and reports missing, duplicate, skipped or empty headings.
