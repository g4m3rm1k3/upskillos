---
title: Invariants: Rules the State Must Keep
runtime: none
---

The last two lessons each planted a bug in Blockfall, and neither showed an error. In 01-04-02 the T ended up at column 10 and row 34, on squares that don't exist. In 01-04-03 the undone T sat on top of its own locked copy. Both times the game kept running, and the console stayed empty. Yet both times, the state broke a rule that every correct Blockfall obeys, and nobody had written down: the piece is on the board, and it never overlaps a filled square. Rules like these are **invariants**. This lesson writes Blockfall's down as code, checks them after every key, and then makes the game's state an object that only its own methods can change, so the rules have a few guarded doors to watch instead of every line in the file. That's **encapsulation**. It also separates two kinds of object that the game has been mixing: squares, which are just values, and the game itself, which is one thing that changes over time.

**By the end you can:**

- State a program's invariants as conditions on its state, and write a function that reports which are broken.
- Explain when an invariant must hold (between operations, not during them) and use a check to catch a broken one at the moment it breaks.
- Encapsulate state behind a few methods so that outside code can't break its invariants, and find the remaining holes.
- Tell a value object from an entity, and say how each should be compared and changed.

**You need:** 01-04-01 to 01-04-03, in particular the game-state object and undo from 01-04-03. Work in `blockfall`, with `index.html` open in a browser and the console open.

## Rules nobody wrote down

What must be true of Blockfall's state at every moment you could look at it?

```predict
question: Which of these is an invariant of Blockfall?
choice: The piece is above row 10
choice: After Space, a new T is at the top
choice: No row holds a number above 1023
answer: No row holds a number above 1023
explain: It's true of the state at every moment you could look. "Above row 10" is sometimes true. "After Space, a new T" says what one operation does, which is a promise about lock, not a rule about every state.
```

Go through the state's parts:

1. **The board** has exactly `ROWS` (20) rows.
2. **Each row** is a whole number from 0 to `FULL` (1023): ten bits, nothing else. A row of 5000 would have bits in columns that don't exist.
3. **The piece** has exactly 4 squares.
4. **Every square of the piece** is on the board: its row from 0 to 19, its column from 0 to 9.
5. **No square of the piece** overlaps a filled square of the board.

Each is an invariant: a condition on the state that the program promises is always true.

Written as code, the rules become a function that looks at a state and lists the ones it breaks. An empty list means the state is sound. Start with the board, rules 1 and 2:

- It takes the state as an argument, `s`, rather than reading the global `state`. That makes it pure (01-04-02): you can ask it about any state, including one you build in the console to see what it says.
- `Number.isInteger(x)` is `true` for whole numbers only: not for `1.5`, and not for something that isn't a number at all.
- It collects *every* broken rule instead of stopping at the first. When something breaks, the whole list tells you more than its first line.

Add it after `dropped`:

```javascript file=blockfall/game.js
// The board: 20 rows of 10 squares. Each row is one number: bit c is
// column c, 1 for a filled square and 0 for an empty one.
const ROWS = 20;
const COLS = 10;
const SIZE = 30; // pixels per square

// A new board: 20 rows, with some filled squares at the bottom.
// Column 0 is the rightmost bit.
function newBoard() {
  const board = new Array(ROWS).fill(0);
  board[19] = 0b1111001111;
  board[18] = 0b1100000001;
  return board;
}

// A row with every square filled: ten 1 bits. 1 << COLS is a 1 followed by
// ten 0s, and subtracting 1 turns it into ten 1s, as 1000 - 1 is 999.
const FULL = (1 << COLS) - 1;

// Is every square in the row filled? One comparison, not ten.
function isRowFull(row) {
  return state.board[row] === FULL;
}

// How many 1 bits n has: add the lowest bit, then shift n right so the
// next bit becomes the lowest, until no 1 bits are left.
function countBits(n) {
  let count = 0;
  while (n !== 0) {
    count += n & 1;
    n = n >> 1;
  }
  return count;
}

// The parity of n: 1 if it has an odd number of 1 bits, 0 if even.
function parity(n) {
  return countBits(n) % 2;
}

// A new piece at the top of the board: the squares it covers. This one is a T.
function newPiece() {
  return [
    { row: 0, col: 3 },
    { row: 0, col: 4 },
    { row: 0, col: 5 },
    { row: 1, col: 4 },
  ];
}

// Everything that changes during a game, in one object: the board and
// the falling piece.
let state = { board: newBoard(), piece: newPiece() };

// Copy a piece into the board: set the bit of each square it covers.
function lock(cells) {
  for (const cell of cells) {
    state.board[cell.row] = state.board[cell.row] | (1 << cell.col);
  }
}

// Is the square at (row, col) on the board and empty?
function isFree(row, col) {
  return row >= 0 && row < ROWS && col >= 0 && col < COLS && (state.board[row] & (1 << col)) === 0;
}

// The piece's squares after a move of dRow rows down and dCol columns right.
// A pure function: it builds new squares and leaves the ones it's given alone,
// so asking "where would it go?" never moves anything.
function moved(cells, dRow, dCol) {
  return cells.map((cell) => ({ row: cell.row + dRow, col: cell.col + dCol }));
}

// A piece is blocked when some one of its moved squares isn't free.
function isBlocked(cells, dRow, dCol) {
  return moved(cells, dRow, dCol).some((cell) => !isFree(cell.row, cell.col));
}

// Not blocked means every moved square is free.
function canMove(cells, dRow, dCol) {
  return !isBlocked(cells, dRow, dCol);
}

// A piece has landed when some square right below one of its squares isn't free.
function isLanded(cells) {
  return cells.some((cell) => !isFree(cell.row + 1, cell.col));
}

// Where a piece would come to rest if it fell straight down: keep moving it
// down a row while it can. Pure: the piece it's given doesn't move.
function dropped(cells) {
  let result = cells;
  while (canMove(result, 1, 0)) {
    result = moved(result, 1, 0);
  }
  return result;
}

// The rules the game's state must always obey. Returns a list of the rules
// state s breaks, as sentences; an empty list means s is sound.
function invariantProblems(s) {
  const problems = [];
  if (s.board.length !== ROWS) {
    problems.push("the board has " + s.board.length + " rows, not " + ROWS);
  }
  for (let row = 0; row < s.board.length; row++) {
    const bits = s.board[row];
    if (!Number.isInteger(bits) || bits < 0 || bits > FULL) {
      problems.push("row " + row + " holds " + bits + ", not 0 to " + FULL);
    }
  }
  return problems;
}

const canvas = document.getElementById("board");
const context = canvas.getContext("2d");

function drawSquare(row, col, color) {
  context.fillStyle = color;
  context.fillRect(col * SIZE, row * SIZE, SIZE - 1, SIZE - 1);
}

function draw() {
  context.fillStyle = "#111";
  context.fillRect(0, 0, canvas.width, canvas.height);
  for (let row = 0; row < ROWS; row++) {
    let shade = "#888";
    if (isRowFull(row)) {
      shade = "#eee";
    }
    for (let col = 0; col < COLS; col++) {
      if ((state.board[row] & (1 << col)) !== 0) {
        drawSquare(row, col, shade);
      }
    }
  }
  let color = "#4af";
  if (isLanded(state.piece)) {
    color = "#fa4";
  }
  for (const cell of state.piece) {
    drawSquare(cell.row, cell.col, color);
  }
}

// The game as it was before each lock, most recent last, for undo.
const history = [];

// Arrow keys move the piece, but only to where it fits. Up drops it.
// Space locks a landed piece into the board and starts a new one.
// Z undoes the last lock, and pressed again, the one before.
document.addEventListener("keydown", (event) => {
  if (event.key === "ArrowUp") {
    event.preventDefault();
    state.piece = dropped(state.piece);
    draw();
    return;
  }
  if (event.key === " ") {
    event.preventDefault();
    if (isLanded(state.piece)) {
      history.push({ board: state.board.slice(), piece: state.piece });
      lock(state.piece);
      state.piece = newPiece();
    }
    draw();
    return;
  }
  if (event.key === "z") {
    if (history.length > 0) {
      state = history.pop();
    }
    draw();
    return;
  }
  let dRow = 0;
  let dCol = 0;
  if (event.key === "ArrowLeft") {
    dCol = -1;
  } else if (event.key === "ArrowRight") {
    dCol = 1;
  } else if (event.key === "ArrowDown") {
    dRow = 1;
  } else {
    return;
  }
  event.preventDefault();
  if (canMove(state.piece, dRow, dCol)) {
    state.piece = moved(state.piece, dRow, dCol);
  }
  draw();
});

draw();
```

Save and reload. In the console, `invariantProblems(state)` answers `[]`. Break a rule and ask again:

```
state.board[3] = 5000;
invariantProblems(state)
```

It answers `["row 3 holds 5000, not 0 to 1023"]`. Reload to undo your change.

```check
page blockfall/index.html "JSON.stringify(invariantProblems(state))" "[]" errors=none -- The starting board should break no rules.
page blockfall/index.html "(() => { state.board[3] = 5000; state.board[4] = 1.5; return invariantProblems(state).length; })()" 2 -- A row above FULL and a row that isn't a whole number should each be reported.
page blockfall/index.html "JSON.stringify(invariantProblems({ board: [0, 0], piece: newPiece() }))" "[\"the board has 2 rows, not 20\"]" -- A board of the wrong size should be reported.
```

## The rules about the piece {#the-piece-rules}

Now rules 3, 4 and 5. Rule 5 needs care. To ask whether a square overlaps, you read `s.board[cell.row]`, and for a square in row 34 there is no such row. In JavaScript that doesn't fail: a missing item is `undefined`, and `undefined & 1` is 0, so the answer would be "no overlap", which happens to be harmless here and would be a crash in many languages. So ask rule 4 first, and rule 5 only about squares that are on the board. That is what `else if` says.

It's a general habit when you check data: **a rule may only rely on rules already checked.**

