---
series: software-architecture
level: 1
title: Architectural Styles
lang: javascript
---

# Architectural Styles

An architectural style is a named, repeatable solution to a recurring structural problem — the same concept as a design pattern, but at the system level. Layered architecture was formalised by Dijkstra in 1968 (THE operating system). Event-driven architecture emerged in the 1980s in GUI frameworks. Microservices as a term was coined at a 2011 workshop at Venice. Each style has well-understood quality attribute trade-offs. Choosing a style is not a question of which is best — it is a question of which trade-offs match the actual requirements. By the end of this lesson you will understand four foundational styles and the conditions under which each is appropriate.

## Layered Architecture — Horizontal Tiers

Components are organised into horizontal layers. Dependencies flow strictly downward — presentation calls business, business calls data access, never the reverse.

```javascript
// Simulating a layered architecture in JavaScript:
// Each layer is a module that only calls the layer below it.

// DATA ACCESS LAYER — talks to persistence
function createUserRepository() {
  const store = new Map([
    [1, { id: 1, name: 'Alice', email: 'alice@example.com', role: 'admin' }],
    [2, { id: 2, name: 'Bob',   email: 'bob@example.com',   role: 'user'  }],
    [3, { id: 3, name: 'Cara',  email: 'cara@example.com',  role: 'user'  }],
  ])
  return {
    findById(id) { return store.get(id) || null },
    findAll()    { return [...store.values()] },
    save(user)   { store.set(user.id, user); return user },
  }
}

// BUSINESS LAYER — domain rules, no knowledge of HTTP or database
function createUserService(userRepository) {
  return {
    getUser(id) {
      const user = userRepository.findById(id)
      if (!user) throw new Error(`User ${id} not found`)
      return user
    },
    promoteToAdmin(id, requesterId) {
      const requester = userRepository.findById(requesterId)
      if (!requester || requester.role !== 'admin') throw new Error('Only admins can promote users')
      const user = userRepository.findById(id)
      if (!user) throw new Error(`User ${id} not found`)
      return userRepository.save({ ...user, role: 'admin' })
    },
    listUsers() { return userRepository.findAll() },
  }
}

// PRESENTATION LAYER — HTTP concerns, no domain logic
function createUserController(userService) {
  return {
    handleGet(req) {
      try {
        const user = userService.getUser(Number(req.params.id))
        return { status: 200, body: user }
      } catch (e) {
        return { status: 404, body: { error: e.message } }
      }
    },
    handlePromote(req) {
      try {
        const user = userService.promoteToAdmin(Number(req.params.id), req.userId)
        return { status: 200, body: user }
      } catch (e) {
        return { status: 403, body: { error: e.message } }
      }
    },
  }
}

// Wire the layers together:
const repo       = createUserRepository()
const service    = createUserService(repo)
const controller = createUserController(service)

console.log('GET /users/1:')
console.log(controller.handleGet({ params: { id: '1' } }))

console.log('\nGET /users/99:')
console.log(controller.handleGet({ params: { id: '99' } }))

console.log('\nPROMOTE /users/2 (by admin 1):')
console.log(controller.handlePromote({ params: { id: '2' }, userId: 1 }))

console.log('\nPROMOTE /users/3 (by non-admin 3):')
console.log(controller.handlePromote({ params: { id: '3' }, userId: 3 }))
```

```output
GET /users/1:
{
  status: 200,
  body: { id: 1, name: 'Alice', email: 'alice@example.com', role: 'admin' }
}

GET /users/99:
{ status: 404, body: { error: 'User 99 not found' } }

PROMOTE /users/2 (by admin 1):
{
  status: 200,
  body: { id: 2, name: 'Bob', email: 'bob@example.com', role: 'admin' }
}

PROMOTE /users/3 (by non-admin 3):
{ status: 403, body: { error: 'Only admins can promote users' } }
```

**CS lens:** Layered architecture enforces the **Dependency Inversion Principle**: high-level modules (business logic) do not depend on low-level modules (database). The business layer depends on the `userRepository` interface, not on PostgreSQL specifically. You can swap the data access layer for a different database — or an in-memory mock in tests — without touching business logic. This is why each layer can be tested in isolation.

