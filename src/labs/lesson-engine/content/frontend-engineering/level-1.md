---
series: frontend-engineering
level: 1
title: State Management Patterns
lang: javascript
---

# State Management Patterns

As a frontend application grows, state becomes harder to manage. A simple `const state = {}` object works for a small app. When the app has dozens of components, all reading and writing different parts of state, you need patterns that make state changes predictable, traceable, and testable.

Three patterns scale from small to large: local state (per-component), shared store (one shared state object), and the reducer pattern (state transitions as pure functions). By the end of this lesson you will understand when to use each and how to implement the store + reducer pattern that powers Redux, Vuex, and React's `useReducer`.

## Local state: the simplest case

```javascript
// LOCAL STATE: state owned by a single component
function createCounter(container) {
  let count = 0   // local state — not shared with anything

  function render() {
    container.innerHTML = `
      <span>${count}</span>
      <button id="dec">-</button>
      <button id="inc">+</button>
    `
    container.querySelector('#inc').onclick = () => { count++; render() }
    container.querySelector('#dec').onclick = () => { count--; render() }
  }

  render()
}

// Use local state when:
//   → Only one component needs this data
//   → No other part of the app cares about this state
// Do NOT use local state when:
//   → Multiple components need the same data
//   → The data needs to survive the component being destroyed
//   → You need to debug or log state changes across the app
```

## Shared store: a single source of truth

```javascript
// SHARED STORE: one object holds all application state
function createStore(initialState) {
  let state = { ...initialState }
  const subscribers = []

  return {
    getState() {
      return state
    },

    setState(updater) {
      const newState = typeof updater === 'function'
        ? updater(state)
        : { ...state, ...updater }

      if (newState !== state) {
        state = newState
        subscribers.forEach(fn => fn(state))
      }
    },

    subscribe(fn) {
      subscribers.push(fn)
      return () => {
        const i = subscribers.indexOf(fn)
        if (i > -1) subscribers.splice(i, 1)
      }
    }
  }
}

// Usage:
const store = createStore({ count: 0, user: null, items: [] })

// Components subscribe to state changes
store.subscribe((state) => {
  document.getElementById('count').textContent = state.count
})

// Event handlers update state
document.getElementById('increment').onclick = () => {
  store.setState(s => ({ ...s, count: s.count + 1 }))
}
```

**What this shows:**

```text
SHARED STORE RULES:
  → State is READ-ONLY from outside the store
    Components call store.getState() — they never modify state directly
  → State is updated through store.setState() — one centralised update path
  → Components subscribe to state changes and re-render themselves
  → The store notifies all subscribers on every state change

  BENEFITS:
  → Any component can read any part of state
  → State changes are traceable (you can log every setState call)
  → Components are decoupled from each other (talk to the store, not each other)
  → State can be serialised (for debugging, persistence, undo/redo)
```

## The reducer pattern

The reducer pattern makes state transitions explicit: instead of arbitrary state mutations, all changes go through a reducer — a pure function that takes `(state, action) → newState`.

```javascript
// REDUCER: a pure function that describes all possible state transitions
function cartReducer(state, action) {
  switch (action.type) {
    case 'ADD_ITEM': {
      const existing = state.items.find(i => i.id === action.item.id)
      if (existing) {
        return {
          ...state,
          items: state.items.map(i =>
            i.id === action.item.id
              ? { ...i, quantity: i.quantity + 1 }
              : i
          )
        }
      }
      return {
        ...state,
        items: [...state.items, { ...action.item, quantity: 1 }]
      }
    }

    case 'REMOVE_ITEM':
      return {
        ...state,
        items: state.items.filter(i => i.id !== action.id)
      }

    case 'APPLY_COUPON':
      return { ...state, coupon: action.code }

    case 'CLEAR_CART':
      return { items: [], coupon: null }

    default:
      return state   // unknown action → return state unchanged
  }
}

// STORE WITH REDUCER: dispatch actions instead of direct setState
function createReducerStore(reducer, initialState) {
  let state = initialState
  const subscribers = []

  return {
    getState: () => state,
    dispatch(action) {
      const newState = reducer(state, action)
      if (newState !== state) {
        state = newState
        subscribers.forEach(fn => fn(state))
      }
    },
    subscribe(fn) {
      subscribers.push(fn)
      return () => subscribers.splice(subscribers.indexOf(fn), 1)
    },
  }
}

const cartStore = createReducerStore(cartReducer, { items: [], coupon: null })

// Dispatch actions (not direct mutations):
cartStore.dispatch({ type: 'ADD_ITEM', item: { id: 'w1', name: 'Widget', price: 9.99 } })
cartStore.dispatch({ type: 'APPLY_COUPON', code: 'SAVE10' })
```

