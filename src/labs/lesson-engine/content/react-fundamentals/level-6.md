---
series: react-fundamentals
level: 6
title: Reducers and Context
lang: jsx
---

# Reducers and Context

As a component grows, two problems show up. Its state logic spreads across many event handlers, each doing its own `setX(...)`, until nobody can say what a click actually does. And data needed deep in the tree has to be passed through every component in between, which is called **prop drilling**. `useReducer` fixes the first problem: all the update logic lives in one pure function. Context fixes the second: a value is provided once and read wherever it's needed. Together they give a small, testable "store" without any library.

## useReducer: All the Updates in One Place

```jsx
import { useReducer } from 'react'

function counterReducer(state, action) {
  switch (action.type) {
    case 'add':
      return { ...state, count: state.count + action.by }
    case 'reset':
      return { ...state, count: 0 }
    case 'setStep':
      return { ...state, step: action.step }
    default:
      throw new Error('Unknown action: ' + action.type)
  }
}

export default function App() {
  const [state, dispatch] = useReducer(counterReducer, { count: 0, step: 1 })
  return (
    <div>
      <p>Count: {state.count} (step {state.step})</p>
      <button onClick={() => dispatch({ type: 'add', by: state.step })}>Add</button>
      <button onClick={() => dispatch({ type: 'add', by: -state.step })}>Subtract</button>
      <button onClick={() => dispatch({ type: 'setStep', step: state.step === 1 ? 5 : 1 })}>Toggle step</button>
      <button onClick={() => dispatch({ type: 'reset' })}>Reset</button>
    </div>
  )
}
```

```output
Count: 0 (step 1)
Add Subtract Toggle step Reset
```

**Walkthrough:**

- A **reducer** is a function `(state, action) => newState`. An **action** is a plain object describing what happened, by convention with a `type`.
- Event handlers no longer change state; they `dispatch` an action. React calls the reducer with the current state and the action, and renders with what it returns.
- The reducer must be **pure**: no fetching, no timers, no changing `state` in place. It returns a new object built from the old one. That purity is what makes it easy to test: call it with a state and an action, and check what comes back. No rendering needed.
- `default: throw` makes a typo in an action type fail loudly instead of silently doing nothing.
- Use `useState` for a few independent values. Reach for `useReducer` when several values change together, or when the same kinds of change come from many places.

## A Reducer for a List

```jsx
import { useReducer } from 'react'

let nextId = 3
function tasksReducer(tasks, action) {
  switch (action.type) {
    case 'added':
      return [...tasks, { id: nextId++, text: action.text, done: false }]
    case 'toggled':
      return tasks.map(t => (t.id === action.id ? { ...t, done: !t.done } : t))
    case 'deleted':
      return tasks.filter(t => t.id !== action.id)
    default:
      throw new Error('Unknown action: ' + action.type)
  }
}

const start = [{ id: 1, text: 'Read the docs', done: true }, { id: 2, text: 'Build it', done: false }]
console.log(tasksReducer(start, { type: 'toggled', id: 2 }).map(t => t.done).join(','))
console.log(start.map(t => t.done).join(','))

export default function App() {
  const [tasks, dispatch] = useReducer(tasksReducer, start)
  return (
    <ul>
      {tasks.map(t => (
        <li key={t.id} onClick={() => dispatch({ type: 'toggled', id: t.id })}>
          {t.done ? '✓ ' : '○ '}{t.text}
        </li>
      ))}
    </ul>
  )
}
```

```output
✓ Read the docs
○ Build it
true,true
true,false
```

**Walkthrough:**

- The two `console.log` lines call the reducer directly, outside React. The first shows the new list, with both done. The second shows the original list is **unchanged**. That's the reducer being pure.
- Action names in the past tense (`added`, `toggled`) describe **what happened**, not how to change state. The reducer decides what that means for the data. One action can update several things at once.
- `nextId++` breaks purity slightly: calling the reducer twice gives different ids. Real code often creates the id in the event handler and puts it in the action instead.

## Context: Skip the Middlemen

