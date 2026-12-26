---
title: 11.4 — Inputs, and Where State Lives
runtime: none
experiments: Typing re-renders
justified: State where it's used
teaches: controlled inputs, lifting state, colocating state, useRef, useEffect, refs
uses: react, jsx, components, props, state, useState, hooks, keys, immutable updates, event handlers in JSX, spread syntax, playground, git commit
---

### The story so far

Lesson 11.3 gave the order list **state**: `useState` keeps the items between renders, `setItems` replaces them with a new array and makes React call `OrderList` again, and clicking an item removes it, with the count following by itself. Data goes down to `Item` as props; the click comes back up as a function.

### What this lesson builds

The last piece of the order list: typing a new item and adding it. That brings in three ideas the spreadsheet's formula bar will need in 11.6:

| idea | in the order list | in the spreadsheet (11.6) |
|---|---|---|
| a **controlled input**: React holds what's typed | the new item's name | the formula being typed |
| state **where it's used**, so typing doesn't redraw everything | `AddItem` owns its draft | the formula bar owns its draft, not the 2,600-cell grid |
| an **effect**, for work that isn't describing the page | focus the input when the page opens | focus the formula bar |

## A controlled input {#controlled}

An input normally keeps its own text, in the DOM. A **controlled input** gets its text from React state instead, and reports every keystroke back. This step adds one to `OrderList`, with an Add button:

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
  const [draft, setDraft] = useState("");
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
      <input id="item" aria-label="Item" value={draft} onChange={(event) => setDraft(event.target.value)} />
      <button id="add" onClick={() => setItems([...items, draft])}>
        Add
      </button>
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
```

| part | what it does |
|---|---|
| `const [draft, setDraft] = useState("")` | the text typed so far, as state |
| `value={draft}` | the input always shows `draft`: React sets it on every render |
| `onChange={(event) => setDraft(event.target.value)}` | each keystroke: `event.target` is the input, `.value` its text with the new character; that becomes the new `draft` |
| `setItems([...items, draft])` | Add: a new array, the old items then the draft (11.3's immutable update) |

Why bother? Because now the text is state like any other: React can check it, clear it, or change it, and what's on the screen is always what the state says. React's `onChange` fires on every keystroke, unlike the DOM's `change` event, which waits until the input loses focus.

```check
page playground/react/list.html "(async () => { const type = async (text) => { const i = document.querySelector('#item'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, text); i.dispatchEvent(new Event('input', { bubbles: true })); await new Promise((r) => setTimeout(r, 50)); }; const add = async (text) => { await type(text); document.querySelector('#add').click(); await new Promise((r) => setTimeout(r, 50)); }; await add('sugar'); return document.querySelector('#count').textContent + '|' + [...document.querySelectorAll('#list li')].map((x) => x.textContent).join(','); })()" "4 items|flour,butter,eggs,sugar" server=vite errors=none label="typing sugar and clicking Add adds it"
```

## The circle a key press goes through {#circle}

"React holds the text" sounds as if nothing had changed. Look at the way one letter takes. The browser puts it into the input, React reports it, your state changes, and the state is written back to the input:

```trace javascript From the key to the page
function type(text, onChange) {
  let draft = "";
  for (const key of text) {
    const inInput = draft + key;
    draft = onChange(inInput, draft);
    console.log(key, "| browser:", inInput.padEnd(5), "| state:", draft);
  }
  return draft;
}

