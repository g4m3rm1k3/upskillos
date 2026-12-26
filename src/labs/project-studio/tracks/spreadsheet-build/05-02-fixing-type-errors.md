---
title: 5.2 — Fixing the Type Errors
runtime: none
experiments: A missing element: the find helper
teaches: type annotations, any, null checks, type arguments, generics, union types, narrowing, optional chaining, throw
uses: typescript, tsconfig
---

### The story so far

The project is TypeScript now (5.1): `grid.ts` and `columns.ts`, a strict `tsconfig.json`, and `npx tsc`, which reads the code without running it. Its first report: 24 errors, in code that works in the browser, because Vite strips the types without checking them.

### What this lesson builds

Zero errors, by answering each kind of question TypeScript asked:

| TypeScript asked | the answer, in the step |
|---|---|
| what does `columnName` take and give? | type annotations: *Say what columnName takes and gives* |
| what if `querySelector` finds nothing? | a `find` helper that fails loudly: *A missing element* |
| a number where text belongs? | `String(r + 1)`: *Text, not a number* |
| what will `selected` hold? | a union type, `HTMLTableCellElement \| null`: *A value that might be missing* |
| what if a row doesn't exist? | `?.` and a check in `select`: *Off the edge of the grid* |

The last one fixes a real bug: Enter on row 100 used to crash.

Twenty-four errors, in a handful of kinds. Each kind is a question TypeScript is asking about your code, and answering it makes the code clearer and safer.

## Say what columnName takes and gives

```typescript file=columns.ts
export function columnName(index: number): string {
  let name = "";
  while (index >= 0) {
    name = String.fromCharCode(65 + (index % 26)) + name;
    index = Math.floor(index / 26) - 1;
  }
  return name;
}
```

**`index: number`** is a **type annotation**: the parameter `index` must be a number. **`): string`** after the brackets says the function returns a string. (Python has the same idea, written almost the same way: `def column_name(index: int) -> str:`. Python itself ignores those hints; TypeScript enforces them.)

The error was *Parameter 'index' implicitly has an 'any' type*. **`any`** is TypeScript's "could be anything; don't check it". With no annotation, TypeScript couldn't work out a parameter's type, and `strict` refuses to quietly use `any`.

Now anyone calling `columnName` with the wrong kind of value finds out at once. `columnName(String(c))`, passing the text `"3"` instead of the number `3`, would give:

```text
grid.ts:21:31 - error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.
```

In JavaScript that call would have run and quietly returned a wrong answer.

```check
contains columns.ts "index: number" -- Annotate the parameter: (index: number)
contains columns.ts "): string" -- Annotate the return type: ): string
```

## A missing element: the find helper

Seven of the errors say *'table' is possibly 'null'*, or something like it. `document.querySelector("#grid")` gives the element, or **`null`** if no element matches, for example if the `id` were misspelled. JavaScript would carry on until `table.appendChild` failed with *Cannot read properties of null*. TypeScript makes you decide what should happen instead.

The answer here is a small function, `find`, used for all three lookups:

```typescript file=grid.ts
import { columnName } from "./columns.ts";

const columns = 26;
const rows = 100;

function find<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (element === null) {
    throw new Error("The page has no element matching " + selector);
  }
  return element;
}

const table = find<HTMLTableElement>("#grid");

const head = document.createElement("thead");
const headerRow = document.createElement("tr");
headerRow.appendChild(document.createElement("th"));
for (let c = 0; c < columns; c++) {
  const th = document.createElement("th");
  th.textContent = columnName(c);
  headerRow.appendChild(th);
}
head.appendChild(headerRow);
table.appendChild(head);

const body = document.createElement("tbody");
for (let r = 0; r < rows; r++) {
  const tr = document.createElement("tr");
  const rowHeader = document.createElement("th");
  rowHeader.textContent = r + 1;
  tr.appendChild(rowHeader);
  for (let c = 0; c < columns; c++) {
    const td = document.createElement("td");
    td.addEventListener("click", () => select(c, r));
    tr.appendChild(td);
  }
  body.appendChild(tr);
}
table.appendChild(body);

const nameBox = find<HTMLDivElement>("#name-box");
const formulaBar = find<HTMLInputElement>("#formula-bar");

let selected = null;
let selectedColumn = 0;
let selectedRow = 0;

function cellAt(column, row) {
  return body.rows[row].cells[column + 1];
}

function select(column, row) {
  if (selected !== null) {
    selected.classList.remove("selected");
  }
  selected = cellAt(column, row);
  selectedColumn = column;
  selectedRow = row;
  selected.classList.add("selected");
  nameBox.textContent = columnName(column) + (row + 1);
  formulaBar.value = selected.textContent;
  formulaBar.focus();
}

formulaBar.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    selected.textContent = formulaBar.value;
    if (selectedRow + 1 < rows) {
      select(selectedColumn, selectedRow + 1);
    }
  }
});

select(0, 0);
```

