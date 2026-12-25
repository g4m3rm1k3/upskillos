# From Codes Up: plan and status

The plan for the From Codes Up lab (`src/labs/from-codes-up/`), so any session can carry on without the chat
it came from. Read all of it before writing a lesson. Update the status board when a lesson or a piece of the lab
is finished.

## What, why, and for whom (owner, 2026-12-24)

- **What:** one lab that takes a learner from "how can a lamp carry a letter?" to understanding software and
  computers from the lowest level to the highest. Nand2Tetris meets Petzold's *Code* meets the other famous books
  (Code Complete, SICP, CS:APP, OSTEP, DDIA, Crafting Interpreters), but fun and interactive.
- **The model:** one growing system the learner builds. Each stage ends when what they built hits a limit, and
  that limit is the next stage's question. Maths arrives when a build needs it.
- **Audience:** the owner first, written so others can follow. Assume the reader can program a little in
  JavaScript (variables, loops, functions, objects). Assume **nothing** about computing, electronics or maths.
- **Build it, then name it (owner, 2026-12-24: "how is gate just a term").** An idea like a gate, a latch, a
  register or a stack is a *machine*, not a word. A one-line definition teaches nothing. The learner builds the
  thing from parts they already understand, watches how it works inside (what moves, what flows, in what order),
  tries every case, and only then is it given its name. The name labels something they already know. No lesson
  title or question uses a name before the lesson has built the thing it names.
- **Language:** JavaScript throughout. The owner doesn't know .NET; the browser runs JavaScript instantly. The
  machine, assembler, compiler, kernel and database are all built in JavaScript, running on a machine the learner
  built in JavaScript.

## How a lesson is written

Taken from the owner's hand-made lessons (`Documents/lessons/html/simple/00-series-map.md`), combined with the
hands-on Lesson Engine and Grapher Lab's interactivity:

- **Every widget steps through its mechanism (owner, 2026-12-24: "deepen everything, interactively; I come up to
  gates and I step through them working").** Not only the code: every device and idea has a step mode that
  walks its inner workings one event at a time (key closes → current flows → coil magnetises → arm beats spring
  → contacts close → next loop powered). Learners can also drive it freely. This applies to everything, every
  stage, not to a chosen few.
- **Real-world, not a toy (owner, 2026-12-24).** Use the drawings engineers use: proper flow charts, UML
  (class, sequence, state diagrams once code has structure), circuit **schematics** with standard symbols (cell,
  switch, coil, contacts, lamp, ground, ammeter) beside the physical view, timing diagrams, truth tables, memory
  maps. Nothing is skipped as a term, nothing is only described, and **no code is copied**: the learner types
  every line (no "insert it for me"; Reset to the start of a lesson is the only recovery). "Make this the best lab
  we have."
- **Mechanism before name.** Every new idea is built and seen working before it is named, and its explanation
  says *how* it works (what happens inside, step by step), not just what it is called or what it does.
- **Comments in the code carry the reasoning,** read as the line is typed. Short notes beside each piece say what
  is new in plain words (a keyword, a method, a symbol), not what the code already says.
- **Whiteboard notes** (`board`) open a lesson: the problem, an analogy, the definitions.
- **Play first:** every lesson has a live widget, interactive like Grapher Lab (drag, press, type, watch). It runs on
  the lab's reference code until the learner's own code passes that lesson's checks, then on theirs.
- **A fixed flow chart** steps through the hardest function: blocks never move or change; the running block lights
  up, the path taken stays lit, values change only in a panel beside it.
- **Colour has one meaning:** blue data, orange a check or decision, red a refusal or failure, green done.
- **Your turn** uses only what came before (a `know` line covers any small fact it needs), with a hint and a
  solution. **Check yourself:** every answer says why.
- **Limit:** what the build can't do, which is the next lesson's question.
- Comments wrap at about 67 characters, code at about 72.

## How the lab works

- Three panes, like Grapher Lab: curriculum | lesson | workbench (editor on the learner's `codes.js`, checks,
  console, try-it calls).
- Reuses Grapher Lab's runner (`sandbox.js`, `runner-core.js`, `modules.js`), editor (`code.jsx`) and value view.
- Lesson content is data in `steps/stageN.js`; the reference project at any lesson is every earlier lesson's pieces
  and turn solutions joined in order (`curriculum.js`). A test runs every lesson's checks against its reference.
- Progress (passed lessons) syncs to the account (`oc-from-codes-up`, merged newest-wins); the code stays local.

## The stages

Each stage: question, new ideas, build, gate (pass without help), limit. Lessons are outlines until written.

| Stage | Question | Build |
|---|---|---|
| 0 Codes | How can a meaning travel as a signal? | Lamp code, Morse, Braille, measuring, telegraph, relay |
| 1 Logic | How can matter make a decision? | Switch circuits, gates from relays, any truth table as gates, binary, an adder |
| 2 Memory and a processor | How can a machine remember and follow instructions? | Latches, registers, RAM, a clock, a small CPU |
| 3 Assembly | How can text become machine action? | An assembler for the CPU; the call stack |
| 4 Languages | How can a language express ideas the hardware lacks? | A tokenizer, parser, interpreter, then a compiler to the CPU |
| 5 Speed | Why are some solutions vastly faster than others? | Data structures, a garbage collector, measured speedups |
| 6 Operating systems | How can many programs share one machine safely? | A small kernel: processes, scheduling, memory protection, files |
| 7 Storage | How does information survive failure? | A storage engine: log, B-tree index, transactions, recovery |
| 8 Networks (deeper path) | How can machines that fail still cooperate? | Packets, a protocol, a replicated store |
| 9 Large systems | How do you change a large system without breaking it? | A refactor, property tests, a specification |
| 10 Space and motion | How can numbers describe shape and motion? | Vectors, a geometry kernel, a physics simulation |
| 11 Parallel | How do you use thousands of processors at once? | A GPU renderer or solver (WebGPU) |
| 12 Learning | How can a program learn a rule from examples? | Automatic differentiation, a neural network |
| 13 Products | What do people need, and will they pay? | Interviews, interface, deployment (written exercises) |
| 14 Invention | What can nobody do yet? | Reading papers, hypotheses, fair benchmarks |

### Stage 0: Codes (written)

0.1 One lamp: patterns and slots · 0.2 Morse · 0.3 Braille, and a cell as a number · 0.4 Measuring; prefix-free
codes · 0.5 Current, voltage, resistance; a telegraph line · 0.6 The relay

### Stage 1: Logic (outline)

1.1 A circuit: a closed loop, and what a switch does (the lamp lights only when the loop is closed) · 1.2 Two
switches in a row and side by side: the learner wires them, tries all four combinations, writes down when the
lamp lights, and only then are the two rules named AND and OR · 1.3 Switches worked by electricity: two relays
in a row, the inputs now wires not fingers; the learner watches each coil pull its arm and the output light only
when both are on; then sees the output can drive the next relay's coil. Only after building and chaining these
is the thing called a **gate**, as a name for what they built · 1.4 A relay wired so its arm *opens* when pulled:
the output is on when the input is off (named NOT after it works); then AND followed by NOT (named NAND), and the
learner builds every other gate out of NAND alone · 1.5 Truth tables: any yes/no rule as a table, and the table
as gates (sum of products); proof by trying every case · 1.6 Binary numbers: place values (from lesson 0.3's
doubling), counting, an encoder and decoder · 1.7 Adding in binary: half adder, full adder, a multi-bit adder ·
1.8 What breaks when inputs change: delays and glitches (opens stage 2). Gate: design a circuit for a rule never
seen before. Reuse and improve Logic Suite (`src/labs/logic-sim/`) for the circuit widgets.

Later stages get lesson outlines when stage 1 is written.

## Status board

| Item | Status |
|---|---|
| Lab shell: panes, editor, checks, console, progress, sync | done 2026-12-24 |
| Fixed flow-chart stepper component | done |
| Stage 0 content (6 lessons) | done; `curriculum.test.js` proves every check passes after and fails before |
| Stage 0 widgets: lamp, morse, braille, shorter, telegraph, relay | done, each with a step mode |
| Stage 0 browser review | light and dark screenshots of every lesson; end-to-end pass on 0.1 and 0.6 (badge switches to "your code"). Keyboard pass still to do |
| Stage 1 · Logic | next: start at 1.1 (circuit and switch widget) |