**CS lens:** The reducer pattern is the **state machine formalised**: the state is the current state; the action is the input event; the reducer is the transition function. Given any state and any action, the transition function deterministically produces the next state. Because the reducer is a pure function, you can trace every state transition: record every action dispatched, and you can replay them in any order to reproduce any sequence of states. This is how Redux's time-travel debugger works — it replays actions from a log.

```check
Why must a reducer return a **new** object instead of changing the old one?
- [x] Code that decides whether to re-render compares references: `prev === next`. A mutated object looks unchanged :: Immutable updates make "did anything change?" a single comparison.
- [ ] JavaScript objects can't be changed :: They can; that's the problem.
- [ ] New objects are faster to create :: Copying costs something; it's paid for by cheap change detection.
```

```check
A dropdown's open/closed flag is used only by that dropdown. Where should it live?
- [ ] In the global store, so everything is in one place :: Global state for local concerns adds noise and coupling.
- [x] In the component's local state :: Lift state up only when more than one component needs it.
- [ ] In `localStorage` :: It doesn't need to survive a reload.
```

## Derived state and selectors

Computing values from state should be done in selectors — pure functions that derive computed values from state.

```javascript
// SELECTORS: pure functions that compute derived state
function selectCartTotal(state) {
  return state.cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0)
}

function selectCartItemCount(state) {
  return state.cart.items.reduce((sum, item) => sum + item.quantity, 0)
}

function selectDiscountedTotal(state) {
  const total = selectCartTotal(state)
  if (!state.cart.coupon) return total
  const discounts = { SAVE10: 0.10, FLAT20: null }
  // ... apply coupon
  return total
}

// Components use selectors to read derived state:
store.subscribe((state) => {
  document.getElementById('cart-total').textContent =
    `$${selectCartTotal(state).toFixed(2)}`
  document.getElementById('item-count').textContent =
    selectCartItemCount(state)
})
```

**What this shows:**

```text
SELECTORS SOLVE:
  → Computed values are not duplicated in state (total is not stored; it is derived)
  → Computed values are always consistent with source data
  → Selectors are pure functions → easy to test
  → Selectors can be memoised: if state.cart hasn't changed, selectCartTotal returns
    the cached result immediately (this is how Reselect works in Redux)

  RULE: Do not store derived values in state.
        If total can be computed from items and coupon, it should be computed,
        not stored. Storing it creates two sources of truth and sync bugs.
```

**SE lens:** The selector pattern is the application of the **single source of truth** principle to derived state. If the cart total is computed from items and coupons, and also stored separately in `state.cartTotal`, any bug that updates items without recalculating total creates a stale `cartTotal`. Selectors eliminate this by computing derived values on demand from the authoritative source. Memoised selectors eliminate the performance cost of recomputation when the source data has not changed.

**Common mistakes:**
- Putting derived values in state — `state.total = items.reduce(...)` — when items change, total must be manually updated. Easy to forget, causes subtle bugs. Use selectors instead.
- Deeply nested state mutation — `state.user.profile.settings.theme = 'dark'` — mutates state in place. The store's subscribers won't see the change (reference equality check fails). Always create new objects: `{ ...state, user: { ...state.user, profile: { ...state.user.profile, settings: { ...state.user.profile.settings, theme: 'dark' } } } }`. Or use immer for ergonomic immutable updates.
- Too much in one store — one global store for a large app with hundreds of state fields becomes hard to reason about. Split by domain: cartStore, userStore, catalogStore.

**Debug tip:** Add an action logger to the store: every dispatched action and the resulting state is logged to the console. `console.log('[action]', action.type, '→', newState)`. This makes state transitions visible and makes it trivial to find the action that caused unexpected state. In production: structured logging of action types (not full payloads — they may contain PII) to your monitoring system.

## Challenge: reducer_store

Write `createTodoReducer()`, returning a reducer `(state, action) => newState` that never changes the state it's given. With `state` undefined it starts from `{ todos: [], nextId: 1, filter: 'all' }`.

- `ADD_TODO` `{ text }`: adds `{ id: nextId, text, done: false }` with the text trimmed, and increments `nextId`. Empty text (after trimming) changes nothing.
- `TOGGLE_TODO` and `DELETE_TODO` `{ id }`: toggle or remove that todo. Todos you didn't change keep their **same object**.
- `SET_FILTER` `{ filter }`: `'all'`, `'active'` or `'done'`; anything else changes nothing.

