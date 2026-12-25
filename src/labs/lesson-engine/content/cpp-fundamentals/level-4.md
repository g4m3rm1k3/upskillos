---
series: cpp-fundamentals
level: 4
title: References & Pass-by-Reference
lang: cpp
---

# References & Pass-by-Reference

C++ has two ways to make a variable refer to something else: **references** and **pointers**. A reference is an alias — another name for an existing variable. Once bound, a reference cannot be rebound to a different variable, and it can never be null. This lesson covers references, the critical difference between pass-by-value and pass-by-reference, and when to use each.

## References — Aliases for Variables

A reference is declared with `&` after the type:

```cpp
#include <iostream>
using namespace std;

int main() {
    int original = 10;
    int& ref = original;

    cout << original << endl;
    cout << ref      << endl;

    ref = 99;

    cout << original << endl;
    cout << ref      << endl;

    return 0;
}
```

```output
10
10
99
99
```

`int& ref = original` — `ref` is a reference to `original`. Both names refer to the same memory location. Changing `ref` changes `original`, and vice versa.

A reference **must** be initialised at declaration — `int& ref;` is a compile error. A reference cannot be reseated: after `int& ref = original`, you cannot make `ref` refer to a different variable.

**CS lens:** A reference is not a separate variable. The compiler typically implements it as a pointer behind the scenes, but the syntax makes it invisible: you do not use `*` to dereference a reference, and you do not use `&` to get its address (doing so gives you the address of the original variable, not the reference itself). References are "pointer arithmetic you cannot do accidentally."

## Pass-by-Value vs Pass-by-Reference

By default, C++ passes arguments **by value** — the function gets a copy:

```cpp
#include <iostream>
using namespace std;

void doubleIt_value(int x) {
    x *= 2;
    cout << "Inside (value): " << x << endl;
}

void doubleIt_ref(int& x) {
    x *= 2;
    cout << "Inside (ref): " << x << endl;
}

int main() {
    int a = 5;
    doubleIt_value(a);
    cout << "After value: " << a << endl;

    int b = 5;
    doubleIt_ref(b);
    cout << "After ref: " << b << endl;

    return 0;
}
```

```output
Inside (value): 10
After value: 5
Inside (ref): 10
After ref: 10
```

`doubleIt_value(int x)` — `x` is a copy. Changing `x` does not affect `a` at the call site.
`doubleIt_ref(int& x)` — `x` is an alias for the caller's variable. Changing `x` changes `b` at the call site.

**Step into both calls in CodeLens** (the **🔬 Trace in CodeLens** button above the example, in the desktop app). In `doubleIt_value`, `x` is a separate variable from `a`. In `doubleIt_ref`, `x` refers to the same address as `b` — watch `b` change in the caller's frame as `x` is modified.

## Returning Multiple Values via Reference Parameters

A function can return only one value. References let a function produce multiple outputs:

```cpp
#include <iostream>
using namespace std;

void minMax(int arr[], int size, int& minOut, int& maxOut) {
    minOut = arr[0];
    maxOut = arr[0];
    for (int i = 1; i < size; i++) {
        if (arr[i] < minOut) minOut = arr[i];
        if (arr[i] > maxOut) maxOut = arr[i];
    }
}

int main() {
    int values[] = {4, 2, 9, 1, 7};
    int lo, hi;
    minMax(values, 5, lo, hi);
    cout << "Min: " << lo << endl;
    cout << "Max: " << hi << endl;
    return 0;
}
```

```output
Min: 1
Max: 9
```

`int& minOut, int& maxOut` — the function writes its results into the caller's variables `lo` and `hi` directly.

**SE lens:** This pattern is common in C-style APIs (and older C++ code). Modern C++ often uses `std::pair` or structured return types instead. But the reference pattern is important to recognise because you will encounter it in system libraries and legacy code.

## const References — Read Without Copying

Passing a large object by value copies every byte. Passing by `const` reference avoids the copy and prevents modification:

```cpp
#include <iostream>
#include <string>
using namespace std;

void printLength(const string& s) {
    cout << s.length() << endl;
}

int main() {
    string message = "Hello, references!";
    printLength(message);
    return 0;
}
```

```output
18
```

`string` (from `#include <string>`) is C++'s text type; Level 7 covers it in full. Here it stands for any object that is expensive to copy.

`const string& s` — the function can read `s` but cannot modify it (attempting to assign to `s` is a compile error). No copy is made — the function operates directly on the caller's string in memory.

**SE lens:** `const&` is the idiomatic way to pass any object you do not intend to modify and do not want to copy. The rule of thumb: pass built-in types (`int`, `double`, etc.) by value (they are small); pass objects and arrays by `const&` (they may be large).

```check
`int a = 1, b = 2; int& r = a; r = b;` What are `a`, `b` and `r` afterwards?
- [x] `a` is 2, `b` is 2, `r` still refers to `a` :: `r = b` assigns b's value through r into a; a reference can never be re-pointed at another variable.
- [ ] `r` now refers to `b`, and `a` is still 1 :: References can't be reseated; that's a pointer behaviour.
- [ ] It doesn't compile :: It compiles; it just doesn't do what it looks like.
```

