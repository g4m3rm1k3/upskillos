---
series: dsa-python
level: 3
title: Stacks
lang: python
---

# Stacks

You type a sentence, delete a word, make a title bold. Then you press Undo three times. The editor takes back the bold, then the deletion, then the sentence: the **last** thing you did comes back **first**.

That order has a name: last in, first out, or LIFO. A list that you only touch at one end is called a *stack*. Think of a pile of plates. You put a plate on top, and you take a plate from the top.

## A list used at one end

In Python, a list is already a good stack. `append` pushes, `pop` takes the top one off, and `stack[-1]` looks without taking. All three are O(1), because nothing has to shift.

```python
text = ""
history = []                  # what the text was before each change

def change(new_text):
    global text
    history.append(text)      # push
    text = new_text

def undo():
    global text
    if history:               # nothing to undo is not an error
        text = history.pop()  # take the top one off

change("Hello")
change("Hello world")
change("Hello wor")
undo()
print(repr(text), history)
undo()
undo()
undo()
print(repr(text), history)
```

```output
'Hello world' ['', 'Hello']
'' []
```

`if history:` is false for an empty list. Popping from an empty list raises an `IndexError`, so almost every stack algorithm needs this question somewhere.

## Python runs on a stack

When a function calls another, Python must remember where to continue. It pushes a *frame*, with the local variables and the place to return to. When the function returns, its frame is popped.

```python
depth = []

def enter(name):
    depth.append(name)
    print(" > ".join(depth))

def boil():
    enter("boil")
    depth.pop()

def cook():
    enter("cook")
    boil()
    depth.pop()

def dinner():
    enter("dinner")
    cook()
    depth.pop()

dinner()
print(depth)
```

```output
dinner
dinner > cook
dinner > cook > boil
[]
```

The function called last finishes first. That's why a traceback lists functions in this order, and why endless recursion ends in a `RecursionError`: the stack got too high.

```check
You push 1, 2, 3, pop once, push 4, then pop everything that's left. In what order do the numbers come out, starting with the first pop?
- [ ] 1, 2, 3, 4 :: That's the order in which they went in. It would be a queue (level 4).
- [ ] 4, 3, 2, 1 :: That would be right if nothing had been popped before the 4 arrived.
- [x] 3, 4, 2, 1 :: Right. 3 was on top at the first pop. Then 4 goes on top of 2, so out come 4, 2, 1.
- [ ] 3, 1, 2, 4 :: After 3 comes off, the most recent item is taken each time: 4, then 2, then 1.
```

## Things that must close in reverse order

Brackets nest: the one opened last must be closed first. Whenever you meet a problem where **the most recent open thing has to be finished before the older ones**, use a stack.

A counter is not enough. In `(]` there is one opening and one closing bracket, and it's still wrong. In `([)]` even each kind is balanced. Only the order gives it away, and the order is what the stack remembers.

## Challenge: balanced parentheses

An editor should tell people where their brackets go wrong. Write `check_brackets(code)`:

- return `None` if every bracket is closed correctly
- return the **position** of the first closing bracket that doesn't match
- if only unclosed brackets are left at the end, return the position of the **last** one that was opened

The brackets are `()`, `[]` and `{}`. Skip all other characters.

```challenge
def check_brackets(code):
    pass
```

```hint
Push something for each opening bracket. To report a position later, what do you have to push besides the bracket?
---
A dict of partners keeps the code short: `partner = {")": "(", "]": "[", "}": "{"}`. Then `char in partner` means "a closing bracket", and `char in partner.values()` means "an opening bracket".
---
At a closing bracket: if the stack is empty or its top isn't the partner, return the position. After the loop, a stack that isn't empty holds the unclosed ones, and the last opened is on top.
```

```test
assert check_brackets("f(a[0], {b: (c)})") == None
assert check_brackets("([)]") == 2
assert check_brackets("a)") == 1
assert check_brackets("x = (1 + [2") == 9
assert check_brackets("") == None
assert check_brackets("(()") == 0
```

