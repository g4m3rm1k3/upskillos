---
series: dsa-python
level: 7
title: Recursion
lang: python
---

# Recursion

You're standing in a long queue at the cinema and want to know your place. You can't see the front. So you ask the person in front of you: "What's your place?" They don't know either, so they ask the person in front of *them*. Finally the question reaches the first person, who simply knows: "1." The answers come back: 2, 3, 4… and yours is the last answer plus one.

That is recursion: a function that solves its problem by asking **itself** the same question about something smaller.

## Two parts

```python
def place(people_in_front):
    if people_in_front == 0:          # the base case: the answer is known
        return 1
    return place(people_in_front - 1) + 1   # ask about something smaller

print(place(0))
print(place(4))
```

```output
1
5
```

Every recursive function needs both:

- a **base case**, that answers at once without another call
- a **recursive case**, that calls itself with something **closer to the base case**

Now make the calls visible:

```python
def place(people_in_front, depth=0):
    print("  " * depth + f"place({people_in_front})?")
    if people_in_front == 0:
        answer = 1
    else:
        answer = place(people_in_front - 1, depth + 1) + 1
    print("  " * depth + f"= {answer}")
    return answer

place(2)
```

```output
place(2)?
  place(1)?
    place(0)?
    = 1
  = 2
= 3
```

All the calls go down first. Then the answers come up. While `place(0)` works, `place(1)` and `place(2)` are waiting, each with its own variables on the call stack (level 3). So recursion that goes `n` deep uses O(n) memory, even without a list in sight.

**How to write one.** Don't follow all the calls in your head. Assume that the call for the smaller problem already returns the right answer, and ask only: *how do I get my answer from that one?* Then check that the base case is right.

```check
What happens with `place(-1)`?
- [ ] It returns 0 :: Nothing in the code returns 0. There is no case for negative numbers.
- [x] It calls itself with -2, -3, … until Python stops it with a RecursionError :: Right. Each call moves *away* from the base case. Python allows about 1,000 nested calls and then raises an error.
- [ ] It returns 1, because the base case catches it :: The base case only catches exactly 0.
- [ ] The program hangs forever :: A loop would. Recursion fills the call stack, so Python stops it.
```

## Challenge: factorial

The number of ways to arrange `n` books on a shelf is `n × (n − 1) × … × 1`, written `n!`. For 0 books there's one way, so `0! = 1`.

Write `factorial(n)` with recursion. For a negative number raise `ValueError("n can't be negative")`.

```challenge
def factorial(n):
    pass
```

```hint
Assume `factorial(n - 1)` gives the right number. What do you do with it to get `n!`?
---
Base case: `if n == 0: return 1`. Then `return n * factorial(n - 1)`.
---
Check for negative numbers first. Otherwise they never reach the base case.
```

```test
assert factorial(0) == 1
assert factorial(1) == 1 and factorial(5) == 120
assert factorial(20) == 2432902008176640000
assert error_from(factorial, -3) == "ValueError: n can't be negative"
assert "factorial" in factorial.__code__.co_names and "math" not in factorial.__code__.co_names
```

```solution
def factorial(n):
    if n < 0:
        raise ValueError("n can't be negative")
    if n == 0:
        return 1
    return n * factorial(n - 1)
```

## Data that contains itself

A loop would do for factorial. Recursion shines when the **data** is built from smaller pieces of the same kind. A folder contains files and folders. A comment has replies, and these have replies. How deep it goes, nobody knows in advance.

```python
folder = {
    "notes.txt": 3,
    "photos": {"cat.jpg": 40, "trip": {"sea.jpg": 55, "map.png": 12}},
    "empty": {},
}

def size(item):
    if isinstance(item, int):       # a file: its size is known
        return item
    total = 0
    for inside in item.values():    # a folder: ask each thing in it
        total += size(inside)
    return total

print(size(folder))
print(size(folder["photos"]["trip"]))
```

