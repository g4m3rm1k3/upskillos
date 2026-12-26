---
series: java-fundamentals
level: 6
title: Access Modifiers & Packages
lang: java
---

# Access Modifiers & Packages

Every field and method so far has been reachable from anywhere it's been used. Real Java code deliberately restricts that — controlling exactly which other code is allowed to see or touch a given piece of a class, and organizing related classes together so that control has something to work with beyond a single file.

## public, private, and Default (Package-Private)

```java
class Account {
    public String owner;
    private double balance;
    int internalCode;

    Account(String owner, double balance) {
        this.owner = owner;
        this.balance = balance;
        this.internalCode = 1;
    }

    double getBalance() { return balance; }
}

public class Main {
    public static void main(String[] args) {
        Account acc = new Account("Alice", 100.0);
        System.out.println(acc.owner);
        System.out.println(acc.getBalance());
        System.out.println(acc.internalCode);
    }
}
```

```text
Alice
100.0
1
```

`public String owner;` — reachable from any code, anywhere, that has an `Account` reference. `acc.owner` reads it directly, no method needed.

`private double balance;` — reachable only from inside `Account`'s own code. `acc.balance` from `Main` would be a compile error; `getBalance()` exists specifically to expose it safely, read-only, from outside.

`int internalCode;` — no modifier at all. This is Java's fourth access level, **default** (also called **package-private**): reachable from any class in the *same package*, but not from a different one. Since this whole example lives in one file with no `package` statement, `Account` and `Main` are both in Java's unnamed default package together — which is exactly why `acc.internalCode` compiles here, the same way `acc.owner`'s `public` field does.

`double getBalance() { return balance; }` — no modifier either, so this method is also package-private, not truly `public`; only classes in the same package could call it. A real library exposing this to outside callers would mark it `public` explicitly.

```check
Inside class `Account`, a method reads `other.balance` where `balance` is `private` and `other` is a different `Account` object. Does it compile?
- [x] Yes: `private` means "only code in this class", and the method is in the class; it's not "only this object" :: That's how `equals` methods compare private fields of two instances.
- [ ] No: each object can only see its own private fields :: Access is decided per class, not per object.
- [ ] Only if `other` is `final` :: `final` has nothing to do with access.
```

```check
A field has no access modifier at all. Who can use it?
- [ ] Everyone :: That's `public`.
- [x] Code in the same package only, sometimes called "package-private" :: Subclasses in other packages can't see it either.
- [ ] Only the class itself :: That's `private`.
```

## protected — Package Access, Plus Subclasses Elsewhere

```java
class Base {
    protected int value = 10;
    private int secret = 20;
}

class Derived extends Base {
    void show() {
        System.out.println(value);
    }
}

public class Main {
    public static void main(String[] args) {
        Derived d = new Derived();
        d.show();
        System.out.println(d.value);
    }
}
```

```text
10
10
```

`protected int value = 10;` — reachable from the same package (like the default level above) **and** from any subclass, even one that later lives in a different package. `Derived extends Base` (Level 11 covers `extends` and inheritance in full) can read `value` directly inside its own `show()` method, exactly as if `value` were its own field.

`private int secret = 20;` — even `Derived`, despite inheriting from `Base`, cannot see `secret` at all; `private` means "this class and only this class," with no exception for subclasses.

`d.value` — printed successfully from `Main` too, here, because everything in this example still shares the same default package; a real `protected` field in a genuinely different package would only be reachable through inheritance, not through a plain object reference like this one.

## Access Level Summary

| Modifier | Same class | Same package | Subclass, other package | Unrelated class, other package |
|---|---|---|---|---|
| `public` | yes | yes | yes | yes |
| `protected` | yes | yes | yes | no |
| *(default)* | yes | yes | no | no |
| `private` | yes | no | no | no |

**SE lens:** The real engineering principle behind all four levels is **encapsulation** — exposing only what other code genuinely needs, and nothing more. Starting every field `private` and widening access only when a real reason appears (a getter, a subclass that legitimately needs direct access) catches bugs *earlier*: code that should never have touched `balance` directly simply cannot compile if it tries. Starting everything `public` "to be safe" does the opposite — it makes every field a place any other class could reach in and corrupt, with the compiler offering no help finding those places later.

## Packages and import

```java
import java.util.List;
import java.util.ArrayList;

public class Main {
    public static void main(String[] args) {
        List<String> list = new ArrayList<>();
        list.add("a");
        System.out.println(list);
    }
}
```