```solution
def check_brackets(code):
    partner = {")": "(", "]": "[", "}": "{"}
    stack = []
    for position, char in enumerate(code):
        if char in partner.values():
            stack.append((char, position))
        elif char in partner:
            if not stack or stack[-1][0] != partner[char]:
                return position
            stack.pop()
    return stack[-1][1] if stack else None
```

## Values that wait for their turn

How does a calculator work out `2 + 3 * 4`? First it turns it into an order without brackets or priorities, where each operator comes *after* its two values:

```text
2 + 3 * 4      becomes    2 3 4 * +
(2 + 3) * 4    becomes    2 3 + 4 *
```

This is called *reverse Polish notation*, RPN. Python itself does something close to it. You can see it with the `dis` module, which shows the small steps your code is turned into: push a value, push a value, apply an operator.

To work out RPN, values wait on a stack until an operator needs them. For `2 3 4 * +`:

```text
read   stack afterwards
2      2
3      2 3
4      2 3 4
*      2 12          4 and 3 come off, 12 goes on
+      14            12 and 2 come off, 14 goes on
```

Watch the order for `-` and `/`. The value that comes off **first** is the **right** one. In `10 4 -`, the 4 is on top, and the answer is 6 and not −6.

## Challenge: evaluate RPN expression

Write `eval_rpn(tokens)` for a list of strings such as `["2", "3", "4", "*", "+"]`.

- The operators are `+`, `-`, `*` and `/`. Division is Python's `/`, so results may be floats.
- Every other token is a whole number, and may be negative: `"-11"`.
- Raise `ValueError("bad expression")` when an operator finds fewer than two values, or when there isn't exactly one value left at the end.

```challenge
def eval_rpn(tokens):
    pass
```

```hint
Go through the tokens. A number is pushed. An operator pops two values and pushes one.
---
Pop in the right order: `right = stack.pop()`, then `left = stack.pop()`, then calculate `left - right`.
---
Two places need the error: before popping (`if len(stack) < 2`) and at the end (`if len(stack) != 1`).
```

```test
assert eval_rpn(["2", "3", "4", "*", "+"]) == 14
assert eval_rpn(["10", "4", "-"]) == 6 and eval_rpn(["1", "4", "/"]) == 0.25
assert eval_rpn(["-11", "2", "*", "5", "+"]) == -17
assert error_from(eval_rpn, ["1", "+"]) == "ValueError: bad expression"
assert error_from(eval_rpn, ["1", "2"]) == "ValueError: bad expression"
assert error_from(eval_rpn, []) == "ValueError: bad expression"
```

```solution
def eval_rpn(tokens):
    stack = []
    for token in tokens:
        if token not in ("+", "-", "*", "/"):
            stack.append(int(token))
            continue
        if len(stack) < 2:
            raise ValueError("bad expression")
        right = stack.pop()
        left = stack.pop()
        if token == "+":
            stack.append(left + right)
        elif token == "-":
            stack.append(left - right)
        elif token == "*":
            stack.append(left * right)
        else:
            stack.append(left / right)
    if len(stack) != 1:
        raise ValueError("bad expression")
    return stack[0]
```

## A stack of unanswered questions

For each day, when is the next **warmer** day? The simple way looks ahead from each day until it finds one: O(n²) in the worst case.

Turn it around. Keep the days that are *still waiting* for an answer on a stack. When a warm day arrives, it answers every waiting day that is colder, and those come off.

```python
def next_warmer(temps):
    answer = [None] * len(temps)
    waiting = []                          # positions with no answer yet
    for today, temp in enumerate(temps):
        while waiting and temps[waiting[-1]] < temp:
            answer[waiting.pop()] = today
        waiting.append(today)
        print(today, temp, "waiting:", [temps[i] for i in waiting])
    return answer

print(next_warmer([20, 17, 15, 18, 25, 19]))
```

