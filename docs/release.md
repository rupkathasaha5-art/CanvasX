# CanvasX release guide

## Verify a checkout

Use Node.js 22.12 or later in the Node 22 line, npm and Google Chrome. Run the following commands in a clean checkout. On Windows, use `npm.cmd` if PowerShell blocks `npm.ps1`.

```sh
npm ci --no-audit
npm run verify
npm audit --audit-level=high
```

The [workflow](../.github/workflows/ci.yml) runs these checks on pushes and pull requests with read-only repository access. It does not deploy. The test processes create temporary MongoDB instances and generate independent session secrets. The first run needs network access for dependencies and the MongoDB binary. No deployment credentials are needed.

| Area | Automated coverage |
| --- | --- |
| Accounts and isolation | Registration, profile changes, sessions across restarts, logout, input validation and ownership of projects, images and snapshots |
| Projects and dashboard | Creation, renaming, recent project, statistics, export history, deletion and empty states |
| Editor and templates | All six block types, template loading, placement, resize, bounds, history and publication entries |
| Persistence | Formatting, gallery order, uploads, retry, revisions and edits during a delayed save |
| Accessibility and layout | Mobile navigation, keyboard dialogs, basic contrast, headings, alternative text and viewport checks |
| Offline portfolio | Preview parity at three widths, image decoding, embedded fonts, link destinations, export failure, no external requests and historical download |
| Production | Configuration validation, HTTPS enforcement, cookie flags, response headers, built assets, deep links and private file exclusions |

Tests run in Chrome with a simulated local proxy. They do not exercise a real certificate, the target host, a production database or every browser and assistive technology.

## Vercel Hobby deployment

For personal, non-commercial use, select a [Hobby](https://vercel.com/docs/plans/hobby) workspace and an [Atlas Free M0 cluster](https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/). Use the included vercel.app hostname. Stop if setup requires a paid plan, trial, add-on or billing details.

- Deploy the repository root using [vercel.json](../vercel.json). Vite builds the static frontend. Requests under `/api` route to [api/canvas.js](../api/canvas.js). Use Node 22.x. No local proxy or persistent server process is needed.
- Set `MONGODB_URI` and `SESSION_SECRET` as sensitive production variables in Vercel. Use an authenticated Atlas URI with a dedicated database name and a database-scoped user. Use a fresh, stable random secret of at least 32 characters. Keep production credentials out of preview environments, client variables and Git. Configure Atlas network access for authorized traffic only.
- Hosted uploads and optimized images have a 4 MiB cap to stay below the [function payload limit](https://vercel.com/docs/functions/limitations). The function reuses a small connection pool per instance. Login throttling is per instance. Monitor storage and free usage quotas.
- Complete the hosted checks below before sharing the URL.

## Cloudinary image storage

1. In a dedicated Cloudinary product environment on the free plan, open [Settings → API Keys](https://cloudinary.com/documentation/developer_onboarding_faq_find_credentials). Fill in the API environment variable template privately. Its value has the form `cloudinary://<api_key>:<api_secret>@<cloud_name>`.
2. Add the value to Vercel as a **Production Secret** named `CLOUDINARY_URL`. Do not paste the variable name into the value, prefix the key with `VITE_`, or share it with previews. Use a separate test environment for local Cloudinary testing.
3. Deploy the revision containing the adapter. Upload a test photo, check its authenticated entry under the `canvasx/` public ID prefix, reload the project, verify offline export, then delete the test project and confirm cleanup. Monitor storage and delivery usage on the free plan.

Keep access to the same Cloudinary product environment for the lifetime of its images. Missing credentials disable cloud reads and cleanup. Failed uploads return an error rather than silently storing another copy. If deletion stops partway, restore provider access and retry deletion from the dashboard. Previously stored MongoDB images require no migration.

### Troubleshooting hosted uploads

The health endpoint checks MongoDB connectivity only. Test Cloudinary with a small JPEG or PNG in a dedicated project. If the upload fails, check the message under Upload image or the sanitized `[image upload]` category in Vercel runtime logs. For authentication failures, verify the active API key, secret and cloud name belong to the same product environment. Keep credentials out of logs and chat. After replacing a production secret, deploy again. For permission failures check authenticated upload access. For rate limits wait before retrying.

## Self-hosted production configuration

The supported topology is one Express process and an HTTPS reverse proxy on the same trusted host. The server binds to IPv4 loopback. A proxy on another machine or isolated container requires an explicit networking and proxy-trust design.

| Variable | Runtime requirement |
| --- | --- |
| `NODE_ENV` | Set to `production` to serve the application and enforce HTTPS. |
| `PORT` | Local port from 1 to 65535, default 3001. |
| `MONGODB_URI` | Connection URI for a dedicated database with authentication and encrypted transport. The account needs to create collections and indexes and read and write application data. |
| `SESSION_SECRET` | A private random value with at least 32 characters, distinct from development. Keep it stable across restarts. Rotation invalidates existing sessions. |

1. Build using the full lockfile installation above. Package `dist/`, `server/`, `shared/`, `package.json` and `package-lock.json`. Install runtime dependencies with `npm ci --omit=dev` on the target platform. Keep secrets outside the build and source tree.
2. Set the runtime variables through the host's secret and configuration service. Run `npm start` with a process supervisor. The application requires the built entry point and a MongoDB connection. Static assets use immutable caching, while the HTML entry point revalidates.
3. Terminate TLS at the local proxy and redirect public HTTP traffic to HTTPS. Forward the application and API together. Replace client-supplied forwarding headers with the actual scheme and client IP. Allow 5 MiB image uploads. Do not cache API responses or expose the application port externally.
4. Back up MongoDB before a release. Keep the previous build and lockfile for rollback. Monitor database storage because replaced images remain for undo and historical exports until project deletion. Authentication throttling is per process.

The following Nginx location belongs inside the HTTPS virtual host when using the default application port.

```nginx
location / {
    client_max_body_size 5m;
    proxy_pass http://127.0.0.1:3001;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $remote_addr;
}
```

## After an authorized deployment

Check `/api/health` for HTTP 200. This endpoint reports the driver's connection state. Verify HTTPS, login, secure cookies, direct navigation to a project, uploading an image, saving and reopening edits, preview, a disconnected HTML download and logout using a dedicated test account. Confirm a second account cannot open the test project. If critical checks fail, restore the prior release and investigate before directing users to the new build.
