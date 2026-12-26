---
title: 8.3 — Reverse Edges and Everything Downstream
runtime: none
experiments: Turning the arrows round; Everything downstream
teaches: reversing a graph, graph traversal, depth-first search, visited sets, explicit stacks
uses: graphs, adjacency lists, maps, sets, classes, private fields, recursion, call stack, tests, vitest, playground
---

### The story so far

The spreadsheet's formulas make a **graph** (8.2): each cell is a node, and an edge goes from a cell to each cell that reads it. `references(expression)` lists the cells a formula reads, by walking its tree. In the playground, `courses.mjs` stores a graph of courses as an **adjacency list**: a `Map` from each course to the courses it needs.

### What this lesson builds

Two questions every spreadsheet edit asks, answered with a class, `DependencyGraph`, in `src/graph.ts`:

| question | method | for A1 → B1 → C1 |
|---|---|---|
| which cells does this cell read? | `readsOf("C1")` | `B1` |
| which cells read this one? | `readersOf("A1")` | `B1` |
| which cells depend on this one, directly **or through others**? | `downstream("A1")` | `B1`, `C1` |

The last one is the list of cells to recalculate after an edit. Finding it means **traversing** the graph: following edges from node to node until there's nowhere new to go. It's done with a loop, not recursion, so a chain as long as the grid can't overflow the call stack.

## Turning the arrows round {#reverse}

The course graph says, for each course, what it **needs**. The spreadsheet needs the opposite question: when A1 changes, what **reads** it? For the courses: if Programming 1 is cancelled, which courses need it directly? Answering that from `needs` means searching every course's list for "Programming 1". Asked once, that's fine; asked after every edit, for every cell, it's slow. So keep a second map, with every edge turned round. This step opens `playground/graphs/needed-by.mjs`:

```javascript file=playground/graphs/needed-by.mjs
import { needs } from "./courses.mjs";

export const neededBy = new Map();
for (const [course, list] of needs) {
  for (const need of list) {
    const others = neededBy.get(need) ?? [];
    others.push(course);
    neededBy.set(need, others);
  }
}

console.log(neededBy.get("Programming 1"));
```

Here's the loop on the first three courses. Each edge "*course* needs *need*" becomes an entry the other way round, "*need* is needed by *course*":

| course | its needs | `neededBy` afterwards |
|---|---|---|
| Programming 1 | none | (empty) |
| Discrete Maths | none | (empty) |
| Programming 2 | Programming 1 | Programming 1 → [Programming 2] |
| Databases | Programming 1 | Programming 1 → [Programming 2, Databases] |

- **`for (const [course, list] of needs)`** goes through a map's entries, each a `[key, value]` pair, unpacked by destructuring (lesson 6.3).
- **`neededBy.get(need) ?? []`** gives the list so far, or a new empty one the first time a course is seen. The array is changed in place by `push`, then stored.

Run it with `node playground/graphs/needed-by.mjs`. Every edge is still there exactly once; it's just filed under the other end. This is called **reversing** the graph, and the spreadsheet will keep both directions at once: what each cell reads, and what reads it.

```check
run "node playground/graphs/needed-by.mjs" stdout="[ 'Programming 2', 'Databases' ]" label="Programming 1 is needed by Programming 2 and Databases" -- For every course, add it to the neededBy list of each course it needs.
```

## What reversing costs, and what it saves {#reverse-cost}

Look at the two loops in `needed-by.mjs`. The outer one goes through the courses, the inner one through one course's needs. Two loops inside each other look like "courses × courses". They aren't: the inner loop runs once per **arrow**. Seven courses, seven arrows, seven turns.

| | asked once | asked after each of 1,000 edits, in a sheet of 2,600 cells with 5,200 arrows |
|---|---|---|
| search every list | 5,200 arrows | 5,200,000 |
| reverse once, then look up | 5,200 to build, then 1 lookup | 5,200 + 1,000 |

You pay once for building, and then each question is cheap. That's the trade behind every index: the one at the back of a book, the one in a database (module 9), and this one.

```predict
question: needs has 7 arrows. How many names are in all the lists of neededBy together?
answer: 7
explain: Every arrow is filed exactly once in each map. If the two totals ever differ, one of the maps is wrong. That's a cheap test for any code that keeps something twice.
verify: node --input-type=module -e "import { neededBy } from './playground/graphs/needed-by.mjs'; console.log([...neededBy.values()].flat().length)"
```