```output
0 20 waiting: [20]
1 17 waiting: [20, 17]
2 15 waiting: [20, 17, 15]
3 18 waiting: [20, 18]
4 25 waiting: [25]
5 19 waiting: [25, 19]
[4, 3, 3, 4, None, None]
```

Look at the waiting temperatures. They always go down (or stay equal) from left to right. A stack that keeps its items in order like this is called a *monotonic stack*. Because the coldest waiting day is on top, we can stop at the first one that isn't colder.

There is a loop inside a loop. Is it O(n²)? No. Count the pushes and pops: each day is pushed once, and popped at most once. That's at most 2n operations in all: O(n). **Count what happens to each item over the whole run, not how deep the loops are nested.** It's the same amortised thinking as for `append` in level 0.

```check
In `next_warmer`, the last day is very hot and all n − 1 earlier days are waiting. The inner `while` runs n − 1 times that day. Why is the whole function still O(n)?
- [ ] Because that only happens rarely, and Big-O looks at typical cases :: Big-O can describe the worst case, and this function is O(n) in the worst case too.
- [x] Because each day can be popped only once in the whole run :: Right. One expensive day is paid for by all the days on which nothing was popped.
- [ ] Because popping from a stack is free :: Each pop costs a step. What matters is that there can't be more than n of them altogether.
- [ ] It isn't: that day makes it O(n²) :: One day with n − 1 steps adds n − 1 to the total. It would be O(n²) if *every* day could cost that much.
```

## Challenge: smallest number left

A display shows a number, such as `"1432219"`. You must delete exactly `k` digits, so that the number that remains is as **small** as possible. The digits keep their order.

Write `smallest_left(digits, k)`. It takes a string and returns a string without leading zeros. If nothing remains, return `"0"`. `k` is never more than the number of digits.

Example: `smallest_left("1432219", 3)` is `"1219"`.

```challenge
def smallest_left(digits, k):
    return digits
```

```hint
The leftmost digits count most. When a small digit arrives and there is a bigger one just before it, deleting the bigger one makes the number smaller.
---
Keep the chosen digits on a stack: `while k > 0 and stack and stack[-1] > digit:` pop, and lower `k` by one. Then push the digit.
---
If you still have deletions left at the end (as in "12345"), the digits only go up, so cut from the end: `stack[:len(stack) - k]`. Then `"".join(...).lstrip("0") or "0"`.
```

```test
assert smallest_left("1432219", 3) == "1219"
assert smallest_left("10200", 1) == "200"
assert smallest_left("12345", 2) == "123" and smallest_left("1123", 1) == "112"
assert smallest_left("10", 2) == "0" and smallest_left("100", 1) == "0"
assert smallest_left("7733", 0) == "7733"
assert smallest_left("7733", 1) == "733" and smallest_left("5517", 2) == "17"
```

```solution
def smallest_left(digits, k):
    stack = []
    for digit in digits:
        while k > 0 and stack and stack[-1] > digit:
            stack.pop()
            k -= 1
        stack.append(digit)
    stack = stack[:len(stack) - k]
    return "".join(stack).lstrip("0") or "0"
```

## When to reach for a stack

- Something opened last must be closed first: brackets, HTML tags, nested function calls.
- You need to go back the way you came: undo, a maze, the Back button.
- You ask for the *next bigger* or *previous smaller* item for every position.
- You want to write a recursive algorithm without recursion (level 7).

**Common mistakes**

- Popping or reading `stack[-1]` without first asking if the stack is empty.
- Forgetting to look at what's left on the stack at the end. `"(("` never hits a wrong closing bracket.
- Taking the two values for `-` or `/` in the wrong order.

**Debug tip:** print the whole stack after every step, next to the item just read. One look at those lines usually shows the first step that went wrong.
