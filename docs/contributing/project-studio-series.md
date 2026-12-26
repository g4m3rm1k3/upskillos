# Write a Project Studio series

Project Studio is the part of UpSkillOS where a learner builds a real project in a real folder on their own computer, one lesson at a time. The desktop app shows the lesson beside an editor and a terminal, and **Check my work** runs checks against the learner's actual files: does this file exist, does this command print that, do the tests pass, is it committed.

This guide is everything you need to add a series of your own. A working one-lesson series to copy is in [docs/templates/project-studio-series/](../templates/project-studio-series/README.md).

## Where things live

Everything is under `src/labs/project-studio/`.

| What | Where | Notes |
|---|---|---|
| A chapter | `tracks/<series>-<chapter>/` | A folder. Its name is the chapter's key and the learner's project key, so never rename it once published. |
| A lesson | `tracks/<series>-<chapter>/<CC>-<LL>-<slug>.md` | One Markdown file. It is found automatically; there is no list to add it to. The file name is the learner's progress key, so never rename it once published either. Lessons sort by file name. |
| Supplied files | `tracks/<chapter>/support/` | Files the lesson gives the learner (starter code, sample data, a test helper). |
| Your turn answers | `tracks/<chapter>/answers/` | Never shown to learners. The walkthrough test writes them. |
| Prediction scripts | `tracks/<chapter>/verify/` | Optional. Long `verify:` commands, run by the walkthrough test. |
| Walkthrough | `tracks/<series>.walkthrough.js` | What a learner does at each step, and the wrong answers each check must reject. |
| Walkthrough test | `<series>.desktop.test.js` | A few lines that hand your walkthrough to the shared runner, `walkSeries.js`, which walks the whole series in a temporary folder, as a learner would. |
| Registration | `series.js`, `learningProfile.js` | The series' name and chapter names, and who it's for. |

## Try a lesson first, in your drafts folder

In the desktop app, Project Studio has an **Open drafts folder** button at the foot of the course picker (choose the course name at the top left). It opens `Documents\UpSkillOS Drafts` on your computer. Any `.md` lesson you save there appears under the **Drafts** series as soon as you switch back to the app: no registration, no tests, no rebuild, and nothing in the repository changes. A folder inside it is a chapter of its own, and its `support/` folder holds the files its lessons' `support:` front matter names. A draft that can't be read shows up as a lesson saying what's wrong with it.

Drafts are for trying a lesson out. When it works, move it into the repository with the steps below.

## Private lessons, for apps that aren't open source

Lessons about a closed-source app must never enter this repository. In the desktop app, the **Open private lessons…** button, also in the course picker, asks for a folder on your computer, such as a private git repository of your own. That folder then shows in the picker as a course marked 🔒, named after the folder, and opens like any other course. It uses the same layout and lesson format as Drafts: loose `.md` lessons make the first chapter, each subfolder is a chapter, and a chapter's `support/` folder holds its supplied files. Lessons are read from the folder every time you switch back to the app.

The app remembers only the list of folders, in `%APPDATA%\UpSkillOS\private-lessons.json`, never their lessons. It refuses a folder inside the UpSkillOS repository, because anything there could be committed and published. With a private course open, **Show folder** opens it in Explorer, and **Remove from list** takes it out of the Series list and leaves its files alone. The code is `desktop/app/private-lessons.cjs` and `src/labs/project-studio/privateLessons.js`.

## Paste lessons from somewhere else, in the scrap folder

Lessons written outside the repository, by an agent in the browser for example, can be pasted into `src/labs/project-studio/scrap/`. A top-level folder there is a series in the **Series** drop-down, and a folder inside it is a chapter in the **Chapter** drop-down. Scrap lessons are loaded apart from `tracks/`, so they never change a built-in lesson or its tests, and they work in the browser build as well as the desktop app. [scrap/_AGENT-PROMPT.md](../../src/labs/project-studio/scrap/_AGENT-PROMPT.md) is a prompt to give the agent, with the whole lesson format in it, and [scrap/README.md](../../src/labs/project-studio/scrap/README.md) says where each file goes.

## Make a series in six steps

