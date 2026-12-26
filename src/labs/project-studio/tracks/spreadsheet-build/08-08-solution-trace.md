---
title: 8.8 — Solution: Where Does This Number Come From?
runtime: none
experiments: Reading order
teaches: functions as parameters, generalising code
uses: tracing precedents and dependents, comparison functions, graph traversal, graphs, private fields, dom, classlist, design tokens, playground
---

### The story so far

The challenge (8.7) asked for Excel's *Trace Precedents* and *Trace Dependents*: `book.precedents(address)` and `book.dependents(address)`, in reading order, with the page shading both when a cell is selected, and a 10,000-cell chain traced in under 100 ms without running out of stack. Five supplied tests checked it, and the sprint was merged into `main` and pushed.

### What this lesson builds

Nothing new in the project: one solution, about forty lines across four files, and the reasoning behind each part. If yours passed, keep it, and compare:

| file | what changes |
|---|---|
| `graph.ts` | `downstream` and a new `upstream` share one traversal, `reachable`, which takes the direction as a function |
| `workbook.ts` | `precedents` and `dependents`, one line each, and a `readingOrder` helper |
| `grid.ts` | `trace`, called at the end of `select`, and `mark` |
| `style.css` | two colour tokens and two rules |

## One traversal, two directions {#reachable}

`downstream` follows `readersOf`; precedents need the same search following `readsOf`. Writing the loop twice would mean two copies to keep in step. Instead, the loop moves into one private method, and the direction becomes a parameter, **a function**. In `src/graph.ts`, `downstream` becomes:

```typescript
  downstream(cell: string): Set<string> {
    return this.reachable(cell, (current) => this.readersOf(current));
  }

  upstream(cell: string): Set<string> {
    return this.reachable(cell, (current) => this.readsOf(current));
  }

  private reachable(cell: string, next: (cell: string) => Set<string>): Set<string> {
    const found = new Set<string>();
    const toVisit = [cell];
    let current = toVisit.pop();
    while (current !== undefined) {
      for (const other of next(current)) {
        if (!found.has(other)) {
          found.add(other);
          toVisit.push(other);
        }
      }
      current = toVisit.pop();
    }
    return found;
  }
```

**`reachable`'s inputs, and what it gives back:**

| | what it is | example |
|---|---|---|
| input `cell` | where to start | `"B1"` |
| input `next` | a function: given a cell, the cells one edge away in the direction wanted | `(current) => this.readsOf(current)` |
| returns | every cell reachable from `cell` through `next`, at any distance | for B1 in the brief's sheet, `{"A2", "C3", "A1"}` |

- **`next: (cell: string) => Set<string>`** is the type of a function, as `valueAt` was in 7.2. Inside the loop, `next(current)` asks it which cells come next.
- **`(current) => this.readsOf(current)`** is the arrow function `upstream` passes in. It uses `this` from the class, which an arrow function keeps from where it was written.
- **`downstream` and `upstream` are now one line each**, and say only what's different about them: which edges to follow.

Passing behaviour in as a function is how you avoid copying code that differs in one step. You've used it since sprint 3: `addEventListener` takes the function to run, and `sort` takes the comparison.

## Two walks, one function {#two-walks}

Follow the function that's passed in. `reachable` doesn't know which way it's going:

```trace javascript The direction is a parameter
const reads = { A2: ["A1"], B1: ["A2", "C3"] };
const readers = { A1: ["A2"], A2: ["B1"], C3: ["B1"] };

function reachable(cell, next) {
  const found = new Set();
  const toVisit = [cell];
  while (toVisit.length > 0) {
    for (const other of next(toVisit.pop())) {
      if (!found.has(other)) {
        found.add(other);
        toVisit.push(other);
      }
    }
  }
  return [...found].join(" ");
}

console.log("upstream of B1:  ", reachable("B1", (c) => reads[c] ?? []));
console.log("downstream of A1:", reachable("A1", (c) => readers[c] ?? []));
> Pass a next that gives both lists, reads and readers together. What does it find from C3, and what would you call that?
```

```predict
question: Why pass a function, and not a word like "up" or "down" that reachable looks at?
choice: It's quicker
choice: With a word, reachable would have to know every direction there is
answer: With a word, reachable would have to know every direction there is
explain: Inside there'd be an if for each word, and a third direction would mean changing it again. With a function, the caller brings what's special, and the walk stays the same. The Your turn below uses that: the same function, on courses.
```

## Reading order {#reading-order}

