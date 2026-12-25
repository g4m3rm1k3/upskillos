---
series: javascript-fundamentals
level: 9
title: Modules
lang: javascript
---

# Modules

A **module** is a file with its own scope. Without modules, every variable and function defined in any script file is in the global scope — all code in all files shares the same namespace, and name collisions are inevitable. With modules, each file is private by default. You choose exactly what to share.

This lesson teaches how to export values from a module, import them into another, and why modules are the foundation of any codebase larger than a single file.

## The Problem Modules Solve

Without modules, a 10-file project has one global scope:

```text
file1.js:  let count = 0     ← global
file2.js:  let count = 0     ← overwrites file1's count
file3.js:  count = 99        ← modifies which count?
```

Every name collision is a silent bug. With modules:
```text
file1.js:  let count = 0     ← private to file1
file2.js:  let count = 0     ← private to file2, no conflict
file3.js:  import { count } from './file1.js'  ← explicit
```

You import only what you need, from exactly the file you mean.

## Named Exports

`export` makes a value available to other modules. `export const`, `export function`, or `export class` at declaration time:

```javascript
export const PI = 3.14159

export function circleArea(radius) {
  return PI * radius * radius
}

export function circleCircumference(radius) {
  return 2 * PI * radius
}
```

This file exports three things: `PI`, `circleArea`, and `circleCircumference`. Everything else in the file (helper functions, intermediate variables) stays private.

## Named Imports

`import { name } from './module.js'` — imports a specific named export:

```javascript
import { circleArea, circleCircumference } from './geometry.js'

console.log(circleArea(5))
console.log(circleCircumference(5))
```

In a project with `geometry.js` from above in the same folder, this prints `78.53975` and then `31.4159`. Examples that import from another file need both files, so the one-file runner on this page can't run them; it would report that `circleArea` is not a function.

`{ circleArea, circleCircumference }` — import only what you need. Unused exports are not loaded into the current scope. The path `'./geometry.js'` is relative to the current file — `./` means "same directory."

`as` renames an import to avoid name collisions:

```javascript
import { circleArea as area } from './geometry.js'

console.log(area(5))
```

## Default Exports

A module can have one **default export** — the "main thing" the module provides:

```javascript
export default class EventEmitter {
  constructor() {
    this.listeners = {}
  }

  on(event, handler) {
    if (!this.listeners[event]) {
      this.listeners[event] = []
    }
    this.listeners[event].push(handler)
  }

  emit(event, data) {
    const handlers = this.listeners[event] ?? []
    for (const handler of handlers) {
      handler(data)
    }
  }
}
```

`export default class EventEmitter` — the default export. A file has at most one default export.

`this.listeners[event] ?? []` — `??` is the **nullish coalescing operator**: if the left side is `null` or `undefined`, return the right side; otherwise return the left side. `this.listeners[event]` is `undefined` when no listener has been registered for that event yet, so `?? []` provides an empty array as the fallback.

Importing a default export uses no curly braces:

```javascript
import EventEmitter from './event-emitter.js'

const emitter = new EventEmitter()

emitter.on("data", value => console.log(`Received: ${value}`))
emitter.emit("data", "hello")
emitter.emit("data", "world")
```

With `event-emitter.js` beside it, this prints `Received: hello` and then `Received: world`: each `emit` calls every handler registered for that event.

`import EventEmitter from './event-emitter.js'` — the local name (`EventEmitter`) can be anything; it refers to whatever was the default export.

```check
`geometry.js` has `export function circleArea(r) { ... }` and no default export. Which import works?
- [x] `import { circleArea } from './geometry.js'` :: A named export is imported by its name, inside curly braces.
- [ ] `import circleArea from './geometry.js'` :: Without braces you ask for the default export, and this file has none.
- [ ] `import { area } from './geometry.js'` :: Inside the braces the name must match the export. To use a different local name, write `circleArea as area`.
```

## Re-exporting — Building an Index Module

A common pattern: an `index.js` that re-exports from several files, creating a single import point:

```javascript
export { circleArea, circleCircumference } from './geometry.js'
export { default as EventEmitter } from './event-emitter.js'
export const VERSION = "1.0.0"
```

Callers import from `index.js` without needing to know the file structure:

```javascript
import { circleArea, EventEmitter, VERSION } from './index.js'
```

**SE lens:** Index modules are the JavaScript equivalent of a package's public API. They declare the contract — what callers can depend on. Internal modules can be reorganised without touching any caller, as long as the index re-exports remain stable.

## import() — Dynamic Import

`import(path)` imports a module at runtime and returns a Promise. Use it when you need to load a module conditionally or on demand:

```javascript
async function loadPlugin(pluginName) {
  const module = await import(`./plugins/${pluginName}.js`)
  return module.default
}
```

`import(path)` — a dynamic import. Unlike the static `import` declaration at the top of a file, this runs when the code reaches it and can use variables in the path. It returns a Promise that resolves with the module's exports.

**CS lens:** Static imports (at the top of a file) are resolved at load time — the bundler knows exactly what each file needs before any code runs. Dynamic `import()` is resolved at runtime — the code chooses which module to load based on values that only exist while running. Bundlers like Vite and webpack use this distinction to split code into separate files that are loaded on demand (code splitting).

## Challenge: make_registry

Write a function `makeRegistry()` that returns an object with two methods: `register(name, value)` and `lookup(name)`. `register` stores `value` under `name`. `lookup` returns the stored value, or `null` if no value has been registered under that name.

This is the same encapsulation pattern from Level 6 (closures) — the registry data must be private. The returned object is the only way to interact with it.

```hint
Inside `makeRegistry`, create the private store: `const entries = {}`. Nothing outside can reach it except through the methods you return.
---
Return an object with two methods (method shorthand, from Level 6): `register(name, value) { entries[name] = value }` and `lookup(name) { ... }`.
---
A name that was never registered gives `undefined`, but the tests want `null`. `entries[name] ?? null` gives exactly that.
```

```challenge
function makeRegistry() {
  // TODO: return { register, lookup }
}
```

```test
const reg = makeRegistry()
reg.register("pi", 3.14159)
reg.register("e", 2.71828)
assert reg.lookup("pi") === 3.14159
assert reg.lookup("e") === 2.71828
assert reg.lookup("unknown") === null
assert typeof reg.register === "function"
```

## Challenge: fix_the_fallback

`readSetting(settings, name, fallback)` should return the setting's value, or `fallback` when that setting is missing. It uses `||`, which works like Python's `or`: it gives the left side if it is truthy, otherwise the right side.

That breaks for settings whose real value is falsy. A volume of `0` or an empty title `""` gets replaced by the fallback. Fix it so that only a missing value (`undefined` or `null`) falls back. The operator for that is in Default Exports above.

```hint
Run the tests. The cases that fail are the ones where the setting exists but is `0`, `""` or `false`.
---
`||` falls back on any falsy value. `??` falls back only on `null` and `undefined`.
---
`return settings[name] ?? fallback`
```

```challenge
function readSetting(settings, name, fallback) {
  return settings[name] || fallback
}
```

```test
assert readSetting({ volume: 7 }, "volume", 5) === 7
assert readSetting({}, "volume", 5) === 5
assert readSetting({ volume: 0 }, "volume", 5) === 0
assert readSetting({ title: "" }, "title", "Untitled") === ""
assert readSetting({ muted: false }, "muted", true) === false
assert readSetting({ theme: null }, "theme", "dark") === "dark"
```
