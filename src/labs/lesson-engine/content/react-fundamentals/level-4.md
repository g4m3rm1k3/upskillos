---
series: react-fundamentals
level: 4
title: React — Putting It Together
lang: jsx
---

# React — Putting It Together

This level builds one real feature, a **team directory**: load the people from a server, search by name, filter by role, sort by a column, and select rows. It is small enough to read in one sitting, and shaped the way production React code is shaped. One custom hook owns the data and the rules. Presentational components only draw what they're given. A page component wires the two together. Each of the three is a challenge.

## The Shape of the Feature

```text
DirectoryPage                 wires everything; owns no rules of its own
├── useUserList(fetchUsers)   the hook: fetching, filtering, sorting, selection
├── <input> and <select>      controlled by the hook's query and role
└── UserTable                 draws rows and headers; reports clicks through props
```

The split follows one question: **who decides?** The hook decides which users are visible and in what order. The table decides nothing: it draws its `users` prop and calls `onSort` or `onToggle` when clicked. The page decides only where things go on the screen.

Because the rules live in the hook, they can be tested without any HTML. Because the table only takes props, it can be reused anywhere and shown with fake data. And when something looks wrong, you know where to look: a wrong order is a hook bug, and a wrong arrow is a table bug.

## A Presentational Component

```jsx
function SortButton({ column, label, sortBy, onSort }) {
  const active = sortBy === column
  return (
    <th aria-sort={active ? 'ascending' : 'none'}>
      <button onClick={() => onSort(column)}>{label}{active ? ' ▲' : ''}</button>
    </th>
  )
}

export default function App() {
  const users = [
    { id: 1, name: 'Mia Chen', role: 'Engineer' },
    { id: 2, name: 'Ben Ode', role: 'Designer' },
  ]
  return (
    <table>
      <thead>
        <tr>
          <SortButton column="name" label="Name" sortBy="name" onSort={c => console.log('sort by', c)} />
          <SortButton column="role" label="Role" sortBy="name" onSort={c => console.log('sort by', c)} />
        </tr>
      </thead>
      <tbody>
        {users.map(u => (
          <tr key={u.id}>
            <td>{u.name}</td>
            <td>{u.role}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
```

```output
Name ▲ Role
Mia Chen Engineer
Ben Ode Designer
```

**Walkthrough:**

- `SortButton` holds no state. It is told the current `sortBy`, and it reports a click by calling `onSort`. Click the headers in the preview: the console shows what a parent would receive.
- `aria-sort` on the header cell tells assistive technology which column the table is sorted by. The `▲` shows the same thing visually, so the meaning doesn't depend on the arrow alone.
- Nothing here re-sorts the rows. Sorting is a rule, and rules live in the hook. The table only draws what it is given.

## Deriving the Visible List

The hook keeps the **raw** list from the server plus the user's choices, and works out the visible list on every render, as in Level 2's "you might not need an effect":

```jsx
const all = [
  { id: 1, name: 'Mia Chen', role: 'Engineer', joined: '2021-03-01' },
  { id: 2, name: 'Ben Ode', role: 'Designer', joined: '2019-07-15' },
  { id: 3, name: 'Ana Lima', role: 'Engineer', joined: '2023-01-09' },
]

function visibleUsers(users, { query, role, sortBy }) {
  const q = query.trim().toLowerCase()
  return users
    .filter(u => u.name.toLowerCase().includes(q))
    .filter(u => role === '' || u.role === role)
    .slice() // sort changes the array it's given: work on a copy, never on state
    .sort((a, b) => a[sortBy].localeCompare(b[sortBy]))
}

export default function App() {
  const shown = visibleUsers(all, { query: ' a ', role: 'Engineer', sortBy: 'joined' })
  return <ol>{shown.map(u => <li key={u.id}>{u.name} ({u.joined})</li>)}</ol>
}
```

```output
Mia Chen (2021-03-01)
Ana Lima (2023-01-09)
```

**Walkthrough:**

