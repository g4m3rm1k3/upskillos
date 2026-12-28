---
title: "Refactoring Safely"
runtime: javascript
---

Sam has written something useful: a function that plays a Blockfall game from a list of keys. If somebody reports a fault, they send you their keys, and you see what they saw. It works.

It's also one function with 180 lines. It has the rules of the game in it a second time, so whoever changes a rule has to find both places. You'd like to clean it up, and you're afraid to touch it. That fear is reasonable. Most people then choose one of two bad ways: leave it as it is, or write it again from scratch over a weekend.

This lesson shows the third way. You change the whole function, in small steps, and it works the same after every one of them.

**By the end you can:**

- Say what refactoring is, and what it isn't (A).
- Build a net that catches a change in behaviour, and look for its holes (A).
- Use the usual moves: extract, replace by what exists, guard clause, table instead of a chain of ifs (A).
- Keep a repair apart from a refactoring (A).

**You need:** 03-08-01 (smells) and Blockfall's `rules.js`. Everything happens in `blockfall`, on `main`.

## A hundred and eighty lines {#a-hundred-and-eighty-lines}

Create the supplied file, and scroll through it once. Don't read it line by line. Look at its shape:

```js file=blockfall/replay.js provided
// Plays a game from a list of keys, without a page and without a clock:
// replay(["ArrowLeft", "ArrowUp", " "]). For finding faults again, and for
// watching a game a second time. rules.js is loaded first.

function newPlay() {
  return { board: newBoard(), shape: "T", piece: newPiece("T"), held: null, canHold: true, cleared: 0, score: 0, over: false };
}

// What one key does. Returns the new state.
function update(s, key) {
  let board = s.board.slice();
  let shape = s.shape;
  let piece = s.piece;
  let held = s.held;
  let canHold = s.canHold;
  let cleared = s.cleared;
  let score = s.score;
  let over = s.over;
  if (!over) {
    if (key === "ArrowLeft") {
      // check the left side
      let ok = true;
      for (let i = 0; i < piece.length; i++) {
        const r = piece[i].row;
        const c = piece[i].col - 1;
        if (r < 0 || r > 19 || c < 0 || c > 9) {
          ok = false;
        } else if ((board[r] & (1 << c)) !== 0) {
          ok = false;
        }
      }
      if (ok) {
        const next = [];
        for (let i = 0; i < piece.length; i++) {
          next.push({ row: piece[i].row, col: piece[i].col - 1 });
        }
        piece = next;
      }
    } else if (key === "ArrowRight") {
      // check the right side
      let ok = true;
      for (let i = 0; i < piece.length; i++) {
        const r = piece[i].row;
        const c = piece[i].col + 1;
        if (r < 0 || r > 19 || c < 0 || c > 9) {
          ok = false;
        } else if ((board[r] & (1 << c)) !== 0) {
          ok = false;
        }
      }
      if (ok) {
        const next = [];
        for (let i = 0; i < piece.length; i++) {
          next.push({ row: piece[i].row, col: piece[i].col + 1 });
        }
        piece = next;
      }
    } else if (key === "ArrowDown") {
      // check below
      let ok = true;
      for (let i = 0; i < piece.length; i++) {
        const r = piece[i].row + 1;
        const c = piece[i].col;
        if (r < 0 || r > 19 || c < 0 || c > 9) {
          ok = false;
        } else if ((board[r] & (1 << c)) !== 0) {
          ok = false;
        }
      }
      if (ok) {
        const next = [];
        for (let i = 0; i < piece.length; i++) {
          next.push({ row: piece[i].row + 1, col: piece[i].col });
        }
        piece = next;
      }
    } else if (key === "ArrowUp") {
      // move down until it's blocked
      let ok = true;
      while (ok) {
        for (let i = 0; i < piece.length; i++) {
          const r = piece[i].row + 1;
          const c = piece[i].col;
          if (r < 0 || r > 19 || c < 0 || c > 9) {
            ok = false;
          } else if ((board[r] & (1 << c)) !== 0) {
            ok = false;
          }
        }
        if (ok) {
          const next = [];
          for (let i = 0; i < piece.length; i++) {
            next.push({ row: piece[i].row + 1, col: piece[i].col });
          }
          piece = next;
        }
      }
    } else if (key === "x") {
      if (shape !== "O") {
        const m = piece[1];
        const next = [];
        for (let i = 0; i < piece.length; i++) {
          next.push({ row: m.row + (piece[i].col - m.col), col: m.col - (piece[i].row - m.row) });
        }
        let ok = true;
        for (let i = 0; i < next.length; i++) {
          const r = next[i].row;
          const c = next[i].col;
          if (r < 0 || r > 19 || c < 0 || c > 9) {
            ok = false;
          } else if ((board[r] & (1 << c)) !== 0) {
            ok = false;
          }
        }
        if (ok) {
          piece = next;
        }
      }
    } else if (key === "c") {
      if (canHold) {
        let incoming = held;
        if (incoming === null) {
          const names = Object.keys(SHAPES);
          incoming = names[(names.indexOf(shape) + 1) % names.length];
        }
        const next = newPiece(incoming);
        let ok = true;
        for (let i = 0; i < next.length; i++) {
          if ((board[next[i].row] & (1 << next[i].col)) !== 0) {
            ok = false;
          }
        }
        if (ok) {
          held = shape;
          shape = incoming;
          piece = next;
          canHold = false;
        }
      }
    } else if (key === " ") {
      // has it landed?
      let landed = false;
      for (let i = 0; i < piece.length; i++) {
        const r = piece[i].row + 1;
        const c = piece[i].col;
        if (r > 19) {
          landed = true;
        } else if ((board[r] & (1 << c)) !== 0) {
          landed = true;
        }
      }
      if (landed) {
        for (let i = 0; i < piece.length; i++) {
          board[piece[i].row] = board[piece[i].row] | (1 << piece[i].col);
        }
        // remove full rows
        let n = 0;
        for (let r = 19; r >= 0; r--) {
          if (board[r] === 1023) {
            board.splice(r, 1);
            n = n + 1;
          }
        }
        for (let i = 0; i < n; i++) {
          board.unshift(0);
        }
        cleared = cleared + n;
        // points
        if (n === 1) {
          score = score + 100;
        } else if (n === 2) {
          score = score + 250;
        } else if (n === 3) {
          score = score + 450;
        } else if (n === 4) {
          score = score + 700;
        }
        const names = Object.keys(SHAPES);
        shape = names[(names.indexOf(shape) + 1) % names.length];
        piece = newPiece(shape);
        for (let i = 0; i < piece.length; i++) {
          if ((board[piece[i].row] & (1 << piece[i].col)) !== 0) {
            over = true;
          }
        }
      }
    }
  }
  return { board: board, shape: shape, piece: piece, held: held, canHold: canHold, cleared: cleared, score: score, over: over };
}

function replay(keys) {
  let s = newPlay();
  for (const key of keys) {
    s = update(s, key);
  }
  return s;
}
```

