---
series: cs-foundations
level: 2
title: Memory — The Stack and the Heap
lang: javascript
---

# Memory — The Stack and the Heap

Every value in your program lives somewhere in memory. Where it lives — and how that location is managed — determines how long the value exists, how fast it can be accessed, and what happens when a function returns or an object is no longer needed.

Memory in a running program is divided into regions, each with a different purpose and different management rules. The two that matter most for understanding program behaviour are the **stack** and the **heap**. These are not language abstractions — they are features of the physical machine and operating system that every language runtime uses.

By the end of this lesson you will understand what the stack and heap are, how function calls use the stack, why heap allocation requires garbage collection, and what "stack overflow" and "memory leak" mean at the machine level.

## The stack: automatic, fast, and scoped

The stack is a region of memory managed by the CPU. It grows downward (toward lower addresses) and shrinks upward as functions are called and return. The CPU maintains a **stack pointer** register that always points to the top of the stack.

```text
STACK FRAME — what gets pushed when a function is called:
  — The return address: where to jump back to when this function returns.
  — The previous stack pointer (so the caller's frame can be restored).
  — Local variables: all variables declared inside the function.
  — Parameters: the values passed to the function.

When a function RETURNS:
  — Its entire frame is popped from the stack.
  — The local variables cease to exist.
  — The stack pointer moves back to the caller's frame.
  — Execution resumes at the return address.

This is why local variables cannot be accessed after a function returns:
  they no longer exist. The stack frame that held them was popped.
```

```text
Example: three nested function calls

  main() calls processOrder() which calls validateOrder()

  Stack (bottom = most recent call on top):
    ┌─────────────────────────────┐ ← stack pointer (top of stack)
    │ validateOrder frame:        │
    │   order = { ... }           │
    │   return address → process  │
    ├─────────────────────────────┤
    │ processOrder frame:         │
    │   orderId = 'ord-42'        │
    │   result = ...              │
    │   return address → main     │
    ├─────────────────────────────┤
    │ main frame:                 │
    │   args: ...                 │
    │   return address → OS       │
    └─────────────────────────────┘ ← bottom of stack

  When validateOrder returns:
    Its frame is popped. Stack pointer moves down one frame.
    Execution resumes in processOrder at the return address.
```

```text
STACK OVERFLOW:
  The stack has a fixed maximum size (typically 1–8 MB).
  Infinite recursion = infinite frames pushed = stack overflows:

  function infinite() { return infinite() }
  infinite()   // RangeError: Maximum call stack size exceeded

  Each recursive call pushes a frame. The stack fills up.
  "Call stack size exceeded" IS "stack overflow" — the stack is full.
```

**CS lens:** The stack is a classic LIFO (last-in, first-out) data structure, implemented directly in hardware. The CPU's PUSH and POP instructions (or equivalent) manage it. The reason function calls map so naturally to a stack is that they are inherently nested — the most recently called function always returns before the function that called it. LIFO matches this structure exactly. This is why the call stack and the data structure called "stack" are the same concept.

```check
`function f() { let n = 5 }`: what happens to `n` when `f` returns?
- [x] Its stack frame is popped, so `n` is gone at once, with no garbage collector involved :: Stack memory is freed simply by moving the stack pointer back.
- [ ] It waits on the heap until the garbage collector frees it :: A plain local that nothing captures lives in the frame.
- [ ] It stays until the program ends :: Then every function call would leak memory.
```

```check
Why does deep recursion end in a "Maximum call stack size exceeded" error?
- [ ] The heap is full :: The heap is much larger; the stack is the small, fixed region.
- [x] Every call pushes a frame and the stack has a fixed size, so too many frames overflow it :: Each unfinished call keeps its frame until it returns.
- [ ] Recursion is not allowed in JavaScript :: It is; only its depth is limited.
```

## The heap: flexible, manual/managed, slower

The heap is the general-purpose region of memory for values that must persist beyond a function call, or whose size is not known at compile time.

```javascript
// In JavaScript, objects and arrays always live on the heap.
// The variable holds a reference (a memory address), not the value itself.

function makeUser(name, age) {
  const user = { name, age }    // allocated on the heap — user is a reference to it
  return user                    // returns the reference — the object persists after the function returns
}

const u = makeUser('Alice', 30)
// The stack frame of makeUser is gone.
// But the { name: 'Alice', age: 30 } object is still alive on the heap.
// `u` holds the heap address where it lives.
```

**What this shows:**

```text
STACK vs HEAP:
┌──────────────────────────────────────────────────────────────┐
│               STACK                  │        HEAP           │
├──────────────────────────────────────┼───────────────────────┤
│ Managed by:    CPU (automatically)   │ Runtime (GC in JS)    │
│ Lifetime:      Until function returns│ Until no references   │
│ Speed:         Extremely fast        │ Slower (allocation)   │
│ Stores:        Local variables,      │ Objects, arrays,      │
│                function parameters   │ closures, strings     │
│ Size limit:    Small (1–8 MB)        │ Large (limited by RAM)│
│ Overflow:      Stack overflow        │ Memory leak / OOM     │
└──────────────────────────────────────┴───────────────────────┘

In JavaScript:
  Numbers, booleans, null, undefined → stored directly on the stack (by value)
  Objects, arrays, functions, strings → stored on the heap; variable holds reference
```

## Garbage collection: automatic heap management

Unlike the stack (automatically managed by the CPU), the heap must be managed. In languages like C, the programmer manually allocates and frees memory. In JavaScript, the runtime's garbage collector (GC) does this automatically.

