# AGENTS.md

Rules for coding agents working in this repository. Humans use the same guides; this file adds the operational detail an agent needs. If anything here disagrees with the code, the code is right: fix this file in the same change.

## What this is

UpSkillOS is a React 18 + Vite 8 single-page app, deployed to GitHub Pages and packaged for desktop with Electron. It uses `HashRouter`, so every in-app route is `#/...`. Counts of courses, lessons, labs and games are in [docs/generated/project-inventory.md](docs/generated/project-inventory.md). Never write a count by hand.

If you teach from or reuse this work elsewhere, credit UpSkillOS by Michael McLean and link to <https://upskillos.io>; see [License and credit](README.md#license-and-credit).

Start with [docs/contributing/repository-tour.md](docs/contributing/repository-tour.md) for where things live.

## Content is discovered, not registered

- **Lessons:** a file at `src/courses/<course>/<N>-<chapter>/<NNN>-<slug>.js` is a lesson. `src/courses/courseLoader.js` finds it. Nothing else needs to be edited. Its route is `#/chapter/<course>-<N>/<slug>`.
- **Courses:** a folder in `src/courses/` with a `meta.json` (label, description, icon, domain, color).
- **Course authoring:** for a new course, copy `docs/templates/course-template.yaml` and run `npm run course:create -- <file> --dry-run`; see `docs/contributing/course-from-yaml.md`.
- **Labs:** a folder in `src/labs/` with a `meta.js` and an `index.jsx` or `index.tsx`. See [docs/contributing/catalog-discovery.md](docs/contributing/catalog-discovery.md).
- **Learning paths:** a file in `src/paths/catalog/`. See [docs/contributing/learning-paths.md](docs/contributing/learning-paths.md).
- **Games:** an entry in `GAMES` in `src/games/registry.js`.
- **Other pages and panels:** an entry in `src/data/appPages.js`. `src/data/everything.js` joins all of these lists for Explore, the Start menu and What's new, so everything needs a `desc`: one plain sentence on what it does. `src/data/everything.test.js` fails for a page that isn't listed.

There is no `src/content/` folder and no chapter `index.js` to register lessons in. Guides that say otherwise are out of date.

## Rules

1. **Lesson ids are progress keys.** Each lesson's `id:` must be unique across all courses and must never change once published. Renaming a file changes its route but not its id. If an id has to change anyway (to fix a duplicate), add `"<course>::<old id>": "<course>::<new id>"` to `src/data/lessonIdRenames.json` in the same change, so learners' saved progress moves with it; `src/context/progressMigration.test.ts` checks the table.
2. **Don't renumber lesson files to reorder them.** The number prefix only sets order within a chapter. Moving a lesson to another chapter or course changes its URL.
3. **Don't edit generated files by hand.** Regenerate them instead (see below).
4. **Put helpers outside chapter folders.** Any `.js` file directly in a chapter folder is treated as a lesson.
5. **Use router navigation for in-app links.** `<Link to="/x">` or `navigate('/x')`. A plain `href="/x"` breaks under `HashRouter`. Every link must have a route: `src/routes.test.js` checks. To open a lab from inside the app without leaving the page, use `useOpenLab()` (`src/components/desktop/useOpenLab.js`), not `navigate('/lab/…')`. In lesson Markdown and notebook text, an in-app link is an ordinary Markdown link whose target starts with `#/` (a lab link is `#/lab/<lab>?project=<id>`): `src/components/routing/InAppLinks.jsx` turns a click on them into router navigation, so a lab opens over the lesson and the lesson stays.
6. **Use the theme's colours.** A lab, tool or game takes its colours from the `--app-*` names in `src/styles/theme-tokens.css` (or their Tailwind classes, such as `bg-app-panel`), so it follows the theme the learner picked. `src/styles/themeUse.test.js` fails for a new one that doesn't. See [docs/contributing/theming.md](docs/contributing/theming.md).
7. **Don't commit or push unless asked.**
8. **`main` stays green.** Start with `npm run main:status`. If the last checks on `main` failed, fix that before new work, and check again after a push of your own.
9. **Files get smaller, not bigger.** `npm run health` fails when a new source file passes 800 lines or an old large one grows. Split it as [docs/contributing/code-organization.md](docs/contributing/code-organization.md) shows; don't raise its number in `scripts/code-health.json`.
10. **Nothing new at the top level.** A new root folder needs a reason a visitor would accept, and a row in the repository tour. Experiments stay out of Git.

