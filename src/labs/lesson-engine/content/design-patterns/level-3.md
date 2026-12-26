---
series: design-patterns
level: 3
title: Behavioural Patterns — Observer, Strategy, Command, State
lang: javascript
---

# Behavioural Patterns — Observer, Strategy, Command, State

Structural patterns are about how objects are put together. Behavioural patterns are about how they work together: who gets told, who decides, and who remembers.

| Pattern | What it turns into a value you can hold |
|---|---|
| Observer | the list of who wants to know |
| Strategy | the way to decide |
| Command | an action, so that it can be stored, repeated and undone |
| State | the mode an object is in, with what is allowed there |

## Observer: more than one kind of event

Level 0 had a single list of listeners. Most real subjects have several events, so the list becomes a table from event name to listeners. Browsers do this with `addEventListener`, and Node does it with `EventEmitter`.

```javascript
class Emitter {
  #listeners = new Map()
  on(event, listener) {
    if (!this.#listeners.has(event)) this.#listeners.set(event, new Set())
    this.#listeners.get(event).add(listener)
    return () => this.#listeners.get(event).delete(listener)
  }
  emit(event, ...data) {
    for (const listener of [...(this.#listeners.get(event) ?? [])]) listener(...data)
  }
}

const cart = new Emitter()
const stop = cart.on('added', (item) => console.log('badge: +1'))
cart.on('added', (item) => console.log(`suggest something for a ${item}`))
cart.on('cleared', () => console.log('badge: 0'))

cart.emit('added', 'lamp')
stop()
cart.emit('added', 'desk')
cart.emit('cleared')
```

```output
badge: +1
suggest something for a lamp
suggest something for a desk
badge: 0
```

`on` returns the function that undoes it. That matters because of the most common Observer bug, the **leak**. A page adds a listener each time it opens and never removes one. After ten visits, one click does ten things, and nothing the listeners refer to can be freed from memory. So whoever signs up is responsible for signing off.

The other thing to know is that `emit` here is an ordinary loop. When it returns, every listener has run. Listeners don't run at the same time, and a slow one holds up all the others.

```check
A chat window shows every message twice after you close it and open it again. What is the likely cause?
- [ ] The server sends every message twice :: Possible, but then it would happen the first time too.
- [x] Opening adds a listener, and closing doesn't remove it :: Two openings, two listeners, two copies. Keep the function that `on` returns, and call it on closing.
- [ ] `emit` runs its listeners in parallel :: It runs them one after another, once each.
```

## Strategy: swap the decision, not the code around it

You have seen strategies chosen from a table. They can also be combined. Each rule below looks at a password and returns a problem or `null`, and the function that runs them knows nothing about passwords:

```javascript
const longerThan = (n) => (text) => (text.length > n ? null : `needs more than ${n} characters`)
const contains = (pattern, name) => (text) => (pattern.test(text) ? null : `needs ${name}`)

const check = (text, rules) => rules.map((rule) => rule(text)).filter((problem) => problem !== null)

const staffRules = [longerThan(11), contains(/\d/, 'a digit'), contains(/[A-Z]/, 'a capital letter')]
const guestRules = [longerThan(5)]

console.log(check('sunflower', guestRules))
console.log(check('sunflower', staffRules))
```

```output
[]
[
  'needs more than 11 characters',
  'needs a digit',
  'needs a capital letter'
]
```

`longerThan(11)` *makes* a strategy. The settings (11) are handed over when it is made, and the text when it is used. So every rule ends up with the same signature, and that is what makes them interchangeable. If one of them needed an extra argument, `check` would have to know about it, and the pattern would be broken.

## Command: an action you can keep

`editor.delete(5)` happens and is gone. If you want to undo it, repeat it or send it to somebody, you need the action as an object. A **command** holds everything needed to do the action and to take it back:

```javascript
const doc = { text: 'Hello world' }

function removeRange(doc, start, end) {
  let removed = ''
  return {
    name: `remove ${start}-${end}`,
    do() { removed = doc.text.slice(start, end); doc.text = doc.text.slice(0, start) + doc.text.slice(end) },
    undo() { doc.text = doc.text.slice(0, start) + removed + doc.text.slice(start) },
  }
}

const done = []
const run = (command) => { command.do(); done.push(command) }

run(removeRange(doc, 0, 6))
console.log(doc.text)
run(removeRange(doc, 1, 4))
console.log(doc.text)
while (done.length) {
  const command = done.pop()
  command.undo()
  console.log(`undo ${command.name}: ${doc.text}`)
}
```

```output
world
wd
undo remove 1-4: world
undo remove 0-6: Hello world
```

Two details carry the whole pattern:

- `do` stores what it is about to destroy. Without `removed`, there would be nothing to put back.
- Undo runs **backwards**. The second command cut from a text that the first had already changed, so its positions are only right in that text. A stack gives you that order for free.

Redo needs a second stack: undone commands go there. When the user does something new, the redo stack is emptied, because those commands belonged to a text that no longer exists.

```check
Type "a", type "b", undo, then type "c". What should redo do now?
- [ ] Bring back "b" :: The text is "ac" now. "b" was typed into a text that has since taken another turn.
- [ ] Repeat "c" :: Redo brings back something that was undone, and "c" was not.
- [x] Nothing, because a new action empties the redo stack :: Nearly every editor behaves like this. Keeping both futures would need a tree instead of two stacks.
```

## State: allowed here, not there

A parcel can be cancelled until it is shipped, and returned only after it has arrived. With flags such as `isPaid`, `isShipped` and `isCancelled`, you have eight combinations, and most of them make no sense. Cancelled *and* shipped?

A **state machine** says it with one value and a table of allowed moves:

```javascript
const moves = {
  draft:     { pay: 'paid', cancel: 'cancelled' },
  paid:      { ship: 'shipped', cancel: 'cancelled' },
  shipped:   { arrive: 'delivered' },
  delivered: {},
  cancelled: {},
}

function createParcel() {
  let state = 'draft'
  return {
    get state() { return state },
    can: (action) => Object.hasOwn(moves[state], action),
    act(action) {
      if (!Object.hasOwn(moves[state], action)) throw new Error(`Cannot ${action} when ${state}`)
      state = moves[state][action]
    },
  }
}

const parcel = createParcel()
parcel.act('pay')
parcel.act('ship')
console.log(parcel.state, parcel.can('cancel'))
try {
  parcel.act('cancel')
} catch (error) {
  console.log(error.message)
}
```

```output
shipped false
Cannot cancel when shipped
```

You can check the table by reading it: each row is a state, each entry a way out. A row with no entries is an end state. You can also draw it, and show it to somebody who doesn't program.

When each state needs a lot of its own code, the entries can be objects with methods instead of names. The idea is the same: ask "which state am I in?" once, not at the top of every method.

State and Strategy look alike, because both hand behaviour to a replaceable part. The difference is who does the replacing. A strategy is chosen **from outside** and stays. A state changes **from inside**, as a result of what happens.

```check
A traffic light has `red`, `green` and `amber` as three booleans. How many combinations can the code get into, and how many are meant?
- [ ] 3 and 3 :: Three booleans can be set independently of each other.
- [x] 8 and 3 :: The other five are bugs waiting to happen. One `state` variable with three values can't express them.
- [ ] 6 and 3 :: Each boolean doubles the number: 2 × 2 × 2.
```

## A machine you can describe

The parcel's code would be the same for any other table. So the next step is to write the machine once and hand it a description. Besides the moves, a state may say what should happen on the way in:

```javascript
const door = {
  initial: 'closed',
  states: {
    closed: { on: { open: 'opened', lock: 'locked' } },
    opened: { on: { close: 'closed' }, enter: () => console.log('squeak') },
    locked: { on: { unlock: 'closed' } },
  },
}

let state = door.initial
for (const action of ['open', 'close', 'lock']) {
  state = door.states[state].on[action]
  door.states[state].enter?.()
  console.log(`${action} -> ${state}`)
}
```

```output
squeak
open -> opened
close -> closed
lock -> locked
```

