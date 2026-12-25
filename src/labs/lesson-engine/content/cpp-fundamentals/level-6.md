---
series: cpp-fundamentals
level: 6
title: Classes & Constructors
lang: cpp
---

# Classes & Constructors

A class is a struct with functions attached to it. Those functions are called **member functions** (or methods), and they can access the class's data fields directly — without being passed them as parameters. The class also controls which parts of its data are visible from outside (public) and which are hidden (private). This combination of data and behaviour, with controlled access, is the foundation of object-oriented programming.

## Class vs Struct

In C++, `class` and `struct` are nearly identical. The only difference: members are `private` by default in a `class`, and `public` by default in a `struct`. Convention: use `struct` for plain data containers; use `class` when behaviour and encapsulation matter.

## Defining a Class

```cpp
#include <iostream>
using namespace std;

class Rectangle {
public:
    double width;
    double height;

    double area() {
        return width * height;
    }

    double perimeter() {
        return 2 * (width + height);
    }
};

int main() {
    Rectangle r;
    r.width = 5.0;
    r.height = 3.0;

    cout << "Area: "      << r.area()      << endl;
    cout << "Perimeter: " << r.perimeter() << endl;

    return 0;
}
```

```output
Area: 15
Perimeter: 16
```

`public:` — everything below this label is accessible from outside the class. Without it, members would be `private` (inaccessible from `main`).

`double area()` — a member function. Inside, `width` and `height` refer to the calling object's fields — no parameter needed.

`r.area()` — calls `area` on the object `r`. Inside the call, `width` means `r.width`.

## Constructors — Initialising Objects

A constructor is a special function that runs when an object is created. It has no return type and the same name as the class:

```cpp
#include <iostream>
using namespace std;

class Rectangle {
public:
    double width;
    double height;

    Rectangle(double w, double h) {
        width = w;
        height = h;
    }

    double area() {
        return width * height;
    }
};

int main() {
    Rectangle r(5.0, 3.0);
    cout << "Area: " << r.area() << endl;

    Rectangle unit(1.0, 1.0);
    cout << "Unit area: " << unit.area() << endl;

    return 0;
}
```

```output
Area: 15
Unit area: 1
```

`Rectangle(double w, double h)` — the constructor. Runs immediately when `Rectangle r(5.0, 3.0)` is evaluated.

`Rectangle r(5.0, 3.0)` — creates a `Rectangle` and calls the constructor with `w=5.0`, `h=3.0`.

If you define any constructor, the compiler no longer generates a default (no-argument) constructor. `Rectangle r;` would now be a compile error.

## Private Data and Encapsulation

Hiding fields as `private` forces all access through methods, which lets you enforce invariants (rules the data must satisfy):

```cpp
#include <iostream>
using namespace std;

class BankAccount {
private:
    double balance;

public:
    BankAccount(double initialBalance) {
        if (initialBalance < 0) initialBalance = 0;
        balance = initialBalance;
    }

    void deposit(double amount) {
        if (amount > 0) balance += amount;
    }

    bool withdraw(double amount) {
        if (amount > balance || amount <= 0) return false;
        balance -= amount;
        return true;
    }

    double getBalance() {
        return balance;
    }
};

int main() {
    BankAccount account(100.0);
    account.deposit(50.0);
    bool ok = account.withdraw(30.0);
    cout << "Withdrew: " << ok << endl;
    cout << "Balance: " << account.getBalance() << endl;

    bool fail = account.withdraw(500.0);
    cout << "Overdraft attempt: " << fail << endl;
    cout << "Balance: " << account.getBalance() << endl;

    return 0;
}
```

```output
Withdrew: 1
Balance: 120
Overdraft attempt: 0
Balance: 120
```

`private: double balance;` — `balance` cannot be read or written directly from outside the class. `account.balance = -999;` would be a compile error.

`getBalance()` — a **getter**: a public method that returns a private field's value (read-only access from outside).