## Everything downstream {#downstream}

If Programming 1 is cancelled, Programming 2 and Databases can't run, and nor can anything that needs **them**, and so on. That whole set is everything **downstream** of Programming 1. Before any code, predict:

```predict
question: If Programming 1 is cancelled, how many of the other six courses can't run?
choice: 2
choice: 4
choice: 5
answer: 5
explain: Programming 2 and Databases need it directly. Algorithms and Web Apps need Programming 2, and Compilers needs Algorithms. Only Discrete Maths, which needs nothing, survives. Following edges outward until there's nowhere new to go finds all five.
verify: node playground/graphs/downstream.mjs | Select-String -Quiet 'Compilers' | ForEach-Object { if ($_) { '5' } }
```

The method: keep a list of courses **to visit**, starting with Programming 1, and a set of courses **found**. Take a course off the list; every course that needs it and hasn't been found yet is found, and goes on the list to visit in turn. When the list is empty, everything downstream has been found. This step opens `playground/graphs/downstream.mjs`:

```javascript file=playground/graphs/downstream.mjs
import { neededBy } from "./needed-by.mjs";

const found = new Set();
const toVisit = ["Programming 1"];
let current = toVisit.pop();
while (current !== undefined) {
  for (const next of neededBy.get(current) ?? []) {
    if (!found.has(next)) {
      found.add(next);
      toVisit.push(next);
    }
  }
  current = toVisit.pop();
}
console.log([...found]);
```

**`toVisit.pop()`** takes the last item off the array and returns it, or `undefined` when the array is empty: that's what ends the loop. Here's every pass:

| pass | `current` | found new | `toVisit` afterwards |
|---|---|---|---|
| 1 | Programming 1 | Programming 2, Databases | Programming 2, Databases |
| 2 | Databases | Web Apps | Programming 2, Web Apps |
| 3 | Web Apps | (none) | Programming 2 |
| 4 | Programming 2 | Algorithms (Web Apps is already found) | Algorithms |
| 5 | Algorithms | Compilers | Compilers |
| 6 | Compilers | (none) | (empty) |

Then `pop` gives `undefined`, and the loop ends with five courses found.

- **The `found` set** is what makes it finish. Web Apps is reached twice, from Databases and from Programming 2, and is visited only once. Without the check, a cycle would send the loop round forever: 7.6's "cells in progress" set, doing the same job.
- **Taking from the end** of the list, as `pop` does, goes deep first: from Databases straight on to Web Apps before coming back for Programming 2. This is **depth-first search**. Taking from the front instead (`shift`) would visit everything one edge away, then two, and so on: **breadth-first search**. For finding *everything* downstream, either works.
- **No recursion.** The list `toVisit` does the job the call stack did in `cellValue`. A list can hold millions of items; the call stack ran out at about 1,600 cells (8.1).

```check
run "node playground/graphs/downstream.mjs" stdout="Compilers" label="everything downstream of Programming 1 is found, Compilers included"
run "node -e \"import('./playground/graphs/downstream.mjs')\"" stdout="'Programming 2'" label="and nothing is missed, Programming 2 included" -- Push every newly found course onto toVisit, so its own dependants are visited too.
```

## Walk it yourself {#walk}

Here's a small sheet. B1 and A2 read A1, B2 reads both of them, and so on. Click **Next** and say before each click which cell will be visited, and what's new:

```figure
name: sheet/Reach
caption: The to-visit list and the found set, one visit at a time. Then take from the front instead of the end, and compare the order.
props: {"at": {"A1": [0, 0.5], "B1": [1, 0], "A2": [1, 1], "C1": [2, 0], "B2": [2, 1], "C2": [3, 0.5], "D4": [0, 1.7], "D5": [1, 1.7]}, "reads": {"B1": ["A1"], "A2": ["A1"], "C1": ["B1"], "B2": ["B1", "A2"], "C2": ["C1", "B2"], "D5": ["D4"]}, "start": "A1"}
```

Three things to try:

1. Start at A1 and take from **the end**, then from **the front**. The found cells are the same, only their order differs. The end goes deep first. The front goes ring by ring: first everything one arrow away, then two.
2. Follow the arrows **backwards** from C2. That answers "what does C2 need?".
3. Start at D4. Only D5 is found. The rest of the sheet could be a million cells big, and this walk would never look at them.

