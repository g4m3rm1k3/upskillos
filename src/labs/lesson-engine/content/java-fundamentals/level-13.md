---
series: java-fundamentals
level: 13
title: Optional & Null Safety
lang: java
---

# Optional & Null Safety

Level 10 already caught a real `NullPointerException` — calling a method on a reference that points at nothing. `null` is legal for any object type in Java, which means any method that might have "nothing to return" has always had exactly one option: return `null`, and trust every caller to remember to check. `Optional<T>` makes that possibility part of the type itself, impossible to silently forget.

## Optional.of, Optional.empty, and isPresent

```java
import java.util.Optional;

public class Main {
    public static void main(String[] args) {
        Optional<String> present = Optional.of("hello");
        Optional<String> empty = Optional.empty();

        System.out.println(present.isPresent());
        System.out.println(empty.isPresent());
        System.out.println(present.get());
        System.out.println(empty.orElse("default"));
    }
}
```

```text
true
false
hello
default
```

`Optional<String>` — not a `String` itself, but a wrapper that either genuinely holds a `String`, or genuinely holds nothing — the "nothing" case represented as a real, distinct object, not a `null` reference that looks identical to a valid one until it's too late.

`Optional.of("hello")` — wraps a real, known-present value. `Optional.empty()` — the explicit "nothing here" case. `.isPresent()` — `true`/`false` for which one this is.

`present.get()` — unwraps the value, `"hello"`. `empty.orElse("default")` — unwraps `empty`'s value *or*, since there isn't one, immediately falls back to `"default"` instead — no `null` ever appears anywhere in this example.

## Calling get() on an Empty Optional

```java
import java.util.Optional;

public class Main {
    public static void main(String[] args) {
        Optional<String> empty = Optional.empty();
        try {
            empty.get();
        } catch (java.util.NoSuchElementException e) {
            System.out.println("Caught: " + e.getMessage());
        }
    }
}
```

```text
Caught: No value present
```

