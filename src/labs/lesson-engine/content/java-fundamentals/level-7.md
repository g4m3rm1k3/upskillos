---
series: java-fundamentals
level: 7
title: Classes & Objects
lang: java
---

# Classes & Objects

Level 5 already named the split between primitives and objects; every class this course writes from here on *is* an object type — instances created with `new`, shared by reference exactly the way `Point` was in that lesson's own examples. This lesson builds the first real classes: data (fields) and behavior (methods) combined, with `private`/`public` (Level 6) controlling what's actually exposed.

## Defining a Class

```java
class Rectangle {
    double width;
    double height;

    double area() {
        return width * height;
    }

    double perimeter() {
        return 2 * (width + height);
    }
}

public class Main {
    public static void main(String[] args) {
        Rectangle r = new Rectangle();
        r.width = 5.0;
        r.height = 3.0;

        System.out.println(r.area());
        System.out.println(r.perimeter());
    }
}
```

```text
15.0
16.0
```

`class Rectangle { }` — a class declaration. A `.java` file can contain multiple classes, but only one can be `public` — which is why `Rectangle` here has no modifier at all, while `Main` does.

`double width;` — an **instance field**. Each `Rectangle` object gets its own separate `width` and `height` — creating a second `Rectangle` would give it its own pair, unrelated to `r`'s.

`new Rectangle()` — allocates a `Rectangle` on the heap and calls its constructor. No constructor is written here yet, so Java generates a default, no-argument one automatically — every field starts at its type's default value (`0.0` for `double`, per Level 2's own default-value rule for arrays, which applies to plain fields too).

`r.area()` — invokes the `area` method on `r`. Inside the method body, `width` and `height` refer to *that specific* `r`'s own fields.

## Constructors

```java
class Rectangle {
    private double width;
    private double height;

    Rectangle(double width, double height) {
        this.width = width;
        this.height = height;
    }

    double area() { return width * height; }
    String describe() { return width + "x" + height + " rectangle"; }
}

public class Main {
    public static void main(String[] args) {
        Rectangle r = new Rectangle(5.0, 3.0);
        System.out.println(r.area());
        System.out.println(r.describe());
    }
}
```

```text
15.0
5.0x3.0 rectangle
```

`private double width` — per Level 6, only `Rectangle`'s own code can reach this field directly; outside code has no way to read or write it except through methods `Rectangle` itself provides.

`Rectangle(double width, double height)` — a **constructor**: same name as the class, no return type at all (not even `void`). Writing one at all replaces Java's automatically-generated default constructor from the previous example — once any constructor is written, the free no-argument one stops existing.

`this.width = width;` — `this` refers to the object the constructor is building. The parameter `width` and the field `width` share a name on purpose (a real, common convention); without the `this.` prefix, `width = width;` would just assign the parameter to itself, leaving the actual field untouched at its default `0.0`. `this.width` unambiguously means "the field," `width` alone means "the parameter" — the same object-vs-local-copy distinction Level 5 built.

```check
`Point a = new Point(1, 2); Point b = a; b.x = 9;` What is `a.x` now?
- [x] `9`: `b = a` copies the reference, so both names point at the one object :: Only `new` makes a second object. To get an independent copy, construct one: `new Point(a.x, a.y)`.
- [ ] `1` :: That would be true for two `int` variables; a class variable holds a reference, not the object itself.
- [ ] It doesn't compile :: Assigning one variable of a class type to another is ordinary Java.
```

```check
A class declares one constructor, `Point(int x, int y)`, and no other. What does `new Point()` do?
- [ ] Builds a point at (0, 0) :: Java only supplies the no-argument constructor when a class declares no constructor at all.
- [x] It doesn't compile: once you write any constructor, the free no-argument one is gone :: Declare `Point() { this(0, 0); }` yourself if callers really need it.
- [ ] Throws `NullPointerException` when run :: The compiler rejects the call before anything runs.
```

## this and Method Chaining

```java
class Builder {
    private String result = "";

    Builder add(String text) {
        result += text;
        return this;
    }

    String build() { return result; }
}

public class Main {
    public static void main(String[] args) {
        String sentence = new Builder()
            .add("Hello")
            .add(", ")
            .add("World")
            .add("!")
            .build();
        System.out.println(sentence);
    }
}
```

```text
Hello, World!
```

`return this;` — returns a reference to the very object `add` was just called on. Since `Builder` objects are shared by reference (Level 5), this doesn't create or return a copy — it hands back the exact same `Builder`, already mutated.

`new Builder().add("Hello").add(", ")...` — this is **method chaining**: because `add` returns `this`, the next `.add(...)` can be called directly on that return value, without ever storing the `Builder` in a named variable partway through. Each call in the chain runs against the same single object, accumulating `result` one piece at a time.

## A Class Enforcing Its Own Rules

