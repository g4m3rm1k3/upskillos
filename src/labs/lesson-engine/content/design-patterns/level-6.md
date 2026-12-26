---
series: design-patterns
level: 6
title: Choosing, Introducing and Removing Patterns
lang: javascript
---

# Choosing, Introducing and Removing Patterns

You know the shapes. What separates somebody who knows patterns from somebody who designs well is judgement: seeing which pattern a piece of code is asking for, getting there without breaking it, and noticing when a pattern should go.

## What the code is asking for

You rarely choose a pattern on an empty page. You choose one because existing code hurts in a particular way:

| What hurts | What it may be asking for |
|---|---|
| The same `if` or `switch` on a type, in several places | Strategy, or one object per type |
| One function that calls five others which "also want to know" | Observer |
| Conversions between two formats all over the code | Adapter |
| Logging, retrying or caching mixed into the real work | Decorator |
| Several booleans that must not all be true together | State |
| Tests that affect each other | no Singleton; pass the object in |
| Ten arguments, half of them `undefined` | an options object, or a Builder |

Notice the word "may". The cheapest answer to a repeated `if` is often a small table.

```check
A `switch (shape.type)` appears in `area`, in `draw` and in `export`. New shapes come often. What do you do?
- [ ] Nothing, because a switch is easy to read :: One switch is. Here every new shape means finding all three, and forgetting one is a bug.
- [x] Give each shape its own object with `area`, `draw` and `export` :: A new shape is then one new object, and a missing method is noticed.
- [ ] Move the three switches into one large function :: They are together, but every new shape still needs three edits.
```

There is an opposite case. If the shapes never change but new *operations* arrive every month, the switch is better: a new operation is one new function, instead of an edit in every shape. Ask which direction the code grows in. You make that one cheap.

## Getting there in small steps

Never replace working code in one jump. Put the new shape beside the old, and move one case at a time. First, write tests that hold down what the code does **now**.

Here is a real start. This is the old code, and what it does today:

```javascript
function shipping(order) {
  if (order.country === 'NO') {
    if (order.total > 1000) return 0
    return 99
  } else if (order.country === 'SE' || order.country === 'DK') {
    return 149
  } else {
    if (order.weight > 10) return 499
    return 299
  }
}

const cases = [
  { country: 'NO', total: 1001, weight: 1 }, { country: 'NO', total: 1000, weight: 1 },
  { country: 'SE', total: 5000, weight: 1 }, { country: 'DK', total: 10, weight: 50 },
  { country: 'FR', total: 10, weight: 11 }, { country: 'FR', total: 10, weight: 10 },
]
console.log(cases.map(shipping).join(' '))
```

```output
0 99 149 149 499 299
```

Those six numbers are the net. The cases stand on both sides of each limit, because that's where a rewrite goes wrong. Now the new version, checked against the old one:

```javascript
function oldShipping(order) {
  if (order.country === 'NO') return order.total > 1000 ? 0 : 99
  if (order.country === 'SE' || order.country === 'DK') return 149
  return order.weight > 10 ? 499 : 299
}

const nordic = () => 149
const rates = new Map([
  ['NO', ({ total }) => (total >= 1000 ? 0 : 99)],
  ['SE', nordic],
  ['DK', nordic],
])
const abroad = ({ weight }) => (weight > 10 ? 499 : 299)
const newShipping = (order) => (rates.get(order.country) ?? abroad)(order)

for (const country of ['NO', 'SE', 'DK', 'FR']) {
  for (const total of [999, 1000, 1001]) {
    for (const weight of [10, 11]) {
      const order = { country, total, weight }
      const [before, after] = [oldShipping(order), newShipping(order)]
      if (before !== after) console.log(JSON.stringify(order), before, '->', after)
    }
  }
}
console.log('compared 24 orders')
```

```output
{"country":"NO","total":1000,"weight":10} 99 -> 0
{"country":"NO","total":1000,"weight":11} 99 -> 0
compared 24 orders
```

The comparison caught it: the new version says `>= 1000` where the old one said `> 1000`. Maybe the new behaviour is even what the shop wants. But that is a separate decision, made by somebody who is asked. **Refactoring changes the shape and not the behaviour.**

The steps, for any pattern:

1. Write tests for what the code does today, with values on both sides of every limit.
2. Put the new shape beside the old one.
3. Move one case across. Run the tests. Repeat.
4. Delete the old code, and only then add the new feature that made you start.

