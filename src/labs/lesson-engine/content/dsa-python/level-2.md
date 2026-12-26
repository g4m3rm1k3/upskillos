---
series: dsa-python
level: 2
title: Hash Maps & Sets
lang: python
---

# Hash Maps & Sets

Every time you sign up somewhere, the site checks if your name is taken. With 50 million accounts, it still answers at once. It can't be reading through a list of 50 million names.

It asks a different question. Not "which of these is equal to your name?" but "**where would your name be, if it were here?**" Then it looks in that one place.

## From value to place

A *hash function* turns a value into a whole number, always the same number for the same value. (Python's own `hash` gives text a different number in each run of a program, but it never changes during a run.) The remainder of dividing by the number of boxes gives a box number.

Here is a small one, made from the character codes:

```python
def box_for(word, boxes):
    number = 0
    for char in word:
        number = number * 31 + ord(char)
    return number % boxes

for word in ["ada", "ben", "cleo", "ada"]:
    print(word, box_for(word, 8))
```

```output
ada 6
ben 3
cleo 3
ada 6
```

To store `"cleo"`, put it in its box. To look for it, calculate the box again and look there. The number of steps depends on the length of the word, not on how many words are stored.

Two different words can land in the same box. That is a *collision*, and a hash table has to handle it. In level 12 you build a table that does. For now, take this from it: `dict` and `set` find, add and remove a key in **O(1) on average**.

## Counting with a dict

A `dict` stores a value with each key. The most useful thing you can do with it may be to count.

```python
votes = ["tea", "coffee", "tea", "water", "tea", "coffee"]

counts = {}
for vote in votes:
    counts[vote] = counts.get(vote, 0) + 1

print(counts)
print(counts["tea"], counts.get("juice", 0))
print("water" in counts)
```

```output
{'tea': 3, 'coffee': 2, 'water': 1}
3 0
True
```

`counts.get(vote, 0)` means "the count so far, or 0 if there isn't one yet". `counts["juice"]` would raise a `KeyError`.

The slow way would call `votes.count(x)` for every different drink, and read the whole list each time. The dict reads it once. The standard library has this ready made: `collections.Counter(votes)`.

```check
Which of these can be a key in a dict?
- [ ] The list `[3, 4]` :: A list can change. After a change its hash would point to another box, and the entry would be lost. Python refuses: "unhashable type".
- [x] The tuple `(3, 4)` :: Right. A tuple of values that can't change always has the same hash. Tuples are handy as keys for grid positions.
- [ ] Both, because they look the same :: They look alike, but only the tuple is guaranteed to stay the same.
- [ ] Neither: keys must be strings :: Strings are common, but numbers, tuples and any other hashable value work.
```

## Remember what you've seen

Many slow solutions have a loop inside a loop, where the inner one searches for something. Turn it around: **walk once, and remember what you have seen in a form you can look up.**

Here is the question "is there an earlier reading exactly 10 lower than this one?":

```python
readings = [18, 25, 31, 28, 40, 35]

seen = {}                       # value -> the position where we saw it
for position, value in enumerate(readings):
    if value - 10 in seen:
        print(f"{value} at {position}: {value - 10} was at {seen[value - 10]}")
    seen[value] = position
```

```output
28 at 3: 18 was at 0
35 at 5: 25 was at 1
```

One pass, one lookup per item: O(n). The price is memory. The dict may grow to n entries, so this is O(n) space. You trade space for time, and you'll make that trade again and again.

## Challenge: two sum

In level 1 you found a pair with a given sum in a *sorted* list. Now the list isn't sorted, and you need the **positions**.

Write `two_sum(numbers, target)` that returns `[i, j]` with `i < j` and `numbers[i] + numbers[j] == target`, or `None` if there's no such pair. An item can't be paired with itself. If there are several pairs, return the one whose second number comes first. Go through the list once.

```challenge
def two_sum(numbers, target):
    pass
```

```hint
Standing at a number, which other number would complete the sum? Has it been seen already?
---
Keep `seen = {}` from value to position. For each number, check whether `target - number` is in `seen`.
---
Look first, store afterwards. If you store first, `two_sum([5, 1], 10)` pairs the 5 with itself.
```

```test
assert two_sum([2, 11, 7, 15], 9) == [0, 2]
assert two_sum([3, 2, 4], 6) == [1, 2]
assert two_sum([3, 3], 6) == [0, 1]
assert two_sum([5, 1], 10) == None
assert two_sum([1, 8, 2, 9], 10) == [1, 2]
class Reading(int):
    compared = 0
    __hash__ = int.__hash__
    def __eq__(self, other):
        Reading.compared += 1
        return int(self) == int(other)
assert two_sum([Reading(n) for n in range(400)], 5000) == None and Reading.compared < 2000
```

```solution
def two_sum(numbers, target):
    seen = {}
    for position, number in enumerate(numbers):
        if target - number in seen:
            return [seen[target - number], position]
        seen[number] = position
    return None
```

## Sets: only the keys

A `set` is a hash table without values. It answers "is this in here?" in one step, and it does the operations you know from maths:

```python
monday = {"Ada", "Ben", "Cleo"}
tuesday = {"Cleo", "Dev", "Ada"}

print(sorted(monday & tuesday))     # came on both days
print(sorted(monday | tuesday))     # came at least once
print(sorted(monday - tuesday))     # came only on Monday
print(sorted(monday ^ tuesday))     # came on exactly one day
```

```output
['Ada', 'Cleo']
['Ada', 'Ben', 'Cleo', 'Dev']
['Ben']
['Ben', 'Dev']
```

We sort before printing, because a set has no order. The order you see can differ from run to run. (A `dict` does remember the order in which keys were added.)

The best small speed-up in Python: if you write `x in something` inside a loop, and `something` is a list, turn it into a set **once, before the loop**. Then O(n²) becomes O(n).

## Challenge: first unique element

Write `first_unique(items)` that returns the first item that appears exactly once, or `None` if there is none. "First" means first in the original order.

```challenge
def first_unique(items):
    pass
```

```hint
When you meet an item for the first time, you can't know yet whether it comes back. How many passes do you need?
---
First pass: count everything in a dict. Second pass: walk through the original list.
---
Return the first item with a count of 1. After the loop, `return None`.
```

```test
assert first_unique(["b", "a", "b", "c"]) == "a"
assert first_unique([3, 3, 4, 4, 5]) == 5
assert first_unique([7, 7, 8, 8]) == None
assert first_unique([]) == None
assert first_unique([9, 3, 9, 6, 3, 1]) == 6
assert first_unique([0, 1, 1]) == 0
```

```solution
def first_unique(items):
    counts = {}
    for item in items:
        counts[item] = counts.get(item, 0) + 1
    for item in items:
        if counts[item] == 1:
            return item
    return None
```

## Group by a key you design

The strongest use of a dict is grouping. Pick a key so that **things that belong together get the same key**.

```python
files = ["a.txt", "b.png", "c.txt", "d.jpg", "e.png"]

by_kind = {}
for name in files:
    kind = name.split(".")[1]
    by_kind.setdefault(kind, []).append(name)

print(by_kind)
```

```output
{'txt': ['a.txt', 'c.txt'], 'png': ['b.png', 'e.png'], 'jpg': ['d.jpg']}
```

`setdefault(kind, [])` returns the list for that key, and first puts in an empty one if there isn't any.

You never compare two files with each other. Each one goes straight to its group. All the thinking is in choosing the key. For "same day" it's the date, for "nearby" it could be the map square, for "same customer" the customer number.

```check
You want to group a million phone numbers that are the same apart from spaces and dashes: "555-01 23", "5550123". What is a good key?
- [ ] The phone number as written :: Then "555-01 23" and "5550123" have different keys and end up in different groups.
- [x] The number with spaces and dashes removed :: Right. All the spellings of one number get the same key, and different numbers get different ones.
- [ ] The length of the number :: Same numbers do get the same key, but so do millions of different ones. Both directions must hold.
- [ ] No key works, so compare every pair :: A million numbers make about 500 billion pairs. The right key avoids every one of those comparisons.
```

## Challenge: group anagrams

Two words are anagrams if they use the same letters equally often: "listen" and "silent".

Write `group_anagrams(words)` that returns a list of groups. The groups come in the order of their first word, and the words in a group keep their original order. Ignore upper and lower case when grouping, but keep the words as they were written.

```challenge
def group_anagrams(words):
    pass
```

```hint
Which key is the same for "listen" and "silent" and different for "lists"? Think about what's left when you ignore the order of the letters.
---
The letters in sorted order: `"".join(sorted(word.lower()))`. A `set` of the letters isn't enough: "aab" and "abb" would match.
---
Group with `groups.setdefault(key, []).append(word)` and return `list(groups.values())`. A dict keeps the order in which its keys were added.
```

```test
assert group_anagrams(["listen", "cat", "silent", "act", "dog"]) == [["listen", "silent"], ["cat", "act"], ["dog"]]
assert group_anagrams(["Tea", "eat", "ATE"]) == [["Tea", "eat", "ATE"]]
assert group_anagrams(["aab", "abb", "aba"]) == [["aab", "aba"], ["abb"]]
assert group_anagrams([]) == []
assert group_anagrams(["a", "b", "a"]) == [["a", "a"], ["b"]]
```

```solution
def group_anagrams(words):
    groups = {}
    for word in words:
        key = "".join(sorted(word.lower()))
        groups.setdefault(key, []).append(word)
    return list(groups.values())
```

## When a hash map is the wrong tool

It finds *equal* things, and nothing else. It can't tell you the next larger key, the smallest key, or all the keys between 10 and 20 without looking at every one. For those questions you need sorted data (level 6), a heap (level 13) or a search tree (level 14).

**Common mistakes**

- Using `if counts.get(x):` to ask "is x there?" when the stored value may be 0. Use `x in counts`.
- Adding or removing keys while looping over the dict. Python stops with an error. Loop over `list(d)` instead.
- Relying on the order of a set.

**Debug tip:** if a lookup "can't find" a key you can see, print `repr(key)` on both sides. `'7'` and `7`, or `'tea'` and `'tea '`, look the same in a normal `print`.
