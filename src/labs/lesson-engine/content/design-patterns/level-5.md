---
series: design-patterns
level: 5
title: Composite, Iterator, Template Method, Chain of Responsibility
lang: javascript
---

# Composite, Iterator, Template Method, Chain of Responsibility

You have used all four of these today, without their names. A folder contains folders. `for…of` walks through anything. A test framework runs your code between its own steps. And a web server passes each request through a row of small functions.

## Composite: a group that behaves like one

How large is a file? You look it up. How large is a folder? You add up what is in it, and some of that is folders. **Composite** gives the single thing and the group the same interface, so whoever asks doesn't need to know which one it has.

```javascript
const file = (name, bytes) => ({ name, size: () => bytes })
const folder = (name, ...children) => ({
  name,
  size: () => children.reduce((sum, child) => sum + child.size(), 0),
})

const photos = folder('photos', file('cat.jpg', 300), file('dog.jpg', 200))
const home = folder('home', photos, file('notes.txt', 10), folder('empty'))

for (const item of [file('a.txt', 5), photos, home]) {
  console.log(`${item.name}: ${item.size()}`)
}
```

```output
a.txt: 5
photos: 500
home: 510
```

There is no `if (it is a folder)` anywhere. Each object answers for itself, and a folder answers by asking its children. The recursion ends at the files, and at the empty folder, where `reduce` returns its starting value 0.

You meet Composite in menus with submenus, shapes that are grouped in a drawing program, the page itself (an element contains elements), and in the `runAll` from level 3, where several commands acted as one.

```check
You need "add a child" for folders. Should files have an `add` method too, to keep the interface the same?
- [ ] Yes, with an `add` that silently does nothing :: The caller believes a child was added. A silent no is the hardest kind of bug to find.
- [x] No: share only what makes sense for both, such as `size` and `name` :: Code that only asks questions works with either one. Code that builds trees knows it has a folder.
- [ ] It doesn't matter, because JavaScript has no types :: The code that calls `add` on a file still does the wrong thing.
```

## Iterator: walk through without knowing the inside

An array is walked by index, a tree by recursion, and a file line by line. **Iterator** gives all of them one interface: "give me the next one". In JavaScript it is part of the language. An object with a `[Symbol.iterator]` method works with `for…of`, with `...`, and with `Array.from`.

A **generator function**, written `function*`, is the short way to make one. `yield` hands out a value and pauses the function until the next one is asked for:

```javascript
class Playlist {
  #songs = ['Intro', 'Hey', 'Slow', 'Outro'];
  *[Symbol.iterator]() {
    for (const song of this.#songs) yield song
  }
  *shuffledFrom(start) {
    for (let i = 0; i < this.#songs.length; i++) yield this.#songs[(start + i * 3) % this.#songs.length]
  }
}

const list = new Playlist()
console.log([...list].join(', '))
console.log([...list.shuffledFrom(1)].join(', '))
```

```output
Intro, Hey, Slow, Outro
Hey, Intro, Outro, Slow
```

Notice the semicolon after the list of songs. Without it, JavaScript reads the `*` on the next line as a multiplication, and reports `Unexpected token '{'`.

Callers never see the private array, so you could store the songs differently tomorrow. The same object can also offer several ways to walk it.

Because a generator pauses, it only does the work that is asked for. This one would never end, and that's no problem:

```javascript
function* squares() {
  for (let n = 1; ; n++) {
    console.log(`computing ${n} * ${n}`)
    yield n * n
  }
}

for (const square of squares()) {
  if (square > 10) break
  console.log(square)
}
```

```output
computing 1 * 1
1
computing 2 * 2
4
computing 3 * 3
9
computing 4 * 4
```

Four squares were computed and three were printed: the fourth was too large. `break` told the generator to stop. If it had a `finally` block, that would run now, which is how an iterator over a file closes the file even when you leave early.

## Template Method: the steps are fixed, the contents are not

Every report opens, prints its rows and closes. Only the *how* is different. With **Template Method**, one place keeps the order of the steps and leaves some of them open. The classic form uses a class and subclasses:

```javascript
class Report {
  print(rows) {
    return [this.start(), ...rows.map((row) => this.row(row)), this.end()].filter(Boolean).join('\n')
  }
  start() { return '' }
  row() { throw new Error('row() is missing') }
  end() { return '' }
}

class HtmlReport extends Report {
  start() { return '<ul>' }
  row(row) { return `  <li>${row}</li>` }
  end() { return '</ul>' }
}
class TextReport extends Report {
  row(row) { return `* ${row}` }
}

console.log(new HtmlReport().print(['lamp', 'desk']))
console.log(new TextReport().print(['lamp', 'desk']))
```

