---
series: java-fundamentals
level: 14
title: Lambdas & Functional Interfaces
lang: java
---

# Lambdas & Functional Interfaces

Level 13's `.map(s -> s.toUpperCase())` and `.orElseThrow(() -> new RuntimeException(...))` both used a small, unnamed function inline, without stopping to explain the syntax. This lesson does: `->` is a **lambda expression**, and the reason a method like `.map(...)` can accept one at all is a specific kind of interface built to hold exactly one.

## Built-in Functional Interfaces

```java
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.function.Consumer;
import java.util.function.Supplier;

public class Main {
    public static void main(String[] args) {
        Function<Integer, Integer> square = x -> x * x;
        Predicate<Integer> isEven = x -> x % 2 == 0;
        Consumer<String> printer = s -> System.out.println("Got: " + s);
        Supplier<String> greeting = () -> "Hello!";

        System.out.println(square.apply(5));
        System.out.println(isEven.test(4));
        printer.accept("test");
        System.out.println(greeting.get());
    }
}
```

```text
25
true
Got: test
Hello!
```

`Function<Integer, Integer> square = x -> x * x;` — `Function<T, R>` represents "a function taking a `T`, returning an `R`." `x -> x * x` is the **lambda expression**: `x` is the parameter (its type, `Integer`, is inferred from `Function<Integer, Integer>`'s own declaration, so it doesn't need to be written again), and `x * x` is the expression it evaluates to and returns. `square.apply(5)` — every `Function` is *called* through its own `.apply(...)` method.

`Predicate<Integer> isEven` — `Predicate<T>` is specifically "a function taking a `T`, returning `boolean`" — called through `.test(...)`. `Consumer<String> printer` — "takes a `T`, returns nothing" — called through `.accept(...)`. `Supplier<String> greeting` — "takes nothing, returns a `T`" — called through `.get()`, with an empty `()` parameter list on the lambda side too, since there's genuinely nothing to accept.

**CS lens:** Each of these — `Function`, `Predicate`, `Consumer`, `Supplier` — is a **functional interface**: an interface with exactly one abstract method (Level 12's `default` methods don't count toward that total). A lambda expression is really shorthand for "an anonymous object implementing that one method" — `x -> x * x` is a complete, real implementation of `Function`'s single abstract method, `apply`, with the interface name and method name both inferred from context rather than spelled out.

## Writing a Custom Functional Interface

```java
interface Operation {
    int apply(int a, int b);
}

public class Main {
    static int compute(int a, int b, Operation op) {
        return op.apply(a, b);
    }

    public static void main(String[] args) {
        Operation add = (a, b) -> a + b;
        Operation multiply = (a, b) -> a * b;
        System.out.println(compute(3, 4, add));
        System.out.println(compute(3, 4, multiply));
    }
}
```

```text
7
12
```

`interface Operation { int apply(int a, int b); }` — exactly one abstract method, so `Operation` qualifies as a functional interface too, even though it's a custom one, not from `java.util.function`. Nothing marks it specially as such — Java infers it purely from having one abstract method (an optional `@FunctionalInterface` annotation exists to make the compiler double-check this and error if it's ever accidentally violated, but it isn't required).

`Operation add = (a, b) -> a + b;` — the same lambda syntax as before, now with two parameters instead of one. `static int compute(int a, int b, Operation op)` — accepts *any* `Operation`, the same way Level 12's `render(Drawable d)` accepted any `Drawable`; `compute(3, 4, add)` and `compute(3, 4, multiply)` run the exact same `compute` code with genuinely different behavior swapped in through `op.apply(a, b)`.

```check
A lambda uses a local variable: `int count = 0; list.forEach(x -> count++);`. What happens?
- [ ] `count` ends up as the list's size :: A lambda may read a local variable but never change it.
- [x] It doesn't compile: a lambda can only use local variables that are effectively final, never assigned after their first value :: Count with the stream instead (`list.size()`, `stream().filter(...).count()`), or use a field or an `AtomicInteger`.
- [ ] It compiles, but `count` stays 0 :: Java rejects it outright rather than silently ignoring the change.
```

```check
`Function<Integer, Integer> f = x -> x + 1;` What is `f.andThen(x -> x * 2).apply(3)`?
- [x] `8`: `andThen` runs `f` first (3 + 1 = 4), then doubles the result :: `f.compose(g)` is the other order: `g` first, then `f`, which would give 7 here.
- [ ] `7` :: That is `compose`: doubling first (6), then adding one.
- [ ] `6` :: Both functions run; `andThen` doesn't replace `f`.
```

```check
A lambda uses a local variable: `int count = 0; list.forEach(x -> count++);`. What happens?
- [ ] `count` ends up as the list's size :: A lambda may read a local variable but never change it.
- [x] It doesn't compile: a lambda can only use local variables that are effectively final, never assigned after their first value :: Count with the stream instead (`list.size()`, `stream().filter(...).count()`), or use a field or an `AtomicInteger`.
- [ ] It compiles, but `count` stays 0 :: Java rejects it outright rather than silently ignoring the change.
```

