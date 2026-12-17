# Linear Algebra Lab: session handoff

> **Active again (2026-10-18).** The owner un-parked the lab: it matters for their own work. They also asked to extend OpenMAT when a lesson needs it. Engine changes go in `packages/openmat/src` with a test in `packages/openmat/src/__tests__/engine.test.ts`; the app and the tests load the source directly, and `dist/` is untracked.

Start every Linear Algebra Lab session by reading this file, then the phase you are building in [linear-algebra-lab-gentle-plan.md](../plans/linear-algebra-lab-gentle-plan.md) (design rules and build order). [linear-algebra-lab.md](../guides/linear-algebra-lab.md) holds the older design notes and engine conventions. Don't re-read finished lesson files unless the new work touches them.

**Keep going between pieces of work; don't update this file after each one.** Update it (state, next step, anything learned) and the plan's build-order entry only when clearing the chat becomes cheaper than continuing, then tell the owner it is time to clear.

## Rules (from the owner)

- **Labs are supplements, not mastery.** Teach deep enough that a learner can use the subject and re-derive the rest, with the intuition its discoverers had. Avoid the word "mastery" in new text (some old wording remains; Phase 6 removes it).
- **Gentle curve.** A reader with basic algebra and no programming must be able to start. Motivation ("why do I care?") comes before every topic.
- **Hard topics get several angles.** Short is not always better.
- **Case studies by background:** general, CS, ML, mechanical/civil, electrical, physics, maths (`ROLES` in `lessons/uses.js`). Real engineering uses, not only ML.
- **Never touch git** unless the owner asks in that session. `git rm`/`git mv`/`git add` count as git writes: use plain `rm`/`mv`.
- **One heavy run at a time.** Never overlap vitest runs, builds or the browser check.
- Plain language in replies. Make technical decisions without asking.

## State of the project (2026-10-19, Phase 8)

- **Phase 8 (2026-10-19), NOT committed** (the owner pushed Phase 7 and 7d to main mid-session; everything below this bullet up to "Size" is from Phase 7 and is now pushed):
  - Two new optional tracks, in `STAGES` between Engineering and Decisions: **Circuits** (`lessons/circuits.js`, `practice/circuits.js`: Kirchhoff and G·v = I, the incidence matrix G = AᵀCA with a Derive it, capacitors and backward Euler, capstone sensor bridge with a voltage source as a known node and a power check) and **Physics** (`lessons/physics.js`, `practice/physics.js`: ray-transfer matrices with a Derive it of the lens equation, Lorentz boosts with a Derive it of velocity addition, particle in a box as eig of the second-difference matrix, capstone double well and tunnelling). Wired in `curriculum.js` and `practice/index.js`.
  - Derive it added to `laml-gram-schmidt` (find c so a₂ − c·q₁ ⊥ q₁; `spaces.js`) and `laml-markov-state-vectors` (gap to steady state shrinks by λ₂ = 0.7 a night, the power-iteration ratio; `eigen.js`).
  - Size now 84 lessons in 16 modules. Checks: full suite 801 passed; browser (light) transient and bridge demos, (dark) optics and double-well demos, no page errors. `npm run build` passed at the start of this session (before Phase 8).
  - Engine facts learned: `eig` returns eigenvalues smallest first (even when the diagonal is not ordered); two-output `[s, idx] = sort(d)` prints nothing (avoid); `cosh`, `sinh`, `tanh`, `diag(row)`, `1./R` work. Physics double-well expected values came from an independent Jacobi solver (scratchpad `phys.mjs`), matching the engine.
  - To print engine output in a probe, write a temporary `*.test.js` in the lab folder that `writeFileSync`s `executeScript(...).output` to the scratchpad (console output is hidden), then delete it.
