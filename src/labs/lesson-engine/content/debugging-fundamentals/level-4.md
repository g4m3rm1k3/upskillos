---
series: debugging-fundamentals
level: 4
title: Isolating Bugs — Divide and Conquer
lang: javascript
---

# Isolating Bugs — Divide and Conquer

The hardest part of debugging is not fixing the bug — it is finding where it is. A codebase with 10,000 lines has 10,000 candidate locations. Exhaustive search is not a strategy; it is a time sink. The strategy that finds bugs efficiently in any codebase of any size is **binary search on the execution path**: repeatedly halve the search space until the bug is pinned to a single location.

This lesson is about the systematic techniques for isolating bugs — narrowing from "something is wrong somewhere" to "this specific line, called with these specific values, produces this incorrect result." By the end of it you will be able to use binary search, delta debugging, and minimal reproducible examples to isolate any bug, regardless of its complexity.

## Binary search on code: halving the search space

Binary search on a sorted array finds the target in O(log n) steps by eliminating half the candidates at each step. The same strategy applied to code eliminates half the candidate bug locations at each step.

```text
SETUP:
  You have a bug. The symptom appears at the END of a chain of function calls.
  You do not know WHERE in the chain the bug originates.

STRATEGY:
  1. Identify the execution path from program entry to the symptom.
     Example: main() → loadData() → parseItems() → validateItem() → formatOutput()
  
  2. Place an observation HALFWAY through the path.
     Check: is the data correct at the halfway point?
  
  3. CORRECT at halfway: bug is in the second half. Discard the first half.
     WRONG at halfway: bug is in the first half. Discard the second half.
  
  4. Repeat on the remaining half.
  
  Five-step path → 3 observations to find which step is wrong.
  Twenty-step path → 5 observations.
  100-step path → 7 observations.

This is O(log n) — the most efficient possible search strategy.
```

```javascript
// Applying binary search to a pipeline of transforms:

function processData(rawInput) {
  const step1 = parseInput(rawInput)       // step 1
  const step2 = normaliseFields(step1)     // step 2
  const step3 = filterInvalid(step2)       // step 3
  const step4 = enrichWithMetadata(step3)  // step 4
  return formatOutput(step4)               // step 5 — symptom appears here (wrong output)
}
```

**What this shows:**

```text
Binary search: check at the midpoint (step3 — output of filterInvalid):

  console.log('After step3:', JSON.stringify(step3))
  → If step3 looks CORRECT: bug is in step4 or step5.
    → Check step4. If correct: bug is in step5.
  → If step3 looks WRONG: bug is in step1, step2, or step3.
    → Check step2. If correct: bug is in step3.

Worst case: 3 observations for a 5-step pipeline.
Compare to "check every step": 5 observations.
For a 100-step pipeline: 7 observations vs 100.
```

## Delta debugging: finding the smallest failing input

Sometimes you know the bug exists but cannot tell what input triggers it. The input is complex — a large JSON payload, a long string, a deeply nested structure. **Delta debugging** systematically shrinks the input until the smallest possible input that still triggers the bug is found.

```text
ALGORITHM (binary search on inputs):

  1. Start with the full failing input.
  2. Remove HALF of the input.
  3. Does the bug still occur?
     YES → the bug is in the remaining half. Discard the removed half.
     NO  → the removed half contains something needed to trigger the bug. Restore and try differently.
  4. Repeat until the input cannot be reduced further without losing the bug.

RESULT: a Minimal Reproducible Example (MRE) — the smallest input that triggers the bug.

Example: an array of 1000 items causes a crash in sort().
  Try [items 0–499]:    crash? NO
  Try [items 500–999]:  crash? YES → bug is in second half
  Try [items 500–749]:  crash? NO
  Try [items 750–999]:  crash? YES → bug is in last quarter
  ...continue...
  Result: items[847] has a null property that the sort comparator does not handle.
  MRE: [items[846], items[847]] — the minimum input that reproduces the crash.
```

