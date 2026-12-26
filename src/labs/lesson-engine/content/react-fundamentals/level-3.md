---
series: react-fundamentals
level: 3
title: Component Composition and Custom Hooks
lang: jsx
---

# Component Composition and Custom Hooks

React gives you two ways to reuse things. To reuse **what something looks like**, you compose components: a component that wraps others, passed in as `children`. To reuse **behaviour**, meaning state plus effects plus the logic around them, you write a **custom hook**. This level also covers the question every React app runs into: two components need the same state, so where does it live?

## children: Components That Wrap Others

```jsx
function Card({ title, footer, children }) {
  return (
    <section className="card">
      <h3>{title}</h3>
      <div className="body">{children}</div>
      {footer && <footer>{footer}</footer>}
    </section>
  )
}

export default function App() {
  return (
    <div>
      <Card title="Welcome" footer={<button>Got it</button>}>
        <p>This text is the card's children.</p>
      </Card>
      <Card title="Stats">
        <ul>
          <li>3 lessons done</li>
        </ul>
      </Card>
    </div>
  )
}
```

```output
Welcome
This text is the card's children.
Got it
Stats
3 lessons done
```

**Walkthrough:**

- Whatever you write between `<Card>` and `</Card>` arrives as the `children` prop. `Card` decides **where** it goes, without knowing **what** it is.
- Any prop can hold elements, not just `children`: `footer={<button>Got it</button>}` is a second slot. `Card` renders the footer only if one was given.
- This is how React apps build layouts, dialogs, panels and tabs: generic containers with slots, filled in by the code that uses them. It replaces most of what other frameworks use inheritance for.

## Lifting State Up

Two siblings can't read each other's state. When both need the same value, move the state to their closest common parent and pass down the value, plus a function to change it.

```jsx
import { useState } from 'react'

function Panel({ title, open, onShow, children }) {
  return (
    <div>
      <button aria-expanded={open} onClick={onShow}>{title}</button>
      {open && <p>{children}</p>}
    </div>
  )
}

export default function App() {
  const [openIndex, setOpenIndex] = useState(0) // the parent owns which panel is open
  return (
    <div>
      <Panel title="About" open={openIndex === 0} onShow={() => setOpenIndex(0)}>
        A self-paced course.
      </Panel>
      <Panel title="Pricing" open={openIndex === 1} onShow={() => setOpenIndex(1)}>
        Free, forever.
      </Panel>
    </div>
  )
}
```

```output
About
A self-paced course.
Pricing
```

**Walkthrough:**

- If each `Panel` had its own `open` state, both could be open at once, and neither could close the other.
- Lifting the state into `App` gives one source of truth: `openIndex`. Each `Panel` becomes **controlled**: it shows what its props say and reports clicks through `onShow`, the same pattern as a controlled `<input>` with `value` and `onChange`.
- Data flows **down** through props; events flow **up** through callback props. That one-way flow is what makes a React app traceable: to find out why something shows, follow the props upward.
- `aria-expanded` tells screen readers whether a panel is open. JSX passes `aria-*` attributes straight through to the HTML.

```check
A `SearchBar` and a `ResultsList` are siblings under `Page`. The list must filter by the text typed in the bar. Where should the query state live?
- [ ] In `SearchBar`, which passes it to `ResultsList` directly :: Siblings can't pass props to each other. Props only go from a parent to its children.
- [x] In `Page`: it passes `query` and `onQueryChange` to `SearchBar`, and `query` to `ResultsList` :: The closest common parent owns shared state, and both children read it through props.
- [ ] In both, kept in sync with a `useEffect` in each :: Two copies of the same state drift apart. That is exactly the problem lifting state solves.
```

## Custom Hooks: Reusing Behaviour

A custom hook is a function whose name starts with `use` and that calls other hooks. It shares **logic**, not state: each component that calls it gets its own state.

