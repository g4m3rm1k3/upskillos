---
title: 8.2 — Graphs: Which Cells Read Which
runtime: none
experiments: A graph in code
teaches: graphs, nodes and edges, directed graphs, adjacency lists, spread syntax
uses: recursion, trees, discriminated unions, maps, tests, vitest, playground
---

### The story so far

Lesson 8.1 measured the spreadsheet's recalculation. Showing a sheet with a 100-cell chain of formulas costs 7,550 calls to `cellValue`, because every cell in the chain recalculates every cell above it, and a chain of 1,600 cells crashes with a `RangeError`, the recursion out of call stack. The work is on the `recalc` branch, with the measuring scripts in `bench/`.

### What this lesson builds

The first piece of the fix: knowing, for every formula, **which cells it reads**. Drawn as arrows, a sheet's formulas make a picture called a **graph**:

```text
 A1 = 2          B1 = A1*10        C1 = B1+A1
    ┌──────────────┐
    │              ▼
   A1 ───────▶ B1 ───────▶ C1
```

Each arrow goes from a cell to a cell that reads it: the direction the values flow. In code, the arrows come from one new function, `references`, which looks inside a formula's tree and lists the cells it names:

| formula | `references` gives |
|---|---|
| `=A1*10` | `A1` |
| `=B1+A1` | `B1`, `A1` |
| `=2+3` | nothing |

## Arrows between cells

Here's a sheet small enough to hold in your head:

| cell | holds |
|---|---|
| A1 | `2` |
| B1 | `=A1*10` |
| C1 | `=B1+A1` |

