---
series: software-architecture
level: 2
title: Component Design and Boundaries
lang: javascript
---

# Component Design and Boundaries

A component is a unit of software with a defined interface and a clear responsibility. The quality of an architecture depends almost entirely on how well its components are designed: what they expose, what they hide, and where the boundaries between them are drawn. Two metrics quantify component quality — **cohesion** (how related are the things inside a component?) and **coupling** (how much does a component depend on other components' internals?). Both were formalised by Larry Constantine in the 1960s. By the end of this lesson you will understand cohesion, coupling, the Stable Dependencies Principle, and how to draw boundaries that support change rather than obstruct it.

## Cohesion — Everything in Its Place

High cohesion means all code in a component exists for the same reason and changes at the same rate. Low cohesion is the "Utils" class: a bucket for unrelated code.

```javascript
// Measuring cohesion by asking: "what single reason does this component change for?"

function analyseComponent(name, methods) {
  // Group methods by what concept they relate to
  const groups = {}
  for (const { method, concept } of methods) {
    if (!groups[concept]) groups[concept] = []
    groups[concept].push(method)
  }

  const numConcepts = Object.keys(groups).length
  const cohesion = numConcepts === 1 ? 'high' : numConcepts <= 2 ? 'medium' : 'low'

  console.log(`\n[${name}] Cohesion: ${cohesion}`)
  for (const [concept, meths] of Object.entries(groups)) {
    console.log(`  Concept "${concept}": ${meths.join(', ')}`)
  }
  if (numConcepts > 1) {
    console.log(`  Problem: ${numConcepts} unrelated concerns — should be split`)
  }
}

// Low cohesion — Utils is everything
analyseComponent('UtilsService', [
  { method: 'sendEmail',        concept: 'email' },
  { method: 'validateEmail',    concept: 'email' },
  { method: 'formatDate',       concept: 'dates' },
  { method: 'parseDate',        concept: 'dates' },
  { method: 'createUser',       concept: 'users' },
  { method: 'deleteUser',       concept: 'users' },
])

// High cohesion — each service has one concept
analyseComponent('EmailService', [
  { method: 'send',         concept: 'email' },
  { method: 'validate',     concept: 'email' },
  { method: 'renderTemplate', concept: 'email' },
])

analyseComponent('UserService', [
  { method: 'create',  concept: 'users' },
  { method: 'delete',  concept: 'users' },
  { method: 'getById', concept: 'users' },
])
```

```output
[UtilsService] Cohesion: low
  Concept "email": sendEmail, validateEmail
  Concept "dates": formatDate, parseDate
  Concept "users": createUser, deleteUser
  Problem: 3 unrelated concerns — should be split

[EmailService] Cohesion: high
  Concept "email": send, validate, renderTemplate

[UserService] Cohesion: high
  Concept "users": create, delete, getById
```

**CS lens:** The Single Responsibility Principle (the S in SOLID) is a restatement of high cohesion: "a module should have one, and only one, reason to change." If two things in a module change for different reasons (email logic changes when your email provider changes; user logic changes when the business model changes), they belong in separate modules. The test: "what external actor drives changes to this component?"

## Coupling — Depending on Interfaces, Not Implementations

Low coupling means components depend on abstractions, not concrete implementations. When a component is tightly coupled to another's internals, changes propagate: fixing one breaks the other.

```javascript
// Demonstrating low vs high coupling side by side:

// HIGH COUPLING: OrderService knows Stripe's API
// (if we switch to Braintree, we must rewrite OrderService too)
function createTightlyCoupledOrderService() {
  // Directly uses Stripe SDK internals:
  const stripe = { charges: { create: (amount, token) => ({ id: 'ch_123', amount }) } }

  return {
    processOrder(order) {
      // Business logic coupled to Stripe implementation details:
      const charge = stripe.charges.create(order.total * 100, order.stripeToken)
      return { orderId: order.id, chargeId: charge.id }
    }
  }
}

// LOW COUPLING: OrderService depends on a PaymentGateway interface
function createDecoupledOrderService(paymentGateway) {
  // Only knows: gateway.charge(amount) → { success, transactionId }
  return {
    processOrder(order) {
      const result = paymentGateway.charge(order.total)
      if (!result.success) throw new Error('payment failed')
      return { orderId: order.id, transactionId: result.transactionId }
    }
  }
}

// Any implementation can be injected — Stripe, Braintree, mock:
const stripeGateway = {
  charge(amount) {
    console.log(`  Stripe: charging $${amount}`)
    return { success: true, transactionId: 'stripe_txn_1' }
  }
}

const mockGateway = {
  charge(amount) {
    console.log(`  Mock: recording charge of $${amount} (no real payment)`)
    return { success: true, transactionId: 'mock_txn_1' }
  }
}

const prodService = createDecoupledOrderService(stripeGateway)
const testService = createDecoupledOrderService(mockGateway)

console.log('--- Production ---')
console.log(prodService.processOrder({ id: 1, total: 29.99 }))

console.log('\n--- Testing (no real payment) ---')
console.log(testService.processOrder({ id: 2, total: 9.99 }))
```

```text
--- Production ---
  Stripe: charging $29.99
{ orderId: 1, transactionId: 'stripe_txn_1' }

--- Testing (no real payment) ---
  Mock: recording charge of $9.99 (no real payment)
{ orderId: 2, transactionId: 'mock_txn_1' }
```

Execution trace — what changes when we switch payment providers:
```text
Tightly coupled:
  Switch Stripe → Braintree:
    1. Rewrite OrderService (business logic)  ← forced change to wrong layer
    2. Update tests
    3. Regression risk in business logic

Loosely coupled:
  Switch Stripe → Braintree:
    1. Write BraintreeGateway implementing charge(amount) → { success, transactionId }
    2. Swap injection site: createDecoupledOrderService(braintreeGateway)
    3. OrderService: unchanged
```

**SE lens:** This is Dependency Injection — the gateway is passed in (injected) rather than created internally. DI is not a framework feature; it is a consequence of low coupling. When a component creates its own dependencies, it couples itself to those specific implementations. When dependencies are passed in, the component stays coupled only to the interface.

## The Stable Dependencies Principle

Dependencies should point from unstable components (change frequently) to stable ones (rarely change). When a stable component depends on an unstable one, every change to the unstable component potentially breaks the stable one.

```javascript
function createDependencyAnalyser() {
  const components = new Map()
  const deps = []

  return {
    addComponent(name, stability) {
      components.set(name, { name, stability })
    },
    addDependency(from, to) {
      deps.push({ from, to })
    },
    analyseViolations() {
      const rank = { stable: 3, moderate: 2, instable: 1 }
      const violations = []

      for (const { from, to } of deps) {
        const fromComp = components.get(from)
        const toComp   = components.get(to)
        if (!fromComp || !toComp) continue

        if (rank[fromComp.stability] > rank[toComp.stability]) {
          violations.push({
            from, to,
            issue: `${fromComp.stability} component "${from}" depends on ${toComp.stability} "${to}"`,
            fix: `Introduce an interface between ${from} and ${to} so Domain doesn't need to change when ${to} changes`,
          })
        }
      }

      return violations
    }
  }
}

