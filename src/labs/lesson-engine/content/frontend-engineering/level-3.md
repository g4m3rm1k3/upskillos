---
series: frontend-engineering
level: 3
title: Frontend Engineering — Putting It Together
lang: javascript
---

# Frontend Engineering — Putting It Together

The three concepts you have learned — the state/render/event model and component thinking, state management patterns (local state, shared store, reducer), and accessibility — are the foundation of professional frontend engineering. This capstone lesson integrates them by building a complete, accessible, state-managed interactive component: a filterable product list.

## The design

```text
COMPONENT: FilterableProductList
  STATE:
    products: Product[]     (loaded from API)
    filter:   string        (current search term)
    loading:  boolean       (while fetching)
    error:    string | null (fetch error)

  ACTIONS:
    SET_FILTER(text)    → update filter, recompute visible list
    LOAD_PRODUCTS       → set loading: true
    PRODUCTS_LOADED(ps) → set products, loading: false
    LOAD_ERROR(msg)     → set error, loading: false

  DERIVED STATE:
    visibleProducts: products that match the filter

  DOM:
    search input (accessible label, aria-live on results count)
    product list (role="list", each item role="listitem")
    loading indicator (aria-live="polite")
    error message (role="alert")
```

## The reducer

```javascript
const initialState = {
  products: [],
  filter: '',
  loading: false,
  error: null,
}

function productListReducer(state, action) {
  switch (action.type) {
    case 'SET_FILTER':
      return { ...state, filter: action.text }

    case 'LOAD_PRODUCTS':
      return { ...state, loading: true, error: null }

    case 'PRODUCTS_LOADED':
      return { ...state, products: action.products, loading: false }

    case 'LOAD_ERROR':
      return { ...state, error: action.message, loading: false }

    default:
      return state
  }
}

// Selector: compute visible products from state
function selectVisibleProducts(state) {
  const term = state.filter.toLowerCase().trim()
  if (!term) return state.products
  return state.products.filter(p =>
    p.name.toLowerCase().includes(term) ||
    p.category.toLowerCase().includes(term)
  )
}
```

## The component

```javascript
function createProductList(container, fetchProducts) {
  const store = createReducerStore(productListReducer, initialState)

  // Render: derive the DOM from state
  function render(state) {
    const visible = selectVisibleProducts(state)

    container.innerHTML = `
      <div class="search-area">
        <label for="product-search">Search products</label>
        <input
          type="search"
          id="product-search"
          value="${escapeHtml(state.filter)}"
          placeholder="Search by name or category"
          aria-controls="product-results"
        >
        <span aria-live="polite" id="results-count" aria-atomic="true">
          ${state.loading ? 'Loading...' : `${visible.length} product${visible.length !== 1 ? 's' : ''}`}
        </span>
      </div>

      ${state.error
        ? `<div role="alert" class="error">${escapeHtml(state.error)}</div>`
        : ''
      }

      <ul id="product-results" role="list" aria-label="Products">
        ${visible.map(p => `
          <li role="listitem" class="product-card">
            <h3>${escapeHtml(p.name)}</h3>
            <p class="category">${escapeHtml(p.category)}</p>
            <p class="price">$${p.price.toFixed(2)}</p>
          </li>
        `).join('')}
      </ul>
    `

    // Re-attach event listeners after innerHTML replacement
    const input = container.querySelector('#product-search')
    if (input) {
      input.addEventListener('input', (e) => {
        store.dispatch({ type: 'SET_FILTER', text: e.target.value })
      })
      // Keep focus on the input if it was focused before render:
      if (document.activeElement?.id === 'product-search') {
        input.focus()
      }
    }
  }

  // Subscribe to state changes → re-render
  store.subscribe(render)

  // Initial load
  async function load() {
    store.dispatch({ type: 'LOAD_PRODUCTS' })
    try {
      const products = await fetchProducts()
      store.dispatch({ type: 'PRODUCTS_LOADED', products })
    } catch (err) {
      store.dispatch({ type: 'LOAD_ERROR', message: err.message })
    }
  }

  // Initial render with loading state
  render(store.getState())
  load()

  return {
    getState: () => store.getState(),
    setFilter: (text) => store.dispatch({ type: 'SET_FILTER', text }),
    reload: load,
  }
}
```

```check
Why do `loading` and `error` live in the state instead of being handled with a spinner shown and hidden by hand?
- [x] The screen is rendered from state, so every combination (loading, failed, loaded, empty) is explicit and can be tested :: Hand-managed spinners get stuck when a code path forgets to hide them.
- [ ] Reducers can't run async code :: True, but not the reason these values are state.
- [ ] It makes the request faster :: It changes nothing about the network.
```

