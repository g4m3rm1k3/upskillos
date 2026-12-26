---
series: java-fundamentals
level: 25
title: Debugging & Professional Practices
lang: java
---

# Debugging & Professional Practices

Every lesson so far has taught a specific feature of the language. This last one teaches something different: what to actually do when code doesn't work, and how to write code a real team can trust — closing out this course by naming skills its own challenges have quietly required all along.

## Reading an Exception's Real Details

```java
public class Main {
    static int divide(int a, int b) {
        return a / b;
    }

    public static void main(String[] args) {
        try {
            divide(10, 0);
        } catch (Exception ex) {
            System.out.println("Type: " + ex.getClass().getSimpleName());
            System.out.println("Message: " + ex.getMessage());
            System.out.println("Has a stack trace: " + (ex.getStackTrace().length > 0));
        }
    }
}
```

```text
Type: ArithmeticException
Message: / by zero
Has a stack trace: true
```

`ex.getClass().getSimpleName()` — the exception's real, specific runtime type (Level 11's own `.getClass()` idea) — `ArithmeticException` here, not just "some error." `ex.getMessage()` — a human-readable description of exactly what went wrong. `ex.getStackTrace()` — an array recording exactly which methods were being run, in order, at the moment the exception was thrown — in a real IDE (not this sandboxed runner), `ex.printStackTrace()` prints this as a readable, clickable list naming every method and line involved.

**SE lens:** The single most common debugging mistake is reading only the first line of an error and guessing. `getClass().getSimpleName()` names the exact category of failure; `getMessage()` usually says exactly what's wrong (which value, which operation); the stack trace says exactly where. Reading all three, in that order, before changing a single line of code, resolves most real bugs faster than guessing ever does.

## A Bug, Found by Reading — Not Guessing

```java
import java.util.List;
import java.util.Arrays;

public class Main {
    static double average(List<Integer> numbers) {
        int total = 0;
        for (int n : numbers) total += n;
        return total / numbers.size();
    }

    public static void main(String[] args) {
        List<Integer> scores = Arrays.asList(1, 2, 4);
        System.out.println(average(scores));
    }
}
```

```text
2.0
```