```text
[a]
```

`import java.util.List;` — every class this course has used outside `java.lang` (`ArrayList`, `Arrays`, and now `List`) actually lives in a **package** — Java's namespacing mechanism, grouping related classes under a dotted name (`java.util`) the way a folder groups related files. `import` brings a specific class's short name (`List`, not the full `java.util.List`) into scope for the rest of the file.

`java.lang` (holding `String`, `Math`, `System`) is the one package every Java file gets automatically, without needing its own `import` — every other package, including ones a real project defines itself (`package com.example.billing;` at the very top of a file, placing every class in that file into that package), needs an explicit `import` wherever its classes are used from outside.

```text
// A real multi-file project's package layout — shown for reference only, not run here:
com/example/billing/Invoice.java     → package com.example.billing;
com/example/billing/Payment.java     → package com.example.billing;
com/example/shipping/Order.java      → package com.example.shipping;
```

This sandbox always compiles a single file with no `package` statement of its own (the unnamed default package used throughout this lesson) — real, multi-file Java projects use `package` declarations like the ones above to organize classes across directories that physically mirror the dotted package name, and to let package-private (default) access actually mean something across more than one file.

## Challenge: can_access

Write `static boolean canAccess(String modifier, String context)` that applies Java's access table.

- `modifier`: `"public"`, `"protected"`, `"default"` (no modifier written) or `"private"`.
- `context`, where the code trying to use the member lives: `"same-class"`, `"same-package"`, `"subclass-other-package"` or `"unrelated-other-package"`.

An unknown modifier or context throws `IllegalArgumentException`.

The four contexts are in order of distance, and each modifier reaches a little further than the one before it. Turn the context into a number and the whole table is four comparisons.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Map the context to a distance: `int reach = switch (context) { case "same-class" -> 0; case "same-package" -> 1; case "subclass-other-package" -> 2; case "unrelated-other-package" -> 3; default -> throw ...; };`.
---
Then: `private` reaches 0, `default` reaches up to 1, `protected` up to 2, `public` everything.
---
Note that `protected` includes the same package: a non-subclass in the same package *can* use a protected member.
```

```challenge
static boolean canAccess(String modifier, String context) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
assert canAccess("public", "unrelated-other-package") && canAccess("private", "same-class") && !canAccess("private", "same-package") && canAccess("public", "same-class")
assert canAccess("protected", "subclass-other-package") && !canAccess("protected", "unrelated-other-package") && canAccess("protected", "same-package")
assert canAccess("default", "same-package") && !canAccess("default", "subclass-other-package") && !canAccess("default", "unrelated-other-package") && canAccess("default", "same-class")
assert !canAccess("private", "subclass-other-package") && canAccess("public", "subclass-other-package")
assert Check.throwsA(IllegalArgumentException.class, () -> canAccess("internal", "same-class")) && Check.throwsA(IllegalArgumentException.class, () -> canAccess("public", "elsewhere"))
```

```solution
static boolean canAccess(String modifier, String context) {
    int reach = switch (context) {
        case "same-class" -> 0;
        case "same-package" -> 1;
        case "subclass-other-package" -> 2;
        case "unrelated-other-package" -> 3;
        default -> throw new IllegalArgumentException("unknown context: " + context);
    };
    return switch (modifier) {
        case "private" -> reach == 0;
        case "default" -> reach <= 1;
        case "protected" -> reach <= 2;
        case "public" -> true;
        default -> throw new IllegalArgumentException("unknown modifier: " + modifier);
    };
}
```

## Challenge: thermostat

Encapsulation means the object guards its own rules. Write a `Thermostat` class:

- Private fields only. The tests check every field with reflection.
- A constructor `Thermostat(double min, double max)`: `min` must be below `max`, or it throws `IllegalArgumentException`. The target starts at `min`. `min` and `max` never change afterwards, so make them `final`.
- `boolean setTarget(double value)`: within `min..max` (inclusive), stores it and returns `true`; outside, changes nothing and returns `false`.
- `double getTarget()`.

With a public `target` field, any code could write `t.target = 500;` and the range rule would mean nothing.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`private final double min;` can be assigned once, in the constructor, and never again.
---
In the constructor, check first: `if (min >= max) throw new IllegalArgumentException("min must be below max");`, then `this.min = min;` and so on. `this.` tells the field apart from the parameter with the same name.
---
`setTarget`: `if (value < min || value > max) return false; target = value; return true;`.
```

