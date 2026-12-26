---
series: react-fundamentals
level: 7
title: Refs, Memoization and Performance
lang: jsx
---

# Refs, Memoization and Performance

Two last tools. A **ref** holds a value that survives renders but, unlike state, doesn't cause one: a DOM element to focus, a timer id, the previous value of something. **Memoization** (`memo`, `useMemo`, `useCallback`) lets React skip work whose inputs haven't changed. Both are easy to overuse, so this level shows what each costs, counts real re-renders, and ends with a challenge that uses everything from the course.

## useRef: Reaching the DOM, and Remembering Without Rendering

```jsx
import { useRef, useState, useEffect } from 'react'

export default function App() {
  const inputRef = useRef(null)
  const renders = useRef(0)
  const [text, setText] = useState('')
  renders.current += 1 // changes every render, but never causes one

  useEffect(() => {
    inputRef.current.focus() // runs after the input exists on the page
  }, [])

  return (
    <div>
      <input ref={inputRef} value={text} onChange={e => setText(e.target.value)} />
      <button onClick={() => { setText(''); inputRef.current.focus() }}>Clear</button>
      <p>Rendered {renders.current} times</p>
    </div>
  )
}
```

```output
Clear
Rendered 1 times
```

**Walkthrough:**

- `useRef(initial)` returns the same object on every render, `{ current: initial }`. You read and write `.current` freely.
- `ref={inputRef}` asks React to put the real `<input>` element into `inputRef.current` once it's on the page. That is why the focus call goes in an effect: during the first render, the element doesn't exist yet.
- `renders.current += 1` counts renders without causing one. Doing the same with state would loop forever: each render would set state, which causes another render.
- Type in the preview: the count rises with each keystroke, because typing sets state. Clicking **Clear** puts the cursor back in the input.
- Rule: if the screen should show it, use state. If it is only needed by your code (an element, a timer id, a previous value), use a ref. Don't read or write `ref.current` during rendering to decide what to show, because changing it won't update the screen.

## Why Components Re-render, and memo

When a component renders, **every child renders too**, whether or not its props changed. Usually that's fast enough. When it isn't, `memo` lets a child skip renders whose props are all the same as last time.

```jsx
import { memo, useState, useCallback } from 'react'

const log = []
function Row({ name, onPick }) {
  log.push(name)
  return <li onClick={() => onPick(name)}>{name}</li>
}
const MemoRow = memo(Row)

export default function App() {
  const [clicks, setClicks] = useState(0)
  const [picked, setPicked] = useState('')
  const pickInline = name => setPicked(name)              // a new function every render
  const pickStable = useCallback(name => setPicked(name), []) // the same function every render

  return (
    <div>
      <button onClick={() => { log.length = 0; setClicks(c => c + 1) }}>Re-render parent ({clicks})</button>
      <ul>
        <Row name="plain" onPick={pickInline} />
        <MemoRow name="memo + new function" onPick={pickInline} />
        <MemoRow name="memo + useCallback" onPick={pickStable} />
      </ul>
      <p>Picked: {picked || 'nothing'}</p>
      <button onClick={() => console.log('rendered last time:', log.join(', '))}>Which rows rendered?</button>
    </div>
  )
}
```

```output
Re-render parent (0)
plain
memo + new function
memo + useCallback
Picked: nothing
Which rows rendered?
```

**Walkthrough:**

- Click **Re-render parent**, then **Which rows rendered?**. The console lists `plain, memo + new function`. The third row skipped its render.
- `plain` always renders with its parent.
- `memo + new function` is wrapped in `memo`, but `pickInline` is a **new function** on every render, and memo compares props with `Object.is`. A new function is never equal to the old one, so memo can't help.
- `useCallback(fn, deps)` returns the **same** function until its dependencies change, so every prop of the third row is unchanged and memo skips it. `useMemo(() => value, deps)` does the same for a computed object, array or expensive result.
- That is the whole trick, and its cost: `memo` only helps if **every** prop is stable. A single inline object, array or function, such as `style={{...}}` or `onClick={() => ...}`, defeats it.

```check
`const options = { sort: 'name' }` is created inside a parent's body and passed to a memoized child as `options={options}`. The parent re-renders for an unrelated reason. Does the child re-render?
- [x] Yes: `options` is a new object on every render, so memo sees a changed prop :: Wrap it in `useMemo(() => ({ sort: 'name' }), [])`, or move the constant outside the component, so it is the same object every time.
- [ ] No: memo compares the object's contents :: memo compares each prop with `Object.is`, by identity. Two objects with the same contents are still different props.
- [ ] Only if `options` is used in an effect :: Effects don't matter here; memo only looks at whether each prop is identical to last time.
```

## useMemo for Expensive Work, and When to Stop