**CS lens:** Encapsulation is an invariant enforcer. The invariant here is "balance is never negative." Every path that modifies `balance` (the constructor, `deposit`, `withdraw`) checks this before changing the value. Code outside the class cannot bypass these checks.

```check
A class has `private: int count;`. Where can `count` be used directly?
- [x] Only inside the class's own member functions :: Outside code has to go through the public methods, so the class can protect its rules.
- [ ] Anywhere in the same file :: Being in the same file grants nothing.
- [ ] Anywhere, but only for reading :: Private blocks reading too.
```

```check
When does a constructor run?
- [ ] When you call it by name, like `c.Counter()` :: Constructors aren't called like methods.
- [x] Automatically, whenever an object of the class is created :: So an object can never exist in an uninitialised state.
- [ ] Only for objects created with `new` :: Local objects get constructed too.
```

## The `this` Pointer

Inside a member function, `this` is a pointer to the current object. Use it to resolve ambiguity when parameter names shadow field names:

```cpp
#include <iostream>
using namespace std;

class Point {
public:
    double x;
    double y;

    Point(double x, double y) {
        this->x = x;
        this->y = y;
    }

    void print() {
        cout << "(" << this->x << ", " << this->y << ")" << endl;
    }
};

int main() {
    Point p(3.0, 4.0);
    p.print();
    return 0;
}
```

```text
(3, 4)
```

`this->x = x` — `this->x` is the field; the bare `x` is the parameter. Without `this->`, both would refer to the parameter and the field would remain uninitialised.

## Challenge: counter

Implement a `Counter` class:

- a private `int` field `count`, set to `0` by the constructor `Counter()`, plus a second constructor `Counter(int start)` that starts there (a negative start becomes 0);
- `void increment()` adds 1;
- `void decrement()` subtracts 1, but never below 0;
- `int getCount() const` returns the current count;
- `void reset()` sets it back to 0.

Every object has its own `count`: two counters never affect each other.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Put the field under `private:` and the methods under `public:`.
---
Use initialiser lists: `Counter() : count(0) {}` and `Counter(int start) : count(start < 0 ? 0 : start) {}`.
---
`decrement`: `if (count > 0) count--;`.
```

```challenge
class Counter {
public:
    Counter() {}
    Counter(int start) {}
    void increment() {}
    void decrement() {}
    int getCount() const { return -1; }
    void reset() {}
    // TODO: add the private field and fill in the methods
};
```

```test
Counter c;
assert c.getCount() == 0
c.increment(); c.increment(); c.increment(); c.decrement();
assert c.getCount() == 2
c.decrement(); c.decrement(); c.decrement();
assert c.getCount() == 0
Counter other(5);
Counter negative(-3);
other.increment(); c.increment();
assert other.getCount() == 6 && c.getCount() == 1 && negative.getCount() == 0
other.reset();
assert other.getCount() == 0 && c.getCount() == 1
```

```solution
class Counter {
public:
    Counter() : count(0) {}
    Counter(int start) : count(start < 0 ? 0 : start) {}

    void increment() { count++; }
    void decrement() {
        if (count > 0) count--;
    }
    int getCount() const { return count; }
    void reset() { count = 0; }

private:
    int count;
};
```

## Challenge: bank_account

A class earns its keep by protecting a rule: here, **the balance never goes negative**. Write `class BankAccount`:

- `BankAccount(const string& owner, double initial)`: throws `invalid_argument("initial balance cannot be negative")` for a negative initial balance.
- `bool deposit(double amount)`: adds a positive amount and returns `true`; a zero or negative amount changes nothing and returns `false`.
- `bool withdraw(double amount)`: takes a positive amount if the balance covers it (`true`); otherwise changes nothing (`false`).
- `double getBalance() const` and `string getOwner() const`.

Keep `owner` and `balance` private, so nothing outside can break the rule.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Validate in the constructor body after the initialiser list, and `throw` before the object is ever used.
---
`withdraw`: `if (amount <= 0 || amount > balance) return false;`. Exactly the whole balance is allowed.
---
Mark the getters `const`: they don't change the object, and `const` objects can still call them.
```

