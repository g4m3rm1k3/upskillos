---
series: cpp-fundamentals
level: 3
title: Arrays & Pointers
lang: cpp
---

# Arrays & Pointers

An array in C++ is a fixed-size block of memory holding elements of the same type, stored contiguously — one after another, no gaps. A pointer is a variable that stores a memory address. These two concepts are closely tied: when you use an array's name in an expression, it converts to a pointer to its first element. Understanding pointers is the key to understanding C++ — and to understanding what higher-level languages hide from you.

## Declaring and Using Arrays

```cpp
#include <iostream>
using namespace std;

int main() {
    int scores[5] = {88, 92, 75, 95, 83};

    cout << scores[0] << endl;
    cout << scores[4] << endl;
    cout << scores[5] << endl;  // undefined behaviour — past the end

    int total = 0;
    for (int i = 0; i < 5; i++) {
        total += scores[i];
    }
    cout << "Total: " << total << endl;

    return 0;
}
```

```text
88
83
(unpredictable — reading past the array)
Total: 433
```

`int scores[5]` — declares an array of 5 `int` values. The size `5` must be a compile-time constant.
`{88, 92, 75, 95, 83}` — an **initialiser list** that fills the array.
`scores[0]` — indices are zero-based, as in Python and JavaScript.

`scores[5]` — **undefined behaviour**: there is no element at index 5 (valid indices are 0–4). C++ does not check bounds. Reading out of bounds reads whatever bytes happen to follow the array in memory — the output is unpredictable and may crash the program.

**CS lens:** Arrays are contiguous memory. `scores` is stored as 20 bytes (5 × 4 bytes per `int`) in a row. `scores[i]` is compiled to: `*(scores + i)` — start at the base address of `scores`, advance `i × sizeof(int)` bytes, and read. This is O(1) index access. Python lists store pointers to objects, not the objects themselves; C++ arrays store the objects directly.

## Pointers — Variables That Store Addresses

A pointer stores the memory address of another variable. `&variable` gives the address of a variable; `*pointer` dereferences a pointer (reads the value at that address):

```cpp
#include <iostream>
using namespace std;

int main() {
    int temperature = 22;
    int* ptr = &temperature;

    cout << temperature << endl;
    cout << &temperature << endl;
    cout << ptr << endl;
    cout << *ptr << endl;

    *ptr = 30;
    cout << temperature << endl;

    return 0;
}
```

```text
22
(a memory address, e.g. 0x7ffee4b3c3ac)
(same memory address)
22
30
```

`int* ptr` — declares a pointer to `int`. The `*` is part of the type, not the name.
`&temperature` — the **address-of** operator. Returns the memory address where `temperature` is stored.
`*ptr` — the **dereference** operator. Reads (or writes) the value at the address `ptr` holds.
`*ptr = 30` — writes `30` to the address `ptr` points to. Since `ptr` holds `&temperature`, this changes `temperature`.

**Step through this in CodeLens** (the **🔬 Trace in CodeLens** button above the example, in the desktop app). Watch `ptr` hold a hex address, and watch `temperature` change to `30` when `*ptr = 30` executes.

## Arrays Decay to Pointers

An array is not a pointer, but its name converts (**decays**) to a pointer to its first element almost everywhere you use it:

```cpp
#include <iostream>
using namespace std;

int main() {
    int numbers[4] = {10, 20, 30, 40};
    int* p = numbers;

    cout << *p     << endl;
    cout << *(p+1) << endl;
    cout << *(p+2) << endl;

    p++;
    cout << *p << endl;

    return 0;
}
```

```output
10
20
30
20
```

`int* p = numbers` — `numbers` decays to a pointer to its first element. `p` holds the address of `numbers[0]`.
`*(p+1)` — pointer arithmetic: add 1 to the pointer (advances by `sizeof(int)` = 4 bytes), then dereference. Reads `numbers[1]`.
`p++` — advances the pointer to the next element. `*p` is now `numbers[1]` = 20.

**CS lens:** This is why `scores[i]` and `*(scores + i)` are identical — the compiler generates the same machine code for both. Array indexing in C++ is just syntactic sugar for pointer arithmetic.

```check
`int a[5];` What does reading `a[5]` do?
- [ ] Returns 0 :: Nothing guarantees that.
- [x] It's undefined behaviour: the valid indexes are 0 to 4, and C++ doesn't check :: It may print garbage, crash, or seem to work and break something else.
- [ ] Throws an out-of-range exception :: Raw arrays never check bounds.
```

```check
Inside `void f(int arr[])`, why can't `sizeof(arr) / sizeof(arr[0])` tell you the length?
- [x] The array decays to a pointer when passed, so `sizeof(arr)` is the size of a pointer, not of the array :: That's why array functions take the size as a separate parameter.
- [ ] `sizeof` doesn't work on ints :: It works on any type.
- [ ] It does tell you the length :: Only where the array was declared, not inside the function.
```

## Passing Arrays to Functions

