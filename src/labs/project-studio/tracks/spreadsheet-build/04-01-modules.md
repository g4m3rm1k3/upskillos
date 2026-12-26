---
title: 4.1 — Modules: One File Becomes Two
runtime: none
experiments: The wall
teaches: modules, export, import, module scope, cors on file urls
uses: functions, script element, relative paths
---

### The story so far

Sprint 3 made the grid a program. `grid.js` builds the grid in the DOM, keeps one cell selected, moves the selection on click, and puts text from the formula bar into the selected cell. `columnName(index)` names any column, `AA` and beyond (3.6–3.7). It all works, and it's all in one file of over 70 lines.

### What this lesson builds

`columnName` in a file of its own, `columns.js`, which `grid.js` imports:

```text
index.html  ──<script type="module" src="grid.js">──▶  grid.js
                                                        │ import { columnName } from "./columns.js"
                                                        ▼
                                                     columns.js   (export function columnName …)
```

And the wall that follows: a page that uses modules no longer works when opened as a file, which is why the rest of the sprint installs a web server.

`grid.js` does everything: it names columns, builds the table, tracks the selection and handles typing. Every feature you add makes it longer. Worse, its pieces can't be used on their own: to try `columnName` you have to load the whole page.

Python solved this for you long ago: a program is many `.py` files, and one file uses another with `import`. Each file is a **module**. JavaScript has modules too. This lesson moves `columnName` into a module of its own, and then runs straight into a wall that the rest of the sprint gets you over.

## Why one shared space goes wrong {#why-modules}

Before modules, a page with two scripts put every top-level name of both into one place that they shared. This trace does the same with an object called `page`:

```trace javascript Two scripts, one shared space
const page = {};

function loadGrid() {
  page.columns = 26;
}

function loadPriceList() {
  page.columns = "name, price";
}

loadGrid();
console.log(page.columns + 1);
loadPriceList();
console.log(page.columns + 1);
> Load the price list first and the grid after it. Which script is broken now?
```

Neither script has a mistake in it. They only chose the same name. And the one that breaks is the one that loaded first, so the error shows up far from its cause.

Any two scripts can clash like this, so what matters is how many **pairs** there are:

```predict
question: A page loads 10 scripts into one shared space. How many pairs of scripts could clash?
answer: 45
explain: Each of the 10 can clash with 9 others, which gives 90. That counts every pair twice (A with B, and B with A), so 90 / 2 = 45. With 20 scripts it's 190: twice the files, about four times the ways to break each other.
verify: node -e "console.log(10 * 9 / 2)"
```

With modules, the number to worry about is the number of `import` lines. Two files that don't import each other can't clash, and the ones that do say so at the top.

## A branch

```powershell
git switch -c modules-and-vite
```

```check
git-branch modules-and-vite -- Run git switch -c modules-and-vite
```

## columns.js

This step opens a new file, `columns.js`. **Move** your `columnName` function into it: cut it out of `grid.js` and paste it here, then put `export` in front of `function`. The one below is lesson 3.7's solution; if yours is different and passed, keep yours.

```javascript file=columns.js
export function columnName(index) {
  let name = "";
  while (index >= 0) {
    name = String.fromCharCode(65 + (index % 26)) + name;
    index = Math.floor(index / 26) - 1;
  }
  return name;
}
```

**`export`** marks what this module offers to other files. Anything not exported stays private to the module. (Python exports every top-level name; JavaScript exports only what you mark.)

```check
contains columns.js "export function columnName" -- Put export in front of function columnName.
```

## Import it in grid.js

`grid.js` starts with an `import` line now, no longer contains `columnName`, and goes back to 26 columns:

```javascript file=grid.js
import { columnName } from "./columns.js";

const columns = 26;
const rows = 100;

const table = document.querySelector("#grid");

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

const nameBox = document.querySelector("#name-box");
const formulaBar = document.querySelector("#formula-bar");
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

`import { columnName } from "./columns.js";` is Python's `from columns import column_name`, with two differences:

- The file is named by a **path**, with its `.js` ending, and **`./`** in front. `./` means "in the same folder as this file" (lesson 0.1's relative paths). A browser needs the exact file.
- The names you import go in **`{ }`**.

When the page loads, the browser follows the imports itself, file by file, before running anything:

| step | the browser | because |
|---|---|---|
| 1 | reads `index.html` and finds `<script type="module" src="grid.js">` | the page asks for it |
| 2 | fetches `grid.js` and reads its `import` lines | a module's imports come first |
| 3 | resolves `./columns.js` against `grid.js`'s own folder, and fetches it | `./` is relative to the importing file, not the page |
| 4 | runs `columns.js`, which defines `columnName` and exports it | |
| 5 | runs `grid.js`, with `columnName` now available to it | |

```check
contains grid.js "import { columnName } from \"./columns.js\";" -- Add the import line at the top of grid.js.
lacks grid.js "function columnName" -- Move columnName out of grid.js (columns.js has it now).
```

## How ./ finds a file {#resolve}

An import's address starts from the folder of **the file it's written in**. Step 3 of the table is a small calculation: take the importing file's address, drop the file's name, and then follow the parts one at a time.

```trace javascript Follow an address from a file
function resolve(from, address) {
  const place = from.split("/");
  place.pop();
  for (const part of address.split("/")) {
    if (part === "..") {
      place.pop();
    } else if (part !== ".") {
      place.push(part);
    }
  }
  return place.join("/");
}