```jsx
import { createContext, useContext, useState } from 'react'

const ThemeContext = createContext('light')

function Toolbar() {
  return <div><ThemedButton label="Save" /></div> // doesn't know or care about the theme
}

function ThemedButton({ label }) {
  const theme = useContext(ThemeContext)
  return <button className={theme}>{label} ({theme})</button>
}

export default function App() {
  const [theme, setTheme] = useState('dark')
  return (
    <ThemeContext.Provider value={theme}>
      <Toolbar />
      <button onClick={() => setTheme(t => (t === 'dark' ? 'light' : 'dark'))}>Switch</button>
      <ThemedButton label="Outside the toolbar" />
    </ThemeContext.Provider>
  )
}
```

```output
Save (dark) Switch Outside the toolbar (dark)
```

**Walkthrough:**

- `createContext('light')` makes a context with a **default**, used only by components that have no Provider above them.
- `<ThemeContext.Provider value={theme}>` makes `theme` available to everything inside it, at any depth. `Toolbar` passes nothing down, yet the button inside it reads the value with `useContext(ThemeContext)`.
- When the Provider's `value` changes, every component that reads that context renders again. Click **Switch** and both buttons change.
- Context is for values many components need: the theme, the signed-in user, the language, a store's `dispatch`. For data two levels down, plain props are clearer, because you can see where they come from.

```check
A component calls `useContext(CartContext)` but is rendered outside any `CartContext.Provider`. What does it get?
- [ ] An error thrown by React :: React doesn't throw. It quietly uses the default, which is why custom hooks often check for it and throw their own clear error.
- [x] The default value passed to `createContext(...)` :: Without a Provider above it, a component reads the context's default.
- [ ] `undefined` always :: Only if the default itself was `undefined`, as with `createContext()` and no argument.
```

## Challenge: cart_reducer

Write the pure function `cartReducer(state, action)`. State is `{ items: [{ id, name, price, qty }], code: null, error: null }`. Actions:

- `{ type: 'added', item: { id, name, price } }`: add it with `qty` 1, or add 1 to the `qty` of the item with that id;
- `{ type: 'removed', id }`: remove that item;
- `{ type: 'qtySet', id, qty }`: set its quantity. A `qty` of 0 or less removes it;
- `{ type: 'codeApplied', code }`: `'SAVE10'` sets `code` and clears `error`; any other code leaves `code` as it was and sets `error` to `Unknown code`;
- `{ type: 'cleared' }`: back to no items, no code, no error;
- any other type: throw an `Error`.

Also write `cartTotal(state)`: the sum of `price × qty`, minus 10% when the code is `SAVE10`, rounded to cents.

The tests freeze every state they pass in, so changing one in place makes your result wrong.

```hint
Use a `switch` on `action.type`, and build every result with `{ ...state, items: ... }`. For `added`: `state.items.some(i => i.id === action.item.id) ? state.items.map(...) : [...state.items, { ...action.item, qty: 1 }]`.
---
`qtySet`: `action.qty <= 0 ? state.items.filter(...) : state.items.map(i => (i.id === action.id ? { ...i, qty: action.qty } : i))`.
---
`cartTotal`: `const sum = state.items.reduce((s, i) => s + i.price * i.qty, 0)`, then `Math.round((state.code === 'SAVE10' ? sum * 0.9 : sum) * 100) / 100`.
```

```challenge
function cartReducer(state, action) {
  return state
}

function cartTotal(state) {
  return 0
}
```

```test
const deepFreeze = o => { Object.values(o).forEach(v => v && typeof v === 'object' && deepFreeze(v)); return Object.freeze(o) }
const run = (state, ...actions) => actions.reduce((s, a) => cartReducer(deepFreeze(s), a), state)
const empty = { items: [], code: null, error: null }
const pen = { id: 'p', name: 'Pen', price: 1.25 }, book = { id: 'b', name: 'Book', price: 12 }
const s1 = run(empty, { type: 'added', item: pen }, { type: 'added', item: book }, { type: 'added', item: pen })
assert JSON.stringify(s1.items.map(i => [i.id, i.qty])) === '[["p",2],["b",1]]' && empty.items.length === 0 && cartTotal(s1) === 14.5
const s2 = run(s1, { type: 'qtySet', id: 'b', qty: 3 }, { type: 'qtySet', id: 'p', qty: 0 })
assert JSON.stringify(s2.items.map(i => [i.id, i.qty])) === '[["b",3]]' && cartTotal(s2) === 36
const s3 = run(s2, { type: 'codeApplied', code: 'FREE' })
const s4 = run(s3, { type: 'codeApplied', code: 'SAVE10' }, { type: 'added', item: pen })
assert s3.error === 'Unknown code' && s3.code === null && s4.code === 'SAVE10' && s4.error === null && cartTotal(s4) === 33.53
assert JSON.stringify(run(s4, { type: 'removed', id: 'b' }).items.map(i => i.id)) === '["p"]' && JSON.stringify(run(s4, { type: 'cleared' })) === JSON.stringify(empty)
const s5 = run(s4, { type: 'codeApplied', code: 'BOGUS' })
assert s5.code === 'SAVE10' && s5.error === 'Unknown code' && cartTotal(s5) === 33.53
assert (() => { try { cartReducer(empty, { type: 'teleported' }); return false } catch (e) { return e instanceof Error } })()
```