```jsx
import { useMemo, useState } from 'react'

let primeRuns = 0
function primesBelow(n) {
  primeRuns++
  const out = []
  for (let i = 2; i < n; i++) if (out.every(p => i % p !== 0)) out.push(i)
  return out
}

export default function App() {
  const [limit, setLimit] = useState(20000)
  const [dark, setDark] = useState(false)
  const primes = useMemo(() => primesBelow(limit), [limit])
  return (
    <div style={{ background: dark ? '#222' : '#fff', color: dark ? '#fff' : '#222' }}>
      <button onClick={() => setDark(d => !d)}>Toggle theme</button>
      <button onClick={() => setLimit(l => l + 1000)}>Raise limit</button>
      <p>{primes.length} primes below {limit}; calculated {primeRuns} time(s)</p>
    </div>
  )
}
```

```output
Toggle theme Raise limit
2262 primes below 20000; calculated 1 time(s)
```

**Walkthrough:**

- `useMemo(() => primesBelow(limit), [limit])` runs the slow calculation only when `limit` changes. Toggling the theme re-renders without recalculating, and the counter stays put. Raising the limit recalculates.
- Without `useMemo`, every theme toggle would recompute thousands of primes. You'd feel it as a lag on the button.
- **When to stop:** memoizing has a cost too (memory, comparing dependencies, harder-to-read code). Measure first, with React DevTools' Profiler or a console timer. Memoize what is measurably slow, or what feeds a memoized child or an effect's dependencies. Never memoize by default "just in case".

## Challenge: focus_search

Write `SearchField({ onSearch })`:

- an `<input type="search">` that has keyboard focus as soon as the component appears;
- pressing **Enter** in it calls `onSearch` with the trimmed text, if it isn't empty;
- pressing **Escape** clears the input and keeps focus in it;
- a `<button>Clear</button>` that clears the input and puts focus back in it;
- a `<small>` showing `N searches` — how many times `onSearch` has been called — kept in a **ref** and shown from it (it updates when the component next renders, which typing does).

```hint
`const inputRef = useRef(null)`, `<input ref={inputRef} ...>`, and `useEffect(() => inputRef.current.focus(), [])`.
---
`onKeyDown={e => { if (e.key === 'Enter') ...; if (e.key === 'Escape') { setText(''); inputRef.current.focus() } }}`.
---
`const count = useRef(0)`: add 1 to `count.current` right before calling `onSearch`. Show `{count.current} searches`.
```

```challenge
import { useRef, useState, useEffect } from 'react'

function SearchField({ onSearch }) {
  return (
    <div>
      <input type="search" />
      <button>Clear</button>
    </div>
  )
}
```

```test
const searched = []
const s = render(<SearchField onSearch={q => searched.push(q)} />)
const input = () => s.querySelector('input'), key = k => act(() => input().dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })))
assert document.activeElement === input()
typeInto(input(), '  react hooks '); key('Enter'); typeInto(input(), '   '); key('Enter')
assert searched.join('|') === 'react hooks' && input().value === '   '
typeInto(input(), 'memo'); key('Enter'); typeInto(input(), 'memo!')
assert searched.length === 2 && textOf(s.querySelector('small')) === '2 searches'
input().blur(); key('Escape')
assert input().value === '' && document.activeElement === input()
typeInto(input(), 'x'); s.querySelector('button').focus(); click(s.querySelector('button'))
assert input().value === '' && document.activeElement === input()
```

```solution
import { useRef, useState, useEffect } from 'react'

function SearchField({ onSearch }) {
  const inputRef = useRef(null)
  const count = useRef(0)
  const [text, setText] = useState('')

  useEffect(() => {
    inputRef.current.focus()
  }, [])

  function clear() {
    setText('')
    inputRef.current.focus()
  }

  function onKeyDown(e) {
    if (e.key === 'Enter') {
      const q = text.trim()
      if (q) {
        count.current += 1
        onSearch(q)
      }
    } else if (e.key === 'Escape') {
      clear()
    }
  }

  return (
    <div>
      <input type="search" ref={inputRef} value={text} onChange={e => setText(e.target.value)} onKeyDown={onKeyDown} />
      <button onClick={clear}>Clear</button>
      <small>{count.current} searches</small>
    </div>
  )
}
```

## Challenge: memo_list

`ProductRow` is given: it records every render in the `renders` object it receives. Write `ProductList({ products, renders })` so that:

- an `<input className="filter">` filters the products by name (case-insensitive) and an `<input className="note">` holds an unrelated note. Both are controlled;
- clicking a row's name selects it, and the selected row is the one with `selected` true;
- typing in the **note** re-renders **no** rows;
- selecting a product re-renders only the rows whose `selected` prop changed;
- the filtered list is worked out with `useMemo`, so typing in the note doesn't redo it. `renders.filterRuns` counts the runs: add 1 each time your filter runs.

