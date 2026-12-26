---
series: kotlin-fundamentals
level: 14
title: Enum Classes
lang: kotlin
---

# Enum Classes

`java-fundamentals` Level 9 covered Java's `enum` — a fixed, named set of constants, richer than a plain `int` because each constant can carry its own fields and methods. Kotlin's `enum class` is nearly identical syntax carrying the same capabilities, with one addition worth calling out: it integrates directly with `when`'s exhaustiveness checking from Level 9, the same way `sealed class` did in Level 13.

## A Basic Enum Class

```kotlin
enum class Direction {
    NORTH, SOUTH, EAST, WEST
}

fun main() {
    val heading = Direction.NORTH
    println(heading)
    println(heading.name)
    println(heading.ordinal)

    println(Direction.entries)
}
```

```text
NORTH
NORTH
0
[NORTH, SOUTH, EAST, WEST]
```

**Walkthrough:** `enum class Direction { NORTH, SOUTH, EAST, WEST }` declares exactly four possible values — no other `Direction` can ever exist. Every enum constant automatically has a `.name` property (the constant's own name as a `String`) and an `.ordinal` property (its zero-based position in declaration order — `NORTH` is `0`, `SOUTH` is `1`, and so on). `Direction.entries` returns every constant as a `List<Direction>`, in declaration order — useful for iterating all possible values, or checking `Direction.entries.size`.

## Exhaustive when Over an Enum

```kotlin
enum class Direction { NORTH, SOUTH, EAST, WEST }

fun opposite(direction: Direction): Direction = when (direction) {
    Direction.NORTH -> Direction.SOUTH
    Direction.SOUTH -> Direction.NORTH
    Direction.EAST -> Direction.WEST
    Direction.WEST -> Direction.EAST
    // no else needed — the compiler knows these four ARE every Direction
}

fun main() {
    println(opposite(Direction.NORTH))
    println(opposite(Direction.EAST))
}
```

```text
SOUTH
WEST
```

**Walkthrough:** Exactly like `sealed class` in Level 13, an `enum class`'s complete set of values is known to the compiler at compile time, so a `when` over every constant needs no `else` branch — and, just as importantly, if a fifth `Direction` were added later (`NORTHEAST`, say) without updating `opposite`, this function would stop compiling immediately, flagging the exact spot that needs updating, rather than silently returning nothing (or throwing an unrelated error) the first time `NORTHEAST` reached it at runtime.

```check
What do `TrafficLight.entries` and `TrafficLight.GREEN.ordinal` give?
- [x] Every constant, in declaration order, and the position of `GREEN` in that order, counting from 0 :: Reordering the declarations changes `ordinal`, so never store it in a database or file; store `name` instead.
- [ ] The constants in alphabetical order, and a random id :: Both follow the order the constants are declared in.
- [ ] Only the constants used so far :: `entries` is always the complete list.
```

## Enum Classes With Properties and Methods

```kotlin
enum class Planet(val massKg: Double, val radiusM: Double) {
    MERCURY(3.303e+23, 2.4397e6),
    EARTH(5.976e+24, 6.37814e6),
    JUPITER(1.9e+27, 7.1492e7);   // note the semicolon — required when methods follow

    fun surfaceGravity(): Double {
        val gravitationalConstant = 6.67300E-11
        return gravitationalConstant * massKg / (radiusM * radiusM)
    }
}

fun main() {
    for (planet in Planet.entries) {
        println("${planet.name}: gravity = ${"%.2f".format(planet.surfaceGravity())} m/s²")
    }
}
```

```text
MERCURY: gravity = 3.70 m/s²
EARTH: gravity = 9.80 m/s²
JUPITER: gravity = 24.81 m/s²
```

**Walkthrough:** `enum class Planet(val massKg: Double, val radiusM: Double)` gives every constant its own constructor parameters — `MERCURY(3.303e+23, 2.4397e6)` calls that constructor with Mercury's own real mass and radius, exactly like calling any other class's constructor. The trailing `;` after the last constant (`JUPITER(...)`) is required syntax whenever an enum class has methods or additional members following its constant list — Kotlin needs that semicolon to know where the list of constants ends and the class body begins. `surfaceGravity()` is a real method, available on every constant, using that constant's own `massKg` and `radiusM`. `"%.2f".format(...)` is `String`'s own formatting method — `%.2f` means "format as a floating-point number with exactly two digits after the decimal point," the same format-string syntax `java-fundamentals`'s `printf`/`String.format` lesson covered for Java.

**SE lens:** This is meaningfully more capable than a plain integer constant or a bare set of string labels — every `Planet` constant carries its own real data and can compute its own derived values, with the compiler guaranteeing the complete set of planets is closed and every one of them was constructed correctly, with the right number of matching-typed arguments, the same way any other class's constructor is checked.

```check
`TrafficLight.valueOf("red")`. What happens?
- [ ] It returns `RED` :: `valueOf` is exact, case included.
- [x] It throws `IllegalArgumentException`: the name must match exactly, `"RED"` :: For input from people, search `entries` yourself and ignore case, as this level's parsing challenge does.
- [ ] It returns `null` :: `valueOf` throws; it never returns `null`.
```

## Recognition

```text
Today: enum class — closed, data-carrying constants with exhaustive when

Also recognized in: Java's own enum (added in Java 5, specifically to
replace the earlier "public static final int" constant-group pattern that
had no type safety at all), Swift's enum (which can also carry associated
values, blurring into sealed-class territory), and C#'s enum (closer to
C's plain integer constants — without Java/Kotlin's ability to attach real
methods and properties to each value).
```

## Challenge: traffic_light

Write `enum class TrafficLight(val durationSeconds: Int) { RED(30), YELLOW(5), GREEN(25) }` and:

- `fun next(light: TrafficLight): TrafficLight`, using an exhaustive `when` with no `else`, cycling `RED → GREEN → YELLOW → RED`;
- `fun cycleSeconds(): Int`, the length of one full cycle, worked out from `entries` so it stays right if a light's duration changes;
- `fun parseLight(text: String): TrafficLight?`, which ignores case and surrounding spaces and returns `null` for anything that isn't a light.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`TrafficLight.RED -> TrafficLight.GREEN` and so on. With all three listed, the `when` needs no `else`.
---
`TrafficLight.entries.sumOf { it.durationSeconds }`.
---
`TrafficLight.entries.firstOrNull { it.name.equals(text.trim(), ignoreCase = true) }`.
```

```challenge
enum class TrafficLight(val durationSeconds: Int) {
    RED(30), YELLOW(5), GREEN(25)
}

fun next(light: TrafficLight): TrafficLight = TODO("an exhaustive when")

fun cycleSeconds(): Int = TODO()

fun parseLight(text: String): TrafficLight? = TODO()
```

```test
assert next(TrafficLight.RED) == TrafficLight.GREEN && next(TrafficLight.GREEN) == TrafficLight.YELLOW && next(TrafficLight.YELLOW) == TrafficLight.RED
assert next(next(next(TrafficLight.GREEN))) == TrafficLight.GREEN
assert cycleSeconds() == 60 && TrafficLight.RED.durationSeconds == 30
assert parseLight("red") == TrafficLight.RED && parseLight(" Green ") == TrafficLight.GREEN && parseLight("YELLOW") == TrafficLight.YELLOW
assert parseLight("blue") == null && parseLight("") == null
```

```solution
enum class TrafficLight(val durationSeconds: Int) {
    RED(30), YELLOW(5), GREEN(25)
}

fun next(light: TrafficLight): TrafficLight = when (light) {
    TrafficLight.RED -> TrafficLight.GREEN
    TrafficLight.GREEN -> TrafficLight.YELLOW
    TrafficLight.YELLOW -> TrafficLight.RED
}

fun cycleSeconds(): Int = TrafficLight.entries.sumOf { it.durationSeconds }

fun parseLight(text: String): TrafficLight? =
    TrafficLight.entries.firstOrNull { it.name.equals(text.trim(), ignoreCase = true) }
```

## Challenge: task_priority

Enums can carry data and behaviour. Write `enum class Priority(val weight: Int) { LOW(1), MEDIUM(5), HIGH(10), URGENT(20) }` with:

- `val label: String`: the name with only its first letter capital, such as `"Medium"`;
- `fun escalate(): Priority`: the next priority up, with `URGENT` staying `URGENT`;
- in a `companion object`, `fun fromWeight(w: Int): Priority`: the highest priority whose weight is at most `w`. Anything below 1 is `LOW`.

Then `fun mostPressing(tasks: List<Pair<String, Priority>>): List<String>`: the task names, heaviest priority first, keeping the original order among equal priorities.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`val label get() = name.lowercase().replaceFirstChar { it.uppercase() }`.
---
`fun escalate() = entries[minOf(ordinal + 1, entries.size - 1)]`. The constants are declared from lowest to highest, so `ordinal + 1` is the next one up.
---
`fromWeight`: `entries.lastOrNull { it.weight <= w } ?: LOW`. `mostPressing`: `tasks.sortedByDescending { it.second.weight }.map { it.first }`. Kotlin's sort is stable, so ties keep their order.
```

```challenge
enum class Priority(val weight: Int) {
    LOW(1), MEDIUM(5), HIGH(10), URGENT(20);

    val label: String
        get() = TODO()

    fun escalate(): Priority = TODO()

    companion object {
        fun fromWeight(w: Int): Priority = TODO()
    }
}

fun mostPressing(tasks: List<Pair<String, Priority>>): List<String> = TODO()
```

```test
assert Priority.MEDIUM.label == "Medium" && Priority.URGENT.label == "Urgent"
assert Priority.LOW.escalate() == Priority.MEDIUM && Priority.HIGH.escalate() == Priority.URGENT && Priority.URGENT.escalate() == Priority.URGENT
assert Priority.fromWeight(7) == Priority.MEDIUM && Priority.fromWeight(10) == Priority.HIGH && Priority.fromWeight(100) == Priority.URGENT && Priority.fromWeight(0) == Priority.LOW
assert mostPressing(listOf("a" to Priority.LOW, "b" to Priority.URGENT, "c" to Priority.LOW, "d" to Priority.HIGH)) == listOf("b", "d", "a", "c")
assert mostPressing(listOf()).isEmpty() && Priority.fromWeight(4) == Priority.LOW
```

```solution
enum class Priority(val weight: Int) {
    LOW(1), MEDIUM(5), HIGH(10), URGENT(20);

    val label: String
        get() = name.lowercase().replaceFirstChar { it.uppercase() }

    fun escalate(): Priority = entries[minOf(ordinal + 1, entries.size - 1)]

    companion object {
        fun fromWeight(w: Int): Priority = entries.lastOrNull { it.weight <= w } ?: LOW
    }
}

fun mostPressing(tasks: List<Pair<String, Priority>>): List<String> =
    tasks.sortedByDescending { it.second.weight }.map { it.first }
```

## Challenge: weekdays

Write `enum class Day { MON, TUE, WED, THU, FRI, SAT, SUN }` and three extensions or members:

- `val isWeekend: Boolean`, using an exhaustive `when` (no `else`);
- `fun plusDays(n: Int): Day`, which wraps around the week in both directions: `SUN.plusDays(1)` is `MON`, `MON.plusDays(-1)` is `SUN`, and any size of `n` works;
- `fun nextWorkday(): Day`: the first day after this one that isn't a weekend (`FRI` → `MON`, `SAT` → `MON`, `MON` → `TUE`).

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`val isWeekend get() = when (this) { SAT, SUN -> true; MON, TUE, WED, THU, FRI -> false }`. Listing every day is what makes it exhaustive.
---
`%` keeps the sign of the left side, so `-1 % 7` is `-1`. `Math.floorMod(ordinal + n, 7)` always gives 0 to 6.
---
`nextWorkday`: `var d = plusDays(1); while (d.isWeekend) d = d.plusDays(1); return d`.
```

```challenge
enum class Day {
    MON, TUE, WED, THU, FRI, SAT, SUN;

    val isWeekend: Boolean
        get() = TODO()

    fun plusDays(n: Int): Day = TODO()

    fun nextWorkday(): Day = TODO()
}
```

```test
assert Day.SAT.isWeekend && Day.SUN.isWeekend && !Day.FRI.isWeekend && Day.entries.count { it.isWeekend } == 2
assert Day.SUN.plusDays(1) == Day.MON && Day.MON.plusDays(-1) == Day.SUN && Day.WED.plusDays(14) == Day.WED
assert Day.MON.plusDays(-15) == Day.SUN && Day.THU.plusDays(1000) == Day.WED && Day.TUE.plusDays(0) == Day.TUE
assert Day.FRI.nextWorkday() == Day.MON && Day.SAT.nextWorkday() == Day.MON && Day.SUN.nextWorkday() == Day.MON
assert Day.MON.nextWorkday() == Day.TUE && Day.THU.nextWorkday() == Day.FRI
```

```solution
enum class Day {
    MON, TUE, WED, THU, FRI, SAT, SUN;

    val isWeekend: Boolean
        get() = when (this) {
            SAT, SUN -> true
            MON, TUE, WED, THU, FRI -> false
        }

    fun plusDays(n: Int): Day = entries[Math.floorMod(ordinal + n, entries.size)]

    fun nextWorkday(): Day {
        var d = plusDays(1)
        while (d.isWeekend) d = d.plusDays(1)
        return d
    }
}
```