const analyser = createDependencyAnalyser()
analyser.addComponent('Domain',       'stable')
analyser.addComponent('Application',  'moderate')
analyser.addComponent('UI',           'instable')
analyser.addComponent('PostgresRepo', 'instable')  // specific DB implementation

analyser.addDependency('UI',          'Application')  // instable → moderate: ok
analyser.addDependency('Application', 'Domain')       // moderate → stable: ok
analyser.addDependency('Domain',      'PostgresRepo') // stable → instable: VIOLATION

const violations = analyser.analyseViolations()
console.log(`Found ${violations.length} SDP violation(s):`)
violations.forEach(v => {
  console.log(`\n  VIOLATION: ${v.issue}`)
  console.log(`  Fix: ${v.fix}`)
})
```

```output
Found 1 SDP violation(s):

  VIOLATION: stable component "Domain" depends on instable "PostgresRepo"
  Fix: Introduce an interface between Domain and PostgresRepo so Domain doesn't need to change when PostgresRepo changes
```

**CS lens:** The fix for this SDP violation is the **Repository pattern**: Domain defines a `UserRepository` interface; Application injects a `PostgresUserRepository` that implements it. The dependency now flows: PostgresRepo → [UserRepository interface] ← Domain. The stable component defines the contract; the unstable component conforms to it. This is the Dependency Inversion Principle (the D in SOLID).

```check
Component A is used by 12 others and uses none. Component B uses 6 others and nothing uses it. Which is more stable, in the Stable Dependencies Principle's sense?
- [x] A: many dependents make it hard to change, so it has to be stable; its instability is 0 :: B's instability is 1: free to change, because nothing depends on it.
- [ ] B, because it has more code :: Size isn't what the metric measures.
- [ ] Both are equally stable :: Instability is Ce / (Ca + Ce): 0 for A, 1 for B.
```

```check
Why is a cycle between two modules (A imports B, B imports A) a design problem?
- [ ] JavaScript can't load cyclic imports :: It can, though partially initialised modules cause surprises.
- [x] They can no longer be understood, tested, built or released apart: in effect they're one module with a seam in the wrong place :: Break it by extracting the shared part, or inverting one dependency behind an interface.
- [ ] Cycles make code slower :: Speed isn't the issue.
```

## Non-Usage

- **Not all boundaries are beneficial**: every interface adds indirection. Don't introduce an interface unless you have (or will have) multiple implementations, or unless you need to test in isolation
- **Don't split components prematurely** along imagined future boundaries — group by actual change rate, not predicted

## Challenge: dependency_graph

Instead of labelling components "stable" by hand, measure it. Robert Martin's **instability** is `I = Ce / (Ca + Ce)`, where `Ce` (efferent) is how many components this one depends on, and `Ca` (afferent) how many depend on it. 0 means everyone leans on it; 1 means nothing does. A component with no dependencies either way has `I = 0`.

`createDependencyGraph()` returns:

- `addComponent(name)`; `addDependency(from, to)` (adds both components if new; a dependency added twice counts once; `from === to` throws `Error('<name> cannot depend on itself')`).
- `dependents(name)`: the components that depend on `name`, in the order they were added.
- `instability(name)`: the number above; an unknown name throws `Error('Unknown component: <name>')`.
- `violations()`: each dependency where `to` is **less stable** (higher `I`) than `from`, as `{ from, to, reason }` with reason `'<from> (I=0.33) depends on <to> (I=0.75)'` (two decimals). That's the Stable Dependencies Principle: depend in the direction of stability.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Store `Map<name, Set<name>>` of what each component depends on. `Ce` is the set's size.
---
`dependents(name)`: `[...deps].filter(([, set]) => set.has(name)).map(([n]) => n)`. `Ca` is its length.
---
`violations` loops over every `from` and each `to` in its set, comparing the two instabilities with `>`, and formats them with `toFixed(2)`.
```