**`find`'s input, and what it gives back:**

| | what it is | example |
|---|---|---|
| type argument `T` | which kind of element the caller expects | `HTMLTableElement` |
| input `selector` | a CSS selector, as in `querySelector` | `"#grid"` |
| returns | the element, typed as a `T`; never `null` | the `<table>` |
| or throws | an `Error` naming the selector, if nothing matches | *The page has no element matching #grid* |

- **`throw new Error(...)`** is JavaScript's `raise`: it stops the program with an error, and the message says exactly what's missing. After that `if`, the function can only reach `return element` with a real element, so its result is never `null`, and every use of `table`, `nameBox` and `formulaBar` is safe.
- **`find<HTMLTableElement>("#grid")`**: the part in `< >` is a **type argument**. `querySelector` can't know what kind of element `#grid` will be, so you tell it. That's what fixes *Property 'value' does not exist on type 'Element'*: an `Element` could be anything, but an `HTMLInputElement` has a `value`.
- **`<T extends Element>`** in the definition makes `find` work for any kind of element: `T` stands for whichever kind the caller names. (Python's type hints have the same idea: `list[str]`.)

Run `npx tsc` again. Before you do, predict:

```predict
question: The find helper fixes the "possibly null" errors. Does the error *Property 'key' does not exist on type 'Event'* go away too?
choice: Yes
choice: No, it needs a fix of its own
answer: Yes
explain: Now that TypeScript knows `formulaBar` is an input, it knows that a `"keydown"` listener on it receives a keyboard event, and keyboard events have a `key`. One precise type fixed an error several lines away.
verify: if (-not (npx tsc --pretty false | Select-String "Property 'key'")) { 'Yes' } else { 'No' }; exit 0
```

## What the type argument promises {#a-promise}

Run `npx tsc` and count. There were 24 errors, then 23 after `columnName`, and now there are 12. One helper took away eleven: seven that said "possibly null", and four about `value`, `focus` and `key`.

But look closely at what you did for the last four. You **told** TypeScript that `#formula-bar` is an input. Did it check that?

```predict
question: You write find<HTMLInputElement>("#grid"), but #grid is a table. What does npx tsc say?
choice: An error: #grid isn't an input
choice: Nothing
answer: Nothing
explain: The compiler reads your .ts files. It never opens index.html, so it has no way to know what #grid is. It takes your word for it, and .value would be undefined when the page runs.
```

So a type argument like this one is a **promise that you make**, not something that was checked. The `null` check in `find` is different: it's a real `if`, and it runs. If you want to be sure of the kind as well, you have to test that while the program runs too.

Try to keep the two apart in every line of TypeScript that you read. A `: number`, a `<T>` or an `as` is something said to the checker. An `if` is something done by the program.

## Text, not a number {#text-not-numbers}

The next error: *Type 'number' is not assignable to type 'string'*. `textContent` holds text, and `rowHeader.textContent = r + 1` gave it a number, which the browser converted for you. TypeScript wants that conversion written down:

```typescript file=grid.ts
import { columnName } from "./columns.ts";

const columns = 26;
const rows = 100;

function find<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (element === null) {
    throw new Error("The page has no element matching " + selector);
  }
  return element;
}

const table = find<HTMLTableElement>("#grid");

const head = document.createElement("thead");
const headerRow = document.createElement("tr");
headerRow.appendChild(document.createElement("th"));
for (let c = 0; c < columns; c++) {
  const th = document.createElement("th");
  th.textContent = columnName(c);
  headerRow.appendChild(th);
}
head.appendChild(headerRow);
table.appendChild(head);

const body = document.createElement("tbody");
for (let r = 0; r < rows; r++) {
  const tr = document.createElement("tr");
  const rowHeader = document.createElement("th");
  rowHeader.textContent = String(r + 1);
  tr.appendChild(rowHeader);
  for (let c = 0; c < columns; c++) {
    const td = document.createElement("td");
    td.addEventListener("click", () => select(c, r));
    tr.appendChild(td);
  }
  body.appendChild(tr);
}
table.appendChild(body);

const nameBox = find<HTMLDivElement>("#name-box");
const formulaBar = find<HTMLInputElement>("#formula-bar");

let selected = null;
let selectedColumn = 0;
let selectedRow = 0;

function cellAt(column, row) {
  return body.rows[row].cells[column + 1];
}

function select(column, row) {
  if (selected !== null) {
    selected.classList.remove("selected");
  }
  selected = cellAt(column, row);
  selectedColumn = column;
  selectedRow = row;
  selected.classList.add("selected");
  nameBox.textContent = columnName(column) + (row + 1);
  formulaBar.value = selected.textContent;
  formulaBar.focus();
}

formulaBar.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    selected.textContent = formulaBar.value;
    if (selectedRow + 1 < rows) {
      select(selectedColumn, selectedRow + 1);
    }
  }
});

select(0, 0);
```

**`String(r + 1)`** turns the number into text, on purpose. Small, but it's exactly the kind of mix-up behind `"B" + 2 + 1` in lesson 3.4: text and numbers combining in ways nobody meant. Run `npx tsc`: one kind of error fewer.

## A value that might be missing {#maybe-null}

*Variable 'selected' implicitly has type 'any'*: TypeScript can't tell what `selected` will hold. Say so:

```typescript file=grid.ts
import { columnName } from "./columns.ts";

const columns = 26;
const rows = 100;

function find<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (element === null) {
    throw new Error("The page has no element matching " + selector);
  }
  return element;
}

const table = find<HTMLTableElement>("#grid");

const head = document.createElement("thead");
const headerRow = document.createElement("tr");
headerRow.appendChild(document.createElement("th"));
for (let c = 0; c < columns; c++) {
  const th = document.createElement("th");
  th.textContent = columnName(c);
  headerRow.appendChild(th);
}
head.appendChild(headerRow);
table.appendChild(head);

const body = document.createElement("tbody");
for (let r = 0; r < rows; r++) {
  const tr = document.createElement("tr");
  const rowHeader = document.createElement("th");
  rowHeader.textContent = String(r + 1);
  tr.appendChild(rowHeader);
  for (let c = 0; c < columns; c++) {
    const td = document.createElement("td");
    td.addEventListener("click", () => select(c, r));
    tr.appendChild(td);
  }
  body.appendChild(tr);
}
table.appendChild(body);

const nameBox = find<HTMLDivElement>("#name-box");
const formulaBar = find<HTMLInputElement>("#formula-bar");

let selected: HTMLTableCellElement | null = null;
let selectedColumn = 0;
let selectedRow = 0;

function cellAt(column, row) {
  return body.rows[row].cells[column + 1];
}

function select(column, row) {
  if (selected !== null) {
    selected.classList.remove("selected");
  }
  selected = cellAt(column, row);
  selectedColumn = column;
  selectedRow = row;
  selected.classList.add("selected");
  nameBox.textContent = columnName(column) + (row + 1);
  formulaBar.value = selected.textContent;
  formulaBar.focus();
}

formulaBar.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && selected !== null) {
    selected.textContent = formulaBar.value;
    if (selectedRow + 1 < rows) {
      select(selectedColumn, selectedRow + 1);
    }
  }
});

select(0, 0);
```

`selected` starts as `null` and later holds a cell, so its type is "a table cell **or** null". The **`|`** builds a **union type**: one of several types. TypeScript then insists that any code using `selected` first checks which one it has. That's why the Enter listener now says `&& selected !== null`: before the check, `selected` might be `null`; after it, TypeScript knows it's a cell. Checking narrows the type, and that's called **narrowing**.

## A type is a set of possibilities {#sets}

There's a simple picture behind unions and narrowing. A type is the **set** of what a value could be. `|` makes the set larger. A check makes it smaller, in the part of the code that comes after it:

```trace javascript Narrow a set of possibilities
let possible = ["cell", "null", "undefined"];

function rule(name, keep) {
  possible = possible.filter(keep);
  console.log(name + ": " + possible.join(" | "));
}

console.log("at first: " + possible.join(" | "));
rule("after if (x === undefined) return", (kind) => kind !== "undefined");
rule("after if (x === null) return", (kind) => kind !== "null");
> Do the two checks in the other order. Is the end the same?
```

When only `cell` is left, `x.classList` is allowed. Before that it isn't, because one of the possibilities has no `classList`. An operation is allowed when it works for **everything** in the set.

```predict
question: Which of these can be assigned to a variable of type cell | null?
choice: A value of type cell
choice: A value of type cell | undefined
answer: A value of type cell
explain: Everything the value could be must be allowed by the variable. cell is in the set cell | null. But undefined isn't, so the second one is refused. It's the next error in your list: Type 'HTMLTableCellElement | undefined' is not assignable to type 'HTMLTableCellElement | null'.
```

This is also why `strict` found so much. Without it, `null` and `undefined` are quietly left out of every set, as if they never happened.

## Off the edge of the grid {#off-the-edge}

The last errors say *Object is possibly 'undefined'*, and they're the bug from lesson 3.5. Predict first:

```predict
question: The grid has 100 rows, numbered 0 to 99 in the code. What is `body.rows[100]`?
choice: undefined
choice: An error
choice: The last row
answer: undefined
explain: Reading past the end gives `undefined` (lesson 3.1), and the next `.cells` on it would crash. `noUncheckedIndexedAccess` in `tsconfig.json` makes TypeScript point out every place that could happen.
verify: page index.html "document.querySelector('tbody').rows[100] === undefined ? 'undefined' : 'The last row'" server=vite
```

```typescript file=grid.ts
import { columnName } from "./columns.ts";

const columns = 26;
const rows = 100;

function find<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (element === null) {
    throw new Error("The page has no element matching " + selector);
  }
  return element;
}

const table = find<HTMLTableElement>("#grid");

const head = document.createElement("thead");
const headerRow = document.createElement("tr");
headerRow.appendChild(document.createElement("th"));
for (let c = 0; c < columns; c++) {
  const th = document.createElement("th");
  th.textContent = columnName(c);
  headerRow.appendChild(th);
}
head.appendChild(headerRow);
table.appendChild(head);

const body = document.createElement("tbody");
for (let r = 0; r < rows; r++) {
  const tr = document.createElement("tr");
  const rowHeader = document.createElement("th");
  rowHeader.textContent = String(r + 1);
  tr.appendChild(rowHeader);
  for (let c = 0; c < columns; c++) {
    const td = document.createElement("td");
    td.addEventListener("click", () => select(c, r));
    tr.appendChild(td);
  }
  body.appendChild(tr);
}
table.appendChild(body);

const nameBox = find<HTMLDivElement>("#name-box");
const formulaBar = find<HTMLInputElement>("#formula-bar");

let selected: HTMLTableCellElement | null = null;
let selectedColumn = 0;
let selectedRow = 0;

function cellAt(column: number, row: number): HTMLTableCellElement | undefined {
  return body.rows[row]?.cells[column + 1];
}

function select(column: number, row: number): void {
  const cell = cellAt(column, row);
  if (cell === undefined) {
    return;
  }
  if (selected !== null) {
    selected.classList.remove("selected");
  }
  selected = cell;
  selectedColumn = column;
  selectedRow = row;
  cell.classList.add("selected");
  nameBox.textContent = columnName(column) + (row + 1);
  formulaBar.value = cell.textContent;
  formulaBar.focus();
}

formulaBar.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && selected !== null) {
    selected.textContent = formulaBar.value;
    if (selectedRow + 1 < rows) {
      select(selectedColumn, selectedRow + 1);
    }
  }
});

select(0, 0);
```

- **`body.rows[row]?.cells[column + 1]`**: **`?.`** means "if what's on the left is `undefined` or `null`, stop and give `undefined`; otherwise carry on". So `cellAt` returns a cell, or `undefined` for a position off the grid, and its return type says exactly that: `HTMLTableCellElement | undefined`.
- **`select`** checks for `undefined` first and does nothing for a position that doesn't exist, instead of crashing. Selecting off the edge of the grid is now harmless, wherever it comes from.
- **`: void`** says `select` returns nothing.

## Follow undefined through {#follow-undefined}

Here are both functions with a small body of two rows, so that you can watch what `?.` saves:

```trace javascript Off the edge, with and without the check
const rows = [["A1", "B1"], ["A2", "B2"]];

function cellAt(column, row) {
  const cells = rows[row];
  if (cells === undefined) {
    return undefined;
  }
  return cells[column];
}

function select(column, row) {
  const cell = cellAt(column, row);
  if (cell === undefined) {
    return "nothing to select";
  }
  return "selected " + cell;
}

console.log(select(1, 1));
console.log(select(1, 2));
console.log(select(2, 0));
> Which of the two checks stops select(1, 2), and which one stops select(2, 0)?
```

The `if` in `cellAt` is what `?.` does: stop here, and the answer is `undefined`. It's needed because reading a position of `undefined` crashes. Reading a missing position of a row that exists doesn't: it gives `undefined` by itself.

## Break it: make the checker quiet {#quiet}

**Break it.** In `grid.ts`, change the line with `selected` to this, and take `&& selected !== null` out of the Enter listener:

```typescript
let selected: any = null;
```

```predict
question: What does npx tsc say now?
choice: An error: selected could be null in the listener
choice: Nothing at all
answer: Nothing at all
explain: any switched the check off for this variable, everywhere. With the real type, the same change gives an error, 'selected' is possibly 'null'. The danger is the same in both. Only one of them tells you.
```

It's tempting, because it always works: one word, and the error is gone. That's why `any` in a change is worth a question, whoever wrote it. Undo both changes before you go on.

## Zero errors

```powershell
npx tsc
```

```text
PS C:\Users\you\Documents\spreadsheet> npx tsc
PS C:\Users\you\Documents\spreadsheet>
```

No output means no errors: the same "silence means success" as `mkdir` on macOS. Check the page through Vite too: everything works as before.

```check
run "npx tsc" label="`npx tsc` finds no errors" -- Run npx tsc and fix what it reports.
page index.html "document.querySelector('#name-box').textContent" A1 server=vite errors=none label="A1 is selected when the page opens"
page index.html "(() => { document.querySelectorAll('tbody tr')[1].querySelectorAll('td')[1].click(); const bar = document.querySelector('#formula-bar'); bar.value = 'Coffee'; bar.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); return document.querySelectorAll('tbody tr')[1].querySelectorAll('td')[1].textContent + ' ' + document.querySelector('#name-box').textContent; })()" "Coffee B3" server=vite label="typing into B2 and pressing Enter still works"
page index.html "(() => { document.querySelectorAll('tbody tr')[99].querySelectorAll('td')[0].click(); const bar = document.querySelector('#formula-bar'); bar.value = 'last'; bar.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); return document.querySelector('#name-box').textContent; })()" A100 server=vite errors=none label="Enter on the last row stays on A100"
```

## Commit

```powershell
git commit -am "Fix the type errors"
```

```check
git-clean
```

## Your turn: a parser that can say "no"

Write `playground/ts/parse.ts` with a function `parseNumber(text: string): number | null`: it gives the number the text means, or `null` when the text isn't a number. Watch out for one case: **empty text** (and text that's only spaces) isn't a number, though JavaScript's `Number("")` is `0`. Try `Number("")` in the Console to see.

