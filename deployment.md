# StudentHub Deployment Guide

## 1. Project overview

StudentHub is a responsive, client-side student productivity dashboard. It includes dashboard metrics, tasks, calendar, timetable, subjects, notes, goals, focus mode, settings, authentication UI, loading/error states, and a custom 404 page.

The project uses AngularJS 1.8.2 in the browser. It also contains an optional Express 5/MongoDB backend for local or separate-server use. Vercel deploys the static frontend only; use seed mode unless a separate backend is configured. See [audit-report.md](./audit-report.md) for findings and verification limits.

## 2. Technology stack and detected versions

- AngularJS 1.8.2 (assets/angular.min.js)
- JavaScript, HTML5, CSS3
- Node.js >=20.19.0 (tested with Node 26.7.0)
- npm 11.19.0
- Express 5.3.0
- Mongoose 9.13.4
- MongoDB is optional
- cors 2.8.6
- Static build output: `dist/`

## 3. System requirements

- Node.js 20.19 or newer
- npm 10 or newer
- Git
- A GitHub account for GitHub-to-Vercel deployment
- A Vercel account
- MongoDB only if the separate Express backend will be used

## 4. Project folder structure

- `index.html` - application shell and page templates
- `app.js` - AngularJS controller and page behavior
- `dashboard-services.js` - API and seed service layer
- `config.js` - browser runtime configuration
- `data.json` - seed data
- `style.css` - complete application stylesheet
- `assets/` - local AngularJS and static assets
- `scripts/build.js` - static production build generator
- `404.html` - custom not-found page
- `server.js` - optional local Express/MongoDB backend
- `dist/` - generated production files (not committed)
- `vercel.json` - Vercel static routing configuration
- `.env.example` - environment variable template
- `deployment.md` - this guide

## 5. Installation instructions

```powershell
cd "C:\Users\hp\OneDrive\Desktop\Student Dashboard"
npm install
```

A `package-lock.json` is present, so `npm ci` is recommended for clean reproducible installs:

```powershell
npm ci
```

## 6. Local development setup

### Static seed-mode development

```powershell
npm run build
npm run preview
```

Open the URL printed by the preview command.

### Optional Express/MongoDB development

```powershell
npm start
```

Open `http://localhost:3000`. This starts the separate Express application; it is not required for the static Vercel deployment. The server attempts MongoDB and has local fallback behavior when MongoDB is unavailable.

## 7. Environment variables

This is a static application. The build script reads these variables and writes `dist/config.js`:

- `STUDENT_ENABLE_SEED_DATA=true` - use local seed data and keep CRUD changes in browser memory
- `STUDENT_ENABLE_SEED_DATA=false` - call the configured backend API
- `STUDENT_API_BASE_URL=/api` - backend URL base
- `STUDENT_API_TIMEOUT=15000` - request timeout in milliseconds

The build script reads these values from the process environment; it does not automatically load `.env`. Set them in your shell for local builds or in Vercel Project Settings for hosted builds. [.env.example](./.env.example) is a reference template, not a secret store. All `STUDENT_*` values are embedded into public browser configuration; never put credentials or private tokens in them. Optional endpoint overrides are `STUDENT_API_TASKS_ENDPOINT`, `STUDENT_API_SUBJECTS_ENDPOINT`, `STUDENT_API_NOTES_ENDPOINT`, `STUDENT_API_GOALS_ENDPOINT`, `STUDENT_API_EVENTS_ENDPOINT`, `STUDENT_API_TIMETABLE_ENDPOINT`, `STUDENT_API_PRODUCTIVITY_ENDPOINT`, `STUDENT_API_LOGIN_ENDPOINT`, and `STUDENT_API_REGISTER_ENDPOINT`.

PowerShell example:

```powershell
$env:STUDENT_ENABLE_SEED_DATA="true"
$env:STUDENT_API_BASE_URL="/api"
npm run build
```

Remove temporary variables after the build if needed:

```powershell
Remove-Item Env:STUDENT_ENABLE_SEED_DATA
Remove-Item Env:STUDENT_API_BASE_URL
Remove-Item Env:STUDENT_API_TIMEOUT
```

## 8. Seed data enable/disable instructions

Enable seed mode:

```powershell
$env:STUDENT_ENABLE_SEED_DATA="true"
npm run build
```

Disable seed mode:

```powershell
$env:STUDENT_ENABLE_SEED_DATA="false"
$env:STUDENT_API_BASE_URL="https://api.example.com/api"
npm run build
```

Seed mode contains meaningful sample records and supports local demonstration CRUD operations. It does not persist records to a server. Backend mode sends operations through `DashboardDataService` to the centralized API client.

## 9. API backend configuration

Set `STUDENT_API_BASE_URL` to the public API base URL. Update endpoint names in `dashboard-services.js` only if the backend contract differs. Do not add API URLs directly into page components.

The API client in `dashboard-services.js` centrally provides:

- GET, POST, PUT, and DELETE methods
- JSON request headers
- Optional bearer-token authentication
- Timeout handling
- Centralized network, unauthorized, forbidden, and server error messages

## 10. Production build instructions

```powershell
npm ci
npm run build
npm run preview
```