This loop has no protection: an action that isn't allowed gives `undefined`, and the next step crashes with a message about something else. In the third challenge you write the machine that does it properly.

**Common mistakes:**

- **Never signing off.** Keep the function that `on` returns, and call it when the listener's owner goes away.
- **Strategies with different signatures.** If the caller needs an `if` to know how to call a strategy, it isn't interchangeable.
- **A command that reads the present in `undo`.** Store what you need in `do`. By the time of the undo, the world has changed.
- **Changing the state before the work succeeds.** If the payment fails after `state = 'paid'`, the object is lying.

**Debug tip:** give the state machine one function through which every change goes, and log there: `draft --pay--> paid`. A bug report then comes with the exact route that led to it.

## Challenge: createEventEmitter

Write `createEventEmitter()`. It returns an object with:

- `on(event, listener)`: signs up. The same listener for the same event counts once, however often it is added. Returns a function that signs it off.
- `once(event, listener)`: like `on`, but the listener is removed **before** it is called for the first time.
- `off(event, listener)`: signs off. It must also work for a listener added with `once`. Unknown listeners are ignored.
- `emit(event, ...data)`: calls the listeners in the order they signed up, with all of the data. Listeners added during an `emit` are first called at the next one. Returns the number of listeners called.

**▶ Run Tests** includes a listener that emits the same event again from inside itself.

```hint
For each event keep a `Map` from the listener to `{ once: true or false }`. A Map remembers the order, holds each key once, and lets `off` find a `once` listener by the original function.
---
`emit` loops over a copy: `for (const [listener, { once }] of [...map])`. The copy is what keeps new listeners out until the next time.
---
Delete before calling: `if (once) map.delete(listener)`, then `listener(...data)`. If you call first, a listener that emits again is called again, and never stops.
```

```challenge
function createEventEmitter() {
  return {
    on(event, listener) {},
    once(event, listener) {},
    off(event, listener) {},
    emit(event, ...data) { return 0 },
  }
}
```

```test
const emitter = createEventEmitter(), log = []
const hello = (a, b) => log.push(`${a}${b}`)
const stop = emitter.on('x', hello); emitter.on('x', hello); emitter.on('x', () => log.push('second'))
assert emitter.emit('x', 1, 2) === 2 && log.join() === '12,second' && emitter.emit('nobody') === 0
stop(); stop(); emitter.off('x', () => {}); emitter.off('nobody', hello)
assert emitter.emit('x', 3, 4) === 1 && log.join() === '12,second,second'
let deep = 0
emitter.once('again', () => { deep++; if (deep < 5) emitter.emit('again') })
assert emitter.emit('again') === 1 && deep === 1 && emitter.emit('again') === 0
const never = () => log.push('never')
emitter.once('y', never); emitter.off('y', never)
assert emitter.emit('y') === 0 && log.every((line) => line !== 'never')
const late = []
emitter.on('z', () => { late.push('first'); emitter.on('z', newcomer) }); const newcomer = () => late.push('new')
assert emitter.emit('z') === 1 && late.join() === 'first' && emitter.emit('z') === 2 && late.join() === 'first,first,new'
const order = []; let leave
emitter.on('w', () => { order.push('a'); leave() }); leave = emitter.on('gone', () => {}); emitter.on('w', () => order.push('b')); emitter.emit('w')
assert order.join() === 'a,b' && createEventEmitter().emit('x') === 0
```

```solution
function createEventEmitter() {
  const events = new Map()

  function add(event, listener, once) {
    if (!events.has(event)) events.set(event, new Map())
    const listeners = events.get(event)
    if (!listeners.has(listener)) listeners.set(listener, { once })
    return () => off(event, listener)
  }
  function off(event, listener) {
    events.get(event)?.delete(listener)
  }

  return {
    on: (event, listener) => add(event, listener, false),
    once: (event, listener) => add(event, listener, true),
    off,
    emit(event, ...data) {
      const listeners = events.get(event)
      if (!listeners) return 0
      const called = [...listeners]
      for (const [listener, { once }] of called) {
        if (once) listeners.delete(listener)
        listener(...data)
      }
      return called.length
    },
  }
}
```

