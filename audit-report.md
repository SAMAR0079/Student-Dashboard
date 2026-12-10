# StudentHub project audit

Audit date: 2026-12-10

## Stack and architecture

- Frontend: static single-page application using AngularJS 1.8.2, plain JavaScript, HTML, and CSS. There is no React, Vite, or Next.js runtime.
- Build: Node.js script (`scripts/build.js`) copies browser assets to `dist/` and generates `dist/config.js`. npm and `package-lock.json` v3 are used.
- Runtime package versions in the lockfile/install: Express 5.3.0, Mongoose 9.13.4, cors 2.8.6. MongoDB is only used by the separate Express server. The Vercel frontend does not need it.
- Node: project now declares Node >=20.19.0, required by Mongoose 9 for the optional server. npm 11.19.0 and Node 26.7.0 were available during this audit.
- UI: custom HTML/CSS, locally bundled AngularJS, no component or CSS framework.
- Navigation: AngularJS sections selected through hash routes (`#/dashboard`, `#/tasks`, etc.). These are client-side fragments, so refreshing them requests the same `/` document. Unknown hashes route to the custom 404 page. Unknown URL paths use Vercel's `404.html` handling.
- API: shared `ApiClient` and `DashboardDataService` in `dashboard-services.js`. Base URL and collection/auth endpoints are configurable in browser configuration. Bearer token is read from localStorage; this is exposed to same-origin JavaScript and is not suitable for high-risk authentication without an XSS-resistant backend/session design.
- Data: `data.json` supplies sample data in seed mode. CRUD changes exist in memory for the current page session and are not saved to disk/server. With seed mode off, API responses are used and no seed records are loaded.
- Auth: UI and API calls exist, plus a demo user path. There is no production auth session lifecycle or demonstrated end-to-end auth integration. The Express/MongoDB server is a separate service and is not deployed by the static Vercel build.
- Security finding: the optional Express backend currently stores and compares plaintext passwords and does not issue/validate authentication sessions. Do not expose that backend to production users until authentication is redesigned with password hashing and real session/token validation. The frontend's localStorage bearer-token hook is only a transport capability, not authentication by itself.
- Database: Mongoose/MongoDB for the optional Express app only.
- Environment: build-time `STUDENT_*` settings are copied into the public browser config. Values must be considered public. Never put secrets there.
- Vercel: `npm run build`, output `dist`; Vercel's static 404 file handles unknown paths. No Vercel function or backend is configured.

## Findings and changes

- The Vercel catch-all route previously rewrote every unknown path to `index.html`, preventing the custom 404 from being served. Removed that rewrite; Vercel can use the included `404.html`.
- An invalid hash changed after initial load could select a nonexistent section and render an empty content area. Invalid hash changes now navigate to `/404.html`.
- AngularJS was already bundled locally, but the page also attempted to load it from Google if missing. Removed that unnecessary external runtime fallback.
- Multipart requests previously received a forced JSON content type. The API client now allows `FormData` to set its boundary.
- Endpoint names are centralized in runtime config with defaults in the shared service. API base URL, request timeout, and endpoint paths are the frontend integration points.
- Added the Mongoose-compatible Node minimum to package metadata.
- `.gitignore` excludes `.env`, `.env.*` except `.env.example`, generated `dist`, dependencies, and Vercel metadata.

## Verification and limits

- `npm run build` completed successfully on Node 26.7.0 / npm 11.19.0 and generated `dist/`.
- Both seed-enabled and seed-disabled builds were generated and their public configuration inspected; final `dist/` was rebuilt with seed mode enabled.
- `node --check` passed for `app.js`, `dashboard-services.js`, `config.js`, `scripts/build.js`, and `server.js`.
- `npm audit --omit=dev` completed successfully and reported 0 vulnerabilities. No dependency updates were needed.
- Git was unavailable in the execution environment, so repository status and commit history could not be inspected.
- No browser automation, lint, type-check, or unit-test scripts are configured. A visual cross-device and interaction sweep was not performed; this report does not claim those checks passed.
- The optional Express server is not a Vercel deployment target in the current configuration. Deploy it separately if a backend is needed, configure CORS, and set the frontend API URL.

## Deployment assessment

The static frontend production build succeeds and is suitable for a Vercel static deployment in seed mode. Backend mode depends on a separately deployed API with matching endpoints and CORS configuration. Full production readiness is not certified until browser route/interaction checks are completed and auth/session behavior is integrated with the intended backend. The optional bundled server is not safe to expose as-is.
