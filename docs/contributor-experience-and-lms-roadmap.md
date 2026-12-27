# Contributor Experience and LMS Roadmap

Status: living backlog; foundation implemented and remaining work prioritized

Audited: 2026-09-26

Last reconciled: 2026-09-26. On 2026-12-27 only the documentation and type-check items were compared with the repository; other unticked items may already be done.

## Current status and prioritized backlog

### C# for a Python code monkey (2026-11-13)

- [x] Authored the [Tetris tutorial sequence](../src/docs/csharp-for-a-python-code-monkey/00-start-here.md) alongside separate runnable C#/WinUI checkpoints: window, drawing, input, time, rotation, stacking, row compaction, piece generation, scoring, and extraction of independently checked rules. Includes Python comparisons, execution traces, exercises, and recovery checkpoints.
- [ ] Review pacing with the learner; the tutorials do not certify mastery. Next project: map the learner's actual XML into an editable desktop table and SQLite persistence. Schema and import/export decisions await that sample after Tetris.

### Computing Foundry apprenticeship (2026-11-05)

- [x] Drafted the [master BRD](plans/computing-foundry-master-brd.md): desktop-first, active learning for advanced computer users with tutorial-level coding experience, connected computing/engineering/maths curriculum, reusable learner artifacts, lab handoffs, assessment and delivery gates.
- [ ] Validate the capability graph and first connected mission chain with tutorial-experienced coders; audit native runtime isolation and CodeLens handoff before implementation. The lab itself is not implemented.

### Spotlight and lab discovery (2026-10-18)

- [x] Feature ML Foundations Lab, the OpenMAT Linear Algebra Lab and the new Dynamic Programming Lab in Spotlight while retaining their subject placements. Home and Start menu search share metadata matching, including partial names, tags, descriptions and registry keys; typing searches across categories regardless of the selected tab. Regression checks cover every discovered lab's name as it is typed and opening the newly featured labs.

### OpenMAT Linear Algebra Lab (2026-10-16)

- [x] Authored the beginner-to-mastery series for data science, machine learning and dynamic programming. Includes first-use MATLAB-style syntax, editable OpenMAT examples, labelled plots, visual experiments, numeric challenge checks, progressive hints, saved drafts and transfer projects. See [curriculum and verification](guides/linear-algebra-lab.md).
- [x] Redesign and theory build-out (2026-10-17): highlighted code, an SVG plot component, eleven draggable playground experiments including 3D, Spaces and bases and Spectral theory modules (47 lessons), notation and quick checks in every lesson, step-by-step proofs in 25, spaced review and a mastery map. OpenMAT fixes for one-output `eig`/`svd`, `chol`, and `rank` of a vector.
- [ ] Complete learner pacing sessions and independent human review of the advanced synthesis tasks. Automatic checks record practice evidence; they do not certify mastery.

### Dynamic Programming Lab (2026-10-16)

