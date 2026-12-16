# Project Overview

## Project Name

CanvasX

## Project Type

Web-based Website Maker

## Description

Create a drag-and-drop single-page website builder focused on producing polished single-page portfolios (HTML+CSS+JS export). Provide a library of responsive UI blocks (hero, bio, publications, contact), autosave, project persistence, and one-click export to a single self-contained HTML (or ZIP) file. Emphasize smooth, fast, and usable UI.

The initial use case is academic and professor portfolios. The application should have a modular, extensible architecture that allows additional website types and use cases to be introduced in the future without major architectural changes.

Future use cases may include student portfolios, developer portfolios, research portfolios, personal websites, and professional profiles. These future use cases do not need to be fully implemented in the initial release.

# Tech Stack

## Frontend

- React
- Vite
- Tailwind CSS
- HTML5 Drag and Drop API
- interact.js for drag, resize, snapping and alignment where appropriate

## Backend

- Node.js
- Express

## Database

- MongoDB
- Mongoose

## Export

- HTML
- CSS
- JavaScript
- Blob API for client-side downloads
- ZIP generation if needed

# Features

## 1. Authentication and User Management

- User registration.
- User login and logout.
- Secure password hashing.
- Protected routes.
- User-specific projects and portfolio data.
- Profile viewing and editing.
- Persistent authentication sessions.
- Prevent users from accessing or modifying another user's projects.

## 2. Landing Page

- Attractive, modern landing page introducing CanvasX.
- Explain the purpose of the website builder.
- Showcase example portfolio previews.
- Highlight major features.
- Provide clear Get Started and Login buttons.
- Include responsive navigation.
- Maintain visual consistency with the rest of the application.

## 3. Dashboard

- Display general user information.
- Show the user's profile.
- Display the current or most recently edited project.
- Provide a Continue Editing option.
- Display existing projects.
- Display exported portfolios and export history.
- Show useful statistics, including total projects and exported portfolios.
- Provide a New Project button.
- Provide clear empty states for users without projects or exports.

## 4. Project Management

- Create new portfolio projects.
- Name and rename projects.
- View all existing projects.
- Open and edit existing projects.
- Delete projects with confirmation.
- Display project thumbnails or previews.
- Display creation and last-modified timestamps.
- Persist projects separately for each user.
- Automatically save project changes.
- Restore saved projects after page reload or login.
- Display autosave status.
- Handle save failures and allow retrying.

## 5. Visual Canvas Editor

- Provide an interactive canvas for building single-page websites.
- Support drag-and-drop placement of predefined blocks.
- Allow users to place blocks in desired positions within the supported layout system.
- Allow users to reorder blocks.
- Provide resize controls for blocks.
- Support resizing using handles where appropriate.
- Allow selecting, moving, duplicating and deleting blocks.
- Display a clear selection outline for the active block.
- Provide visual feedback during dragging and resizing.
- Support snap-to-grid.
- Provide alignment guides and snapping assistance.
- Keep layouts responsive across screen sizes.
- Prevent invalid block placements and unintended overflow.
- Support undo and redo for editing operations.
- Maintain consistent behavior between the editor, preview and exported website.

## 6. Block Library

Provide at least six reusable, responsive blocks.

### Hero Block

- Name or main heading.
- Professional title.
- Short introduction.
- Profile image or illustration.
- Configurable call-to-action buttons.

### About Block

- Biography.
- Educational background.
- Professional experience.
- Research interests or areas of expertise.

### Gallery Block

- Multiple images.
- Image captions.
- Responsive grid layouts.
- Image ordering and arrangement controls.

### Publications Block

- Publication titles.
- Authors.
- Publication year.
- Journal or conference name.
- DOI or external publication links.
- Support for multiple publication entries.

### Contact Block

- Email address.
- Professional links.
- Social links.
- Configurable contact information.

### Footer Block

- Name or organization.
- Copyright information.
- Relevant links.

### Block Controls

- Add blocks from the library to the canvas.
- Edit block content.
- Customize supported styles.
- Duplicate blocks.
- Remove blocks.
- Reorder blocks.
- Reuse block components across templates and projects.

## 7. Text Editing and Customization