Then let Kit measure it, in `kit`:

```
.venv/Scripts/python jsdeps.py ../blockfall
```

`replay.js` is listed with `update (181 lines)`, the comment line above it included.

```predict
question: You've seen the same block four or five times while scrolling. What does it do?
choice: It asks if a piece fits in some place
choice: It draws the piece
answer: It asks if a piece fits in some place
explain: Four squares, four edges, one bit of the board. It's isFree from rules.js, written out by hand each time. You didn't have to understand the function for that. Repetition is something you can see, and that's why refactoring often begins with it.
```

Commit it as it is: `git add replay.js`, then `git commit -m "Replay a game from its keys"`.

```check
run "cd blockfall; git log --format=%s -8 -- replay.js" stdout="Replay a game from its keys" -- Commit Sam's file before you change anything.
```

## One thing at a time {#one-thing-at-a-time}

**Refactoring** means changing how the code is built, while what it does stays the same. No repair, no new feature. That sounds strict, and it's what makes it safe: if anything is different afterwards, it's a mistake. You needn't think about whether you meant it.

And how large may a step be? Say that you get 98 of 100 changed lines right:

```trace python One mistake in fifty lines
right = 0.98

for lines in (5, 20, 60, 180):
    all_right = right ** lines
    print(lines, "lines: all right", round(100 * all_right), "times in 100, else search", lines)
> How many steps of 5 lines do 180 lines make? How many of those steps go wrong?
```

If you rewrite all 180 at once, something will be wrong, and you have 180 lines to search. With steps of five lines, about every tenth step goes wrong. You notice at once, and the fault is in the five lines that you've just typed. There aren't fewer mistakes. They're just cheap.

```predict
question: You've changed eight lines, the test fails, and after two minutes you don't see why. What now?
choice: Look on until you find it
choice: Go back to the last commit, and take a smaller step
answer: Go back to the last commit, and take a smaller step
explain: You lose eight lines that you now know how to write. That's worth far less than the half hour you may spend searching. It only works if there is a last commit, so commit after every step that's green.
```

## A net first {#a-net-first}

"It stays the same" is a claim, so what would you see if it weren't so? You need something to compare with. The best expert on what Sam's function does is Sam's function.

Save a copy of `replay.js` under the name `replay-before.js`. In the copy, change one word: `function update(` becomes `function updateBefore(`. The copy won't be touched any more, and will be deleted at the end.

A page loads both. Create `replay.html`:

```html file=blockfall/replay.html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Replay: is it still the same?</title>
</head>
<body>
  <h1>Replay: is it still the same?</h1>
  <pre id="results"></pre>
  <script src="rules.js"></script>
  <script src="play.js"></script>
  <script src="replay-before.js"></script>
  <script src="replay.js"></script>
  <script src="replay-tests.js"></script>
</body>
</html>
```

```predict
question: Both files define newPlay and replay. Which ones does the page use?
choice: Those of the file that's loaded last
choice: None, the page stops with an error
answer: Those of the file that's loaded last
explain: A later function with the same name takes the place of the earlier one, without a word. Here that suits us, since they're equal. Only update had to get another name, because the two have to be there together.
```

