# CanvasX

CanvasX is a single-page portfolio builder in development. Browse examples at `/`, register or log in, then use `/dashboard` to edit your profile and manage projects. Continue editing opens your most recently modified portfolio. See [SPEC.md](SPEC.md), [PLAN.md](PLAN.md) and the [API and architecture guide](docs/architecture.md).

## Build a portfolio

1. Open a project. Start blank or preview a Professor or Research profile under Templates. Applying a template replaces the current sections and can be undone.
2. Click a block to insert it after the selection, or drag it onto the page. Click a heading or paragraph to edit it directly. Select text for bold, italic, underline or a link. Set the text style and font size in the formatting bar, then select Done. The inspector controls the section typeface, line spacing, colors and padding.
3. Drag from the library to place a half-width section anywhere on the canvas. Drag its purple label to move it, then use the right edge to resize. The dotted canvas, live preview and alignment lines show where it will land. Sections move down to avoid overlap and stack on canvases up to 480 px wide. Click the panel icon to hide or show properties, or click a section to reopen them. Properties also includes move buttons, width and offset sliders, duplication and deletion.
4. In a Hero or Gallery section, choose **Upload image**. Use a static JPEG, PNG or WebP up to 5 MiB (4 MiB on Vercel) and 25 megapixels. Add alternative text, then use the width slider and alignment menu. Gallery arrows move an image with its caption. Replacing an image clears the previous alternative text.
5. Use the toolbar to undo and redo. The editor saves automatically after a short pause. **Save** sends changes immediately. Wait for **Saved** before leaving. If a save fails, keep the tab open, correct any invalid fields or restore connectivity, then choose **Retry save**. For a revision conflict, copy unsaved work before reloading the newer project.

## Preview and download

- Open **Accessibility checks** to review missing alternative text, low contrast and heading structure. Select a warning to jump to that section. These checks cover common issues and do not establish full accessibility compliance.
- Choose **Preview** and switch between Desktop (1280 px), Tablet (768 px) and Mobile (390 px). On a smaller display, scroll horizontally to inspect a wider preview. Use **Edit** or Escape to return.
- After the editor shows **Saved**, select **Export HTML** in the toolbar or preview. Open the downloaded HTML file directly in a browser. Photos, illustrations, styles and fonts work offline. Visiting external links still requires connectivity.
- Use **Download HTML** in dashboard history to rebuild a previous export from its saved revision. Older history entries without snapshots have no download button. Deleting a project removes its stored history and images.

## Setup

1. Install Node.js 22.12 or newer and run `npm ci` in the project folder.
2. If you don't already have a local `.env`, copy `.env.example` to `.env`. Replace the `SESSION_SECRET` placeholder with a private random value. Generate one locally with `node -p "require('node:crypto').randomBytes(32).toString('hex')"`. Keep this value stable across restarts and never commit it.
3. Run `npm run dev`. Open the URL printed by Vite. Visit `/api/health` on that same origin to check the proxy. The API uses `PORT` (default 3001).

Leave `MONGODB_URI` empty for local development on a trusted machine. A MongoDB process runs on a random loopback port without database authentication and stores data under `~/.canvasx/mongo`. The initial download can be large (about 882 MB on Windows). Run one local API at a time. To use an existing MongoDB server, set `MONGODB_URI` to a database URL such as `mongodb://127.0.0.1:27017/canvasx`.

## Commands

- `npm run dev` starts Vite and the API together; `npm run dev:web` and `npm run dev:api` run them separately.
- `npm start` requires `MONGODB_URI`. With `NODE_ENV=production`, it serves the built application and API together behind a local HTTPS proxy. The [release guide](docs/release.md) also covers Vercel Hobby with a serverless API, MongoDB Atlas and a 4 MiB hosted upload limit.
- Set the optional server secret `CLOUDINARY_URL` to store new uploads as authenticated Cloudinary images. Leave it blank for local MongoDB storage. Existing MongoDB images stay readable. See [Cloudinary setup](docs/release.md#cloudinary-image-storage).
- `npm run lint`, `npm test`, and `npm run build` check the code, run isolated tests, and produce the frontend in `dist/`.
- After building, run `npm run test:browser` with Google Chrome installed. It serves the built frontend and API on a temporary local port, exercises editing and account flows, and compares an offline download against each preview size.
- `npm run verify` runs lint, unit and API tests, the production build, then the Chrome suite. [GitHub Actions](.github/workflows/ci.yml) runs this command and `npm audit --audit-level=high` on pushes and pull requests after a clean install.

Tests use their own temporary MongoDB instance and ignore the development database. They need access to download MongoDB on the first run. On Windows PowerShell, use `npm.cmd` in place of `npm` if script execution policy blocks `npm.ps1`.
