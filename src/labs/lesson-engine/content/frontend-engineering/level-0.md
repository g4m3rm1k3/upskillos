---
series: frontend-engineering
level: 0
title: The Frontend Engineering Model
lang: javascript
---

# The Frontend Engineering Model

A web application frontend is a running JavaScript program that lives in the user's browser. It has a DOM, handles user events, manages state, communicates with a server, and must stay responsive while doing all of these things. Frontend engineering is the discipline of building this system well: with maintainable state, responsive UI, accessible interactions, and good performance.

This series focuses on the patterns and practices that distinguish professional frontend code from basic DOM manipulation: component thinking, state management, the render cycle, performance, and accessibility. By the end you will have a mental model for building robust browser applications that scales to large codebases.

## What a frontend application is

```text
A FRONTEND APPLICATION IS:
  A long-running JavaScript program that:
    1. Maintains STATE (what the user sees and has done)
    2. RENDERS that state to the DOM (what's on screen)
    3. Handles EVENTS (user input, network responses)
    4. Transitions STATE in response to events
    5. RE-RENDERS when state changes

THE CORE LOOP:
  State → Render → Event → New State → Re-render → Event → ...

  This is the fundamental cycle of every frontend framework:
    React: useState + useEffect
    Vue:   reactive data + watchers
    Svelte: $: reactive statements
    Angular: components + change detection
    Vanilla: manual DOM updates after event handlers

  Understanding this cycle is more important than knowing any specific framework.
  Frameworks are different implementations of the same pattern.
```

## State: the source of truth

```javascript
// WRONG: state scattered across DOM (the DOM IS the state)
function addItem() {
  const list = document.getElementById('item-list')
  const text = document.getElementById('item-input').value
  const li = document.createElement('li')
  li.textContent = text
  list.appendChild(li)
  // To know how many items exist: count DOM nodes!
  // To reset the list: clear the DOM!
  // The DOM is the source of truth → fragile, hard to test
}

// CORRECT: state in JavaScript objects, DOM derived from state
const state = {
  items: [],
  inputValue: '',
}

function addItem() {
  state.items.push(state.inputValue)
  state.inputValue = ''
  render(state)   // derive the DOM from state
}

function render(state) {
  document.getElementById('item-list').innerHTML =
    state.items.map(item => `<li>${escapeHtml(item)}</li>`).join('')
  document.getElementById('item-input').value = state.inputValue
}
```

**What this shows:**

```text
STATE MANAGEMENT PRINCIPLES:
  → State lives in JavaScript objects, NOT in the DOM
  → The DOM is derived from state (a view of state)
  → To change what the user sees: change state, then render
  → To know the current state of the app: read state objects, not DOM nodes

  WHY THIS MATTERS:
  → You can test state transitions without a browser (pure function tests)
  → You can serialize state (localStorage, server sync, undo/redo)
  → You can reproduce any UI state by setting state and rendering
  → Complex interactions are manageable: they are state transitions
```

**CS lens:** The state→render→event loop is the **model-view-controller** (MVC) pattern applied to single-page applications, with a reactive rendering layer. State is the model. The DOM is the view. Events are the controller. The key innovation in modern frameworks (React, Vue, Svelte) is **reactive rendering**: instead of manually calling `render()` after every state change, the framework observes state changes and re-renders automatically. The underlying principle — derive the view from the model — is the same.

## Component thinking

A large frontend application cannot be one function that renders everything. Components are the units of decomposition: each component owns a piece of the state and knows how to render itself.

```javascript
// A component: a function that renders a piece of state and handles its events
function createTodoItem(container, { text, done, onToggle, onDelete }) {
  const el = document.createElement('li')
  el.className = done ? 'done' : ''
  el.innerHTML = `
    <span>${escapeHtml(text)}</span>
    <button class="toggle">Toggle</button>
    <button class="delete">Delete</button>
  `

  el.querySelector('.toggle').onclick = onToggle
  el.querySelector('.delete').onclick = onDelete

  container.appendChild(el)

  return {
    update({ text, done }) {
      el.className = done ? 'done' : ''
      el.querySelector('span').textContent = text
    },
    destroy() {
      el.remove()
    },
  }
}
```

**What this shows:**

```text
COMPONENT INTERFACE PATTERN:
  Every component should have:
    create(container, props) → { update(newProps), destroy() }
    or: render(props) → HTML string (for simpler components)

  create: initialises the DOM, attaches event listeners
  update: updates the DOM in response to new props/state
  destroy: removes DOM, cleans up event listeners (prevents leaks)

  This mirrors what React (mount/update/unmount), Vue (created/updated/destroyed),
  and other frameworks provide as lifecycle hooks.
```

```check
A cart stores `items` and also `itemCount`. A bug report says the badge shows 3 while the cart lists 2. What's the design fix?
- [x] Store only `items` and compute the count from it when rendering :: Derived values that are stored separately drift out of sync; computed ones can't.
- [ ] Update `itemCount` in more places :: Every new code path is another chance to forget.
- [ ] Re-render the badge more often :: Rendering a wrong value faster doesn't fix it.
```