"Changes nothing" means returning the **same state object**, so the app can skip re-rendering. An unknown action, an unknown id or setting the filter it already has all return the same object.

Also write `selectVisibleTodos(state)` for the current filter.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`switch (action.type)` with a `case` per action and `default: return state`. A default parameter, `state = INITIAL`, handles the start.
---
Toggle with `map`, returning the same todo object for every id that doesn't match. Check the id exists first (`some`), and return `state` if it doesn't.
---
`ADD_TODO`: `{ ...state, todos: [...state.todos, newTodo], nextId: state.nextId + 1 }`.
```

```challenge javascript
function createTodoReducer() {
  // return (state, action) => newState
}

function selectVisibleTodos(state) {
  // todos for state.filter
}
```

```test
const reducer = createTodoReducer()
const empty = reducer(undefined, { type: '@@INIT' })
let state = reducer(empty, { type: 'ADD_TODO', text: '  Buy milk ' })
assert empty.todos.length === 0 && state.todos[0].text === 'Buy milk' && state.todos[0].id === 1 && state.nextId === 2
const before = reducer(state, { type: 'ADD_TODO', text: 'Read book' })
state = reducer(before, { type: 'TOGGLE_TODO', id: 1 })
assert state.todos[0].done === true && before.todos[0].done === false && state.todos[1] === before.todos[1]
assert reducer(state, { type: 'ADD_TODO', text: '   ' }) === state && reducer(state, { type: 'TOGGLE_TODO', id: 99 }) === state && reducer(state, { type: 'DELETE_TODO', id: 99 }) === state
state = reducer(state, { type: 'SET_FILTER', filter: 'active' })
assert selectVisibleTodos(state).map((t) => t.text).join() === 'Read book' && reducer(state, { type: 'SET_FILTER', filter: 'bogus' }) === state && reducer(state, { type: 'SET_FILTER', filter: 'active' }) === state
const deleted = reducer(state, { type: 'DELETE_TODO', id: 2 })
assert deleted.todos.length === 1 && state.todos.length === 2 && reducer(deleted, { type: 'UNKNOWN' }) === deleted
assert selectVisibleTodos(reducer(deleted, { type: 'SET_FILTER', filter: 'done' })).length === 1
```

```solution
const INITIAL_TODOS = { todos: [], nextId: 1, filter: 'all' }
const FILTERS = ['all', 'active', 'done']

function createTodoReducer() {
  return function reducer(state = INITIAL_TODOS, action) {
    const exists = (id) => state.todos.some((todo) => todo.id === id)
    switch (action.type) {
      case 'ADD_TODO': {
        const text = (action.text ?? '').trim()
        if (!text) return state
        const todo = { id: state.nextId, text, done: false }
        return { ...state, todos: [...state.todos, todo], nextId: state.nextId + 1 }
      }
      case 'TOGGLE_TODO':
        if (!exists(action.id)) return state
        return {
          ...state,
          todos: state.todos.map((todo) => (todo.id === action.id ? { ...todo, done: !todo.done } : todo)),
        }
      case 'DELETE_TODO':
        if (!exists(action.id)) return state
        return { ...state, todos: state.todos.filter((todo) => todo.id !== action.id) }
      case 'SET_FILTER':
        if (!FILTERS.includes(action.filter) || action.filter === state.filter) return state
        return { ...state, filter: action.filter }
      default:
        return state
    }
  }
}

function selectVisibleTodos(state) {
  if (state.filter === 'active') return state.todos.filter((todo) => !todo.done)
  if (state.filter === 'done') return state.todos.filter((todo) => todo.done)
  return state.todos
}
```

## Challenge: create_store

Write the store that holds a reducer's state: `createStore(reducer, initialState)`.

- If `initialState` is undefined, start from `reducer(undefined, { type: '@@INIT' })`.
- `getState()`.
- `dispatch(action)`: runs the reducer and returns the action. Listeners are called only if the state **actually changed** (a new object), so a no-op action costs no re-render.
- `subscribe(listener)`: returns an unsubscribe function.
- A reducer that calls `dispatch` while running gets `Error('Reducers may not dispatch')`. Reducers must be pure; the error makes a broken one fail loudly. After that error the store must still work.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep `state`, a `Set` of listeners and a `dispatching` flag.
---
In `dispatch`: throw if `dispatching`; otherwise set it, run the reducer inside `try`, and clear it in `finally`, so a thrown error can't leave the store stuck.
---
`if (next !== state) { state = next; [...listeners].forEach((listener) => listener()) }`. Copying the set first means a listener that unsubscribes during the loop doesn't disturb it.
```

