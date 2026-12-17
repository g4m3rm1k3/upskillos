# Cleanup: make the repository presentable and easy to contribute to

**Start every cleanup session here.** Do the next `todo` part, commit it, update the status board, and stop or continue.

## Goal (owner, 2026-12-16)

Developers have said the codebase is not clean, and new contributors cannot tell where things go. The owner wants to show the repository to employers. A visitor reads the README, looks at the top-level folders, opens two or three files and looks for tests. That path must look deliberate, and one area of the code must show the pattern every other area should follow.

The pattern is not MVC folders. In this React app it is:

- **logic** (rules, calculations, loading and saving) in plain TypeScript modules with tests, no React in them;
- **hooks** that connect logic to state;
- **components** that only draw, each small enough to read in one sitting.

## How the work is done

- One small part per commit, committed on `main` and pushed once its checks pass (owner, 2026-12-16). Before pushing, `git fetch` and `git log origin/main..main`: push only when every commit ahead is a cleanup commit; if another session has unpushed commits, ask the owner first.
- Fix broken things found along the way (owner, 2026-12-16), each as its own commit with the check that proves it.
- Stage and commit with commands that stop at the first error: a `;` after a failed `git add` once pushed a commit with the moves but not the updated imports (`71e5c5c5`, repaired in the next commit).
- Stage only the files the part touched (`git add <paths>`); other sessions edit this repository at the same time.
- Before deleting a file, read it and `git grep` for references. Before moving a file, rewrite every reference to it in the same commit.
- Docs that an active series is using (handoffs, status docs named in `AGENTS.md` or in the owner's agent memory) move last, and only together with every pointer to them.
- Source restructuring overlaps with the `unify` branch (its plan is docs/unify/README.md on that branch, step 7: split large files, real TypeScript). Large-file splits happen in small pieces so either branch can absorb them.
- After each part, run what it could break: `npm run docs:check` for docs and links, `npx vitest run <folder>` for code, `npm run typecheck` for TypeScript moves.

## Findings (2026-12-16)

- Root folder: about a dozen committed one-off edit scripts (patch.js, update_dot.py, …), Schema.md duplicated in `docs/`, a NumPy file q_maze.npy, and folders `scratch/`, `.scratch-mini/`, `code/`, `data/`, tools/, `course-sources/` whose purpose is not stated anywhere.
- `docs/`: 126 entries at the top level. Contributor guides, quality standards, course plans, handoffs, audits and non-doc files (two saved web pages, an `.ipynb`, a `.cncsetup`) are mixed together.
- `src/`: overlapping folders (`engine/` and `engines/`; `components/`, `features/`, `pages/`; `data/` and `services/`).
- Large files: 52 non-lesson `.jsx` files over 1,000 lines. Largest: `src/labs/openmat/OpenMatStudio.jsx` (10,000), `src/labs/cnc-sim/cnc/CNCSim.jsx` (8,000), `src/components/docs/MarkdownHub.jsx` (4,900).

## Status board

| # | Part | State |
|---|---|---|
| 1 | This plan; delete committed one-off scripts from the root and the obsolete docs/CHAPTER_INDEX_TEMPLATE.js | done 2026-12-16 |
| 2 | Root: decide each remaining item | done 2026-12-16: removed the duplicate root Schema.md (`docs/standards/lesson-schema.md` stays), q_maze.npy (a notebook's output) and two one-off scratch scripts; moved the Rubik's cube browser check to `scripts/verify-rubiks-browser.mjs`; stopped tracking compiled `.class` files under `code/`; the folders that stay are explained in `docs/contributing/repository-tour.md` |
| 3 | `docs/`: non-doc files | done 2026-12-16: removed cartpole.html and Qreward.html (saved copies of web pages, nothing referenced them); the early CartPole notebook draft, superseded by the notebook series in `src/tools/notebook-lab/series/rl/`, moved to `docs/history/`; the CNC tombstone setup file moved to `src/labs/cnc-sim/examples/` and is named in `docs/guides/cncsim.md` |
| 4 | Docs index | done 2026-12-16: `docs/README.md` groups every doc (contributing, standards, guides, plans, status and handoffs, audits, other); `npm run docs:check` now checks its links and fails when a top-level doc is not listed in it |
| 5 | Move docs into folders by kind | done 2026-12-16: `docs/` now holds only `README.md`, the backlog and folders: `contributing/`, `standards/`, `guides/`, `plans/`, `status/`, `audits/`, `templates/`, `generated/`, `history/`, `cleanup/`. A mover script (git mv + rewrite of Markdown links, quoted relative paths and `docs/...` paths, with a before/after count of broken references) did each batch; the agent memory paths were updated too. The index uses titles, not file names |
| 6 | Rewrite the root README for visitors | done 2026-12-16: run it, stack with current versions (it said Vite 5, Three.js 0.168), architecture in brief, the lesson format, what CI checks, a CI badge; hand-written counts replaced by generated ones (the games heading said 15, there are 16; `scripts/generate-project-facts.mjs` now fills it); the stale project tree replaced by a link to the repository tour; mission, comparison, roadmap and funding moved word for word to `docs/about/mission-and-funding.md` |
| 6b | Screenshots in the README | done 2026-12-16: home, a calculus lesson and OpenMAT running a script, in `docs/images/`; `node scripts/take-readme-screenshots.mjs` retakes them (temporary dev server, always closed; dismisses the guide's welcome popup) |
| 7 | `src/` folders | done 2026-12-16: src/engine/lesson (the Lesson Engine lab's TypeScript engine) moved to `src/engines/lesson-engine/`, so `src/engine/` and `src/engines/` no longer sit side by side; `src/services/` (one file) merged into `src/utils/`; the Eng Math lesson text moved from the top of `src/` to `src/components/eng-math/lessons/` beside its reader. The repository tour now says what belongs in `engines/`, `pages/` and `features/`. typecheck clean, affected tests pass (6,669), production build passes |
| 8 | Flagship split | done 2026-12-16: `src/components/layout/AppShell.jsx` (836 lines) split into logic (`routeLayout.ts`, `toolWindowState.ts`, 24 unit tests), hooks (`useToolWindows.ts`, `useDesktopBackground.ts`) and drawing-only components (`TopBar.jsx`, `ToolWindows.jsx`, `DesktopBackground.jsx`); AppShell is now about 110 lines. Proof: a browser probe recorded the shell for 13 addresses and 25 window events on both layouts, before and after: 0 differences in 63 scenarios. Fixed on the way: the grapher backdrop called an undefined function, so clicking outside a grapher on a narrow screen never closed it (shown failing before, closing after). The pattern is written up in `docs/contributing/code-organization.md` |
| 9 | Further splits, one file per part, same method as part 8 (logic / hooks / components, browser probe before and after) | in progress. Done: `src/components/notebooks/PythonNotebook.jsx` (was 2,418 lines, now about 580 of drawing): helpers in `src/components/notebooks/python/notebookText.ts` (tested), the Pyodide loader, the drawing pieces (`CellOutput.jsx`, `NotebookProse.jsx`, `NotebookCell.jsx`) and the state and actions in `usePythonNotebook.js`, all in `src/components/notebooks/python/`. Its proof was a browser run of two Python lessons, all cells, with the same text before and after; that probe times out on the first run after a file move while Vite re-bundles, so rerun it once before suspecting the change. `src/tools/scratchpad/index.jsx` (was 2,004): steps 1 and 2 done: the shape maths (form fields, shape and form conversion, measurements, object snap, handles) in `src/tools/scratchpad/geometry.ts` with tests, the Konva drawing in `CanvasShapes.jsx` and the buttons and shape panel in `PadControls.jsx` (index.jsx now about 1,200 lines); next, its state and actions to a hook. Its probe draws every shape type, snaps, selects, shows dimensions and uses the brush, then compares shapes, form values and canvas pixels. After it, by size: `src/components/docs/MarkdownHub.jsx` (4,891), `src/labs/cnc-sim/cnc/CNCSim.jsx` (8,056), `src/labs/robot-arm-sim/RobotArmLab.jsx` (4,535), `src/labs/codelens/codelens/CodeLens.tsx` (3,555), then the games. Skip `src/labs/openmat/OpenMatStudio.jsx` unless the OpenMAT work (`docs/status/openmat-findings.md`) is paused: that work adds features to it one at a time. Large data files (`tables.js`, `projects.ts`, `algorithmLibrary.ts`) are data and stay whole |
| 10 | Vitest: the first run after new test files are created fails every file with "Cannot read properties of undefined (reading 'config')"; the next run passes. Find the cause (likely dependency re-optimization at startup) and fix it | todo. Not reproducible on demand (2026-12-17: a fresh test file ran cleanly). Seen twice, both times on the first vitest run of a session after other heavy runs; when it happens again, rerun the same command with `--reporter=verbose` before anything else and record the stack here |

## Fixed along the way

- 2026-12-16: `scripts/verify-rubiks-browser.mjs` was broken: it imported React from files in Vite's internal dependency cache, whose layout changed. It now imports `react` and `react-dom/client` by name and writes its screenshots to the system temp folder instead of the repository root. Proof: `node scripts/verify-rubiks-browser.mjs` prints PASS.
- 2026-12-16: a learner reported (bug ticket, C++ › C Foundations › Hello World) that every answer in a lesson's end check was marked wrong. `src/components/lesson/AssessmentBlock.jsx` compared the chosen option's text with the answer's index (`"1"`), so any lesson whose `assessment` stores answers as indexes could never be answered correctly. Grading now lives in `src/components/lesson/quizGrading.ts` (used by both question blocks, which each had a copy), tested by `quizGrading.test.ts` and by `AssessmentBlock.test.jsx`, which replays the ticket on that lesson.
- 2026-12-17: src/tools/math-os/OLDMathOS.jsx (2,267 lines) removed: nothing imported it since MathOS moved to `MathOSWorkspace.tsx` (2026-07-08). A scan for source files whose name appears nowhere else found no other dead file (the Book of Nature moments it also lists load through a glob).