- The filters and the sort are a plain function of the data and the choices. It is easy to test, and there's no extra state to keep in step.
- `sort` reorders the array it is given, in place. Here the filters have already made a new array, so `.slice()` is a safety net: if someone later deletes the filters, `sort` would otherwise reorder the state array itself, the mutation bug from Level 1.
- `localeCompare` compares strings the way people expect, and it sorts ISO dates (`2021-03-01`) correctly too, because they are written biggest unit first.
- Selection is kept as a list of **ids**, not of row positions. A position changes meaning when the list is filtered or sorted, but an id always means the same person.

```check
The user selects Ben, then types a search that hides Ben, then clears the search. With selection stored as ids, what happens?
- [x] Ben is still selected when he reappears :: The id stays in the selected list, whatever is currently visible, so filtering doesn't lose the user's choices.
- [ ] The selection is cleared, because Ben was filtered out :: Only code that removed his id would do that. Filtering changes what is shown, not what is chosen.
- [ ] A different person becomes selected :: That is the bug you get from storing row positions: position 1 means someone else after filtering.
```

## Challenge: createUserListState

Write the hook `useUserList(fetchUsers)`. A `Directory` component that uses it is given: make the hook do what `Directory` expects. `fetchUsers()` returns a promise of an array of `{ id, name, role, joined }`.

- `status`: `'loading'` until the promise settles, then `'ready'`, or `'error'` with `error` set to the error's message. `retry()` fetches again, going back to `'loading'`.
- `query` / `setQuery`: names containing the trimmed query (ignoring case) are shown.
- `role` / `setRole`: `''` shows every role; otherwise only that exact role is shown.
- `sortBy` / `setSortBy`: `'name'` (the default), `'role'` or `'joined'`, ascending, compared with `localeCompare`.
- `users`: the visible users; `total`: how many were loaded in all.
- `selected`: an array of ids; `toggle(id)` adds or removes one; `clearSelection()` empties it. Hidden users stay selected.

```hint
State: `status`, `error`, `all` (the raw list), `query`, `role`, `sortBy`, `selected` and an `attempt` counter for retry. The fetch effect depends on `[attempt]` and uses the `ignore` pattern from Level 2.
---
`users` is derived every render: filter by name, filter by role, then `.slice().sort((a, b) => a[sortBy].localeCompare(b[sortBy]))`.
---
`toggle = id => setSelected(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id]))`.
```

```challenge
import { useState, useEffect } from 'react'

function useUserList(fetchUsers) {
  return {
    status: 'loading', error: null, users: [], total: 0,
    query: '', setQuery: () => {}, role: '', setRole: () => {}, sortBy: 'name', setSortBy: () => {},
    selected: [], toggle: () => {}, clearSelection: () => {}, retry: () => {},
  }
}

function Directory({ fetchUsers }) {
  const list = useUserList(fetchUsers)
  if (list.status === 'loading') return <p className="status">Loading…</p>
  if (list.status === 'error') return <p className="status">Failed: {list.error} <button onClick={list.retry}>Retry</button></p>
  return (
    <div>
      <input className="q" value={list.query} onChange={e => list.setQuery(e.target.value)} />
      <select className="role" value={list.role} onChange={e => list.setRole(e.target.value)}>
        <option value="">All</option>
        <option>Engineer</option>
        <option>Designer</option>
      </select>
      <select className="sort" value={list.sortBy} onChange={e => list.setSortBy(e.target.value)}>
        <option value="name">Name</option>
        <option value="role">Role</option>
        <option value="joined">Joined</option>
      </select>
      <ul>
        {list.users.map(u => (
          <li key={u.id} onClick={() => list.toggle(u.id)} className={list.selected.includes(u.id) ? 'sel' : undefined}>{u.name}</li>
        ))}
      </ul>
      <p className="count">{list.users.length} of {list.total}, {list.selected.length} selected</p>
      <button onClick={list.clearSelection}>Clear</button>
    </div>
  )
}
```