```check
What does "UI is a function of state" mean in practice?
- [ ] The UI must be written with functions, not classes :: It's about data flow, not syntax.
- [x] Given the same state, rendering always produces the same screen; to change the screen, change the state :: No code reaches into the page to patch it by hand.
- [ ] State must live inside the components :: Where state lives is a separate decision.
```

## The render cycle and performance

```javascript
// NAIVE: re-render everything on every state change
function render(state) {
  // Destroys and recreates ALL DOM nodes on every keystroke, click, etc.
  document.getElementById('app').innerHTML = buildHtml(state)
  // Problem: scroll position reset, focus lost, animations interrupted,
  //          expensive for large DOMs, accessibility announcements broken
}

// BETTER: update only what changed (targeted updates)
function render(prevState, nextState) {
  // Only update items that changed:
  if (prevState.title !== nextState.title) {
    document.getElementById('title').textContent = nextState.title
  }
  if (prevState.items !== nextState.items) {
    reconcileList(prevState.items, nextState.items)
  }
}

// FRAMEWORK APPROACH: virtual DOM diffing (React, Vue, Inferno)
// 1. Build a virtual tree of the new state (plain JS objects, not real DOM)
// 2. Diff the virtual tree against the previous virtual tree
// 3. Apply only the differences to the real DOM
// Result: minimal DOM mutations, automatic efficiency
```

**SE lens:** The progression from innerHTML replacement to targeted updates to virtual DOM is a tradeoff between simplicity and efficiency. innerHTML replacement is simple but inefficient (destroys all DOM state). Targeted updates are efficient but manual (you must track what changed). Virtual DOM is automatic and efficient but has framework overhead. For small applications, targeted updates are the best tradeoff. For large, complex applications with frequent re-renders, a virtual DOM framework (React, Vue) pays for its overhead. Choose the simplest approach that meets the performance requirement.

**Common mistakes:**
- Storing state in the DOM and reading it back — `const count = parseInt(el.textContent)` — the DOM is not the source of truth for state. If you need to know the current count, read `state.count`, not the DOM.
- Re-rendering on every event without checking if state actually changed — if the user presses a key that doesn't change any state, `render()` should be a no-op. Check `if (newState !== oldState)` before re-rendering.
- Not cleaning up event listeners when components are destroyed — event listeners keep references to component closures. Without cleanup, destroyed components leak memory and may cause bugs (firing events for removed DOM elements).

**Debug tip:** To understand frontend state bugs: open the browser console and inspect the state object directly. Add `window.appState = state` to make it globally accessible from the DevTools console. Then you can query `appState.items.length`, `appState.user`, etc., to verify that the state matches what you see on screen. If state is correct but the DOM looks wrong, the bug is in rendering. If state is wrong, the bug is in event handling.

## Challenge: state_machine

A form is `idle`, `submitting`, `success` or `error`, and only some moves make sense: you can't submit twice or succeed without submitting. Write `createFormStateMachine(initialState = 'idle')` driven by a **table** of transitions:

- `idle`: `submit` → `submitting`
- `submitting`: `resolve` → `success`, `reject` → `error`
- `success`: `reset` → `idle`
- `error`: `reset` → `idle`, `retry` → `submitting`

It returns:

- `getState()`, `canTransition(event)` and `transition(event)`, which returns the new state. An event the current state doesn't allow throws `Error('Invalid transition: submitting via submit')` and changes nothing. Only events in the table count; `toString`, which every object inherits, doesn't.
- `history`: a copy of `[{ from, to, event }]`.
- `subscribe(listener)`: the listener gets `{ from, to, event }` after each transition; it returns an unsubscribe function.

An unknown initial state throws `Error('Unknown state: flying')`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Put the table in a constant object: `{ idle: { submit: 'submitting' }, submitting: { resolve: 'success', reject: 'error' }, ... }`.
---
Look events up with `Object.hasOwn(TRANSITIONS[state], event)`: `'toString' in {}` is true, `Object.hasOwn({}, 'toString')` is false.
---
Make `history` a getter that returns copies: `get history() { return log.map((entry) => ({ ...entry })) }`.
```

```challenge javascript
function createFormStateMachine(initialState = 'idle') {
  // table-driven: getState, canTransition, transition, history, subscribe
}
```

```test
const machine = createFormStateMachine()
const seen = []
const unsubscribe = machine.subscribe((change) => seen.push(`${change.from}>${change.to}`))
machine.transition('submit'); machine.transition('reject')
assert machine.getState() === 'error' && machine.canTransition('retry') && machine.canTransition('reset') && !machine.canTransition('submit')
assert machine.transition('retry') === 'submitting' && seen.join() === 'idle>submitting,submitting>error,error>submitting'
let message = ''
try { machine.transition('submit') } catch (error) { message = error.message }
assert message === 'Invalid transition: submitting via submit' && machine.getState() === 'submitting' && machine.history.length === 3
unsubscribe(); machine.transition('resolve'); machine.history.push({ from: 'x' }); machine.history[0].to = 'hacked'
assert seen.length === 3 && machine.history.length === 4 && machine.history[0].to === 'submitting' && machine.history[3].to === 'success'
assert !machine.canTransition('toString') && !machine.canTransition('constructor')
let bad = ''
try { createFormStateMachine('flying') } catch (error) { bad = error.message }
assert bad === 'Unknown state: flying' && createFormStateMachine('error').canTransition('retry')
```

```solution
const TRANSITIONS = {
  idle: { submit: 'submitting' },
  submitting: { resolve: 'success', reject: 'error' },
  success: { reset: 'idle' },
  error: { reset: 'idle', retry: 'submitting' },
}

