---
series: react-fundamentals
level: 1
title: useState and Event Handling
lang: jsx
---

# useState and Event Handling

Level 0's components drew whatever their props said. Nothing could change. This level adds **state**: data that a component owns, that changes when the user does something, and that makes React draw the component again. Almost every bug beginners hit here comes from one fact: a state value is a **snapshot** taken for one render. This level shows that fact from several sides until it feels obvious.

## useState: Data That Survives Between Renders

```jsx
import { useState } from 'react'

export default function App() {
  const [count, setCount] = useState(0)
  console.log('rendering with count =', count)
  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>+1</button>
    </div>
  )
}
```

```output
Count: 0
+1
rendering with count = 0
```

**Walkthrough:**

- `useState(0)` gives back a pair: the current value, and a function to replace it. The `0` is used only on the first render.
- Click **+1** in the preview and watch the console: each click prints another "rendering" line. Calling `setCount` doesn't change `count` in place. It tells React "draw this component again, and this time `useState` returns the new value".
- So a render is a function call. `count` is an ordinary `const` for that call. The next render is a new call with a new `count`.
- A plain `let count = 0` inside the component would reset to 0 on every render, and changing it would never redraw anything. `useState` is how a value survives from one call to the next.
- Functions whose names start with `use` are **hooks**. Call them at the top level of a component, never inside an `if` or a loop. React tells hooks apart by the order they're called in, so that order must be the same on every render.

## State Is a Snapshot

What does one click of the button below do to the number? Decide, then click it in the preview.

```jsx
import { useState } from 'react'

export default function App() {
  const [score, setScore] = useState(0)
  function addThree() {
    setScore(score + 1)
    setScore(score + 1)
    setScore(score + 1)
    console.log('score inside the handler:', score)
  }
  function addThreeProperly() {
    setScore(s => s + 1)
    setScore(s => s + 1)
    setScore(s => s + 1)
  }
  return (
    <div>
      <p>Score: {score}</p>
      <button onClick={addThree}>+3?</button>
      <button onClick={addThreeProperly}>+3</button>
    </div>
  )
}
```

```output
Score: 0
+3? +3
```

**Walkthrough:**

- In the render where `score` is 0, `addThree` runs `setScore(0 + 1)` three times: it asks for 1, then 1, then 1. One click adds **one**, and the log still says `0`, because `score` is that render's constant.
- `setScore(s => s + 1)` passes an **updater function**. React queues the three updaters and runs them in order, each getting the result of the one before: 0→1→2→3.
- Rule: when the new state depends on the old state, pass a function. It matters most when several updates happen together, or when the update runs later (in a timeout or after a network reply), because by then the `score` your function can see may be out of date.
- React **batches** the updates made in one event handler and renders once at the end, not once per `setScore` call.

```check
A handler runs `setCount(count + 1)` and then `alert(count)`. `count` was 5 before the click. What does the alert show?
- [x] 5 :: `count` is the value for the current render. The new value only arrives in the next render's `count`.
- [ ] 6, because `setCount` updates `count` immediately :: `setCount` schedules a new render; it never changes the `const` the handler is reading.
- [ ] It depends on how fast React is :: It doesn't. A render's state is fixed, so the answer is always 5.
```

## Objects and Arrays: Replace, Don't Mutate

React decides whether to render again by checking whether you gave it a **new** value. Changing an object or array in place keeps the same value, so React sees nothing new.

```jsx
import { useState } from 'react'

export default function App() {
  const [tags, setTags] = useState(['react', 'hooks'])
  const [user, setUser] = useState({ name: 'Ada', visits: 1 })

  function brokenAdd() {
    tags.push('broken') // same array: React skips the render
    setTags(tags)
  }
  function add() {
    setTags([...tags, 'tag' + tags.length]) // a new array
  }
  function remove(t) {
    setTags(tags.filter(x => x !== t))
  }
  function visit() {
    setUser({ ...user, visits: user.visits + 1 }) // a new object, other fields copied
  }

  return (
    <div>
      <p>{user.name}: {user.visits} visits</p>
      <button onClick={visit}>Visit</button>
      <button onClick={add}>Add tag</button>
      <button onClick={brokenAdd}>Add (broken)</button>
      <ul>{tags.map(t => <li key={t} onClick={() => remove(t)}>{t}</li>)}</ul>
    </div>
  )
}
```

```output
Ada: 1 visits
Visit Add tag Add (broken)
react
hooks
```

**Walkthrough:**