```check
contains blockfall/replay-before.js "function updateBefore(" -- Copy replay.js, and rename update in the copy.
contains blockfall/replay.js "function update(" -- replay.js itself stays as it is.
contains blockfall/replay.html "replay-before.js" -- replay.html should load both versions.
```

## Two hundred games {#two-hundred-games}

What do you let the two of them play? You could write down ten games by hand. But you'd think of the cases that you'd think of. So let numbers choose the keys. Create `replay-tests.js`:

```js file=blockfall/replay-tests.js
// Is update still what it was? Many plays with keys that look random and are
// the same ones every time, so that a difference can be found again.
const USED = ["ArrowLeft", "ArrowLeft", "ArrowRight", "ArrowRight", "ArrowDown", "ArrowUp", "ArrowUp", "x", "x", "c", " ", " ", " "];

function randomPlays(count, length) {
  const plays = [];
  let number = 1;
  for (let i = 0; i < count; i++) {
    const keys = [];
    while (keys.length < length) {
      number = (number * 16807) % 2147483647;
      keys.push(USED[number % USED.length]);
    }
    plays.push(keys);
  }
  return plays;
}

// Two versions of update play the same keys from the same start. The place
// of the first key after which their states differ, or -1 if none does.
function firstDifference(before, after, start, keys) {
  return -1;
}

// Where play number i starts.
const startOf = (i) => newPlay();

const lines = [];
randomPlays(200, 100).forEach((keys, i) => {
  const place = firstDifference(updateBefore, update, startOf(i), keys);
  if (place !== -1) {
    lines.push("play " + i + " differs at key " + place + ": " + JSON.stringify(keys[place]));
  }
});
document.getElementById("results").textContent = lines.slice(0, 5).concat(lines.length + " of 200 plays differ").join("\n");
```

The keys look random, but `number` starts at 1 each time. So play 17 is the same play today and tomorrow, and a difference can be looked at again. (Space and the up arrow are in the list more often, so that games get somewhere.)

Open `replay.html`. It says `0 of 200 plays differ`. You know why that means nothing yet.

```check
page blockfall/replay.html "[randomPlays(200, 100).length, randomPlays(1, 4)[0].length, document.getElementById('results').textContent].join(', ')" "200, 4, 0 of 200 plays differ" errors=none -- The page should play 200 games, and compare nothing yet.
```

## Your turn: the first difference {#the-first-difference}

Write `firstDifference(before, after, start, keys)`. `before` and `after` are two versions of `update`. Both get a state and a key, and give back a new state. Here's a play of four keys, in which the new version forgets something about holding:

| i | Key | State after `before` | State after `after` | The same? |
|---|---|---|---|---|
| 0 | `ArrowDown` | T, one row down | T, one row down | yes |
| 1 | `c` | I at the top, T held | I at the top, nothing held | no: the answer is 1 |
| 2 | `ArrowUp` | not needed any more | | |

The two games go their own ways: the second key of `after` is played on what `after` made of the first. And if there's no difference to the end, the answer is -1.

Two objects are never `===` in JavaScript, even if all their fields are equal. The tests page compares them as text, with `JSON.stringify`, and you can do the same.

```hints
nudge: How many states do you have to remember from one key to the next?
concept: Two: the state of each version. Both begin with start. For each key, move both on by one, and compare. As soon as they differ, you know the answer and can stop.
shape: let a = start; let b = start; then a for loop with i, because you need the place. Inside: a = before(a, keys[i]), the same for b with after, and an if with JSON.stringify(a) !== JSON.stringify(b) that returns i. After the loop, return -1.
answer: In replay-tests.js:
~~~js
function firstDifference(before, after, start, keys) {
  let a = start;
  let b = start;
  for (let i = 0; i < keys.length; i++) {
    a = before(a, keys[i]);
    b = after(b, keys[i]);
    if (JSON.stringify(a) !== JSON.stringify(b)) {
      return i;
    }
  }
  return -1;
}
~~~
The slip to look for is b = after(a, keys[i]). By then a has already moved on, so the new version would play each key one step too late.
```

```check
page blockfall/replay.html "(() => { const same = (s, k) => ({ n: s.n + k }); const late = (s, k) => ({ n: s.n + k, m: s.n > 5 ? 1 : undefined }); return [firstDifference(same, same, { n: 0 }, [1, 2, 3]), firstDifference(same, late, { n: 0 }, [3, 3, 3, 3]), firstDifference(same, (s, k) => ({ n: s.n + k + 1 }), { n: 0 }, [1, 2])]; })()" [-1,2,0] errors=none -- It should give the place of the first difference, and -1 for none.
page blockfall/replay.html "(() => { let calls = 0; const f = (s) => { calls = calls + 1; return { n: calls > 2 ? calls : 0 }; }; const g = () => ({ n: 0 }); return firstDifference(f, g, { n: 0 }, ['a', 'b', 'c', 'd', 'e']); })()" 2 errors=none -- It should stop at the first difference.
page blockfall/replay.html "document.getElementById('results').textContent" "0 of 200 plays differ" errors=none -- The two versions of update are still the same, so the page should find nothing.
```