```output
<ul>
  <li>lamp</li>
  <li>desk</li>
</ul>
* lamp
* desk
```

`start` and `end` are **hooks**: you may fill them in. `row` is **required**, and says so clearly when somebody forgets it. A subclass can't get the order wrong, because it never sees it.

In JavaScript you often pass the open steps as functions instead: `printReport(rows, { start, row, end })`. That is Strategy, with several strategies at once. Use classes when the steps share state or when there are many of them; use functions otherwise.

```check
Why do people say of Template Method, "don't call us, we'll call you"?
- [ ] Because the methods are asynchronous :: Nothing here waits.
- [x] Because you write the steps, and the base class decides when to call them :: Control is turned round. Frameworks work this way: you write a component, and the framework decides when it runs.
- [ ] Because subclasses may not call the base class :: They may, with `super`.
```

## Chain of Responsibility: pass it on until somebody deals with it

A request comes in. First check whether the user is known, then whether they may do this, then answer. In a **Chain of Responsibility** each handler gets the request and a function `next`. It can answer by itself, pass the request on, or do something before and after.

```javascript
const handlers = [
  (request, next) => {
    console.log(`> ${request.path}`)
    const answer = next()
    console.log(`< ${answer}`)
    return answer
  },
  (request, next) => (request.user ? next() : '401 please sign in'),
  (request) => `200 hello ${request.user}`,
]

const handle = (request, i = 0) => handlers[i](request, () => handle(request, i + 1))

handle({ path: '/home', user: 'Ada' })
handle({ path: '/home' })
```

```output
> /home
< 200 hello Ada
> /home
< 401 please sign in
```

The second handler didn't call `next`, so the third never ran. The first one still got its answer back and could log it.

This is called **middleware** in Express, Koa and Redux. It resembles a stack of decorators, and the result is much the same. The difference is in who holds the list: decorators are nested when you build them, while a chain is an array that you can read, reorder and add to.

```check
In which order should "count failed sign-ins" and "check the password" stand in the chain?
- [ ] Password check first, because it is more important :: When the check refuses, it doesn't call `next`, so a counter behind it never hears about failures.
- [x] The counter first: it calls `next`, looks at the answer, and counts the refusals :: A handler only sees what comes back from those behind it.
- [ ] Either way, because every handler always runs :: A handler runs only if everybody before it called `next`.
```

**Common mistakes:**

- **Asking a composite what it is.** If you see `if (item.children)` in three places, that behaviour belongs inside the item.
- **Using an iterator twice.** A generator object can be walked once. An object with `[Symbol.iterator]` makes a new one each time, so return that when people will loop again.
- **A forgotten `next()`, or a forgotten `return next()`.** The first stops the chain without a word. The second runs the rest and loses the answer.

**Debug tip:** when nothing comes out of a chain, put a handler that only logs between each pair. The last one that prints stands in front of the handler that never called `next`.

## Challenge: folder_tree

Write two functions that make items with the **same interface**, `file(name, bytes)` and `folder(name, children)`. Every item has:

- `name`
- `size()`: for a folder, the sum of everything in it
- `find(test)`: an array of the **paths** of all files for which `test(file)` is true, such as `'home/photos/cat.jpg'`. The test gets the file item. Folders themselves aren't tested.
- `lines()`: an array of text lines that draw the tree. Each level is indented by two more spaces, and folders end with `/` : `['home/ (510)', '  photos/ (500)', '    cat.jpg (300)', …]`

Folders also have `add(item)`, which returns the folder. A folder may not contain itself, at any depth: adding one that would do so throws `new Error('<name> cannot contain itself')`, with the name of the folder being added to.

**▶ Run Tests** builds a tree, changes it, and tries to put a folder inside itself.

```hint
Let each item answer for its own level, and let the folder add to its children's answers. For `find`: a file returns `test(this file) ? [name] : []`, and a folder puts `name + '/'` before each path its children return.
---
For `lines`: a file returns one line. A folder returns its own line, followed by every line of its children with two spaces in front: `children.flatMap((child) => child.lines()).map((line) => '  ' + line)`.
---
To detect a loop, give every item a `has(other)`: a file has only itself, `item === other`, and a folder has itself or anything one of its children has. `add(item)` throws when `item.has(thisFolder)`. Copy the `children` array you are given, or changes to it from outside go unnoticed.
```

```challenge
function file(name, bytes) {
  return { name, size: () => bytes, find: (test) => [], lines: () => [] }
}

function folder(name, children = []) {
  return { name, size: () => 0, find: (test) => [], lines: () => [], add(item) { return this } }
}
```

