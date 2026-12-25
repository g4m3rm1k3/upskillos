---
series: csharp-fundamentals
level: 9
title: Enums
lang: csharp
---

# Enums

A `Direction` genuinely only ever needs to be one of four things — north, south, east, or west. Representing it as a `string` (`"North"`) or an `int` (`0`) both work, but neither actually *prevents* an invalid value: nothing stops `"Nrth"` (a typo) or `99` (meaningless) from being assigned. An **enum** is a real, named, closed set of possible values — the type system itself enforces that a `Direction` variable can only ever hold one of the values actually listed.

## Declaring and Using an Enum

```csharp
using System;

enum Direction { North, South, East, West }

class Program
{
    static void Main()
    {
        Direction d = Direction.North;
        Console.WriteLine(d);
        Console.WriteLine((int)d);

        Direction d2 = Direction.West;
        Console.WriteLine((int)d2);
    }
}
```

```output
North
0
3
```

`enum Direction { North, South, East, West }` — declares a new type, `Direction`, whose only possible values are the four named ones.

`Direction d = Direction.North;` — a value is always written as `EnumType.ValueName`, never just `North` alone — the full name states unambiguously which enum it belongs to.

`Console.WriteLine(d);` — printing an enum value prints its **name**, `"North"`, not a raw number.

`(int)d` — every enum value has an underlying `int`, assigned automatically in declaration order starting at `0`: `North` is `0`, `South` is `1`, `East` is `2`, `West` is `3`.

## Assigning Specific Underlying Values

```csharp
using System;

enum Status { Pending = 1, Active = 5, Closed = 10 }

class Program
{
    static void Main()
    {
        Status s = Status.Active;
        Console.WriteLine((int)s);
        Console.WriteLine(s);
    }
}
```

```output
5
Active
```

`enum Status { Pending = 1, Active = 5, Closed = 10 }` — explicit underlying values, instead of the automatic `0, 1, 2, ...`. Useful when the numbers themselves carry real meaning — a status code stored in a database, for instance, where `5` needs to mean exactly `Active` even if more values get inserted between existing ones later.

```check
`enum Size { Small, Medium, Large }`. What is `(int)Size.Large`?
- [ ] 3 :: Numbering starts at 0, not 1.
- [x] 2: members are numbered 0, 1, 2 in the order they're declared :: Unless you assign values yourself.
- [ ] It doesn't compile: enums aren't numbers :: Every enum has an underlying integer type, `int` by default.
```

```check
`(Size)7` compiles and runs. What is it?
- [x] A `Size` whose value is 7, which matches no named member: casts to an enum are not checked :: That's why a `switch` over an enum still needs a `default` that throws.
- [ ] `Size.Large`, the last member :: No clamping happens.
- [ ] It throws `InvalidCastException` :: No check is made at all.
```

## Enums in a switch

```csharp
using System;

enum Direction { North, South, East, West }

class Program
{
    static string Describe(Direction d)
    {
        switch (d)
        {
            case Direction.North: return "Up";
            case Direction.South: return "Down";
            case Direction.East: return "Right";
            case Direction.West: return "Left";
            default: return "Unknown";
        }
    }

    static void Main()
    {
        Console.WriteLine(Describe(Direction.East));
    }
}
```

```output
Right
```

`case Direction.North:` — a `switch` (Level 1) over an enum reads naturally: every real case is named directly, and — because `Direction` only has four possible values — a reader can see at a glance whether every one of them was actually handled. `default:` remains present as a safety net, but with an enum, the compiler already guarantees `d` can never be anything the four `case`s didn't already anticipate.

**SE lens:** This is the real, practical payoff enums have over a raw `int` or `string` status code: a typo in a `string` (`"Actve"`) compiles fine and fails silently at runtime; the equivalent typo in an enum (`Status.Actve`) is a compile error, caught before the program ever runs, because `Actve` simply does not exist as a member of `Status`.

## Enum.Parse and Enum.GetValues

```csharp
using System;

enum Direction { North, South, East, West }

class Program
{
    static void Main()
    {
        Direction d = (Direction)Enum.Parse(typeof(Direction), "South");
        Console.WriteLine(d);

        foreach (Direction dir in Enum.GetValues(typeof(Direction)))
        {
            Console.Write(dir + " ");
        }
        Console.WriteLine();
    }
}
```

```output
South
North South East West 
```

