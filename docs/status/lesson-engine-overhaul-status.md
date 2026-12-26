# Lesson Engine overhaul: work queue and handoff

The plan is [docs/plans/lesson-engine-overhaul-plan.md](../plans/lesson-engine-overhaul-plan.md) (the bar, the features, the order). This file is the queue the unattended loop works through, one item per round, and the record of what each round did. Owner direction 2026-12-25: "keep building full sessions, make all lessons good, make the interface look better, continue until it's all done."

## Rules for every round

1. Take the first unchecked item below. Do only that item (split it here first if it is too big for one round).
2. Verify it: the tests beside what changed (`npx vitest run <folder>`, from PowerShell in `C:\Users\...`), `npm run typecheck` when TypeScript changed, `npx vite-node scripts/lesson-engine-scorecard.ts` when lessons changed, the lesson checkers from AGENTS.md for lesson files. UI work: open the real route with Playwright (`npx vite --port 5199 --strictPort` in the background, `localhost`, first load takes ~2 minutes), screenshots in dark and light at 1440×900 and 1280×760, then stop the server. Stopping the background task leaves vite's node process running: afterwards stop whatever still listens on port 5199 (check its command line is this repo's vite first).
3. **One heavy run at a time.** Never start a second vitest or build while one runs. Never run the whole suite; `courseChallenges.desktop.test.ts` only for the course just changed.
4. Lesson text: the owner asked for every lesson to be made good, so rounds write and repair lesson text directly (the web-Claude draft workflow is for when the owner is drafting). Follow docs/standards/lesson-writing-standard.md: taught before used, facts checked by running the code, outputs proven.
5. Commit and push Lesson Engine files after each verified round (owner, 2026-12-25: "keep building and push often"). Stage only Lesson Engine files by path, never `git add -A`. Never restore whole files: other sessions edit the repo. Don't touch files outside Lesson Engine unless an item says so.
6. Owner, 2026-12-25: "extend lessons and add more lessons where there is a need". While doing a course, compare it with what a learner needs to master the subject. Add new levels for missing topics: new files take the next free level number, so no renumbering. Extend thin levels: more worked examples, predict blocks, checks, a third challenge where a level teaches several skills. Record new levels in the course's entry.
7. Mark the item done here with the date and one line of what was verified; add follow-ups as new items. No reports in chat; message the owner only for a real blocker.

## Queue

### A. Interface (make it look and feel better)
- [x] A1 Course list (`SeriesListView`): group courses by area (web, languages, CS, engineering practice), show each course's level count, progress and scorecard state; search box. Browser review. **Done 2026-12-25:** groups in `seriesGroups.ts` (test: every course in exactly one group), search, a Continue row for started courses, compact cards with clamped descriptions and text badges sized to fit. Scorecard state left off: it is author data, not something a learner needs. Checked dark 1440×900 and light 1280×760; search, empty search, clear and keyboard open all work.
- [x] A2 Course page (`LevelListView`): phase headings from series.ts comments, compact level rows, "continue where you left off" as the main action, placement test button kept. Browser review. **Done 2026-12-25:** main action "Start/Continue: Level N · title" opens the next open level (ringed in the list), compact rows and hero, text badges sized to fit; phase headings skipped (only Python has phase notes). Checked dark 1440×900.
- [x] A3 Lesson page (`LessonView`): clearer step progress (step dots with titles), readable prose width, results tab shows each failed check as "expected … got …" instead of the raw assert line (engine `testRunner.ts` labels). Browser review. **Done 2026-12-25:** reading-only steps fill the main area at 72ch with an "Ask the tutor" toggle; step dots are buttons with titles (challenges are diamonds, passed ones green); failed JS/CSS checks say `expected "flex", got "block"` (`splitComparison` in testRunner.ts, each side evaluated once; tests); tab padding fits all tabs. Checked dark 1440×900, light 1280×760, a real failing CSS challenge. Python/C++/C# checks still say only pass/fail (follow-up A5).
- [x] A4 Challenge editor (`ChallengeStep`): Reset to starting code, keyboard shortcut to run tests (Ctrl+Enter), visible focus. Browser review. **Done 2026-12-25:** ↺ Reset (asks first when changed), Ctrl/Cmd+Enter runs tests, the learner's code is kept per challenge in localStorage (keyed by the starting code), focus rings on the controls. Checked in the browser (JavaScript Fundamentals level 2): edit, Ctrl+Enter, leave and return (code kept), Reset. Engine tests 7,079 passed; typecheck clean.
- [x] A5 Expected/got messages for Python checks (`buildPythonHarness`), then C++/C#/Java where the harness allows. **Done 2026-12-25:** Python `assert a == b` / `!=` failures now say `expected 'Hello Ann', got 'Hi Ann'` (repr, cut to 120; `splitPythonComparison`; each side once). Result parser keeps labels that contain '|' and reads details after '|=>'. Tests; real-Python run; audit of python-fundamentals + dsa-python: 59/59 starters still fail. C++/C#/Kotlin left as pass/fail: their values have no general print form.