```challenge
class Thermostat {
    double min, max, target; // TODO: private; min and max fixed once set

    Thermostat(double min, double max) {
        // TODO: refuse min >= max; start the target at min
    }

    boolean setTarget(double value) {
        // TODO
        return false;
    }

    double getTarget() {
        return target;
    }
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
class Run { static boolean flow() { Thermostat t = new Thermostat(10, 30); boolean ok = t.setTarget(21.5); boolean bad = t.setTarget(31); return ok && !bad && t.getTarget() == 21.5; } static boolean edges() { Thermostat t = new Thermostat(10, 30); return t.setTarget(30) && t.getTarget() == 30 && t.setTarget(10) && !t.setTarget(9.99) && t.getTarget() == 10; } }
assert new Thermostat(10, 30).getTarget() == 10 && Run.flow()
assert Run.edges()
assert Check.throwsA(IllegalArgumentException.class, () -> new Thermostat(30, 10)) && Check.throwsA(IllegalArgumentException.class, () -> new Thermostat(5, 5))
assert Thermostat.class.getDeclaredFields().length >= 3 && Arrays.stream(Thermostat.class.getDeclaredFields()).allMatch(f -> java.lang.reflect.Modifier.isPrivate(f.getModifiers()))
```

```solution
class Thermostat {
    private final double min;
    private final double max;
    private double target;

    Thermostat(double min, double max) {
        if (min >= max) throw new IllegalArgumentException("min must be below max");
        this.min = min;
        this.max = max;
        this.target = min;
    }

    boolean setTarget(double value) {
        if (value < min || value > max) return false;
        target = value;
        return true;
    }

    double getTarget() {
        return target;
    }
}
```

## Challenge: immutable_point

An **immutable** object can never change after it's built, so it can be shared freely: no one holding it can alter it behind your back. `String` works this way. Write an immutable `Point`:

- `final class Point`, so no subclass can add mutable state.
- `private final int x, y`, set by a constructor `Point(int x, int y)`; read with `getX()` and `getY()`.
- `Point withX(int newX)` and `Point translate(int dx, int dy)` return **new** points; the original is untouched.
- `toString()` gives `"(x, y)"`.

The tests check with reflection that the class and every field are `final` and the fields `private`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Every "change" builds a new object: `return new Point(newX, y);`.
---
`final` on the class: `final class Point { ... }`. `final` on a field: it must be assigned exactly once, in the constructor.
---
`@Override public String toString() { return "(" + x + ", " + y + ")"; }`. `toString` is public in `Object`, so the override must be public too.
```

```challenge
class Point { // TODO: make the class and its fields immutable
    int x, y;

    Point(int x, int y) {
        this.x = x;
        this.y = y;
    }

    int getX() { return x; }
    int getY() { return y; }

    Point withX(int newX) {
        x = newX; // TODO: don't change this point
        return this;
    }

    Point translate(int dx, int dy) {
        // TODO
        throw new UnsupportedOperationException("TODO");
    }
}
```

```test
class Run { static boolean unchanged() { Point p = new Point(1, 2); Point q = p.withX(5); return p.getX() == 1 && q.getX() == 5 && q.getY() == 2 && p != q; } static boolean moved() { Point p = new Point(1, 2); Point q = p.translate(3, -4); return q.getX() == 4 && q.getY() == -2 && p.getX() == 1 && p.getY() == 2; } }
assert Run.unchanged()
assert Run.moved()
assert new Point(3, -7).toString().equals("(3, -7)") && new Point(0, 0).withX(9).toString().equals("(9, 0)")
assert java.lang.reflect.Modifier.isFinal(Point.class.getModifiers())
assert Arrays.stream(Point.class.getDeclaredFields()).allMatch(f -> java.lang.reflect.Modifier.isPrivate(f.getModifiers()) && java.lang.reflect.Modifier.isFinal(f.getModifiers()))
```

```solution
final class Point {
    private final int x;
    private final int y;

    Point(int x, int y) {
        this.x = x;
        this.y = y;
    }

    int getX() { return x; }
    int getY() { return y; }

    Point withX(int newX) {
        return new Point(newX, y);
    }

    Point translate(int dx, int dy) {
        return new Point(x + dx, y + dy);
    }

    @Override
    public String toString() {
        return "(" + x + ", " + y + ")";
    }
}
```
