---
title: "Invariants and Contracts: Rules That Must Always Hold"
runtime: none
---

Blockfall checks its rules after every change. If one breaks, it writes `Broken rules: …` in the console, and carries on. In 01-10-02 a planted bug sent a piece through the floor: the console said so, and the game went on drawing, locking and scoring, each step built on the broken one. A check that only reports is a check nobody acts on in time.

This lesson takes the rules that must *always* hold seriously: **invariants**, and the promises each function makes about them, **contracts**. "This is never false" is the most precise thing you can tell a builder. Blockfall will stop at the first function that breaks a promise.

**By the end you can:**

- Name the kinds of invariant (data, class, loop, system) and find examples of each in a program.
- Write preconditions and postconditions, and say who's at fault when each breaks.
- Apply design by contract: wrap functions so their promises are checked on every call.
- Choose between an assertion and a validation, and say why each is right where it is.

**You need:** 01-04-04 (Blockfall's `Game` and `invariantProblems`), 01-10-02 (the floor bug), 02-04-03 (`save.js`'s validation). Blockfall is opened from disk and reloaded after each change.

## Rules that must always hold

An **invariant** is a statement that's true at every moment the program could be looked at. Four kinds, by what they're about:

| Kind | About | In Blockfall | In Ledger |
|---|---|---|---|
| **Data** | One value, always | Every board row is a number from 0 to 1023 | Every amount is a whole number of cents |
| **Class** | One object's fields together | The falling piece is on the board and overlaps no filled square | A `BankRow`'s date is a real date (it's frozen, so it stays one) |
| **Loop** | What's true each time a loop goes round | In `clearFullRows`, `kept` holds exactly the rows seen so far that aren't full | In `new_rows`, `found` plus what's left in `extra` is the statement's surplus |
| **System** | Several parts together | The best score saved is at least every score shown since | Every transaction's `category_id` is a category's id (`check_data.py`) |

```predict
question: "No id is ever given to a second transaction, even after the first is deleted" (02-02-02). Which kind of invariant is that?
choice: Data: it's about one id
choice: Class: it's about one transaction
choice: System: it's about all the transactions there have ever been
answer: System: it's about all the transactions there have ever been
explain: Looking at one id, or at one transaction, you can't see that it's broken. You need the others, and even the deleted ones. The kind tells you how much somebody has to look at to check it, and that decides where the check can live (02-06-02).
```

## What a loop keeps {#what-a-loop-keeps}

The loop row in that table looks like the odd one out. It's the most useful of the four, because it's how you can know that a loop is right without trying it. Here is `clearFullRows`'s loop on a small board, four squares wide. After each round it compares `kept` with what the invariant says:

```trace javascript What is true each time round?
const FULL = 0b1111;
const board = [0b0000, 0b1111, 0b0110, 0b1111];
const kept = [];
for (let row = 0; row < board.length; row++) {
  if (board[row] !== FULL) {
    kept.push(board[row]);
  }
  const seen = board.slice(0, row + 1);
  const promised = seen.filter((bits) => bits !== FULL);
  console.log("rows seen", row + 1, "| kept", kept.length, "|", kept.join() === promised.join());
}
> Before the first round, no row has been seen and kept is empty. Is the invariant true then?
> In a round where the row is full, kept doesn't change. Why is the invariant still true?
```

Four times true, but that's one board. The argument covers them all, and it has three parts:

1. **It's true at the start.** No rows seen, no rows kept.
2. **A round keeps it true.** If it was true before, then the round looks at one more row, and adds it exactly when it isn't full. So it's true for one row more.
3. **At the end it says what we want.** The loop stops when every row has been seen. "The rows seen so far that aren't full" is now "all the rows that aren't full".

Start, step, end: that's **proof by induction**, and it works for a board of any height. Nobody had to try them.

```predict
question: Somebody writes row < board.length - 1 in the loop. Which part of the argument stops working?
choice: The start
choice: The round
choice: The end
answer: The end
explain: The start is the same, and each round still does its job. But the loop stops one row early, so "the rows seen so far" isn't all of them: the bottom row is missing. Faults in loops nearly always sit in one of these three places, so ask the three questions one at a time.
```

## Two promises {#two-promises}

A **contract** is a rule attached to a function. A **precondition** is what must be true when it's called: the caller's promise. A **postcondition** is what will be true when it returns: the function's promise. **Design by contract**, a term from Bertrand Meyer's Eiffel language in the 1980s, is writing these promises down for every function that matters and checking them, so that when one breaks, you know whose bug it is: a broken precondition is the caller's, a broken postcondition the function's own.

```predict
question: clearFullRows(board) returns { board, cleared }. Which of these is a postcondition it should promise?
choice: The board it's given has 20 rows
choice: The returned board has no full row, and exactly 10 squares fewer for each row cleared
choice: It runs in under a millisecond
answer: The returned board has no full row, and exactly 10 squares fewer for each row cleared
explain: A postcondition is about the result and its relation to the input. "No full row is left" says the clearing finished; "10 fewer squares per row cleared" says nothing appeared, vanished or moved between rows. "The board given has 20 rows" is a precondition, the caller's promise; "under a millisecond" is a performance requirement, not something the function's result can show.
```

Why does it matter whose bug it is? Because it says where to look. Without contracts, a wrong picture on the screen could come from any function that ran before it. A broken precondition clears the function: it was handed rubbish, so look at who called it. A broken postcondition clears the callers: they kept their side, so look inside.

## A function around a function {#a-function-around-a-function}

You could write the checks inside each function. There's a way to add them from outside, without touching the function at all: make a new function that calls the old one and looks at what comes back. Step through this one, and watch which function `useHalf` ends up calling:

```trace javascript Put a check round it
function checked(name, fn, post) {
  return function (...args) {
    const result = fn(...args);
    const problem = post(result, ...args);
    console.log(name, "of", args[0], "is", result, "|", problem ?? "promise kept");
    return result;
  };
}

let half = (n) => Math.floor(n / 2);
const useHalf = (n) => half(n) + 1;

half = checked("half", half, (result, n) => (result * 2 === n ? null : "one got lost"));
console.log(useHalf(8));
console.log(useHalf(7));
> useHalf was written before the check existed. Why does it get the checked version?
> Inside the new function, what does fn still mean?
```

Two things make this work. The new function remembers `fn`, the old `half`, although the name `half` now means something else: it's a **closure** (01-05-03). And `useHalf` looks up the name `half` each time it runs, not when it was written. So whoever puts a new function under the name changes it for every caller at once. That's how `contracts.js` will check functions in `rules.js` without a change to `rules.js`.

Now the real one, with a precondition too. Create `contracts.js`:

```js file=blockfall/contracts.js
// Contracts: what Blockfall's functions promise, checked on every call while
// Blockfall is being developed. A broken contract is a bug in Blockfall, not
// bad data from outside, so it throws a ContractError and nothing catches it.
// (Data from outside, such as a save, is validated instead: save.js.)
// Loaded last, it wraps the functions of rules.js and game.js in place.

class ContractError extends Error {}

// fn, checked. pre is called with fn's arguments, and post with its result
// and then its arguments; each returns a sentence saying what's wrong, or
// null when all is well. Both are called with the same this as fn.
function withContract(name, fn, contract) {
  return function (...args) {
    const before = contract.pre ? contract.pre.apply(this, args) : null;
    if (before) {
      throw new ContractError(`${name}: precondition broken: ${before}`);
    }
    const result = fn.apply(this, args);
    const after = contract.post ? contract.post.call(this, result, ...args) : null;
    if (after) {
      throw new ContractError(`${name}: postcondition broken: ${after}`);
    }
    return result;
  };
}
```

`.apply(this, args)` calls `fn` with the same arguments and the same `this`, so the wrapper works for methods as well as for plain functions. Each condition returns `null` for "fine" or a sentence saying what's wrong, the way `invariantProblems` does, so that a failure explains itself.

Try it. In `tests.html`, add this line after `<script src="save.js"></script>`:

```
  <script src="contracts.js"></script>
```

Save both files, reload `tests.html`, and in its console wrap a function that breaks its promise:

```
withContract("half", (n) => n >> 1, { post: (result, n) => (result * 2 === n ? null : "one got lost") })(7)
```

```
Uncaught ContractError: half: postcondition broken: one got lost
```

```check
contains blockfall/tests.html "contracts.js" -- tests.html should load contracts.js, after save.js.
page blockfall/tests.html "(() => { const half = withContract('half', (n) => n >> 1, { post: (result, n) => (result * 2 === n ? null : 'one got lost') }); try { half(7); return ''; } catch (error) { return half(8) + ' ' + error.message; } })()" "4 half: postcondition broken: one got lost" errors=none -- withContract should give back the result when the promise is kept, and throw when it isn't.
```

## What clearing must keep {#what-clearing-must-keep}

What can `clearFullRows` promise? That the board is still 20 rows tall, and that no full row is left. Those are easy to see. The third promise can be worked out by counting squares:

- Every row that's taken out was full, so it held exactly 10 squares. Taking out `cleared` rows removes 10 × `cleared`.
- The rows put in at the top are empty. They add 0.
- The other rows aren't changed. They keep what they had.

So squares before = squares after + 10 × `cleared`. Accountants and physicists know this kind of rule as **conservation**: things move, but they don't appear or vanish. It says nothing about *how* the rows are cleared, and that's its strength. Here are five versions of the function, on a board four wide, against the three promises:

```trace javascript Which promise catches which?
const FULL = 0b1111;
const before = [0b0110, 0b1111, 0b0011, 0b1111];
const count = { 0b0000: 0, 0b0010: 1, 0b0011: 2, 0b0110: 2, 0b1111: 4 };
const squares = (board) => board.reduce((sum, bits) => sum + count[bits], 0);

const versions = {
  "the right one": { board: [0b0000, 0b0000, 0b0110, 0b0011], cleared: 2 },
  "adds no rows": { board: [0b0110, 0b0011], cleared: 2 },
  "clears one only": { board: [0b0000, 0b0110, 0b0011, 0b1111], cleared: 1 },
  "loses a square": { board: [0b0000, 0b0000, 0b0110, 0b0010], cleared: 2 },
  "empty rows below": { board: [0b0110, 0b0011, 0b0000, 0b0000], cleared: 2 },
};
for (const name of Object.keys(versions)) {
  const { board, cleared } = versions[name];
  const height = board.length === 4;
  const noneFull = !board.includes(FULL);
  const conserved = squares(board) + 4 * cleared === squares(before);
  console.log(name, "|", height, noneFull, conserved);
}
> Which fault does only conservation catch?
> One wrong version keeps all three promises. What's wrong with it?
```

"Empty rows below" passes everything: the rows hang in the air instead of moving down. You could add a fourth promise, "the kept rows are in order at the bottom", but to check it you'd have to work out the kept rows, which is writing `clearFullRows` again. An example test does it better: one board, with what should come out.

```predict
question: A version of clearFullRows clears correctly and then swaps two of the rows it kept. Which will notice?
choice: Conservation: a square has moved
choice: No full row is left
choice: None of the three promises, only a test with an example
answer: None of the three promises, only a test with an example
explain: Swapping changes no count, no height, and makes no row full. Contracts check something about every call; example tests check everything about a few calls. Each sees what the other can't, so you want both.
```

Add the promises, and the loop that puts them in force, to the end of `contracts.js`:

```js edit=blockfall/contracts.js mode=append

// How many squares of a board are filled.
function filledSquares(board) {
  return board.reduce((sum, bits) => sum + countBits(bits), 0);
}

const CONTRACTS = {
  // Clearing keeps the board 20 rows tall, leaves no full row, and loses
  // exactly ten squares for each row it clears.
  clearFullRows: {
    post: (result, board) => {
      if (result.board.length !== ROWS) {
        return `the board has ${result.board.length} rows, not ${ROWS}`;
      }
      if (result.board.some((bits) => bits === FULL)) {
        return "a full row is left";
      }
      if (filledSquares(result.board) + result.cleared * COLS !== filledSquares(board)) {
        return "squares appeared or vanished";
      }
      return null;
    },
  },
};

for (const [name, contract] of Object.entries(CONTRACTS)) {
  globalThis[name] = withContract(name, globalThis[name], contract);
}
```

A top-level `function` in a classic script is a property of the global object. So `globalThis.clearFullRows = …` puts the checked version under the name, for `game.js` too. Save, and reload `tests.html`: still `26 passed, 0 failed`.

```check
page blockfall/tests.html "[Object.keys(CONTRACTS).includes('clearFullRows'), CONTRACTS.clearFullRows.post({ board: newBoard(), cleared: 1 }, newBoard()) === 'squares appeared or vanished', testResults.passed, testResults.failed]" [true,true,26,0] errors=none -- clearFullRows's contract should notice squares that don't add up, and all 26 tests should still pass.
```

## What a class keeps {#what-a-class-keeps}

A `Game` obeys the rules at every moment. How could you be sure of that? Try the three questions from the loop:

1. **The start:** the constructor makes a board and a piece that obey the rules.
2. **The step:** each method, given a game that obeys them, leaves one that obeys them.
3. **Nothing else** can change the fields. That's what the `#` is for. With public fields, any line in the program could be a step, and you'd have to check them all.

So it's enough to check after the methods that change something. But *at every moment* isn't quite true. Look inside `lockPiece`:

```trace javascript Broken for three lines
let board = [0b0000, 0b0000, 0b0000];
let piece = [{ row: 2, col: 1 }, { row: 2, col: 2 }];
const overlaps = () => piece.some((cell) => (board[cell.row] & (1 << cell.col)) !== 0);

console.log("before", overlaps());
for (const cell of piece) {
  board[cell.row] = board[cell.row] | (1 << cell.col);
}
console.log("locked, old piece still there", overlaps());
piece = [{ row: 0, col: 1 }, { row: 0, col: 2 }];
console.log("new piece", overlaps());
> Could you order the lines so that it's never broken?
```

Between `lock` and `newPiece`, the piece lies on top of its own squares. The rule "overlaps no filled square" is false, and that's no fault. Nobody outside can look in the middle of a method. A class invariant has to hold **whenever a method isn't running**.

```predict
question: Somebody adds a call to draw() in the middle of lockPiece, between lock and newPiece, for a nice effect. What have they done to the invariant?
choice: Nothing: draw only reads the game
choice: They've let other code look at the game while its rule is broken
answer: They've let other code look at the game while its rule is broken
explain: draw reads piece() and board(), and it may count on the rules, as fallDistance does. Calling out from the middle of a method is how code that was right for years meets a state it "can't" meet. Finish first, then call.
```

Check the invariant after every method that changes a game. Add to the end of `contracts.js`:

```js edit=blockfall/contracts.js mode=append

// The Game's class invariant: after any of these methods, the game obeys the
// rules (rules.js's invariantProblems). Only where game.js is loaded.
if (typeof Game !== "undefined") {
  for (const method of ["move", "drop", "rotate", "hold", "lockPiece", "undo"]) {
    Game.prototype[method] = withContract("Game." + method, Game.prototype[method], {
      post: function () {
        const problems = invariantProblems({ board: this.board(), piece: this.piece() });
        return problems.length > 0 ? problems.join("; ") : null;
      },
    });
  }
}
```

The methods of a class live on its **prototype**, one copy for all games. Replace one there, and every game gets the checked version. `tests.html` doesn't load `game.js`, so there the `if` skips this part.

## Promises, checked

One contract is still missing, and it's the first with both halves. `dropped(board, cells)` lets a piece fall. The caller must hand it a piece that fits where it is; it promises a piece that fits, that has landed, and that hasn't moved sideways. Put it into `CONTRACTS`, after `clearFullRows`. The whole file is now:

```js file=blockfall/contracts.js
// Contracts: what Blockfall's functions promise, checked on every call while
// Blockfall is being developed. A broken contract is a bug in Blockfall, not
// bad data from outside, so it throws a ContractError and nothing catches it.
// (Data from outside, such as a save, is validated instead: save.js.)
// Loaded last, it wraps the functions of rules.js and game.js in place.

class ContractError extends Error {}

// fn, checked. pre is called with fn's arguments, and post with its result
// and then its arguments; each returns a sentence saying what's wrong, or
// null when all is well. Both are called with the same this as fn.
function withContract(name, fn, contract) {
  return function (...args) {
    const before = contract.pre ? contract.pre.apply(this, args) : null;
    if (before) {
      throw new ContractError(`${name}: precondition broken: ${before}`);
    }
    const result = fn.apply(this, args);
    const after = contract.post ? contract.post.call(this, result, ...args) : null;
    if (after) {
      throw new ContractError(`${name}: postcondition broken: ${after}`);
    }
    return result;
  };
}

// How many squares of a board are filled.
function filledSquares(board) {
  return board.reduce((sum, bits) => sum + countBits(bits), 0);
}

const CONTRACTS = {
  // Clearing keeps the board 20 rows tall, leaves no full row, and loses
  // exactly ten squares for each row it clears.
  clearFullRows: {
    post: (result, board) => {
      if (result.board.length !== ROWS) {
        return `the board has ${result.board.length} rows, not ${ROWS}`;
      }
      if (result.board.some((bits) => bits === FULL)) {
        return "a full row is left";
      }
      if (filledSquares(result.board) + result.cleared * COLS !== filledSquares(board)) {
        return "squares appeared or vanished";
      }
      return null;
    },
  },
  // A piece that fits drops straight down, to where it has landed.
  dropped: {
    pre: (board, cells) => (cells.every((cell) => isFree(board, cell.row, cell.col)) ? null : "the piece doesn't fit where it is"),
    post: (result, board, cells) => {
      if (!result.every((cell) => isFree(board, cell.row, cell.col))) {
        return "the dropped piece overlaps the board";
      }
      if (!isLanded(board, result)) {
        return "the dropped piece hasn't landed";
      }
      if (result.some((cell, i) => cell.col !== cells[i].col)) {
        return "the piece moved sideways";
      }
      return null;
    },
  },
};

for (const [name, contract] of Object.entries(CONTRACTS)) {
  globalThis[name] = withContract(name, globalThis[name], contract);
}

// The Game's class invariant: after any of these methods, the game obeys the
// rules (rules.js's invariantProblems). Only where game.js is loaded.
if (typeof Game !== "undefined") {
  for (const method of ["move", "drop", "rotate", "hold", "lockPiece", "undo"]) {
    Game.prototype[method] = withContract("Game." + method, Game.prototype[method], {
      post: function () {
        const problems = invariantProblems({ board: this.board(), piece: this.piece() });
        return problems.length > 0 ? problems.join("; ") : null;
      },
    });
  }
}
```

Its precondition is worth a second look. If a piece that already overlaps were allowed, what would "straight down to where it has landed" mean? The function would have to invent an answer. A precondition says: this question isn't asked.

The contracts are in a file of their own, so you can switch them on for development and off again, without a change to the code they check. Save it.

## Switching them on

The contracts must load after everything they wrap. In `index.html`, add a line after `<script src="game.js"></script>`:

```
  <script src="contracts.js"></script>
```

`tests.html` has that line already. Save, and reload `tests.html`: still `26 passed, 0 failed`. Correct code keeps its promises, so turning contracts on changes nothing, which is exactly what should happen. Reload `index.html` and play: nothing is different either.

```check
contains blockfall/index.html "contracts.js" -- index.html should load contracts.js, after game.js.
contains blockfall/tests.html "contracts.js" -- tests.html should load contracts.js, after save.js.
page blockfall/tests.html "[testResults.passed, testResults.failed, typeof ContractError === 'function']" [26,0,true] errors=none -- With contracts on, all 26 tests should still pass.
page blockfall/index.html "(() => { for (const key of ['ArrowDown', 'x', 'ArrowUp', ' ', 'ArrowDown', 'ArrowDown', 'x', 'ArrowRight', 'ArrowUp', ' ']) document.dispatchEvent(new KeyboardEvent('keydown', { key: key })); return game.score(); })()" 100 errors=none -- With contracts on, play should go on as before: clearing a row scores 100, and nothing is broken.
```

## A bug the contracts catch

**Break it.** Put 01-10-02's bug back, for a moment. In `rules.js`, in `isFree`, change `row < ROWS` to `row <= ROWS`, so the row below the bottom counts as free. Save, reload `index.html`, and do 01-10-02's reproduction: Down, x, x, x, Up. The turned T falls into the gap and through the floor.

```predict
question: The T falls through. Contracts are on for dropped (its result must fit and have landed) and for Game.drop (the game must obey the rules afterwards). Which contract breaks?
choice: dropped's
choice: Game.drop's
choice: Both
answer: Game.drop's
explain: dropped's postcondition checks "fits" with isFree, and isFree is exactly what's broken: it says row 20 is free, so the result "fits", and "landed" (row 21 isn't free) holds too. Game.drop's class invariant uses invariantProblems, which checks the board's bounds with its own comparison, cell.row < ROWS, so it sees square 20,4 off the board.
```

The console shows the old message and a new one:

```
Broken rules: square 20,4 is off the board
Game.drop: postcondition broken: square 20,4 is off the board
```

The first line is `#check`, reporting as it always has. The second is the contract, and it's an error that stops the key's handler: the board isn't redrawn with the piece below the floor, and the console names the method that broke the rules, `Game.drop`, rather than leaving you to work back from a strange picture. (In a visible browser it's shown as an uncaught `ContractError`.)