```test
const people = [{ id: 1, name: 'Mia Chen', role: 'Engineer', joined: '2021-03-01' }, { id: 2, name: 'Ben Ode', role: 'Designer', joined: '2019-07-15' }, { id: 3, name: 'Ana Lima', role: 'Engineer', joined: '2023-01-09' }, { id: 4, name: 'Zoe Park', role: 'Designer', joined: '2020-11-30' }]
let attempt = 0
const fetchUsers = () => ++attempt === 1 ? Promise.reject(new Error('Server down')) : Promise.resolve(people)
const d = render(<Directory fetchUsers={fetchUsers} />)
const names = () => [...d.querySelectorAll('li')].map(li => li.textContent).join(',')
const wasLoading = textOf(d) === 'Loading…'
await settle()
assert wasLoading && textOf(d.querySelector('.status')) === 'Failed: Server down Retry'
click(byText(d, 'Retry', 'button')); await settle()
assert attempt === 2 && names() === 'Ana Lima,Ben Ode,Mia Chen,Zoe Park' && textOf(d.querySelector('.count')) === '4 of 4, 0 selected'
typeInto(d.querySelector('.q'), '  A '); typeInto(d.querySelector('.role'), 'Engineer'); typeInto(d.querySelector('.sort'), 'joined')
assert names() === 'Mia Chen,Ana Lima' && textOf(d.querySelector('.count')) === '2 of 4, 0 selected'
click(byText(d, 'Mia Chen', 'li')); typeInto(d.querySelector('.role'), 'Designer')
assert names() === 'Zoe Park' && textOf(d.querySelector('.count')) === '1 of 4, 1 selected'
typeInto(d.querySelector('.q'), ''); typeInto(d.querySelector('.role'), ''); typeInto(d.querySelector('.sort'), 'role'); click(byText(d, 'Ben Ode', 'li'))
assert names() === 'Ben Ode,Zoe Park,Mia Chen,Ana Lima' && d.querySelectorAll('li.sel').length === 2 && textOf(d.querySelector('.count')) === '4 of 4, 2 selected'
click(byText(d, 'Clear', 'button'))
assert d.querySelectorAll('li.sel').length === 0 && textOf(d.querySelector('.count')) === '4 of 4, 0 selected'
```

```solution
import { useState, useEffect } from 'react'

function useUserList(fetchUsers) {
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState(null)
  const [all, setAll] = useState([])
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('')
  const [sortBy, setSortBy] = useState('name')
  const [selected, setSelected] = useState([])
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let ignore = false
    setStatus('loading')
    fetchUsers()
      .then(users => { if (!ignore) { setAll(users); setStatus('ready') } })
      .catch(err => { if (!ignore) { setError(err.message); setStatus('error') } })
    return () => { ignore = true }
  }, [attempt])

  const q = query.trim().toLowerCase()
  const users = all
    .filter(u => u.name.toLowerCase().includes(q))
    .filter(u => role === '' || u.role === role)
    .slice()
    .sort((a, b) => a[sortBy].localeCompare(b[sortBy]))

  return {
    status, error, users, total: all.length,
    query, setQuery, role, setRole, sortBy, setSortBy,
    selected,
    toggle: id => setSelected(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id])),
    clearSelection: () => setSelected([]),
    retry: () => setAttempt(a => a + 1),
  }
}

function Directory({ fetchUsers }) {
  const list = useUserList(fetchUsers)
  if (list.status === 'loading') return <p className="status">Loading…</p>
  if (list.status === 'error') return <p className="status">Failed: {list.error} <button onClick={list.retry}>Retry</button></p>
  return (
    <div>
      <input className="q" value={list.query} onChange={e => list.setQuery(e.target.value)} />
      <select className="role" value={list.role} onChange={e => list.setRole(e.target.value)}>
        <option value="">All</option>
        <option>Engineer</option>
        <option>Designer</option>
      </select>
      <select className="sort" value={list.sortBy} onChange={e => list.setSortBy(e.target.value)}>
        <option value="name">Name</option>
        <option value="role">Role</option>
        <option value="joined">Joined</option>
      </select>
      <ul>
        {list.users.map(u => (
          <li key={u.id} onClick={() => list.toggle(u.id)} className={list.selected.includes(u.id) ? 'sel' : undefined}>{u.name}</li>
        ))}
      </ul>
      <p className="count">{list.users.length} of {list.total}, {list.selected.length} selected</p>
      <button onClick={list.clearSelection}>Clear</button>
    </div>
  )
}
```