A successful build creates `dist/index.html`, `dist/404.html`, `dist/config.js`, and static assets.

## 11. Vercel account setup

1. Create or sign in to a Vercel account at https://vercel.com.
2. Choose Continue with GitHub if GitHub will host the repository.
3. Complete the account authorization prompts.

## 12. GitHub repository setup

Initialize a repository if none exists:

```powershell
git init
git branch -M main
```

Create a GitHub repository, then copy its HTTPS URL.

## 13. Pushing the project to GitHub

```powershell
git add .
git commit -m "Prepare StudentHub for deployment"
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
git push -u origin main
```

If a repository is already configured:

```powershell
git remote -v
git push origin main
```

## 14. Connecting GitHub with Vercel

1. Open the Vercel dashboard.
2. Choose Add New, then Project.
3. Import the GitHub repository.
4. Confirm that Vercel can access the repository.

## 15. Configuring Vercel project settings

Use these settings:

- Framework Preset: Other
- Root Directory: repository root
- Build Command: `npm run build`
- Output Directory: `dist`
- Install Command: `npm ci`

Do not add an Express entrypoint unless the project is intentionally deployed as a server application. The Vercel deployment in this guide is for the static frontend.

## 16. Configuring production environment variables

In Vercel, open Project Settings > Environment Variables and add:

- `STUDENT_ENABLE_SEED_DATA=true` for seed mode
- `STUDENT_API_BASE_URL` only if seed mode is false
- `STUDENT_API_TIMEOUT=15000`

Apply variables to Production. Add Preview values if preview deployments need a different backend.

## 17. Deploying the project

After settings are saved, choose Deploy. Vercel installs dependencies, executes `npm run build`, publishes `dist`, and shows a deployment URL.

## 18. Testing the deployed application

Test:

1. Open the Vercel URL and dashboard page.
2. Navigate to each sidebar section and refresh a few hash routes.
3. Open a task modal and save a demo record.
4. Test the search and filter controls.
5. Open the mobile layout and bottom navigation.
6. Visit an unknown URL and an unknown hash (for example `/#/unknown`) to check 404 handling.
7. Test Go Back and Go to Homepage buttons.

## 19. Custom domain configuration

1. Open Project Settings > Domains in Vercel.
2. Enter the domain or subdomain.
3. Add the DNS records shown by Vercel.
4. Wait for verification and automatic TLS provisioning.
5. Confirm both the root domain and `www` behavior.

## 20. Troubleshooting common deployment errors

- **Build command fails:** run `npm ci` and `npm run build` locally.
- **Blank page:** confirm `dist/index.html` exists and assets are present.
- **404 for an unknown route:** confirm `dist/404.html` exists and `vercel.json` is committed.
- **API unavailable:** confirm seed mode or the public backend URL.
- **Environment variables not applied:** redeploy after saving them.
- **CORS error:** allow the Vercel origin on the backend and use HTTPS.
- **MongoDB connection error:** MongoDB is not required for static seed mode.

## 21. How to update the project after deployment

Make a change locally, test it, and commit it:

```powershell
git add .
git commit -m "Improve dashboard functionality"
```

## 22. How to redeploy new changes

Push the commit to the production branch:

```powershell
git push origin main
```

Vercel automatically builds and deploys `main`. To preview another branch:

```powershell
git checkout -b feature/my-change
git push -u origin feature/my-change
```

Vercel creates a preview deployment for the branch.

## 23. How to configure a future backend

1. Deploy the backend to a public HTTPS service.
2. Enable CORS for the Vercel frontend domain.
3. Set `STUDENT_ENABLE_SEED_DATA=false` in Vercel.
4. Set `STUDENT_API_BASE_URL=https://api.example.com/api`.
5. Ensure endpoints match the backend contract. Defaults are listed in `config.js`; override them through the `STUDENT_API_*_ENDPOINT` build variables if needed:
   - `/tasks`
   - `/subjects`
   - `/notes`
   - `/goals`
   - `/events`
   - `/timetable`
   - `/productivity`
   - `/auth/login`
   - `/auth/register`
6. Redeploy the frontend.

Never place database passwords or secret tokens in frontend variables. Keep them in backend or Vercel server environment variables. The bundled `server.js` is a demonstration backend and must not be exposed to production users as-is: it stores plaintext passwords and does not issue or validate authenticated sessions. Replace or secure its authentication before production use.

## 24. Rollback instructions

1. Open the Vercel project deployments page.
2. Find the last known working deployment.
3. Open the deployment menu and choose Promote to Production or Redeploy.

Alternatively, revert the Git commit and push:

```powershell
git revert HEAD
git push origin main
```

## 25. Production maintenance checklist

- Run `npm ci` and `npm run build` before deployment.
- Run `npm audit --omit=dev` and review findings.
- Verify environment variables after each configuration change.
- Test desktop, tablet, and mobile layouts.
- Test empty, loading, network-error, 401, and 403 states.
- Confirm no secrets appear in browser source or committed files.
- Monitor CORS and API error logs.
- Revoke unused authentication tokens.
- Keep dependencies updated only after compatibility tests.
- Verify custom-domain TLS and redirects periodically.
