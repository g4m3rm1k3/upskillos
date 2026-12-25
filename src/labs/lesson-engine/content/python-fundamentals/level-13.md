---
series: python-fundamentals
level: 13
title: Comparisons & Booleans
lang: python
---

# Comparisons & Booleans

A program that only runs instructions in sequence is not very powerful. To make decisions — do this if the user is logged in, repeat this until the list is empty — the program needs to compare values and get a yes or no answer. That yes or no is a **boolean**: `True` or `False`.

## The Comparison Operators

Six operators compare two values and return a boolean:

```python
score = 85
passing_grade = 60

print(score > passing_grade)
print(score < passing_grade)
print(score >= 85)
print(score <= 84)
print(score == 85)
print(score != 85)
```

```output
True
False
True
False
True
False
```

- `>` — strictly greater than
- `<` — strictly less than
- `>=` — greater than or equal to
- `<=` — less than or equal to
- `==` — equal to (two equals signs — `=` is assignment, `==` is comparison)
- `!=` — not equal to

**The most common beginner mistake:** using `=` instead of `==` in a comparison. `score = 85` assigns. `score == 85` compares.

## Comparing Strings

Comparison operators work on strings too, using alphabetical (lexicographic) order:

```python
print("apple" == "apple")
print("apple" == "Apple")
print("banana" > "apple")
print("cat" < "dog")
```

```output
True
False
True
True
```

`"apple" == "Apple"` is `False` — Python comparisons are case-sensitive. `"banana" > "apple"` is `True` because `"b"` comes after `"a"` in Unicode order.

## Logical Operators: and, or, not

Combine multiple comparisons with `and`, `or`, and `not`:

```python
age = 25
has_license = True
speed_kmh = 110
speed_limit = 120

is_legal_driver = age >= 18 and has_license
is_speeding = speed_kmh > speed_limit
is_not_speeding = not is_speeding

print(is_legal_driver)
print(is_speeding)
print(is_not_speeding)
```

```output
True
False
True
```

- `a and b` — `True` only if both `a` and `b` are `True`
- `a or b` — `True` if at least one of `a` or `b` is `True`
- `not a` — inverts the boolean: `not True` → `False`, `not False` → `True`

**CS lens:** `and` and `or` use **short-circuit evaluation** — Python stops evaluating as soon as the result is determined. For `a and b`, if `a` is `False`, `b` is never evaluated (the result is already `False`). For `a or b`, if `a` is `True`, `b` is never evaluated. This matters when `b` has side effects or is expensive to compute.

## Truthiness — Every Value Has a Boolean Interpretation

`bool(value)` converts any value to `True` or `False`. This is called the value's **truthiness**:

```python
print(bool(0))
print(bool(42))
print(bool(""))
print(bool("hello"))
print(bool(None))
```

```output
False
True
False
True
False
```

**Falsy values:** `0`, `0.0`, `""` (empty string), `[]` (empty list), `{}` (empty dict/set), `None`.
**Everything else is truthy.**

`None` — Python's null value. It represents the absence of a value. A function that does not explicitly return something returns `None`.

## Chained Comparisons

Python allows chaining comparisons, which reads like natural language:

```python
temperature = 22
heart_rate = 75

is_comfortable = 18 <= temperature <= 26
is_healthy_hr = 60 <= heart_rate <= 100

print(is_comfortable)
print(is_healthy_hr)
```

```output
True
True
```

`18 <= temperature <= 26` is equivalent to `18 <= temperature and temperature <= 26` — Python checks both conditions.

```check
What does `1 < 3 < 2` give?
- [ ] `True` :: `1 < 3` is true, but a chain needs every link: it means `1 < 3 and 3 < 2`.
- [x] `False` :: It means `1 < 3 and 3 < 2`, and `3 < 2` is false.
- [ ] An error :: Python allows chained comparisons; it reads them as `1 < 3 and 3 < 2`.
```

## Challenge: is_leap_year

Write a function `is_leap_year(year)` that returns `True` if the year is a leap year, `False` otherwise.

A year is a leap year if:
- it is divisible by 4, **and**
- it is **not** divisible by 100, **or** it is divisible by 400.

In other words: every 4 years is a leap year, except century years (divisible by 100), unless also divisible by 400.

`year % 4 == 0` — `True` if `year` is divisible by 4 (remainder is zero).

Combine the conditions with `and`, `or`, `not`. You do not need `if`.

```challenge
def is_leap_year(year):
    pass
```

```hint
Write the three facts as comparisons first: `year % 4 == 0`, `year % 100 != 0`, `year % 400 == 0`.
---
Divisible by 4 *and* (not a century *or* divisible by 400). The parentheses matter.
---
`return year % 4 == 0 and (year % 100 != 0 or year % 400 == 0)`
```

```test
assert is_leap_year(2000) == True
assert is_leap_year(1900) == False
assert is_leap_year(2024) == True
assert is_leap_year(2023) == False
assert is_leap_year(1600) == True
```

## Challenge: can_ride

A roller coaster lets you on if you are at least 140 cm tall, or at least 120 cm tall with an adult. Write `can_ride(height_cm, with_adult)` that returns `True` or `False`. `with_adult` is a bool. No `if` needed: one expression with `and` and `or` does it.

```challenge
def can_ride(height_cm, with_adult):
    pass
```

```hint
Two ways in: `height_cm >= 140`, or the second rule.
---
The second rule has two parts that must both hold: `height_cm >= 120 and with_adult`.
---
`return height_cm >= 140 or (height_cm >= 120 and with_adult)`
```

```test
assert can_ride(150, False) == True
assert can_ride(130, True) == True
assert can_ride(130, False) == False
assert can_ride(110, True) == False
assert can_ride(140, False) == True
assert can_ride(120, True) == True
```
