---
series: java-fundamentals
level: 0
title: Types, Variables & main()
lang: java
---

# Types, Variables & main()

Java is a statically-typed, compiled language that runs on the JVM (Java Virtual Machine). Every variable has a declared type; types are checked at compile time. Java code is compiled to bytecode (`.class` files) that the JVM executes — making Java programs portable across operating systems without recompilation.

## The Structure of a Java Program

```java
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, Java");
    }
}
```

```text
Hello, Java
```

`public class Main` — all Java code must be inside a class. The filename must match the class name: `Main.java`.

`public static void main(String[] args)` — the entry point. The JVM looks for exactly this signature to start the program. `static` means it belongs to the class, not an instance. `String[] args` holds command-line arguments (unused here).

`System.out.println(...)` — prints to standard output followed by a newline. `System` is a class in `java.lang` (automatically imported). `out` is a static field of type `PrintStream`. `println` is a method on `out`.

**CS lens:** Java compiles to JVM bytecode, not native machine code. The JVM then JIT-compiles hot code paths to native instructions. This gives Java portability (run the same `.class` file on any OS with a JVM) at the cost of a startup overhead versus a natively-compiled language like C++.

## Fundamental Types

```java
public class Main {
    public static void main(String[] args) {
        int age = 28;
        double temperature = 36.6;
        boolean isActive = true;
        char grade = 'A';
        String name = "Alice";

        System.out.println(age);
        System.out.println(temperature);
        System.out.println(isActive);
        System.out.println(grade);
        System.out.println(name);
    }
}
```

```text
28
36.6
true
A
Alice
```

`int`, `double`, `boolean`, `char` — Java's **primitive types**. They store values directly (on the stack for local variables). Note: `boolean` prints as `true`/`false` (lowercase), unlike C#'s `True`/`False`.

`String` — a capital-S class, not a primitive. `String` is a reference type: the variable holds a reference to a `String` object on the heap.

`'A'` — a `char` literal (single quotes). `"Alice"` — a `String` literal (double quotes). Mixing them is a compile error.

## Variable Declarations and Operators

```java
public class Main {
    public static void main(String[] args) {
        int a = 17, b = 5;

        System.out.println(a + b);
        System.out.println(a - b);
        System.out.println(a * b);
        System.out.println(a / b);
        System.out.println(a % b);

        double x = 17.0, y = 5.0;
        System.out.println(x / y);
    }
}
```

```text
22
12
85
3
2
3.4
```

`a / b` — integer division when both operands are `int`. `17 / 5` → `3` (truncated).
`a % b` — modulo: `17 % 5` → `2`.
`x / y` — floating-point division when both operands are `double`. `17.0 / 5.0` → `3.4`.

```check
`int x = 7 / 2;` What is `x`?
- [x] `3`: two `int`s divide as integers, and the fraction is thrown away :: Write `7 / 2.0` (or cast one side to `double`) for 3.5.
- [ ] `3.5` :: An `int` can't hold 3.5, and integer division never produces it.
- [ ] `4` :: Integer division truncates toward zero; it never rounds up.
```

```check
What do `"1" + 2 + 3` and `1 + 2 + "3"` evaluate to?
- [ ] `"123"` and `"123"` :: `+` works left to right, and the type on the left decides what each `+` means.
- [x] `"123"` and `"33"`: once a `String` is on the left, `+` concatenates; before that, `1 + 2` is plain addition :: Parenthesise when you mean arithmetic inside a message: `"total: " + (a + b)`.
- [ ] `6` and `6` :: A `String` operand turns `+` into concatenation.
```

## String Concatenation and Formatting

```java
public class Main {
    public static void main(String[] args) {
        String name = "Alice";
        int age = 30;

        System.out.println("Name: " + name + ", Age: " + age);
        System.out.printf("Name: %s, Age: %d%n", name, age);
        System.out.printf("Pi: %.2f%n", Math.PI);
    }
}
```

```text
Name: Alice, Age: 30
Name: Alice, Age: 30
Pi: 3.14
```

`"Name: " + name` — the `+` operator on strings concatenates. When one side is a `String`, the other is automatically converted with `.toString()`.

`System.out.printf(format, args...)` — C-style formatted output. `%s` = string, `%d` = integer, `%f` = float, `%n` = platform newline.

`Math.PI` — a `static final double` field in `java.lang.Math`. `Math` methods include `Math.abs()`, `Math.sqrt()`, `Math.pow()`, `Math.max()`, `Math.min()`.

## Writing Static Methods

```java
public class Main {
    static int square(int n) {
        return n * n;
    }

    static String greet(String name) {
        return "Hello, " + name + "!";
    }

    public static void main(String[] args) {
        System.out.println(square(7));
        System.out.println(greet("Alice"));
        System.out.println(greet("Bob"));
    }
}
```

```text
49
Hello, Alice!
Hello, Bob!
```

`static int square(int n)` — a static method: belongs to the class, not an instance. `main` can call other `static` methods directly without creating an object.

Return type comes before the method name. `void` for no return value. `return` expression sends the value back.

## Challenge: bmi_calculator

Write two static methods:

