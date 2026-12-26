---
series: java-fundamentals
level: 12
title: Interfaces & Generics
lang: java
---

# Interfaces & Generics

Level 11's `abstract class` let subclasses share real, inherited code alongside a required contract. An **interface** is the other tool for defining a contract — a pure "must implement these methods" promise, with no shared implementation and no `extends`-style single-parent limit. This lesson also introduces **generics**: writing a class or method once, in a way that works correctly for any type, without duplicating code per type.

## Interfaces

```java
interface Drawable {
    void draw();
    default String label() { return "Shape"; }
}

interface Resizable {
    void resize(double factor);
}

class Circle implements Drawable, Resizable {
    private double radius;

    Circle(double radius) { this.radius = radius; }

    @Override
    public void draw() {
        System.out.println("Circle with radius " + radius);
    }

    @Override
    public void resize(double factor) {
        radius *= factor;
    }
}

public class Main {
    static void render(Drawable d) {
        System.out.print(d.label() + ": ");
        d.draw();
    }

    public static void main(String[] args) {
        Circle c = new Circle(5.0);
        render(c);
        c.resize(2.0);
        render(c);
    }
}
```

```text
Shape: Circle with radius 5.0
Shape: Circle with radius 10.0
```

`interface Drawable { void draw(); }` — declares a method with no body at all; every method in an interface is implicitly `public abstract` unless marked `default`. Unlike `abstract class Employee` (Level 11), an interface can never hold instance fields or a constructor — it's a pure contract, nothing more.

`default String label() { return "Shape"; }` — a **default method**: unlike `draw()`, this one *does* have a body, so implementing classes get it for free and aren't required to override it. Introduced in Java 8, specifically so new methods could be added to an existing interface without breaking every class that already implemented it.

`class Circle implements Drawable, Resizable` — a class can implement *multiple* interfaces, comma-separated — a real, structural difference from `extends`, which only ever allows one direct parent class. The compiler checks that `Circle` provides a real implementation for every non-`default` method across both interfaces.

`static void render(Drawable d)` — accepts *any* object implementing `Drawable`, regardless of its real class. The same polymorphism Level 11 built for class hierarchies applies here too — `render` never needs to know it's actually holding a `Circle`.

**SE lens:** Choose `abstract class` when subclasses genuinely share concrete, reusable code (`printArea()` in Level 11). Choose `interface` when the goal is defining a *capability* that entirely unrelated classes — sharing no common parent, no common concrete code — can each implement in their own way. Java's own standard library leans on this constantly: `Comparable`, `Iterable`, and `Runnable` are all interfaces precisely because wildly different classes (a `String`, a custom `Employee`, a network connection) all need to be able to implement them without being forced into a shared, artificial parent class first.

## Writing a Generic Class

```java
class Box<T> {
    private T contents;

    void set(T value) { contents = value; }
    T get() { return contents; }
}

public class Main {
    public static void main(String[] args) {
        Box<String> stringBox = new Box<>();
        stringBox.set("hello");
        System.out.println(stringBox.get());

        Box<Integer> intBox = new Box<>();
        intBox.set(42);
        System.out.println(intBox.get());
    }
}
```

```text
hello
42
```

`class Box<T>` — `<T>` declares a **type parameter**: `Box` doesn't commit to any specific type for its contents; `T` is a placeholder, filled in by whoever actually uses `Box`. `private T contents;` — the field's real type is whatever `T` ends up being for a given `Box`.

`Box<String> stringBox = new Box<>();` — creates a `Box` where `T` is `String` for this specific instance; every `set`/`get` on `stringBox` is now type-checked against `String` specifically. `Box<Integer> intBox` — a completely separate instantiation, with `T` as `Integer` instead — the exact same `Box` class, reused for a genuinely different type, without writing `StringBox` and `IntBox` as two separate, duplicated classes.

`new Box<>()` — the empty `<>` is the **diamond operator**, already seen on `ArrayList<>` in the earlier Collections lessons: the compiler infers `T` from the variable's declared type (`Box<String>`) rather than repeating it.

```check
`Payment` is an interface. What does `Payment p = new Payment();` do?
- [ ] Builds an empty payment :: An interface describes what an object can do; it is not an object you can build.
- [x] It doesn't compile: you construct a class that implements the interface, then refer to it as a `Payment` :: `Payment p = new CreditCard("4242424242424242");` works because `CreditCard` implements `Payment`.
- [ ] Works only if every method has a default body :: An interface can't be instantiated even then.
```

```check
Why is `List<int>` an error?
- [x] Type parameters accept only reference types, so you write `List<Integer>` and Java boxes each `int` :: Boxing happens for you: `list.add(5)` stores an `Integer`.
- [ ] `int` lists use the `IntList` class :: Java's standard library has no `IntList`.
- [ ] It isn't an error; it is the faster form :: It doesn't compile; primitive types can't be type arguments.
```

## Writing a Generic Method