```javascript file=blockfall/game.js
// The board: 20 rows of 10 squares. Each row is one number: bit c is
// column c, 1 for a filled square and 0 for an empty one.
const ROWS = 20;
const COLS = 10;
const SIZE = 30; // pixels per square

// A new board: 20 rows, with some filled squares at the bottom.
// Column 0 is the rightmost bit.
function newBoard() {
  const board = new Array(ROWS).fill(0);
  board[19] = 0b1111001111;
  board[18] = 0b1100000001;
  return board;
}

// A row with every square filled: ten 1 bits. 1 << COLS is a 1 followed by
// ten 0s, and subtracting 1 turns it into ten 1s, as 1000 - 1 is 999.
const FULL = (1 << COLS) - 1;

// Is every square in the row filled? One comparison, not ten.
function isRowFull(row) {
  return state.board[row] === FULL;
}

// How many 1 bits n has: add the lowest bit, then shift n right so the
// next bit becomes the lowest, until no 1 bits are left.
function countBits(n) {
  let count = 0;
  while (n !== 0) {
    count += n & 1;
    n = n >> 1;
  }
  return count;
}

// The parity of n: 1 if it has an odd number of 1 bits, 0 if even.
function parity(n) {
  return countBits(n) % 2;
}

// A new piece at the top of the board: the squares it covers. This one is a T.
function newPiece() {
  return [
    { row: 0, col: 3 },
    { row: 0, col: 4 },
    { row: 0, col: 5 },
    { row: 1, col: 4 },
  ];
}

// Everything that changes during a game, in one object: the board and
// the falling piece.
let state = { board: newBoard(), piece: newPiece() };

// Copy a piece into the board: set the bit of each square it covers.
function lock(cells) {
  for (const cell of cells) {
    state.board[cell.row] = state.board[cell.row] | (1 << cell.col);
  }
}

// Is the square at (row, col) on the board and empty?
function isFree(row, col) {
  return row >= 0 && row < ROWS && col >= 0 && col < COLS && (state.board[row] & (1 << col)) === 0;
}

// The piece's squares after a move of dRow rows down and dCol columns right.
// A pure function: it builds new squares and leaves the ones it's given alone,
// so asking "where would it go?" never moves anything.
function moved(cells, dRow, dCol) {
  return cells.map((cell) => ({ row: cell.row + dRow, col: cell.col + dCol }));
}

// A piece is blocked when some one of its moved squares isn't free.
function isBlocked(cells, dRow, dCol) {
  return moved(cells, dRow, dCol).some((cell) => !isFree(cell.row, cell.col));
}

// Not blocked means every moved square is free.
function canMove(cells, dRow, dCol) {
  return !isBlocked(cells, dRow, dCol);
}

// A piece has landed when some square right below one of its squares isn't free.
function isLanded(cells) {
  return cells.some((cell) => !isFree(cell.row + 1, cell.col));
}

// Where a piece would come to rest if it fell straight down: keep moving it
// down a row while it can. Pure: the piece it's given doesn't move.
function dropped(cells) {
  let result = cells;
  while (canMove(result, 1, 0)) {
    result = moved(result, 1, 0);
  }
  return result;
}

// The rules the game's state must always obey. Returns a list of the rules
// state s breaks, as sentences; an empty list means s is sound.
function invariantProblems(s) {
  const problems = [];
  if (s.board.length !== ROWS) {
    problems.push("the board has " + s.board.length + " rows, not " + ROWS);
  }
  for (let row = 0; row < s.board.length; row++) {
    const bits = s.board[row];
    if (!Number.isInteger(bits) || bits < 0 || bits > FULL) {
      problems.push("row " + row + " holds " + bits + ", not 0 to " + FULL);
    }
  }
  if (s.piece.length !== 4) {
    problems.push("the piece has " + s.piece.length + " squares, not 4");
  }
  for (const cell of s.piece) {
    const onBoard = cell.row >= 0 && cell.row < ROWS && cell.col >= 0 && cell.col < COLS;
    if (!onBoard) {
      problems.push("square " + cell.row + "," + cell.col + " is off the board");
    } else if ((s.board[cell.row] & (1 << cell.col)) !== 0) {
      problems.push("square " + cell.row + "," + cell.col + " overlaps a filled square");
    }
  }
  return problems;
}

const canvas = document.getElementById("board");
const context = canvas.getContext("2d");

function drawSquare(row, col, color) {
  context.fillStyle = color;
  context.fillRect(col * SIZE, row * SIZE, SIZE - 1, SIZE - 1);
}

function draw() {
  context.fillStyle = "#111";
  context.fillRect(0, 0, canvas.width, canvas.height);
  for (let row = 0; row < ROWS; row++) {
    let shade = "#888";
    if (isRowFull(row)) {
      shade = "#eee";
    }
    for (let col = 0; col < COLS; col++) {
      if ((state.board[row] & (1 << col)) !== 0) {
        drawSquare(row, col, shade);
      }
    }
  }
  let color = "#4af";
  if (isLanded(state.piece)) {
    color = "#fa4";
  }
  for (const cell of state.piece) {
    drawSquare(cell.row, cell.col, color);
  }
}

// The game as it was before each lock, most recent last, for undo.
const history = [];

// Arrow keys move the piece, but only to where it fits. Up drops it.
// Space locks a landed piece into the board and starts a new one.
// Z undoes the last lock, and pressed again, the one before.
document.addEventListener("keydown", (event) => {
  if (event.key === "ArrowUp") {
    event.preventDefault();
    state.piece = dropped(state.piece);
    draw();
    return;
  }
  if (event.key === " ") {
    event.preventDefault();
    if (isLanded(state.piece)) {
      history.push({ board: state.board.slice(), piece: state.piece });
      lock(state.piece);
      state.piece = newPiece();
    }
    draw();
    return;
  }
  if (event.key === "z") {
    if (history.length > 0) {
      state = history.pop();
    }
    draw();
    return;
  }
  let dRow = 0;
  let dCol = 0;
  if (event.key === "ArrowLeft") {
    dCol = -1;
  } else if (event.key === "ArrowRight") {
    dCol = 1;
  } else if (event.key === "ArrowDown") {
    dRow = 1;
  } else {
    return;
  }
  event.preventDefault();
  if (canMove(state.piece, dRow, dCol)) {
    state.piece = moved(state.piece, dRow, dCol);
  }
  draw();
});

draw();
```

Save and reload. `invariantProblems(state)` still answers `[]`: the starting state is sound. You can ask about a state that doesn't exist yet, too: `invariantProblems({ board: newBoard(), piece: moved(newPiece(), 0, 6) })` lists three squares off the right edge.

```check
page blockfall/index.html "JSON.stringify(invariantProblems(state))" "[]" errors=none -- The starting state should break no rules.
page blockfall/index.html "(() => { state.board[3] = 5000; return JSON.stringify(invariantProblems(state)); })()" "[\"row 3 holds 5000, not 0 to 1023\"]" -- A row above FULL should be reported.
page blockfall/index.html "JSON.stringify(invariantProblems({ board: newBoard(), piece: moved(newPiece(), 0, 6) }))" "[\"square 0,10 is off the board\",\"square 0,11 is off the board\",\"square 1,10 is off the board\"]" -- Squares off the board should be reported, each once.
page blockfall/index.html "JSON.stringify(invariantProblems({ board: newBoard(), piece: moved(newPiece(), 19, 0) }))" "[\"square 19,3 overlaps a filled square\",\"square 20,4 is off the board\"]" -- A square on a filled square should be reported, and one below the board as off it.
page blockfall/index.html "JSON.stringify(invariantProblems({ board: [0, 0], piece: newPiece() }))" "[\"the board has 2 rows, not 20\"]" -- A board of the wrong size should be reported.
```

## Checking after every change

A function that knows the rules is only useful if something asks it. The simplest place is after every key press, since every change to the game happens in response to one. Two changes to the bottom of the file:

- The handler's body becomes a named function, `handleKey(event)`, unchanged inside.
- The listener calls `handleKey`, then `invariantProblems(state)`, and reports any broken rule with `console.error`, which prints a red line in the console.

