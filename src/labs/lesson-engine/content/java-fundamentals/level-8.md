---
series: java-fundamentals
level: 8
title: Static Members, final & Constants
lang: java
---

# Static Members, final & Constants

Every field so far has belonged to a specific object — `r.width` is one `Rectangle`'s own value, separate from every other `Rectangle`'s. Java also allows fields and methods that belong to the **class itself**, shared across every instance, plus a separate keyword, `final`, for values that can never change once set. `static`'s already appeared quietly on every `main` method in this course — this lesson finally explains what it actually means.

## A Static Field Is Shared, Not Per-Object

```java
public class Main {
    static int counter = 0;

    static int nextId() {
        counter++;
        return counter;
    }

    public static void main(String[] args) {
        System.out.println(nextId());
        System.out.println(nextId());
        System.out.println(nextId());
        System.out.println(counter);
    }
}
```

```text
1
2
3
3
```

`static int counter = 0;` — belongs to `Main` the class, not to any particular `Main` object (and there's never an object here anyway — `main` itself is `static`, called without ever writing `new Main()`). There is exactly one `counter` in the entire program, no matter how many times `nextId()` runs.

`counter++` inside `nextId()` — every call increments the *same* shared field. Three calls to `nextId()` return `1`, then `2`, then `3` — proof it's remembering state between calls, unlike a fresh local variable which would reset every time.

## A Static Field Shared Across Every Instance

```java
class Account {
    static int accountCount = 0;
    int id;

    Account() {
        accountCount++;
        id = accountCount;
    }
}

public class Main {
    public static void main(String[] args) {
        Account a1 = new Account();
        Account a2 = new Account();
        Account a3 = new Account();
        System.out.println(a1.id);
        System.out.println(a2.id);
        System.out.println(a3.id);
        System.out.println(Account.accountCount);
    }
}
```

```text
1
2
3
3
```

`int id;` — an **instance field** (Level 7): every `Account` gets its own separate `id`. `static int accountCount;` — the opposite: every `Account` object shares this exact same field.

Each constructor call increments the one shared `accountCount` and copies its current value into that object's own `id` — which is why `a1.id`, `a2.id`, and `a3.id` come out `1`, `2`, `3` in creation order, while `Account.accountCount` (accessed through the *class name*, not through any one object, since it doesn't belong to any single one) ends at `3`, the real total.

**CS lens:** A `static` field lives in exactly one place in memory for the whole program's lifetime, created once when the class is first loaded — never once-per-object the way instance fields are. This is the mechanism behind every "how many of these have ever been created" counter, every shared cache, every truly global piece of state a class needs to track across all of its own instances.

## static final — True Constants

```java
public class Main {
    static final double TAX_RATE = 0.08;
    static final String COMPANY_NAME = "Acme Corp";

    public static void main(String[] args) {
        double price = 100.0;
        System.out.println(price * (1 + TAX_RATE));
        System.out.println(COMPANY_NAME);
    }
}
```

```text
108.0
Acme Corp
```

`static` — one shared copy, per the sections above. `final` — once assigned, this field can never be reassigned again; `TAX_RATE = 0.10;` anywhere else in the program would be a compile error. Together, `static final` is Java's real constant: a single, unchanging, shared value — exactly the shape `TAX_RATE` and `COMPANY_NAME` need here.

Convention, not a language rule: constants like these are named in `ALL_CAPS_WITH_UNDERSCORES`, immediately visible as "this never changes" to anyone reading the code, the same way `Math.PI` (Level 0) already looked.

```check
A class has `static int count = 0;`, and its constructor runs `count++`. After `new Ticket()` three times, what is `t1.count`?
- [ ] `1` :: That would be true of an instance field; every object would get its own copy.
- [x] `3`: there is one `count` for the whole class, and all three constructors added to it :: Write it as `Ticket.count`. Reading a static field through an object hides the fact that it is shared.
- [ ] It doesn't compile :: Java allows reading a static field through an instance; it just isn't good style.
```