```check
Halfway through, you find that the old code gives a wrong price for Denmark. What now?
- [ ] Fix it on the way, since you are already there :: Then a changed number could mean your repair or your mistake, and nobody can tell which.
- [x] Keep the wrong price, finish the refactoring, and fix it as a separate change :: Each step then has one meaning, and somebody can decide about the price.
- [ ] Stop refactoring, because the code is wrong anyway :: The clearer shape is what makes the repair easy and safe.
```

## Taking a pattern out

Patterns stay behind when their reason has gone. The second payment provider was never signed. The plug-in system has one plug-in. Every reader still climbs through the layers.

Signs that one should go:

- an interface with a single implementation, and no second one in sight
- a factory that always returns the same thing
- a wrapper that only passes the call on
- an event with exactly one sender and one listener, in the same file

You remove it the way you added it: tests first, then one layer at a time. Here is one with three layers and no content:

```javascript
class PriceStrategy { constructor(rate) { this.rate = rate } apply(n) { return n * this.rate } }
class PriceStrategyFactory { create() { return new PriceStrategy(1.25) } }
class PriceService {
  constructor(factory) { this.strategy = factory.create() }
  priceWithTax(net) { return this.strategy.apply(net) }
}

const TAX = 1.25
const priceWithTax = (net) => net * TAX

const service = new PriceService(new PriceStrategyFactory())
const same = [0, 1, 80, 99.5].every((net) => service.priceWithTax(net) === priceWithTax(net))
console.log(same, priceWithTax(80))
```

```output
true 100
```

Two lines do what three classes did. If a second tax rate comes, the function gets a parameter. If a rate per country comes, it gets a table. Each step is small when the start is small.

## Two patients

Here are two pieces of old code that you will work on in the challenges. Run them now, and work out what each one is asking for. The first grades a quiz:

```javascript
function grade(q, answer) {
  switch (q.type) {
    case 'choice': return answer === q.correct ? 1 : 0
    case 'number': return Math.abs(answer - q.correct) <= q.tolerance ? 2 : 0
    case 'text': return q.accepted.includes(answer.trim().toLowerCase()) ? 1 : 0
  }
}
function render(q) {
  switch (q.type) {
    case 'choice': return `${q.prompt} [${q.options.join(' / ')}]`
    case 'number': return `${q.prompt} (±${q.tolerance})`
    default: return q.prompt
  }
}
function maxPoints(q) {
  return q.type === 'number' ? 2 : 1
}
console.log(grade({ type: 'text', accepted: ['oslo'] }, ' Oslo '), maxPoints({ type: 'number' }))
```

```output
1 2
```

Look at `render` closely: it has a `default`, so a type nobody has heard of is quietly drawn as text. `grade` returns `undefined` for the same question. Three switches, and three different answers to "what if I don't know the type?"

The second signs people up:

```javascript
const Database = { users: [], save(user) { this.users.push(user) } }
const Mailer = { send(to, text) { console.log(`mail to ${to}: ${text}`) } }

function signUp(email) {
  if (Database.users.some((user) => user.email === email)) throw new Error('Already signed up')
  const user = { email, joined: 'today' }
  Database.save(user)
  Mailer.send(email, 'Welcome!')
  return user
}

signUp('ada@example.com')
try { signUp('ada@example.com') } catch (error) { console.log(error.message) }
```

```output
mail to ada@example.com: Welcome!
Already signed up
```

It does what it should. But a test of it can't start with an empty database unless it cleans up after the test before. It can't check the mail without reading the console. And nothing in the call `signUp(email)` tells you any of that.

**Common mistakes:**

- **Refactoring and changing behaviour together.** When something breaks, nobody knows which of the two did it.
- **Choosing by familiarity.** You read about Observer last week, and now everything is an event. Name the change that hurts, first.
- **Keeping a layer "just in case".** Code that isn't there can be added in an hour. Code that is there gets read a hundred times.

**Debug tip:** to find out whether a layer earns its place, delete it on a branch and run the tests. If only the tests *of that layer* fail, it wasn't doing anything for anybody.

## Challenge: replace_the_switch

The quiz from the lesson works, and it is asking for one object per type. Three times it asks what kind of question it has.

Restructure it, so that a new type can be added from outside. Write `createQuiz()`, which returns an object with:

- `grade(question, answer)`, `render(question)` and `maxPoints(question)`: exactly the behaviour of the old functions for the three old types, oddities included
- `addType(name, { grade, render, maxPoints })`: from then on, questions of that type work. `maxPoints` may be missing, and is then 1. A missing `grade` or `render` throws `new Error('<name> needs grade and render')`.

An unknown type throws `new Error('Unknown type: <name>')` in all three functions.