```test
const photos = folder('photos', [file('cat.jpg', 300), file('dog.png', 200)])
const home = folder('home', [photos, file('notes.txt', 10)])
assert home.size() === 510 && photos.size() === 500 && file('a', 7).size() === 7 && folder('empty').size() === 0
assert home.lines().join('|') === 'home/ (510)|  photos/ (500)|    cat.jpg (300)|    dog.png (200)|  notes.txt (10)' && folder('empty').lines().join() === 'empty/ (0)'
assert home.find((f) => f.size() >= 200).join() === 'home/photos/cat.jpg,home/photos/dog.png' && home.find((f) => f.name.endsWith('.txt')).join() === 'home/notes.txt' && file('x', 1).find(() => true).join() === 'x' && home.find((f) => f.name === 'photos').length === 0
assert photos.add(file('eel.jpg', 50)) === photos && home.size() === 560 && home.find((f) => f.name === 'eel.jpg').join() === 'home/photos/eel.jpg'
const messageOf = (fn) => { try { fn(); return 'no error' } catch (error) { return error.message } }
assert messageOf(() => photos.add(home)) === 'photos cannot contain itself' && messageOf(() => home.add(home)) === 'home cannot contain itself' && home.size() === 560
const given = [file('one', 1)], safe = folder('safe', given); given.push(file('two', 2))
assert safe.size() === 1 && folder('a').add(folder('b')).add(folder('b')).lines().join('|') === 'a/ (0)|  b/ (0)|  b/ (0)'
```

```solution
function file(name, bytes) {
  const item = {
    name,
    size: () => bytes,
    find: (test) => (test(item) ? [name] : []),
    lines: () => [`${name} (${bytes})`],
    has: (other) => other === item,
  }
  return item
}

function folder(name, children = []) {
  const items = [...children]
  const item = {
    name,
    size: () => items.reduce((sum, child) => sum + child.size(), 0),
    find: (test) => items.flatMap((child) => child.find(test)).map((path) => `${name}/${path}`),
    lines: () => [`${name}/ (${item.size()})`, ...items.flatMap((child) => child.lines()).map((line) => `  ${line}`)],
    has: (other) => other === item || items.some((child) => child.has(other)),
    add(child) {
      if (child.has(item)) throw new Error(`${name} cannot contain itself`)
      items.push(child)
      return item
    },
  }
  return item
}
```

## Challenge: lazy_sequence

`numbers.filter(…).map(…).slice(0, 3)` goes through **all** the numbers twice and then throws most of the work away. Write `sequence(source)`, which works lazily. `source` is anything that works with `for…of`, even something endless.

A sequence has these methods, and each returns a **new** sequence without doing any work yet:

- `map(fn)`, and `filter(fn)`
- `take(count)`: only the first `count` items. It must not ask the source for a single item more than it needs.
- `chunk(size)`: groups items into arrays of `size`; the last may be shorter

And it works with `for…of` and `...` itself. A sequence over an array can be walked again and again. When the walking stops early, the source is told, so that its `finally` runs.

**▶ Run Tests** counts how many items your sequence takes from an endless source.

```hint
Each method wraps a new iterable around the current one: `map: (fn) => sequence({ *[Symbol.iterator]() { for (const item of source) yield fn(item) } })`.
---
Since every `[Symbol.iterator]()` call starts a new generator, walking twice works by itself. And leaving a `for…of` inside a generator tells its source to stop, so the `finally` is taken care of too.
---
`take` must stop **after** handing out the last item, not when the next one arrives: count up, `yield item`, then `if (taken === count) return`. With `count` 0, return before the loop.
```

```challenge
function sequence(source) {
  return {
    map: (fn) => sequence([...source].map(fn)),
    filter: (fn) => sequence([...source].filter(fn)),
    take: (count) => sequence([...source].slice(0, count)),
    chunk: (size) => sequence([]),
    [Symbol.iterator]: () => source[Symbol.iterator](),
  }
}
```

```test
let asked = 0, closed = 0
const endless = () => ({ *[Symbol.iterator]() { try { for (let n = 1; n < 10000; n++) { asked++; yield n } } finally { closed++ } } })
const firstThree = sequence(endless()).filter((n) => n % 2 === 0).map((n) => n * 10).take(3)
const before = asked
assert before === 0 && [...firstThree].join() === '20,40,60' && asked === 6 && closed === 1
asked = 0
assert [...sequence(endless()).take(0)].length === 0 && asked === 0
const list = sequence([1, 2, 3, 4, 5]), odd = list.filter((n) => n % 2)
assert [...odd].join() === '1,3,5' && [...odd].join() === '1,3,5' && [...list].join() === '1,2,3,4,5'
assert JSON.stringify([...list.chunk(2)]) === '[[1,2],[3,4],[5]]' && JSON.stringify([...list.chunk(5)]) === '[[1,2,3,4,5]]' && [...sequence([]).chunk(3)].length === 0 && [...list.take(99)].length === 5
asked = 0; closed = 0
for (const pair of sequence(endless()).chunk(2)) { if (pair[0] > 2) break }
assert asked === 4 && closed === 1
```