## Does it catch anything? {#does-it-catch-anything}

**Break it**, twice. In `replay.js`, in the part for `ArrowRight`, write `c > 8` for `c > 9`. Reload the page:

```
play 0 differs at key 46: "ArrowRight"
...
76 of 200 plays differ
```

It's caught. Put the 9 back. Now make another mistake, in the points: write `score + 460` for `score + 450`.

```predict
question: Three rows at once now give 460 points. What does the page say?
choice: Some plays differ
choice: 0 of 200 plays differ
answer: 0 of 200 plays differ
explain: In 200 random games it never once happens that three rows are cleared together. The line isn't wrong and isn't right for the net. It's never been run.
```

So a net has holes, and you find them by asking: **which lines has nobody run?** Rows are rarely cleared by random keys, and several at once never. Then begin the games differently. Replace `startOf` in `replay-tests.js`, with its comment:

```js
// Where play number i starts. Four of five begin above a shaft: the bottom
// rows are full but for column 4, and an I that's turned can fill it.
function startOf(i) {
  const board = new Array(ROWS).fill(0);
  for (let row = ROWS - (i % 5); row < ROWS; row++) {
    board[row] = FULL & ~(1 << 4);
  }
  return i % 5 === 0 ? newPlay() : { ...newPlay(), board: board, shape: "I", piece: newPiece("I") };
}
```

Reload: `play 103 differs at key 5: " "`, and `1 of 200 plays differ`. One in 200 is enough. Put the 450 back, and commit everything with `git add .` and `git commit -m "Compare replay with what it was, in 200 games"`.

```check
page blockfall/replay.html "(() => { const seen = new Set(); randomPlays(200, 100).forEach((keys, i) => { let s = startOf(i); for (const key of keys) { const next = updateBefore(s, key); seen.add(next.cleared - s.cleared); s = next; } }); return [1, 2, 3, 4].every((n) => seen.has(n)); })()" true errors=none -- The games should clear one, two, three and four rows at once.
page blockfall/replay.html "(() => { const ks = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'x', 'c', ' ', ' ']; let n = 77; const next = (m) => (n = (n * 16807) % 2147483647) % m; let bad = 0; for (let p = 0; p < 300; p++) { let s = newPlay(); if (p % 5) { const b = new Array(20).fill(0); for (let r = 20 - (p % 5); r < 20; r++) b[r] = 1007; s = { ...s, board: b, shape: 'I', piece: newPiece('I') }; } let t = s; for (let i = 0; i < 80; i++) { const k = ks[next(9)]; s = updateBefore(s, k); t = update(t, k); if (JSON.stringify(s) !== JSON.stringify(t)) { bad++; break; } } } return bad; })()" 0 errors=none -- Put both mistakes right again: the versions should be the same.
page blockfall/replay.html "(() => { const ks = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'x', 'c', ' ', ' ']; let n = 77; const next = (m) => (n = (n * 16807) % 2147483647) % m; let h = 7; for (let p = 0; p < 60; p++) { let s = newPlay(); if (p % 5) { const b = new Array(20).fill(0); for (let r = 20 - (p % 5); r < 20; r++) b[r] = 1007; s = { ...s, board: b, shape: 'I', piece: newPiece('I') }; } for (let i = 0; i < 80; i++) s = updateBefore(s, ks[next(9)]); for (const c of JSON.stringify(s)) h = (h * 31 + c.charCodeAt(0)) % 1000003; } return h; })()" 540956 errors=none -- replay-before.js should still do what Sam's function did.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../blockfall'); print(subprocess.run(['git', 'ls-files', 'replay-before.js', 'replay-tests.js', 'replay.html'], capture_output=True, text=True).stdout.split())\"" stdout="['replay-before.js', 'replay-tests.js', 'replay.html']" -- Commit the net before you use it.
```

## Use what's there {#use-what-is-there}

The first move costs the least thought: **replace a piece by a function that exists already.** `rules.js` has `canMove`, `moved`, `dropped` and `rotated`, all of them tested. The part for `ArrowLeft` becomes this:

```js
    if (key === "ArrowLeft") {
      if (canMove(board, piece, 0, -1)) {
        piece = moved(piece, 0, -1);
      }
    } else if (key === "ArrowRight") {
```

Reload the page. Still 0? Then the next one, and reload after each:

```js
    } else if (key === "ArrowRight") {
      if (canMove(board, piece, 0, 1)) {
        piece = moved(piece, 0, 1);
      }
    } else if (key === "ArrowDown") {
      if (canMove(board, piece, 1, 0)) {
        piece = moved(piece, 1, 0);
      }
    } else if (key === "ArrowUp") {
      piece = dropped(board, piece);
    } else if (key === "x") {
      const turned = rotated(piece);
      if (SHAPES[shape].turns && turned.every((cell) => isFree(board, cell.row, cell.col))) {
        piece = turned;
      }
    } else if (key === "c") {
```

Eighty lines are gone. You've also got rid of `shape !== "O"`, a rule that was written in two places.

