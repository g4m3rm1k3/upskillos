---
series: dsa-python
level: 19
title: Greedy Choices & Dynamic Programming
lang: python
---

# Greedy Choices & Dynamic Programming

You're at the till and have to give 63 cents in change. You take the largest coin that fits: 50. Then 10, 2, 1. Done: four coins, without a second thought.

That's a *greedy* algorithm: at each step take what looks best right now, and never look back. It's quick and simple. And sometimes it's wrong, without giving any sign. In this level you learn when you can trust it, and what to do when you can't.

## When greedy fails

```python
def greedy_change(coins, amount):
    used = []
    for coin in sorted(coins, reverse=True):
        while coin <= amount:
            amount -= coin
            used.append(coin)
    return used

print(greedy_change([1, 2, 5, 10, 20, 50], 63))
print(greedy_change([1, 3, 4], 6))
```

```output
[50, 10, 2, 1]
[4, 1, 1]
```

The second answer uses three coins. But 3 + 3 does it with two. The first step, "take the 4", looked best and was the mistake, and greedy never goes back. For euros and dollars, the coins happen to be chosen so that greedy is always right. For other coins it isn't.

So a greedy rule needs a **reason** why it can't go wrong, and a search for counterexamples. One counterexample is enough to finish it off.

## When greedy is right

A room, and a list of talks with a start and an end. You want to fit in as **many** talks as possible. Which rule?

- *The one that starts first?* It may last all day.
- *The shortest?* It may lie across the border between two others, and block both.
- *The one that **ends** first?* This one is right.

Why? Take the talk that ends first of all. In any best plan, you could swap the first talk for this one. It ends no later, so it doesn't get in the way of anything after it. The plan is still just as good. So it can't be a mistake to take it, and the same argument holds for the rest of the day. This is called an *exchange argument*: show that any best solution can be changed step by step into the greedy one without getting worse.

```check
You want to drive as far as possible with as few stops for fuel as possible. The petrol stations are known, and a full tank lasts 500 km. Is "drive as far as you can, and fill up at the last station within reach" a safe greedy rule?
- [ ] No, because the last station may be expensive :: Price wasn't part of the question. For "as cheaply as possible", the rule would indeed be wrong.
- [x] Yes: if a best plan stops earlier, you can move that stop to the last station within reach without losing anything :: Right. That's the exchange argument. From the later station, you can reach at least everything you could reach from the earlier one.
- [ ] No greedy rule is ever safe :: Some are, if you can give a reason. Dijkstra and Kruskal in level 17 are greedy too.
- [ ] Yes, because greedy is right for coins :: It isn't even always right for coins. Each rule needs its own reason.
```

## Challenge: most talks

Write `most_talks(talks)` that returns the longest possible list of talks for one room, in order of time. A talk is a tuple `(start, end, title)`. The next talk may start at the exact moment at which the one before it ends. If several talks end at the same time, take the one that starts later, and if they start at the same time too, the one whose title comes first in the alphabet.

```challenge
def most_talks(talks):
    plan = []
    return plan
```

```hint
Sort the talks by their end. The key also has to settle ties: a later start first, then the title.
---
`key=lambda talk: (talk[1], -talk[0], talk[2])`
---
Go through them, and remember when the room is free again. Take each talk that doesn't start before that, and move the time on to its end.
```

```test
day = [(9, 12, "long"), (9, 10, "ada"), (10, 11, "bugs"), (11, 13, "cats"), (10, 12, "dogs"), (13, 14, "end")]
assert most_talks(day) == [(9, 10, "ada"), (10, 11, "bugs"), (11, 13, "cats"), (13, 14, "end")]
assert most_talks([(1, 10, "all day"), (2, 3, "a"), (4, 5, "b")]) == [(2, 3, "a"), (4, 5, "b")]
assert most_talks([(1, 5, "a"), (4, 6, "short"), (5, 10, "b")]) == [(1, 5, "a"), (5, 10, "b")]
assert most_talks([(1, 5, "x"), (3, 5, "z"), (3, 5, "y")]) == [(3, 5, "y")] and most_talks([]) == []
assert day[0] == (9, 12, "long")
```