```jsx
import { useState } from 'react'

function useToggle(initial = false) {
  const [on, setOn] = useState(initial)
  const toggle = () => setOn(v => !v)
  return [on, toggle]
}

function useCounter({ min = -Infinity, max = Infinity } = {}) {
  const [n, setN] = useState(0)
  const clamp = v => Math.min(max, Math.max(min, v))
  return { n, inc: () => setN(v => clamp(v + 1)), dec: () => setN(v => clamp(v - 1)) }
}

export default function App() {
  const [dark, toggleDark] = useToggle()
  const [sound, toggleSound] = useToggle(true)
  const votes = useCounter({ min: 0, max: 3 })
  return (
    <div>
      <button onClick={toggleDark}>Dark mode: {dark ? 'on' : 'off'}</button>
      <button onClick={toggleSound}>Sound: {sound ? 'on' : 'off'}</button>
      <p>
        <button onClick={votes.dec}>-</button> {votes.n} votes <button onClick={votes.inc}>+</button>
      </p>
    </div>
  )
}
```

```output
Dark mode: off Sound: on
- 0 votes +
```

**Walkthrough:**

- `useToggle()` is called twice, so there are two separate booleans. A hook is a recipe for state, not a shared box.
- It returns whatever shape is handiest. An array `[on, toggle]` lets each caller pick names, as `useState` does. An object `{ n, inc, dec }` suits a hook that returns many things.
- Hooks inside a custom hook follow the same rules: call them at the top level, in the same order every render. The `use` prefix is how React's tools know to check those rules inside your function.
- Custom hooks are where effects usually belong too. A component reads better as `const user = useUser(id)` than with the fetch-and-ignore code of Level 2 written out inline.

## Challenge: useFormState

Write the hook `useForm(initialValues, validate)`. A sign-up form below uses it. Don't change the form: make the hook do what the form expects.

- `values`: the current field values, starting from `initialValues`.
- `errors`: the result of `validate(values)`, recomputed on every render. It is an object with a message for each invalid field.
- `touched`: an object marking fields the user has left (blurred) at least once.
- `handleChange(e)` stores `e.target.value` under `e.target.name`. `handleBlur(e)` marks `e.target.name` as touched.
- `handleSubmit(onSubmit)` returns an event handler. The handler prevents the default, marks **every** field as touched, and calls `onSubmit(values)` only if there are no errors.
- `reset()` goes back to `initialValues`, with nothing touched.

The form shows a field's error only once that field is touched.

```hint
Keep two pieces of state: `values` and `touched`. Compute `errors` while rendering, `const errors = validate(values)`: it's derived, so it needs no state of its own (Level 2).
---
`handleChange = e => setValues(v => ({ ...v, [e.target.name]: e.target.value }))`. Square brackets in an object literal use a variable's value as the key.
---
`handleSubmit = onSubmit => e => { e.preventDefault(); setTouched(Object.fromEntries(Object.keys(values).map(k => [k, true]))); if (Object.keys(errors).length === 0) onSubmit(values) }`.
```

```challenge
import { useState } from 'react'

function useForm(initialValues, validate) {
  return {
    values: initialValues,
    errors: {},
    touched: {},
    handleChange: () => {},
    handleBlur: () => {},
    handleSubmit: onSubmit => e => e.preventDefault(),
    reset: () => {},
  }
}

function SignupForm({ onSubmit }) {
  const validate = v => {
    const e = {}
    if (!v.email.includes('@')) e.email = 'Enter a valid email'
    if (v.password.length < 8) e.password = 'At least 8 characters'
    return e
  }
  const f = useForm({ email: '', password: '' }, validate)
  return (
    <form onSubmit={f.handleSubmit(onSubmit)}>
      <input name="email" value={f.values.email} onChange={f.handleChange} onBlur={f.handleBlur} />
      {f.touched.email && f.errors.email && <p className="err email">{f.errors.email}</p>}
      <input name="password" value={f.values.password} onChange={f.handleChange} onBlur={f.handleBlur} />
      {f.touched.password && f.errors.password && <p className="err password">{f.errors.password}</p>}
      <button type="submit">Sign up</button>
      <button type="button" onClick={f.reset}>Reset</button>
    </form>
  )
}
```