console.log(resolve("grid.js", "./columns.js"));
console.log(resolve("src/cells/view.js", "./edit.js"));
console.log(resolve("src/cells/view.js", "../columns.js"));
> Predict resolve("src/cells/view.js", "../../index.html"), then add the line.
```

`.` means stay here, so it changes nothing. `..` means go up, so it takes one folder away. That's all there is to a relative path, on a disk or on a website.

If `./` changes nothing, why must you write it? Because a name **without** it means something else: a package that you installed. `import { … } from "vite"` asks for the package called vite, wherever it's stored. The `./` is how you say "my own file".

**Break it.** Node reads modules too, so you can try both mistakes in the terminal. First without the `./`:

```powershell
node --input-type=module -e "import { columnName } from 'columns.js'; console.log('start')"
```

Among the output: `Cannot find package 'columns.js'`. A *package*, just as the rule says. Now with the path right and the name misspelled:

```predict
question: What does this print? import { columnNam } from './columns.js'; console.log('start')
choice: start, and then an error
choice: Only an error: start is never printed
answer: Only an error: start is never printed
explain: Imports are connected before any line runs. The name columnNam isn't among the exports of columns.js, so the program is refused as a whole. A misspelled import can't lie hidden in a line that rarely runs.
```

```powershell
node --input-type=module -e "import { columnNam } from './columns.js'; console.log('start')"
```

The message says which file and which name: *The requested module './columns.js' does not provide an export named 'columnNam'*.

## Each module runs once {#once}

Later, several files will import `columns.js`. Is it loaded again for each? Here's the browser's order as a program. `needs` says what each file imports:

```trace javascript Load what a file needs, then run it
const needs = {
  "grid.js": ["columns.js", "sheet.js"],
  "sheet.js": ["columns.js"],
  "columns.js": [],
};
const seen = [];

function load(name) {
  if (seen.includes(name)) {
    return;
  }
  seen.push(name);
  for (const needed of needs[name]) {
    load(needed);
  }
  console.log("run " + name);
}

load("grid.js");
> Let columns.js need grid.js, a circle. Does load still end? And is everything that columns.js needs ready when it runs?
```

A file runs only after everything it needs has run, so the file at the bottom runs first and `grid.js` last. And `seen` makes sure that each one runs once.

```predict
question: A module holds let count = 0 and a function that adds 1 to it. Two files import that function, and each calls it once. What is count?
choice: 1, because each file has its own copy
choice: 2, because both use the same module
answer: 2, because both use the same module
explain: The module ran once, so there is one count. Every importer is connected to that one. This is useful (one sheet, used by many files) and something to know when a value changes and you didn't change it.
```

## Tell the browser it's a module

A file that uses `import` must be loaded as a module. Add `type="module"` to the script tag in `index.html`:

```html file=index.html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Spreadsheet</title>
    <link rel="stylesheet" href="style.css">
  </head>
  <body>
    <h1>Spreadsheet</h1>
    <div id="toolbar">
      <div id="name-box"></div>
      <input id="formula-bar" autocomplete="off">
    </div>
    <table id="grid"></table>
    <script type="module" src="grid.js"></script>
  </body>
</html>
```

Now open the page the way you have since sprint 2, as a file. Before you look, predict:

```predict
question: You open `index.html` as a file (`file:///...`), with the script now loaded as a module. What do you see?
choice: The grid, as before
choice: An empty page under the toolbar
answer: An empty page under the toolbar
explain: Browsers refuse to load modules from `file://` pages, for safety (the next step explains why). The script never runs, so the grid is never built. Nothing on the page says so: only the Console does.
verify: page index.html "document.querySelectorAll('tbody td').length === 0 ? 'An empty page under the toolbar' : 'The grid, as before'"
```

```check
contains index.html "<script type=\"module\" src=\"grid.js\"></script>" -- Add type="module" to the script tag.
```

## The wall

Refresh the page in your browser. The grid is **gone**: an empty page under the toolbar. Open the Console (F12):

```text
Access to script at 'file:///C:/Users/you/Documents/spreadsheet/grid.js' from origin 'null' has been blocked by CORS policy: Cross origin requests are only supported for protocol schemes: chrome, chrome-untrusted, data, http, https.
```

(The list at the end varies a little between browsers.)

Read the first part: access to the script was **blocked**. Modules come with stricter safety rules than old-style scripts, and one rule is that a page opened as a **file** (`file:///`, from your disk) may not load modules at all. Otherwise any web page you saved and opened could read other files from your disk. Modules must come from a web address: `http` or `https`, the last two items in that list.