And notice what *didn't* catch it: `dropped`'s own contract, which uses `isFree` to check `dropped`, and so shares `isFree`'s bug. A check built from the same logic as the code it checks will agree with that code's mistakes. The class invariant caught it because `invariantProblems` checks the board's edges independently. The checks worth most are the ones that reach the answer a different way: conservation of squares, a bound checked directly, an oracle (01-09-02).

Put `rules.js` back as it was:

```
git restore rules.js
```

```check
page blockfall/index.html "(() => { for (const key of ['ArrowDown', 'x', 'x', 'x', 'ArrowUp']) document.dispatchEvent(new KeyboardEvent('keydown', { key: key })); return game.piece().map((cell) => cell.row); })()" [19,18,17,18] errors=none -- With rules.js restored (git restore rules.js), the turned T should stop on the floor, and no contract should break.
```

## Assert or validate

Blockfall now has two kinds of check, and they're different on purpose.

- `decodeSave` (02-04-03) **validates**. A save comes from outside the program: an older version, a person's edit. A bad one is expected sooner or later, so it's handled: a `SaveError` with a reason, caught by `startingGame`, and the game carries on.
- `contracts.js` **asserts**. A broken contract can only mean Blockfall's own code is wrong: no outside data reaches `clearFullRows` unchecked. There's no sensible way to carry on, so it throws, and nothing catches it.

