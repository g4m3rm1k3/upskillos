---
title: What does a program remember?
makes: Your own trace of a program, then three repaired ones
minutes: 25
need: Variables, if and loops.
---

A program is a list of instructions. But what it *does* depends on something you can't see on the page: what it remembers at that moment. All its variables with their values, together, are called its **state**.

Each line either changes the state or decides which line comes next. That's all there is. So if you can say what the state is after each line, you understand the program. If you can't, you have found exactly the line you don't understand.

```figure
name: Follow
caption: Before each step, type what the variable will be. Being wrong here is useful, because it shows you which line works differently from what you thought.
```

Doing this on paper, one line after another, is called **tracing**. It looks slow. It is much faster than changing things at random and hoping.

```ask
id: copy-not-link
question: After `x = 5`, `y = x` and `x = 6`, what is `y`?
answer: 5
hint: The second line gives y a value. Does the third line mention y?
why: `y = x` means "take the value that x has now, and call it y". It isn't a promise for the future. When x gets something new, y keeps its 5.
```

```drill
trace
```

## Which way does it go?

With `if`, `elif` and `else` the tests are asked **from the top, and the first one that is true wins**. The rest aren't even looked at.

```python
if score >= 70:
    grade = "C"
elif score >= 90:
    grade = "A"
```

```ask
id: first-true
question: What grade does a score of 95 get here?
right: C
wrong: A => 95 is at least 90, but that question is never asked. 95 is also at least 70, and that test comes first.
wrong: First C, and then A => Only one branch of an if and its elifs runs.
hint: Ask the tests in order, and stop at the first yes.
why: So the order is part of the meaning. The strictest test has to come first.
```

## Finding a mistake

A mistake in a program is called a **bug**. Finding one isn't luck. It goes like this:

1. **Choose a small input**, so small that you can work out the answer by hand.
2. **Say what you expect**, before you run it.
3. **Compare.** If it's different, look at the state on the way, with a `print` in the loop.
4. Find the **first** moment where the state isn't what it should be. The mistake is there, not where the wrong answer came out.
5. Change **one** thing, and try again.

Say `total_to(4)` should be 1 + 2 + 3 + 4 = 10, and it gives 6. You print `i` in each turn and see `0 1 2 3`. The 4 never comes, because `range(4)` stops before it. That mistake is so common that it has a name: **off by one**.

```ask
id: one-less
question: `for i in range(5)` runs the loop five times. What is `i` the last time?
answer: 4
hint: It begins at 0.
why: 0, 1, 2, 3, 4. The end isn't included.
```

When it works, write your small tests down, so that they run again after every change:

```python
assert total_to(4) == 10       # says nothing when it is true, and stops the program when it isn't
```

## Now in code

```task
repair
```

**What to keep:** the state is what the program remembers now. Follow it line by line, say what you expect before you look, and find the first place where it differs.