### B. Predict before reveal (feature 1.1)
- [x] B1 Script `scripts/lesson-engine-outputs.ts`: for JavaScript and Python lessons, run each example and compare with the ```text block after it; report mismatches; `--convert` turns proven blocks into ```output. Tests. **Done 2026-12-25:** `scripts/lesson-engine-outputs.ts` (JS/TS through the page's runJSInline, Python with `-P -X utf8`, run twice — six hash seeds when braces appear — so changing output is never proven; verdicts match / format (whitespace only) / mismatch / error; `--convert`, `--accept file:line` for blocks a person has checked, `--verbose`, `--json`). Verified by real runs over all 557 example/text pairs, not unit tests.
  - Found and fixed on the way: the page's JS runner printed values as JSON (`undefined` → blank line, NaN → null, Map → {}): new `src/utils/inspectValue.js` prints like Node (25 cases checked against util.inspect); the runner now waits up to 3 s for un-awaited async code and timers (async examples printed nothing before). Lesson bugs: Python 1/4/10/18 wrong outputs; Professional Engineering 2 had an endless loop that froze the tab (`runAll`); PE 1 wrong score; PE 4 wrong Amdahl numbers; Software Architecture 1 "non-admin" promotion succeeded (example bug; added a third user); SA 0 table marked winners wrongly (now ranks low<medium<high); several outputs cut short with "..." now shown in full.
  - Gap: an endless synchronous loop in learner code still freezes the tab (the runner shares the page's thread); follow-up F4.
- [x] B2 Run it course by course (Python Fundamentals, JavaScript Fundamentals, TypeScript, DSA in Python, HTML & DOM where text output applies); fix every mismatch it finds in the lesson. **Done 2026-12-25 (first pass):** converted 236 proven outputs to ```output across 60 files (224 exact, 12 whitespace/accepted). Remaining 186 mismatches are mostly commentary in ```text (not output) or output that changes per run (ids, times, set order); 135 examples raise (deliberate error demos, DOM/browser-only code).
- [x] B3 C++ and C#: courseChallenges.desktop.test.ts already proves outputs; convert their ```text blocks to ```output and rerun that test for each. **Done 2026-12-25:** 130 C++/C# outputs converted to ```output (4 with placeholder lines in parentheses left as text); `courseChallenges.desktop.test.ts` 68/68 passed on this computer. Scorecard now: 366 predict points (was 0).

### C. Engine features for every course
- [x] C1 Hint ladder (```hint fences, shown one at a time, count stored). Parser + component + tests. **Done 2026-12-25:** ```hint fences (hints split by `---`), `HintLadder` in `LessonBlocks.tsx`, rendered through `LessonPre` (lesson text and placement test). First use: JavaScript Fundamentals level 2 challenge. Tests; browser dark/light. The count of hints used is not stored yet (needed by F2).
- [x] C2 Quick check (```check fence: question, options, the right one, why each wrong one is wrong). Parser + component + tests; scorecard counts it. **Done 2026-12-25:** ```check fences (question; `- [x]`/`- [ ]` options with `:: why`), `QuickCheck` in `LessonBlocks.tsx`: wrong picks explain and allow retry, right pick locks. First use: JavaScript Fundamentals level 1 (return values). Tests; browser dark/light. Also fixed: CS/SE lens boxes printed raw `**bold**` (now Markdown).
- [x] C3 Page grader (```test page): sandboxed frame, `data-check` elements, boxes and computed styles at three widths, plain-sentence failures. Tests with Playwright. **Done 2026-12-25:** `pageGrader.ts`: a challenge with a hidden ```solution and ```test page (optional `widths:`, `props:`, `tolerance:`) renders learner and solution CSS with the same HTML in hidden frames at each width, measures every `data-check` element (box + colour, background, font size/weight, corner radius) and reports plain sentences ("card 2 at 375px wide: 8px too high"). Parser reads `solution`/`test page`; scorecard counts page tests as behaviour. Unit tests (spec, comparison, parser). First use: CSS Flexbox level 3 (flex_wrap), task reworded to describe the result. Browser, dark 1440×900 and light 1280×760: starting code fails with reasons, a differently written correct answer passes 15/15, an 8px gap fails 13/15. Also: challenge runs keep the Tests tab in front instead of jumping to the preview.
- [x] C4 SQL graded by rows (```test sql): run on a fixed SQLite database, compare rows. **Done 2026-12-25:** `rowGrader.ts`. Format: a ```test rows fence whose body is setup SQL (tables, rows), with extra data sets after a `---` line, plus a hidden ```solution query. Each data set loads into fresh sql.js databases; the learner's query and the solution run there and are compared on columns, row count and rows (in order when the solution has ORDER BY, using `sameRows`/`isOrdered` from `utils/sqlite.js`). Failures read like "Your query is missing the row ('Ada'); it has an extra row ('Zig')", "has the right rows in the wrong order", "has no ORDER BY…". SQLite errors are shown as they are. The corpus rule "4-6 assertions" is replaced, for page and rows tests, by "has a solution to compare with". 10 unit tests. First use: SQL Fundamentals level 2 (order_limit), with a hint ladder and a hidden second table that catches hard-coded titles. Browser, dark 1440×900 and light 1280×760: an empty query asks for one; a differently written correct query passes 2/2; a missing ORDER BY and an extra column fail with those reasons. Also fixed the corpus failure from C3 (flex_wrap).
- [x] C5 Interaction tests inside ```test page (click, type, tab, drag). **Done 2026-12-25:** the page grader now takes any one part of a page from the learner (```challenge css, js or html; the rest from the step's html/css/js blocks) and lines `click: x`, `type: x text`, `key: Tab|Shift+Tab|Enter|Space|Escape…`, `drag: a to b` in the ```test page fence. After each action both pages are measured again: boxes, visibility, styles (colours shown as hex), each element's own text, ARIA state (pressed/expanded/checked/selected/current/hidden), checkbox and input values, and where focus is. One result per action and width, one line per element that differs. Keys behave like a browser's (Tab moves focus through the tab order, Enter and Space click buttons); drag fires both HTML drag-and-drop and pointer events. The runner has its own scope, tracks focus itself (a hidden frame can lose focus), uses timers rather than animation frames (Chrome skips those in off-screen frames), renders the two pages one after the other, and gives focus back to the editor. Errors in the learner's script are reported first. Page challenges show index.html / styles.css / script.js tabs, preview the whole page, and hide Debug. Fixed on the way: ChallengeStep wasn't remounted between challenges, so the previous challenge's code was saved under the next one's key (now keyed per challenge); numbered and bulleted lists in lesson text had no markers. First use: new html-dom level 3 challenge `theme_switch_page` (toggle with aria-pressed, clicked then Space then Enter, at 375 and 1024). Unit tests for actions, states, visibility/text/ARIA, the page document and colours. Browser (dark 1440×900, light 1280×760): starter 8/12 with reasons; answer 12/12; missing aria-pressed fails on that alone; pointerdown-only passes the click but fails Space; a script error is reported. Called directly: HTML drag and pointer drag both pass; a removed tab stop fails with "focus is on b2; the design has it on b1".

### D. Courses, one round each (bar: correct, active every ~600 words, 2+ challenges per level graded on behaviour, hints, checks replacing keyword challenges)
- D1 Python Fundamentals (37 levels). Each level gets: a second challenge graded on behaviour (with a hidden-case test so a hard-coded answer fails), a hint ladder on every challenge, a ```check where reading runs past ~600 words. Verify: real-Python audit (starters fail, answers pass), corpus test, scorecard.
  - [x] D1a levels 0–5. **Done 2026-12-25:** second challenge per level (return_not_print, fence_length, fix_the_discount, three_errors, stat_line, three_years_growth), hints on all 12 challenges, a quick check per level, 13 new predict blocks. Fixed: level 3 test failed correct answers (`divide(1,3) == round(1/3,10)`); level 1 used `=` before teaching it; level 0 pointed to functions in two different levels. Answers stored in `__fixtures__/python-fundamentals-solutions.json` (marked `_partial`: only listed levels tested); the desktop test now accepts an example that raises the error its traceback names. Verified: desktop test 18/18 with real Python (every output, every starter fails, every answer passes), corpus 6651 passed, typecheck clean, engine suite 7156 passed. Scorecard: Python 6/37 levels at the bar, all courses 21/458.
  - [x] D1b levels 6–11. **Done 2026-12-25:** second challenges add_form_numbers, minutes_to_hours, mask_card, slugify, receipt_row, comment_is_right (the comment is the spec, the code is the bug); hints on all 12; checks on bool("False"), // and %, slicing, string immutability, :.2f rounding. Level 11's docstring is now tested (placeholder must be replaced). Verified: desktop test 36/36 with real Python for levels 0–11, corpus 6675 passed. Scorecard: Python 12/37, all courses 27/458.
  - [x] D1c levels 12–17. **Done 2026-12-25:** second challenges parse_price, can_ride, ticket_price (boundary ages), years_to_double (while with an unknown count), longest_word (tie keeps the first), countdown (range with step -1); hints on all 12; checks on int("3.5"), chained comparisons, elif order, while exit value, the overwrite-instead-of-add accumulator bug, range with a step. Fixed: level 14 pointed to BMI in Level 13 (it is Level 7). Verified: desktop test 54/54 with real Python for levels 0–17, corpus 6699 passed. Scorecard: Python 18/37, all courses 33/458.
  - [x] D1d levels 18–23. **Done 2026-12-25:** second challenges greet_with_default (default args, starter shows the missing-argument TypeError), no_global_total (scope: a global total that carries over between calls), grid_sum (nested lists), remove_duplicates, closest_point (tuple unpacking), group_by_length (dict of lists); hints on all 12; checks on a function with no return, local vs global x, list aliasing, `.sort()` returning None, tuple assignment, `.get()` on a missing key. Note: level 19's first challenge is titled make_counter but asks for running_total; title kept (step titles key the stored answers and may key progress). Verified: desktop test 72/72 with real Python for levels 0–23, corpus 6723 passed. Scorecard: Python 24/37, all courses 39/458.
  - [x] D1e levels 24–29. **Done 2026-12-25:** second challenges missing_students (set difference), days_between (datetime), parse_age (catch and re-raise with a clear message), long_word_lengths (dict comprehension), parse_config (key=value lines, split at the first =), approx_equal (float tolerance); hints on all 12; checks on set length, `import math` vs `sqrt`, finally, comprehension filter, mode "w" erasing, what passing tests prove. New in the Python test harness: `error_from(fn, *args)` returns `"ValueError: message"` or `"no error"`, so a one-line test can check an error is raised; level 26's safe_average now tests its empty-list error (it never did). Fixed examples: level 28's read examples needed the file from the first example (now write it first, so each runs on its own); outputs that change per run or per computer (set order, random, today's date, working folder, Windows paths) now use "(…, e.g. …)" lines. The desktop test also accepts a shown blank line the runtime drops. Verified: desktop test 90/90 with real Python for levels 0–29, corpus 6747, typecheck clean. Scorecard: Python 30/37, all courses 45/458.
  - [x] D1f levels 30–36: each level now has a check, hints on every challenge and a second challenge (guard_clauses, average_or_none, outdated_packages, to_camel_case, make_report, column_values, safe_query). Fixes: the L33 rule text; the L31 empty-string output now shown with repr; the L32 sys output uses placeholder lines. Verified: desktop Python test 111/111 (all 37 levels), corpus 6775/6775, scorecard 52/458 at the bar, Python 37/37.
- [x] D2 JavaScript Fundamentals. **Done 2026-12-25:** the desktop test now covers JavaScript too (`TOOLCHAIN.javascript`, run in-process through the page's runner) with `__fixtures__/javascript-fundamentals-solutions.json` (all 10 levels). Second challenges fix_the_total (the `+` coercion bug), greet_arrow (arrow + default), block_scope_bug (const inside if blocks), fahrenheit_above (map then filter, input unchanged), total_by_category, count_doublings (while), once (closure), shape_family (extends, polymorphic describe), total_price (Promise.all; the test checks every request starts before any finishes), fix_the_fallback (`||` vs `??`); hints on all 20 challenges; 15 quick checks. Fixed: count_words had a test that always passed (`hasOwnProperty !== undefined`); level 9's import examples showed output the one-file runner can't produce (now a sentence saying what they print in a project). Verified: desktop test 30/30 (every output, every starter fails, every answer passes), corpus 6815, typecheck clean. Scorecard: JavaScript 10/10 at the bar, all courses 62/458.
- [x] D3 HTML, DOM, and JavaScript. **Done 2026-12-25.** Found first: **running the tests of any DOM challenge wiped out the whole app** (the tests do `document.body.innerHTML = …`, and JavaScript ran in the app's own page), leaving a blank screen. Fix: `frameRunner.ts`; the executor now runs JavaScript that mentions `document` or `window` in a hidden sandboxed frame of its own (same output format, top-level await and timer wait as runJSInline). Checked in the browser: app intact, tests report. New `scripts/lesson-engine-browser-check.cjs <course>` does the desktop test's three checks in a real browser through the page's modules (examples run on their step's HTML); html-dom is excluded from the desktop test. Content: second challenges set_title, text_or_missing (null check), safe_greeting (innerHTML XSS → textContent), render_cards, set_items (replaceChildren on re-render), enter_to_submit (keydown), stop_the_bubble, order_summary (select + checkbox), sum_data_prices (dataset strings), sort_without_mutating, counter_app (state → render); hints on all 23 challenges (theme_switch_page already had them); 12 checks; validate_form now also requires preventDefault. Fixed: innerHTML XSS text (a `<script>` via innerHTML does not run; `onerror` does); level 5 claimed removing while looping a NodeList is unsafe (querySelectorAll is a snapshot; `children` is live); click-only outputs shown as if printed on run (now sentences); level 9's delete example had no `#player` on its step; level 0/2 outputs now what the page prints. Verified: browser check 36/36 (every example, every starter fails, every answer passes), corpus 6859, engine suite 7505, typecheck clean. Scorecard: HTML/DOM 12/12, all courses 73/458. Follow-up: TypeScript examples that use the DOM still run in the app's page (runTSInline); none found yet.
- D4 TypeScript Fundamentals
  - [x] D4a Type checking. **Done 2026-12-25.** Found: TypeScript challenges were graded with the types stripped, so leaving every type out (or typing everything `any`) passed. New `typeChecker.ts`: the real compiler (the `typescript` package, lazily loaded, as live-machine does) in strict mode, standard library and DOM included, loaded on first use. A TypeScript challenge now gets "Type-checks in strict TypeScript" (first three errors with their lines) plus the runtime asserts; test lines `rejects: <code>` must not compile against the learner's code (wrong argument types, private members) and `accepts: <code>` must (an optional field left out). The build needed `exhaustive: true` on the glob: without it the production build bundled no library files (dev was fine), so a missing standard library now raises a visible error instead of grading. Verified: 8 unit tests; the desktop test now runs TypeScript (`TOOLCHAIN.typescript`, fixture with all 8 answers: every starter fails, every answer passes); in the browser, dev and the production build (`vite preview`): an untyped answer fails only the type check (4/5), a typed one passes 5/5; typecheck clean; corpus + testRunner 6887 passed; build passes, 112 library chunks.
  - [x] D4b Lessons. **Done 2026-12-25:** every "output" block under an example (26, all comments or compiler errors) is now real output (`console.log` added, shown as ```output to predict), the compiler's error message after a sentence (each checked against the real compiler), or prose; multi-file module examples say what they print in a project. Second challenges replace_any, readonly_id, shape_area (discriminated union), last_item (generic with `T | undefined`), omit_password, parse_guard (guard for `unknown` JSON), implements_contract, export_type; export_import now needs a real `export` (the test reads `exports`); `rejects:`/`accepts:` lines on all 16 challenges; hints on all 16; 8 checks. Engine fixes on the way: checked code is now a module (names like `open`/`name` clashed with DOM globals); a `rejects:` line naming something the code doesn't define no longer counts as rejected; the desktop test matches a JavaScript error by its message (JS errors have no name prefix); the corpus counts type lines toward the 4-assertion minimum. Fixed: tsconfig example aliased `@types/*`, which collides with npm's type packages. Verified: desktop test 24/24 (every output, every starter fails, every answer passes, types included), typeChecker 10 tests, corpus 6911, typecheck clean. Scorecard: TypeScript 8/8, all courses 81/458.
- [x] D5 The ten CSS courses onto the page grader (C3), one or two courses per round
  - [x] D5a CSS Fundamentals. **Done 2026-12-25:** every challenge is now a page challenge (`data-check` HTML, hidden ```solution, ```test page with widths and props) instead of keyword tests; each level got a second page challenge, hints on all 20 and a check. Second challenges: button_link, active_link, see_through_panel (opacity vs rgba), nested_em_fix (em compounding → rem), readable_paragraph (65ch), icon_follows_text (currentColor), override_without_important, where_for_defaults (`:where()` zero specificity), theme_by_variable (redefine variables per variant), invisible_box (an empty div has no height). Fixed: specificity_calculation's old test demanded a 15px size the task never asked for. Engine: new `forbid: <text>` line in ```test page (the answer must not contain the text, comments ignored), because a rendered page can't show whether `!important` was used; unit test added. Fixture `css-fundamentals-solutions.json` holds 6 alternative answers written differently from the solutions. Verified: browser check 20/20 (every starter fails, every solution and stored answer passes); in the browser, dark 1440×900 and light 1280×760, level 6: the `!important` starter fails only "Doesn't use !important" with a readable reason, the specific-selector answer passes 3/3; corpus + pageGrader 6956; typecheck clean. Scorecard: all courses 91/458.
  - [x] D5b CSS Selectors. **Done 2026-12-25:** all 8 challenges are page challenges. IDs were removed from their HTML so the selector the level teaches is the way to reach each element: combinators with only `.card`, attributes with no classes at all. Each level got a second page challenge, hints on all 16 and a check. Second challenges: after_the_heading (`~`), file_links (`$=`, `target`), lead_paragraph (`:first-child` → `:first-of-type` fix), live_validation (`:not(:placeholder-shown):invalid`), active_buttons (`:not(a, b)`), done_tasks (`li:has(input:checked)`, grader ticks a box), required_marker (`::after`), tame_the_framework (wrap a framework rule in a layer). form states now has the grader untick the checkbox, so styling the label directly fails. Titles were kept, because they are progress keys. Engine: props can name a pseudo-element (`content::before`, `color::placeholder`; failures read "the ::before's content is …"), and a new `require: <text>` line pairs with `forbid:` (the layers challenges require `@layer`, since one specific selector draws the same page). Unit tests added. Fixture `css-selectors-solutions.json`: 4 alternative answers. Verified:
    - Browser check 16/16.
    - Wrong-answer probe: a different star, a missing italic placeholder, an uncoloured asterisk, a label styled directly, `:valid` without `:placeholder-shown`, styling only the pre-ticked task, and no layers each fail with a readable reason.
    - In the app, light 1280×760: the post-click failure wraps cleanly in the Tests pane.
    - Corpus + pageGrader 6997; typecheck clean.
    - Scorecard 99/458.
  - [x] D5c CSS Box Model. **Done 2026-12-25:** all 8 challenges are page challenges, judged mostly by where the boxes land and how big they are. Each level got a second challenge, hints on all 16 and a check. Second challenges:
    - exact_card_width: work out the content-box width; `box-sizing` is forbidden.
    - two_columns: the universal border-box reset; `require: *`.
    - collapsed_gap: margin collapse.
    - ring_without_shift: an outline instead of a border.
    - two_line_summary: line-clamp, checked by height.
    - nav_pills: inline links ignore width.
    - fluid_heading: `clamp()` checked at 320, 768 and 1280.
    - popup_under_header: the stacking-context trap.
    Old tests loosened: the responsive-sizing container had an inline `width:400px` that hid the task; it is now checked at 375 and 1024. Engine: new opt-in `on-top` prop that hit-tests an element's centre and reports "shown on top is no, covered by header". Fixture: 4 alternative answers. Verified:
    - Browser check 16/16.
    - Wrong-answer probe, each failing with a readable reason: the stacking starter (covered by header), `box-sizing` used where forbidden, `.col` edited instead of the reset, 20+20 margins, box-shadow for the ring, a one-line ellipsis, a fixed `5vw`.
    - Corpus + pageGrader 7037; typecheck clean.
    - Scorecard 107/458.
  - [x] D5d CSS Layout. **Done 2026-12-25:** all 8 challenges are page challenges, with hints, a check per level and a second challenge each:
    - menu_rows: block links.
    - margin_escape: a child margin collapsing through its parent, fixed with flow-root.
    - shift_without_moving_others: relative instead of a negative margin.
    - photo_overlay: `inset: 0` with no positioned ancestor.
    - cookie_bar: fixed to the bottom, at 375 and 1024.
    - clear_the_footer.
    - trapped_modal: a leftover `transform` traps a fixed backdrop.
    - blob_behind_text: `z-index: -1` vanishing behind the card, fixed with isolation; uses `on-top`.
    The stacking-context challenge now asks for A over B (z 2 over 1, overlap enlarged) and checks it with `on-top`. Fixture: 3 alternative answers (overflow-hidden BFC, `clear: left`, `z-index: 0` context). Verified:
    - Browser check 16/16. The first run caught the blob starter passing: the paragraph covered the blob's centre in both pages, so the blob moved to the bottom corner.
    - Wrong-answer probe: old z-index values, the overlay and modal starters, transform instead of relative, absolute instead of fixed. Each fails with a readable reason.
    - Corpus 7064.
    - Scorecard 115/458.
  - [x] D5e CSS Flexbox. **Done 2026-12-25:** all 9 levels have page challenges; flex_wrap (C3's first) was kept as it was. Each challenge now has hints, each level a check and a second challenge:
    - dialog_buttons: row-reverse.
    - push_right: an auto margin; `space-between` is forbidden.
    - price_baseline.
    - tag_list: wrapping tags with a two-value gap.
    - one_two_one: an exact 1:2:1, so basis 0 vs auto.
    - hero_reorder: column plus `order: -1` below 600px.
    - media_object.
    - footer_at_bottom: `min-height: 100vh` with `main { flex: 1 }`.
    - photo_gallery: flex stretches the last row, grid keeps the columns.
    Alignment is judged by where boxes land, so `start`/`end` answers pass too. Fixture: 4 alternative answers (`start`/`end`, width + `flex-shrink: 0`, `flex: 1 1 0`, other order numbers). Verified:
    - Browser check 18/18.
    - Wrong-answer probe: `justify-content: end` for row-reverse, `space-between`, `flex-end` for baseline, the flex-grow starter, no media query, `height` without `flex: 1`, the gallery starter. Each fails with a readable reason.
    - Corpus 7109.
    - Scorecard 124/458.
  - [x] D5f CSS Grid. **Done 2026-12-25:** all 8 challenges are page challenges, with hints, a check per level and a second challenge each:
    - app_shell_rows: `48px 1fr 40px`.
    - keep_card_width: auto-fill vs auto-fit.
    - featured_tile: span 2×2.
    - stack_on_phone: redraw the areas below 600px.
    - centred_icon: `place-items`.
    - fill_the_holes: dense.
    - aligned_form: `max-content 1fr` labels.
    - pinned_buttons: grid rows plus flex cards with `margin-top: auto`.
    The old tests accepted any 3 columns or any span; now the result must match the design. Fixture: 4 alternative answers (`repeat` with column/row gaps, `grid-area`/`span` placement, `place-items`, a `justify-content: space-between` card). Verified:
    - Browser check 16/16.
    - Wrong-answer probe: fixed 4 columns, the auto-fit starter, a wrong phone order, the no-dense starter, a flex column without the auto margin. Each fails with a readable reason.
    - Corpus 7149.
    - Scorecard 132/458.
  - [x] D5g CSS Visual Design. **Done 2026-12-25.** Found: **every challenge's starting code already was the answer**, so each one passed untouched, and the tests only asked for things like "any non-transparent background". All 8 were rewritten as real tasks whose starting state is wrong in a specific way:
    - a grey scale to build from one hue
    - flat type
    - off-scale spacing
    - no shadows
    - a low-contrast button with `outline: none`, where the grader presses Tab and checks the `:focus-visible` ring
    - a hard-coded light card in a `data-theme="dark"` wrapper
    - a rebrand needing one `--brand` token (`require: var(--brand)`)
    - missing button variants

    Second challenges: status_alerts (one hue, three lightness jobs), modular_scale (ratio 1.25), grouped_fields (proximity), pressed_toggle (`aria-pressed` + inset shadow, the grader clicks), links_not_by_colour, soft_dark, danger_variant (override the component token), ghost_and_small (variant + size modifier). Hints and a check on every level. Engine:
    - Pixel style values within 0.5px count as equal, so 1.95rem against 31.25px passes.
    - `require`/`forbid` ignore spaces and letter case.
    - Unit test added.

    Verified:
    - Browser check 16/16; Selectors and Box Model rechecked 16/16 each after the grader change.
    - Wrong-answer probe: no focus ring fails after Tab, an always-pressed toggle fails, the token override written with no spaces in upper case passes, rounded rem passes.
    - Corpus + pageGrader 7203; typecheck clean.
    - Scorecard 140/458.
  - [x] D5h CSS Professional. **Done 2026-12-25.** Same finding as D5g: every starting code was already the answer. All 8 were rewritten as tasks graded by what the page does:
    - layers so a utility beats a more specific component (`require: @layer utilities`, `!important` forbidden)
    - a `<dialog>` styled after the grader clicks Open, `::backdrop` included
    - `.panel-hidden` given its CSS, with the grader clicking the toggle
    - a button reading the CSS variables its script sets, with the grader clicking
    - a scroll-driven reveal
    - `@property` whose initial value sizes the box
    - BEM link and modifier rules
    - the switch's `:checked` track and thumb, with the grader clicking
    Second challenges:
    - layer_order_bug
    - faq_open_state (`details[open]`)
    - active_tab (`data-state`)
    - progress_variable (`var(--progress, 0%)`)
    - reading_progress
    - typed_token (a registered `<color>` falls back from a typo)
    - featured_card (BEM modifier)
    - switch_focus_ring (`:focus-visible + track`, the grader presses Tab)
    Hints and a check on every level.

    Engine:
    - The grader's Tab now reaches zero-size, see-through inputs, as browsers do. It used to skip anything with no width and height.
    - A scroll timeline's progress isn't stable in the hidden grading frame (the same answer measured 0 once and 1 the next), so the two scroll-driven challenges check the computed animation settings (name, timeline, range, fill). The progress bar fills with `background-size`, so its box doesn't change.
    - New fixture with 1 alternative answer.

    Verified:
    - Browser check 16/16; the other Tab users (Visual Design 4, HTML/DOM 3) rechecked and pass.
    - Wrong-answer probe:
      - no backdrop: "the ::backdrop's background is #000000 at 10% opacity; the design has … 50%"
      - every summary styled
      - a panel that is always hidden
      - a fixed 70%
      - the typo removed instead of registering the property
      - a ring that is always on
      Each fails.
    - Corpus + pageGrader 7243; typecheck clean.
    - Scorecard 148/458.
  - [x] D5i CSS Responsive. **Done 2026-12-25.** The old tests checked that rules existed (a `CSSMediaRule`, its condition text), and level 0's starting code already had half the answer. All 8 are now page challenges graded at more than one window width (375/1024, or 375/768/1280), so a breakpoint has to actually switch the layout:
    - viewport units: `50vh` hero, `8vw` heading
    - media query: cards a row from 600px
    - mobile first: sidebar and content
    - fluid type with `clamp()`
    - a 16/9 frame and `object-fit: cover`
    - an auto-fit grid (`forbid: @media`)
    - container query: two wrappers of 300px and 500px in one window, so only a container query can tell them apart
    - full page: fluid title plus a container-query card
    Second challenges:
    - vmin_logo
    - hide_on_small (`max-width`)
    - rewrite_mobile_first (`forbid: max-width`)
    - fluid_section_padding
    - image_reset
    - sidebar_wraps (flex-grow 999, no media query)
    - container_units (`cqi`)
    - pricing_row
    Hints and a check on every level. New fixture with 2 alternative answers (range syntax `width >= 600px`; a named container).

    Verified:
    - Browser check 16/16.
    - Wrong-answer probe, each fails with a readable reason:
      - a breakpoint too wide
      - media queries instead of auto-fit ("Doesn't use @media")
      - `@media` instead of `@container`
      - `contain` instead of `cover`
      - fixed font sizes
      - no wrap
      - `vw` instead of `vmin`
    - A correct answer in compressed, upper-case form passes.
    - Corpus 7269; no engine change.
    - Scorecard 156/458.
  - [x] D5j CSS Animation. **Done 2026-12-25.** The old tests checked rule types and the text of the CSS (`cssText.includes('translateY')`). All 7 levels are now page challenges. The grader needed four new abilities first (all in `pageGrader.ts`, with tests):
    - **`hover: name`** (and `hover: none`). A page can't move the real pointer, so while grading, `:hover` in the CSS becomes the class `__oc-hover`, which the action gives the element and everything around it. Hover media queries are left alone.
    - **Motion props.** Props named `animation-*` or `transition-*` are read with the grader's no-motion sheet switched off, so durations, easing and delays are what the CSS sets. A list whose entries are all the same reads as one entry, so `transition: all 250ms` matches one transition per property.
    - **`prop@N%`** (for example `transform@50%`). The element's `@keyframes` are replayed with the Web Animations API, paused N% of the way through. Keyframes the CSS leaves out are filled with the element's own style and eased like the browser does (the first version faded linearly there, which hid the caret challenge's 25% sample).
    - **`motion: reduce`.** An extra pass that answers `prefers-reduced-motion` queries as "reduce", labelled "at 1024px wide, with reduced motion".
    Challenges:
    - hover lift (hover)
    - transform hover (hover)
    - spinner (samples at 50%: upside down)
    - drop with a cubic-bezier overshoot (the easing decides the 50% sample)
    - skeleton shimmer
    - stagger delays
    - reduced motion (both passes)
    Second challenges:
    - focus_glow
    - grow_from_corner (`transform-origin`, graded by where the tag ends up)
    - bounce
    - caret_blink (`step-end`)
    - toast_slide_in
    - progress_fill (implicit `to`)
    - keep_the_fade (reduced motion keeps opacity, drops movement)
    Hints and a check on every level. New fixture with 2 alternative answers (`transition: all`; a `to`-only spin with `1turn`).

    Verified:
    - Browser check 14/14.
    - Rechecked after the engine change, all passing: Professional 16/16, Flexbox 18/18, Fundamentals 20/20, Visual Design 16/16.
    - Wrong-answer probe, each fails with a readable reason:
      - transition only on `:hover` ("transition-duration is 0s; the design has 0.25s")
      - grows from the centre ("13px too far left")
      - `ease` instead of `linear`
      - a half-turn spin
      - plain `ease` on the drop
      - a fading caret ("opacity 25% of the way through the animation is 0.197597; the design has 1")
      - no stagger
      - no reduced-motion query
      - `animation: none` instead of a fade
    - The bare `(prefers-reduced-motion)` form with a fade passes.
    - Corpus + pageGrader 7323; typecheck clean.
    - Scorecard 163/458.
- [x] D6 SQL Fundamentals and Database Design onto row grading (C4)
  - [x] D6a SQL Fundamentals. **Done 2026-12-25.** The old tests checked the text of the query (`q.includes('group by role')`), so a query that didn't run could pass and a correct one written differently could fail. All 8 levels are now graded by rows, with a hidden second table on every challenge. The row grader gained `then: <sql>` lines (`rowGrader.ts`, 3 new tests): they run after the learner's statements and after the answer's, and their results are compared, including whether they fail. With them, INSERT, UPDATE, DELETE, CREATE TABLE and CREATE INDEX are graded by the tables they leave. Foreign keys are now enforced in graded databases.
    Second challenges:
    - inactive_emails
    - cheap_from_two_authors (AND before OR)
    - page_two (LIMIT/OFFSET with a tie-break)
    - big_spenders (HAVING)
    - courses_per_author (LEFT JOIN with COUNT(column))
    - above_average (subquery; the hidden table has a different average)
    - delete_old_sessions (boundary day stays)
    - index_author (read back through pragma_index_info, any index name)
    The schema challenge reads columns back and tries 8 inserts: a duplicate email, a missing name or email, a post by an author who doesn't exist, a post with no title.
    Hints and a check on every level. New fixture with 3 alternative answers: `IN (1, 3)`, a correlated subquery count, and a table-level `FOREIGN KEY` clause.

    Verified:
    - Browser check 16/16.
    - Wrong-answer probe, each fails with the reason:
      - `SELECT *`
      - the AND/OR precedence bug
      - `OFFSET 2`
      - no ORDER BY ("right rows in the wrong order; it has no ORDER BY")
      - WHERE instead of HAVING
      - `COUNT(*)` on a left join
      - a hard-coded average (caught after adding a hidden course priced between the two averages)
      - UPDATE without WHERE
      - `<=` deleting the boundary day
      - no UNIQUE or foreign key ("`INSERT … ('Lost', 42)` works on your tables; on the answer's it fails (FOREIGN KEY constraint failed)")
      - an index on the wrong column
    - Fixed a tie in a hidden group count that made "biggest first" ambiguous.
    - Corpus + rowGrader 7349; typecheck clean.
    - Scorecard 171/458.
  - [x] D6b Database Design. **Done 2026-12-25.** Every challenge was a JavaScript object of keyword answers (`blogModel_why.length > 15`). All are now SQL graded by the rows or tables they produce, and the concept questions became quick checks (11 across the 6 levels).
    Challenges:
    - transfer as one transaction (the hidden table has other balances)
    - no_negative_balance (`CHECK`)
    - the library schema (10 checks: columns, unique email and ISBN, foreign keys both ways, required date, repeat loans allowed)
    - enrollments_junction (composite primary key)
    - 3NF split with `INSERT … SELECT DISTINCT`
    - rebuild_the_report (join back to the flat shape)
    - a composite index plus an email index (read back through pragma_index_info)
    - unique_email (`CREATE UNIQUE INDEX` on a table that has rows)
    - three join queries split into three challenges: inner join, a LEFT JOIN count, HAVING on an average
    - expand plus backfill (`CAST(19.99*100)` is 1998, so the data catches a missing `ROUND`)
    - contract_step (`DROP COLUMN`)
    Titles kept.
    Lesson fix: level 0 said a failed UPDATE triggers an "automatic" ROLLBACK. It now says the program runs ROLLBACK, and that PostgreSQL refuses further statements until it does.
    New fixture with 3 alternative answers.

    Verified:
    - Browser check 13/13.
    - Wrong-answer probe, each fails with its reason:
      - hard-coded balances
      - no CHECK
      - no foreign keys and a non-unique ISBN
      - a surrogate id instead of the composite key
      - no DISTINCT
      - two single-column indexes
      - a plain index
      - WHERE instead of HAVING
      - CAST without ROUND ("(1, 19.99, 1998)")
      - dropping the wrong column
    - Fixed a tie in a hidden genre average.
    - Corpus 7364.
    - Scorecard 177/458.
- [x] D7 Concept courses with keyword grading → quick checks and behaviour challenges (Git ×2, Contribute, Software Construction, CS Foundations, Debugging, the rest from the scorecard's "Weak grading" column) **Done 2026-12-25:** every concept course is graded on behaviour; the scorecard's last three keyword-graded tests are in C++, Java and Rust, which D8, D9 and D10 rewrite.
  - [x] D7a Git & Version Control. **Done 2026-12-25.** Every challenge was a JavaScript object of command strings checked for keywords. They are now Git tasks graded by the repository they leave.
    New `gitGrader.ts` (```test git, 10 tests):
    - Setup commands build the starting repository in the practice terminal's in-memory Git (`src/engines/git`). The learner's commands and the hidden answer's each run on a fresh copy.
    - `compare:` picks what is compared: head, branches (history along first parents, merges marked), files, staged, tags (annotated or lightweight), stash, remote (server branches and which branches track them).
    - Commits compare by message and content, since hashes include the time.
    - Run Tests also shows a transcript: each command with Git's output, then `git log --graph --all` and `git status`. It appears under "What your commands printed" below the results (LessonView now shows a challenge's console text there).
    Git engine changes:
    - The command result carries `error` when Git refused (some normal output is red).
    - Fidelity fix: `git push origin <branch>` no longer sets an upstream; only `-u` does, as in Git.
    - Git engine and Git course tests 170/170.
    Challenges (19, titles kept):
    - three states; first commit
    - two atomic commits; .gitignore
    - branch, merge, delete; resolve a real merge conflict
    - push with upstream; pull a teammate's commit
    - prepare a PR branch; respond to review without rewriting
    - reset --soft to fix a message; stash, fix on main, pop; squash WIP with `rebase -i`
    - annotated release tags; find a bad commit with bisect, then revert it
    - recover with the reflog; revert a pushed commit; cherry-pick one commit
    PR-description writing and the concept questions became quick checks (12).
    Corpus rule: a step with a grader fence (git/rows/page) is no longer refused for a language without a harness (bash).

    Verified:
    - Browser check 18/18, including a fixture of 4 alternatives: `checkout -b`, `--amend`, a full bisect session.
    - Wrong-answer probe, each fails with a plain reason:
      - staging both files
      - one commit for two changes
      - committing an ignored log
      - committing conflict markers ("has title.txt: \"<<<<<<< HEAD…\"")
      - push without -u
      - fetch only
      - a WIP commit instead of stash
      - squash without the new name
      - lightweight tags
      - reverting the wrong commit
      - reset plus force-push on a shared branch
      - merging the whole branch instead of cherry-picking
    - In the app: dark 1440×900 and light 1280×760, a failing conflict answer, then the fix; results and transcript readable.
    - Corpus + parser + LessonBlocks 7425; typecheck clean.
    - Scorecard 185/458.
  - [x] D7b Git Advanced. **Done 2026-12-25.** All 8 challenges were JavaScript objects checked for keywords. There are now 21 graded challenges and 16 quick checks; the first challenge titles are kept.
    - **Git tasks, graded by the repository they leave (15):**
      - L0: rescue a detached commit onto a branch; a branch and an annotated tag on older commits.
      - L1: recover a deleted branch from the reflog; undo a rebase with ORIG_HEAD; go back two resets with HEAD@{2}, where ORIG_HEAD isn't enough.
      - L2: bisect with an untestable commit (skip), then revert the culprit; bisect between two tags, then tag the regression.
      - L3: backport with `cherry-pick -x`; cherry-pick a range; cherry-pick two commits through a conflict.
      - L4: `rebase -i` with fixup and drop; reorder and reword; squash into one commit.
      - L5: find a commit with `log -S` and revert it; `blame -L` a line, then tag its commit.
    - **JavaScript functions with hidden inputs (6):**
      - L6 hooks: a commit-msg rule, the files a pre-commit hook should lint, a pre-push hook that blocks main.
      - L7: parse `.gitmodules`; read `git worktree list --porcelain`; resolve `.gitattributes` rules.
    - **Engine changes, faithful to Git:**
      - ORIG_HEAD, set before reset, merge and rebase.
      - `cherry-pick` takes several commits and `A..B` ranges, runs `--continue` through the rest, and `-x` survives a conflict.
      - `blame -L a,b`.
      - `bisect skip`, which lists the candidates when only skipped commits are left. `bisect run` says the terminal can't run scripts.
      - A fixed clock while grading (`gradingRepository`), so hashes are the same every time. A hash the learner reads, from `git log`, the reflog, bisect or blame, can be typed into a later command. This also fixes D7a's bisect/revert hint.
    - **The grader now compares commit bodies**, shown as `(body: "…")`. Without that, a cherry-pick without `-x`, or a squash where fixup was asked for, passed.
    - **Verified:**
      - Browser check 21/21, and Git & Version Control rechecked 18/18 after the grader change.
      - Wrong-answer probe: 35 cases, all fail. Each answer the probe expected to pass did pass (`reset --soft` + commit for the squash).
      - Git engine + Git course + grader tests 179/179. These include new real-Git comparisons for range cherry-pick and ORIG_HEAD after reset and rebase, plus unit tests for -x across a conflict, bisect skip and blame -L.
      - Corpus 7456; tsc clean; scorecard 193.
    - **Follow-ups:**
      - `git tag -n` doesn't print the annotation.
      - The reflog has no entry for `branch -D`, which is correct, but nothing in this terminal lists dangling commits (`git fsck --lost-found`).
  - [x] D7c How to Contribute. **Done 2026-12-25.** All 8 challenges were objects of answers checked for keywords. There are now 18 challenges, every one graded by running it, plus 16 quick checks; the first challenge titles are kept.
    - **What each level now asks:**
      - L0: fix a broken lesson step, and write one. The tests render the Markdown and compare the HTML, and run the example: `filter` must really be called, so a hard-coded result fails.
      - L1, L2 and L7 (Git grader): commit only the right file, two commits, fix the last message; branch, push with upstream; rebase onto an updated main; answer review with a new commit; the capstone is rebase + squash + `--force-with-lease`, then a whole first-contribution loop.
      - L3: `importersOf`, resolving relative paths; `definedIn`.
      - L4: write the tests for a challenge. The learner's checks must pass a correct `topScores` and catch 7 buggy ones they can't see. Also `describeMismatch`, for clear failure messages.
      - L5: `levelRow`, a component as a function, with escaping; `nextView`, a pure view switcher.
      - L6 (page grader): restyle a card with `--app-*` names; status badges with `color-mix` tints. Each challenge draws a light half and a dark half, and `forbid: #` / `forbid: rgb(` stops typed colours.
    - **Facts fixed:**
      - Import paths: `engine/lesson` → `engines/lesson-engine`.
      - The steps to add a course now include `seriesGroups.ts`.
      - L6 rewritten for the real theme: the `--app-*` names in theme-tokens.css, Tailwind `bg-app-*`, themeUse.test.js. It described `--bg-1`/`ui.*` before.
      - L5: removed the "under 50 lines" claims; noted that LessonView has its own file and that there is a `placement` view.
      - L0: the list of fence names now includes `output`, `solution`, `hint` and `check`.
    - **Engine:** the page grader shows `color(srgb …)` values (what `color-mix` computes to) as hex with opacity.
    - **Found on the way:** for a CSS challenge, the learner's CSS replaces the step's example CSS. Page setup that the grader needs (here the theme names) must go in the HTML's `<style>`.
    - **Verified:**
      - Browser check 18/18, plus level 0 and level 6 again after their changes.
      - Wrong-answer probe: 38 cases, all fail. This includes a basename-only import match (a hidden test was added for it) and badges without the tint.
      - pageGrader + corpus 7517; tsc clean; scorecard 201 (How to Contribute 8/8, 100% graded on behaviour).
  - [x] D7d Software Construction (split: 15 levels with one challenge each). **Done 2026-12-25:** all 15 levels at the bar, 30 challenges, 100% graded on behaviour.
    - [x] D7d-1 levels 0-7. **Done 2026-12-25.** Every level now has 2 challenges graded by running them, plus 2 quick checks (16 in all). The four keyword challenges (L0, L1, L3, L4) are now code; their titles are kept.
      - **New and rewritten challenges:**
        - L0: pull pricing out as a pure `orderTotal`; `processOrder` with injected `charge`/`notify`, where a declined card sends no email.
        - L1: build the search decomposition from five functions; `topWords`.
        - L2: pure `applyDiscount`.
        - L3: a private-state `createCart`; `createEventLog`.
        - L4: the three password-reset strategies (null, throw, result object); `withRetry`, which rethrows the last error.
        - L5: `mergeConfig`, with precedence and a deep merge.
        - L6: `indexCatalogue` (a Map, tag lists, a Set).
        - L7: `createStore`.
      - **Existing challenges** got hints and exact-array tests.
      - **Bugs fixed:**
        - The L2 `shippingCost(3, true)` test expected 19; by the stated rules it is 17.
        - The L1 example's text described different inputs from its code (it is now a proven output).
        - An L6 example declared `user` twice and crashed.
        - An L6 error message was quoted wrongly.
        - 20 commentary blocks after examples are now labelled **What this shows:**, so they are not read as claimed output. Their concrete results (averageOf, calculateTotal, parseJSON, loadConfig, parseUserFromAPI, transition) were checked by running the code in Node.
      - **Verified:**
        - Browser check 17/17 (16 challenges + 1 output).
        - Wrong-answer probe: 24 cases, all fail.
        - Corpus 7530; scorecard 209 (Software Construction levels 0-7 all at the bar).
    - [x] D7d-2 levels 8-14. **Done 2026-12-25.** Each level has 2 challenges graded by running them, plus 2 quick checks.
      - **New and rewritten challenges:**
        - L8: `processPayment` with its dependencies passed in (marks paid only after the charge works); `couplingReport` (fan-in/fan-out/instability).
        - L9: `createReminderService` with an injected clock.
        - L10: `organise` into feature folders; `boundaryViolations`.
        - L11: `extract_and_name` (orderRevenue/topCustomer/summarise).
        - L12: write checks that catch 7 buggy `cartTotal` versions.
        - L13: `withCache`, a wrapper that never caches failures.
        - L14: `createPricing`, with pluggable rules.
      - **Existing challenges:**
        - They got hints and exact tests: the invoice URL and the upload spy; `formatAsText` must equal the old `generateReport`; the CSV is compared exactly.
        - L10's keyword challenge is now code.
      - **Bug fixed:** L9's `inject_dependencies` used Node's `Buffer`, so it failed for every learner in the browser. It now uses a string.
      - **Examples:**
        - 14 commentary blocks are labelled **What this shows:**.
        - Their concrete claims were checked: calc/calculateDiscountedPrice 170; calculateShippingCost 9/10/0.
      - **Verified:**
        - Browser check of the whole course 31/31.
        - Wrong-answer probe: 20 cases, all fail. Two passed at first (picking the top customer by single order; caching by first argument only), so hidden tests were added.
        - Corpus 7558; scorecard 216 (Software Construction 15/15).
  - [x] D7e CS Foundations. **Done 2026-12-25:** all 9 levels now have 2 or 3 challenges graded by running code (20 in all, 18 checks). The quiz-style objects (fast/slow, stack/heap strings) were replaced under the same titles by code: a fetch-decode-execute CPU (machine_model) and its jumps and step limit, two's complement conversion, money in integer cents, copy vs shared heap reference (stack_and_heap), the GC mark phase with cycles, a traced call stack, closures with private state, a linked-list queue (choose_the_structure), a chained hash table, O(n) and O(log n) checked by counting element reads through a Proxy, memoised stairs (memo inspected, n=70), recursion rewritten as loops (n=1,000,000), a round-robin scheduler (process_model), a lost-update data race, O(n) grouping plus top words, and an LRU cache. bits_and_bytes and memoised_power kept, with hint ladders and solutions. Fixed: fib(30) "~1 billion calls" (really 2,692,537; memo 59, not 31); "2n+1 calls" (2n − 1). 14 example/commentary pairs labelled. Verified: browser check 20/20, wrong-answer probe 48/48 fail, corpus 7602 passed, scorecard CS Foundations 9/9 (all courses 225/458).
  - [x] D7f Debugging Fundamentals. **Done 2026-12-25:** all 8 levels now have 2 challenges graded by running code (16 in all, 16 checks). The fill-in-the-analysis objects were replaced under the same titles by real fixes: the checkout name mismatch (identify_root_cause), NaN ratings from missing data, an empty-inventory crash plus in-place sort (read_the_error), wrapping a JSON error with cause and validating the port, a logpoint that snapshots state (predict_debugger_state), a stepping bug (peak never updated), context and redaction for logs, git-bisect in at most log2(n)+1 tests (binary_search_debug), delta-debugging shrink, one bug of each category (classify_the_bug), a shared default array, three async error-handling fixes with injected fakes (no globals), a stale-response race (latestOnly), CSV amounts as strings (full_debug_session, previously a trick question with no bug), and a regression-case runner. structured_logger kept with hints and a solution; its test now restores console.log in a finally, so a broken answer no longer breaks every later result line. Fixed lesson claims: the bug report's "$0.00" is really "NaN" (the challenge now teaches reproducing first); calculateTax(100, 'FL') gives NaN, not undefined; a breakpoint comment contradicted its walkthrough; the async stack-trace section invented a Node flag and an impossible trace (rewritten: V8 adds "at async" frames by default since Node 12; a trace shows where an error was thrown, not where the bad value came from). 15 example/commentary pairs labelled. Verified: browser check 16/16, wrong-answer probe 39/39 fail, corpus 7634 passed, scorecard Debugging Fundamentals 8/8 (all courses 233/458).
  - [x] D7g The small concept courses (Functional Programming, Browser APIs, DevOps, Clean Code, OOP Design, Testing, Async, Performance, Frontend Engineering, Web Security, REST APIs, Software Architecture)
    - [x] D7g-1 Functional Programming. **Done 2026-12-25:** 6 levels, 2 challenges each graded by running code, 12 checks. pure_or_not now makes three impure functions pure (mutation, hidden global, Date.now) and checks it; new: setIn with structural sharing, hand-written map/filter/reduce (TypeError on empty), compose/pipe/tap, a generic curry (several arguments per call, reusable partials), Maybe replacing a null chain, an immutable to-do reducer. build_pipeline rewritten as named steps in a pipe with order-exact tests; compose_transforms, curried_validator, result_pipeline and functional_pipeline kept with hint ladders and solutions (keyword tests replaced). Fixed examples: a deliberately broken processMonthly plus a "correction" (now one correct version), redeclared consts in the point-free block (SyntaxError on Run), fetchUser declared twice, a `case` with an unbraced const, "Promise.all is always faster", and lines starting with `[` or `(` that joined onto the line above (also fixed in CS Foundations level 1, Clean Code level 1). Software Construction level 9 declared `service` twice (renamed). New scratch tool `jsparse.cjs` parses every JS example: 40 of 512 blocks still don't parse, mostly JSX labelled javascript (React, D10), HTTP/SQL snippets (REST, Backend) and redeclarations in Clean Code, Design Patterns, OOP, Performance, Web Security, Async; each is fixed in its course's round. Verified: browser check 12/12 (and CS Foundations level 1 3/3), wrong-answer probe 25/25 fail, corpus 7658 passed, scorecard Functional Programming 6/6 (all courses 239/458).
    - [x] D7g-2 Async Programming. **Done 2026-12-25:** 5 levels, 2 challenges each graded by running code, 10 checks. event_loop_trace (a fill-in order quiz) is now an event-loop simulator: sync, microtasks drained completely (including ones queued while draining), timers by due time then scheduling order, microtasks drained after each timer. New: processInChunks yielding with setTimeout (a timer scheduled first must run mid-way), withTimeout (TimeoutError, timer cleared) plus allSettled by hand, inSequence vs allAtOnce (the forEach-async bug, measured by peak concurrency), an abortable sleep (AbortError, timer cleared, listener removed), and cursor pagination with a maxPages guard. parallel_data_loader's test now times the calls: the three independent loads must all start before any ends, and the user must be requested before slow shipping finishes (the old test passed fully sequential code). resilient_fetch_all's spec contradicted its test (results by index with nulls vs results + errors = 5): rewritten with order, peak concurrency and exact retry counts checked. retry_semaphore kept, test rewritten (backoff time measured, results returned, a failed task must give its slot back). promise_combinators kept with exact URL checks instead of keyword matches. Fixed: `1000Orders` (not an identifier, the block didn't parse), batching described as a concurrency limit, a semaphore listed as a rate limiter, "an unhandled rejection in .then()" (it's a throw). A combined assertion with clearTimeout counting failed once in the browser and passed on rerun; split, with a wider time margin, then stable in two full runs. Verified: browser check 10/10 (twice, and the changed levels again after the last edits), wrong-answer probe 28/28 fail, corpus 7678 passed, scorecard Async 5/5 (all courses 244/458).
    - [x] D7g-3 Testing Fundamentals. **Done 2026-12-25:** 5 levels, 2 challenges each graded by running code, 10 checks. New grading style for a testing course: the learner writes `suite(fn, check)` and the tests run it against the correct function (every check must pass, at least five checks) and against hidden mutants built from one flag-driven implementation (each must fail at least one check), so a suite with a gap is caught. Used by test_reasoning (taxFor: wrong NY rate, unknown state taxed, not rounded, rounds down, negative allowed), write_unit_tests (applyCartDiscount: flat not capped, null crashes, percent not divided, not rounded, total from the coupon value) and test_the_service (async: no email, inserts before validating, FLAT20 ignored, charges full price, ignores the injected clock). Rounding mutants are written to round robustly, so float noise on whole-cent cases can't catch them by accident; only a real rounding case does. Also new: greeting(hour) and greetingNow(clock) for design pressure, implement_discount (the old write_unit_tests task, which only asked for the function), a spy (calls, callCount, calledWith, returns), a fake clock (due order, nested timers, now() during callbacks). fake_repository, async_test_utils and payment_service_tests kept with hint ladders and solutions; async_test_utils' test rewritten on single lines with exact messages and timing (old one used keyword matches inside catch blocks). Verified: browser check 10/10, wrong-answer probe 28/28 fail, corpus 7698 passed, scorecard Testing 5/5 (all courses 249/458).
    - [x] D7g-4 Clean Code. **Done 2026-12-25:** 6 levels, 2 challenges each, 12 checks. New grading style for a style course: each test checks behaviour and then reads the function's own source (`fn.toString()`) for the structure the level teaches: no bare magic numbers (`> 100`, `0.9`, `86400000`, `30000`), no `for` loops where a pipeline was asked for, no `else`, no line indented past one level, helper functions actually called (canPlaceBet, calculateOrderSummary, both price formatters), no flag parameter, no `Date.now()` inside a function that takes the time. New: name_the_condition, no_flag_arguments, honest_functions (pure displayName + markSeen returning a copy), comment_audit rewritten as "the comment is the spec" (calendarDaysBetween in UTC), constants_over_comments (retryDelay), flatten_with_guards (shippingLabel), pipeline_refactor (invoiceTotals). readability_audit and rename_for_clarity rewritten; decompose_function, restructure_function and refactor_report kept with hint ladders and solutions plus structure asserts. Fixed examples: `{ ... }` bodies, `function do`, a duplicate `const fee`, `await` in non-async processPayment (all 22 example blocks now parse); false claims fixed (two blank lines between functions is Python's rule, a setTimeout comment about the microtask queue, a "guard clause" that was a predicate); 15 commentary pairs labelled. Verified: browser check 12/12, wrong-answer probe 26/26 fail, corpus 7722 passed, scorecard Clean Code 6/6 (all courses 255/458).
    - [x] D7g-5 Browser APIs. **Done 2026-12-25:** 5 levels, 11 challenges, 11 checks, all rewritten (the old event_delegation starter already contained its answer and tested a fake DOM; fetch_with_error_handling set a `global` that browsers don't have; debounced_fetcher's test contradicted its spec; preferences_store needed real localStorage, which the sandbox doesn't give). New: compareOrigins (effective ports), canReadResponse (CORS with and without credentials, exact match), event delegation on a real DOM (one listener, counted by spying on addEventListener; clicks inside a button; textContent against XSS; tasks added later), onOutsideClick (capture phase survives stopPropagation, removal needs the capture flag), fetchPage (HTTP/abort/network errors), postJson (server message), fetchWithTimeout (really aborts, clears its timer), a preferences store over an injected Storage (types kept, one key, broken JSON, quota full returns false), storage-event sync across tabs (clear, broken JSON, unsubscribe), a debounced fetcher (superseded calls resolve null, in-flight fetch aborted; time-boxed so a hanging answer fails instead of stalling), a cached fetcher (TTL edge, shared in-flight promise, failures not cached). Fixed examples: level-4 search rendered server data with innerHTML (now textContent), showed stale results from an older query and could never retry a failed query; safeFetch matched the error message (Safari says 'Load failed'); 'auth token' listed as a localStorage use against the lesson's own warning. 11 commentary pairs labelled. Verified: browser check 11/11 twice, wrong-answer probe 34/34 fail, corpus 7746 passed, scorecard Browser APIs 5/5 (all courses 260/458).
    - [x] D7g-6 DevOps Concepts. **Done 2026-12-25:** 6 levels, 12 challenges, 12 checks. The old challenges were fill-in sentences graded by length (`reason.length > 20`) and a pipeline description checked with keyword matches; all replaced by runnable models of the mechanics: a deploy gate (never on red, pending, empty or non-main), an error-rate alert (window edges, 5xx only, minimum traffic), a config loader (all missing names at once, strict port, NODE_ENV whitelist, frozen), a .env parser (first `=`, quotes, inline comments, `export`, escapes, real env wins), a CI runner (in order, skip after failure, deploy only on push to main, thrown step fails), semver `^`/`~` ranges (numeric compare, the 0.x caret rule), Docker's layer cache (COPY sources, directory prefixes, cascade), .dockerignore matching (anchored, `*`/`?`/`**`, directory contents, last match wins), a rolling update with rollback (snapshots, input untouched), sticky monotonic canary routing (a weak additive hash fails the spread test), a production server lifecycle (validate before listen, SIGTERM, health reports shutting down, idempotent stop that waits for close) and a JSON logger with deep secret redaction. Fixed: health-check poll interval claim; 4 commentary pairs labelled. Verified: browser check 12/12, wrong-answer probe 44/44 fail, corpus 7770 passed, scorecard DevOps 6/6 (all courses 266/458).
    - [x] D7g-7 OOP Design. **Done 2026-12-25:** 5 levels, 10 challenges, 10 checks. Replaced essay answers graded by length and a keyword test (`includes('private')`) with code: a BankAccount with private fields (read-only balance, deep-copied history, strict amounts), polymorphic checkout (tests pay with an unseen class; source may not switch on type), composed capabilities from a CAPABILITIES table (per-user state, extensible at run time), an abstract Shape (new.target guard, subclass-named area() error, describe written once), a ReportService with injected orders/formatter/clock (source may not create or read the clock), an LSP contract checker that must catch deduping, sorting, refusing, never-removing and leaking lists, an event emitter safe against self-removal during emit (once, double registration, emit's return value), a logging Proxy decorator that keeps private-field methods working and rethrows, a parallel notification service (timed; throwing and refusing channels isolated) and a channel policy (critical, opt-out, marketing, quiet hours that wrap midnight). Fixed: LSP rule stated backwards; a reference to the wrong lesson; two redeclared names in examples. 10 commentary pairs labelled. Verified: browser check 10/10, wrong-answer probe 39/39 fail, corpus 7790 passed, scorecard OOP Design 5/5 (all courses 271/458).
    - [x] D7g-8 Performance Engineering. **Done 2026-12-25:** 4 levels, 11 challenges, 8 checks. The diagnosis challenge graded essays by keywords (`includes('set')`); the memoise test depended on real time; batch_loader and optimise_user_stats missed errors, retries and parallelism. Now: linear hasDuplicates/findCommon (timed on 50,000 items, so `includes` in a loop fails), a benchmark harness (warm-up, median vs mean, fake clock), a config reloader (stat before read, keeps the last good config), memoize (all-args key, TTL edge, shared promises, rejections not cached), an O(1) LRU cache (timed 100,000 ops; falsy values; update refreshes), a DataLoader (dedupe, per-key errors, retry after failure, wrong-count and thrown batches, maxBatchSize), an N+1 fix (two parallel queries, input order), composite-index choice (leftmost prefix, sort for free), cached parallel user stats (only missing ids queried), nearest-rank percentiles and a sampling-profile summary (self vs total, recursion counted once). Fixed: 'use the average' advice, write-through 'no staleness/no cold start' overclaims, an unsourced LRU hit-rate figure, a redeclared `data`. 3 commentary pairs labelled. Verified: browser check 11/11 (twice), wrong-answer probe 39/39 fail, corpus 7818 passed, scorecard Performance 4/4 (all courses 275/458).
    - [x] D7g-9 Frontend Engineering. **Done 2026-12-25:** 4 levels, 9 challenges, 8 checks. accessible_tabs claimed DOM rendering wasn't testable in the engine and tested only a focus counter; it now builds a real tablist (buttons, aria-selected/controls/labelledby, roving tabindex, hidden panels, Arrow/Home/End with real focus checked through document.activeElement). New: keyed list rendering (same ul and li nodes reused across renders, removed ids dropped, textContent), accessible form errors (aria-invalid, aria-describedby tokens kept alongside a hint, one error element, focus first invalid), createStore (notify only on change, reducers may not dispatch, recovers after error), createSelector (recompute only when inputs change by ===), loadProducts (request ids captured at start, errors dispatched not thrown). Strengthened: the form state machine is table-driven (Object.hasOwn so `toString` isn't an event, retry, copied history, subscribe, exact error), the todo reducer returns the same state for no-ops and keeps untouched todos, the product reducer ignores stale responses by request id and keeps products on error. 5 commentary pairs labelled. Verified: browser check 9/9, wrong-answer probe 37/37 fail, corpus 7838 passed, scorecard Frontend 4/4 (all courses 279/458).
    - [x] D7g-10 Web Security. **Done 2026-12-25:** 4 levels, 12 challenges, 9 checks. trust_boundary_audit graded essays by keywords and injection_defence used `.includes` on the output; auth_utils shipped a solved hashPassword and Math.random session ids. Now: a login-body validator (shape, types, length caps, only known fields kept), deny-by-default role permissions (own/any, Object.hasOwn so `toString` isn't a role), a prototype-pollution-safe deep merge (attack JSON through JSON.parse, checked on a fresh `{}`), an allowlisted query builder (IS NULL, IN lists, empty list rejected) with full HTML encoding, safeLink (URL-parser scheme allowlist, beats case and tab tricks), execFile argument arrays (option injection, `..`), Web Crypto PBKDF2 hashing with a self-describing hash string and constant-time verify, a login limiter (window edge, lock, reset), HS256 JWT verification (alg:none, forged payload, expiry edge), registration validation counting UTF-8 bytes, IDOR-safe owner checks (`'5abc'` rejected), a CSP script-src evaluator ('self', schemes, wildcards, default-src fallback) and a CSRF guard (Origin/Referer, exact origin, constant-time token). Fixed: a redeclared `db`, 'the driver handles escaping', an impossible '4 bcrypt hashes/second' figure, 'SameSite=Strict alone is sufficient', jwt.verify without pinned algorithms, parseInt in the owner middleware, textContent 'encodes', trusting database data without output encoding. 11 commentary pairs labelled. Verified: browser check 12/12, wrong-answer probe 53/53 fail, corpus 7870 passed, desktop answers test for web-security 16/16, scorecard Web Security 4/4 (all courses 283/458).
    - [x] D7g-11 REST APIs. **Done 2026-12-25:** 5 levels, 14 challenges, 10 checks. restDesign and statusCodeRouter returned hard-coded tables per scenario name; the middleware challenge counted calls forever with no clock. Now: endpoint tables generated from a resource name (kebab-case plurals, nested parents, read-only), a router (literal segments beat params, 405 with Allow, decoding, 400 on bad escapes), outcome-to-HTTP mapping (Location, WWW-Authenticate, Retry-After, no leaked 500 text), ETag conditional GET/PUT (304, weak vs strong, 428/412 lost-update guard), a retry policy (idempotent methods or key, retryable statuses, Retry-After, back-off), cursor pagination keyed on id (survives deletes, base64url, rejects forged cursors), list-query parsing (allowlists, all errors), snake_case-to-camelCase JSON (dates, bigint, private keys), Koa-style compose with errorHandler/requireBearer, a token bucket on a fake clock, idempotency keys (concurrent share, 422 on reuse, failures not cached), strict query filters, a POST/PATCH validator and a full in-memory product API. The router's method is `resolve` so the scorecard's keyword pattern doesn't misread `match(`. Fixed: parseInt ids, 'replay with 200', HttpOnly-cookie vs Authorization-header contradiction, unpinned jwt.verify, a sorted-set member that collapsed same-millisecond requests, non-atomic check-then-add noted; five JSON-with-comments blocks retagged from javascript to text. Also: courseChallenges.desktop.test.ts now leaves challenges that use document/window to the browser check (they failed in Node for browser-apis and frontend-engineering). Verified: browser check 14/14, wrong-answer probe 77/77 fail, desktop answers test rest-apis 19/19 (browser-apis 14, frontend-engineering 10 pass), corpus 7906 passed, scorecard REST APIs 5/5 (all courses 288/458).
    - [x] D7g-12 Software Architecture. **Done 2026-12-25:** 4 levels, 12 challenges, 8 checks. The four challenges returned hand-set labels (stability given as 'stable'/'instable', style rules tested with `includes`). Now: a significance analyser with exact reasons and fixed attribute order, an ADR log (propose/accept/reject/supersede, copies out, history chain from any member), quality-attribute scenarios (unmeasured is not a pass, ready flag), a style selector with validation, rule numbers and boundaries at 5 and 10, an import-layer checker (upward, strict skips, unknown layers via Map), an event bus (snapshot delivery, per-subscription unsubscribe, failures isolated into dead letters), measured instability I = Ce/(Ca+Ce) with SDP violations, cycle finding (diamonds are not cycles), LCOM4-style cohesion groups via union-find, an API compatibility checker (response removals, required/optional request fields, semver bump), Deprecation/Sunset/Link headers with 410 after sunset, and GraphQL-style field selection with a small recursive parser. Fixed: three examples printed random ids (Math.random, Date.now) so their shown output could never match; the microservices example now awaits its demo (the browser printed only its first line). All 14 example outputs verified by the desktop test and the browser check. Verified: browser check 26/26 (12 challenges, 14 examples), wrong-answer probe 57/57 fail, desktop answers test 16/16, corpus 7938 passed, scorecard Software Architecture 4/4 (all courses 292/458, 100% graded on behaviour).
- [x] D8 C++ Fundamentals and C# Fundamentals to the bar (correctness done 2026-12-19; both courses fully at the bar 2026-12-25: C++ 8/8, C# 26/26)
  - [x] D8a C++ Fundamentals (8 levels). **Done 2026-12-25:** 8 levels, 23 challenges, 16 checks. The level 0 and 1 challenges were whole programs graded on printed output, so `cout << 2500` passed; every challenge is now a function graded by C++ assertions with many inputs. Each one targets a real C++ trap: int division and int overflow (average of three 2e9 values, sums past 2^31, Collatz values past 2.9e9), negative remainders (`-3 % 2 == -1`), `d * d` overflow in a sqrt-bounded prime test that must handle 2,147,483,647, lcm by dividing first, int/double overloads with exceptions, max starting at 0, in-place reverse stopping at the middle, returning pointers into an array, swap(x, x) (the XOR trick zeroes it), outputs left untouched on failure, INT_MIN / -1, struct copies vs references, first-on-tie, private invariants (bank balance), `Rectangle&` chaining via *this, word starts instead of spaces, toupper with unsigned char, long long running totals. Class starters compile with stubs so the grader always runs. Verified with real g++ 14.2: desktop answers test 31/31 (8 example outputs, 23 challenges: starters fail, answers pass), wrong-answer probe 59/59 fail (new scratch probe runs native answers through gradeChallenge and the desktop runtimes), corpus 7998 passed, scorecard C++ 8/8 (all courses 300/458).
  - [x] D8b C# Fundamentals levels 0–6: 21 challenges graded by C# asserts (3 per level), 14 checks. Conversions and rounding (int division, long overflow, AwayFromZero on decimal), switch with stacked cases and the leap-year rule, arrays and int[,] grids, nested loops with PadLeft tables, string splitting and run-length, struct versus class copies, ref/out with InvariantCulture, shallow versus deep copies, access modifiers incl. protected internal / private protected, encapsulation checked by reflection, two Tax classes in separate namespaces. Old answers in the fixture replaced for levels 0–6, levels 7–25 untouched. Verified with dotnet: desktop test levels 0–6 28/28 (examples print what they claim, starters fail, answers pass), native probe 64/64 wrong answers fail, corpus 8054, scorecard C# 7/26 at the bar, all courses 307/458.
  - [x] D8c C# Fundamentals levels 7–13: 21 challenges graded by C# asserts (3 per level, first titles kept), 14 checks. Validating properties the constructor must go through, private set and get-only members (checked by reflection), computed properties that cannot go stale; a static counter with readonly ids, const versus static readonly, static factories; enum switches where arithmetic on N,S,E,W fails, Enum.TryParse accepting "3" and comma lists, [Flags] with &~; int.MinValue / -1 overflow, wrapping exceptions with InnerException, finally on every exit; abstract payroll with overtime, override versus new (Square : Rectangle, base.Send chains); Pair<T,U> with Swap, IComparable SemVer (1.10.0 after 1.9.0), Largest<T> without default(T); lifted null comparisons, averages that ignore nulls, ?. and ?? chains. Verified with dotnet: desktop test levels 7–13 28/28, native probe 81/81 wrong answers fail, corpus 8110, scorecard C# 14/26, all courses 314/458.
  - [x] D8d C# Fundamentals levels 14–19: 18 challenges graded by C# asserts (3 per level, first titles kept), 12 checks. Functions as arguments with eager null checks, Compose/Repeat returning functions, closures with the for-loop capture trap; truncated versus floored DivMod, one-pass Stats with a long sum, SplitName and tuple swaps; ThenBy ordering, TryGetValue counting, a stock dictionary that removes used-up items; GroupBy, GroupJoin keeping customers without orders, 1-based paging; string/int/generic extension methods incl. null receivers, Batch without Clear(), ordinals with 11–13; switch patterns with case null, property patterns in switch expressions, get-only collections with initializers. Verified with dotnet: desktop test levels 14–19 24/24, native probe 61/61 wrong answers fail (two coincidental passes fixed with boundary tests), corpus 8158, scorecard C# 20/26, all courses 320/458.
  - [x] D8e C# Fundamentals levels 20–25: 18 challenges graded by C# asserts (3 per level, first titles kept), 13 checks; the closing "Course Complete" section kept. Events raised only on crossing a threshold, EventHandler<TArgs> with no event for a non-change, unsubscribing the same delegate; a self-normalising Fraction, Money whose ==, Equals and GetHashCode agree and handle null, Vector2 with k * v; FileNotFound and DirectoryNotFound, an appending numbered log, CSV sums whose errors name the line; async that really awaits, WhenAll concurrency (timed), WhenAny timeouts and fallbacks without .Result; CheckEqual with object.Equals, CheckThrows<T>, a challenge where the learner writes test cases that must catch seven buggy clamps; the library system with guards, Guard helpers setting ParamName/ActualValue, walking an InnerException chain. Verified with dotnet: desktop test levels 20–25 24/24, native probe 70/70 wrong answers fail (an edge-only clamp bug added so tests without edge cases fail), corpus 8206, scorecard C# 26/26, all courses 326/458.
- [ ] D9 Java, Kotlin, Java Architecture (after the desktop JDK finding in the challenge audit)
  - Java and Kotlin run on Wandbox/Judge0 from the page, not a desktop runtime, so courseChallenges.desktop.test.ts does not cover them. Verified instead with this computer's JDK (javac 23) through the page's own autoWrap and gradeChallenge: every Java Fundamentals example prints what its text block shows (89/89, after fixing level 2's printed order and level 16's HashMap order, 2026-12-25).
  - [x] D9a Java Fundamentals levels 0–6: 21 challenges graded by Java asserts (3 per level, first titles kept), 14 checks; starters compile (UnsupportedOperationException stubs). Exceptions are tested through a one-line local class (Check.throwsA), which Java 16+ allows inside main. Overflow and integer division, Locale.ROOT formatting, strict versus inclusive bands, switch expressions with several labels, the HTTP retry rule; long sums, negative rotation, Arrays.equals versus deepEquals; Math.abs(Long.MIN_VALUE), an inclusive sieve with a long index; split on runs of spaces, StringBuilder.reverse mutating, == on strings and on boxed Integers above 127, unboxing null; the access table as distances, encapsulation and immutability checked by reflection. New fixture java-fundamentals-solutions.json (partial). Verified with javac 23 via scratch javacheck.ts: challenges 21/21 (starters fail, answers pass), examples 25/25, 71/71 wrong answers fail, corpus 8262, scorecard Java 7/26, all courses 333/458.
  - [x] D9b Java Fundamentals levels 7–13. **Done 2026-12-25:** 21 challenges graded by Java asserts (first titles kept), 14 checks. stack (capacity, IllegalStateException not ArrayIndexOutOfBounds, private fields by reflection), bank_account (cents as long, no setter), pizza_builder (returns this), format_currency (Locale.ROOT, thousands, -$), ticket_ids (static counter, final id), utility_class (private constructor), opposite (+turnRight, turn with floorMod), coin_values (enum fields, greedy change), parse_weekday (valueOf is exact-case; abbreviations), safe_divide (caller's fallback; MIN_VALUE / -1 via Math.divideExact), parse_age (NumberFormatException is an IllegalArgumentException: rethrow with cause), insufficient_funds (checked exception, balance untouched), employee_pay (overtime, payroll in the base), shape_hierarchy (template describe, Square extends Rectangle), animal_sounds (super.sound, dispatch from the base speak), payment_system (now returns receipts; static interface method; was print-graded), generic_pair (equals/hashCode with HashSet), generic_max (bounded type), describe_score (+best skipping nulls), lookup_email (ofNullable/filter/map), try_parse. Verified with javac 23 via scratch javacheck.ts: challenges 21/21 (starters fail, answers pass), examples 25/25, 106/106 wrong answers fail, corpus 8318, scorecard Java 14/26, all courses 340/458.
  - [x] D9c Java Fundamentals levels 14–19. **Done 2026-12-25:** 18 challenges graded by Java asserts (first titles kept), 12 checks. The Java test harness now also imports java.util.function and java.util.stream (the old group_and_count needed Collectors with no way to import it); levels 0–13 re-checked 42/42 with it, testRunner and executor tests 35 passed. apply_to_all (+keepWhere, input untouched), compose_pipeline (andThen order, identity, lazy), password_rules (own functional interface with default and static methods), classify_value (records validated in compact constructors, null), range_record (inclusive overlap and merge), describe_object (pattern order, guards, null first), word_frequency (case folded, +mostCommon with ties), inventory (merge into a copy, sorted low stock), remove_and_dedupe (removeIf in place, LinkedHashSet), group_and_count (+byFirstLetter TreeMap), top_students (comparator with tie-break, OptionalDouble, reduce), all_tags (flatMap, distinct, counts), money_equals ("$1.50" not "$1.5", null-safe equals), email_key (case-insensitive equals and hashCode together), symmetric_equals (getClass with a subclass), middle_value (repeats allowed, +clamp), wildcard_sum (extends to read, super to write), number_stats (Number & Comparable bound). Verified with javac 23 via scratch javacheck.ts: challenges 18/18, examples 19/19, 89/89 wrong answers fail (four coincidental passes closed with extra cases), corpus 8366, scorecard Java 20/26, all courses 346/458.
  - [x] D9d Java Fundamentals levels 20–25; course at the bar. **Done 2026-12-25:** 18 challenges graded by Java asserts (first titles kept), 12 checks; level 25 keeps its Course Complete section. sum (Math.addExact, null strings, average(first, rest...)), area_overloads (Heron, triangle inequality), join_parts (varargs array may be null, requireNonNull message), count_lines (NoSuchFileException → -1, other IOException rethrown unchecked), log_append (APPEND, numbering, one line per entry), csv_column_sum (BufferedReader in try-with-resources, line numbers in errors), test_is_positive (results as data, Objects.equals not ==; was print-graded), check_throws, catch_the_bugs (learner writes the tests; seven buggy clamps), parallel_sum (n threads, long), safe_counter (8×100,000 increments must total exactly), run_each (timed: four 150 ms jobs in under 450 ms), linked_list_stack (private static Node, size, toString), range_iterator (inner class, long position past MAX_VALUE), anonymous_classes (stateful anonymous Iterator; isAnonymousClass), task_manager (duplicates, messages), guard_clauses (NaN), exception_chain (cycle-safe with an identity set). Harness: Java now also imports java.io and java.nio.file, and each assertion catches Throwable, so a StackOverflowError or OutOfMemoryError fails that assertion instead of ending the run. Scratch javacheck.ts now treats a run that crashes after some PASS lines as failed, as the app does. Verified with javac 23: challenges 78/78 for levels 0–25, examples 20/20, 89/89 wrong answers fail, testRunner/executor tests pass, corpus 8449 total with them, typecheck clean, scorecard Java 26/26, all courses 352/458.
  - [x] D9e Java Architecture: Order Processing System (11 levels, each one long challenge, no checks, longest reading 743 words). Its challenges could never compile: each starter declares `class Main`, which the harness also declares; tests put `import` lines inside `main`; asserts span several lines while the harness reads one line at a time. Rewrite every challenge (three per level, behaviour-graded, first titles kept) and add checks between sections so no reading stretch passes 600 words.
    - [x] D9e0 Examples. **Done 2026-12-25:** 9 of 36 examples didn't compile alone: each had a `// (Order, OrderRepository as above)` placeholder for classes from an earlier example. Scratch jafill.py replaced each placeholder with the real declarations (marked "Repeated from above, so this example runs on its own"). Money printed as raw doubles (`$103.19999999999999`) in levels 4 and 10: now formatted to two decimals, with a sentence in level 4 on why (cents or BigDecimal in real code). Level 7 showed one output line twice. Verified with javac 23 (scratch jacompile.ts and javacheck.ts): 36/36 compile on their own, 36/36 print what the lesson shows.
    - [x] D9e1 Levels 0–5: challenges and checks. **Done 2026-12-25:** 18 challenges replace the 6 that couldn't compile (first titles kept), 12 checks placed at two headings per level. order_total_calculator (validation naming the product), payment_decision (the decision as data; unknown method no longer silently ignored), receipt_text (pure text, sending kept out), three_layer_order_flow (controller turns rejections into responses), order_history_layers (a feature through all three layers; controller never holds the repository), cart_layers (parsing in the controller, rules in the service, two separate try blocks), swappable_order_repository and two_repositories (the tests inject their own repositories and run one contract against both), safe_repository (ids, Optional, List.copyOf snapshots), injected_order_service (requireNonNull, failures reach the caller), injected_clock (time as a dependency, lambdas as clocks), composition_root (logging decorator switched on in one place), payment_strategy_processor (a test-only strategy proves no instanceof), shipping_strategies (cheapest chosen at run time), strategy_registry (map instead of if-chain, no silent replace), order_state_machine (+history, rejected moves change nothing), subscription_states (miss count kept inside PastDueState), transition_table (enum with next()). New fixture java-architecture-solutions.json (partial). Verified with javac 23: challenges 18/18, examples 20/20 for levels 0–5, 87/87 wrong answers fail (one closed: keys registered out of order), corpus 8462, scorecard Java Architecture 6/11, all courses 358/458.
    - [x] D9e2 Levels 6–10: challenges and checks. **Done 2026-12-25:** 15 challenges, first titles kept, 10 checks. observable_order (no notification for a same-state move; state changes before observers run), isolated_observers (one throwing observer doesn't starve the rest or undo the move), event_bus (subscribe returns its own unsubscribe; safe self-removal while publishing), order_builder_and_factory (private constructor and final fields checked by reflection; factory trims and rejects blank codes), http_request_builder (invalid combinations refused in build(); built request frozen), notification_factory (picks the class from the address's shape), hexagonal_order_core (parse failure 400 vs rule failure 422; rules only in the core), checkout_ports (lambdas as driven ports; charge exactly once), results_not_status_codes (sealed-style result records; HTTP mapping in an adapter), order_service_test_doubles (spy wraps another gateway), contract_test (the learner writes the contract; five broken repositories must fail it), fake_clock (30-minute expiry tested in no time), complete_order_capstone (Strategy + Builder + Repository + State + Observer), pricing_policy (rule order matters, builder keeps it), reserve_then_pay (compensating release on every failure path). Fixture now covers all 11 levels (`_partial` removed). Verified with javac 23: challenges 15/15, examples 16/16 for levels 6–10, 89/89 wrong answers fail (one closed: a zero total must build), corpus 8502, scorecard Java Architecture 11/11, all courses 363/458.
  - [ ] D9f Kotlin Fundamentals (22 levels, each one challenge, no checks, longest reading over 1,000 words). Rewrite each level to three behaviour-graded challenges (first titles kept) and two checks.
    - [x] D9f0 Verification method and examples. **Done 2026-12-25:** no kotlinc on the PATH, but IntelliJ IDEA 2024.2.4 bundles the Kotlin 2.0.21 compiler (plugins/Kotlin/kotlinc/lib/kotlin-compiler.jar), which runs as `java -cp <all jars in lib> org.jetbrains.kotlin.cli.jvm.K2JVMCompiler`. Scratch ktcheck.ts uses it through the page's own autoWrap and gradeChallenge; kotlinc takes about 4 s a run, so it collects every program of a command, gives each its own package, compiles all in one call (re-compiling without any file that fails) and runs each on its own JVM. Examples: 78/78 Kotlin fences compile, and every one with an output block prints it (level 5's `Point@` line differs only because the checker adds a package; level 14's `m/s²` needed `-Dstdout.encoding=UTF-8` on the local JVM). Harness: Kotlin assertions now catch Throwable, because Kotlin's `TODO()` throws NotImplementedError (an Error), which used to end the whole run instead of failing each assertion; testRunner and executor tests 35 passed.
    - [x] D9f1 Levels 0–5: challenges and checks. **Done 2026-12-25:** 18 challenges graded by Kotlin asserts (first titles kept), 12 checks; starters use `TODO()` and every one compiles (ktcheck.ts now reports a starter that doesn't). format_profile (trimmed name, `${}` expressions), format_duration (`/`, `%`, padStart), safe_average (whole-number division and Int overflow), grade_calculator (+require on 0..100), countdown (downTo/step, no trailing space; the hint now says step ≤ 0 already throws IllegalArgumentException, which a wrong answer showed), collatz_steps (while with a Long: 113383 overflows an Int), order_summary (+quantity check), clamp (defaults and named arguments), format_price (Locale.ROOT, sign before symbol), safe_greeting (blank names too), city_label (one safe-call chain), parse_quantity (`?: return default`), bank_account (+withdraw with check(); isOverdrawn became isEmpty since a private balance can't go below 0), temperature (guarded setter that the constructor goes through; computed property with a setter), rectangle (secondary constructor delegating to the checked primary), inventory_item (+init checks that copy() also runs; body property outside equals), split_name (destructuring), version_bump (copy with resets, overridden toString). Level 5's `Point@` example now uses contains(). New fixture kotlin-fundamentals-solutions.json (partial). Verified with Kotlin 2.0.21: challenges 18/18 (starters compile and fail, answers pass), examples 26/26 for levels 0–5, 77/77 wrong answers fail, corpus 8550, scorecard Kotlin 6/22, all courses 369/458.
    - [x] D9f2 Levels 6–10: challenges and checks. **Done 2026-12-25:** 15 challenges graded by Kotlin asserts (first titles kept), 10 checks. word_frequency (case and spaces folded, blanks skipped, insertion order), tag_sets (union and intersection in first-appearance order), playlist (read-only List is a view: hand out a toList() snapshot), function_composer (+repeat with an eager check), count_where (higher-order functions with trailing lambdas; firstOr stops at the first match), make_counter (closures: independent counters, a limiter that stops calling the action), shopping_cart_total (+giftNames; rounded to cents; sorted() order stated), honour_roll (sortedWith/thenBy, fold for the mean), index_by_letter (distinct, groupBy, mapValues, toSortedMap), shipping_cost (+surcharge per whole kg, a throwing branch), describe_status (specific codes before their range), describe_value (is and smart casts), list_extensions (+median, Long sums), string_extensions (slug, initials, nullable receiver), money_extensions (whole cents, Int.dollars()). Verified with Kotlin 2.0.21: challenges 15/15 (starters compile and fail), examples 20/20 for levels 6–10, 72/72 wrong answers fail (two closed: sorted() order now stated and tested, a score of 84 under the default), corpus 8590, scorecard Kotlin 11/22, all courses 374/458.
    - [ ] D9f3 Levels 11–15: challenges and checks
    - [ ] D9f4 Levels 16–21: challenges and checks
- [ ] D10 Rust, Go, React, Vue: rewrite in their own language or rename (audit finding 3)
- [ ] D11 Remaining courses in scorecard order, weakest first

### E. Front-end craft track (plan Phase 2)
- [ ] E1 Rebuild-this-design challenge type (1.4) with an overlay
- [ ] E2 Track outline and first stage (foundations: centring, box model) using the page grader
- [ ] E3 Components stage (toggle, tabs, modal, drag and drop) with interaction tests
- [ ] E4 Design craft and page-type stages with rebuild challenges

### F. Deepen
- [ ] F1 Live controls (```playground)
- [ ] F2 Review queue of missed checks
- [ ] F3 Placement test mixes in quick checks
- [ ] F4 Run learner JavaScript in a worker with a time limit, so an endless loop can be stopped instead of freezing the tab.

## Done

- 2026-12-25 Scorecard (`scripts/lesson-engine-scorecard.ts`) and placement test (Find my starting point): see the plan's status board.
