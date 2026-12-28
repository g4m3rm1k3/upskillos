# The two Project Studio courses: start here

Software Engineering and Build a Spreadsheet. Last updated 2026-12-27. Read this page, then only what the lesson you are writing needs.

## Where they stand

| Course | Written, to the bar, walked and pushed | Next |
|---|---|---|
| Software Engineering | stage 1, stage 2, and 03-01-01 to 03-04-03 (78 lessons) | **03-04-04 Enterprise patterns and anti-patterns**, then 03-05-01 onwards. Stage 3 is mapped: 20 of its 30 lessons are left |
| Build a Spreadsheet | sprints 0 to 11 (92 lessons) | sprint 12, after Software Engineering stage 3 |

**Order of work** (the owner asked on 2026-12-27 to go on with both courses while they learn):

1. **03-04-04**, then the rest of stage 3 in map order, lesson after lesson in the same session.
2. **Keep the challenges ahead of the owner.** At the start of a session, ask nothing and look at what they last said about their place (2026-12-27: doing 01-01-02). When they are in module 1.2, do 1.3 before the next new lesson, and so on. If they say the hints came too late or too soon, change the lead-up in the next module.
3. Spreadsheet sprint 12 after stage 3. Then agree the order with the owner: what is left is Software Engineering stages 4 to 10 (84 modules, not yet mapped into lessons) and spreadsheet sprints 12 to 26.

Byte and bit practice lives in From Codes Up (`src/labs/from-codes-up/byteDrills.js`), linked from 01-01-01 and the 1.3 lessons. Don't build a second one. `#/lab/project-studio?track=<track>&lesson=<track>/<file name>` opens a lesson, and `#/lab/from-codes-up?practice=<drill>` a drill.

The owner is working through the written lessons from 2026-12-26 to 2027-01-04. A real fault in one (a command that fails, a wrong statement) is fixed, checked and pushed without asking; otherwise leave them. No new audits. The format and the interface are approved and frozen.

## What to read for the next lesson

1. This page.
2. [swe-course-status.md](swe-course-status.md): sections 3 to 5, the lesson's row in section 6, the state of its projects in section 8 (Framework after 03-04-02, Board after 03-02-03, Ledger after 03-04-03, Blockfall after 03-03-02). Don't read the rest of it.
3. The module's entry in [software-engineering-curriculum.md](../plans/software-engineering-curriculum.md).
4. One finished lesson as the model: `03-04-01-making-and-wrapping.md` for C#, `03-02-02-layers-and-direction.md` for Python, `03-03-02-solid-and-when-classes-are-wrong.md` for Blockfall. It also has a challenge in the middle.

The owner wants the diagrams of real software engineering taught where they are used, for a capstone project as well (2026-12-27). Class diagrams: 03-03-01. ERD: 02-08-02. Sequence, component and state: 03-05-02. C4: 03-11-01. The figure `uml/ClassDiagram` (`figures/uml.jsx`) draws a class diagram from its props; use it in 3.4 for the patterns.

## 03-04-04, worked out but not written

It saves what 03-04-03 lets you choose: SPEC.md's F4, and N2 ("before the change or after it, never half done"), which says "Not yet met". Ledger's current code is `probe/state-after-03-04-03/ledger`; read `ui/sort.py`, `domain/sorting.py`, `domain/commands.py`, `storage/importer.py`, `storage/store.py` and `storage/locking.py`.

