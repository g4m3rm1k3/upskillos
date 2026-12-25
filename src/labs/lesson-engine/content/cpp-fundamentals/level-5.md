---
series: cpp-fundamentals
level: 5
title: Structs
lang: cpp
---

# Structs

A struct groups related data under a single name. Where an array holds multiple values of the same type, a struct holds values of different types that belong together — the name, age, and score of a student; the x, y coordinates of a point. Structs are C++'s most important tool for modelling real-world entities, and they are the conceptual foundation of classes.

## Defining and Using a Struct

```cpp
#include <iostream>
using namespace std;

struct Point {
    double x;
    double y;
};

int main() {
    Point p1;
    p1.x = 3.0;
    p1.y = 4.0;

    Point p2 = {1.0, 2.0};

    cout << p1.x << ", " << p1.y << endl;
    cout << p2.x << ", " << p2.y << endl;

    return 0;
}
```

```output
3, 4
1, 2
```

`struct Point { ... };` — defines a new type named `Point`. The semicolon after the closing brace is required. Fields (`x`, `y`) are declared inside with their types.

`Point p1;` — declares a variable of type `Point`. Fields are uninitialised (undefined values) unless initialised.
`p1.x = 3.0;` — accesses the `x` field of `p1` with the **dot operator** `.`.
`Point p2 = {1.0, 2.0};` — **aggregate initialisation**: sets `x = 1.0`, `y = 2.0` in declaration order.

**CS lens:** A struct is a contiguous block of memory. A `Point` with two `double` fields occupies 16 bytes (2 × 8 bytes). `p1.x` is at offset 0; `p1.y` is at offset 8. The compiler calculates field offsets at compile time — field access is O(1) and involves no lookup at runtime.

## Structs in Functions

Structs can be passed to and returned from functions:

```cpp
#include <iostream>
#include <cmath>
using namespace std;

struct Point {
    double x;
    double y;
};

double distance(Point a, Point b) {
    double dx = b.x - a.x;
    double dy = b.y - a.y;
    return sqrt(dx * dx + dy * dy);
}

Point midpoint(Point a, Point b) {
    Point mid;
    mid.x = (a.x + b.x) / 2.0;
    mid.y = (a.y + b.y) / 2.0;
    return mid;
}

int main() {
    Point origin = {0.0, 0.0};
    Point corner = {3.0, 4.0};

    cout << "Distance: " << distance(origin, corner) << endl;

    Point mid = midpoint(origin, corner);
    cout << "Midpoint: " << mid.x << ", " << mid.y << endl;

    return 0;
}
```

```output
Distance: 5
Midpoint: 1.5, 2
```

`#include <cmath>` — includes the C math library, which provides `sqrt`.

Structs are passed **by value** by default: `distance` receives copies of `a` and `b`. For large structs, use `const Point&` to avoid copying (as with `string` in Level 4).

`return mid;` — returns a copy of the local `Point`. The caller receives a complete copy of the struct's fields.

## Arrays of Structs

Structs compose naturally with arrays to model collections of records:

```cpp
#include <iostream>
using namespace std;

struct Student {
    int id;
    double gpa;
};

double averageGpa(Student students[], int count) {
    double total = 0.0;
    for (int i = 0; i < count; i++) {
        total += students[i].gpa;
    }
    return total / count;
}

int main() {
    Student roster[3] = {
        {101, 3.8},
        {102, 3.2},
        {103, 3.9},
    };

    cout << "Average GPA: " << averageGpa(roster, 3) << endl;
    cout << "First student ID: " << roster[0].id << endl;

    return 0;
}
```

```output
Average GPA: 3.63333
First student ID: 101
```

`Student roster[3] = { {101, 3.8}, ... }` — an array of three `Student` structs, each initialised with an inner initialiser list.

`students[i].gpa` — index into the array to get a `Student`, then use `.` to access its `gpa` field. The two operators combine: `[]` first, then `.`.

