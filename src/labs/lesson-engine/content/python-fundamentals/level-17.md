---
series: python-fundamentals
level: 17
title: range()
lang: python
---

# range()

`range()` generates a sequence of integers. It is the standard tool for repeating something a specific number of times, iterating over indices, and producing arithmetic sequences. It appeared briefly in Level 16 — this lesson gives it the full treatment.

## range(stop)

`range(stop)` generates integers from `0` up to (but not including) `stop`:

```python
for number in range(6):
    print(number)
```

```output
0
1
2
3
4
5
```

Six numbers, starting at `0`. The stop value is not included — this is the same "up to but not including" rule as string slicing.

## range(start, stop)

`range(start, stop)` generates integers from `start` up to (but not including) `stop`:

```python
for year in range(2020, 2027):
    print(year)
```

```output
2020
2021
2022
2023
2024
2025
2026
```

Seven values. `2027` is excluded.

## range(start, stop, step)

`range(start, stop, step)` generates integers starting at `start`, incrementing by `step`, stopping before `stop`:

```python
for even in range(0, 11, 2):
    print(even)
```

```output
0
2
4
6
8
10
```

`step=2` means "increment by 2 each time." Negative steps count downward:

```python
for countdown in range(10, 0, -1):
    print(countdown)
```

```output
10
9
8
7
6
5
4
3
2
1
```

**CS lens:** `range()` does not store all the integers in memory. It is a **lazy generator** — it computes the next value on demand. `range(1_000_000)` uses the same tiny amount of memory as `range(10)`, because it generates values one at a time as the loop requests them. This is fundamentally different from creating a list of a million integers.

## list(range()) — Seeing the Values

To see a `range()` as a list, wrap it in `list()`:

```python
print(list(range(5)))
print(list(range(2, 8)))
print(list(range(0, 20, 5)))
print(list(range(10, 0, -3)))
```

```output
[0, 1, 2, 3, 4]
[2, 3, 4, 5, 6, 7]
[0, 5, 10, 15]
[10, 7, 4, 1]
```

`list(iterable)` — converts any iterable into a list. The result is the same sequence of values the `for` loop would have seen.

## Iterating with Indices

Sometimes you need both the index and the value while iterating. One approach:

```python
fruits = ["apple", "banana", "cherry"]

for index in range(len(fruits)):
    print(f"{index}: {fruits[index]}")
```

```output
0: apple
1: banana
2: cherry
```

`range(len(fruits))` generates `0, 1, 2` — the valid indices for the list. `fruits[index]` retrieves the value at each index.

A cleaner approach uses `enumerate()` (introduced in Level 20), but `range(len(...))` is valid and commonly seen.

```check
What does `list(range(2, 10, 3))` give?
- [x] `[2, 5, 8]` :: Start at 2, add 3 each time, and stop before reaching 10.
- [ ] `[2, 5, 8, 11]` :: `range` stops *before* the stop value; 11 is past 10 anyway.
- [ ] `[3, 6, 9]` :: The first argument is where it starts: 2.
- [ ] `[2, 3, 4, 5, 6, 7, 8, 9]` :: The third argument is the step: it counts in 3s.
```

## Challenge: multiplication_table

Write a function `multiplication_table(number, up_to)` that returns the sum of `number * 1` through `number * up_to`.

Example: `multiplication_table(3, 4)` computes `3*1 + 3*2 + 3*3 + 3*4 = 3 + 6 + 9 + 12 = 30`.

Use `range(1, up_to + 1)` to iterate from `1` to `up_to` inclusive. Accumulate the products.

```challenge
def multiplication_table(number, up_to):
    pass
```

```hint
`for i in range(1, up_to + 1):` visits 1, 2, … `up_to`.
---
Keep a `total` and add `number * i` to it each time.
---
`total = 0`, `for i in range(1, up_to + 1): total = total + number * i`, then `return total`.
```

```test
assert multiplication_table(3, 4) == 30
assert multiplication_table(1, 10) == 55
assert multiplication_table(5, 5) == 75
assert multiplication_table(0, 100) == 0
assert multiplication_table(2, 1) == 2
```

## Challenge: countdown

Write `countdown(start)` that returns the launch countdown as one string: `countdown(3)` gives `"3 2 1 Liftoff!"`, and `countdown(0)` gives just `"Liftoff!"`.

```challenge
def countdown(start):
    pass
```

```hint
`range(start, 0, -1)` counts down from `start` to 1. The stop, 0, is left out.
---
Build the text in a variable: start with `""` and add `str(i) + " "` for each number, then add `"Liftoff!"` at the end.
---
`text = ""`, `for i in range(start, 0, -1): text = text + str(i) + " "`, then `return text + "Liftoff!"`.
```

```test
assert countdown(3) == "3 2 1 Liftoff!"
assert countdown(1) == "1 Liftoff!"
assert countdown(0) == "Liftoff!"
assert countdown(5) == "5 4 3 2 1 Liftoff!"
```