So the page needs a **web server**: a program that hands files to the browser over HTTP. The rest of this sprint installs a professional one. (The check below serves your folder over HTTP itself, so it passes even though the page is broken when opened as a file.)

```check
page index.html "document.querySelectorAll('tbody td').length" 2600 server=static errors=none label="served over HTTP, the grid builds with the module"
page index.html "(await import('/columns.js')).columnName(26)" AA server=static label="columns.js exports a working columnName"
page index.html "typeof window.columnName" undefined server=static label="columnName is no longer a global"
```

## What an origin is {#origin}

The message says that the request came *from origin 'null'*. An **origin** is how a browser decides which pages belong together. It's three parts of an address: the scheme, the host and the port.

| address | origin |
|---|---|
| `http://localhost:5173/index.html` | `http://localhost:5173` |
| `https://example.com/a/b.html` | `https://example.com` (port 443, the usual one for `https`) |
| `file:///C:/Users/you/page.html` | `null`: there's no host |

The rule: a page may read what comes from its own origin, and nothing else unless the other side allows it. Your bank and a page full of adverts can be open in two tabs, and the second can't read the first.

A file has no host, so there's nothing to compare. Browsers could have called all files on your disk one origin. Then one saved page could read every document you have. So they treat each file as a stranger to every other file, and `grid.js` is a stranger to `index.html`.

```predict
question: A page is at http://localhost:5173/index.html. Which address has the same origin?
choice: http://localhost:4173/index.html
choice: http://localhost:5173/playground/site/
choice: https://localhost:5173/index.html
answer: http://localhost:5173/playground/site/
explain: Scheme, host and port must all be equal, and the path doesn't count. The first has another port, and the third another scheme.
verify: node -e "console.log(new URL('http://localhost:5173/playground/site/').origin === new URL('http://localhost:5173/index.html').origin ? 'http://localhost:5173/playground/site/' : 'another one')"
```

## Modules don't share by accident

The last check needs a word. In sprint 3, `columnName` was a **global**: any script on the page, and the Console, could call it. A module's names are private unless exported, and only reach files that import them. In the Console now, `columnName(26)` would be a `ReferenceError`.

That's a feature. In a big program, globals are how one part accidentally breaks another; modules make every connection between files visible in an `import` line.

## Commit, even though it's broken

```powershell
git add columns.js
git commit -am "Move columnName into its own module"
```

Committing a page that doesn't open as a file is fine **on a branch**: `main` still has the working version, and the next lessons fix this branch before it's merged. That's what branches are for.

```check
git-tracked columns.js
git-clean
```

## Your turn: a module of your own

Practise modules in the playground, with Node, which needs no web server. Node treats a file ending in **`.mjs`** as a module, so it understands `import` and `export` in it.

- `playground/js/stats.mjs` **exports** two functions: `sum(numbers)`, the total of an array of numbers, and `average(numbers)`, the total divided by how many there are. It prints nothing itself.
- `playground/js/report.mjs` **imports** them from `./stats.mjs` and prints `sum 10, average 2.5` for the numbers `[1, 2, 3, 4]`.

Run `node playground/js/report.mjs`, then commit both files.

```check
run "node playground/js/report.mjs" stdout="sum 10, average 2.5" label="report.mjs prints sum 10, average 2.5"
run "node -e \"import('./playground/js/stats.mjs').then((m) => console.log(m.sum([1, 2]) + ' ' + m.average([2, 4])))\"" stdout="3 3" label="stats.mjs exports sum and average that work on other numbers too" -- Put export in front of both functions.
contains playground/js/report.mjs "./stats.mjs" label="report.mjs imports from stats.mjs" -- The import names the file with its path: "./stats.mjs".
git-clean -- Commit both: git add playground, then git commit.
```

The second check imports your module from another program, as a real user of it would. A module's exports are its promise to other code.

```hints
nudge: `columns.js` and `grid.js` are the pattern: `export` in front of the functions in one file, `import { … } from "./…"` in the other.
concept: `average` can call `sum`: functions in the same module can use each other, exported or not. A loop adds up the array (lesson 3.2), and `.length` says how many items there are.
shape: stats.mjs: `export function sum(numbers) { … }` with a loop and a total, and `export function average(numbers) { return sum(numbers) / numbers.length; }`. report.mjs: one import line, an array, one `console.log`.
answer: ~~~javascript
// stats.mjs
export function sum(numbers) {
  let total = 0;
  for (let i = 0; i < numbers.length; i++) {
    total = total + numbers[i];
  }
  return total;
}

export function average(numbers) {
  return sum(numbers) / numbers.length;
}
~~~
~~~javascript
// report.mjs
import { average, sum } from "./stats.mjs";

const numbers = [1, 2, 3, 4];
console.log("sum " + sum(numbers) + ", average " + average(numbers));
~~~
```
