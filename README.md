# CanvasX

CanvasX is a single-page portfolio builder in development. Browse examples at `/`, register or log in, then use `/dashboard` to edit your profile and manage projects. Continue editing opens the most recently modified project at `/projects/:id`, where you can rename it and review saved sections and export history. Visual editing and file export are planned for later milestones. See [SPEC.md](SPEC.md), [PLAN.md](PLAN.md) and the [API and architecture guide](docs/architecture.md).

## Setup

1. Install Node.js 22.12 or newer and run `npm ci` in the project folder.
2. If you don't already have a local `.env`, copy `.env.example` to `.env`. Replace the `SESSION_SECRET` placeholder with a private random value. Generate one locally with `node -p "require('node:crypto').randomBytes(32).toString('hex')"`. Keep this value stable across restarts and never commit it.
3. Run `npm run dev`. Open the URL printed by Vite. Visit `/api/health` on that same origin to check the proxy. The API uses `PORT` (default 3001).

Leave `MONGODB_URI` empty for local development on a trusted machine. A MongoDB process runs on a random loopback port without database authentication and stores data under `~/.canvasx/mongo`. The initial download can be large (about 882 MB on Windows). Run one local API at a time. To use an existing MongoDB server, set `MONGODB_URI` to a database URL such as `mongodb://127.0.0.1:27017/canvasx`.

## Commands

- `npm run dev` starts Vite and the API together; `npm run dev:web` and `npm run dev:api` run them separately.
- `npm start` starts the API with a required `MONGODB_URI`. Production requires a separate private secret and HTTPS for secure cookies. TLS termination and deployment are future work.
- `npm run lint`, `npm test`, and `npm run build` check the code, run isolated tests, and produce the frontend in `dist/`.
- After building, run `npm run test:browser` with Google Chrome installed. It serves the built frontend and API on a temporary local port and exercises sign-up, project management and session handling at mobile and desktop widths.

Tests use their own temporary MongoDB instance and ignore the development database. They need access to download MongoDB on the first run. On Windows PowerShell, use `npm.cmd` in place of `npm` if script execution policy blocks `npm.ps1`.