1. **Copy the template.** Copy `docs/templates/project-studio-series/myseries-basics/` to `src/labs/project-studio/tracks/<your-series>-basics/` and `myseries.walkthrough.js` to `src/labs/project-studio/tracks/<your-series>.walkthrough.js`. Replace `myseries` everywhere in the copies with your series key, a short lowercase word such as `chess`.
2. **Register the series** in `series.js`: add an entry to `SERIES` (the Frontier entry is a good model).

   ```js
   {
     key: 'chess',
     label: 'Build a Chess Engine',
     prefix: 'chess-',
     sharedProject: true,          // every chapter works in one project folder
     chapters: [
       ['chess-basics', '01 · The Board'],
     ],
     planned: 'Chapter 1 is written. The rest is planned in docs/chess-series-plan.md.',
   },
   ```

   Any chapter folder whose name starts with the prefix joins the series, so later chapters only need a line in `chapters`.
3. **Say who it's for** in `learningProfile.js`: one line before the `profiles` table, like the Frontier line. `level` is `beginner`, `bridge` or `advanced`, `maturity` is `in-development` until someone has reviewed it, and `audience` (over 40 characters) says what a learner should already know. `lessonQuality.test.js` fails until this exists.
4. **Write the lessons** (the next section).
5. **Copy the walkthrough test.** Copy the template's `myseries.desktop.test.js` to `src/labs/project-studio/<your-series>.desktop.test.js`. It's three lines that hand your walkthrough to the shared runner:

   ```js
   import { walkSeries } from './walkSeries.js';
   import { WALKTHROUGH } from './tracks/chess.walkthrough.js';

   walkSeries({ name: 'Chess', prefix: 'chess-', walkthrough: WALKTHROUGH, envPrefix: 'CHESS' });
   ```

   Then fill in the walkthrough file as you write each step.
