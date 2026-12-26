---
title: 11.1 — Keeping the Page in Step
runtime: none
experiments: Two places, one forgotten
teaches: UI state, keeping the page in step, rendering from state
uses: dom, event listeners, createelement, textcontent, arrays, template literals, closures, playground, git commit
---

### The story so far

Module 1 built the spreadsheet's engine and a page for it; Sprint 10 brought the first client, Crumb & Co., and delivered their first story. The page is `src/grid.ts`: 113 lines that build the table with `createElement`, and then, whenever something happens, change exactly the parts of the page that should change.

### What this lesson builds

Nothing in the project. This lesson is about a problem, the one React exists to solve, seen first in the spreadsheet and then made small enough to watch in a playground page:

```text
 playground/react/
 ├── by-hand.html    a bakery's order list: add items, click one to remove it
 └── by-hand.js      kept in step by hand, with one place forgotten
```

## What grid.ts does by hand {#by-hand}

Read `src/grid.ts` again, and list what each event changes on the page:

| when | grid.ts changes |
|---|---|
| a cell is clicked (`select`) | the old cell loses `selected`; the new one gains it; the name box; the formula bar's text; focus; every `precedent` and `dependent` class is cleared and set again (`trace`) |
| Enter is pressed | every changed cell's text and its `error` class (`show`); the status line; then all of `select` again, for the cell below |

Every line on the right is a place where the page has to be made to agree with the program's **state**: the workbook, which cell is selected, what changed last. The state lives in variables; the page is a copy of it, kept in step by code you write for each event.

That works while there are few events and few copies. Each feature since has added both. Lesson 8.6's tracing needed code in `select`, and also the clearing of the old marks: forget the clearing, and old marks stay on the page, still looking right. Every new feature means finding every event that affects it. This is the bug that keeps a page in step by hand: not a crash, but a page that quietly says something the state doesn't.

## How many places are there to forget? {#count-places}

Take an events list and a copies list. An event is something a person does: click, Enter, undo. A copy is a place on the page that shows some of the state: a cell, the name box, the status line. In the worst case every event can change every copy.

```predict
question: 3 kinds of events, 5 copies. In how many places can something be forgotten, in the worst case?
answer: 15
explain: 3 × 5: each event has to think of each copy.
verify: node -e "console.log(3 * 5)"
```

```trace javascript Every event, every copy
function byHand(events, copies) {
  let places = 0;
  for (let event = 1; event <= events; event++) {
    for (let copy = 1; copy <= copies; copy++) {
      places++;
    }
  }
  return places;
}

console.log("events copies  by hand  one function");
for (const [events, copies] of [[2, 2], [3, 5], [6, 5], [6, 6]]) {
  console.log(String(events).padStart(6), String(copies).padStart(6),
    String(byHand(events, copies)).padStart(8), String(events + copies).padStart(13));
}
> Double both numbers. What happens to each of the two columns?
```

By hand, it's a **multiplication**: a loop inside a loop. A new copy costs one line for each event you have, and a new event costs one line for each copy.

The last column is what this lesson works towards. Suppose there were one function that writes all the copies. Then each copy is written in one place, inside it, and each event calls it once. That's an **addition**. With two events and two copies there's no difference, which is why nobody misses it on a small page. With twenty of each, it's 400 places against 40.

```predict
question: A page has 10 kinds of events and 8 copies of the state. You add one more copy. How many more places are there to get right, by hand, in the worst case?
answer: 10
explain: One for each event: 10 × 9 is 90, and 10 × 8 was 80. With one function that writes everything, it's one more line.
verify: node -e "console.log(10 * 9 - 10 * 8)"
```

## The page {#page}

Here it is, small. An order list, as Priya might keep for the day's deliveries. This step creates `playground/react/by-hand.html`:

```html file=playground/react/by-hand.html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Order list, by hand</title>
  </head>
  <body>
    <h1>Order list</h1>
    <p id="count">0 items</p>
    <ul id="list"></ul>
    <input id="item" aria-label="Item">
    <button id="add">Add</button>
    <script type="module" src="./by-hand.js"></script>
  </body>
</html>
```

| element | id | what it's for |
|---|---|---|
| a paragraph | `count` | how many items are on the list, as text: *3 items* |
| an empty list | `list` | one `<li>` per item, added by the script |
| an input | `item` | where the next item's name is typed; `aria-label` names it for screen readers, since it has no visible label |
| a button | `add` | adds what's in the input to the list |

The ids are how the script finds each element (`document.querySelector("#count")`, lesson 3.3), and how the checks find them too.

```check
file playground/react/by-hand.html
```

## Two places, one forgotten {#experiment}

