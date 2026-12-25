---
series: cpp-fundamentals
level: 2
title: Functions
lang: cpp
---

# Functions

A function in C++ must declare its return type before the name, and each parameter's type before its name. This is how the compiler knows, before the program runs, the type of every value passed in and returned at each call, and rejects a call that doesn't match. The return type and parameter types form the function's **signature**, which is checked at every call.

## Declaring and Calling Functions

In C++, a function must be declared before it is called. The simplest approach: define the function above `main`:

```cpp
#include <iostream>
using namespace std;

double celsiusToFahrenheit(double celsius) {
    return celsius * 9.0 / 5.0 + 32.0;
}

int main() {
    cout << celsiusToFahrenheit(0.0)   << endl;
    cout << celsiusToFahrenheit(100.0) << endl;
    cout << celsiusToFahrenheit(37.0)  << endl;
    return 0;
}
```

```output
32
212
98.6
```

`double celsiusToFahrenheit(double celsius)` — the function signature: return type `double`, name `celsiusToFahrenheit`, one parameter of type `double` named `celsius`.

`return celsius * 9.0 / 5.0 + 32.0;` — computes the expression and returns the result. Execution returns to the call site. Anything after `return` in the same block is unreachable.

**CS lens:** Each call to `celsiusToFahrenheit` creates a stack frame containing the local copy of `celsius`. This copy is separate from any variable at the call site — changing `celsius` inside the function would not change anything outside. This is **pass by value**: the function receives a copy of the argument.

## Multiple Parameters and Return Types

```cpp
#include <iostream>
using namespace std;

int clamp(int value, int minimum, int maximum) {
    if (value < minimum) return minimum;
    if (value > maximum) return maximum;
    return value;
}

int main() {
    cout << clamp(5, 0, 10)  << endl;
    cout << clamp(-3, 0, 10) << endl;
    cout << clamp(15, 0, 10) << endl;
    return 0;
}
```

```output
5
0
10
```

Multiple parameters are separated by commas. Each has its own type declaration.

`return` may appear at multiple points in a function. The first `return` reached ends the function. The remaining `if` branches are not checked.

## void — Functions That Return Nothing

`void` as a return type means the function produces no value:

```cpp
#include <iostream>
using namespace std;

void printSeparator(int width) {
    for (int i = 0; i < width; i++) {
        cout << "-";
    }
    cout << endl;
}

int main() {
    printSeparator(20);
    cout << "Result: 42" << endl;
    printSeparator(20);
    return 0;
}
```

```output
--------------------
Result: 42
--------------------
```

`void` functions exist purely for their side effects (output, file writes, state changes). They may use `return;` (no value) to exit early, or simply run to the closing brace.

## Function Overloading

C++ allows multiple functions with the same name, as long as their parameter types differ:

```cpp
#include <iostream>
using namespace std;

double square(double x) {
    return x * x;
}

int square(int x) {
    return x * x;
}

int main() {
    cout << square(4)   << endl;
    cout << square(4.5) << endl;
    return 0;
}
```

```output
16
20.25
```

The compiler selects the correct version based on the argument type at the call site. `square(4)` calls the `int` version; `square(4.5)` calls the `double` version.

**SE lens:** Overloading lets you provide the same conceptual operation for different types without forcing the caller to use a different name. It is one reason C++ can feel more ergonomic than C (which has no overloading and requires names like `sqrtf` vs `sqrt` vs `sqrtl`).

```check
`void addOne(int x) { x = x + 1; }` is called as `addOne(n)` with `n == 5`. What is `n` afterwards?
- [x] Still 5: the function received a copy of `n` and changed only the copy :: That's pass-by-value, C++'s default. References (next levels) change this.
- [ ] 6 :: Only a reference or pointer parameter could change the caller's variable.
- [ ] It doesn't compile :: It compiles; it just doesn't do what the name says.
```

```check
Can two overloads differ **only** in their return type, like `int parse(string)` and `double parse(string)`?
- [ ] Yes, the compiler picks by what you assign the result to :: The call `parse("3")` looks the same either way.
- [x] No: overloads are chosen by their parameter types; a return type alone can't tell them apart, so it's a compile error :: Give them different names or parameter lists.
- [ ] Yes, but only for numeric types :: The rule has no such exception.
```

## Forward Declarations

If a function is defined after `main`, add a **forward declaration** (prototype) before `main`:

```cpp
#include <iostream>
using namespace std;

int factorial(int n);   // forward declaration

int main() {
    cout << factorial(5) << endl;
    cout << factorial(0) << endl;
    return 0;
}

int factorial(int n) {
    int result = 1;
    for (int i = 2; i <= n; i++) {
        result *= i;
    }
    return result;
}
```

```output
120
1
```

`int factorial(int n);` — a prototype: the signature followed by a semicolon, no body. Tells the compiler what the function looks like so it can type-check calls before seeing the definition.

## Challenge: is_prime

Write `bool isPrime(int n)`: true when `n` is greater than 1 and has no divisor other than 1 and itself.