```test
const sent = []
const s = render(<SignupForm onSubmit={v => sent.push(v)} />)
const email = () => s.querySelector('[name=email]'), pw = () => s.querySelector('[name=password]')
typeInto(email(), 'ada')
assert email().value === 'ada' && s.querySelectorAll('.err').length === 0
email().dispatchEvent(new FocusEvent('focusout', { bubbles: true })); await settle(0)
assert textOf(s.querySelector('.err.email')) === 'Enter a valid email' && s.querySelector('.err.password') === null
submit(s.querySelector('form'))
assert sent.length === 0 && textOf(s.querySelector('.err.password')) === 'At least 8 characters'
typeInto(email(), 'ada@example.com'); typeInto(pw(), 'correct horse')
submit(s.querySelector('form'))
assert sent.length === 1 && sent[0].email === 'ada@example.com' && sent[0].password === 'correct horse' && s.querySelectorAll('.err').length === 0
click(byText(s, 'Reset', 'button')); typeInto(pw(), 'short')
assert email().value === '' && pw().value === 'short' && s.querySelectorAll('.err').length === 0
```

```solution
import { useState } from 'react'

function useForm(initialValues, validate) {
  const [values, setValues] = useState(initialValues)
  const [touched, setTouched] = useState({})
  const errors = validate(values)

  const handleChange = e => setValues(v => ({ ...v, [e.target.name]: e.target.value }))
  const handleBlur = e => setTouched(t => ({ ...t, [e.target.name]: true }))
  const handleSubmit = onSubmit => e => {
    e.preventDefault()
    setTouched(Object.fromEntries(Object.keys(values).map(k => [k, true])))
    if (Object.keys(errors).length === 0) onSubmit(values)
  }
  const reset = () => {
    setValues(initialValues)
    setTouched({})
  }
  return { values, errors, touched, handleChange, handleBlur, handleSubmit, reset }
}

function SignupForm({ onSubmit }) {
  const validate = v => {
    const e = {}
    if (!v.email.includes('@')) e.email = 'Enter a valid email'
    if (v.password.length < 8) e.password = 'At least 8 characters'
    return e
  }
  const f = useForm({ email: '', password: '' }, validate)
  return (
    <form onSubmit={f.handleSubmit(onSubmit)}>
      <input name="email" value={f.values.email} onChange={f.handleChange} onBlur={f.handleBlur} />
      {f.touched.email && f.errors.email && <p className="err email">{f.errors.email}</p>}
      <input name="password" value={f.values.password} onChange={f.handleChange} onBlur={f.handleBlur} />
      {f.touched.password && f.errors.password && <p className="err password">{f.errors.password}</p>}
      <button type="submit">Sign up</button>
      <button type="button" onClick={f.reset}>Reset</button>
    </form>
  )
}
```

## Challenge: accordion

Write `Accordion({ items, allowMany = false })`, where `items` is an array of `{ title, body }`:

- each item renders a `<button>` with its title, and its `body` in a `<div className="panel">` only while the item is open;
- each button's `aria-expanded` is `"true"` or `"false"` to match;
- clicking a closed item opens it, and clicking an open item closes it;
- without `allowMany`, opening one item closes any other; with `allowMany`, several can be open at once;
- everything starts closed.

```hint
One piece of state covers both modes: an array of open indexes, `useState([])`.
---
Clicking index `i`: if it's open, `open.filter(x => x !== i)`; if not, `allowMany ? [...open, i] : [i]`.
---
`aria-expanded={isOpen}` renders `aria-expanded="true"` or `"false"`: React turns the boolean into the string the attribute needs.
```

```challenge
import { useState } from 'react'

function Accordion({ items, allowMany = false }) {
  return (
    <div>
      {items.map(item => <button key={item.title}>{item.title}</button>)}
    </div>
  )
}
```

```test
const items = [{ title: 'One', body: 'First body' }, { title: 'Two', body: 'Second body' }, { title: 'Three', body: 'Third body' }]
const a = render(<Accordion items={items} />)
const panels = c => [...c.querySelectorAll('.panel')].map(p => p.textContent).join('|')
const btn = (c, t) => byText(c, t, 'button')
assert panels(a) === '' && btn(a, 'One').getAttribute('aria-expanded') === 'false'
click(btn(a, 'Two'))
assert panels(a) === 'Second body' && btn(a, 'Two').getAttribute('aria-expanded') === 'true'
click(btn(a, 'One'))
assert panels(a) === 'First body' && btn(a, 'Two').getAttribute('aria-expanded') === 'false'
click(btn(a, 'One'))
assert panels(a) === '' && btn(a, 'One').getAttribute('aria-expanded') === 'false'
const m = render(<Accordion items={items} allowMany />)
click(btn(m, 'Three')); click(btn(m, 'One')); click(btn(m, 'Two')); click(btn(m, 'Three'))
assert panels(m) === 'First body|Second body' && btn(m, 'Three').getAttribute('aria-expanded') === 'false'
```

