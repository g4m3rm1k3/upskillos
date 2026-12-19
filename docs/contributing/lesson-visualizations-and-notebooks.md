# Visualizations and notebooks in a lesson

How an interactive block gets from a lesson file onto the page, what shape it
has to be in, and the two ways it can fail without telling you.

Companion to [lesson-writing-standard.md](../standards/lesson-writing-standard.md), which
covers what a good lesson *says*. This covers what makes the interactive parts
actually appear.

## The one rule

> **A visualization entry needs an `id`, and everything it wants to configure
> goes in `props`.**

Everything below is a consequence of that.

## How an entry is resolved

`normalizeViz()` in [src/components/lesson/MicroCycleLesson.jsx](../../src/components/lesson/MicroCycleLesson.jsx)
is the gate:

```js
function normalizeViz(v) {
  if (!v) return null
  const id = v.id ?? v.vizId
  if (!id) return null                 // ← no id, entry discarded entirely
  return {
    id,
    initialProps: v.initialProps,
    props: v.props ?? v.visualizationProps ?? {},
    title: v.title,
    caption: v.caption,
    mathBridge: v.mathBridge,
  }
}
```

**Six fields survive. Anything else you put on the entry is dropped.**

| You wrote | What happens |
|---|---|
| `id` or `vizId` | kept — and required. Missing it discards the whole entry |
| `props` or `visualizationProps` | kept, and passed to the component as `params` |
| `initialProps`, `title`, `caption`, `mathBridge` | kept |
| `type` | **dropped.** Harmless, but it is not what selects the component — `id` is |
| `cells` | **dropped.** This is the one that bites |

## The failure that does not look like a failure

```js
// WRONG — and it renders a perfectly good notebook full of someone else's code
{
  id: 'PythonNotebook',
  type: 'PythonNotebook',
  cells: [ /* your cells */ ],        // dropped by normalizeViz
}
```

`PythonNotebook` reads `params.initialCells`. Finding none, it falls back to
its own `STARTER_CELLS`. So the page shows a working, running notebook —
containing the component's default demo content instead of yours.

There is no error. Nothing is red. The lesson looks finished.

```js
// RIGHT
{
  id: 'PythonNotebook',
  title: 'Optional heading',
  caption: 'Optional line underneath',
  props: {
    initialCells: [
      { id: 1, cellTitle: '...', prose: ['...'], code: 'import numpy as np' },
    ],
  },
}
```

**This affected 58 lessons** — the whole `physics/2-vectors-*` chapter among
them — and neither checker caught it. See "What the checkers do not catch".

## Where cells may live

Four locations are understood, and they are equivalent as far as the cells
themselves go:

```text
intuition.visualizations[]      a notebook inside the intuition section
math.visualizations[]           pulled out and rendered AFTER the examples,
                                in the labs area — see LAB_VIZ_IDS
notebooks.python                the physics-course shape
notebooks.matlab                same, for OpenMatNotebook
```

`LAB_VIZ_IDS` in `MicroCycleLesson.jsx` is `PythonNotebook`,
`OpenMatNotebook`, `GcodeNotebook`. A notebook in `math.visualizations` is
moved to the labs section so it does not interrupt the middle of the lesson;
one in `intuition.visualizations` renders in place.

In every case the cells go in `props.initialCells`.

### A cell

```js
{
  id: 1,                          // optional; generated if absent
  cellTitle: 'What this shows',   // heading above the cell
  prose: ['A paragraph.', 'Another.'],
  code: 'import numpy as np\nprint(np.arange(5))',
  language: 'python',             // default. 'matlab' for OpenMatNotebook
}
```

**Cells in one lesson share a namespace and run in order**, so a later cell
can use what an earlier one defined. Both the app and
`scripts/check_python_cells.mjs` behave this way.

### What Pyodide has

`numpy`, `pandas`, `scikit-learn`, `matplotlib`, `scipy`, plus the standard
library. `micropip` can install more at runtime. There is **no** `vtk`,
`pyvista` or `trimesh` — anything needing a compiled native extension outside
Pyodide's list is unavailable.

