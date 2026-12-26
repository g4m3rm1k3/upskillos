---
series: design-patterns
level: 0
title: What Design Patterns Are
lang: javascript
---

# What Design Patterns Are

A shop's checkout sends an email. Next month it also has to update the stock. Then the statistics team wants to know about every order, and after them the loyalty programme. Each time, somebody opens the checkout code and adds a line.

Thousands of teams have had that same problem, and most of them ended up with the same shape of solution. A **design pattern** is a name for such a pair: a problem that keeps coming back, and a shape of code that solves it. The names come mostly from a 1994 book by Gamma, Helm, Johnson and Vlissides, often called the Gang of Four.

By the end of this lesson you will have met three patterns in code you can run, and you will know what to ask before you use one.

## A problem that keeps coming back

Here is the checkout after three months. Read it, and count the reasons somebody might have to edit `placeOrder`.

```javascript
const sent = []

function placeOrder(order) {
  sent.push(`email to ${order.customer}`)
  sent.push(`stock: -${order.quantity} ${order.item}`)
  sent.push(`statistics: ${order.item}`)
  return `order ${order.id} placed`
}

console.log(placeOrder({ id: 1, customer: 'Ada', item: 'lamp', quantity: 2 }))
console.log(sent.join('\n'))
```

```output
order 1 placed
email to Ada
stock: -2 lamp
statistics: lamp
```

It works. The trouble is that `placeOrder` has to know everybody who cares about an order. A change in the loyalty programme becomes a change in the checkout, with a chance of breaking the checkout.

Now turn it round. The checkout announces that something happened, and whoever cares signs up to hear it:

```javascript
const listeners = []
const onOrder = (listener) => listeners.push(listener)

function placeOrder(order) {
  for (const listener of listeners) listener(order)
  return `order ${order.id} placed`
}

// Each of these can live in its own file. The checkout never mentions them.
onOrder((order) => console.log(`email to ${order.customer}`))
onOrder((order) => console.log(`stock: -${order.quantity} ${order.item}`))

console.log(placeOrder({ id: 1, customer: 'Ada', item: 'lamp', quantity: 2 }))

onOrder((order) => console.log(`loyalty: ${order.customer} earns ${order.quantity * 10} points`))
console.log(placeOrder({ id: 2, customer: 'Bo', item: 'desk', quantity: 1 }))
```

```output
email to Ada
stock: -2 lamp
order 1 placed
email to Bo
stock: -1 desk
loyalty: Bo earns 10 points
order 2 placed
```

The loyalty programme arrived without a change to `placeOrder`. This shape is called **Observer**: a *subject* (the checkout) tells a list of *observers*, and knows nothing about them except that they can be called.

```check
What did the second version make worse?
- [ ] The checkout now has to be edited for each new listener :: That was the first version's problem. Now a listener signs up by itself.
- [x] Reading `placeOrder` no longer tells you everything that happens when an order is placed :: Yes. You gain independence and lose a single place to read. Every pattern has a price like this.
- [ ] It is much slower :: It is a loop over a short list. The cost is in reading, not in running.
```

## What a pattern gives you, and what it costs

A pattern has four parts. When you learn a new one, look for all four:

- **The problem**: what keeps going wrong without it.
- **The shape**: which parts there are, and who knows about whom.
- **When it fits**: what has to be true of your situation.
- **The price**: what gets harder.

People remember the shape and forget the other three. That is how a program ends up with a pattern and no problem.

The other thing a pattern gives you is a **word**. "Make the checkout a subject and the emailer an observer" replaces a drawing on a whiteboard. This only works when everybody means the same thing by the word, so it pays to be exact about what separates patterns that look alike.

They are usually sorted into three groups:

- **Creational** patterns are about making objects: Factory, Builder, Singleton.
- **Structural** patterns are about putting objects together: Adapter, Decorator, Proxy, Facade, Composite.
- **Behavioural** patterns are about who decides and who gets told: Observer, Strategy, Command, State, Iterator.

## You already use some of them

In JavaScript a function is a value: you can keep it in a variable, put it in an object and pass it along. So patterns that need several classes in other languages are often a line or two here.