```output
110
67
```

The function has the same shape as the data: one case for a file, one for a folder. Follow that rule and most recursive functions write themselves. You'll use it for every tree in level 9.

## Halve instead of subtract

Recursion that goes from `n` to `n - 1` makes n calls. If you can go from `n` to `n / 2`, you need only log n of them. How do you work out 3¹⁰⁰ with few multiplications? If you had 3⁵⁰, one multiplication of that number with itself would finish the job.

## Challenge: fast power

Write `power(base, exponent)` for a whole exponent of 0 or more, without `**` and without `pow`. It has to use O(log n) multiplications. The test counts them.

- for an even exponent, `b⁸ = b⁴ × b⁴`
- for an odd one, `b⁹ = b × b⁴ × b⁴`

```challenge
def power(base, exponent):
    pass
```

```hint
Base case: anything to the power 0 is 1.
---
Get the half once, and keep it: `half = power(base, exponent // 2)`. If you call it twice, you do all the work twice and gain nothing.
---
Even: `return half * half`. Odd: `return base * half * half`.
```

```test
assert power(3, 0) == 1 and power(3, 1) == 3
assert power(2, 10) == 1024 and power(2, 13) == 8192
assert power(-2, 5) == -32 and power(0, 4) == 0
assert power(7, 100) == 7 ** 100
class Counted(int):
    times = 0
    def __mul__(self, other):
        Counted.times += 1
        return Counted(int(self) * int(other))
    __rmul__ = __mul__
assert power(Counted(3), 1000) == 3 ** 1000 and Counted.times <= 25
```

```solution
def power(base, exponent):
    if exponent == 0:
        return 1
    half = power(base, exponent // 2)
    if exponent % 2 == 0:
        return half * half
    return base * half * half
```

## When recursion does the same work again and again

In the Fibonacci numbers, each number is the sum of the two before it: 0, 1, 1, 2, 3, 5, 8, 13… The definition is recursive, so the code writes itself. But count the calls:

```python
calls = 0

def fib_slow(n):
    global calls
    calls += 1
    if n < 2:
        return n
    return fib_slow(n - 1) + fib_slow(n - 2)

for n in [10, 15, 20, 25]:
    calls = 0
    print(n, fib_slow(n), calls)
```

```output
10 55 177
15 610 1973
20 6765 21891
25 75025 242785
```

Five more, and eleven times the calls. At ten million calls a second, `fib_slow(100)` would take over three million years. The reason is waste. `fib(25)` asks for `fib(24)` and `fib(23)`, and `fib(24)` asks for `fib(23)` **again**, from the beginning.

There are only 26 *different* questions. Write each answer down the first time, and look it up afterwards. That's called *memoization*, from "memo", a note to yourself. Here it is for a different problem: in how many ways can a robot walk from the top left to the bottom right of a grid, if it only goes right or down?

```python
notes = {}

def ways(rows, columns):
    if rows == 1 or columns == 1:
        return 1                                  # only one straight way
    if (rows, columns) not in notes:
        notes[rows, columns] = ways(rows - 1, columns) + ways(rows, columns - 1)
    return notes[rows, columns]

print(ways(3, 3))
print(ways(18, 18))
print(len(notes), "different questions")
```

```output
6
2333606220
289 different questions
```

More than two billion ways, from 289 small sums. Solving a problem by solving each smaller version of it once is called *dynamic programming*. Level 19 comes back to it, and there is a whole course on it in this app.

## Challenge: fibonacci with memoization

Write `fib(n)` that returns Fibonacci number `n`, starting with `fib(0) = 0` and `fib(1) = 1`. Each answer may be worked out only once: the test counts the function calls.

Use a dict of your own, or put `@lru_cache(maxsize=None)` from `functools` above the function, which keeps the notes for you.

```challenge
def fib(n):
    pass
```

```hint
Keep a dict outside the function: `notes = {}`. It has to survive from one call to the next.
---
First the base case (`n < 2`). Then: is `n` in the notes? If not, work it out and write it down. Then return the note.
---
Check the notes *before* making the two recursive calls. Storing answers without ever looking them up saves nothing.
```

```test
import sys
calls = 0
def count(frame, event, arg):
    global calls
    if event == "call":
        calls += 1
assert (fib(0), fib(1)) == (0, 1)
assert [fib(n) for n in range(10)] == [0, 1, 1, 2, 3, 5, 8, 13, 21, 34]
sys.setprofile(count)
answer = fib(24)
sys.setprofile(None)
assert answer == 46368
assert calls < 80
```

```solution
notes = {}

def fib(n):
    if n < 2:
        return n
    if n not in notes:
        notes[n] = fib(n - 1) + fib(n - 2)
    return notes[n]
```

```check
Which of these gets much faster with memoization?
- [ ] `factorial(500)`, called once :: It asks for 499!, 498!… and each of them only once. There's nothing to look up.
- [ ] `size(folder)` from this lesson :: Each file and folder is visited once. No question is asked twice.
- [x] The number of ways to make 100 cents from coins, by trying each coin and asking for the rest :: Right. The question "how many ways for 40 cents?" comes up along thousands of different paths.
- [ ] A function that returns a random number :: A note would even be wrong here: the function is supposed to give a different answer each time.
```

## When the stack is too small

Python stops at about 1,000 nested calls. That's enough for anything that halves, and for most real trees. It isn't enough for a chain of 5,000 replies.

Any recursion can be rewritten with a loop and **your own stack**: a list of the things you still have to do. Where the recursive version calls itself, you push.

```python
folder = {"notes.txt": 3, "photos": {"cat.jpg": 40, "trip": {"sea.jpg": 55}}}

def size(folder):
    total = 0
    to_do = [folder]
    while to_do:
        item = to_do.pop()
        if isinstance(item, int):
            total += item
        else:
            to_do.extend(item.values())
    return total

print(size(folder))
```

```output
98
```

## Challenge: flatten

Write `flatten(nested)` that turns a list with lists inside lists into one flat list, in the same order: `[1, [2, [3, []]], 4]` becomes `[1, 2, 3, 4]`.

The last test has 5,000 levels, so plain recursion won't get through. Use your own stack.

```challenge
def flatten(nested):
    pass
```

```hint
Start with `to_do = [nested]`. Pop an item: if it is a list, push what's in it. If not, add it to the result.
---
A stack turns the order around. If you push 1, 2, 3, then 3 is popped first. How can you push them so that the first comes off first?
---
`to_do.extend(reversed(item))` keeps the order.
```

```test
assert flatten([1, [2, [3, []]], 4]) == [1, 2, 3, 4]
assert flatten([]) == [] and flatten([[], [[]]]) == []
assert flatten([["ab", [None]], 0]) == ["ab", None, 0]
given = [1, [2, 3]]
assert flatten(given) == [1, 2, 3] and given == [1, [2, 3]]
deep = [7]
for _ in range(5000):
    deep = [deep, 1]
assert flatten(deep) == [7] + [1] * 5000
```

```solution
def flatten(nested):
    result = []
    to_do = [nested]
    while to_do:
        item = to_do.pop()
        if isinstance(item, list):
            to_do.extend(reversed(item))
        else:
            result.append(item)
    return result
```

**Common mistakes**

- Forgetting `return` in front of the recursive call. The answer is worked out and then lost, and you get `None`.
- A step that doesn't move towards the base case.
- Using a list or dict as a default value: `def f(n, notes={})`. That one dict is shared by all calls for as long as the program runs. It sometimes helps by accident, and it's a surprise when it doesn't.

**Debug tip:** add a `depth` parameter and print with `"  " * depth`, as in the second example. The shape of the output shows right away if the calls go too deep, or if the same question comes up twice.