```check
`Point p = {1, 2}; Point q = p; q.x = 10;` What is `p.x`?
- [x] Still 1: assigning a struct copies all its fields, so `q` is a separate copy :: Structs have value semantics, like `int`.
- [ ] 10, because `q` refers to `p` :: Only a reference (`Point& q = p`) would do that.
- [ ] It doesn't compile :: Copying structs is allowed.
```

```check
With `Point* ptr = &p;`, what is `ptr->x`?
- [ ] The address of `x` :: That would be `&ptr->x`.
- [x] The same as `(*ptr).x`: follow the pointer, then take the field :: The arrow is shorthand for exactly that.
- [ ] A compile error: pointers have no fields :: The arrow operator is how you reach them.
```

## Structs with Pointers — The Arrow Operator

When accessing a struct through a pointer, use `->` instead of `.`:

```cpp
#include <iostream>
using namespace std;

struct Point {
    double x;
    double y;
};

void moveRight(Point* p, double amount) {
    p->x += amount;
}

int main() {
    Point pt = {1.0, 2.0};
    moveRight(&pt, 5.0);
    cout << pt.x << ", " << pt.y << endl;
    return 0;
}
```

```output
6, 2
```

`p->x` is equivalent to `(*p).x` — dereference the pointer, then access the field. The `->` operator combines both steps. Pointers to structs arise constantly in data structures such as linked lists and trees, where each struct points to the next.

**SE lens:** Choosing between `.` and `->` is just a question of whether you have the struct itself (`pt.x`) or a pointer to the struct (`p->x`). The compiler tells you if you use the wrong one — it is a type error.

## Challenge: temperature_stats

Define a struct `TempRecord` with two fields, `double high` and `double low`. Write `TempRecord weekStats(double highs[], double lows[], int days)`: the highest of all the highs and the lowest of all the lows. `days` is at least 1.

Start from the first day's values, not from `{0.0, 0.0}`: in a week where every high is below zero, 0 would win although it was never measured.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`TempRecord result = {highs[0], lows[0]};`, then loop from day 1.
---
Update `result.high` when `highs[i]` is greater, `result.low` when `lows[i]` is smaller.
---
Return the struct: `return result;` copies it out to the caller.
```

```challenge
struct TempRecord {
    double high;
    double low;
};

TempRecord weekStats(double highs[], double lows[], int days) {
    TempRecord result = {0.0, 0.0};
    // TODO
    return result;
}
```

```test
double highs[] = {21.5, 25.0, 19.0, 30.2, 22.0};
double lows[] = {10.0, 12.5, 8.1, 15.0, 9.9};
TempRecord week = weekStats(highs, lows, 5);
assert week.high == 30.2 && week.low == 8.1
double coldHighs[] = {-3.0, -1.5, -7.0};
double coldLows[] = {-10.0, -8.0, -15.5};
TempRecord cold = weekStats(coldHighs, coldLows, 3);
assert cold.high == -1.5 && cold.low == -15.5
double warmHighs[] = {30.0};
double warmLows[] = {20.0};
TempRecord one = weekStats(warmHighs, warmLows, 1);
assert one.high == 30.0 && one.low == 20.0
assert weekStats(highs, lows, 2).high == 25.0 && weekStats(highs, lows, 2).low == 10.0
```

```solution
struct TempRecord {
    double high;
    double low;
};

TempRecord weekStats(double highs[], double lows[], int days) {
    TempRecord result = {highs[0], lows[0]};
    for (int i = 1; i < days; i++) {
        if (highs[i] > result.high) result.high = highs[i];
        if (lows[i] < result.low) result.low = lows[i];
    }
    return result;
}
```

## Challenge: point_geometry

Define `struct Point { double x; double y; };` and three functions:

- `double distance(const Point& a, const Point& b)`: the straight-line distance, `sqrt(dx * dx + dy * dy)`.
- `Point midpoint(const Point& a, const Point& b)`: the point halfway between, as a new `Point`.
- `void translate(Point& p, double dx, double dy)`: move `p` itself by `(dx, dy)`.

Notice the parameter types: `const Point&` to read without copying, `Point&` to change the caller's point.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`sqrt` comes from `<cmath>`, which the test program includes.
---
`return {(a.x + b.x) / 2, (a.y + b.y) / 2};` builds and returns a `Point`.
---
`translate` changes the fields through the reference: `p.x += dx; p.y += dy;`.
```