- Support inline WYSIWYG text editing.
- Allow users to edit text directly within the canvas.
- Support text formatting such as bold, italic and underline.
- Support headings and paragraph styles.
- Allow configurable font sizes.
- Allow text and background color customization.
- Support links in editable text.
- Provide typography and spacing controls.
- Reflect changes immediately in the canvas.
- Persist formatting and content during autosave.
- Preserve formatting in exported websites.

## 8. Image Management

- Allow users to import images.
- Support image placement on the canvas.
- Provide image grid layouts.
- Support snapping and alignment for images.
- Allow resizing and replacing images.
- Provide alternative text for accessibility.
- Validate image types and file sizes.
- Optimize images during export where appropriate.
- Ensure exported images work offline.

## 9. Academic Portfolio Templates

- Provide ready-made academic portfolio templates.
- Include a professor portfolio template.
- Include relevant sections such as hero, about, research interests, publications, gallery and contact.
- Allow users to preview templates before selecting them.
- Allow users to customize every supported block after applying a template.
- Support starting from a blank canvas.
- Preserve template styling and responsive behavior.
- Keep the template architecture extensible for future portfolio categories.

## 10. Preview Mode

- Provide a live preview of the portfolio.
- Support desktop, tablet and mobile previews.
- Allow switching between editing and preview modes.
- Hide editor controls during preview.
- Display the website as an end user would see it.
- Keep preview content, styling and layout consistent with the exported website.

## 11. Accessibility Checks

- Provide lightweight accessibility checks.
- Identify missing image alternative text.
- Identify insufficient text contrast where detectable.
- Identify missing or inappropriate heading structure where detectable.
- Show clear, actionable warnings.
- Support keyboard navigation for important editor controls.
- Use accessible labels and visible focus states.

## 12. Export System

- Provide one-click portfolio export.
- Export a single-page website using HTML, CSS and JavaScript.
- Support a self-contained HTML file with embedded assets.
- Support ZIP export if needed for bundled assets.
- Ensure the exported website renders correctly offline.
- Include required images, fonts, styles and scripts in the export.
- Optimize images where appropriate.
- Preserve responsive layouts.
- Preserve text formatting, block positions and styling.
- Ensure the exported website closely matches the in-app preview.
- Record successful exports in the user's export history.
- Allow users to download previously exported portfolios where stored.
- Handle export failures clearly.

# Extensibility Requirements

- Keep the editor, block library, templates, project management and export system modular.
- Use reusable components and a consistent block data model.
- Maintain a centralized registry or equivalent mechanism for supported block types.
- Separate block content, styling and layout properties where practical.
- Design project serialization so that additional block types can be supported later.
- Keep export rendering compatible with the supported block system.
- Avoid hardcoding academic-specific fields throughout the core editor.
- Allow future template categories to reuse the existing editor and block system.
- Support future use cases such as developer portfolios, student portfolios, personal websites and professional profiles.
- Implement academic portfolios as the initial use case.
- Future use cases should be possible without requiring a major rewrite of the editor, persistence layer or export system.
- Document important data structures so future features can be added safely.

# UI Design Requirements

- Create an attractive, functional and responsive interface.
- Maintain a consistent design system across the landing page, authentication pages, dashboard, project management pages and editor.
- Use the local `CanvasX-UI-Concept.html` file as a visual reference when available.
- Follow the reference's lavender gradient theme, complementary accent colors, typography, spacing and general visual direction.
- Use distinctive and readable typography such as Space Grotesk for the interface and Fraunces for display headings where appropriate.
- Use a clear editor layout with a block library on the left, canvas in the center and properties panel on the right.
- Provide a top toolbar containing project navigation, autosave status, undo, redo, preview and export controls.
- Ensure controls are intuitive and provide clear feedback.
- Provide loading, empty, success and error states.
- Maintain readable contrast and accessible navigation.
- Adapt the interface for desktop, tablet and mobile screens.
- Prioritize smooth interactions and usable editing controls.

## UI Reference Flexibility

