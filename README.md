# DevLingo

A lightweight daily programming-revision app: five questions per selected subject, fifteen subjects, immediate explanations, spaced review and a simple streak. No points, leagues or AI API required. Account sign-in is mandatory on production; local development without a configured backend remains offline-only.

## Daily study modes

In Subscriptions, choose Learn or Refresh for each selected topic. Learn introduces concepts in order. Refresh prioritizes up to two due questions, then samples across levels, favoring unseen cards. Both use the same history. A saved round keeps its questions until you finish. The streak still requires every topic in the daily goal.

Theme, appearance and study choices sync with account progress. A saved session refreshes automatically in the same browser or Home Screen installation. Temporary network failures retry automatically. Clearing site data, revoking a session or switching to a separate installation may require signing in again.

## Run locally

Requires Python 3 for the local static server. Node.js 22+ is required for tests and the production build.

```bash
npm start
# Open http://localhost:8000
npm test
```

The `dist/` folder is a standalone, buildless web app. Deploy that folder on a static host; open `dist/index.html` directly for a quick offline preview (storage behavior varies for file URLs).

## Features and data

- 1,672 question variants across fifteen tracks. The original 717 are preserved. The seven original tracks add 20 prompts each. Basic Networking, Offensive Security (assessment governance), and Defensive Security each cover 25 concepts in four formats. Music Theory, Mathematics, Morse Code, Astronomy and Electronics are opt-in decks of 101 cards each. Deck percentages count distinct questions answered correctly, including successful retries. Repeat reviews cannot increase coverage. All exercises are silent, including visual Morse code. Each round mixes flashcard recall, three-pair matching, tap-to-order sequences and multiple choice. A missed match or sequence counts against first-try accuracy. Only the scheduled card receives review credit. Each track finishes with a graded real-world scenario in the normal review queue.
- Choose Studio, Grove, Orbit, Mono, Air Force Blue or Origami and device, light or dark appearance under Settings. Sign out under Settings → Account → Sign out.
- New material follows five stages. A round reserves up to three places for due cards and two for new material, then fills from either group. Every topic starts with its own foundations. Complete the current stage and revisit missed cards successfully before moving on. Existing saved rounds remain resumable.
- Complete one five-question round for every selected daily topic to earn today's streak credit. Mistakes retry until correct; only first attempts affect the score. Extra practice never advances streak credit.
- Choose the daily topics shown on your dashboard. Unselected topics remain available for optional practice. Once a daily round starts, the required subject list is locked for that day; preference changes take effect tomorrow. Due questions are prioritized. A completed subject may be practiced again without earning duplicate streak credit.
- **Backup** downloads your versioned progress JSON, including the daily topic goal, finished rounds and any same-day unfinished round. Existing historical streak credit is retained. Restore validates the file and asks before replacing the local profile. Existing numeric-index Daily Stack data on the same browser origin is migrated to stable question IDs and retained as a recovery copy before writing the new schema.
- Legacy guest progress stays in the browser until explicitly imported. Production requires email sign-in, which provides a separate account profile, saves it on the device and synchronizes it with a private database row. Export a backup before clearing site data or migrating origins; existing guest progress may be imported into a new account or restored from backup.

## Structure

- `dist/index.html`: responsive UI shell and styles
- `dist/bank.js`: question bank with immutable IDs; keep IDs stable when adding or reordering prompts
- `dist/storage.js`: validated versioned storage, legacy migration, restore and backup
- `dist/app.js`: scheduling, practice flow, streak/history and backup UI
- `dist/art.js`: original dashboard artwork
- `dist/cloud-sync.js` and `dist/cloud-ui.js`: versioned account sync and in-app passwordless authentication
- `supabase/migrations/`: authenticated per-account progress storage
- `tests/`: migration and review-flow regression tests (Node built-in test runner)
- `plan.md`: original development roadmap

## Roadmap

M0 (seven-track prototype) and M1 (stable IDs and portable progress) form this initial repository release. M2 adds authenticated progress sync. Production sign-in is mandatory. Future milestones: concept-tagged alternate recall and typed practice. See `plan.md` for scope and exit checks.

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

1. Create a Supabase project on its free plan. Apply the files in `supabase/migrations/` in chronological order, each exactly once. The daily-subject migration accepts v3 and v4 progress and rejects a downgrade once v4 is stored.
2. In Supabase Authentication, enable email sign-in, set the Site URL to the Vercel production URL, and allow that exact HTTPS URL as a redirect. The app supports same-device email links via a short-lived PKCE relay, in-app code verification and clipboard-based fallback links. Apply the login_handoff migration before enabling click handoff. The relay stores only a one-time authorization code (not account sessions), requires the initiating tab’s private reader secret, expires after ten minutes, and removes the code when taken. The browser that opens the email asks users to compare a confirmation code with the requesting device and approve only a sign-in they initiated. Return to the home-screen app; its foreground polling completes sign-in. The main Supabase session remains persistent with automatic refresh until sign-out or server revocation. Supabase default email limits apply. Sending a numeric code requires both Magic link or OTP and Confirm sign up email templates to contain `{{ .Token }}`; newer free projects cannot change templates without a custom SMTP sender or Send Email hook. While using the built-in sender, copy the original sign-in link instead, then paste it into DevLingo. The app exchanges its one-time token hash directly with the configured Supabase project; it does not open the URL.
3. In Vercel project settings, set `SUPABASE_URL` to the HTTPS Supabase project URL and `SUPABASE_PUBLISHABLE_KEY` to its public publishable key. Never use a secret key or service-role key in the frontend. Redeploy.
4. Open the production URL, request an authentication email, and either enter its code or copy and paste the sign-in link into the app without opening it. The session remains in the current browser or standalone home-screen app. Ordinary clickable email links still work in the receiving browser. Finish a daily session and confirm the same history and streak on another device.

The public browser client uses the authenticated user's session and database row-level security. All writes go through a compare-and-swap database function; conflicts are reconciled automatically with local recovery copies. The local cache is account-specific, and unsynced changes are retained offline. Explicit sign-out returns to the sign-in screen; do not sign in to a shared browser without trusting that device. The offline-only OpenShift container continues to work independently of Vercel.

Local account-enabled build: install dependencies with `npm ci`, set the public variables in the shell, run `npm run build`, and serve `build/` over a permitted localhost test origin (add that origin to Supabase's redirect allowlist for testing). Run `npm test` for the migration, review and sync regression suite. Live authentication and database isolation still need verification against a provisioned Supabase project.
