---
series: dsa-python
level: 1
title: Two Pointers
lang: python
---

# Two Pointers

A shop has a sorted list of prices, and a customer with a gift card worth exactly 50. Which two items use up the whole card?

The obvious way tries every pair. For 10,000 prices that is about 50 million pairs. In this lesson you'll do it in at most 10,000 steps, with nothing but two numbers that walk through the list.

## Try every pair, and count

```python
def pair_slow(prices, target):
    steps = 0
    for i in range(len(prices)):
        for j in range(i + 1, len(prices)):
            steps += 1
            if prices[i] + prices[j] == target:
                return (prices[i], prices[j]), steps
    return None, steps

prices = list(range(1, 200, 2))        # 1, 3, 5, … 199: 100 prices
print(pair_slow(prices, 396))
print(pair_slow(prices, 7.5))
```

```output
((197, 199), 4950)
(None, 4950)
```

To say "no such pair", it checked all 4,950. That's n(n − 1)/2: O(n²).

But the list is **sorted**, and we haven't used that fact at all.

## One comparison, many pairs gone

Put one finger on the smallest price and one on the largest. Add the two.

- **The sum is too small.** The left price is already paired with the largest price there is. No other partner can help it, so throw the left price away: move the left finger right.
- **The sum is too big.** The right price is paired with the smallest one left. It can't work with anything, so move the right finger left.
- **The sum is right.** Done.

```python
def pair_fast(prices, target):
    left, right = 0, len(prices) - 1
    steps = 0
    while left < right:
        steps += 1
        total = prices[left] + prices[right]
        if total == target:
            return (prices[left], prices[right]), steps
        if total < target:
            left += 1
        else:
            right -= 1
    return None, steps

prices = list(range(1, 200, 2))
print(pair_fast(prices, 396))
print(pair_fast(prices, 7.5))
print(pair_fast([5, 10, 20, 30, 45], 50))
```

```output
((197, 199), 99)
(None, 99)
((5, 45), 1)
```

Each step moves one finger and the fingers never turn back, so there are at most n − 1 steps: O(n). And it uses two integers of extra memory, however long the list is. That's O(1) *space*. Space is counted just like time: how much extra memory does the function need as n grows?

What makes this safe is a promise that stays true at every step: **if a pair exists, it's between the two fingers.** A promise like that is called an *invariant*. When you write a loop and aren't sure it is right, find its invariant and check that every branch keeps it.

```check
Someone runs `pair_fast` on the unsorted list `[30, 20, 10, 5]` with target 50. The pair (30, 20) exists. What can go wrong?
- [ ] Nothing: the loop still looks at every item :: It looks at every item, but not at every pair. It throws items away for a reason that only holds in a sorted list.
- [x] It may throw away an item that belongs to the answer :: Right. "Too small, so the left item is useless" is only true when the right finger is on the largest remaining item.
- [ ] It never ends :: It always ends: the fingers get closer at every step. A wrong answer that arrives calmly is the more dangerous kind.
- [ ] Python raises an error, because the list isn't sorted :: Python doesn't know the function needs a sorted list. If it matters, check it or sort first.
```

## Challenge: is palindrome (ignoring punctuation)

A palindrome reads the same in both directions: "Never odd or even".

Write `is_palindrome(text)`. Ignore upper and lower case, and skip everything that isn't a letter or a digit (`char.isalnum()` tells you). A text with no letters or digits counts as a palindrome.

Use two pointers on the original string. Don't build a cleaned or reversed copy.

```challenge
def is_palindrome(text):
    left, right = 0, len(text) - 1
    return True
```

```hint
Move `left` forward past characters that don't count, and `right` backward past characters that don't count. Then compare.
---
In each round of `while left < right:` do one thing: skip on the left, or skip on the right, or compare the two characters (with `.lower()`) and move both.
---
If the two characters differ, return `False` at once. If the loop ends, every pair matched.
```

```test
assert is_palindrome("Never odd or even") == True
assert is_palindrome("A man, a plan, a canal: Panama!") == True
assert is_palindrome("race a car") == False
assert is_palindrome("1a2") == False and is_palindrome("21") == False
assert is_palindrome("?!") == True and is_palindrome("") == True
assert is_palindrome(".,a") == True and is_palindrome("ab.,") == False
```

```solution
def is_palindrome(text):
    left, right = 0, len(text) - 1
    while left < right:
        if not text[left].isalnum():
            left += 1
        elif not text[right].isalnum():
            right -= 1
        elif text[left].lower() != text[right].lower():
            return False
        else:
            left += 1
            right -= 1
    return True
```

## Reader and writer

Two pointers don't have to start at the two ends. In the second pattern both walk the same way. One **reads** every item. The other marks where the next item worth keeping should be **written**.

This removes the zeros from a list without a second list:

```python
def drop_zeros(items):
    write = 0
    for read in range(len(items)):
        if items[read] != 0:
            items[write] = items[read]
            write += 1
        print(items, "write =", write)
    del items[write:]            # cut off the leftovers

data = [4, 0, 0, 7, 9]
drop_zeros(data)
print(data)
```

```output
[4, 0, 0, 7, 9] write = 1
[4, 0, 0, 7, 9] write = 1
[4, 0, 0, 7, 9] write = 1
[4, 7, 0, 7, 9] write = 2
[4, 7, 9, 7, 9] write = 3
[4, 7, 9]
```

