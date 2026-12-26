---
title: 11.3 — State and Events
runtime: none
experiments: Counting renders
teaches: state, useState, hooks, re-rendering, event handlers in JSX, immutable updates
uses: react, jsx, components, props, keys, rendering from state, closures, arrow functions, array filter, spread syntax, playground, git commit
---

### The story so far

Lesson 11.2 installed React and described the order list with two components: `OrderList`, given the items as **props**, returns a heading, a count and a list; `Item` returns one `<li>`. A component is a function that returns a description of the page, and React builds the real elements from it. But the list can't change yet: props come from outside, and nothing here can change them.

### What this lesson builds

A list that changes: click an item to remove it, and the count follows by itself, which 11.1's hand-written version forgot to do.

```text
 click "flour"
   → Item's onClick runs onRemove
   → setItems(the list without flour)       the state changes
   → React calls OrderList again            a re-render
   → it returns a list of 2 and "2 items"   the new description
   → react-dom changes only what differs    one <li> removed, the count's text changed
```

## State, and why a variable won't do {#state}

To re-render, React calls your component function again. So a variable declared inside it starts afresh every time: a `let items = […]` would be back to three items on every render. And a variable outside it can change without React knowing, so nothing would re-render at all.

**State** is a value React keeps for a component between renders, and changing it is how a component says "draw me again". You get it from **`useState`**:

```tsx
const [items, setItems] = useState(["flour", "butter", "eggs"]);
```

**`useState`'s input, and what it gives back:**

| | what it is | example |
|---|---|---|
| input | the value to start with, used on the first render only | `["flour", "butter", "eggs"]` |
| returns `[0]` | the current value, for this render | `items` |
| returns `[1]` | a function that replaces the value and re-renders | `setItems(["butter", "eggs"])` |

Functions whose names start with `use` are **hooks**: they connect a component to something React keeps for it. They have one rule: call them at the top of the component, every render, in the same order, never inside an `if` or a loop, because React tells them apart by their order.

## Write useState yourself {#own}

How can a function remember something when all its variables start afresh? It can't. Somebody else must remember for it. Here's a small React with two jobs: it keeps the values in a list outside the component, and calls the component again when one of them changes:

```trace javascript useState in ten lines
const slots = [];
let next = 0;

function useState(initial) {
  const mine = next++;
  if (mine === slots.length) slots.push(initial);
  const set = (value) => {
    if (value === slots[mine]) return;
    slots[mine] = value;
    render();
  };
  return [slots[mine], set];
}

let press;
function Counter() {
  let plain = 0;
  const [count, setCount] = useState(0);
  plain++;
  press = () => setCount(count + 1);
  console.log("render: plain", plain, "count", count);
}

function render() {
  next = 0;
  Counter();
}

render();
press();
press();
> Watch slots while you step. When is 0, the value to start with, used?
```

Everything from the last step is in here, and now you can see why it's so:

- **`plain` is 1 in each render.** It's an ordinary variable, and it's gone when the function returns.
- **`count` survives in `slots`**, which isn't inside `Counter`.
- **The starting value counts once**: only when the slot doesn't exist yet.
- **`set` doesn't change `count`.** It writes to the slot and calls the component again. The next call gets the new value.
- **A slot has no name, only a number**: first call, second call. That's why hooks must always come in the same order. Lesson 11.8 breaks that rule on purpose.

React's own version keeps such a list for each component on the page, so two counters don't disturb each other. And it doesn't call the component inside `set`, but a moment later. More on that soon.

```predict
question: Two <Counter />s are on the page. You press the first one three times. What does the second one show?
answer: 0
explain: The state belongs to the component's place on the page, not to the function. Each of the two has its own list of slots.
verify: node -e "const make = () => { let n = 0; return { press: () => { n++; }, show: () => n }; }; const a = make(), b = make(); a.press(); a.press(); a.press(); console.log(b.show())"
```

## Clicking to remove {#remove}

This step gives `OrderList` its items as state, and each `Item` a function to call when it's clicked. It also counts renders in the page's title, for the experiment:

```tsx file=playground/react/list.tsx
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Item({ name, onRemove }: { name: string; onRemove: () => void }) {
  return <li onClick={onRemove}>{name}</li>;
}

// Counts how many times OrderList runs, in the tab's title. Only for the experiment.
let renders = 0;

function OrderList() {
  const [items, setItems] = useState(["flour", "butter", "eggs"]);
  renders++;
  document.title = `${renders} renders`;
  return (
    <>
      <h1>Order list</h1>
      <p id="count">{items.length} items</p>
      <ul id="list">
        {items.map((name) => (
          <Item key={name} name={name} onRemove={() => setItems(items.filter((item) => item !== name))} />
        ))}
      </ul>
    </>
  );
}

const root = document.querySelector("#root");
if (root !== null) {
  createRoot(root).render(<OrderList />);
}
```

**`Item`'s input, and what it gives back:**

| | what it is | example |
|---|---|---|
| input `props` | a `name`, and `onRemove`, a function to call when clicked | `{ name: "flour", onRemove: () => … }` |
| returns | an `<li>` that calls `onRemove` when clicked | `<li onClick={onRemove}>flour</li>` |

- **`onClick={onRemove}`** is how JSX attaches an event listener: the prop is named after the event, and its value is the function. React adds and removes the real listeners itself.
- **`onRemove={() => setItems(…)}`**: `OrderList` passes each `Item` a function that knows which name to remove, a closure (3.4) over `name`. `Item` doesn't know about the list at all: it just reports the click. Data goes down as props; events come up as functions.
- **`items.filter((item) => item !== name)`** (8.4) makes a **new** array, without the clicked name. The next section says why it must be new.
- **`renders++`** and `document.title` run every time React calls `OrderList`. Changing things outside the component while rendering is a bad habit, and it's here only to watch React work.

```check
page playground/react/list.html "(async () => { const li = () => document.querySelectorAll('#list li'); li()[0].click(); await new Promise((r) => setTimeout(r, 50)); li()[0].click(); await new Promise((r) => setTimeout(r, 50)); return document.title + '|' + document.querySelector('#count').textContent + '|' + [...li()].map((x) => x.textContent).join(','); })()" "3 renders|1 items|eggs" server=vite errors=none label="clicking two items removes them, and the count follows"
```

## Counting renders {#experiment}

Before you open the page, predict:

```predict
question: The page opens, then you click two items to remove them. How many times has `OrderList` been rendered?
answer: 3
verify: page playground/react/list.html "(async () => { const li = () => document.querySelectorAll('#list li'); li()[0].click(); await new Promise((r) => setTimeout(r, 50)); li()[0].click(); await new Promise((r) => setTimeout(r, 50)); return String(parseInt(document.title)); })()" server=vite
explain: Once when the page opens, and once for each `setItems`: three. Each render is a call of your function, with that render's `items`. Nothing else re-renders `OrderList`: clicking does nothing by itself, only changing state does.
```

Start Vite, open `http://localhost:5173/playground/react/list.html`, and click two items. The tab's title counts: *3 renders*.

React's development tools have a mode, `StrictMode`, that calls every component twice on purpose, to flush out components that change things while rendering, like this counter. With it on, you'd see *6 renders*. That's another reason the counter is for the experiment only.

## Two changes in one click {#twice}

A button should add two at once, so somebody writes `setCount` twice:

```tsx
onClick={() => { setCount(count + 1); setCount(count + 1); }}
```

```predict
question: count is 0, and you click once. What does the page show?
answer: 1
explain: It's 1, and the next piece of code shows why.
verify: node -e "let slot = 0; const count = slot; slot = count + 1; slot = count + 1; console.log(slot)"
```

```trace javascript One click, twice
function click(slot, twice) {
  const count = slot;
  const queue = [];
  const setCount = (next) => queue.push(next);
  twice(count, setCount);
  for (const next of queue) {
    const value = typeof next === "function" ? next(slot) : next;
    console.log("  slot", slot, "→", value);
    slot = value;
  }
  return slot;
}

console.log("a value:");
console.log(click(0, (count, setCount) => { setCount(count + 1); setCount(count + 1); }));
console.log("a function:");
console.log(click(0, (count, setCount) => { setCount((old) => old + 1); setCount((old) => old + 1); }));
> What would the first one give if the slot started at 5?
```

`count` is a `const`. In this render it's 0, and it stays 0 until the function is called again. Both lines say the same: "make it 1". Think of a render as a **photo** of the state: the click handler was made in that photo and knows only what's in it.

If the new value depends on the old one, you can pass a **function**: `setCount((old) => old + 1)`. That isn't "make it 1", it's "one more than whatever is there by then".