## UI review before calling an app complete

For each new app, lab, tool or major screen, include a visual and usability pass in the feature work. Recheck the whole workflow when the last feature lands.

- Open the real route in a browser. Start empty, then load a realistic project with long names and enough rows to scroll. Can a first-time user tell where they are, what to do next and whether the action worked?
- Give the work itself the most room. Group related commands, make the current selection obvious and give the main action more emphasis than secondary controls. Reuse theme tokens, type sizes, spacing and control heights across related screens.
- Inspect the app's existing classes and computed styles first. Use the same colour source for an item on the canvas, in Properties and in previews. Keep the text label too. Use the app's header gradients and larger type to distinguish the active project or selection, then quieter section headings and readable field values. Preserve working diagram styles when polishing surrounding controls.
- Review these apps on desktop only. Inspect screenshots in light and dark themes, both maximized and in a resized desktop window. Keep the editor usable beside its inspectors. Confine scrolling for wide tables and diagrams to their own panes.
- Complete the main task with the keyboard. Check visible focus, accessible names, empty and error states, and how to undo or recover. Fix clipping, overlap, unreadable contrast and unreachable controls, then reopen the screen and verify the fix.
- Report the routes, sizes, themes and actions actually checked, plus any gaps. Passing unit tests alone does not complete the visual review.

## Generated files

| File | Regenerate with |
|---|---|
| `src/data/lessonTitles.json` | `node src/scripts/build-lesson-titles.js` |
| `src/data/lessonIds.json` | `npm run lesson-ids` |
| `src/data/projectFacts.json`, `docs/generated/project-inventory.md` | `npm run facts` |
| `docs/generated/first-seen.json`, `src/data/whatsNewFeed.json` | `npm run facts`: the date each lab, tool, page and lesson was first there, and the newest ones for What's new |
| `src/data/codebaseGraph.js` | `npm run graph` |
| `src/concepts/manifest.ts`, `src/practice/manifest.ts`, `src/posts/manifest.ts` | `npm run manifests` |
| `src/reference/special-characters-tables.js` | `python3 scripts/build_special_characters.py` (on a Mac with the US keyboard layout, it also re-reads the Option keys) |

`npm run dev` and `npm run build` regenerate all of these first. `npm run facts` runs the lesson title and id steps too.

## If you change X, also do Y