```hint
Wrap the row: `const MemoRow = memo(ProductRow)`. Make it outside the component, or a new memo wrapper would be created on every render.
---
Every prop must stay the same between renders: `const onSelect = useCallback(id => setSelected(id), [])`, and `selected={p.id === selected}` (a boolean, equal when unchanged).
---
`const visible = useMemo(() => { renders.filterRuns = (renders.filterRuns || 0) + 1; return products.filter(...) }, [products, filter])`.
```

```challenge
import { memo, useCallback, useMemo, useState } from 'react'

function ProductRow({ product, selected, onSelect, renders }) {
  renders[product.id] = (renders[product.id] || 0) + 1
  return (
    <li className={selected ? 'selected' : undefined}>
      <span onClick={() => onSelect(product.id)}>{product.name}</span>
    </li>
  )
}

function ProductList({ products, renders }) {
  return <ul>{products.map(p => <ProductRow key={p.id} product={p} selected={false} onSelect={() => {}} renders={renders} />)}</ul>
}
```

```test
const products = [{ id: 'a', name: 'Apple' }, { id: 'b', name: 'Banana' }, { id: 'c', name: 'Cherry' }]
const renders = {}
const l = render(<ProductList products={products} renders={renders} />)
const snap = () => JSON.stringify(['a', 'b', 'c'].map(id => renders[id] || 0))
const first = snap()
typeInto(l.querySelector('.note'), 'n'); typeInto(l.querySelector('.note'), 'no'); typeInto(l.querySelector('.note'), 'not')
assert first === '[1,1,1]' && snap() === '[1,1,1]' && renders.filterRuns === 1
click(byText(l, 'Banana', 'span'))
assert snap() === '[1,2,1]' && textOf(l.querySelector('li.selected')) === 'Banana'
click(byText(l, 'Cherry', 'span'))
assert snap() === '[1,3,2]' && l.querySelectorAll('li.selected').length === 1
typeInto(l.querySelector('.filter'), 'AN')
assert [...l.querySelectorAll('li')].map(li => li.textContent).join() === 'Banana' && renders.filterRuns === 2 && l.querySelector('.note').value === 'not'
```

```solution
import { memo, useCallback, useMemo, useState } from 'react'

function ProductRow({ product, selected, onSelect, renders }) {
  renders[product.id] = (renders[product.id] || 0) + 1
  return (
    <li className={selected ? 'selected' : undefined}>
      <span onClick={() => onSelect(product.id)}>{product.name}</span>
    </li>
  )
}

const MemoRow = memo(ProductRow)

function ProductList({ products, renders }) {
  const [filter, setFilter] = useState('')
  const [note, setNote] = useState('')
  const [selected, setSelected] = useState(null)
  const onSelect = useCallback(id => setSelected(id), [])
  const visible = useMemo(() => {
    renders.filterRuns = (renders.filterRuns || 0) + 1
    const q = filter.toLowerCase()
    return products.filter(p => p.name.toLowerCase().includes(q))
  }, [products, filter])

  return (
    <div>
      <input className="filter" value={filter} onChange={e => setFilter(e.target.value)} />
      <input className="note" value={note} onChange={e => setNote(e.target.value)} />
      <ul>
        {visible.map(p => (
          <MemoRow key={p.id} product={p} selected={p.id === selected} onSelect={onSelect} renders={renders} />
        ))}
      </ul>
    </div>
  )
}
```

## Challenge: kanban_board

The capstone: a small kanban board built from a reducer and a context, with local state where it belongs.

- `BoardProvider({ children })` holds cards `{ id, title, column }` in a reducer. Columns are `'todo'`, `'doing'` and `'done'`, in that order. `useBoard()` returns `{ cards, add(title), move(id, direction), remove(id) }`. `add` puts a card with the trimmed title (ignored if empty) into `todo`; `move` with `+1` or `-1` shifts it one column right or left, stopping at the ends.
- `Board()` renders `<form className="add">` with an `<input>` and a submit button (adding clears the input), and three `<section>`s with `data-column="todo"` and so on. Each has an `<h3>` with the column name and its count, `todo (2)`, and its cards as `<li>`s, each holding the title in a `<span>` and buttons `←`, `→` and `✕`. The `←` button is not shown in `todo`, and `→` not in `done`.
- Cards keep the order in which they were added, within each column.

```hint
Reducer actions: `added` (with an id made in `add`), `moved` (`{ id, direction }`) and `removed`. For `moved`: `const i = COLUMNS.indexOf(card.column) + direction`, and clamp `i` between 0 and 2.
---
`Board` reads `useBoard()` and, for each column, `cards.filter(c => c.column === col)`. Filtering the one shared list keeps the order the cards were added in.
---
Put the add form's input in local state inside `Board`: only the board needs it, so it doesn't belong in the shared store.
```