**SE lens:** The key discipline is that **dependencies only flow down**. When you find yourself importing from a lower layer into the presentation layer, bypassing the business layer, that is an architecture violation. Dependency violations are how layered architectures decay into big balls of mud.

## Event-Driven Architecture — Decoupled Publishers and Consumers

Components communicate by emitting events. The publisher does not know who consumes the event, or whether anyone does.

```javascript
// Simulating an event bus and event-driven system:
function createEventBus() {
  const handlers = new Map()
  return {
    publish(eventType, payload) {
      const subscribers = handlers.get(eventType) || []
      console.log(`[EventBus] published: ${eventType}`, JSON.stringify(payload))
      subscribers.forEach(handler => {
        try { handler(payload) }
        catch (e) { console.log(`[EventBus] handler error: ${e.message}`) }
      })
    },
    subscribe(eventType, handler) {
      const existing = handlers.get(eventType) || []
      handlers.set(eventType, [...existing, handler])
    },
  }
}

const bus = createEventBus()

// Services subscribe to events independently — order service doesn't know about these:
bus.subscribe('order.placed', ({ orderId, userId, total }) => {
  console.log(`[PaymentService] charging ${total} for order ${orderId}`)
})

bus.subscribe('order.placed', ({ orderId, items }) => {
  console.log(`[InventoryService] reserving ${items.length} items for order ${orderId}`)
})

bus.subscribe('order.placed', ({ orderId, userId }) => {
  console.log(`[NotificationService] emailing user ${userId} about order ${orderId}`)
})

// The order service only knows about placing orders — not who cares:
function placeOrder(bus) {
  return function(userId, items) {
    const orderId = 'ord-1001'   // a real system would generate a unique id
    const total = items.reduce((sum, i) => sum + i.price, 0)
    // Single publish triggers all subscribers:
    bus.publish('order.placed', { orderId, userId, items, total })
    return orderId
  }
}

const order = placeOrder(bus)
console.log('\n--- Placing order ---')
const id = order(42, [{ name: 'Widget', price: 19.99 }, { name: 'Gadget', price: 49.99 }])
console.log(`order id: ${id}`)
```

```text
--- Placing order ---
[EventBus] published: order.placed {"orderId":"ord-1001","userId":42,"items":[{"name":"Widget","price":19.99},{"name":"Gadget","price":49.99}],"total":69.98}
[PaymentService] charging 69.98 for order ord-1001
[InventoryService] reserving 2 items for order ord-1001
[NotificationService] emailing user 42 about order ord-1001
order id: ord-1001
```

Execution trace — adding a new consumer requires zero changes to OrderService:
```text
1. New requirement: audit log for all orders
2. Add: bus.subscribe('order.placed', ({ orderId }) => audit.log(orderId))
3. OrderService code: unchanged
4. This is the extensibility win of event-driven architecture
```

**CS lens:** Event-driven architecture implements the **Observer pattern** at the system level. Each subscriber is a concrete observer; the event bus is the subject. The key invariant: the publisher cannot make assertions about downstream state — it fires an event and moves on. This creates **temporal decoupling**: consumers can be added, removed, or unavailable without affecting the publisher.

**SE lens:** The challenge is **eventual consistency**. After `order.placed`, the payment may not be charged for 200ms (the PaymentService processes it asynchronously). During that window, the order is placed but not paid. The system must be designed to handle this: idempotent handlers, compensation events (`payment.failed` → `order.cancelled`), and visibility into the event pipeline.

## Microservices — Independent Deployable Services

Each service owns its data, its deployment, and its runtime. Services communicate through defined APIs.