```javascript file=blockfall/game.js
// The board: 20 rows of 10 squares. Each row is one number: bit c is
// column c, 1 for a filled square and 0 for an empty one.
const ROWS = 20;
const COLS = 10;
const SIZE = 30; // pixels per square

// A new board: 20 rows, with some filled squares at the bottom.
// Column 0 is the rightmost bit.
function newBoard() {
  const board = new Array(ROWS).fill(0);
  board[19] = 0b1111001111;
  board[18] = 0b1100000001;
  return board;
}

// A row with every square filled: ten 1 bits. 1 << COLS is a 1 followed by
// ten 0s, and subtracting 1 turns it into ten 1s, as 1000 - 1 is 999.
const FULL = (1 << COLS) - 1;

// Is every square in the row filled? One comparison, not ten.
function isRowFull(row) {
  return state.board[row] === FULL;
}

// How many 1 bits n has: add the lowest bit, then shift n right so the
// next bit becomes the lowest, until no 1 bits are left.
function countBits(n) {
  let count = 0;
  while (n !== 0) {
    count += n & 1;
    n = n >> 1;
  }
  return count;
}

// The parity of n: 1 if it has an odd number of 1 bits, 0 if even.
function parity(n) {
  return countBits(n) % 2;
}

// A new piece at the top of the board: the squares it covers. This one is a T.
function newPiece() {
  return [
    { row: 0, col: 3 },
    { row: 0, col: 4 },
    { row: 0, col: 5 },
    { row: 1, col: 4 },
  ];
}

// Everything that changes during a game, in one object: the board and
// the falling piece.
let state = { board: newBoard(), piece: newPiece() };

// Copy a piece into the board: set the bit of each square it covers.
function lock(cells) {
  for (const cell of cells) {
    state.board[cell.row] = state.board[cell.row] | (1 << cell.col);
  }
}

// Is the square at (row, col) on the board and empty?
function isFree(row, col) {
  return row >= 0 && row < ROWS && col >= 0 && col < COLS && (state.board[row] & (1 << col)) === 0;
}

// The piece's squares after a move of dRow rows down and dCol columns right.
// A pure function: it builds new squares and leaves the ones it's given alone,
// so asking "where would it go?" never moves anything.
function moved(cells, dRow, dCol) {
  return cells.map((cell) => ({ row: cell.row + dRow, col: cell.col + dCol }));
}

// A piece is blocked when some one of its moved squares isn't free.
function isBlocked(cells, dRow, dCol) {
  return moved(cells, dRow, dCol).some((cell) => !isFree(cell.row, cell.col));
}

// Not blocked means every moved square is free.
function canMove(cells, dRow, dCol) {
  return !isBlocked(cells, dRow, dCol);
}

// A piece has landed when some square right below one of its squares isn't free.
function isLanded(cells) {
  return cells.some((cell) => !isFree(cell.row + 1, cell.col));
}

// Where a piece would come to rest if it fell straight down: keep moving it
// down a row while it can. Pure: the piece it's given doesn't move.
function dropped(cells) {
  let result = cells;
  while (canMove(result, 1, 0)) {
    result = moved(result, 1, 0);
  }
  return result;
}

// The rules the game's state must always obey. Returns a list of the rules
// state s breaks, as sentences; an empty list means s is sound.
function invariantProblems(s) {
  const problems = [];
  if (s.board.length !== ROWS) {
    problems.push("the board has " + s.board.length + " rows, not " + ROWS);
  }
  for (let row = 0; row < s.board.length; row++) {
    const bits = s.board[row];
    if (!Number.isInteger(bits) || bits < 0 || bits > FULL) {
      problems.push("row " + row + " holds " + bits + ", not 0 to " + FULL);
    }
  }
  if (s.piece.length !== 4) {
    problems.push("the piece has " + s.piece.length + " squares, not 4");
  }
  for (const cell of s.piece) {
    const onBoard = cell.row >= 0 && cell.row < ROWS && cell.col >= 0 && cell.col < COLS;
    if (!onBoard) {
      problems.push("square " + cell.row + "," + cell.col + " is off the board");
    } else if ((s.board[cell.row] & (1 << cell.col)) !== 0) {
      problems.push("square " + cell.row + "," + cell.col + " overlaps a filled square");
    }
  }
  return problems;
}

const canvas = document.getElementById("board");
const context = canvas.getContext("2d");

function drawSquare(row, col, color) {
  context.fillStyle = color;
  context.fillRect(col * SIZE, row * SIZE, SIZE - 1, SIZE - 1);
}

function draw() {
  context.fillStyle = "#111";
  context.fillRect(0, 0, canvas.width, canvas.height);
  for (let row = 0; row < ROWS; row++) {
    let shade = "#888";
    if (isRowFull(row)) {
      shade = "#eee";
    }
    for (let col = 0; col < COLS; col++) {
      if ((state.board[row] & (1 << col)) !== 0) {
        drawSquare(row, col, shade);
      }
    }
  }
  let color = "#4af";
  if (isLanded(state.piece)) {
    color = "#fa4";
  }
  for (const cell of state.piece) {
    drawSquare(cell.row, cell.col, color);
  }
}

// The game as it was before each lock, most recent last, for undo.
const history = [];

// Arrow keys move the piece, but only to where it fits. Up drops it.
// Space locks a landed piece into the board and starts a new one.
// Z undoes the last lock, and pressed again, the one before.
function handleKey(event) {
  if (event.key === "ArrowUp") {
    event.preventDefault();
    state.piece = dropped(state.piece);
    draw();
    return;
  }
  if (event.key === " ") {
    event.preventDefault();
    if (isLanded(state.piece)) {
      history.push({ board: state.board.slice(), piece: state.piece });
      lock(state.piece);
      state.piece = newPiece();
    }
    draw();
    return;
  }
  if (event.key === "z") {
    if (history.length > 0) {
      state = history.pop();
    }
    draw();
    return;
  }
  let dRow = 0;
  let dCol = 0;
  if (event.key === "ArrowLeft") {
    dCol = -1;
  } else if (event.key === "ArrowRight") {
    dCol = 1;
  } else if (event.key === "ArrowDown") {
    dRow = 1;
  } else {
    return;
  }
  event.preventDefault();
  if (canMove(state.piece, dRow, dCol)) {
    state.piece = moved(state.piece, dRow, dCol);
  }
  draw();
}

// After every key, check the rules, and report any that broke.
document.addEventListener("keydown", (event) => {
  handleKey(event);
  const problems = invariantProblems(state);
  if (problems.length > 0) {
    console.error("Broken rules: " + problems.join("; "));
  }
});

draw();
```

Save, reload, and play: move, drop, lock, undo. The console stays clear. **Break it.** Re-plant 01-04-03's bug to see what the check does with it. Change the line in the Space case

```
      history.push({ board: state.board.slice(), piece: state.piece });
```

back to the shallow copy, `history.push({ ...state });`, save and reload. Then press Up, Space and `z`. Last lesson, this looked fine on screen. Now, the moment `z` is pressed, the console says:

```
Broken rules: square 18,3 overlaps a filled square; square 18,4 overlaps a filled square; square 18,5 overlaps a filled square; square 19,4 overlaps a filled square
```

That's the hidden locked T, reported at the key press that caused it, without anyone having to suspect undo, move the piece to the right edge, or ask the state questions. Put the line back to the copy that copies the board, and reload.

```predict
question: The check runs after each key, not during it. Inside the Space case, between lock(state.piece) and state.piece = newPiece(), is the state sound?
choice: Yes: lock and newPiece both keep the rules
choice: No: for that moment the piece overlaps the squares it was just locked into
answer: No: for that moment the piece overlaps the squares it was just locked into
explain: lock sets the piece's squares in the board, and until the next line replaces the piece, the piece sits on exactly those filled squares: rule 5 is broken. That's allowed. An invariant has to hold whenever the outside can look, between operations; in the middle of one, the state may pass through broken states, as long as the operation puts it right before it finishes. That's why the check goes after handleKey, not inside lock.
```

```check
page blockfall/index.html "(() => { const keys = ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowUp', ' ', 'z', 'ArrowLeft', 'ArrowUp', ' ', 'ArrowUp', ' ', 'z', 'z', 'z']; for (const key of keys) document.dispatchEvent(new KeyboardEvent('keydown', { key })); return [state.board[18], state.board[19]].join(' '); })()" "769 975" errors=none -- Playing should break no rules, and undoing every lock should bring back the starting board.
page blockfall/index.html "(() => { state.board[0] = 2000; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' })); return typeof handleKey; })()" "function" errors="row 0 holds 2000" -- After a key press, a broken rule should be reported in the console.
```

## Why "always" can be true {#why-always}

"Always" is a strong word. You can press thousands of keys and never see a broken rule, and that shows only that those games were sound. Yet there are more possible games than you could ever play. How can anyone claim something about all of them?

The same way 01-01-03 did for a loop. Two facts are enough:

1. The rules hold **at the start**.
2. **Every operation keeps them**: if they hold before it, they hold after it.

Then they hold after one operation, because they held at the start; after two, because they held after one; and so on, for any game of any length. You never look at the games. You look at the operations, and there are only four. Take the piece rules, 4 and 5:

| Operation | If the rules hold before, why do they hold after? |
|---|---|
| Move | `canMove` asks, for each moved square, exactly rules 4 and 5. If one fails, the piece stays where it was, which was sound |
| Drop | It's a series of moves, each one checked |
| Undo | It puts back a state that was sound when it was saved, *and that nobody has changed since*. That second half is what 01-04-03's bug broke |
| Lock | It puts a new T at the top, in rows 0 and 1 … |

```predict
question: Finish the last line. Is the state after a lock sound, whenever the state before it was?
choice: Yes: newPiece always returns a T that is on the board
choice: No: nothing checks that the squares at the top are empty
answer: No: nothing checks that the squares at the top are empty
explain: Rule 4 is fine: the T's starting squares are on the board. For rule 5 we'd need those squares to be free, and no line asks. Play long enough and they won't be. The argument doesn't just fail: it points at the line where the game does.
```

**Break it** by playing: reload, and press Up then Space, ten times. The Ts pile up in the middle, two rows each, and 20 ÷ 2 = 10. At the tenth lock the console reports that the new T's four squares overlap filled ones.

No amount of ordinary playing had shown this, and an argument of four lines found it. In most falling-block games this moment has a name: game over. Blockfall doesn't have an end yet, and lesson 02-07-01 gives it one. For now you know precisely what's missing, and where.

Look inside a lock as well, where the rules are broken for a moment on purpose. Here is one, on a board of three rows with a piece of one square:

```trace javascript Broken inside, sound outside
let board = [0, 0, 0];
let piece = { row: 2, col: 1 };

function isSound() {
  return (board[piece.row] & (1 << piece.col)) === 0;
}

function lockPiece() {
  board[piece.row] = board[piece.row] | (1 << piece.col);
  console.log("inside:", isSound());
  piece = { row: 0, col: 1 };
}

console.log("before:", isSound());
lockPiece();
console.log("after:", isSound());
> Would swapping the first and last lines of `lockPiece` avoid the broken moment? What would it lock?
```

```check
page blockfall/index.html "(() => { for (let i = 0; i < 9; i++) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' })); document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' })); } return JSON.stringify(invariantProblems(state)); })()" "[]" errors=none -- Nine Ts in the middle fit, and every rule holds.
page blockfall/index.html "(() => { for (let i = 0; i < 10; i++) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' })); document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' })); } return invariantProblems(state).length; })()" 4 errors="square 0,3 overlaps a filled square" -- The tenth lock puts a new T on filled squares: four broken rules, one for each square.
```

## The questions take the board {#take-the-board}

The check finds a broken rule after the fact. Better is to make most rule-breaking impossible. Right now any line in the file, or the console, can write `state.board[3] = 5000`. **Encapsulation** means putting the state where only a few functions can reach it, and giving everything else those functions to call.

It pays off because of the argument you just made. "Every operation keeps the rules" can only be checked if you can list the operations. While any line may write to `state`, the list is every line in the file, and every line anyone will ever add. Behind a few methods, the list is those methods.

You'll do it in four small moves, with the game working after each. The first clears the way. The helper functions reach into the global `state`, and soon there won't be one. So give each of them the board as an argument, first in the list:

```javascript file=blockfall/game.js
// The board: 20 rows of 10 squares. Each row is one number: bit c is
// column c, 1 for a filled square and 0 for an empty one.
const ROWS = 20;
const COLS = 10;
const SIZE = 30; // pixels per square

// A new board: 20 rows, with some filled squares at the bottom.
// Column 0 is the rightmost bit.
function newBoard() {
  const board = new Array(ROWS).fill(0);
  board[19] = 0b1111001111;
  board[18] = 0b1100000001;
  return board;
}

// A row with every square filled: ten 1 bits. 1 << COLS is a 1 followed by
// ten 0s, and subtracting 1 turns it into ten 1s, as 1000 - 1 is 999.
const FULL = (1 << COLS) - 1;

// Is every square in the row filled? One comparison, not ten.
function isRowFull(board, row) {
  return board[row] === FULL;
}

// How many 1 bits n has: add the lowest bit, then shift n right so the
// next bit becomes the lowest, until no 1 bits are left.
function countBits(n) {
  let count = 0;
  while (n !== 0) {
    count += n & 1;
    n = n >> 1;
  }
  return count;
}

// The parity of n: 1 if it has an odd number of 1 bits, 0 if even.
function parity(n) {
  return countBits(n) % 2;
}

// A new piece at the top of the board: the squares it covers. This one is a T.
function newPiece() {
  return [
    { row: 0, col: 3 },
    { row: 0, col: 4 },
    { row: 0, col: 5 },
    { row: 1, col: 4 },
  ];
}

// Everything that changes during a game, in one object: the board and
// the falling piece.
let state = { board: newBoard(), piece: newPiece() };

// Copy a piece into a board: set the bit of each square it covers.
function lock(board, cells) {
  for (const cell of cells) {
    board[cell.row] = board[cell.row] | (1 << cell.col);
  }
}

// Is the square at (row, col) on the board and empty?
function isFree(board, row, col) {
  return row >= 0 && row < ROWS && col >= 0 && col < COLS && (board[row] & (1 << col)) === 0;
}

// The piece's squares after a move of dRow rows down and dCol columns right.
// A pure function: it builds new squares and leaves the ones it's given alone,
// so asking "where would it go?" never moves anything.
function moved(cells, dRow, dCol) {
  return cells.map((cell) => ({ row: cell.row + dRow, col: cell.col + dCol }));
}

// A piece is blocked when some one of its moved squares isn't free.
function isBlocked(board, cells, dRow, dCol) {
  return moved(cells, dRow, dCol).some((cell) => !isFree(board, cell.row, cell.col));
}

// Not blocked means every moved square is free.
function canMove(board, cells, dRow, dCol) {
  return !isBlocked(board, cells, dRow, dCol);
}

// A piece has landed when some square right below one of its squares isn't free.
function isLanded(board, cells) {
  return cells.some((cell) => !isFree(board, cell.row + 1, cell.col));
}

// Where a piece would come to rest if it fell straight down: keep moving it
// down a row while it can. Pure: the piece it's given doesn't move.
function dropped(board, cells) {
  let result = cells;
  while (canMove(board, result, 1, 0)) {
    result = moved(result, 1, 0);
  }
  return result;
}

// The rules the game's state must always obey. Returns a list of the rules
// state s breaks, as sentences; an empty list means s is sound.
function invariantProblems(s) {
  const problems = [];
  if (s.board.length !== ROWS) {
    problems.push("the board has " + s.board.length + " rows, not " + ROWS);
  }
  for (let row = 0; row < s.board.length; row++) {
    const bits = s.board[row];
    if (!Number.isInteger(bits) || bits < 0 || bits > FULL) {
      problems.push("row " + row + " holds " + bits + ", not 0 to " + FULL);
    }
  }
  if (s.piece.length !== 4) {
    problems.push("the piece has " + s.piece.length + " squares, not 4");
  }
  for (const cell of s.piece) {
    const onBoard = cell.row >= 0 && cell.row < ROWS && cell.col >= 0 && cell.col < COLS;
    if (!onBoard) {
      problems.push("square " + cell.row + "," + cell.col + " is off the board");
    } else if ((s.board[cell.row] & (1 << cell.col)) !== 0) {
      problems.push("square " + cell.row + "," + cell.col + " overlaps a filled square");
    }
  }
  return problems;
}

const canvas = document.getElementById("board");
const context = canvas.getContext("2d");

function drawSquare(row, col, color) {
  context.fillStyle = color;
  context.fillRect(col * SIZE, row * SIZE, SIZE - 1, SIZE - 1);
}

function draw() {
  context.fillStyle = "#111";
  context.fillRect(0, 0, canvas.width, canvas.height);
  for (let row = 0; row < ROWS; row++) {
    let shade = "#888";
    if (isRowFull(state.board, row)) {
      shade = "#eee";
    }
    for (let col = 0; col < COLS; col++) {
      if ((state.board[row] & (1 << col)) !== 0) {
        drawSquare(row, col, shade);
      }
    }
  }
  let color = "#4af";
  if (isLanded(state.board, state.piece)) {
    color = "#fa4";
  }
  for (const cell of state.piece) {
    drawSquare(cell.row, cell.col, color);
  }
}

// The game as it was before each lock, most recent last, for undo.
const history = [];

// Arrow keys move the piece, but only to where it fits. Up drops it.
// Space locks a landed piece into the board and starts a new one.
// Z undoes the last lock, and pressed again, the one before.
function handleKey(event) {
  if (event.key === "ArrowUp") {
    event.preventDefault();
    state.piece = dropped(state.board, state.piece);
    draw();
    return;
  }
  if (event.key === " ") {
    event.preventDefault();
    if (isLanded(state.board, state.piece)) {
      history.push({ board: state.board.slice(), piece: state.piece });
      lock(state.board, state.piece);
      state.piece = newPiece();
    }
    draw();
    return;
  }
  if (event.key === "z") {
    if (history.length > 0) {
      state = history.pop();
    }
    draw();
    return;
  }
  let dRow = 0;
  let dCol = 0;
  if (event.key === "ArrowLeft") {
    dCol = -1;
  } else if (event.key === "ArrowRight") {
    dCol = 1;
  } else if (event.key === "ArrowDown") {
    dRow = 1;
  } else {
    return;
  }
  event.preventDefault();
  if (canMove(state.board, state.piece, dRow, dCol)) {
    state.piece = moved(state.piece, dRow, dCol);
  }
  draw();
}

// After every key, check the rules, and report any that broke.
document.addEventListener("keydown", (event) => {
  handleKey(event);
  const problems = invariantProblems(state);
  if (problems.length > 0) {
    console.error("Broken rules: " + problems.join("; "));
  }
});

draw();
```

Save, reload and play: nothing has changed. But `isFree(board, row, col)` now depends only on its arguments, so by 01-04-02's table it is pure, and so are `canMove`, `isLanded` and `dropped`. In the console you can ask about a board that isn't in play: `isFree(newBoard(), 19, 4)` is `true`.

```predict
question: lock(board, cells) also takes the board now. Is it pure?
choice: Yes: it uses only its arguments
choice: No: it changes the board it's given
answer: No: it changes the board it's given
explain: Reading only your arguments is half of being pure. lock sets bits in the array the caller passed, and every name for that array sees it. It's a better function than before, since a reader can see from the call which board will change, but it's still the one that changes things.
```

```check
page blockfall/index.html "[isFree(newBoard(), 19, 4), isFree(newBoard(), 19, 0), canMove(newBoard(), newPiece(), 0, -4), isLanded(newBoard(), newPiece())].join(' ')" "true false false false" errors=none -- The questions should answer about the board they're given.
page blockfall/index.html "(() => { for (let i = 0; i < 2; i++) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' })); document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' })); } document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z' })); return [state.board[16], state.board[18], state.board[19]].join(' '); })()" "0 825 991" errors=none -- The game should play as before: drop, lock and undo.
```

## A class with private fields {#a-private-class}

JavaScript's tool for encapsulation is a **class**. New syntax, all in this step:

- `class Game { … }` describes a kind of object. `new Game()` makes one, and runs its `constructor` to set it up. Each `new Game()` is a separate game with its own board.
- `#board;` declares a **private field**. Only code written inside the class's braces can read or write `this.#board`. Anywhere else, `game.#board` is not even valid code: a `SyntaxError`, before anything runs. (Some browsers' consoles let you peek at private fields, as a debugging aid. Code in the page never can.)
- A **method** is a function written inside the class, such as `board() { … }`, called as `g.board()`. Inside it, `this` is the object it was called on, here `g`.

Add the class just before `const canvas`, with two methods that only look. The page doesn't use it yet, so the game you play is still the old one:

```javascript file=blockfall/game.js
// The board: 20 rows of 10 squares. Each row is one number: bit c is
// column c, 1 for a filled square and 0 for an empty one.
const ROWS = 20;
const COLS = 10;
const SIZE = 30; // pixels per square

// A new board: 20 rows, with some filled squares at the bottom.
// Column 0 is the rightmost bit.
function newBoard() {
  const board = new Array(ROWS).fill(0);
  board[19] = 0b1111001111;
  board[18] = 0b1100000001;
  return board;
}

// A row with every square filled: ten 1 bits. 1 << COLS is a 1 followed by
// ten 0s, and subtracting 1 turns it into ten 1s, as 1000 - 1 is 999.
const FULL = (1 << COLS) - 1;

// Is every square in the row filled? One comparison, not ten.
function isRowFull(board, row) {
  return board[row] === FULL;
}

// How many 1 bits n has: add the lowest bit, then shift n right so the
// next bit becomes the lowest, until no 1 bits are left.
function countBits(n) {
  let count = 0;
  while (n !== 0) {
    count += n & 1;
    n = n >> 1;
  }
  return count;
}

// The parity of n: 1 if it has an odd number of 1 bits, 0 if even.
function parity(n) {
  return countBits(n) % 2;
}

// A new piece at the top of the board: the squares it covers. This one is a T.
function newPiece() {
  return [
    { row: 0, col: 3 },
    { row: 0, col: 4 },
    { row: 0, col: 5 },
    { row: 1, col: 4 },
  ];
}

// Everything that changes during a game, in one object: the board and
// the falling piece.
let state = { board: newBoard(), piece: newPiece() };

// Copy a piece into a board: set the bit of each square it covers.
function lock(board, cells) {
  for (const cell of cells) {
    board[cell.row] = board[cell.row] | (1 << cell.col);
  }
}

// Is the square at (row, col) on the board and empty?
function isFree(board, row, col) {
  return row >= 0 && row < ROWS && col >= 0 && col < COLS && (board[row] & (1 << col)) === 0;
}

// The piece's squares after a move of dRow rows down and dCol columns right.
// A pure function: it builds new squares and leaves the ones it's given alone,
// so asking "where would it go?" never moves anything.
function moved(cells, dRow, dCol) {
  return cells.map((cell) => ({ row: cell.row + dRow, col: cell.col + dCol }));
}

// A piece is blocked when some one of its moved squares isn't free.
function isBlocked(board, cells, dRow, dCol) {
  return moved(cells, dRow, dCol).some((cell) => !isFree(board, cell.row, cell.col));
}

// Not blocked means every moved square is free.
function canMove(board, cells, dRow, dCol) {
  return !isBlocked(board, cells, dRow, dCol);
}

// A piece has landed when some square right below one of its squares isn't free.
function isLanded(board, cells) {
  return cells.some((cell) => !isFree(board, cell.row + 1, cell.col));
}

// Where a piece would come to rest if it fell straight down: keep moving it
// down a row while it can. Pure: the piece it's given doesn't move.
function dropped(board, cells) {
  let result = cells;
  while (canMove(board, result, 1, 0)) {
    result = moved(result, 1, 0);
  }
  return result;
}

// The rules the game's state must always obey. Returns a list of the rules
// state s breaks, as sentences; an empty list means s is sound.
function invariantProblems(s) {
  const problems = [];
  if (s.board.length !== ROWS) {
    problems.push("the board has " + s.board.length + " rows, not " + ROWS);
  }
  for (let row = 0; row < s.board.length; row++) {
    const bits = s.board[row];
    if (!Number.isInteger(bits) || bits < 0 || bits > FULL) {
      problems.push("row " + row + " holds " + bits + ", not 0 to " + FULL);
    }
  }
  if (s.piece.length !== 4) {
    problems.push("the piece has " + s.piece.length + " squares, not 4");
  }
  for (const cell of s.piece) {
    const onBoard = cell.row >= 0 && cell.row < ROWS && cell.col >= 0 && cell.col < COLS;
    if (!onBoard) {
      problems.push("square " + cell.row + "," + cell.col + " is off the board");
    } else if ((s.board[cell.row] & (1 << cell.col)) !== 0) {
      problems.push("square " + cell.row + "," + cell.col + " overlaps a filled square");
    }
  }
  return problems;
}

// One game: its board, its falling piece and its undo history. Only the
// game's own methods can change them, and each one checks the rules after.
class Game {
  #board;
  #piece;
  #history;

  constructor() {
    this.#board = newBoard();
    this.#piece = newPiece();
    this.#history = [];
  }

  // A copy of the board, so that nobody outside can change the real one.
  board() {
    return this.#board.slice();
  }

  // The falling piece's squares.
  piece() {
    return this.#piece;
  }
}

const canvas = document.getElementById("board");
const context = canvas.getContext("2d");

function drawSquare(row, col, color) {
  context.fillStyle = color;
  context.fillRect(col * SIZE, row * SIZE, SIZE - 1, SIZE - 1);
}

function draw() {
  context.fillStyle = "#111";
  context.fillRect(0, 0, canvas.width, canvas.height);
  for (let row = 0; row < ROWS; row++) {
    let shade = "#888";
    if (isRowFull(state.board, row)) {
      shade = "#eee";
    }
    for (let col = 0; col < COLS; col++) {
      if ((state.board[row] & (1 << col)) !== 0) {
        drawSquare(row, col, shade);
      }
    }
  }
  let color = "#4af";
  if (isLanded(state.board, state.piece)) {
    color = "#fa4";
  }
  for (const cell of state.piece) {
    drawSquare(cell.row, cell.col, color);
  }
}

// The game as it was before each lock, most recent last, for undo.
const history = [];

// Arrow keys move the piece, but only to where it fits. Up drops it.
// Space locks a landed piece into the board and starts a new one.
// Z undoes the last lock, and pressed again, the one before.
function handleKey(event) {
  if (event.key === "ArrowUp") {
    event.preventDefault();
    state.piece = dropped(state.board, state.piece);
    draw();
    return;
  }
  if (event.key === " ") {
    event.preventDefault();
    if (isLanded(state.board, state.piece)) {
      history.push({ board: state.board.slice(), piece: state.piece });
      lock(state.board, state.piece);
      state.piece = newPiece();
    }
    draw();
    return;
  }
  if (event.key === "z") {
    if (history.length > 0) {
      state = history.pop();
    }
    draw();
    return;
  }
  let dRow = 0;
  let dCol = 0;
  if (event.key === "ArrowLeft") {
    dCol = -1;
  } else if (event.key === "ArrowRight") {
    dCol = 1;
  } else if (event.key === "ArrowDown") {
    dRow = 1;
  } else {
    return;
  }
  event.preventDefault();
  if (canMove(state.board, state.piece, dRow, dCol)) {
    state.piece = moved(state.piece, dRow, dCol);
  }
  draw();
}

// After every key, check the rules, and report any that broke.
document.addEventListener("keydown", (event) => {
  handleKey(event);
  const problems = invariantProblems(state);
  if (problems.length > 0) {
    console.error("Broken rules: " + problems.join("; "));
  }
});

draw();
```

Save and reload, and make a game in the console:

```
const g = new Game();
const b = g.board();
b[19] = 0;
g.board()[19]
```

```predict
question: What does the last line show? Look at what board() returns.
choice: 0
choice: 975
choice: undefined
answer: 975
explain: board() returns this.#board.slice(), a new array (01-04-03). You set a slot in your own copy. The numbers in it can't be changed in place, so one level of copying is complete, and nothing you do to b can reach the game.
```

```check
page blockfall/index.html "(() => { const g = new Game(); const b = g.board(); b[19] = 0; return [g.board()[19], g.piece().length, JSON.stringify(g), new Game().board() === g.board()].join(' '); })()" "975 4 {} false" errors=none -- A Game should hold its own board and piece, hand out a copy of the board, and show no fields from outside.
```

## Methods that keep the rules {#methods-keep-rules}

Now the first two methods that change something. Compare each with its case in the key handler: it's the same code, with `this.#board` for `state.board`.

`#check()` is a private method: only the class's own methods can call it. Each changing method ends with it, so the rules are looked at after every operation, whoever called it. Until now that depended on the key handler remembering to.

```javascript file=blockfall/game.js
// The board: 20 rows of 10 squares. Each row is one number: bit c is
// column c, 1 for a filled square and 0 for an empty one.
const ROWS = 20;
const COLS = 10;
const SIZE = 30; // pixels per square

// A new board: 20 rows, with some filled squares at the bottom.
// Column 0 is the rightmost bit.
function newBoard() {
  const board = new Array(ROWS).fill(0);
  board[19] = 0b1111001111;
  board[18] = 0b1100000001;
  return board;
}

// A row with every square filled: ten 1 bits. 1 << COLS is a 1 followed by
// ten 0s, and subtracting 1 turns it into ten 1s, as 1000 - 1 is 999.
const FULL = (1 << COLS) - 1;

// Is every square in the row filled? One comparison, not ten.
function isRowFull(board, row) {
  return board[row] === FULL;
}

// How many 1 bits n has: add the lowest bit, then shift n right so the
// next bit becomes the lowest, until no 1 bits are left.
function countBits(n) {
  let count = 0;
  while (n !== 0) {
    count += n & 1;
    n = n >> 1;
  }
  return count;
}

// The parity of n: 1 if it has an odd number of 1 bits, 0 if even.
function parity(n) {
  return countBits(n) % 2;
}

// A new piece at the top of the board: the squares it covers. This one is a T.
function newPiece() {
  return [
    { row: 0, col: 3 },
    { row: 0, col: 4 },
    { row: 0, col: 5 },
    { row: 1, col: 4 },
  ];
}

// Everything that changes during a game, in one object: the board and
// the falling piece.
let state = { board: newBoard(), piece: newPiece() };

// Copy a piece into a board: set the bit of each square it covers.
function lock(board, cells) {
  for (const cell of cells) {
    board[cell.row] = board[cell.row] | (1 << cell.col);
  }
}

// Is the square at (row, col) on the board and empty?
function isFree(board, row, col) {
  return row >= 0 && row < ROWS && col >= 0 && col < COLS && (board[row] & (1 << col)) === 0;
}

// The piece's squares after a move of dRow rows down and dCol columns right.
// A pure function: it builds new squares and leaves the ones it's given alone,
// so asking "where would it go?" never moves anything.
function moved(cells, dRow, dCol) {
  return cells.map((cell) => ({ row: cell.row + dRow, col: cell.col + dCol }));
}

// A piece is blocked when some one of its moved squares isn't free.
function isBlocked(board, cells, dRow, dCol) {
  return moved(cells, dRow, dCol).some((cell) => !isFree(board, cell.row, cell.col));
}

// Not blocked means every moved square is free.
function canMove(board, cells, dRow, dCol) {
  return !isBlocked(board, cells, dRow, dCol);
}

// A piece has landed when some square right below one of its squares isn't free.
function isLanded(board, cells) {
  return cells.some((cell) => !isFree(board, cell.row + 1, cell.col));
}

// Where a piece would come to rest if it fell straight down: keep moving it
// down a row while it can. Pure: the piece it's given doesn't move.
function dropped(board, cells) {
  let result = cells;
  while (canMove(board, result, 1, 0)) {
    result = moved(result, 1, 0);
  }
  return result;
}

// The rules the game's state must always obey. Returns a list of the rules
// state s breaks, as sentences; an empty list means s is sound.
function invariantProblems(s) {
  const problems = [];
  if (s.board.length !== ROWS) {
    problems.push("the board has " + s.board.length + " rows, not " + ROWS);
  }
  for (let row = 0; row < s.board.length; row++) {
    const bits = s.board[row];
    if (!Number.isInteger(bits) || bits < 0 || bits > FULL) {
      problems.push("row " + row + " holds " + bits + ", not 0 to " + FULL);
    }
  }
  if (s.piece.length !== 4) {
    problems.push("the piece has " + s.piece.length + " squares, not 4");
  }
  for (const cell of s.piece) {
    const onBoard = cell.row >= 0 && cell.row < ROWS && cell.col >= 0 && cell.col < COLS;
    if (!onBoard) {
      problems.push("square " + cell.row + "," + cell.col + " is off the board");
    } else if ((s.board[cell.row] & (1 << cell.col)) !== 0) {
      problems.push("square " + cell.row + "," + cell.col + " overlaps a filled square");
    }
  }
  return problems;
}

// One game: its board, its falling piece and its undo history. Only the
// game's own methods can change them, and each one checks the rules after.
class Game {
  #board;
  #piece;
  #history;

  constructor() {
    this.#board = newBoard();
    this.#piece = newPiece();
    this.#history = [];
  }

  // A copy of the board, so that nobody outside can change the real one.
  board() {
    return this.#board.slice();
  }

  // The falling piece's squares.
  piece() {
    return this.#piece;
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

  #check() {
    const problems = invariantProblems({ board: this.#board, piece: this.#piece });
    if (problems.length > 0) {
      console.error("Broken rules: " + problems.join("; "));
    }
  }
}

const canvas = document.getElementById("board");
const context = canvas.getContext("2d");

function drawSquare(row, col, color) {
  context.fillStyle = color;
  context.fillRect(col * SIZE, row * SIZE, SIZE - 1, SIZE - 1);
}

function draw() {
  context.fillStyle = "#111";
  context.fillRect(0, 0, canvas.width, canvas.height);
  for (let row = 0; row < ROWS; row++) {
    let shade = "#888";
    if (isRowFull(state.board, row)) {
      shade = "#eee";
    }
    for (let col = 0; col < COLS; col++) {
      if ((state.board[row] & (1 << col)) !== 0) {
        drawSquare(row, col, shade);
      }
    }
  }
  let color = "#4af";
  if (isLanded(state.board, state.piece)) {
    color = "#fa4";
  }
  for (const cell of state.piece) {
    drawSquare(cell.row, cell.col, color);
  }
}

// The game as it was before each lock, most recent last, for undo.
const history = [];

// Arrow keys move the piece, but only to where it fits. Up drops it.
// Space locks a landed piece into the board and starts a new one.
// Z undoes the last lock, and pressed again, the one before.
function handleKey(event) {
  if (event.key === "ArrowUp") {
    event.preventDefault();
    state.piece = dropped(state.board, state.piece);
    draw();
    return;
  }
  if (event.key === " ") {
    event.preventDefault();
    if (isLanded(state.board, state.piece)) {
      history.push({ board: state.board.slice(), piece: state.piece });
      lock(state.board, state.piece);
      state.piece = newPiece();
    }
    draw();
    return;
  }
  if (event.key === "z") {
    if (history.length > 0) {
      state = history.pop();
    }
    draw();
    return;
  }
  let dRow = 0;
  let dCol = 0;
  if (event.key === "ArrowLeft") {
    dCol = -1;
  } else if (event.key === "ArrowRight") {
    dCol = 1;
  } else if (event.key === "ArrowDown") {
    dRow = 1;
  } else {
    return;
  }
  event.preventDefault();
  if (canMove(state.board, state.piece, dRow, dCol)) {
    state.piece = moved(state.piece, dRow, dCol);
  }
  draw();
}

// After every key, check the rules, and report any that broke.
document.addEventListener("keydown", (event) => {
  handleKey(event);
  const problems = invariantProblems(state);
  if (problems.length > 0) {
    console.error("Broken rules: " + problems.join("; "));
  }
});

draw();
```