```solution
function cartReducer(state, action) {
  switch (action.type) {
    case 'added': {
      const exists = state.items.some(i => i.id === action.item.id)
      const items = exists
        ? state.items.map(i => (i.id === action.item.id ? { ...i, qty: i.qty + 1 } : i))
        : [...state.items, { ...action.item, qty: 1 }]
      return { ...state, items }
    }
    case 'removed':
      return { ...state, items: state.items.filter(i => i.id !== action.id) }
    case 'qtySet':
      return {
        ...state,
        items: action.qty <= 0
          ? state.items.filter(i => i.id !== action.id)
          : state.items.map(i => (i.id === action.id ? { ...i, qty: action.qty } : i)),
      }
    case 'codeApplied':
      return action.code === 'SAVE10' ? { ...state, code: 'SAVE10', error: null } : { ...state, error: 'Unknown code' }
    case 'cleared':
      return { items: [], code: null, error: null }
    default:
      throw new Error('Unknown action: ' + action.type)
  }
}

function cartTotal(state) {
  const sum = state.items.reduce((s, i) => s + i.price * i.qty, 0)
  return Math.round((state.code === 'SAVE10' ? sum * 0.9 : sum) * 100) / 100
}
```

## Challenge: theme_provider

Write `ThemeProvider({ children, initial = 'light' })` and the hook `useTheme()`, which returns `{ theme, toggle }`:

- `theme` is `'light'` or `'dark'`; `toggle()` switches it for **every** component under the provider;
- `useTheme()` used outside a `ThemeProvider` throws `new Error('useTheme must be used inside ThemeProvider')`.

Two consumers are given, a `ThemeToggle` button and a `Panel`. The tests render them in different places.

```hint
`const ThemeContext = createContext(null)`. A `null` default lets `useTheme` tell "no provider" apart from a real value.
---
In the provider: `const [theme, setTheme] = useState(initial)` and `<ThemeContext.Provider value={{ theme, toggle: () => setTheme(t => (t === 'light' ? 'dark' : 'light')) }}>`.
---
`function useTheme() { const ctx = useContext(ThemeContext); if (!ctx) throw new Error('useTheme must be used inside ThemeProvider'); return ctx }`.
```

```challenge
import { createContext, useContext, useState } from 'react'

function ThemeProvider({ children, initial = 'light' }) {
  return children
}

function useTheme() {
  return { theme: 'light', toggle: () => {} }
}

function ThemeToggle() {
  const { theme, toggle } = useTheme()
  return <button onClick={toggle}>Theme: {theme}</button>
}

function Panel({ title }) {
  const { theme } = useTheme()
  return <section className={'panel ' + theme}>{title}</section>
}
```

```test
const app = render(<ThemeProvider><div><Panel title="A" /><div><div><Panel title="B" /></div></div></div><ThemeToggle /></ThemeProvider>)
const classes = c => [...c.querySelectorAll('section')].map(s => s.className).join('|')
assert classes(app) === 'panel light|panel light' && textOf(app.querySelector('button')) === 'Theme: light'
const other = render(<ThemeProvider initial="dark"><Panel title="C" /></ThemeProvider>)
assert classes(other) === 'panel dark' && classes(app) === 'panel light|panel light'
click(app.querySelector('button'))
assert classes(app) === 'panel dark|panel dark' && textOf(app.querySelector('button')) === 'Theme: dark'
click(app.querySelector('button'))
assert classes(other) === 'panel dark' && classes(app) === 'panel light|panel light'
console.error = () => {}
let thrown = null
try { render(<Panel title="lonely" />) } catch (e) { thrown = e }
assert thrown !== null && thrown.message === 'useTheme must be used inside ThemeProvider'
```

