---
series: cs-foundations
level: 6
title: Recursion and Its Cost
lang: javascript
---

# Recursion and Its Cost

Recursion is one of the most powerful ideas in computer science: a function that solves a problem by solving a smaller version of the same problem, until the problem is small enough to solve directly. It is how compilers parse nested expressions, how filesystems traverse directories, how interpreters evaluate code, and how the fastest sorting algorithms work.

But recursion is not free. Each recursive call pushes a stack frame. Too many frames overflow the stack. Redundant recursive calls recompute the same values exponentially. Understanding the cost of recursion — and the techniques that eliminate it — is what separates using recursion correctly from using it dangerously.

By the end of this lesson you will be able to write recursive functions with correct base cases and recursive cases, calculate the time complexity of recursive functions, recognise when recursion is expensive (and why), and apply memoisation to eliminate redundant work.

## The anatomy of a recursive function

Every recursive function has exactly two parts. Without both, the function is wrong.

```text
BASE CASE:      The condition under which the function does NOT recurse.
                Without this, the function recurses forever → stack overflow.
                The base case must be reachable from any valid input.

RECURSIVE CASE: The call to itself with a SMALLER input.
                "Smaller" means: closer to the base case with each call.
                Without this property, the function never reaches the base case.
```

```javascript
// Factorial: n! = n × (n-1) × (n-2) × ... × 1.  0! = 1 by definition.

function factorial(n) {
  if (n === 0) return 1          // BASE CASE: factorial(0) = 1 (no recursion)
  return n * factorial(n - 1)   // RECURSIVE CASE: n! = n × (n-1)!
}
```

**What this shows:**

```text
factorial(4) trace:

  factorial(4) → 4 × factorial(3)
    factorial(3) → 3 × factorial(2)
      factorial(2) → 2 × factorial(1)
        factorial(1) → 1 × factorial(0)
          factorial(0) → 1               (base case — returns directly)
        factorial(1) → 1 × 1 = 1
      factorial(2) → 2 × 1 = 2
    factorial(3) → 3 × 2 = 6
  factorial(4) → 4 × 6 = 24

Stack depth at deepest point: 5 frames (factorial 4, 3, 2, 1, 0).
For factorial(n): stack depth = n + 1.
factorial(100000) → 100001 frames → stack overflow.
```

**CS lens:** The recursion-iteration equivalence theorem states that any recursive function can be rewritten as an iterative function, and vice versa. Recursion is not a unique capability — it is a particular expression of control flow. The reason recursion is useful despite this is elegance and clarity: the recursive definition of factorial, tree traversal, or binary search often matches the mathematical definition exactly, making the code easier to reason about than the iterative version. The tradeoff is stack usage.

## The cost of naive recursion: Fibonacci

The canonical example of exponentially expensive recursion is the naive recursive Fibonacci.

```javascript
// Fibonacci: fib(n) = fib(n-1) + fib(n-2). fib(0) = 0, fib(1) = 1.

function fib(n) {
  if (n <= 1) return n
  return fib(n - 1) + fib(n - 2)
}
```

**What this shows:**

```text
Call tree for fib(5):

  fib(5)
  ├── fib(4)
  │   ├── fib(3)
  │   │   ├── fib(2)
  │   │   │   ├── fib(1) → 1
  │   │   │   └── fib(0) → 0
  │   │   └── fib(1) → 1
  │   └── fib(2)
  │       ├── fib(1) → 1
  │       └── fib(0) → 0
  └── fib(3)
      ├── fib(2)
      │   ├── fib(1) → 1
      │   └── fib(0) → 0
      └── fib(1) → 1

Total calls: 15 for fib(5)
  fib(3) is computed TWICE
  fib(2) is computed THREE TIMES
  fib(1) is computed FIVE TIMES

Time complexity: O(2ⁿ)
  fib(30) → 2,692,537 calls
  fib(50) → about 40 billion calls — minutes of CPU time for one number
  (O(2ⁿ) is the simple upper bound; the exact growth is about 1.6ⁿ, still exponential)
```

```check
What stops a recursive function from calling itself forever?
- [x] A base case that returns without recursing, and recursive calls that move toward it :: Both are needed: a base case nothing reaches is no help.
- [ ] The engine notices the repetition :: It doesn't; it overflows the stack.
- [ ] A `return` statement anywhere in the function :: The return has to be on a path that doesn't recurse.
```

```check
Why is naive `fib(n)` exponential?
- [ ] Each call does a lot of arithmetic :: Each call does one addition.
- [x] Each call makes two more calls and the same values are recomputed again and again :: `fib(30)` calls `fib(2)` hundreds of thousands of times.
- [ ] Recursion is always exponential :: Factorial recursion is linear.
```

## Memoisation: eliminating redundant work