Try it in the console, with no keys and no drawing:

```
const g = new Game();
g.move(0, 1);
g.piece().map((c) => c.col)
g.move(0, 100);
g.piece().map((c) => c.col)
```

`[4, 5, 6, 5]`, both times. The second move asks for something absurd and gets nothing: `move` doesn't trust its caller.

```check
page blockfall/index.html "(() => { const g = new Game(); g.move(0, 1); g.move(0, 100); g.move(-1, 0); const cols = g.piece().map((c) => c.col).join(); g.drop(); return cols + ' ' + g.piece().map((c) => c.row).join(); })()" "4,5,6,5 18,18,18,19" errors=none -- move should move the piece only where it fits, and drop should take it to where it lands.
```

## Lock and undo, inside {#lock-and-undo-inside}

The other two operations, and the undo history moves in with them. Nobody outside can push a wrong state onto it now, or clear it:

```javascript file=blockfall/game.js
// The board: 20 rows of 10 squares. Each row is one number: bit c is
// column c, 1 for a filled square and 0 for an empty one.
const ROWS = 20;
const COLS = 10;
const SIZE = 30; // pixels per square

// A new board: 20 rows, with some filled squares at the bottom.
// Column 0 is the rightmost bit.
function newBoard() {
  const board = new Array(ROWS).fill(0);
  board[19] = 0b1111001111;
  board[18] = 0b1100000001;
  return board;
}

// A row with every square filled: ten 1 bits. 1 << COLS is a 1 followed by
// ten 0s, and subtracting 1 turns it into ten 1s, as 1000 - 1 is 999.
const FULL = (1 << COLS) - 1;

// Is every square in the row filled? One comparison, not ten.
function isRowFull(board, row) {
  return board[row] === FULL;
}

// How many 1 bits n has: add the lowest bit, then shift n right so the
// next bit becomes the lowest, until no 1 bits are left.
function countBits(n) {
  let count = 0;
  while (n !== 0) {
    count += n & 1;
    n = n >> 1;
  }
  return count;
}

// The parity of n: 1 if it has an odd number of 1 bits, 0 if even.
function parity(n) {
  return countBits(n) % 2;
}

// A new piece at the top of the board: the squares it covers. This one is a T.
function newPiece() {
  return [
    { row: 0, col: 3 },
    { row: 0, col: 4 },
    { row: 0, col: 5 },
    { row: 1, col: 4 },
  ];
}

// Everything that changes during a game, in one object: the board and
// the falling piece.
let state = { board: newBoard(), piece: newPiece() };

// Copy a piece into a board: set the bit of each square it covers.
function lock(board, cells) {
  for (const cell of cells) {
    board[cell.row] = board[cell.row] | (1 << cell.col);
  }
}

// Is the square at (row, col) on the board and empty?
function isFree(board, row, col) {
  return row >= 0 && row < ROWS && col >= 0 && col < COLS && (board[row] & (1 << col)) === 0;
}

// The piece's squares after a move of dRow rows down and dCol columns right.
// A pure function: it builds new squares and leaves the ones it's given alone,
// so asking "where would it go?" never moves anything.
function moved(cells, dRow, dCol) {
  return cells.map((cell) => ({ row: cell.row + dRow, col: cell.col + dCol }));
}

// A piece is blocked when some one of its moved squares isn't free.
function isBlocked(board, cells, dRow, dCol) {
  return moved(cells, dRow, dCol).some((cell) => !isFree(board, cell.row, cell.col));
}

// Not blocked means every moved square is free.
function canMove(board, cells, dRow, dCol) {
  return !isBlocked(board, cells, dRow, dCol);
}

// A piece has landed when some square right below one of its squares isn't free.
function isLanded(board, cells) {
  return cells.some((cell) => !isFree(board, cell.row + 1, cell.col));
}

// Where a piece would come to rest if it fell straight down: keep moving it
// down a row while it can. Pure: the piece it's given doesn't move.
function dropped(board, cells) {
  let result = cells;
  while (canMove(board, result, 1, 0)) {
    result = moved(result, 1, 0);
  }
  return result;
}

// The rules the game's state must always obey. Returns a list of the rules
// state s breaks, as sentences; an empty list means s is sound.
function invariantProblems(s) {
  const problems = [];
  if (s.board.length !== ROWS) {
    problems.push("the board has " + s.board.length + " rows, not " + ROWS);
  }
  for (let row = 0; row < s.board.length; row++) {
    const bits = s.board[row];
    if (!Number.isInteger(bits) || bits < 0 || bits > FULL) {
      problems.push("row " + row + " holds " + bits + ", not 0 to " + FULL);
    }
  }
  if (s.piece.length !== 4) {
    problems.push("the piece has " + s.piece.length + " squares, not 4");
  }
  for (const cell of s.piece) {
    const onBoard = cell.row >= 0 && cell.row < ROWS && cell.col >= 0 && cell.col < COLS;
    if (!onBoard) {
      problems.push("square " + cell.row + "," + cell.col + " is off the board");
    } else if ((s.board[cell.row] & (1 << cell.col)) !== 0) {
      problems.push("square " + cell.row + "," + cell.col + " overlaps a filled square");
    }
  }
  return problems;
}

// One game: its board, its falling piece and its undo history. Only the
// game's own methods can change them, and each one checks the rules after.
class Game {
  #board;
  #piece;
  #history;

  constructor() {
    this.#board = newBoard();
    this.#piece = newPiece();
    this.#history = [];
  }

  // A copy of the board, so that nobody outside can change the real one.
  board() {
    return this.#board.slice();
  }

  // The falling piece's squares.
  piece() {
    return this.#piece;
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

  // Lock a landed piece into the board and start a new one.
  lockPiece() {
    if (isLanded(this.#board, this.#piece)) {
      this.#history.push({ board: this.#board.slice(), piece: this.#piece });
      lock(this.#board, this.#piece);
      this.#piece = newPiece();
    }
    this.#check();
  }

  // Go back to before the last lock, if there was one.
  undo() {
    if (this.#history.length > 0) {
      const saved = this.#history.pop();
      this.#board = saved.board;
      this.#piece = saved.piece;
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

const canvas = document.getElementById("board");
const context = canvas.getContext("2d");

function drawSquare(row, col, color) {
  context.fillStyle = color;
  context.fillRect(col * SIZE, row * SIZE, SIZE - 1, SIZE - 1);
}

function draw() {
  context.fillStyle = "#111";
  context.fillRect(0, 0, canvas.width, canvas.height);
  for (let row = 0; row < ROWS; row++) {
    let shade = "#888";
    if (isRowFull(state.board, row)) {
      shade = "#eee";
    }
    for (let col = 0; col < COLS; col++) {
      if ((state.board[row] & (1 << col)) !== 0) {
        drawSquare(row, col, shade);
      }
    }
  }
  let color = "#4af";
  if (isLanded(state.board, state.piece)) {
    color = "#fa4";
  }
  for (const cell of state.piece) {
    drawSquare(cell.row, cell.col, color);
  }
}

// The game as it was before each lock, most recent last, for undo.
const history = [];

// Arrow keys move the piece, but only to where it fits. Up drops it.
// Space locks a landed piece into the board and starts a new one.
// Z undoes the last lock, and pressed again, the one before.
function handleKey(event) {
  if (event.key === "ArrowUp") {
    event.preventDefault();
    state.piece = dropped(state.board, state.piece);
    draw();
    return;
  }
  if (event.key === " ") {
    event.preventDefault();
    if (isLanded(state.board, state.piece)) {
      history.push({ board: state.board.slice(), piece: state.piece });
      lock(state.board, state.piece);
      state.piece = newPiece();
    }
    draw();
    return;
  }
  if (event.key === "z") {
    if (history.length > 0) {
      state = history.pop();
    }
    draw();
    return;
  }
  let dRow = 0;
  let dCol = 0;
  if (event.key === "ArrowLeft") {
    dCol = -1;
  } else if (event.key === "ArrowRight") {
    dCol = 1;
  } else if (event.key === "ArrowDown") {
    dRow = 1;
  } else {
    return;
  }
  event.preventDefault();
  if (canMove(state.board, state.piece, dRow, dCol)) {
    state.piece = moved(state.piece, dRow, dCol);
  }
  draw();
}

// After every key, check the rules, and report any that broke.
document.addEventListener("keydown", (event) => {
  handleKey(event);
  const problems = invariantProblems(state);
  if (problems.length > 0) {
    console.error("Broken rules: " + problems.join("; "));
  }
});

draw();
```

