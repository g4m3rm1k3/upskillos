# Software Engineering and Build a Spreadsheet: plan

Owner direction, 2026-12-26: make these two Project Studio courses exceptional. **Software Engineering** teaches how to think and decide. **Build a Spreadsheet** teaches how to build, from a terminal to a full product. Every lesson must teach, and be something you do, not only read and type. Neither course has been started by the owner, who has nine days off from 2026-12-26, will start at the beginning, and will improve the interface with us while going.

The separate apprenticeship is **postponed**. Don't build a new course, a simulated company or an apprenticeship mode.

The queue is section S of [lesson-engine-overhaul-status.md](../status/lesson-engine-overhaul-status.md). This file holds the decisions behind it. A new session reads both, then does the first unchecked item. It does not start with another audit.

## What was taken from the owner's GPT brief

The owner wrote a long brief with GPT and asked for it to be taken with a grain of salt.

**Taken:** the two courses and their different jobs; one shared set of interactive blocks; figures beside the text they explain; "build it, show the problem, show the mechanism, then name it"; commands explained part by part, for PowerShell and macOS; broken programs to diagnose; guidance that fades until the learner works alone; checks that accept other right answers.

**Changed:**
- *Audit everything first, against 25 criteria.* No. Repeated audits are what kept sending us back. Each lesson is checked once, when it is upgraded.
- *Its lists of about 200 visualisations.* A menu, not a to-do list. A figure is built when a lesson needs it.
- *Seventeen-part lessons and five depth levels.* The bar below is shorter, and the course's own depth tiers stay.
- *A notebook of commands and notes.* Useful, but after the first lessons are good. It is in the ideas list.
- *"Do not commit or push unless instructed."* The owner has asked for commits and pushes after each verified round.

## Why earlier sessions kept going back

- **Nobody had worked through a lesson before the next ones were written.** The 72 Software Engineering lessons were written between 2026-11-14 and 2026-11-19. Their code was tested by scripts, but no learner has tried one. Any problem with the format is therefore in all 72.
- **"Good" was never written as something a script can measure.** Each session read the lessons with its own idea of good, found different faults and changed them.
- **The interface came last,** so lessons were written to fit a narrow side panel of text beside an editor.

## Rules that stop it

1. **The beginning of both courses first.** The format is settled on a few pilot lessons, where changing it is cheap. Interface work before them is only what they need.
2. **The owner tries the pilots before any other lesson is changed.** This is the one planned stop. Their notes change the interface, the shared blocks or the bar below, once. Then the format is frozen.
3. **The bar is a script.** A lesson that passes it and its walk is done, and is marked done in the queue with its date.
4. **Done lessons stay closed.** A later session reopens one only for a named fault: a wrong fact, a check that passes or fails wrongly, broken code, or a note from the owner. "I would have written it differently" is not a fault. New ideas go in the list at the end of this file.
5. **A change to the bar applies to lessons not yet done.** Going back over finished ones needs the owner's agreement.
6. **One module per round,** committed and pushed when it passes.

## Findings from the first look (2026-12-26)

Read closely in Software Engineering: 01-01-01, 01-04-04 and the first part of 03-02-01. Measured: all 72 of its lessons and all 92 of Build a Spreadsheet.

- The explanations are sound and start from a real problem in a real project. Keep them. This is an upgrade, not a rewrite.
- No lesson has a figure, quiz, ordering exercise, matching exercise or CodeLens link. The studio already supports the first four.
- Lessons average about 4,300 words; the longest is 7,901. Predictions fall from about six per lesson in modules 1.1 to 1.3 to about two later on.
- Many steps ask the learner to add a large finished block of code, with the explanation in front of it. That is the "read and type" problem.
- Build a Spreadsheet has 92 lessons averaging about 1,100 words. It has 98 predictions, and no figures, quizzes, ordering or matching exercises, or CodeLens links.
- Small examples in the text can't be run where they stand. The CodeLens button works on the open project file only, and not on JavaScript, though CodeLens accepts JavaScript.

## Phase 1: the interface, light for now

- **Files (done 2026-12-26).** The explorer finds, creates, renames, moves and deletes files and folders, shows the files a lesson uses, and deletes to the recycle bin.
- **Room for the lesson.** The lesson can take most of the window for reading or for a large interactive block, and go back beside the editor for building.
- **Header.** Course, chapter and lesson easy to see and change, without taking two rows.

Everything else about the interface waits for the owner's experience of using it. Every Project Studio series uses these screens, so their tests run after each change. Check in dark and light, at 1440×900 and 1280×760, with the keyboard.

## Phase 2: blocks that make a lesson something you do