```challenge javascript
function createDependencyGraph() {
  return {
    addComponent(name) {},
    addDependency(from, to) {},
    dependents(name) { return [] },
    instability(name) { return 0 },
    violations() { return [] },
  }
}
```

```test
const errorOf = (fn) => { try { fn(); return 'no error' } catch (error) { return error.message } }
const g = createDependencyGraph()
for (const name of ['UI', 'Application', 'Domain', 'Reports', 'Database']) g.addComponent(name)
g.addDependency('UI', 'Application'); g.addDependency('Application', 'Domain'); g.addDependency('Reports', 'Domain'); g.addDependency('Domain', 'Database'); g.addDependency('Database', 'PgDriver'); g.addDependency('Database', 'Logger'); g.addDependency('Database', 'Config'); g.addDependency('Domain', 'Database')
assert g.instability('UI') === 1 && g.instability('Application') === 0.5 && Math.abs(g.instability('Domain') - 1 / 3) < 1e-9 && g.instability('Database') === 0.75 && g.instability('Logger') === 0
const v = g.violations()
assert v.length === 1 && v[0].from === 'Domain' && v[0].to === 'Database' && v[0].reason === 'Domain (I=0.33) depends on Database (I=0.75)'
assert g.dependents('Domain').join() === 'Application,Reports' && g.dependents('UI').length === 0 && g.dependents('Database').join() === 'Domain'
const lone = createDependencyGraph()
lone.addComponent('Island')
assert lone.instability('Island') === 0 && lone.violations().length === 0 && errorOf(() => lone.instability('Nowhere')) === 'Unknown component: Nowhere'
assert errorOf(() => g.addDependency('UI', 'UI')) === 'UI cannot depend on itself'
```