## Challenge: user_table

Write the presentational `UserTable({ users, sortBy, onSort, selected, onToggle })`. It holds **no state**.

- A `<table>` with a `<thead>` row of three `<th>`s for `name`, `role` and `joined`, labelled `Name`, `Role` and `Joined`. Each contains a `<button>` that calls `onSort(column)`. The `<th>` for the current `sortBy` has `aria-sort="ascending"`; the others have `aria-sort="none"`.
- A `<tbody>` with one `<tr>` per user, keyed by id: a first cell with an `<input type="checkbox">` that is `checked` when the id is in `selected` and calls `onToggle(id)` when changed, then the name, role and joined date in three more cells.
- With no users, the body has a single row: `<td colSpan={4}>No users match</td>`.

The header therefore needs one empty `<th>` first, above the checkboxes.

```hint
An array of columns keeps the header short: `const cols = [['name', 'Name'], ['role', 'Role'], ['joined', 'Joined']]`, then `cols.map(([key, label]) => <th key={key} aria-sort={...}>...</th>)`.
---
`<input type="checkbox" checked={selected.includes(u.id)} onChange={() => onToggle(u.id)} />`. With `checked` but no `onChange`, React warns that the field is read-only.
---
`{users.length === 0 ? <tr><td colSpan={4}>No users match</td></tr> : users.map(...)}`. `colSpan` is camelCase in JSX.
```

```challenge
function UserTable({ users, sortBy, onSort, selected, onToggle }) {
  return <table></table>
}
```

```test
const warnings = []
console.error = (...args) => warnings.push(args.join(' '))
const sorts = [], toggles = []
const people = [{ id: 7, name: 'Mia Chen', role: 'Engineer', joined: '2021-03-01' }, { id: 9, name: 'Ben Ode', role: 'Designer', joined: '2019-07-15' }]
const t = render(<UserTable users={people} sortBy="role" onSort={c => sorts.push(c)} selected={[9]} onToggle={id => toggles.push(id)} />)
assert [...t.querySelectorAll('thead th')].map(th => th.getAttribute('aria-sort')).join() === ',none,ascending,none' && textOf(t.querySelector('thead')) === 'Name Role Joined'
click(byText(t, 'Joined', 'button')); click(byText(t, 'Name', 'button'))
assert sorts.join() === 'joined,name' && toggles.length === 0
const rows = t.querySelectorAll('tbody tr')
assert rows.length === 2 && textOf(rows[1]) === 'Ben Ode Designer 2019-07-15' && rows[1].querySelectorAll('td').length === 4 && rows[1].querySelector('input').checked && !rows[0].querySelector('input').checked
click(rows[0].querySelector('input'))
assert toggles.join() === '7' && !warnings.some(w => /unique "key"|without an `onChange`/.test(w))
const e = render(<UserTable users={[]} sortBy="name" onSort={() => {}} selected={[]} onToggle={() => {}} />)
assert textOf(e.querySelector('tbody')) === 'No users match' && e.querySelector('tbody td').colSpan === 4 && e.querySelector('th[aria-sort=ascending]').textContent === 'Name'
```

```solution
function UserTable({ users, sortBy, onSort, selected, onToggle }) {
  const cols = [['name', 'Name'], ['role', 'Role'], ['joined', 'Joined']]
  return (
    <table>
      <thead>
        <tr>
          <th></th>
          {cols.map(([key, label]) => (
            <th key={key} aria-sort={sortBy === key ? 'ascending' : 'none'}>
              <button onClick={() => onSort(key)}>{label}</button>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {users.length === 0 ? (
          <tr>
            <td colSpan={4}>No users match</td>
          </tr>
        ) : (
          users.map(u => (
            <tr key={u.id}>
              <td>
                <input type="checkbox" checked={selected.includes(u.id)} onChange={() => onToggle(u.id)} />
              </td>
              <td>{u.name}</td>
              <td>{u.role}</td>
              <td>{u.joined}</td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  )
}
```

## Challenge: directory_page

