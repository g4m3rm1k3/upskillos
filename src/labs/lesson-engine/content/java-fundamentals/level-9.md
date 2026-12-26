---
series: java-fundamentals
level: 9
title: Enums
lang: java
---

# Enums

Level 6's `Status` idea — a value that's genuinely one of a small, fixed set of options — has been quietly representable only as a `String` or an `int` so far, with nothing stopping a typo like `"activ"` or an out-of-range `99` from compiling just fine. An **enum** makes the fixed set of options part of the type system itself: the compiler enforces that a variable of that type can only ever hold one of the named values.

## A Basic Enum

```java
enum Day {
    MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY, SUNDAY
}

public class Main {
    public static void main(String[] args) {
        Day today = Day.WEDNESDAY;
        System.out.println(today);
        System.out.println(today == Day.WEDNESDAY);

        for (Day d : Day.values()) {
            System.out.print(d + " ");
        }
        System.out.println();
        System.out.println(today.ordinal());
    }
}
```

```text
WEDNESDAY
true
MONDAY TUESDAY WEDNESDAY THURSDAY FRIDAY SATURDAY SUNDAY 
2
```

`enum Day { MONDAY, TUESDAY, ... }` — declares a brand-new type, `Day`, whose only possible values are exactly the seven named constants listed. `Day today = "wednesday";` would be a compile error — a `Day` can never hold a plain `String`, and `Day someOtherValue = Day.MONDAY;` is the *only* way to get a `Day` at all.