```solution
def most_talks(talks):
    plan = []
    free_from = None
    for talk in sorted(talks, key=lambda talk: (talk[1], -talk[0], talk[2])):
        if free_from is None or talk[0] >= free_from:
            plan.append(talk)
            free_from = talk[1]
    return plan
```

## When greedy isn't enough: ask every option, but only once

Back to the coins 1, 3, 4 and the amount 6. We don't know what the last coin will be. So try all of them:

```text
fewest(6) = 1 + the smallest of  fewest(5)   if the last coin was 1
                                 fewest(3)   if it was 3
                                 fewest(2)   if it was 4
```

As recursion that would take forever: the same amounts come up again and again, just like in Fibonacci (level 7). But there are only 7 different questions, from 0 to 6. So answer them **from small to large**, and write the answers in a table. Then everything you need is already there.

```python
coins = [1, 3, 4]
amount = 6

fewest = [0]                                  # 0 cents need 0 coins
for a in range(1, amount + 1):
    options = [fewest[a - coin] + 1 for coin in coins if coin <= a]
    fewest.append(min(options))
    print(f"{a} cents: options {options} -> {fewest[a]}")
```

```output
1 cents: options [1] -> 1
2 cents: options [2] -> 2
3 cents: options [3, 1] -> 1
4 cents: options [2, 2, 1] -> 1
5 cents: options [2, 3, 2] -> 2
6 cents: options [3, 2, 3] -> 2
```

That's *dynamic programming*, DP for short. It needs two things:

1. The best answer is made of best answers to **smaller** questions.
2. There aren't many **different** smaller questions.

The recipe is always the same: name the question (`fewest[a]` = the fewest coins for `a` cents), find the rule that leads to smaller ones, set the start (`fewest[0] = 0`), choose an order in which the smaller ones come first. The cost is the number of questions times the options for each: here O(amount × coins).

```check
What does greedy have that dynamic programming doesn't, and the other way round?
- [ ] Greedy is always right, and DP is only quicker :: It's nearly the opposite.
- [x] Greedy looks at one option per step and is quicker. DP looks at all of them, so it's right even when the best-looking step is a mistake :: Right. That's why you use greedy when you have a reason that it's safe, and DP when you don't.
- [ ] DP goes back and undoes its choices :: That's backtracking. DP undoes nothing: it knows the answers for all the smaller amounts before it decides.
- [ ] They're two names for the same thing :: Both build an answer in steps, but greedy commits itself to one choice without comparing.
```

## Challenge: fewest coins

Write `fewest_coins(coins, amount)` that returns the **coins themselves**: a list with as few coins as possible, sorted from small to large. If it can't be done, return `None`. If there are several lists with equally few coins, any of them will do.

```challenge
def fewest_coins(coins, amount):
    pass
```

```hint
Not every amount can be paid any more. Use `float("inf")` for "impossible": it's larger than any number, and one more is still infinity.
---
To get the coins back, store for each amount which coin was the last one in the best way: `last[a] = coin`.
---
At the end, walk back: from the amount, subtract `last[amount]`, until you get to 0. Collect the coins on the way, and sort them.
```

```test
assert fewest_coins([1, 3, 4], 6) == [3, 3]
assert fewest_coins([1, 5, 10, 25], 63) == [1, 1, 1, 10, 25, 25]
assert fewest_coins([5, 10], 3) == None and fewest_coins([4, 6], 7) == None and fewest_coins([4, 6], 0) == []
assert fewest_coins([9, 6, 1], 12) == [6, 6]
def fits(coins, amount, n):
    used = fewest_coins(coins, amount)
    return sum(used) == amount and len(used) == n and set(used) <= set(coins) and used == sorted(used)
assert fits([186, 419, 83, 408], 6249, 20) and fits([2, 5], 11, 4) and fits([7], 700, 100)
```

```solution
def fewest_coins(coins, amount):
    fewest = [0] + [float("inf")] * amount
    last = [None] * (amount + 1)
    for a in range(1, amount + 1):
        for coin in coins:
            if coin <= a and fewest[a - coin] + 1 < fewest[a]:
                fewest[a] = fewest[a - coin] + 1
                last[a] = coin
    if fewest[amount] == float("inf"):
        return None
    used = []
    while amount > 0:
        used.append(last[amount])
        amount -= last[amount]
    return sorted(used)
```

