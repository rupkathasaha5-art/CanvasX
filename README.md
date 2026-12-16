# CanvasX

CanvasX is a planned single-page portfolio builder. This milestone provides a React/Vite/Tailwind frontend shell and an Express API health endpoint; authentication, storage, the editor and export are not implemented yet. See [SPEC.md](SPEC.md) for requirements, [PLAN.md](PLAN.md) for milestones and [architecture](docs/architecture.md) for planned contracts.

## Setup

Install Node.js 22.12 or newer and npm. MongoDB will be required when persistence is implemented; the foundation does not connect to it. Run `npm ci` after obtaining the lockfile, copy `.env.example` to `.env`, and replace placeholders before implementing or using authentication. Never commit `.env`.

`PORT` controls the API port (default 3001); the Vite development proxy currently targets port 3001, so keep that value when using `npm run dev`. `MONGODB_URI` and `SESSION_SECRET` are reserved for later milestones and are not read yet. A production secret must be long, random and private.

## Commands

- `npm run dev` starts Vite and the API together; `npm run dev:web` and `npm run dev:api` run them separately.
- `npm start` starts the API. The API currently exposes `GET /api/health` only.
- `npm run lint`, `npm test`, and `npm run build` check the code, run isolated tests, and produce the frontend in `dist/`.

On Windows PowerShell, use `npm.cmd` in place of `npm` if script execution policy blocks `npm.ps1`. Production deployment, API authentication and serving the built frontend are not configured yet.
