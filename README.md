# DevLingo

A lightweight daily programming-revision app: five questions, seven subjects, immediate explanations, spaced review and a simple streak. No points, leagues or AI API required. Account sign-in is mandatory on production; local development without a configured backend remains offline-only.

## Run locally

Requires Python 3 for the local static server. Node.js 18+ is only required for tests.

```bash
npm start
# Open http://localhost:8000
npm test
```

The `dist/` folder is a standalone, buildless web app. Deploy that folder on a static host; open `dist/index.html` directly for a quick offline preview (storage behavior varies for file URLs).

## Features and data

- Java, Node.js, Python, Spring Boot, SQL, DSA and System Design: 84 initial reviewed prompts with explanations.
- Complete five questions for today's streak credit. Mistakes retry until correct; only first attempts affect the score. Extra practice never advances streak credit.
- Select the topics you want to review. Due questions are prioritized; missed topics can be revisited as extra practice.
- **Backup** downloads your versioned progress JSON, including same-day unfinished sessions. Restore validates the file and asks before replacing the local profile. Existing numeric-index Daily Stack data on the same browser origin is migrated to stable question IDs and retained as a recovery copy before writing the new schema.
- Legacy guest progress stays in the browser until explicitly imported. Production requires email sign-in, which provides a separate account profile, saves it on the device and synchronizes it with a private database row. Export a backup before clearing site data or migrating origins; existing guest progress may be imported into a new account or restored from backup.

## Structure

- `dist/index.html`: responsive UI shell and styles
- `dist/bank.js`: question bank with immutable IDs; keep IDs stable when adding or reordering prompts
- `dist/storage.js`: validated versioned storage, legacy migration, restore and backup
- `dist/app.js`: scheduling, practice flow, streak/history and backup UI
- `dist/art.js`: original dashboard artwork
- `dist/cloud-sync.js` and `dist/cloud-ui.js`: versioned account sync and email-link sign-in
- `supabase/migrations/`: authenticated per-account progress storage
- `tests/`: migration and review-flow regression tests (Node built-in test runner)
- `plan.md`: original development roadmap

## Roadmap

M0 (seven-track prototype) and M1 (stable IDs and portable progress) form this initial repository release. M2 adds authenticated progress sync. Production sign-in is mandatory. Future milestones: concept-tagged alternate recall, more questions and typed practice. See `plan.md` for scope and exit checks.

## OpenShift deployment

The root `Dockerfile` packages the buildless app into an unprivileged NGINX container on port 8080. The source can be imported directly from GitHub via OpenShift's Developer console using the **Dockerfile** build strategy. Create an HTTPS edge route to the service on port 8080; the container requires no secrets, persistent volumes or database.

With an authorized OpenShift CLI session and a selected project:

```bash
oc new-app --name=devlingo --strategy=docker https://github.com/anandwithai/DevLingo.git
oc status
oc create route edge devlingo --service=devlingo --port=8080-tcp --insecure-policy=Redirect
oc get route devlingo
```

Use the OpenShift console to inspect the build logs and verify the route serves the home screen and the four JavaScript assets. Export a DevLingo progress backup before moving between hosting origins: browser-local data does not automatically follow the app. Red Hat's Developer Sandbox is a temporary evaluation environment and can remove workloads at the end of a trial; do not rely on it for long-term storage.


## Vercel Hobby + Supabase Free

The repository includes `vercel.json`; import the GitHub repository as a Vercel project. The build copies the web assets into `build/` (no framework). Production builds require the database environment variables and block practice until the session is verified. Local builds without them remain offline-capable.

To turn on cross-device progress:

1. Create a Supabase project on its free plan. Apply `supabase/migrations/20261230_progress.sql` exactly once.
2. In Supabase Authentication, enable email sign-in, set the Site URL to the Vercel production URL, and allow that exact HTTPS URL as a redirect. The app uses email sign-in links; the default Supabase sign-in email limits apply.
3. In Vercel project settings, set `SUPABASE_URL` to the HTTPS Supabase project URL and `SUPABASE_PUBLISHABLE_KEY` to its public publishable key. Never use a secret key or service-role key in the frontend. Redeploy.
4. Open the production URL, sign in with email, finish a daily session, sign in on another device and confirm the same review history and streak.

The public browser client uses the authenticated user's session and database row-level security. All writes go through a compare-and-swap database function; conflicting device copies require a choice before replacing data. The local cache is account-specific, and unsynced changes are retained offline. Explicit sign-out returns to the sign-in screen; do not sign in to a shared browser without trusting that device. The offline-only OpenShift container continues to work independently of Vercel.

Local account-enabled build: install dependencies with `npm ci`, set the public variables in the shell, run `npm run build`, and serve `build/` over a permitted localhost test origin (add that origin to Supabase's redirect allowlist for testing). Run `npm test` for the migration, review and sync regression suite. Live authentication and database isolation still need verification against a provisioned Supabase project.
