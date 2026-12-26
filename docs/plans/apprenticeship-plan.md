# The engineering apprenticeship: plan

Owner direction, 2026-12-26: make one engineering apprenticeship the centrepiece of the desktop app. Build a Spreadsheet is the workplace, Software Engineering the mentor and theory, From Codes Up the "why, down to the hardware". Every lesson must teach, and be something you do, not only read and type. The owner hasn't started any of the lessons yet: the interface has to be good first.

The queue is section S of [lesson-engine-overhaul-status.md](../status/lesson-engine-overhaul-status.md). This file holds the decisions behind it. A new session reads both, then does the first unchecked item. It does not start with another audit.

## Why earlier sessions kept going back

- **Nobody had worked through a lesson before the next ones were written.** The 72 Software Engineering lessons were written between 2026-11-14 and 2026-11-19. Their code was tested by scripts, but no learner has tried one. Any problem with the format is therefore in all 72.
- **"Good" was never written as something a script can measure.** Each session read the lessons with its own idea of good, found different faults and changed them.
- **The interface came last,** so lessons were written to fit a narrow side panel of text beside an editor.

## Rules that stop it

1. **Interface first, then three pilot lessons, then the rest.** The format is settled on the pilots, where changing it is cheap.
2. **The owner tries the pilots before any other lesson is changed.** This is the one planned stop. Their notes change the interface, the shared blocks or the bar below, once. Then the format is frozen.
3. **The bar is a script.** A lesson that passes it and its walk is done, and is marked done in the queue with its date.
4. **Done lessons stay closed.** A later session reopens one only for a named fault: a wrong fact, a check that passes or fails wrongly, broken code, or a note from the owner. "I would have written it differently" is not a fault. New ideas go in the list at the end of this file.
5. **A change to the bar applies to lessons not yet done.** Going back over finished ones needs the owner's agreement.
6. **One module per round,** committed and pushed when it passes.

## Findings from the first look (2026-12-26)

Read closely: 01-01-01, 01-04-04 and the first part of 03-02-01. Measured: all 72.

- The explanations are sound and start from a real problem in a real project. Keep them. This is an upgrade, not a rewrite.
- No lesson has a figure, quiz, ordering exercise, matching exercise or CodeLens link. The studio already supports the first four.
- Lessons average about 4,300 words; the longest is 7,901. Predictions fall from about six per lesson in modules 1.1 to 1.3 to about two later on.
- Many steps ask the learner to add a large finished block of code, with the explanation in front of it. That is the "read and type" problem.
- Small examples in the text can't be run where they stand. The CodeLens button works on the open project file only, and not on JavaScript, though CodeLens accepts JavaScript.

## Phase 1: the interface

- **Reading room.** Each step picks its layout: *read* (lesson wide, editor hidden), *build* (lesson beside editor) or *explore* (one large interactive block). The learner can always override it, and the choice is remembered.
- **Course home.** One "Continue" action, the stages as a map, what each project can do so far, and lesson length shown honestly.
- **Lesson flow.** Clear step progress, one main action per step, results beside the thing that was checked, and long steps shown in parts.
- **Look.** Theme colours, one type scale and Linear Algebra Lab as the model. Desktop only, dark and light, 1440×900 and 1280×760, keyboard included.

Every Project Studio series uses these screens, so their tests run after each change and one lesson from another series is opened too.

## Phase 2: blocks that make a lesson something you do

| Block | What the learner does | Built from |
|---|---|---|
| `trace` (new) | Runs and edits a small example in the text, steps through it, sees names and values change, or opens it in CodeLens and comes back to the same step | Lesson Engine's `RunExample.tsx`, `codelens/handoff.js` |
| Figures for software engineering (new `figures/swe.jsx`) | Steps through a mechanism one event at a time | the figure system; From Codes Up's `FlowStepper` and `Walk` as models |
| `quiz`, `order`, `match`, `predict` | Commits to an answer and gets a reason for each one | already there |
| Break it (a use of `check`) | Breaks working code on purpose, predicts the damage, then repairs it | already there |

First figures, each driven by settings in the lesson so that many lessons share it: bytes and decoding; bits and fixed width; names pointing at objects; call stack; state machine; truth table; commit graph; which part depends on which; steps of a process.

Rules taken from From Codes Up: show the mechanism before naming it, step one event at a time, and give each colour one meaning (blue data, orange decision, red failure, green done).

## The bar

The script measures the first group and prints pass or fail for each lesson. It is written in phase 2 and run on every upgraded lesson.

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
- `npx vitest run src/labs/project-studio --exclude "**/*.desktop.test.js"` passes.
- The lesson is opened in a browser, and each interactive piece is used.

**Read once, by the session that did the work**
- Opens with a problem the learner can see. Says why before how. Each new term comes after the thing it names.
- Ends with what this doesn't solve, which leads to the next lesson.

The numbers are a first setting. The pilots may change them; after that they are fixed.

## Phase 3: lessons, in rounds

Pilots: **01-01-01** (bytes and meaning), **01-04-04** (invariants, in the browser game) and **01-08-01** (commits as a graph). They cover Python, JavaScript and Git. Then the owner tries them.

After that, one module per round in course order: the rest of 1.1 to 1.12, then 2.1 to 2.11, then 3.1 and 3.2. New lessons follow from 03-02-03 on, written to the frozen format from the start.

Lesson ids and existing step positions never change, because saved progress depends on them. An added step uses `## Title {#key}`.

## Phase 4: the workplace

Build a Spreadsheet gets the same upgrade, sprint by sprint, then its planned sprints are written. A sprint opens the theory lesson it needs and returns to the same place.

## Phase 5: apprenticeship mode

- **An assignment** has a client message, an investigation with the mentor, the spreadsheet work, the theory, the "why" down to the hardware, and a professional delivery: tests, commit, review, an explanation for the client and a notebook entry.
- **Around it:** a competency map, an engineering notebook, reviews, incidents, and rotations such as a customer API, a Linux server, a data migration, performance and support.
- **First version:** three assignments, start to finish, using lessons that are already done. The owner tries it, and only then does it become the first screen of the desktop app.

It links existing lessons. It does not copy them into a new course.

## Ideas for later

Add ideas here instead of acting on them during a round.