Draw an arrow from a cell to every cell that reads it: A1 → B1 (B1's formula names A1), B1 → C1, and A1 → C1. That's the picture above. When A1 changes, you can follow the arrows out of it to find every cell that has to be worked out again: B1 and C1. When C1 changes, no arrows leave it: nothing else needs work.

```predict
question: B1's formula changes. Which of the other two cells has to be worked out again?
choice: A1
choice: C1
choice: Both
answer: C1
explain: Only the arrows that leave B1 matter, and there's one, to C1. A1 is behind the arrow, not in front of it. B1 reads A1, but A1 knows nothing about B1.
```

Pictures like this are called **graphs**, and they're one of the most useful ideas in computing. The words:

- Each dot (here, each cell) is a **node**.
- Each arrow is an **edge**. Edges with a direction, like these, make a **directed graph**.
- Following edges from node to node is a **path**: A1 → B1 → C1.
- A path that comes back to where it started is a **cycle**. Put `=B1+1` in A1 and A1 → B1 → A1 is a cycle: lesson 7.6's `#CYCLE!`, seen as a picture.

The same picture describes things that have nothing to do with spreadsheets. Courses and their prerequisites. Tasks and what must be done before them. npm packages and the packages they depend on (lesson 4.2). Roads between towns. Learn to work with graphs once, and you can work with all of them, which is why the next few lessons practise each idea on a graph of courses first.

## Which way does an arrow point? {#direction}

For one fact, "B1 reads A1", there are two arrows that you could draw:

| you draw | it says | it answers quickly |
|---|---|---|
| A1 → B1 | the value flows from A1 to B1 | "A1 changed. Who's next?" |
| B1 → A1 | B1 needs A1 | "I want B1. What do I need first?" |

Neither is more right. They hold the same facts, and turning every arrow round takes you from one to the other. But if two people on a team mean different directions and don't say so, every sentence about "before" and "after" gets misunderstood. So this course decides once: **an arrow goes the way the value flows.** Before comes what is read, after comes who reads it.

A formula, though, tells you the other one. `=B1+A1` in C1 names what C1 **needs**. Nothing in A1 says that C1 reads it. That's why this lesson gets the needs out of a formula, and the next one has to turn them round.

```predict
question: You draw npm packages with the same rule, "what's needed comes first". vite needs rollup. Which arrow do you draw?
choice: vite → rollup
choice: rollup → vite
answer: rollup → vite
explain: rollup has to be there first, so it stands at the start of the arrow. Most drawings of packages on the web point the other way, "vite depends on rollup". Look for the rule before you read a drawing.
```

## A graph in code {#courses}

How do you store a graph? The usual way is a list, for each node, of the nodes its edges lead to or come from: an **adjacency list**. In JavaScript, a `Map` from each node to an array. This step opens `playground/graphs/courses.mjs`, a small university's courses, each with the courses it needs first:

```javascript file=playground/graphs/courses.mjs
export const needs = new Map([
  ["Programming 1", []],
  ["Discrete Maths", []],
  ["Programming 2", ["Programming 1"]],
  ["Databases", ["Programming 1"]],
  ["Algorithms", ["Programming 2", "Discrete Maths"]],
  ["Web Apps", ["Programming 2", "Databases"]],
  ["Compilers", ["Algorithms"]],
]);
```

- **`new Map([[key, value], …])`** makes a map from a list of pairs: the same `Map` as the `Sheet`'s (lesson 6.4), filled in one go.
- **Each value is an array of what that course needs.** That's an edge in each entry: "Algorithms needs Discrete Maths". Drawn the way the spreadsheet's arrows are drawn (from what's needed to what needs it), it's Discrete Maths → Algorithms.

Drawn out, the whole graph is:

```text
 Programming 1 ──▶ Programming 2 ──▶ Algorithms ──▶ Compilers
       │                 │               ▲
       ▼                 ▼               │
   Databases ───────▶ Web Apps     Discrete Maths
```

```predict
question: How many edges does this graph have?
answer: 7
explain: Count the names inside the inner lists: 0 + 0 + 1 + 1 + 2 + 2 + 1 = 7. Every name in a list is one arrow.
verify: node -e "import('./playground/graphs/courses.mjs').then(({ needs }) => console.log([...needs.values()].flat().length))"
```

Try it in Node's prompt, from the project folder: `const { needs } = await import("./playground/graphs/courses.mjs")`, then `needs.get("Web Apps")`, and `needs.size` (seven nodes). Count the edges by hand from the picture before the check below counts them in code.

```check
run "node -e \"import('./playground/graphs/courses.mjs').then(({ needs }) => console.log(needs.size, [...needs.values()].reduce((sum, list) => sum + list.length, 0)))\"" stdout="7 7" label="seven courses, joined by seven edges" -- Each course is one entry; each name in a course's array is one edge.
```

## Why lists, and not a big table {#size}

There's a second way to store a graph: a table with a row and a column for each node, and a 1 where there's an arrow.

```text
needs:          P1  DM  P2  DB  Al  WA  Co
Programming 2    1   .   .   .   .   .   .
Databases        1   .   .   .   .   .   .
Algorithms       .   1   1   .   .   .   .
…
```

Asking "does X need Y?" is one look into the table. So why not always? Because of its size. It has a place for every **possible** arrow, and there are nodes × nodes of those. The lists only hold the arrows that exist.

| graph | places in the table | entries in the lists |
|---|---|---|
| 7 courses, 7 arrows | 49 | 7 |
| 2,600 cells, each reading 2 | 6,760,000 | 5,200 |
| a million cells, each reading 2 | 1,000,000,000,000 | 2,000,000 |

A formula reads a few cells, however big the sheet gets. Such a graph is called **sparse**, and for a sparse graph you take lists. Roads, friends, web pages and packages are sparse too.

**A rule that holds for every graph.** Count the arrows by where they arrive, then count them by where they start:

```trace javascript Counting the same arrows twice
const needs = {
  "Programming 1": [],
  "Discrete Maths": [],
  "Programming 2": ["Programming 1"],
  "Databases": ["Programming 1"],
  "Algorithms": ["Programming 2", "Discrete Maths"],
};

const leaving = {};
let arriving = 0;
for (const course in needs) {
  arriving += needs[course].length;
  for (const need of needs[course]) {
    leaving[need] = (leaving[need] ?? 0) + 1;
  }
}

console.log("arriving:", arriving);
console.log("leaving:", Object.values(leaving).reduce((a, b) => a + b, 0));
console.log(leaving);
> Add "Web Apps": ["Programming 2", "Databases"]. Both totals grow by the same number. Why must they?
```

They're always equal, since each arrow has exactly one start and one end. It sounds like nothing. But it means that a program which looks at each node once, and at each arrow once, has work for **nodes + arrows** and no more. You'll use this to say why recalculating is quick (8.4).

## The tests {#tests}

Back to the spreadsheet. The function that finds a formula's edges is supplied with its tests: click **Create provided src/references.test.ts** and read them:

```typescript file=src/references.test.ts provided
import { describe, expect, it } from "vitest";
import { parse } from "./parser.ts";
import { references } from "./references.ts";
import { formatAddress } from "./address.ts";

function readsOf(formula: string): string[] {
  return references(parse(formula)).map(formatAddress);
}

describe("references", () => {
  it("finds no cells in a formula of numbers", () => {
    expect(readsOf("1+2*3")).toEqual([]);
  });

  it("finds a single cell", () => {
    expect(readsOf("B3")).toEqual(["B3"]);
  });

  it("finds every cell, left to right, at any depth", () => {
    expect(readsOf("A1+B2*(C3-D4)")).toEqual(["A1", "B2", "C3", "D4"]);
  });

  it("looks inside negations", () => {
    expect(readsOf("-A1*-(B1)")).toEqual(["A1", "B1"]);
  });

  it("lists a cell once for each time the formula uses it", () => {
    expect(readsOf("A1+A1")).toEqual(["A1", "A1"]);
  });
});
```

`readsOf` parses a formula and turns each address back into text, so the tests can say `"B3"` instead of `{ column: 1, row: 2 }`. **`.map(formatAddress)`** passes the function `formatAddress` itself to `map`, which calls it on each address: the same as `.map((address) => formatAddress(address))`, shorter.

### What each test protects

| test | protects | the bug it would catch |
|---|---|---|
| finds no cells in a formula of numbers | a formula without cells has no edges | numbers mistaken for cells, so `=2+3` waits for a cell that doesn't exist |
| finds a single cell | the simplest edge | a cell leaf left out, so `=B3` never recalculates when B3 changes |
| finds every cell, left to right, at any depth | the whole tree is searched | a search that stops at the top node, missing `C3` and `D4` inside the brackets: a formula that goes stale when they change |
| looks inside negations | 7.7's new kind of node | `=-A1` never updating, because the search doesn't know `negate` |
| lists a cell once for each time the formula uses it | the function reports what's there, and leaves duplicates for the graph to handle | (a decision more than a bug: whoever stores the edges must not count A1 twice) |

The third test is the one users would notice. A formula that misses an edge doesn't fail: it shows an old value, silently, until something else happens to recalculate it.

```check
file src/references.test.ts
run "npx vitest run references" exit=1 stderr="references.ts" label="the references tests fail: references.ts doesn't exist yet (red)"
```

## Leaves and negations {#leaves}

`references` walks the tree the way `evaluate` does (lesson 7.2): one case for each kind of node, and recursion where a node has children. Start with the cases that have at most one child. This step opens `src/references.ts`:

```typescript file=src/references.ts
import type { Address } from "./address.ts";
import type { Expression } from "./expression.ts";

export function references(expression: Expression): Address[] {
  switch (expression.kind) {
    case "number":
      return [];
    case "cell":
      return [expression.address];
    case "negate":
      return references(expression.operand);
  }
  return [];
}
```

**`references`' input, and what it gives back:**

| | what it is | example |
|---|---|---|
| input `expression` | a formula's tree, from `parse` | the tree for `-B3` |
| returns | the addresses of the cells it names, left to right | `[{ column: 1, row: 2 }]` |

- **`number`**: a leaf with no cell in it: an empty list.
- **`cell`**: a leaf that *is* a cell: a list of that one address.
- **`negate`**: whatever its operand reads. Recursion, with one child.
- **`return []` after the `switch`** is temporary. Without a `binary` case, the `switch` doesn't cover every kind, and TypeScript requires the function to return something on every path (lesson 7.2's exhaustiveness). The next step adds the last case and removes it.

```check
run "npx vitest run references -t \"single cell\"" stdout="1 passed" label="a single cell is found"
run "npx vitest run references -t \"numbers\"" stdout="1 passed" label="a formula of numbers reads no cells"
```

## Branches: both sides {#binary}

A `binary` node has two children, and the cells it reads are the left side's, then the right side's. This step finishes `src/references.ts`:

```typescript file=src/references.ts
import type { Address } from "./address.ts";
import type { Expression } from "./expression.ts";

export function references(expression: Expression): Address[] {
  switch (expression.kind) {
    case "number":
      return [];
    case "cell":
      return [expression.address];
    case "negate":
      return references(expression.operand);
    case "binary":
      return [...references(expression.left), ...references(expression.right)];
  }
}
```

**`[...a, ...b]`** is **spread syntax**: `...` lays an array's items out in place, so `[...[1, 2], ...[3]]` is `[1, 2, 3]`, one flat list. (Python: `[*a, *b]`, or `a + b`.) Without the dots, `[a, b]` would be a list of two lists.

Here it is on `A1+B2*C3`, whose tree is `+` with `A1` on the left and `B2*C3` on the right:

| call | returns |
|---|---|
| `references(+)` | waits for both sides |
| `references(A1)` | `[A1]` |
| `references(*)` | waits for both sides |
| `references(B2)` | `[B2]` |
| `references(C3)` | `[C3]` |
| back in `references(*)` | `[...[B2], ...[C3]]` = `[B2, C3]` |
| back in `references(+)` | `[...[A1], ...[B2, C3]]` = `[A1, B2, C3]` |

Now the `switch` covers every kind of `Expression`, and the `return []` that followed it is gone. Before you run the tests, predict:

```predict
question: What does `references` give for the formula `A1+A1`?
choice: One A1
choice: Two A1s
answer: Two A1s
explain: The tree has two `cell` leaves that both happen to be A1, and `references` reports every leaf it finds. Whether "B1 reads A1 twice" should be one edge or two is a decision for whoever builds the graph from these lists: the next lesson's graph keeps each edge once.
verify: node -e "Promise.all([import('./src/parser.ts'), import('./src/references.ts')]).then(([{ parse }, { references }]) => console.log(references(parse('A1+A1')).length === 2 ? 'Two A1s' : 'One A1'))"
```

```check
run "npx vitest run references" stdout="5 passed" label="the 5 references tests pass"
run "npx tsc" label="the project type-checks"
```

## Break it: forget the dots {#dots}

Take the dots away, and nothing complains in plain JavaScript:

```trace javascript With and without the dots
const tree = {
  kind: "binary",
  left: { kind: "cell", name: "A1" },
  right: {
    kind: "binary",
    left: { kind: "cell", name: "B2" },
    right: { kind: "cell", name: "C3" },
  },
};

function flat(e) {
  if (e.kind === "cell") return [e.name];
  return [...flat(e.left), ...flat(e.right)];
}

function nested(e) {
  if (e.kind === "cell") return [e.name];
  return [nested(e.left), nested(e.right)];
}

console.log(JSON.stringify(flat(tree)), flat(tree).length);
console.log(JSON.stringify(nested(tree)), nested(tree).length);
> Put one more level into the tree. How long is each list now?
```

The nested one gives a list of 2 things, neither of them a cell name. The tree's shape is still in there, brackets for branches. Spreading removes one level at each branch, and because every branch does it, nothing is left of the shape at the top.

Try it in `references.ts` too: remove the two `...`, and run `npx tsc`. The return type says `Address[]`, so TypeScript refuses before any test runs. Put the dots back.

**Why not search the text?** A cell name is a letter and a number, so a search through the formula's text for that pattern would find `A1` and `B2` with no tree at all. It works today. It stops working when a formula can hold a text in quotes, as in `="Room B2"`, and that comes in sprint 9. A function called `LOG10`, which real spreadsheets have, would trip it too. The parser already knows what's a cell and what isn't, and it's tested. Asking it keeps that knowledge in one place.

```predict
question: You search the text of ="Room B2" for cell names. What goes wrong on the page?
choice: The cell shows an error
choice: The cell is worked out again whenever B2 changes, for nothing
answer: The cell is worked out again whenever B2 changes, for nothing
explain: The value stays right, so no user and no ordinary test would notice. There's an arrow in the graph that doesn't exist in the sheet. And if B2 holds a formula that reads this cell, you'd get #CYCLE! where there's no circle: now it's a wrong answer.
```

## Commit

```powershell
git add playground src/references.ts src/references.test.ts
git commit -m "Find the cells each formula reads"
```

```check
git-tracked src/references.ts
git-clean
```

## Your turn: the most needed course

A university wants to know which course to schedule most often: the one the most other courses need **directly**. In `playground/graphs/most-needed.mjs`, import `needs` from `./courses.mjs`, count for each course how many courses list it as a need, and print the winner in this form:

```text
Databases is needed by 5 courses
```

(Those aren't the right name or number: work them out.) If two courses tie, either may win. Commit.

```hints
nudge: The adjacency list says what each course needs. You want the opposite count: how many times each course *appears* in those lists.
concept: Make a second map, from each course to a number. Go through every course's list of needs, and for each name in it, add one to that name's count. Then find the entry with the biggest count. Counting the edges that arrive at a node is called its **in-degree**.
shape: `const count = new Map();` then `for (const list of needs.values()) for (const need of list) count.set(need, (count.get(need) ?? 0) + 1);` then a loop over `count` keeping the biggest.
answer: ~~~javascript
import { needs } from "./courses.mjs";

const count = new Map();
for (const list of needs.values()) {
  for (const need of list) {
    count.set(need, (count.get(need) ?? 0) + 1);
  }
}

let best = "";
let most = 0;
for (const [course, n] of count) {
  if (n > most) {
    best = course;
    most = n;
  }
}
console.log(`${best} is needed by ${most} courses`);
~~~
```

```check
run "node playground/graphs/most-needed.mjs" stdout="is needed by 2 courses" label="the most needed course is needed by 2 courses" -- Count how many lists each course appears in; the biggest count is 2.
run "node playground/graphs/most-needed.mjs" stdout="Programming" label="and it's one of the two Programming courses" -- Programming 1 and Programming 2 are each needed by two courses.
git-clean -- Commit it: git add playground, then git commit.
```
