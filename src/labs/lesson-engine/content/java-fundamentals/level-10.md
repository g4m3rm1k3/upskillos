---
series: java-fundamentals
level: 10
title: Exceptions
lang: java
---

# Exceptions

Level 2 already caught `ArrayIndexOutOfBoundsException` without fully explaining the mechanism. This lesson names it directly: Java's real way of signaling "something went wrong," letting code decide, explicitly, what to do about it — rather than the program simply crashing outright, or silently continuing with a nonsense value.

## try, catch, and finally

```java
public class Main {
    public static void main(String[] args) {
        try {
            int result = 10 / 0;
        } catch (ArithmeticException e) {
            System.out.println("Caught: " + e.getMessage());
        } finally {
            System.out.println("Finally runs");
        }
    }
}
```

```text
Caught: / by zero
Finally runs
```

`10 / 0` — integer division by zero throws an `ArithmeticException` in Java (unlike floating-point division by zero, which produces `Infinity` instead of throwing — a real, easy-to-forget distinction).

`try { ... }` — wraps code that might throw. The instant `10 / 0` throws, the rest of the `try` block is skipped entirely — execution jumps straight to a matching `catch`.

`catch (ArithmeticException e) { ... }` — runs only if the thrown exception matches (or is a subtype of) `ArithmeticException`. `e` is the actual exception object; `e.getMessage()` returns its description (`"/ by zero"` here).

`finally { ... }` — runs *no matter what*: whether the `try` succeeded, an exception was caught, or even an exception was never caught at all and propagated further. `finally` exists for cleanup that absolutely must happen either way (closing a file, releasing a resource) — Level 21's own file-handling material relies on exactly this guarantee.

## Throwing an Exception on Purpose

```java
public class Main {
    static void checkAge(int age) {
        if (age < 0) {
            throw new IllegalArgumentException("Age cannot be negative: " + age);
        }
    }

    public static void main(String[] args) {
        try {
            checkAge(-5);
        } catch (IllegalArgumentException e) {
            System.out.println("Caught: " + e.getMessage());
        }
    }
}
```

```text
Caught: Age cannot be negative: -5
```

`throw new IllegalArgumentException("...")` — creates a new exception object and immediately raises it, stopping normal execution right there — the rest of `checkAge` never runs, and control jumps to the nearest matching `catch`, wherever it is (here, directly back in `main`).

`IllegalArgumentException` — one of several standard exception types in `java.lang`, chosen because it names exactly what went wrong: a caller passed an argument that isn't valid. Choosing a specific, well-named built-in exception type over a generic one gives every `catch` block downstream real information to act on.

## Checked Exceptions and Custom Exception Types

```java
class InsufficientFundsException extends Exception {
    public InsufficientFundsException(String message) {
        super(message);
    }
}

public class Main {
    static void withdraw(double balance, double amount) throws InsufficientFundsException {
        if (amount > balance) {
            throw new InsufficientFundsException("Cannot withdraw " + amount + " from balance " + balance);
        }
    }

    public static void main(String[] args) {
        try {
            withdraw(100.0, 500.0);
        } catch (InsufficientFundsException e) {
            System.out.println("Caught: " + e.getMessage());
        }
    }
}
```

```text
Caught: Cannot withdraw 500.0 from balance 100.0
```

`class InsufficientFundsException extends Exception` — a real, custom exception type (Level 11 covers `extends`/inheritance in full — the shape here is a preview). `super(message)` passes the message up to `Exception`'s own constructor, which is what makes `.getMessage()` return it later.

`throws InsufficientFundsException` on `withdraw`'s own signature — required here specifically because `InsufficientFundsException extends Exception` (not `RuntimeException`). This makes it a **checked exception**: the compiler forces every method that might let one escape to either `catch` it or declare it with `throws`, and forces every *caller* of `withdraw` to do the same — `withdraw(100.0, 500.0);` with no surrounding `try`/`catch` and no `throws` on `main` would be a compile error, not just a runtime risk.

```check
A `try` block runs `return 1;`, and its `finally` block prints `"done"`. Does `"done"` print?
- [x] Yes: `finally` runs on the way out of the `try`, whether it returns, throws or simply ends :: That is why cleanup such as closing a file goes in `finally`.
- [ ] No: `return` leaves the method immediately :: The return value is held while `finally` runs, and then the method returns.
- [ ] Only if an exception was thrown :: That describes `catch`; `finally` runs either way.
```