**CS lens:** Delta debugging is a formalisation of the scientific principle of **controlled variables**: to understand which variable causes an effect, hold all others constant and vary one. In delta debugging, the "variable" is which portion of the input is present. By systematically varying which half is present and observing whether the bug occurs, you identify exactly which part of the input is necessary to trigger it. This technique is used in compiler testing (finding the smallest program that triggers a compiler bug), browser testing (smallest HTML that triggers a rendering bug), and security research (smallest payload that triggers a vulnerability).

```check
A bug appeared somewhere in the last 64 commits. Testing each commit by hand takes a minute. About how many tests does a binary search need?
- [ ] 32 :: That's half; binary search halves the range each time.
- [x] 6 :: 64 → 32 → 16 → 8 → 4 → 2 → 1: six halvings.
- [ ] 64 :: That's checking every commit, a linear search.
```

```check
A 2,000-line input crashes the parser. Why shrink it before reporting the bug?
- [x] The smallest input that still crashes points straight at the cause and makes a clean test :: Every removed line is one less suspect.
- [ ] Bug trackers have size limits :: The real reason is diagnosis, not upload size.
- [ ] Smaller inputs crash faster :: Speed isn't the point; clarity is.
```

## Minimal Reproducible Examples (MRE)

A Minimal Reproducible Example is the smallest possible, self-contained piece of code that demonstrates a bug. Creating an MRE is not optional overhead — it is the act that most reliably leads to finding the root cause.

```text
REQUIREMENTS for an MRE:
  MINIMAL:        No line that can be removed while the bug still reproduces.
  REPRODUCIBLE:   Runs the same way every time. No timing dependencies, no random data.
  SELF-CONTAINED: Needs no external database, no running server, no external files.

HOW TO CREATE AN MRE:
  1. Start with the full failing test case or usage.
  2. Remove dependencies one at a time (replace with stubs or hardcoded values).
  3. After each removal: verify the bug still occurs.
  4. Remove unused code (functions, imports, variables not in the path to the bug).
  5. Continue until nothing more can be removed.

WHY MRE WORKS:
  In the process of creating an MRE, you are forced to understand exactly what the
  code does with the minimum input. This understanding usually reveals the bug.
  "I was going to file a bug report and then I found the bug while making the MRE"
  is one of the most common outcomes of this technique.
```

```javascript
// Full application code where the bug appears:
// app.js → routes.js → controllers/order.js → services/order.js → utils/price.js

// MRE — extracted to a single self-contained file:
function calculateTax(priceUsd, stateCode) {
  const TAX_RATES = { CA: 0.0725, NY: 0.08, TX: 0.0625 }
  return priceUsd * TAX_RATES[stateCode]
}

console.log(calculateTax(100, 'FL'))   // → NaN (FL not in TAX_RATES, and 100 * undefined is NaN)
// Bug: a missing state gives NaN, not 0. The MRE makes it obvious.
```

**What this shows:**

```text
The MRE reveals what 500 lines of application code obscured:
  TAX_RATES has no entry for 'FL'. Multiplying by undefined gives NaN.
  The fix is obvious: return TAX_RATES[stateCode] ?? 0 (default to 0 if missing).

A bug that takes hours to find in 500 lines takes 30 seconds to understand in 5 lines.
The MRE IS the understanding.
```

**SE lens:** In collaborative environments, the MRE is the currency of bug reports. A bug report with an MRE can be reproduced and fixed by anyone on the team in minutes. A bug report without one ("sometimes the price is wrong on checkout") cannot be fixed without first spending hours reproducing it. When filing a bug report — to a team member, to an open source project, to a framework's issue tracker — the MRE transforms it from a report into a fixable issue. Teams that require MREs in bug reports ship faster than teams that do not.

