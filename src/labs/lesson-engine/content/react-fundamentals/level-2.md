---
series: react-fundamentals
level: 2
title: useEffect and Data Fetching
lang: jsx
---

# useEffect and Data Fetching

A component's render must be **pure**: from the same props and state, it returns the same description, and it changes nothing outside itself. But real apps must change things outside: start a timer, fetch data from a server, subscribe to a socket, set the page title. `useEffect` is where that code goes. React runs it **after** the screen has been updated, and you tell React when to run it again and how to undo it. Most effect bugs come from getting one of those two wrong, so this level spends its time on exactly that.

## When an Effect Runs

Predict the page, and the order of the console lines.

```jsx
import { useState, useEffect } from 'react'

export default function App() {
  const [count, setCount] = useState(0)
  console.log('render', count)

  useEffect(() => {
    console.log('effect after every render, count =', count)
  })
  useEffect(() => {
    console.log('effect once, after the first render')
  }, [])
  useEffect(() => {
    console.log('effect because count changed to', count)
  }, [count])

  return <button onClick={() => setCount(count + 1)}>Count: {count}</button>
}
```

```output
Count: 0
render 0
effect after every render, count = 0
effect once, after the first render
effect because count changed to 0
```

**Walkthrough:**

- The render runs first and prints `render 0`. Only after React has put the button on the screen do the effects run, in the order they were written.
- The second argument, the **dependency array**, says when the effect runs again:
  - no array: after every render;
  - `[]`: only after the first render (when the component **mounts**);
  - `[count]`: after the first render, and after any render where `count` has changed since the last one.
- Click the button in the preview. You'll see `render 1`, then the first and third effects. The `[]` effect stays quiet.
- The dependency array isn't a list of "triggers you choose". It should contain **every** prop, state value or function from the component that the effect reads. Leaving one out means the effect keeps using an old value, the same stale-snapshot problem as Level 1.

## Cleaning Up

An effect that starts something must stop it. Return a function from the effect, and React calls it before running the effect again and when the component is removed.

```jsx
import { useState, useEffect } from 'react'

function Clock({ every }) {
  const [ticks, setTicks] = useState(0)
  useEffect(() => {
    console.log('start a timer every', every, 'ms')
    const id = setInterval(() => setTicks(t => t + 1), every)
    return () => {
      console.log('stop the timer for', every, 'ms')
      clearInterval(id)
    }
  }, [every])
  return <p>{ticks} ticks</p>
}

export default function App() {
  const [speed, setSpeed] = useState(1000)
  const [shown, setShown] = useState(true)
  return (
    <div>
      <button onClick={() => setSpeed(speed === 1000 ? 250 : 1000)}>Speed: {speed} ms</button>
      <button onClick={() => setShown(!shown)}>{shown ? 'Hide' : 'Show'}</button>
      {shown && <Clock every={speed} />}
    </div>
  )
}
```

```output
Speed: 1000 ms Hide
0 ticks
start a timer every 1000 ms
```

**Walkthrough:**

- The effect starts an interval and returns a **clean-up** function that clears it.
- Change the speed: the console shows "stop … 1000", then "start … 250". Because `every` is a dependency, React cleans up the old effect before running the new one, so only one timer is ever running.
- Click **Hide**: `Clock` is removed, its clean-up runs, and the timer stops. Without the clean-up, every Hide/Show or speed change would leave another timer running, calling `setTicks` on a component that no longer exists.
- `setTicks(t => t + 1)` uses an updater function. The interval callback was created once, in the render where `ticks` was 0. Writing `setTicks(ticks + 1)` would set 1 forever.

```check
An effect subscribes to a chat room for `roomId` and depends on `[roomId]`. The user switches from room 1 to room 2. What runs, in what order?
- [ ] Only the effect for room 2, since the old effect is finished :: Room 1's subscription is still open until something closes it. That's the clean-up's job.
- [x] Room 1's clean-up (unsubscribe), then the effect for room 2 (subscribe) :: React always cleans up the previous run of an effect before running it again with new dependencies.
- [ ] The effect for room 2, then room 1's clean-up :: Clean-up comes first, so the two subscriptions never overlap.
```

## Fetching Data, and the Race You Must Handle

A fetch takes time, can fail, and may come back after the user has already asked for something else. This example uses a fake server, `fetchUser`, that answers more slowly for user 1 than for user 2, so the race is easy to see.

