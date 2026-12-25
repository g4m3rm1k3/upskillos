# Lesson Engine overhaul: correct, interactive, and the best way to learn in the app

Owner direction (2026-12-25): make all of Lesson Engine good and much more interactive, starting from the idea of a front-end craft track (centre a div → toggle → drag and drop → whole pages), with Frontend Mentor-style "rebuild this design" challenges that the app grades.

This plan builds on the correctness work already under way: [docs/audits/lesson-engine-challenges-2026-12-19.md](../audits/lesson-engine-challenges-2026-12-19.md) (does every challenge work?). That audit stays the record for correctness; this plan adds the engine features and the per-course bar.

## Where it stands (2026-12-25)

- 49 courses, 458 levels, about 667 challenges (`src/labs/lesson-engine/content/`).
- Every level has the same shape: prose and examples, then one challenge at the end, graded by hidden tests.
- Interactive pieces that exist: run an example; a step debugger (Python and JavaScript); CodeLens tracing (C++); a DOM tree panel and a CSS specificity panel for web steps; the Delta tutor; WPF projects.
- **A predict block exists but is unused.** An ```` ```output ```` fence after an example hides the output until the learner guesses (`PredictOutput.tsx`). No lesson uses it: all 1,375 outputs are ```` ```text ```` and printed straight under the code.
- Known grading problems (from the audit): CSS checks that you typed a property, not that the page looks right (81 challenges, never audited); SQL checks the query's text, not its rows; concept courses grade keywords in strings; Rust, Go, React and Vue courses contain no code in their language; Java and Kotlin run only on online compilers.

## What "good" means for one level

A level meets the bar when all of these hold. The scorecard (Phase 0) measures the ones a script can see.

1. **Correct.** Examples print what the lesson shows; starting code fails; a stored correct answer passes (the existing `__fixtures__/<course>-solutions.json` method).
2. **Taught before used.** Nothing appears before the lesson explains it; cross-references point at the right level.
3. **Active every few minutes.** No more than ~3 screens of reading without the learner doing something: predict an output, answer a quick check, move a control, fix a bug.
4. **Graded on behaviour.** A check passes when the result is right, whichever correct way the learner got there (a page that looks right, a query that returns the right rows, a function that behaves right), never on matching a keyword or a property name.
5. **Several challenges, rising.** 2–4 per level: a small one right after the idea, then a combined one at the end.
6. **Feedback that says what to change.** A failed check names the difference ("your heading is 24px lower than the design", "row 3 is missing"), not just "failed".
7. **A way out when stuck.** Hints in steps (a nudge, then the idea, then a near-answer); Delta for questions.

## Placement test (testing out)

Later levels unlock only when earlier ones are done, so an experienced learner would have to work through everything they already know. Each course page has **Find my starting point**: up to a handful of the course's own end-of-level challenges, chosen by binary search, then a starting level; the levels before it are marked *tested out* and stay open. When quick checks (1.2) exist, the test can mix them in to make it faster.

## Phase 0: the scorecard (measure before changing)

A script, `scripts/lesson-engine-scorecard.ts`, beside the challenge audit. For each course and level it counts: predict points, quick checks, interactive controls, challenges, longest stretch of prose without an activity, whether answers are stored and proven, and how its challenges are graded (behaviour, property, text, keyword). It writes `docs/generated/lesson-engine-scorecard.md`. This is the status board for the whole overhaul: a course is done when its row meets the bar.

## Phase 1: engine features (one at a time, each used in a real lesson before the next)

Each feature is a new fence type the parser understands, rendered by its own component, with tests beside it. Lessons stay plain Markdown, so the owner's web-Claude draft workflow keeps working: the prompt template gains the new fences.

| # | Feature | Fence | What the learner does | Unlocks |
|---|---|---|---|---|
| 1.1 | **Predict, switched on** | ```` ```output ```` (exists) | Guesses the output before seeing it | Every course; mostly a content change plus making the course test accept `output` everywhere |
| 1.2 | **Quick check** | ```` ```check ```` | Picks an answer or fills a blank; each wrong option explains *why* it is wrong | Concept courses (replaces keyword-graded "challenges" that are really questions) |
| 1.3 | **Page grader for web challenges** | ```` ```test page ```` | Writes HTML/CSS/JS; the grader renders it beside a reference at phone, tablet and desktop widths and compares each marked element's position, size, colour and font | Fixes the 81 CSS challenges; makes "centre this any way you like" gradable |
| 1.4 | **Rebuild-this-design challenge** | ```` ```challenge design=… ```` | Gets a design picture, its assets and a style sheet of sizes/colours; rebuilds it; sees a score and an overlay showing where it differs | The front-end craft track's capstones |
| 1.5 | **Interaction tests** | inside ```` ```test page ```` | Builds a toggle, tabs, a modal, drag and drop; the grader clicks, types, tabs through and drags, then checks the result (and that it works with the keyboard) | Components stage of the craft track; HTML & DOM; Browser APIs |
| 1.6 | **Live controls** | ```` ```playground ```` | Moves a slider or picks a value bound to a number or property in the example (flex-grow, a loop count, a learning rate) and watches the result change | Visual explanations in every course |
| 1.7 | **Hint ladder** | ```` ```hint ```` (several) | Opens hints one at a time; the lesson records how many were used | Every challenge |
| 1.8 | **SQL graded by rows** | ```` ```test sql ```` | Writes a query; it runs on a small fixed database and the rows are compared | SQL Fundamentals, Database Design |
| 1.9 | **Review queue** | none (engine) | Missed checks and predictions come back a few levels later as a short warm-up | Every course |

