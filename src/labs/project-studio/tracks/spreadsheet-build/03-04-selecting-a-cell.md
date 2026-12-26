---
title: 3.4 — Events: Selecting a Cell
runtime: none
teaches: events, event listeners, arrow functions, callbacks, closures, classlist, null
uses: dom, classes, functions
---

### The story so far

`grid.js` builds the whole grid in the DOM (3.3): a header row of the corner and the letters A to Z, then 100 rows, each a numbered `th` and 26 empty `td`s, all made with `createElement` and `appendChild` and added to `<table id="grid">`. `columnName(index)` turns a column's position into its letter. Nothing on the page responds to the mouse yet.

### What this lesson builds

A selection. One cell is outlined, a **name box** above the grid shows its address, and clicking any cell moves both:

```text
┌──────┐
│ B3   │                       ← the name box
└──────┘
     A      B      C
 1
 2
 3        ┏━━━━━━┓             ← the selected cell, outlined
          ┗━━━━━━┛
```

On the way: functions that run *later*, when something happens (events), and how each of 2,600 cells remembers which one it is (closures).

A spreadsheet always has one **selected cell**, outlined, with its address (like `B3`) shown in a box above the grid. Click another cell and the selection moves. Making that happen means responding to clicks, and that's a new way of programming: this lesson builds the selection first, then wires it to the mouse.

## The name box

Add a box for the address, above the table, in `index.html`:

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
    <div id="name-box"></div>
    <table id="grid"></table>
    <script src="grid.js"></script>
  </body>
</html>
```

A **`<div>`** is a plain box with no meaning of its own, used to group or position things. (Spreadsheets call this the *name box*.)

```check
contains index.html "<div id=\"name-box\"></div>" -- Add <div id="name-box"></div> above the table.
```

## Styles for the box and the selection

Add two rules to the end of `style.css`:

```css file=style.css
:root {
  --grid-line: #d0d7de;
  --header-bg: #f3f4f6;
  --header-text: #57606a;
}

body {
  font-family: system-ui, sans-serif;
  margin: 24px;
}

table {
  border-collapse: collapse;
}

th,
td {
  border: 1px solid var(--grid-line);
  padding: 4px 8px;
  min-width: 80px;
  height: 24px;
  font-size: 13px;
}

th {
  background: var(--header-bg);
  color: var(--header-text);
  font-weight: 600;
}

thead th {
  position: sticky;
  top: 0;
}

tbody th {
  text-align: right;
}

#name-box {
  display: inline-block;
  min-width: 60px;
  margin-bottom: 8px;
  padding: 4px 8px;
  border: 1px solid var(--grid-line);
  font-size: 13px;
}