```java
public class Main {
    static <T> T firstElement(T[] arr) {
        return arr[0];
    }

    public static void main(String[] args) {
        Integer[] nums = {1, 2, 3};
        String[] words = {"a", "b", "c"};
        System.out.println(firstElement(nums));
        System.out.println(firstElement(words));
    }
}
```

```text
1
a
```

`static <T> T firstElement(T[] arr)` — the `<T>` right after `static` (before the return type) declares a type parameter scoped to this one method, not the whole class — a method can be generic even inside a completely ordinary, non-generic class. `T firstElement(T[] arr)` — the method takes an array of `T` and returns one `T`; the compiler figures out what `T` actually is separately for every call, based on the argument passed in.

`firstElement(nums)` — `T` is inferred as `Integer` here, since `nums` is `Integer[]`; `firstElement(words)` infers `T` as `String` instead, for that call only. One method definition, correctly type-checked for both calls, with no casting and no risk of accidentally returning the wrong type — the entire real value generics add over a version written to return a bare `Object`.

**CS lens:** Java generics are checked at compile time and then largely erased before the program actually runs — a process called **type erasure**: at runtime, a `Box<String>` and a `Box<Integer>` are genuinely the same class, `Box`, with the compiler having already inserted the necessary type checks and casts everywhere they were needed. This is a real, deliberate design tradeoff, different from C#'s generics (which stay fully present at runtime) — it's why, in Java specifically, you can't write `new T()` or check `if (obj instanceof T)` inside a generic class: by the time that code runs, the compiler's own record of exactly which type `T` was has already been erased.

## Challenge: payment_system

Define an interface `Payment` with `String process(double amount)`. It returns a receipt instead of printing, so the caller decides where the text goes and a test can check it. Write two classes that implement it:

- `CreditCard(String cardNumber)`: `process(99.99)` returns `"Charged $99.99 to card ending in 3456"`. A card number with fewer than 4 characters throws `IllegalArgumentException` in the constructor.
- `PayPal(String email)`: returns `"Sent $99.99 to user@example.com via PayPal"`. An email without `@` throws `IllegalArgumentException`.

Every `process` throws `IllegalArgumentException` for an amount of 0 or less. Last, add a **static method to the interface**: `static List<String> processAll(List<Payment> payments, double amount)` returns one receipt for each payment, in order.

Format the amount with `String.format(Locale.ROOT, "%.2f", amount)`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`interface Payment { String process(double amount); static List<String> processAll(List<Payment> payments, double amount) { ... } }`. A static interface method has a body, and you call it as `Payment.processAll(...)`.
---
The last four digits: `cardNumber.substring(cardNumber.length() - 4)`.
---
Both classes need the same amount check and money formatting. Write them once, as another static method in `Payment`, for example `static String money(double amount)`, which checks the amount and returns `"$99.99"`.
```

```challenge
interface Payment {
    // TODO
}

class CreditCard implements Payment {
    // TODO
}

class PayPal implements Payment {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
Payment card = new CreditCard("1234567890123456");
Payment paypal = new PayPal("user@example.com");
assert card.process(99.99).equals("Charged $99.99 to card ending in 3456") && new CreditCard("4242").process(5).equals("Charged $5.00 to card ending in 4242")
assert paypal.process(99.99).equals("Sent $99.99 to user@example.com via PayPal") && paypal.process(0.5).equals("Sent $0.50 to user@example.com via PayPal")
assert Payment.processAll(List.of(card, paypal), 10).equals(List.of("Charged $10.00 to card ending in 3456", "Sent $10.00 to user@example.com via PayPal")) && Payment.processAll(List.of(), 10).isEmpty()
assert Check.throwsA(IllegalArgumentException.class, () -> card.process(0)) && Check.throwsA(IllegalArgumentException.class, () -> paypal.process(-1))
assert Check.throwsA(IllegalArgumentException.class, () -> new CreditCard("123")) && Check.throwsA(IllegalArgumentException.class, () -> new PayPal("user.example.com"))
```

```solution
interface Payment {
    String process(double amount);

    static String money(double amount) {
        if (amount <= 0) throw new IllegalArgumentException("amount must be positive");
        return "$" + String.format(Locale.ROOT, "%.2f", amount);
    }

    static List<String> processAll(List<Payment> payments, double amount) {
        List<String> receipts = new ArrayList<>();
        for (Payment p : payments) receipts.add(p.process(amount));
        return receipts;
    }
}

class CreditCard implements Payment {
    private final String cardNumber;

    CreditCard(String cardNumber) {
        if (cardNumber == null || cardNumber.length() < 4) throw new IllegalArgumentException("card number too short");
        this.cardNumber = cardNumber;
    }

    @Override
    public String process(double amount) {
        return "Charged " + Payment.money(amount) + " to card ending in " + cardNumber.substring(cardNumber.length() - 4);
    }
}

class PayPal implements Payment {
    private final String email;

    PayPal(String email) {
        if (email == null || !email.contains("@")) throw new IllegalArgumentException("not an email: " + email);
        this.email = email;
    }