`today == Day.WEDNESDAY` — enum constants are compared safely with `==` (unlike `String`'s own `==` trap from Level 4) because each named constant (`MONDAY`, `WEDNESDAY`, ...) is really one single, unique object that exists exactly once for the whole program — `Day.WEDNESDAY` always refers to that same object, everywhere it appears.

`Day.values()` — a method the compiler generates automatically for every enum, returning every constant in declaration order as a `Day[]`. `today.ordinal()` — another automatically-generated method: the constant's `0`-based position in that declaration order (`WEDNESDAY` is third, so `ordinal()` is `2`).

## Enums With Fields and a Constructor

```java
enum Planet {
    MERCURY(3.3e23, 2.4e6),
    EARTH(5.9e24, 6.4e6);

    final double mass;
    final double radius;

    Planet(double mass, double radius) {
        this.mass = mass;
        this.radius = radius;
    }

    double gravity() {
        double G = 6.67e-11;
        return G * mass / (radius * radius);
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.printf("%.2f%n", Planet.EARTH.gravity());
    }
}
```

```text
9.61
```

An enum isn't limited to bare names — it's a real class underneath, and can carry its own fields, its own constructor, and its own methods exactly like `Rectangle` (Level 7) could. `MERCURY(3.3e23, 2.4e6)` — each constant calls the enum's own constructor with its specific values, run exactly once, the moment the enum type is first loaded.

`final double mass;` — `final` (Level 8) here means each constant's `mass` is set once, in its own constructor call, and never changes afterward — appropriate, since `EARTH`'s mass shouldn't be reassignable at runtime any more than `EARTH` itself should stop being `EARTH`.

`Planet.EARTH.gravity()` — an ordinary instance method call (Level 7's own `r.area()` shape), just called on an enum constant instead of a `new`-created object.

```check
Is `Direction.NORTH == Direction.valueOf("NORTH")` true?
- [x] Yes: each enum constant is the only object of its kind, so `==` is a safe comparison :: Enums are the one class type where `==` and `equals` always agree.
- [ ] No: `valueOf` builds a new object :: `valueOf` looks up the existing constant; it never creates one.
- [ ] It throws, because `valueOf` needs lower case :: `valueOf` needs the exact name, and `"NORTH"` is exactly the name.
```

```check
An enum `Planet` has a constructor `Planet(double mass)`. Can other code write `new Planet(5.97e24)`?
- [ ] Yes, if the constructor is public :: An enum constructor can't be public; it is always private.
- [x] No: the constants listed in the enum are the only instances there will ever be :: That fixed set is what lets a `switch` over the enum cover every case.
- [ ] Yes, but only inside the same package :: No code outside the enum's own constant list can call its constructor.
```

## Enums in a switch, and valueOf

```java
enum Status { ACTIVE, PAUSED, DONE }

public class Main {
    static String describe(Status s) {
        switch (s) {
            case ACTIVE: return "Running now";
            case PAUSED: return "On hold";
            case DONE: return "Finished";
            default: return "Unknown";
        }
    }

    public static void main(String[] args) {
        System.out.println(describe(Status.ACTIVE));
        System.out.println(describe(Status.PAUSED));
        System.out.println(Status.valueOf("DONE"));
    }
}
```

```text
Running now
On hold
DONE
```

`switch (s) { case ACTIVE: ... }` — inside a `switch` over an enum, case labels use the bare constant name (`ACTIVE`, not `Status.ACTIVE`) — the compiler already knows every case must be a `Status`, so the type prefix would be redundant. This is exactly Level 1's `switch` statement, now switching over an enum instead of an `int`.

`Status.valueOf("DONE")` — the reverse of printing: parses a `String` back into the matching enum constant, throwing `IllegalArgumentException` (Level 10 covers exceptions in depth) if no constant matches that exact name.

**CS lens:** Under the hood, every enum constant really is a `static final` (Level 8) instance of a real, compiler-generated class — `Day.MONDAY` is genuinely an object, not a disguised integer the way C's older `enum` was. This is exactly why `==` is safe on enum constants (there is only ever one instance of `Day.MONDAY` for the entire program to compare against) and why an enum can carry real fields and methods, as `Planet` just did — something a plain integer constant never could.

**SE lens:** An enum replaces a whole category of bugs a `String` or `int` "status field" invites — a stray `"actvie"` typo, or a `3` meant for a status that only ever went up to `2` — with something the compiler checks *before the program ever runs*. Reach for an enum the instant a value is genuinely one of a small, fixed, known-in-advance set of options; reach for a plain `String` or `int` instead only when the real set of valid values is open-ended or comes from outside the program (user input, a database row) rather than being fixed by the code itself.

## Challenge: opposite

Using `enum Direction { NORTH, EAST, SOUTH, WEST }` (the order is clockwise), write:

- `static Direction opposite(Direction d)`: `NORTH` ↔ `SOUTH`, `EAST` ↔ `WEST`.
- `static Direction turnRight(Direction d)`: one step clockwise, with `WEST` turning to `NORTH`.
- `static Direction turn(Direction d, int quarterTurns)`: positive numbers turn clockwise and negative ones anticlockwise, any number of times. `turn(NORTH, -1)` is `WEST`, and `turn(NORTH, 9)` is `EAST`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`opposite` is a `switch` with four cases. A switch expression (`return switch (d) { case NORTH -> SOUTH; ... };`) won't compile if you leave a constant out.
---
`d.ordinal()` is the constant's position (NORTH = 0 ... WEST = 3), and `Direction.values()` is the array in that order. One step clockwise is `values()[(d.ordinal() + 1) % 4]`.
---
For `turn`, Java's `%` keeps the sign: `-1 % 4` is `-1`. `Math.floorMod(d.ordinal() + quarterTurns, 4)` always gives 0–3.
```

```challenge
enum Direction { NORTH, EAST, SOUTH, WEST }

static Direction opposite(Direction d) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static Direction turnRight(Direction d) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static Direction turn(Direction d, int quarterTurns) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
assert opposite(Direction.NORTH) == Direction.SOUTH && opposite(Direction.SOUTH) == Direction.NORTH && opposite(Direction.EAST) == Direction.WEST && opposite(Direction.WEST) == Direction.EAST
assert turnRight(Direction.NORTH) == Direction.EAST && turnRight(Direction.WEST) == Direction.NORTH
assert turn(Direction.NORTH, -1) == Direction.WEST && turn(Direction.NORTH, 9) == Direction.EAST && turn(Direction.SOUTH, 0) == Direction.SOUTH
assert turn(Direction.EAST, -6) == Direction.WEST && turn(Direction.WEST, 2) == Direction.EAST
assert Arrays.stream(Direction.values()).allMatch(d -> turn(d, 2) == opposite(d) && turn(d, 1) == turnRight(d))
```

```solution
enum Direction { NORTH, EAST, SOUTH, WEST }

static Direction opposite(Direction d) {
    return switch (d) {
        case NORTH -> Direction.SOUTH;
        case SOUTH -> Direction.NORTH;
        case EAST -> Direction.WEST;
        case WEST -> Direction.EAST;
    };
}

static Direction turnRight(Direction d) {
    return turn(d, 1);
}

static Direction turn(Direction d, int quarterTurns) {
    Direction[] all = Direction.values();
    return all[Math.floorMod(d.ordinal() + quarterTurns, all.length)];
}
```

## Challenge: coin_values

Write an enum whose constants carry data: `enum Coin` with `PENNY(1)`, `NICKEL(5)`, `DIME(10)`, `QUARTER(25)`, a private final `cents` field and an `int cents()` method. Then:

- `static int total(List<Coin> coins)`: the value in cents.
- `static List<Coin> change(int cents)`: the fewest coins making `cents`, largest first. `change(41)` is `[QUARTER, DIME, NICKEL, PENNY]` and `change(0)` is empty. A negative amount throws `IllegalArgumentException`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
The constants come first, then a semicolon, then the field and constructor: `PENNY(1), NICKEL(5), DIME(10), QUARTER(25); private final int cents; Coin(int cents) { this.cents = cents; }`.
---
`change` is greedy: go through the coins from largest to smallest, and while the coin fits in what's left, add it and subtract its value.
---
`Coin.values()` lists the constants in declaration order, smallest first, so loop from the last index down to 0.
```

```challenge
enum Coin {
    // TODO: PENNY(1), NICKEL(5), DIME(10), QUARTER(25); then the field, constructor and cents()
}

static int total(List<Coin> coins) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static List<Coin> change(int cents) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
assert Coin.PENNY.cents() == 1 && Coin.NICKEL.cents() == 5 && Coin.DIME.cents() == 10 && Coin.QUARTER.cents() == 25
assert total(List.of(Coin.QUARTER, Coin.QUARTER, Coin.DIME, Coin.PENNY)) == 61 && total(List.of()) == 0
assert change(41).equals(List.of(Coin.QUARTER, Coin.DIME, Coin.NICKEL, Coin.PENNY)) && change(0).isEmpty()
assert change(99).size() == 9 && total(change(99)) == 99 && change(30).equals(List.of(Coin.QUARTER, Coin.NICKEL))
assert Check.throwsA(IllegalArgumentException.class, () -> change(-1))
```

```solution
enum Coin {
    PENNY(1), NICKEL(5), DIME(10), QUARTER(25);

    private final int cents;

    Coin(int cents) {
        this.cents = cents;
    }

    int cents() { return cents; }
}

static int total(List<Coin> coins) {
    int sum = 0;
    for (Coin c : coins) sum += c.cents();
    return sum;
}

static List<Coin> change(int cents) {
    if (cents < 0) throw new IllegalArgumentException("negative amount: " + cents);
    List<Coin> result = new ArrayList<>();
    Coin[] coins = Coin.values();
    for (int i = coins.length - 1; i >= 0; i--) {
        while (cents >= coins[i].cents()) {
            result.add(coins[i]);
            cents -= coins[i].cents();
        }
    }
    return result;
}
```

## Challenge: parse_weekday

Using `enum Weekday { MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY, SUNDAY }`, write:

- `static Weekday parseDay(String text)`: ignores case and surrounding spaces, and accepts the full name or its first three letters, so `" friday "` and `"Fri"` both give `FRIDAY`. Anything else, `null` included, throws `IllegalArgumentException` with a message that contains the text it was given.
- `static boolean isWeekend(Weekday d)`: `true` for Saturday and Sunday.

`Weekday.valueOf("friday")` throws, because it only matches the exact upper-case name.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Clean the input first: `String t = text.trim().toUpperCase(Locale.ROOT);`. Check for `null` before calling `trim()`.
---
Loop over `Weekday.values()`: a day matches if `d.name().equals(t)`, or if `t.length() == 3 && d.name().startsWith(t)`.
---
After the loop, nothing matched: `throw new IllegalArgumentException("not a weekday: " + text);`.
```

```challenge
enum Weekday { MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY, SUNDAY }

static Weekday parseDay(String text) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static boolean isWeekend(Weekday d) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
class Run { static String message(String s) { try { parseDay(s); return ""; } catch (IllegalArgumentException e) { return String.valueOf(e.getMessage()); } } }
assert parseDay(" friday ") == Weekday.FRIDAY && parseDay("Fri") == Weekday.FRIDAY && parseDay("MONDAY") == Weekday.MONDAY && parseDay("sun") == Weekday.SUNDAY
assert Check.throwsA(IllegalArgumentException.class, () -> parseDay("fr")) && Check.throwsA(IllegalArgumentException.class, () -> parseDay("fridays")) && Check.throwsA(IllegalArgumentException.class, () -> parseDay("frid"))
assert Check.throwsA(IllegalArgumentException.class, () -> parseDay(null)) && Run.message("Funday").contains("Funday")
assert isWeekend(Weekday.SATURDAY) && isWeekend(Weekday.SUNDAY) && !isWeekend(Weekday.FRIDAY) && !isWeekend(Weekday.MONDAY)
assert Arrays.stream(Weekday.values()).allMatch(d -> parseDay(d.name().toLowerCase()) == d && parseDay(d.name().substring(0, 3)) == d)
```

```solution
enum Weekday { MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY, SUNDAY }

static Weekday parseDay(String text) {
    if (text == null) throw new IllegalArgumentException("not a weekday: null");
    String t = text.trim().toUpperCase(Locale.ROOT);
    for (Weekday d : Weekday.values()) {
        if (d.name().equals(t) || (t.length() == 3 && d.name().startsWith(t))) return d;
    }
    throw new IllegalArgumentException("not a weekday: " + text);
}

static boolean isWeekend(Weekday d) {
    return switch (d) {
        case SATURDAY, SUNDAY -> true;
        default -> false;
    };
}
```
