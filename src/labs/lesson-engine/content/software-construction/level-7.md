---
series: software-construction
level: 7
title: State Management
lang: javascript
---

# State Management

State is any value that persists between operations. A counter that increments, a shopping cart that accumulates items, a user session that remembers who is logged in — these are state. State is necessary. It is also the primary source of bugs in non-trivial programs.

The problem is not that state exists. The problem is when state is spread across many places, mutated from anywhere, and difficult to trace. A program where any piece of code can change any piece of state at any time is a program where understanding one part requires understanding the whole.

By the end of this lesson you will understand what state is, why its location and access patterns matter, how to minimise state and localise it correctly, and how to use state machines when state transitions need to be explicit.

## What state is and where it lives

```text
State lives in three places, with different implications for each:

LOCAL STATE — inside a function, lives for one call
  function sum(numbers) {
    let total = 0           // local state — born when called, dies when done
    for (const n of numbers) total += n
    return total
  }
  Easiest to understand. Cannot affect anything outside the function.

MODULE STATE — in a module's private variables, lives as long as the module
  let requestCount = 0     // module-level — persists across calls
  export function trackRequest() { requestCount++ }
  export function getCount() { return requestCount }
  Visible only to the module. Shared by all callers of that module.

GLOBAL STATE — accessible from anywhere
  window.currentUser = { id: '123' }   // visible to every piece of code
  Hardest to reason about. Any code anywhere can change it.
  Bugs become: "something changed currentUser between these two lines, but what?"
```

## Minimising and localising state

The rule: state should live at the lowest level that gives it the access it needs. Local is better than module-level. Module-level is better than global.

```javascript
// BAD: shared mutable state with no ownership
let currentFilters = { category: null, maxPrice: null, inStock: false }
let filteredProducts = []

function setCategory(cat) { currentFilters.category = cat }
function setMaxPrice(p)   { currentFilters.maxPrice = p }
function applyFilters()   { filteredProducts = filterProducts(currentFilters) }
// Any function anywhere can read or mutate currentFilters.
// When filteredProducts is wrong, who changed currentFilters?

// GOOD: state owned by one place, modified through a controlled interface
function createFilterState() {
  let filters = { category: null, maxPrice: null, inStock: false }

  return {
    setCategory(cat) { filters = { ...filters, category: cat } },
    setMaxPrice(p)   { filters = { ...filters, maxPrice: p } },
    getFilters()     { return { ...filters } },   // returns a copy — callers cannot mutate internals
  }
}

const filterState = createFilterState()
filterState.setCategory('electronics')
filterState.setMaxPrice(500)
const current = filterState.getFilters()   // { category: 'electronics', maxPrice: 500, inStock: false }
```

**What this shows:**

```text
What changed:
  filters is now private to createFilterState(). Only three functions can touch it.
  getFilters() returns a copy — callers see the state but cannot mutate it.
  Debugging is: "which of these three functions was called?" — not "who out of
  every function in the program might have touched this?"

This pattern — private state + controlled interface — is the essence of encapsulation,
whether in an object, a module, or a closure.
```

**CS lens:** The discipline of minimising mutable shared state is the practical application of the **principle of least privilege** applied to data: each piece of code should have access to only the state it genuinely needs to do its job. In functional programming, this is taken to the extreme — no mutable state at all. In practice, the goal is not zero state but **localised state**: state that is owned by exactly one module, modified through exactly one interface, and visible to exactly the code that needs it.

```check
Two variables, `isLoading` and `hasError`, track a request. What is the trouble?
- [x] Four combinations exist, including `isLoading && hasError`, which should be impossible :: One `status` value (`'idle' | 'loading' | 'error' | 'done'`) makes impossible states impossible to write.
- [ ] Booleans are slow :: Speed isn't the issue; invalid combinations are.
- [ ] Nothing :: The impossible combination will eventually happen through a bug.
```

```check
Where should a piece of state live?
- [ ] In a global variable, so everything can reach it :: Everything can then change it too, and bugs can come from anywhere.
- [x] In the smallest scope that needs it, changed only through a few named functions :: Fewer places that can change it means fewer places to look when it is wrong.
- [ ] Copied into every module that reads it :: Copies drift apart.
```

## State machines — when transitions matter

Some state is not just a value — it is a position in a sequence of allowed transitions. An order that goes from `pending` to `confirmed` to `shipped` to `delivered` (or `cancelled`) has transitions, not just values. Representing this as a plain string with if/else scattered everywhere misses the structure.

```javascript
// Without a state machine: scattered, error-prone
let status = 'pending'

function confirm(order) {
  if (status === 'pending') {
    status = 'confirmed'
    sendConfirmationEmail(order)
  }
  // What if status is 'shipped'? Nothing happens. Silent failure.
}

// With a state machine: explicit, enforceable
const TRANSITIONS = {
  pending:   ['confirmed', 'cancelled'],
  confirmed: ['shipped',   'cancelled'],
  shipped:   ['delivered'],
  delivered: [],
  cancelled: [],
}

function transition(currentState, nextState, action) {
  const allowed = TRANSITIONS[currentState]
  if (!allowed) throw new Error(`Unknown state: ${currentState}`)
  if (!allowed.includes(nextState)) {
    throw new Error(`Cannot transition from ${currentState} to ${nextState}`)
  }
  action()
  return nextState
}
```

