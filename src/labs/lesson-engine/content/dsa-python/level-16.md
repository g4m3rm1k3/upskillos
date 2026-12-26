---
series: dsa-python
level: 16
title: Backtracking
lang: python
---

# Backtracking

How do you solve a sudoku? You write a 4 in an empty cell, in pencil. You go on. Some cells later you're stuck: nothing fits. So the 4 was wrong. You rub out everything back to it, and try a 5.

That's *backtracking*: **choose, go on, undo.** With it, a computer can search through all the possibilities of a puzzle, a timetable or a seating plan, and never look at the same one twice.

## A tree of decisions

What are all the possible selections from three toppings? For each topping there's one decision: take it or leave it. Three decisions with two options each make 2 × 2 × 2 = 8 selections.

```python
def selections(items):
    chosen = []

    def decide(i):
        if i == len(items):              # every decision has been made
            print(chosen)
            return
        chosen.append(items[i])          # choose
        decide(i + 1)                    # go on
        chosen.pop()                     # undo
        decide(i + 1)                    # the other option: leave it

    decide(0)

selections(["ham", "corn", "egg"])
```

```output
['ham', 'corn', 'egg']
['ham', 'corn']
['ham', 'egg']
['ham']
['corn', 'egg']
['corn']
['egg']
[]
```

There's only **one** list, `chosen`, for the entire search. It always shows the way from the root of the decision tree to the current place. `append` goes a step down, and `pop` goes back up. Every step down needs its step back up.

Here's the most common bug of this level. If you want to *collect* the selections instead of printing them, you must store a **copy**: `found.append(chosen[:])`. Without `[:]`, you store the same list eight times, and at the end it's empty.

```check
What does the search print if you forget the line `chosen.pop()`?
- [ ] The same, in another order :: Nothing is ever taken out again, so later selections contain things that don't belong to them.
- [x] Lists that keep getting longer: the first is right, then items show up twice :: Right. The first line is still correct, because nothing had to be undone before it. After that, every "leave it" branch still contains the item.
- [ ] An error :: Python has nothing to complain about. That's what makes the bug annoying.
- [ ] Only the full selection :: The search still goes through all 8 places. It just prints the wrong lists there.
```

## Challenge: all orders

Three acts, and every order in which they can appear. Write `all_orders(items)` that returns a list of all the orders, each as a list. All the items are different. Order the results as they come up when you always try the items from left to right: for `["a", "b", "c"]`, first `["a", "b", "c"]`, then `["a", "c", "b"]`, and so on. Don't use `itertools`.

```challenge
def all_orders(items):
    found = []
    return found
```

```hint
What is the decision at each step? Not "take it or leave it", but "which one comes next?"
---
Inner function `extend(order)`: if `order` is as long as `items`, store a copy. Otherwise, for each item that isn't in `order` yet: append, call, pop.
---
Checking `item not in order` walks through a list. That's fine for short ones. A list of True/False flags, one per position, is quicker.
```

```test
assert all_orders(["a", "b", "c"]) == [["a", "b", "c"], ["a", "c", "b"], ["b", "a", "c"], ["b", "c", "a"], ["c", "a", "b"], ["c", "b", "a"]]
assert all_orders([1]) == [[1]] and all_orders([]) == [[]]
six = all_orders([1, 2, 3, 4, 5, 6])
assert len(six) == 720 and len({tuple(order) for order in six}) == 720
assert six == sorted(six) and all(sorted(order) == [1, 2, 3, 4, 5, 6] for order in six)
assert "permutations" not in all_orders.__code__.co_names
```

```solution
def all_orders(items):
    found = []
    order = []
    used = [False] * len(items)

    def extend():
        if len(order) == len(items):
            found.append(order[:])
            return
        for i, item in enumerate(items):
            if not used[i]:
                used[i] = True
                order.append(item)
                extend()
                order.pop()
                used[i] = False

    extend()
    return found
```

## The numbers explode

| n | selections: 2ⁿ | orders: n! |
|---|---|---|
| 5 | 32 | 120 |
| 10 | 1,024 | 3,628,800 |
| 20 | 1,048,576 | 2,432,902,008,176,640,000 |

No computer goes through all the orders of 20 things. Backtracking becomes useful through **pruning**: notice as early as possible that a branch is hopeless, and don't enter it. Every branch you cut off high up takes all of its sub-branches with it.

Here we look for coins that add up to exactly 30. Watch what one line does:

```python
def search(coins, target, prune):
    visited = 0
    found = []
    chosen = []

    def go(start, rest):
        nonlocal visited
        visited += 1
        if rest == 0:
            found.append(chosen[:])
            return
        for i in range(start, len(coins)):
            if prune and coins[i] > rest:
                break                    # sorted: all the later ones are too big as well
            chosen.append(coins[i])
            go(i + 1, rest - coins[i])
            chosen.pop()

    go(0, target)
    return found, visited

coins = [1, 2, 5, 8, 9, 13, 14, 17, 20, 23, 26, 28]
for prune in (False, True):
    found, visited = search(coins, 30, prune)
    print(f"{len(found)} answers, {visited} places visited")
print(found[0])
```

```output
11 answers, 3830 places visited
11 answers, 129 places visited
[1, 2, 5, 8, 14]
```

The same answers, and a small part of the work. Two things made it possible: the coins are **sorted**, so one that's too big ends the whole loop. And `start` makes sure that only later coins are added, so that `2 + 28` and `28 + 2` don't both come up.

## Challenge: exact change

Now each kind of coin may be used **as often as you like**. Write `ways_to_pay(coins, amount)` that returns all the ways to pay the amount exactly, each as a list of coins from small to large. The coins are different positive numbers, in any order.