```predict
question: You type (0, 1) for ArrowLeft by mistake, reload after this one change, and the page says that 200 plays differ. Where's the mistake?
choice: In the four lines you've just changed
choice: Somewhere in update, so you have to read it all
answer: In the four lines you've just changed
explain: Before them it said 0. That's what the small steps buy you. You don't need a debugger, or even to think much. You compare four lines with what they replaced.
```

Commit: `git commit -am "Replay moves pieces by the rules of the game"`.

```check
page blockfall/replay.html "(() => { const ks = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'x', 'c', ' ', ' ']; let n = 77; const next = (m) => (n = (n * 16807) % 2147483647) % m; let bad = 0; for (let p = 0; p < 300; p++) { let s = newPlay(); if (p % 5) { const b = new Array(20).fill(0); for (let r = 20 - (p % 5); r < 20; r++) b[r] = 1007; s = { ...s, board: b, shape: 'I', piece: newPiece('I') }; } let t = s; for (let i = 0; i < 80; i++) { const k = ks[next(9)]; s = updateBefore(s, k); t = update(t, k); if (JSON.stringify(s) !== JSON.stringify(t)) { bad++; break; } } } return bad; })()" 0 errors=none -- After this step, replay should still play as before.
page blockfall/replay.html "[/canMove\\(/.test(update.toString()), update.toString().split('\\n').length < 110]" [true,true] errors=none -- update should use canMove, moved, dropped and rotated, and be about 80 lines shorter.
```

## Odd cases leave first {#odd-cases-leave-first}

The part for `c` is three ifs deep. By the innermost line you have to remember all three. There's a move for that, the **guard clause**: whatever makes the work unnecessary is asked first, and leaves. Is it really the same? Two questions with yes or no have four combinations, so you can try them all:

```trace javascript The same answer four times
function nested(mayHold, fits) {
  let result = "stays";
  if (mayHold) {
    if (fits) {
      result = "swapped";
    }
  }
  return result;
}

function guarded(mayHold, fits) {
  if (!mayHold) {
    return "stays";
  }
  if (!fits) {
    return "stays";
  }
  return "swapped";
}

for (const mayHold of [true, false]) {
  for (const fits of [true, false]) {
    console.log(mayHold, fits, nested(mayHold, fits), guarded(mayHold, fits));
  }
}
> Below the guards, what do you know for certain about mayHold and fits?
```

At the same time this part gets out of `update` and gets a name: **extract function**. Seven loose variables go into it, so don't pass seven. They belong together, and they're already in one object: `s` goes in, and a new state comes out. That's called a **parameter object**.

Above `update`'s comment, add:

```js
// Do all the squares lie on free places of the board?
function fits(board, cells) {
  return cells.every((cell) => isFree(board, cell.row, cell.col));
}

// The falling shape goes into the hold slot, and the one in it comes back.
function swapHeld(s) {
  if (!s.canHold) {
    return s;
  }
  const shape = s.held ?? nextShape(s.shape);
  const piece = newPiece(shape);
  if (!fits(s.board, piece)) {
    return s;
  }
  return { ...s, held: s.shape, shape: shape, piece: piece, canHold: false };
}
```

`{ ...s, held: … }` is a copy of `s` in which the fields named after it have new values. In `update`, all that's left for `c` is this, and `x` can use `fits` as well:

```js
    } else if (key === "c") {
      return swapHeld(s);
    } else if (key === " ") {
```

Reload, and commit: `git commit -am "Swapping the held piece gets a function of its own"`.

```predict
question: swapHeld could also have been given board, shape, held and canHold, one by one. What speaks against it?
choice: Four values that always travel together are easily mixed up, and with a fifth one, every call has to change
choice: Objects are faster
answer: Four values that always travel together are easily mixed up, and with a fifth one, every call has to change
explain: That's the smell "many parameters" from the last lesson. If a group of values always appears together, it's one thing that hasn't got a name yet. Here it had one all along: a play.
```

```check
page blockfall/replay.html "(() => { const ks = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'x', 'c', ' ', ' ']; let n = 77; const next = (m) => (n = (n * 16807) % 2147483647) % m; let bad = 0; for (let p = 0; p < 300; p++) { let s = newPlay(); if (p % 5) { const b = new Array(20).fill(0); for (let r = 20 - (p % 5); r < 20; r++) b[r] = 1007; s = { ...s, board: b, shape: 'I', piece: newPiece('I') }; } let t = s; for (let i = 0; i < 80; i++) { const k = ks[next(9)]; s = updateBefore(s, k); t = update(t, k); if (JSON.stringify(s) !== JSON.stringify(t)) { bad++; break; } } } return bad; })()" 0 errors=none -- After this step, replay should still play as before.
page blockfall/replay.html "[swapHeld({ ...newPlay(), canHold: false }).held, swapHeld(newPlay()).held, fits(newBoard(), newPiece('T')), /swapHeld\\(s\\)/.test(update.toString())].join(', ')" ", T, true, true" errors=none -- swapHeld and fits should be functions of their own, and update should call swapHeld.
```