| Block | What the learner does | Built from |
|---|---|---|
| `trace` (new) | Runs and edits a small example in the text, steps through it, sees names and values change, or opens it in CodeLens and comes back to the same step | Lesson Engine's `RunExample.tsx`, `codelens/handoff.js` |
| Figures for software engineering (new `figures/swe.jsx`) | Steps through a mechanism one event at a time | the figure system; From Codes Up's `FlowStepper` and `Walk` as models |
| `quiz`, `order`, `match`, `predict` | Commits to an answer and gets a reason for each one | already there |
| Break it (a use of `check`) | Breaks working code on purpose, predicts the damage, then repairs it | already there |

A figure for the start of Build a Spreadsheet: a terminal with its folder tree beside it, showing the current folder, what a command changes, and how PATH finds a program.

Figures for Software Engineering, each driven by settings in the lesson so that many lessons share it: bytes and decoding; bits and fixed width; names pointing at objects; call stack; state machine; truth table; commit graph; which part depends on which; steps of a process.

Rules taken from From Codes Up: show the mechanism before naming it, step one event at a time, and give each colour one meaning (blue data, orange decision, red failure, green done).

## The bar

`node scripts/check-lesson-bar.mjs <track>/<lesson>` measures the first group and prints pass or fail for each lesson, with what is missing (the start of a name measures them all; `--summary` prints totals). A finished lesson is added to `DONE` in `src/labs/project-studio/lessonBar.test.js`, so a later change can't quietly break it. Two things it needs written a certain way: a lesson about a choice has `about: decision` in its front matter, and a break-it exercise says **Break it** or **Find the fault** in bold or in a title.

**Where the courses started (2026-12-26):**

| | Software Engineering (72) | Build a Spreadsheet (92) |
|---|---:|---:|
| Meet the bar | 0 | 0 |
| A stretch of reading over 350 words | 36 | 24 |
| Too few interactive pieces | 72 | 92 |
| Fewer than 4 questions | 52 | 91 |
| No break-it exercise | 72 | 89 |
| A step that adds more than 25 lines | 46 | 5 |
| No task with stepped hints | 0 | 0 |

**Measured**
- Something to do at least every 350 words of prose.
- At least two interactive pieces that show a mechanism (`trace` or figure), or one where the lesson is about a decision and has no mechanism.
- At least four predictions or questions, each with a reason for the answer.
- At least one "break it" or "find the fault" exercise.
- No code step adds more than about 25 new lines without being split.
- A task without instructions at the end, with hints that open one at a time.

**Proven by running**
- The lesson's walk passes: every check fails before its step and passes after it.
- Every shown output is what the code printed.
- `npx vitest run src/labs/project-studio --project unit` passes.
- The lesson is opened in a browser, and each interactive piece is used.

**Read once, by the session that did the work**
- Opens with a problem the learner can see. Says why before how. Each new term comes after the thing it names.
- **Every rule is derived, not handed over** (the owner, 2026-12-26: the lessons are for mastery). List each number, rule and formula the lesson uses and ask "why this and not something else?". The lesson answers from something the learner already knows, or says plainly that it is an agreement and who made it. A rule that comes back in a new place is named as the same idea. The questions make the learner use the reason, not repeat the rule. The sample is 01-01-01: why a byte stops at 255, why the next byte counts 256s, how é becomes two bytes.
- Facts worth looking up again go in the reference library, linked from the step (`#/look-up/<page>?at=<section>`); a step with arithmetic links the calculator (`#/look-up/calculator`). Both open beside the lesson.
- Ends with what this doesn't solve, which leads to the next lesson.

The numbers are a first setting. The pilots may change them; after that they are fixed.

## Phase 3: lessons, in rounds

**Pilots:**
- Software Engineering module 1.1: 01-01-01 to 01-01-04.
- Build a Spreadsheet sprint 0: 00-01 to 00-04 (folders and the terminal, programs and PATH, installing Node, running programs).

Then the owner starts, and their notes settle the format.

**After that, the two courses take turns,** one module or sprint per round, in course order, staying ahead of where the owner is. When the written lessons are done, new ones follow: Software Engineering from 03-02-03, and the spreadsheet's planned sprints from [its curriculum](spreadsheet-build-curriculum-improved.md) and [the bootcamp plan](bootcamp-series-plan.md).

**The courses link to each other** where one helps the other, and each still works alone.

Lesson ids and existing step positions never change, because saved progress depends on them. An added step uses `## Title {#key}`.

## Ideas for later

Add ideas here instead of acting on them during a round.

- A notebook in Project Studio: saved commands and notes, searchable, linked to the lesson they came from.
- One flagship figure for the formula language: characters, tokens, tree and result in step with each other.
- The dependency graph beside a live sheet, recalculating one cell at a time.
- Apprenticeship mode (postponed by the owner).