A cell's name sorted as text puts `A10` before `A2`, and `A2` before `B1`. Before reading the solution, predict:

```predict
question: What does `["B1", "A2", "A10"].sort()` give, with no comparison function?
choice: ["B1", "A2", "A10"]
choice: ["A10", "A2", "B1"]
choice: ["A2", "A10", "B1"]
answer: ["A10", "A2", "B1"]
explain: Without a comparison function, `sort` compares the names as text, character by character: `A` before `B`, then `1` before `2`, so `A10` sorts before `A2`. Reading order wants B1 first (row 1), then A2, then A10.
verify: node -e "console.log(JSON.stringify(['B1', 'A2', 'A10'].sort()).replace(/,/g, ', '))"
```

In `src/workbook.ts`, the two new methods each find the cells and sort them, and the sorting is a function of its own, outside the class:

```typescript
  precedents(address: Address): string[] {
    return readingOrder(this.graph.upstream(formatAddress(address)));
  }

  dependents(address: Address): string[] {
    return readingOrder(this.graph.downstream(formatAddress(address)));
  }
```

```typescript
// Cell names sorted as people read a sheet: row by row, and left to right along each row.
function readingOrder(cells: Set<string>): string[] {
  const position = (cell: string): number => {
    const address = parseAddress(cell);
    return address === null ? 0 : address.row * 100000 + address.column;
  };
  return [...cells].sort((a, b) => position(a) - position(b));
}
```

**`readingOrder`'s input, and what it gives back:**

| | what it is | example |
|---|---|---|
| input `cells` | cell names, in any order | `{"A10", "B1", "A2"}` |
| returns | the same names, row by row, left to right | `["B1", "A2", "A10"]` |

**`position`** turns a name into one number that sorts the right way: the row times 100,000, plus the column. A sheet has at most 18,278 columns (to `ZZZ`), fewer than 100,000, so a later row always gives a bigger number than any column in an earlier one. Then the comparison is a subtraction:

| name | row | column | `position` |
|---|---|---|---|
| `B1` | 0 | 1 | 1 |
| `A2` | 1 | 0 | 100,000 |
| `A10` | 9 | 0 | 900,000 |

**Why 100,000, and what if it were smaller?** Think of the number as two digits of a very large counting system: the row in front, the column behind. It works as long as the back part never carries over into the front, exactly like `6 × 256 + 5` for two bytes. So the factor has to be **bigger than the biggest column**.

**Break it.** Take 10 as the factor, and look for two cells that trade places:

```trace javascript When the column spills into the row
const position = (row, column, factor) => row * factor + column;

for (const factor of [10, 100000]) {
  const a1ToZ1 = position(0, 25, factor);
  const a2 = position(1, 0, factor);
  console.log("factor " + factor + ":  Z1 =", a1ToZ1, "  A2 =", a2);
  console.log(a1ToZ1 < a2 ? "  Z1 before A2, right" : "  A2 before Z1, WRONG");
}
> What's the smallest factor that sorts a sheet of 26 columns correctly? Try your answer, and one less.
```

```predict
question: What's the smallest factor that's right for 26 columns?
answer: 26
explain: The columns are 0 to 25. Z1 gets 25, and A2 gets the factor itself, which must be more than 25. With 25 the two would get the same number, and the order between them would be left to chance.
verify: node -e "let f = 1; while (!(25 < f)) f++; console.log(f)"
```

Then why not take 18,278, the number of columns? It would do. 100,000 is easier to read, and you see at once that it's enough. The other end has room too: a million rows times 100,000 is 10^11, far below the 2^53 up to which whole numbers are exact.

You can also do it without a factor: `(a.row - b.row) || (a.column - b.column)`. When the rows are equal, the first part is 0, and `||` goes on to the second. It says more directly what's meant. Both are fine.

Sorting 9,999 names this way takes a few milliseconds, well inside the brief's 100 ms. The chain test's whole trace (the traversal and the sort) measured under 20 ms when this lesson was written.

## Shading on the page {#page}

In `src/grid.ts`, `select` ends with `trace(address);`, and two functions do the work:

```typescript
// Marks the cells the selected cell's value comes from, and the cells that depend on it.
function trace(address: Address): void {
  for (const cell of body.querySelectorAll("td.precedent, td.dependent")) {
    cell.classList.remove("precedent", "dependent");
  }
  for (const key of book.precedents(address)) {
    mark(key, "precedent");
  }
  for (const key of book.dependents(address)) {
    mark(key, "dependent");
  }
}

function mark(key: string, kind: string): void {
  const address = parseAddress(key);
  if (address !== null) {
    cellAt(address)?.classList.add(kind);
  }
}
```