The rule: **validate what comes in from outside; assert what your own code promises.** Validating your own logic hides bugs behind graceful messages; asserting on outside data crashes on input you should have expected. Languages blur this, so check what yours does: Python's `assert` statements are removed entirely when Python runs with `-O`, so they must never be the only check on outside data; JavaScript's `console.assert` only logs, and doesn't stop anything. Whether to keep assertions in the finished product depends on cost: cheap ones, like these, usually should stay, because a bug that's stopped is cheaper than one that silently corrupts a save; expensive ones (re-checking a whole database on every call) belong in development and tests.

```predict
question: Ledger's importer receives a statement whose amount is "-4,50". Should that be an assertion or a validation?
choice: An assertion: it's a broken rule
choice: A validation: it's outside data, expected to be wrong sometimes
answer: A validation: it's outside data, expected to be wrong sometimes
explain: The statement comes from a bank and a person's download, so a bad amount is a normal event to handle: reject that row with a reason and carry on (02-04-02). An assertion would crash the import on the first bad row. But once bank.py has made a BankRow, code that receives one may assert that cents is an int: if it isn't, that's Ledger's bug.
```

## Tests for the contracts

The contracts are code, so they get tests: one that each kind of breach really throws, with the message a person would read. Add these to the end of `blockfall/tests.js`:

```js edit=blockfall/tests.js mode=append

// Contracts (contracts.js). caught() runs fn and returns the error it threw,
// or null if it threw nothing.
function caught(fn) {
  try {
    fn();
    return null;
  } catch (error) {
    return error;
  }
}

test("a function that breaks its postcondition throws a ContractError", () => {
  const shrinking = withContract("shrinking", (board) => ({ board: board.slice(1), cleared: 1 }), CONTRACTS.clearFullRows);
  const error = caught(() => shrinking(newBoard()));
  assertEqual([error instanceof ContractError, error.message], [true, "shrinking: postcondition broken: the board has 19 rows, not 20"]);
});

test("dropping a piece that doesn't fit breaks dropped's precondition", () => {
  const error = caught(() => dropped(newBoard(), moved(newPiece("T"), 18, -3)));
  assertEqual(error.message, "dropped: precondition broken: the piece doesn't fit where it is");
});
```

`caught` turns "did this throw?" into a value to compare. The first test hands `withContract` a deliberately wrong function, one that loses a row, and checks the contract rejects it with its exact message; the second calls the real, wrapped `dropped` with a piece that overlaps the floor. Reload `tests.html`: `28 passed, 0 failed`. Commit, in `blockfall`:

```
git add contracts.js index.html tests.html tests.js
git commit -m "Check Blockfall's contracts and the game's invariant on every call"
```