## The moves have names {#the-moves-have-names}

You've used three of them. These are the ones you'll need most often:

| Move | From | To | When |
|---|---|---|---|
| Rename | `m`, `n` | `middle`, `cleared` | as soon as you know what it is |
| Extract function | a block with a comment above it | a call with the comment as its name | the block can be named |
| Inline | a function that says no more than its body | the body | the name doesn't help |
| Move | a rule in the wrong file | the file that owns it | somebody has to look in two places |
| Parameter object | five values, always together | one | the group has a meaning |
| Guard clause | an if around everything | an if that leaves | odd cases hide the usual one |
| Table, or classes, for a chain of ifs | `if (key === …) else if …` | one entry for each case | a new case would mean a new branch |

The last one is known as "replace conditional with polymorphism". You did it with classes in 03-04-03, where each state of an issue knew its own moves. If each case is only one action, a table of functions is enough. Blockfall's `ACTIONS` is one.

None of these moves is difficult. What's difficult is doing only one of them at a time.

```predict
question: While you move the scoring, you notice that a name in newPlay could be better. What do you do?
choice: Change it right now, since you're already there
choice: Finish this step, reload, commit, and then rename
answer: Finish this step, reload, commit, and then rename
explain: If the page says "differs" now, there are two suspects. Keep a note on paper with what you've seen on the way. It's the cheapest tool there is, and it lets you go on without forgetting anything.
```

## Your turn: the rest of it {#the-rest-of-it}

Now you. When you've finished, `update` should be so short that you can read it out loud:

- What Space does gets a function of its own. `rules.js` has `isLanded`, `lock`, `clearFullRows`, `scoreFor` and `nextShape`. `lock` changes the board it's given, so give it a copy.
- The chain of ifs becomes a table, `STEPS`, with an entry for each key. Each entry is a function that gets a play and returns a play.
- `update` looks in the table. It has at most 12 lines, and no function in `replay.js` has more than 20.
- A key that isn't in the table changes nothing, and neither does any key when the play is over.
- Reload after every small step, and commit whenever it says 0.

If something in Sam's function looks wrong to you, write it down and **leave it as it is**.

```hints
nudge: Which comes first, the table or the function for Space? Try to have as little as possible that's half finished.
concept: First extract Space, as with c: guard clause, then work, then { ...s, … } with what's new. Now each branch is short, and the chain can go. An entry in STEPS is a function such as (s) => …. Left, right, down, up and x all end with the same question: does it fit there? That's worth a function.
shape: function lockAndNext(s): if (!isLanded(s.board, s.piece)) return s; copy the board with slice(), lock(copy, s.piece), clearFullRows(copy) gives { board, cleared }, then the next shape and its piece, and over is !fits(board, piece). function withPiece(s, cells): the play with its piece on other squares, if they fit. STEPS = { ArrowLeft: (s) => withPiece(s, moved(s.piece, 0, -1)), … c: swapHeld, " ": lockAndNext }.
answer: From below swapHeld to the end of update:
~~~js
// A landed piece becomes part of the board, and the next one comes in.
function lockAndNext(s) {
  if (!isLanded(s.board, s.piece)) {
    return s;
  }
  const locked = s.board.slice();
  lock(locked, s.piece);
  const { board, cleared } = clearFullRows(locked);
  const shape = nextShape(s.shape);
  const piece = newPiece(shape);
  return { ...s, board: board, shape: shape, piece: piece, cleared: s.cleared + cleared, score: s.score + scoreFor(cleared), over: !fits(board, piece) };
}

// What each key does to a play. Every function gets a play and returns one.
const STEPS = {
  ArrowLeft: (s) => withPiece(s, moved(s.piece, 0, -1)),
  ArrowRight: (s) => withPiece(s, moved(s.piece, 0, 1)),
  ArrowDown: (s) => withPiece(s, moved(s.piece, 1, 0)),
  ArrowUp: (s) => withPiece(s, dropped(s.board, s.piece)),
  x: (s) => (SHAPES[s.shape].turns ? withPiece(s, rotated(s.piece)) : s),
  c: swapHeld,
  " ": lockAndNext,
};

// What one key does. Returns the new state.
function update(s, key) {
  if (s.over || !(key in STEPS)) {
    return s;
  }
  return STEPS[key](s);
}
~~~
And above swapHeld:
~~~js
// The play with its piece on other squares, if it fits there.
function withPiece(s, cells) {
  return fits(s.board, cells) ? { ...s, piece: cells } : s;
}
~~~
Then git commit -am "Replay looks up what each key does in a table".
The slip to look for: lock(s.board, s.piece) changes the board of the state before, and that state still belongs to somebody else.
```