- [x] Curriculum preview shell with a searchable, scrollable concept hierarchy, labeled difficulty colors, coverage overview, and Python/JavaScript workspace previews. See [scope and authoring plan](guides/dynamic-programming-lab.md).
- [x] Recursion walkthrough with Python/JavaScript reference examples, reversible call-stack trace, and a checked prediction exercise with progressive hints.
- [x] A lesson for every concept; 69 independently checked Python/JavaScript challenges with saved drafts and passes.
- [x] (2026-10-17) Visual, hands-on walkthroughs to the [lab quality standard](standards/lab-quality-standard.md): a live table to watch, fill by typing or fill in your own order, on any input (31 lessons); a recursion call tree with prediction and memo collapse (15 lessons); Run with printed output beside Run & check; Open in CodeLens past Foundations.
- [x] (2026-10-17) "Design it yourself" for all 87 Core and Structured lessons, every number checked by brute force; DP progress synced to the account (`oc-dp-lab`) with a ✓ on every solved lesson.
- [x] (2026-10-18) Live tables for every Core and Structured lesson (86): interval tables filled diagonal by diagonal, two-string grids, state machines, and three-index tables as stacked layers. Each agrees with a brute-force answer on its example and 25 random inputs, and each lesson's design ends on one of its cells.
- [x] (2026-10-18) Walk back the answer on 35 lessons: which choice made each cell, from the answer to a base case, read forwards as the solution; the learner can pick each cell. Every walk is checked to produce a real solution.
- [x] (2026-10-18) Bug hunts on 12 Core lessons: a solution with one classic DP bug (loop direction, a shared row, an alias instead of a copy, a cache key missing a parameter, a wrong base case, a wrong starting value for a minimum, swapped loops, off by one). Run it, click the wrong line (a right line says why it is right), fix it, pass Run & check. Both versions are tested in JavaScript and real Python.
- [x] (2026-10-18) Tree-shaped walk-backs on 8 interval lessons (bracketings, optimal BST, burst and cut orders, triangulations), each solution rebuilt and checked on 25 random inputs; and every Core lesson's reference solution explained line by line, with a maths-to-code table, after the learner's own attempt.
- [ ] More bug hunts (28 Core lessons left), several checks per lesson, spaced review, and full lessons for the Advanced to Specialist rows. See the [plan](guides/dynamic-programming-lab.md#plan).

This is the master plan for contributor experience, application orientation, and the LMS direction. Keep this section current as work lands. The generated [project inventory](generated/project-inventory.md) is the source of truth for catalog counts and duplicate-content findings; do not copy its changing file lists here.

Priority describes the recommended order of work. It does not mean that every open item blocks an unrelated pull request. The contributor-foundation changes described below have passed their applicable checks and can be reviewed independently of the older catalog and engineering debt.

Status markers:

- [x] completed and verified;
- [ ] not started or not yet verified;
- **In progress** must include a branch or pull-request link when one exists;
- **Blocked** must name the decision or dependency that blocks it.

### Math for ML Lab (2026-10-12)

- [x] First-principles opening chapter in the QMaze/Neural Net Lab theme: observation, measurement, functions and graphs, signed change, and average velocity through an interactive 2D falling-ball story. Scoped tests, typecheck, catalog check and browser interaction checks pass. See [scope and verification](plans/math-for-ml-lab.md).
- [ ] Full calculus, linear algebra, and statistics/probability strands remain planned, converging on model fitting, uncertainty, optimization, and connected models. Linear algebra and statistics each develop from their own first principles.

### KartLab: reinforcement learning in a racing game (2026-10-11)

- [x] First lane-based 3D circuit, guided lessons and live update figures, Q-learning/SARSA/Double Q-learning in a worker, saved policy checkpoints, common held-out evaluation, human-versus-model racing, spectator cameras and decision replay. See [scope and verification](plans/kart-lab.md).
- [x] Complete browser checks for full races, replay, keyboard driving, narrow screens and touch controls. Added real training traces, checkpoint import/export, grid-swap tournaments and race preservation across tabs. Production build, typecheck and 31 scoped tests pass.
- [x] Moving sweepers, simultaneous kart contact with visible rebound, hazard observations, v2 retrained drivers and preservation of old local checkpoints.
- [x] v3 rebuild (2026-10-12): plain-Python programs mirrored exactly by the JavaScript engine (parity tests), 25 lessons with every line explained, the Real Python tab, a second track for transfer tests, sensor and linear drivers, maximisation bias, and multi-seed measurements. See [plan and status](plans/kart-lab.md).
- [ ] Self-play training, Harbour Loop in the 3D arena, neural policies and continuous steering remain follow-up scope.

### Math for ML Lab: machine-learning mathematics from basic algebra (2026-10-13)

- [x] 66 lessons in six parts (symbols, calculus, linear algebra, probability and statistics, the big ML equations assembled piece by piece, reading papers), 54 interactive figures, a Symbol decoder with famous equations taken apart, plain-Python programs mirrored by the engine, and the Real Python tab. The original falling-ball chapter is kept with its lesson ids. See [plan and status](plans/math-for-ml-lab.md).
- [x] Expanded to 161 lessons in nine parts (2026-10-14): proof and counting, optimisation, algorithms and computer-science maths, learning theory, and 19 more ML lessons (classical learners through diffusion and PPO), with no unexplained steps. Every lesson ends in a Python coding exercise checked in the browser (Pyodide); every solution passes and every starter fails in the test suite.
- [x] Paper walkthroughs (Part 10, 2026-10-14): Dropout, word2vec and InfoNCE, VAE, Adam, Batch Normalization, ResNet, the Transformer, PPO, DDPM and LoRA, each read in the paper's own notation with its unproved claims proved or tested, plus a figure, an exercise and decoder rows; 171 lessons, all figures browser-checked. See [plan and status](plans/math-for-ml-lab.md).

### Tabletop RL Lab: reinforcement learning on Yahtzee (2026-10-12)

- [x] 32 lessons from dice probability to TD(0) with function approximation: one turn solved exactly by backward induction and every learner graded against it, afterstates, whole-game statistics with paired comparisons, a learned linear value of the scorecard. Plain-Python programs mirrored exactly by the engine, the Real Python tab, the 3D table with an advisor, and a Workshop that trains and grades players. See [plan and status](plans/tabletop-rl-lab.md).
- [ ] Exact dynamic programming of the whole game, a neural value function, and other dice games remain follow-up scope.

### A-Arcade standalone reinforcement-learning explorer (2026-10-11)

- [x] Working CartPole Q-learning and A2C examples, component explanations and removal/rebuild controls, live memory and source inspection, recorded experience replay, frozen evaluation, and QMaze transfer. Existing labs remain unchanged. See [scope and verification](guides/a-arcade-workbench.md).
- [ ] Editable-code reconstruction, native Python/pygame execution, larger neural models and additional environments. These are follow-up scope, not capabilities claimed by the first workbench.

### PyCade: Python reinforcement learning from zero (2026-10-11)

- [x] Separate lab with real NumPy/Gymnasium Q-learning and PyTorch/Gymnasium CartPole A2C, complete editable programs, native desktop trace capture, recorded-run replay, labeled tuples and expandable arrays/tensors, code/math/value translations, and adjacent nested explanations. Actual Python algorithm checks and macOS Electron runs pass. See [scope and verification](guides/pycade.md).
- [x] Added NumPy regression, PyTorch classification, bandit examples, and custom Python inspection with function/method tracing, return values, bounded numerical/model adapters, syntax-level input/output links, source import and scalar plots. Domain labels are restricted to guided examples. See [support boundaries](guides/pycade.md#more-examples-and-automatic-inspection-2026-10-11).
- [ ] Learner testing, expanded Python foundations, live interpreter suspension and library-internal tracing, longer training/evaluation workflows, and Windows/Linux packaged-app verification.

### MathOS scientific workspace (2026-10-10)

- [x] Browser-filling and responsive workspace, visible calculation history, validated project file/clipboard exchange, programming entry points, an executable ML example and bounded graph rendering. See [scope, verification and remaining work](guides/mathos-scientific-workspace.md).
- [x] Shared browser dataset workflow: CSV/TSV preview, editable tables, column statistics, scatter plots, held-out linear regression, predictions/model exports, local persistence and project backups.
- [ ] Extend units/uncertainty, reproducible programs and ML workflows; complete session persistence and publication exports. Follow the priorities in the [scientific workspace plan](guides/mathos-scientific-workspace.md).

### Backend Lab first-visit reliability (2026-10-10)

- [x] **Backend Lab first request (2026-10-10):** start with an editable handler so anonymous `GET /users` succeeds before any editing; upgrade untouched legacy blank projects, preserve authored work, and teach the missing-handler failure as a deliberate rename experiment. Real-runtime regression covers the actual initial project, edits, 404 and renamed handlers; 31 Backend Lab tests pass.

### HTML Lab rendering and editing (2026-10-09)

- [x] Repair Visual JS module resolution, import supported statements independently, show import completion, and expose selected-element deletion above the preview (2026-10-10). Add cleanup for cancelled Tree drags. Follow-up adds expression recognition and synchronized controls, in-page delete/move handles, keyboard deletion and drag cancellation with Undo.

- [x] Share a live renderer between Inspect and Interact; patch CSS without restarting JavaScript, preserve mixed HTML text and conditional CSS, add execution controls and a runtime console, and prevent Visual JS imports/file switches from overwriting source. See [implementation, verification and remaining work](audits/html-lab-rendering.md).
- [ ] Extend document preservation to arbitrary head resources/comments, add module resolution and per-file runtime source mapping, and investigate state-preserving structural HTML edits.

### Project Studio learning quality (2026-10-06)

- [x] **WinForms to React entry path (2026-10-21, authored):** standalone FormDesk for basic Python scripters with no C# experience. C# foundations lead through native controls/layout/events, shared validation, defensive JSON save/open, and a separate React/WebView2 interface using the same rules. No Mastercam API knowledge is assumed or included. See the [scope, assessment and review status](plans/winforms-react-project-studio.md).
- [ ] **WinForms to React learner and native-interface review:** complete real keyboard, DPI, file-dialog and WebView2 round-trip review; authored tests and compilation do not establish these observations.

- [ ] **Database Engineering — SQL to Reliable Applications (2026-10-15, opening implemented):** standalone Issue Desk project selected by the user. The first chapter teaches queries, stored records, filtering/ordering and constraints through small SQL files, experiments and independent tasks. Relational design, PostgreSQL, application integration, permissions, concurrency, migrations, performance and recovery are mapped but not yet authored. See [curriculum, scope and verification](plans/curricula/database-engineering.md).

- [ ] **MEAN Stack and database design (expanded 2026-10-15, in development):** the authored first-app milestone includes language practice, object identity/closures, async cancellation, relational dependencies and model invariants, MongoDB, Express, Angular and integration tests. The [required mastery scope](plans/mean-stack-mastery-scope.md) now makes full TypeScript, advanced Angular/RxJS, secure collaboration, transactions, reliable workflows, deployment and operations mandatory later stages, with explicit coverage gaps and independent evidence. Those advanced lessons remain unauthored. Learner, editorial and Desktop review remain open; see [curriculum and verification](plans/mean-stack-curriculum.md).

- [ ] **Tabletop Workshop standalone game series (2026-10-14, implemented; review open):** the new `tabletop-*` path teaches HTML/CSS/JavaScript from an empty folder, complete Yahtzee, short-match Pig, SVG, Three.js and a trainable tabular Q-learning opponent. Includes independent exercises, a cumulative desktop-check walkthrough and a working reference with worker training, evaluation and model save/load. No C++ prerequisite. First Q-update and worker lessons have received a deeper teaching pass; the remaining first-use audit, beginner trials, cross-platform review and later games remain open; see [implementation and curriculum](plans/curricula/tabletop-web-series.md).

- [x] **Yahtzee C++ foundations and completion (2026-10-13):** added a one-file opening before the existing classes, dedicated const/reference/pointer labs, a function-only header split, and a class-in-one-file bridge. Completed Joker/bonus rules, menu/total integration, replay checks and uniform final rolls. Reworked the opening/completion against Forge and Spreadsheet: small teaching steps, traces, provided tests, independent exercises, progressive hints, and real compiler walkthroughs that reject plausible wrong answers. Preserved existing lesson paths and step keys. See [curriculum and verification](plans/yahtzee-cpp-course.md) for compiler evidence, browser review and remaining platform/testing limits.

- [x] **Neovim as a second editor (2026-10-11):** Editor: Monaco / Neovim in the editor tab strip. Neovim runs in a real terminal over the same files, is used from the learner's own install (0.10+) or downloaded automatically (pinned v0.12.6, `desktop/app/runtimes/neovim.cjs`), and is driven through `--listen` for file opens, write-before-Run/Check and reloads. Verified in Electron on macOS: auto-install, open from tree, edit, `:w`, switch back to Monaco.
- [ ] **Terminal series (2026-10-11, in progress):** `term`, zsh from zero on a real project folder. Chapter 1 written and walked on macOS (`term.desktop.test.js`, new `walkSeries({ unix: true })`); chapters 2–7 planned in [docs/plans/terminal-series-plan.md](plans/terminal-series-plan.md). A PowerShell edition comes later, written on Windows.
- [ ] **Neovim series (2026-10-11, in progress):** `nvim`, from VS Code habits to fluent Neovim while building Shelf. Keystroke drills with a par (`keys` check fed by `desktop/app/runtimes/neovim-practice.lua`, every par proved in headless Neovim by `nvim.desktop.test.js`), spaced review rounds, and `{{key:…}}` hover hints (`keyHints.jsx`). Chapter 1 written with drills; chapters 2–14 planned in [docs/plans/neovim-series-plan.md](plans/neovim-series-plan.md). Neovim on Windows is untested.

- [ ] **Backend Developer Bootcamp (2026-10-11, in development):** standalone FastAPI equipment booking, Django service desk, ASP.NET Core inventory reservations and NestJS webhook ingestion projects. Includes CLI setup, framework-specific architecture, data contracts, authorization, transaction/concurrency behavior, security regressions and independent operational extensions. Local reference applications and Desktop command checks pass on macOS; learner pacing, deployment and cross-platform review remain tracked in the [backend curriculum](plans/backend-bootcamp-curriculum.md). Full-stack integration remains a separate follow-on series.
- [ ] **Frontend Developer Bootcamp (2026-10-10, in development):** authored the beginner-to-portfolio path through semantic HTML, UI/UX, handmade CSS and themes, JavaScript apps, APIs, Bootstrap, React, Tailwind, TypeScript, testing and release work. Includes explanatory teaching with guided code visible by default (visibility corrected 2026-10-11), small React worked examples, independent exercises, diagnostic experiments, a visual-design critique workshop, a typed and routed React app, browser regressions, a CI release gate, an author reconstruction runner and a capstone review rubric. Editorial pacing, learner sessions and cross-platform desktop review remain open. See [curriculum and verification](plans/frontend-bootcamp-curriculum.md).

- [ ] **Build a 3D game studio and its games (2026-10-09, in progress):** implemented Foundations through a native 3D viewport, object editing, creation/deletion, keyboard selection, snapshot-based undo/redo, versioned save/open and an early native Q-learning bot, with behavioral assertions and an author reconstruction checker. Isolated play, export and game-driven studio extensions remain planned. See [the curriculum](plans/3d-games-project-studio-curriculum.md) and [implementation evidence and remaining review](audits/3d-studio-opening-verification.md).

- [ ] **C++ teaching repairs before A23 (2026-10-08):** educational review captured; inverse arithmetic, table construction, representation reasoning and A22c independent delivery/Git recovery are implemented. Compiler, structural, progress-identity and non-desktop checks pass. Browser review is pending after browser tools stopped, so the gate stays open; broader DSA and collaborative Git remain explicit unfinished strands in the [repair log](plans/curricula/cpp-games/teaching-review.md).

- [x] **C++ observations and Q-value storage through A22b (2026-10-08):** split observation boundaries/reversible indexing from table ownership and legal maxima. Independent decoding and storage challenges have progressive hints and compiled wrong-answer trials. Browser review checked both lessons, comparisons and hints. Action selection, updates and training remain next; see the [section audit](plans/cpp-games-learning-path.md#observations-and-q-value-storage--2026-10-08).

- [x] **C++ learning transitions through A21b (2026-10-07):** split reward perspective from complete agent-decision transitions; teach both through small diffs, traces, experiments and independent tests. Real C++ walkthroughs reject incomplete opponent responses and wrong-perspective rewards. Added an explicit SDL GPU readiness gate before Vulkan; OpenGL remains optional. See the [section audit](plans/cpp-games-learning-path.md#reward-and-decision-boundary-section--2026-10-07).

- [x] **C++ terminal-game milestone and probability entry through A20 (2026-10-07):** focused ownership lessons, shared CMake builds, deterministic rules, whole-line parsing, seeded dice and a playable fixed-opponent match. Independent work includes hints and wrong-answer trials; compiled walkthroughs pass. Added exact-outcome probability exploration and independent C++ practice. Fixed Windows checks confusing a blank line with EOF. Q-learning updates/training, SDL, Vulkan and the newly drafted full-stack branch remain unfinished; see the [milestone audit](plans/cpp-games-learning-path.md#playable-terminal-milestone--2026-10-07).

- [x] Catalog-wide structural audit and initial repairs: audience/maturity labels, a recommended Forge entry path, honest check evidence, optional independent references, and Java/C++/C# opening repairs. See [verification and remaining work](status/project-studio-lesson-quality-todos.md) and the generated [per-lesson review queue](generated/project-studio-lesson-review.md).
- [ ] Complete human review and task-specific repairs across every lesson under the [Project Studio standard](standards/project-studio-lesson-standard.md). Structural signals and passing references do not certify teaching quality.

### Last verified baseline

- [x] **C++ games entry chapter (2026-10-06):** implemented the game-first opening and initial C++ foundations for Python script writers. Includes a playable, explicitly rule-based preview, incremental file diffs, explanations, predictions, experiments and independent challenges. Real compiler walkthroughs and browser/C++ rule-parity tests pass. The continuation now teaches classes and the first shared source files through A15; full project integration, SDL3 and Vulkan remain planned in [the learning path](plans/cpp-games-learning-path.md).

- [x] **Install and Studio baseline audit (2026-10-03):** regenerated missing lockfile peers with current npm and verified isolated Windows/Linux dependency selection; excluded learner walkthrough fixtures from the route scanner. Clean production build, grouped Studio unit tests, compiled C++ foundations and a live matplotlib probe were checked. Remaining findings and exact verification are in [the baseline audit](audits/baseline-audit-2026-10-03.md).

| Check | Result on 2026-09-26 | Meaning |
|---|---|---|
| Contributor documentation check | Passed for all seven canonical contributor documents | Links, literal repository paths, and documented npm commands resolve |
| Catalog freshness check | Passed with 17 pre-existing integrity findings | Generated files are current; the findings themselves remain open |
| Focused navigation and ML tests | 69 tests passed | The changed Help, router-link, and ML flows work in tests |
| Full automated test suite | 106 files and 6,938 tests passed | No test regression was found in the current working tree |
| Production build | Passed | The app builds, with the warning cleanup listed under P2 still open |
| Targeted production browser check | Passed at desktop and 390 px widths | Home, About counts, and Help-to-builder navigation worked without horizontal overflow |
| Broad route smoke check | Incomplete | Heavy Monaco routes timed out or initialized unreliably in the harness; this remains P2 work |
| TypeScript check | Not clean | Existing errors need a recorded baseline and repair; do not describe the repository as type-clean |

### P0 — Repair content identity and protect learner progress

**How progress is keyed:** the lesson page saves progress as `<course>::<lesson.id>` (`src/pages/LessonPage.jsx`), using the id on the loaded lesson object. So an id shared by two *courses* does not mix up progress. Lesson notes are not keyed by lesson: the notes window creates `manual:<timestamp>` ids (`src/components/ui/notesStore.js`). The `noteId` values in `MicroCycleLesson.jsx` are only element anchors. The old lesson-anchored note components were never mounted and were removed on 2026-09-26. Course cards count completion from `src/data/lessonIds.json`.

**Fixed 2026-09-26:** `scripts/build-lesson-ids.mjs` took the first `id:` text in each file, and so recorded the wrong id for 48 lessons (notebook ids, quiz answers, code fragments). Those lessons always showed as incomplete on course cards, although their progress was saved correctly. It now loads each lesson as the app does, and keys the map by chapter and slug. No lesson object's id changed. A v2 compatibility migration repairs the 31 bad progress id values that the earlier v1 route migration could create deterministically, including both LF and CRLF forms of the three values containing line breaks; the ambiguous historical `geometry::ScienceNotebook` record is preserved rather than guessed at or deleted. The inventory went from 23 findings to 17. `src/courses/courseLoader.test.js` compares every map entry with the loaded lesson's id, and fails against the old generator.

Remaining findings in the generated inventory:

- **14 calculus/precalculus shared ids:** harmless for progress (course-scoped keys) and for current notes. The only effect is that an old lesson-keyed note, or one of the built-in notes in `default-notes.json`, may show the other course's lesson title in the notes window.
These 14 are the only findings left; the `la8-001` collision and the Guttag Python duplicate are resolved below.

- [x] Replace the lesson-id generator's first-textual-`id:` behavior with a method that cannot mistake a nested id for the lesson id.
- [x] The 12 geometry lessons shown as `ScienceNotebook`: they already had real ids; only the generator was wrong.
- [x] Give every lesson its own manifest entry (map keyed by chapter and slug; the old course/slug shape is derived for the progress migration, leaving out ambiguous slugs).
- [ ] Low priority: give the 14 precalculus lessons unique ids (the rule in `AGENTS.md`). Progress moves exactly (`precalculus::<id>`) with the split mechanism used for `la8-001`.
- [x] `la8-001`: PCA (chapter 8) keeps it, and the NumPy/SciPy intro (chapter 5) became `la5-001`, the id four lessons already linked to. Its progress is copied, not moved (`src/data/lessonIdSplits.json`, `copyProgressKeys`), under a separate one-time flag, in the same effect as the v2 repair so neither overwrites the other.
- [x] Guttag Python duplicate: `001-iterators-and-generators.js` was an older copy; `006-` contains all of its content and more. The loader served the older file first, so learners now get the fuller lesson at the same URL, with the same id.
- [x] Stray progress on lesson-to-lesson navigation: the lesson page paired the new route's course with the previous lesson for a render (e.g. `sql::geo-3-5`). The loaded lesson is now tied to its route (`LessonPage.jsx`, `useOptionalLesson.js`, with a regression test).
- [x] Dev file API (authoring plan A0): both servers now allow only `src/` and `public/` (segment-checked, never `.git`, `node_modules` or `.env`) and refuse other websites and sandboxed pages (`backend/devFsGuard.mjs`). Before this, a cross-site page could write anywhere in the checkout while `npm run dev` ran.
- [ ] Add an explicit progress migration for every published id that changes. Where an old id is ambiguous, define and test whether progress is copied, mapped by route, or conservatively left untouched.
- [ ] Add regression tests proving that lesson ids, manifest keys, and routes are unique and that migrated progress survives reload.
- [ ] Regenerate the title, id, project-facts, and inventory files; finish only when the generated inventory has no unexplained integrity findings.

**Dependency:** complete this work before learning paths rely on lesson ids as durable step references.

### P1 — Content rendering defects found during the Help review (2026-10-01)

- [x] **Challenge grading robustness (2026-10-03):** JavaScript assertion labels serialize safely, runtime failures after passing assertions remain failures, empty runs fail explicitly, and CSS/JSX results must originate from their test frame. The Run Tests control recovers from rejected execution. Focused engine/progress checks passed; remaining course priorities and audit scope are in [the lesson engine audit](audits/lesson-engine-audit-2026-10-03.md).

Each was confirmed against the renderer; none is fixed yet.

- [ ] **Visualization id collisions.** `VizFrame` keys course visualizations by file name, so when two courses have a file with the same name only one is used everywhere. 32 names are duplicated; 12 have *different* implementations (`UnitCircle` ×3, `SecantToTangent`, `ScienceNotebook` ×6, and several calculus/physics pairs), so some courses show another course's version. Decide per name which version is canonical, or rename, and add an inventory check that fails on differing duplicates.
- [x] **Blank "Recovering From" cards (fixed 2026-12-18).** Most of the blank cards held plain study advice, not lesson ids, and lessons used seven field shapes where the page read one. `src/components/lesson/spiralItems.ts` turns every shape into one, `SpiralLinks.jsx` draws it and links entries that name a real lesson, and `spiralItems.test.ts` checks every entry in every lesson.
- [ ] **Chemistry 1-0's notebook cells are never shown.** `LESSON_CHEM_1_0.cells` exists only in a named export; the page renders the default export, whose only visualization is a link card. Other lessons with named-export cells appeared to render through wrapper visualizations or `JSNotebook` props, but were not each verified.
- [ ] **Two prerequisite field names.** The Lesson Builder edits `prerequisites`; the concept explorer graph reads `prereqs`. Pick one and migrate.
- [x] **Printed figures showed raw JSON.** `print(fig.show())` (11 lesson files, and the Help guide's own advice) printed the figure data. `PythonNotebook` now draws a printed figure as well as a returned one.

### P1 — Connected maths demo

- [ ] **Mathematics Through Computation completion (2026-10-04, in progress):** finish missing notebooks in manifest order before deciding whether to rewrite older material. New notebooks follow the [teaching and reference standard](standards/math-notebook-teaching-standard.md): explain operations and code before compact notation, define symbols locally, link prerequisites, and include reusable reference procedures. The geometry continuation through `math-conic-sections` is authored and passes its Pyodide, LaTeX and prerequisite-link checks; browser verification is being recorded with the batch. The next unwritten topic is `math-the-dot-product`. Earlier notebooks remain unchanged.

- [x] **Notebook Lab trigonometric identities (2026-10-04):** completed the next Mathematics Through Computation notebook, `math-trig-identities`, with geometric derivations, vibration experiments, and graded challenges covering rotations, amplitude/phase, and cancellation-safe displacement. The series checker executes the demos and verifies failing starters and passing reference solutions; parsed notebook LaTeX also passes validation. Browser Run all produced the expected outputs and rendered plots. See [verification details](audits/trig-identities-verification.md).

- [x] Apply discovery-first starting states, optional comparison views, and transfer prompts across the connected maths lab. Add everyday experiments for sharing, fractions, measurement, equality, volume, proportion, observer frames, repeating multiples, and near-base calculation.

- [x] Counting assessment pilot: observation, prediction, independent construction, supported retry, and stable-ID progress persistence.

- [x] Adapt the user-supplied “Where math comes from” demo into a discovered lab with a two-by-two desktop layout, shared theme tokens, scoped interactions, and animation cleanup.
- [x] Split experiences into independently mountable, schema-validated lesson files; discover contributor additions automatically, support custom sequences, and explain meaningful interactive states. Pascal entries now expose the selections they count. See [the authoring guide](contributing/intuition-lessons.md).
- [ ] Review the adapted experiences with learners before extending the curriculum or treating exploration as mastery.

### P1 — Finish the contributor system

- [x] **Circuit Clash playable reference (2026-10-05):** add a browser-playable third-person kart racer with combat, persistent garage choices, trained tactical Q-learning, reproducible evaluation, and a Project Studio opening lesson that launches the sample before setup. [Scope and implementation status](plans/circuit-clash-course.md).
- [x] **Circuit Clash standalone C# guided implementation (2026-10-08):** authored the .NET 10/Raylib-cs path from first execution through low-poly geometry, complete racing/combat, menus, saves, Q-learning, tests and native packaging. Published fragments reconstruct, compile and pass their behavioral checks; an Apple silicon self-contained build was exercised. Beginner pacing, accessibility and other platforms remain review work; the catalog says Review pending. [Verification and boundaries](plans/circuit-clash-course.md).
- [x] **Circuit Clash beginner audit and live diffs (2026-10-08):** strengthen type/logic/algorithm/graphics/probability prerequisites; add shared typed-code diffs and adversarial save, hazard and learning regressions. Author mutation checks establish that plausible broken rules are detected. Human pacing and additional native platforms remain pending. [Audit and remaining review](audits/circuit-clash-course-audit.md).

- [x] **Desktop classic-game C++ starting point (2026-10-03):** Project Studio uses the existing desktop compiler to build a persistent C++ entry file and headers. Pong lesson 1, compiler setup UI, and compiled behavior tests are implemented; the course loader remains unchanged. Scope, validation, and the proposed next classics are in [the C++ Project Studio guide](plans/cpp-classic-games-project-studio.md).
- [ ] Extend the classic-game track with smaller Pong refinements and subsequent classic projects; validate each runnable step and deliberately broken game rules before publishing lessons.
- [x] **Common Ground guided-series completion (2026-10-04):** complete the remaining framework/test explanations, move required input/branch teaching ahead of optional practice, and finish the release/recovery rehearsal, independent review rubric and engineering handoff. The [lesson-by-lesson review](audits/java-software-engineering-series-review.md) records coverage and the boundary between guided completion and independent competence.
- [x] **Java engineering explanation revision (2026-10-04):** replace assumed prerequisites with explicit execution explanations, worked state traces, optional predictions and failure experiments throughout the Common Ground track. Preserve learner typing, stable progress keys and deferrable challenges. The [curriculum guide](plans/java-software-engineering-curriculum.md) records the Pygame/PySide teaching references and separates executable verification from learner-understanding evidence.
- [x] **Pong setup repair and C++ foundations:** keep starter repair available when the entry file matches, preserve typed learner code while supplying missing headers, supply infrastructure on Run, and explain older desktop-process support. Lesson 1 now teaches C++ syntax explicitly alongside game behavior; focused repair and compiled-step tests pass.
- [x] **Visible native game and Stop:** remove the hidden-window launch flag from C++ project executables, wire Stop to individual project processes, and retain early exit events. Native visibility and live-process termination tests pass.
- [x] **Project Studio folder isolation:** remember separate roots per track and pass the track key through filesystem operations, runs, and checks. Save pending edits before switching, ignore stale folder responses, and reject assigning another track's folder. Legacy shared files remain untouched and must be explicitly selected for the correct track.
- [x] **Explorer creation controls:** replace Electron's unsupported browser prompts with an inline filename/folder form, surface creation failures, and create files exclusively so existing work cannot be truncated. UI and scoped filesystem regressions pass.
- [x] **Repeated creation and filename recovery:** release creation controls before editor loading, add a prefilled Rename action for files, save pending edits before rename, and keep buffers/tabs aligned with the corrected filename. Collision-safe rename and repeated-creation regressions pass.
- [x] **Adjustable Studio panes:** draggable and keyboard-accessible lesson/explorer dividers, persisted widths, and a Hide/Show explorer control. The editor keeps its contents and fills the available space; bounds adapt to the lab window's width.
- [x] **C++ series navigation:** group discovered C++ topics into one ordered series with chapter and lesson selectors, continuation between lessons/chapters, and explicit planned extensions. Existing lesson ids, progress and folder keys remain intact.
- [x] **Machine Learning — From Mathematics to Production (2026-10-03):** a Project Studio series (`ml-*` tracks) from Python-as-software to scikit-learn. Chapters 00–04 (20 lessons: Text Analysis CLI, Dataset Explorer, mathematics through computation, linear regression from scratch, and the model behind HTTP, FastAPI and an HTMX page) are written, every new term defined with an analogy as an assist, each step checked against the learner's real project, with planted wrong answers and verified predictions (`mlProduction.desktop.test.js`, which also runs on macOS and Linux). Lessons declare concepts and link their Notebook Lab and ML Lab companions, which now accept deep links (`useEntryLink`); mastery is counted from passed checks. All seventeen chapters, 00–16, are now written (2026-10-04): databases, authentication and security, evaluation, classification, trees, clustering, PCA, neural networks, PyTorch, NLP, a production ML service (the Defect Studio), and a capstone. Two optional advanced tracks followed on 2026-10-04: Chapter 17 (time series: forecasting and a remaining-life warning for a spindle bearing) and Chapter 18 (gradient boosting by hand, identical to scikit-learn's, and SVMs with kernels). Each chapter's walkthrough passes on Linux; Windows runs are still to do. Chapter list, design notes and companions are in [the ML Project Studio curriculum](plans/ml-project-studio-curriculum.md).
- [x] **Studio surface and explorer consistency:** show the explorer with a folder-selection explanation when a chapter has no assigned root, keep Show/Hide available, and give the lab/bottom pane opaque contained surfaces with height bounds.
- [x] **Studio Markdown width:** remove the article reading-width cap within Studio lessons and soft-wrap long displayed output/reference lines, so widening the lesson pane expands its rendered boxes without changing learner source files.
- [x] **Pong lesson 1 teaching revision:** replace the code-copying introduction with a supplied starter, small code blocks followed by bullet explanations, and nine runnable changes focused on one paddle. Each step identifies whether to read supplied `main.cpp` or edit it; `game.h` stays provided. Full references are optional, and existing tracks retain their default display. The complete rally prototype is preserved outside the beginner lesson.

- [ ] Implement the unified course/lab/game authoring system described in [the Authoring System Plan](plans/authoring-system-plan.md), starting with safe course editing and a native Machine Learning Lab adapter.
- [x] Done 2026-12-27: rewrite `ARCHITECTURE.md` around the current `courseLoader`, lab discovery, game registry, HashRouter routes, shell, renderers, and progress system. Move obsolete architecture into `docs/history/` when it remains useful.
- [ ] Finish the task guides planned under `docs/contributing/`: an index plus lessons, visualizations, UI/features, labs/games, tests/verification, documentation, and pull-request guides.
- [ ] Add and validate a machine-readable change-impact map so contributors can determine which checks, generated files, and documentation accompany a change.
- [x] Choose one canonical schema document and remove or generate the duplicate `Schema.md` / `docs/standards/lesson-schema.md` copy. Done 2026-12-16: `docs/standards/lesson-schema.md` is the copy; the root duplicate was removed (`docs/cleanup/README.md`, part 2).
- [ ] Expand the in-app contributor lessons to teach the production course layout, ordinary React changes, tests, generated files, and the checks for each change type.
- [ ] Add an obvious link to the contributor learning series from the contributor entry point and from the in-app Contribute destination.
- [ ] Test the setup and first-change guides on a clean clone rather than only against an already configured development machine.

### P1 — Finish navigation, Help, About, and accessibility

- [x] First-visit tour no longer blocks the phone's top bar: a step with no target dims the page but lets taps through, and targets hidden at the current width count as missing (`TourSpotlight.jsx`). Reopen path at every width: **Take the tour** in the Help modal header.
- [x] Tour steps below `lg` only target elements that exist there: greeting centered, no search step (the mobile home page has none), Explore highlights the mobile home's course list, farewell points at the ? button (`TourContext.jsx`). Desktop steps unchanged.
- [ ] Give every full-page course, lesson, lab, game, builder, and tool a consistent visible way to return to Home or its parent context.
- [x] Deleted the unmounted `MobileBottomNav.jsx` (it covered phones' on-screen buttons without safe-area handling), and the unrouted `AllCoursesPage.jsx`, `GamesPage.jsx` and the `GridPage.jsx` only they used (`/courses` and `/games` redirect home).
- [x] Split the Help modal into smaller modules: the shell stays at `src/components/ui/HelpModal.jsx` (174 lines); each section is a file in `src/components/help/sections/`, with shared pieces in `src/components/help/`. Moved byte-for-byte; all 13 sections rendered identical text before and after. Removed about 370 lines of unreferenced code (`HoverLessonPreview`, `ZC`, `LESSON_ZONES`).
- [x] Help modal regrouped and retitled "Help": a Help home with four destinations (Contribute, Report a problem, Using UpSkillOS, About), Contribute first in the sidebar because contributors visit most, and the last section remembered (`oc-help-section`) so returning contributors land where they left off. "Take the tour" is on Help home and in the header.
- [ ] "Using UpSkillOS" holds only Troubleshooting; write short learner help (progress, notebooks, offline) when there is demand.
- [ ] Make GitHub Issues the visible account-independent reporting fallback and document in the app what feedback is public, private, or sent through a webhook (`SECURITY.md` says it since 2026-12-27).
- [ ] Keep About counts and inventories generated; assign an owner and review rule for its hand-written feature highlights and roadmap claims.
- [ ] Run a keyboard, focus-order, screen-reader-label, contrast, reduced-motion, and responsive audit of primary navigation and reporting flows; add focused automated tests for defects found.
- [ ] Add integration coverage for entering and leaving representative courses, lessons, labs, games, and builders in the production HashRouter build.

### P2 — Establish an engineering-health baseline

- [x] `npm run typecheck` finishes without diagnostics since 2026-10-10, and CI runs it.
- [ ] Make the broad route smoke test deterministic for Monaco and other heavy routes, with per-route results and useful failure artifacts.
- [ ] Fix the React `ref` warnings observed during route smoke testing.
- [ ] Correct the CSS syntax warning containing `-3: -1` and narrow the Tailwind content patterns that currently scan `node_modules`.
- [ ] Review build-time `eval` warnings and mixed static/dynamic import warnings; remove avoidable cases and document accepted third-party cases.
- [ ] Measure the largest production chunks and lazy-load expensive features where doing so improves first-use performance without breaking offline behavior.
- [ ] Define a repeatable content-quality sample for lesson rendering, mathematics, code cells, and interactive exercises across supported browsers. Automated tests alone do not prove all 1,214 lessons are correct.
- [ ] Record supported browsers, mobile widths, and desktop/Electron release checks in the verification guide.

### P3 — Add learning paths and converge the LMS model

- [x] Define `LearningPath` and `Step` contracts using stable ids, where a path starts, its goal, optional stages, and completion evidence (2026-12-18, `src/paths/`). No version field: progress is saved per lesson, so a path can change without a migration.
- [x] Add a validated path registry plus `/paths` and `/paths/:pathId` routes.
- [x] Ship the contributor path, with Continue, path progress and skip behavior ("I know this"). Five more paths shipped with it.
- [ ] Add recovery links: where to go back to when a step in a path is too hard.
- [ ] Reshape Home into clear Continue, Start Here, Explore, Practice/Projects, and Create/Contribute areas while preserving useful topic filters.
- [ ] Inventory every lesson shape and renderer capability, then define one executable, versioned lesson contract.
- [ ] Add adapters for current lesson formats and migrate course by course with semantic and visual regression coverage.
- [ ] Update Lesson Builder import/export to use the normalized contract.
- [ ] Keep completion language tied to evidence: visited, practiced, completed, and independently demonstrated must remain distinct.

### Continuous maintenance

- [ ] Update this status board in the same pull request whenever an item is completed, split, blocked, or superseded.
- [ ] Run `npm run facts` for catalog changes and commit its generated outputs.
- [ ] Run `npm run docs:check` for contributor-document changes and add newly canonical documents to the checker.
- [ ] Keep `README.md`, `CONTRIBUTING.md`, `AGENTS.md`, About, and in-app Help linked to canonical material instead of copying volatile facts.
- [ ] Re-run the full test suite, production build, and relevant browser flows before a release-sized merge.

### Completion record

The foundation already completed includes root agent rules, generated project facts, a short contributor entry point, three starter guides, corrected contributor lessons, a labeled Home action, router-safe Help links, generated About counts, contributor CI checks, and reliable lesson-title generation for lessons that import images. The detailed implementation record follows.

## Progress: first slice (2026-09-26)

The nine items under "Recommended first implementation slice" are implemented:

| Item | Where |
|---|---|
| Agent rules with current paths and real commands | `AGENTS.md`. The old guide moved to [docs/history/AGENT_WORKFLOW-legacy.md](history/AGENT_WORKFLOW-legacy.md), marked superseded |
| Generated project facts | `scripts/generate-project-facts.mjs` writes `src/data/projectFacts.json` and `docs/generated/project-inventory.md`, and updates marked README blocks. `npm run facts` regenerates, `npm run catalog:check` fails when stale; dev and build regenerate |
| Short `CONTRIBUTING.md` | Quick start, task chooser, check matrix, pull-request workflow. The old guide is `docs/history/CONTRIBUTING-legacy.md` |
| Starter guides | `docs/contributing/setup.md`, `first-change.md`, `repository-tour.md` |
| Contributor lessons | Level 7: removed the missing-contract reference, replaced rebase/force-push with merge, noted that main courses need no registration, corrected lab wiring |
| Labelled Home | Top bar at every width. The clock is hidden below 640 px, and link padding is tighter, so the bar fits at 360 px |
| Help modal links | Router links; the modal closes on navigation |
| About from facts | Counts and the course list come from `projectFacts.json`; domain headings stay hand-written. Sixteen courses gained a `label` in `meta.json` |
| CI | `pr-checks.yml` runs `catalog:check`, `docs:check` (links, paths and commands in the contributor docs) and a test that fails on plain internal `href`s in help, layout and About |

Also fixed: `src/scripts/build-lesson-titles.js` could not import the 221 lessons that import `.svg` diagrams, so those lessons showed titles made from their filenames. It now stubs image imports (`scripts/lib/asset-import-hooks.mjs`) and reports any lesson it still cannot load. The PR template no longer asks contributors to register lessons in a chapter `index.js`.

Corrections to this audit:

- **Mobile navigation:** `MobileBottomNav.jsx` is not mounted anywhere, so its hidden labels never reach phones. Phones only have the top bar, which is why Home is now labelled there at every width. The guided tour still targets anchors inside the unmounted bar.
- **Manifest counts:** the title/id disagreement had two causes. One was the import failure above. The other is real duplicate content, which the generated inventory lists.

Found and not yet fixed (listed under "Problems found" in `docs/generated/project-inventory.md`):

- **Shared ids across courses:** 14 lesson ids are shared between calculus and precalculus lessons.
- **Geometry lessons without their own id:** 12 geometry lessons have no lesson id, so the first `id:` in each file is a notebook's (`ScienceNotebook`). All 12 share one progress key.
- **Duplicate slugs:** five course-and-slug pairs appear in two chapters, and two Guttag Python lessons share one route.
- **Progress migration needed:** fixing any of these changes progress keys, so it needs a migration.

Also not done: the welcome pop-up blocks every top-bar control on phones until it is dismissed.

## Original audit and design

The September 2026 audit behind this backlog, and the target design, are in [history](history/contributor-roadmap-audit-2026-09-26.md).

## Project Studio observation follow-up — 2026-10-06

The [full observation audit](audits/project-studio-full-audit-2026-10-06.md) records the source census, test evidence, confirmed assessment defects and teaching review candidates. The [review queue](audits/project-studio-review-queue.md) gives track-specific actions and every lesson to review. Documentation is complete for this pass; implementation remains open. Prioritize honest saved assessment evidence and the UDP correction, then prerequisite/independent-work support, stable progress migration, platform validation and curriculum CI. Do not equate generated signal counts or successful reference programs with developer readiness.