Memoisation stores the result of a function call the first time it is computed, and returns the stored result on subsequent calls with the same input. It converts an exponential algorithm into a linear one.

```javascript
// Memoised Fibonacci: compute each fib(n) exactly once
function fibMemo(n, memo = new Map()) {
  if (n <= 1) return n
  if (memo.has(n)) return memo.get(n)   // already computed — return cached result

  const result = fibMemo(n - 1, memo) + fibMemo(n - 2, memo)
  memo.set(n, result)                    // store before returning
  return result
}
```

**What this shows:**

```text
fibMemo(5) call trace:

  fibMemo(5): not in memo → recurse
  fibMemo(4): not in memo → recurse
  fibMemo(3): not in memo → recurse
  fibMemo(2): not in memo → recurse
  fibMemo(1): base case → 1
  fibMemo(0): base case → 0
  fibMemo(2) = 1. Store in memo.
  fibMemo(3) = 2. Store in memo.
  fibMemo(4) = 3. Store in memo.
  fibMemo(5) = 5. Store in memo.

Each value computed ONCE.
  fib(2) was called 3 times in the naive version → 1 time with memo.
  fib(3) was called 2 times → 1 time.
  Total calls: 9 (vs 15 without memo).

For fib(30): naive, 2,692,537 calls. Memo: 59 calls (2n − 1: each value computed once, plus one cache hit per level). O(n).
```

**CS lens:** Memoisation is the canonical example of the **time-space tradeoff**: by spending O(n) extra memory (the memo table), you reduce time from O(2ⁿ) to O(n). The same idea, applied systematically to break problems into sub-problems and store their results, is called **dynamic programming** — one of the most important algorithm design techniques. Every dynamic programming solution is either a memoised recursion (top-down) or an iterative solution that fills a table in a deliberate order (bottom-up).

## Tail recursion: recursion without stack growth

A tail-recursive function is one where the recursive call is the last operation — there is nothing left to do after it returns. A tail-recursive call can be optimised by the runtime to reuse the current stack frame instead of pushing a new one.

```javascript
// NOT tail-recursive: must wait for recursive call, then multiply
function factorial(n) {
  if (n === 0) return 1
  return n * factorial(n - 1)   // multiplication happens AFTER recursive return
}
// Stack frames: factorial(5) → factorial(4) → ... → factorial(0) = 5 frames pending

// TAIL-RECURSIVE: accumulator carries the result; recursive call is last
function factorialTail(n, acc = 1) {
  if (n === 0) return acc
  return factorialTail(n - 1, acc * n)   // last operation — nothing pending after
}
// A tail-call-optimised runtime reuses the same stack frame. O(1) stack space.
```

**What this shows:**

```text
factorialTail(4, 1) trace:
  factorialTail(4, 1)   → acc=1,  n=4 → tail call factorialTail(3, 4)
  factorialTail(3, 4)   → acc=4,  n=3 → tail call factorialTail(2, 12)
  factorialTail(2, 12)  → acc=12, n=2 → tail call factorialTail(1, 24)
  factorialTail(1, 24)  → acc=24, n=1 → tail call factorialTail(0, 24)
  factorialTail(0, 24)  → base case → return 24

With tail-call optimisation (TCO):
  Only ONE stack frame exists at any time — it is reused for each call.
  No stack overflow, regardless of n.

JavaScript note: TCO is part of the ES6 specification but is only implemented
by Safari. In most JavaScript runtimes, factorialTail(100000) still overflows.
Use iteration when stack depth is a concern in JavaScript.
```

**SE lens:** The practical rule for recursion in JavaScript: recursion is excellent for naturally hierarchical problems (tree traversal, parsing nested structures, directory recursion) where depth is bounded and predictable (depth < ~10,000). For unbounded depth, or for operations that could run on arbitrarily large inputs, use iteration. The elegance of recursion is not worth a stack overflow in production.

**Common mistakes:**
- Missing the base case — the most common recursion bug. The function runs until the stack is full instead of returning a value.
- Returning the recursive call's result but also doing something after — `return 1 + recurse(n-1)` is NOT tail-recursive because the `+1` must be performed after the recursive call returns.
- Using recursion where iteration is clearer — a loop over an array does not need recursion. Recursion earns its place when the problem is naturally recursive (trees, nested structures, divide-and-conquer).

**Debug tip:** When debugging recursive functions, add depth tracking: `function fn(n, depth = 0) { console.log(' '.repeat(depth) + n); ... fn(n-1, depth+1) }`. The indented output shows the call tree, revealing whether the recursion is exploring the right structure and what the base case produces.

## Challenge: memoised_power