```jsx
import { useState, useEffect } from 'react'

const people = { 1: 'Ada Lovelace', 2: 'Alan Turing' }
function fetchUser(id) {
  return new Promise((resolve, reject) => {
    setTimeout(() => (people[id] ? resolve({ id, name: people[id] }) : reject(new Error('No user ' + id))), id === 1 ? 1500 : 300)
  })
}

function Profile({ id }) {
  const [user, setUser] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => {
    let ignore = false
    setUser(null)
    setError(null)
    fetchUser(id)
      .then(u => { if (!ignore) setUser(u) })
      .catch(e => { if (!ignore) setError(e.message) })
    return () => { ignore = true } // a newer id arrived: ignore this answer
  }, [id])

  if (error) return <p>Error: {error}</p>
  if (!user) return <p>Loading user {id}…</p>
  return <p>{user.name}</p>
}

export default function App() {
  const [id, setId] = useState(1)
  return (
    <div>
      {[1, 2, 3].map(n => <button key={n} onClick={() => setId(n)}>User {n}</button>)}
      <Profile id={id} />
    </div>
  )
}
```

```output
User 1 User 2 User 3
Loading user 1…
```

**Walkthrough:**

- There are three states to show: loading, failed and loaded. Every fetching component needs all three.
- The effect depends on `[id]`, so changing the id starts a new fetch.
- **The race:** click User 1 and then quickly User 2. User 2's answer arrives first (300 ms), then User 1's (1500 ms). Without the `ignore` flag, the late answer would overwrite the screen, and you'd see Ada under the User 2 button. The clean-up for the id-1 run sets its own `ignore` to true, so its late answer is dropped.
- User 3 doesn't exist, so the promise rejects and the error branch shows.
- `async` can't be used directly on the effect function (it would return a promise, not a clean-up), but you can define and call an `async` function inside the effect.

## You Might Not Need an Effect

Effects are for talking to things **outside** React. A value that can be calculated from props and state should be calculated during render instead:

```jsx
import { useState } from 'react'

export default function App() {
  const [items] = useState([{ name: 'Pen', price: 2 }, { name: 'Book', price: 12 }, { name: 'Bag', price: 30 }])
  const [maxPrice, setMaxPrice] = useState(15)

  // Not: const [visible, setVisible] = useState([]); useEffect(() => setVisible(...), [items, maxPrice])
  const visible = items.filter(i => i.price <= maxPrice)
  const total = visible.reduce((sum, i) => sum + i.price, 0)

  return (
    <div>
      <input type="range" min="0" max="40" value={maxPrice} onChange={e => setMaxPrice(Number(e.target.value))} />
      <p>Up to ${maxPrice}: {visible.map(i => i.name).join(', ')} (total ${total})</p>
    </div>
  )
}
```

```output
Up to $15: Pen, Book (total $14)
```

**Walkthrough:**

- `visible` and `total` are **derived**: worked out on every render from the state. They are always in step, with no extra state and no extra render.
- The effect version renders once with stale `visible`, runs the effect, sets state, and renders again. That is slower, and between the two renders the screen shows wrong data.
- Rule of thumb: if you are writing `useEffect(() => setSomething(f(x)), [x])`, delete the effect and compute `f(x)` while rendering.

## Challenge: useDataFetcher

Write `UserCard({ id, fetchUser })`. `fetchUser(id)` returns a promise of `{ name, email }`, or rejects with an `Error`.

- While loading, show `<p className="status">Loading…</p>`.
- On success, show `<h3>` with the name and `<p className="email">` with the email.
- On failure, show `<p className="status error">Error: message</p>`, using the error's message, and a `<button>Retry</button>` that fetches again.
- Fetch when the card appears and again whenever `id` changes, going back to Loading each time. An answer for an id the card is **no longer showing** must never appear.

The tests use a fake `fetchUser` whose promises they settle by hand, in whatever order they choose.

```hint
Keep `const [state, setState] = useState({ status: 'loading' })`. A single state object makes it impossible to show stale data and an error at once.
---
Inside `useEffect(() => { let ignore = false; ...; return () => { ignore = true } }, [id, attempt])`, set loading, call `fetchUser(id)`, and only `setState` when `!ignore`.
---
For Retry, keep an `attempt` counter in state and put it in the dependency array. Clicking Retry does `setAttempt(a => a + 1)`, which reruns the effect.
```