Order is by reach and by the craft track: 1.1 and 1.2 touch every course cheaply; 1.3–1.5 are the grader the owner asked for; 1.6–1.9 deepen everything.

### How the page grader (1.3) decides

- Both pages (the learner's and the reference) load in sandboxed frames of the same size. Elements the challenge cares about carry a `data-check="name"` attribute in the given HTML, so the grader never depends on the learner's class names.
- At each width it reads each marked element's box (`getBoundingClientRect`) and its computed colour, background, font size and weight, and compares them with a tolerance (a few pixels; colours by perceived difference).
- The score is the share of checks that pass across all widths; each failure is a sentence in plain words. An overlay draws the reference boxes over the learner's page.
- Works the same on the web and the desktop app, and headless in a test (Playwright), so the challenge audit can finally cover web challenges.
- A pixel-difference picture can be added later on the desktop (Electron `capturePage`) as a visual extra; the box comparison stays the grade, because it can say *what* is wrong.

## Phase 2: the front-end craft track (the first course to meet the bar)

One track in Lesson Engine that replaces the ten separate CSS courses as the way in, taking their best levels and the best of `src/labs/css-mastery` and the CSS Masterclass courses. Every design and asset is drawn for this app; Frontend Mentor is the model for the format, not a source of material.

1. **Foundations:** the box model, normal flow, centring (every way, and when each fits), units, colour, type.
2. **Layout:** flexbox, grid, positioning and stacking, responsive layout, container queries.
3. **Components:** button states, toggle switch, tabs, accordion, modal dialog, dropdown, form fields and validation, toast, drag and drop (list reordering, then a board). Each is HTML + CSS + JS, accessible from the start, graded by interaction tests.
4. **Design craft:** spacing scales, type scales, visual hierarchy, design tokens and themes (light/dark), motion and transitions.
5. **Page types:** landing page, pricing, article, dashboard, sign-up form, product page, settings. Each stage ends with rebuild-this-design challenges in three sizes: a card, a section, a whole page.

## Phase 3: every other course, course by course

Per course, in one pass: correctness (the existing tightening method), then the bar (predict points, quick checks replacing keyword challenges, more challenges per level, hints, live controls where a picture helps), then the scorecard row turns green. Order:

1. Courses learners start with: JavaScript, Python, HTML & DOM, TypeScript.
2. Courses with grading problems from the audit: SQL (1.8), the concept courses (1.2), Rust/Go/React/Vue (rewrite in their language or rename).
3. The rest, with C++ and C# finishing what 2026-12-19 started.

## Working method

- One feature or one course at a time; each step ends with its tests passing and a browser check of a real lesson, then a commit.
- Drafting lesson text stays the owner's web-Claude workflow (prompts generated from the drafts folder); the agent inserts, proves and reviews.
- Status lives in the scorecard and in this file's board below; no per-lesson reports in chat.

## Status board

Detailed, item-by-item progress: [docs/status/lesson-engine-overhaul-status.md](../status/lesson-engine-overhaul-status.md).

| Step | State |
|---|---|
| Plan | Written 2026-12-25 |
| 0 Scorecard | Done 2026-12-25: `npx vite-node scripts/lesson-engine-scorecard.ts` → [docs/generated/lesson-engine-scorecard.md](../generated/lesson-engine-scorecard.md). First run: 14 of 458 levels at the bar, 0 predict points, 511 challenges, 69% graded on behaviour |
| Placement test | Done 2026-12-25 (owner request): "Find my starting point" on each course page asks up to ⌈log2(n+1)⌉ of the course's own final challenges (binary search; skip counts as missed) and marks the levels before the starting point *tested out* (still open). Rules in `src/engines/lesson-engine/placement.ts` with tests; screen `PlacementTest.tsx`. Checked in the browser on CSS Selectors, dark at 1440×900 and light at 1280×760 |
| 1.1 Predict switched on | Done 2026-12-25: 366 proven outputs (scripts/lesson-engine-outputs.ts, C++/C# course test) |
| 1.2 Quick check | Engine done 2026-12-25 (```check); used in courses from Phase 3 |
| 1.3 Page grader | Not started |
| 1.4 Rebuild-this-design | Not started |
| 1.5 Interaction tests | Not started |
| 1.6 Live controls | Not started |
| 1.7 Hint ladder | Engine done 2026-12-25 (```hint); used in courses from Phase 3 |
| 1.8 SQL graded by rows | Not started |
| 1.9 Review queue | Not started |
| 2 Front-end craft track | Not started |
| 3 Other courses | C++ and C# correct (2026-12-19); none at the bar |