## Challenge: undo_history

Write `createHistory(limit)`, the undo and redo of an editor. A command is an object with `do()` and `undo()`.

- `run(command)`: does the command and remembers it. A new command empties the redo list. If `do` throws, nothing is remembered, the redo list stays, and the error goes on to the caller.
- `undo()` and `redo()`: return `true` if there was something to undo or redo, and `false` if not.
- `runAll(commands)`: does several commands as **one** step for undo. If one of them throws, the ones already done are undone, in reverse order, and the error goes on. An empty list does nothing and isn't remembered.
- Only the newest `limit` steps can be undone. Older ones are forgotten.

**▶ Run Tests** runs commands that write to a list, including commands that fail.

```hint
Two arrays, `done` and `undone`. Call `command.do()` first. The lines after it only run if it didn't throw.
---
`runAll` can be built on `run`: make one command whose `do` does them all and whose `undo` undoes them in reverse. This idea has a name, Composite, and you'll meet it in level 5.
---
In the group's `do`: count how many have succeeded. In `catch`, undo from the last successful one down to 0, then `throw error`. After pushing to `done`: `if (done.length > limit) done.shift()`.
```

```challenge
function createHistory(limit) {
  const done = []
  return {
    run(command) { command.do(); done.push(command) },
    undo() { return false },
    redo() { return false },
    runAll(commands) {},
  }
}
```

```test
let text = ''
const type = (letters) => ({ do() { text += letters }, undo() { text = text.slice(0, -letters.length) } })
const replace = (next) => { let before; return { do() { before = text; text = next }, undo() { text = before } } }
const bad = { do() { throw new Error('locked') }, undo() { text = 'broken' } }
const attempt = (fn) => { try { fn(); return 'ok' } catch (error) { return error.message } }
const h = createHistory(3)
h.run(type('a')); h.run(type('b')); h.undo()
const afterUndo = text, redone = h.redo()
assert afterUndo === 'a' && redone === true && text === 'ab' && h.redo() === false
h.undo(); const failed = attempt(() => h.run(bad))
assert failed === 'locked' && text === 'a' && h.redo() === true && text === 'ab'
h.undo(); h.run(type('c'))
assert text === 'ac' && h.redo() === false && text === 'ac'
h.runAll([replace('ac1'), replace('ac123')]); const group = text; h.undo(); const without = text; h.redo(); const back = text
assert group === 'ac123' && without === 'ac' && back === 'ac123' && attempt(() => h.runAll([type('x'), type('yy'), bad, type('z')])) === 'locked' && text === 'ac123'
h.runAll([]); h.run(type('!')); const undone = [h.undo(), h.undo(), h.undo(), h.undo()]
assert undone.join() === 'true,true,true,false' && text === 'a'
```

```solution
function createHistory(limit) {
  const done = []
  let undone = []

  function remember(command) {
    done.push(command)
    if (done.length > limit) done.shift()
  }

  function run(command) {
    command.do()
    undone = []
    remember(command)
  }

  return {
    run,
    undo() {
      const command = done.pop()
      if (!command) return false
      command.undo()
      undone.push(command)
      return true
    },
    redo() {
      const command = undone.pop()
      if (!command) return false
      command.do()
      remember(command)
      return true
    },
    runAll(commands) {
      if (commands.length === 0) return
      const undoFrom = (index) => { for (let i = index; i >= 0; i--) commands[i].undo() }
      run({
        do() {
          let i = 0
          try {
            for (; i < commands.length; i++) commands[i].do()
          } catch (error) {
            undoFrom(i - 1)
            throw error
          }
        },
        undo() { undoFrom(commands.length - 1) },
      })
    },
  }
}
```

## Challenge: state_machine

Write `createMachine({ initial, states })`, a small state machine for any table. `states` has the shape of the door in the lesson: each state may have `on` (from action to next state), `enter` and `leave`.

The machine has:

- `state`: the current state's name, readable as a property
- `send(action)`: makes the move and returns the new state. If the action isn't allowed: `new Error("Can't <action> while <state>")`
- `actions()`: the allowed actions, in the order of the table
- `history()`: every state so far, starting with the initial one. Changing the returned array must not affect the machine

When a move is made, the `leave` function of the old state runs first, and then the `enter` function of the new one. Both are optional and receive the action. They also run when a move leads back to the same state. If `leave` throws, the move doesn't happen. The initial state's `enter` isn't run at the start.

A table that names a state that doesn't exist is a mistake that `createMachine` reports at once: `new Error('Unknown state: <name>')`. Check the initial state as well.

**▶ Run Tests** uses a door, a game, and two broken tables.

```hint
Check the table before anything else: the initial state, and every target in every `on`. A state may have no `on` at all, so use `states[name].on ?? {}`.
---
Use `Object.hasOwn(on, action)`, so that `send('toString')` isn't taken for an action.
---
Order in `send`: find the target, call `states[state].leave?.(action)`, set `state` and add it to the history, then call `states[target].enter?.(action)`. A `leave` that throws then stops everything before the state has changed.
```

```challenge
function createMachine({ initial, states }) {
  let state = initial
  return {
    get state() { return state },
    send(action) { state = states[state].on[action]; return state },
    actions() { return [] },
    history() { return [state] },
  }
}
```

```test
const log = [], messageOf = (fn) => { try { fn(); return 'no error' } catch (error) { return error.message } }
let jammed = false
const door = createMachine({ initial: 'closed', states: { closed: { on: { open: 'opened', lock: 'locked' }, enter: (a) => log.push('shut by ' + a) }, opened: { on: { close: 'closed' }, enter: (a) => log.push('squeak on ' + a), leave: () => { if (jammed) throw new Error('jammed'); log.push('swing') } }, locked: { on: { unlock: 'closed' } } } })
assert door.state === 'closed' && log.length === 0 && door.actions().join() === 'open,lock' && door.send('open') === 'opened' && door.state === 'opened' && log.join() === 'squeak on open'
assert messageOf(() => door.send('lock')) === "Can't lock while opened" && messageOf(() => door.send('toString')) === "Can't toString while opened" && door.state === 'opened'
door.send('close'); door.history().push('hacked')
assert log.join() === 'squeak on open,swing,shut by close' && door.history().join() === 'closed,opened,closed'
door.send('open'); jammed = true
assert messageOf(() => door.send('close')) === 'jammed' && door.state === 'opened' && door.history().join() === 'closed,opened,closed,opened'
const steps = [], game = createMachine({ initial: 'play', states: { play: { on: { score: 'play', stop: 'over' }, enter: () => steps.push('in'), leave: () => steps.push('out') }, over: {} } })
game.send('score'); game.send('stop')
assert steps.join() === 'out,in,out' && game.actions().length === 0 && messageOf(() => game.send('score')) === "Can't score while over" && game.history().join() === 'play,play,over'
assert messageOf(() => createMachine({ initial: 'a', states: { a: { on: { go: 'b' } } } })) === 'Unknown state: b' && messageOf(() => createMachine({ initial: 'x', states: { a: {} } })) === 'Unknown state: x'
```

```solution
function createMachine({ initial, states }) {
  const movesOf = (name) => states[name].on ?? {}
  const mustExist = (name) => {
    if (!Object.hasOwn(states, name)) throw new Error(`Unknown state: ${name}`)
  }
  mustExist(initial)
  for (const name of Object.keys(states)) Object.values(movesOf(name)).forEach(mustExist)

  let state = initial
  const visited = [initial]

  return {
    get state() { return state },
    send(action) {
      const moves = movesOf(state)
      if (!Object.hasOwn(moves, action)) throw new Error(`Can't ${action} while ${state}`)
      const target = moves[action]
      states[state].leave?.(action)
      state = target
      visited.push(target)
      states[target].enter?.(action)
      return state
    },
    actions: () => Object.keys(movesOf(state)),
    history: () => [...visited],
  }
}
```