```java
class BankAccount {
    private double balance;

    BankAccount(double initialBalance) {
        this.balance = initialBalance >= 0 ? initialBalance : 0;
    }

    void deposit(double amount) {
        if (amount > 0) balance += amount;
    }

    boolean withdraw(double amount) {
        if (amount <= 0 || amount > balance) return false;
        balance -= amount;
        return true;
    }

    double getBalance() { return balance; }
}

public class Main {
    public static void main(String[] args) {
        BankAccount account = new BankAccount(100.0);
        account.deposit(50.0);
        System.out.println(account.withdraw(30.0));
        System.out.println(account.getBalance());
        System.out.println(account.withdraw(500.0));
    }
}
```

```text
true
120.0
false
```

`private double balance` — hidden the same way Level 6's `Account.balance` was; `account.balance` from `Main` would be a compile error, forcing every read and write through `BankAccount`'s own methods.

`initialBalance >= 0 ? initialBalance : 0` — the **ternary operator**: a compact `if`/`else` that produces a value rather than running a statement. Reads as "if `initialBalance >= 0`, use `initialBalance`; otherwise use `0`" — one expression instead of a four-line `if`/`else` block.

`getBalance()` — a **getter**: the standard pattern for exposing a `private` field as read-only from outside.

**SE lens:** This is **encapsulation** in practice, not just in name — the invariant "`balance` is never negative" is enforced by `BankAccount` itself, in exactly one place (the constructor's ternary, and `withdraw`'s own guard against `amount > balance`). No outside code can ever bypass those checks, because no outside code can ever touch `balance` directly. Compare this to a version with a `public double balance` field instead: nothing would stop `account.balance = -999;` from silently corrupting it anywhere in the program, and finding every place that could have caused it would mean searching the entire codebase instead of one class.

## Challenge: stack

Write a `class Stack` of `int`s backed by an array, with the array and the count kept `private`:

- `Stack(int capacity)`: a capacity of 0 or less throws `IllegalArgumentException`.
- `void push(int value)`: adds on top. Pushing onto a full stack throws `IllegalStateException`. Don't let it fail with `ArrayIndexOutOfBoundsException`, which tells the caller about your array instead of about the stack.
- `int pop()`: removes and returns the top value. `int peek()` returns it without removing it. Both throw `IllegalStateException` on an empty stack.
- `int size()` and `boolean isEmpty()`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Two fields are enough: `private final int[] items;` and `private int count;`. The next free slot is `items[count]`, and the top value is `items[count - 1]`.
---
`push`: `if (count == items.length) throw new IllegalStateException("stack is full"); items[count++] = value;`. `pop` runs the other way: check that `count > 0`, then `return items[--count];`.
---
`peek` is `pop` without the `--`. Write a private helper, `requireNotEmpty()`, so `pop` and `peek` share the same check and message.
```

```challenge
class Stack {
    // TODO: private fields, constructor, push, pop, peek, size, isEmpty
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
class Run { static boolean lifo() { Stack s = new Stack(3); s.push(10); s.push(20); s.push(30); return s.peek() == 30 && s.size() == 3 && s.pop() == 30 && s.pop() == 20 && s.size() == 1 && s.peek() == 10; } static boolean emptied() { Stack s = new Stack(2); s.push(1); s.pop(); return s.isEmpty() && s.size() == 0; } static boolean refill() { Stack s = new Stack(2); s.push(1); s.push(2); s.pop(); s.push(3); return s.pop() == 3 && s.pop() == 1 && s.isEmpty(); } }
assert Run.lifo() && Run.refill()
assert new Stack(1).isEmpty() && Run.emptied()
assert Check.throwsA(IllegalStateException.class, () -> new Stack(2).pop()) && Check.throwsA(IllegalStateException.class, () -> new Stack(2).peek())
assert Check.throwsA(IllegalStateException.class, () -> { Stack s = new Stack(1); s.push(1); s.push(2); }) && Check.throwsA(IllegalArgumentException.class, () -> new Stack(0))
assert Arrays.stream(Stack.class.getDeclaredFields()).allMatch(f -> java.lang.reflect.Modifier.isPrivate(f.getModifiers()))
```

```solution
class Stack {
    private final int[] items;
    private int count;

    Stack(int capacity) {
        if (capacity <= 0) throw new IllegalArgumentException("capacity must be positive");
        items = new int[capacity];
    }

    void push(int value) {
        if (count == items.length) throw new IllegalStateException("stack is full");
        items[count++] = value;
    }

    int pop() {
        requireNotEmpty();
        return items[--count];
    }

    int peek() {
        requireNotEmpty();
        return items[count - 1];
    }

    int size() { return count; }

    boolean isEmpty() { return count == 0; }