```check
The user types "lap", then "laptop". The response for "lap" arrives **after** the one for "laptop". What goes wrong without a guard?
- [ ] Nothing; the latest request always finishes last :: Networks don't promise that.
- [x] The older "lap" results overwrite the "laptop" results, and the screen shows the wrong products :: Tag each request and ignore responses that aren't for the latest one.
- [ ] The browser cancels the older request automatically :: Only if you abort it yourself.
```

## Accessibility decisions explained

```text
<label for="product-search">:
  Every input has a visible label. Placeholder alone is insufficient.
  Users of screen readers hear "Search products, edit text" when they focus the input.

aria-controls="product-results":
  The search input announces that it controls the results list.
  Screen readers: "Search products, edit text, controls product-results list"

aria-live="polite" on results count:
  When the filter changes and the count updates, screen readers announce:
  "5 products" (politely — waits until the user is quiet).
  Without aria-live: screen reader users don't know the results changed.

aria-atomic="true":
  The entire results count string is announced as one unit.
  Without it: only the changed characters are announced ("5" instead of "5 products").

role="alert" on the error:
  Alerts are announced immediately (equivalent to aria-live="assertive").
  Error messages need to be announced immediately — they are urgent.

role="list" + role="listitem":
  Removes the default list bullet styling without losing the semantic list role.
  (CSS `list-style: none` on <ul> sometimes removes list semantics in some browsers.
  Adding role="list" ensures screen readers still announce it as a list.)
```

**CS lens:** The render function demonstrates the **unidirectional data flow** pattern: state → render → events → dispatch → new state → render. This is the same as the MVC loop, made explicit: all state flows in one direction through the reducer, all DOM updates are derived from state, all user interactions dispatch actions. This makes the data flow auditable: you can trace any DOM change back to the action that caused it.

**SE lens:** The key engineering decision in this component is innerHTML replacement vs. targeted DOM updates. innerHTML is simpler to write and understand; it becomes a problem when there are many items or when DOM state must be preserved (scroll position, text input focus, animations). The focus restoration hack (`if (document.activeElement?.id === 'product-search') input.focus()`) is a code smell — it signals that innerHTML replacement is the wrong model for a component with user input. In a production app, this would use targeted updates or a virtual DOM. For a lesson, innerHTML shows the pattern clearly.

**Common mistakes in frontend state management:**
- Conflating UI state with domain state — loading/error/filter are UI state (how the app is displaying); products are domain state (the actual data). Keep them separate: different concerns, different lifetimes, different sources of truth.
- Updating state from inside the render function — `store.dispatch()` inside `render()` creates an infinite loop. The render function should be a pure view of state; it should not trigger state transitions.
- Not cleaning up subscriptions — `store.subscribe(render)` creates a subscriber. If the component is destroyed without calling the unsubscribe function, the render function is still called on every state change, updating a detached DOM tree.

## Challenge: product_reducer

Write the product list's reducer and selector, including protection against stale responses.

`createProductListReducer()` returns a reducer. With state undefined it starts from `{ products: [], filter: '', loading: false, error: null, requestId: null }`.

- `LOAD_PRODUCTS` `{ requestId }`: loading, error cleared, and this request becomes the latest.
- `PRODUCTS_LOADED` `{ requestId, products }` and `LOAD_ERROR` `{ requestId, message }`: applied only if `requestId` is the latest; a response for an older request returns the same state. A load error keeps the products already shown.
- `SET_FILTER` `{ text }`.
- Unknown actions return the same state.

`selectVisibleProducts(state)`: products whose name or category contains the filter text, ignoring case and surrounding spaces; an empty filter returns `state.products` itself.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Every response action starts with the same guard: `if (action.requestId !== state.requestId) return state`.
---
`LOAD_ERROR`: `{ ...state, loading: false, error: action.message }`. Products aren't touched.
---
In the selector: `const text = state.filter.trim().toLowerCase()`; if it's empty, return `state.products`; otherwise filter on `name.toLowerCase().includes(text) || category.toLowerCase().includes(text)`.
```

```challenge javascript
function createProductListReducer() {
  // return the reducer
}