```solution
function createDependencyGraph() {
  const deps = new Map()
  const ensure = (name) => {
    if (!deps.has(name)) deps.set(name, new Set())
  }

  const graph = {
    addComponent(name) {
      ensure(name)
    },
    addDependency(from, to) {
      if (from === to) throw new Error(`${from} cannot depend on itself`)
      ensure(from)
      ensure(to)
      deps.get(from).add(to)
    },
    dependents(name) {
      return [...deps].filter(([, uses]) => uses.has(name)).map(([other]) => other)
    },
    instability(name) {
      if (!deps.has(name)) throw new Error(`Unknown component: ${name}`)
      const efferent = deps.get(name).size
      const afferent = graph.dependents(name).length
      return efferent + afferent === 0 ? 0 : efferent / (afferent + efferent)
    },
    violations() {
      const found = []
      for (const [from, uses] of deps) {
        for (const to of uses) {
          const a = graph.instability(from)
          const b = graph.instability(to)
          if (b > a) found.push({ from, to, reason: `${from} (I=${a.toFixed(2)}) depends on ${to} (I=${b.toFixed(2)})` })
        }
      }
      return found
    },
  }
  return graph
}
```

## Challenge: find_cycle

The Acyclic Dependencies Principle: the component graph must have no cycles. Write `findCycle(graph)`, where `graph` maps each module to the modules it imports: `{ A: ['B'], B: ['C'], C: ['A'] }`.