`Enum.Parse(typeof(Direction), "South")` — converts a real, runtime `string` (perhaps read from a file or typed by a user) into the matching `Direction` value. Returns `object`, so `(Direction)` casts it back to the real enum type — useful specifically because the string isn't known until the program is already running, unlike `Direction.South`, which only works when the value is known while writing the code.

`Enum.GetValues(typeof(Direction))` — returns every value the enum defines, in declaration order — a real, reflective way to loop over "all four directions" without hand-listing them.

## Challenge: opposite_direction

Declare `enum Direction { North, South, East, West }` and write two methods:

- `static Direction Opposite(Direction d)`: North ↔ South, East ↔ West.
- `static Direction TurnRight(Direction d)`: a quarter turn clockwise, North → East → South → West → North.

Both throw `ArgumentOutOfRangeException` for a value that isn't one of the four. Casts to an enum aren't checked, so `(Direction)42` is a real value your method can receive.

Tempting shortcut: `(Direction)(((int)d + 1) % 4)`. Look at the order the members are declared in before you trust arithmetic on them.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A `switch` with one `case` per member says exactly what you mean: `case Direction.North: return Direction.South;`.
---
The members are numbered North = 0, South = 1, East = 2, West = 3, so adding 1 turns North into South, not East. Spell out each turn instead.
---
Finish each switch with `default: throw new ArgumentOutOfRangeException(nameof(d));`.
```

```challenge
enum Direction { North, South, East, West }

static Direction Opposite(Direction d)
{
    // TODO
    throw new NotImplementedException();
}

static Direction TurnRight(Direction d)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert Opposite(Direction.North) == Direction.South && Opposite(Direction.South) == Direction.North && Opposite(Direction.East) == Direction.West && Opposite(Direction.West) == Direction.East
assert TurnRight(Direction.North) == Direction.East && TurnRight(Direction.East) == Direction.South && TurnRight(Direction.South) == Direction.West && TurnRight(Direction.West) == Direction.North
assert TurnRight(TurnRight(Direction.South)) == Opposite(Direction.South) && TurnRight(TurnRight(TurnRight(TurnRight(Direction.East)))) == Direction.East
assert Throws<ArgumentOutOfRangeException>(() => Opposite((Direction)42)) && Throws<ArgumentOutOfRangeException>(() => TurnRight((Direction)(-1)))
```

```solution
enum Direction { North, South, East, West }

static Direction Opposite(Direction d)
{
    switch (d)
    {
        case Direction.North: return Direction.South;
        case Direction.South: return Direction.North;
        case Direction.East: return Direction.West;
        case Direction.West: return Direction.East;
        default: throw new ArgumentOutOfRangeException(nameof(d));
    }
}

static Direction TurnRight(Direction d)
{
    switch (d)
    {
        case Direction.North: return Direction.East;
        case Direction.East: return Direction.South;
        case Direction.South: return Direction.West;
        case Direction.West: return Direction.North;
        default: throw new ArgumentOutOfRangeException(nameof(d));
    }
}
```

## Challenge: parse_weekday

Declare `enum Day { Monday = 1, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday }` (so Monday is 1 and Sunday is 7) and write:

- `static Day ParseDay(string text)`: ignores case and surrounding spaces (`"  friday "` → `Day.Friday`). Null throws `ArgumentNullException`; anything that isn't a day's name throws `ArgumentException`.
- `static bool IsWeekend(Day day)`: Saturday or Sunday.
- `static int DaysUntil(Day from, Day to)`: how many days forward from one to the next, 0 to 6. Saturday → Monday is 2.

`Enum.TryParse` is generous in two ways you don't want here: it accepts numbers (`"3"` becomes `Wednesday`), and it accepts comma lists (`"Monday, Tuesday"` becomes 1 | 2 = 3, also `Wednesday`). Allow only letters.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`Enum.TryParse(trimmed, true, out Day day)` parses ignoring case (the `true`).
---
Refuse anything with a non-letter in it first: `trimmed.All(char.IsLetter)` is false for `"3"`, `""` is caught by checking the length, and `"Monday, Tuesday"` has a comma and a space.
---
For `DaysUntil`, work in numbers and wrap round the week: `((int)to - (int)from + 7) % 7`.
```