Now wire the feature. The finished `useUserList` and `UserTable` are given. Write `DirectoryPage({ fetchUsers })`:

- while loading, `<p className="status">Loading team…</p>`; on error, `<p className="status">Could not load: message</p>` and a `<button>Try again</button>` that retries;
- when ready: a search `<input type="search">` and a role `<select>` (options `All` with value `''`, `Engineer`, `Designer`), both controlled by the hook;
- a `<p className="count">` reading `Showing 2 of 4`, followed by `· 1 selected` when anything is selected, so `Showing 2 of 4 · 1 selected`;
- a `<button>Clear selection</button>`, shown only when something is selected;
- the `UserTable`, given the hook's visible users, sort and selection.

```hint
`const list = useUserList(fetchUsers)`, then early returns for `'loading'` and `'error'`, as `Directory` did in the first challenge.
---
`<UserTable users={list.users} sortBy={list.sortBy} onSort={list.setSortBy} selected={list.selected} onToggle={list.toggle} />`: the table's props line up with what the hook returns.
---
The count text: `` `Showing ${list.users.length} of ${list.total}` + (list.selected.length ? ` · ${list.selected.length} selected` : '') ``.
```

```challenge
import { useState, useEffect } from 'react'

// Given: the hook from the first challenge.
function useUserList(fetchUsers) {
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState(null)
  const [all, setAll] = useState([])
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('')
  const [sortBy, setSortBy] = useState('name')
  const [selected, setSelected] = useState([])
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let ignore = false
    setStatus('loading')
    fetchUsers()
      .then(users => { if (!ignore) { setAll(users); setStatus('ready') } })
      .catch(err => { if (!ignore) { setError(err.message); setStatus('error') } })
    return () => { ignore = true }
  }, [attempt])
  const q = query.trim().toLowerCase()
  const users = all
    .filter(u => u.name.toLowerCase().includes(q))
    .filter(u => role === '' || u.role === role)
    .slice()
    .sort((a, b) => a[sortBy].localeCompare(b[sortBy]))
  return {
    status, error, users, total: all.length, query, setQuery, role, setRole, sortBy, setSortBy, selected,
    toggle: id => setSelected(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id])),
    clearSelection: () => setSelected([]),
    retry: () => setAttempt(a => a + 1),
  }
}

// Given: the table from the second challenge.
function UserTable({ users, sortBy, onSort, selected, onToggle }) {
  const cols = [['name', 'Name'], ['role', 'Role'], ['joined', 'Joined']]
  return (
    <table>
      <thead>
        <tr>
          <th></th>
          {cols.map(([key, label]) => (
            <th key={key} aria-sort={sortBy === key ? 'ascending' : 'none'}>
              <button onClick={() => onSort(key)}>{label}</button>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {users.length === 0 ? (
          <tr><td colSpan={4}>No users match</td></tr>
        ) : (
          users.map(u => (
            <tr key={u.id}>
              <td><input type="checkbox" checked={selected.includes(u.id)} onChange={() => onToggle(u.id)} /></td>
              <td>{u.name}</td>
              <td>{u.role}</td>
              <td>{u.joined}</td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  )
}

function DirectoryPage({ fetchUsers }) {
  return <p className="status">Loading team…</p>
}
```

