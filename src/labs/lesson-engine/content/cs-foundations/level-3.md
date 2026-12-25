---
series: cs-foundations
level: 3
title: How Functions Really Work
lang: javascript
---

# How Functions Really Work

You have been calling functions since the first lesson in any language series. But calling a function is not a simple jump to another line of code — it is a sequence of machine-level operations involving memory, registers, and a precise calling convention that every programming language follows. Understanding what actually happens when a function is called — and what happens when one function calls another in a chain — is what makes call stacks, recursion limits, closures, and tail-call optimisation make sense rather than seem arbitrary.

This lesson is about the mechanism behind function calls, not their syntax. By the end of it you will understand the call stack as a physical structure in memory, why stack overflow is a memory error, what makes a recursive function expensive, and what closures capture and where they store it.

## What happens when a function is called

Before this lesson: you know that calling `greet('Alice')` executes the body of `greet` and returns a value. After this lesson: you know the six-step machine sequence that makes that happen.

```text
Calling a function: the six steps

  1. PUSH ARGUMENTS:    The caller places the argument values in registers or on the stack
                        where the called function knows to find them.

  2. PUSH RETURN ADDRESS: The caller pushes the address of the instruction AFTER the call —
                        where execution should resume when the function is done.

  3. JUMP:              The program counter is set to the first instruction of the called function.

  4. ALLOCATE FRAME:    The called function allocates space on the stack for its local variables.
                        (Technically: the stack pointer is decremented by the frame size.)

  5. EXECUTE:           The function runs its instructions using registers and its local stack frame.

  6. RETURN:            The function places its return value in a register the caller knows,
                        restores the stack pointer, and jumps to the return address.
                        The caller's frame is now the top of the stack again.

The stack at step 4 contains:
  ┌──────────────────────────┐ ← stack pointer (top of stack)
  │ callee frame:            │
  │   local variables        │
  │   return address         │
  ├──────────────────────────┤
  │ caller frame:            │
  │   local variables        │
  └──────────────────────────┘
```

```javascript
function add(a, b) {
  const result = a + b   // result lives in the add() frame
  return result
}

function main() {
  const x = 3             // x lives in the main() frame
  const y = add(x, 4)    // add's frame is pushed; when add returns, it is popped; y = 7
  return y
}
```

**What this shows:**

```text
Call sequence for main() → add(3, 4):

  main() frame pushed — x = 3
  add(3, 4) called:
    add() frame pushed — a = 3, b = 4, result = 7
    add() returns 7
    add() frame popped
  y = 7 (stored in main() frame)
  main() returns 7
  main() frame popped
```