The script keeps the list in an array, `items`, and the page in step with it. This step creates `playground/react/by-hand.js`:

```javascript file=playground/react/by-hand.js
const items = [];
const list = document.querySelector("#list");

document.querySelector("#add").addEventListener("click", () => {
  const name = document.querySelector("#item").value;
  items.push(name);
  const li = document.createElement("li");
  li.textContent = name;
  li.addEventListener("click", () => {
    items.splice(items.indexOf(name), 1);
    li.remove();
  });
  list.appendChild(li);
  document.querySelector("#count").textContent = `${items.length} items`;
});
```

| event | changes the state | changes the page |
|---|---|---|
| Add is clicked | `items.push(name)` | a new `<li>`, and the count |
| an item is clicked | `items.splice(…)`, which removes it | `li.remove()` |

- **`items.indexOf(name)`** finds where the item is in the array now, and **`splice(index, 1)`** removes one element from there.
- **Each `<li>` gets its own click listener**, a closure (3.4) that remembers its `name` and its `li`.

The state has two copies on the page: the list, and the count. Adding updates both. Look at removing.

Before you open it, predict:

```predict
question: Add flour, butter and eggs, then click butter to remove it. What does the count say?
choice: 2 items
choice: 3 items
answer: 3 items
verify: page playground/react/by-hand.html "(() => { const add = (name) => { document.querySelector('#item').value = name; document.querySelector('#add').click(); }; add('flour'); add('butter'); add('eggs'); document.querySelectorAll('#list li')[1].click(); return document.querySelector('#count').textContent; })()" server=vite
explain: Removing updates `items` and the list, but nothing updates the count, so it still says what it said after the last *add*. The array is right; the list is right; the page is wrong, and nothing on it looks broken.
```

Start Vite (`npx vite`), open `http://localhost:5173/playground/react/by-hand.html`, and try it. Then stop Vite with Ctrl+C.

```check
page playground/react/by-hand.html "(() => { const add = (name) => { document.querySelector('#item').value = name; document.querySelector('#add').click(); }; add('flour'); add('butter'); add('eggs'); document.querySelectorAll('#list li')[1].click(); return document.querySelector('#count').textContent + '|' + document.querySelectorAll('#list li').length; })()" "3 items|2" server=vite errors=none label="after removing one of three, the list has 2 items and the count still says 3"
```

## A bug that repairs itself {#heals}

Here are the array and the page's two copies as plain variables, so that you can watch them. `agrees` asks the only question that matters: does the page say what the state says?

```trace javascript The state and its two copies
const items = [];
const page = { list: [], count: "0 items" };

function add(name) {
  items.push(name);
  page.list.push(name);
  page.count = items.length + " items";
}
function remove(name) {
  items.splice(items.indexOf(name), 1);
  page.list.splice(page.list.indexOf(name), 1);
}
function report(what) {
  const agrees = page.count === items.length + " items";
  console.log(what.padEnd(14), items.length, "|", page.count, "|", agrees ? "ok" : "WRONG");
}

add("flour"); report("add flour");
add("butter"); report("add butter");
remove("flour"); report("remove flour");
add("eggs"); report("add eggs");
> Before the last line runs: will the page be right or wrong after it?
```

After *remove flour* the page is wrong. After *add eggs* it's right again, because adding writes the count from `items.length`, whatever stood there before.

That makes this kind of bug hard to find. Somebody reports "the count was wrong". You try it: you add three things, you look, it's right. You'd have to stop at exactly the right moment. A crash tells you where it happened. This one leaves nothing behind.

```predict
question: Which question finds such a bug, whatever caused it?
choice: Did the last click do its job?
choice: Does the page say the same as the state, after every event?
answer: Does the page say the same as the state, after every event?
explain: The first question looks at one event, and removing did do its job: the item is gone. The second names something that must always be true. You met that idea in 8.5, where random sheets were compared with a full recalculation after each edit.
```

## Find the fault: two of the same {#same-name}

There's a second mistake in `by-hand.js`, and it has nothing to do with the count. Put flour on the list, then eggs, then flour again, and click the **last** flour.

```trace javascript Which flour?
const items = ["flour", "eggs", "flour"];
const page = ["flour", "eggs", "flour"];
const clicked = 2;

const name = page[clicked];
const index = items.indexOf(name);
console.log("clicked line", clicked, "but indexOf says", index);

items.splice(index, 1);
page.splice(clicked, 1);
console.log("state:", items.join(", "));
console.log("page: ", page.join(", "));
> Which single line would you change?
```

`indexOf` finds the **first** flour, so the array loses the first one and the page loses the last. Both have two items, both have a flour, and the order is different. From here on every click hits the wrong place.

