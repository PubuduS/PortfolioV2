# Portfolio v2

Personal portfolio for Pubudu Wijesooriya. The site is an Angular application in an Nx workspace. Content lives in Firebase Authentication, Firestore, Storage, and Cloud Functions. Local development uses the Firebase Emulator Suite, seeded from the sanitized snapshot in `db/baseline`.

## Setup

Node 22.23.4, npm 12.2.1, and JDK 21 (Eclipse Temurin) are declared in `mise.toml`. Angular, Nx, and the Firebase CLI are installed by `npm ci`.

1. Install [mise](https://mise.jdx.dev/getting-started.html), then activate it so a new terminal picks up this repo's tools.

On a Mac, install mise and add it to Zsh. Zsh is the shell Terminal and iTerm use:

```bash
curl -fsSL https://mise.run | sh
echo 'eval "$(~/.local/bin/mise activate zsh)"' >> "${ZDOTDIR:-$HOME}/.zshrc"
```

If Homebrew already installed mise, use `mise` in that line instead of `~/.local/bin/mise`.

On Windows, install mise and add it to PowerShell:

```powershell
winget install jdx.mise
if (-not (Test-Path $PROFILE)) { New-Item -ItemType File -Path $PROFILE -Force | Out-Null }
Add-Content $PROFILE '(&mise activate pwsh) | Out-String | Invoke-Expression'
```

Windows PowerShell 5.1 applies the tools at the next prompt. PowerShell 7 applies them when you change directories. Open a new terminal after either setup, then run `mise doctor`. It should report that mise is activated.

2. From this directory, install the pinned tools:

```bash
mise install
```

3. Install dependencies:

```bash
npm ci
npm ci --prefix functions
```

4. `environment.ts` and `environment.development.ts` stay on your machine. Git does not store them, so keep a copy of both outside this repository. On a new clone, create `environment.ts` only when it is missing:

```powershell
$destination = 'libs/environment/src/environment.ts'
if (-not (Test-Path $destination)) {
  Copy-Item libs/environment/src/environment.emulator.ts $destination
}
```

On macOS or Linux:

```bash
test -f libs/environment/src/environment.ts || cp libs/environment/src/environment.emulator.ts libs/environment/src/environment.ts
```

## Run

Use two terminals.

```bash
npm run emulators
npm start
```

`npm run emulators` builds the Cloud Functions, starts Auth, Firestore, Storage, and Functions with JDK 21, and loads `db/baseline`. Stopping that process stops the emulators and drops their data.

`npm start` serves the site against those emulators and opens a browser. The app is at [http://localhost:4200](http://localhost:4200). The emulator UI is at [http://127.0.0.1:4000](http://127.0.0.1:4000).

`npm run start:live` serves the same app against the live Firebase project. That configuration reads `environment.development.ts`, which stays on your machine.

## Build

```bash
npm run build
```

The production build is written to `dist/apps/portfolio-v2`.

## Hosting

The live site is Firebase Hosting on project `portfolio-c9b8e`. Local emulators keep using the demo project `demo-portfolio-v2`.

A push to `main` deploys Hosting, Cloud Functions, and the Firestore and Storage rules after the unit, lint, and e2e jobs pass. The deploy job needs two GitHub Actions secrets:

- `FIREBASE_SERVICE_ACCOUNT`: JSON key for a service account that can deploy Hosting, Functions, and rules on `portfolio-c9b8e`.
- `PORTFOLIO_PRODUCTION_ENVIRONMENT`: the full contents of `libs/environment/src/environment.ts`, including a non-empty `appCheckSiteKey`.

The deploy job writes `functions/.env.portfolio-c9b8e` with `GA4_PROPERTY_ID=478384968`, the numeric Analytics property linked to this Firebase project. The `getSiteAnalytics` runtime service account also needs Viewer access on that property.

App Check is not registered on the Firebase project yet. Before the first production deploy:

1. Enable the Firebase App Check API and the reCAPTCHA Enterprise API on `portfolio-c9b8e`.
2. Create a score-based reCAPTCHA Enterprise web key for `portfolio-c9b8e.web.app`, `portfolio-c9b8e.firebaseapp.com`, `www.pubudus.com`, and `pubudus.com`. Do not add `localhost` to that production key.
3. In Firebase console, open App Check and register the web app with that key.
4. Put the site key in `appCheckSiteKey` in both local environment files, and in the `PORTFOLIO_PRODUCTION_ENVIRONMENT` secret.
5. For `npm run start:live` on localhost, register the debug token the browser prints. The development build turns the debug provider on.

Callable functions reject requests without a valid App Check token. After the hosted site is sending verified tokens, turn on App Check enforcement for Cloud Firestore and Cloud Storage in the Firebase console.

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Serves the app on port 4200 with the emulator environment. |
| `npm run start:live` | Serves the app against the live Firebase project. |
| `npm run emulators` | Starts the Firebase emulators, builds Cloud Functions, and seeds `db/baseline`. |
| `npm run db:seed` | Writes `db/baseline` into emulators that are already running. |
| `npm run db:reset` | Clears Auth, Firestore, and Storage in the emulators, then seeds the baseline. |
| `npm run db:verify` | Compares the running emulators with `db/baseline`. |
| `npm run db:snapshot` | Reads the live Firestore and Storage data, sanitizes it, and rewrites `db/baseline`. |
| `npm run build` | Builds the production app into `dist/apps/portfolio-v2`. |
| `npm run clean` | Clears the Nx cache. |
| `npm test` | Runs the unit tests. |
| `npm run test:coverage` | Runs the unit tests with the CI coverage settings. |
| `npm run test-ci` | Runs Jest once with the JUnit reporter and coverage. |
| `npm run coverage:jest` | Merges the Jest coverage reports. |
| `npm run coverage:playwright` | Merges the Playwright coverage reports. |
| `npm run lint` | Runs ESLint and Stylelint. |
| `npm run e2e-tests` | Runs Playwright. It starts the emulators and the app at [http://127.0.0.1:4300](http://127.0.0.1:4300) when they are not already running. Install the browser once with `npx playwright install chromium`. |
| `npm run compodoc` | Builds the Compodoc site, including the Nx graph, into `documentation/`. |
| `npm run compodoc:site` | Builds the Compodoc site without the Nx graph. |
| `npm run compodoc:nx-graph` | Writes the Nx graph into an existing `documentation/` folder. |
| `npm run build-checks` | Runs the cache reset, both test commands, and lint. |

## Layout

- `apps/portfolio-v2` is the Angular site.
- `apps/portfolio-v2-e2e` holds the Playwright tests.
- `functions` holds the Cloud Functions.
- `libs/pages`, `libs/state`, `libs/shared`, and `libs/admin` hold the shared application code.
- `db/baseline` is the sanitized content loaded into the emulators.
- `tools/db` holds the emulator, seed, reset, verify, and snapshot scripts.