td.selected {
  outline: 2px solid #1a73e8;
  outline-offset: -2px;
}
```

- **`#name-box`** selects by `id`, as in `querySelector`. `display: inline-block` makes the box only as wide as it needs (a `div` normally stretches across the whole page).
- **`td.selected`** selects `td` elements that have the **class** `selected`. A class is a label you can put on any number of elements, and add or remove from code. The script will move the `selected` class from cell to cell; this rule makes whichever cell has it look selected. (An `outline` is like a border but takes no space, so the grid doesn't shift; `outline-offset: -2px` draws it just inside the cell.)

The `tbody th` rule is your answer from lesson 2.4's Your turn; if you wrote it differently and it passed, keep yours.

```check
contains style.css "td.selected" -- Add the td.selected rule.
contains style.css "#name-box" -- Add the #name-box rule.
```

## A selected cell

First, the idea of a selected cell, before any clicking: something that knows which cell is selected, outlines it and shows its address. Add everything from `nameBox` down to the end of `grid.js`:

```javascript file=grid.js
const columns = 26;
const rows = 100;

function columnName(index) {
  return String.fromCharCode(65 + index);
}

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
    tr.appendChild(document.createElement("td"));
  }
  body.appendChild(tr);
}
table.appendChild(body);

const nameBox = document.querySelector("#name-box");
let selected = null;

function cellAt(column, row) {
  return body.rows[row].cells[column + 1];
}

function select(column, row) {
  if (selected !== null) {
    selected.classList.remove("selected");
  }
  selected = cellAt(column, row);
  selected.classList.add("selected");
  nameBox.textContent = columnName(column) + (row + 1);
}

select(0, 0);
```

Refresh: `A1` is outlined, and the box says `A1`.

**The two functions, their inputs, and what they give back:**

| function | inputs | returns | example |
|---|---|---|---|
| `cellAt` | `column` and `row`, both counted from 0 | the `td` element at that position | `cellAt(1, 2)` is the cell B3 |
| `select` | `column` and `row` | nothing: it changes the page, moving the outline and the name box's text | `select(1, 2)` outlines B3 and shows `B3` |

Here is `select(1, 2)`, run when A1 was selected, one line at a time:

| line | what happens | afterwards |
|---|---|---|
| `if (selected !== null)` | `selected` is A1's `td`, not `null` | |
| `selected.classList.remove("selected")` | A1 loses the class | A1's outline is gone |
| `selected = cellAt(1, 2)` | `body.rows[2].cells[2]`: row 3, and cell 2 because cell 0 is the row number | `selected` is B3's `td` |
| `selected.classList.add("selected")` | B3 gets the class | the CSS outlines B3 |
| `nameBox.textContent = columnName(1) + (2 + 1)` | `"B" + 3` | the box says `B3` |

- **`let selected = null`**: no cell is selected yet. `null` is JavaScript's `None`.
- **`body.rows[row].cells[column + 1]`**: every table element has a `rows` list, and every row a `cells` list. `cells` includes the row-number `th` at index 0, so column 0 (`A`) is at index 1. That `+ 1` is easy to forget; `cellAt` exists so it's written once.
- **`selected.classList.remove("selected")`** and **`.add("selected")`**: an element's `classList` is its set of classes. Taking the class off the old cell and putting it on the new one moves the outline, because the stylesheet outlines whatever has the class.
- **`columnName(column) + (row + 1)`**: the brackets matter. Without them, `"B" + 2 + 1` is worked out left to right: `"B" + 2` is `"B2"`, and then `"B2" + 1` is `"B21"`. That's lesson 3.1's `"1" + 1` again. With them, `2 + 1` happens first, giving `"B3"`.
- **`select(0, 0);`** at the end selects `A1` when the page opens.

```predict
question: What does "Row " + 4 + 1 give?
choice: Row 5
choice: Row 41
choice: An error
answer: Row 41
explain: From left to right: "Row " + 4 is the text "Row 4", and then "Row 4" + 1 is "Row 41". Once a string is in it, everything after is joined. Brackets around 4 + 1 make the numbers meet first.
verify: node -p "'Row ' + 4 + 1"
```

Two steps in `select` belong together: take the class from the old cell, and give it to the new one. In between, no cell is selected. If the function forgets the first step, there are two. The variable `selected` is there for exactly this reason: without it you'd have to search all 2,600 cells for the one with the outline.

Try it in the Console: `select(4, 9)` outlines E10.

```check
page index.html "document.querySelector('#name-box').textContent" A1 errors=none label="A1 is selected when the page opens"
```

## Listening for clicks {#clicks}

Your Python scripts ran from top to bottom and ended. A page's script runs once, to set things up, and then the page waits. When something happens (a click, a key press) the browser calls a function you gave it in advance. Those happenings are **events**, and the functions are **event listeners**. Give every cell one, in the loop that makes it:

```javascript file=grid.js
const columns = 26;
const rows = 100;

function columnName(index) {
  return String.fromCharCode(65 + index);
}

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
let selected = null;

function cellAt(column, row) {
  return body.rows[row].cells[column + 1];
}

function select(column, row) {
  if (selected !== null) {
    selected.classList.remove("selected");
  }
  selected = cellAt(column, row);
  selected.classList.add("selected");
  nameBox.textContent = columnName(column) + (row + 1);
}

select(0, 0);
```

Refresh, and click any cell: the outline and the address follow.

```javascript
td.addEventListener("click", () => select(c, r));
```

says: when this cell is clicked, call this function. The function is written in a short form called an **arrow function**: `() => select(c, r)` is a function with no parameters whose whole body is `select(c, r)`. It's like Python's `lambda: select(c, r)`. You're not calling `select` here: you're handing the browser a function to call **later**, on each click. A function handed over to be called later is a **callback**.

What does "waits" mean? Behind every page there's a loop that never ends. The browser puts what happens into a queue, and takes one thing after the other out of it:

```trace javascript The loop behind a page
const listeners = {};
function addEventListener(name, action) {
  listeners[name] = action;
}

addEventListener("click B3", () => console.log("select B3"));
addEventListener("click C1", () => console.log("select C1"));
console.log("the script is finished");

const queue = ["click C1", "move mouse", "click B3"];
while (queue.length > 0) {
  const event = queue.shift();
  const action = listeners[event];
  if (action !== undefined) {
    action();
  }
}
> Which line calls the functions that you handed over?
> What happens to "move mouse"?
```

The `while` loop is the browser's, and the rest is yours. One thing follows that you'll need often: **only one listener runs at a time.** While yours is running, every other click waits in the queue, and the page doesn't move. A listener that takes three seconds is a page that's frozen for three seconds.

```predict
question: What if you write td.addEventListener("click", select(c, r)), without the arrow?
choice: The same thing, only shorter
choice: select runs at once for every cell, and clicks do nothing
answer: select runs at once for every cell, and clicks do nothing
explain: With brackets, you're calling it now. What's handed over is the result, which is undefined. The arrow wraps the call: "here's something to do, when it's time".
```

### Each cell remembers its own c and r

The arrow function uses `c` and `r`, but the loop has long finished by the time anyone clicks. How does each cell still know *its* column and row? A function remembers the variables around it when it was made: that's called a **closure**. And because `let` creates a **new** `c` for every pass of the loop, each cell's function remembers a different one.

See it happen. The first loop has its variable outside, one for all passes. The second gets a new one for each pass:

```trace javascript What does each function remember?
const shared = [];
let i = 0;
for (i = 0; i < 3; i++) {
  shared.push(() => i);
}

const own = [];
for (let k = 0; k < 3; k++) {
  own.push(() => k);
}

console.log(shared.map((f) => f()));
console.log(own.map((f) => f()));
> Why 3 in the first line, and not 2, the last value the body saw?
```

A function doesn't remember a **value**. It remembers a **variable**, and looks into it when it's called. If all of them have the same variable, they all give the same answer. In your grid, each cell has a `c` and an `r` of its own.

Python behaves differently here, and it's a famous trap. Predict:

```predict
question: In Python, `fs = [lambda: i for i in range(3)]` makes three functions. What does `[f() for f in fs]` give?
choice: [0, 1, 2]
choice: [2, 2, 2]
answer: [2, 2, 2]
explain: Python's loop has a single `i` that keeps changing, and every lambda refers to that one variable, which is 2 by the time they're called. JavaScript's `let` gives each pass of the loop its own variable, so each cell's function keeps its own column and row.
verify: python -c "print([f() for f in [lambda: i for i in range(3)]])"
```

```check
page index.html "(() => { document.querySelectorAll('tbody tr')[2].querySelectorAll('td')[1].click(); return document.querySelector('#name-box').textContent; })()" B3 label="clicking the cell in column B, row 3 shows B3"
page index.html "(() => { const rows = document.querySelectorAll('tbody tr'); rows[2].querySelectorAll('td')[1].click(); rows[9].querySelectorAll('td')[25].click(); return document.querySelector('#name-box').textContent + ' ' + document.querySelectorAll('td.selected').length; })()" "Z10 1" label="after two clicks, Z10 is shown and only one cell is selected"
page index.html "(() => { const cell = document.querySelectorAll('tbody tr')[4].querySelectorAll('td')[3]; cell.click(); return cell.classList.contains('selected'); })()" true label="the clicked cell is the one outlined"
```

## Break it on purpose: arguments in the wrong order

Change the listener to pass the arguments the other way round:

```javascript
td.addEventListener("click", () => select(r, c));
```

Refresh and click the cell in column B, row 3. The box says `C2`, and the outline jumps to a different cell. Click near the bottom right: the Console shows a red `TypeError`, because some rows are now treated as columns past the end of a row.

```predict
question: For which cells does the swapped version still work correctly?
choice: For none
choice: For A1, B2, C3 and so on, where column and row are equal
answer: For A1, B2, C3 and so on, where column and row are equal
explain: If both numbers are the same, swapping them changes nothing. So a test that only clicks A1 passes, and the bug goes out to the users. Test with numbers that differ.
```

`select` takes a column and then a row; both are numbers, so nothing stops you passing them in the wrong order. Bugs like this are common in real code. Sprint 5 changes how a cell's position is passed, so this mistake can't be made silently.

Put the order back (`select(c, r)`), refresh, and check that clicking B3 shows `B3` again.

```check
page index.html "(() => { document.querySelectorAll('tbody tr')[2].querySelectorAll('td')[1].click(); return document.querySelector('#name-box').textContent; })()" B3 label="clicking B3 shows B3 again" -- Put the arguments back in order: select(c, r)
```

## Commit

```powershell
git commit -am "Select a cell by clicking it"
```

```check
git-clean
```

## Your turn: a counter

Make `playground/js/counter.html`, a page with:

- a paragraph `<p id="count">` that starts as `Clicked 0 times`;
- a button `<button id="add">Add one</button>` that adds one to the count each time it's clicked, and updates the paragraph;
- a button `<button id="reset">Reset</button>` that puts it back to 0.

The page has to remember the count between clicks. Commit when it works.

```check
page playground/js/counter.html "document.querySelector('#count').textContent" "Clicked 0 times" label="it starts at Clicked 0 times"
page playground/js/counter.html "(() => { const add = document.querySelector('#add'); add.click(); add.click(); add.click(); return document.querySelector('#count').textContent; })()" "Clicked 3 times" label="three clicks show Clicked 3 times"
page playground/js/counter.html "(() => { const add = document.querySelector('#add'); add.click(); add.click(); document.querySelector('#reset').click(); return document.querySelector('#count').textContent; })()" "Clicked 0 times" label="reset goes back to 0"
git-clean -- Commit it: git add playground, then git commit.
```

```hints
nudge: Where does the count live between clicks? Not in a listener: a listener's own variables are gone when it finishes.
concept: A variable declared outside both listeners, with `let`, lives as long as the page; both listeners can change it, because each closure remembers it. After changing it, set the paragraph's `textContent` from it.
shape: `let count = 0;`, then two `addEventListener("click", ...)` calls: one adds one, one sets 0; both then update the paragraph.
answer: ~~~html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Counter</title>
  </head>
  <body>
    <p id="count">Clicked 0 times</p>
    <button id="add">Add one</button>
    <button id="reset">Reset</button>
    <script>
      const count = document.querySelector("#count");
      let clicks = 0;
      function show() {
        count.textContent = "Clicked " + clicks + " times";
      }
      document.querySelector("#add").addEventListener("click", () => {
        clicks = clicks + 1;
        show();
      });
      document.querySelector("#reset").addEventListener("click", () => {
        clicks = 0;
        show();
      });
    </script>
  </body>
</html>
~~~
```