Implement `power(base, exp)` first recursively, then add memoisation. The function returns `base` raised to the `exp` power. Use the fast exponentiation rule: `power(b, n) = power(b, n/2)² when n is even`, which is O(log n) without memoisation.

```hint
`power(b, 0)` is 1 and `power(b, 1)` is `b`: return those before anything else.
---
Even exponent: `const half = power(base, exp / 2)`, then `half * half`. Odd: `base * power(base, exp - 1)`.
---
Store the result with `powerMemo.set(key, result)` before you return it.
```

```challenge
const powerMemo = new Map()

function power(base, exp) {
  // Base cases: exp === 0 → 1, exp === 1 → base
  // Recursive case: if exp is even → power(base, exp/2) ** 2
  //                 if exp is odd  → base * power(base, exp - 1)
  // Use powerMemo to avoid recomputing the same (base, exp) pair.
  const key = `${base},${exp}`
  if (powerMemo.has(key)) return powerMemo.get(key)
  // TODO: implement the recursive cases
}
```

```test
assert power(2, 0)  === 1
assert power(2, 1)  === 2
assert power(2, 10) === 1024
assert power(3, 4)  === 81
assert power(5, 3)  === 125
assert power(2, 20) === 1048576
```

```solution
const powerMemo = new Map()

function power(base, exp) {
  const key = `${base},${exp}`
  if (powerMemo.has(key)) return powerMemo.get(key)
  let result
  if (exp === 0) result = 1
  else if (exp === 1) result = base
  else if (exp % 2 === 0) {
    const half = power(base, exp / 2)
    result = half * half
  } else result = base * power(base, exp - 1)
  powerMemo.set(key, result)
  return result
}
```


## Challenge: memoised_stairs

You climb a staircase taking 1 or 2 steps at a time. `ways(n)` counts the different orders: `ways(1)` is 1, `ways(2)` is 2, and from step n you arrived from n - 1 or n - 2, so `ways(n) = ways(n - 1) + ways(n - 2)`.

Write it with **memoisation** in the `memo` Map provided: store `ways(k)` in `memo` under `k` the first time you compute it, and return the stored value after that. The tests look inside `memo`, and ask for n up to 70, which naive recursion could never finish.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Base cases first: `n <= 2` returns `n` (and `ways(0)` is 1: there's one way to climb nothing).
---
Then `if (memo.has(n)) return memo.get(n)`.
---
Compute `ways(n - 1) + ways(n - 2)`, `memo.set(n, result)`, return it.
```

```challenge javascript
const memo = new Map()

function ways(n) {
  if (n <= 2) return n
  return ways(n - 1) + ways(n - 2)
}
```

```test
assert ways(1) === 1 && ways(2) === 2 && ways(3) === 3 && ways(5) === 8
assert ways(10) === 89 && memo.get(10) === 89
assert memo.size >= 7 && memo.has(7)
assert memo.size >= 7 && ways(70) === 308061521170129
assert memo.get(70) === 308061521170129 && ways(0) === 1
```

```solution
const memo = new Map()

function ways(n) {
  if (n === 0) return 1
  if (n <= 2) return n
  if (memo.has(n)) return memo.get(n)
  const result = ways(n - 1) + ways(n - 2)
  memo.set(n, result)
  return result
}
```

## Challenge: recursion_to_loop

`sumTo(n)` adds 1 + 2 + ... + n. The recursive version makes one stack frame per number, so `sumTo(100000)` overflows the stack, and JavaScript engines don't do tail-call optimisation for you.

The starting code has both functions in tail-recursive form. Rewrite `sumTo(n)` and `countDown(n)` as loops, with no recursion at all. `countDown(n)` returns an array from `n` down to 1 (`countDown(0)` is empty). Both must handle `n = 1000000`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A tail-recursive function `f(n, acc)` becomes a loop: its parameters become variables, and each "recursive call" is one pass that updates them.
---
`let total = 0; for (let i = 1; i <= n; i++) total += i`.
---
`countDown`: push `i` while `i` counts down from `n` to 1.
```

```challenge javascript
function sumTo(n, total = 0) {
  return n === 0 ? total : sumTo(n - 1, total + n)
}

function countDown(n, out = []) {
  if (n === 0) return out
  out.push(n)
  return countDown(n - 1, out)
}
```

```test
assert sumTo(0) === 0 && sumTo(4) === 10 && sumTo(100) === 5050
assert sumTo(1000000) === 500000500000
assert countDown(3).join() === '3,2,1' && countDown(0).length === 0
assert countDown(1000000).length === 1000000 && countDown(1000000)[999999] === 1
```

```solution
function sumTo(n) {
  let total = 0
  for (let i = 1; i <= n; i++) total += i
  return total
}

function countDown(n) {
  const out = []
  for (let i = n; i >= 1; i--) out.push(i)
  return out
}
```