6. **Run the checks** (see [Check your series](#check-your-series)).

## A lesson file

````markdown
---
title: 1.1 — A Greeting Program
track: Build a Chess Engine — The Board
trackOrder: 40
runtime: python
support: tests/conftest.py
---

The introduction: what this lesson builds and why it matters.

## A step's title

Text, then at most one file, then text explaining it.

```python file=greet.py
...the whole file as it should be after this step...
```

```check
run "python greet.py Ada" stdout="Hello, Ada!" label="greet.py greets by name" -- Save the file, then run it.
```
````

### Front matter

| Key | Meaning |
|---|---|
| `title` | Shown in the lesson list. Number it: `1.1 — …`. |
| `track` | On the **first lesson of each chapter** only: the chapter's title. |
| `trackOrder` | On the first lesson of each chapter: a number that places the chapter among all chapters. Pick an unused range for your series (Frontier uses `15`, `15.01`, `15.02` …). |
| `runtime` | What the **Run** button does: `python`, `cpp`, `java`, `dotnet`, or `none` for lessons with nothing to run. |
| `run` | Optional: the file **Run** runs. Without it, Run runs the current step's file. |
| `support` | Optional: a comma-separated list of files in the chapter's `support/` folder. They are created in the learner's project when they click a step's **Create provided …** button. |

### Steps

Each `##` heading is a step. A step's position is its progress key, so to add a step to a published lesson without moving the others, give it a key of its own: `## Title {#my-key}`.

**A step shows at most one file**, as a fence with `file=`:

````markdown
```python file=src/game/board.py
...
```
````

Write the **whole file** as it should be after the step. The app compares it with the learner's file and shows only the lines to add, delete or indent, so a three-line change to a long file reads as three lines. Small changes to a second file (a line in `.gitignore`, say) go in the text.

A step that hands the learner a file to read, not type, marks it `provided`. The **Create provided …** button writes it, along with every file in `support:`:

````markdown
```python file=tests/test_board.py provided
...
```
````

### Checks

A ```` ```check ```` fence holds one check per line. Everything after ` -- ` is the hint shown when the check fails, and `label="…"` replaces the generated description.

| Check | Passes when |
|---|---|
| `file <path>` / `dir <path>` / `missing <path>` | The file or folder exists, or doesn't. |
| `contains <path> "<text>"` / `lacks <path> "<text>"` | The file has, or doesn't have, the text. |
| `matches <path> "<regex>"` | The file matches the regular expression. |
| `run "<command>" [stdout="…"] [without="…"] [stderr="…"] [stdin="…"] [exit=N] [timeout=S]` | The command exits with code 0 (or `exit=N`) and, if given, prints the `stdout` text, doesn't print the `without` text, and shows the `stderr` text. `stdin` is typed into it. It runs in the project folder and is stopped after 60 seconds (or `timeout=S`). |
| `tests "<program>" [require="…"]` | A GoogleTest-style test program passes (C++). |
| `git-repo`, `git-commits <n>`, `git-clean`, `git-tracked <path>`, `git-untracked <path>`, `git-ignored <path>` | The project's Git repository is in that state. |
| `git-branch <name>`, `git-has-branch <name>`, `git-no-branch <name>`, `git-merged <branch> [into]` | Branches. |
| `git-remote [name]`, `git-pushed`, `git-config <key>`, `git-message "<text>"`, `git-tag <name>` | Remotes, pushing, settings, commit messages and tags. |
| `page <html file> "<JavaScript expression>" <expected>` | The page, loaded in a browser, gives that value. |

Prefer checks of **behaviour** (`run`, tests) over checks of **text** (`contains`). A `contains` check passes on code that doesn't work, so use it only for what a run can't show, such as "the magic number has a name".

When a step comes with a test file, run one part of it per check with `pytest -k <word>`. The word must start the names of the tests it means (`test_<word>…`), appear in no other test name in that file, and not appear in the file's name. `pytest -k` matches any part of a name, so `-k top` would also run `test_stops_at_the_top`.

### Predictions

A ```` ```predict ```` fence asks the learner to commit to an answer before running something:

````markdown
```predict
question: What does `python greet.py` print with no name?
choice: Hello, !
choice: An IndexError
answer: An IndexError
explain: sys.argv has only the script's name in it, so sys.argv[1] doesn't exist.
verify: python -c "..."
```
````

`answer:` repeats the right choice's text. With no `choice:` lines and a number for `answer:`, it's a number question (`tolerance:` optional). `verify:` is never shown: the walkthrough test runs it after the step, and the **last line it prints** must be the answer. `verify: script name.py` runs `verify/name.py` from the chapter folder inside the project. Ask only about things that come out the same on every computer.

### Hints

A ```` ```hints ```` fence gives help one rung at a time: `nudge:`, `concept:`, `shape:` and `answer:`, in that order, any of them left out. A rung can run over several lines. Code inside a rung uses `~~~` fences, because a ```` ``` ```` would end the hints fence.

### Your turn

Every lesson ends with at least one step whose title starts **Your turn**. It asks the learner to build something on their own, after the lesson has taught everything it needs. It has checks and a `hints` fence, and it **shows no code**: no `file=` fence, unless it's a `provided` file such as a test. Its answer goes in the chapter's `answers/` folder.

### Figures

A link to `#/look-up/calculator`, or to a page of the reference library such as `#/look-up/bytes?at=utf-8`, opens it beside the lesson without leaving it. The pages are listed in `src/data/referenceRegistry.js`.

A ```` ```figure ```` fence puts an interactive component in the lesson: `name: <module>/<Export>`, `caption:` and one line of JSON `props:`. Components live in `figures/*.jsx` and are registered in `figures/index.js`. A figure shows a mechanism the learner can drive; if a sentence or a table says it as well, use that instead.

These work in any series. Leave a prop out to get its default:

| Name | Shows | Props |
|---|---|---|
| `swe/Switches` | One byte as switches: what each is worth, and how each one doubles the patterns | `value`, `count` (1 to 8), `sizes` (show the slider) |
| `swe/PlaceValue` | Two places counting up, and what the carry is worth | `base` (10 or 256), `start`, `bases` |
| `swe/PackUtf8` | One character packed into UTF-8 bytes, one decision at a time | `char`, `editable` |
| `swe/Bytes` | Text, the bytes in the file, and what a reader makes of them | `text`, `written`, `read`, `readers` (`utf-8`, `latin-1`, `number`), `editable` |
| `swe/BitOps` | Two numbers as rows of bits to click, and what `&`, `\|` or `^` makes of each column | `a`, `b`, `op`, `width` (up to 8), `ops` |
| `swe/NamesObjects` | Names on the left, the objects they refer to on the right, after each line of a short program: aliases, changes in place, rebinding, shallow and deep copies. The learner can write their own lines | `lines` (Python or JavaScript assignments, lists, objects, `append`/`push`, `+=`, `list()`, `slice()`, `{ ...x }`, `copy.deepcopy()`), `editable` |
| `swe/NumberWheel` | Every pattern of a few bits round a wheel, read as unsigned or signed; says when adding 1 goes over the edge | `bits` (3 or 4), `start`, `signed`, `choose` (show the menu) |
| `swe/ByteOrder` | A file's bytes cut into numbers, by size, byte order and sign | `bytes`, `size` (2 or 4), `order` (`big`, `little`), `signed`, `sizes` |
| `swe/TruthTable` | A truth table filled in row by row; with `compare`, says whether the first and last columns mean the same, or the first row where they differ | `names`, `columns` (conditions in Python: names, `and`, `or`, `not`, `==`, `!=`, brackets), `compare`, `own` (a column the learner can retype) |
| `swe/PieceFits` | A piece asking to move on a small board, and which squares `every` or `some` looks at before it stops | `test` (`every` or `some`), `choose` (show the rule menu), `rows`, `cols`, `filled`, `piece` |
| `swe/StateMachine` | Input arriving in pieces, the state carried between them, the rule being used | `input`, `size`, `machine`, `counting`, `editable`, `forgetful` |
| `git/Graph` | A practice Git: commits, their parents, and the names that point at them, after each command. The learner can type their own | `before` (commands already run), `commands`, `editable`. It knows `commit`, `branch`, `switch`, `merge`, `rebase`, `reset`, `revert`, `tag`, `push`, `log` and `reflog`; it has no files, so no conflicts |
| `shell/Folders` | A practice terminal beside its folder tree | `tree`, `start`, `root`, `commands`, `goal` |
| `shell/PathSearch` | How the shell finds a program: folder by folder along PATH | `folders`, `command`, `tries` |
| `shell/EnvironmentCopies` | Settings, terminal and program each holding their own copy of a variable | `variable`, `value`, `program`, `fallback`, `saved` |

### Traces

A ```` ```trace ```` fence is a small example the learner can edit, run and step through line by line, watching the variables change. The first line gives the language (`python` or `javascript`) and a title; lines starting `> ` at the end are things to try:

````markdown
```trace python Two bytes, one number
total = 0
for byte in b"hi":
    total = total * 256 + byte
print(total)
> Change `b"hi"` to `b"ih"`. Is the total the same?
```
````

The example must stand alone: no files, no input, no installed packages. Keep it under about 15 lines, and use it for the idea, not for the project's own file. An endless loop is stopped after 2,000 steps. The **CodeLens** button opens the learner's version in the full debugger, and Back returns to the same step.

### Cards

A card fence breaks a step into the parts a learner looks for. The fence name is the kind, and the rest of the fence line is an optional title:

````markdown
```idea Interfaces
An interface lists what a class must be able to do, without saying how.
```
````

| Kind | Shows as |
|---|---|
| `why` | Why this step, now |
| `idea` | A new idea, defined before it's used |
| `think` | Questions to ask before writing code |
| `turn` | The learner's task |
| `expected` | What done looks like |
| `errors` | If it breaks (usually a table) |
| `deeper` | Extra depth, collapsed until opened |

Each kind of card has one colour, and the same colours are used across the lesson page so it can be scanned: blue for titles and goals, teal for ideas and code in the text, purple for questions, orange for your turn and key words, green for expected results and passed work, red for errors. `LessonBox.jsx` and `LessonPanel.css` hold them. Boxes have a coloured title bar and one outline, never a bar down the side.

A card's body is ordinary Markdown. Code inside a card uses `~~~` fences, as in hints.

Lessons get cards without fences too: the panel draws the lead-ins lessons already use as cards, labelled with the lesson's own words. **Build:**, **This step:**, **Check now:** and **Predict:** become a card of their own paragraph; **Understand:**, **How it works**, **What else, and why not**, **Build, on your own:**, **By the end you can:** and headings such as `### The story so far` take in everything up to the next lead-in, heading, interactive block or target file. The list is in `src/labs/project-studio/autoCards.js`. Only the drawing changes; the parsed lesson text stays as written. Cards are parsed by `src/labs/project-studio/blocks.js`, which is where the next interactive blocks are added.

### Quizzes

A ```` ```quiz ```` fence asks questions where every option has its own reason. A wrong pick shows why it's wrong and the learner tries again; the right pick shows every option's reason, so a lucky guess still teaches.

````markdown
```quiz
? Which collection keeps operations in the order Mastercam lists them?
- `HashSet`
  > A set has no order you can rely on, and it drops duplicates.
* `List`
  > A list keeps items in the order you add them.
> Operations run in sequence, so the order you read them in is the order they cut.
```
````

`? ` starts a question, and lines after it continue it (code uses `~~~` fences). `- ` is a wrong option and `* ` the right one. The indented `> ` line under an option is its reason. A `> ` at the start of a line is the question's point, shown once it's answered. Each question needs at least two options, exactly one right one, and a reason under every option that isn't repeated elsewhere in the quiz. Options are shown in a shuffled order that stays the same on every visit. Use a quiz to check understanding; use a prediction (above) before the learner runs something.

### Order and match

Two drag-and-drop blocks. An ```` ```order ```` block lists its items in the **right** order, and the page shuffles them. A ```` ```match ```` block has one `term = meaning` per line, and the page shuffles the meanings. Both need a title (what to do) and at least two different items. A `> ` line is the point, shown once everything is in place.

````markdown
```order Put the one-click pipeline in the order it runs
Read the report XML
Check every tool's feed rate
Save the job to the database
> You can't check what you haven't read, and you only save what passed.
```

```match Match each status code to when you send it
`200` = it worked, here's the data
`404` = nothing matches
> The code tells the client what happened before it reads a word.
```
````

The learner drags, or uses the ↑ ↓ buttons (order) or clicks a meaning and then a term (match), so both work on a touch screen and from the keyboard. **Check** marks each place right or wrong; a solved block is remembered.

## The walkthrough

`<series>.walkthrough.js` says what a learner does at each step, keyed by `"<chapter>/<lesson file name without .md>#<step title>"`. By default the walkthrough test types each step's file for you. An entry adds:

| Key | What it does |
|---|---|
| `run: [...]` | Commands the lesson tells the learner to type in the terminal. |
| `files: { path: content }` | Files the learner writes themselves, such as a Your turn answer: `answer('<chapter>', 'name.py')`. |
| `editFiles: { path: [[from, to], ...] }` | Small changes the text describes, made to a file as it is now. |
| `wrong: [...]` | Wrong answers. Each is tried on a copy of the project before the step, and every check whose index is in its `fails` list must **fail**. |

A wrong answer takes the same keys, plus `fails`, `edit: [[from, to]]` (the step's own file with one change), and `typeFile: true` (type the step's file after all). Give each check at least one wrong answer that it alone catches: a check that no wrong answer can fail isn't checking anything.

## Check your series

| Command | What it checks |
|---|---|
| `npx vitest run src/labs/project-studio --project unit` | Every lesson parses; every check, prediction and hint is well formed; the series is registered and labelled. About 30 seconds. |
| `npx vitest run src/labs/project-studio/<series>.desktop.test.js` | The walkthrough: the whole series built from an empty folder, every check passing, every wrong answer caught, every prediction's `verify` printing its answer. Windows only, as the lessons' commands are PowerShell; a series whose commands are zsh/bash passes `unix: true` to `walkSeries` and walks on macOS and Linux instead (`term.desktop.test.js`, `nvim.desktop.test.js`). |

A long series takes a while to walk. Set `<ENVPREFIX>_UNTIL=<lesson id>` to stop after a lesson, `<ENVPREFIX>_KEEP=<folder>` to keep the finished project, and `<ENVPREFIX>_START=<that folder>` with `<ENVPREFIX>_FROM=<lesson id>` to walk only the lessons from there on. A lesson id is `<chapter>/<file name without .md>`.

Then open the series in the desktop app and do a lesson yourself. The tests prove the checks are right; only a person can tell whether the lesson teaches.

## What a good lesson does

- **It builds one real project.** Each lesson leaves the learner's project working and a little bigger.
- **It explains before it asks.** Every idea a Your turn needs is taught in an earlier step.
- **Small steps.** A step changes a few lines and explains them, rather than handing over a whole file.
- **Predictions before running.** Asking "what will this print?" first makes the answer stick.
- **Checks catch wrong answers.** Write the wrong answers a learner is likely to try, and make sure a check fails on each.

[docs/standards/lesson-writing-standard.md](../standards/lesson-writing-standard.md) has the house style, and [docs/status/frontier-handoff.md](../status/frontier-handoff.md) shows how one series records its rules and progress between writing sessions.
