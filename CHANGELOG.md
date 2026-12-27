# Changelog

Notable changes to UpSkillOS. Desktop versions are numbered and published automatically; the downloads are under [Releases](https://github.com/g4m3rm1k3/upskillos/releases).

Format: [Semantic Versioning](https://semver.org). Dates are YYYY-MM-DD.

---

## [Unreleased]

### Added
- Explore (its button, or Ctrl+K) lists and searches every app, tool, reference, course, project, lab and game, each with a sentence on what it does. Health Tracker and Calendar are on the taskbar, and the clock looks like the calendar button it is.
- What's new fills itself in: every new lab, tool, page and lesson is dated when it reaches `main` and listed by week (`scripts/lib/first-seen.mjs`).
- A new welcome that asks what you came to do, and a tour with steps, Back and keyboard control. Icons say their name and purpose at once.
- Fixed: a reference kept under Favourites didn't open from there.
- Fixed: the short addresses of labs (such as `#/html-lab`) sent a visitor from another site straight back there instead of opening the lab.
- Desktop app: Google and GitHub sign-in open in your own browser and return to the app; before, the app's sign-in never finished (`desktop/app/browser-sign-in.cjs`).
- Project Studio: any folder can be used by any path, even one another path already uses.
- Desktop app: fetches changed lessons, labs and pages from upskillos.io by itself and uses them from the next start; goes back to the last good copy if new pages don't open (`desktop/app/site-content.cjs`).
- Desktop app: shows a button when a new version is published. Releases are numbered, built, opened as a test and published by GitHub (`.github/workflows/desktop-release.yml`).
- How to credit UpSkillOS, for people and for AI tools: README, `CITATION.cff`, `public/llms.txt`.
- CodeLens: a link opens CodeLens with a program in the editor (`#/codelens?lang=cs&code=…`; it never runs until Run is pressed), **Copy link** makes one from the editor, and **Open file** loads a source file from disk in any language CodeLens traces (`src/labs/codelens/codelens/programLink.ts`). A language this app can't run says so instead of failing at Run.
- CodeLens: shared links are packed (`?lang=cs&z=…`: deflate with a fixed dictionary per language, `linkDictionaries.ts`), about a third of their old length, so most programs fit in one chat message. Copy link says how long the link is, and warns when it's over 2,000 characters (Discord sends longer as a file). A damaged or cut-short link says so; plain `code=` links still open.
- New courses, labs and games since 0.1.0; the current list is the [project inventory](docs/generated/project-inventory.md).
- Rules for coding agents (`AGENTS.md`) and an automatic check of the contributor docs (`npm run docs:check`).
- GitHub community health files: CODE_OF_CONDUCT, SECURITY, issue templates, PR template
- FUNDING.yml for GitHub Sponsors integration

### Changed
- Study chat goes only through relay servers; browsers no longer connect to each other, so people in the chat can't see each other's IP address. Everyone online is listed by nickname, a random nickname is kept after a reload, and an @mention reaches its person whether or not their chat is open.
- Project renamed from open-calc to UpSkillOS throughout documentation
- Lesson Writing Standard made universal (previously labeled "Linear Algebra only")
- `ARCHITECTURE.md` rewritten as one page; course and lab counts are generated instead of written by hand.
- Docs brought up to date: `SECURITY.md` says what the app sends and where, and the mission page no longer compares UpSkillOS with other platforms.

---

## [0.1.0] — Initial public release

### Platform
- React 18 + Vite 5 frontend, HashRouter routing
- Electron desktop app (Windows)
- Pyodide Python runtime (browser)
- KaTeX math rendering
- D3.js, Three.js, Matter.js visualization layers
- P2P study chat via Trystero + WebRTC
- Step-by-step math solver with exportable sessions
- Full-text search via Fuse.js

### Curriculum (initial)
- Calculus Chapters 0–6 (Pre-Calc through Series)
- Linear Algebra Chapters 1–10
- Geometry Books 1–6
- Physics, Chemistry, Discrete Math
- Python, JavaScript, Web Systems
- Data Science, AI Engineering
- CNC Macro Systems, G-Code Interpreter
- Three.js Parts 1 & 2, HTML Canvas, Interface Design
- Git Systems, Build Tetris, Computer Science
- Digital Fundamentals