```challenge
class BankAccount {
public:
    BankAccount(const string& owner, double initial) {}
    bool deposit(double amount) { return false; }
    bool withdraw(double amount) { return false; }
    double getBalance() const { return -1; }
    string getOwner() const { return ""; }
    // TODO: private fields, and the rules above
};
```

```test
BankAccount account("Ada", 100);
assert account.getOwner() == "Ada" && account.getBalance() == 100
assert account.deposit(50) && account.getBalance() == 150 && !account.deposit(0) && !account.deposit(-20) && account.getBalance() == 150
assert !account.withdraw(200) && account.getBalance() == 150 && !account.withdraw(-5)
assert account.withdraw(150) && account.getBalance() == 0 && !account.withdraw(0.01)
assert [&]() { try { BankAccount("Bo", -1); return false; } catch (const invalid_argument&) { return true; } }() && BankAccount("Cy", 0).getBalance() == 0
```

```solution
class BankAccount {
public:
    BankAccount(const string& owner, double initial) : owner(owner), balance(initial) {
        if (initial < 0) throw invalid_argument("initial balance cannot be negative");
    }

    bool deposit(double amount) {
        if (amount <= 0) return false;
        balance += amount;
        return true;
    }

    bool withdraw(double amount) {
        if (amount <= 0 || amount > balance) return false;
        balance -= amount;
        return true;
    }

    double getBalance() const { return balance; }
    string getOwner() const { return owner; }

private:
    string owner;
    double balance;
};
```

## Challenge: chainable_rectangle

`this` is a pointer to the object a method was called on, so `*this` is the object itself. Returning it **by reference** lets calls chain: `r.scale(2).scale(1.5)` scales the same rectangle twice.

Write `class Rectangle`:

- `Rectangle(double width, double height)`: throws `invalid_argument("dimensions must be positive")` unless both are greater than 0.
- `double area() const`, `double perimeter() const`, `double getWidth() const`, `double getHeight() const`.
- `Rectangle& scale(double factor)`: multiplies both sides by `factor` (which must be positive, same exception otherwise) and returns `*this`.

If `scale` returned `Rectangle` (a copy) instead of `Rectangle&`, the second call in a chain would scale the copy, and the original would only be scaled once.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Declare the return type `Rectangle&` and end `scale` with `return *this;`.
---
Inside a member function, `width` and `this->width` are the same field; `this->` makes it explicit when a parameter has a similar name.
---
Validate `factor > 0` before changing anything.
```

```challenge
class Rectangle {
public:
    Rectangle(double width, double height) {}
    double area() const { return 0; }
    double perimeter() const { return 0; }
    double getWidth() const { return 0; }
    double getHeight() const { return 0; }
    Rectangle& scale(double factor) { return *this; }
    // TODO: private fields
};
```

```test
Rectangle r(2, 3);
assert r.area() == 6 && r.perimeter() == 10
r.scale(2).scale(1.5);
assert r.getWidth() == 6 && r.getHeight() == 9 && r.area() == 54
Rectangle& same = r.scale(1);
assert &same == &r
assert [&]() { try { Rectangle(0, 5); return false; } catch (const invalid_argument&) { return true; } }() && [&]() { try { Rectangle(4, -1); return false; } catch (const invalid_argument&) { return true; } }()
assert [&]() { try { r.scale(0); return false; } catch (const invalid_argument&) { return true; } }() && r.getWidth() == 6
```

```solution
class Rectangle {
public:
    Rectangle(double width, double height) : width(width), height(height) {
        if (width <= 0 || height <= 0) throw invalid_argument("dimensions must be positive");
    }

    double area() const { return width * height; }
    double perimeter() const { return 2 * (width + height); }
    double getWidth() const { return width; }
    double getHeight() const { return height; }

    Rectangle& scale(double factor) {
        if (factor <= 0) throw invalid_argument("dimensions must be positive");
        this->width *= factor;
        this->height *= factor;
        return *this;
    }

private:
    double width;
    double height;
};
```