function createFormStateMachine(initialState = 'idle') {
  if (!Object.hasOwn(TRANSITIONS, initialState)) throw new Error(`Unknown state: ${initialState}`)
  let state = initialState
  const log = []
  const listeners = new Set()

  const allowed = (event) => Object.hasOwn(TRANSITIONS[state], event)

  return {
    getState: () => state,
    canTransition: allowed,
    transition(event) {
      if (!allowed(event)) throw new Error(`Invalid transition: ${state} via ${event}`)
      const entry = { from: state, to: TRANSITIONS[state][event], event }
      state = entry.to
      log.push(entry)
      listeners.forEach((listener) => listener({ ...entry }))
      return state
    },
    get history() {
      return log.map((entry) => ({ ...entry }))
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
```

## Challenge: keyed_render

Write `renderList(container, items)`, a render function you can call again whenever the state changes, the way a framework re-renders. `items` is `[{ id, text, done }]`.

- No items: the container holds exactly one `<p class="empty">Nothing here yet</p>`.
- Otherwise: exactly one `<ul>` with one `<li data-id="...">` per item, in order, its text set with `textContent` and class `done` when `done` is true.
- Calling it again must **update** the page, not add to it. Keep the same `<ul>`, and keep the same `<li>` element for an id that's still there, even if it moved or its text changed: that's what keys do in React and Vue, and why focus, selection and animations survive a re-render. Remove the elements of ids that are gone.

The tests compare element identities across renders.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Reuse the list: `let list = container.querySelector(':scope > ul')`; create it (and `replaceChildren(list)`) only when it's missing.
---
Index the existing items by id: `new Map([...list.children].map((li) => [li.dataset.id, li]))`. `dataset` values are strings, so look up `String(item.id)`.
---
Build the new order (reusing or creating each `<li>`), then `list.replaceChildren(...next)`: existing elements are moved, not copied, and leftovers are dropped.
```

```challenge javascript
function renderList(container, items) {
  // empty message, or one <ul> whose <li> elements are reused by id
}
```

```test
document.body.innerHTML = '<div id="app"></div>'
const app = document.querySelector('#app')
renderList(app, [])
assert app.children.length === 1 && app.querySelector('p.empty').textContent === 'Nothing here yet'
renderList(app, [{ id: 1, text: 'Buy milk' }, { id: 2, text: '<b>Read</b>', done: true }])
const list = app.querySelector('ul'); const second = app.querySelector('[data-id="2"]')
assert app.children.length === 1 && list.children.length === 2 && second.classList.contains('done') && app.querySelector('b') === null && second.textContent === '<b>Read</b>'
renderList(app, [{ id: 3, text: 'Call Bo' }, { id: 2, text: 'Read a book', done: false }])
assert app.querySelector('ul') === list && app.querySelector('[data-id="2"]') === second && second.textContent === 'Read a book' && !second.classList.contains('done')
assert [...list.children].map((li) => li.dataset.id).join() === '3,2' && app.querySelector('[data-id="1"]') === null
renderList(app, [{ id: 3, text: 'Call Bo' }, { id: 2, text: 'Read a book' }])
assert app.querySelectorAll('li').length === 2 && app.querySelectorAll('ul').length === 1 && app.querySelector('p.empty') === null
renderList(app, [])
assert app.querySelector('ul') === null && app.querySelectorAll('p.empty').length === 1
```

```solution
function renderList(container, items) {
  if (items.length === 0) {
    const empty = document.createElement('p')
    empty.className = 'empty'
    empty.textContent = 'Nothing here yet'
    container.replaceChildren(empty)
    return
  }

  let list = container.querySelector(':scope > ul')
  if (!list) {
    list = document.createElement('ul')
    container.replaceChildren(list)
  }

  const existing = new Map([...list.children].map((li) => [li.dataset.id, li]))
  const next = items.map((item) => {
    const li = existing.get(String(item.id)) ?? document.createElement('li')
    li.dataset.id = item.id
    if (li.textContent !== item.text) li.textContent = item.text
    li.classList.toggle('done', Boolean(item.done))
    return li
  })
  list.replaceChildren(...next)
}
```
