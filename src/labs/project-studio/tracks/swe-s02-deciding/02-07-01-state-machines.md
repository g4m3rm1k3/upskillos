---
title: "State Machines: States, Events and Guards"
runtime: none
---

Stack Blockfall's pieces in the middle, Up then Space, thirteen times. On the thirteenth, the next piece has no room at the top, and the game stops with `Game.lockPiece: postcondition broken: square 0,3 overlaps a filled square`. The contract from 02-06-01 is right to stop it: the game has reached a situation its code doesn't describe. Blockfall knows how to play, and, since 01-05-03, how to be paused (a `paused` flag, and an `if` in the key handler). It has no idea how to *end*, or how to begin. Each of those is a **state**, and a program that handles states with scattered flags and `if`s gets them wrong in the gaps between: a key that works while paused, a timer that runs on after the end. This lesson writes Blockfall's states down as a **state machine**: a table of every state, every event, and where each event leads, with **guards** for the choices. Then the game runs from the table.

**By the end you can:**

- Describe a program's behaviour as states, events, transitions, guards and actions, with an initial state and terminal states.
- Write a transition table, and drive a program from it.
- Tell a Moore machine (what's shown depends on the state) from a Mealy machine (what's done depends on the transition).
- Test a state machine's transitions directly.

**You need:** 01-01-04 (a program as a state machine), 01-05-03 (Blockfall's keys and timer), 02-06-01 (`contracts.js`). Blockfall is opened from disk and reloaded after each change.

## A game with no idea it's over

Reload `index.html` and try it: Up, Space, thirteen times. The console shows the broken rules and the contract, and the board stops redrawing.

```predict
question: Where does Blockfall's code decide that the game is over?
choice: In Game.lockPiece
choice: In the key handler
choice: Nowhere
answer: Nowhere
explain: There's no code for it at all: lockPiece always makes a new piece, even when it overlaps the stack, and the contract catches the result. "Over" isn't a value anything holds, so nothing can check for it. A situation the program doesn't name is one it can't handle; naming it is the first step.
```

## Every key, one question {#every-key-one-question}

Before the game gets an end, look for more of the same. Space can break the rules, because it brings in a new piece and nobody asks whether there's room. Ask that of every key:

| Key | What it changes | Can the piece end up on a filled square? |
|---|---|---|
| Arrows | The piece moves | No: `canMove` is asked first |
| x | The piece turns | No: every turned square must be free |
| Up | The piece falls | No: it moves only while it can |
| z | Back to an earlier state | No: that state obeyed the rules once |
| c | Another piece comes in at the top | ? |

**Find the fault.** Reload `index.html`. Press Down, x, Up, Space, four times over. Then Up, Space, three times. Now c, with the console open. What does the contract say, and which question did `hold` forget?

```hints
nudge: hold brings in a new piece at the top. What does rotate do before it changes the piece?
concept: The falling I fits, because it's only one row high. The T that comes in is two rows high, and its lower square is already taken. rotate works out the turned piece first, and takes it only if every square is free. hold must do the same with the incoming piece.
shape: Work out incoming before the if. Then: const fits = newPiece(incoming).every(…isFree…), and if (this.#canHold && fits).
answer: The console shows "Game.hold: postcondition broken: square 1,4 overlaps a filled square". In game.js, change the start of hold to:
~~~javascript
  hold() {
    const incoming = this.#held ?? nextShape(this.#shape);
    const fits = newPiece(incoming).every((cell) => isFree(this.#board, cell.row, cell.col));
    if (this.#canHold && fits) {
~~~
The two lines that worked out incoming inside the if move up. The rest stays. When there's no room, c does nothing, just as x does nothing when a turn doesn't fit.
```

No test found this. No player reported it either, since it needs a high stack and a hold at the right moment. The contract was there waiting, and the question "can this event break the rule?", asked once for each event, led to it. That's a habit worth keeping: **list the events, and ask each one the same question.** The rest of this lesson turns the list into the program.

Commit the repair, in `blockfall`:

```
git add game.js
git commit -m "Refuse a hold when the incoming piece has no room"
```

```check
page blockfall/index.html "(() => { const press = (...keys) => { for (const key of keys) document.dispatchEvent(new KeyboardEvent('keydown', { key: key })); }; for (let i = 0; i < 4; i++) press('ArrowDown', 'x', 'ArrowUp', ' '); for (let i = 0; i < 3; i++) press('ArrowUp', ' '); press('c'); return [game.pieceCount(), game.shape() === 'I', game.held() === null]; })()" [7,true,true] errors=none -- With no room for the T, holding should do nothing: the I goes on falling, and no contract breaks.
```

## The words of a machine {#the-words-of-a-machine}

A **state machine** (01-01-04) has:

- **States**: the situations the program can be in, exactly one at a time. Blockfall: `menu`, `playing`, `paused`, `clearing` (rows just cleared, shown for a moment), `over`.
- **Events**: things that happen: a key (`start`, `pause`, `lock`, `move`), or a timer (`cleared`).
- **Transitions**: in this state, on this event, go to that state.
- **Guards**: conditions that choose between transitions for the same event. Locking in `playing` can lead to `over`, `clearing` or `playing`, depending on what the lock does.
- **Actions**: what's done along the way (lock the piece, start a new game).
- An **initial** state (`menu`) and, here, one state that's **terminal** for a game: in `over`, nothing happens except starting again.

```predict
question: Blockfall has 5 states and 5 kinds of event: start, move, pause, lock, cleared. In how many situations can an event arrive?
answer: 25
explain: Any event can arrive in any state, so 5 × 5 = 25 pairs. A player who presses p on the "game over" screen is one of them. For each pair, somebody decides what happens, or nobody does and it happens anyway. With a table you can see all 25 at once.
```

## The table {#the-table}

Write the transitions down as rows. Create `states.js` in `blockfall`:

```js file=blockfall/states.js
// Blockfall's game as a state machine. The game is always in exactly one of
// these states; an event either moves it to a state (perhaps the same one)
// or is ignored.
const STATES = ["menu", "playing", "paused", "clearing", "over"];
const INITIAL_STATE = "menu";

// Every move the game can make: [state, event, guard, next state]. The
// first row whose state and event match, and whose guard is null or true,
// decides, so the order of the lock rows matters. An event with no row in a
// state is ignored there. This table is the whole rule.
const TRANSITIONS = [
  ["menu", "start", null, "playing"],
  ["playing", "move", null, "playing"],
  ["playing", "pause", null, "paused"],
  ["paused", "pause", null, "playing"],
  ["playing", "lock", "blocksNext", "over"],
  ["playing", "lock", "clearsRows", "clearing"],
  ["playing", "lock", null, "playing"],
  ["clearing", "cleared", null, "playing"],
  ["over", "start", null, "playing"],
];

```

`TRANSITIONS` is the whole behaviour, in nine rows: anything not in it is **ignored**, so in `paused` the arrows do nothing and in `over` only `start` does anything, without a single `if` saying so. The lock rows are in order, and the order is a decision: a lock that both clears rows *and* leaves no room for the next piece ends the game, because the `blocksNext` row comes first. 

## When two guards are true {#when-two-guards-are-true}

Look at the three lock rows again. Two guards can each be true or false, so there are four cases. This runs them through the rows in this order, and with the first two swapped:

```trace javascript Does the order matter?
const over = ["blocksNext", "over"];
const clearing = ["clearsRows", "clearing"];
const always = [null, "playing"];

function decide(rows, facts) {
  for (const [guard, to] of rows) {
    if (guard === null || facts[guard]) {
      return to;
    }
  }
  return null;
}

for (const blocksNext of [false, true]) {
  for (const clearsRows of [false, true]) {
    const facts = { blocksNext, clearsRows };
    const one = decide([over, clearing, always], facts);
    const two = decide([clearing, over, always], facts);
    console.log("blocks", blocksNext, "clears", clearsRows, "|", one, "|", two, one === two ? "" : "<- differ");
  }
}
> In how many of the four cases does the order matter? What do the guards have in common there?
> Leave out the row called always. Which case has no answer then?
```

Order matters exactly where two guards are true together, and here that's one case of four. The last row has no guard, so it catches everything the others left. Those are the two questions to ask of any guarded rows: **can two be true at once**, and **can none be true?**

The function that reads the rows is short, and you've just seen how it works. Add it to `states.js`:

```js edit=blockfall/states.js mode=append

// The state an event leads to, or null if this state ignores it. facts
// holds the guards' answers, worked out when the event happens.
function nextState(state, event, facts = {}) {
  for (const [from, on, guard, to] of TRANSITIONS) {
    if (from === state && on === event && (guard === null || facts[guard] === true)) {
      return to;
    }
  }
  return null;
}
```

It's a pure function: the same state, event and facts always give the same answer, so you can test every transition without a game.

## Questions a table can answer {#questions-a-table-can-answer}

Behaviour written in `if`s can only be run. Behaviour written as data can be **examined** by another program. Can the player get to every state? Can they get stuck? Follow the rows from `menu`:

```trace javascript Where can you get to?
const rows = [
  ["menu", "playing"], ["playing", "paused"], ["paused", "playing"],
  ["playing", "over"], ["playing", "clearing"], ["clearing", "playing"],
  ["over", "playing"],
];
const reach = (start) => {
  const seen = [start];
  for (const state of seen) {
    for (const [from, to] of rows) {
      if (from === state && !seen.includes(to)) {
        seen.push(to);
      }
    }
  }
  return seen;
};
console.log("from menu:", reach("menu").join(", "));
console.log("from over:", reach("over").join(", "));
> Take out the row ["over", "playing"]. What does the second line say, and what would the player notice?
> Which state can't be reached from over? Is that a fault or a decision?
```

From `menu` you can get everywhere. From `over` you can get everywhere except back to `menu`: nothing in the table leads there. The search is `for … of` over a list that grows while it's read, so it goes on until no new state turns up.

```predict
question: Someone adds a state "settings", and one row: ["menu", "open", null, "settings"]. What will the player find?
choice: Settings can't be reached
choice: Settings can be opened, and never left
choice: Everything works
answer: Settings can be opened, and never left
explain: A row leads in and none leads out, so every event is ignored there: a trap. A state with no way out should be one on purpose. The search from "settings" would show it at once: it reaches only itself.
```

## States, events, transitions

The guards need answers: would this lock clear rows, and would it leave no room for the next piece? You could lock, look, and undo it if the game is over. But then the board is wrong for a moment, and each mistake in undoing it is a new fault. It's safer to **decide first, on a copy, and change afterwards**. The copy costs 20 numbers.

Add `lockFacts` to `states.js`. The whole file:

```js file=blockfall/states.js
// Blockfall's game as a state machine. The game is always in exactly one of
// these states; an event either moves it to a state (perhaps the same one)
// or is ignored.
const STATES = ["menu", "playing", "paused", "clearing", "over"];
const INITIAL_STATE = "menu";

// Every move the game can make: [state, event, guard, next state]. The
// first row whose state and event match, and whose guard is null or true,
// decides, so the order of the lock rows matters. An event with no row in a
// state is ignored there. This table is the whole rule.
const TRANSITIONS = [
  ["menu", "start", null, "playing"],
  ["playing", "move", null, "playing"],
  ["playing", "pause", null, "paused"],
  ["paused", "pause", null, "playing"],
  ["playing", "lock", "blocksNext", "over"],
  ["playing", "lock", "clearsRows", "clearing"],
  ["playing", "lock", null, "playing"],
  ["clearing", "cleared", null, "playing"],
  ["over", "start", null, "playing"],
];

// The state an event leads to, or null if this state ignores it. facts
// holds the guards' answers, worked out when the event happens.
function nextState(state, event, facts = {}) {
  for (const [from, on, guard, to] of TRANSITIONS) {
    if (from === state && on === event && (guard === null || facts[guard] === true)) {
      return to;
    }
  }
  return null;
}

// What a lock would do, worked out without doing it: the facts its guards
// need. Pure, from rules.js's functions: lock a copy, clear it, and see
// whether the next piece would fit at the top.
function lockFacts(board, piece, shape) {
  if (!isLanded(board, piece)) {
    return { clearsRows: false, blocksNext: false };
  }
  const locked = board.slice();
  lock(locked, piece);
  const result = clearFullRows(locked);
  const next = newPiece(nextShape(shape));
  return {
    clearsRows: result.cleared > 0,
    blocksNext: !next.every((cell) => isFree(result.board, cell.row, cell.col)),
  };
}
```

The guards' answers come from `lockFacts`, which works out what a lock *would* do without doing it: lock a copy of the board, clear it, and see whether the next piece fits at the top. That's what keeps `Game.lockPiece` from ever being called when the result would break the rules. The decision happens before the change.

Two classic names for two halves of this. In a **Moore** machine the output depends only on the state: "Paused" is on the screen whenever the state is `paused`, however it got there. In a **Mealy** machine the output belongs to the transition: locking the piece happens on the `playing → clearing` and `playing → playing` transitions, starting a new game on `over → playing`. Blockfall will be both, and the code will show which is which.

```predict
question: A sound should play when rows are cleared. Where does it belong?
choice: In draw, next to the "Cleared!" message
choice: On the transition into clearing
answer: On the transition into clearing
explain: draw runs many times while the state is clearing, and the sound would start again each time. A message may be drawn twice without harm, since it only says what is. A sound, a score or a saved file happens, so it must happen once: when the state changes. That's the difference between Moore and Mealy in practice.
```

## Loading the machine

`states.js` uses `rules.js`'s functions and is used by `game.js`, so it loads between them. In `index.html`, add this line just before `<script src="game.js"></script>`:

```
  <script src="states.js"></script>
```

In `tests.html`, add it just before `<script src="contracts.js"></script>`. Save both. Reload `index.html`: nothing has changed yet, since `game.js` doesn't use the machine.

```check
contains blockfall/index.html "states.js" -- index.html should load states.js, before game.js.
contains blockfall/tests.html "states.js" -- tests.html should load states.js.
page blockfall/tests.html "[nextState('menu', 'start') === 'playing', nextState('over', 'move') === null, testResults.failed]" [true,true,0] errors=none -- The machine should load on the tests page, and every test still pass.
```

## Tests for the machine

Test the table before anything runs from it. Add these to the end of `blockfall/tests.js`:

```js edit=blockfall/tests.js mode=append

// The game's states (states.js).
test("Enter starts a game from the menu, and p pauses and carries on", () => {
  assertEqual([nextState("menu", "start"), nextState("playing", "pause"), nextState("paused", "pause")], ["playing", "paused", "playing"]);
});

test("a state ignores the events it has no transition for", () => {
  assertEqual([nextState("menu", "move"), nextState("paused", "move"), nextState("over", "lock"), nextState("clearing", "pause")], [null, null, null, null]);
});

test("a lock that leaves no room for the next piece ends the game, even if it clears rows", () => {
  assertEqual(nextState("playing", "lock", { clearsRows: true, blocksNext: true }), "over");
});

test("lockFacts sees a lock that clears a row, without changing the board", () => {
  const board = newBoard();
  board[19] = FULL & ~(1 << 4);
  const piece = [16, 17, 18, 19].map((row) => ({ row: row, col: 4 }));
  const before = board.slice();
  assertEqual([lockFacts(board, piece, "I"), board], [{ clearsRows: true, blocksNext: false }, before]);
});
```

The first two tests read the table like a person checking it: starting and pausing go where they should, and states ignore events they have no row for. The third pins down the guard order. The fourth builds a board with a one-square gap in the bottom row and an upright I above it, and checks that `lockFacts` sees the clear coming and leaves the board unchanged. Reload `tests.html`: `32 passed, 0 failed`.

```check
page blockfall/tests.html "[testResults.passed, testResults.failed]" [32,0] errors=none -- With the four machine tests, all 32 should pass.
```

## Keys become events {#keys-become-events}

The table speaks of `start` and `lock`, and the browser speaks of `"Enter"` and `" "`. Something has to translate. Add this to the end of `game.js`:

```js edit=blockfall/game.js mode=append

// The event a key stands for: Enter starts, p pauses, Space locks, and every
// other key with an action moves the game along. Keys without one are null.
function eventFor(key) {
  if (key === "Enter") {
    return "start";
  }
  if (key === "p" || key === "P") {
    return "pause";
  }
  if (key === " ") {
    return "lock";
  }
  return ACTIONS[key] === undefined ? null : "move";
}
```

Every other key with an action is a `move`, since the table treats them alike. A key that means nothing gives `null`, so the page goes on treating it as usual. Reload `index.html`, and try it in the console: `eventFor("p")` is `"pause"`, `eventFor("ArrowUp")` is `"move"`, `eventFor("q")` is `null`.

## One place for every event {#one-place-for-every-event}

Now the engine. Whatever happens goes through one function: ask the table where the event leads; if nowhere, stop; if somewhere, go there and do what belongs to it. Add a first version to the end of `game.js`:

```js edit=blockfall/game.js mode=append

let state = INITIAL_STATE;

// An event: ask the machine where it leads; if anywhere, go there and do what
// that transition does.
function handle(event, key) {
  const facts = event === "lock" ? lockFacts(game.board(), game.piece(), game.shape()) : {};
  const to = nextState(state, event, facts);
  if (to === null) {
    return;
  }
  state = to;
  if (event === "lock" && to !== "over") {
    game.lockPiece();
  } else if (event === "move") {
    ACTIONS[key]();
  }
}
```

The keys don't use it yet, so drive it by hand. Reload `index.html`, and in the console:

```
handle("move", "ArrowDown"); state
handle("start"); state
handle("pause"); state
handle("lock"); state
```

They answer `"menu"`, `"playing"`, `"paused"`, `"paused"`. The first and the last were ignored, and no `if` in `handle` mentions the menu or pausing. The table did it.

```check
page blockfall/index.html "(() => { const seen = []; for (const [event, key] of [['move', 'ArrowDown'], ['start'], ['pause'], ['lock'], ['pause']]) { handle(event, key); seen.push(state); } return [seen.join() === 'menu,playing,paused,paused,playing', eventFor('p') === 'pause', eventFor('q') === null]; })()" [true,true,true] errors=none -- handle should follow the table: a move in the menu and a lock while paused are ignored.
```

## The screen says which state it is {#the-screen-says-which-state-it-is}

First the part that depends only on the state. `state` moves up beside `game`, where `draw` can use it. `draw` ends with a message chosen by the state, and the timer moves the piece only while the state is `playing`. `game` becomes a `let`, because soon there will be a second one. Replace `game.js` with:

```js file=blockfall/game.js
// The game on the screen: one Game, drawn on the canvas, driven by the
// keyboard and a timer. The rules it follows are in rules.js, loaded first.

// One game: its board, its falling piece and its undo history. Only the
// game's own methods can change them, and each one checks the rules after.
class Game {
  #board;
  #piece;
  #shape;
  #held;
  #canHold;
  #history;
  #cleared;
  #score;

  constructor() {
    this.#board = newBoard();
    this.#shape = "T";
    this.#piece = newPiece(this.#shape);
    this.#held = null;
    this.#canHold = true;
    this.#history = [];
    this.#cleared = 0;
    this.#score = 0;
  }

  // A copy of the board, so that nobody outside can change the real one.
  board() {
    return this.#board.slice();
  }

  // The falling piece's squares.
  piece() {
    return this.#piece;
  }

  // The falling piece's shape: "T" or "I".
  shape() {
    return this.#shape;
  }

  // The shape in the hold slot, or null when it's empty.
  held() {
    return this.#held;
  }

  // Put the falling piece in the hold slot, and bring in the held shape (or,
  // with the slot empty, the next shape in turn) new at the top. Once per
  // piece: after holding, c does nothing until the piece locks. Nor does it
  // when the incoming piece has no room at the top.
  hold() {
    const incoming = this.#held ?? nextShape(this.#shape);
    const fits = newPiece(incoming).every((cell) => isFree(this.#board, cell.row, cell.col));
    if (this.#canHold && fits) {
      this.#held = this.#shape;
      this.#shape = incoming;
      this.#piece = newPiece(incoming);
      this.#canHold = false;
    }
    this.#check();
  }

  move(dRow, dCol) {
    if (canMove(this.#board, this.#piece, dRow, dCol)) {
      this.#piece = moved(this.#piece, dRow, dCol);
    }
    this.#check();
  }

  drop() {
    this.#piece = dropped(this.#board, this.#piece);
    this.#check();
  }

  // Turn the piece a quarter clockwise, if it fits where it would go.
  rotate() {
    const turned = rotated(this.#piece);
    if (turned.every((cell) => isFree(this.#board, cell.row, cell.col))) {
      this.#piece = turned;
    }
    this.#check();
  }

  // Lock a landed piece into the board and start a new one.
  lockPiece() {
    if (isLanded(this.#board, this.#piece)) {
      this.#history.push({ board: this.#board.slice(), piece: this.#piece, shape: this.#shape, cleared: this.#cleared, score: this.#score });
      lock(this.#board, this.#piece);
      const result = clearFullRows(this.#board);
      this.#board = result.board;
      this.#cleared += result.cleared;
      this.#score += scoreFor(result.cleared);
      this.#shape = nextShape(this.#shape);
      this.#piece = newPiece(this.#shape);
      this.#canHold = true;
    }
    this.#check();
  }

  // How many pieces are locked in the board: one for each lock that undo
  // could take back.
  pieceCount() {
    return this.#history.length;
  }

  // How many full rows have been cleared since the game began.
  clearedCount() {
    return this.#cleared;
  }

  // The points scored since the game began (SCORING.md).
  score() {
    return this.#score;
  }

  // The game's state as plain values, to be saved. The undo history isn't
  // part of it: a resumed game starts with nothing to undo.
  snapshot() {
    return {
      board: this.#board.slice(),
      shape: this.#shape,
      piece: this.#piece,
      held: this.#held,
      cleared: this.#cleared,
    };
  }

  // A game that carries on from a saved state (decodeSave has checked it).
  // A static method belongs to the class, and can set a new game's fields.
  static fromSnapshot(state) {
    const resumed = new Game();
    resumed.#board = state.board.slice();
    resumed.#shape = state.shape;
    resumed.#piece = state.piece;
    resumed.#held = state.held;
    resumed.#cleared = state.cleared;
    resumed.#check();
    return resumed;
  }

  // Go back to before the last lock, if there was one.
  undo() {
    if (this.#history.length > 0) {
      const saved = this.#history.pop();
      this.#board = saved.board;
      this.#piece = saved.piece;
      this.#shape = saved.shape;
      this.#cleared = saved.cleared;
      this.#score = saved.score;
    }
    this.#check();
  }

  #check() {
    const problems = invariantProblems({ board: this.#board, piece: this.#piece });
    if (problems.length > 0) {
      console.error("Broken rules: " + problems.join("; "));
    }
  }
}

// The saved game, kept in the browser between visits, as text in save.js's
// format.
const SAVE_KEY = "blockfall.save";
let loadProblem = null;

// Carry on from the saved game if there is one. If it can't be read, say why
// and start a new game, leaving the save where it is.
function startingGame() {
  const text = localStorage.getItem(SAVE_KEY);
  if (text === null) {
    return new Game();
  }
  try {
    return Game.fromSnapshot(decodeSave(text));
  } catch (error) {
    if (!(error instanceof SaveError)) {
      throw error;
    }
    loadProblem = error.message;
    console.warn("The saved game wasn't loaded: " + error.message);
    return new Game();
  }
}

let game = startingGame();

// The game's state (states.js).
let state = INITIAL_STATE;

// The best number of rows cleared, kept in the browser's storage between
// visits, as JSON. The Game itself never touches storage.
const BEST_KEY = "blockfall.best";

// The saved best, or 0 when nothing is saved or what is saved is unreadable.
function loadBest() {
  try {
    const saved = JSON.parse(localStorage.getItem(BEST_KEY));
    return Number.isInteger(saved?.rows) ? saved.rows : 0;
  } catch {
    return 0;
  }
}

function saveBest(rows) {
  localStorage.setItem(BEST_KEY, JSON.stringify({ rows: rows, saved: new Date().toISOString().slice(0, 10) }));
}

let best = loadBest();

const canvas = document.getElementById("board");
const context = canvas.getContext("2d");

function drawSquare(row, col, color) {
  context.fillStyle = color;
  context.fillRect(col * SIZE, row * SIZE, SIZE - 1, SIZE - 1);
}

function draw() {
  const board = game.board();
  const piece = game.piece();
  context.fillStyle = "#111";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#eee";
  context.fillText("Pieces: " + game.pieceCount(), 8, 16);
  context.fillText("Rows: " + game.clearedCount(), 8, 32);
  context.fillText("Held: " + (game.held() ?? "-"), 8, 48);
  context.fillText("Best: " + best, 8, 64);
  context.fillText("Score: " + game.score(), 8, 96);
  if (loadProblem !== null) {
    context.fillText("Save not loaded (see the console)", 8, 80);
  }
  for (let row = 0; row < ROWS; row++) {
    let shade = "#888";
    if (isRowFull(board, row)) {
      shade = "#eee";
    }
    for (let col = 0; col < COLS; col++) {
      if ((board[row] & (1 << col)) !== 0) {
        drawSquare(row, col, shade);
      }
    }
  }
  // The ghost: an outline of where the piece will land.
  const ghost = moved(piece, fallDistance(board, piece), 0);
  context.strokeStyle = "#ccc";
  for (const cell of ghost) {
    context.strokeRect(cell.col * SIZE + 1, cell.row * SIZE + 1, SIZE - 3, SIZE - 3);
  }
  let color = "#4af";
  if (isLanded(board, piece)) {
    color = "#fa4";
  }
  for (const cell of piece) {
    drawSquare(cell.row, cell.col, color);
  }
  // What's shown depends only on the state: the Moore part of the machine.
  const MESSAGES = { menu: "Press Enter to start", paused: "Paused", clearing: "Cleared!", over: "Game over: Enter for a new game" };
  if (state in MESSAGES) {
    context.fillStyle = "#ff0";
    context.fillText(MESSAGES[state], 8, 300);
  }
}

// What each key does: a function to call for it. Up drops the piece; Space
// locks a landed piece and starts a new one; z undoes the last lock.
const ACTIONS = {
  ArrowUp: () => game.drop(),
  " ": () => game.lockPiece(),
  z: () => game.undo(),
  x: () => game.rotate(),
  c: () => game.hold(),
  s: () => localStorage.setItem(SAVE_KEY, encodeSave(game.snapshot())),
};

// The arrow keys move the piece, but only to where it fits: each key's name
// and the rows and columns it moves by.
const MOVES = [
  ["ArrowLeft", 0, -1],
  ["ArrowRight", 0, 1],
  ["ArrowDown", 1, 0],
];
for (let i = 0; i < MOVES.length; i++) {
  ACTIONS[MOVES[i][0]] = () => game.move(MOVES[i][1], MOVES[i][2]);
}

// How often the piece falls one row, in milliseconds.
const FALL_MS = 500; // milliseconds between steps down

// Start the piece falling one row every ms milliseconds. The timer keeps
// running; it moves the piece only while the game is playing. Returns a
// function that stops it.
function startFalling(ms) {
  const timer = setInterval(() => {
    if (state === "playing") {
      game.move(1, 0);
      draw();
    }
  }, ms);
  return () => clearInterval(timer);
}

let stopFalling = startFalling(FALL_MS);

// While paused, the piece doesn't fall and only p does anything.
let paused = false;

// p pauses the game, and pressed again, carries on.
ACTIONS.p = () => {
  if (paused) {
    stopFalling = startFalling(FALL_MS);
  } else {
    stopFalling();
  }
  paused = !paused;
};

// With Shift or Caps Lock, a letter key's event.key is the capital letter
// (MDN: the B key gives "B" with Shift). The letters do the same either way.
ACTIONS.Z = ACTIONS.z;
ACTIONS.P = ACTIONS.p;
ACTIONS.X = ACTIONS.x;
ACTIONS.C = ACTIONS.c;
ACTIONS.S = ACTIONS.s;

// Keys that do something once per press. Held down, a key repeats its
// keydown event, with event.repeat set to true (MDN, KeyboardEvent.repeat);
// moving should repeat, but locking, undoing and pausing shouldn't.
const ONCE_PER_PRESS = new Set([" ", "z", "Z", "p", "P", "x", "X", "c", "C", "s", "S"]);

// Each key calls its action, if it has one, and redraws.
document.addEventListener("keydown", (event) => {
  const action = ACTIONS[event.key];
  if (action === undefined || (paused && action !== ACTIONS.p)) {
    return;
  }
  if (event.repeat && ONCE_PER_PRESS.has(event.key)) {
    event.preventDefault();
    return;
  }
  event.preventDefault();
  action();
  if (game.clearedCount() > best) {
    best = game.clearedCount();
    saveBest(best);
  }
  draw();
});

draw();

// The event a key stands for: Enter starts, p pauses, Space locks, and every
// other key with an action moves the game along. Keys without one are null.
function eventFor(key) {
  if (key === "Enter") {
    return "start";
  }
  if (key === "p" || key === "P") {
    return "pause";
  }
  if (key === " ") {
    return "lock";
  }
  return ACTIONS[key] === undefined ? null : "move";
}

// An event: ask the machine where it leads; if anywhere, go there and do what
// that transition does.
function handle(event, key) {
  const facts = event === "lock" ? lockFacts(game.board(), game.piece(), game.shape()) : {};
  const to = nextState(state, event, facts);
  if (to === null) {
    return;
  }
  state = to;
  if (event === "lock" && to !== "over") {
    game.lockPiece();
  } else if (event === "move") {
    ACTIONS[key]();
  }
}
```

Reload `index.html`. "Press Enter to start" stands on the board, and the piece hangs still at the top. Enter does nothing yet, so start it from the console: `handle("start"); draw()`. The message goes, and the piece begins to fall. Nobody started a timer: it was ticking all along, and the state let it through.

```check
page blockfall/index.html "(() => { const before = state; handle('start'); draw(); return [before === 'menu', state === 'playing', FALL_MS === 500]; })()" [true,true,true] errors=none -- The game should begin in the menu, and handle("start") should set it playing.
contains blockfall/game.js "MESSAGES" -- draw should choose its message by the state.
```

## The game, driven by the table

Now connect the keys. They go through `handle` too, and `over` and `clearing` get what belongs to them. `eventFor` and `handle` move up, above the key handler. Replace `game.js` with:

```js file=blockfall/game.js
// The game on the screen: one Game, drawn on the canvas, driven by the
// keyboard and a timer. The rules it follows are in rules.js, loaded first.

// One game: its board, its falling piece and its undo history. Only the
// game's own methods can change them, and each one checks the rules after.
class Game {
  #board;
  #piece;
  #shape;
  #held;
  #canHold;
  #history;
  #cleared;
  #score;

  constructor() {
    this.#board = newBoard();
    this.#shape = "T";
    this.#piece = newPiece(this.#shape);
    this.#held = null;
    this.#canHold = true;
    this.#history = [];
    this.#cleared = 0;
    this.#score = 0;
  }

  // A copy of the board, so that nobody outside can change the real one.
  board() {
    return this.#board.slice();
  }

  // The falling piece's squares.
  piece() {
    return this.#piece;
  }

  // The falling piece's shape: "T" or "I".
  shape() {
    return this.#shape;
  }

  // The shape in the hold slot, or null when it's empty.
  held() {
    return this.#held;
  }

  // Put the falling piece in the hold slot, and bring in the held shape (or,
  // with the slot empty, the next shape in turn) new at the top. Once per
  // piece: after holding, c does nothing until the piece locks. Nor does it
  // when the incoming piece has no room at the top.
  hold() {
    const incoming = this.#held ?? nextShape(this.#shape);
    const fits = newPiece(incoming).every((cell) => isFree(this.#board, cell.row, cell.col));
    if (this.#canHold && fits) {
      this.#held = this.#shape;
      this.#shape = incoming;
      this.#piece = newPiece(incoming);
      this.#canHold = false;
    }
    this.#check();
  }

  move(dRow, dCol) {
    if (canMove(this.#board, this.#piece, dRow, dCol)) {
      this.#piece = moved(this.#piece, dRow, dCol);
    }
    this.#check();
  }

  drop() {
    this.#piece = dropped(this.#board, this.#piece);
    this.#check();
  }

  // Turn the piece a quarter clockwise, if it fits where it would go.
  rotate() {
    const turned = rotated(this.#piece);
    if (turned.every((cell) => isFree(this.#board, cell.row, cell.col))) {
      this.#piece = turned;
    }
    this.#check();
  }

  // Lock a landed piece into the board and start a new one.
  lockPiece() {
    if (isLanded(this.#board, this.#piece)) {
      this.#history.push({ board: this.#board.slice(), piece: this.#piece, shape: this.#shape, cleared: this.#cleared, score: this.#score });
      lock(this.#board, this.#piece);
      const result = clearFullRows(this.#board);
      this.#board = result.board;
      this.#cleared += result.cleared;
      this.#score += scoreFor(result.cleared);
      this.#shape = nextShape(this.#shape);
      this.#piece = newPiece(this.#shape);
      this.#canHold = true;
    }
    this.#check();
  }

  // How many pieces are locked in the board: one for each lock that undo
  // could take back.
  pieceCount() {
    return this.#history.length;
  }

  // How many full rows have been cleared since the game began.
  clearedCount() {
    return this.#cleared;
  }

  // The points scored since the game began (SCORING.md).
  score() {
    return this.#score;
  }

  // The game's state as plain values, to be saved. The undo history isn't
  // part of it: a resumed game starts with nothing to undo.
  snapshot() {
    return {
      board: this.#board.slice(),
      shape: this.#shape,
      piece: this.#piece,
      held: this.#held,
      cleared: this.#cleared,
    };
  }

  // A game that carries on from a saved state (decodeSave has checked it).
  // A static method belongs to the class, and can set a new game's fields.
  static fromSnapshot(state) {
    const resumed = new Game();
    resumed.#board = state.board.slice();
    resumed.#shape = state.shape;
    resumed.#piece = state.piece;
    resumed.#held = state.held;
    resumed.#cleared = state.cleared;
    resumed.#check();
    return resumed;
  }

  // Go back to before the last lock, if there was one.
  undo() {
    if (this.#history.length > 0) {
      const saved = this.#history.pop();
      this.#board = saved.board;
      this.#piece = saved.piece;
      this.#shape = saved.shape;
      this.#cleared = saved.cleared;
      this.#score = saved.score;
    }
    this.#check();
  }

  #check() {
    const problems = invariantProblems({ board: this.#board, piece: this.#piece });
    if (problems.length > 0) {
      console.error("Broken rules: " + problems.join("; "));
    }
  }
}

// The saved game, kept in the browser between visits, as text in save.js's
// format.
const SAVE_KEY = "blockfall.save";
let loadProblem = null;

// Carry on from the saved game if there is one. If it can't be read, say why
// and start a new game, leaving the save where it is.
function startingGame() {
  const text = localStorage.getItem(SAVE_KEY);
  if (text === null) {
    return new Game();
  }
  try {
    return Game.fromSnapshot(decodeSave(text));
  } catch (error) {
    if (!(error instanceof SaveError)) {
      throw error;
    }
    loadProblem = error.message;
    console.warn("The saved game wasn't loaded: " + error.message);
    return new Game();
  }
}

let game = startingGame();

// The game's state (states.js), and how long the board shows cleared rows.
let state = INITIAL_STATE;
const CLEAR_MS = 300;

// The best number of rows cleared, kept in the browser's storage between
// visits, as JSON. The Game itself never touches storage.
const BEST_KEY = "blockfall.best";

// The saved best, or 0 when nothing is saved or what is saved is unreadable.
function loadBest() {
  try {
    const saved = JSON.parse(localStorage.getItem(BEST_KEY));
    return Number.isInteger(saved?.rows) ? saved.rows : 0;
  } catch {
    return 0;
  }
}

function saveBest(rows) {
  localStorage.setItem(BEST_KEY, JSON.stringify({ rows: rows, saved: new Date().toISOString().slice(0, 10) }));
}

let best = loadBest();

const canvas = document.getElementById("board");
const context = canvas.getContext("2d");

function drawSquare(row, col, color) {
  context.fillStyle = color;
  context.fillRect(col * SIZE, row * SIZE, SIZE - 1, SIZE - 1);
}

function draw() {
  const board = game.board();
  const piece = game.piece();
  context.fillStyle = "#111";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#eee";
  context.fillText("Pieces: " + game.pieceCount(), 8, 16);
  context.fillText("Rows: " + game.clearedCount(), 8, 32);
  context.fillText("Held: " + (game.held() ?? "-"), 8, 48);
  context.fillText("Best: " + best, 8, 64);
  context.fillText("Score: " + game.score(), 8, 96);
  if (loadProblem !== null) {
    context.fillText("Save not loaded (see the console)", 8, 80);
  }
  for (let row = 0; row < ROWS; row++) {
    let shade = "#888";
    if (isRowFull(board, row)) {
      shade = "#eee";
    }
    for (let col = 0; col < COLS; col++) {
      if ((board[row] & (1 << col)) !== 0) {
        drawSquare(row, col, shade);
      }
    }
  }
  // The ghost: an outline of where the piece will land.
  const ghost = moved(piece, fallDistance(board, piece), 0);
  context.strokeStyle = "#ccc";
  for (const cell of ghost) {
    context.strokeRect(cell.col * SIZE + 1, cell.row * SIZE + 1, SIZE - 3, SIZE - 3);
  }
  let color = "#4af";
  if (isLanded(board, piece)) {
    color = "#fa4";
  }
  for (const cell of piece) {
    drawSquare(cell.row, cell.col, color);
  }
  // What's shown depends only on the state: the Moore part of the machine.
  const MESSAGES = { menu: "Press Enter to start", paused: "Paused", clearing: "Cleared!", over: "Game over: Enter for a new game" };
  if (state in MESSAGES) {
    context.fillStyle = "#ff0";
    context.fillText(MESSAGES[state], 8, 300);
  }
}

// What each key does: a function to call for it. Up drops the piece; Space
// locks a landed piece and starts a new one; z undoes the last lock.
const ACTIONS = {
  ArrowUp: () => game.drop(),
  " ": () => game.lockPiece(),
  z: () => game.undo(),
  x: () => game.rotate(),
  c: () => game.hold(),
  s: () => localStorage.setItem(SAVE_KEY, encodeSave(game.snapshot())),
};

// The arrow keys move the piece, but only to where it fits: each key's name
// and the rows and columns it moves by.
const MOVES = [
  ["ArrowLeft", 0, -1],
  ["ArrowRight", 0, 1],
  ["ArrowDown", 1, 0],
];
for (let i = 0; i < MOVES.length; i++) {
  ACTIONS[MOVES[i][0]] = () => game.move(MOVES[i][1], MOVES[i][2]);
}

// How often the piece falls one row, in milliseconds.
const FALL_MS = 500; // milliseconds between steps down

// Start the piece falling one row every ms milliseconds. The timer keeps
// running; it moves the piece only while the game is playing. Returns a
// function that stops it.
function startFalling(ms) {
  const timer = setInterval(() => {
    if (state === "playing") {
      game.move(1, 0);
      draw();
    }
  }, ms);
  return () => clearInterval(timer);
}

startFalling(FALL_MS);

// With Shift or Caps Lock, a letter key's event.key is the capital letter
// (MDN: the B key gives "B" with Shift). The letters do the same either way.
ACTIONS.Z = ACTIONS.z;
ACTIONS.X = ACTIONS.x;
ACTIONS.C = ACTIONS.c;
ACTIONS.S = ACTIONS.s;

// Keys that do something once per press. Held down, a key repeats its
// keydown event, with event.repeat set to true (MDN, KeyboardEvent.repeat);
// moving should repeat, but locking, undoing and pausing shouldn't.
const ONCE_PER_PRESS = new Set([" ", "z", "Z", "p", "P", "x", "X", "c", "C", "s", "S"]);

// The event a key stands for: Enter starts, p pauses, Space locks, and every
// other key with an action moves the game along. Keys without one are null.
function eventFor(key) {
  if (key === "Enter") {
    return "start";
  }
  if (key === "p" || key === "P") {
    return "pause";
  }
  if (key === " ") {
    return "lock";
  }
  return ACTIONS[key] === undefined ? null : "move";
}

// An event: ask the machine where it leads; if anywhere, go there and do what
// that transition does (the Mealy part: actions belong to transitions).
function handle(event, key) {
  const facts = event === "lock" ? lockFacts(game.board(), game.piece(), game.shape()) : {};
  const from = state;
  const to = nextState(from, event, facts);
  if (to === null) {
    return;
  }
  state = to;
  if (event === "start" && from === "over") {
    game = new Game();
  } else if (event === "lock" && to !== "over") {
    game.lockPiece();
  } else if (event === "move") {
    ACTIONS[key]();
  }
  if (to === "clearing") {
    setTimeout(() => {
      handle("cleared");
      draw();
    }, CLEAR_MS);
  }
  if (game.clearedCount() > best) {
    best = game.clearedCount();
    saveBest(best);
  }
}

document.addEventListener("keydown", (event) => {
  const name = eventFor(event.key);
  if (name === null) {
    return;
  }
  event.preventDefault();
  if (event.repeat && ONCE_PER_PRESS.has(event.key)) {
    return;
  }
  handle(name, event.key);
  draw();
});

draw();
```

What's new:

- The message in `draw` is the **Moore** part: it depends on the state alone.
- Pausing is just being in another state, so the `paused` flag and `ACTIONS.p` are gone, and nobody stops or starts the timer.
- `handle` does the **Mealy** part: a new game when starting from `over`, the lock itself unless it ends the game. Entering `clearing` sets a timer that sends `cleared` 300 milliseconds later. A timer is one more source of events, no different from a key.

```predict
question: Impatient players ask for a row ["clearing", "start", null, "playing"], so that Enter skips the wait. They skip, and clear another row 100 ms later. What does the first timer do?
choice: Nothing: its clearing is over
choice: It ends the second "Cleared!" too early
answer: It ends the second "Cleared!" too early
explain: The first timer still runs, and its cleared arrives while the second clearing is showing. The event doesn't say which clearing it means, and the table can't know. Whenever a state can be left early, its timer has to be stopped, or the event has to carry a number that says whose it is. Today clearing can be left only by its own timer, so there's nothing to mix up.
```

Reload `index.html`. It says "Press Enter to start", and the arrows do nothing until you press Enter. Play; p pauses and carries on. Then stack pieces in the middle, Up then Space, until there's no room: "Game over: Enter for a new game", with no broken rules in the console, and Enter starts again.

Commit, in `blockfall`:

```
git add states.js game.js index.html tests.html tests.js
git commit -m "Run the game from a state machine: menu, playing, paused, clearing, over"
```

```check
page blockfall/index.html "(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' })); return [state === 'menu', game.piece()[0].row]; })()" [true,0] errors=none -- The game should start in the menu, which ignores the arrows.
page blockfall/index.html "(() => { for (const key of ['Enter', 'p', 'ArrowDown']) document.dispatchEvent(new KeyboardEvent('keydown', { key: key })); const paused = [state === 'paused', game.piece()[0].row]; for (const key of ['p', 'ArrowDown']) document.dispatchEvent(new KeyboardEvent('keydown', { key: key })); return [paused, state === 'playing', game.piece()[0].row]; })()" [[true,0],true,1] errors=none -- Enter should start, p pause (ignoring the arrows) and carry on.
page blockfall/index.html "(() => { for (let i = 0; i < 13; i++) for (const key of ['ArrowUp', ' ']) document.dispatchEvent(new KeyboardEvent('keydown', { key: key })); const before = state; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); for (let i = 0; i < 13; i++) for (const key of ['ArrowUp', ' ']) document.dispatchEvent(new KeyboardEvent('keydown', { key: key })); const over = [state === 'over', game.pieceCount()]; document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' })); const still = [state === 'over', game.pieceCount()]; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); return [before === 'menu', over, still, state === 'playing', game.pieceCount()]; })()" [true,[true,12],[true,12],true,0] errors=none -- With no room for the next piece the game should be over, with no broken rules, ignore keys, and start a new game on Enter.
page blockfall/index.html "(() => { for (const key of ['Enter', 'ArrowDown', 'x', 'ArrowUp', ' ', 'ArrowDown', 'ArrowDown', 'x', 'ArrowRight', 'ArrowUp', ' ']) document.dispatchEvent(new KeyboardEvent('keydown', { key: key })); const clearing = [state === 'clearing', game.score()]; handle('cleared'); return [clearing, state === 'playing']; })()" [[true,100],true] errors=none -- A lock that clears a row should go to clearing, and the cleared event back to playing.
run "cd ledger; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../blockfall'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); print('TRANSITIONS' in git('show', 'HEAD:states.js').stdout, 'let paused' not in git('show', 'HEAD:game.js').stdout, git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True True" -- Commit the machine, game.js (with no paused flag left), the pages and the tests.
```

**What else, and why not.** You could keep the flags: `paused`, `over`, `inMenu`, each tested where it matters. With five states that's five flags and the combinations nobody meant (paused *and* over?), each handled, or not, by whichever `if` someone remembered; the table has no combinations, because the state is one value. You could use the **State pattern**: a class per state, each with methods for the events; it scales better when each state has a lot of its own behaviour, and 02-07-02 compares the two. You could draw the machine first as a diagram, which is a fine way to design it; the table is the diagram in a form the program can run and a test can read.

## Your turn: back to the menu

Add one transition: in `paused`, Escape (`event.key` is `"Escape"`) goes back to the menu, as `quit`. From the menu, Enter then carries on **the same game**, since starting from the menu doesn't make a new one. That should take one row in `TRANSITIONS` and one line in `eventFor`. Add a test for it to `tests.js`, reload both pages, and commit `states.js`, `game.js` and `tests.js`.

```hints
nudge: Where does the machine decide what an event does? And where does a key become an event?
concept: A new behaviour is a new row: ["paused", "quit", null, "menu"]. The key needs an event name, so eventFor returns "quit" for "Escape". Nothing else changes: handle already does nothing special for quit, and menu → playing on start keeps the game, because only over → playing makes a new one. Everywhere else, quit is ignored, because no other state has a row for it.
shape: In states.js, after ["paused", "pause", null, "playing"], add ["paused", "quit", null, "menu"]. In game.js's eventFor, before the last line: if (key === "Escape") { return "quit"; }. In tests.js: test("Escape from paused goes to the menu", () => { assertEqual([nextState("paused", "quit"), nextState("playing", "quit")], ["menu", null]); });
answer: In states.js, add after the paused → playing row:
~~~javascript
  ["paused", "quit", null, "menu"],
~~~
In game.js, in eventFor, before the final return:
~~~javascript
  if (key === "Escape") {
    return "quit";
  }
~~~
In tests.js:
~~~javascript
test("Escape from paused goes to the menu, and nowhere else", () => {
  assertEqual([nextState("paused", "quit"), nextState("playing", "quit"), nextState("over", "quit")], ["menu", null, null]);
});
~~~
Then, in blockfall, git add states.js game.js tests.js and git commit -m "Let Escape go back to the menu from paused". The tempting slip is handling Escape in the key handler with an if (state === "paused"), outside the table: it works, and the table no longer tells the whole story.
```

```check
page blockfall/tests.html "[nextState('paused', 'quit') === 'menu', nextState('playing', 'quit') === null, nextState('over', 'quit') === null]" [true,true,true] errors=none -- quit should lead from paused to the menu, and be ignored everywhere else.
page blockfall/index.html "(() => { for (const key of ['Enter', 'ArrowUp', ' ', 'p', 'Escape']) document.dispatchEvent(new KeyboardEvent('keydown', { key: key })); const menu = [state === 'menu', game.pieceCount()]; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); return [menu, state === 'playing', game.pieceCount()]; })()" [[true,1],true,1] errors=none -- Escape while paused should go to the menu, and Enter carry on the same game.
page blockfall/tests.html "[testResults.passed, testResults.failed]" [33,0] errors=none -- With your test, all 33 should pass.
run "cd ledger; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../blockfall'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); print('quit' in git('show', 'HEAD:states.js').stdout, 'Escape' in git('show', 'HEAD:game.js').stdout, git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True True" -- Commit states.js, game.js and tests.js.
```

**What these checks establish, and what they don't.** They check that the table's transitions are the intended ones, that ignored events are ignored, that the guard order ends a game before clearing, that `lockFacts` predicts without changing anything, and that the running game follows the table: the menu, pausing, the end with no broken rules, a new game, clearing and back. They don't wait for the 300 milliseconds of `clearing` to pass (the check sends `cleared` itself), and they can't tell you that the states are the right ones: whether "clearing" should block keys, or a game over should go back to the menu. Those are design decisions, and the table is where they're now written down for anyone to question.

## What you can do now

- A **state machine**: one current **state**; **events**; **transitions** from state to state; **guards** choosing between transitions; **actions** along the way; an **initial** state and **terminal** ones.
- A **transition table** makes the behaviour one piece of data: what's not in it is **ignored**, and the order of guarded rows is a decision.
- Decide **before** changing: work out a transition's facts first (`lockFacts`), so the change never has to be undone.
- **Moore**: output from the state (what's drawn). **Mealy**: output from the transition (what's done).
- Drive the program from the table, and test the table directly.

**Next:** 02-07-02 goes further with machines: hierarchical states, state explosion, making illegal states unrepresentable, a table versus the State pattern, and testing every pair of state and event. Ledger's transactions get a lifecycle: pending, cleared, reconciled.