## A table with two sides

How does spell checking know that "recieve" is close to "receive"? It counts how many changes lead from one to the other. A change is: insert a letter, delete a letter, or replace one. The smallest number is called the *edit distance*.

The question: `d[i][j]` = the fewest changes that turn the first `i` letters of one word into the first `j` letters of the other. Look only at the **last** letters:

- If they're the same, nothing needs to be done: `d[i-1][j-1]`.
- Otherwise it's one change more than the best of three: delete one (`d[i-1][j]`), insert one (`d[i][j-1]`), replace one (`d[i-1][j-1]`).

And the start: from `i` letters to an empty word takes `i` deletions, and the other way round `j` insertions.

```text
          ""  c  u  t  s
     ""    0  1  2  3  4
     c     1  0  1  2  3
     a     2  1  1  2  3
     t     3  2  2  1  2        cat -> cuts: 2 changes
```

Each cell needs only its neighbours above, to the left, and diagonally above. So fill the table row by row. `diff`, which shows you what has changed in a file, works on the same principle, and so does the comparison of DNA.

## Challenge: typing mistakes

Write `closest(word, dictionary)` that returns the word from the dictionary with the smallest edit distance to `word`. If several are equally close, return the one that comes first in the list. If the dictionary is empty, return `None`.

Write the function `distance(a, b)` for it as well. It's tested too.

```challenge
def distance(a, b):
    pass

def closest(word, dictionary):
    pass
```

```hint
Start with a table of `len(a) + 1` rows and `len(b) + 1` columns. Row 0 is 0, 1, 2, … and column 0 as well.
---
`table[i][j]` is about the first `i` letters, so the last of them is `a[i - 1]`. That's the usual trap in this problem.
---
For `closest`: `min(dictionary, key=...)` returns the first of several that are equally small. With `default=None`, it also copes with an empty list.
```

```test
assert distance("cat", "cuts") == 2 and distance("", "abc") == 3 and distance("abc", "") == 3 and distance("", "") == 0
assert distance("recieve", "receive") == 2 and distance("kitten", "sitting") == 3
assert distance("flaw", "lawn") == 2 and distance("same", "same") == 0
assert closest("recieve", ["relieve", "receive", "recipe"]) == "relieve"
assert closest("hous", ["mouse", "hose", "house", "horse"]) == "house" and closest("cat", ["cut", "bat"]) == "cut" and closest("x", []) == None
assert distance("ab" * 60, "ba" * 60) == 2
```

```solution
def distance(a, b):
    table = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(len(a) + 1):
        table[i][0] = i
    for j in range(len(b) + 1):
        table[0][j] = j
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                table[i][j] = table[i - 1][j - 1]
            else:
                table[i][j] = 1 + min(table[i - 1][j], table[i][j - 1], table[i - 1][j - 1])
    return table[-1][-1]

def closest(word, dictionary):
    return min(dictionary, key=lambda other: distance(word, other), default=None)
```

Were you surprised by "recieve"? "relieve" needs only one change (c → l), and "receive" needs two (e and i are swapped). Real spell checkers count a swap of neighbours as one change, and prefer words that are used often. An algorithm answers exactly the question you ask it.

## Which one, when?

- **Greedy**: you have a reason why the best-looking step can't be wrong.
- **Dynamic programming**: you want the best, the smallest or the number of ways, and the same smaller questions come up again and again.
- **Backtracking**: you need to see the solutions themselves, all of them, or there's no small set of repeated questions.

This was only a first look at DP. The course *Dynamic Programming* in this app goes through all the usual kinds, from one table to trees and sets.

**Common mistakes**

- Trusting a greedy rule because it worked in three examples.
- A DP table that's one too small. For the questions 0 to n, you need n + 1 places.
- Filling the table in an order in which a needed cell is still empty.

**Debug tip:** print the finished table for a tiny input and check it by hand. And write the slow recursive version without a table: it's short, clearly correct, and you can compare the two on small random inputs.