```check
A method calls `Files.readString(path)`, which declares `throws IOException`, but neither catches the exception nor declares it. What happens?
- [ ] It fails at run time, if the file is missing :: Java finds this before the program runs.
- [x] It doesn't compile: a checked exception must be caught or declared with `throws` :: The compiler makes every caller decide what a missing file means for them.
- [ ] Java wraps it in a `RuntimeException` for you :: Java never wraps an exception on its own; you would write that wrapping yourself.
```

## Unchecked Exceptions

```java
public class Main {
    public static void main(String[] args) {
        try {
            String s = null;
            System.out.println(s.length());
        } catch (NullPointerException e) {
            System.out.println("Caught NPE");
        }

        try {
            Object o = "hello";
            Integer i = (Integer) o;
        } catch (ClassCastException e) {
            System.out.println("Caught CCE");
        }
    }
}
```

```text
Caught NPE
Caught CCE
```

`s.length()` where `s` is `null` — throws `NullPointerException`: calling any method on a reference that points at nothing. `(Integer) o` where `o` actually holds a `String` — throws `ClassCastException`: an invalid cast between incompatible types, caught only at runtime, not by the compiler.

Neither of these needed a `throws` clause anywhere, and neither would have caused a compile error if left uncaught entirely — both are **unchecked exceptions**, extending `RuntimeException` rather than `Exception` directly. `ArithmeticException`, `ArrayIndexOutOfBoundsException` (Level 2), `IllegalArgumentException`, `NullPointerException`, and `ClassCastException` are all unchecked; `InsufficientFundsException` above, by choosing to `extend Exception` instead, opted into the stricter, checked behavior.