- `[...tags, x]` makes a new array with one more item, `tags.filter(...)` makes a new array with fewer, and `tags.map(...)` makes a new array with changed items. These three cover almost every list update.
- `{ ...user, visits: user.visits + 1 }` copies every field of `user` into a new object, then replaces `visits`. Writing `setUser({ visits: 2 })` would **lose** `name`: unlike class components' `setState`, a state setter replaces the whole value.
- Click **Add (broken)**: nothing changes, because React got the same array back and skipped the render. Then click **Add tag**: the "broken" item suddenly appears too. It was in the array all along, and the page just hadn't been told.
- Clicking a tag removes it. `onClick={() => remove(t)}` passes a function that will call `remove` later. `onClick={remove(t)}` would call `remove` **during the render**, removing every tag immediately.

```check
Why is `onClick={handleClick()}` (with parentheses) a bug?
- [ ] React requires handlers to be arrow functions :: Any function works: `onClick={handleClick}` is perfectly fine.
- [x] It calls `handleClick` while rendering and passes its return value as the handler :: The parentheses call it immediately. If it sets state, that triggers another render, which calls it again: React stops this loop with "Too many re-renders".
- [ ] It passes the event object twice :: The event is only passed when React calls the handler, and here no function is passed at all.
```

## Inputs: Controlled Components

```jsx
import { useState } from 'react'

export default function App() {
  const [name, setName] = useState('')
  const [agree, setAgree] = useState(false)
  const [sent, setSent] = useState(null)

  function handleSubmit(e) {
    e.preventDefault() // stop the browser reloading the page
    setSent(name.trim())
  }

  return (
    <form onSubmit={handleSubmit}>
      <input value={name} onChange={e => setName(e.target.value)} placeholder="Your name" />
      <label>
        <input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} /> I agree
      </label>
      <button disabled={!agree || name.trim() === ''}>Send</button>
      <p>{name.length} characters</p>
      {sent !== null && <p>Sent as {sent}</p>}
    </form>
  )
}
```

```output
I agree Send
0 characters
```

**Walkthrough:**

- `value={name}` makes the input **controlled**: it always shows the state. Each keystroke calls `onChange`, the handler stores `e.target.value`, React renders again, and the input shows the new state. The state is the single source of truth.
- Without `onChange`, a controlled input can't be typed in, and React warns in the console. That is a sign that something set `value` but nothing updates it.
- A checkbox uses `checked` and `e.target.checked` instead of `value`.
- `disabled={...}` is calculated from state on every render, so the button enables itself as soon as both conditions hold. There is no "enable the button" code anywhere.
- `onSubmit` on the form catches both clicking Send and pressing Enter. `e.preventDefault()` stops the browser's default full-page submit.

## Challenge: useCounterState

Write `Counter({ initial = 0, step = 1, min, max })`:

- the value shows in an `<output>` element;
- four buttons, in this order and with exactly this text: `−` (subtract `step`), `+` (add `step`), `+3` (add three steps), `Reset` (back to `initial`);
- the value never goes below `min` or above `max` when those are given: a change that would cross a limit stops at the limit;
- `−` is `disabled` when the value is at `min`, and `+` and `+3` are disabled at `max`.

The `−` is the Unicode minus sign. Copy it from the starter.

```hint
`const [value, setValue] = useState(initial)`. A helper keeps every change inside the limits: `const clamp = v => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, v))`.
---
`+3` with updater functions: `setValue(v => clamp(v + step))` three times. Or one call, `setValue(v => clamp(v + 3 * step))`. Three calls of `setValue(clamp(value + step))` add only one step: that's the snapshot trap.
---
`disabled={min !== undefined && value <= min}`. Write it with `!== undefined`, because `min` may be `0`, which is falsy.
```

```challenge
import { useState } from 'react'

function Counter({ initial = 0, step = 1, min, max }) {
  return (
    <div>
      <output>{initial}</output>
      <button>−</button>
      <button>+</button>
      <button>+3</button>
      <button>Reset</button>
    </div>
  )
}
```

```test
const btn = (c, label) => byText(c, label, 'button')
const out = c => c.querySelector('output').textContent
const a = render(<Counter />)
click(btn(a, '+')); click(btn(a, '+')); click(btn(a, '−'))
assert out(a) === '1'
click(btn(a, '+3'))
assert out(a) === '4'
click(btn(a, 'Reset'))
assert out(a) === '0'
const b = render(<Counter initial={8} step={2} min={0} max={10} />)
click(btn(b, '+3'))
assert out(b) === '10' && btn(b, '+').disabled && btn(b, '+3').disabled && !btn(b, '−').disabled
click(btn(b, 'Reset')); click(btn(b, '−')); click(btn(b, '−')); click(btn(b, '+'))
assert out(b) === '6'
const z = render(<Counter initial={1} step={1} min={0} />)
click(btn(z, '−')); click(btn(z, '−'))
assert out(z) === '0' && btn(z, '−').disabled && !btn(z, '+').disabled
```