```predict
question: Which question needs the walk that takes from the front?
choice: Which cells are affected by A1?
choice: Which cell is the fewest arrows away from A1?
answer: Which cell is the fewest arrows away from A1?
explain: Ring by ring, the first time you meet a cell is by the shortest way. Going deep, you may arrive by a long detour first. For "which cells at all", the order doesn't matter.
```

One detail about cost: `pop` takes the last item and leaves the rest alone. `shift` takes the first, and then every other item has to move up one place. So for a walk where the order doesn't matter, the end is the cheaper choice.

## The found set does more than stop a circle {#diamonds}

Suppose somebody says: "Our sheets have no circles, so we can drop the found set." Look at this pattern first. It's in nearly every real sheet: two cells read one, and a third reads both.

```text
        ┌──▶ B1 ──┐
   A1 ──┤         ├──▶ A2 ── (and again, and again)
        └──▶ C1 ──┘
```

There are two ways from A1 to A2. Without a found set, A2 is visited twice, **and so is everything after it**. The next such pattern doubles it again:

```trace javascript Three diamonds in a row
const readers = {};
for (let i = 1; i <= 3; i++) {
  readers["A" + i] = ["B" + i, "C" + i];
  readers["B" + i] = ["A" + (i + 1)];
  readers["C" + i] = ["A" + (i + 1)];
}

function visits(remember) {
  const found = new Set();
  const toVisit = ["A1"];
  let count = 0;
  while (toVisit.length > 0) {
    const cell = toVisit.pop();
    count++;
    for (const next of readers[cell] ?? []) {
      if (remember && found.has(next)) continue;
      found.add(next);
      toVisit.push(next);
    }
  }
  return count;
}

console.log("with the set:", visits(true));
console.log("without it:", visits(false));
> Make it 2 diamonds, then 1. Write down both numbers each time. What do they grow by?
```

With the set, each diamond adds 3 visits. Without it, the number about doubles with each diamond: 5, 13, 29. It's `fib` again (8.1), the same work done over and over because nobody remembers it's done.

```predict
question: 20 diamonds in a row are 61 cells. How many visits does the walk without a found set make?
choice: About 400
choice: About 40,000
choice: About 4 million
answer: About 4 million
explain: Each diamond doubles the number of ways, and 2 to the power 20 is about a million. A1 to A21 are then visited 1, 2, 4, 8, … times, and the B and C cells in between as often. A sheet of 61 cells would freeze the page.
verify: node -e "let visits = 1; for (let k = 1; k <= 20; k++) visits += 3 * 2 ** (k - 1) + 2 ** (k - 1); console.log(visits > 3000000 && visits < 5000000 ? 'About 4 million' : visits)"
```

**So why does the walk always end?** A cell goes onto the to-visit list only at the moment it's found, and it can be found only once. Each turn of the loop takes one off. So there are at most as many turns as cells (and one for the start), circle or no circle. And each arrow is looked at once, when the cell at its start is visited. Cells + arrows, and never more.

## The tests {#tests}

Now the same two ideas for cells. The tests for the whole `DependencyGraph` are supplied, including two for the next lesson: click **Create provided src/graph.test.ts** and read them:

```typescript file=src/graph.test.ts provided
import { describe, expect, it } from "vitest";
import { DependencyGraph } from "./graph.ts";

// B1 reads A1, C1 reads B1: the chain A1 → B1 → C1.
function chain(): DependencyGraph {
  const graph = new DependencyGraph();
  graph.setReads("B1", ["A1"]);
  graph.setReads("C1", ["B1"]);
  return graph;
}

describe("DependencyGraph", () => {
  it("records what each cell reads, and the reverse: who reads it", () => {
    const graph = chain();
    expect([...graph.readsOf("C1")]).toEqual(["B1"]);
    expect([...graph.readersOf("A1")]).toEqual(["B1"]);
    expect([...graph.readersOf("C1")]).toEqual([]);
  });

  it("forgets the old edges when a formula changes", () => {
    const graph = chain();
    graph.setReads("C1", ["A1"]);
    expect([...graph.readersOf("B1")]).toEqual([]);
    expect([...graph.readersOf("A1")].sort()).toEqual(["B1", "C1"]);
  });

  it("finds everything downstream of a cell, and nothing else", () => {
    const graph = chain();
    graph.setReads("D9", ["Z1"]);
    expect([...graph.downstream("A1")].sort()).toEqual(["B1", "C1"]);
    expect([...graph.downstream("C1")]).toEqual([]);
  });

  it("orders cells so each comes after everything it reads", () => {
    const graph = chain();
    graph.setReads("D1", ["A1", "C1"]);
    const { ordered, cyclic } = graph.order(new Set(["D1", "C1", "B1", "A1"]));
    expect(ordered).toEqual(["A1", "B1", "C1", "D1"]);
    expect(cyclic).toEqual([]);
  });

  it("leaves cells in a cycle, and cells downstream of it, out of the order", () => {
    const graph = new DependencyGraph();
    graph.setReads("A1", ["B1"]);
    graph.setReads("B1", ["A1"]);
    graph.setReads("C1", ["B1"]);
    graph.setReads("D1", []);
    const { ordered, cyclic } = graph.order(new Set(["A1", "B1", "C1", "D1"]));
    expect(ordered).toEqual(["D1"]);
    expect(cyclic.sort()).toEqual(["A1", "B1", "C1"]);
  });
});
```