console.log("as in the lesson:");
type("a1b2", (typed, old) => typed);
console.log("only digits:");
type("a1b2", (typed, old) => (/^[0-9]*$/.test(typed) ? typed : old));
console.log("forgotten setDraft:");
type("a1b2", (typed, old) => old);
> Write a rule that allows at most three characters.
```

The state has the last word. That's what "controlled" means. In the second version letters simply can't get in, and you didn't have to delete anything from the page.

**Break it.** The third version is the most frequent mistake with inputs: `value={draft}`, and nobody calls `setDraft`. The input is on the page, the cursor blinks, and no key does anything. It isn't broken. It shows what the state says, and the state says "". When an input won't take your letters, look for the missing `onChange` first.

```predict
question: An input has value="flour" in JSX and no onChange. You type an s. What does the input show?
choice: flour
choice: flours
answer: flour
explain: React writes the described value back. The description is the text "flour", for ever. React also warns in the console: a value without an onChange makes the field read-only.
```

## Typing re-renders {#experiment}

`draft` is `OrderList`'s state, and every keystroke sets it. Before you open the page, predict:

```predict
question: The page opens, then you type `flour` into the input, one letter at a time. How many times has `OrderList` been rendered?
answer: 6
verify: page playground/react/list.html "(async () => { const type = async (text) => { const i = document.querySelector('#item'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, text); i.dispatchEvent(new Event('input', { bubbles: true })); await new Promise((r) => setTimeout(r, 50)); }; const add = async (text) => { await type(text); document.querySelector('#add').click(); await new Promise((r) => setTimeout(r, 50)); }; for (const t of ['f', 'fl', 'flo', 'flou', 'flour']) await type(t); return String(parseInt(document.title)); })()" server=vite
explain: Once when the page opens, then once per letter: every `setDraft` re-renders the component that owns the state, `OrderList`, and with it every `Item`. Typing five letters redraws the whole list five times, though not one item changed.
```

Open the page, type in the input, and watch the title count. Here it's cheap: three items. The spreadsheet's grid is 2,600 cells, and the formula bar is typed into all day.

## Who is described again? {#who}

When a state changes, React calls the component that owns it. That component returns a description with other components in it, so those are called as well, and the ones inside them. Never the ones above or beside it: their descriptions contain nothing that could have changed.

Type a few letters. Then keep the draft in the other component, and type again:

```figure
name: react/Rerender
caption: The order list. Choose where the draft is kept, and type.
props: {"tree":{"name":"OrderList","children":[{"name":"Item","times":3},{"name":"AddItem"}]},"owners":["OrderList","AddItem"]}
```

And now the spreadsheet, with 26 × 100 cells:

```figure
name: react/Rerender
caption: The sheet. A formula like =SUM(A1:A9) has 11 characters.
props: {"tree":{"name":"App","children":[{"name":"FormulaBar"},{"name":"Grid","children":[{"name":"cell","times":2600}]}]},"owners":["App","FormulaBar"]}
```

```predict
question: The draft is kept in App, and you type =SUM(A1:A9), 11 characters. How many cells are described?
answer: 28600
explain: 11 × 2,600. Not one of them changes, so React changes nothing on the page for all that work. But it has to look first.
verify: node -e "console.log('=SUM(A1:A9)'.length * 26 * 100)"
```

Describing isn't the same as changing the page, and it's much cheaper. Still, it isn't free: with 2,600 cells, one round took 20 to 80 milliseconds on the laptop this was written on, in the development version. A screen shows 60 pictures a second, which leaves 16 milliseconds for each. So the letters would lag behind your fingers.

## State where it's used {#colocate}

The fix is to put the draft in the component that uses it. A new `AddItem` component owns the input, the button and the draft, and tells `OrderList` only when something is added. This step moves them. It's longer than most steps, but most of its lines aren't new: the `draft` state, the input and the button move out of `OrderList` into `AddItem` nearly unchanged.

```tsx file=playground/react/list.tsx
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Item({ name, onRemove }: { name: string; onRemove: () => void }) {
  return <li onClick={onRemove}>{name}</li>;
}