```solution
import { useState } from 'react'

function Counter({ initial = 0, step = 1, min, max }) {
  const [value, setValue] = useState(initial)
  const clamp = v => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, v))
  const atMin = min !== undefined && value <= min
  const atMax = max !== undefined && value >= max
  return (
    <div>
      <output>{value}</output>
      <button disabled={atMin} onClick={() => setValue(v => clamp(v - step))}>−</button>
      <button disabled={atMax} onClick={() => setValue(v => clamp(v + step))}>+</button>
      <button
        disabled={atMax}
        onClick={() => {
          setValue(v => clamp(v + step))
          setValue(v => clamp(v + step))
          setValue(v => clamp(v + step))
        }}
      >
        +3
      </button>
      <button onClick={() => setValue(initial)}>Reset</button>
    </div>
  )
}
```

## Challenge: temperature_converter

Write `TemperatureConverter()`, with two controlled text inputs, `<input name="c">` for Celsius and `<input name="f">` for Fahrenheit, both starting empty:

- typing in one input sets the other to the converted value, rounded to at most one decimal place (`F = C × 9/5 + 32`), so `100` shows `212` and `37` shows `98.6`;
- the input being typed in keeps exactly what was typed;
- if what was typed isn't a number (or is empty), the other input becomes empty;
- a `<p className="verdict">` says `Freezing` when the Celsius value is 0 or below, `Hot` at 30 or above, and nothing (no `<p>` at all) otherwise or when there's no valid value.

```hint
Store both strings in state: `const [c, setC] = useState('')` and `const [f, setF] = useState('')`. Each `onChange` sets its own field from `e.target.value` and computes the other.
---
`const round1 = n => String(Math.round(n * 10) / 10)` gives `98.6` and `212` (no `.0`). Treat `text.trim() === '' || isNaN(Number(text))` as "not a number".
---
For the verdict, work from the Celsius **string**: `const cNum = c.trim() === '' ? NaN : Number(c)`, then `cNum <= 0` or `cNum >= 30`. A comparison with `NaN` is always false, so no verdict shows.
```

```challenge
import { useState } from 'react'

function TemperatureConverter() {
  return (
    <div>
      <input name="c" />
      <input name="f" />
    </div>
  )
}
```

```test
const t = render(<TemperatureConverter />)
const c = () => t.querySelector('input[name=c]'), f = () => t.querySelector('input[name=f]')
typeInto(c(), '100')
assert f().value === '212' && c().value === '100' && textOf(t.querySelector('.verdict')) === 'Hot'
typeInto(c(), '37')
const at37 = f().value === '98.6' && textOf(t.querySelector('.verdict')) === 'Hot'
typeInto(c(), '21.5')
assert at37 && f().value === '70.7' && t.querySelector('.verdict') === null
typeInto(f(), '32')
assert c().value === '0' && f().value === '32' && textOf(t.querySelector('.verdict')) === 'Freezing'
typeInto(f(), '-40.0')
assert c().value === '-40' && f().value === '-40.0'
typeInto(f(), '100')
assert c().value === '37.8' && textOf(t.querySelector('.verdict')) === 'Hot'
typeInto(c(), 'abc')
const afterAbc = f().value === '' && c().value === 'abc' && t.querySelector('.verdict') === null
typeInto(c(), '')
assert afterAbc && f().value === '' && t.querySelector('.verdict') === null
```

```solution
import { useState } from 'react'

function TemperatureConverter() {
  const [c, setC] = useState('')
  const [f, setF] = useState('')
  const round1 = n => String(Math.round(n * 10) / 10)
  const num = text => (text.trim() === '' ? NaN : Number(text))

  function onC(text) {
    setC(text)
    const n = num(text)
    setF(isNaN(n) ? '' : round1(n * 9 / 5 + 32))
  }
  function onF(text) {
    setF(text)
    const n = num(text)
    setC(isNaN(n) ? '' : round1((n - 32) * 5 / 9))
  }

  const cNum = num(c)
  const verdict = cNum <= 0 ? 'Freezing' : cNum >= 30 ? 'Hot' : null
  return (
    <div>
      <input name="c" value={c} onChange={e => onC(e.target.value)} />
      <input name="f" value={f} onChange={e => onF(e.target.value)} />
      {verdict && <p className="verdict">{verdict}</p>}
    </div>
  )
}
```