The real, correct average of `1, 2, 4` is `7 / 3 = 2.333...` — but this prints `2.0`. Reading the method instead of guessing: `total` is `int`, `numbers.size()` is `int`, and `int / int` in Java always performs **integer division**, truncating any remainder (Level 0's own arithmetic rules, resurfacing here as a genuine bug). `average`'s own return type, `double`, never actually forced the *division itself* to happen as a `double` — only the already-truncated `int` result (`7 / 3 = 2`) gets implicitly converted afterward, printing as `2.0`.

The fix is one cast: `return (double) total / numbers.size();` — converting `total` to `double` *before* the division runs, so the division itself is real, non-truncating floating-point division.

**CS lens:** This is a real, common category of bug: code that runs without throwing anything, produces a plausible-looking (not obviously wrong) number, and is wrong anyway. `divide`'s `ArithmeticException` above announces itself loudly; a silent truncation bug like this one doesn't — it only shows up when the *actual* expected value is known and checked against, which is exactly what a real test (Level 22) is for.

## Guard Clauses — Validating at the Boundary

```java
public class Main {
    static class BankAccount {
        private double balance;

        BankAccount(double openingBalance) {
            if (openingBalance < 0) throw new IllegalArgumentException("Opening balance cannot be negative");
            balance = openingBalance;
        }

        void withdraw(double amount) {
            if (amount <= 0) throw new IllegalArgumentException("Withdrawal amount must be positive");
            if (amount > balance) throw new IllegalStateException("Insufficient funds");
            balance -= amount;
        }

        double getBalance() { return balance; }
    }

    public static void main(String[] args) {
        BankAccount account = new BankAccount(100);
        account.withdraw(30);
        System.out.println(account.getBalance());

        try {
            account.withdraw(-5);
        } catch (IllegalArgumentException e) {
            System.out.println("Caught: " + e.getMessage());
        }

        try {
            account.withdraw(1000);
        } catch (IllegalStateException e) {
            System.out.println("Caught: " + e.getMessage());
        }
    }
}
```

```text
70.0
Caught: Withdrawal amount must be positive
Caught: Insufficient funds
```

`if (amount <= 0) throw new IllegalArgumentException(...)` — a **guard clause**: checked immediately, at the very top of the method, before any real work happens. `BankAccount` rejects bad input the instant it arrives, rather than letting `balance` silently drift into an invalid state (negative, or larger than it should be) that would only surface as a confusing bug somewhere else, much later, far from its real cause.

`IllegalArgumentException` vs. `IllegalStateException` — two different, well-named standard exceptions, chosen deliberately: the first names a bad *argument* (`amount` itself is invalid); the second names an operation that's invalid given the object's *current state* (a perfectly valid `amount`, but more than this particular account currently holds).

**SE lens:** Guard clauses belong at a **boundary** — a constructor, a `public` method another class or another team calls — not scattered through every private helper underneath. Once `BankAccount`'s own boundary has already confirmed `amount` is positive and affordable, the private arithmetic beneath it can simply trust that and stay simple; re-checking the same condition redundantly, deep inside code that already only runs after the guard has passed, adds no real safety, only clutter.

```check
A stack trace starts `java.lang.NullPointerException` and then lists `at Main.parse(Main.java:12)` above `at Main.main(Main.java:30)`. Where did the exception happen?
- [x] Line 12, inside `parse`: the top line is where it was thrown; the lines below are the calls that led there :: Read from the top down. Line 30 is only where `main` called `parse`.
- [ ] Line 30, in `main` :: That line made the call; the failure happened further in, at the line listed above it.
- [ ] You can't tell without a debugger :: The trace names the file and line exactly.
```

```check
Why check a method's arguments at its very start (a guard clause) instead of letting bad values fail wherever they happen to?
- [ ] It makes the method run faster :: The checks cost time; they pay for themselves in debugging.
- [x] The error appears right where the bad value came in, with a message naming it, instead of as a confusing failure several calls later :: `Objects.requireNonNull(zone, "zone")` turns an anonymous `NullPointerException` deep in the code into one that says what was missing.
- [ ] Java requires arguments to be checked :: Nothing forces it; it is a professional habit.
```

```check
A stack trace starts `java.lang.NullPointerException` and then lists `at Main.parse(Main.java:12)` above `at Main.main(Main.java:30)`. Where did the exception happen?
- [x] Line 12, inside `parse`: the top line is where it was thrown; the lines below are the calls that led there :: Read from the top down. Line 30 is only where `main` called `parse`.
- [ ] Line 30, in `main` :: That line made the call; the failure happened further in, at the line listed above it.
- [ ] You can't tell without a debugger :: The trace names the file and line exactly.
```

```check
Why check a method's arguments at its very start (a guard clause) instead of letting bad values fail wherever they happen to?
- [ ] It makes the method run faster :: The checks cost time; they pay for themselves in debugging.
- [x] The error appears right where the bad value came in, with a message naming it, instead of as a confusing failure several calls later :: `Objects.requireNonNull(zone, "zone")` turns an anonymous `NullPointerException` deep in the code into one that says what was missing.
- [ ] Java requires arguments to be checked :: Nothing forces it; it is a professional habit.
```

## Javadoc Comments

```java
public class Main {
    /**
     * Returns the square of the given integer.
     * @param n the number to square
     * @return n multiplied by itself
     */
    static int square(int n) {
        return n * n;
    }

    public static void main(String[] args) {
        System.out.println(square(7));
    }
}
```

```text
49
```

`/** ... */` — **Javadoc**: a structured comment format (a double-star opening, not a single `/*`) real IDEs and the `javadoc` tool itself read automatically, showing exactly this documentation the moment `square` is typed anywhere else in a project, without needing to open the file it's defined in. `@param n` and `@return` document each piece specifically enough that a caller never has to guess what a method needs or gives back.

**SE lens:** A comment restating *what* a line already obviously does (`// add one to x`) is worse than no comment — it can silently go stale the moment the code beneath it changes, while still looking authoritative. A real, useful comment (or, better, a real test, per Level 22) explains *why* — a non-obvious constraint, or a public contract like `square`'s here — the kind of thing reading the code alone can't tell you.

## Challenge: task_manager

This last challenge combines records (Level 15), an unchecked custom exception (Level 10), streams (Level 17) and guard clauses (this level) in one small system:

- `record Task(String description, boolean done) {}`
- `class TaskNotFoundException extends RuntimeException`, with a constructor that takes a message and passes it to `super(message)`. It is unchecked, so no `throws` clause is needed.
- `class TaskManager` with:
  - `void addTask(String description)`: adds a new task that isn't done. A `null` or blank description throws `IllegalArgumentException`, and so does a description that is already in the list. Two tasks with one name would make `completeTask` ambiguous.
  - `void completeTask(String description)`: replaces the task with a new `Task(description, true)`, since records can't be changed. An unknown description throws `TaskNotFoundException` with a message containing the description. A task that is already done throws `IllegalStateException`.
  - `List<String> pendingTasks()` and `List<String> doneTasks()`: descriptions in the order they were added, built with a stream.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep a `private final List<Task> tasks = new ArrayList<>();`. `completeTask` finds the index with a loop over `tasks.get(i).description()`, then `tasks.set(i, new Task(description, true));`.
---
Duplicate check: `tasks.stream().anyMatch(t -> t.description().equals(description))`.
---
`pendingTasks()` is `tasks.stream().filter(t -> !t.done()).map(Task::description).collect(Collectors.toList())`, and `doneTasks()` is the same without the `!`.
```

```challenge
class TaskNotFoundException extends RuntimeException {
    // TODO
}

record Task(String description, boolean done) {}

class TaskManager {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
TaskManager manager = new TaskManager();
manager.addTask("Write report"); manager.addTask("Review PR"); manager.addTask("Deploy");
manager.completeTask("Review PR");
assert manager.pendingTasks().equals(List.of("Write report", "Deploy")) && manager.doneTasks().equals(List.of("Review PR"))
assert Check.throwsA(IllegalStateException.class, () -> manager.completeTask("Review PR")) && Check.throwsA(TaskNotFoundException.class, () -> manager.completeTask("Nonexistent"))
class Run { static String missing() { try { new TaskManager().completeTask("Ship it"); return ""; } catch (TaskNotFoundException e) { return String.valueOf(e.getMessage()); } } }
assert Run.missing().contains("Ship it") && RuntimeException.class.isAssignableFrom(TaskNotFoundException.class)
assert Check.throwsA(IllegalArgumentException.class, () -> manager.addTask("Deploy")) && Check.throwsA(IllegalArgumentException.class, () -> manager.addTask(" ")) && Check.throwsA(IllegalArgumentException.class, () -> manager.addTask(null))
assert manager.pendingTasks().size() == 2 && new TaskManager().pendingTasks().isEmpty() && new TaskManager().doneTasks().isEmpty()
```

```solution
class TaskNotFoundException extends RuntimeException {
    TaskNotFoundException(String message) {
        super(message);
    }
}

record Task(String description, boolean done) {}

class TaskManager {
    private final List<Task> tasks = new ArrayList<>();

    void addTask(String description) {
        if (description == null || description.isBlank()) throw new IllegalArgumentException("description is required");
        if (tasks.stream().anyMatch(t -> t.description().equals(description))) {
            throw new IllegalArgumentException("task already exists: " + description);
        }
        tasks.add(new Task(description, false));
    }

    void completeTask(String description) {
        for (int i = 0; i < tasks.size(); i++) {
            Task t = tasks.get(i);
            if (t.description().equals(description)) {
                if (t.done()) throw new IllegalStateException("already done: " + description);
                tasks.set(i, new Task(description, true));
                return;
            }
        }
        throw new TaskNotFoundException("no task named " + description);
    }

    List<String> pendingTasks() {
        return tasks.stream().filter(t -> !t.done()).map(Task::description).collect(Collectors.toList());
    }

    List<String> doneTasks() {
        return tasks.stream().filter(Task::done).map(Task::description).collect(Collectors.toList());
    }
}
```

## Challenge: guard_clauses

Write `static double shippingCost(double weightKg, String zone)` with every check at the top, before any calculation:

- A `null` zone throws `NullPointerException` with the message `"zone"`: `Objects.requireNonNull(zone, "zone")`.
- A weight must be more than 0 and at most 30 kg; anything else throws `IllegalArgumentException` with a message containing the word `weightKg`. That includes `Double.NaN`: every comparison with `NaN` is false, so `weightKg <= 0` lets it through. Write the test the other way round: `!(weightKg > 0)`.
- `"domestic"` costs 5 + 1.5 per kg, and `"international"` costs 15 + 4 per kg. Any other zone throws `IllegalArgumentException` naming the zone.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Guards first: `Objects.requireNonNull(zone, "zone"); if (!(weightKg > 0) || weightKg > 30) throw new IllegalArgumentException("weightKg must be above 0 and at most 30, got " + weightKg);`.
---
A switch expression on the zone: `return switch (zone) { case "domestic" -> 5 + 1.5 * weightKg; case "international" -> 15 + 4 * weightKg; default -> throw new IllegalArgumentException("unknown zone: " + zone); };`.
---
After the guards, the rest of the method can assume good input. That's the point of putting every check at the top.
```

```challenge
static double shippingCost(double weightKg, String zone) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
class Run { static String message(double w, String zone) { try { shippingCost(w, zone); return ""; } catch (RuntimeException e) { return String.valueOf(e.getMessage()); } } }
assert shippingCost(2, "domestic") == 8 && shippingCost(30, "domestic") == 50 && shippingCost(0.5, "international") == 17
assert Run.message(0, "domestic").contains("weightKg") && Run.message(30.01, "domestic").contains("weightKg") && Run.message(-1, "international").contains("weightKg")
assert Check.throwsA(IllegalArgumentException.class, () -> shippingCost(Double.NaN, "domestic")) && Check.throwsA(IllegalArgumentException.class, () -> shippingCost(Double.POSITIVE_INFINITY, "domestic"))
assert Run.message(2, null).equals("zone") && Check.throwsA(NullPointerException.class, () -> shippingCost(2, null)) && Check.throwsA(NullPointerException.class, () -> shippingCost(-5, null))
assert Run.message(2, "mars").contains("mars") && Check.throwsA(IllegalArgumentException.class, () -> shippingCost(2, "Domestic"))
```

```solution
static double shippingCost(double weightKg, String zone) {
    Objects.requireNonNull(zone, "zone");
    if (!(weightKg > 0) || weightKg > 30) {
        throw new IllegalArgumentException("weightKg must be above 0 and at most 30, got " + weightKg);
    }
    return switch (zone) {
        case "domestic" -> 5 + 1.5 * weightKg;
        case "international" -> 15 + 4 * weightKg;
        default -> throw new IllegalArgumentException("unknown zone: " + zone);
    };
}
```

## Challenge: exception_chain

Real failures often arrive wrapped: an `IllegalStateException("config failed")` whose cause is the `NumberFormatException` that started it all. Write two tools for reading such a chain:

- `static Throwable rootCause(Throwable t)`: follow `getCause()` to the end of the chain and return the last exception.
- `static String describeChain(Throwable t)`: each exception as `SimpleClassName: message`, joined with `" <- "`, from the outside in: `"IllegalStateException: config failed <- NumberFormatException: For input string: \"x\""`. When an exception has no message, write only its class name.

A chain can loop back on itself (`initCause` allows it), and a naive `while` loop would then never end. Stop when you reach an exception you've already visited. Track the visited ones in a `Set` built with `Collections.newSetFromMap(new IdentityHashMap<>())`, which compares with `==`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`Set<Throwable> seen = Collections.newSetFromMap(new IdentityHashMap<>()); seen.add(t);`. Then move to the cause only while there is a new one: `while (t.getCause() != null && seen.add(t.getCause())) t = t.getCause();`.
---
`seen.add(t)` returns `false` when `t` was already in the set, which makes it a convenient "have I been here?" test.
---
For `describeChain`, walk the same way, adding `e.getClass().getSimpleName() + (e.getMessage() == null ? "" : ": " + e.getMessage())` for each exception to a `StringJoiner(" <- ")`.
```

```challenge
static Throwable rootCause(Throwable t) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static String describeChain(Throwable t) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Make { static Exception chain() { return new IllegalStateException("config failed", new IllegalArgumentException("bad port", new NumberFormatException("For input string: \"x\""))); } static Exception loop() { Exception a = new Exception("a"); Exception b = new Exception("b", a); a.initCause(b); return a; } }
assert rootCause(Make.chain()) instanceof NumberFormatException && rootCause(new RuntimeException("alone")).getMessage().equals("alone")
assert describeChain(Make.chain()).equals("IllegalStateException: config failed <- IllegalArgumentException: bad port <- NumberFormatException: For input string: \"x\"")
assert describeChain(new IllegalStateException()).equals("IllegalStateException") && describeChain(new RuntimeException("top", new NullPointerException())).equals("RuntimeException: top <- NullPointerException")
assert rootCause(Make.loop()).getMessage().equals("b") && describeChain(Make.loop()).equals("Exception: a <- Exception: b")
assert rootCause(new Exception("x", new Error("y"))) instanceof Error
```

```solution
static Throwable rootCause(Throwable t) {
    Set<Throwable> seen = Collections.newSetFromMap(new IdentityHashMap<>());
    seen.add(t);
    while (t.getCause() != null && seen.add(t.getCause())) {
        t = t.getCause();
    }
    return t;
}

static String describeChain(Throwable t) {
    Set<Throwable> seen = Collections.newSetFromMap(new IdentityHashMap<>());
    StringJoiner out = new StringJoiner(" <- ");
    for (Throwable e = t; e != null && seen.add(e); e = e.getCause()) {
        out.add(e.getClass().getSimpleName() + (e.getMessage() == null ? "" : ": " + e.getMessage()));
    }
    return out.toString();
}
```

## Course Complete

Twenty-six levels, starting from `int x = 5;` and ending with a real, record-based, exception-throwing, stream-querying system built from scratch — every one of them verified by real, live-run Java code, exactly like this final one. Every idea in between — primitives vs. objects, inheritance, generics, lambdas, streams, threads, testing — is a real, standard part of professional Java, not a simplified stand-in for it. The next real step is a real project: something with its own actual purpose, not a lesson's, applying everything here to a real, honest problem.
