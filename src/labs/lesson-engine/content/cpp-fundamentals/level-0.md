---
series: cpp-fundamentals
level: 0
title: Types, Variables, and main()
lang: cpp
---

# Types, Variables, and main()

C++ is a statically-typed, compiled language. Every variable must have its type declared before use, and the type is checked at compile time — before the program ever runs. This makes C++ strict and verbose compared to Python or JavaScript, but it also makes it fast: the compiler knows the exact memory layout of every variable and can generate optimal machine code.

This lesson teaches the structure of a C++ program, the basic value types, and how to print output.

## The Shape of Every C++ Program

```cpp
#include <iostream>
using namespace std;

int main() {
    cout << "Hello, C++" << endl;
    return 0;
}
```

```output
Hello, C++
```

`#include <iostream>` — includes the Input/Output stream library. Without it, `cout` does not exist. `#include` is a preprocessor directive — it runs before compilation and pastes the contents of the named header into the file.

`using namespace std;` — makes all names from the `std` (standard) namespace available without the `std::` prefix. `cout` is actually `std::cout`; `endl` is `std::endl`.

`int main()` — the entry point. Every C++ program must have exactly one `main` function. `int` means it returns an integer. `return 0` signals success to the operating system; any other value signals failure.

`cout << "Hello, C++" << endl;` — sends output to the console. `<<` is the **stream insertion operator**: it pushes data into the output stream `cout` (character output). `endl` ends the line and flushes the buffer.

**CS lens:** Unlike Python and JavaScript, C++ programs are **compiled** before running. The compiler (`g++`, `clang++`) reads your source code, checks types, and produces a binary executable. The executable runs directly on the CPU — no interpreter, no virtual machine. This is why C++ programs are typically 10–100× faster than equivalent Python programs for CPU-intensive work.

## Fundamental Types

C++ has several built-in types, each with a fixed size in memory:

```cpp
#include <iostream>
using namespace std;

int main() {
    int age = 28;
    double temperature = 36.6;
    bool isActive = true;
    char grade = 'A';

    cout << age << endl;
    cout << temperature << endl;
    cout << isActive << endl;
    cout << grade << endl;

    return 0;
}
```

```output
28
36.6
1
A
```

`int` — a 32-bit signed integer. Range: −2,147,483,648 to 2,147,483,647. Declared as `int name = value;`.
`double` — a 64-bit floating-point number (double-precision IEEE 754). Use for decimals.
`bool` — true or false. Printed as `1` (true) or `0` (false) by `cout` unless formatted otherwise.
`char` — a single character, stored as a 1-byte integer (the ASCII code). `'A'` is the char literal for A.

**Step through this in CodeLens** (the **🔬 Trace in CodeLens** button above the example, in the desktop app). Watch each variable appear as its declaration line executes. The debugger shows `isActive` as `true`: it is `cout` that prints a `bool` as `1`.

**CS lens:** The type determines memory size. `int` uses 4 bytes; `double` uses 8 bytes; `bool` uses 1 byte; `char` uses 1 byte. The compiler uses these sizes to calculate where each variable lives in memory (its **address**). Python hides all of this — every Python int is actually a heap-allocated object with 28+ bytes of overhead regardless of the value's size.

## const — A Value That Cannot Change

`const` before a type declaration makes the variable read-only after initialisation:

```cpp
#include <iostream>
using namespace std;

int main() {
    const double PI = 3.14159265;
    const int DAYS_IN_WEEK = 7;

    double radius = 5.0;
    double area = PI * radius * radius;

    cout << "Area: " << area << endl;
    cout << "Weeks: " << 14 / DAYS_IN_WEEK << endl;

    return 0;
}
```

```output
Area: 78.5398
Weeks: 2
```

`const double PI = 3.14159265;` — `PI` cannot be reassigned. Any attempt raises a compile error. Convention: `const` names use ALL_CAPS with underscores.

`14 / DAYS_IN_WEEK` — integer division: `14 / 7` → `2`. When both operands are `int`, division produces an `int` (truncated, not rounded). `14 / 8` → `1`, not `1.75`.

```check
What does `cout << 7 / 2;` print in C++?
- [x] `3`: both operands are `int`, so the division is integer division and the fraction is dropped :: Write `7 / 2.0` or cast one side to `double` to get `3.5`.
- [ ] `3.5` :: That's what you'd get if either side were a `double`.
- [ ] `4` :: Integer division truncates toward zero; it doesn't round.
```