- **Committed:** Phases 1–6d (the tree was clean at the start of the Phase 7 session).
- **Done but NOT committed:** Phases 7a, 7b and 7c. Files in `src/labs/linear-algebra-lab/`:
  - New: `lessons/graphics.js`, `lessons/engineering.js`, `practice/graphics.js`, `practice/engineering.js`.
  - Modified: `curriculum.js`, `curriculum.test.js`, `practice/index.js`, `lessons/core.js`, `lessons/applications.js`, `lessons/stage2.js`, `lessons/uses.js`.
  - Docs: `docs/plans/linear-algebra-lab-gentle-plan.md` and this file.
  - Any untracked `docs/plans/notebook-drafts/*` files belong to another session. Don't stage them.
- **Size:** 76 lessons in 14 modules: three stages of core modules, then four optional tracks (`STAGES` in `curriculum.js`).
- **Optional tracks:** the last entry of `STAGES` is "Optional tracks" (`TRACK_STAGE`): "Machine learning" (6 lessons), "Graphics and 3D" (4), "Engineering" (4) and "Decisions" (5). Each lesson there gets `track: <module>`; the sidebar says "any order" and the lesson header shows "Optional track". A test keeps "mastery" out of the lessons. **Decisions must stay last**: the schema test requires the very last lesson to be a Capstone.
- **New tracks (7c):** `lessons/graphics.js` (homogeneous coordinates, turning about a point and a robot arm, a look-at camera, perspective with a wireframe cube) and `lessons/engineering.js` (springs in a row, direct stiffness assembly, finite elements for a heated rod, reactions and a design check). These files carry `why`, `notation`, `quiz`, `uses` and `angles` inline instead of in `enrich.js` and `uses.js`. Each lesson has 6 practice families in `practice/graphics.js` and `practice/engineering.js`.
- **Clean-ups (6d):** a single `*` in prose always shows as multiplication (`stars.js`; italics are `_word_`); no practice family can be passed with a hard-coded answer (`GUESSABLE` is empty); `derive` (Derive it) steppers in projection, least squares and eigenvalues.
- **Gentle style (7a):** every lesson in the lab now has a `why` story, at least 4 case studies and extra angles. The 11 track lessons got theirs in 7a: `why` in the lesson objects, `USES` and `ANGLES` entries at the end of `lessons/uses.js`. The gentle-curve test now checks all lessons, not a list of modules.
- **More Derive it (7b):** nine lessons now have one. New in 7b: determinant as an area (box minus corners) and the 2 × 2 inverse (`stage2.js`), the ridge equations (`core.js`), the stable log loss, backpropagation's δxᵀ and the policy-value system (`applications.js`), and the pinhole divide (perspective capstone).
- **Tests:** the gentle-curve test requires a `why` story and at least 4 case studies on every lesson, and (since 7c) no background twice in one lesson's case studies: the page keys them by `who`, and a repeat caused a React duplicate-key warning.
- **Last checks (2026-10-18, end of 7c):**
  - `npm run build`: passes (2 m 25 s), run at the start of the session on the committed Phase 6 code. Not re-run after 7a–7c.
  - `npx vitest run src/labs/linear-algebra-lab packages/openmat`: 733 passed (before the final duplicate-key fix, which only removed one case study and added one check; the curriculum test, 160 passed, was re-run after it).
  - `npm run catalog:check`: current (lab lessons are not in the site inventory).
  - Browser checks: three Derive it cards (light); the perspective cube and camera demos (dark); the Engineering capstone and heated-rod demos (light). No page errors except the duplicate-key warning, now fixed and guarded by a test.

## Next (the owner picks)

Phase 7 is done, engine fixes included (7d, 2026-10-19, NOT committed). 7d changed `packages/openmat/src/stats.ts` (reshape), `transpiler.ts` (nested indexing), `engine.ts` (row stacking, bare names, one-line statements) and added a describe block at the end of `packages/openmat/src/__tests__/engine.test.ts`. Checks after 7d: engine tests 76 passed; every OpenMAT-using suite (this lab, ML lab kit and lesson flow, spreadsheet translator, Math OS, engines) 1065 passed; `npm run typecheck` clean; `node scripts/check_notebook_series.mjs` on the 7 math lessons with OpenMAT cells: 7/7.