```check
page blockfall/tests.html "[testResults.passed, testResults.failed]" [28,0] errors=none -- With the two contract tests, all 28 should pass.
run "cd ledger; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../blockfall'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); print('withContract' in git('show', 'HEAD:contracts.js').stdout, 'row < ROWS' in git('show', 'HEAD:rules.js').stdout, git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True True" -- Commit contracts.js, the two pages and tests.js, with rules.js unchanged.
```

**What else, and why not.** You could put the checks inside each function, at its start and end: that's how many codebases do it, and it works, but it mixes the promise with the work and can't be switched off. You could rely on tests alone: tests check the examples you thought of; contracts check every call the program actually makes, including the ones in play you'd never write as a test. You could use a type system (Ledger's `BankRow`, and stage 3's TypeScript): types prove some invariants before the program even runs, which is better still where it's possible, and 02-06-02 does exactly that.

## Your turn: a contract for scoring

`scoreFor(cleared)` from 02-05-02 makes no promises yet. Add a contract for it to `CONTRACTS` in `contracts.js`:

- **Precondition:** `cleared` is a whole number from 0 to 4. A lock can't clear more than four rows, because a piece is at most four squares tall; anything else means the caller is wrong.
- **Postcondition:** the result is a whole number, and it's 0 exactly when `cleared` is 0.