`empty.get()` — throws `NoSuchElementException` (Level 10's own exception mechanism) rather than silently returning `null` or crashing with a confusing `NullPointerException` somewhere unrelated later. This is a real, deliberate design point: `.get()` is the one `Optional` method that *can* still fail exactly the way ignoring `null` always could — which is precisely why the methods below exist, so `.get()` rarely needs to be called directly at all.

```check
What does `Optional.empty().get()` do?
- [ ] Returns `null` :: An `Optional` never gives you `null` back; avoiding that is the whole point.
- [x] Throws `NoSuchElementException` :: Use `orElse`, `orElseGet`, `map` or `ifPresent` instead. They make you say what happens when the value is missing.
- [ ] Doesn't compile :: It compiles; the failure comes when the program runs.
```

```check
What is `Optional.of(5).map(x -> x * 2).orElse(0)`?
- [x] `10`: `map` changes the value inside, and `orElse` only matters when the `Optional` is empty :: On `Optional.empty()`, the same chain gives `0`, and the lambda never runs.
- [ ] `0` :: `orElse` supplies its value only for an empty `Optional`.
- [ ] `Optional[10]` :: `orElse` unwraps the value; the result is a plain `Integer`.
```

## Optional as a Return Type

```java
import java.util.Optional;

public class Main {
    static Optional<String> findUser(int id) {
        if (id == 1) return Optional.of("Alice");
        return Optional.empty();
    }

    public static void main(String[] args) {
        String name = findUser(1).map(s -> s.toUpperCase()).orElse("NOT FOUND");
        System.out.println(name);

        String name2 = findUser(99).map(s -> s.toUpperCase()).orElse("NOT FOUND");
        System.out.println(name2);

        try {
            findUser(99).orElseThrow(() -> new RuntimeException("no user"));
        } catch (RuntimeException e) {
            System.out.println("Caught: " + e.getMessage());
        }
    }
}
```

```text
ALICE
NOT FOUND
Caught: no user
```

`static Optional<String> findUser(int id)` — the method's own signature now states, honestly, that a user might not be found — impossible to miss the way a plain `String findUser(int id)` returning `null` on failure would be, since nothing in that older signature would ever hint it might not give back a real `String`.

`.map(s -> s.toUpperCase())` — transforms the value *if present*, and does nothing at all if the `Optional` is empty — no null-check needed first, unlike calling `.toUpperCase()` directly on a possibly-`null` `String`. `.orElse("NOT FOUND")` — the same fallback pattern as before, now chained directly onto the transformed result.

`.orElseThrow(() -> new RuntimeException("no user"))` — the alternative to `orElse`: instead of a default value, throw a specific, chosen exception when nothing is present. The `() -> ...` here is a **lambda expression** (Level 14 explains this syntax in full) — a small, inline function, only actually run if the `Optional` really is empty.

## Optional.ofNullable — Bridging From Code That Still Uses null

```java
import java.util.Optional;

public class Main {
    public static void main(String[] args) {
        String maybeNull = null;
        Optional<String> opt = Optional.ofNullable(maybeNull);
        System.out.println(opt.isEmpty());
        System.out.println(opt.isPresent());
    }
}
```

```text
true
false
```

`Optional.ofNullable(maybeNull)` — unlike `Optional.of(...)`, which throws immediately if handed a `null`, `ofNullable` accepts a possibly-`null` reference and safely converts it: a real value becomes a present `Optional`, `null` becomes an empty one. This is the real, practical entry point for adopting `Optional` around code — a legacy method, a library call — that still hands back plain `null` the old way. `.isEmpty()` — the direct opposite of `.isPresent()`, added for exactly this kind of readability.

**SE lens:** `Optional` isn't a replacement for `null` everywhere — using it as a field type or a method *parameter* type is widely considered a misuse; it adds an extra wrapper object for no real benefit when the caller already has to pass something explicit either way. Its real, intended use is almost entirely as a **return type**, specifically for methods where "nothing to return" is a genuine, expected outcome — turning a silent, easy-to-forget possibility into something the type system itself won't let a caller ignore.

## Challenge: describe_score

Write two methods:

- `static String describeScore(Optional<Integer> score)`: `"Score: 85"` if a score is present, `"No score recorded"` if not. Use `.map(...)` and `.orElse(...)`, not `get()`.
- `static Optional<Integer> best(List<Integer> scores)`: the highest score, or `Optional.empty()` for an empty list. Some entries may be `null` (absent students); skip them. A list with nothing but `null`s has no best score.

Together, `describeScore(best(scores))` can never crash, whatever the list holds.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`describeScore` is one line: `return score.map(s -> "Score: " + s).orElse("No score recorded");`.
---
In `best`, keep an `Integer max = null;` and update it in a loop that skips `null` entries.
---
At the end: `return Optional.ofNullable(max);`. That gives an empty `Optional` when nothing was found.
```

```challenge
static String describeScore(Optional<Integer> score) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static Optional<Integer> best(List<Integer> scores) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
assert describeScore(Optional.of(85)).equals("Score: 85") && describeScore(Optional.of(0)).equals("Score: 0")
assert describeScore(Optional.empty()).equals("No score recorded")
assert best(List.of(70, 92, 85)).equals(Optional.of(92)) && best(List.of(-3, -8)).equals(Optional.of(-3)) && best(List.of()).isEmpty()
assert best(Arrays.asList(null, 60, null, 75)).equals(Optional.of(75)) && best(Arrays.asList((Integer) null, null)).isEmpty()
assert describeScore(best(Arrays.asList(null, 88))).equals("Score: 88") && describeScore(best(Arrays.asList((Integer) null))).equals("No score recorded")
```

```solution
static String describeScore(Optional<Integer> score) {
    return score.map(s -> "Score: " + s).orElse("No score recorded");
}

static Optional<Integer> best(List<Integer> scores) {
    Integer max = null;
    for (Integer s : scores) {
        if (s != null && (max == null || s > max)) max = s;
    }
    return Optional.ofNullable(max);
}
```

## Challenge: lookup_email

A map from user names to emails comes from older code: a name that isn't there gives `null`, and so does a name that maps to `null`. Write:

- `static Optional<String> emailOf(Map<String, String> users, String name)`: the email, or empty. Wrap the `get` with `Optional.ofNullable`.
- `static String domainOf(Map<String, String> users, String name)`: the part after the `@`, in lower case, or `"unknown"` when there's no email or it has no `@`. Build it from `emailOf` with `filter`, `map` and `orElse`, with no `null` checks of your own.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`emailOf` is `return Optional.ofNullable(users.get(name));`.
---
`filter(e -> e.contains("@"))` turns an email with no `@` into an empty `Optional`. Whatever comes after it is skipped.
---
`.map(e -> e.substring(e.indexOf('@') + 1).toLowerCase(Locale.ROOT)).orElse("unknown")`.
```

```challenge
static Optional<String> emailOf(Map<String, String> users, String name) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static String domainOf(Map<String, String> users, String name) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
Map<String, String> users = new HashMap<>(Map.of("ada", "ada@Example.org", "bo", "bo-at-home", "cy", "cy@uni.edu"));
users.put("dee", null);
assert emailOf(users, "ada").equals(Optional.of("ada@Example.org")) && emailOf(users, "zed").isEmpty() && emailOf(users, "dee").isEmpty()
assert domainOf(users, "ada").equals("example.org") && domainOf(users, "cy").equals("uni.edu")
assert domainOf(users, "bo").equals("unknown") && domainOf(users, "zed").equals("unknown") && domainOf(users, "dee").equals("unknown")
assert domainOf(Map.of("x", "x@"), "x").equals("") && domainOf(Map.of("y", "a@b@C.com"), "y").equals("b@c.com")
assert emailOf(Map.of(), "ada").isEmpty()
```

```solution
static Optional<String> emailOf(Map<String, String> users, String name) {
    return Optional.ofNullable(users.get(name));
}

static String domainOf(Map<String, String> users, String name) {
    return emailOf(users, name)
        .filter(e -> e.contains("@"))
        .map(e -> e.substring(e.indexOf('@') + 1).toLowerCase(Locale.ROOT))
        .orElse("unknown");
}
```

## Challenge: try_parse

`Integer.parseInt` throws on bad input, and sometimes bad input is normal, such as a form field someone left blank. Write:

- `static Optional<Integer> tryParse(String text)`: the number (surrounding spaces ignored), or empty for `null`, blank or non-numeric text. Never throws.
- `static int sumValid(List<String> fields)`: adds up the fields that parse and ignores the rest.
- `static int parseOr(String text, int fallback)`: the number, or `fallback`. Use `tryParse`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`tryParse`: return `Optional.empty()` for `null`; otherwise `try { return Optional.of(Integer.parseInt(text.trim())); } catch (NumberFormatException e) { return Optional.empty(); }`. Blank text fails to parse, so the `catch` covers it.
---
`sumValid`: `for (String f : fields) sum += tryParse(f).orElse(0);`, or with a stream: `fields.stream().map(Main::tryParse).flatMap(Optional::stream).mapToInt(Integer::intValue).sum()`.
---
`parseOr` is `return tryParse(text).orElse(fallback);`.
```

```challenge
static Optional<Integer> tryParse(String text) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static int sumValid(List<String> fields) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static int parseOr(String text, int fallback) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
assert tryParse("42").equals(Optional.of(42)) && tryParse(" -5 ").equals(Optional.of(-5)) && tryParse("0").equals(Optional.of(0))
assert tryParse("abc").isEmpty() && tryParse("").isEmpty() && tryParse("   ").isEmpty() && tryParse(null).isEmpty() && tryParse("3.5").isEmpty()
assert sumValid(Arrays.asList("10", "x", " 5", null, "", "-3")) == 12 && sumValid(List.of()) == 0
assert parseOr("8", -1) == 8 && parseOr("eight", -1) == -1 && parseOr(null, 7) == 7
assert tryParse("99999999999").isEmpty() && parseOr("2147483647", 0) == Integer.MAX_VALUE
```

```solution
static Optional<Integer> tryParse(String text) {
    if (text == null) return Optional.empty();
    try {
        return Optional.of(Integer.parseInt(text.trim()));
    } catch (NumberFormatException e) {
        return Optional.empty();
    }
}

static int sumValid(List<String> fields) {
    int sum = 0;
    for (String f : fields) sum += tryParse(f).orElse(0);
    return sum;
}

static int parseOr(String text, int fallback) {
    return tryParse(text).orElse(fallback);
}
```
