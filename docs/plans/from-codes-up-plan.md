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

### Stage 1: Logic (written)

1.1 A loop: `conducts`, `loopClosed`, `lampLit`; turn `firstGap` · 1.2 Series and parallel built from loops,
`allCases` from 0.1's `patterns`; turn `truthTable`; AND and OR named only after the table · 1.3 Relays:
`makeContact`, `relay`, `relaysInRow`, `relaysSideBySide`, then the name **gate** and `const AND`, `const OR`;
turn `allOn` · 1.4 Break contacts, `NOT`, `NAND`, then `notN`, `andN`, `orN` from NAND alone; turn `xorN` (a
check reads the source: NAND calls only) · 1.5 `matchRow` (a product), `fromTable` (sum of products); turn
`sameRule` (proof by every case) · 1.6 `fromBits`, `toBits`, `decoder` (built from 1.5's products); turn
`encoder` · 1.7 `halfAdder`, `fullAdder`, `addBits` (all NAND); turn `add` · 1.8 Waves: `delay`, `notWave`,
`andWave`; turn `glitchLength`.

Widgets (each with a step mode): circuit (click a loop's parts, step round it), switches (series and parallel
side by side, a table that fills as cases are tried, names revealed after all four), relaygate (relays drawn as
coil, arm, spring and contact; in a row or side by side; output can drive relay C), nand (NOT and NAND as break
relays, then NAND networks stepped one NAND at a time), table (editable output column, circuit drawn as a PLA:
rails, product lines with dots, AND, OR), binary (place values, counting, decoder and encoder), adder (ripple
carry, inside view of each full adder), glitch (timing diagram, the NOT relay's arm lagging its coil).
Flows in `flows1.js`. Logic Suite (`src/labs/logic-sim/`) was not reused: the relay-level drawings needed here
are the lab's own (`widgets/logic.jsx`).

### Stage 2: Memory and a processor (2.1–2.4 written as stage 2 "Memory"; 2.5–2.8 outline)

2.1 Feedback: an OR whose output feeds its own input stays on (a latch that can't be reset), stepped tick by
tick with the wave model of 1.8 · 2.2 The SR latch from two NANDs, its forbidden input · 2.3 The clock, and the
D latch: wait for things to settle, then capture · 2.4 Edge-triggered flip-flop; a register of n bits · 2.5 A
counter: register + adder from 1.7 · 2.6 RAM: decoder (1.6) picks a register; reading and writing · 2.7 The ALU:
add, subtract (two's complement), AND/OR, flags · 2.8 A tiny CPU: program counter, instruction register,
fetch-decode-execute, stepped instruction by instruction with a schematic of the datapath. Gate: write a program
for it in raw bits.

### Stage 3: Assembly (3.1–3.5 written; 3.6 on, outline)

3.1 Text to tokens: split a line like `LOAD 13 ; comment` into words, drop comments · 3.2 One instruction:
mnemonic → opcode (the OPS table backwards), number → argument, word = opcode × 16 + arg; errors for unknown
names and arguments over 15 · 3.3 Labels: two passes (first collect `loop:` addresses, then assemble), the
symbol table · 3.4 Data words and `DATA 7` · 3.5 A disassembler (the reverse) and round-trip testing · 3.6
The call stack: why 16 words and no indirect addressing can't make a subroutine; extend the CPU with an index
register or a stack pointer (a new opcode set, stage-versioned) · Gate: write and assemble a program that
multiplies, then one that finds the largest of a list. Widget: an editor with live assembly beside the
machine code, errors underlined, and the CPU widget running the result.

Written as `steps/stage4.js` (stage "Stage 3 · Assembly"): 3.1 tokens + parseNumber · 3.2 opcodeOf,
assembleLine, assembleAll · 3.3 labelOf, symbols (pass 1), argOf, assembleWith, toMemory, assemble (two
passes), DATA · 3.4 disassemble, listing, roundTrip over all 256 words · 3.5 runText and multiplyText (the
multiply gate, written in assembly; the widget's worked example is "triangle 5", not the answer). 3.5 ends on
the two walls: an address can't come from a register, and code can't return to its caller.

Second block, "Stage 3 · A bigger machine" (written as `steps/stage5.js`, five lessons 3.6–3.10; the plan was): the 16-word machine can't hold a list or a stack, so build
a second one and keep the first. 3.6 A wider word: 12 bits = 4-bit opcode + 8-bit address, 256 words; the
decoder, RAM and cpuStep generalised by width (reusing 2.6–2.8) · 3.7 Pointers: LOADX / STOREX read and write
the word whose address is in a memory word; sum a list by counting a pointer up · 3.8 Comparing: the negative
flag from the ALU, JNEG; the largest of a list (the stage gate) · 3.9 The stack: SP, PUSH / POP, CALL / RET;
one subroutine called from two places, then a recursive one, stepped through with the stack drawn. The
assembler takes the opcode table as a parameter, so the same two-pass code assembles for either machine.

### Stage 4: Languages (written as Tally, 4.1–4.6)

Question: how can a language express ideas the hardware lacks? Everything compiles to the second machine,
so the learner sees each construct become the assembly they wrote by hand in stage 3.
4.1 Characters to tokens for expressions (numbers, names, + − ( ) =): a scanner with positions for error
messages · 4.2 Grammar and a recursive-descent parser for `a + b - (c + 1)`: a tree, drawn; precedence
falls out of the grammar · 4.3 An interpreter: walk the tree to a value; variables in an object · 4.4
Statements: `x = expr`, `while expr { ... }`, `if`; a parser for blocks · 4.5 A compiler: walk the tree to
assembly text for the second machine (each variable a DATA word, each expression through a), assemble with
assembleFor, run with runCpu2, and check it gives what the interpreter gives · 4.6 Functions: compile calls
to CALL/RET with arguments on the stack · Gate: a program in the little language that finds the largest of
a list, compiled and run. Widgets: a tree view beside the source, the compiler's output beside the tree,
and the machine running it.

As built: functions and lists were left out of Tally to keep each lesson one idea. They return in stage 5,
where lists are needed to measure anything.

### Stage 5: Speed (written, 5.1–5.6; the outline was)

Question: why are some solutions vastly faster than others? Measure on the second machine first, where an
instruction count is exact, then in JavaScript. 5.1 Counting instructions: runCpu2's steps as the cost; the
compiled multiply costs about 9 × y; a doubling multiply (shift-and-add with a DOUBLE via ADD a to itself)
costs about log y. Plot steps against input · 5.2 Lists in Tally: `list[i]` compiled to LOADX through a
pointer word · 5.3 Searching: linear search vs binary search on a sorted list, counted; the curves n and log n
drawn from the counts · 5.4 Sorting: insertion sort counted (n²), then merge sort in JavaScript (n log n), with
the counts plotted · 5.5 Hash tables: a table of 16 buckets, a hash function, collisions, constant-time lookup
measured · 5.6 Memory that cleans itself: a free list, then mark-and-sweep garbage collection over a small heap,
stepped. Gate: given a slow program, find and remove its n² part, and show the counts before and after.

### Stage 6: Operating systems (written, 6.1–6.6; the outline was)

Question: how can many programs share one machine safely? Built on the second machine's state objects, so
a "process" is literally a saved { pc, a, sp, mem } . 6.1 Two programs, one processor: save and restore the
registers (a context switch), run each for a few instructions in turn: time slicing, stepped · 6.2 A
scheduler: a ready queue, round robin with a time slice; measure waiting time; then priorities and
starvation · 6.3 Interrupts: a timer that forces the switch, so a program that loops for ever can't keep the
processor · 6.4 Protection: each process gets a base and a limit; every read2/write2 checks it; a stray
STORE becomes a fault instead of wrecking another program · 6.5 System calls: a TRAP instruction that asks
the kernel to do what a program may not (print, ask for memory), with the kernel's own code · 6.6 Files: a
tiny file system over an array of blocks: a directory, a free map, open/read/write. Gate: run three
programs, one malicious (it loops and writes outside its memory), and show the other two finish correctly.

As built: 6.1 cooperative turns (TRAP 0 = yield, opcode 15), 6.2 the timer as a run function, 6.3 system
calls as a SERVICES table, 6.4 protection by limit (each process already has its own memory, so base is
explained, not built), 6.5 files, 6.6 gate. Waiting time and priorities were left out.

### Stage 7: Storage (written, 7.1–7.6; the outline was)

Question: how can data survive crashes and be found fast? Built on the stage 6 disk. 7.1 Records: rows
of fields packed into blocks, a table scan that reads every block, counted · 7.2 An append-only log:
writes go to the end, the latest value of a key wins; compaction · 7.3 An index: a sorted list of keys
with block numbers, then a B-tree of small nodes, lookups counted against the scan (log n vs n) · 7.4
Transactions: several writes that must all happen or none; a crash partway leaves a half-done state,
shown · 7.5 Recovery: a write-ahead log replayed after a crash, so the half-done transaction is undone or
finished · 7.6 Queries: a tiny SELECT ... WHERE over the table, using the index when it can. Gate: crash
the machine at every possible point of a transfer between two accounts, and show the total never changes.

As built: 7.1 rows and scanFor (reads counted by readBlock), 7.2 a first-key index found by halving, 7.3 a
static B+ tree (buildTree, pick, treeFind), 7.4 crashTotals over plain writes, 7.5 loggedSteps, runSteps
and recover (redo-only write-ahead log), 7.6 crashTest. The append-only store and queries were left out;
tree inserts and node splits are not built.

### Stage 8: Networks (written, 8.1–8.6; the outline was)

Question: how do machines talk when messages can be lost? Built on stage 0's codes and stage 7's
crash thinking. 8.1 Frames: a message as bytes with a length and a checksum; a flipped bit caught · 8.2 A
lossy wire: a channel object that drops, duplicates or reorders frames from a seed, so every run can be
replayed · 8.3 Acknowledgements: stop-and-wait with sequence numbers and retries; duplicates ignored · 8.4
Addresses and routing: a small graph of machines, routing tables, a packet hopping to its destination;
shortest paths by breadth-first search · 8.5 A sliding window: several frames in flight, counted against
stop-and-wait · 8.6 Requests and replies: a tiny protocol (GET key / PUT key value) over the reliable channel
to a stage 7 store. Gate: send a file over a wire that drops 30% of frames and reorders the rest, and
show it arrives exactly once and in order.

As built: 8.1 frames + weighted checksum (frameOk), 8.2 a seeded wire (makeWire, transmit), 8.3 stop-and-wait
(sendReliable), 8.4 bfs + nextHop, 8.5 go-back-N (windowSend), 8.6 gate: an exactly-once server (serve,
with call and naiveServe given). The widgets record the learner's wire answers and draw UML sequence
diagrams from them. Reordering and the GET/PUT store were left out.

### Stage 9: Large systems (written, 9.1–9.6; the outline was)

Question: how do many machines act as one service, when some are always failing? Built on stage 8's
seeded wire and stage 7's log. 9.1 Replicas: one leader copies every write to followers; reads from a
follower can be stale, shown · 9.2 Failure detection: heartbeats over the lossy wire; a timeout decides a
machine is dead, sometimes wrongly · 9.3 Majorities: a write counts when a majority has it, so any two
majorities overlap and a later read sees it · 9.4 Leader election: terms and votes (the core of Raft),
stepped round by round with machines failing · 9.5 Sharding: keys spread over machines by hash (5.4), and
what moving a machine does; consistent hashing · 9.6 Caching: a cache in front of a slow store, hit rates
measured, stale entries. Gate: a five-machine replicated log keeps every committed entry while any two
machines crash.

As built: 9.1 catchUp, 9.2 suspect (heartbeats given), 9.3 quorumRead (majority, quorumWrite given), 9.4
requestVote (runElection given), 9.5 ringOwner (modOwner, makeRing, moved given; keys "id" + i × 7919 because
sequential "user" keys cluster under the ×31 hash), 9.6 commitIndex. Caching was left out. Small seeds give
tiny first draws under the 16807 generator: checks keep them (deterministic), widgets use large seeds.

### Stage 10: Geometry and physics (written, 10.1–10.6; the outline was)

Question: how does a computer compute with space and motion? Built from numbers and functions only. 10.1
Vectors: points and arrows as [x, y]; add, scale, length, dot product, stepped on a grid · 10.2 Transforms:
rotation and scaling as 2 × 2 matrices, composed; a shape drawn under each · 10.3 Lines and hits: where a
ray meets a segment (solving two equations), used to click a shape · 10.4 Motion: position, velocity,
acceleration stepped in time (Euler), a thrown ball against the exact parabola; the step size error
measured · 10.5 Collisions: a ball bouncing off walls and another ball, momentum before and after · 10.6
Rasterising: filling a triangle pixel by pixel with edge functions. Gate: a small physics scene (balls,
gravity, walls) stepped for 10 seconds keeps its energy within 1%.

As built: 10.1 dot (plus, minus, scale, norm, angleOf given), 10.2 compose (apply, rotation, scaling given),
10.3 hitSegment (cross, inside given), 10.4 eulerStep (simulate, exactAt given), 10.5 collide (bounceWalls,
momentum, kinetic given), 10.6 gate: symplecticStep, with energy, floor and drift given; Euler drifts 18.8%
and the velocity-first step 0.9% over 10 s at dt 0.01. Rasterising was left out.

### Stage 11: Parallel computing (written, 11.1–11.6; the outline was)

Question: how can many processors work at once without corrupting shared data? Built on stage 6's
scheduler: interleavings are chosen by a seeded schedule so every race can be replayed. 11.1 Two threads,
one counter: read-add-write interleaved, lost updates counted over every interleaving · 11.2 Locks: a
test-and-set lock built from an atomic swap; the counter fixed; the cost measured · 11.3 Deadlock: two
locks taken in opposite orders, the wait-for graph, a cycle found; ordering locks prevents it · 11.4 Work
splitting: a sum split over k workers; speedup and Amdahl's law from measured step counts · 11.5 Message
passing: workers with queues and no shared memory; a pipeline · 11.6 Map and reduce: word counts over
chunks, combined. Gate: a bank of accounts updated by four threads under every one of thousands of seeded
schedules keeps its total.

As built: threads are lists of steps (read, add, write, lock, unlock) run by a STEP table on one shared
memory; runSchedule takes an order of thread numbers. 11.1 interleavings (18 of 20 orders lose an update),
11.2 testAndSet (lock/unlock steps, seededOrder given; 200 seeds), 11.3 findCycle (waitGraph, runUntil given),
11.4 splitSum (amdahl given), 11.5 pipeline, 11.6 gate: safeTransfer locks both accounts in alphabetical
order (moveOps, lockedTransfer, bankRun given); 200 seeds instead of thousands, to keep the checks quick.
Map and reduce was left out. The deadlock widget lets the learner choose who steps, with Undo.

### Stage 12: Learning (written, 12.1–12.6; the outline was)

Question: how can a program get better from examples instead of being written step by step? Numbers and
functions only, no libraries. 12.1 Fitting a line: points, a guessed line, the squared error measured;
nudging the slope by hand · 12.2 Gradient descent: the slope of the error worked out from the formula
(derivative named after it is computed by a small difference), steps taken, the learning rate too big and
too small · 12.3 A neuron: weighted sum and threshold; the perceptron rule learns AND and OR, and fails on
XOR, shown · 12.4 Two layers and backpropagation: the chain rule stepped through a 2-2-1 network, number by
number; XOR learned from a seeded start · 12.5 Overfitting: a train/test split; a model that memorises scores
perfectly on training and badly on test · 12.6 Learning by reward: a Q-table on a small grid, updated move by
move. Gate: points from two seeded clusters, a network trained on half, more than 95% right on the other half.

As built: 12.1 nudge (lineAt, lineError given), 12.2 descentStep (slopeAt, descend given; rate 0.3 diverges
because the error's steepest curvature is 8.4 and 2 / 8.4 < 0.3), 12.3 perceptronStep (fire, truth tables,
trainPerceptron given), 12.4 backprop on a 2-2-1 sigmoid net (seededRandom, makeNet, forward, lossAt, trainNet
given; two checks compare its changes with slopeAt; seed 1 learns XOR, seed 4 gets stuck), 12.5 knn
(makeClusters, scoreOf given; k = 1 scores 100% train / 74% test, k = 15 81% test), 12.6 gate: trainLogistic,
a sigmoid neuron with the log-loss update, 98% on the held-out half. The Q-table was left out: the A-Arcade
and Q-Arcade labs teach it.

### Stage 13: Products (written, 13.1–13.6; the outline was)

Question: how does a program become something people use, without breaking? 13.1 Events and state: an app as
state plus events; one reducer function turns (state, event) into the next state, stepped event by event ·
13.2 Drawing a screen: a render function from state to a grid of characters; two renders compared and only the
changed cells redrawn · 13.3 Undo: a history of states, undo and redo as moving along it, and what a new edit
does to the redo branch · 13.4 Saving and loading: state written as text and parsed back, with a version
number and a migration from the old format · 13.5 Testing a product: random event sequences from a seed,
invariants checked after every event, and a failing sequence shrunk to the shortest that still fails · 13.6
Gate: a small to-do app (reducer, render, undo, save and load) survives a thousand seeded event sequences with
every invariant holding and every save/load round trip identical.

As built: 13.1 todoReducer (EMPTY_TODO, applyAll given), 13.2 changedCells (renderTodo on a 6 × 24 grid given;
a tick redraws 2 cells, removing the first item 15), 13.3 record and redo (makeHistory, undo given), 13.4
loadTodo with a version 1 migration (saveTodo given), 13.5 shrink (randomEvents, invariantsOk, stillFails and
a buggyReducer that makes ids from the item count given; seed 2 shrinks 30 events to add, add, remove 1, add),
13.6 gate: soak checks invariants, screen shape, undo against a text copy taken before the event (comparing
with the past state itself missed a reducer that changes state in place), redo and the save round trip; 200
seeds pass, the buggy reducer fails 198.

### Stage 14: Invention (written, 14.1–14.6; the outline was)

Question: what can nobody do yet, and how would you know you had done it? 14.1 A claim you can test: an idea
written as a hypothesis with a number in it ("this sort does fewer comparisons on nearly sorted lists") ·
14.2 Fair benchmarks: the same inputs for every contender, many seeded runs, mean and spread reported ·
14.3 Is the difference real?: a permutation test, shuffling the labels thousands of times to see how often
chance alone gives a gap that big · 14.4 Reproducing a claim: a published-style result (an earlier stage's
cost curve) re-measured from scratch, and where it holds and where it doesn't · 14.5 Searching for something
new: a small program synthesiser enumerating expressions until one matches a spec, with duplicates pruned by
testing · 14.6 Gate: invent a hybrid (for example a sort that switches method by size), benchmark it fairly
against both parents, and show by the permutation test that its gain is not chance.

As built: 14.1 winRate (randomList, nearlySorted given), 14.2 stdDev (mean, benchmark, report given), 14.3
permutationTest (shuffled given; same sort on other lists p = 0.884, insertion vs merge p = 0), 14.4 crossover
as "merge stays ahead from here" (meanCompares, SIZES given; 6 with 30 seeds, 5 with 100), 14.5 synthesize
(LEAVES, SYN_OPS, evalExpr, showExpr, grow given; finds 1 + x × x, x + (x + 1), x × (x × x)), 14.6 gate:
skipMergeSort, merge sort that joins halves already in order after one check. The hybrid that switches to
insertion sort for small pieces was dropped: insertion sort makes no fewer comparisons than merge sort on
small random lists, so it only wins on time, which the lab doesn't measure. On the mixed workload (100 seeds)
skip-merge averages 1086 comparisons against merge 1375 and insertion 8402, p = 0.001; on random lists it
costs about 166 more than merge, and the lesson says so.

## Status board

| Item | Status |
|---|---|
| Lab shell: panes, editor, checks, console, progress, sync | done 2026-12-24 |
| Fixed flow-chart stepper component | done |
| Stage 0 content (6 lessons) | done; `curriculum.test.js` proves every check passes after and fails before |
| Stage 0 widgets: lamp, morse, braille, shorter, telegraph, relay | done, each with a step mode |
| Stage 0 browser review | light and dark screenshots of every lesson; end-to-end pass on 0.1 and 0.6 (badge switches to "your code"). Keyboard pass still to do |
| Stage 1 · Logic (8 lessons, 8 widgets, 8 flows) | done 2026-12-24; light and dark widget screenshots, end-to-end pass on 1.4 and 1.8 |
| Stage 2 · Memory, 2.1–2.4 (simulator, latch, D latch + clock, flip-flop + register) | done 2026-12-24; live gate simulator widget (`widgets/Sim.jsx`) runs the learner's `step`; flows in `flows2.js` |
| Stage 2 · Processor, 2.5–2.8 (counter + mux, RAM, ALU + two's complement, CPU) | done 2026-12-24; `steps/stage3.js`, `flows3.js`, `widgets/Processor.jsx`; the CPU is the lab's own 8-opcode accumulator design (HALT LOAD STORE ADD SUB JUMP JZ LOADI, 16 × 8-bit words) |
| Stage 3 · Assembly, 3.1–3.5 (tokens, one line, labels + two passes, disassembler + round trip, a program) | done 2026-12-24; `steps/stage4.js`, `flows4.js`, `widgets/Assembly.jsx` (assembler editor with listing, pass stepper, symbol table, and the CPU widget running the result); end-to-end pass on 3.2 and 3.5 |
| Stage 3 · A bigger machine, 3.6–3.10 (12-bit machine + dispatch table, one assembler for two machines, LOADX/STOREX, JNEG + largest-of-list gate, stack + CALL/RET) | done 2026-12-24; `steps/stage5.js`, `flows5.js`, `widgets/Machine2.jsx`; programs leave answers at label `out` (outOf), the stack grows down from 255; end-to-end pass on 3.6 and 3.10 |
| Stage 4 · Languages, 4.1–4.6 (scanner, recursive-descent parser, evaluator, statements + interpreter, compiler, while/if compiled and checked against the interpreter) | done 2026-12-24; the language is called Tally; `steps/stage6.js`, `flows6.js`, `widgets/Language.jsx` (character view, tree view, statement stepper, compiler with colour-matched assembly, machine run, interpreter-vs-machine table); end-to-end pass on 4.1 and 4.6 |
| Stage 5 · Speed, 5.1–5.6 (instruction counts and doubling ratios, linear vs binary search, insertion vs merge sort, hash tables, mark-and-sweep GC, gate: remove an n²) | done 2026-12-24; `steps/stage7.js`, `flows7.js` (one loop-chart layout helper), `widgets/Speed.jsx` (cost plots from the learner's counters, search cells, sort bars, buckets, heap graph); end-to-end pass on 5.1 and 5.6. Lists in Tally were not built: costs are counted in JavaScript after 5.1 |
| Stage 6 · Operating systems, 6.1–6.6 (processes + cooperative turns, timer slices, TRAP system calls, protection faults, a block file system, gate: a kernel survives a spinner and a vandal) | done 2026-12-24; `steps/stage8.js`, `flows8.js` (a small kernel copy drives the traces), `widgets/OS.jsx` (one kernel widget in five modes running the learner's kernel turn by turn, plus a disk of coloured blocks with a directory and read stepping); end-to-end pass on 6.1 and 6.6 |
| Stage 7 · Storage, 7.1–7.6 (rows in blocks + counted scan, first-key index, B+ tree lookup, crash points, write-ahead log + recovery, gate: a transfer survives every crash) | done 2026-12-25; `steps/stage9.js`, `flows9.js`, `widgets/Storage.jsx` (block grid with rows, index halving beside the table, tree drawn level by level with the lookup path, balance bars over crash points, log + recovery stepping, all-crash-points table); end-to-end pass on 7.1 and 7.6. Quiz options now show in a fixed shuffled order (`Lesson.jsx` orderOf): every answer had been the first option |
| Stage 8 · Networks, 8.1–8.6 (frames + checksum, seeded lossy wire, stop-and-wait, BFS routing, go-back-N window, gate: exactly-once requests) | done 2026-12-25; `steps/stage10.js`, `flows10.js`, `widgets/Network.jsx` (bit-flip frame editor, draw-by-draw wire, UML sequence diagrams recorded from the learner's sendReliable and call, network graph with cuttable wires and a routing table, sliding-window strip with a trips chart); end-to-end pass on 8.1 and 8.6 |
| Stage 9 · Large systems, 9.1–9.6 (log replication, heartbeats + timeouts, majority read/write, Raft-style votes, consistent hashing, gate: committed entries survive any two crashes) | done 2026-12-25; `steps/stage11.js`, `flows11.js`, `widgets/Cluster.jsx` (leader/follower logs with catch-up stepping and stale reads, heartbeat timeline with a timeout table, five-replica quorum picker, election stepper, hash ring with key dots and moved counts, commit bars with crash toggles); end-to-end pass on 9.1 and 9.6 |
| Stage 10 · Geometry and physics, 10.1–10.6 (vectors + dot, 2 × 2 transforms composed, ray–segment hits + inside test, Euler motion with measured error, elastic collisions, gate: energy-keeping step) | done 2026-12-25; `steps/stage12.js`, `flows12.js` (a straight-chart helper), `widgets/Physics.jsx` (draggable arrows with number fields, shape under composed matrices, ray against a polygon, Euler vs exact parabola, two-ball collision with totals, side-by-side bouncing scene with a drift plot); end-to-end pass on 10.1 and 10.6 |
| Stage 11 · Parallel computing, 11.1–11.6 (every interleaving listed, test-and-set lock, deadlock as a wait-for cycle, split sum + Amdahl, pipeline, gate: a bank keeps its total under 200 schedules) | done 2026-12-25; `steps/stage13.js`, `flows13.js`, `widgets/Parallel.jsx` (two thread columns over shared memory replaying any interleaving, 20-order outcome strip, seeded lock runs with a 200-seed tally, press-to-step deadlock with a live wait-for graph, chunk bars + speedup plot, queues and workers tick by tick, 200-seed outcome grid with replay); end-to-end pass on 11.1 and 11.6 |
| Stage 12 · Learning, 12.1–12.6 (fit by nudging, gradient descent, perceptron, backpropagation checked against small differences, knn overfitting, gate: 98% on held-out points) | done 2026-12-25; `steps/stage14.js`, `flows14.js`, `widgets/Learning.jsx` (line with misses and an error curve, descent with a log-scale error plot per rate, perceptron line on a truth table, 2-2-1 network drawn with weights and blame read from the learner's backprop, knn regions with a test-point vote, classifier shading trained pass by pass); end-to-end pass on 12.1 and 12.6 |
| Stage 13 · Products, 13.1–13.6 (reducer, render + cell diff, undo/redo history, versioned save + migration, seeded property tests + shrinking, gate: soak test of the whole app) | done 2026-12-25; `steps/stage15.js`, `flows15.js`, `widgets/Products.jsx` (a working to-do app beside its event log and replayed states, old and new character screens with lit changed cells, a history timeline, saved text with a round-trip verdict and an editable old-format file, a random session shrunk step by step, a 200-session grid with per-event checks); end-to-end pass on 13.1 and 13.6 |
| Stage 14 · Invention, 14.1–14.6 (win rate of a claim, mean and standard deviation, permutation test, reproduced crossover, program synthesis with pruning, gate: a skip-merge sort proved on a mixed workload) | done 2026-12-25; `steps/stage16.js`, `flows16.js`, `widgets/Invention.jsx` (bars with seed-by-seed tallies, dot strips with mean and spread bands, a shuffled-gap histogram filling to the p-value, both cost curves with the crossover, a round-by-round synthesiser on typed examples, three sorts on three workloads with the test); end-to-end pass on 14.1 and 14.6 |
| All 14 stages (98 lessons) | written, tested and browser-checked |
| Keyboard and focus pass | done 2026-12-25: every lesson (all 98) tabbed through in a browser, light for 0–48 and dark for 49–97; every focused control in the lab has a visible focus ring and an accessible name, and Esc leaves the editor for the Run the checks button. A lesson was completed by keyboard alone (Tab into codes.js, type, Ctrl+Enter: "Every check passes"), and the 11.3 deadlock was driven to its cycle by keyboard. Fixed: the ring on filled primary buttons was the button's own colour, now the text colour |
| Read-through for clarity | done: 40 terse check messages rewritten to say what is wanted and why; a failing check now shows "You gave X; the check wants Y". A scan of every bolded term against earlier lessons found only plain-English uses or forward references that name their lesson. |
| Owner review | next: the owner works through the course; fix what they report |

## Phase 2: one machine the learner owns

The 14 stages are built. Phase 2 deepens and connects them instead of adding stages. It comes from an outside review (2026-12-25). Each claim was checked against the code before it was listed.

Checked and done:
- **Widgets fell back to the lab's code.** An earlier lesson's widget compared the whole file with the copy saved when the lesson passed, so adding any later function sent it back to the lab's code. Now any version of codes.js that passes the lesson's checks in the sandbox is trusted (commit 465e40999).

Order of work. Each item is built with the same rules as the stages: build it, show it working, then name it; nothing is copied.

| # | Item | What it is | Status |
|---|---|---|---|
| 1 | Files, not one file | One file per stage (signals.js … invention.js), one set of names, run in stage order like a page's scripts. An old codes.js is split at load by matching each statement to the lesson that wrote it; the split is exact for all 98 lessons (project.test.js). Tabs (one Tab stop, arrow keys), F12 / Shift+F12 across files, the lesson's file marked and opened. **Check earlier lessons** reruns every earlier check and links to what broke. Project tab: files drawn as layers with any upward use flagged, what each file uses and is used by, find a name, the last five checkpoints of the learner's own code (no reference answers), download / load. Found and fixed on the way: every passed lesson kept a full copy of the code (6.1M characters by the end, more than a browser keeps for a site), so saving silently stopped late in the course; it now keeps a fingerprint. | done |
| 2 | Follow `5 + 3` down | **↓ Follow 5 + 3 down** in the sidebar. `out = a + b` (the learner picks a and b) through 11 stops: program, tokens, tree, assembly, machine words, CPU (predict a after each instruction), ALU, ripple adder (sum and carry of each column), XOR from four NANDs, one NAND as two break relays, back up to the stored answer. Every stop asks before it shows; a wrong answer gives the mechanism as a hint, the answer only after two tries. The trace runs as one sandbox call on the learner's project and on the lab's (trace.js); each layer uses the learner's result when it worked and says when it didn't, with a link to the lesson that builds it. Beside each stop: the learner's own functions for that layer. Tested: trace.test.js (every layer on 4 inputs, every question passes its own answer, a Stage 2 project falls back from the compiler down); walked end to end in light and dark. | done |
| 3 | My Computer | **▣ My Computer** in the sidebar (MyComputer.jsx, computer.js). Write Tally; it compiles, assembles and runs on the learner's own compile / assembleFor / cpuStep2, replayed step by step (step back too) with the assembly line, registers, variables and all 256 memory words; each stage falls back to the lab's only when the learner's fails, and says so. Parts list shows which of the 9 layers are the learner's. Five programs to write for the machine (bigger of two, 1..n, multiply, divide, Fibonacci): checked by swapping in other starting values, so writing the answer in fails; cycles shown against the lab's hidden program; solved ones sync (progress keys `computer:*`). Tested: computer.test.js; in the browser, stepped, ran to HALT, a copied answer failed 3 of 4 cases and a typed program passed, light and dark. The graphing-calculator capstone waits for an output device: see item 7. | done |
| 4 | Break it, fix it | **⚒ Break it, fix it** in the sidebar (BreakIt.jsx, faults.js). Ten faults, one per layer: scanner, parser, compiler, assembler, processor (JZ), ALU (negative flag), adder carry, adder bit order, NAND (relays in series: gates wrong yet sums right, because a full adder is self-dual), RAM write. Each is the lab's own part with one small change. The learner sees the symptom table (broken vs right), probes the broken machine, names the broken part (decoys explain why they're not it), then repairs the faulty code in an editor; a repair passes when every check matches the working machine. Planted in the learner's own machine when their code for the rest works. Solved faults sync (`fault:*`). Tested: faults.test.js (each fault shows in some symptoms but not all, the checks catch it, the working part passes); a fault diagnosed and repaired by keyboard in light and dark. | done |
| 5 | Synchronised views | Full adder (1.7, tab **Every view at once**): schematic, truth table, Boolean algebra with the numbers substituted, the learner's fullAdder call, arithmetic, and a timing diagram, all from one state; inputs change from the switches, a table row or a moment in the timing diagram; the table's outputs are the learner's to fill, each row checked against their fullAdder. Processor (2.8): register transfers (with this instruction's numbers) and the control-signal table step with the datapath. Latches already show schematic and timing from one simulation. Checked in the browser: toggles, table fills (right and wrong), going back in time, stepping the processor. | done |
| 6 | Maths behind this machine | A short section where a lesson already needs the maths, e.g. how many wires select 1 of 256 cells, worked by experiment before the logarithm is named. | Done. `maths.js` + `Maths.jsx`: nine lessons (0.4, 1.6, 2.6, 2.7, 5.2, 5.3, 8.1, 11.4, 12.2) get a card with an instrument (lamps to count, a decoder, a wheel of 16, halvings, a triangle of pairs, checksums, a speedup bar, a valley's slope), a table the learner fills from it, questions past its reach, and only then the rule and its name (entropy, place value, log₂, two's complement, n log n, congruence, Amdahl's limit, the derivative). Every answer is recomputed in `maths.test.js`; finishing one syncs `maths:<lesson>`. |
| 7 | Depth audit | Compare the review's topic list (CMOS, setup/hold, IEEE 754, interrupts, virtual memory, FSMs/Turing machines, entropy/error correction, graphics) with what is actually built, then deepen the thin ones inside existing stages. | Done. The audit found eight untaught topics; each became a full lesson at the end of its stage (`steps/deeper.js`, flows in `flows17.js`, widgets in `widgets/Deeper.jsx`): 1.9 transistors and CMOS (build your own gate, see shorts and floats), 2.9 settling times, setup and the slowest path (a register capturing too early), 4.7 state machines and Turing's tape (halting), 5.7 caches (rows against columns), 6.7 virtual memory (page tables, page and protection faults, a fault handler), 8.7 Hamming's code (three parity circles name the bit), 10.7 floating point (gaps, 0.1 + 0.2), 10.8 a framebuffer, lines and `plotGraph`. With `plotGraph`, the graphing calculator has its output device; the capstone that drives it from Tally is left for item 8. Interrupts already existed (6.2 timer). |
| 8 | Practice and mastery | Generated practice (fresh numbers, circuits, traces), blank-page rebuilds, and optimisation challenges (fewer gates, fewer cycles). | Done. A Practice page (`practice.js`, `Practice.jsx`): 17 drill generators (binary both ways, binary addition, negatives, and in `byteDrills.js` hexadecimal, masks, UTF-8, byte order and reading a file from its bytes; `#/lab/from-codes-up?practice=<skill>` opens one; truth tables of generated circuits, tracing generated Tally programs answered by the lab's own compiler and processor, growth rates, cache hits, page translation, Hamming, checksums, float gaps), each with a worked answer and a mastery streak (3 right in a row with no hint, synced as `practice:<skill>`); 11 rebuild-from-a-blank-page functions judged by their lesson's checks with the original taken out (`rebuild:<name>`); 7 fewest-NAND circuits from NOT to a full adder against the best known count, with each gate's value shown on a chosen row (`gates:<id>`). Fewer cycles stays with My Computer's cycle targets. |

Not adopted as written: a whole new set of stage projects. Most stages already end in a gate project. The capstone "graphing calculator in your own language on your own computer" becomes part of item 3.

## Phase 3: understand it, then build it all the way up (owner, 2026-12-25)

The owner's verdict after Phase 2: the lab misses what it was asked to be, *Code* (Charles Petzold) meets Nand2Tetris. It has the Nand2Tetris half in outline (you build each layer) but skips the *Code* half (you understand each layer before and while you build it), and the machine stops long before anything real runs on it.

What was measured (2026-12-25, not guessed):
- A lesson explains its idea in about 160 words on average. The processor (2.8), the biggest idea in the course, gets about 200: the whole machine is described in two paragraphs and then used. *Code* builds up to the same machine over several chapters.
- Many lessons have 5 to 20 lines of code; 6.3 has one line; 8.3, 8.5 and 11.5 have none.
- The machine: 15 instructions, 256 words of 12 bits. Tally has whole numbers, + and -, <, while and if: no functions, lists, multiplication, text, screen or keyboard.
- Stages 7 to 14 (storage, networks, large systems, geometry, parallel, learning, products, invention) are separate JavaScript topics; none runs on the learner's machine.

### Rules for Phase 3
- **Code meets Nand2Tetris, not Nand2Tetris.** Take *Code*'s way of making things understood (start from what the learner already knows, a real problem first, many small steps, the history that made each idea necessary) and Nand2Tetris's insistence that every layer is built and really works. Copy neither: the machine, the language, the library and the game are the lab's own designs.
- **Understanding comes before building.** A big idea is a run of lessons, not one. Each step changes one thing, shows why the last version wasn't enough, and lets the learner predict and explain before typing.
- **Understanding is checked, not assumed.** Questions ask why and what-if, answered from what the lesson just taught (each question answerable from what came just before it), with the reason given for every answer.
- **One machine all the way up.** Each new layer runs on the layers the learner built, so the end is a program in the learner's own language running on their own processor.

### Order of work

| # | Item | What it is | Status |
|---|---|---|---|
| 1 | Pilot: the processor, understood | Rebuild 2.5 to 2.8 as *Code*'s road to automation: adding a column of numbers by hand with switches, then a counter stepping through memory so the switches aren't needed, then codes in memory that choose add or store, then a jump, then a jump that decides. Each step a lesson: predict, build, explain. The owner judges this before the rest is planned in detail. | Changed by the owner (2026-12-25): start at the beginning of *Code*, not the processor. Built: an **Understand it first** walk (`Walk.jsx`, `walk.test.js`), small steps that each ask something answerable from the step before and open only when answered. Lesson 0.1 uses it: counting flashes, why it is slow and ambiguous, then slots, doubling and a code (commit 68f55b00e). Owner tried 0.1: "I like the shape of this better"; "all the way up, make each lesson teach mastery". Walks done: Stage 0 (0.1–0.6), Stage 1 (1.1–1.9, 1.9 in `steps/deeper.js`), Stage 2 (2.1–2.9; 2.8 walks Code's road from adding by hand to a counter to instructions, jumps and decisions), Stage 3 (3.1–3.10), Stage 4 (4.1–4.7), Stage 5 (5.1–5.7), Stage 6 (6.1–6.7), Stage 7 (7.1–7.6), Stage 8 (8.1–8.7), Stage 9 (9.1–9.6), Stage 10 (10.1–10.8), Stage 11 (11.1–11.6), Stage 12 (12.1–12.6), Stage 13 (13.1–13.6), Stage 14 (14.1–14.6): every lesson has one. Add walks with the scratchpad's `addwalk.py <file> <walks.json>` (inserts after `makes:`); browser-check with `walkall.mjs <theme> <id-prefix>`. Added in *Code*'s order (bytes and hexadecimal, then character codes, before the adder): 1.7 hexadecimal and any base (`fcu-1-hex`, widget `hex`, flow `fromBase`) and 1.8 character codes (`fcu-1-ascii`, widget `ascii`, flow `upperCase`). The adder, glitch and CMOS lessons are now 1.9 to 1.11; their ids did not change. Next: row 2 onwards, starting with a machine that runs real programs. |
| 2 | Understanding pass, stages 0 to 6 | The same treatment for every idea below the language: why binary, relays and gates, the adder, feedback and memory, the clock, the assembler, the scanner, parser and compiler, the kernel. Lessons with almost no code or explanation (6.3, 6.2, 3.9, 3.1, 3.5) are rebuilt first. | Every lesson now has an **Understand it first** walk (row 1). 6.3 was the thinnest (4 lines for the learner): it now has the learner write print, print-a-character (codes from 1.8) and read, with an echo program as the check. 6.2, 3.9, 3.1 and 3.5 have 18 to 31 lines and 100+ words of walk each; left as they are unless the owner finds them thin. |
| 3 | A machine that can run real programs | Wider words and more memory, shifts so multiplication is cheap, and in Tally: functions with their own variables (stack frames), lists and pointers, text (character codes), multiply and divide in a small library. | Built 2026-12-25 as **Stage 4 · A real language** (stage-4b, `steps/stage6b.js`, file `language2.js`, `flows18.js`, `widgets/Tally2.jsx`), lessons 4.8–4.14: products before sums (scan2, parseTerm2 with calls and list items, parseProduct), statements (fn, return, calls, lists, text as codes + 0, stores), an interpreter where each call gets its own variables (callFn, recursion), lists compiled as worked-out addresses (compileItem, compile2, runTally2), calls compiled with the caller's words and temporaries saved on the stack so recursion works (compileCall), a library written in Tally (mul by double-and-add on the top bit, div by counting), and a gate where the machine writes a number as text. Not done: wider words and more memory (12 bits caps div at 2047, and memory fits about 230 words of program); shifts. |
| 4 | Devices | A screen and a keyboard wired to memory (writing a word lights pixels; a key press appears in a word), taught from how real devices work. The graphing calculator from Phase 2 becomes the first program to use the screen. | Built 2026-12-25 as **Stage 4 · A screen and a keyboard** (stage-4c, `steps/stage6c.js`, file `devices.js`, widget `devices` in `widgets/Devices.jsx`, flows in `flows18.js`), lessons 4.15–4.18: the screen is words 224–239 (16 rows × 12 pixels) placed by `placeDevices`, `readScreen`; `plot(x, y)` written in Tally (bit by doubling, lit-test by shifting to the top bit); the key word 240 written by the keyboard, polling with release-then-press, `readLineTally`; gate: `graphProgram(f)` draws y = f(x) through the learner's library, checked against `graphRows`. Memory is the limit: the parabola program is 210 of 224 words, the stack has 15. Machine steps cost ~0.4 ms (gate-built RAM), so `runDevices` stops at 20 000 steps. |
| 5 | A small library and OS | Written by the learner in Tally: maths, memory allocation, drawing, text output, reading keys. | Built across Stage 4 rather than as one lesson: maths is `library()` (mul by double-and-add, div, 4.13), text output is `digitsProgram` (4.14), drawing is `plotTally` (4.16), reading keys is `readLineTally` (4.17), and the system calls of 6.3 (print, print a character, read a character) are written by the learner. Not built: memory allocation, because Tally 2 has no pointers and the machine has 256 words, 15 of them stack; it waits for a machine with wider words. |
| 6 | A game of the learner's own on their own machine | An original game written in Tally, compiled by their compiler, running on their processor, drawing on their screen. | Built 2026-12-25 as lesson 4.19 (`fcu-4-19-game`, `gameProgram(wait)`): a dot falls in columns stepping by 7, a two-pixel paddle moves with A and D, three misses halt the program. 215 words, using a `bits` table instead of computed powers of 2 and no functions (no frames). The `devices` widget gets a live play mode: the key word holds the key held now, arrow keys stand for A and D, on-screen buttons for pointer users, score and misses read from memory. Checks play it with key schedules (`readVar`): no keys → score 0, miss 3; hold A → p 0, score 1; hold D → p 10. Played in the browser in light and dark: holding ← ends with score 1 after ~12 900 steps, about 5 s. |
| 7 | Tie the top half back | Each of stages 7 to 14 says what on the learner's machine it builds on, and runs there where that is honest. | Built 2026-12-25: the first lesson of each of stages 7–14 opens with an **On your machine** walk step and a question answered from it: 7 the 256-word memory forces data onto the disk; 8 the telegraph wire of stage 0 and the keyboard word of 4.17; 9 what one machine's write-ahead log can't survive; 10 whole-number division (4.18's staircase) and why floats; 11 the compiled `c = c + 1` and the one instruction between LOAD and STORE that the timer of 6.2 can split; 12 mul as a library loop (4.13); 13 the game of 4.19 as events, state and redrawing 3 of 16 rows; 14 counting steps, not time (4.13). Not built: running the lost update of 11.1 on the learner's Machine2 with two programs under the OS of stage 6; the stages still run in JavaScript. |
