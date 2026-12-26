---
title: 6.8 — Solution: How Much of the Sheet Is Used?
runtime: none
experiments: Why it's fast
teaches: bounding boxes, iterating maps
uses: classes, maps, sparse storage, addresses, tests
---

### The story so far

The challenge (6.7) asked for `Sheet.used()`: the smallest rectangle holding every non-empty cell, as `{ from, to }`, or `null` for an empty sheet. Five supplied tests checked it, the last one demanding an answer in under 50 ms for two cells 18,277 columns and a million rows apart. The sheet stores only non-empty cells, as keys like `"B3"` in a map (6.4).

### What this lesson builds

Nothing new in the project: one solution, about twenty lines, and why it's fast. Its input and output:

| | what it is | example |
|---|---|---|
| input | none: it reads the sheet's own cells | cells typed in C5, B2 and E3 |
| returns | `{ from, to }`, the top-left and bottom-right corners; or `null` | `{ from: B2, to: E5 }`, as addresses |

Then your Your turn uses the same idea outside the sheet.

One solution to the challenge, and why it's fast. **If yours passed, keep it**: compare as you read. In `src/sheet.ts`, the import gains `parseAddress`, and the class gains one method:

```typescript
import { formatAddress, parseAddress, type Address } from "./address.ts";
```

```typescript
  used(): { from: Address; to: Address } | null {
    let from: Address | null = null;
    let to: Address | null = null;
    for (const key of this.cells.keys()) {
      const address = parseAddress(key);
      if (address === null) {
        continue;
      }
      if (from === null || to === null) {
        from = address;
        to = address;
      } else {
        from = { column: Math.min(from.column, address.column), row: Math.min(from.row, address.row) };
        to = { column: Math.max(to.column, address.column), row: Math.max(to.row, address.row) };
      }
    }
    if (from === null || to === null) {
      return null;
    }
    return { from, to };
  }
```

## How it works {#how}

- **`from` and `to` start as `null`**: before any cell is seen, there's no rectangle. Their type, `Address | null`, says so, and TypeScript makes every use of them check first.
- **`for (const key of this.cells.keys())`** visits each stored cell once. The keys are text, `"B3"`, so **`parseAddress`** turns each back into an `Address`. It can't fail for a key the sheet wrote itself, but its type says it might return `null`, and `continue` (skip to the next pass of the loop) deals with that honestly instead of pretending.
- **The first cell is the whole rectangle**: `from` and `to` are both that cell.
- **Every later cell stretches it**: `from` takes the smaller column and the smaller row, `to` the larger of each. `Math.min` and `Math.max` give the smaller and larger of two numbers.
- **After the loop**, an empty sheet still has `from === null`, so the answer is `null`; otherwise `{ from, to }`.

```predict
question: The first cell seen is C5 and the second is B2. What is from after both?
choice: C5
choice: B2
choice: B5
answer: B2
explain: The smaller column of C and B is B, and the smaller row of 5 and 2 is 2. Here both come from the same cell. to is still C5.
```

Here it is on a sheet with cells typed in C5, B2 and E3, in that order (a map gives its keys back in the order they were added). Columns and rows are counted from 0:

| key | its address | `from` afterwards | `to` afterwards |
|---|---|---|---|
| `"C5"` | column 2, row 4 | (2, 4): the first cell is the whole rectangle | (2, 4) |
| `"B2"` | column 1, row 1 | (min(2, 1), min(4, 1)) = (1, 1) | (max(2, 1), max(4, 1)) = (2, 4) |
| `"E3"` | column 4, row 2 | (min(1, 4), min(1, 2)) = (1, 1) | (max(2, 4), max(4, 2)) = (4, 4) |

The answer is (1, 1) to (4, 4): B2 to E5. Three passes for three cells, wherever they are.

Step through it, with the rows and columns as plain numbers:

```trace javascript Stretch the rectangle
const cells = [[2, 4], [1, 1], [4, 2]];
let from = null;
let to = null;

for (const [column, row] of cells) {
  if (from === null) {
    from = [column, row];
    to = [column, row];
  } else {
    from = [Math.min(from[0], column), Math.min(from[1], row)];
    to = [Math.max(to[0], column), Math.max(to[1], row)];
  }
  console.log(from.join(","), "to", to.join(","));
}
> Put the three cells in another order. The steps change. Does the end?
```

Why is the end right for **every** list of cells? Because one thing is true after each pass: *`from` and `to` are the smallest rectangle around the cells seen so far*. It's true after the first cell. And if it's true before a pass, then stretching just far enough for one more cell keeps it true. When all cells have been seen, it says exactly what the spec asks for. You met this kind of argument in lesson 3.7: it's an **invariant**.

```predict
question: Does the order of the cells matter for the result?
choice: Yes: the first cell decides where the rectangle starts
choice: No: the smallest of some numbers is the same in any order
answer: No: the smallest of some numbers is the same in any order
explain: That's why the order of a map does no harm here, and why the idea of taking the first and the last key does fail. The first cell is only a starting point, and any cell would do.
```

The "shrinks" test passes with no extra code: `set` deletes an emptied cell from the map (lesson 6.4), so the loop never sees it.

## Break it: start at A1 {#start-value}

**Break it.** It looks simpler to start with a rectangle at A1. No `null`, no first `if`:

```trace javascript A corner that nobody asked for
const cells = [[2, 4], [4, 2]];
let from = [0, 0];
let to = [0, 0];

for (const [column, row] of cells) {
  from = [Math.min(from[0], column), Math.min(from[1], row)];
  to = [Math.max(to[0], column), Math.max(to[1], row)];
}
console.log(from.join(","), "to", to.join(","));
> Start from with [Infinity, Infinity] and to with [-1, -1]. Why does that work, and what do you get for no cells at all?
```

A1 got into the answer, and nobody typed anything there. `Math.min` can never go above its starting value, and 0 is already the smallest.

```predict
question: How many of the five acceptance tests would fail with this version?
answer: 3
explain: The empty sheet gives A1 in place of null, the single cell gets a rectangle from A1, and so does the sheet with three cells. The other two tests have something in A1, so they can't see the mistake. A test at 0, 0 hides a wrong starting value.
verify: node -e "const u = (cs) => { let f = [0, 0], t = [0, 0]; for (const [c, r] of cs) { f = [Math.min(f[0], c), Math.min(f[1], r)]; t = [Math.max(t[0], c), Math.max(t[1], r)]; } return f + '-' + t; }; console.log([u([]) === 'null', u([[2, 4]]) === '2,4-2,4', u([[3, 1], [1, 5], [4, 2]]) === '1,1-4,5', u([[0, 0]]) === '0,0-0,0', u([[0, 0], [18277, 999999]]) === '0,0-18277,999999'].filter((ok) => !ok).length)"
```

## Why it's fast

The loop runs once **per stored cell**, not per position on the sheet. That's sparse storage (lesson 6.4) paying off. Predict how much work the other way would be:

```predict
question: A version that checked every position from A1 to the far cell (column 18,277, row 999,999 counted from 0) would check how many positions?
answer: 18278000000
explain: 18,278 columns times 1,000,000 rows: eighteen billion checks, minutes of a frozen page, to find two cells. The loop over stored cells does two passes. How long code takes as its input grows is called its **complexity**; Module 12 measures it properly.
verify: node -e "console.log(18278 * 1000000)"
```

Could it be faster still? The sheet could keep the rectangle all the time, and stretch it in `set`. Then `used()` would have nothing to do.

```predict
question: What makes that harder than it sounds?
choice: Typing into a cell outside the rectangle
choice: Emptying a cell on its edge
answer: Emptying a cell on its edge
explain: Growing is easy: compare one cell with the edge. But when the only cell in column E is emptied, where is the new edge? You have to look at all the other cells to find out. That's why the simple version, which looks at each cell once when asked, is the better choice until somebody measures that it's too slow.
```

Run the far-apart test on its own and look at its time in Vitest's report: well under a millisecond.

## Your turn: a bounding box for anything

The same idea, outside the sheet. In `playground/js/box.mjs`, export `boundingBox(points)`: given an array of points like `{ x: 3, y: 1 }`, return `{ minX, minY, maxX, maxY }`, the smallest box holding them all, or `null` for an empty array. Test it in `playground/js/box.check.mjs` (Node's test runner), including the empty array and points with negative coordinates. Commit.

```check
run "node --test playground/js/box.check.mjs" label="your tests pass"
run "node -e \"import('./playground/js/box.mjs').then((m) => console.log(JSON.stringify([m.boundingBox([]), m.boundingBox([{ x: 3, y: 1 }]), m.boundingBox([{ x: 3, y: 1 }, { x: -2, y: 5 }, { x: 0, y: -4 }])])))\"" stdout="[null,{\"minX\":3,\"minY\":1,\"maxX\":3,\"maxY\":1},{\"minX\":-2,\"minY\":-4,\"maxX\":3,\"maxY\":5}]" label="boundingBox is right for none, one and three points" -- Start from the first point, not from 0: a box starting at 0 is wrong for negative points.
run "$d = Join-Path $env:TEMP ('m' + (Get-Random)); New-Item -ItemType Directory $d | Out-Null; Copy-Item playground/js/box.check.mjs $d; Set-Content (Join-Path $d 'box.mjs') 'export function boundingBox(p) { if (p.length === 0) { return null; } let b = { minX: 0, minY: 0, maxX: 0, maxY: 0 }; for (const q of p) { b = { minX: Math.min(b.minX, q.x), minY: Math.min(b.minY, q.y), maxX: Math.max(b.maxX, q.x), maxY: Math.max(b.maxY, q.y) }; } return b; }'; node --test (Join-Path $d 'box.check.mjs')" exit=1 label="your tests catch a box that starts at 0" -- Test points that are all away from 0, or all negative.
git-clean -- Commit it: git add playground, then git commit.
```

```hints
nudge: It's `used()` with x and y instead of columns and rows.
concept: The trap is the starting value. Starting the box at 0 makes a box that always includes the point (0, 0), which is wrong for points like (3, 1). Starting from the first point, as `used()` does, is always right.
shape: Return `null` for no points; start the box at the first point; stretch it with `Math.min` and `Math.max` for each point after.
answer: ~~~javascript
export function boundingBox(points) {
  if (points.length === 0) {
    return null;
  }
  let box = { minX: points[0].x, minY: points[0].y, maxX: points[0].x, maxY: points[0].y };
  for (const p of points) {
    box = {
      minX: Math.min(box.minX, p.x),
      minY: Math.min(box.minY, p.y),
      maxX: Math.max(box.maxX, p.x),
      maxY: Math.max(box.maxY, p.y),
    };
  }
  return box;
}
~~~
```