- `static double bmi(double weightKg, double heightM)`: `weightKg / (heightM * heightM)`. A weight or height of zero or below throws `IllegalArgumentException`: a height of 0 would otherwise give `Infinity`, which Java prints happily instead of failing.
- `static String bmiCategory(double bmi)`: `"underweight"` below 18.5, `"normal"` below 25, `"overweight"` below 30, and `"obese"` from 30 up. Each boundary belongs to the band above it: exactly 25 is `"overweight"`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Check the inputs first: `if (weightKg <= 0 || heightM <= 0) throw new IllegalArgumentException("weight and height must be positive");`.
---
For the category, test from the bottom up with `<`: `if (bmi < 18.5) return "underweight";`, then `< 25`, then `< 30`. Whatever is left is `"obese"`.
---
A method that returns a value must return on every path. The final `return "obese";` after the `if`s is what makes it compile.
```

```challenge
static double bmi(double weightKg, double heightM) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static String bmiCategory(double bmi) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
assert Math.abs(bmi(70, 1.75) - 22.857) < 0.001 && Math.abs(bmi(50, 1.60) - 19.531) < 0.001 && bmi(100, 2.0) == 25.0
assert bmiCategory(18.4).equals("underweight") && bmiCategory(18.5).equals("normal") && bmiCategory(24.99).equals("normal")
assert bmiCategory(25).equals("overweight") && bmiCategory(29.9).equals("overweight") && bmiCategory(30).equals("obese")
assert Check.throwsA(IllegalArgumentException.class, () -> bmi(0, 1.7)) && Check.throwsA(IllegalArgumentException.class, () -> bmi(70, -1))
assert bmiCategory(bmi(70, 1.75)).equals("normal")
```

```solution
static double bmi(double weightKg, double heightM) {
    if (weightKg <= 0 || heightM <= 0) throw new IllegalArgumentException("weight and height must be positive");
    return weightKg / (heightM * heightM);
}

static String bmiCategory(double bmi) {
    if (bmi < 18.5) return "underweight";
    if (bmi < 25) return "normal";
    if (bmi < 30) return "overweight";
    return "obese";
}
```

## Challenge: overflow_check

An `int` holds up to 2,147,483,647. Go past it and the value silently **wraps around** to a large negative number: no error, just a wrong answer. Write:

- `static long secondsInYears(int years)`: `years × 365 × 24 × 60 × 60`. A hundred years is 3,153,600,000 seconds, too many for an `int`. Multiplying `int`s overflows before the result ever reaches the `long`, so make the arithmetic happen in `long`. A negative number of years throws `IllegalArgumentException`.
- `static boolean addOverflows(int a, int b)`: whether `a + b` would overflow an `int`, in either direction.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Cast the first operand: `(long) years * 365 * 24 * 60 * 60`. Java works left to right, so once the first multiplication is `long`, every later one is too. `(long) (years * 365 * ...)` casts too late.
---
For `addOverflows`, do the sum where it can't overflow: `long exact = (long) a + b;`.
---
Then compare with the `int` limits: `exact > Integer.MAX_VALUE || exact < Integer.MIN_VALUE`.
```

```challenge
static long secondsInYears(int years) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static boolean addOverflows(int a, int b) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
assert secondsInYears(1) == 31536000L && secondsInYears(0) == 0L
assert secondsInYears(100) == 3153600000L && secondsInYears(1000) == 31536000000L
assert addOverflows(Integer.MAX_VALUE, 1) && addOverflows(Integer.MIN_VALUE, -1) && !addOverflows(Integer.MAX_VALUE, 0)
assert !addOverflows(2000000000, -2000000000) && addOverflows(2000000000, 2000000000) && !addOverflows(-5, 3)
assert Check.throwsA(IllegalArgumentException.class, () -> secondsInYears(-1))
```

```solution
static long secondsInYears(int years) {
    if (years < 0) throw new IllegalArgumentException("years must not be negative");
    return (long) years * 365 * 24 * 60 * 60;
}

static boolean addOverflows(int a, int b) {
    long exact = (long) a + b;
    return exact > Integer.MAX_VALUE || exact < Integer.MIN_VALUE;
}
```

## Challenge: average_and_format

Write two methods:

- `static double average(int a, int b, int c)`: the exact average, `5.0 / 3` for 1, 2, 2. Two traps: `(a + b + c) / 3` is integer division (it gives 1), and three large `int`s overflow when added. Add them as `long`s and divide by `3.0`.
- `static String formatAverage(int a, int b, int c)`: `"Average: 1.67"`, always two decimals.

Format with `String.format(Locale.ROOT, "Average: %.2f", value)`. Without the `Locale`, Java uses the computer's own settings, and a German computer prints `1,67`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`((long) a + b + c) / 3.0`. The `long` stops the overflow, the `3.0` stops the integer division.
---
`%.2f` means "a floating-point number with 2 decimals". `String.format` rounds half up: 1.666… becomes 1.67.
---
`Locale` lives in `java.util`, which is already imported here.
```

```challenge
static double average(int a, int b, int c) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static String formatAverage(int a, int b, int c) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
assert average(1, 2, 2) == 5.0 / 3 && average(3, 4, 5) == 4.0 && average(-1, 0, 0) == -1.0 / 3
assert average(Integer.MAX_VALUE, Integer.MAX_VALUE, Integer.MAX_VALUE) == Integer.MAX_VALUE
assert formatAverage(1, 2, 2).equals("Average: 1.67") && formatAverage(3, 4, 5).equals("Average: 4.00") && formatAverage(0, 0, 1).equals("Average: 0.33")
assert formatAverage(-1, -1, -2).equals("Average: -1.33")
```

```solution
static double average(int a, int b, int c) {
    return ((long) a + b + c) / 3.0;
}

static String formatAverage(int a, int b, int c) {
    return String.format(Locale.ROOT, "Average: %.2f", average(a, b, c));
}
```