### Uploading a file

`PythonNotebook` writes uploaded files into Pyodide's virtual filesystem at
`/home/pyodide/uploads`, so a cell can open one by path like any local file.
Nothing leaves the browser. That is what makes a lesson able to work on the
learner's own data — a CSV, or a 100,000-triangle STL — rather than a toy.

## Interactive cells that are not notebooks

These live in the lesson's `cells:` array — the linear reading view — not in
`visualizations`. Different mechanism, no `normalizeViz` involved.

### A live sandbox

```js
{
  type: 'js',
  instruction: '### Markdown above the sandbox',
  html: '<canvas id="cv" width="300" height="300"></canvas>',
  css: 'body{margin:0;background:#0a0f1e}',
  startCode: 'var ctx = document.getElementById("cv").getContext("2d");',
  outputHeight: 400,
}
```

Runs in an iframe. `three` is a dependency of the app, and a sandbox can pull
it from a CDN with an import map if the cell needs 3D.

### One the learner has to complete

```js
{
  type: 'coding',
  instruction: '### 🎯 Challenge: ...',
  html: '...', css: '...',
  startCode: '// TODO 1: ...',
  check: (code) => /someRequirement/.test(code),
  successMessage: '✓ ... and why it worked',
  failMessage: 'Which specific thing to look at',
  outputHeight: 320,
}
```

`check` receives the learner's source as a string. Two things worth doing:

- **Check the thing, not a keyword.** Parsing out the array they wrote and
  testing its contents beats `/TRIANGLES/.test(code)`, which passes on a
  comment.
- **Make `failMessage` diagnostic.** "Check all three TODOs" is useless;
  "12 triangles, 36 indices, every index 0–7" tells them which one is wrong.

#### Saying *why* it failed

A boolean can only turn the bar red. `check` may instead return
`{ pass, message }`, and `JSNotebook` renders the message under the bar:

```js
check: (code) => {
  const no = (message) => ({ pass: false, message });
  if (tris.length !== 12) {
    return no(`Found ${tris.length} triangles, not 12. Six faces, two each.`);
  }
  // ... one branch per way of getting it wrong ...
  return { pass: true };
},
```

Returning a plain boolean still works exactly as before, so no existing
challenge needs changing. Reach for the object form as soon as a check is
strict enough that a red bar would leave the reader hunting one digit — which
is most checks worth writing.

A message should name what is wrong and leave the fix to them. "Corner 7 never
appears" is right. "Change line 9 to `[3,4,7]`" is not; that is the answer.

Mind the difference between the two fields: `failMessage` is fixed text shown
on every failure, and `message` is computed from what they actually wrote. Both
can be present — the banner shows `failMessage` first, then the message.

`src/courses/mesh-engine/1-mesh-foundations/001-what-a-mesh-is.js` is the
worked example. It rejects the wrong triangle count, an out-of-range index, an
unused corner, a degenerate triangle, a repeated triangle, a triangle slicing
through the solid, a missing face, and two triangles that overlap a face
instead of tiling it — each with its own sentence.

### Questions and page checks in a JavaScript notebook

A `JSNotebook` cell (`props.lesson.cells`) has the sandbox's fields and these:

| Field | What it does |
|---|---|
| `explanation` | The answer to the question the `instruction` asks. The learner can open it only after running the cell, so don't put the answer in the `instruction`. |
| `plainPage: true` | Runs the cell in a page with no CSS of the app's. Use it when the lesson is about CSS. |
| `solutionHtml`, `solutionCss`, `solutionCode` | What "Show solution" puts in each editor. Leave out the ones that don't change. |
| `checks` | For a `type: 'challenge'` cell about HTML or CSS: what the page must do. |

Each check reads the finished page, so every right way to write it passes:

```js
checks: [
  {
    label: 'In the narrow room it is as wide as the room, 160px',
    test: ({ box }) => box('.narrow .card').width === 160,
  },
],
```