The mistake is in the idea: a name says *what* something is, not *which one*. The code asked "where is flour?" when it meant "which line was clicked?". Lines, cells and customers need an **identity** of their own. Remember that word: React will ask you for one in the next lesson.

```predict
question: indexOf doesn't find the name and gives -1. What does items.splice(-1, 1) do?
choice: Nothing
choice: It removes the last item
answer: It removes the last item
explain: A negative position counts from the end, so −1 is the last one. "Not found" turns into "delete the last one" without a word. Check for −1 before you use what indexOf gave you.
verify: node -e "const a = ['x', 'y']; a.splice(-1, 1); console.log(a.join() === 'x' ? 'It removes the last item' : 'Nothing')"
```

## The page as a function of the state {#render}

There's another way to keep a page in step: don't. Instead, write **one** function that builds the whole page from the state, and call it after every change:

```text
 an event   →   change the state   →   render(): build the page from the state, all of it
```

Then the count can't be forgotten, because nothing updates it specially: `render` always writes it from `items.length`. Adding a feature means adding it to `render`, once. The page is a **function of the state**: the same state always gives the same page.

The price shows when you try it. Rebuilding everything throws away what was there: if the list had an input in it, whatever the user was typing would vanish with the old `<li>`; if it had 10,000 rows, every click would rebuild 10,000. **React** keeps the good half: you write the function from state to page, and React works out the smallest set of changes that turns the page that's there into the one you described. The next lessons build exactly that.

## What it costs to build everything again {#cost}

Count the `<li>`s that are made when you add items one after the other, and `render` rebuilds the whole list each time:

```trace javascript Lines made
let made = 0;
for (let items = 1; items <= 6; items++) {
  made += items;
  console.log("after", items, "items:", made, "lines made,", items, "on the page");
}
> How many would it be with 10 items? Work it out before you change the 6.
```

You've met these numbers: 1, 3, 6, 10, 15, 21 is `n × (n + 1) ÷ 2` (8.1). For 6 items it's nothing. For 1,000 it's half a million lines made, to show 1,000.

And that's the smaller price. A line on the page holds more than its text: which text is marked, where the cursor stands, how far it's scrolled. None of that is in your state. A new line starts without it.

So there are two wishes. You want to **write** as if everything were built from scratch, because then nothing can be forgotten. And you want the page to **change** as little as possible. To have both, somebody has to compare "what's there" with "what it should be". That's a job for a program, and React is that program.

```predict
question: You add 10 items one at a time, and each time the whole list is rebuilt. How many lines are made in all?
answer: 55
explain: 1 + 2 + … + 10 = 10 × 11 ÷ 2.
verify: node -e "let made = 0; for (let n = 1; n <= 10; n++) made += n; console.log(made)"
```

## Your turn: one render()

Rewrite `playground/react/by-hand.js` so that the page is built from the state in one place: a `render()` function that rebuilds the whole list and the count from `items`, called once at the start and after every change. No other code may touch the list or the count. Commit.

```hints
nudge: Start with `render()`: from `items`, make every `<li>`, put them in the list, and write the count. Then make Add and each item's click change `items` and call `render()`.
concept: `items.map((name, i) => …)` can make the `<li>`s; `list.replaceChildren(...rows)` (spread, 8.2) puts them in place of whatever was there. Each `<li>`'s click removes item `i` and calls `render()` again, which rebuilds the list with new listeners.
shape: `const items = []; function render() { const rows = items.map((name, i) => { … }); document.querySelector("#list").replaceChildren(...rows); document.querySelector("#count").textContent = …; }` then the Add listener, then `render();`.
answer: ~~~javascript
const items = [];

// The whole list and the count, rebuilt from items every time anything changes.
function render() {
  const rows = items.map((name, i) => {
    const li = document.createElement("li");
    li.textContent = name;
    li.addEventListener("click", () => {
      items.splice(i, 1);
      render();
    });
    return li;
  });
  document.querySelector("#list").replaceChildren(...rows);
  document.querySelector("#count").textContent = `${items.length} items`;
}

document.querySelector("#add").addEventListener("click", () => {
  items.push(document.querySelector("#item").value);
  render();
});
render();
~~~
```

```check
page playground/react/by-hand.html "(() => { const add = (name) => { document.querySelector('#item').value = name; document.querySelector('#add').click(); }; add('flour'); add('butter'); add('eggs'); document.querySelectorAll('#list li')[1].click(); return document.querySelector('#count').textContent + '|' + document.querySelectorAll('#list li').length; })()" "2 items|2" server=vite errors=none label="after removing one of three, the count and the list agree" -- Write the count in render(), from items.length, and call render() after every change.
git-clean -- Commit it: git add playground, then git commit.
```