`sort` is a good example. It knows how to sort, but not what "smaller" means for your data. You hand it that decision:

```javascript
const books = [
  { title: 'Emma', year: 1815, pages: 474 },
  { title: 'Dune', year: 1965, pages: 412 },
  { title: 'Ulysses', year: 1922, pages: 730 },
]

const orders = {
  title: (a, b) => a.title.localeCompare(b.title),
  oldest: (a, b) => a.year - b.year,
  shortest: (a, b) => a.pages - b.pages,
}

for (const [name, compare] of Object.entries(orders)) {
  const sorted = [...books].sort(compare)
  console.log(`${name}: ${sorted.map((b) => b.title).join(', ')}`)
}
```

```output
title: Dune, Emma, Ulysses
oldest: Emma, Ulysses, Dune
shortest: Dune, Emma, Ulysses
```

Each comparison is a **strategy**: one of several interchangeable ways to make a decision, chosen from outside. The object `orders` is a **registry**, a table from a name to a strategy. Adding a fourth order means adding a line to the table. The loop stays as it is.

Here is a third one. A function takes a function and gives back a new one that does the same job with something extra around it:

```javascript
function withTiming(fn, clock) {
  return (...args) => {
    const start = clock()
    const result = fn(...args)
    console.log(`${fn.name} took ${clock() - start} ms`)
    return result
  }
}

// A clock we control, so the example prints the same thing every time.
let time = 0
const clock = () => time

function buildReport(rows) {
  time += rows * 3
  return `report with ${rows} rows`
}

const timedReport = withTiming(buildReport, clock)
console.log(timedReport(10))
console.log(buildReport(1))
```

```output
buildReport took 30 ms
report with 10 rows
report with 1 rows
```

`buildReport` was not changed, and callers of `timedReport` cannot tell the difference. That is a **Decorator**: a wrapper with the same interface as the thing it wraps, which adds behaviour.

```check
A function `cheapest(quotes, compare)` picks a quote, and callers pass their own `compare`. Which pattern is `compare`?
- [ ] Observer :: Nobody is told that something happened. A decision is being handed in.
- [x] Strategy :: The caller supplies one of several interchangeable ways to decide.
- [ ] Decorator :: `compare` wraps nothing. It is used, not wrapped around something.
```

## When a pattern makes it worse

Here are two programs that greet somebody.

```javascript
class GreetingStrategy { greet(name) { throw new Error('not implemented') } }
class EnglishGreeting extends GreetingStrategy { greet(name) { return `Hello, ${name}` } }
class GreetingFactory { static create() { return new EnglishGreeting() } }
class Greeter {
  constructor(strategy) { this.strategy = strategy }
  run(name) { return this.strategy.greet(name) }
}
console.log(new Greeter(GreetingFactory.create()).run('Ada'))

const greet = (name) => `Hello, ${name}`
console.log(greet('Ada'))
```

```output
Hello, Ada
Hello, Ada
```

The first has two patterns and four classes. It has no problem to solve, because there is one language and nobody asked for another. Every reader pays for the four classes, and nobody gets anything back.

So ask these questions in this order:

1. **What change hurts today?** Name a change that really came, or one you know is coming.
2. **What would have to stay untouched** when that change comes?
3. **Is there a simpler way?** A parameter, a function or a small table is often enough.
4. **Which pattern has this shape?** Only now does the name matter.

A useful rule of thumb: leave the first `if` alone, and leave the second one alone too. At the third, you know what varies.

**Common mistakes:**

- **Starting from the pattern.** "Where can I use a Decorator?" gives you a wrapper that nobody needed. Start from the change that hurts.
- **Naming by shape alone.** Several patterns wrap an object. What tells them apart is the reason for the wrapping, which is the subject of level 2.
- **Looking up names in a plain object without checking.** `rules['toString']` finds something even though you never added it. The second challenge is about this.

**Debug tip:** in unfamiliar code, look for the signs. `on`, `subscribe` or `addEventListener` means Observer. A function or object passed in to make a decision means Strategy. A thing that takes another thing with the same methods means a wrapper, so ask what it adds or prevents.

## Challenge: patternIdentification

