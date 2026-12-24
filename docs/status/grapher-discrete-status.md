# Grapher Lab Phase D (discrete mathematics): status and handoff

Plan: [../plans/grapher-discrete-plan.md](../plans/grapher-discrete-plan.md). Owner, 2026-12-24: "continue building and let's make sure it's amazing … make sure we have discrete math covered". Built without stopping; **Phase D is complete** (2026-12-24), not yet committed.

## How a module is added

- Steps go in `src/labs/grapher-lab/steps/<file>.js`, exported as one array. Import it in `curriculum.js` and append it to `STEPS` after `...extras`.
- A new project file needs a `FILES` entry and a `GROUPS` entry (its top-level names) in `layout.js`. The first step has `project: { title, text }`.
- Calculator commands: `COMMANDS` is replaced whole. Each module that adds commands exports `COMMANDS_<n>()`, the full list so far:
  - `COMMANDS_37` in extras.js;
  - `COMMANDS_38` in logic.js;
  - `COMMANDS_40` in integers.js;
  - `COMMANDS_42` in counting.js.

  The next module that adds commands builds on the latest one. Add a `COMMAND_HELP` entry in `help.js` for each new command; `help.test.js` runs its example.
- A try-it call that throws on purpose must throw a message that matches the allow-list regex in `curriculum.test.js` (the "runs its try-it calls" test). "inverse" and "cannot" were added this phase.
- Keep check and try-it calls cheap. `taylorCoefficients` is symbolic, and asking for more than about 6 terms ran the test worker out of memory.
- Check with `cd "C:/Users/g4m3r/Documents/open-calc" && npx vitest run src/labs/grapher-lab/curriculum.test.js`.

## What was built

| Phase | What |
|---|---|
| D1 | Module 38 Logic (logic.js, 9 steps); Module 39 Sets, relations and functions (sets.js, 8) |
| D2 | Module 40 Number theory and RSA (integers.js, 9); Module 41 Induction and recursion (recursion.js, 8) |
| D3 | Module 42 Counting (counting.js, 8); Module 43 Discrete probability (probability.js, 8) |
| D4 | Module 44 Recurrences and generating functions (recurrences.js, 7: linearRecurrence, recurrenceRoots, closedForm/Binet, matrixPower, divideAndConquer, seriesProduct, coinWays); Module 45 Graphs and trees (graphs.js, 9: graphFrom, degrees/adjacencyMatrix, walks, bfs, components, eulerKind, dijkstra, kruskal, colourGraph) |
| D5 | Calculator pages: 1.7 Logic and 1.8 Networks (`DiscretePages.jsx`, `discrete-pages.js`, `discrete-pages.test.js`).  Logic builds a truth table, says whether an argument is valid and marks counterexample rows, tests equivalence and gives each formula's kind.  Networks reads typed edges, draws them with a force-directed layout (name-sized pills, labels clear of the nodes) and runs Dijkstra, BFS, Kruskal, colouring and degrees/Euler with the learner's functions.  `COMMAND_HELP` entries for logic, gcd, lcm, mod, powmod, factor, isPrime, nCr and nPr. Four Help topics in a "Discrete maths" group, with loadable examples that `help-topics.test.js` runs. |
| D6 | `problems-discrete.js` (29 problems), `solutions-discrete.js` (hints and worked solutions), `practice-discrete.js` (12 generators, at least one per module, each checked against the reference engine) |
| D7 | Review: see below |

## Checks run (2026-12-24)

- `npx vitest run src/labs/grapher-lab src/styles/themeUse.test.js`: 11 files, 3549 tests passed.
- `src/routes.test.js` passed.
- `npm run names:check`: 0 undefined names.
- `npm run typecheck`: clean.
- `npm run catalog:check`: current.
- Browser review on the dev server, `#/lab/grapher-lab?tab=calculator`, with the reference engine, in light 1600×1000 and dark 1200×800:
  - **Logic:** every example, a bad symbol (`&`, reported with its line number) and a 5-letter, 32-row table that scrolls inside its own pane.
  - **Networks:** every example and every mode, a 14-city network with long names, and malformed edges reported with line numbers.
  - **Help:** loading the Networks and RSA topics.
  - **Keyboard:** Tab moves between the page tabs.

  Fixed during the review:
  - the mode list cut off its labels;
  - long names spilled out of the node circles;
  - side labels overlapped the nodes;
  - the circle layout tangled larger networks;
  - the Logic verdict sat below the fold at 1200×800, so it now sits above the table.
- Gaps:
  - Not reviewed with "My code" partway through the course. Each page names its missing function and the step that adds it, as the Phase P pages do.
  - The lesson pictures of Modules 44–45 were checked only by the curriculum tests' recording canvas, not looked at in a browser.

## After Phase D: comments in the code, CodeLens and connections (2026-12-24, uncommitted)

- **Comments in the code to type.** The "Write each line's note into the code as a comment" box is on by default, and its setting is saved as `codeComments`. Each line's explain note goes above that line as a `//` comment, wrapped at 64 characters, and Copy copies the comments too. The code is in `commented` in `lens.js`, and `CodePiece` in `index.jsx` uses it.
- **CodeLens on every step.** "See this code run in CodeLens" opens a "Before you open it" panel: what it runs, which earlier functions it includes, what to watch for, and the whole program. "Open in CodeLens" passes the program over through `sendToCodeLens`, and CodeLens's back link returns to the step.
  - `lensProgram` in `lens.js` builds the program: the `LAB_GIVES` stand-ins (view, canvas, a recording `ctx`), only the earlier functions the step needs, the step's own code with comments, and a `console.log` of one example.
  - `lens-calls.js` maps steps to a shorter example call (`CALLS`) and lists the steps whose every example passes CodeLens's 25,000-event limit (`LONG`). Those steps show a note. `lens.test.js` runs every step's program under CodeLens's own limits, so a new step fails the test until it runs or is listed.
- **Shared interpreter (`src/engines/js/interpreter/interpreter.js`), additive changes only:**
  - the remaining `Math` functions and constants;
  - `Boolean`;
  - `Error`, `TypeError`, `RangeError` and `SyntaxError`;
  - `Array.prototype.at`;
  - RegExp `test` and `exec`, and `String.match` returning a real array.
  - `npx vitest run src/engines/js src/labs/codelens` passed (315).
- **Connections.** Each step ends with a "How this connects" card:
  - `IDEAS` in `connections.js` holds 26 hand-written links of the same idea across subjects, for example De Morgan in logic and sets, Pascal and the binomial distribution, recurrence roots and ODE characteristic equations, and walks as matrix powers;
  - "Builds on" and "Used again in" are worked out from the function names the code uses;
  - `connections.test.js` checks that every link points at a real step.
- **Checks:**
  - grapher-lab suite with themeUse: 13 files, 3941 passed;
  - typecheck clean;
  - names:check found 0 undefined names.
  - Browser, light 1600×1000 and dark 1200×800, on step `gr-gt-walks`: the comments appear and can be switched off, the connection jump works, and CodeLens loaded `gr-lg-eval` and ran it to the end (297 steps).
  - The one page error, a localStorage SecurityError, comes from a sandboxed frame and appeared in earlier reviews too.
