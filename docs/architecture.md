# Architecture plan

This document defines proposed contracts for later milestones, not implemented features. The browser holds editor state and calls an Express API; MongoDB via Mongoose stores users, projects and export records. Authorization must filter every project and asset operation by the authenticated owner, including nested resources.

## Identity and storage

Use server-side, revocable sessions with a Mongo-backed session store. Send only an opaque session ID in an HttpOnly, SameSite cookie; require Secure in HTTPS production, regenerate on login, expire and revoke on logout, and protect state-changing requests against CSRF. Hash passwords with a maintained password hashing algorithm such as Argon2id. Store no credentials or secrets in the client or exports. Validate and rate-limit authentication endpoints.

Planned collections (timestamps on all records):

- `User`: normalized unique email, password hash, display name and profile fields; never return the hash.
- `Project`: owner ID indexed with project ID, name, versioned document, optional thumbnail reference, created/updated timestamps and revision for conflict detection.
- `Export`: owner ID, project ID, creation time, format and optional stored artifact reference. Recheck ownership when downloading.
- `Asset`: owner ID, media type, byte size and storage reference, plus dimensions where applicable. Validate MIME and file signatures, limits and ownership; do not trust file names. Use a storage adapter so local development and durable production storage can differ. Do not assume server-local files survive deployment.

## Proposed HTTP API

All routes below are under `/api`; JSON requests and responses use a consistent error envelope `{ "error": { "code": "...", "message": "..." } }`. Validate input and return 400 for invalid requests, 401 for missing sessions, 404 for inaccessible resources, 409 for revision conflicts and 500 without internal details. Session cookies authenticate protected routes. The only current endpoint is `GET /health` returning `{ "status": "ok" }`.

| Method and path | Proposed behavior |
| --- | --- |
| POST /auth/register, /auth/login, /auth/logout | Create account, establish or revoke session |
| GET, PATCH /me | Read or update own profile |
| GET, POST /projects | List own projects or create one from blank/template document |
| GET, PATCH, DELETE /projects/:id | Read, update with expected revision, or delete an owned project |
| POST /assets | Validate and store an owned image; return an asset reference |
| GET /assets/:id | Retrieve an owned asset |
| GET, POST /projects/:id/exports | List or record successful exports for an owned project |
| GET /exports/:id/download | Download an owned stored artifact if available |

Export records should only be created after a successful export and include an artifact reference only when durable storage is configured. The exact multipart and export-upload contracts must be finalized with the implementation and limits.

## Documents, blocks and rendering

A project document is versioned independently of the API: `{ schemaVersion: 1, blocks: [...] }`. Each ordered block has a stable `id`, registered `type`, `content`, `style` and responsive `layout` objects. Content schemas are specific to a type; layout uses bounded normalized dimensions and breakpoints rather than academic-specific fields in the editor. References to images use owned asset IDs and alt text. Rich text is structured and sanitized; never execute user-supplied scripts. Reject unknown schema versions or migrate explicitly; preserve unknown block data rather than silently discarding it.

A centralized registry will map a block type to its defaults, validation, editor controls and shared rendering contract. Templates are category-tagged initial documents built from registered blocks, not special editor branches. To add a block, register its schema, defaults, editing controls and renderer, then test serialization and export. To add a category, register its metadata and templates using the same document format. These mechanisms are planned, not yet implemented.

Preview and export will consume the same normalized document and block rendering definitions. Export resolves owned assets, embeds or bundles them with fonts, styles and permitted scripts, sanitizes URLs and content, then creates a client-side Blob download. Offline and preview parity tests must cover each registered block; ZIP can be introduced when asset packaging needs it. The server must not trust client-provided export history or asset ownership.
