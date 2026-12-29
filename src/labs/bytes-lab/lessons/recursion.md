---
title: How can a function call itself?
makes: A program that adds up folders inside folders, however deep
minutes: 25
need: Writing functions. A dictionary finds a value by its name.
---

How big is a folder? Add up its files. But a folder can hold other folders, and those hold others. You don't know how deep it goes, so you can't write a loop inside a loop inside a loop, because you don't know how many loops to write.

Look at the question again. *How big is this folder?* Its files, plus each folder inside. And how big is a folder inside? **That is the same question, about something smaller.**

So the function may simply use itself:

```python
def size(folder):
    total = 0
    for name, value in folder.items():
        if isinstance(value, dict):         # is it a folder?
            total = total + size(value)     # the same question, about a smaller one
        else:
            total = total + value
    return total
```

That is called **recursion**. It feels like cheating: how can you use a function that isn't finished? You can, because when it runs, it is finished. And each call works on something smaller.

```figure
name: Waiting
caption: Step through it. Each call has a total of its own, and it waits while the call below it works.
```

```ask
id: own-total
question: While size(trip) adds up its files, what happens to the total of size(photos)?
right: Nothing. It waits at 300, because each call has its own variables
wrong: It starts again from 0, because the function sets total to 0 => That is a new call with a new total. The other one isn't touched.
wrong: Both use the same total => Then photos would find a changed value when it goes on.
hint: How many boxes with "total so far" do you see?
why: Every call gets fresh variables, and the computer puts the waiting ones on a pile. When the call on top is finished it goes away, and the one under it goes on where it stopped.
```

## It has to stop

There must be a case that the function answers **without** calling itself. It is called the **base case**. For folders it is a folder that has only files: the loop never meets another folder, so no new call is made.

And every call must come **closer** to that case. Otherwise the calls pile up until the memory for them is full. Python gives up after about a thousand waiting calls, with the message `RecursionError`.

```ask
id: never-stops
question: `def countdown(n):` prints n and calls `countdown(n - 1)`. The function has no other lines. What happens for countdown(3)?
right: It prints 3, 2, 1, 0, −1, −2 … until Python gives up
wrong: It stops at 0, because there is nothing left to count => Nobody told it that 0 is the end. −1 is as good a number as any.
wrong: It prints 3 and stops => The last line calls it again each time.
hint: Which line would make it stop?
why: The base case is missing: `if n == 0: return`. When you write such a function, write that line first.
```

## Working out what it gives

Don't try to follow every call in your head. Begin at the base case and go **up**. Take `f(0) = 5` and `f(n) = f(n - 1) + 2`. Then f(1) is 7, f(2) is 9, f(3) is 11.

```ask
id: factorial-five
question: `f(1)` is 1, and `f(n)` is `n * f(n - 1)`. What is `f(5)`?
answer: 120
hint: f(2) = 2 × 1, f(3) = 3 × 2, and on.
why: 1, 2, 6, 24, 120. It is 5 × 4 × 3 × 2 × 1, called the factorial of 5.
```

```drill
selfcall
```

## Now in code

```task
folders
```

You'll need this again: merge sort calls itself, and so does the program that turns a tree of letters into short codes for compression.

**What to keep:** if a problem contains a smaller problem of the same kind, a function may call itself. It needs a case where it stops, and each call must come closer to it. Every call has its own variables.