```text
HOW GC WORKS (mark-and-sweep):
  1. MARK: Starting from all "root" references (global variables, current call stack),
     trace every reachable object. Mark each one as "live."
  2. SWEEP: Scan the entire heap. Any object NOT marked as live is unreachable.
     Free its memory — it can never be accessed again.

"Reachable" means: there exists a chain of references from a root to this object.
"Unreachable" means: no reference path leads to this object. It is dead memory.

When an object becomes unreachable:
  function createAndDiscard() {
    const big = new Array(1_000_000).fill(0)   // allocated on heap
    // big goes out of scope at end of function
  }
  createAndDiscard()
  // big is no longer reachable — GC will free its memory on the next collection.
```

```text
MEMORY LEAK: an object that should be unreachable but still has a reference keeping it alive.

Common causes in JavaScript:
  — Event listeners not removed: button.addEventListener('click', handler)
    If the button is removed from the DOM but the handler still references a large object,
    that object cannot be collected. The listener keeps it alive.
  — Global variables that accumulate: cache[key] = data without ever clearing old entries.
  — Closures capturing large objects unintentionally.

Sign of a memory leak: memory usage grows continuously and never shrinks.
The GC cannot collect what it cannot see as unreachable.
```

**SE lens:** Understanding the stack/heap distinction is essential for diagnosing two categories of production failures: stack overflows (always caused by unbounded recursion or very deep call stacks) and memory leaks (always caused by unexpected references keeping objects alive on the heap). A stack overflow causes an immediate, loud error. A memory leak is silent and accumulates over time — the program uses more and more memory until the OS kills it or the server runs out of RAM. Both require understanding memory regions to diagnose correctly.

**Common mistakes:**
- Confusing passing by value vs by reference in JavaScript — primitives (numbers, booleans) are copied when passed to a function; objects are passed by reference (the address is copied). Mutating an object inside a function mutates the original because both references point to the same heap allocation.
- Creating large objects in tight loops — each iteration allocates on the heap; the GC must eventually collect all of them. Reusing a single object or using arrays instead of many small objects reduces GC pressure.

**Debug tip:** When memory grows unboundedly, use the browser's or Node's memory profiler. Take a heap snapshot before and after an operation. Objects that appear in the "after" snapshot but not the "before" — and that should have been collected — are your leak. Check what reference is keeping them alive.

## Challenge: stack_and_heap

A variable holding an object is a **reference** on the stack; the object lives on the heap. Pass the variable to a function and the function gets a copy of the reference, pointing at the same heap object, so changing it there changes it for the caller.

Write `withBonus(player, points)`: return a **new** player whose `score` is `points` higher and whose `history` array has `points` added at the end. The caller's `player`, and its `history` array, must not change.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`player.score += points` changes the heap object the caller also sees: build a new object instead.
---
`{ ...player }` copies the top level only: the new object's `history` is the same array.
---
`return { ...player, score: player.score + points, history: [...player.history, points] }`.
```

```challenge javascript
function withBonus(player, points) {
  player.score += points
  player.history.push(points)
  return player
}
```

```test
const ada = { name: 'Ada', score: 10, history: [10] }
const better = withBonus(ada, 5)
assert better.score === 15 && better.name === 'Ada' && better.history.join() === '10,5'
assert ada.score === 10 && ada.history.length === 1
assert better !== ada && better.history !== ada.history
assert withBonus(withBonus({ name: 'Bo', score: 0, history: [] }, 2), 3).history.join() === '2,3'
```

```solution
function withBonus(player, points) {
  return { ...player, score: player.score + points, history: [...player.history, points] }
}
```

## Challenge: mark_reachable

A garbage collector frees heap objects that nothing can reach. Its **mark** phase starts from the roots (stack variables and globals) and follows every reference.

`heap` maps each object's id to the ids it refers to, for example `{ a: ['b'], b: [], c: ['a'] }`. Write `reachable(heap, roots)`, returning the ids reachable from `roots`, sorted, and `garbage(heap, roots)`, returning the others, sorted. Objects can refer to each other in a cycle: the mark phase must still finish.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep a `Set` of marked ids and a list of ids still to visit, starting with the roots.
---
Take an id from the list; if it is already marked, skip it (that is what stops cycles); otherwise mark it and add its references to the list.
---
`garbage` is every key of `heap` that `reachable` did not return.
```

```challenge javascript
function reachable(heap, roots) {
  return []
}

function garbage(heap, roots) {
  return []
}
```

```test
const heap = { a: ['b'], b: ['c'], c: [], d: ['a'], e: ['f'], f: ['e'] }
assert reachable(heap, ['a']).join() === 'a,b,c' && garbage(heap, ['a']).join() === 'd,e,f'
assert reachable(heap, ['d']).join() === 'a,b,c,d' && reachable(heap, ['e']).join() === 'e,f'
assert reachable(heap, []).length === 0 && garbage(heap, []).length === 6
assert reachable({ x: ['y'], y: ['x'], z: [] }, ['y']).join() === 'x,y' && garbage({ x: ['y'], y: ['x'], z: [] }, ['y']).join() === 'z'
```

```solution
function reachable(heap, roots) {
  const marked = new Set()
  const toVisit = [...roots]
  while (toVisit.length > 0) {
    const id = toVisit.pop()
    if (marked.has(id)) continue
    marked.add(id)
    toVisit.push(...heap[id])
  }
  return [...marked].sort()
}

function garbage(heap, roots) {
  const live = new Set(reachable(heap, roots))
  return Object.keys(heap).filter((id) => !live.has(id)).sort()
}
```