```predict
question: undo sets this.#board = saved.board, without copying it. Could the history and the game now share a board?
choice: Yes: the next lock would change a saved board
choice: No: pop took that saved state out of the history
answer: No: pop took that saved state out of the history
explain: Sharing needs two references. pop removed the entry, so the only thing left that leads to that board is the game itself. The next lockPiece pushes a fresh copy before it changes anything. With history.at(-1), which looks without removing, the answer would be yes.
```

```check
page blockfall/index.html "(() => { const g = new Game(); g.lockPiece(); g.drop(); g.lockPiece(); g.drop(); g.lockPiece(); g.undo(); g.undo(); g.undo(); return [g.board()[18], g.board()[19], g.piece().map((c) => c.row).join()].join(' '); })()" "769 975 18,18,18,19" errors=none -- Two locks and two undos should bring back the first board; a lock in mid-air and an undo with nothing left should do nothing.
```

## Only the game changes the game

The class can do everything the page needs, so switch over. One game is made, `game`. `draw` asks it for its board and piece. The key handler shrinks to choosing a method. And `state`, `history`, `handleKey` and the check after every key all go: the class has them.

```javascript file=blockfall/game.js
// The board: 20 rows of 10 squares. Each row is one number: bit c is
// column c, 1 for a filled square and 0 for an empty one.
const ROWS = 20;
const COLS = 10;
const SIZE = 30; // pixels per square

// A new board: 20 rows, with some filled squares at the bottom.
// Column 0 is the rightmost bit.
function newBoard() {
  const board = new Array(ROWS).fill(0);
  board[19] = 0b1111001111;
  board[18] = 0b1100000001;
  return board;
}

// A row with every square filled: ten 1 bits. 1 << COLS is a 1 followed by
// ten 0s, and subtracting 1 turns it into ten 1s, as 1000 - 1 is 999.
const FULL = (1 << COLS) - 1;

// Is every square in the row filled? One comparison, not ten.
function isRowFull(board, row) {
  return board[row] === FULL;
}

// How many 1 bits n has: add the lowest bit, then shift n right so the
// next bit becomes the lowest, until no 1 bits are left.
function countBits(n) {
  let count = 0;
  while (n !== 0) {
    count += n & 1;
    n = n >> 1;
  }
  return count;
}

// The parity of n: 1 if it has an odd number of 1 bits, 0 if even.
function parity(n) {
  return countBits(n) % 2;
}

// A new piece at the top of the board: the squares it covers. This one is a T.
function newPiece() {
  return [
    { row: 0, col: 3 },
    { row: 0, col: 4 },
    { row: 0, col: 5 },
    { row: 1, col: 4 },
  ];
}

// Copy a piece into a board: set the bit of each square it covers.
function lock(board, cells) {
  for (const cell of cells) {
    board[cell.row] = board[cell.row] | (1 << cell.col);
  }
}

// Is the square at (row, col) on the board and empty?
function isFree(board, row, col) {
  return row >= 0 && row < ROWS && col >= 0 && col < COLS && (board[row] & (1 << col)) === 0;
}

// The piece's squares after a move of dRow rows down and dCol columns right.
// A pure function: it builds new squares and leaves the ones it's given alone,
// so asking "where would it go?" never moves anything.
function moved(cells, dRow, dCol) {
  return cells.map((cell) => ({ row: cell.row + dRow, col: cell.col + dCol }));
}

// A piece is blocked when some one of its moved squares isn't free.
function isBlocked(board, cells, dRow, dCol) {
  return moved(cells, dRow, dCol).some((cell) => !isFree(board, cell.row, cell.col));
}

// Not blocked means every moved square is free.
function canMove(board, cells, dRow, dCol) {
  return !isBlocked(board, cells, dRow, dCol);
}

// A piece has landed when some square right below one of its squares isn't free.
function isLanded(board, cells) {
  return cells.some((cell) => !isFree(board, cell.row + 1, cell.col));
}

// Where a piece would come to rest if it fell straight down: keep moving it
// down a row while it can. Pure: the piece it's given doesn't move.
function dropped(board, cells) {
  let result = cells;
  while (canMove(board, result, 1, 0)) {
    result = moved(result, 1, 0);
  }
  return result;
}

// The rules the game's state must always obey. Returns a list of the rules
// state s breaks, as sentences; an empty list means s is sound.
function invariantProblems(s) {
  const problems = [];
  if (s.board.length !== ROWS) {
    problems.push("the board has " + s.board.length + " rows, not " + ROWS);
  }
  for (let row = 0; row < s.board.length; row++) {
    const bits = s.board[row];
    if (!Number.isInteger(bits) || bits < 0 || bits > FULL) {
      problems.push("row " + row + " holds " + bits + ", not 0 to " + FULL);
    }
  }
  if (s.piece.length !== 4) {
    problems.push("the piece has " + s.piece.length + " squares, not 4");
  }
  for (const cell of s.piece) {
    const onBoard = cell.row >= 0 && cell.row < ROWS && cell.col >= 0 && cell.col < COLS;
    if (!onBoard) {
      problems.push("square " + cell.row + "," + cell.col + " is off the board");
    } else if ((s.board[cell.row] & (1 << cell.col)) !== 0) {
      problems.push("square " + cell.row + "," + cell.col + " overlaps a filled square");
    }
  }
  return problems;
}

// One game: its board, its falling piece and its undo history. Only the
// game's own methods can change them, and each one checks the rules after.
class Game {
  #board;
  #piece;
  #history;

  constructor() {
    this.#board = newBoard();
    this.#piece = newPiece();
    this.#history = [];
  }

  // A copy of the board, so that nobody outside can change the real one.
  board() {
    return this.#board.slice();
  }

  // The falling piece's squares.
  piece() {
    return this.#piece;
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

  // Lock a landed piece into the board and start a new one.
  lockPiece() {
    if (isLanded(this.#board, this.#piece)) {
      this.#history.push({ board: this.#board.slice(), piece: this.#piece });
      lock(this.#board, this.#piece);
      this.#piece = newPiece();
    }
    this.#check();
  }

  // Go back to before the last lock, if there was one.
  undo() {
    if (this.#history.length > 0) {
      const saved = this.#history.pop();
      this.#board = saved.board;
      this.#piece = saved.piece;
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

const game = new Game();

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
  let color = "#4af";
  if (isLanded(board, piece)) {
    color = "#fa4";
  }
  for (const cell of piece) {
    drawSquare(cell.row, cell.col, color);
  }
}

// Arrow keys move the piece, but only to where it fits. Up drops it.
// Space locks a landed piece into the board and starts a new one.
// Z undoes the last lock, and pressed again, the one before.
document.addEventListener("keydown", (event) => {
  if (event.key === "ArrowUp") {
    game.drop();
  } else if (event.key === " ") {
    game.lockPiece();
  } else if (event.key === "z") {
    game.undo();
  } else if (event.key === "ArrowLeft") {
    game.move(0, -1);
  } else if (event.key === "ArrowRight") {
    game.move(0, 1);
  } else if (event.key === "ArrowDown") {
    game.move(1, 0);
  } else {
    return;
  }
  event.preventDefault();
  draw();
});

draw();
```

Save, reload and play: it plays as before. In the console, `state` is gone (`typeof state` is `"undefined"`), and `game` is a `Game`. `JSON.stringify(game)` is `{}`: private fields aren't visible as properties at all.

But one hole is left. `piece()` returns the game's own piece array, not a copy, and its squares are ordinary objects. So this works:

```
game.piece()[0].row = 50;
```

Nothing stops it. Press Left, and the next check reports `Broken rules: square 50,3 is off the board`. Encapsulation protects only what doesn't escape: an object the class hands out can be changed by whoever receives it. You'll close this hole yourself. Reload to undo it.
The two methods, as names and objects. `slice` makes a box of its own; the piece is given away as it is:

```figure
name: swe/NamesObjects
caption: Two objects inside, two handed out. Which change gets in?
props: {"lines": ["inside = { board: [0, 975], piece: [4] }", "p = inside.piece", "p[0] = 50", "b = inside.board.slice()", "b[1] = 0"]}
```


```check
page blockfall/index.html "[typeof state, typeof Game, game instanceof Game, game.board()[18], game.board()[19], game.piece().map((c) => c.row).join(',')].join(' ')" "undefined function true 769 975 0,0,0,1" errors=none -- The state should live in a Game object, game, with no global state left.
page blockfall/index.html "(() => { for (let i = 0; i < 2; i++) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' })); document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' })); } document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z' })); return [game.board()[16], game.board()[18], game.board()[19], game.piece().map((c) => c.row).join(',')].join(' '); })()" "0 825 991 16,16,16,17" errors=none -- Drop, lock and undo should work through the game's methods.
page blockfall/index.html "(() => { for (let i = 0; i < 4; i++) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' })); document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' })); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z' })); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' })); return [game.board()[16], game.piece().map((c) => c.col).join(',')].join(' '); })()" "0 6,7,8,7" errors=none -- Undo should still restore the board.
page blockfall/index.html "(() => { const b = game.board(); b[19] = 0; return [game.board()[19], game.board() === game.board(), JSON.stringify(game)].join(' '); })()" "975 false {}" -- board() should hand out a copy, and the fields should be private.
```