```challenge
import { createContext, useContext, useReducer, useState } from 'react'

const COLUMNS = ['todo', 'doing', 'done']

function BoardProvider({ children }) {
  return children
}

function useBoard() {
  return { cards: [], add: () => {}, move: () => {}, remove: () => {} }
}

function Board() {
  return (
    <div>
      {COLUMNS.map(c => <section key={c} data-column={c}><h3>{c} (0)</h3><ul></ul></section>)}
    </div>
  )
}
```

```test
const b = render(<BoardProvider><Board /></BoardProvider>)
const add = t => { typeInto(b.querySelector('form.add input'), t); submit(b.querySelector('form.add')) }
const col = c => b.querySelector(`section[data-column=${c}]`)
const titles = c => [...col(c).querySelectorAll('li span')].map(s => s.textContent).join(',')
const card = t => [...b.querySelectorAll('li')].find(li => li.querySelector('span').textContent === t)
add(' Design '); add('Build'); add('  '); add('Test')
assert titles('todo') === 'Design,Build,Test' && textOf(col('todo').querySelector('h3')) === 'todo (3)' && b.querySelector('form.add input').value === ''
click(byText(card('Build'), '→', 'button')); click(byText(card('Design'), '→', 'button')); click(byText(card('Design'), '→', 'button'))
assert titles('todo') === 'Test' && titles('doing') === 'Build' && titles('done') === 'Design' && textOf(col('doing').querySelector('h3')) === 'doing (1)'
assert byText(card('Test'), '←', 'button') === null && byText(card('Design'), '→', 'button') === null && byText(card('Build'), '←', 'button') !== null
click(byText(card('Build'), '←', 'button')); click(byText(card('Test'), '✕', 'button'))
assert titles('todo') === 'Build' && titles('doing') === '' && textOf(col('doing').querySelector('h3')) === 'doing (0)'
let api
function Peek() { api = useBoard(); return null }
const p = render(<BoardProvider><Peek /></BoardProvider>)
act(() => api.add('X')); act(() => api.move(api.cards[0].id, -1)); act(() => api.move(api.cards[0].id, 1))
assert api.cards.length === 1 && api.cards[0].column === 'doing' && titles('todo') === 'Build'
```

```solution
import { createContext, useContext, useReducer, useState } from 'react'

const COLUMNS = ['todo', 'doing', 'done']
const BoardContext = createContext(null)

function boardReducer(cards, action) {
  switch (action.type) {
    case 'added':
      return [...cards, { id: action.id, title: action.title, column: 'todo' }]
    case 'moved':
      return cards.map(c => {
        if (c.id !== action.id) return c
        const i = Math.min(COLUMNS.length - 1, Math.max(0, COLUMNS.indexOf(c.column) + Math.sign(action.direction)))
        return { ...c, column: COLUMNS[i] }
      })
    case 'removed':
      return cards.filter(c => c.id !== action.id)
    default:
      throw new Error('Unknown action: ' + action.type)
  }
}

let nextId = 1

function BoardProvider({ children }) {
  const [cards, dispatch] = useReducer(boardReducer, [])
  const value = {
    cards,
    add: title => {
      const t = title.trim()
      if (t) dispatch({ type: 'added', id: nextId++, title: t })
    },
    move: (id, direction) => dispatch({ type: 'moved', id, direction }),
    remove: id => dispatch({ type: 'removed', id }),
  }
  return <BoardContext.Provider value={value}>{children}</BoardContext.Provider>
}

function useBoard() {
  const ctx = useContext(BoardContext)
  if (!ctx) throw new Error('useBoard must be used inside BoardProvider')
  return ctx
}

function Board() {
  const { cards, add, move, remove } = useBoard()
  const [title, setTitle] = useState('')
  return (
    <div>
      <form className="add" onSubmit={e => { e.preventDefault(); add(title); setTitle('') }}>
        <input value={title} onChange={e => setTitle(e.target.value)} />
        <button>Add</button>
      </form>
      {COLUMNS.map((col, ci) => {
        const inCol = cards.filter(c => c.column === col)
        return (
          <section key={col} data-column={col}>
            <h3>{col} ({inCol.length})</h3>
            <ul>
              {inCol.map(c => (
                <li key={c.id}>
                  <span>{c.title}</span>
                  {ci > 0 && <button onClick={() => move(c.id, -1)}>←</button>}
                  {ci < COLUMNS.length - 1 && <button onClick={() => move(c.id, 1)}>→</button>}
                  <button onClick={() => remove(c.id)}>✕</button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
```