- **The problem to show first:** `data/inbox.csv` and `data/transactions.csv` must both change. Stop between the two writes: add first and a row is there twice, remove first and it's gone.
- **Unit of Work:** `with Unit(folder) as unit: unit.write(table, rows)`. It takes the lock and collects new contents. At the end it writes `*.new` files, then makes one small marker file with `os.replace` (the moment that counts), then replaces each table and deletes the marker. After a stop: with a marker, finish; without one, throw the `.new` files away. Good candidates for the challenge in the middle: the recovery, with a table of where the program stopped. Say what remains: `data/.lock` stays behind after a crash, and a reader can see a half-replaced state until the next writer recovers. A database does this properly (stage 7).
- **Repository:** `Books` has been one since 03-01-01; now it's named, with `MemoryBooks` as the reason it pays. **Service Layer:** `import_statement` is one; the saving is a second. **DTO:** `BankRow`, `Imported`. **Active Record or Data Mapper:** `CsvBooks` maps, `Transaction` doesn't know files; a small trace of both.
- **Six of the inbox's eleven rows are already in `transactions.csv`** (same date and amount: rent, market twice, power, pizza, phone). New are the three from October and the two coffees of 7 November. Saving must recognize a recorded row (a multiset difference on date and amount, as in `new_rows`), take it out of the inbox and not add it again. That's a plain function in the domain with its own test.
- **A saved row:** next free id, the sign flipped (`importer.py`'s comment), status `cleared`, the description as note. The account is chosen once for each save, since a statement belongs to one card. Rows without a category stay in the inbox. If the inbox changed since the window read it, refuse.
- **The window:** a Save button, a title that no longer says "nothing is saved", a button in `ui.window` that opens it, and October in the month list afterwards. Undo doesn't reach past a save: say why.
- **Anti-patterns (13 in the map):** judge a provided "pattern soup" with the question from 3.4.1, "which problem?", and tie each name to something the learner has met: the god file in 03-02-01, anemic models in 02-08-01, primitive obsession and `Money`, the singleton in 03-04-01.
- Add `'03-04-04': ['03-04-01', '03-04-02']` to `without` in `extras-03-04.mjs`, and `'03-04-04': '03-04-03'` for Ledger beside the Framework line in `start`. Afterwards make `versions/after-03-04` from Framework after 03-04-02 and Ledger after 03-04-04.

## What a lesson has to do

Every rule, number and formula says why it holds, with a small program to step through, a question before the answer, and something to break. `node scripts/check-lesson-bar.mjs <track>/<lesson>` measures the rest: 350 words at most between things to do, two traces or figures, four questions, a "Break it", 25 new lines at most in a step, a "Your turn" with hints. Add the lesson's id to `DONE` in `src/labs/project-studio/lessonBar.test.js`.

**The learner writes code in the middle of a lesson, not only at the end** (owner, 2026-12-27). The condition is that they understand what they're solving. Having copied code of the same shape before doesn't count. A challenge has, in this order:

1. The problem, seen in the project itself: run it and look at what is missing or wrong.
2. Why the piece they are about to write solves it, and what it gets and gives back.
3. A small case worked by hand, usually a table, and the Python or C# it needs that is new.
4. A stub that runs and gives a wrong answer, so the project works before and after. The solution is never in a `file=` fence, because the app would show it.
5. Hints from a question, to the idea, to the shape with its reasons, to the code with the likely slips. Early lessons give the shape generously. Later ones give less.
6. Checks that run the code, so any correct answer passes. The walk also tries the likely wrong answers and expects each to be refused.

The title starts with "Your turn"; an added step has a key (`{#write-measure}`), so saved progress stays where it was. Models: `01-01-02` (`write-measure`), `01-01-03` (`count-the-starts`), `01-01-04` (`write-feed`), with their entries in `walks/walk-module-01-01.mjs`. New lessons are written this way. The owner found 01-01-01 "really good" and asked for the rest to follow (2026-12-27). Finished lessons get one each, a module at a time, just ahead of where the owner is; never in a module they are in the middle of. **Done: 1.1 and 1.2. Next: 1.3.** In 1.2 they are `ask-what-you-meant`, the steps "Your turn: fix it, and prove it" and "Your turn: search every candidate line", and `write-can-move`. When a challenge replaces a finished block, look for the answer in the steps, tables and check labels *before* it and take it out.

## How to work

- Each lesson whole: write, check, walk, look, push. Then start the next one in the same session. A new session has to learn all of this again, so stop only when the conversation has become so long that starting fresh costs less, and bring this page up to date then (owner, 2026-12-27).
- Put the first lesson through on its own. Its walk is short, since it starts from the kept project.
- One heavy run at a time (walk, unit tests, build).
- No subagents, no reports per lesson in the chat.

## Tools

In the build folder, `Documents/swe-course-build/tools/lesson/`:

| Command | Does |
|---|---|
| `bash bartr.sh <track> "03-03-01"` | the bar, every Python trace's output, number questions without a check |
| `node jsone.mjs <track> "03-03-01"` | JavaScript traces, the app's stepper compared with Node ("DIFFERS" is a fault) |
| `python dup.py` | step titles that appear twice, and empty steps |
| `python checksmoved.py` | steps whose checks moved to another step |
| `node look.mjs <name> <track>/<file name>:<step>` | screenshots of steps in the app, light and dark; needs Vite on port 5199 |
| `bash shipf.sh "<message>" <paths>` | docs check and tests, then commits exactly those paths and pushes |

Walks: `node walks/walk-module.mjs <module>` in the build folder for Software Engineering (it starts from `versions/after-<module before>`; the latest is `after-03-03`). A third argument, `<step key>,<step key>`, walks only those steps in the folder the last walk left, after you've put the project back to how it was before them (`git reset --hard <commit>` in the walk's copy, with `GIT_CONFIG_GLOBAL` set to `probe/learner.gitconfig` and `GIT_CONFIG_NOSYSTEM=1`, or line endings make untouched files look changed): use it after a fix, since a whole C# lesson takes 5 minutes. In `extras-<module>.mjs`, `export const without = { '<lesson>': ['<earlier lesson>'] }` skips an earlier lesson of the module that this one doesn't build on. For the spreadsheet, start from the kept project instead of from lesson 0.1:

```text
SHEET_START=<Documents>/bootcamp-sheet/after-sprint-11
SHEET_FROM=spreadsheet-build/12-01  SHEET_UNTIL=spreadsheet-build/<full lesson id>
npx vitest run src/labs/project-studio/spreadsheetBuild.desktop.test.js --project desktop
```

## Easy to get wrong

- **Read the projects in `versions/after-<module>`, not in the build folder's `swe/`.** `swe/` is older than the upgraded lessons: its Blockfall still has faults that learners' copies don't.
- Run Vitest from `C:/Users/...` with a capital C.
- A short `SHEET_UNTIL` skips every lesson and still says passed. Use the full id.
- The app's terminal is Windows PowerShell 5.1, which removes double quotes inside a quoted `node -e` command.
- Don't commit `docs/porject studio lessons.md`, `docs/plans/cmm-lab-plan.md`, `docs/status/grapher-discrete-status.md` or `scripts/.gitprobe.tmp.ts`. They belong to other work.