```check
`Function<Integer, Integer> f = x -> x + 1;` What is `f.andThen(x -> x * 2).apply(3)`?
- [x] `8`: `andThen` runs `f` first (3 + 1 = 4), then doubles the result :: `f.compose(g)` is the other order: `g` first, then `f`, which would give 7 here.
- [ ] `7` :: That is `compose`: doubling first (6), then adding one.
- [ ] `6` :: Both functions run; `andThen` doesn't replace `f`.
```

## Method References

```java
import java.util.function.Function;

public class Main {
    static int square(int x) { return x * x; }

    public static void main(String[] args) {
        Function<Integer, Integer> f1 = x -> square(x);
        Function<Integer, Integer> f2 = Main::square;
        System.out.println(f1.apply(5));
        System.out.println(f2.apply(5));

        Function<String, Integer> len = String::length;
        System.out.println(len.apply("hello"));
    }
}
```

```text
25
25
5
```

`x -> square(x)` — a lambda that does nothing except immediately call an existing method with the same argument it received. `Main::square` — a **method reference**: exact same behavior, written as a direct pointer to `square` itself rather than wrapping it in a lambda that just forwards to it.

`String::length` — a method reference to an *instance* method, not a static one; `len.apply("hello")` calls `"hello".length()` — the `String` argument passed to `apply` becomes the object the referenced method is called *on*, not a separate argument alongside it.

**SE lens:** A method reference is strictly a readability choice over the equivalent lambda — `Main::square` and `x -> square(x)` compile to the same behavior. Prefer the method reference whenever a lambda's *entire body* is nothing but forwarding its arguments straight into one existing method, unchanged — it states "this just is that method" more directly than a lambda that technically says the same thing with extra syntax around it. The moment a lambda needs to do anything more — combine values, add a condition — the method reference shorthand no longer applies, and a real lambda body is the right and only choice.

## Challenge: apply_to_all

Write two methods that take behaviour as an argument:

- `static List<Integer> applyToAll(List<Integer> list, Function<Integer, Integer> fn)`: a **new** list with `fn` applied to each element, in order.
- `static List<Integer> keepWhere(List<Integer> list, Predicate<Integer> test)`: a new list with only the elements where `test.test(x)` is true.

Neither may change the list it was given: the caller may still need it, or may have passed a list that can't be changed, such as `List.of(...)`.

In the tests, `java.util`, `java.util.function` and `java.util.stream` are already imported, so `Function`, `Predicate` and `Collectors` need no import line.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`List<Integer> out = new ArrayList<>(); for (Integer x : list) out.add(fn.apply(x)); return out;`
---
`Predicate` has one method, `test`: `if (test.test(x)) out.add(x);`.
---
With streams, each is one line: `list.stream().map(fn).collect(Collectors.toList())` and `list.stream().filter(test).collect(Collectors.toList())`.
```

```challenge
static List<Integer> applyToAll(List<Integer> list, Function<Integer, Integer> fn) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static List<Integer> keepWhere(List<Integer> list, Predicate<Integer> test) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
assert applyToAll(List.of(1, 2, 3), x -> x * 2).equals(List.of(2, 4, 6)) && applyToAll(List.of(1, 2, 3), x -> x * x).equals(List.of(1, 4, 9))
assert applyToAll(new ArrayList<Integer>(), x -> x + 1).isEmpty() && applyToAll(List.of(5), x -> x - 1).equals(List.of(4))
assert keepWhere(List.of(1, 2, 3, 4, 5, 6), x -> x % 2 == 0).equals(List.of(2, 4, 6)) && keepWhere(List.of(1, 3), x -> x > 5).isEmpty()
assert keepWhere(List.of(-2, 7, 0, -9), x -> x < 0).equals(List.of(-2, -9)) && applyToAll(keepWhere(List.of(1, 2, 3, 4), x -> x > 2), x -> x * 10).equals(List.of(30, 40))
class Run { static boolean untouched() { List<Integer> src = new ArrayList<>(List.of(3, 1, 2)); List<Integer> out = applyToAll(src, x -> x + 1); keepWhere(src, x -> x > 1); return src.equals(List.of(3, 1, 2)) && out != src; } }
assert Run.untouched()
```

```solution
static List<Integer> applyToAll(List<Integer> list, Function<Integer, Integer> fn) {
    List<Integer> out = new ArrayList<>();
    for (Integer x : list) out.add(fn.apply(x));
    return out;
}