function AddItem({ onAdd }: { onAdd: (name: string) => void }) {
  const [draft, setDraft] = useState("");
  return (
    <>
      <input id="item" aria-label="Item" value={draft} onChange={(event) => setDraft(event.target.value)} />
      <button
        id="add"
        onClick={() => {
          onAdd(draft);
          setDraft("");
        }}
      >
        Add
      </button>
    </>
  );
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
      <AddItem onAdd={(name) => setItems([...items, name])} />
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
```

**`AddItem`'s input, and what it gives back:**

| | what it is | example |
|---|---|---|
| input `props` | `onAdd`, a function to call with the new name | `(name) => setItems([...items, name])` |
| returns | the input and the Add button | |

- **The draft is `AddItem`'s state now.** Typing re-renders `AddItem`, and nothing above it: `OrderList` renders once while you type `flour`, and again only when Add changes the items.
- **`setDraft("")` after `onAdd(draft)`** empties the input for the next item.
- **`onAdd(draft)` still has the text**, even though the draft is about to be emptied: `draft` is a constant of this render (11.3's photo).
- **Keep state as close as possible to where it's used**, and move it up only as far as the components that need it share a parent. That second half is called **lifting state up**: `items` lives in `OrderList` because both the list and the Add button need it.

```check
page playground/react/list.html "(async () => { const type = async (text) => { const i = document.querySelector('#item'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, text); i.dispatchEvent(new Event('input', { bubbles: true })); await new Promise((r) => setTimeout(r, 50)); }; const add = async (text) => { await type(text); document.querySelector('#add').click(); await new Promise((r) => setTimeout(r, 50)); }; for (const t of ['s', 'su', 'sug', 'suga', 'sugar']) await type(t); const typing = document.title; document.querySelector('#add').click(); await new Promise((r) => setTimeout(r, 50)); return typing + '|' + document.querySelector('#count').textContent + '|' + document.querySelector('#item').value + '|'; })()" "1 renders|4 items||" server=vite errors=none label="typing sugar renders OrderList once, not per letter; Add adds it and empties the input"
```

Add *flour* a second time, with the browser's console open (F12). React says:

```text
Encountered two children with the same key, `flour`. Keys should be unique so that components maintain their identity across updates.
```

Two `Item`s now claim the same identity (11.2's keys), so React can't tell which is which. Your turn below fixes it at the source.

## How far up? {#how-far}

Too high, and too much is described again. Too low, and somebody who needs the state can't get it: data only goes down. So there's exactly one right place, and you can work it out. Write down the way from the top to each component that needs the state, and take the last one that both ways share:

```trace javascript The closest shared parent
const parent = { Toolbar: "App", Grid: "App", NameBox: "Toolbar", FormulaBar: "Toolbar", Cell: "Grid" };

function way(name) {
  const names = [name];
  while (parent[names[0]] !== undefined) names.unshift(parent[names[0]]);
  return names;
}

function owner(...users) {
  const ways = users.map(way);
  let last = null;
  for (let i = 0; ways.every((w) => w[i] !== undefined && w[i] === ways[0][i]); i++) last = ways[0][i];
  return last;
}

console.log("the draft:", owner("FormulaBar"));
console.log("the selected cell's name:", owner("NameBox", "FormulaBar"));
console.log("the selection:", owner("NameBox", "Cell"));
> Where would the status line's text live, if Toolbar and Grid both showed it?
```

The draft has one user, so it lives there. The selection is needed by the name box and by the cells, and the first component above both is `App`. That's where you'll put it in the next lesson.

```predict
question: Only the bar uses the draft today. Tomorrow the status line, which is directly in App, should show how long it is. What happens to the draft?
choice: The status line reads it from the bar
choice: It moves up into App
answer: It moves up into App
explain: Data doesn't go sideways. The closest parent of the two is App, so the draft must live there, and each letter then describes the whole app again. That's the price of the wish, and it's worth asking whether the status line needs it.
```

## Focus when the page opens {#focus}

The input should be ready to type into as soon as the page opens. Focusing is something done *to* the real DOM element, not a description of the page, so it needs two more hooks. This step adds them to `AddItem`:

```tsx file=playground/react/list.tsx
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

function Item({ name, onRemove }: { name: string; onRemove: () => void }) {
  return <li onClick={onRemove}>{name}</li>;
}

function AddItem({ onAdd }: { onAdd: (name: string) => void }) {
  const [draft, setDraft] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
  }, []);
  return (
    <>
      <input id="item" aria-label="Item" ref={input} value={draft} onChange={(event) => setDraft(event.target.value)} />
      <button
        id="add"
        onClick={() => {
          onAdd(draft);
          setDraft("");
        }}
      >
        Add
      </button>
    </>
  );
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
      <AddItem onAdd={(name) => setItems([...items, name])} />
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
```

| hook | gives | here |
|---|---|---|
| `useRef(null)` | an object, `{ current: … }`, that React keeps between renders, and that never re-renders anything when it changes | `input`, to hold the real `<input>` |
| `ref={input}` | React puts the real DOM element into `input.current` once it exists | the `<input>` element |
| `useEffect(fn, [])` | runs `fn` **after** React has updated the page; the `[]` means only after the first render | `input.current?.focus()` |

- **Why after?** During a render, the real `<input>` may not exist yet: the description is still being made. Effects run once the page matches it.
- **`[]` is the list of dependencies**: values the effect uses that could change. With none, it runs once; with `[draft]`, it would run after every render where `draft` changed.
- **`?.`** (5.2's optional chaining): `current` is `null` until the element exists.

```check
page playground/react/list.html "document.activeElement === null ? 'nothing' : document.activeElement.id" "item" server=vite errors=none label="the input has focus as soon as the page opens"
```

## When does an effect run? {#when}

The `[]` at the end looks like a detail, and it decides everything. After each render React compares the list with the one from last time. Is there a difference? Then the effect runs. No list at all means: don't compare, always run.

```trace javascript Three effects
const last = {};
function useEffect(name, dependencies) {
  const before = last[name];
  const same = before !== undefined && dependencies !== undefined
    && dependencies.every((value, i) => value === before[i]);
  last[name] = dependencies;
  return same ? "" : name;
}

