---
series: debugging-fundamentals
level: 0
title: What Debugging Actually Is
lang: javascript
---

# What Debugging Actually Is

Debugging is not the activity of staring at code until you find the mistake. It is a scientific process: form a hypothesis about what is wrong, design an observation that would confirm or refute it, observe, update your hypothesis. The programmer who finds bugs fastest is not the one with the most experience — it is the one who applies this process most rigorously.

The name "bug" was popularised by Grace Hopper in 1947 when a moth was found lodged in a relay of the Harvard Mark II computer. But the practice of systematic fault-finding is as old as engineering itself: identify the symptom, isolate the system, narrow the cause, verify the fix.

By the end of this lesson you will understand what a bug is precisely, why the scientific method is the correct debugging framework, the difference between symptoms and causes, and the five-step debugging process that applies to every bug you will ever encounter.

## What a bug is

A bug is a discrepancy between what the program does and what the program should do. This is a precise definition with three implications:

```text
IMPLICATION 1: A bug requires a specification.
  "Wrong" means "does not match the expected behaviour."
  Expected behaviour must be defined — in tests, in documentation, in a requirement.
  Code without a specification cannot have bugs — only unexpected behaviour.

IMPLICATION 2: A bug is not "the error message."
  The error message is a SYMPTOM: an observable consequence of the bug.
  The bug is the CAUSE: the incorrect code or logic that produced the symptom.
  Fixing the symptom without the cause is not debugging — it is papering over.

IMPLICATION 3: Bugs have exactly one root cause.
  A symptom may appear to have multiple causes.
  Tracing backwards from the symptom always leads to one root: the incorrect assumption,
  the wrong algorithm, the misread requirement, the missing edge case.
  Finding the root cause is the goal of debugging.
```

## The symptom/cause distinction

This is the most important concept in debugging. The inability to distinguish between symptoms and causes is why bugs take hours to fix when they should take minutes.

```text
Example: a user reports "the login button doesn't work."

SYMPTOM:            The login button does nothing when clicked.
DEEPER SYMPTOM:     The click handler throws an error.
DEEPER SYMPTOM:     The error is "Cannot read property 'email' of undefined."
DEEPER SYMPTOM:     The `user` variable is undefined when the form submits.
ROOT CAUSE:         The API response for login returns { data: { user: {...} } }
                    but the code reads response.user instead of response.data.user.

The original symptom ("button doesn't work") is five levels removed from the cause.
Debugging is the process of moving from symptoms to the cause.

Every "fix" that addresses a symptom rather than the cause will:
  a) Not actually fix the bug (the root cause remains).
  b) Create a new symptom (a workaround that breaks something else).
  c) Mask the root cause, making it harder to find later.
```

**CS lens:** The symptom/cause relationship is a causal chain. Each effect has a cause, and that cause is itself an effect of a deeper cause. **Root cause analysis (RCA)** is the discipline of tracing this chain to its terminus — the point where a false assumption, a design error, or an incorrect implementation introduced the original discrepancy. The "Five Whys" technique (ask "why?" five times) is a structured way to trace from symptom to root cause.

```check
A page shows "Total: NaN". Which of these is the **cause**, not the symptom?
- [ ] "Total: NaN" appears on the page :: That is what the user sees: the symptom.
- [x] A price field arrives as `undefined` because the API renamed it, and `undefined * 2` is NaN :: The cause is the first wrong thing in the chain; fixing it makes the symptom disappear.
- [ ] The total is calculated wrongly :: Still a description of the symptom, one step back.
```

```check
Why is "wrap the display in `isNaN(x) ? 0 : x`" a bad fix for that bug?
- [x] It hides the symptom; the wrong data is still there and will break something else :: A fix belongs where the cause is, not where the symptom shows.
- [ ] `isNaN` is slow :: Speed isn't the problem; correctness is.
- [ ] It isn't bad: the page works now :: The page now shows a wrong total of 0 instead of NaN.
```

## The five-step debugging process

This is the scientific method applied to software. It works for every bug, in every language, in every system.

```text
STEP 1: REPRODUCE
  Make the bug happen reliably, in a controlled environment, with specific inputs.
  A bug you cannot reproduce cannot be debugged — you have no way to verify a fix.
  
  Goal: produce a MINIMAL REPRODUCIBLE EXAMPLE (MRE) — the smallest piece of code
  that exhibits the bug with no irrelevant complexity.

STEP 2: LOCATE
  Narrow down WHERE in the code the bug manifests.
  Binary search the code: add a checkpoint in the middle of the execution path.
  If the bug manifests before the checkpoint → it is in the first half.
  If not → it is in the second half.
  Repeat until the bug is in a single function.

STEP 3: HYPOTHESISE
  Form a precise hypothesis about the cause.
  NOT: "maybe something is wrong with the data."
  YES: "I believe `user.email` is undefined at line 47 because the API response
        wraps the user object in a `data` key that the code does not unwrap."
  
  A hypothesis is specific enough to be refuted.

STEP 4: VERIFY
  Design the smallest observation that would confirm or refute the hypothesis.
  Add a log, set a breakpoint, write a unit test for the suspected function.
  Run it. What actually happened?

  If confirmed: you have found the cause. Fix it.
  If refuted: update your hypothesis. The observation gave you new information.
  Return to Step 3 with the new information.

STEP 5: FIX AND CONFIRM
  Fix the root cause (not the symptom).
  Verify the fix: the original reproduction case no longer exhibits the bug.
  Write a test that would catch this bug if it regressed.
```