`test` gets `$(selector)` for an element, `style(selector)` for its computed
style and `box(selector)` for its rectangle. It is copied into the page, so it
can't use anything else from the lesson file. The learner sees every `label`
with ✓ or ✗. `scripts/run_js_cells.mjs` fails when the solution misses a check
or the starting code already meets them all. Worked example:
`src/courses/css-masterclass/1-the-box-model/001-dimensions.js`.

### SQL notebooks

A `SQLNotebook` cell (`props.initialCells`) has an `id`, a `label` and its `sql`, and these:

| Field | What it does |
|---|---|
| `setup: true` | Makes the lesson's tables. It runs when the notebook opens, and on every new database. |
| `expectsError: true` | The cell is meant to stop with an error, and the notebook says so. |
| `type: 'challenge'` | Adds a Check button. It needs a `task` (Markdown) and a `solution`. |
| `verify` | For a challenge that changes the database: SQL that looks at it afterwards. Its last table is compared. |

Check runs the learner's SQL and the `solution` on two new databases and compares the last table of
each, so every query with the right rows passes. The order of the rows counts when the `solution`
has an `ORDER BY`. A `verify` can try bad rows with `INSERT OR IGNORE` and show which ones got in.
Worked example: `src/courses/sql/1-sql-zero-to-mastery/024-constraints.js`.

A solved challenge, in SQL or JavaScript, is saved with the lesson's progress. It is saved under the
cell's `id`, so don't change the `id` later.

## What the checkers do not catch

| Checker | Catches | Misses |
|---|---|---|
| `validate-lesson-schema.mjs` | the lesson survives the builder's load/save round-trip | anything inside a visualization entry |
| `check_python_cells.mjs` | every Python cell runs under Pyodide | **where the cells live** |
| `check_js_cells.mjs` | every `startCode` and `solutionCode` parses, via acorn | whether it works — it is not run |
| `run_sql_cells.mjs` | every example runs in SQLite, with an error only where it is expected, and every challenge's solution passes its own check | whether the question is clear |
| `run_js_cells.mjs` | every example runs in a browser without an error, and every challenge's solution passes its own check | whether the picture it draws is right |

### Run the JS checkers. They catch the escape bug.

A sandbox cell's code is a string inside a template literal, so escapes go
through twice. The standard failure is losing a backslash:

```text
in the file       '...' + x + '\n' +
                                 ^ one backslash

what the cell     '...' + x + '
actually gets     ' +
                  ^ the template literal turned it into a REAL newline,
                    and it landed inside a single-quoted string
```