function render(draft, count) {
  const ran = [
    useEffect("always"),
    useEffect("[]", []),
    useEffect("[draft]", [draft]),
  ];
  console.log("draft", JSON.stringify(draft), "count", count, "→", ran.filter(Boolean).join(", "));
}

render("", 3);
render("f", 3);
render("fl", 3);
render("fl", 4);
> Which effect belongs to "save the draft two seconds after the last key"?
```

Look at the second one. An empty list has nothing in it that could differ, so it's never different: it runs once. That isn't a special rule. It follows from the comparison.

```predict
question: useEffect(fn) stands there without a list. The page opens, and you type flour. How often does fn run?
answer: 6
explain: After each render: one when the page opens, one for each of the five letters. With [] it's 1, with [draft] it's 6 as well, since each letter changes the draft.
verify: node -e "console.log(1 + 'flour'.length)"
```

If you leave something out that the effect uses, it goes on working with the old photo. So the list isn't a choice of when it should run. It's a list of what the effect reads.

## Commit

```powershell
git add playground
git commit -m "Order list: adding items"
```

```check
git-clean
```

## Your turn: nothing empty, nothing twice

Clicking Add with an empty input adds an empty item, and adding a name that's already there makes two items with the same key. In `OrderList`, add a function `add(name)` that adds the name only if it isn't empty (spaces don't count) and isn't already on the list, and pass it to `AddItem`. Commit.

```hints
nudge: The check belongs where the items are: in `OrderList`, before `setItems`.
concept: `name.trim()` removes spaces from both ends, so `"  "` becomes `""`. `items.includes(name)` says whether it's on the list already. Only when the name passes both, call `setItems([...items, name])`.
shape: `function add(name: string): void { if (name.trim() !== "" && !items.includes(name)) { setItems([...items, name]); } }`, then `<AddItem onAdd={add} />`.
answer: ~~~tsx
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

function Item({ name, onRemove }: { name: string; onRemove: () => void }) {
  return <li onClick={onRemove}>{name}</li>;
}

function AddItem({ onAdd }: { onAdd: (name: string) => void }) {
  const [draft, setDraft] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
  }, []);
  return (
    <>
      <input id="item" aria-label="Item" ref={input} value={draft} onChange={(event) => setDraft(event.target.value)} />
      <button
        id="add"
        onClick={() => {
          onAdd(draft);
          setDraft("");
        }}
      >
        Add
      </button>
    </>
  );
}

// Counts how many times OrderList runs, in the tab's title. Only for the experiment.
let renders = 0;

function OrderList() {
  const [items, setItems] = useState(["flour", "butter", "eggs"]);
  renders++;
  document.title = `${renders} renders`;

  // An empty name, or one already on the list, isn't added: keys must stay unique.
  function add(name: string): void {
    if (name.trim() !== "" && !items.includes(name)) {
      setItems([...items, name]);
    }
  }

  return (
    <>
      <h1>Order list</h1>
      <p id="count">{items.length} items</p>
      <ul id="list">
        {items.map((name) => (
          <Item key={name} name={name} onRemove={() => setItems(items.filter((item) => item !== name))} />
        ))}
      </ul>
      <AddItem onAdd={add} />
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
page playground/react/list.html "(async () => { const type = async (text) => { const i = document.querySelector('#item'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, text); i.dispatchEvent(new Event('input', { bubbles: true })); await new Promise((r) => setTimeout(r, 50)); }; const add = async (text) => { await type(text); document.querySelector('#add').click(); await new Promise((r) => setTimeout(r, 50)); }; await add(''); await add('flour'); await add('sugar'); return document.querySelector('#count').textContent + '|' + [...document.querySelectorAll('#list li')].map((x) => x.textContent).join(','); })()" "4 items|flour,butter,eggs,sugar" server=vite errors=none label="an empty name and a second flour are ignored; sugar is added" -- In add, skip a name that's empty after trim, or already in items.
git-clean -- Commit it: git add playground, then git commit.
```