```solution
function sequence(source) {
  const from = (generator) => sequence({ [Symbol.iterator]: generator })
  return {
    [Symbol.iterator]: () => source[Symbol.iterator](),
    map: (fn) => from(function* () {
      for (const item of source) yield fn(item)
    }),
    filter: (fn) => from(function* () {
      for (const item of source) if (fn(item)) yield item
    }),
    take: (count) => from(function* () {
      if (count <= 0) return
      let taken = 0
      for (const item of source) {
        taken += 1
        yield item
        if (taken >= count) return
      }
    }),
    chunk: (size) => from(function* () {
      let group = []
      for (const item of source) {
        group.push(item)
        if (group.length === size) { yield group; group = [] }
      }
      if (group.length) yield group
    }),
  }
}
```

## Challenge: middleware_chain

Write `createApp()`, the heart of a web framework. It returns an object with:

- `use(handler)`: adds a handler, and returns the app. A handler is called as `handler(context, next)` and may be async.
- `use(path, handler)`: the handler only runs if `context.path` is `path` or lies below it. `'/admin'` matches `/admin` and `/admin/users`, but not `/administrator`.
- `handle(context)`: runs the chain, and returns a promise for the first handler's answer.

`next()` returns a promise for the answer of the rest of the chain. If nobody answers, it is `{ status: 404 }`. Calling `next()` twice in one handler rejects with `new Error('next() was called twice')`. An error in a handler rejects the promise that `next()` returned to the handler before it, which can catch it and answer with something else.

**▶ Run Tests** uses a chain with a log, a guard and an error page.

```hint
Write an inner function `run(index)` that finds the handler at `index`, and gives it a `next` that calls `run(index + 1)`. When there is no handler left, return `{ status: 404 }`.
---
Make `run` an `async` function. An ordinary `throw` in a handler that isn't async then becomes a rejected promise as well.
---
Skip handlers whose path doesn't match by returning `run(index + 1)` directly. Match with `context.path === path || context.path.startsWith(path + '/')`. For "twice", keep a variable `called` for each run of a handler, and make `next` async as well, so that it rejects rather than throws.
```

```challenge
function createApp() {
  const handlers = []
  return {
    use(handler) { handlers.push(handler); return this },
    async handle(context) { return handlers[0](context, () => {}) },
  }
}
```

```test
const log = [], app = createApp()
app.use(async (c, next) => { log.push('in'); try { return await next() } catch (error) { return { status: 500, body: error.message } } finally { log.push('out') } })
  .use('/admin', (c, next) => (c.user === 'root' ? next() : { status: 403 }))
  .use(async (c, next) => { if (c.path === '/admin/users') { await null; return { status: 200, body: 'users' } } return next() })
  .use('/boom', () => { throw new Error('kaboom') })
  .use('/twice', async (c, next) => { await next(); return next() })
assert (await app.handle({ path: '/admin/users', user: 'root' })).body === 'users' && log.join() === 'in,out'
assert (await app.handle({ path: '/admin/users' })).status === 403 && (await app.handle({ path: '/admin' })).status === 403 && (await app.handle({ path: '/administrator' })).status === 404
assert JSON.stringify(await app.handle({ path: '/boom' })) === '{"status":500,"body":"kaboom"}' && (await app.handle({ path: '/twice' })).body === 'next() was called twice'
const bare = createApp().use(() => { throw new Error('early') })
assert (await bare.handle({ path: '/' }).then(() => 'resolved', (error) => error.message)) === 'early' && (await createApp().handle({ path: '/' })).status === 404
const both = createApp().use((c, next) => { c.trail = 'a'; return next() }).use(async (c, next) => ({ ...(await next()), trail: c.trail }))
assert JSON.stringify(await Promise.all([both.handle({ path: '/x' }), both.handle({ path: '/y' })])) === '[{"status":404,"trail":"a"},{"status":404,"trail":"a"}]'
```

```solution
function createApp() {
  const handlers = []

  const app = {
    use(path, handler) {
      if (handler === undefined) handlers.push({ path: null, handler: path })
      else handlers.push({ path, handler })
      return app
    },
    handle(context) {
      async function run(index) {
        if (index === handlers.length) return { status: 404 }
        const { path, handler } = handlers[index]
        const matches = path === null || context.path === path || context.path.startsWith(`${path}/`)
        if (!matches) return run(index + 1)

        let called = false
        return handler(context, async () => {
          if (called) throw new Error('next() was called twice')
          called = true
          return run(index + 1)
        })
      }
      return run(0)
    },
  }
  return app
}
```