    @Override
    public String process(double amount) {
        return "Sent " + Payment.money(amount) + " to " + email + " via PayPal";
    }
}
```

## Challenge: generic_pair

Write a generic `class Pair<A, B>` that holds two values of any types:

- `Pair(A first, B second)`, `A first()` and `B second()`.
- `Pair<B, A> swap()`: a new pair with the values the other way round. Note the return type: the type parameters are swapped too.
- `toString()` returns `"(1, one)"`.
- `equals` and `hashCode`: two pairs are equal when both parts are equal. Use `Objects.equals`, so a `null` part works, and `Objects.hash(first, second)`. Without these, `List.contains` and `HashSet` treat every pair as different.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`public boolean equals(Object o) { if (!(o instanceof Pair<?, ?> p)) return false; return Objects.equals(first, p.first) && Objects.equals(second, p.second); }`.
---
`equals` and `hashCode` must be overridden together. Equal objects must have equal hash codes, or a `HashSet` won't find them.
---
`swap()` is one line: `return new Pair<>(second, first);`. Java works out the type arguments from the return type.
```

```challenge
class Pair<A, B> {
    // TODO
}
```

```test
Pair<Integer, String> p = new Pair<>(1, "one");
assert p.first() == 1 && p.second().equals("one") && p.toString().equals("(1, one)")
assert p.swap().first().equals("one") && p.swap().second() == 1 && p.swap().swap().equals(p)
assert p.equals(new Pair<>(1, "one")) && !p.equals(new Pair<>(1, "uno")) && !p.equals("(1, one)")
assert new HashSet<>(List.of(new Pair<>("a", 1), new Pair<>("a", 1), new Pair<>("b", 1))).size() == 2 && p.hashCode() == new Pair<>(1, "one").hashCode()
assert new Pair<String, String>(null, "x").equals(new Pair<String, String>(null, "x")) && new Pair<String, String>(null, "x").toString().equals("(null, x)")
```

```solution
class Pair<A, B> {
    private final A first;
    private final B second;

    Pair(A first, B second) {
        this.first = first;
        this.second = second;
    }

    A first() { return first; }

    B second() { return second; }

    Pair<B, A> swap() { return new Pair<>(second, first); }

    @Override
    public String toString() { return "(" + first + ", " + second + ")"; }

    @Override
    public boolean equals(Object o) {
        if (!(o instanceof Pair<?, ?> p)) return false;
        return Objects.equals(first, p.first) && Objects.equals(second, p.second);
    }

    @Override
    public int hashCode() { return Objects.hash(first, second); }
}
```

## Challenge: generic_max

Write two generic static methods:

- `static <T extends Comparable<T>> T maxOf(List<T> items)`: the largest item, according to `compareTo`. It works for `Integer`, `String` and any other type that knows how to compare itself. An empty list throws `IllegalArgumentException`.
- `static <T> List<T> repeat(T item, int times)`: a list of `item`, `times` times. A negative `times` throws `IllegalArgumentException`.

`<T extends Comparable<T>>` is a bound: it promises that every `T` has `compareTo`, and that promise is what lets the method call it.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Start with `T best = items.get(0);`, after checking that the list isn't empty. Then `if (item.compareTo(best) > 0) best = item;`.
---
`a.compareTo(b) > 0` means `a` comes after `b`. Strings compare alphabetically, with upper case before lower case: `"Zoe".compareTo("adam")` is negative.
---
`repeat`: create `new ArrayList<T>()` and add `item` in a loop, after the check on `times`.
```

```challenge
static <T extends Comparable<T>> T maxOf(List<T> items) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static <T> List<T> repeat(T item, int times) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
assert maxOf(List.of(3, 9, 2)) == 9 && maxOf(List.of(-5, -2, -9)) == -2 && maxOf(List.of(7)) == 7
assert maxOf(List.of("pear", "apple", "plum")).equals("plum") && maxOf(List.of("Zoe", "adam")).equals("adam")
assert maxOf(List.of(2.5, 2.25)) == 2.5 && maxOf(List.of('a', 'z', 'm')) == 'z'
assert repeat("ab", 3).equals(List.of("ab", "ab", "ab")) && repeat(7, 0).isEmpty()
assert Check.throwsA(IllegalArgumentException.class, () -> maxOf(new ArrayList<Integer>())) && Check.throwsA(IllegalArgumentException.class, () -> repeat("x", -1))
```

```solution
static <T extends Comparable<T>> T maxOf(List<T> items) {
    if (items.isEmpty()) throw new IllegalArgumentException("empty list");
    T best = items.get(0);
    for (T item : items) {
        if (item.compareTo(best) > 0) best = item;
    }
    return best;
}

static <T> List<T> repeat(T item, int times) {
    if (times < 0) throw new IllegalArgumentException("times must not be negative");
    List<T> result = new ArrayList<>();
    for (int i = 0; i < times; i++) result.add(item);
    return result;
}
```