Naming a pattern means answering a few questions about the code. Write `identifyPattern(facts)`. `facts` is an object that describes a piece of code. Fields that don't apply are missing:

- `wraps`: how many objects it stands in front of
- `sameInterface`: `true` when callers use it exactly as they would use the thing it wraps
- `mayRefuse`: `true` when it sometimes doesn't pass the call on
- `notifies`: `true` when it tells a list of others that something happened
- `decisionPassedIn`: `true` when the caller hands it the way to decide

Return the first that applies, in this order:

1. notifies others: `'observer'`
2. the decision is passed in: `'strategy'`
3. wraps more than one object: `'facade'` (one simple front for several parts)
4. wraps exactly one, with a different interface: `'adapter'` (it translates)
5. wraps exactly one, with the same interface: `'proxy'` if it may refuse, otherwise `'decorator'`
6. anything else: `'none'`

**▶ Run Tests** calls your function with the facts in the tests below.

```hint
Write one `if` with a `return` for each rule, from the top. A rule further down can then rely on the ones above having failed.
---
A missing field is `undefined`, which counts as false. For `wraps`, `undefined > 1` and `undefined === 1` are both false, so missing numbers need no extra care.
---
After the facade rule: `if (facts.wraps === 1) { if (!facts.sameInterface) return 'adapter'; return facts.mayRefuse ? 'proxy' : 'decorator' }`, and `return 'none'` at the end.
```

```challenge
function identifyPattern(facts) {
  return 'none'
}
```

```test
assert identifyPattern({ notifies: true }) === 'observer' && identifyPattern({ decisionPassedIn: true }) === 'strategy'
assert identifyPattern({ wraps: 2 }) === 'facade' && identifyPattern({ wraps: 4, sameInterface: true }) === 'facade'
assert identifyPattern({ wraps: 1, sameInterface: false }) === 'adapter' && identifyPattern({ wraps: 1 }) === 'adapter'
assert identifyPattern({ wraps: 1, sameInterface: true }) === 'decorator' && identifyPattern({ wraps: 1, sameInterface: true, mayRefuse: true }) === 'proxy'
assert identifyPattern({}) === 'none' && identifyPattern({ wraps: 0, sameInterface: true }) === 'none'
assert identifyPattern({ notifies: true, wraps: 1, sameInterface: true }) === 'observer' && identifyPattern({ decisionPassedIn: true, wraps: 2 }) === 'strategy'
```

```solution
function identifyPattern(facts) {
  if (facts.notifies) return 'observer'
  if (facts.decisionPassedIn) return 'strategy'
  if (facts.wraps > 1) return 'facade'
  if (facts.wraps === 1) {
    if (!facts.sameInterface) return 'adapter'
    return facts.mayRefuse ? 'proxy' : 'decorator'
  }
  return 'none'
}
```

## Challenge: price_rules

A shop's `price` function has grown an `if` for every offer. Replace it with a registry of strategies.

Write `createPricing()`. It returns an object with:

- `register(name, rule)`: adds a rule. A rule is a function from an amount in cents to a new amount. Registering a name a second time throws `new Error('Rule already exists: <name>')`.
- `price(name, cents)`: applies the rule and returns the result rounded to a whole number of cents. An unknown name throws `new Error('Unknown rule: <name>')`.
- `names()`: the registered names in alphabetical order.

It starts with one rule, `'full'`, which leaves the amount as it is.

The trap: every plain object inherits names such as `toString` and `constructor`. `price('toString', 100)` must throw like any other unknown name, and `register('constructor', …)` must work.

**▶ Run Tests** registers rules, uses them, and tries the names that go wrong.

```hint
A `Map` has only the entries you put in. `rules.has('toString')` is `false` until you add it, so the trap disappears.
---
Create the map inside `createPricing`, so that two shops don't share their rules: `const rules = new Map([['full', (cents) => cents]])`.
---
In `price`: check `rules.has(name)`, then `return Math.round(rules.get(name)(cents))`. For `names`: `[...rules.keys()].sort()`.
```

```challenge
function createPricing() {
  const rules = {}
  return {
    register(name, rule) { rules[name] = rule },
    price(name, cents) { return rules[name](cents) },
    names() { return Object.keys(rules) },
  }
}
```