- Return the first cycle found as a path that starts and ends with the same module: `['A', 'B', 'C', 'A']`. Return `null` when there is none.
- Search depth-first, starting from the modules in the order of `Object.keys(graph)`, and following imports in their listed order. A module may appear only as an import, with no key of its own: it imports nothing.
- A **diamond** (A imports B and C, both import D) is not a cycle: reaching D a second time by another path is fine. Only reaching a module that is still on the current path is a cycle.
- A module importing itself is the cycle `['A', 'A']`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Track three states per module: unvisited, on the current path ("visiting"), and finished. A `Map` with values 1 and 2 works.
---
Keep the current path in an array: push on entering a module, pop on leaving it.
---
When an import is "visiting", the cycle is `[...path.slice(path.indexOf(next)), next]`.
```

```challenge javascript
function findCycle(graph) {
  // a path like ['A', 'B', 'A'], or null
}
```

```test
assert findCycle({ A: ['B'], B: ['C'], C: [] }) === null && findCycle({}) === null
assert findCycle({ A: ['B'], B: ['C'], C: ['A'] }).join() === 'A,B,C,A'
assert findCycle({ A: ['B', 'C'], B: ['D'], C: ['D'], D: [] }) === null && findCycle({ A: ['B', 'C'], B: ['D'], C: ['D'] }) === null
assert findCycle({ X: ['Y'], Y: [], P: ['Q'], Q: ['R'], R: ['S', 'Q'], S: [] }).join() === 'Q,R,Q'
assert findCycle({ A: ['A'] }).join() === 'A,A' && findCycle({ Web: ['Api'], Api: ['Db', 'Auth'], Auth: ['Users'], Users: ['Api'], Db: [] }).join() === 'Api,Auth,Users,Api'
```

```solution
function findCycle(graph) {
  const state = new Map()
  const path = []

  function visit(node) {
    state.set(node, 1)
    path.push(node)
    for (const next of graph[node] ?? []) {
      if (state.get(next) === 1) return [...path.slice(path.indexOf(next)), next]
      if (!state.has(next)) {
        const found = visit(next)
        if (found) return found
      }
    }
    path.pop()
    state.set(node, 2)
    return null
  }

  for (const node of Object.keys(graph)) {
    if (!state.has(node)) {
      const found = visit(node)
      if (found) return found
    }
  }
  return null
}
```

## Challenge: cohesion_groups

A class is cohesive when its methods work on the same data. If its methods fall into groups that share no fields, it is really several classes. (This is the idea behind the LCOM4 metric.) Write `cohesionGroups(methods)`:

- `methods` maps each method name to the fields it uses: `{ addItem: ['items', 'total'], sendInvoiceEmail: ['email', 'smtp'] }`.
- Two methods belong to the same group when they share a field, directly or through a chain of other methods.
- Return an array of groups. Each group lists its method names in the order they appear in `methods`, and the groups are ordered by their first method. A method that uses no fields is a group of its own.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Union-find: give each method a parent (itself at first); `find` follows parents to the root.
---
Remember the first method that used each field. When a later method uses the same field, join the two methods' roots.
---
Finally, loop over the method names in order, grouping by root in a `Map`: insertion order gives the group order for free.
```

```challenge javascript
function cohesionGroups(methods) {
  // array of arrays of method names
}
```

```test
const order = { addItem: ['items', 'total'], removeItem: ['items', 'total'], applyDiscount: ['total', 'discount'], sendEmail: ['email', 'smtp'], formatEmail: ['email'], audit: [] }
assert cohesionGroups(order).map((group) => group.join('+')).join(' | ') === 'addItem+removeItem+applyDiscount | sendEmail+formatEmail | audit'
assert cohesionGroups({ a: ['x'], b: ['y'], c: ['x', 'y'] }).map((group) => group.join('+')).join(' | ') === 'a+b+c'
assert cohesionGroups({ a: ['x'], b: ['y'], c: ['z'] }).length === 3 && cohesionGroups({}).length === 0
assert cohesionGroups({ p: ['f1'], q: ['f2'], r: ['f3'], s: ['f2', 'f3'], t: ['f1', 'f3'] }).map((group) => group.join('+')).join(' | ') === 'p+q+r+s+t'
assert cohesionGroups({ load: ['db'], render: ['template'], save: ['db'], helper: [] }).map((group) => group.join('+')).join(' | ') === 'load+save | render | helper'
```

```solution
function cohesionGroups(methods) {
  const names = Object.keys(methods)
  const parent = new Map(names.map((name) => [name, name]))
  const find = (name) => {
    while (parent.get(name) !== name) name = parent.get(name)
    return name
  }

  const firstUser = new Map()
  for (const name of names) {
    for (const field of methods[name]) {
      if (firstUser.has(field)) parent.set(find(name), find(firstUser.get(field)))
      else firstUser.set(field, name)
    }
  }

  const groups = new Map()
  for (const name of names) {
    const root = find(name)
    if (!groups.has(root)) groups.set(root, [])
    groups.get(root).push(name)
  }
  return [...groups.values()]
}
```