```check
page blockfall/replay.html "(() => { const ks = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'x', 'c', ' ', ' ']; let n = 77; const next = (m) => (n = (n * 16807) % 2147483647) % m; let bad = 0; for (let p = 0; p < 300; p++) { let s = newPlay(); if (p % 5) { const b = new Array(20).fill(0); for (let r = 20 - (p % 5); r < 20; r++) b[r] = 1007; s = { ...s, board: b, shape: 'I', piece: newPiece('I') }; } let t = s; for (let i = 0; i < 80; i++) { const k = ks[next(9)]; s = updateBefore(s, k); t = update(t, k); if (JSON.stringify(s) !== JSON.stringify(t)) { bad++; break; } } } return bad; })()" 0 errors=none -- Replay should still play exactly as Sam's function did, mistakes included.
page blockfall/replay.html "(() => { const ks = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'x', 'c', ' ', ' ']; let n = 77; const next = (m) => (n = (n * 16807) % 2147483647) % m; let h = 7; for (let p = 0; p < 60; p++) { let s = newPlay(); if (p % 5) { const b = new Array(20).fill(0); for (let r = 20 - (p % 5); r < 20; r++) b[r] = 1007; s = { ...s, board: b, shape: 'I', piece: newPiece('I') }; } for (let i = 0; i < 80; i++) s = updateBefore(s, ks[next(9)]); for (const c of JSON.stringify(s)) h = (h * 31 + c.charCodeAt(0)) % 1000003; } return h; })()" 540956 errors=none -- And replay-before.js should be as it was.
page blockfall/replay.html "[Object.keys(STEPS).sort().join('|'), update.toString().split('\\n').length <= 12].join(', ')" " |ArrowDown|ArrowLeft|ArrowRight|ArrowUp|c|x, true" errors=none -- STEPS should have the seven keys, and update at most 12 lines.
page blockfall/replay.html "Object.getOwnPropertyNames(window).filter((n) => { const f = window[n]; return typeof f === 'function' && !f.toString().includes('[native code]') && f.toString().split('\\n').length > 20 && n !== 'updateBefore' && !n.startsWith('__') && !['invariantProblems'].includes(n); })" [] errors=none -- No function should have more than 20 lines.
page blockfall/replay.html "(() => { const s = { ...newPlay(), piece: dropped(newBoard(), newPiece('T')) }; const text = JSON.stringify(s); update(s, ' '); return [JSON.stringify(s) === text, JSON.stringify(update(s, 'Enter')) === text, JSON.stringify(update(s, 'p')) === text]; })()" [true,true,true] errors=none -- The state it's given shouldn't change, and a key without an entry should do nothing.
run "cd blockfall; git status --porcelain" without="replay" -- Commit your work.
```

## The other hat {#the-other-hat}

Did you see it? Compare `lockAndNext` with `lockPiece` in `play.js`. In the game you may hold once *per piece*. After a lock, `#canHold` is true again. Sam's function forgets that. After the first hold, `c` never works again in the whole play.

In 180 lines this was invisible. In a function of ten lines, a missing one stands out. That's often the real gain from a refactoring.

Kent Beck speaks of two hats. With one of them you change the structure, and nothing may behave differently. With the other you change the behaviour, and add tests. You may change hats as often as you like. You never wear both, because then a difference on the page has two possible meanings.

So now you change hats. The old net has done its work: it holds on to Sam's behaviour, fault included. The new one asks the game itself. Replace `replay-tests.js`:

```js file=blockfall/replay-tests.js
// Does replay do what the game does? Many plays with keys that look random
// and are the same ones every time, so that a difference can be found again.
const USED = ["ArrowLeft", "ArrowLeft", "ArrowRight", "ArrowRight", "ArrowDown", "ArrowUp", "ArrowUp", "x", "x", "c", " ", " ", " "];

function randomPlays(count, length) {
  const plays = [];
  let number = 1;
  for (let i = 0; i < count; i++) {
    const keys = [];
    while (keys.length < length) {
      number = (number * 16807) % 2147483647;
      keys.push(USED[number % USED.length]);
    }
    plays.push(keys);
  }
  return plays;
}

// The place of the first key after which replay and the game itself (play.js)
// differ, or -1. When the play is over there's nothing more to compare.
function differsFromGame(keys) {
  const game = new Game();
  const press = {
    ArrowLeft: () => game.move(0, -1), ArrowRight: () => game.move(0, 1), ArrowDown: () => game.move(1, 0),
    ArrowUp: () => game.drop(), x: () => game.rotate(), c: () => game.hold(), " ": () => game.lockPiece(),
  };
  let s = newPlay();
  for (let i = 0; i < keys.length; i++) {
    s = update(s, keys[i]);
    if (s.over) {
      return -1;
    }
    press[keys[i]]();
    const mine = [s.board, s.shape, s.piece, s.held, s.cleared, s.score];
    const real = [game.board(), game.shape(), game.piece(), game.held(), game.clearedCount(), game.score()];
    if (JSON.stringify(mine) !== JSON.stringify(real)) {
      return i;
    }
  }
  return -1;
}

const lines = [];
randomPlays(200, 100).forEach((keys, i) => {
  const place = differsFromGame(keys);
  if (place !== -1) {
    lines.push("play " + i + " differs at key " + place + ": " + JSON.stringify(keys[place]));
  }
});
document.getElementById("results").textContent = lines.slice(0, 5).concat(lines.length + " of 200 plays differ from the game").join("\n");
```

