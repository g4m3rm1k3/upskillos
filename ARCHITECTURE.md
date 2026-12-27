# Architecture

How UpSkillOS is put together, on one page. Where each folder is: the [repository tour](docs/contributing/repository-tour.md). How to write code that fits: [how code is organized](docs/contributing/code-organization.md).

## The shape of it

UpSkillOS is one React app made of static files. The site needs no server: everything a lesson needs, including Python, runs in the learner's browser. (`backend/` is an optional local helper for a few tools.)

```mermaid
flowchart LR
  content["Content files<br/>lessons · labs · projects"] --> finders["Finders<br/>courseLoader · labRegistryLoader · trackLoader"]
  finders --> app["The React app"]
  app --> site["upskillos.io<br/>static files on GitHub Pages"]
  app --> exe["Desktop app<br/>Electron"]
  site -- "changed pages" --> exe
  app -. "optional sign-in" .-> cloud["Firebase<br/>progress sync"]
  exe --> machine["The learner's computer<br/>terminal · compilers · project folders"]
```

## From an address to a page

1. `src/main.jsx` renders `src/App.jsx`, which sets up the providers (theme, sign-in, progress) and `HashRouter`.
2. `src/components/layout/AppShell.jsx` draws what is around every page: the top bar and the tool windows.
3. The route picks a page from `src/pages/`. Pages load only when they are opened, so the first visit stays small.

Addresses start with `#/` because the site is plain files: the host never sees the route, so it needs no rules for it.

## Content is found, not registered

| Content | A file or folder here | Found by |
|---|---|---|
| Course lesson | `src/courses/<course>/<N>-<chapter>/<NNN>-<slug>.js` | `src/courses/courseLoader.js` |
| Lab | `src/labs/<lab>/` with `meta.js` and `index.jsx` or `index.tsx` | `src/labs/labRegistryLoader.js`, `src/labs/labLoader.js` |
| Project Studio lesson | `src/labs/project-studio/tracks/<track>/*.md` | `src/labs/project-studio/trackLoader.js` |
| Learning path | `src/paths/catalog/` | `src/paths/` |
| Game | An entry in `GAMES` | `src/games/registry.js` |

**Why:** most changes add content, often several at once. With a central list, every one of them would edit the same file and conflict. **The cost:** a misplaced file is silently not a lesson, so tests and the generated [inventory](docs/generated/project-inventory.md) count what was found.

A course lesson is an object, not a component. The lesson page draws it, the Lesson Builder edits it, and scripts check it. Its [schema](docs/standards/lesson-schema.md) is the contract between the three.

## Layers in the code

| Layer | Holds | May use |
|---|---|---|
| `src/engines/`, `packages/` | Interpreters, geometry and solvers, with no React | Other engines |
| Logic files (`.ts` beside a feature) | Its rules and decisions | Engines |
| Hooks (`use*.ts`) | State, storage and browser events | Logic |
| Components, `src/pages/`, `src/labs/` | Drawing, and reporting clicks | Hooks and logic |

Code that follows this can be tested without a browser. Not all of it does yet: older labs keep rules and drawing in one large file. `scripts/code-health.json` lists them, and `npm run health` stops them growing.

## Running a learner's code

| Where | How |
|---|---|
| Python in the browser | Pyodide, served from our own files so that lessons don't depend on a CDN |
| JavaScript in the browser | A sandbox, or the step-by-step interpreter in `src/engines/js/` |
| C++, C#, Python and others in the desktop app | The learner's own tools, started by `desktop/app/runtimes/` |
| A Project Studio step | The desktop app runs the step's checks against the learner's folder (`desktop/app/project-checks.cjs`) |

## Progress

Progress is saved in the browser under `<course>::<lesson id>` and synced to Firestore when the learner signs in (`src/context/ProgressContext.jsx`, `src/context/cloudSync.js`). The key is the lesson's id and not its address, so a lesson can be renamed or moved. When an id has to change, `src/data/lessonIdRenames.json` moves the saved record with it.

## The desktop app

Electron shows the same pages from a copy inside the app, at the address `opencalc://app/`. `desktop/app/preload.cjs` gives them one object, `window.openCalcDesktop`, and nothing else from Node. A page checks for that object before it offers something only the desktop can do; otherwise it offers the download.

The app fetches changed pages from upskillos.io by checksum, uses them from its next start, and returns to the last good copy if they don't open (`desktop/app/site-content.cjs`). A new installer is needed only when `desktop/app/` or `backend/` changes. Details: [desktop/README.md](desktop/README.md).

## From a push to the learner

| Workflow | On | Does |
|---|---|---|
| `.github/workflows/pr-checks.yml` | Pull requests and pushes to `main` | Types, tests, a production build, checks of changed lessons |
| `.github/workflows/deploy-pages.yml` | Pushes to `main` | Builds and publishes the site |
| `.github/workflows/desktop-release.yml` | Pushes that change the desktop part | Builds, opens, tests and publishes the desktop app |
| `.github/workflows/keep-current.yml` | Pushes to `main` | Regenerates the facts in the README and inventory when they are behind |

## Decisions worth knowing

| Decision | Why | What it costs |
|---|---|---|
| Static site, no server | Free to host, works offline, nothing to keep running | Anything shared between learners needs Firebase |
| Content in the repository | Reviewed, versioned and tested like code | A large repository and long builds |
| JavaScript and TypeScript side by side | New logic is typed without stopping to convert everything | Plain `.js` files aren't type checked; `npm run names:check` catches undefined names in them |
| Generated counts and lists | Written by hand, they were always wrong | One more build step |

The earlier, much longer map is in [docs/history](docs/history/architecture-map-legacy.md). It describes systems that have been replaced.
