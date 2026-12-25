---
series: cpp-fundamentals
level: 1
title: Control Flow
lang: cpp
---

# Control Flow

A program that executes the same instructions every time it runs cannot make decisions. Control flow — `if`, `while`, and `for` — gives a program the ability to choose different paths and repeat work. These constructs exist in every general-purpose language; in C++ they use braces to delimit blocks and require explicit types for loop variables.

## if / else if / else

```cpp
#include <iostream>
using namespace std;

int main() {
    int score = 73;

    if (score >= 90) {
        cout << "A" << endl;
    } else if (score >= 80) {
        cout << "B" << endl;
    } else if (score >= 70) {
        cout << "C" << endl;
    } else {
        cout << "F" << endl;
    }

    return 0;
}
```

```output
C
```

`if (condition) { body }` — evaluates the condition. If `true`, executes the body. The braces `{ }` delimit the block; they are required when the body has more than one statement, and are a good habit always.

Conditions use comparison operators:
```text
==    equal to
!=    not equal to
>     greater than
<     less than
>=    greater than or equal to
<=    less than or equal to
&&    logical AND (both true)
||    logical OR (either true)
!     logical NOT (negates)
```

**CS lens:** In C++, any non-zero integer is truthy and `0` is falsy — the same rule as C. `if (n)` is true whenever `n` is not zero. You will see this written in real code, but `if (n != 0)` says what it means.

## while Loops

```cpp
#include <iostream>
using namespace std;

int main() {
    int count = 1;

    while (count <= 5) {
        cout << count << " ";
        count++;
    }

    cout << endl;
    return 0;
}
```

```output
1 2 3 4 5 
```

`count++` — post-increment: equivalent to `count = count + 1`. `++count` (pre-increment) also adds 1 but returns the incremented value rather than the original.

The while loop checks the condition before each iteration. When `count` reaches `6`, `count <= 5` is false and the loop stops.

**Step through this in CodeLens** (the **🔬 Trace in CodeLens** button above the example, in the desktop app). Watch `count` increase on each iteration.

## for Loops

```cpp
#include <iostream>
using namespace std;

int main() {
    int sum = 0;

    for (int i = 1; i <= 10; i++) {
        sum += i;
    }

    cout << "Sum 1..10: " << sum << endl;
    return 0;
}
```

```output
Sum 1..10: 55
```

`for (initialisation; condition; update)` — three parts separated by semicolons:
- `int i = 1` — runs once before the loop starts; declares the loop variable
- `i <= 10` — checked before each iteration
- `i++` — runs after each iteration

`sum += i` — shorthand for `sum = sum + i`. Similar shorthands: `-=`, `*=`, `/=`, `%=`.

`i` is scoped to the `for` loop — it does not exist after the loop ends. Attempting to use `i` after the loop is a compile error.

## Nested Loops — Multiplication Table

```cpp
#include <iostream>
using namespace std;

int main() {
    for (int row = 1; row <= 3; row++) {
        for (int col = 1; col <= 3; col++) {
            cout << row * col;
            if (col < 3) cout << "\t";
        }
        cout << endl;
    }
    return 0;
}
```

```output
1	2	3
2	4	6
3	6	9
```

`"\t"` — a tab character. A backslash inside quotes starts an **escape sequence**: two characters in the source that stand for one character that is hard to type. `\t` is a tab, `\n` a newline, `\\` a backslash and `\"` a double quote. Used here for alignment.

**CS lens:** Nested loops multiply complexity. If the outer loop runs `m` times and the inner loop runs `n` times, the body executes `m × n` times — O(m × n). For the 3×3 table: 9 iterations. For an n×n table: n² iterations. This is why nested loops over large data sets are often too slow.

```check
How many times does `for (int i = 0; i < 5; i++)` run its body?
- [x] 5 times, with `i` = 0, 1, 2, 3, 4 :: It stops as soon as `i < 5` is false, so 5 itself never runs.
- [ ] 6 times :: That would need `i <= 5`.
- [ ] 4 times :: Counting from 0 to 4 is five values.
```

```check
Inside a loop, what's the difference between `break` and `continue`?
- [ ] They do the same thing :: One ends the loop, the other only the current pass.
- [x] `break` leaves the loop entirely; `continue` skips the rest of this pass and goes on with the next one :: In a `for` loop, `continue` still runs the update (`i++`).
- [ ] `continue` restarts the loop from the first value :: It moves on to the next value.
```

## break and continue

`break` exits the loop immediately. `continue` skips to the next iteration:

```cpp
#include <iostream>
using namespace std;

int main() {
    for (int i = 0; i < 10; i++) {
        if (i == 7) break;
        if (i % 2 == 0) continue;
        cout << i << " ";
    }
    cout << endl;
    return 0;
}
```

```output
1 3 5 
```

When `i == 7`, `break` exits. Even numbers hit `continue` and skip `cout`. Only odd numbers below 7 reach `cout`.

## Challenge: sum_of_odds

Write `long long sumOfOdds(int from, int to)`: the sum of the odd numbers from `from` to `to`, both included.