**▶ Run Tests** compares your quiz with the old code on many questions, and then adds a type.

```hint
Write one object for each type, with `grade`, `render` and `maxPoints`, by collecting that type's lines from the three functions.
---
Keep them in a `Map` inside `createQuiz`. One helper, `typeOf(question)`, finds the type or throws. The three functions are then one line each.
---
`maxPoints` is a function of the question for the new types as well: `addType(name, { grade, render, maxPoints = () => 1 })`.
```

```challenge
function createQuiz() {
  return {
    grade(question, answer) {},
    render(question) {},
    maxPoints(question) {},
    addType(name, type) {},
  }
}
```

```test
const quiz = createQuiz(), messageOf = (fn) => { try { fn(); return 'no error' } catch (error) { return error.message } }
const choice = { type: 'choice', prompt: 'Capital?', options: ['Oslo', 'Rome'], correct: 'Oslo' }, number = { type: 'number', prompt: 'Pi?', correct: 3, tolerance: 0.25 }, text = { type: 'text', prompt: 'City?', accepted: ['oslo', 'christiania'] }
assert [quiz.grade(choice, 'Oslo'), quiz.grade(choice, 'oslo'), quiz.grade(number, 3.25), quiz.grade(number, 3.5), quiz.grade(number, 2.75), quiz.grade(text, ' OSLO '), quiz.grade(text, 'os lo')].join() === '1,0,2,0,2,1,0'
assert quiz.render(choice) === 'Capital? [Oslo / Rome]' && quiz.render(number) === 'Pi? (±0.25)' && quiz.render(text) === 'City?' && [choice, number, text].map((q) => quiz.maxPoints(q)).join() === '1,2,1'
quiz.addType('order', { grade: (q, a) => (a.join() === q.correct.join() ? 3 : 0), render: (q) => `Sort: ${q.items.join(', ')}`, maxPoints: (q) => q.items.length })
const order = { type: 'order', items: [2, 3, 1], correct: [1, 2, 3] }
assert quiz.grade(order, [1, 2, 3]) === 3 && quiz.grade(order, [3, 2, 1]) === 0 && quiz.render(order) === 'Sort: 2, 3, 1' && quiz.maxPoints(order) === 3
quiz.addType('free', { grade: () => 1, render: () => 'Write.' })
assert quiz.maxPoints({ type: 'free' }) === 1 && messageOf(() => quiz.addType('half', { grade: () => 1 })) === 'half needs grade and render' && messageOf(() => quiz.addType('half', { render: () => '' })) === 'half needs grade and render'
assert messageOf(() => quiz.render({ type: 'half' })) === 'Unknown type: half' && messageOf(() => quiz.grade({ type: 'essay' }, '')) === 'Unknown type: essay' && messageOf(() => quiz.maxPoints({ type: 'toString' })) === 'Unknown type: toString' && messageOf(() => createQuiz().render(order)) === 'Unknown type: order'
```

```solution
function createQuiz() {
  const types = new Map([
    ['choice', {
      grade: (q, answer) => (answer === q.correct ? 1 : 0),
      render: (q) => `${q.prompt} [${q.options.join(' / ')}]`,
      maxPoints: () => 1,
    }],
    ['number', {
      grade: (q, answer) => (Math.abs(answer - q.correct) <= q.tolerance ? 2 : 0),
      render: (q) => `${q.prompt} (±${q.tolerance})`,
      maxPoints: () => 2,
    }],
    ['text', {
      grade: (q, answer) => (q.accepted.includes(answer.trim().toLowerCase()) ? 1 : 0),
      render: (q) => q.prompt,
      maxPoints: () => 1,
    }],
  ])
  const typeOf = (question) => {
    if (!types.has(question.type)) throw new Error(`Unknown type: ${question.type}`)
    return types.get(question.type)
  }

  return {
    grade: (question, answer) => typeOf(question).grade(question, answer),
    render: (question) => typeOf(question).render(question),
    maxPoints: (question) => typeOf(question).maxPoints(question),
    addType(name, { grade, render, maxPoints = () => 1 }) {
      if (!grade || !render) throw new Error(`${name} needs grade and render`)
      types.set(name, { grade, render, maxPoints })
    },
  }
}
```

## Challenge: remove_the_singletons

The sign-up from the lesson works, and nobody can test it, because it reaches for a global database and a global mailer.

Write `createSignUp({ users, mailer, now })`, which gets everything handed to it and returns an async function `signUp(email)`:

- `users.findByEmail(email)` resolves to a user or `null`; `users.save(user)` and `mailer.send(to, text)` return promises; `now()` returns the time.
- The address is trimmed and put in small letters before anything else. Without an `@` it rejects with `new Error('Not an email address')`, and nothing is asked or saved.
- A known address rejects with `new Error('Already signed up')`.
- Otherwise the user `{ email, joined }` is saved, with `joined` from `now()`, and then the mail `'Welcome!'` is sent.
- If the mail fails, the person **is** signed up. Resolve to `{ user, welcomed: false }`, and otherwise to `{ user, welcomed: true }`. If saving fails, reject with that error and send no mail.
- Two sign-ups with the same address at the same time must save only one user. The second rejects with `'Already signed up'`.

**▶ Run Tests** hands in fakes and looks at the order in which they were used.

```hint
`createSignUp` returns `async (email) => { … }`, and the function uses only what it was given. The fakes in the tests are plain objects with the same methods.
---
Two at the same time: both ask `findByEmail`, both get `null`, and both save. Keep a `Set` of addresses in progress inside `createSignUp`. Check it and add to it **before** the first `await`.
---
Take the address out of the set in `finally`, so that a failed attempt can be repeated. The mail gets its own `try`/`catch`, after the save.
```

```challenge
function createSignUp({ users, mailer, now }) {
  return async (email) => {
    const user = { email, joined: now() }
    await users.save(user)
    await mailer.send(email, 'Welcome!')
    return { user, welcomed: true }
  }
}
```

```test
const setup = () => { const w = { log: [], list: [], mailDown: false, diskFull: false }; w.signUp = createSignUp({ now: () => 77, users: { async findByEmail(e) { w.log.push('find ' + e); await null; return w.list.find((u) => u.email === e) ?? null }, async save(u) { await null; if (w.diskFull) throw new Error('disk full'); w.log.push('save'); w.list.push(u) } }, mailer: { async send(to, text) { await null; if (w.mailDown) throw new Error('mail down'); w.log.push(`mail ${to} ${text}`) } } }); return w }
const reason = (promise) => promise.then(() => 'resolved', (error) => error.message)
const a = setup(), result = await a.signUp('  Ada@Example.com ')
assert JSON.stringify(result) === '{"user":{"email":"ada@example.com","joined":77},"welcomed":true}' && a.log.join() === 'find ada@example.com,save,mail ada@example.com Welcome!'
assert (await reason(a.signUp('ADA@example.com'))) === 'Already signed up' && a.list.length === 1 && (await reason(setup().signUp('ada@example.com'))) === 'resolved'
const b = setup()
assert (await reason(b.signUp('nobody'))) === 'Not an email address' && b.log.length === 0
b.mailDown = true
const unwelcomed = await b.signUp('bo@example.com')
assert unwelcomed.welcomed === false && unwelcomed.user.email === 'bo@example.com' && b.list.length === 1
const c = setup(); c.diskFull = true
const full = await reason(c.signUp('cy@example.com')); c.diskFull = false
assert full === 'disk full' && !c.log.some((line) => line.startsWith('mail')) && (await reason(c.signUp('cy@example.com'))) === 'resolved'
const d = setup(), twice = await Promise.all([reason(d.signUp('di@example.com')), reason(d.signUp('Di@example.com')), reason(d.signUp('ed@example.com'))])
assert twice.join() === 'resolved,Already signed up,resolved' && d.list.length === 2
```

```solution
function createSignUp({ users, mailer, now }) {
  const inProgress = new Set()

  return async (input) => {
    const email = input.trim().toLowerCase()
    if (!email.includes('@')) throw new Error('Not an email address')
    if (inProgress.has(email)) throw new Error('Already signed up')

    inProgress.add(email)
    try {
      if (await users.findByEmail(email)) throw new Error('Already signed up')
      const user = { email, joined: now() }
      await users.save(user)

      let welcomed = true
      try {
        await mailer.send(email, 'Welcome!')
      } catch {
        welcomed = false
      }
      return { user, welcomed }
    } finally {
      inProgress.delete(email)
    }
  }
}
```

## Challenge: plugin_host

The last one asks you to choose the shapes yourself. An editor should be extensible: plug-ins add commands, change the text on its way to the file, and may need other plug-ins.

Write `createHost()`. It returns an object with `install`, `start`, `run` and `save`. A plug-in is an object `{ name, needs, setup }`, where `needs` is a list of names and may be missing.