```text
The most common debugging failure modes:

  SHOTGUN DEBUGGING:  Making random changes and hoping one fixes the bug.
    Problem: you have no hypothesis. You do not know why it works when it does.
    The bug will return. A different bug is introduced by the random changes.

  SYMPTOM FIXING:     Changing the code to avoid the error rather than understand it.
    Problem: the root cause remains. The bug resurfaces elsewhere or differently.
    
  HYPOTHESIS JUMPING: Fixing based on the first plausible hypothesis without verifying.
    Problem: you may fix a non-bug, then be confused when the bug remains.
    All hypotheses require verification before fixing.

  RUBBER DUCK SKIPPING: Not explaining the problem before diving into the code.
    The act of explaining forces you to articulate your mental model.
    Articulating the model surfaces the wrong assumption — often before any code is touched.
```

**SE lens:** The discipline of writing a test before fixing a bug is called "test-first debugging." The test documents the exact bug (this input produces this wrong output), proves the bug exists (the test fails), verifies the fix (the test passes), and prevents regression (the test stays in the suite). This is not optional polish — it is what converts a one-time fix into a permanent guarantee. Every unfixed bug is a missing test.

**Common mistakes:**
- Debugging the code you wish existed rather than the code that does — read the actual code, not your mental model of it. The bug is in the actual code.
- Fixing things that "should" work rather than observing what actually happens — should is irrelevant. Only what the program does matters.
- Stopping when the error disappears rather than when the root cause is understood — if you do not understand why the fix works, the bug is not fixed. You got lucky, and luck does not prevent regression.

**Debug tip:** Before writing a single line of debugging code, write down in plain English: "I believe the bug is X, because Y." If you cannot complete this sentence, you do not have a hypothesis yet. Return to Step 1 and 2 until you can.

## Challenge: identify_root_cause

Bug report: "the total always shows $0.00 at checkout". The cart's items come from the API in this shape: `{ unit_price: 19.99, quantity: 2, name: 'Hat' }`.

Reproduce it before you believe it: run the starting code on such a cart and the total is `"NaN"`, not `"0.00"`. Reports say what someone remembers; running the code shows what happens. Trace from there: `item.unitPrice` is `undefined` for these items, and `undefined * undefined` is `NaN`. Fix the **cause** in `checkout(cart)` so it returns `{ totalPrice }`, the total as a string with two decimals.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Log `cart.items[0]` and compare its property names with the ones `checkout` reads.
---
`unitPrice` and `qty` don't exist on these items; the API calls them `unit_price` and `quantity`.
---
`sum + item.unit_price * item.quantity`, starting the reduce at 0.
```

```challenge javascript
function checkout(cart) {
  const total = cart.items.reduce((sum, item) => {
    return sum + item.unitPrice * item.qty
  }, 0)
  return { totalPrice: total.toFixed(2) }
}
```

```test
assert checkout({ items: [{ unit_price: 19.99, quantity: 2, name: 'Hat' }, { unit_price: 9.99, quantity: 1, name: 'Socks' }] }).totalPrice === '49.97'
assert checkout({ items: [] }).totalPrice === '0.00'
assert checkout({ items: [{ unit_price: 5, quantity: 3, name: 'Pen' }] }).totalPrice === '15.00'
assert checkout({ items: [{ unit_price: 0.1, quantity: 3, name: 'Clip' }] }).totalPrice === '0.30'
```

```solution
function checkout(cart) {
  const total = cart.items.reduce((sum, item) => {
    return sum + item.unit_price * item.quantity
  }, 0)
  return { totalPrice: total.toFixed(2) }
}
```

## Challenge: symptom_far_from_cause

Bug report: "a product's average rating shows NaN". The symptom is in `averageRating`, but the cause is in the data: some reviews have no rating yet (`rating` is missing or `null`), and a new product has no reviews at all.

Fix `averageRating(reviews)` so it averages only the reviews whose `rating` is a number, rounds to one decimal (`Math.round(x * 10) / 10`), and returns `null` when there is nothing to average, so the page can show "No ratings yet" instead of a made-up 0.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Try `averageRating([{ rating: 4 }, {}])`: `4 + undefined` is NaN, and NaN spreads through every later sum.
---
Filter first: `reviews.filter((r) => typeof r.rating === 'number')`.
---
If the filtered list is empty, return `null` before dividing (dividing by 0 gives NaN too).
```

```challenge javascript
function averageRating(reviews) {
  const total = reviews.reduce((sum, r) => sum + r.rating, 0)
  return Math.round((total / reviews.length) * 10) / 10
}
```

```test
assert averageRating([{ rating: 4 }, { rating: 5 }]) === 4.5
assert averageRating([{ rating: 4 }, {}, { rating: null }, { rating: 3 }]) === 3.5
assert averageRating([]) === null && averageRating([{ rating: null }]) === null
assert averageRating([{ rating: 5 }, { rating: 4 }, { rating: 4 }]) === 4.3
assert averageRating([{ rating: 0 }, { rating: 2 }]) === 1
```

```solution
function averageRating(reviews) {
  const rated = reviews.filter((r) => typeof r.rating === 'number')
  if (rated.length === 0) return null
  const total = rated.reduce((sum, r) => sum + r.rating, 0)
  return Math.round((total / rated.length) * 10) / 10
}
```