- The reference HTML is a visual design concept.
- The actual UI design may change during implementation to improve usability, responsiveness, accessibility or alignment with project requirements.
- The implementation may refine layouts, components, spacing, colors and interactions while maintaining a consistent visual identity.
- Functional requirements take priority when the reference design needs adjustment.
- Implement the final interface using React and Tailwind CSS.
- Keep the reference HTML local and exclude it from Git using `.gitignore` if it is provided only for design guidance.

# Acceptance Criteria

## 1. Portfolio Creation

- A user can create a new portfolio project.
- A user can start from a blank canvas or an academic template.
- A user can build a complete one-page professor portfolio using the editor.
- The portfolio can display necessary information, including biography, professional title, research interests, publications and contact details.

## 2. Canvas Editing

- Users can drag predefined blocks onto the canvas.
- Users can select, move, resize, reorder, duplicate and delete blocks.
- Grid snapping and alignment guides function correctly.
- Text changes appear immediately.
- Undo and redo restore supported editing operations.
- The editor remains usable while working with multiple blocks.

## 3. Block Library

- At least six responsive block types are available.
- Every block can be added and customized.
- Block content and styles persist correctly.
- Blocks behave appropriately across supported screen sizes.

## 4. Image Management

- Users can import supported images.
- Images can be resized, arranged and replaced.
- Invalid image uploads are handled clearly.
- Images are included in offline exports.
- Image optimization works without noticeably reducing portfolio quality.

## 5. Project Persistence

- Projects are stored separately for each user.
- Autosave works after editing.
- Saved projects retain their content, layout and styling after reload.
- The project list persists across reloads and login sessions.
- Publication lists persist across reloads.
- Users receive clear feedback if saving fails.

## 6. Dashboard

- The dashboard displays the user's profile.
- The current or most recently edited project is visible.
- Existing projects are listed.
- Exported portfolios and export history are displayed.
- Project and export statistics reflect saved data.
- Users can continue editing a project from the dashboard.

## 7. Preview

- Desktop, tablet and mobile previews work.
- Editor controls are hidden in preview mode.
- Preview updates reflect project changes.
- The preview resembles the exported website.

## 8. Offline Export

- A working HTML file or ZIP can be downloaded.
- The exported portfolio opens correctly without an internet connection.
- The exported portfolio closely resembles the in-app preview.
- Required styles, images, fonts and scripts are included.
- Supported links and interactions remain functional where applicable.

## 9. Accessibility

- The editor provides useful accessibility warnings.
- Missing alternative text is detected.
- Basic contrast checks are available.
- Important controls can be operated using a keyboard.
- The interface remains readable and usable across screen sizes.

## 10. Security

- Unauthenticated users cannot access protected project data.
- Users cannot view or modify another user's private projects.
- User inputs and uploaded files are validated.
- Editable content is handled safely to prevent script injection.
- Credentials and secrets are not exposed in source code or exports.

## 11. Extensibility

- New block types can be added with minimal changes to core editor logic.
- New template categories can reuse existing components.
- Project data can be serialized and restored consistently.
- The export system supports registered block types.
- The architecture supports additional website use cases in the future.

# Development Workflow Requirements

## 1. Project Setup

- Use the tech stack specified in this specification.
- Follow a modular, maintainable folder structure.
- Configure frontend and backend as needed.
- Configure environment variables.
- Create `.gitignore` and `.env.example`.
- Never hardcode credentials or API keys.
- Configure development, build, lint and test scripts.
- Use compatible, supported dependency versions.

### Git and GitHub Setup

- Check whether Git is initialized and initialize it if needed.
- Check the current branch and existing Git remotes. Preserve existing configuration and changes.
- If a GitHub repository is already connected, verify the destination before proposing any push.
- If no GitHub repository is connected, ask whether I want to connect an existing repository or create a new one.
- For a new repository, ask me for the repository name and whether it should be public or private.
- Show the repository name, owner and visibility, then ask for my explicit approval before creating it.
- Help me authenticate with GitHub if needed. Never request or store credentials in project files.
- Ask for approval before configuring or changing the Git remote URL.
- Ask separately before every local commit and every push. Repository creation approval does not authorize either action.

## 2. Planning