Because `contracts.js` wraps everything in `CONTRACTS`, adding the entry is all it takes. Reload `tests.html` (still 28 passed), and try `scoreFor(5)` in its console: it should throw a `ContractError`. Commit `contracts.js`.

```hints
nudge: Each condition returns null when all is well, or a sentence. What would you write in that sentence for scoreFor(5), and for 0 points from 2 rows?
concept: The precondition is the caller's promise: Number.isInteger(cleared) && cleared >= 0 && cleared <= 4. The postcondition relates the result to the argument: Number.isInteger(points) && (points === 0) === (cleared === 0), which says both "nothing cleared scores nothing" and "something cleared scores something" at once.
shape: scoreFor: { pre: (cleared) => (… ? null : `a lock can't clear ${cleared} rows`), post: (points, cleared) => (… ? null : `${points} points for ${cleared} rows`) }, added inside CONTRACTS after dropped.
answer: In contracts.js, add to CONTRACTS, after dropped's entry:
~~~javascript
  // A lock clears at most four rows, since a piece is at most four squares
  // tall; and it scores nothing exactly when it clears nothing.
  scoreFor: {
    pre: (cleared) => (Number.isInteger(cleared) && cleared >= 0 && cleared <= 4 ? null : `a lock can't clear ${cleared} rows`),
    post: (points, cleared) => (Number.isInteger(points) && (points === 0) === (cleared === 0) ? null : `${points} points for ${cleared} rows`),
  },