**SE lens:** The real design question when writing a custom exception is checked vs. unchecked — `extends Exception` vs. `extends RuntimeException`. Checked exceptions fit failures a *caller* can reasonably be expected to recover from and should be forced to think about (insufficient funds, a file that doesn't exist) — the compiler-enforced `throws` is a real, deliberate feature, not friction. Unchecked exceptions fit programming mistakes the caller shouldn't need to catch everywhere just in case (`NullPointerException`, `ArrayIndexOutOfBoundsException`) — forcing every method that could theoretically dereference `null` to declare it would make `throws` clauses balloon uselessly across an entire codebase, defeating the purpose. Java's own standard library makes exactly this split, and it's worth following rather than defaulting to one or the other out of habit.

## Challenge: safe_divide

Write `static int safeDivide(int a, int b, int fallback)`. It returns `a / b`, or `fallback` when the division fails.

The caller picks the fallback because no single number can safely mean "failed": `-1` is also the real answer to `safeDivide(-3, 3)`.

Division can fail in two ways. `b == 0` throws `ArithmeticException`. `Integer.MIN_VALUE / -1` should be 2,147,483,648, which doesn't fit in an `int`, and plain `/` quietly returns `Integer.MIN_VALUE` instead. `Math.divideExact(a, b)` throws `ArithmeticException` in both cases, so a single `catch` handles them.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Put the division inside the `try`: `try { return Math.divideExact(a, b); } catch (ArithmeticException e) { return fallback; }`.
---
Catch `ArithmeticException`, not `Exception`. A broad catch would also hide bugs you never meant to handle.
---
Check yourself: `Integer.MIN_VALUE / -1` with plain `/` gives `-2147483648`, with no error at all. That's why the method calls `divideExact`.
```

```challenge
static int safeDivide(int a, int b, int fallback) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
assert safeDivide(10, 2, 0) == 5 && safeDivide(7, 2, 0) == 3 && safeDivide(-7, 2, 0) == -3
assert safeDivide(10, 0, -1) == -1 && safeDivide(0, 0, 42) == 42
assert safeDivide(-3, 3, 99) == -1
assert safeDivide(Integer.MIN_VALUE, -1, 0) == 0 && safeDivide(Integer.MIN_VALUE, 1, 0) == Integer.MIN_VALUE
assert safeDivide(Integer.MAX_VALUE, -1, 0) == -Integer.MAX_VALUE && safeDivide(Integer.MIN_VALUE, 2, 0) == -1073741824
```

```solution
static int safeDivide(int a, int b, int fallback) {
    try {
        return Math.divideExact(a, b);
    } catch (ArithmeticException e) {
        return fallback;
    }
}
```

## Challenge: parse_age

Write `static int parseAge(String text)`. It reads an age from text, ignoring surrounding spaces, and throws `IllegalArgumentException` for anything that isn't a whole number from 0 to 150.

`Integer.parseInt("abc")` throws `NumberFormatException`, which is itself a subclass of `IllegalArgumentException`. So don't just let it escape. Catch it, and throw a plain `IllegalArgumentException` whose message names the bad input and whose **cause** is the `NumberFormatException`. That way the caller gets a clear message, and the original error isn't lost: `throw new IllegalArgumentException("not a number: " + text, e);`.

A `null` text throws `IllegalArgumentException` too.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`try { age = Integer.parseInt(text.trim()); } catch (NumberFormatException e) { throw new IllegalArgumentException("not a number: " + text, e); }`. Declare `int age;` before the `try`.
---
After the `try`, check the range: `if (age < 0 || age > 150) throw new IllegalArgumentException("age out of range: " + age);`.
---
The second argument to the constructor is the cause. Later, `e.getCause()` returns the original `NumberFormatException`.
```

```challenge
static int parseAge(String text) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
class Run { static Throwable err(String s) { try { parseAge(s); return null; } catch (Throwable e) { return e; } } }
assert parseAge("42") == 42 && parseAge("  7 ") == 7 && parseAge("0") == 0 && parseAge("150") == 150
assert Check.throwsA(IllegalArgumentException.class, () -> parseAge("151")) && Check.throwsA(IllegalArgumentException.class, () -> parseAge("-1"))
assert Run.err("abc").getClass() == IllegalArgumentException.class && Run.err("abc").getCause() instanceof NumberFormatException
assert String.valueOf(Run.err("4.5").getMessage()).contains("4.5") && Run.err("4.5").getCause() instanceof NumberFormatException
assert Run.err(null) instanceof IllegalArgumentException && Run.err("") instanceof IllegalArgumentException && Run.err("999").getClass() == IllegalArgumentException.class
```

```solution
static int parseAge(String text) {
    if (text == null) throw new IllegalArgumentException("age is missing");
    int age;
    try {
        age = Integer.parseInt(text.trim());
    } catch (NumberFormatException e) {
        throw new IllegalArgumentException("not a number: " + text, e);
    }
    if (age < 0 || age > 150) throw new IllegalArgumentException("age out of range: " + age);
    return age;
}
```

## Challenge: insufficient_funds

Write a checked exception and a class that throws it:

- `class InsufficientFundsException extends Exception`. Its constructor takes `long shortfall` (how many cents are missing), and `getShortfall()` returns it. The message should read `"short by 250 cents"`.
- `class Wallet` with `Wallet(long cents)`, `long getBalance()`, and `void spend(long cents) throws InsufficientFundsException`. Spending more than the balance throws, and leaves the balance untouched.

Because it extends `Exception` and not `RuntimeException`, every caller of `spend` must catch it or declare it.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`InsufficientFundsException(long shortfall) { super("short by " + shortfall + " cents"); this.shortfall = shortfall; }`. `super(...)` passes the message up to `Exception`.
---
In `spend`: `if (cents > balance) throw new InsufficientFundsException(cents - balance); balance -= cents;`.
---
Spending the whole balance is fine: only spending more than you have throws.
```

```challenge
class InsufficientFundsException extends Exception {
    // TODO
}

class Wallet {
    // TODO
}
```

```test
class Run { static long shortfall(long have, long spend) { Wallet w = new Wallet(have); try { w.spend(spend); return -1; } catch (InsufficientFundsException e) { return w.getBalance() == have ? e.getShortfall() : -2; } } static String message() { try { new Wallet(100).spend(350); return ""; } catch (InsufficientFundsException e) { return e.getMessage(); } } static long spent() { Wallet w = new Wallet(1000); try { w.spend(400); w.spend(600); return w.getBalance(); } catch (InsufficientFundsException e) { return -1; } } }
assert Run.shortfall(100, 350) == 250 && Run.shortfall(0, 1) == 1
assert Run.message().equals("short by 250 cents")
assert Run.spent() == 0 && Run.shortfall(500, 500) == -1
assert Exception.class.isAssignableFrom(InsufficientFundsException.class) && !RuntimeException.class.isAssignableFrom(InsufficientFundsException.class)
assert new Wallet(70).getBalance() == 70
```

```solution
class InsufficientFundsException extends Exception {
    private final long shortfall;

    InsufficientFundsException(long shortfall) {
        super("short by " + shortfall + " cents");
        this.shortfall = shortfall;
    }

    long getShortfall() { return shortfall; }
}

class Wallet {
    private long balance;

    Wallet(long cents) {
        balance = cents;
    }

    long getBalance() { return balance; }

    void spend(long cents) throws InsufficientFundsException {
        if (cents > balance) throw new InsufficientFundsException(cents - balance);
        balance -= cents;
    }
}
```