- Read this specification before implementation.
- Create `PLAN.md` with incremental milestones.
- Identify architecture, database schemas and API contracts.
- Plan the block data model and export architecture.
- Identify unclear requirements before making major decisions.
- Include acceptance criteria for every feature.
- Track completed and pending milestones.
- Plan extensibility for future template categories and website use cases.

## 3. Implementation

- Implement one feature at a time.
- Follow existing coding conventions.
- Reuse components and utilities where appropriate.
- Handle loading, success and error states.
- Validate frontend and backend inputs.
- Enforce authentication and authorization where needed.
- Avoid unnecessary dependencies.
- Preserve existing user changes.
- Keep the editor and export system consistent.

## 4. Automated Testing

After implementing every feature

- Write relevant unit and integration tests.
- Test successful and failed scenarios.
- Test edge cases and authorization.
- Run browser tests for important user flows where applicable.
- Run lint, type checks and build checks where applicable.
- Fix confirmed defects and rerun affected tests.
- Use isolated test data and databases.
- Never weaken tests just to make them pass.
- Report any checks that could not be completed.

Include tests for

- Block placement and resizing.
- Undo and redo.
- Autosave and project restoration.
- User authorization.
- Image validation.
- Template loading.
- Offline export.
- Preview and export consistency.

## 5. Code Review

Before proposing a commit

- Review the changes for bugs.
- Check security and authorization.
- Check error handling.
- Check unnecessary complexity.
- Check for accidentally exposed secrets.
- Verify the feature meets its acceptance criteria.

## 6. Git Branch Workflow

- Work on the current branch by default.
- Do not create or switch branches unless I request it.
- Keep each commit focused on one feature or fix.
- Preserve unrelated and pre-existing changes.
- Never force-push.
- Never amend existing commits without permission.
- Never reset, delete or rewrite existing commits without permission.

## 7. Local Commit Approval

- After completing a feature or meaningful fix, run relevant tests and applicable lint and build checks.
- Review the changes and check for secrets before proposing a commit.
- Propose a descriptive commit message using Conventional Commits where appropriate.
- Show the files and changes to be included, along with test results and any unresolved issues.
- Ask for my explicit permission before every local commit, even when all checks pass.
- If I decline, leave the changes uncommitted and continue only with work I request.
- Stage only the approved feature changes. Preserve unrelated and pre-existing changes.
- If tests fail, cannot be run, or changes cannot be safely separated, report the issue and ask before committing.
- Report the commit message and hash after an approved commit.

Example commit messages

- `feat: add visual canvas editor`
- `feat: implement project autosave`
- `feat: add offline portfolio export`
- `fix: resolve block resizing issue`
- `test: add project authorization tests`
- `docs: update setup instructions`

## 8. GitHub

- Prepare the repository for GitHub using the setup and approval rules in Section 1.
- Check Git status, the current branch and the configured remote.
- Check changes intended for staging and pushing for secrets and unwanted files.
- Ask separately for my explicit permission before every push to GitHub.
- Before pushing, show the destination repository, branch and commits to be pushed.
- If I decline a push, keep the commits locally.
- Use the visibility I explicitly approve when creating a repository.
- Ask before creating a remote repository or changing the remote URL.
- Do not bypass branch protections or force-push.
- Keep local UI reference files excluded from Git where appropriate.

## 9. Continuous Integration

- Configure GitHub Actions.
- Run appropriate checks on pushes and pull requests.
- Install dependencies using the lockfile.
- Run lint, tests and production builds.
- Use isolated test services where needed.
- Never use production credentials in tests.

## 10. Documentation

- Create and maintain `README.md`.
- Document project setup and prerequisites.
- Document environment variables using placeholders.
- Document development and testing commands.
- Document important features and architecture.
- Explain the block data model and export process.
- Document how to add new block types and template categories.
- Keep documentation consistent with implemented code.

## 11. Deployment

- Prepare production build configuration.
- Verify environment variable requirements.
- Check security and deployment settings.
- Ask before deploying or creating paid resources.
- Verify critical user flows after an authorized deployment.

## 12. Communication

- Explain important decisions in simple terms.
- After each feature, summarize
  - What was implemented
  - Files changed
  - Tests run and results
  - Remaining issues
  - Proposed commit details, if ready for approval
  - Git commit details, if approved and committed
  - Push status, if applicable