~~~
Then, in blockfall, git add contracts.js and git commit -m "Give scoreFor a contract". The tempting slip is a postcondition that recomputes the score, such as points === 100 * cleared + 25 * cleared * (cleared - 1): it repeats scoreFor's logic, so it would share scoreFor's bugs, and adds nothing the tests don't already check.
```

```check
page blockfall/tests.html "[CONTRACTS.scoreFor.pre(2) === null, Boolean(CONTRACTS.scoreFor.pre(5)), Boolean(CONTRACTS.scoreFor.pre(1.5)), Boolean(CONTRACTS.scoreFor.pre(-1))]" [true,true,true,true] errors=none -- scoreFor's precondition should accept 2 and refuse 5, 1.5 and -1.
page blockfall/tests.html "[CONTRACTS.scoreFor.post(0, 0) === null, CONTRACTS.scoreFor.post(250, 2) === null, Boolean(CONTRACTS.scoreFor.post(0, 1)), Boolean(CONTRACTS.scoreFor.post(100, 0)), Boolean(CONTRACTS.scoreFor.post(2.5, 1))]" [true,true,true,true,true] errors=none -- scoreFor's postcondition should accept 0 for 0 and 250 for 2, and refuse 0 points for a row, points for nothing, and fractions.
page blockfall/tests.html "(() => { try { scoreFor(5); return false; } catch (error) { return error instanceof ContractError; } })()" true errors=none -- With the contract added, scoreFor(5) should throw a ContractError.
page blockfall/tests.html "[testResults.passed, testResults.failed]" [28,0] errors=none -- All 28 tests should still pass.
run "cd ledger; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../blockfall'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); print('scoreFor: {' in git('show', 'HEAD:contracts.js').stdout, git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True" -- Commit contracts.js in blockfall.
```

**What these checks establish, and what they don't.** They check that the contracts load on both pages and change nothing for correct code, that the restored game stops on the floor, that each kind of breach throws with a readable message, and that `scoreFor`'s contract accepts and refuses the right values. The experiment with `isFree` was shown, not checked: a check can't leave a bug in place. And no check can tell you that your contracts say everything that matters: a contract written from the same reasoning as the code will miss the same cases, as `dropped`'s did. The contracts worth writing are the ones that come at the answer from another direction.

## What you can do now

- An **invariant** is true at every moment: **data**, **class**, **loop** and **system** invariants differ in what they're about.
- A **precondition** is the caller's promise, a **postcondition** the function's; a broken one says whose bug it is. **Design by contract** writes and checks them.
- A **wrapper** (`withContract`) checks contracts on every call without changing the code it wraps, and can be switched on for development.
- **Validate** outside data and handle the failures; **assert** your own code's promises, and let a failure stop it. Python's `assert` vanishes under `-O`; `console.assert` only logs.
- A check that **shares the code's logic shares its bugs**. Conservation, independent bounds and oracles catch what echoes can't.

**Next:** 02-06-02 asks where an invariant should be enforced: by a type, a database constraint, a test or a runtime check. Ledger makes "a balance equals the sum of its transactions" and "money is never a float" hold by construction, with types and tests.