**The two functions, their inputs, and what they give back:**

| function | inputs | returns | example |
|---|---|---|---|
| `trace` | the selected address | nothing; clears all shading, then shades the cell's precedents and dependents | `trace(A2)` shades A1 and B1 |
| `mark` | a cell's name, and a class to add | nothing; adds the class, if the cell is on the grid | `mark("B1", "dependent")` |

- **`body.querySelectorAll("td.precedent, td.dependent")`** finds every cell that was shaded for the last selection: a selector with a comma matches either kind. `classList.remove` takes both names at once.
- **`cellAt(address)?.`**: a formula can name a cell that isn't drawn (say `=A500`), and `?.` (lesson 5.2) skips it.

And in `src/style.css`, two tokens on `:root`, `--precedent-bg: #e8f0fe` (a pale blue) and `--dependent-bg: #fdf0dc` (a pale orange), with:

```css
td.precedent {
  background: var(--precedent-bg);
}

td.dependent {
  background: var(--dependent-bg);
}
```

```predict
question: A cell is in a circle, so it's a precedent and a dependent. It gets both classes. Which colour does it show?
choice: The one whose rule comes later in style.css
choice: A mix of the two
answer: The one whose rule comes later in style.css
explain: Both selectors weigh the same, so the later rule wins (lesson 2.1b). Here that's the dependent colour. If you want circles to stand out, add a third rule, td.precedent.dependent, which weighs more.
```

Both are pale, so the cells' text stays as readable as on white.

## Your turn: reachable, for anything

`reachable` in `graph.ts` works on cells. The idea works on any graph, and the playground's two traversals of 8.3 (`downstream.mjs` and your `all-needs.mjs`) are each a copy of it. In `playground/graphs/reach.mjs`, write and export `reachable(start, next)`: everything reachable from `start`, where `next` is a function giving the nodes one step away. Return an array. Then, in the same file, print everything downstream of `Programming 1` and everything `Compilers` needs, each sorted, using `reachable` with the right `next` for each. Commit.

```hints
nudge: Copy the loop from `downstream.mjs`, and replace the one line that knows about courses.
concept: The loop is the same for every graph: a to-visit list, a found set, and for each node visited, the nodes `next(node)` gives. Only `next` knows what the graph is. For the courses, `(course) => neededBy.get(course) ?? []` goes forwards, and `(course) => needs.get(course) ?? []` goes backwards.
shape: `export function reachable(start, next) { const found = new Set(); const toVisit = [start]; let current = toVisit.pop(); while (current !== undefined) { for (const other of next(current)) { … } current = toVisit.pop(); } return [...found]; }`
answer: ~~~javascript
import { needs } from "./courses.mjs";
import { neededBy } from "./needed-by.mjs";

export function reachable(start, next) {
  const found = new Set();
  const toVisit = [start];
  let current = toVisit.pop();
  while (current !== undefined) {
    for (const other of next(current)) {
      if (!found.has(other)) {
        found.add(other);
        toVisit.push(other);
      }
    }
    current = toVisit.pop();
  }
  return [...found];
}

console.log(reachable("Programming 1", (course) => neededBy.get(course) ?? []).sort());
console.log(reachable("Compilers", (course) => needs.get(course) ?? []).sort());
~~~
```

```check
run "node -e \"import('./playground/graphs/reach.mjs').then(({ reachable }) => console.log('[' + reachable(0, (n) => (n < 5 ? [n + 1, n + 2] : [])).sort().join(',') + ']'))\"" stdout="[1,2,3,4,5,6]" label="reachable works on any graph, given its next function: here, numbers" -- Take the graph only through next: call next(current) for the nodes one step on.
run "node -e \"import('./playground/graphs/reach.mjs').then(({ reachable }) => console.log('[' + reachable(0, (n) => [(n + 1) % 3]).sort().join(',') + ']'))\"" stdout="[0,1,2]" label="it finishes on a graph that's one big cycle, and finds the start node again" -- The found set stops it going round forever.
run "node playground/graphs/reach.mjs" stdout="[ 'Algorithms', 'Discrete Maths', 'Programming 1', 'Programming 2' ]" label="it prints everything Compilers needs" -- Use needs, not neededBy, to go backwards from Compilers.
git-clean -- Commit it: git add playground, then git commit.
```