- `install(plugin)`: adds a plug-in. The same name twice throws `new Error('Already installed: <name>')`. Nothing is set up yet.
- `start()`: calls every plug-in's `setup(api)` once, and a plug-in always after the ones it needs. Apart from that, the order is that of the installation. If a needed one isn't installed, throw `new Error('<name> needs <missing>')`. If plug-ins need each other in a circle, throw `new Error('Circle: a > b > a')`, starting with the first one in the circle that was reached. Nothing may be set up if there is such a mistake.
- `api.command(name, fn)`: adds a command. `run(name, ...args)` calls it and returns the result; an unknown one throws `new Error('No such command: <name>')`.
- `api.beforeSave(fn)`: adds a function from text to text. `save(text)` passes the text through all of them, in the order they were added, and returns the result. If one of them throws, it is skipped, and the text goes on as it was before it.

**▶ Run Tests** installs plug-ins in an awkward order.

```hint
Which patterns are these? Commands are a registry (Strategy, Command), `beforeSave` is a chain, and `setup(api)` is "we'll call you". Start with those, since they are a `Map` and an array.
---
The order is a walk through the needs: to visit a plug-in, first visit everything it needs, then add it to a list. Do the whole walk before the first `setup`. That way nothing has been set up when you find a mistake.
---
For circles, pass the route along: `visit(name, route)`. If `route.includes(name)`, then the circle is `[...route.slice(route.indexOf(name)), name].join(' > ')`. Check that before you check whether it has been visited already.
```

```challenge
function createHost() {
  return {
    install(plugin) {},
    start() {},
    run(name, ...args) {},
    save(text) { return text },
  }
}
```

```test
const log = [], messageOf = (fn) => { try { fn(); return 'no error' } catch (error) { return error.message } }
const plug = (name, needs, more = () => {}) => ({ name, needs, setup(api) { log.push(name); more(api) } })
const host = createHost()
host.install(plug('spell', ['words'], (api) => api.beforeSave((t) => t.replace('teh', 'the'))))
host.install(plug('trim', undefined, (api) => { api.beforeSave((t) => t.trim()); api.command('shout', (a, b) => (a + b).toUpperCase()) }))
host.install(plug('broken', ['trim'], (api) => api.beforeSave(() => { throw new Error('oops') })))
host.install(plug('words', ['base'])); host.install(plug('base', [], (api) => api.beforeSave((t) => t + ' teh end ')))
const early = log.length; host.start()
assert early === 0 && log.join() === 'base,words,spell,trim,broken'
assert host.save(' once') === 'once the end' && host.run('shout', 'a', 'b') === 'AB' && messageOf(() => host.run('toString')) === 'No such command: toString'
assert messageOf(() => host.install(plug('trim'))) === 'Already installed: trim' && createHost().save('x') === 'x'
log.length = 0
const missing = createHost(); missing.install(plug('ok')); missing.install(plug('a', ['ghost']))
assert messageOf(() => missing.start()) === 'a needs ghost' && log.length === 0
const circle = createHost(); circle.install(plug('x', ['a'])); circle.install(plug('a', ['b'])); circle.install(plug('b', ['c'])); circle.install(plug('c', ['a']))
assert messageOf(() => circle.start()) === 'Circle: a > b > c > a' && log.length === 0
const shared = createHost(); shared.install(plug('left', ['core'])); shared.install(plug('right', ['core'])); shared.install(plug('core')); shared.start()
assert log.join() === 'core,left,right'
```

```solution
function createHost() {
  const plugins = new Map()
  const commands = new Map()
  const saveSteps = []

  const api = {
    command(name, fn) { commands.set(name, fn) },
    beforeSave(fn) { saveSteps.push(fn) },
  }

  function inOrder() {
    const ordered = new Set()
    function visit(name, route) {
      if (route.includes(name)) throw new Error(`Circle: ${[...route.slice(route.indexOf(name)), name].join(' > ')}`)
      if (ordered.has(name)) return
      for (const needed of plugins.get(name).needs ?? []) {
        if (!plugins.has(needed)) throw new Error(`${name} needs ${needed}`)
        visit(needed, [...route, name])
      }
      ordered.add(name)
    }
    for (const name of plugins.keys()) visit(name, [])
    return ordered
  }

  return {
    install(plugin) {
      if (plugins.has(plugin.name)) throw new Error(`Already installed: ${plugin.name}`)
      plugins.set(plugin.name, plugin)
    },
    start() {
      for (const name of inOrder()) plugins.get(name).setup(api)
    },
    run(name, ...args) {
      if (!commands.has(name)) throw new Error(`No such command: ${name}`)
      return commands.get(name)(...args)
    },
    save(text) {
      return saveSteps.reduce((current, step) => {
        try {
          return step(current)
        } catch {
          return current
        }
      }, text)
    },
  }
}
```
