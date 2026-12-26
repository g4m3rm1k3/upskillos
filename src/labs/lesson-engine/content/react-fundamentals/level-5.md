---
series: react-fundamentals
level: 5
title: Lists, Keys and Forms in Depth
lang: jsx
---

# Lists, Keys and Forms in Depth

Levels 0 and 1 used `key` and controlled inputs at face value. This level opens both up. A key isn't only there to silence a warning: it is how React decides **which component is which**, and so which state belongs to which row. And real forms have selects, radio buttons, checkbox groups and fields that depend on each other. This level shows the patterns that keep them manageable.

## Keys Decide Which State Belongs to Which Row

Each row below keeps its own note in local state. Type a different note into each row, then click **Remove first** on both lists. Before you click, predict what each list will show.

```jsx
import { useState } from 'react'

function Row({ label }) {
  const [note, setNote] = useState('')
  return (
    <li>
      {label}: <input value={note} onChange={e => setNote(e.target.value)} placeholder="note" />
    </li>
  )
}

function List({ useIds }) {
  const [items, setItems] = useState([{ id: 1, label: 'Apple' }, { id: 2, label: 'Bread' }, { id: 3, label: 'Cheese' }])
  return (
    <div>
      <button onClick={() => setItems(items.slice(1))}>Remove first ({useIds ? 'id keys' : 'index keys'})</button>
      <ul>{items.map((it, i) => <Row key={useIds ? it.id : i} label={it.label} />)}</ul>
    </div>
  )
}

export default function App() {
  return (
    <div>
      <List useIds={false} />
      <List useIds={true} />
    </div>
  )
}
```

```output
Remove first (index keys)
Apple:
Bread:
Cheese:
Remove first (id keys)
Apple:
Bread:
Cheese:
```

**Walkthrough:**

- React matches the new list to the old one **by key**. With index keys, after removing Apple, Bread now has key 0. React sees that key 0 still exists and keeps that component and its state, the note you typed for Apple, but now shows it next to "Bread". The last row's component, key 2, is the one removed.
- With id keys, Bread keeps key 2, so its component keeps its own note. The component with key 1 (Apple) is removed, along with its state.
- Index keys only work for lists that never reorder, insert or delete. Use a stable id from the data. If the data has none, give each item one when you create it.
- The same rule explains `key` outside lists: a component keeps its state as long as it is rendered in the same place with the same key.

## Resetting State on Purpose with a Key

That rule has a useful consequence. Changing a component's key throws away its state and starts it fresh.

```jsx
import { useState } from 'react'

function Draft({ to }) {
  const [text, setText] = useState('')
  return (
    <div>
      <p>To: {to}</p>
      <textarea value={text} onChange={e => setText(e.target.value)} placeholder={'Message for ' + to} />
    </div>
  )
}

export default function App() {
  const [to, setTo] = useState('Ada')
  return (
    <div>
      {['Ada', 'Bob'].map(n => <button key={n} onClick={() => setTo(n)}>{n}</button>)}
      <Draft key={to} to={to} />
    </div>
  )
}
```

```output
Ada Bob
To: Ada
```

**Walkthrough:**

- Type a message to Ada, then click **Bob**. Because `key={to}` changed, React treats it as a different `Draft`: the old one is removed and a new one starts with an empty textarea. Without the key, Bob would get Ada's half-written message.
- This replaces a common, buggy pattern: an effect that watches `to` and calls `setText('')`. That version renders the wrong text first and then corrects it.

```check
A `<ProductEditor product={p} />` keeps a draft copy of the product in local state. When the user picks a different product, the editor still shows the old draft. What's the simplest correct fix?
- [ ] Add `useEffect(() => setDraft(product), [product])` :: That works only after an extra render showing the stale draft. It also wipes the user's edits whenever the parent passes an equal but new object.
- [x] Render it as `<ProductEditor key={p.id} product={p} />` :: A new key means a new component, so its state is created fresh from the new product.
- [ ] Store the draft in a global variable :: Then every editor shares one draft, and React doesn't re-render when it changes.
```

## Every Kind of Input

One state object can hold a whole form. One change handler, keyed by each input's `name`, covers text, number, select, radio and textarea. Checkbox groups need a small extra step.

