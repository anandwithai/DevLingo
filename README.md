# DevLingo

A lightweight daily programming-revision app: five questions, seven subjects, immediate explanations, spaced review and a simple streak. No points, leagues, account, or AI API required.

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
- Learning progress is browser-local, not synced. Export a backup before clearing site data or changing browsers/devices. Moving a website to a different origin does not automatically transfer progress.

## Structure

- `dist/index.html`: responsive UI shell and styles
- `dist/bank.js`: question bank with immutable IDs; keep IDs stable when adding or reordering prompts
- `dist/storage.js`: validated versioned storage, legacy migration, restore and backup
- `dist/app.js`: scheduling, practice flow, streak/history and backup UI
- `dist/art.js`: original dashboard artwork
- `tests/`: migration and review-flow regression tests (Node built-in test runner)
- `plan.md`: original development roadmap

## Roadmap

M0 (seven-track prototype) and M1 (stable IDs and portable progress) form this initial repository release. Future milestones: concept-tagged alternate recall, more questions, typed practice and optional authenticated sync. See `plan.md` for scope and exit checks.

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