```javascript
// Simulating two services communicating over an HTTP-like interface:
function createUserServiceApp() {
  const users = new Map([
    [1, { id: 1, name: 'Alice', email: 'alice@example.com' }]
  ])
  // This service owns /users/* — no other service touches its database
  return {
    async GET(path) {
      const match = path.match(/^\/users\/(\d+)$/)
      if (match) {
        const user = users.get(Number(match[1]))
        if (!user) return { status: 404, body: { error: 'not found' } }
        return { status: 200, body: user }
      }
      return { status: 404, body: { error: 'not found' } }
    }
  }
}

function createOrderServiceApp(userServiceClient) {
  const orders = new Map()
  return {
    async POST(path, body) {
      if (path === '/orders') {
        // Order service calls User service to validate user — cross-service call
        const resp = await userServiceClient.GET(`/users/${body.userId}`)
        if (resp.status !== 200) {
          return { status: 400, body: { error: `invalid user: ${resp.body.error}` } }
        }
        const orderId = orders.size + 1
        orders.set(orderId, { id: orderId, userId: body.userId, items: body.items })
        return { status: 201, body: orders.get(orderId) }
      }
      return { status: 404, body: { error: 'not found' } }
    }
  }
}

async function demonstrateMicroservices() {
  const userService  = createUserServiceApp()
  const orderService = createOrderServiceApp(userService)  // inject as HTTP client

  console.log('--- Valid order ---')
  const r1 = await orderService.POST('/orders', { userId: 1, items: ['widget'] })
  console.log(`status: ${r1.status}`, r1.body)

  console.log('\n--- Invalid user ---')
  const r2 = await orderService.POST('/orders', { userId: 99, items: ['gadget'] })
  console.log(`status: ${r2.status}`, r2.body)
}

await demonstrateMicroservices()
```

```text
--- Valid order ---
status: 201 { id: 1, userId: 1, items: [ 'widget' ] }

--- Invalid user ---
status: 400 { error: 'invalid user: not found' }
```

**CS lens:** Every cross-service call introduces a **network failure mode** that doesn't exist in a monolith. The User service may be slow, overloaded, or down. The Order service must handle all of these: timeouts, retries with backoff, circuit breakers. The fallacies of distributed computing (Peter Deutsch, 1994): "the network is reliable," "latency is zero," "bandwidth is infinite," "the network is secure" — all false, all biting microservice teams.

```check
A team of four is building a new product with unclear domain boundaries. Why is microservices usually the wrong starting point?
- [x] Service boundaries are expensive to move, and with unclear domains you'll draw them in the wrong places; a modular monolith lets you find them first :: Plus the operational cost of many deployables lands on a tiny team.
- [ ] Microservices can't be written by small teams :: They can; it just rarely pays off.
- [ ] Monoliths are always faster :: Speed isn't the deciding factor here.
```

```check
In an event-driven design, the order service publishes `OrderPlaced`. What does it know about the email service?
- [ ] It calls the email service after publishing :: Then it isn't event-driven, just a call with extra steps.
- [x] Nothing: consumers subscribe on their own, so new reactions can be added without touching the publisher :: The price is that the whole flow is harder to see and debug.
- [ ] It waits for the email to be sent before replying :: Publishers don't wait for consumers.
```

## Non-Usage

- **Do not use microservices** when team size < 10, domain boundaries are unclear, or operational maturity (monitoring, CI/CD, on-call) is low — "distributed monolith" is worse than a simple monolith
- **Do not use event-driven** when strong consistency is required (financial transactions) — events give eventual consistency
- **Do not use layered** when the performance overhead of multiple layers is unacceptable in the hot path

## Challenge: style_selector

Recommend an architectural style from the requirements, and say which rule decided it. `createStyleSelector()` returns `{ recommend }`.

`recommend(requirements)` takes `{ teamSize, needsIndependentScaling, manyDownstreamEffects, prioritiseMaintainability, clearDomainBoundaries }`:

- `teamSize` must be a positive integer: else `Error('teamSize must be a positive integer')`. Each of the four flags must be a boolean: else `Error('<flag> must be true or false')`, checking them in the order listed.
- Rules, first match wins, returning `{ style, rule, reason }`:

| rule | when | style | reason |
|---|---|---|---|
| 1 | `teamSize < 5` | `modular-monolith` | `'small team: one deployable keeps operations simple'` |
| 2 | independent scaling, clear boundaries, `teamSize >= 10` | `microservices` | `'independent scaling with clear boundaries and teams to own services'` |
| 3 | many downstream effects, no independent scaling | `event-driven` | `'many reactions to the same events'` |
| 4 | maintainability prioritised | `layered` | `'maintainability first: clear separation of concerns'` |
| 5 | otherwise | `modular-monolith` | `'default: start simple, split along module boundaries later'` |

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Validate first: `Number.isInteger(teamSize) && teamSize > 0`, then loop over the four flag names checking `typeof requirements[flag] === 'boolean'`.
---
A table of rules, each with `when(r)`, `style` and `reason`, then `RULES.findIndex((rule) => rule.when(requirements))`: the rule number is the index plus one.
---
Make the last rule's `when` always true, so `findIndex` always finds one.
```

```challenge javascript
function createStyleSelector() {
  return {
    recommend(requirements) {
      return { style: 'modular-monolith', rule: 5, reason: '' }
    },
  }
}
```

```test
const errorOf = (fn) => { try { fn(); return 'no error' } catch (error) { return error.message } }
const sel = createStyleSelector()
const base = { teamSize: 8, needsIndependentScaling: false, manyDownstreamEffects: false, prioritiseMaintainability: false, clearDomainBoundaries: false }
const r1 = sel.recommend({ ...base, teamSize: 4, needsIndependentScaling: true, clearDomainBoundaries: true })
assert r1.style === 'modular-monolith' && r1.rule === 1 && r1.reason === 'small team: one deployable keeps operations simple' && sel.recommend({ ...base, teamSize: 5 }).rule === 5
assert sel.recommend({ ...base, teamSize: 10, needsIndependentScaling: true, clearDomainBoundaries: true }).style === 'microservices' && sel.recommend({ ...base, teamSize: 9, needsIndependentScaling: true, clearDomainBoundaries: true }).rule === 5
assert sel.recommend({ ...base, manyDownstreamEffects: true }).style === 'event-driven' && sel.recommend({ ...base, manyDownstreamEffects: true, needsIndependentScaling: true, prioritiseMaintainability: true }).style === 'layered'
const fallback = sel.recommend(base)
assert fallback.style === 'modular-monolith' && fallback.rule === 5 && fallback.reason === 'default: start simple, split along module boundaries later' && sel.recommend({ ...base, prioritiseMaintainability: true }).reason === 'maintainability first: clear separation of concerns'
assert errorOf(() => sel.recommend({ ...base, teamSize: 0 })) === 'teamSize must be a positive integer' && errorOf(() => sel.recommend({ ...base, teamSize: '8' })) === 'teamSize must be a positive integer' && errorOf(() => sel.recommend({ ...base, manyDownstreamEffects: 'yes', clearDomainBoundaries: undefined })) === 'manyDownstreamEffects must be true or false'
```

```solution
const FLAGS = ['needsIndependentScaling', 'manyDownstreamEffects', 'prioritiseMaintainability', 'clearDomainBoundaries']

const RULES = [
  { when: (r) => r.teamSize < 5, style: 'modular-monolith', reason: 'small team: one deployable keeps operations simple' },
  {
    when: (r) => r.needsIndependentScaling && r.clearDomainBoundaries && r.teamSize >= 10,
    style: 'microservices',
    reason: 'independent scaling with clear boundaries and teams to own services',
  },
  { when: (r) => r.manyDownstreamEffects && !r.needsIndependentScaling, style: 'event-driven', reason: 'many reactions to the same events' },
  { when: (r) => r.prioritiseMaintainability, style: 'layered', reason: 'maintainability first: clear separation of concerns' },
  { when: () => true, style: 'modular-monolith', reason: 'default: start simple, split along module boundaries later' },
]