```challenge
import { useState, useEffect } from 'react'

function UserCard({ id, fetchUser }) {
  return <p className="status">Loading…</p>
}
```

```test
const calls = []
const fetchUser = id => new Promise((resolve, reject) => calls.push({ id, resolve, reject }))
const card = render(<UserCard id={1} fetchUser={fetchUser} />)
calls[0].resolve({ name: 'Ada', email: 'ada@example.com' }); await settle()
assert calls.length === 1 && textOf(card.querySelector('h3')) === 'Ada' && textOf(card.querySelector('.email')) === 'ada@example.com' && card.querySelector('.status') === null
rerender(card, <UserCard id={2} fetchUser={fetchUser} />)
const loadingAgain = textOf(card.querySelector('.status')) === 'Loading…' && card.querySelector('h3') === null
rerender(card, <UserCard id={3} fetchUser={fetchUser} />)
calls[2].resolve({ name: 'Grace', email: 'g@x.io' }); await settle(); calls[1].resolve({ name: 'STALE', email: 's@x.io' }); await settle()
assert loadingAgain && calls.map(c => c.id).join() === '1,2,3' && textOf(card.querySelector('h3')) === 'Grace'
const bad = render(<UserCard id={9} fetchUser={fetchUser} />)
calls[3].reject(new Error('Not found')); await settle()
assert textOf(bad.querySelector('.status.error')) === 'Error: Not found' && bad.querySelector('h3') === null
click(byText(bad, 'Retry', 'button'))
const retried = calls.length === 5 && calls[4].id === 9 && textOf(bad.querySelector('.status')) === 'Loading…'
calls[4].resolve({ name: 'Found', email: 'f@x.io' }); await settle()
assert retried && textOf(bad.querySelector('h3')) === 'Found' && bad.querySelector('button') === null
```

```solution
import { useState, useEffect } from 'react'

function UserCard({ id, fetchUser }) {
  const [state, setState] = useState({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let ignore = false
    setState({ status: 'loading' })
    fetchUser(id)
      .then(user => { if (!ignore) setState({ status: 'done', user }) })
      .catch(err => { if (!ignore) setState({ status: 'error', message: err.message }) })
    return () => { ignore = true }
  }, [id, attempt])

  if (state.status === 'loading') return <p className="status">Loading…</p>
  if (state.status === 'error') {
    return (
      <div>
        <p className="status error">Error: {state.message}</p>
        <button onClick={() => setAttempt(a => a + 1)}>Retry</button>
      </div>
    )
  }
  return (
    <div>
      <h3>{state.user.name}</h3>
      <p className="email">{state.user.email}</p>
    </div>
  )
}
```

## Challenge: stopwatch

Write `Stopwatch()`:

- an `<output>` showing elapsed seconds with one decimal, starting at `0.0`;
- a `<button>` reading `Start` that starts it, and reads `Stop` while it runs;
- a `<button>Reset</button>` that stops it and returns to `0.0`;
- while running, update every **100 ms**; stopping and starting again continues from where it stopped;
- no timer may be left running when the watch is stopped or the component is removed.

The tests use fake timers, so time moves only when they say so, and they count how many timers are still pending.

```hint
Keep `running` (true or false) and `tenths` (a whole number) in state. Show `(tenths / 10).toFixed(1)`.
---
`useEffect(() => { if (!running) return; const id = setInterval(() => setTenths(t => t + 1), 100); return () => clearInterval(id) }, [running])`. Returning nothing when stopped means no timer exists.
---
Reset: `setRunning(false); setTenths(0)`. Because `running` changes, the effect's clean-up clears the interval.
```

```challenge
import { useState, useEffect } from 'react'

function Stopwatch() {
  return (
    <div>
      <output>0.0</output>
      <button>Start</button>
      <button>Reset</button>
    </div>
  )
}
```

```test
const clock = useFakeTimers()
const w = render(<Stopwatch />)
const out = () => w.querySelector('output').textContent
const toggle = () => w.querySelectorAll('button')[0]
clock.advance(1000)
assert out() === '0.0' && toggle().textContent === 'Start' && clock.pending() === 0
click(toggle()); clock.advance(1250)
assert out() === '1.2' && toggle().textContent === 'Stop' && clock.pending() === 1
click(toggle()); clock.advance(5000)
assert out() === '1.2' && toggle().textContent === 'Start' && clock.pending() === 0
click(toggle()); clock.advance(800)
assert out() === '2.0'
click(byText(w, 'Reset', 'button'))
assert out() === '0.0' && toggle().textContent === 'Start' && clock.pending() === 0
click(toggle()); clock.advance(300); unmount(w)
assert clock.pending() === 0
```