**Common mistakes:**
- Checking in chronological order (first step 1, then step 2, ...) instead of binary search — this is O(n) instead of O(log n). For a 20-step pipeline, that is 20 checks vs 5. Develop the instinct to check the middle first.
- Stopping the MRE process too early — "I think the bug is in validateItem, so I'll stop here." An MRE that still contains 100 lines is not minimal. Continue until you cannot remove anything more.
- Changing the input while debugging — if you cannot control the input exactly, you cannot reproduce the bug reliably. Fix the input first, then debug.

**Debug tip:** When a bug only happens with production data, extract a sample of that data and use it as the starting point for delta debugging. The goal is to reduce the production dataset to a 3–10 item fixture that reliably triggers the bug. That fixture becomes the MRE. Once you have it, the bug is usually obvious.

## Challenge: binary_search_debug

`git bisect` as a function. `commits` is a list, oldest first. The first commit is known good and the last is known bad; somewhere in between, one commit broke things, and every commit after it is bad too.

Write `firstBadCommit(commits, isGood)`, returning the **index** of the first bad commit. `isGood(commit)` is slow (it builds and tests the commit), so you may call it at most `Math.ceil(Math.log2(commits.length)) + 1` times: checking every commit in turn fails.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep the invariant: `good` is an index known good (start 0), `bad` an index known bad (start `commits.length - 1`).
---
While `bad - good > 1`, test the middle: good → move `good` there, bad → move `bad` there.
---
When they are neighbours, `bad` is the first bad commit.
```

```challenge javascript
function firstBadCommit(commits, isGood) {
  for (let i = 0; i < commits.length; i++) {
    if (!isGood(commits[i])) return i
  }
  return -1
}
```

```test
let calls = 0; const tester = (firstBad) => (c) => { calls++; return c < firstBad }
const range = (n) => Array.from({ length: n }, (_, i) => i)
assert firstBadCommit(range(64), tester(37)) === 37 && calls <= 7
calls = 0; const early = firstBadCommit(range(1000), tester(1))
assert early === 1 && calls <= 11
calls = 0; const late = firstBadCommit(range(1000), tester(999))
assert late === 999 && calls <= 11
assert firstBadCommit(range(2), tester(1)) === 1 && firstBadCommit(range(5), tester(3)) === 3
```

```solution
function firstBadCommit(commits, isGood) {
  let good = 0
  let bad = commits.length - 1
  while (bad - good > 1) {
    const mid = Math.floor((good + bad) / 2)
    if (isGood(commits[mid])) good = mid
    else bad = mid
  }
  return bad
}
```

## Challenge: shrink_the_input

**Delta debugging**, simplified: given an input that makes a function fail, remove pieces while it keeps failing, until no single piece can be removed.

Write `shrink(items, fails)`: `items` is an array for which `fails(items)` is `true`. Repeatedly try removing one element; whenever the smaller array still fails, keep it and start again. Return the result: an array where removing any one element makes `fails` return `false`. Keep the elements in their original order.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Loop: for each index `i`, build `candidate` without element `i` (`items.filter((_, j) => j !== i)`).
---
If `fails(candidate)`, set `items = candidate` and restart the scan from the beginning.
---
Stop when a full scan removes nothing.
```

```challenge javascript
function shrink(items, fails) {
  return items
}
```

```test
assert shrink([1, 2, 3, 4, 5, 6, 7, 8], (a) => a.includes(3) && a.includes(7)).join() === '3,7'
assert shrink(['a', 'b', 'c'], (a) => a.length > 0).length === 1
assert shrink([5, 1, 9, 2], (a) => a.reduce((s, x) => s + x, 0) > 10).join() === '9,2'
assert shrink([4], (a) => a.length > 0).join() === '4' && shrink([2, 8, 2], (a) => a.filter((x) => x === 2).length >= 2).join() === '2,2'
```

```solution
function shrink(items, fails) {
  let current = items
  let removed = true
  while (removed) {
    removed = false
    for (let i = 0; i < current.length; i++) {
      const candidate = current.filter((_, j) => j !== i)
      if (fails(candidate)) {
        current = candidate
        removed = true
        break
      }
    }
  }
  return current
}
```