function createStyleSelector() {
  return {
    recommend(requirements) {
      if (!Number.isInteger(requirements.teamSize) || requirements.teamSize <= 0) throw new Error('teamSize must be a positive integer')
      for (const flag of FLAGS) {
        if (typeof requirements[flag] !== 'boolean') throw new Error(`${flag} must be true or false`)
      }
      const index = RULES.findIndex((rule) => rule.when(requirements))
      return { style: RULES[index].style, rule: index + 1, reason: RULES[index].reason }
    },
  }
}
```

## Challenge: layer_checker

A layered architecture only stays layered if something checks the imports. Write `checkLayers(layers, imports, options)`:

- `layers` lists layer names from top to bottom: `['ui', 'application', 'domain', 'infrastructure']`.
- `imports` is a list of `{ from, to }` module paths; a module's layer is the first segment of its path (`'ui/OrderPage'` is in `ui`).
- A module may import from its own layer or any layer below. Importing from a layer above: `'<from> -> <to>: <fromLayer> may not depend on <toLayer>'`.
- With `options.strict`, a module may only use its own layer or the one directly below; skipping layers gives `'<from> -> <to>: skips <the skipped layers, joined by ", ">'`.
- A path whose layer isn't in the list: `'<from> -> <to>: unknown layer <name>'` (the first unknown one).
- Return the violation messages in import order; an empty list means the rules hold.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`const rank = new Map(layers.map((layer, i) => [layer, i]))`. A `Map` won't find `toString` the way a plain object would.
---
`const distance = rank.get(toLayer) - rank.get(fromLayer)`: negative is upward; more than 1 skips layers.
---
The skipped layers are `layers.slice(rank.get(fromLayer) + 1, rank.get(toLayer))`.
```

```challenge javascript
function checkLayers(layers, imports, options = {}) {
  // list of violation messages
}
```

```test
const layers = ['ui', 'application', 'domain', 'infrastructure']
const imports = [{ from: 'ui/OrderPage', to: 'application/PlaceOrder' }, { from: 'application/PlaceOrder', to: 'domain/Order' }, { from: 'domain/Order', to: 'domain/Money' }, { from: 'ui/OrderPage', to: 'domain/Order' }, { from: 'domain/Order', to: 'ui/Toast' }]
assert checkLayers(layers, imports).join(' | ') === 'domain/Order -> ui/Toast: domain may not depend on ui'
assert checkLayers(layers, imports, { strict: true }).join(' | ') === 'ui/OrderPage -> domain/Order: skips application | domain/Order -> ui/Toast: domain may not depend on ui'
assert checkLayers(layers, [{ from: 'ui/A', to: 'infrastructure/Db' }], { strict: true })[0] === 'ui/A -> infrastructure/Db: skips application, domain' && checkLayers(layers, [{ from: 'ui/A', to: 'infrastructure/Db' }]).length === 0
assert checkLayers(layers, [{ from: 'scripts/seed', to: 'domain/Order' }, { from: 'ui/A', to: 'toString/B' }]).join(' | ') === 'scripts/seed -> domain/Order: unknown layer scripts | ui/A -> toString/B: unknown layer toString'
assert checkLayers(layers, []).length === 0 && checkLayers(layers, [{ from: 'infrastructure/Db', to: 'domain/Order' }])[0] === 'infrastructure/Db -> domain/Order: infrastructure may not depend on domain'
```

```solution
function checkLayers(layers, imports, options = {}) {
  const rank = new Map(layers.map((layer, i) => [layer, i]))
  const violations = []

  for (const { from, to } of imports) {
    const fromLayer = from.split('/')[0]
    const toLayer = to.split('/')[0]
    const unknown = [fromLayer, toLayer].find((layer) => !rank.has(layer))
    if (unknown !== undefined) {
      violations.push(`${from} -> ${to}: unknown layer ${unknown}`)
      continue
    }
    const distance = rank.get(toLayer) - rank.get(fromLayer)
    if (distance < 0) violations.push(`${from} -> ${to}: ${fromLayer} may not depend on ${toLayer}`)
    else if (options.strict && distance > 1) {
      violations.push(`${from} -> ${to}: skips ${layers.slice(rank.get(fromLayer) + 1, rank.get(toLayer)).join(', ')}`)
    }
  }
  return violations
}
```