function selectVisibleProducts(state) {
  // filter by name or category
}
```

```test
const reducer = createProductListReducer()
let s = reducer(undefined, { type: '@@INIT' })
s = reducer(s, { type: 'LOAD_PRODUCTS', requestId: 1 })
assert s.loading === true && s.error === null && s.products.length === 0 && s.requestId === 1
const products = [{ id: 1, name: 'Widget', category: 'tools' }, { id: 2, name: 'Gadget', category: 'Tech' }, { id: 3, name: 'Toolbox', category: 'storage' }]
s = reducer(s, { type: 'LOAD_PRODUCTS', requestId: 2 })
const stale = reducer(s, { type: 'PRODUCTS_LOADED', requestId: 1, products: [{ id: 9, name: 'Old', category: 'old' }] })
assert stale === s && reducer(s, { type: 'LOAD_ERROR', requestId: 1, message: 'late failure' }) === s
s = reducer(s, { type: 'PRODUCTS_LOADED', requestId: 2, products })
assert s.loading === false && s.products === products
s = reducer(s, { type: 'SET_FILTER', text: '  TOOL ' })
assert selectVisibleProducts(s).map((p) => p.name).join() === 'Widget,Toolbox' && selectVisibleProducts(reducer(s, { type: 'SET_FILTER', text: 'tech' }))[0].name === 'Gadget'
s = reducer(reducer(s, { type: 'LOAD_PRODUCTS', requestId: 3 }), { type: 'LOAD_ERROR', requestId: 3, message: 'Network failure' })
assert s.error === 'Network failure' && s.loading === false && s.products.length === 3 && reducer(s, { type: 'NOOP' }) === s
assert selectVisibleProducts(reducer(s, { type: 'SET_FILTER', text: '   ' })) === s.products
```

```solution
const INITIAL_PRODUCTS = { products: [], filter: '', loading: false, error: null, requestId: null }

function createProductListReducer() {
  return function reducer(state = INITIAL_PRODUCTS, action) {
    switch (action.type) {
      case 'LOAD_PRODUCTS':
        return { ...state, loading: true, error: null, requestId: action.requestId }
      case 'PRODUCTS_LOADED':
        if (action.requestId !== state.requestId) return state
        return { ...state, loading: false, products: action.products }
      case 'LOAD_ERROR':
        if (action.requestId !== state.requestId) return state
        return { ...state, loading: false, error: action.message }
      case 'SET_FILTER':
        return { ...state, filter: action.text }
      default:
        return state
    }
  }
}

function selectVisibleProducts(state) {
  const text = state.filter.trim().toLowerCase()
  if (!text) return state.products
  return state.products.filter(
    (product) => product.name.toLowerCase().includes(text) || product.category.toLowerCase().includes(text),
  )
}
```

## Challenge: load_products

The reducer only records what happened; something has to make the request and report it. Write `loadProducts(store, api)`, an async action:

- Give the request a new id, larger than any before (a counter outside the function).
- Dispatch `{ type: 'LOAD_PRODUCTS', requestId }`, then await `api.fetchProducts()`.
- On success dispatch `{ type: 'PRODUCTS_LOADED', requestId, products }`; on failure `{ type: 'LOAD_ERROR', requestId, message }` with the error's message. Never let the error escape: the caller is an event handler with nobody to catch it.
- Resolve to the request id.

The tests start two loads where the first one's response arrives last, and check every action carries its own request's id, which is what lets the reducer drop the stale one.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`let lastRequestId = 0` outside the function; inside, `const requestId = ++lastRequestId`.
---
Wrap only the `await` and the success dispatch in `try`; dispatch the error in `catch`.
---
Every dispatch inside uses the `requestId` captured at the start, never the counter's current value: by the time the response arrives, the counter may have moved on.
```

```challenge javascript
async function loadProducts(store, api) {
  // dispatch LOAD_PRODUCTS, then PRODUCTS_LOADED or LOAD_ERROR, all with the same requestId
}
```

```test
const actions = []
const store = { dispatch: (action) => actions.push(action) }
const delays = [60, 10]
const api = { fetchProducts: () => { const delay = delays.shift(); return new Promise((resolve) => setTimeout(() => resolve([{ id: delay }]), delay)) } }
const [firstId, secondId] = await Promise.all([loadProducts(store, api), loadProducts(store, api)])
assert secondId > firstId && actions.length === 4 && actions[0].type === 'LOAD_PRODUCTS' && actions[1].type === 'LOAD_PRODUCTS'
assert actions[2].type === 'PRODUCTS_LOADED' && actions[2].requestId === secondId && actions[2].products[0].id === 10
assert actions[3].requestId === firstId && actions[3].products[0].id === 60 && actions[0].requestId === firstId
actions.length = 0
const failedId = await loadProducts(store, { fetchProducts: async () => { throw new Error('Network failure') } })
assert actions.length === 2 && actions[1].type === 'LOAD_ERROR' && actions[1].message === 'Network failure' && actions[1].requestId === failedId && failedId > secondId
```

```solution
let lastRequestId = 0

async function loadProducts(store, api) {
  const requestId = ++lastRequestId
  store.dispatch({ type: 'LOAD_PRODUCTS', requestId })
  try {
    const products = await api.fetchProducts()
    store.dispatch({ type: 'PRODUCTS_LOADED', requestId, products })
  } catch (error) {
    store.dispatch({ type: 'LOAD_ERROR', requestId, message: error.message })
  }
  return requestId
}
```