```jsx
import { useState } from 'react'

export default function App() {
  const [form, setForm] = useState({ name: '', size: 'M', crust: 'thin', extras: [], notes: '' })
  const onChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }))
  const toggleExtra = x => setForm(f => ({ ...f, extras: f.extras.includes(x) ? f.extras.filter(e => e !== x) : [...f.extras, x] }))

  return (
    <form onSubmit={e => e.preventDefault()}>
      <input name="name" value={form.name} onChange={onChange} placeholder="Name" />
      <select name="size" value={form.size} onChange={onChange}>
        <option value="S">Small</option>
        <option value="M">Medium</option>
        <option value="L">Large</option>
      </select>
      {['thin', 'deep'].map(c => (
        <label key={c}>
          <input type="radio" name="crust" value={c} checked={form.crust === c} onChange={onChange} /> {c}
        </label>
      ))}
      {['olives', 'basil'].map(x => (
        <label key={x}>
          <input type="checkbox" checked={form.extras.includes(x)} onChange={() => toggleExtra(x)} /> {x}
        </label>
      ))}
      <textarea name="notes" value={form.notes} onChange={onChange} />
      <pre>{JSON.stringify(form)}</pre>
    </form>
  )
}
```

```output
Small Medium Large thin deep olives basil
{"name":"","size":"M","crust":"thin","extras":[],"notes":""}
```

**Walkthrough:**

- `[e.target.name]: e.target.value` lets one handler update any field: the input's `name` attribute says which key to set. Change some inputs in the preview and watch the JSON follow.
- A `<select>` is controlled with `value` on the select itself, not `selected` on an option.
- Radio buttons share a `name`; each is `checked` when the state equals its own `value`.
- A checkbox group is an array in state, toggled by adding or filtering out one value.
- Every value is a **string**, even from a number input. Convert it with `Number(...)` where you need a number.

## Challenge: task_editor

Write `TaskEditor()`, a list the user can add to, edit, reorder and delete from:

- a `<form>` with an `<input className="new">` and `<button>Add</button>`: submitting adds the trimmed text (non-empty) at the end and clears the input;
- each task is an `<li>` with a `<span>` showing its text and buttons `Edit`, `↑`, `↓` and `Delete`;
- `Edit` replaces the span with an `<input className="edit">` holding the text, plus `Save` and `Cancel` buttons. `Save` keeps the trimmed edit (an empty edit counts as Cancel); `Cancel` restores the old text. Only one task is edited at a time;
- `↑` and `↓` swap a task with its neighbour, doing nothing at either end;
- give each task an id when it is created, and key the rows by it.

```hint
State: `tasks` (an array of `{ id, text }`), `draft` (the new-task input), `editingId` (or `null`) and `editText`. Keep a counter for ids with `useRef(1)` (Level 7 covers refs), or simply use `Date.now() + Math.random()`.
---
Moving: `const move = (i, d) => { const j = i + d; if (j < 0 || j >= tasks.length) return; const next = tasks.slice(); [next[i], next[j]] = [next[j], next[i]]; setTasks(next) }`.
---
Starting an edit sets both `editingId` and `editText` (from that task's text). Save maps over `tasks` to replace the one with that id, then sets `editingId` back to `null`.
```

```challenge
import { useState } from 'react'

function TaskEditor() {
  return (
    <div>
      <form>
        <input className="new" />
        <button>Add</button>
      </form>
      <ul></ul>
    </div>
  )
}
```

```test
const t = render(<TaskEditor />)
const add = s => { typeInto(t.querySelector('input.new'), s); submit(t.querySelector('form')) }
const texts = () => [...t.querySelectorAll('li span')].map(s => s.textContent).join(',')
const row = name => [...t.querySelectorAll('li')].find(li => li.querySelector('span') && li.querySelector('span').textContent === name)
add('Write'); add('  Test '); add(''); add('Ship')
assert texts() === 'Write,Test,Ship' && t.querySelector('input.new').value === ''
click(byText(row('Ship'), '↑', 'button')); click(byText(row('Write'), '↑', 'button')); click(byText(row('Test'), '↓', 'button'))
assert texts() === 'Write,Ship,Test'
click(byText(row('Ship'), 'Edit', 'button')); typeInto(t.querySelector('input.edit'), '  Release  '); click(byText(t, 'Save', 'button'))
assert texts() === 'Write,Release,Test' && t.querySelector('input.edit') === null
click(byText(row('Write'), 'Edit', 'button')); typeInto(t.querySelector('input.edit'), 'Nope'); click(byText(t, 'Cancel', 'button'))
click(byText(row('Test'), 'Edit', 'button')); typeInto(t.querySelector('input.edit'), '   '); click(byText(t, 'Save', 'button'))
assert texts() === 'Write,Release,Test' && t.querySelectorAll('input.edit').length === 0
click(byText(row('Release'), 'Delete', 'button'))
assert texts() === 'Write,Test'
```

