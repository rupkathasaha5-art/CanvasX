# Implementation plan

Implement incrementally, updating status as work is completed. `SPEC.md` defines the full feature requirements and acceptance criteria; each milestone also requires the applicable testing and review workflow in `AGENTS.md`.

## 1. Foundation and architecture — Complete

- Establish the specified frontend/backend stack, modular layout, environment configuration, `.gitignore`, `.env.example`, lockfiles and development, build, lint and test scripts. Inspect Git and remote configuration without changing existing work; follow the approval policy for any GitHub setup.
- Define and document API contracts, authentication/session strategy, user, project and export-history schemas, asset storage, versioned project serialization, block content/style/layout model, registry, template categories and shared preview/export rendering. Resolve unclear major decisions before implementation.
- **Acceptance:** A clean setup runs the documented development and verification commands; configuration uses placeholders and no secrets. Architecture supports new block types and template categories without major editor, persistence or export rewrites.

## 2. Accounts and project services — Complete

The [API guide](docs/architecture.md) describes authentication, profiles, projects and export history. Automated tests cover isolated MongoDB persistence, session rotation and revocation, conflicting edits and access across accounts. The screens follow in Milestone 3.

- Implement registration, login, logout, persistent sessions, protected routes and profile viewing/editing. Build user-owned project CRUD and export-history services with validation and authorization.
- **Acceptance:** Users can manage their profile and projects across sessions; unauthenticated users and other users cannot read or modify private data. Invalid inputs and failed requests have clear responses; success, failure and authorization tests pass using isolated data.

## 3. Application shell and dashboard — Complete

The landing page, account screens and protected dashboard are connected to the API. Continue editing opens project details with renaming, a section overview and export history. The visual canvas follows in Milestone 4. Run `npm run build` and then `npm run test:browser` to check the workspace in Chrome.

- Build the responsive landing and authentication pages and a consistent application shell. Implement the dashboard, project creation, renaming, deletion confirmation, previews, timestamps, recent project and continue-editing flow.
- **Acceptance:** Landing navigation and calls to action work; the dashboard shows profile, projects, recent project, export history and accurate statistics, with useful loading, error and empty states. Project actions persist and work across reloads.

## 4. Block system, templates and canvas — Complete

The canvas supports six section types, blank projects, Professor and Research profile templates, grid placement, resizing, history and manual saves. Chrome tests cover editing and restoring a saved document. Gallery and hero illustrations are built in. Image uploads and autosave follow in Milestone 5.

- Implement the extensible registry and six responsive blocks: hero, about, gallery, publications, contact and footer. Add blank and previewable academic/professor templates, including research interests, with editable supported blocks.
- Build the editor layout and controls for adding, selecting, moving, resizing, reordering, duplicating and deleting blocks, with grid snapping, alignment guides, placement constraints and undo/redo.
- **Acceptance:** A user can assemble and customize a complete professor portfolio; all six blocks and templates work responsively. Placement, resizing, snapping, alignment, selection and undo/redo work and are tested; unsupported placements and overflow are prevented. New blocks and template categories fit the documented architecture.

## 5. Editing, images and persistence — Complete

The editor now supports inline formatted text, typography controls, project-owned hero and gallery images, autosave and retry. Chrome tests verify formatting, gallery ordering, replacement, restoration after login and edits made during a delayed save. Offline asset packaging follows in Milestone 6.

- Add inline rich text, typography, spacing, colors and links; support image import, validation, alt text, replacement, arrangement and resizing. Implement autosave, status, retry and restoration of serialized projects.
- **Acceptance:** Changes appear immediately and content, formatting, images, publications, layout and styles survive reload and login. Invalid uploads are rejected clearly; save failures are visible and retryable. Tests cover image validation, autosave and restoration.

## 6. Preview, accessibility and export — Complete

Desktop, tablet and mobile previews share a self-contained HTML file with embedded images and fonts. Chrome tests verify offline rendering, preview consistency, keyboard access, failed exports and historical downloads. The current block set needs no ZIP. History entries created before snapshot support remain informational.

- Provide desktop, tablet and mobile preview modes and actionable checks for missing alt text, detectable contrast and heading issues. Implement offline self-contained HTML export, with ZIP where needed, embedded assets and successful export history/downloads.
- **Acceptance:** Preview hides editor controls and matches the exported responsive site. A downloaded export works offline with required assets, formatting, images and supported interactions; failures are clear. Accessibility warnings and keyboard controls work. Tests cover offline export and preview/export consistency.

## 7. Integration, CI and release readiness — Complete locally

The [CI workflow](.github/workflows/ci.yml) and [release guide](docs/release.md) cover the lockfile install, lint, tests, build, Chrome and dependency audit. The production server serves the UI and API behind a same-host HTTPS proxy. Local checks passed with isolated test data. The first hosted Actions run and any authorized deployment checks remain external verification steps.

- Complete end-to-end browser flows, security and accessibility review, responsive checks, documentation, production configuration and GitHub Actions using lockfiles and isolated services. Verify all SPEC.md acceptance criteria and address confirmed defects.
- **Acceptance:** Applicable lint, type checks, tests, browser flows and production builds pass or uncompleted checks are reported. README documents setup, commands, architecture, block and template extension and export. No credentials appear in source or exports. Deployment or paid resources occur only with approval, followed by critical-flow verification.

## Pre-deployment editor refinements — Complete locally

- Allow two-dimensional placement with a live preview, alignment guides and a collapsible properties panel.
- **Acceptance** – Sections can sit side by side, move independently and retain placement through save, undo, preview and export. Narrow screens stack sections. Selecting a section or using the toolbar icon restores the hidden panel.

## Vercel Hobby release — Hosted verification pending

- Serve the Vite build and Express API together with a free Atlas database and private runtime variables.
- **Acceptance** – Confirm the free plans, HTTPS, API health, sign-in, project isolation, image upload, persistence, direct navigation, preview, offline export and logout on the hosted URL.

## Cloudinary image storage — Production upload verification pending

The first release is live. A reported upload failed before the application saved its image reference. Deploy the revised WebP request and error reporting, then confirm a new image appears in Cloudinary and survives reload and offline export.

- Use authenticated Cloudinary storage for new uploads when configured. Preserve existing MongoDB images and offline exports.
- **Acceptance** – Verify owner-only image access, optimized uploads, legacy reads, provider errors, retryable project cleanup and offline exports. Check a real upload and cleanup after configuring the production secret and deploying.