```solution
import { createContext, useContext, useState } from 'react'

const ThemeContext = createContext(null)

function ThemeProvider({ children, initial = 'light' }) {
  const [theme, setTheme] = useState(initial)
  const toggle = () => setTheme(t => (t === 'light' ? 'dark' : 'light'))
  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>
}

function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider')
  return ctx
}

function ThemeToggle() {
  const { theme, toggle } = useTheme()
  return <button onClick={toggle}>Theme: {theme}</button>
}

function Panel({ title }) {
  const { theme } = useTheme()
  return <section className={'panel ' + theme}>{title}</section>
}
```

## Challenge: notifications

Build a small notification system from a reducer and a context:

- `NotificationsProvider({ children })` keeps a list of notifications `{ id, text }`, managed by a reducer;
- `useNotify()` returns a function `notify(text)` that adds one. Ids are 1, 2, 3… in order of creation;
- each notification disappears by itself after **3000 ms**, and at most **3** are kept: adding a fourth drops the oldest;
- `Notifications()` renders `<ul className="toasts">` with one `<li>` per notification, oldest first. Each has its text and a `<button>×</button>` that dismisses it at once.

The tests use fake timers.

```hint
Reducer actions: `{ type: 'added', id, text }` keeps `[...list, { id, text }].slice(-3)`, and `{ type: 'dismissed', id }` filters it out. Create the id in `notify` (a counter in `useRef`, or a module variable reset per provider), not in the reducer.
---
Give the context `{ list, notify, dismiss }`. `notify` dispatches `added`, then `setTimeout(() => dismiss(id), 3000)`. Dismissing an id that's already gone does nothing, which is what a pure `filter` does anyway.
---
`useNotify = () => useContext(Ctx).notify`. `Notifications` reads `list` and `dismiss` from the same context.
```

```challenge
import { createContext, useContext, useReducer, useRef } from 'react'

function NotificationsProvider({ children }) {
  return children
}

function useNotify() {
  return () => {}
}

function Notifications() {
  return <ul className="toasts"></ul>
}
```

```test
const clock = useFakeTimers()
function Sender() { const notify = useNotify(); return <button className="send" onClick={() => notify('Saved ' + Date.now())}>Send</button> }
const app = render(<NotificationsProvider><Sender /><div><Notifications /></div></NotificationsProvider>)
const texts = () => [...app.querySelectorAll('.toasts li')].map(li => li.firstChild.textContent).join('|')
const send = () => click(app.querySelector('.send'))
send(); clock.advance(1000); send()
const base = Date.now() - 1000
assert texts() === `Saved ${base}|Saved ${base + 1000}`
clock.advance(2000)
assert texts() === `Saved ${base + 1000}`
send(); send(); send()
assert texts() === Array(3).fill(`Saved ${base + 3000}`).join('|')
click(app.querySelectorAll('.toasts li button')[0])
assert app.querySelectorAll('.toasts li').length === 2
clock.advance(3000)
assert app.querySelectorAll('.toasts li').length === 0 && clock.pending() === 0
```

```solution
import { createContext, useContext, useReducer, useRef } from 'react'

const Ctx = createContext(null)

function reducer(list, action) {
  switch (action.type) {
    case 'added':
      return [...list, { id: action.id, text: action.text }].slice(-3)
    case 'dismissed':
      return list.filter(n => n.id !== action.id)
    default:
      throw new Error('Unknown action: ' + action.type)
  }
}

function NotificationsProvider({ children }) {
  const [list, dispatch] = useReducer(reducer, [])
  const nextId = useRef(1)
  const dismiss = id => dispatch({ type: 'dismissed', id })
  const notify = text => {
    const id = nextId.current++
    dispatch({ type: 'added', id, text })
    setTimeout(() => dismiss(id), 3000)
    return id
  }
  return <Ctx.Provider value={{ list, notify, dismiss }}>{children}</Ctx.Provider>
}

function useNotify() {
  return useContext(Ctx).notify
}

function Notifications() {
  const { list, dismiss } = useContext(Ctx)
  return (
    <ul className="toasts">
      {list.map(n => (
        <li key={n.id}>{n.text}<button onClick={() => dismiss(n.id)}>×</button></li>
      ))}
    </ul>
  )
}
```