You can also see how often React renders: it collects the changes and waits until the click's function has finished. Two calls, **one** render. That's good for more than speed. Nobody ever sees a page with only half of the changes made.

## Never change state in place {#immutable}

Why `filter`, and not `items.splice(index, 1)` as in 11.1? Because of how React decides whether anything changed:

| code | what `setItems` receives | React's check, `Object.is(old, new)` | re-renders? |
|---|---|---|---|
| `setItems(items.filter(…))` | a new array | different arrays | yes |
| `items.splice(i, 1); setItems(items)` | the same array, changed inside | the same array | **no**: the page still shows the item, though the array no longer has it |

React compares the new state with the old by **identity**, `Object.is`, not by looking inside: it's fast, and it's only correct if state is never changed in place. So state is treated as **immutable**: to change it, make a new value. For arrays: `filter` to remove, `[...items, name]` (spread, 8.2) to add, `map` to change one.

## Break it: changed in place {#in-place}

The last row of the table, in slow motion. Two items, `splice` in place, and then something else happens that renders the page:

```trace javascript The page that lags behind
let slot = ["flour", "eggs"];
let shown = "";
const render = () => { shown = slot.join(", "); };
const setItems = (value) => {
  if (value === slot) {
    console.log("  same array: no render");
    return;
  }
  slot = value;
  render();
};
const report = (what) => console.log(what.padEnd(16), "state:", slot.join(", "), "| page:", shown);

render();
report("start");
slot.splice(0, 1);
setItems(slot);
report("splice");
render();
report("some other render");
> Replace the two splice lines with setItems(slot.filter((item) => item !== "flour"));
```

The array is right at once, and the page isn't. Then an unrelated render comes along, and the flour disappears, seconds after the click. If you've ever thought "it only updates when I click somewhere else", this is what you saw.

Try it for real: in `list.tsx`, let `onRemove` do `{ items.splice(0, 1); setItems(items); }` and click. Then put the `filter` back.

Why does React do it this way, if it can go wrong like that? Because the honest comparison is expensive. To find out whether two lists of 10,000 items have the same content, you must look at up to 10,000 pairs, and after **every** set, for **every** component. "Is it the same array?" is one comparison, however long the list is. In return you promise something: whoever changes the content makes a new array.

```predict
question: items holds 5 names. How many arrays exist right after const more = [...items, "milk"], the old one included?
answer: 2
explain: The spread makes a new array with 6 places, and the old one is untouched. That's why the comparison says "different". The names themselves aren't copied, both arrays point to the same texts.
verify: node -e "const items = ['a', 'b', 'c', 'd', 'e']; const more = [...items, 'milk']; console.log(new Set([items, more]).size)"
```

## Commit

```powershell
git add playground
git commit -m "Order list: state and events"
```

```check
git-clean
```

## Your turn: Clear

Add a button with the id `clear`, after the list, that empties it. Commit.

```hints
nudge: One button, one `onClick`, one `setItems`.
concept: Emptying the list is setting the state to a new, empty array. The count and the list follow, because they're worked out from `items` on every render.
shape: `<button id="clear" onClick={() => setItems([])}>Clear</button>`, after `</ul>`.
answer: ~~~tsx
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Item({ name, onRemove }: { name: string; onRemove: () => void }) {
  return <li onClick={onRemove}>{name}</li>;
}

// Counts how many times OrderList runs, in the tab's title. Only for the experiment.
let renders = 0;

function OrderList() {
  const [items, setItems] = useState(["flour", "butter", "eggs"]);
  renders++;
  document.title = `${renders} renders`;
  return (
    <>
      <h1>Order list</h1>
      <p id="count">{items.length} items</p>
      <ul id="list">
        {items.map((name) => (
          <Item key={name} name={name} onRemove={() => setItems(items.filter((item) => item !== name))} />
        ))}
      </ul>
      <button id="clear" onClick={() => setItems([])}>
        Clear
      </button>
    </>
  );
}

const root = document.querySelector("#root");
if (root !== null) {
  createRoot(root).render(<OrderList />);
}
~~~
```

```check
page playground/react/list.html "(async () => { document.querySelector('#clear').click(); await new Promise((r) => setTimeout(r, 50)); return document.querySelector('#count').textContent + '|' + document.querySelectorAll('#list li').length; })()" "0 items|0" server=vite errors=none label="Clear empties the list, and the count follows" -- A button with id clear, whose onClick sets the items to [].
git-clean -- Commit it: git add playground, then git commit.
```
