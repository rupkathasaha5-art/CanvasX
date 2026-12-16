# CanvasX

CanvasX is a single-page portfolio builder in development. Browse examples at `/`, register or log in, then use `/dashboard` to edit your profile and manage projects. Continue editing opens your most recently modified portfolio. See [SPEC.md](SPEC.md), [PLAN.md](PLAN.md) and the [API and architecture guide](docs/architecture.md).

## Build a portfolio

1. Open a project. Start blank or preview a Professor or Research profile under Templates. Applying a template replaces the current sections and can be undone.
2. Click a block to insert it after the selection, or drag it onto the page. Select a section to edit content, links, colors and spacing. The gallery uses built-in illustrations until uploads are available.
3. Drag the section label to reorder or shift the section. Drag the right edge handle to resize. The inspector also provides move buttons, width and offset sliders, duplication and deletion. Narrow canvases display sections at full width.
4. Undo or redo with the toolbar, Ctrl/Cmd+Z or Ctrl/Cmd+Shift+Z outside text fields. Use **Save** before leaving. Autosave, inline rich text and downloads are planned for later milestones.

## Setup

1. Install Node.js 22.12 or newer and run `npm ci` in the project folder.
2. If you don't already have a local `.env`, copy `.env.example` to `.env`. Replace the `SESSION_SECRET` placeholder with a private random value. Generate one locally with `node -p "require('node:crypto').randomBytes(32).toString('hex')"`. Keep this value stable across restarts and never commit it.
3. Run `npm run dev`. Open the URL printed by Vite. Visit `/api/health` on that same origin to check the proxy. The API uses `PORT` (default 3001).

Leave `MONGODB_URI` empty for local development on a trusted machine. A MongoDB process runs on a random loopback port without database authentication and stores data under `~/.canvasx/mongo`. The initial download can be large (about 882 MB on Windows). Run one local API at a time. To use an existing MongoDB server, set `MONGODB_URI` to a database URL such as `mongodb://127.0.0.1:27017/canvasx`.

## Commands

- `npm run dev` starts Vite and the API together; `npm run dev:web` and `npm run dev:api` run them separately.
- `npm start` starts the API with a required `MONGODB_URI`. Production requires a separate private secret and HTTPS for secure cookies. TLS termination and deployment are future work.
- `npm run lint`, `npm test`, and `npm run build` check the code, run isolated tests, and produce the frontend in `dist/`.
- After building, run `npm run test:browser` with Google Chrome installed. It serves the built frontend and API on a temporary local port and exercises sign-up, project management, canvas editing and session handling at mobile and desktop widths.

Tests use their own temporary MongoDB instance and ignore the development database. They need access to download MongoDB on the first run. On Windows PowerShell, use `npm.cmd` in place of `npm` if script execution policy blocks `npm.ps1`.