```check
Why write `void print(const string& s)` instead of `void print(string s)`?
- [ ] It's required for strings :: Both forms compile.
- [x] It avoids copying the string, and `const` promises the function won't change the caller's string :: Cheap to call, and safe.
- [ ] It makes the string mutable :: `const` does the opposite.
```

## Pointers vs References

Both references and pointers can alias another variable. The differences:

```text
Reference:        int& r = x;     Must be initialised; cannot be null; no reseating
Pointer:          int* p = &x;    Can be null; can be reseated; must dereference with *
```

Use a reference when the alias will always refer to a valid object and will never change what it refers to. Use a pointer when null is a valid state (e.g., "no result found"), or when you need to change what the pointer points to.

## Challenge: swap

Write `void swap(int& a, int& b)` that exchanges the values of `a` and `b` through the references, so the caller's variables change.

One more case to get right: `swap(x, x)`, where both references refer to the **same** variable, must leave `x` unchanged. (The well-known XOR trick without a temporary turns `x` into 0 in exactly that case.)

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`a` and `b` are other names for the caller's variables: assigning to them assigns to the originals.
---
Use a temporary: `int t = a; a = b; b = t;`. It's correct for every input, including the same variable twice.
---
Avoid `a ^= b; b ^= a; a ^= b;`: when `a` and `b` are the same variable, the first step sets it to 0.
```

```challenge
void swap(int& a, int& b) {
    // TODO
}
```

```test
int x = 3, y = 7;
swap(x, y);
assert x == 7 && y == 3
int m = -5, n = 5;
swap(m, n);
assert m == 5 && n == -5
int same = 42;
swap(same, same);
assert same == 42
int big = 2147483647, small = -2147483647;
swap(big, small);
assert big == -2147483647 && small == 2147483647
```

```solution
void swap(int& a, int& b) {
    int t = a;
    a = b;
    b = t;
}
```

## Challenge: min_max_out

Return two results at once through reference parameters. Write `void minMax(const int arr[], int size, int& minOut, int& maxOut)`:

- Set `minOut` and `maxOut` to the smallest and largest elements.
- If `size` is 0 there's no answer: leave both outputs exactly as they were.
- `const int arr[]` promises not to change the array.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Return early when `size == 0`, before touching the outputs.
---
Start both from `arr[0]` and walk the rest once, updating whichever applies.
---
Work in local variables and assign `minOut` and `maxOut` at the end, or assign them directly: both are fine.
```

```challenge
void minMax(const int arr[], int size, int& minOut, int& maxOut) {
    // TODO
}
```

```test
int values[] = {4, -2, 9, 0, 9};
int lo = 100, hi = -100;
minMax(values, 5, lo, hi);
assert lo == -2 && hi == 9
int single[] = {7};
minMax(single, 1, lo, hi);
assert lo == 7 && hi == 7
int untouchedLo = 11, untouchedHi = 22;
minMax(values, 0, untouchedLo, untouchedHi);
assert untouchedLo == 11 && untouchedHi == 22
int negatives[] = {-8, -3, -12};
minMax(negatives, 3, lo, hi);
assert lo == -12 && hi == -3
```

```solution
void minMax(const int arr[], int size, int& minOut, int& maxOut) {
    if (size == 0) return;
    int lo = arr[0];
    int hi = arr[0];
    for (int i = 1; i < size; i++) {
        if (arr[i] < lo) lo = arr[i];
        if (arr[i] > hi) hi = arr[i];
    }
    minOut = lo;
    maxOut = hi;
}
```

## Challenge: safe_divide

A function that can fail returns `bool` for success and its results through references. Write `bool safeDivide(int a, int b, int& quotient, int& remainder)`:

- Division by zero is impossible: return `false` and leave both outputs unchanged.
- One more `int` division overflows: the smallest `int` (`-2147483647 - 1`) divided by `-1` would be 2,147,483,648, one more than the largest `int`. Return `false` for that too.
- Otherwise set `quotient = a / b` and `remainder = a % b` and return `true`. C++ division truncates toward zero, so `-7 / 2` is `-3` and `-7 % 2` is `-1`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Check the two failure cases first and `return false;` before assigning anything.
---
The smallest int: `a == -2147483647 - 1 && b == -1`. (`-2147483648` as a literal is parsed as minus a number too big for `int`.)
---
Then assign the outputs and `return true;`.
```

```challenge
bool safeDivide(int a, int b, int& quotient, int& remainder) {
    // TODO
    return false;
}
```

```test
int q = 0, r = 0;
assert safeDivide(17, 5, q, r) && q == 3 && r == 2
assert safeDivide(-7, 2, q, r) && q == -3 && r == -1
assert safeDivide(7, -2, q, r) && q == -3 && r == 1
q = 99; r = 98;
assert !safeDivide(5, 0, q, r) && q == 99 && r == 98
assert !safeDivide(-2147483647 - 1, -1, q, r) && q == 99 && safeDivide(-2147483647 - 1, 1, q, r) && q == -2147483647 - 1
```

```solution
bool safeDivide(int a, int b, int& quotient, int& remainder) {
    if (b == 0) return false;
    if (a == -2147483647 - 1 && b == -1) return false;
    quotient = a / b;
    remainder = a % b;
    return true;
}
```