The file needs \`\\\\n\` so the template literal yields the two characters
backslash and n. With one backslash it inserts a real newline, and the cell
throws at runtime inside an iframe — where the only way to find out is to
open the lesson.

```
node scripts/check_js_cells.mjs --files <file>
```

reports it as `Unterminated string constant` with a line and column. It is
cheap, and it is the difference between finding this in one second and
finding it by accident. Then run the cells:

```
node scripts/run_js_cells.mjs --files <file>
```

Write `???` where the learner fills in a blank. If a challenge is to fix a
syntax error, give the cell `startsBroken: true`, or the checker reports it. It also reports a name that
nothing defines, such as a function called by `onclick="draw()"`: the cell's code runs inside a
function, so write `button.onclick = draw` in the code, or `window.draw = draw`. A cell that uses a
missing name to show the error lists it: `undefinedOnPurpose: ['inner']`.

`check_python_cells.mjs` finds cells by walking for any array named `cells`
**or** `initialCells`, anywhere in the object. So a notebook with its cells in
the wrong place still gets executed in CI and still passes — while rendering
nothing on the page. That is exactly how 58 lessons shipped broken.

If you are adding a notebook, the test is not "does CI pass". It is **open the
lesson and look at it.**

### What the Python checker expects

`npm run check-code:python` runs every lesson's cells in about two minutes. A cell may stop with
an error only if:

- **the learner has to complete it**: it has a `challengeType`, or its code has a blank (`___`), a
  `TODO` or a `pass`. Its strings and brackets must still be right. If the task is to fix a syntax
  error, add `startsBroken: true`;
- **the error is the point**: add `expectError: 'TypeError'`. The notebook then shows the error as
  a demonstration, and the checker wants that error and no other.

A cell may not run for more than 30 seconds: it would freeze the learner's page. Cells of other
notebooks, such as `OpenMatNotebook`, are left out.

In a template literal, write `\\n` for a line break inside a Python string. A single `\n` breaks
the string over two lines, and Python can't read it.

## Fixing an existing lesson

```
node scripts/fix-notebook-cells.mjs --dry     # what would change
node scripts/fix-notebook-cells.mjs           # apply, then verify by import
```

It moves a notebook entry's `cells:` into `props: { initialCells: }`. It
deliberately **does not reindent** — cell bodies are template literals holding
Python, and shifting them two spaces is an `IndentationError`.

## Videos

A lesson names its videos in a top-level list, and the video window shows them first, under "For this lesson":

```js
videos: [
  { title: 'TR-11 — Distance in a Plane', url: 'https://www.youtube.com/embed/Cy90jWCrPfo' },
],
```

Write one video a line, as above: `src/courses/videoCatalog.test.js` checks each line. Videos for the whole course go in the course's `videos.json`.

## Checklist for a new interactive block

- [ ] The entry has an `id`, and it matches a registered component
- [ ] Everything configurable is inside `props`
- [ ] For a notebook: cells are in `props.initialCells`, not `cells`
- [ ] Each cell has `code`, and `prose` that says what to watch for
- [ ] `node scripts/check_python_cells.mjs --files <file>` runs them
- [ ] `node scripts/validate-lesson-schema.mjs <file>` passes
- [ ] **You opened the lesson in the browser and saw your own content**

That last one is not ceremony. It is the only check that catches the failure
this document exists for.

## A terminal practice with goals

In the Git and command-line courses a lesson can open a small project that has a problem in it, with goals that are ticked when the project is in the right state. The lesson only names the practice:

```js
{ id: 'GitTerminal', title: 'Settle a conflict', props: { practice: 'conflicts' } }
```

The practices are in `src/courses/git/practices/` and `src/courses/command-line-interface/practices.js`. Each one has:

- `files`, and for Git a `setup`: commands that run when it opens.
- `goals`: each has a `text`, a `hint`, and `done(git)` or `done(shell)`, which looks at the state and not at what was typed, so any way of getting there counts.
- `solution`: commands that reach each goal in turn. The tests beside the practices run it and check that each goal is unreached before its commands and reached after them.

After adding one, run `npx vitest run src/courses/git src/courses/command-line-interface`. `GitWorkspace` (the editor) and `GitKrakenView` (the graph) show the same repository when they name the same practice.

The PLC course works the same way with ladder programs that the learner writes: `{ id: 'PLCLadderPractice', initialProps: { practice: 'seal-in' } }`. Its practices are in `src/labs/plc-lab/practices.js`, and the PLC lab lists them too. In place of goals they have `checks`: steps that set inputs, let the PLC run and say what the outputs should be. `wrong` lists programs people write by mistake, and the test proves that the checks catch them. Run `npx vitest run src/labs/plc-lab`.

The C++ course runs real C++, compiled by wandbox.org. `{ id: 'CppLab', props: { program: 'loops/nested' } }` shows `src/courses/c-plus-plus/programs/loops/nested.cpp`; `nested.out.txt` beside it is what it prints, and `nested.in.txt`, if there is one, is what it reads. `{ id: 'CppPractice', props: { practice: 'loops' } }` asks the learner to write the code. Practices are in `src/courses/c-plus-plus/practices/`, one for each lesson: a `task`, `start`, `solution` and `checks`, where a check compares a C++ expression (`got`) with the right answer (`want`). `src/engines/cpp/checks.js` explains the fields. Run `node scripts/run_cpp_programs.mjs <lesson>`, which needs g++ on your machine.