Read the lines one by one. Everything before `write` is finished and correct, and `write` never overtakes `read`, so nothing is overwritten before it has been read. That's the invariant here.

Level 0 showed that `remove` in a loop is O(n²). This is O(n), and it changes the list where it stands. You need it when a second copy wouldn't fit in memory, or when other parts of the program hold a reference to this very list.

## Challenge: sorted_squares

A sensor gives sorted readings, some below zero: `[-7, -3, 2, 11]`. You need their squares, sorted.

Squaring and then sorting costs O(n log n). You can do it in O(n): the largest square is always at one of the two **ends**. Write `sorted_squares(numbers)` that returns a new sorted list, without `sort` or `sorted`.

```challenge
def sorted_squares(numbers):
    result = [0] * len(numbers)
    return result
```

```hint
Compare the absolute values at both ends. The bigger one gives the biggest square. Where does the biggest square belong in the result?
---
Fill `result` from the back: `for write in range(len(numbers) - 1, -1, -1):`.
---
If `abs(numbers[left]) > abs(numbers[right])`, write `numbers[left] ** 2` and move `left`. Otherwise write the right one and move `right`.
```

```test
readings = [-7, -3, 2, 3, 11]
assert sorted_squares(readings) == [4, 9, 9, 49, 121]
assert sorted_squares([-5, -4, -1]) == [1, 16, 25]
assert sorted_squares([0, 2, 6]) == [0, 4, 36]
assert sorted_squares([]) == [] and sorted_squares([-3]) == [9]
assert readings == [-7, -3, 2, 3, 11]
assert not {"sort", "sorted"} & set(sorted_squares.__code__.co_names)
```

```solution
def sorted_squares(numbers):
    result = [0] * len(numbers)
    left, right = 0, len(numbers) - 1
    for write in range(len(numbers) - 1, -1, -1):
        if abs(numbers[left]) > abs(numbers[right]):
            result[write] = numbers[left] ** 2
            left += 1
        else:
            result[write] = numbers[right] ** 2
            right -= 1
    return result
```

## Three regions with three pointers

The idea stretches. Say you have support tickets marked `"high"`, `"mid"` or `"low"`, and want all the high ones first and all the low ones last, in one pass, without a second list.

Keep three regions, with the unknown items in the middle:

```text
[ high … | mid … | not looked at yet … | low … ]
          ^       ^                     ^
        front     now                  back
```

Look at the item at `now`. A high one is swapped to the front region, a low one to the back region, and a mid one stays. The unknown region shrinks by one each time, so this is O(n). It's known as the *Dutch national flag* problem, after its three stripes. You'll use the same step to write quicksort later in the course.

```check
In that algorithm, after swapping a low item from `now` to the back, should `now` move forward?
- [ ] Yes, always move forward after a swap :: The item that came from the back hasn't been looked at. Moving on would skip it.
- [x] No: the item that came back from there is still unknown :: Right. Only `back` moves. The next round looks at the same position, which holds a new item.
- [ ] It doesn't matter :: Try `["low", "high"]`. If `now` moves on, the "high" that arrives is never put in its place.
```

## Challenge: sort tickets

Write `sort_tickets(tickets)` that arranges the list itself in the order `"high"`, `"mid"`, `"low"`, in **one pass**, using swaps. It returns the number of tickets that are `"high"`. Only those three words appear.

```challenge
def sort_tickets(tickets):
    front, now, back = 0, 0, len(tickets) - 1
    return front
```

```hint
The loop runs while there are unknown items: `while now <= back:`. Note the `<=`: when they are equal, one item is still unknown.
---
High: swap `tickets[now]` with `tickets[front]`, then move both `front` and `now`. Mid: move `now`. Low: swap with `tickets[back]`, then move only `back`.
---
Swap in one line: `a[i], a[j] = a[j], a[i]`. At the end, `front` is the number of high tickets.
```

```test
day = ["low", "mid", "high", "low", "high", "mid"]
assert sort_tickets(day) == 2
assert day == ["high", "high", "mid", "mid", "low", "low"]
short = ["low", "high"]
assert sort_tickets(short) == 1 and short == ["high", "low"]
rest = ["mid", "low", "low", "high"]
assert sort_tickets(rest) == 1 and rest == ["high", "mid", "low", "low"]
assert sort_tickets([]) == 0
assert not {"sort", "sorted", "count"} & set(sort_tickets.__code__.co_names)
```

```solution
def sort_tickets(tickets):
    front, now, back = 0, 0, len(tickets) - 1
    while now <= back:
        if tickets[now] == "high":
            tickets[now], tickets[front] = tickets[front], tickets[now]
            front += 1
            now += 1
        elif tickets[now] == "mid":
            now += 1
        else:
            tickets[now], tickets[back] = tickets[back], tickets[now]
            back -= 1
    return front
```

## When to reach for two pointers

- The data is **sorted** and you look for a pair or a triple: start at both ends.
- You compare a sequence **with its own mirror image**: start at both ends.
- You filter or compact a list **in place**: a reader and a writer.
- One pointer should move **twice as fast** as the other: that finds the middle of a linked list, and loops in it (level 5).

**Common mistakes**

- Using the two-ends pattern on unsorted data.
- Mixing up `left < right` and `left <= right`. Ask: does a single remaining item still need work?
- A branch that moves neither pointer. Then the loop never ends.

**Debug tip:** print both pointers and the items they point at in every round, for a list of five items. A pointer that doesn't move, or moves twice, is easy to see.