```test
const messageOf = (fn) => { try { fn(); return 'no error' } catch (e) { return e.message } }
const shop = createPricing()
assert shop.price('full', 1999) === 1999 && shop.names().join() === 'full'
shop.register('student', (cents) => cents * 0.85); shop.register('clearance', (cents) => cents / 2)
assert shop.price('student', 1999) === 1699 && shop.price('clearance', 999) === 500 && shop.names().join() === 'clearance,full,student'
assert messageOf(() => shop.price('blackfriday', 100)) === 'Unknown rule: blackfriday' && messageOf(() => shop.price('toString', 100)) === 'Unknown rule: toString'
assert messageOf(() => shop.register('student', (c) => c)) === 'Rule already exists: student' && shop.price('student', 1000) === 850
shop.register('constructor', () => 1)
assert shop.price('constructor', 500) === 1 && messageOf(() => shop.register('full', (c) => 0)) === 'Rule already exists: full'
assert createPricing().names().join() === 'full'
```

```solution
function createPricing() {
  const rules = new Map([['full', (cents) => cents]])
  return {
    register(name, rule) {
      if (rules.has(name)) throw new Error(`Rule already exists: ${name}`)
      rules.set(name, rule)
    },
    price(name, cents) {
      if (!rules.has(name)) throw new Error(`Unknown rule: ${name}`)
      return Math.round(rules.get(name)(cents))
    },
    names() {
      return [...rules.keys()].sort()
    },
  }
}
```

## Challenge: order_announcer

Back to the checkout. In the lesson's version, a listener that throws stops the loop, so a broken statistics service would keep customers from getting their email.

Write `createAnnouncer()`. It returns an object with:

- `add(listener)`: signs up a listener, and returns a function that signs it off again. Calling that function twice does no harm.
- `announce(order)`: calls every listener with the order, in the order they signed up. A listener that throws must not stop the others. It returns an array of the errors that were thrown, or an empty array.

One more case: a listener that signs itself off **while it is being called** must not make the next one miss its turn.

**▶ Run Tests** uses listeners that behave, that throw, and that leave during the announcement.

```hint
Catch errors inside the loop, around each single call, and push them into an array that you return at the end.
---
If a listener removes itself from the array you are looping over, everything behind it moves up one place and the next one is skipped. Loop over a copy: `for (const listener of [...listeners])`.
---
Signing off: `const index = listeners.indexOf(listener); if (index !== -1) listeners.splice(index, 1)`. The check matters, because `splice(-1, 1)` removes the last listener, which belongs to somebody else.
```

```challenge
function createAnnouncer() {
  const listeners = []
  return {
    add(listener) { listeners.push(listener) },
    announce(order) { for (const listener of listeners) listener(order) },
  }
}
```

```test
const shop = createAnnouncer()
const log = []
const removeEmail = shop.add((order) => log.push(`email ${order.id}`))
shop.add(() => { throw new Error('statistics are down') })
shop.add((order) => log.push(`stock ${order.id}`))
const errors = shop.announce({ id: 1 })
assert log.join() === 'email 1,stock 1' && errors.length === 1 && errors[0].message === 'statistics are down'
removeEmail(); removeEmail(); shop.announce({ id: 2 })
assert log.join() === 'email 1,stock 1,stock 2'
const other = createAnnouncer(), seen = []
const leave = other.add(() => { seen.push('once'); leave() })
other.add(() => seen.push('always'))
assert JSON.stringify(other.announce({})) === '[]' && seen.join() === 'once,always'
other.announce({})
assert seen.join() === 'once,always,always' && JSON.stringify(createAnnouncer().announce({})) === '[]'
```

```solution
function createAnnouncer() {
  const listeners = []
  return {
    add(listener) {
      listeners.push(listener)
      return () => {
        const index = listeners.indexOf(listener)
        if (index !== -1) listeners.splice(index, 1)
      }
    },
    announce(order) {
      const errors = []
      for (const listener of [...listeners]) {
        try {
          listener(order)
        } catch (error) {
          errors.push(error)
        }
      }
      return errors
    },
  }
}
```