**What else, and why not.**

| Way | Cost |
|---|---|
| Check the rules after every change, as `invariantProblems` does here | Catches breakage the moment it happens, whoever caused it. Costs a little time per change, and only reports: by then the state is already broken. Many projects run such checks only while developing |
| Private fields and a few methods, as `Game` does | Most breakage can't happen at all, and the rules only need keeping in the methods. Everything that reads the state must go through a method, and anything the class hands out must be a copy or unchangeable |
| A closure instead of a class: a function that keeps the state in local variables and returns the methods | The same privacy, older and common in JavaScript; 01-05-03 covers closures |
| Python's convention: a leading underscore, `self._board`, means "private, please" | Not enforced: anyone can still write `game._board`. Python relies on agreement and on tests; `__board` changes the name to discourage access but doesn't forbid it |
| Throw an error instead of printing one | Stops the program at the broken rule instead of carrying on. Better, usually, and module 1.10's subject |

## Values and things

Blockfall has two kinds of object, and they behave differently on purpose.

A square, `{ row: 1, col: 2 }`, is a **value object**: all that matters about it is its value. Two squares with the same row and column are interchangeable. It makes no difference which one a piece holds, and nothing should ever change one: to "move" a square you make a new one, as `moved` does. Compare value objects by value. In JavaScript that takes a function, because `===` on objects compares identity:

```
const a = { row: 1, col: 2 };
const b = { row: 1, col: 2 };
a === b
a.row === b.row && a.col === b.col
```

`false`, then `true`. `invariantProblems` compares squares by their rows and columns, never with `===`, for this reason. (In Python, a tuple `(1, 2)` is a ready-made value object: immutable, and `==` compares values.)

The game is an **entity**: it's *one* game, and stays the same game while its state changes completely. Its identity matters and its value doesn't. Two games with the same board at the same moment are still two different games, and `game === game` is the right comparison. Entities change; they're the reason for encapsulation, because something has to guard how they change.

The usual design is many value objects, which are freely shared, copied and compared, and few entities, which are carefully guarded. Blockfall has that now, except that its value objects can still be changed. That's the hole from the last step.

```check
page blockfall/index.html "(() => { const a = { row: 1, col: 2 }; const b = { row: 1, col: 2 }; return [a === b, a.row === b.row && a.col === b.col, game === game].join(' '); })()" "false true true" -- === compares objects by identity; value objects need comparing by value.
```

## Finding a square again {#finding-a-square}

The difference between the two kinds bites hardest when you put objects in a collection. JavaScript's `Set` holds each value once, and answers `has(x)` quickly. Suppose you want to remember some squares:

```
const seen = new Set();
seen.add({ row: 1, col: 2 });
seen.has({ row: 1, col: 2 })
```

```predict
question: What does the last line answer?
choice: true
choice: false
answer: false
explain: A Set compares objects by identity, as === does. The square you ask about is a new object, equal to the one inside and not the same one. Nothing you can write down will ever find it; only the original object would.
```

Python would find it, if the square were a tuple: `(1, 2) in {(1, 2)}` is `True`, because tuples compare by value and have a hash that comes from their value (01-04-02). JavaScript has no tuples, so you make a value yourself that stands for the square. Primitives compare by value, so squeeze row and column into one:

- As text: `row + "," + col` gives `"1,2"`.
- As a number: `row * COLS + col` gives `1 * 10 + 2 = 12`.

Why is the number safe? Because it's place value again (01-03-01). `col` runs from 0 to 9, less than `COLS`, so it acts as the last digit in base `COLS` and `row` as the digits before it. Two different squares can't give the same number, and you can take it apart: `Math.floor(12 / COLS)` is the row, `12 % COLS` the column.

```predict
question: Someone writes the text key without the comma: "" + row + col. Which two squares would then be confused?
choice: (1, 12) and (11, 2)
choice: (1, 2) and (2, 1)
choice: None: they are always different
answer: (1, 12) and (11, 2)
explain: Both become "112". Without something to mark where the row ends, digits can belong to either number. On this board the columns are single digits and it would work, right up to the day the board gets wider. The comma, or a multiplier larger than every column, is what keeps the two apart.
```

```check
page blockfall/index.html "(() => { const seen = new Set(); seen.add({ row: 1, col: 2 }); const byValue = new Set([1 * COLS + 2]); const all = new Set(); for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) all.add(r * COLS + c); return [seen.has({ row: 1, col: 2 }), byValue.has(1 * COLS + 2), all.size].join(' '); })()" "false true 200" -- A Set finds objects by identity and numbers by value, and row * COLS + col is different for all 200 squares.
```

## Your turn: squares nobody can change

Close the hole: make every piece the game holds, and every square in it, unchangeable, so that `game.piece()[0].row = 50` has no effect and `game.piece().push(…)` fails. Use `Object.freeze(obj)`, which 01-04-02 introduced: it returns the same object, frozen. Remember what 01-04-02 found about it: in a classic script like `game.js`, writing a property of a frozen object is silently ignored, and freezing is shallow.

Decide where the freezing has to happen. Pieces come from more than one place: follow where `#piece` gets its values. There's no file to compare with; the checks play the game and inspect the piece.

```hints
nudge: List every line that assigns this.#piece, and follow each back to the function that made the array. How many functions make pieces?
concept: Two functions make pieces: newPiece and moved (dropped makes its result with moved, and undo restores a piece that one of them made). Each must freeze both the array and every square in it, because freezing is shallow: a frozen array of ordinary squares still lets you change a square's row. Freezing in only newPiece leaves every piece after the first move unprotected.
shape: In newPiece: return Object.freeze([Object.freeze({ row: 0, col: 3 }), …]). In moved: return Object.freeze(cells.map((cell) => Object.freeze({ row: cell.row + dRow, col: cell.col + dCol }))).
answer: newPiece:
~~~javascript
// A new piece at the top of the board: the squares it covers. This one is a T.
// The piece and its squares are frozen: values that nobody can change.
function newPiece() {
  return Object.freeze([
    Object.freeze({ row: 0, col: 3 }),
    Object.freeze({ row: 0, col: 4 }),
    Object.freeze({ row: 0, col: 5 }),
    Object.freeze({ row: 1, col: 4 }),
  ]);
}
~~~
moved:
~~~javascript
function moved(cells, dRow, dCol) {
  return Object.freeze(cells.map((cell) => Object.freeze({ row: cell.row + dRow, col: cell.col + dCol })));
}
~~~
Two tempting slips: freezing only the arrays, which stops push but not game.piece()[0].row = 50 (the check then reports square 50,3 off the board); and freezing only in newPiece, which protects the first piece until its first move. With moved freezing its result, dropped and undo need nothing: everything they hand back was made by moved or newPiece. Note the difference you'll see in the console: push on a frozen array throws a TypeError even in a classic script, while assigning a frozen property is silently ignored. A "use strict"; line at the top of game.js would make both throw.
```

```check
page blockfall/index.html "(() => { const frozen = () => Object.isFrozen(game.piece()) && game.piece().every((c) => Object.isFrozen(c)); const results = [frozen()]; for (const key of ['ArrowDown', 'ArrowLeft', 'ArrowUp', ' ', 'z']) { document.dispatchEvent(new KeyboardEvent('keydown', { key })); results.push(frozen()); } return results.join(' '); })()" "true true true true true true" errors=none -- The piece and its squares should be frozen at the start and after every move, drop, lock and undo.
page blockfall/index.html "(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); game.piece()[0].row = 50; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' })); return game.piece()[0].row; })()" 0 errors=none -- Changing a square from outside should have no effect, so no rule breaks.
page blockfall/index.html "(() => { try { game.piece().push({ row: 5, col: 5 }); return 'pushed'; } catch (e) { return e.constructor.name; } })()" "TypeError" -- Adding a square to the piece from outside should fail.
page blockfall/index.html "(() => { for (let i = 0; i < 2; i++) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' })); document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' })); } return [game.board()[16], game.board()[17], game.board()[18], game.board()[19]].join(' '); })()" "56 16 825 991" errors=none -- The game should still play the same.
```

**What these checks establish, and what they don't.** They check that the piece and its squares are frozen after one of each kind of change, that writing a square from outside has no effect, that adding a square fails, and that the game still drops and locks. They don't prove there's no other hole. Here's a way to look for one: list every value a `Game` method returns, and ask whether changing it could change the game. And the invariant check itself is only as good as its rules. It has no rule that the piece is a T, or that its squares are connected, so a bug that turned the T into four scattered squares would pass it. Think of one more rule the game should keep, and add it to `invariantProblems`.

## What you can do now

- An **invariant** is a condition on the state that always holds when the outside can look: between operations, not necessarily during them.
- It always holds if it holds at the start and every operation keeps it. Going through the operations one at a time either proves the rule or shows you the line that can break it.
- Encapsulation makes that possible: it keeps the list of operations short.

- Writing the invariants as a function that lists broken rules turns silent corruption into a report at the moment it happens; it caught 01-04-03's bug at the key press.
- **Encapsulation** puts state behind a few methods (a `class` with `#private` fields), so the rules need keeping only there. It protects only what doesn't escape: hand out copies or unchangeable objects.
- A **value object** (a square) is defined by its value: compare it by value, never change it, share it freely. An **entity** (the game) is defined by its identity and changes over time: guard it.
- Pure helpers that take what they need as arguments (`isFree(board, row, col)`) are what made the class possible.

```predict
question: A bank account object has a private balance and two methods, deposit(amount) and withdraw(amount). The invariant is "the balance is never negative". Where must the rule be checked, what about deposit(-50), and what does the class's history() method need to return so that the rule stays safe?
explain: Every method that changes the balance must keep it: withdraw must refuse an amount larger than the balance, and deposit must refuse a negative amount, because deposit(-50) is a withdrawal that skipped withdraw's check. And history() must return a copy of its list of transactions (or unchangeable values): if it hands out its own list, anyone can edit the past. An invariant is kept by every door into the state, including the ones that look harmless.
```

**Next:** 01-04-05 reads code nobody explained. You get a short program you didn't write, in a language you know, and find its entry point, follow its data, and expand its densest lines until the logic is visible: the skill every lesson so far has been building towards.