## Challenge: shopping_list

Write `ShoppingList({ initial = [] })`, a list the user edits. `initial` is an array of item names.

- A `<form>` with an `<input>` and a `<button>Add</button>`. Submitting adds the trimmed text as a new item at the end and clears the input. Blank text adds nothing.
- An item that is already on the list (ignoring case) isn't added again. Instead, show `<p className="error">Already on the list</p>` and keep the text in the input. The message goes away after the next successful add.
- Each item is an `<li>` containing a `<span>` with its name and a `<button>×</button>`. Clicking the span toggles the item between bought and not: a bought item's `<li>` has `className="bought"`. Clicking × removes it.
- An `<h3>` shows how many items are not bought yet: `3 to buy`, or `All bought` when the number is 0 and the list isn't empty, or `List is empty`.

Never change an array that is already in state: build a new one.

```hint
Keep items as objects in state: `useState(() => initial.map(name => ({ name, bought: false })))`. The function form runs only on the first render.
---
Add: `setItems([...items, { name: text, bought: false }])`. Toggle: `setItems(items.map(it => it.name === name ? { ...it, bought: !it.bought } : it))`. Remove: `items.filter(...)`.
---
The duplicate check: `items.some(it => it.name.toLowerCase() === text.toLowerCase())`. Keep the error text in its own state, `useState('')`, and clear it on a successful add.
```

```challenge
import { useState } from 'react'

function ShoppingList({ initial = [] }) {
  return (
    <div>
      <h3>List is empty</h3>
      <form>
        <input />
        <button>Add</button>
      </form>
      <ul></ul>
    </div>
  )
}
```

```test
const s = render(<ShoppingList initial={['Milk']} />)
const add = text => { typeInto(s.querySelector('input'), text); submit(s.querySelector('form')) }
const names = () => [...s.querySelectorAll('li span')].map(x => x.textContent).join(',')
add('  Eggs  '); add('Bread')
assert names() === 'Milk,Eggs,Bread' && s.querySelector('input').value === '' && textOf(s.querySelector('h3')) === '3 to buy'
add('   ')
add('eggs')
assert names() === 'Milk,Eggs,Bread' && textOf(s.querySelector('.error')) === 'Already on the list' && s.querySelector('input').value === 'eggs'
add('Jam')
assert s.querySelector('.error') === null && names() === 'Milk,Eggs,Bread,Jam'
click(byText(s, 'Eggs', 'span')); click(byText(s, 'Milk', 'span')); click(byText(s, 'Milk', 'span'))
assert s.querySelectorAll('li.bought').length === 1 && textOf(s.querySelector('li.bought span')) === 'Eggs' && textOf(s.querySelector('h3')) === '3 to buy'
click(s.querySelectorAll('li')[0].querySelector('button')); click(byText(s, 'Bread', 'span')); click(byText(s, 'Jam', 'span'))
assert names() === 'Eggs,Bread,Jam' && textOf(s.querySelector('h3')) === 'All bought'
const e = render(<ShoppingList />)
assert textOf(e.querySelector('h3')) === 'List is empty' && e.querySelectorAll('li').length === 0
```

```solution
import { useState } from 'react'

function ShoppingList({ initial = [] }) {
  const [items, setItems] = useState(() => initial.map(name => ({ name, bought: false })))
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    const name = text.trim()
    if (name === '') return
    if (items.some(it => it.name.toLowerCase() === name.toLowerCase())) {
      setError('Already on the list')
      return
    }
    setItems([...items, { name, bought: false }])
    setText('')
    setError('')
  }

  const toggle = name => setItems(items.map(it => (it.name === name ? { ...it, bought: !it.bought } : it)))
  const remove = name => setItems(items.filter(it => it.name !== name))
  const left = items.filter(it => !it.bought).length
  const heading = items.length === 0 ? 'List is empty' : left === 0 ? 'All bought' : `${left} to buy`

  return (
    <div>
      <h3>{heading}</h3>
      <form onSubmit={handleSubmit}>
        <input value={text} onChange={e => setText(e.target.value)} />
        <button>Add</button>
      </form>
      {error && <p className="error">{error}</p>}
      <ul>
        {items.map(it => (
          <li key={it.name} className={it.bought ? 'bought' : undefined}>
            <span onClick={() => toggle(it.name)}>{it.name}</span>
            <button onClick={() => remove(it.name)}>×</button>
          </li>
        ))}
      </ul>
    </div>
  )
}
```