- Negative numbers, 0 and 1 are not prime.
- Speed matters: the tests include 2,147,483,647, the largest `int`, which is prime. Trying every divisor up to `n - 1` would take billions of steps. A divisor bigger than the square root always pairs with one smaller than it, so stop once `d * d > n`.
- Careful near the top of the range: `d * d` can overflow an `int` before it gets bigger than `n`. Compute it as a `long long`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Rule out `n < 2` first.
---
Loop `for (int d = 2; (long long)d * d <= n; d++)` and return false as soon as `n % d == 0`.
---
Use `<=`, not `<`: with `<`, perfect squares like 9, 25 and 49 slip through as "prime".
```

```challenge
bool isPrime(int n) {
    // TODO: replace this placeholder
    return false;
}
```

```test
assert !isPrime(-7) && !isPrime(0) && !isPrime(1)
assert isPrime(2) && isPrime(3) && isPrime(97)
assert !isPrime(4) && !isPrime(9) && !isPrime(25) && !isPrime(49)
int primesBelow100 = 0;
for (int i = 0; i < 100; i++) if (isPrime(i)) primesBelow100++;
assert primesBelow100 == 25
assert isPrime(2147483647) && !isPrime(2147483646) && isPrime(1000003)
```

```solution
bool isPrime(int n) {
    if (n < 2) return false;
    for (int d = 2; (long long)d * d <= n; d++) {
        if (n % d == 0) return false;
    }
    return true;
}
```

## Challenge: gcd_lcm

Write `int gcd(int a, int b)` and `int lcm(int a, int b)`.

- `gcd`: the greatest common divisor, always zero or positive, for any signs. Use Euclid's method: replace `(a, b)` with `(b, a % b)` until `b` is 0. `gcd(0, 0)` is 0, `gcd(0, 5)` is 5, `gcd(-12, 18)` is 6.
- `lcm`: the least common multiple, zero or positive; `lcm(0, x)` is 0. Compute it as `a / gcd(a, b) * b`, **not** `a * b / gcd(a, b)`: for `lcm(60000, 50000)` the product 3,000,000,000 overflows an `int`, though the answer, 300,000, fits.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Euclid: `while (b != 0) { int r = a % b; a = b; b = r; }`, then `a` is the answer (made non-negative).
---
Take absolute values first (`abs` from the standard library) so signs can't leak into the result.
---
For `lcm`, return 0 if either is 0; otherwise `abs(a) / gcd(a, b) * abs(b)`. Dividing first keeps the numbers small.
```

```challenge
int gcd(int a, int b) {
    // TODO
    return 0;
}

int lcm(int a, int b) {
    // TODO
    return 0;
}
```

```test
assert gcd(1071, 462) == 21 && gcd(12, 18) == 6 && gcd(17, 5) == 1
assert gcd(0, 5) == 5 && gcd(5, 0) == 5 && gcd(0, 0) == 0
assert gcd(-12, 18) == 6 && gcd(12, -18) == 6 && gcd(-12, -18) == 6
assert lcm(4, 6) == 12 && lcm(21, 6) == 42 && lcm(0, 7) == 0 && lcm(-4, 6) == 12
assert lcm(60000, 50000) == 300000 && lcm(7, 7) == 7
```

```solution
int gcd(int a, int b) {
    a = abs(a);
    b = abs(b);
    while (b != 0) {
        int r = a % b;
        a = b;
        b = r;
    }
    return a;
}

int lcm(int a, int b) {
    if (a == 0 || b == 0) return 0;
    return abs(a) / gcd(a, b) * abs(b);
}
```

## Challenge: clamp_overloads

Write two **overloads** of `clampValue`, one for `int` and one for `double`:

- `int clampValue(int value, int low, int high)`
- `double clampValue(double value, double low, double high)`

Each returns `low` if `value` is below it, `high` if above, otherwise `value`. If `low > high`, throw `invalid_argument("low is greater than high")`.

The compiler picks the overload from the argument types: `clampValue(0.25, 0.0, 1.0)` must call the `double` version. With only the `int` one, 0.25 would quietly become 0.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Two functions with the same name and different parameter types: that's all overloading is.
---
Check `low > high` first and `throw invalid_argument("low is greater than high");` (from `<stdexcept>`, which the test program includes).
---
Then `if (value < low) return low; if (value > high) return high; return value;` in both.
```

```challenge
int clampValue(int value, int low, int high) {
    // TODO
    return 0;
}
```

```test
assert clampValue(5, 0, 10) == 5 && clampValue(-3, 0, 10) == 0 && clampValue(12, 0, 10) == 10
assert clampValue(0.25, 0.0, 1.0) == 0.25 && clampValue(2.5, 0.0, 1.0) == 1.0 && clampValue(-0.5, 0.0, 1.0) == 0.0
assert clampValue(10, 0, 10) == 10 && clampValue(0, 0, 10) == 0
assert [&]() { try { clampValue(1, 5, 0); return false; } catch (const invalid_argument&) { return true; } }() && [&]() { try { clampValue(1.0, 5.0, 0.0); return false; } catch (const invalid_argument&) { return true; } }()
assert clampValue(7, 7, 7) == 7 && clampValue(1e9, -1.5, 2.5) == 2.5
```

```solution
int clampValue(int value, int low, int high) {
    if (low > high) throw invalid_argument("low is greater than high");
    if (value < low) return low;
    if (value > high) return high;
    return value;
}

double clampValue(double value, double low, double high) {
    if (low > high) throw invalid_argument("low is greater than high");
    if (value < low) return low;
    if (value > high) return high;
    return value;
}
```