```solution
import { useState } from 'react'

let nextId = 1

function TaskEditor() {
  const [tasks, setTasks] = useState([])
  const [draft, setDraft] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editText, setEditText] = useState('')

  function add(e) {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    setTasks([...tasks, { id: nextId++, text }])
    setDraft('')
  }
  function move(i, d) {
    const j = i + d
    if (j < 0 || j >= tasks.length) return
    const next = tasks.slice()
    ;[next[i], next[j]] = [next[j], next[i]]
    setTasks(next)
  }
  function save(id) {
    const text = editText.trim()
    if (text) setTasks(tasks.map(t => (t.id === id ? { ...t, text } : t)))
    setEditingId(null)
  }

  return (
    <div>
      <form onSubmit={add}>
        <input className="new" value={draft} onChange={e => setDraft(e.target.value)} />
        <button>Add</button>
      </form>
      <ul>
        {tasks.map((t, i) => (
          <li key={t.id}>
            {editingId === t.id ? (
              <>
                <input className="edit" value={editText} onChange={e => setEditText(e.target.value)} />
                <button onClick={() => save(t.id)}>Save</button>
                <button onClick={() => setEditingId(null)}>Cancel</button>
              </>
            ) : (
              <>
                <span>{t.text}</span>
                <button onClick={() => { setEditingId(t.id); setEditText(t.text) }}>Edit</button>
                <button onClick={() => move(i, -1)}>↑</button>
                <button onClick={() => move(i, 1)}>↓</button>
                <button onClick={() => setTasks(tasks.filter(x => x.id !== t.id))}>Delete</button>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
```

## Challenge: order_form

Write `OrderForm({ onSubmit })`, a pizza order with a live price:

- `<input name="name">`; `<select name="size">` with values `S`, `M` (the default) and `L`; one checkbox per topping, `<input type="checkbox" value="olives">` and the same for `basil` and `chili`; radio buttons `name="delivery"` with values `pickup` (the default) and `delivery`; and a `<textarea name="address">`, shown **only** when delivery is chosen.
- `<p className="price">` shows the total as `$11.50`: size costs S 8, M 10, L 12, plus 1.50 per topping, plus 3 for delivery.
- The submit `<button>` (text `Order`) is `disabled` until the trimmed name is non-empty and, for delivery, the trimmed address is non-empty too.
- Submitting calls `onSubmit({ name, size, toppings, delivery, address, total })` with trimmed strings, toppings in the order olives, basil, chili, `address` as `''` for pickup, and `total` as a number.

```hint
One state object: `{ name: '', size: 'M', toppings: [], delivery: 'pickup', address: '' }`, and one `onChange` handler using `[e.target.name]`.
---
The total is derived: `({ S: 8, M: 10, L: 12 })[form.size] + 1.5 * form.toppings.length + (form.delivery === 'delivery' ? 3 : 0)`, shown with `.toFixed(2)`.
---
To keep the toppings in the fixed order, build them from the list of all toppings: `ALL.filter(t => form.toppings.includes(t))`.
```

```challenge
import { useState } from 'react'

function OrderForm({ onSubmit }) {
  return (
    <form>
      <input name="name" />
      <p className="price">$10.00</p>
      <button>Order</button>
    </form>
  )
}
```

```test
const orders = []
const f = render(<OrderForm onSubmit={o => orders.push(o)} />)
const q = s => f.querySelector(s), order = () => byText(f, 'Order', 'button')
assert textOf(q('.price')) === '$10.00' && order().disabled && q('textarea[name=address]') === null
typeInto(q('[name=name]'), '  Ada  '); typeInto(q('select[name=size]'), 'L'); click(q('input[value=chili]')); click(q('input[value=olives]'))
assert textOf(q('.price')) === '$15.00' && !order().disabled
click(q('input[name=delivery][value=delivery]'))
assert textOf(q('.price')) === '$18.00' && q('textarea[name=address]') !== null && order().disabled
typeInto(q('textarea[name=address]'), ' 1 Loop Rd '); click(q('input[value=chili]')); submit(q('form'))
assert orders.length === 1 && JSON.stringify(orders[0]) === JSON.stringify({ name: 'Ada', size: 'L', toppings: ['olives'], delivery: 'delivery', address: '1 Loop Rd', total: 16.5 })
click(q('input[name=delivery][value=pickup]')); click(q('input[value=chili]')); click(q('input[value=basil]')); submit(q('form'))
assert orders.length === 2 && JSON.stringify(orders[1].toppings) === '["olives","basil","chili"]' && orders[1].address === '' && orders[1].total === 16.5 && q('textarea') === null
```