Phase 8 (Circuits and Physics tracks, two more Derive it) is done; see the state above. The owner has three unfinished labs (this one, Dynamic Programming, Data Science) and wants each session to make as much progress as possible, so this lab can be considered complete enough to switch to the others. Possible next steps here, if the owner wants more:

1. Run `npm run build` before committing Phase 8.
2. More tracks (for example Statistics, or Signals with real-only DFT as a matrix), or Derive it on more track lessons.
3. The one stacking case left: `[r; u; f]` of flat vectors only. OpenMAT stores rows and columns as the same flat vector, so it cannot tell two rows from two columns. Fixing it means tracking orientation through the whole engine.

## How the lab is built

- **A lesson** is an object in a `lessons/*.js` file. The schema and its checks are in `curriculum.test.js`.
  - **New lessons:** go in a base list passed to `assemble()` in `curriculum.js`, or in an `additions` list with `after: '<id>'`.
  - **Order:** lessons are sorted by module in `STAGES` order. A lesson whose module is in no stage throws an error.
  - **Extra fields for older lessons:** `ENRICH` in `lessons/enrich.js` adds notation, quiz and proof. `USES` and `ANGLES` in `lessons/uses.js` add case studies and extra angles. All three are merged by id.
- **Ids never change**: they are progress keys. A rewrite keeps the id.
- **Derive it:** `derive: { claim, given, steps: [{ ask, options, answer, why }], conclusion }` on a lesson, the same shape as `proof`. It shows in the Learn tab after the reading. At least 3 steps; the schema test checks it like a proof.
- **Stars in prose:** a single `*` is always shown as multiplication. Write italics as `_word_`.
- **Demos:** `demo.draw` holds the plotting code. It runs after `demo.code` and is shown collapsed. Every demo must plot, with a title.
- **Challenges:** the test runs the reference solution, which must pass, and the starter, which must fail, and also checks every `cases` variant.
- **Practice families:** in `practice/*.js` and merged in `practice/index.js`. Each lesson needs at least 6 families. Each family must:
  - pass with its reference solution on 6 seeds;
  - fail with its starter;
  - fail with an answer hard-coded from one draw (unless listed in `GUESSABLE`);
  - name every output in its prompt.

  Expected answers come from running the reference solution, so generators only produce inputs. `practice/eigen.js` is the newest example.