```check
Why can't a `static` method read an instance field such as `name` directly?
- [x] A static method runs without any object, so there is no `this` whose `name` it could read :: Pass the object in (`static String label(Person p)`), or make the method an instance method.
- [ ] Instance fields are always private :: Visibility has nothing to do with it; a public instance field still needs an object.
- [ ] Static methods can only use constants :: A static method can use static fields, parameters and locals, constant or not.
```

## final on a Local Variable

```java
public class Main {
    public static void main(String[] args) {
        final int MAX_ATTEMPTS = 3;
        System.out.println(MAX_ATTEMPTS);
    }
}
```

```text
3
```

`final` isn't only for `static` fields — a `final` local variable works the same way, just scoped to the method it's declared in: `MAX_ATTEMPTS = 5;` anywhere later in `main` would be a compile error. Marking a variable `final` the moment it's clear it should never change is a real, common defensive habit — the compiler catches an accidental reassignment immediately, rather than the bug surfacing later as confusing runtime behavior.

**SE lens:** Instance fields default to per-object because that's usually right — a `Rectangle`'s `width` genuinely is different from every other `Rectangle`'s. Reach for `static` specifically when a value or behavior is a property of the *concept itself*, not any one instance — `Account.accountCount`, `Math.PI`, `Math.sqrt(...)` (Level 0's own static methods, callable with no `Account` or `Math` object anywhere in sight). Overusing `static` — reaching for it as a shortcut to avoid passing an object around — quietly reintroduces the exact kind of uncontrolled shared state encapsulation (Level 7) exists to prevent, since every part of a program touching a `static` field is touching the same one, everywhere, all the time.

## Challenge: format_currency

Write a `static final String CURRENCY_SYMBOL` set to `"$"`, and a `static String formatCurrency(double amount)` that returns the symbol, a thousands separator and exactly two decimals:

- `formatCurrency(1234.5)` → `"$1,234.50"`
- `formatCurrency(7)` → `"$7.00"`
- A negative amount puts the minus sign before the symbol: `formatCurrency(-5)` → `"-$5.00"`, not `"$-5.00"`.

Pass `Locale.ROOT` to `String.format`. Without it the output follows the computer's language settings, and in Germany `%,.2f` gives `1.234,50`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`String.format(Locale.ROOT, "%,.2f", amount)` gives `1,234.50`: the `,` flag turns on the thousands separator.
---
For a negative amount, format `Math.abs(amount)` and put `"-"` in front of the symbol yourself.
---
`return (amount < 0 ? "-" : "") + CURRENCY_SYMBOL + String.format(Locale.ROOT, "%,.2f", Math.abs(amount));`
```

```challenge
static final String CURRENCY_SYMBOL = "$";

static String formatCurrency(double amount) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
assert CURRENCY_SYMBOL.equals("$")
assert formatCurrency(1234.5).equals("$1,234.50") && formatCurrency(7).equals("$7.00")
assert formatCurrency(-5).equals("-$5.00") && formatCurrency(-1999.999).equals("-$2,000.00")
assert formatCurrency(0).equals("$0.00") && formatCurrency(1_000_000).equals("$1,000,000.00")
assert formatCurrency(0.1 + 0.2).equals("$0.30") && formatCurrency(12.345678).equals("$12.35")
```

```solution
static final String CURRENCY_SYMBOL = "$";

static String formatCurrency(double amount) {
    String sign = amount < 0 ? "-" : "";
    return sign + CURRENCY_SYMBOL + String.format(Locale.ROOT, "%,.2f", Math.abs(amount));
}
```

## Challenge: ticket_ids

Write a `class Ticket` where every new ticket gets the next number, starting at 1:

- A `private static int` counter that the constructor uses. It belongs to the class, so all tickets share it.
- A `private final int id`, set in the constructor and never changed. `int getId()` returns it.
- `static int issued()`: how many tickets have been created so far.
- `String getLabel()`: the id padded to four digits, `"T-0001"`. `String.format("T-%04d", id)` does the padding.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`private static int next = 1;`. In the constructor: `id = next; next++;`, or in one step `id = next++;`.
---
`issued()` is `next - 1`. You could also keep a second static counter.
---
If you write `private int next` without `static`, every ticket gets its own counter and every ticket is number 1.
```