```challenge javascript
function createStore(reducer, initialState) {
  // getState, dispatch, subscribe
}
```

```test
const counter = (state = { count: 0 }, action) => (action.type === 'inc' ? { count: state.count + (action.by ?? 1) } : state)
const store = createStore(counter)
let calls = 0
const unsubscribe = store.subscribe(() => calls++)
assert store.getState().count === 0 && store.dispatch({ type: 'inc', by: 2 }).type === 'inc' && store.getState().count === 2 && calls === 1
store.dispatch({ type: 'nothing' })
assert calls === 1
unsubscribe(); store.dispatch({ type: 'inc' })
assert calls === 1 && store.getState().count === 3 && createStore(counter, { count: 10 }).getState().count === 10
let nested = null
let message = ''
nested = createStore((state = 0, action) => { if (action.type === 'go') nested.dispatch({ type: 'again' }); return state + 1 })
try { nested.dispatch({ type: 'go' }) } catch (error) { message = error.message }
assert message === 'Reducers may not dispatch' && nested.getState() === 1
nested.dispatch({ type: 'ok' })
assert nested.getState() === 2
```

```solution
function createStore(reducer, initialState) {
  let state = initialState === undefined ? reducer(undefined, { type: '@@INIT' }) : initialState
  let dispatching = false
  const listeners = new Set()

  return {
    getState: () => state,
    dispatch(action) {
      if (dispatching) throw new Error('Reducers may not dispatch')
      let next
      try {
        dispatching = true
        next = reducer(state, action)
      } finally {
        dispatching = false
      }
      if (next !== state) {
        state = next
        ;[...listeners].forEach((listener) => listener())
      }
      return action
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
```

## Challenge: memo_selector

A selector that filters or totals runs on every render. Write `createSelector(inputs, compute)`, which skips the work when nothing it depends on has changed:

- `inputs` is an array of functions, each picking one piece of state (`(state) => state.todos`).
- The selector runs every input, and calls `compute(...inputValues)` only if some input value differs (by `===`) from the last call's. Otherwise it returns the **same** result object as last time, so a component given it can skip re-rendering too.
- `selector.recomputations()` says how many times `compute` has run.

This is why reducers must keep unchanged data as the same objects: the selector's cheap `===` check depends on it.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Remember `lastArgs` and `lastResult` in the closure.
---
`const args = inputs.map((input) => input(state))`, then `lastArgs && args.every((arg, i) => arg === lastArgs[i])` means nothing changed.
---
Count each call to `compute` in a variable that `selector.recomputations` returns.
```

```challenge javascript
function createSelector(inputs, compute) {
  // recompute only when an input value changes
}
```

```test
const selectVisible = createSelector([(s) => s.todos, (s) => s.filter], (todos, filter) => todos.filter((t) => filter === 'all' || (filter === 'done') === t.done))
const todos = [{ text: 'a', done: true }, { text: 'b', done: false }]
const state = { todos, filter: 'done', theme: 'dark' }
const first = selectVisible(state)
assert first.length === 1 && selectVisible({ ...state, theme: 'light' }) === first && selectVisible.recomputations() === 1
const second = selectVisible({ ...state, filter: 'all' })
assert second.length === 2 && selectVisible.recomputations() === 2
assert selectVisible({ ...state, filter: 'all', todos: [...todos] }) !== second && selectVisible.recomputations() === 3
const total = createSelector([(s) => s.items], (items) => items.reduce((sum, item) => sum + item.price, 0))
const items = [{ price: 2 }, { price: 3 }]
assert total({ items }) === 5 && total({ items }) === 5 && total.recomputations() === 1 && total({ items: [] }) === 0 && total.recomputations() === 2
```

```solution
function createSelector(inputs, compute) {
  let lastArgs = null
  let lastResult
  let recomputations = 0

  function selector(state) {
    const args = inputs.map((input) => input(state))
    const unchanged = lastArgs !== null && args.every((arg, i) => arg === lastArgs[i])
    if (unchanged) return lastResult
    lastArgs = args
    recomputations++
    lastResult = compute(...args)
    return lastResult
  }

  selector.recomputations = () => recomputations
  return selector
}
```