```solution
import { useState } from 'react'

const ALL = ['olives', 'basil', 'chili']
const SIZE = { S: 8, M: 10, L: 12 }

function OrderForm({ onSubmit }) {
  const [form, setForm] = useState({ name: '', size: 'M', toppings: [], delivery: 'pickup', address: '' })
  const onChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }))
  const toggle = t => setForm(f => ({ ...f, toppings: f.toppings.includes(t) ? f.toppings.filter(x => x !== t) : [...f.toppings, t] }))

  const toppings = ALL.filter(t => form.toppings.includes(t))
  const isDelivery = form.delivery === 'delivery'
  const total = SIZE[form.size] + 1.5 * toppings.length + (isDelivery ? 3 : 0)
  const valid = form.name.trim() !== '' && (!isDelivery || form.address.trim() !== '')

  function handleSubmit(e) {
    e.preventDefault()
    if (!valid) return
    onSubmit({ name: form.name.trim(), size: form.size, toppings, delivery: form.delivery, address: isDelivery ? form.address.trim() : '', total })
  }

  return (
    <form onSubmit={handleSubmit}>
      <input name="name" value={form.name} onChange={onChange} />
      <select name="size" value={form.size} onChange={onChange}>
        <option value="S">Small</option>
        <option value="M">Medium</option>
        <option value="L">Large</option>
      </select>
      {ALL.map(t => (
        <label key={t}>
          <input type="checkbox" value={t} checked={form.toppings.includes(t)} onChange={() => toggle(t)} /> {t}
        </label>
      ))}
      {['pickup', 'delivery'].map(d => (
        <label key={d}>
          <input type="radio" name="delivery" value={d} checked={form.delivery === d} onChange={onChange} /> {d}
        </label>
      ))}
      {isDelivery && <textarea name="address" value={form.address} onChange={onChange} />}
      <p className="price">${total.toFixed(2)}</p>
      <button disabled={!valid}>Order</button>
    </form>
  )
}
```

## Challenge: contact_editor

Write `ContactsApp({ initial })`, where `initial` is an array of `{ id, name, email }`:

- a list of `<button className="pick">`s, one per contact, showing its **saved** name, and an editor for the selected contact (the first one at the start);
- the editor, a separate component, keeps a **draft** in its own state: an `<input name="name">` and `<input name="email">`, with `Save` (copies the draft into the app's contacts) and `Revert` (goes back to the saved values);
- picking another contact must show that contact's values in the editor, never the unsaved draft of the previous one;
- unsaved edits are simply dropped when another contact is picked.

```hint
`ContactsApp` holds `contacts` and `selectedId`. It renders `<Editor key={selectedId} contact={selected} onSave={...} />`.
---
Inside `Editor`: `const [draft, setDraft] = useState(contact)`. Its state is created from the prop only once, when the component first appears. That's exactly why the `key` is needed.
---
`onSave={updated => setContacts(cs => cs.map(c => (c.id === updated.id ? updated : c)))}`.
```

```challenge
import { useState } from 'react'

function ContactsApp({ initial }) {
  return <div>{initial.map(c => <button key={c.id} className="pick">{c.name}</button>)}</div>
}
```

```test
const app = render(<ContactsApp initial={[{ id: 1, name: 'Ada', email: 'ada@x.io' }, { id: 2, name: 'Bob', email: 'bob@x.io' }]} />)
const field = n => app.querySelector(`input[name=${n}]`), pick = name => byText(app, name, 'button')
assert field('name').value === 'Ada' && field('email').value === 'ada@x.io'
typeInto(field('name'), 'Ada Lovelace'); click(byText(app, 'Save', 'button'))
assert pick('Ada Lovelace') !== null && pick('Ada') === null
typeInto(field('email'), 'unsaved@x.io'); click(pick('Bob'))
assert field('name').value === 'Bob' && field('email').value === 'bob@x.io'
typeInto(field('name'), 'Robert'); click(byText(app, 'Revert', 'button'))
assert field('name').value === 'Bob' && pick('Robert') === null
click(pick('Ada Lovelace'))
assert field('name').value === 'Ada Lovelace' && field('email').value === 'ada@x.io' && app.querySelectorAll('button.pick').length === 2
```

```solution
import { useState } from 'react'

function Editor({ contact, onSave }) {
  const [draft, setDraft] = useState(contact)
  const onChange = e => setDraft(d => ({ ...d, [e.target.name]: e.target.value }))
  return (
    <div>
      <input name="name" value={draft.name} onChange={onChange} />
      <input name="email" value={draft.email} onChange={onChange} />
      <button onClick={() => onSave(draft)}>Save</button>
      <button onClick={() => setDraft(contact)}>Revert</button>
    </div>
  )
}

function ContactsApp({ initial }) {
  const [contacts, setContacts] = useState(initial)
  const [selectedId, setSelectedId] = useState(initial[0].id)
  const selected = contacts.find(c => c.id === selectedId)
  return (
    <div>
      {contacts.map(c => (
        <button key={c.id} className="pick" onClick={() => setSelectedId(c.id)}>{c.name}</button>
      ))}
      <Editor key={selectedId} contact={selected} onSave={updated => setContacts(cs => cs.map(c => (c.id === updated.id ? updated : c)))} />
    </div>
  )
}
```