```challenge
enum Day { Monday = 1, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday }

static Day ParseDay(string text)
{
    // TODO
    throw new NotImplementedException();
}

static bool IsWeekend(Day day)
{
    // TODO
    throw new NotImplementedException();
}

static int DaysUntil(Day from, Day to)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert ParseDay("Monday") == Day.Monday && ParseDay("  friday ") == Day.Friday && ParseDay("SUNDAY") == Day.Sunday && (int)ParseDay("wednesday") == 3
assert IsWeekend(Day.Saturday) && IsWeekend(Day.Sunday) && !IsWeekend(Day.Friday) && !IsWeekend(Day.Monday)
assert Throws<ArgumentException>(() => ParseDay("Funday")) && Throws<ArgumentException>(() => ParseDay("")) && Throws<ArgumentNullException>(() => ParseDay(null))
assert Throws<ArgumentException>(() => ParseDay("3")) && Throws<ArgumentException>(() => ParseDay("Monday, Tuesday"))
assert DaysUntil(Day.Monday, Day.Friday) == 4 && DaysUntil(Day.Saturday, Day.Monday) == 2 && DaysUntil(Day.Tuesday, Day.Tuesday) == 0 && DaysUntil(Day.Sunday, Day.Saturday) == 6
```

```solution
enum Day { Monday = 1, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday }

static Day ParseDay(string text)
{
    if (text == null) throw new ArgumentNullException(nameof(text));
    string trimmed = text.Trim();
    if (trimmed.Length == 0 || !trimmed.All(char.IsLetter) || !Enum.TryParse(trimmed, true, out Day day))
        throw new ArgumentException($"Not a day: {text}", nameof(text));
    return day;
}

static bool IsWeekend(Day day)
{
    return day == Day.Saturday || day == Day.Sunday;
}

static int DaysUntil(Day from, Day to)
{
    return ((int)to - (int)from + 7) % 7;
}
```

## Challenge: permission_flags

Sometimes a value is a **set** of options: a file can be readable and writable at once. A `[Flags]` enum gives each option its own bit, so they combine with `|`:

```text
[Flags]
enum Permission { None = 0, Read = 1, Write = 2, Execute = 4 }
```

Declare it, then write:

- `static Permission Grant(Permission current, Permission extra)`: `current` with `extra` added.
- `static Permission Revoke(Permission current, Permission removed)`: `current` with `removed` taken away. Revoking something you don't have changes nothing.
- `static bool Can(Permission current, Permission needed)`: true only if `current` includes **every** permission in `needed`. Needing `None` is always true.

The values must be powers of two (1, 2, 4), or the bits overlap: with Read = 1, Write = 2, Execute = 3, Read | Write would equal Execute.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Add with OR: `current | extra`. Remove with AND-NOT: `current & ~removed`. XOR (`^`) would *add* a permission you didn't have.
---
"Has all of these" is `(current & needed) == needed`. `(current & needed) != 0` only means "has at least one".
---
`[Flags]` also changes `ToString()`: `(Permission.Read | Permission.Execute).ToString()` is `"Read, Execute"` instead of `"5"`.
```

```challenge
enum Permission { None, Read, Write, Execute } // TODO: powers of two, and the [Flags] attribute

static Permission Grant(Permission current, Permission extra)
{
    // TODO
    throw new NotImplementedException();
}

static Permission Revoke(Permission current, Permission removed)
{
    // TODO
    throw new NotImplementedException();
}

static bool Can(Permission current, Permission needed)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
assert Grant(Permission.Read, Permission.Write) == (Permission.Read | Permission.Write) && Grant(Permission.Read, Permission.Read) == Permission.Read
assert Revoke(Permission.Read | Permission.Write, Permission.Write) == Permission.Read && Revoke(Permission.Read, Permission.Execute) == Permission.Read
assert Can(Permission.Read | Permission.Write, Permission.Write) && !Can(Permission.Read | Permission.Write, Permission.Write | Permission.Execute) && Can(Permission.Execute, Permission.None)
assert (Permission.Read | Permission.Execute).ToString() == "Read, Execute" && (int)Permission.Execute == 4 && (int)Permission.Write == 2
assert typeof(Permission).IsDefined(typeof(FlagsAttribute), false) && Grant(Grant(Permission.None, Permission.Read), Permission.Execute) == (Permission.Read | Permission.Execute)
```

```solution
[Flags]
enum Permission { None = 0, Read = 1, Write = 2, Execute = 4 }

static Permission Grant(Permission current, Permission extra)
{
    return current | extra;
}

static Permission Revoke(Permission current, Permission removed)
{
    return current & ~removed;
}

static bool Can(Permission current, Permission needed)
{
    return (current & needed) == needed;
}
```