**CS lens:** The machine calling convention — exactly which registers hold arguments, which register holds the return value, and which registers a callee must preserve — is the **Application Binary Interface (ABI)**. It is a contract between the compiler and the CPU that makes it possible for code compiled by different compilers, in different languages, to call each other. When JavaScript calls a native C function (via Node's native addons) or a WebAssembly function, both sides follow the same ABI. The ABI is what makes "calling a function" mean something consistent across the entire ecosystem.

```check
`a()` calls `b()`, which calls `c()`. Which function's frame is popped first?
- [x] `c`'s: it was pushed last, and returns first :: The call stack is last in, first out.
- [ ] `a`'s: it started first :: `a` can't finish until `b` and `c` have returned.
- [ ] All three at once :: Each frame is popped when its own function returns.
```

```check
What goes into a new stack frame when a function is called?
- [ ] The function's source code :: The code is elsewhere in memory; the frame refers to where to return.
- [x] Its parameters, its local variables and the address to return to :: That's everything the call needs that belongs to this call alone.
- [ ] Every global variable :: Globals live outside any frame.
```

## The call stack grows with every call

Each function call pushes a new frame. Nested calls produce nested frames. Deeply nested calls produce a deeply stacked set of frames.

```javascript
function a() { return b() }
function b() { return c() }
function c() { return 42  }
a()
```

**What this shows:**

```text
Call stack when c() is executing:

  ┌─────────────┐ ← stack pointer
  │ c() frame   │ — currently executing
  ├─────────────┤
  │ b() frame   │ — waiting for c() to return
  ├─────────────┤
  │ a() frame   │ — waiting for b() to return
  ├─────────────┤
  │ main frame  │ — waiting for a() to return
  └─────────────┘

When c() returns:
  c() frame popped → b() resumes, returns c()'s result
  b() frame popped → a() resumes, returns b()'s result
  a() frame popped → main resumes, has the value 42

The stack always represents the CURRENT CHAIN OF CALLS in progress.
"The call stack" in error messages IS this stack — the list of frames
that are currently on the stack at the moment an error occurred.
```

```javascript
// Stack overflow: adding frames faster than they are removed

function countDown(n) {
  return countDown(n - 1)   // calls itself — another frame pushed
  // The original frame is never popped because countDown never returns
}

countDown(100000)
// → RangeError: Maximum call stack size exceeded

// Why: 100,000 frames * (size of one frame in bytes) exceeds the stack's memory limit.
// The stack is a fixed-size region. Filling it is a memory error, not a logic error.
```

**SE lens:** The error message "Maximum call stack size exceeded" (JavaScript), "RecursionError: maximum recursion depth exceeded" (Python), or "StackOverflowError" (Java) all mean the same thing at the machine level: the stack pointer has been decremented past the bottom of the allocated stack region. The OS detects this (via a guard page — a page of memory below the stack that triggers a trap when written) and kills the process. In production systems, stack overflows are caused by: unbounded recursion, mutually recursive functions with no base case, or accidentally infinite indirect call chains. They are always fatal.

## What closures capture — and where

A closure is a function that captures variables from the scope in which it was created. Understanding what "capture" means at the machine level explains why closures can outlive the function that created them.

```javascript
function makeCounter(start) {
  let count = start      // count lives in makeCounter's stack frame... or does it?

  return function increment() {
    count++
    return count
  }
}

const counter = makeCounter(10)
// makeCounter has returned — its stack frame is gone.
// But: counter() still works. count is still accessible.
// Where is count?
```

**What this shows:**

```text
The answer: count was MOVED TO THE HEAP.

When the JavaScript engine detects that `count` is referenced by an inner function
that escapes the current function (is returned or stored), it allocates `count`
on the heap instead of the stack. The inner function holds a reference to this
heap allocation.

This heap allocation is the "closure environment" — the captured variables.

counter()   → count becomes 11, returns 11
counter()   → count becomes 12, returns 12

count persists because it is on the heap, not the stack.
The garbage collector will not free it as long as `counter` holds a reference to it.

This is also why closures can cause memory leaks:
  If `counter` is accidentally kept alive (stored in a global, attached to a DOM element),
  the heap allocation for `count` is kept alive with it.
```

**CS lens:** The transformation the JavaScript engine performs — detecting that a variable escapes its lexical scope and promoting it from stack to heap — is called **escape analysis**. It is an optimisation concern: stack allocation is faster than heap allocation. A well-optimised engine performs escape analysis to keep as many variables on the stack as possible, promoting to the heap only when necessary. The performance difference: allocating on the stack is adjusting the stack pointer (a single instruction); allocating on the heap requires finding a free block, potentially triggering GC.

**Common mistakes:**
- Assuming a closure captures the value at creation time — it captures the variable (the heap slot), not the value. If the variable changes, the closure sees the new value.
- Creating many closures in a loop without realising each one captures the same variable — a classic bug where all loop iterations share the same loop counter because the variable was captured, not its value at iteration time.

**Debug tip:** When debugging a closure bug (the wrong value is seen inside a closure), check which variable is captured, not which value. Add `console.log('captured:', varName)` at the moment of capture AND at the moment of use to see if they diverge.

## Challenge: trace_call_stack

Make the call stack visible. Write `traceFactorial(n)`, which computes `n!` recursively while keeping its own `stack` array: push `'fact(k)'` when a call starts and pop it when the call returns.

Return `{ value, maxDepth, atBase }`:

- `value`: `n!` (`fact(0)` and `fact(1)` are 1, and are the base case);
- `maxDepth`: the largest number of `fact` frames on the stack at once;
- `atBase`: a copy of the stack at the moment the base case runs, **innermost first**, such as `['fact(1)', 'fact(2)', 'fact(3)']`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Write an inner function `fact(k)` that pushes, computes, pops and returns; `traceFactorial` sets up `stack` and calls it.
---
Update `maxDepth` right after each push, with `Math.max(maxDepth, stack.length)`.
---
In the base case take `atBase = [...stack].reverse()`: the array's end is the top of the stack.
```

```challenge javascript
function traceFactorial(n) {
  const stack = []
  let maxDepth = 0
  let atBase = []
  function fact(k) {
    return k <= 1 ? 1 : k * fact(k - 1)
  }
  return { value: fact(n), maxDepth, atBase }
}
```

```test
assert traceFactorial(3).value === 6 && traceFactorial(5).value === 120 && traceFactorial(0).value === 1
assert traceFactorial(3).maxDepth === 3 && traceFactorial(6).maxDepth === 6
assert traceFactorial(3).atBase.join() === 'fact(1),fact(2),fact(3)'
assert traceFactorial(1).atBase.join() === 'fact(1)' && traceFactorial(1).maxDepth === 1
assert traceFactorial(4).atBase[3] === 'fact(4)' && traceFactorial(4).atBase.length === 4
```

```solution
function traceFactorial(n) {
  const stack = []
  let maxDepth = 0
  let atBase = []
  function fact(k) {
    stack.push(`fact(${k})`)
    maxDepth = Math.max(maxDepth, stack.length)
    let result
    if (k <= 1) {
      atBase = [...stack].reverse()
      result = 1
    } else {
      result = k * fact(k - 1)
    }
    stack.pop()
    return result
  }
  return { value: fact(n), maxDepth, atBase }
}
```

## Challenge: closures_keep_state

A closure keeps the variables it uses alive on the heap after their function has returned. Use that for private state:

- `makeCounter(start = 0)` returns `{ increment, decrement, value }`: `increment()` and `decrement()` change the count by one and return the new count; `value()` returns it. The count itself must not be reachable as a property of the returned object, and two counters must not share a count.
- `makeMultipliers(n)` returns an array of `n` functions where the function at index `i` multiplies its argument by `i`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Declare `let count = start` inside `makeCounter`; the three functions you return all close over that one variable.
---
Each call to `makeCounter` runs again and makes a new `count`, which is why counters are independent.
---
In `makeMultipliers`, `for (let i = 0; i < n; i++)` gives every loop pass its own `i`, so each function keeps its own.
```

```challenge javascript
function makeCounter(start = 0) {
  return {
    count: start,
    increment() { return ++this.count },
    decrement() { return --this.count },
    value() { return this.count },
  }
}

function makeMultipliers(n) {
  return []
}
```

```test
const a = makeCounter(); const b = makeCounter(10)
assert a.increment() === 1 && a.increment() === 2 && b.decrement() === 9 && a.value() === 2 && b.value() === 9
assert Object.values(a).every((v) => typeof v === 'function')
const { increment } = makeCounter(5)
assert increment() === 6
assert makeMultipliers(4).length === 4 && makeMultipliers(4)[3](10) === 30 && makeMultipliers(4)[0](10) === 0
assert makeMultipliers(3).map((f) => f(2)).join() === '0,2,4'
```

```solution
function makeCounter(start = 0) {
  let count = start
  return {
    increment: () => ++count,
    decrement: () => --count,
    value: () => count,
  }
}

function makeMultipliers(n) {
  const multipliers = []
  for (let i = 0; i < n; i++) multipliers.push((x) => x * i)
  return multipliers
}
```