```check
`const double PI = 3.14159;` then `PI = 3.0;`. What happens?
- [ ] PI becomes 3.0 :: `const` forbids exactly that.
- [x] The program doesn't compile: assigning to a `const` is a compile-time error :: The mistake is caught before the program ever runs.
- [ ] It compiles but crashes when run :: The compiler stops it first.
```

## Arithmetic Operators

```cpp
#include <iostream>
using namespace std;

int main() {
    int a = 17;
    int b = 5;

    cout << a + b << endl;   // addition
    cout << a - b << endl;   // subtraction
    cout << a * b << endl;   // multiplication
    cout << a / b << endl;   // integer division
    cout << a % b << endl;   // remainder (modulo)

    double x = 17.0;
    double y = 5.0;
    cout << x / y << endl;   // floating-point division
    return 0;
}
```

```output
22
12
85
3
2
3.4
```

`%` — the **modulo operator**. `17 % 5` → `2` because `17 = 3 × 5 + 2`. Used for: checking divisibility (`n % 2 == 0` means even), wrapping indices, extracting digits.

`17 / 5` → `3` (integer division truncates toward zero).
`17.0 / 5.0` → `3.4` (floating-point division because both operands are `double`).

## Challenge: circle_stats

Write two functions that use one shared constant, `const double PI = 3.14159;` (already in the starter):

- `double circleArea(double radius)`: `PI * radius * radius`.
- `double circleCircumference(double radius)`: `2 * PI * radius`.

The tests call them with whole and fractional radii, so the parameter must be a `double`: an `int` parameter would silently turn `0.5` into `0`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Each function is one `return` statement.
---
Keep the `double` parameter types from the starter; changing them to `int` truncates `0.5` to `0` before your code even runs.
---
`return PI * radius * radius;` and `return 2 * PI * radius;`.
```

```challenge
const double PI = 3.14159;

double circleArea(double radius) {
    // TODO
    return 0;
}

double circleCircumference(double radius) {
    // TODO
    return 0;
}
```

```test
assert fabs(circleArea(7.0) - 153.93791) < 1e-6
assert fabs(circleCircumference(7.0) - 43.98226) < 1e-6
assert fabs(circleArea(0.5) - 0.7853975) < 1e-9 && fabs(circleArea(2.5) - 19.6349375) < 1e-9
assert circleArea(0) == 0 && circleCircumference(0) == 0
assert fabs(circleCircumference(1) - 6.28318) < 1e-9 && fabs(circleCircumference(0.25) - 1.570795) < 1e-9
```

```solution
const double PI = 3.14159;

double circleArea(double radius) {
    return PI * radius * radius;
}

double circleCircumference(double radius) {
    return 2 * PI * radius;
}
```

## Challenge: average_and_convert

Two classic traps with `int`. Write:

- `double average3(int a, int b, int c)`: the exact average, fraction included. The values can be as large as 2,000,000,000 each, and three of those added together don't fit in an `int` (its maximum is 2,147,483,647). Do the sum in `double`.
- `double toFahrenheit(int celsius)`: `celsius * 9 / 5 + 32`, exactly. In integer arithmetic `9 / 5` is `1`, so 1 °C would come out as 33 instead of 33.8.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Integer division happens whenever **both** sides are integers. Make one side a `double`: `9.0 / 5.0`, or `/ 3.0`.
---
`a + b + c` is computed as an `int` before the division, so it can overflow first. Convert before adding: `static_cast<double>(a) + b + c`.
---
`return (static_cast<double>(a) + b + c) / 3.0;` and `return celsius * 9.0 / 5.0 + 32;`.
```

```challenge
double average3(int a, int b, int c) {
    // TODO
    return 0;
}

double toFahrenheit(int celsius) {
    // TODO
    return 0;
}
```

```test
assert fabs(average3(1, 2, 2) - 5.0 / 3.0) < 1e-12 && average3(3, 3, 3) == 3
assert fabs(average3(-1, 0, 0) + 1.0 / 3.0) < 1e-12
assert average3(2000000000, 2000000000, 2000000000) == 2000000000.0
assert fabs(toFahrenheit(37) - 98.6) < 1e-9 && toFahrenheit(-40) == -40 && toFahrenheit(100) == 212
assert fabs(toFahrenheit(1) - 33.8) < 1e-9 && fabs(toFahrenheit(-1) - 30.2) < 1e-9
```

```solution
double average3(int a, int b, int c) {
    return (static_cast<double>(a) + b + c) / 3.0;
}

double toFahrenheit(int celsius) {
    return celsius * 9.0 / 5.0 + 32;
}
```