**What this shows:**

```text
Using the state machine:
  status = transition('pending', 'confirmed', () => sendConfirmationEmail(order))
  → 'confirmed'   (valid transition)

  status = transition('delivered', 'confirmed', () => sendConfirmationEmail(order))
  → throws: "Cannot transition from delivered to confirmed"
  (attempting to go backwards — caught immediately)

  status = transition('pending', 'shipped', () => {})
  → throws: "Cannot transition from pending to shipped"
  (skipping 'confirmed' — caught immediately)

Before: invalid transitions fail silently, leaving state inconsistent.
After:  invalid transitions throw immediately at the point of the mistake.
```

**SE lens:** The most expensive category of bugs in production systems is **invalid state** — data in the database that represents something that should never have been possible (a shipped order with no tracking number, a confirmed payment with no user ID, a cancelled subscription with an active billing cycle). State machines make invalid transitions impossible at the code level. They are standard practice in payment systems, workflow engines, and any domain where state transitions have business or legal significance.

**Common mistakes:**
- Using booleans for state that has more than two values — `isLoading`, `isError`, `isSuccess` as three separate booleans allows the invalid state `isLoading: true, isError: true` simultaneously. Use a single state value: `'idle' | 'loading' | 'success' | 'error'`.
- Mutable state that is also a function argument — passing an object to a function that modifies it mixes two responsibilities. The function either computes a new value or modifies external state — not both.
- Global state for things that are not truly global — the current user might feel global, but a function that formats a report should receive the user it needs rather than reading from a global. Functions that depend on global state become untestable in isolation.

**Debug tip:** When a state bug occurs, the question is: "how did the system get into this state?" Add logging at every point where state changes: `console.log('State transition:', { from: currentState, to: nextState, trigger: 'userAction' })`. A log of state transitions is a time machine for understanding how the system reached a wrong state.

## Challenge: order_state_machine

Implement a state machine for a support ticket system. Tickets move through: `open` → `in_progress` → `resolved` → `closed`. A ticket can also be `cancelled` from `open` or `in_progress`. No other transitions are valid.

```hint
List each state's allowed next states: `open: ['in_progress', 'cancelled']`.
---
`closed` and `cancelled` are final: empty lists.
---
`if (!TICKET_TRANSITIONS[currentState]?.includes(nextState)) throw new Error(...)`.
```

```challenge
const TICKET_TRANSITIONS = {
  // fill in the allowed transitions for each state
}

function transitionTicket(currentState, nextState) {
  // Throws if the transition is invalid.
  // Returns nextState if valid.
}
```

```test
assert transitionTicket('open', 'in_progress') === 'in_progress'
assert transitionTicket('in_progress', 'resolved') === 'resolved'
assert transitionTicket('resolved', 'closed') === 'closed'
assert transitionTicket('open', 'cancelled') === 'cancelled'
assert transitionTicket('in_progress', 'cancelled') === 'cancelled'
let threw = false; try { transitionTicket('resolved', 'open') } catch { threw = true }
assert threw
```

## Challenge: tiny_store

Centralise state the way many apps do: `createStore(reducer, initialState)` returns:

- `getState()`: the current state;
- `dispatch(action)`: replaces the state with `reducer(state, action)`, then calls every subscriber with **no** arguments;
- `subscribe(listener)`: adds a listener and returns a function that removes it.

The reducer is pure: it returns a new state. If it throws, the state must stay as it was and no listener runs.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep `state` and a `Set` of listeners in the closure.
---
`dispatch`: compute `const next = reducer(state, action)` first; only then assign and notify.
---
`subscribe` returns `() => listeners.delete(listener)`.
```

```challenge javascript
function createStore(reducer, initialState) {
  return {}
}
```

```test
const counter = (state, action) => { if (action.type === 'add') return { count: state.count + action.by }; if (action.type === 'bad') throw new Error('bad'); return state }
const store = createStore(counter, { count: 0 }); let heard = 0; const stop = store.subscribe(() => heard++)
store.dispatch({ type: 'add', by: 2 }); store.dispatch({ type: 'add', by: 3 })
assert store.getState().count === 5 && heard === 2
stop(); store.dispatch({ type: 'add', by: 1 })
assert store.getState().count === 6 && heard === 2
let failed = false, other = 0; store.subscribe(() => other++); try { store.dispatch({ type: 'bad' }) } catch (e) { failed = true }
assert failed && store.getState().count === 6 && other === 0
const second = createStore(counter, { count: 1 }); let a = 0, b = 0; second.subscribe(() => a++); second.subscribe(() => b++); second.dispatch({ type: 'add', by: 1 })
assert a === 1 && b === 1 && second.getState().count === 2 && store.getState().count === 6
```

```solution
function createStore(reducer, initialState) {
  let state = initialState
  const listeners = new Set()
  return {
    getState() { return state },
    dispatch(action) {
      const next = reducer(state, action)
      state = next
      for (const listener of listeners) listener()
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
```