Delete `replay-before.js`, and its line in `replay.html`. Reload, and the page says that nearly every play differs from the game, and at which key.

```predict
question: Why wasn't this comparison with the game the net from the beginning?
choice: Because it would have said "differs" from the start, and a mistake of yours would have been lost in it
choice: Because it's slower
answer: Because it would have said "differs" from the start, and a mistake of yours would have been lost in it
explain: A net has to be green before you begin, or you can't tell your own faults from the old ones. First "the same as yesterday", then "the same as it should be".
```

```check
page blockfall/replay.html "[typeof differsFromGame, typeof updateBefore, /[1-9]\\d* of 200 plays differ from the game|^0 of/m.test(document.getElementById('results').textContent)].join(', ')" "function, undefined, true" errors=none -- The page should compare with the game now, without replay-before.js.
```

## Your turn: may hold again {#may-hold-again}

Repair it, with the other hat on:

- After a lock, `c` works again. All 200 plays agree with the game.
- `replay.js` belongs to the rules that run without a page, so add it to the files in `done.toml`.
- Commit it as a change of its own, with a message that says what's different for the user.

```hints
nudge: The page names a play, a place and a key. What happened just before that, the last time that a piece came in?
concept: A new piece comes in at two places. In swapHeld you have to have used up your turn, so canHold becomes false. In lockAndNext a new turn begins.
shape: One more field in what lockAndNext returns, next to piece.
answer: In lockAndNext:
~~~js
  return { ...s, board: board, shape: shape, piece: piece, canHold: true, cleared: s.cleared + cleared, score: s.score + scoreFor(cleared), over: !fits(board, piece) };
~~~
In done.toml:
~~~
files = ["contracts.js", "play.js", "replay.js", "rules.js", "save.js", "states.js"]
~~~
Then:
~~~
git add -A
git commit -m "Replay lets you hold again after each lock, as the game does"
~~~
```

```check
page blockfall/replay.html "document.getElementById('results').textContent" "0 of 200 plays differ from the game" errors=none -- All plays should agree with the game.
page blockfall/replay.html "(() => { const ks = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'x', 'c', ' ', ' ']; let n = 77; const next = (m) => (n = (n * 16807) % 2147483647) % m; let bad = 0; for (let p = 0; p < 200; p++) { const g = new Game(); const d = { ArrowLeft: () => g.move(0, -1), ArrowRight: () => g.move(0, 1), ArrowDown: () => g.move(1, 0), ArrowUp: () => g.drop(), x: () => g.rotate(), c: () => g.hold(), ' ': () => g.lockPiece() }; let s = newPlay(); for (let i = 0; i < 80; i++) { const k = ks[next(9)]; s = update(s, k); if (s.over) break; d[k](); if (JSON.stringify([s.board, s.shape, s.piece, s.held, s.cleared, s.score]) !== JSON.stringify([g.board(), g.shape(), g.piece(), g.held(), g.clearedCount(), g.score()])) { bad++; break; } } } return bad; })()" 0 -- Other plays than those on your page should agree with the game too.
run "cd kit; .venv/Scripts/python done.py ../blockfall" stdout="yes  replay.js" -- done.toml should watch over replay.js as well.
page blockfall/tests.html "[testResults.failed, testResults.passed >= 41]" [0,true] errors=none -- Blockfall's own tests should pass as before.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../blockfall'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True, encoding='utf-8').stdout; print('replay-before.js' in git('ls-files'), len(git('log', '--format=%h', '--', 'replay.js').split()) >= 5, git('status', '--porcelain').strip() == '')\"" stdout="False True True" -- Commit the repair, without replay-before.js. replay.js should have at least five commits: Sam's, and yours.
```

**What these checks establish, and what they don't.** They play games of their own, with keys that you haven't seen, and compare each state with the game's. They count your commits, but not whether each was one step. And random keys only find what random keys reach. If Blockfall gets an eighth shape, or a key for turning back, nobody will tell `replay.js`. Now, though, it's one line in a table.

```predict
question: You ask an agent to "clean up" a function of 400 lines. How do you ask, so that you can trust the result without reading all 400 new lines?
explain: Ask for the net first, and for proof that it catches something: "Before you change anything, write a comparison with the present behaviour, and show me two deliberate mistakes that it finds and one place that it doesn't reach." Then: "One move per commit, with the name of the move as the message. After each one, the output of the comparison. Don't repair anything. If you see a fault, write it on a list and leave it in." Then you read twelve small commits with a known shape, and the list. A single commit called "clean up" would be a new function by a stranger.
```

## What you can do now

- **Refactoring changes the structure and nothing else.** So every difference is a mistake, and you needn't think about it.
- **A net first, and then a look for its holes:** which lines has nobody run?
- **Small steps don't prevent mistakes. They make them cheap.**
- **The moves have names,** and one commit holds one move.
- **Two hats:** first the same as yesterday, then the same as it should be.

**Next:** 03-09-01 asks when a mess is worth cleaning up at all, and what to do with structure that nobody needs.