At the end of the file, print `JSON.stringify([parseNumber("3.5"), parseNumber("abc"), parseNumber(""), parseNumber(" 7 ")])`. Run it with `node playground/ts/parse.ts` (Node runs TypeScript files by removing their types), check it with `npx tsc --noEmit --strict --ignoreConfig playground/ts/parse.ts`, and commit.

```check
run "node playground/ts/parse.ts" stdout="[3.5,null,null,7]" label="3.5 is 3.5, abc and empty text are null, and \" 7 \" is 7" -- Number("") is 0: check for blank text first.
run "npx tsc --noEmit --strict --ignoreConfig playground/ts/parse.ts" label="it type-checks with --strict" -- Annotate the parameter and the return type.
git-clean -- Commit it: git add playground, then git commit.
```

```hints
nudge: Two kinds of "not a number" need catching: text that `Number` can't read, and text that `Number` reads as 0 though it's blank.
concept: `Number(text)` gives `NaN` for text it can't read; `Number.isNaN(x)` tests for that (`NaN === NaN` is false, so `===` can't). `text.trim()` removes spaces from both ends, so blank text trims to `""`. A union return type, `number | null`, lets the function say "no" without throwing.
shape: If the trimmed text is empty, return `null`. Otherwise convert it; if that's `NaN`, return `null`; otherwise return the number.
answer: ~~~typescript
function parseNumber(text: string): number | null {
  if (text.trim() === "") {
    return null;
  }
  const value = Number(text);
  if (Number.isNaN(value)) {
    return null;
  }
  return value;
}

console.log(JSON.stringify([parseNumber("3.5"), parseNumber("abc"), parseNumber(""), parseNumber(" 7 ")]));
~~~
```