The graph names cells by text, `"A1"`, not by `Address` objects: a `Set` or a `Map` compares objects by identity (lesson 6.4's experiment), and two `{ column: 0, row: 0 }` objects are different keys. `[...set]` spreads a set into an array, so `toEqual` can compare it. `.sort()` is there where the order doesn't matter.

### What each test protects

| test | protects | the bug it would catch |
|---|---|---|
| records what each cell reads, and the reverse | both directions, kept from one call | a graph that only knows one direction, so finding what reads A1 means searching every cell |
| forgets the old edges when a formula changes | editing a formula moves its edges | C1 changed from `=B1` to `=A1`, but B1 still listed as read by C1: C1 recalculated after every change to B1, forever |
| finds everything downstream of a cell, and nothing else | the traversal, and only it | a cell unrelated to the edit (D9) recalculated anyway, or C1 missed because it's two steps away |
| orders cells… | lesson 8.4 | |
| leaves cells in a cycle… out of the order | lesson 8.4 | |

The second test is the subtle one. A stale edge doesn't show up as a wrong number; it shows up as wasted work, and as the wrong cells being recalculated, which is how real spreadsheets have gone slow.

```check
file src/graph.test.ts
run "npx vitest run graph" exit=1 stderr="graph.ts" label="the graph tests fail: graph.ts doesn't exist yet (red)"
```

## What a cell reads {#reads}

Start with one direction: what each cell reads. This step opens `src/graph.ts`:

```typescript file=src/graph.ts
export class DependencyGraph {
  private reads = new Map<string, Set<string>>();

  setReads(cell: string, cells: string[]): void {
    this.reads.set(cell, new Set(cells));
  }

  readsOf(cell: string): Set<string> {
    return this.reads.get(cell) ?? new Set();
  }
}
```

**The methods so far, their inputs, and what they give back:**

| method | inputs | returns | example, for the chain |
|---|---|---|---|
| `setReads` | a cell, and the cells its formula reads | nothing; stores them | `setReads("C1", ["B1"])` |
| `readsOf` | a cell | the set of cells it reads; empty for a cell that reads nothing | `readsOf("C1")` is `{"B1"}` |

- **`Map<string, Set<string>>`**: each cell's key leads to a **set** of the cells it reads. A set keeps each cell once, so `=A1+A1` (two A1s, from 8.2's `references`) is one edge.
- **`setReads` replaces** what was there: a formula that changes says everything it reads, afresh.

```check
run "node -e \"import('./src/graph.ts').then(({ DependencyGraph }) => { const g = new DependencyGraph(); g.setReads('B1', ['A1', 'A1']); console.log(JSON.stringify([...g.readsOf('B1')]), JSON.stringify([...g.readsOf('Z9')])); })\"" stdout="[\"A1\"] []" label="a cell read twice is one edge, and an unknown cell reads nothing" -- Store new Set(cells), and give back an empty Set for a cell that isn't stored.
```

## Who reads a cell {#readers}

Now the other direction, kept up to date by the same `setReads` call. This step changes `src/graph.ts`:

```typescript file=src/graph.ts
export class DependencyGraph {
  private reads = new Map<string, Set<string>>();
  private readers = new Map<string, Set<string>>();

  setReads(cell: string, cells: string[]): void {
    for (const old of this.reads.get(cell) ?? []) {
      this.readers.get(old)?.delete(cell);
    }
    const now = new Set(cells);
    this.reads.set(cell, now);
    for (const other of now) {
      const readers = this.readers.get(other) ?? new Set<string>();
      readers.add(cell);
      this.readers.set(other, readers);
    }
  }

  readsOf(cell: string): Set<string> {
    return this.reads.get(cell) ?? new Set();
  }

  readersOf(cell: string): Set<string> {
    return this.readers.get(cell) ?? new Set();
  }
}
```