```solution
import { useState, useEffect } from 'react'

function Stopwatch() {
  const [running, setRunning] = useState(false)
  const [tenths, setTenths] = useState(0)

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setTenths(t => t + 1), 100)
    return () => clearInterval(id)
  }, [running])

  return (
    <div>
      <output>{(tenths / 10).toFixed(1)}</output>
      <button onClick={() => setRunning(r => !r)}>{running ? 'Stop' : 'Start'}</button>
      <button onClick={() => { setRunning(false); setTenths(0) }}>Reset</button>
    </div>
  )
}
```

## Challenge: debounced_search

Write `SearchBox({ search })`. `search(query)` returns a promise of an array of strings.

- A controlled `<input>`. Searching waits until the user has stopped typing for **300 ms** (that's called **debouncing**), then calls `search` with the trimmed text. A query that is empty after trimming makes no call and shows no results.
- While a search is in flight, show `<p className="status">Searching…</p>`.
- Show the results as `<li>`s in a `<ul>`, or `<p className="status">No results</p>` for an empty array.
- If the user types again before an answer arrives, that answer is out of date and must never be shown.

The tests use fake timers and a fake `search` whose answers they release by hand.

```hint
Debounce inside an effect on `[query]`: `const id = setTimeout(() => { ... }, 300); return () => clearTimeout(id)`. Each keystroke's clean-up cancels the previous timer, so only a pause lets it fire.
---
The same clean-up can also mark the request stale: `let ignore = false` at the start of the effect, and `ignore = true` in the clean-up, next to `clearTimeout`.
---
Keep `results` (`null` for "nothing to show") and `searching` in state. Clear both in the effect when the trimmed query is empty, and return early.
```

```challenge
import { useState, useEffect } from 'react'

function SearchBox({ search }) {
  return (
    <div>
      <input />
    </div>
  )
}
```

```test
const clock = useFakeTimers()
const calls = []
const search = q => new Promise(resolve => calls.push({ q, resolve }))
const s = render(<SearchBox search={search} />)
const input = () => s.querySelector('input')
typeInto(input(), 'r'); clock.advance(100); typeInto(input(), 're'); clock.advance(100); typeInto(input(), 'rea  ')
assert calls.length === 0 && input().value === 'rea  '
clock.advance(300)
assert calls.length === 1 && calls[0].q === 'rea' && textOf(s.querySelector('.status')) === 'Searching…'
calls[0].resolve(['react', 'realm']); await settle()
assert [...s.querySelectorAll('li')].map(li => li.textContent).join() === 'react,realm' && s.querySelector('.status') === null
typeInto(input(), 'vue'); clock.advance(300); typeInto(input(), 'vuex'); clock.advance(300); calls[1].resolve(['STALE']); await settle()
const noStale = !/STALE/.test(textOf(s)) && calls.length === 3
calls[2].resolve([]); await settle()
assert noStale && textOf(s.querySelector('.status')) === 'No results' && s.querySelectorAll('li').length === 0
typeInto(input(), '   '); clock.advance(1000)
assert calls.length === 3 && s.querySelector('ul') === null && s.querySelector('.status') === null
```

```solution
import { useState, useEffect } from 'react'

function SearchBox({ search }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    const q = query.trim()
    if (q === '') {
      setResults(null)
      setSearching(false)
      return
    }
    let ignore = false
    const id = setTimeout(() => {
      setSearching(true)
      search(q).then(found => {
        if (ignore) return
        setResults(found)
        setSearching(false)
      })
    }, 300)
    return () => {
      ignore = true
      clearTimeout(id)
    }
  }, [query])

  return (
    <div>
      <input value={query} onChange={e => setQuery(e.target.value)} />
      {searching && <p className="status">Searching…</p>}
      {!searching && results && results.length === 0 && <p className="status">No results</p>}
      {!searching && results && results.length > 0 && (
        <ul>{results.map(r => <li key={r}>{r}</li>)}</ul>
      )}
    </div>
  )
}
```