| When you change | Also |
|---|---|
| Add, remove or rename a lesson, course, lab or game | `npm run facts`, and commit the regenerated files |
| Add a page to `src/App.jsx`, or a tool or reference | List it (`src/data/appPages.js`, or its own `meta.js` or registry) with a `desc`, then `npx vitest run src/data`. What's new lists it by itself; write a note in `src/data/whatsNew.js` only when something that existed works differently |
| A lesson file | `node scripts/validate-lesson-schema.mjs <file>`; for Python cells `node scripts/check_python_cells.mjs --files <file>`; for JS sandbox cells `node scripts/check_js_cells.mjs --files <file>`, then `node scripts/run_js_cells.mjs --files <file>`, which runs them in a browser; for SQL cells `node scripts/run_sql_cells.mjs --files <file>`; for LaTeX `node scripts/check_latex.mjs --files <file>`; after changing a question's options or answer, `npx vitest run src/courses/quizAnswers.test.js` |
| A program or practice of the C++ course (`src/courses/c-plus-plus/programs/`, `practices/`) | `node scripts/run_cpp_programs.mjs <lesson>` (needs g++): compiles and runs them, and compares what they print with the `.out.txt` beside them; `--write` records it. Then `npx vitest run src/courses/c-plus-plus src/engines/cpp` |
| A React Mastery or CSS Mastery challenge (`src/labs/react-mastery/`, `src/labs/css-mastery/`) | `node scripts/run_page_challenges.mjs [react or css] [lesson ids]`: every starting code fails its checks and every recorded answer passes them, in a real browser |
| A Dynamic Programming lesson (`src/courses/dynamic-programming/`) | `npx vitest run src/courses/dynamic-programming`: every challenge's solution passes its hidden tests and its starting code fails; method in [docs/plans/dp-course-plan.md](docs/plans/dp-course-plan.md) |
| A Project Studio lesson (`src/labs/project-studio/tracks/`) | `npx vitest run src/labs/project-studio --project unit` |
| A Software Engineering or Build a Spreadsheet lesson | `node scripts/check-lesson-bar.mjs <track>/<lesson>`; the bar is in [docs/plans/project-studio-courses-plan.md](docs/plans/project-studio-courses-plan.md) |
| A Software Engineering course lesson (`tracks/swe-*`) | Read [docs/status/swe-course-status.md](docs/status/swe-course-status.md) first and follow its workflow; update its status before stopping |
| A Notebook Lab series lesson (`src/tools/notebook-lab/series/`) | `node scripts/check_notebook_series.mjs <lesson-id>`; format and standard in [docs/plans/notebook-series-curriculum.md](docs/plans/notebook-series-curriculum.md) |
| Add a visualization or notebook to a lesson | Read [docs/contributing/lesson-visualizations-and-notebooks.md](docs/contributing/lesson-visualizations-and-notebooks.md) first, then **open the lesson in a browser** — neither checker can tell whether a notebook's cells actually reached the page |
| `src/reference/special-characters-data.js` | `python3 scripts/build_special_characters.py`, then `npx vitest run src/reference src/pages/SpecialCharactersPage.test.jsx` |
| The desktop app's own part (`desktop/app/`, `backend/`) | [desktop/README.md](desktop/README.md): a push to `main` releases a new exe by itself. If the pages now need that new exe, raise `desktopMinimum` in `package.json` to its version, or older apps fetch pages they can't run. Lessons, labs and pages need no release |
| A learning path, or the id of a lesson that is in one | `npx vitest run src/paths` |
| A component with tests beside it | `npx vitest run <folder>` |
| `package.json` scripts | [docs/contributing/setup.md](docs/contributing/setup.md) if a documented command changed |
| Any Markdown in `AGENTS.md`, `CONTRIBUTING.md` or `docs/contributing/` | `npm run docs:check` |
| Add, move or remove a file or folder at the top of `docs/` | List it in `docs/README.md`, then `npm run docs:check` |

## Verification

Run what matches your change, and report exactly what you ran and what it printed:

| Command | Checks |
|---|---|
| `npx vitest run <path>` | The tests for that area |
| `npm test -- --run` | Every unit test (about ten minutes). `npm run test:slow` trains game AIs; `npm run test:desktop` builds real C++, .NET and Python projects and needs those tools. The groups are in `vite.config.js` |
| `npm run catalog:check` | The generated inventory matches the content |
| `npm run health` | No source file passes its size limit, and no unexpected file or folder sits at the top level |
| `npm run docs:check` | Links, repository paths and `npm run` commands in the contributor docs exist |
| `npm run build` | Production build (Vite 8, Rolldown). About 1.5 GB of JavaScript heap and 5.5 GB in all, in one to two minutes; the script caps the heap at 4 GB |
| `npm run typecheck` | TypeScript. Must finish without diagnostics; the previous baseline errors were repaired on 2026-10-10 |
| `npm run names:check` | Names used but never defined in `.js` and `.jsx` files, which the type check skips. Run it after editing plain JavaScript in bulk |

Don't start a dev server and leave it running. If you need one for a browser check, stop it when you're done.

## Documents

- [CONTRIBUTING.md](CONTRIBUTING.md): the contributor entry point.
- [docs/contributing/](docs/contributing/): setup, first change, repository tour.
- [docs/cleanup/README.md](docs/cleanup/README.md): the repository cleanup plan and its status board. Start any cleanup work there.
- [docs/contributor-experience-and-lms-roadmap.md](docs/contributor-experience-and-lms-roadmap.md): the prioritized backlog. Update its status board when completing or changing planned work.
- [docs/standards/lesson-writing-standard.md](docs/standards/lesson-writing-standard.md): how a good lesson is written.
- [docs/contributing/lesson-visualizations-and-notebooks.md](docs/contributing/lesson-visualizations-and-notebooks.md): how an interactive block reaches the page, and the two ways it silently does not.
- [ARCHITECTURE.md](ARCHITECTURE.md): how the app is put together, on one page. Update it when one of its statements stops being true.