```challenge
struct Point {
    double x;
    double y;
};

double distance(const Point& a, const Point& b) {
    // TODO
    return 0;
}

Point midpoint(const Point& a, const Point& b) {
    // TODO
    return {0, 0};
}

void translate(Point& p, double dx, double dy) {
    // TODO
}
```

```test
Point origin = {0, 0};
Point corner = {3, 4};
assert distance(origin, corner) == 5 && distance(corner, origin) == 5 && distance(corner, corner) == 0
assert fabs(distance({-1, -1}, {1, 1}) - sqrt(8.0)) < 1e-12
Point mid = midpoint(origin, corner);
assert mid.x == 1.5 && mid.y == 2 && midpoint({-2, 6}, {2, -6}).x == 0
Point moving = {1, 1};
translate(moving, 2.5, -4);
assert moving.x == 3.5 && moving.y == -3 && corner.x == 3
```

```solution
struct Point {
    double x;
    double y;
};

double distance(const Point& a, const Point& b) {
    double dx = b.x - a.x;
    double dy = b.y - a.y;
    return sqrt(dx * dx + dy * dy);
}

Point midpoint(const Point& a, const Point& b) {
    return {(a.x + b.x) / 2, (a.y + b.y) / 2};
}

void translate(Point& p, double dx, double dy) {
    p.x += dx;
    p.y += dy;
}
```

## Challenge: class_results

Arrays of structs are how C programs kept tables. Define `struct Student { string name; int score; };` and write:

- `int topStudentIndex(const Student students[], int count)`: the index of the highest score; on a tie, the **first** of them. `-1` when `count` is 0.
- `double averageScore(const Student students[], int count)`: the mean score as a `double` (`0` when `count` is 0). Watch the integer division.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
For the top student, remember the index of the best so far, starting at 0, and replace it only when a score is strictly greater: that keeps the first on a tie.
---
For the average, add the scores into an `int` or `long long` and divide by `static_cast<double>(count)`.
---
Check `count == 0` first in both functions.
```

```challenge
struct Student {
    string name;
    int score;
};

int topStudentIndex(const Student students[], int count) {
    // TODO
    return -1;
}

double averageScore(const Student students[], int count) {
    // TODO
    return 0;
}
```

```test
Student group[] = {{"Ada", 88}, {"Bo", 95}, {"Cy", 72}, {"Di", 95}};
assert topStudentIndex(group, 4) == 1 && group[topStudentIndex(group, 4)].name == "Bo"
assert topStudentIndex(group, 1) == 0 && topStudentIndex(group, 0) == -1
assert averageScore(group, 4) == 87.5 && averageScore(group, 0) == 0
Student pair[] = {{"Ed", 1}, {"Fi", 2}};
assert averageScore(pair, 2) == 1.5 && topStudentIndex(pair, 2) == 1
Student low[] = {{"Gu", -5}, {"Ha", -2}};
assert topStudentIndex(low, 2) == 1 && averageScore(low, 2) == -3.5
```

```solution
struct Student {
    string name;
    int score;
};

int topStudentIndex(const Student students[], int count) {
    if (count == 0) return -1;
    int best = 0;
    for (int i = 1; i < count; i++) {
        if (students[i].score > students[best].score) best = i;
    }
    return best;
}

double averageScore(const Student students[], int count) {
    if (count == 0) return 0;
    long long total = 0;
    for (int i = 0; i < count; i++) total += students[i].score;
    return total / static_cast<double>(count);
}
```