```challenge
class Ticket {
    // TODO
}
```

```test
Ticket t1 = new Ticket();
Ticket t2 = new Ticket();
Ticket t3 = new Ticket();
assert t1.getId() == 1 && t2.getId() == 2 && t3.getId() == 3
assert Ticket.issued() == 3 && t1.getId() == 1
assert t1.getLabel().equals("T-0001") && t3.getLabel().equals("T-0003")
assert new Ticket().getId() == 4 && Ticket.issued() == 4
assert Arrays.stream(Ticket.class.getDeclaredFields()).anyMatch(f -> f.getName().equals("id") && java.lang.reflect.Modifier.isFinal(f.getModifiers()) && !java.lang.reflect.Modifier.isStatic(f.getModifiers())) && Arrays.stream(Ticket.class.getDeclaredFields()).anyMatch(f -> java.lang.reflect.Modifier.isStatic(f.getModifiers()))
```

```solution
class Ticket {
    private static int next = 1;
    private final int id;

    Ticket() {
        id = next++;
    }

    int getId() { return id; }

    static int issued() { return next - 1; }

    String getLabel() { return String.format("T-%04d", id); }
}
```

## Challenge: utility_class

Some classes only group related static methods: `Math` is one, and nobody writes `new Math()`. Write a `final class Temperature` like that:

- `static final double ABSOLUTE_ZERO_C = -273.15;`
- `static double toKelvin(double celsius)` and `static double toFahrenheit(double celsius)` (`c * 9 / 5 + 32`). A temperature below absolute zero doesn't exist, so both throw `IllegalArgumentException` for one.
- A `private` constructor, so `new Temperature()` doesn't compile outside the class.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`private Temperature() {}` is the whole constructor. Declaring it also stops Java from adding its public no-argument one.
---
Put the check in one private helper, `requirePhysical(double c)`, and call it from both conversions.
---
Kelvin is `celsius - ABSOLUTE_ZERO_C`, which is `celsius + 273.15`. Using the constant means the number is written in only one place.
```

```challenge
final class Temperature {
    static final double ABSOLUTE_ZERO_C = -273.15;

    // TODO: private constructor, toKelvin, toFahrenheit
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
assert Math.abs(Temperature.toKelvin(0) - 273.15) < 1e-9 && Math.abs(Temperature.toKelvin(-273.15)) < 1e-9
assert Temperature.toFahrenheit(100) == 212 && Temperature.toFahrenheit(-40) == -40 && Math.abs(Temperature.toFahrenheit(37) - 98.6) < 1e-9
assert Check.throwsA(IllegalArgumentException.class, () -> Temperature.toKelvin(-300)) && Check.throwsA(IllegalArgumentException.class, () -> Temperature.toFahrenheit(-273.16))
assert Arrays.stream(Temperature.class.getDeclaredConstructors()).allMatch(c -> java.lang.reflect.Modifier.isPrivate(c.getModifiers()))
assert java.lang.reflect.Modifier.isFinal(Temperature.class.getModifiers()) && Temperature.ABSOLUTE_ZERO_C == -273.15
```

```solution
final class Temperature {
    static final double ABSOLUTE_ZERO_C = -273.15;

    private Temperature() {}

    static double toKelvin(double celsius) {
        requirePhysical(celsius);
        return celsius - ABSOLUTE_ZERO_C;
    }

    static double toFahrenheit(double celsius) {
        requirePhysical(celsius);
        return celsius * 9 / 5 + 32;
    }

    private static void requirePhysical(double celsius) {
        if (celsius < ABSOLUTE_ZERO_C) throw new IllegalArgumentException("below absolute zero: " + celsius);
    }
}
```
