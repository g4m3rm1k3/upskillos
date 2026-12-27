# Desktop app (Electron)

This is the Electron shell for UpSkillOS, for Windows and Mac. It wraps the same
frontend as the web build, plus what a browser tab can't have: real
language runtimes (Python, C++, C#, Java), a terminal, projects in real
folders, a local backend process, and a "contributor mode" that downloads
the repository for in-app editing.

If you're just working on lesson content or ordinary UI, `npm run dev`
(the plain Vite dev server) is faster and is what you want. Reach for
the desktop app when you're working on anything in this `desktop/`
folder, on the contributor-mode flow, or on a feature that needs a real
OS-level capability the browser build can't provide.

## Running it

```bash
npm run desktop:dev
```

This starts Vite on `:5173` and waits for it to come up, then launches
Electron pointed at that dev server (`scripts/run-desktop-dev.mjs`).
Edits to frontend code hot-reload exactly like the browser build. Edits
to `desktop/app/main.cjs`, `preload.cjs`, or `desktop/app/runtimes/*`
require restarting `desktop:dev` — Electron's main process isn't
watched.

## How learners get new versions

**Lessons, labs and pages: nothing to do.** Every build ends with `scripts/write-site-manifest.mjs`, which lists the site's files with their SHA-256 in `app-files.json`. The app compares that list on upskillos.io with the copy inside the exe, 15 seconds after it starts and every four hours, and downloads only the files it lacks into `%APPDATA%/UpSkillOS/site`. It uses them from the next start (`desktop/app/site-content.cjs`). If the new pages don't draw the app's header within a minute, or two starts end before they do, the app returns to the last good copy and skips that version. The pages keep the address `opencalc://app/`, so saved progress is the same.

**The exe: also nothing to do.** A push to `main` that changes `desktop/app/`, `backend/` or the staging script runs `.github/workflows/desktop-release.yml`. It takes the next version number, builds, opens the built app and checks it (`scripts/check-desktop-app.mjs`), and publishes the release. If the check fails, nothing is published. The app then shows "New version" in its top bar. To choose the number (0.2.0, 1.0.0), set `version` in `package.json` higher than the last release.

**Pages that need a newer exe:** raise `desktopMinimum` in `package.json` to that exe's version. Older apps then keep the pages they have.

To try it by hand, point the app at another copy of the site with `OPEN_CALC_SITE`.

## Building a distributable

```bash
npm run desktop:build         # current platform
npm run desktop:build:win     # Windows portable .exe
npm run desktop:build:mac     # macOS .dmg
```

This generates the build inputs (`npm run build:inputs`: the gitignored
graph, manifests and Game Studio runtime, plus the Pyodide wheels), builds the
frontend (`vite build`), assembles `desktop/staging/`
(`scripts/prepare-desktop-build.mjs` — copies every `.cjs` file in
`desktop/app/`, `runtimes/` and node-pty, and writes the electron-builder
config with the installed Electron version), then runs
electron-builder against that staging directory. The staged `package.json`
declares node-pty as its one dependency, because electron-builder packs only
the modules it collects, and an empty `workspaces` field, so it collects them
from staging rather than from the whole repository. To check a build, look for
`resources/app.asar.unpacked/node_modules/node-pty` in `desktop/dist/win-unpacked`:
without it the app opens, but its terminal can't start. On macOS, node-pty
starts every shell through `prebuilds/darwin-*/spawn-helper`, which must be
executable: npm publishes it without the execute bit and node-pty's postinstall
script adds it, but npm 11 skips install scripts until they are approved, so
staging sets the bit itself (check with `ls -l` inside
`UpSkillOS.app/Contents/Resources/app.asar.unpacked/node_modules/node-pty/prebuilds/`;
without it every shell fails with "posix_spawnp failed"). Build the Mac app
with plain `--mac`: `--mac dmg` on the command line replaces the config's
x64 + arm64 with the build machine's own arch. Leave `CSC_LINK` unset rather
than empty: on macOS electron-builder reads an empty one as a certificate path
and fails with "desktop/staging not a file"; unset, it signs the arm64 app ad
hoc, which Apple Silicon needs to run it. Output lands in
`desktop/dist/`.

The Windows build is one portable exe, not an installer. The learner's
data lives outside it (`%APPDATA%/UpSkillOS`, and `%APPDATA%/open-calc`
for the backend's lesson and document overrides), so replacing the exe
never touches it.

## Architecture

```
desktop/app/
  main.cjs           # Electron main process: windows, IPC handlers, app lifecycle
  preload.cjs        # contextBridge: exposes window.openCalcDesktop to the pages
  site-content.cjs   # fetches changed pages from upskillos.io
  browser-sign-in.cjs # sign-in through the learner's own browser
  project-fs.cjs, project-checks.cjs, terminal.cjs   # Project Studio: files, checks, shell
  runtimes/          # one file per language or tool: python, cpp, dotnet, java, neovim, wsl, codelens…
```

- **`window.openCalcDesktop`** is how the frontend knows it's running in
  Electron at all (`!!window.openCalcDesktop` — see
  `src/hooks/useContributorMode.js`). It's undefined in a plain browser
  tab, which is what lets the same lesson content degrade gracefully
  (read-only code + an explanation) on the web build.
- **The backend** (`backend/server.mjs`) is auto-spawned on app start in
  packaged builds (`spawnBackend()` in `main.cjs`) so `/api/dev-fs` and
  the CodeLens WebSocket bridge work without a separate terminal. In
  dev mode, run it yourself with `npm run backend` if you need it.
- **Contributor mode** clones the actual repo into `userData` (via a
  GitHub zip download, not git) so the in-app Lesson Builder can edit
  real source files. See the `desktop:*` IPC handlers in `main.cjs`.

## Real language runtimes

Some things — a native GUI window, a real compiler — simply cannot run
in a browser tab or in Pyodide's WASM sandbox. The desktop app is where
these run for real, via a private, sandboxed install that never touches
anything already on your machine.

**Python + PySide6** (`desktop/app/runtimes/python.cjs`): a lesson using
the `PySideNotebook` component shows an "Install Python + PySide6"
button the first time. Clicking it:

1. Downloads the official Windows embeddable Python zip into
   `<userData>/runtimes/python/` (no admin rights, no installer).
2. Patches its `._pth` file to enable `site-packages` (embeddable Python
   ships with this disabled — pip silently can't install anything until
   it's turned on).
3. Bootstraps pip, then `pip install PySide6`.

This can take a few minutes the first time (PySide6's wheels alone are
100MB+) — the lesson shows real download/install progress throughout.
After that, `Run` spawns the private `python.exe` against the lesson's
code and a real native window opens outside the Electron app; any
`print()` output streams back into the lesson's console panel.

**Project Studio and virtual environments:** when a Project Studio
project folder contains its own `.venv` (made by the learner with
`python -m venv .venv`, as the *Reinforcement Learning in pygame* track
teaches), **Run** uses that environment's Python instead of the private
one, so it sees the packages the learner installed from the project's
`requirements.txt` (`projectCommand` in `runtimes/python.cjs`). Projects
without a `.venv` are unchanged.

This private install is Windows-only: the embeddable zip is a Windows
mechanism. It is what the PySide6 lessons need, so they don't run on a Mac.

## Troubleshooting

- **A packaged build's Run button does nothing / environment never
  becomes "ready":** the install writes into `app.getPath('userData')`
  (`%APPDATA%/<productName>/runtimes/python` on Windows) — check that
  path exists and isn't blocked by disk permissions or antivirus.
- **Electron won't launch at all from an automated/CI shell:** if
  `ELECTRON_RUN_AS_NODE` is set in the environment, Electron runs as a
  plain Node script instead of the real app (`app`/`BrowserWindow` come
  back `undefined`). Unset it before spawning `electron.exe`.