`ways_to_pay([2, 3, 5], 8)` is `[[2, 2, 2, 2], [2, 3, 3], [3, 5]]`. Return them in this order: at each step, try the smaller coins first.

```challenge
def ways_to_pay(coins, amount):
    found = []
    return found
```

```hint
Take the search from the lesson, and sort the coins first. What changes if a coin may be used again?
---
In the lesson, the call after coin `i` starts from `i + 1`. Here it may start from `i`.
---
Keep the pruning: without `if coin > rest: break`, the rest goes below zero and the search never stops.
```

```test
assert ways_to_pay([2, 3, 5], 8) == [[2, 2, 2, 2], [2, 3, 3], [3, 5]]
assert ways_to_pay([5, 2, 3], 8) == [[2, 2, 2, 2], [2, 3, 3], [3, 5]]
assert ways_to_pay([5, 10], 3) == [] and ways_to_pay([7], 0) == [[]]
assert len(ways_to_pay([1, 5, 10, 25], 50)) == 49
assert ways_to_pay([4], 12) == [[4, 4, 4]]
```

```solution
def ways_to_pay(coins, amount):
    coins = sorted(coins)
    found = []
    chosen = []

    def go(start, rest):
        if rest == 0:
            found.append(chosen[:])
            return
        for i in range(start, len(coins)):
            if coins[i] > rest:
                break
            chosen.append(coins[i])
            go(i, rest - coins[i])
            chosen.pop()

    go(0, amount)
    return found
```

If you only need the *number* of ways, or the *smallest* number of coins, then you don't have to list them all. That's a job for dynamic programming (level 19), and it is far quicker.

## One answer is enough

Sometimes you don't want all the solutions, just one. Then the search has to stop as soon as it finds one, through all the levels of recursion. The usual pattern: return `True` for "found, leave everything as it is", and `False` for "dead end, please undo".

```text
def solve():
    if everything is filled in: return True
    for each option at the next place:
        if it is allowed:
            choose it
            if solve(): return True        # pass on the success
            undo it
    return False                           # nothing worked here
```

```check
Why does the undo come only after the inner `solve()` has returned `False`?
- [ ] To save time :: It would cost no more to undo it every time. The reason is a different one.
- [x] Because after a success the choices must stay: they are the solution :: Right. If you undid them on the way back, the board would be empty again at the end, and all you'd have is the word "True".
- [ ] Because `return True` deletes the choices :: Nothing deletes them. That's exactly why they're still there at the end.
- [ ] It could just as well come before the inner call :: Then the inner search would work on a board without the choice it is supposed to build on.
```

## Challenge: small sudoku

A small sudoku has 4 × 4 cells with the numbers 1 to 4. Each number appears once in each row, in each column, and in each of the four 2 × 2 boxes. Empty cells are 0.

Write `solve(board)` for a list of 4 lists. It fills in the board itself and returns `True`. If there's no solution, it returns `False`, and the board is as it was before.

```challenge
def solve(board):
    return False
```

```hint
Look for the first empty cell. If there isn't one, you're done: `return True`.
---
Write a helper `allowed(row, column, number)` that looks at the row, the column and the box. The box begins at `row // 2 * 2` and `column // 2 * 2`.
---
For each number from 1 to 4: if it's allowed, write it in. `if solve(board): return True`. Otherwise, put the 0 back. After the loop, `return False`.
```

```test
board = [[1, 0, 0, 0], [0, 0, 3, 0], [0, 4, 0, 0], [0, 0, 0, 2]]
assert solve(board) == True
assert board == [[1, 3, 2, 4], [4, 2, 3, 1], [2, 4, 1, 3], [3, 1, 4, 2]]
stuck = [[1, 2, 3, 0], [0, 0, 0, 4], [0, 0, 0, 0], [0, 0, 0, 0]]
assert solve(stuck) == False
assert stuck == [[1, 2, 3, 0], [0, 0, 0, 4], [0, 0, 0, 0], [0, 0, 0, 0]]
empty = [[0] * 4 for _ in range(4)]
assert solve(empty) and all(sorted(row) == [1, 2, 3, 4] for row in empty) and all(sorted(column) == [1, 2, 3, 4] for column in zip(*empty)) and all(sorted(empty[r][c] + 0 for r in (a, a + 1) for c in (b, b + 1)) == [1, 2, 3, 4] for a in (0, 2) for b in (0, 2))
```

```solution
def allowed(board, row, column, number):
    if number in board[row]:
        return False
    if any(board[r][column] == number for r in range(4)):
        return False
    top, left = row // 2 * 2, column // 2 * 2
    return all(board[r][c] != number for r in (top, top + 1) for c in (left, left + 1))

def solve(board):
    for row in range(4):
        for column in range(4):
            if board[row][column] == 0:
                for number in (1, 2, 3, 4):
                    if allowed(board, row, column, number):
                        board[row][column] = number
                        if solve(board):
                            return True
                        board[row][column] = 0
                return False
    return True
```

The same code solves a full 9 × 9 sudoku: change 4 to 9 and 2 to 3. It gets much quicker if you always fill in the cell with the **fewest** possible numbers first. Then wrong guesses are noticed earlier.

## When to backtrack

- You need **all** the solutions, or **any one** that keeps a set of rules.
- A solution is built up step by step, and a half-finished one can already show that it's hopeless.
- The problem is small, or the rules cut off a lot.

**Common mistakes**

- Storing the list itself instead of a copy.
- Undoing only a part: if you change two things when you choose, you have to restore both.
- Checking the rules only when everything is filled in. Check at each step.

**Debug tip:** print each choice and each undo, indented by the depth of the search. In a correct search, every "choose" has exactly one "undo" at the same depth, unless a solution was found below it.
