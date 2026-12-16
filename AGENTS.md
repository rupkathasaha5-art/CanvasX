# Development guidance

Read `SPEC.md` before implementation; it is the source of detailed requirements and acceptance criteria. Keep `PLAN.md` current with completed and pending milestones.

## Conventions and implementation

- Use the specified React, Vite, Tailwind, Node/Express and MongoDB/Mongoose stack. Keep the editor, block registry, templates, persistence and export modular and extensible; document the block model and API contracts.
- Follow existing conventions, reuse components, avoid unnecessary dependencies and preserve unrelated user changes. Implement one feature at a time. Keep editor, preview and export behavior consistent.
- Provide responsive, accessible interfaces with loading, empty, success and error states. Validate inputs on client and server; enforce authentication and project ownership. Handle save and export failures clearly.
- Use the local UI concept as visual guidance when available; functionality and accessibility take precedence. Exclude a reference-only concept file from Git.

## Tests and review

- After each feature, write relevant unit and integration tests covering success, failure, edge cases and authorization; use isolated test data and databases. Run browser tests for important flows where applicable, plus applicable lint, type checks and builds. Fix confirmed defects and rerun affected checks; never weaken tests to pass. Report checks that could not run.
- Cover placement and resizing, undo/redo, autosave and restoration, authorization, image validation, template loading, offline export, and preview/export consistency.
- Before proposing a commit, review correctness, acceptance criteria, security and authorization, error handling, complexity and secrets.

## Git and approvals

- Check Git initialization, current branch, status and remotes; preserve existing configuration and changes. Work on the current branch unless the user requests another. Keep commits focused; do not force-push, amend, reset, delete or rewrite commits without the required permission (never force-push).
- After a feature or meaningful fix, automatically prepare a commit proposal: run applicable checks, review the diff and secrets, and present a descriptive Conventional Commit message, included files and changes, results and unresolved issues. **Ask for explicit permission before every local commit**; never commit automatically. Stage only approved changes, and report the message and hash after committing. If checks fail, cannot run, or changes cannot be safely separated, report this and ask before committing. If declined, leave changes uncommitted and continue only as requested.
- Verify the GitHub destination before proposing a push. Before every push, show the repository, branch and commits, inspect for secrets and unwanted files, and obtain separate explicit approval. Do not bypass branch protections. If declined, keep commits local.
- If no GitHub repository is connected, ask whether to connect an existing one or create one. For a new repository, ask for its name and visibility, show name, owner and visibility, and obtain explicit approval before creation. Ask before configuring or changing a remote URL. Repository creation approval does not authorize a commit or push. Help with authentication without requesting or storing credentials in project files.
- Ask before deployment or creating paid resources. Identify unclear requirements before major decisions. Preserve existing work and seek permission for destructive history changes as above.

## Documentation and security

- Maintain a README covering setup, prerequisites, placeholder environment variables, development and test commands, architecture, block data, export, and adding blocks and template categories. Keep it aligned with implemented behavior.
- Provide `.gitignore` and `.env.example`; never hardcode or expose secrets. Validate uploads and sanitize editable content against script injection; enforce user isolation. Use supported compatible dependencies and isolated CI services without production credentials.
- Configure GitHub Actions to install from lockfiles and run lint, tests and production builds on pushes and pull requests. After each feature, report changes, checks, remaining issues, commit proposal or approved commit details, and push status where applicable.