Arrays are always passed by pointer. The function receives the address of the first element:

```cpp
#include <iostream>
using namespace std;

int arraySum(int arr[], int size) {
    int total = 0;
    for (int i = 0; i < size; i++) {
        total += arr[i];
    }
    return total;
}

int main() {
    int values[5] = {1, 2, 3, 4, 5};
    cout << arraySum(values, 5) << endl;
    return 0;
}
```

```output
15
```

`int arr[]` in the parameter is equivalent to `int* arr`. The size is passed separately because the pointer alone carries no length information — there is no `.length` property.

**SE lens:** This is one of C++'s most common sources of bugs: passing an array without its size, or passing the wrong size. The standard library's `std::vector` (covered in Level 7) solves this by bundling the data and its size together. In modern C++, raw arrays are rarely used in new code.

## Challenge: array_max

Write `int arrayMax(int arr[], int size)`: the largest element. `size` is at least 1.

The classic bug is starting the running maximum at 0: for an array of only negative numbers, 0 "wins" although it isn't even in the array. Start from the first element instead.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`int best = arr[0];`, then loop from index 1.
---
`for (int i = 1; i < size; i++) if (arr[i] > best) best = arr[i];`
---
Use `<` in the loop condition: `i <= size` reads past the end.
```

```challenge
int arrayMax(int arr[], int size) {
    // TODO: replace this placeholder
    return 0;
}
```

```test
int a[] = {3, 9, 2, 7};
int negatives[] = {-5, -2, -9};
int single[] = {42};
int last[] = {1, 2, 3, 100};
assert arrayMax(a, 4) == 9 && arrayMax(single, 1) == 42
assert arrayMax(negatives, 3) == -2
assert arrayMax(last, 4) == 100 && arrayMax(last, 3) == 3
int big[1000];
for (int i = 0; i < 1000; i++) big[i] = (i * 37) % 1000 - 500;
assert arrayMax(big, 1000) == 499
```

```solution
int arrayMax(int arr[], int size) {
    int best = arr[0];
    for (int i = 1; i < size; i++) {
        if (arr[i] > best) best = arr[i];
    }
    return best;
}
```

## Challenge: reverse_in_place

Write `void reverseArray(int arr[], int size)`: reverse the array **in place**, so the caller's array changes. (Arrays are passed as a pointer to their first element, so the function writes straight into the caller's memory.)

Swap the first and last, then the second and second-to-last, and stop at the middle. Going all the way to the end swaps every pair twice and puts the array back as it was. Sizes 0 and 1 are fine: nothing to do.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Two indexes: `i` from the front and `j = size - 1 - i` from the back.
---
Loop while `i < size / 2`. For an odd size the middle element stays where it is.
---
Swap with a temporary: `int t = arr[i]; arr[i] = arr[j]; arr[j] = t;`.
```

```challenge
void reverseArray(int arr[], int size) {
    // TODO
}
```

```test
int even[] = {1, 2, 3, 4};
reverseArray(even, 4);
assert even[0] == 4 && even[1] == 3 && even[2] == 2 && even[3] == 1
int odd[] = {1, 2, 3, 4, 5};
reverseArray(odd, 5);
assert odd[0] == 5 && odd[2] == 3 && odd[4] == 1
int one[] = {7};
reverseArray(one, 1);
int partial[] = {1, 2, 3, 4, 5};
reverseArray(partial, 3);
assert one[0] == 7 && partial[0] == 3 && partial[2] == 1 && partial[3] == 4
int none[] = {9};
reverseArray(none, 0);
assert none[0] == 9
```

```solution
void reverseArray(int arr[], int size) {
    for (int i = 0; i < size / 2; i++) {
        int j = size - 1 - i;
        int t = arr[i];
        arr[i] = arr[j];
        arr[j] = t;
    }
}
```

## Challenge: find_value

Write `int* findValue(int* arr, int size, int target)`: return a **pointer to** the first element equal to `target`, or `nullptr` when there isn't one.

Returning a pointer lets the caller do two things with the answer: work out the index by pointer subtraction (`found - arr`), and change the element through it (`*found = 0`).

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Loop over the indexes; when `arr[i] == target`, return `&arr[i]` (or `arr + i`, the same address).
---
After the loop, `return nullptr;`.
---
Return the **first** match: return as soon as you find one.
```

```challenge
int* findValue(int* arr, int size, int target) {
    // TODO
    return nullptr;
}
```

```test
int a[] = {4, 8, 7, 1, 7};
int* hit = findValue(a, 5, 7);
assert hit != nullptr && hit - a == 2
*hit = 70;
assert a[2] == 70 && a[4] == 7
assert findValue(a, 5, 99) == nullptr && findValue(a, 0, 4) == nullptr
assert findValue(a, 5, 4) == a && findValue(a, 5, 1) == a + 3
```

```solution
int* findValue(int* arr, int size, int target) {
    for (int i = 0; i < size; i++) {
        if (arr[i] == target) return &arr[i];
    }
    return nullptr;
}
```