## Challenge: event_bus

Write the heart of an event-driven system: `createEventBus()`, returning `{ subscribe, publish, deadLetters }`.

- `subscribe(type, handler)` returns an `unsubscribe` function. The same handler subscribed twice runs twice; each `unsubscribe` removes only its own subscription, and calling it again does nothing.
- `publish(type, payload)` is async. It runs every handler for that type (handlers may be async) and resolves to `{ delivered, failed }`, the counts. One handler throwing must not stop the others or reject `publish`.
- A handler subscribed **while** an event is being published doesn't receive that event.
- Failures go to the dead-letter list as `{ type, payload, reason }` (the error's message). An event with no subscribers also goes there, with reason `'no subscribers'`, and gives `{ delivered: 0, failed: 0 }`.
- `deadLetters()` returns a copy of the list.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Store an array per type and **replace** it on every change (`[...list, entry]`, `list.filter(...)`) instead of mutating it. Then `publish` can take the current array as a snapshot.
---
Wrap each subscription in its own object, `{ handler }`, so `unsubscribe` removes that object, not every use of the handler.
---
`await Promise.allSettled(list.map((entry) => Promise.resolve().then(() => entry.handler(payload))))` catches synchronous throws too.
```

```challenge javascript
function createEventBus() {
  // return { subscribe, publish, deadLetters }
}
```

```test
const bus = createEventBus()
const seen = []
const email = (order) => { seen.push(`email ${order.id}`) }
bus.subscribe('OrderPlaced', email)
const stopStock = bus.subscribe('OrderPlaced', async (order) => { await null; seen.push(`stock ${order.id}`) })
bus.subscribe('OrderPlaced', () => { throw new Error('loyalty service down') })
const first = await bus.publish('OrderPlaced', { id: 1 })
assert first.delivered === 2 && first.failed === 1 && seen.join() === 'email 1,stock 1' && bus.deadLetters()[0].reason === 'loyalty service down' && bus.deadLetters()[0].payload.id === 1
stopStock(); stopStock()
const late = []
bus.subscribe('OrderPlaced', () => { bus.subscribe('OrderPlaced', () => late.push('late')) })
const second = await bus.publish('OrderPlaced', { id: 2 })
assert second.delivered === 2 && seen.join() === 'email 1,stock 1,email 2' && late.length === 0
const twice = createEventBus()
let count = 0
const handler = () => { count++ }
const stopOne = twice.subscribe('Tick', handler); twice.subscribe('Tick', handler)
await twice.publish('Tick', {}); stopOne(); await twice.publish('Tick', {})
assert count === 3
const none = await twice.publish('Nobody', { x: 1 })
assert none.delivered === 0 && none.failed === 0 && twice.deadLetters()[0].reason === 'no subscribers' && twice.deadLetters()[0].type === 'Nobody'
twice.deadLetters().push('junk')
assert twice.deadLetters().length === 1
```

```solution
function createEventBus() {
  const subscriptions = new Map()
  const letters = []

  return {
    subscribe(type, handler) {
      const entry = { handler }
      subscriptions.set(type, [...(subscriptions.get(type) ?? []), entry])
      return function unsubscribe() {
        subscriptions.set(type, (subscriptions.get(type) ?? []).filter((other) => other !== entry))
      }
    },
    async publish(type, payload) {
      const list = subscriptions.get(type) ?? []
      if (list.length === 0) {
        letters.push({ type, payload, reason: 'no subscribers' })
        return { delivered: 0, failed: 0 }
      }
      const results = await Promise.allSettled(list.map((entry) => Promise.resolve().then(() => entry.handler(payload))))
      let failed = 0
      for (const result of results) {
        if (result.status === 'rejected') {
          failed++
          letters.push({ type, payload, reason: result.reason?.message ?? String(result.reason) })
        }
      }
      return { delivered: results.length - failed, failed }
    },
    deadLetters() {
      return letters.map((letter) => ({ ...letter }))
    },
  }
}
```