**`readersOf`'s input, and what it gives back:**

| | what it is | example, for the chain |
|---|---|---|
| input `cell` | a cell | `"A1"` |
| returns | the set of cells whose formulas read it | `{"B1"}` |

`setReads` now does three things, in order. Here it is changing C1 from `=B1` to `=A1`, the second test:

| part | what it does | `readers` afterwards |
|---|---|---|
| before | | A1 → {B1}, B1 → {C1} |
| the first loop: forget the old edges | C1 used to read B1, so take C1 out of B1's readers | A1 → {B1}, B1 → {} |
| store what C1 reads now | `reads`: C1 → {A1} | (unchanged) |
| the second loop: add the new edges | C1 reads A1, so add C1 to A1's readers | A1 → {B1, C1}, B1 → {} |

This is the same reversing as `needed-by.mjs`, done one formula at a time, as formulas change. The two maps must always agree, and only `setReads` changes them, which is why both are `private` (lesson 6.4): no other code can update one and forget the other.

```check
run "npx vitest run graph -t \"who reads it\"" stdout="1 passed" label="what each cell reads, and who reads it, are both recorded"
run "npx vitest run graph -t \"forgets the old edges\"" stdout="1 passed" label="changing a formula moves its edges" -- Before storing the new reads, take the cell out of the readers of everything it used to read.
```

## Break it: two maps that disagree {#agree}

`reads` and `readers` say the same thing twice. For any two cells there's a rule that must hold at every moment:

> B1 is in the readers of A1 **exactly when** A1 is in what B1 reads.

A rule like this, true before and after every operation, is called an **invariant**. Here `setReads` is written as in your file, with a check of the rule. The first loop, which forgets the old arrows, can be switched off:

```trace javascript Checking the rule after each change
const reads = {};
const readers = {};

function setReads(cell, cells, forget) {
  if (forget) {
    for (const old of reads[cell] ?? []) {
      readers[old] = readers[old].filter((c) => c !== cell);
    }
  }
  reads[cell] = cells;
  for (const other of cells) {
    readers[other] = [...(readers[other] ?? []), cell];
  }
}

function check() {
  for (const cell in readers) {
    for (const reader of readers[cell]) {
      if (!reads[reader].includes(cell)) {
        return "WRONG: " + cell + " thinks " + reader + " reads it";
      }
    }
  }
  return "ok";
}

setReads("C1", ["B1"], true);
console.log(check());
setReads("C1", ["A1"], false);
console.log(check());
> Change the last false to true. Then swap the two parts of setReads, storing first and forgetting after. What does that break?
```

**Now in your own code.** Put `//` in front of the line `this.readers.get(old)?.delete(cell);` in `graph.ts`, and run `npx vitest run graph`. One test catches it: "forgets the old edges". Undo it.

Why does forgetting have to come **first**? Because the only place that knows the old arrows is `reads`, and the next line overwrites it. After that, nobody could say what there is to forget.

```predict
question: You have a value that you could store twice, to make reading it quicker. What's the price?
choice: Only memory
choice: Every change must now update both, and can forget one
answer: Every change must now update both, and can forget one
explain: Memory is the small part. The reason that both maps are private, with one method that changes them, is that then there's only one place where it can go wrong. You'll meet the same in databases, where a trigger or a transaction does this job.
```

## Everything downstream of a cell {#cells-downstream}

And the traversal, exactly the playground's, with `readersOf` for `neededBy`. This step adds to `src/graph.ts`:

```typescript file=src/graph.ts
export class DependencyGraph {
  private reads = new Map<string, Set<string>>();
  private readers = new Map<string, Set<string>>();

  setReads(cell: string, cells: string[]): void {
    for (const old of this.reads.get(cell) ?? []) {
      this.readers.get(old)?.delete(cell);
    }
    const now = new Set(cells);
    this.reads.set(cell, now);
    for (const other of now) {
      const readers = this.readers.get(other) ?? new Set<string>();
      readers.add(cell);
      this.readers.set(other, readers);
    }
  }

  readsOf(cell: string): Set<string> {
    return this.reads.get(cell) ?? new Set();
  }

  readersOf(cell: string): Set<string> {
    return this.readers.get(cell) ?? new Set();
  }

  downstream(cell: string): Set<string> {
    const found = new Set<string>();
    const toVisit = [cell];
    let current = toVisit.pop();
    while (current !== undefined) {
      for (const reader of this.readersOf(current)) {
        if (!found.has(reader)) {
          found.add(reader);
          toVisit.push(reader);
        }
      }
      current = toVisit.pop();
    }
    return found;
  }
}
```