- An empty range (`from > to`) sums to 0.
- Negative numbers count too: from -3 to -1 the odd numbers are -3 and -1. Careful: in C++ `-3 % 2` is `-1`, not `1`, so test for odd with `n % 2 != 0`.
- From 1 to 100,000 the answer is 2,500,000,000, which doesn't fit in an `int`: keep the running total in a `long long`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A `for` loop from `from` to `to` with `<=`, adding when `n % 2 != 0`.
---
Declare the total as `long long sum = 0;`. An `int` total silently wraps around past 2,147,483,647.
---
`n % 2 == 1` misses every negative odd number, because their remainder is `-1`.
```

```challenge
long long sumOfOdds(int from, int to) {
    // TODO
    return 0;
}
```

```test
assert sumOfOdds(1, 100) == 2500 && sumOfOdds(1, 1) == 1 && sumOfOdds(2, 2) == 0
assert sumOfOdds(5, 1) == 0
assert sumOfOdds(-3, -1) == -4 && sumOfOdds(-5, 5) == 0
assert sumOfOdds(1, 100000) == 2500000000LL
assert sumOfOdds(10, 15) == 39 && sumOfOdds(-7, -7) == -7
```

```solution
long long sumOfOdds(int from, int to) {
    long long sum = 0;
    for (int n = from; n <= to; n++) {
        if (n % 2 != 0) sum += n;
    }
    return sum;
}
```

## Challenge: collatz_steps

The Collatz rule: if `n` is even, halve it; if it's odd, make it `3n + 1`. Every starting number anyone has tried eventually reaches 1. Write `int collatzSteps(int n)`: how many steps it takes to reach 1.

- `collatzSteps(1)` is 0; `collatzSteps(6)` is 8 (6, 3, 10, 5, 16, 8, 4, 2, 1).
- For `n < 1` return `-1`: the rule isn't defined there, and the loop would never end.
- The values along the way get much bigger than the start: from 837,799 they pass 2,900,000,000. Do the arithmetic in a `long long`.

You don't know in advance how many steps there are, which is exactly when a `while` loop is the right tool.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Copy `n` into `long long value = n;` and loop `while (value != 1)`.
---
Inside the loop: `value = (value % 2 == 0) ? value / 2 : 3 * value + 1;` and count the step.
---
Check `n < 1` first and return `-1`, before the loop.
```

```challenge
int collatzSteps(int n) {
    // TODO
    return 0;
}
```

```test
assert collatzSteps(1) == 0 && collatzSteps(2) == 1 && collatzSteps(6) == 8
assert collatzSteps(27) == 111
assert collatzSteps(837799) == 524
assert collatzSteps(0) == -1 && collatzSteps(-5) == -1
assert collatzSteps(7) == 16 && collatzSteps(97) == 118
```

```solution
int collatzSteps(int n) {
    if (n < 1) return -1;
    long long value = n;
    int steps = 0;
    while (value != 1) {
        value = (value % 2 == 0) ? value / 2 : 3 * value + 1;
        steps++;
    }
    return steps;
}
```

## Challenge: fizz_buzz

Write two functions:

- `string fizzBuzz(int n)`: `"FizzBuzz"` if `n` is divisible by both 3 and 5, else `"Fizz"` if by 3, else `"Buzz"` if by 5, else the number as text (`to_string(n)`). Zero and negative numbers follow the same rules: 0 is divisible by everything.
- `string fizzBuzzLine(int from, int to)`: the results from `from` to `to`, separated by single spaces: `fizzBuzzLine(1, 5)` is `"1 2 Fizz 4 Buzz"`. An empty range gives `""`.

The order of the `if` tests matters: check the combined case first.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`if (n % 15 == 0)` (or `n % 3 == 0 && n % 5 == 0`) must come before the single checks, or 15 stops at `"Fizz"`.
---
Build the line with a loop, adding a space **before** every item except the first.
---
`string line = ""; for (int n = from; n <= to; n++) { if (n > from) line += " "; line += fizzBuzz(n); }`.
```

```challenge
string fizzBuzz(int n) {
    // TODO
    return "";
}

string fizzBuzzLine(int from, int to) {
    // TODO
    return "";
}
```

```test
assert fizzBuzz(15) == "FizzBuzz" && fizzBuzz(9) == "Fizz" && fizzBuzz(10) == "Buzz" && fizzBuzz(7) == "7"
assert fizzBuzz(0) == "FizzBuzz" && fizzBuzz(-3) == "Fizz" && fizzBuzz(-7) == "-7"
assert fizzBuzzLine(1, 5) == "1 2 Fizz 4 Buzz"
assert fizzBuzzLine(14, 16) == "14 FizzBuzz 16" && fizzBuzzLine(3, 3) == "Fizz"
assert fizzBuzzLine(5, 4) == ""
```

```solution
string fizzBuzz(int n) {
    if (n % 15 == 0) return "FizzBuzz";
    if (n % 3 == 0) return "Fizz";
    if (n % 5 == 0) return "Buzz";
    return to_string(n);
}

string fizzBuzzLine(int from, int to) {
    string line = "";
    for (int n = from; n <= to; n++) {
        if (n > from) line += " ";
        line += fizzBuzz(n);
    }
    return line;
}
```