```solution
import { useState } from 'react'

function Accordion({ items, allowMany = false }) {
  const [open, setOpen] = useState([])
  const toggle = i =>
    setOpen(o => (o.includes(i) ? o.filter(x => x !== i) : allowMany ? [...o, i] : [i]))
  return (
    <div>
      {items.map((item, i) => {
        const isOpen = open.includes(i)
        return (
          <div key={item.title}>
            <button aria-expanded={isOpen} onClick={() => toggle(i)}>{item.title}</button>
            {isOpen && <div className="panel">{item.body}</div>}
          </div>
        )
      })}
    </div>
  )
}
```

## Challenge: use_undoable

Write the hook `useUndoable(initial)`, returning `{ value, set, undo, redo, canUndo, canRedo }`:

- `set(v)` makes `v` the current value and remembers the old one, so it can be undone. A new `set` after some undos throws away the values that could have been redone;
- `undo()` goes back one step and `redo()` forward one step. Each does nothing when there's nowhere to go;
- `canUndo` and `canRedo` say whether they would do anything.

A small editor that uses the hook is given; the tests drive it.

```hint
Keep the whole history in one state object: `{ past: [], present: initial, future: [] }`. One object means undo can move a value from `past` to `present` to `future` in a single update.
---
`set(v)`: `{ past: [...past, present], present: v, future: [] }`. `undo()`: `{ past: past.slice(0, -1), present: past[past.length - 1], future: [present, ...future] }`.
---
Use the updater form, `setH(h => ...)`, and return `h` unchanged when there is nothing to undo or redo.
```

```challenge
import { useState } from 'react'

function useUndoable(initial) {
  return { value: initial, set: () => {}, undo: () => {}, redo: () => {}, canUndo: false, canRedo: false }
}

function Editor() {
  const doc = useUndoable('')
  return (
    <div>
      <input value={doc.value} onChange={e => doc.set(e.target.value)} />
      <button onClick={doc.undo} disabled={!doc.canUndo}>Undo</button>
      <button onClick={doc.redo} disabled={!doc.canRedo}>Redo</button>
    </div>
  )
}
```

```test
const e = render(<Editor />)
const input = () => e.querySelector('input'), undo = () => byText(e, 'Undo', 'button'), redo = () => byText(e, 'Redo', 'button')
assert undo().disabled && redo().disabled
typeInto(input(), 'a'); typeInto(input(), 'ab'); typeInto(input(), 'abc')
click(undo()); click(undo())
assert input().value === 'a' && !undo().disabled && !redo().disabled
click(redo())
const afterRedo = input().value === 'ab'
typeInto(input(), 'abX')
assert afterRedo && redo().disabled && input().value === 'abX'
click(undo()); click(undo()); click(undo()); click(undo()); click(undo())
assert input().value === '' && undo().disabled && !redo().disabled
click(redo()); click(redo()); click(redo()); click(redo())
assert input().value === 'abX' && redo().disabled
let api
function Probe() { api = useUndoable(1); return null }
render(<Probe />); act(() => { api.undo(); api.redo() }); act(() => api.set(2)); act(() => { api.undo(); api.undo() })
assert api.value === 1 && !api.canUndo && api.canRedo
```

```solution
import { useState } from 'react'

function useUndoable(initial) {
  const [h, setH] = useState({ past: [], present: initial, future: [] })
  const set = v => setH(s => ({ past: [...s.past, s.present], present: v, future: [] }))
  const undo = () =>
    setH(s =>
      s.past.length === 0
        ? s
        : { past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [s.present, ...s.future] }
    )
  const redo = () =>
    setH(s =>
      s.future.length === 0
        ? s
        : { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) }
    )
  return { value: h.present, set, undo, redo, canUndo: h.past.length > 0, canRedo: h.future.length > 0 }
}

function Editor() {
  const doc = useUndoable('')
  return (
    <div>
      <input value={doc.value} onChange={e => doc.set(e.target.value)} />
      <button onClick={doc.undo} disabled={!doc.canUndo}>Undo</button>
      <button onClick={doc.redo} disabled={!doc.canRedo}>Redo</button>
    </div>
  )
}
```
