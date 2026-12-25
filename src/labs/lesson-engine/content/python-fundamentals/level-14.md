---
series: python-fundamentals
level: 14
title: if / elif / else
lang: python
---

# if / elif / else

Comparison operators (Level 13) produce booleans. `if` uses those booleans to decide which code to execute. This is **conditional execution** — the program takes different paths depending on the data.

Every interesting program makes decisions. `if` is how Python makes them.

## if — Execute When True

```python
temperature = 35

if temperature > 30:
    print("It is hot outside.")

print("Program continues.")
```

```output
It is hot outside.
Program continues.
```

The `if` statement has three parts:
- `if` — keyword
- `temperature > 30` — the **condition**: any expression that evaluates to a boolean
- `:` — colon that ends the condition
- Indented body — one or more lines that execute only when the condition is `True`

If `temperature` were `20`, the condition would be `False` and `"It is hot outside."` would not print. The `"Program continues."` line always runs — it is not inside the `if` block.

**Python uses indentation to define blocks.** The body of an `if` must be indented consistently (4 spaces is the standard). This is not style — it is syntax. A `SyntaxError` results from inconsistent indentation.

**Enable Debug and step through this** with `temperature = 35`, then change it to `20` and run again. Watch the debugger skip the indented block when the condition is False.

## else — Execute When False

`else` provides code to run when the `if` condition is `False`:

```python
score = 55
passing_threshold = 60

if score >= passing_threshold:
    result = "Pass"
else:
    result = "Fail"

print(f"Result: {result}")
```

```output
Result: Fail
```

`if` and `else` are complementary — exactly one of the two blocks always executes.

## elif — Multiple Conditions

`elif` (short for "else if") checks additional conditions in sequence:

```python
temperature = 22

if temperature < 0:
    description = "freezing"
elif temperature < 10:
    description = "cold"
elif temperature < 20:
    description = "cool"
elif temperature < 30:
    description = "warm"
else:
    description = "hot"

print(f"{temperature}°C is {description}.")
```

```output
22°C is warm.
```

Python checks conditions top to bottom and executes the first block whose condition is `True`. Once a match is found, all remaining `elif` and `else` blocks are skipped. You can have as many `elif` blocks as needed. `else` is optional.

**CS lens:** This pattern — checking conditions in sequence and taking the first matching branch — is called a **decision tree**. The order of conditions matters: `elif temperature < 30` is only reached if all previous conditions were `False`, which implicitly means `temperature >= 20`. This makes the conditions simpler to write.

## Nested if

`if` blocks can contain other `if` blocks:

```python
age = 20
has_ticket = True

if age >= 18:
    if has_ticket:
        print("Entry permitted.")
    else:
        print("No ticket.")
else:
    print("Must be 18 or older.")
```

```output
Entry permitted.
```

Nesting works but can get hard to read. When you have more than two levels of nesting, consider restructuring — often the nested conditions can be combined with `and`.

```check
What does this print?

    score = 95
    if score >= 50:
        print("pass")
    elif score >= 90:
        print("excellent")

- [x] `pass` :: The first true branch wins and the rest are skipped. 95 >= 50, so `elif` never runs. Check the highest threshold first.
- [ ] `excellent` :: `elif` is only tried when every branch above it was false, and `score >= 50` was true.
- [ ] `pass` then `excellent` :: An `if`/`elif` chain runs at most one branch.
```

## Challenge: classify_bmi

Now that you have `if`, return to the BMI from Level 7.

Write a function `classify_bmi(bmi_value)` that returns:
- `"Underweight"` if BMI is below 18.5
- `"Normal"` if BMI is 18.5 to below 25.0
- `"Overweight"` if BMI is 25.0 to below 30.0
- `"Obese"` if BMI is 30.0 or above

Use `if` / `elif` / `else`. The conditions must be checked in order from lowest to highest — once you know the BMI is not below 18.5, you do not need to check `>= 18.5` again in the next branch.

```challenge
def classify_bmi(bmi_value):
    pass
```

```hint
Start with `if bmi_value < 18.5: return "Underweight"`.
---
Each `elif` only runs when the branches above were false, so the next one only needs `bmi_value < 25.0`.
---
`if bmi_value < 18.5: return "Underweight"`, `elif bmi_value < 25.0: return "Normal"`, `elif bmi_value < 30.0: return "Overweight"`, `else: return "Obese"`, each on its own indented lines.
```

```test
assert classify_bmi(17.0) == "Underweight"
assert classify_bmi(22.0) == "Normal"
assert classify_bmi(27.5) == "Overweight"
assert classify_bmi(35.0) == "Obese"
assert classify_bmi(18.5) == "Normal"
assert classify_bmi(25.0) == "Overweight"
```

## Challenge: ticket_price

A cinema charges by age: under 5 go free, 5 to 17 pay 8, 65 and over pay 9, and everyone else pays 12. Write `ticket_price(age)` that returns the price. The tests check the ages right at each boundary, where off-by-one mistakes hide.

```challenge
def ticket_price(age):
    pass
```

```hint
Order the branches by age: under 5 first, then under 18, then 65 and over.
---
"5 to 17" is `age < 18` once you know `age >= 5`. "65 and over" is `age >= 65`.
---
`if age < 5: return 0`, `elif age < 18: return 8`, `elif age >= 65: return 9`, `else: return 12`
```

```test
assert ticket_price(4) == 0
assert ticket_price(5) == 8
assert ticket_price(17) == 8
assert ticket_price(18) == 12
assert ticket_price(64) == 12
assert ticket_price(65) == 9
```