- **Engine quirks (OpenMAT) to avoid in lesson code:**
  - Name a right-hand side before solving: write `b = [12; 0]; x = G \ b`, not an inline vector.
  - Write `[A b]` with a space, not a comma.
  - `[cos(t); sin(t)]` of row vectors gives a 1 × N row. Fill matrix rows by index instead.
  - `u*u'` of flat vectors gives a dot product. Use `reshape` for outer products.
  - Don't put a transpose quote and a string on the same line. Use `transpose(V)`.
  - Avoid complex numbers.
  - Fixed in the engine on 2026-10-18: `bar(x, y)` now draws y; `find(x, n)` returns the first n matches; `norm(A, 'fro')`, `norm(A, 1)` and `norm(A, Inf)` work for matrices. Older lessons still use the workarounds, which are fine.
  - Also fixed on 2026-10-18: the "MATLAB table/file I/O" and other compatibility warnings no longer fire on words inside strings or comments, such as `disp('a table')`.
  - Fixed in Phase 6b: backslash after an indexed matrix (`D(1:2,:)\r(1:2)`); `[Q, R] = qr(X, 0)` now returns the thin factors; `norm(A)` works for non-square matrices; `rank` and `cond` use accurate singular values (one-sided Jacobi), so a badly conditioned matrix no longer reports `cond` = 1 and a singular one reports `Inf`. The `svd` factors themselves are unchanged.
  - Mixed `*` and `\` on one line, such as `2*inv(M)\b`, are not grouped as MATLAB groups them. Use brackets or separate lines.
  - Fixed in 7d: `reshape` now reads and fills column by column as in MATLAB (`reshape([1 2 3 4], 2, 2)` is `[1 3; 2 4]`), accepts `[]` for one size, and errors when the sizes do not match the element count.
  - Column slices such as `A(:,1:1)` and `reshape(v, 3, 1)` stored in a variable become flat vectors. An outer product works inline (`reshape(u, m, 1)*reshape(v, 1, n)`) or through the SVD form `U(:,1:k)*S(1:k,1:k)*transpose(V(:,1:k))`, which also works for k = 1.
  - Don't name a variable after a built-in function (for example `floor`).
  - Still true: `[r; u; f]` of flat vectors joins them end to end; fill rows by index (`C = zeros(3,3); C(1,:) = r;`).
  - Fixed in 7d: a flat row under a matrix of the same width stacks (`[P; ones(1, n)]`); nested indexing works (`u(springs(s,2))`, `u(abs(k))`, `u((k+1))`, `u(idx(end))`); a bare variable name prints under its own name and leaves `ans` alone; `i = 1; j = 3;` on one line prints nothing.
  - Challenge checks: a row built with brackets, such as `[a b c]`, is a 1 × N matrix and needs `expected: [[…]]`; a slice (`W(1,:)`), a backslash result or `zeros(1, n)` filled by index compares as a flat list.
  - A quick probe with `node` and `src/engines/openmat/openmatEngine.js` loads the untracked `packages/openmat/dist`, which may be older than the source the tests use. Treat probe results as a hint and the tests as the answer.
- **Maths in text** is KaTeX between `$…$`. Inside JS single-quoted strings, backslashes must be doubled (`'$\\lambda$'`), or use the `t` = `String.raw` template. A test renders every snippet.

## Verification

- Single test files are about 5–15 s: `npx vitest run src/labs/linear-algebra-lab/curriculum.test.js` (likewise `explore.test.jsx`, `index.test.jsx`). New practice families: `npx vitest run src/labs/linear-algebra-lab/practice.test.js -t "<lesson id fragment>"`.
- Full suite, about 85 s: `npx vitest run src/labs/linear-algebra-lab packages/openmat`. Run it from the repo root: from the lab folder the vite config fails to load.
- **Browser check:**
  1. Start `npx vite --port 5199 --strictPort` in the background.
  2. Run `node <scratchpad>/lab.mjs <outdir> <width> <dark 0|1> '<steps json>'` with `PW_EXE` set to `chromium_headless_shell-1248/*/chrome-headless-shell.exe` under `~/AppData/Local/ms-playwright`. A step looks like `{"module":"Tensors","lesson":"Stress","tab":"explore|learn|practice","run":true,"click":"<button>","shot":"name","selector":".css"}`.
     - Give `module` only when the module isn't already open: clicking it again closes it.
     - At phone width the sidebar is hidden, so the script can't reach a lesson there.
  3. Stop the server afterwards. TaskStop leaves the node process listening, so also kill the process on port 5199.
  4. The code editor fills in its lines a moment after a tab opens, so a screenshot taken straight away can show only line 1. The copy of the script in the 2026-10-18 Phase 6b scratchpad has a `"text": "<selector>"` step that waits and then prints the element's text. Use `.la-editor .view-lines` to read the editor.
  5. The script lives in the old session's scratchpad. If it is gone, rewrite it: Playwright opens `#/lab/linear-algebra-lab`, maximises, clicks the sidebar lesson buttons (`.la-module li button`) and the tabs, and takes the screenshots.
- **Shell gotcha:** Bash heredocs here halve backslashes. Write edit scripts to the scratchpad with the Write tool and run the file, or use Edit.