```test
const people = [{ id: 1, name: 'Mia Chen', role: 'Engineer', joined: '2021-03-01' }, { id: 2, name: 'Ben Ode', role: 'Designer', joined: '2019-07-15' }, { id: 3, name: 'Ana Lima', role: 'Engineer', joined: '2023-01-09' }, { id: 4, name: 'Zoe Park', role: 'Designer', joined: '2020-11-30' }]
let n = 0
const p = render(<DirectoryPage fetchUsers={() => ++n === 1 ? Promise.reject(new Error('timeout')) : Promise.resolve(people)} />)
await settle()
assert textOf(p.querySelector('.status')) === 'Could not load: timeout' && byText(p, 'Try again', 'button') !== null
click(byText(p, 'Try again', 'button'))
const loading = textOf(p.querySelector('.status')) === 'Loading team…'
await settle()
assert loading && textOf(p.querySelector('.count')) === 'Showing 4 of 4' && byText(p, 'Clear selection', 'button') === null && p.querySelectorAll('tbody tr').length === 4
typeInto(p.querySelector('input[type=search]'), 'a'); typeInto(p.querySelector('select'), 'Engineer'); click(byText(p, 'Joined', 'button'))
assert [...p.querySelectorAll('tbody tr')].map(r => r.cells[1].textContent).join() === 'Mia Chen,Ana Lima' && textOf(p.querySelector('.count')) === 'Showing 2 of 4'
click(p.querySelector('tbody input[type=checkbox]'))
assert textOf(p.querySelector('.count')) === 'Showing 2 of 4 · 1 selected' && byText(p, 'Clear selection', 'button') !== null
click(byText(p, 'Clear selection', 'button')); typeInto(p.querySelector('select'), ''); typeInto(p.querySelector('input[type=search]'), 'zzz')
assert textOf(p.querySelector('.count')) === 'Showing 0 of 4' && textOf(p.querySelector('tbody')) === 'No users match' && byText(p, 'Clear selection', 'button') === null
```

```solution
import { useState, useEffect } from 'react'

// Given: the hook from the first challenge.
function useUserList(fetchUsers) {
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState(null)
  const [all, setAll] = useState([])
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('')
  const [sortBy, setSortBy] = useState('name')
  const [selected, setSelected] = useState([])
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let ignore = false
    setStatus('loading')
    fetchUsers()
      .then(users => { if (!ignore) { setAll(users); setStatus('ready') } })
      .catch(err => { if (!ignore) { setError(err.message); setStatus('error') } })
    return () => { ignore = true }
  }, [attempt])
  const q = query.trim().toLowerCase()
  const users = all
    .filter(u => u.name.toLowerCase().includes(q))
    .filter(u => role === '' || u.role === role)
    .slice()
    .sort((a, b) => a[sortBy].localeCompare(b[sortBy]))
  return {
    status, error, users, total: all.length, query, setQuery, role, setRole, sortBy, setSortBy, selected,
    toggle: id => setSelected(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id])),
    clearSelection: () => setSelected([]),
    retry: () => setAttempt(a => a + 1),
  }
}

// Given: the table from the second challenge.
function UserTable({ users, sortBy, onSort, selected, onToggle }) {
  const cols = [['name', 'Name'], ['role', 'Role'], ['joined', 'Joined']]
  return (
    <table>
      <thead>
        <tr>
          <th></th>
          {cols.map(([key, label]) => (
            <th key={key} aria-sort={sortBy === key ? 'ascending' : 'none'}>
              <button onClick={() => onSort(key)}>{label}</button>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {users.length === 0 ? (
          <tr><td colSpan={4}>No users match</td></tr>
        ) : (
          users.map(u => (
            <tr key={u.id}>
              <td><input type="checkbox" checked={selected.includes(u.id)} onChange={() => onToggle(u.id)} /></td>
              <td>{u.name}</td>
              <td>{u.role}</td>
              <td>{u.joined}</td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  )
}

function DirectoryPage({ fetchUsers }) {
  const list = useUserList(fetchUsers)
  if (list.status === 'loading') return <p className="status">Loading team…</p>
  if (list.status === 'error') {
    return (
      <div>
        <p className="status">Could not load: {list.error}</p>
        <button onClick={list.retry}>Try again</button>
      </div>
    )
  }
  const count = `Showing ${list.users.length} of ${list.total}` + (list.selected.length ? ` · ${list.selected.length} selected` : '')
  return (
    <div>
      <input type="search" value={list.query} onChange={e => list.setQuery(e.target.value)} />
      <select value={list.role} onChange={e => list.setRole(e.target.value)}>
        <option value="">All</option>
        <option>Engineer</option>
        <option>Designer</option>
      </select>
      <p className="count">{count}</p>
      {list.selected.length > 0 && <button onClick={list.clearSelection}>Clear selection</button>}
      <UserTable users={list.users} sortBy={list.sortBy} onSort={list.setSortBy} selected={list.selected} onToggle={list.toggle} />
    </div>
  )
}
```