**`downstream`'s input, and what it gives back:**

| | what it is | example |
|---|---|---|
| input `cell` | the cell that changed | `"A1"` |
| returns | every cell that reads it, directly or through other cells; not the cell itself, unless it's in a cycle | `{"B1", "C1"}` for the chain |

The "unless" is worth a moment. If A1 reads B1 and B1 reads A1, then starting from A1: B1 reads it, so B1 is found; A1 reads B1, so **A1** is found. A cell that turns up downstream of itself is in a cycle, which the next lesson uses.

Try it on a long chain, the case that crashed `cellValue` in 8.1. In Node's prompt: `const { DependencyGraph } = await import("./src/graph.ts")`, then build a chain of 100,000 cells with `const g = new DependencyGraph(); for (let i = 1; i < 100000; i++) g.setReads("A" + (i + 1), ["A" + i]);` and ask `g.downstream("A1").size`. It answers 99,999, at once, with no `RangeError`.

```check
run "npx vitest run graph" exit=1 stdout="3 passed" label="three of the five graph tests pass; the other two are the next lesson's"
run "node -e \"import('./src/graph.ts').then(({ DependencyGraph }) => { const g = new DependencyGraph(); for (let i = 1; i < 100000; i++) g.setReads('A' + (i + 1), ['A' + i]); console.log('[' + g.downstream('A1').size + ']'); })\"" stdout="[99999]" label="a chain of 100,000 cells is traversed without running out of stack" -- Keep a toVisit list and a found set: no recursion.
```

## Commit

```powershell
git add playground src/graph.ts src/graph.test.ts
git commit -m "A dependency graph: what each cell reads, who reads it, and everything downstream"
```

```check
git-tracked src/graph.ts
git-clean
```

## Your turn: everything a course needs

`downstream` follows edges forward. A student planning a degree asks the opposite: to take Compilers, which courses must I take first, directly **or** through others? In `playground/graphs/all-needs.mjs`, write and export `allNeeds(course)`, using `needs` from `courses.mjs`, that returns an array of every course needed, directly or through others, sorted alphabetically. Below it, print `allNeeds("Compilers")` and `allNeeds("Programming 1")`. No recursion: a to-visit list and a found set. Commit.

```hints
nudge: It's `downstream.mjs` again, with the arrows the other way.
concept: `downstream` follows `neededBy` (who needs this?). `allNeeds` follows `needs` (what does this need?), which `courses.mjs` already stores, so nothing needs reversing. The to-visit list and the found set work exactly as before.
shape: `export function allNeeds(course) { const found = new Set(); const toVisit = [course]; let current = toVisit.pop(); while (current !== undefined) { for (const need of needs.get(current) ?? []) { … } current = toVisit.pop(); } return [...found].sort(); }`
answer: ~~~javascript
import { needs } from "./courses.mjs";

export function allNeeds(course) {
  const found = new Set();
  const toVisit = [course];
  let current = toVisit.pop();
  while (current !== undefined) {
    for (const need of needs.get(current) ?? []) {
      if (!found.has(need)) {
        found.add(need);
        toVisit.push(need);
      }
    }
    current = toVisit.pop();
  }
  return [...found].sort();
}

console.log(allNeeds("Compilers"));
console.log(allNeeds("Programming 1"));
~~~
```

```check
run "node -e \"import('./playground/graphs/all-needs.mjs').then(({ allNeeds }) => console.log(JSON.stringify([allNeeds('Compilers'), allNeeds('Web Apps'), allNeeds('Programming 1')])))\"" stdout="[[\"Algorithms\",\"Discrete Maths\",\"Programming 1\",\"Programming 2\"],[\"Databases\",\"Programming 1\",\"Programming 2\"],[]]" label="allNeeds finds every course needed, directly or not, sorted" -- Follow needs, not neededBy, and sort the result.
git-clean -- Commit it: git add playground, then git commit.
```