    private void requireNotEmpty() {
        if (count == 0) throw new IllegalStateException("stack is empty");
    }
}
```

## Challenge: bank_account

Write a `class BankAccount` that keeps money in whole cents as a `long`. A `double` can't hold 0.10 exactly, and the errors add up over thousands of deposits.

- `BankAccount(String owner)`: a `null` or blank owner throws `IllegalArgumentException`. The balance starts at 0.
- `void deposit(long cents)`: an amount of 0 or less throws `IllegalArgumentException`.
- `boolean withdraw(long cents)`: an amount of 0 or less throws `IllegalArgumentException`. If the balance is too small, return `false` and change nothing; otherwise take the money and return `true`.
- `long getBalance()` and `String getOwner()`. There is no setter for the balance: the only way to change it is through the two methods that check their input.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Fields: `private final String owner;` and `private long balance;`. `final` on `owner` means it is set once, in the constructor.
---
`owner == null || owner.isBlank()` covers both bad cases. Check `null` first, because `isBlank()` on `null` throws `NullPointerException`.
---
In `withdraw`, check the amount, then `if (cents > balance) return false;`, then subtract and return `true`. Withdrawing exactly the whole balance is allowed.
```

```challenge
class BankAccount {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
class Run { static boolean flow() { BankAccount a = new BankAccount("Ada"); a.deposit(10_000); boolean ok = a.withdraw(2_550); boolean no = a.withdraw(8_000); return ok && !no && a.getBalance() == 7_450; } static boolean exact() { BankAccount a = new BankAccount("Lin"); a.deposit(500); return a.withdraw(500) && a.getBalance() == 0 && !a.withdraw(1); } }
assert new BankAccount("Ada").getBalance() == 0 && new BankAccount("Ada").getOwner().equals("Ada")
assert Run.flow() && Run.exact()
assert Check.throwsA(IllegalArgumentException.class, () -> new BankAccount("  ")) && Check.throwsA(IllegalArgumentException.class, () -> new BankAccount(null))
assert Check.throwsA(IllegalArgumentException.class, () -> new BankAccount("A").deposit(0)) && Check.throwsA(IllegalArgumentException.class, () -> new BankAccount("A").withdraw(-5))
assert Arrays.stream(BankAccount.class.getDeclaredFields()).allMatch(f -> java.lang.reflect.Modifier.isPrivate(f.getModifiers())) && Arrays.stream(BankAccount.class.getDeclaredMethods()).noneMatch(m -> m.getName().startsWith("set"))
```

```solution
class BankAccount {
    private final String owner;
    private long balance;

    BankAccount(String owner) {
        if (owner == null || owner.isBlank()) throw new IllegalArgumentException("owner is required");
        this.owner = owner;
    }

    void deposit(long cents) {
        if (cents <= 0) throw new IllegalArgumentException("deposit must be positive");
        balance += cents;
    }

    boolean withdraw(long cents) {
        if (cents <= 0) throw new IllegalArgumentException("withdrawal must be positive");
        if (cents > balance) return false;
        balance -= cents;
        return true;
    }

    long getBalance() { return balance; }

    String getOwner() { return owner; }
}
```

## Challenge: pizza_builder

Write a `class Pizza` whose setters return `this`, so calls chain: `new Pizza().size("large").topping("ham").topping("olives")`.

- The size starts as `"medium"`. `Pizza size(String size)` accepts only `"small"`, `"medium"` or `"large"`; anything else throws `IllegalArgumentException`.
- `Pizza topping(String name)` adds a topping. Adding one that is already on the pizza does nothing.
- `String describe()` returns `"large pizza with ham, olives"`, listing the toppings in the order they were added, or `"medium pizza with no toppings"`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep a `private String size = "medium";` and a `private final List<String> toppings = new ArrayList<>();`. `java.util` is already imported.
---
Each setter ends with `return this;`. That one line is what makes chaining work: the next call runs on the same object.
---
`if (!toppings.contains(name)) toppings.add(name);`. For `describe`: `String.join(", ", toppings)` joins the toppings, and `toppings.isEmpty()` picks the other wording.
```

```challenge
class Pizza {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
Pizza p = new Pizza();
assert p.size("large") == p && p.topping("ham") == p
assert new Pizza().describe().equals("medium pizza with no toppings")
assert new Pizza().size("large").topping("ham").topping("olives").describe().equals("large pizza with ham, olives")
assert new Pizza().topping("ham").topping("ham").topping("basil").size("small").describe().equals("small pizza with ham, basil")
assert Check.throwsA(IllegalArgumentException.class, () -> new Pizza().size("huge"))
```

```solution
class Pizza {
    private String size = "medium";
    private final List<String> toppings = new ArrayList<>();

    Pizza size(String size) {
        if (!size.equals("small") && !size.equals("medium") && !size.equals("large")) {
            throw new IllegalArgumentException("unknown size: " + size);
        }
        this.size = size;
        return this;
    }

    Pizza topping(String name) {
        if (!toppings.contains(name)) toppings.add(name);
        return this;
    }

    String describe() {
        String what = toppings.isEmpty() ? "no toppings" : String.join(", ", toppings);
        return size + " pizza with " + what;
    }
}
```