static List<Integer> keepWhere(List<Integer> list, Predicate<Integer> test) {
    List<Integer> out = new ArrayList<>();
    for (Integer x : list) {
        if (test.test(x)) out.add(x);
    }
    return out;
}
```

## Challenge: compose_pipeline

Functions can be built from other functions. Write:

- `static Function<Integer, Integer> twice(Function<Integer, Integer> f)`: a function that applies `f` two times. `twice(x -> x + 3).apply(1)` is 7.
- `static Function<Integer, Integer> pipeline(List<Function<Integer, Integer>> steps)`: one function that runs every step in list order, each step getting the previous step's result. An empty list gives a function that returns its input unchanged.

Return functions; don't apply them. Nothing runs until the caller calls `apply`.

In the tests, `java.util`, `java.util.function` and `java.util.stream` are already imported, so `Function`, `Predicate` and `Collectors` need no import line.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`twice` can return a lambda that calls `f` twice: `return x -> f.apply(f.apply(x));`. It can also be `f.andThen(f)`.
---
For `pipeline`, start from `Function.identity()`, the function that returns its input, then add each step with `result = result.andThen(step);`.
---
`andThen` puts the new step after the existing ones, so list order is kept. `compose` would reverse it.
```

```challenge
static Function<Integer, Integer> twice(Function<Integer, Integer> f) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static Function<Integer, Integer> pipeline(List<Function<Integer, Integer>> steps) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
assert twice(x -> x + 3).apply(1) == 7 && twice(x -> x * x).apply(3) == 81
assert pipeline(List.of(x -> x + 1, x -> x * 10)).apply(2) == 30 && pipeline(List.of(x -> x * 10, x -> x + 1)).apply(2) == 21
assert pipeline(List.of()).apply(42) == 42 && pipeline(List.of(x -> x - 1)).apply(0) == -1
assert pipeline(List.of(twice(x -> x * 2), x -> x - 1, twice(x -> x + 5))).apply(1) == 13
class Run { static int calls = 0; static boolean lazy() { Function<Integer, Integer> f = pipeline(List.of(x -> { calls++; return x; })); int before = calls; f.apply(1); f.apply(2); return before == 0 && calls == 2; } }
assert Run.lazy()
```

```solution
static Function<Integer, Integer> twice(Function<Integer, Integer> f) {
    return f.andThen(f);
}

static Function<Integer, Integer> pipeline(List<Function<Integer, Integer>> steps) {
    Function<Integer, Integer> result = Function.identity();
    for (Function<Integer, Integer> step : steps) result = result.andThen(step);
    return result;
}
```

## Challenge: password_rules

Write your own functional interface, `@FunctionalInterface interface Rule { boolean check(String s); }` (it is in the starter), with extra methods that build new rules from old ones.

Add to `Rule`:
- `default Rule and(Rule other)`: a rule that passes only when both pass.
- `default Rule negate()`: a rule that passes exactly when this one fails.
- `static Rule minLength(int n)`: passes for strings of at least `n` characters.
- `static Rule contains(Predicate<Character> kind)`: passes when at least one character matches, e.g. `Rule.contains(Character::isDigit)`.

A rule is still one abstract method, so a lambda is a `Rule` too: `Rule noSpaces = s -> !s.contains(" ");`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A default method has a body and can use `this`: `default Rule and(Rule other) { return s -> this.check(s) && other.check(s); }`.
---
`static Rule minLength(int n) { return s -> s.length() >= n; }`. Each static method returns a lambda, and the lambda is the rule.
---
For `contains`, loop over `s.toCharArray()` and return `true` as soon as `kind.test(c)` is true. `Character::isDigit` fits a `Predicate<Character>` because Java boxes each `char`.
```

```challenge
@FunctionalInterface
interface Rule {
    boolean check(String s);

    // TODO: and, negate, minLength, contains
}
```

```test
Rule strong = Rule.minLength(8).and(Rule.contains(Character::isDigit)).and(Rule.contains(Character::isUpperCase));
assert Rule.minLength(3).check("abc") && !Rule.minLength(3).check("ab") && Rule.minLength(0).check("")
assert Rule.contains(Character::isDigit).check("abc1") && !Rule.contains(Character::isDigit).check("abc") && !Rule.contains(Character::isDigit).check("")
assert strong.check("Secret123") && !strong.check("secret123") && !strong.check("Secret") && !strong.check("Sec1")
assert Rule.minLength(5).negate().check("abc") && !Rule.minLength(5).negate().check("abcde")
Rule noSpaces = s -> !s.contains(" ");
assert noSpaces.and(Rule.minLength(2)).check("ok") && !noSpaces.and(Rule.minLength(2)).check("o k") && noSpaces.negate().check("a b")
```

```solution
@FunctionalInterface
interface Rule {
    boolean check(String s);

    default Rule and(Rule other) {
        return s -> this.check(s) && other.check(s);
    }

    default Rule negate() {
        return s -> !this.check(s);
    }

    static Rule minLength(int n) {
        return s -> s.length() >= n;
    }

    static Rule contains(Predicate<Character> kind) {
        return s -> {
            for (char c : s.toCharArray()) {
                if (kind.test(c)) return true;
            }
            return false;
        };
    }
}
```
