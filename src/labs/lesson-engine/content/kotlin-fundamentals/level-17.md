---
series: kotlin-fundamentals
level: 17
title: Scope Functions
lang: kotlin
---

# Scope Functions

Level 3 introduced `let` as a way to run code only when a nullable value isn't `null`. That was actually one specific use of a broader Kotlin idea: **scope functions** — `let`, `run`, `with`, `apply`, and `also` — five standard-library functions that all do roughly the same mechanical thing (run a block of code "in the context of" some object) but differ in two small, memorizable ways: how the object is referred to inside the block (`it` vs `this`), and what the whole expression returns.

## let — Access via it, Returns the Lambda's Result

```kotlin
data class User(val name: String, val email: String)

fun main() {
    val user = User("Alice", "alice@example.com")

    // let: the object is "it"; the whole expression's value is whatever the block returns.
    val greeting = user.let {
        "Hello, ${it.name}! Contact: ${it.email}"
    }
    println(greeting)
}
```

```text
Hello, Alice! Contact: alice@example.com
```

**Walkthrough:** `user.let { ... }` runs the block with `user` available as `it`, and the entire `user.let { }` expression evaluates to whatever the block's last line produces — here, the greeting string, assigned directly to `greeting`. This is the same `let` from Level 3's `email?.let { sendWelcomeEmail(it) }`, generalized: `let` is genuinely useful on any value, not only nullable ones — it's just especially common combined with `?.` because "run this block, but only if non-null, and give me back what the block computed" is such a frequent need.

## apply — Access via this, Returns the Object Itself

```kotlin
class Person {
    var name: String = ""
    var age: Int = 0
}

fun main() {
    // apply: the object is "this" (often omitted); the whole expression returns the OBJECT itself.
    val person = Person().apply {
        name = "Bob"
        age = 30
    }
    println("${person.name}, ${person.age}")
}
```

```text
Bob, 30
```

**Walkthrough:** `Person().apply { name = "Bob"; age = 30 }` runs the block with the newly created `Person` available as `this` — meaning `name = "Bob"` inside the block is really `this.name = "Bob"`, no `it.` prefix needed at all, since `this` can be omitted the way it always can be inside a class's own methods. Critically, `apply` returns the *object itself* (not whatever the block's last line evaluates to) — `person` ends up bound to the actual `Person` instance, configured. This is Kotlin's idiomatic replacement for the object-configuration step of `java-architecture`'s Builder pattern (Level 7 of that series): instead of a separate `Builder` class with chained setter methods, `apply` configures an ordinary object's own real properties directly, in one expression.

```check
`val c = Config().apply { port = 80 }`. What is `c`?
- [x] The `Config` object, with `port` set: `apply` runs the block with the object as `this` and returns the object itself :: That's why `apply` suits configuring something you've just made.
- [ ] `80` :: That's what `run` would return, since `run` gives back the block's result.
- [ ] `Unit` :: `apply` always returns its receiver.
```

## also — Access via it, Returns the Object Itself

```kotlin
fun main() {
    val numbers = mutableListOf(1, 2, 3)
        .also { println("Created list with ${it.size} elements") }

    numbers.add(4)
    println(numbers)
}
```

```text
Created list with 3 elements
[1, 2, 3, 4]
```

**Walkthrough:** `also` uses `it` (like `let`) but returns the original object itself (like `apply`) — the combination that's useful for a side effect (logging, printing, a sanity check) that shouldn't interrupt a chain of calls. `mutableListOf(1, 2, 3).also { println(...) }` prints a message about the list, then the whole expression still evaluates to the list itself, so `numbers` ends up as that same list, ready to keep using (`.add(4)` right after).

## run and with — Access via this, Returns the Block's Result

```kotlin
class Rectangle(val width: Double, val height: Double)

fun main() {
    val rect = Rectangle(4.0, 5.0)

    // run: called ON an object, "this", returns the block's result.
    val area = rect.run {
        width * height
    }
    println(area)

    // with: takes the object as a PARAMETER (not a method call), otherwise identical to run.
    val perimeter = with(rect) {
        2 * (width + height)
    }
    println(perimeter)
}
```

```text
20.0
18.0
```

**Walkthrough:** `rect.run { width * height }` runs with `rect` as `this` (so `width` and `height` resolve directly, no prefix needed), and returns the block's result — the computed area — combining `let`'s "returns the block's result" with `apply`'s "`this`, not `it`." `with(rect) { ... }` is functionally identical to `run`, but written as a standalone function taking the object as an argument rather than being called as a method on it — purely a stylistic choice for when you already have the object in hand and don't need method-chaining syntax.

## The Complete Picture

```text
        | Access via | Returns
--------|------------|------------------
let     | it         | the block's result
run     | this       | the block's result
with    | this       | the block's result (called as with(obj) { }, not obj.with { })
apply   | this       | the object itself
also    | it         | the object itself
```

**SE lens:** Memorizing this table isn't really the point — the actual skill is recognizing the two questions each choice answers: "do I need `it` (an explicit name, useful when passing the value along, or when the block's own members would otherwise shadow the outer object's) or `this` (implicit, more natural for configuring the object's own properties)?" and "do I want the block's *result* (transforming or computing something new) or the *original object back* (a side effect, or a fluent configuration chain)?" Every real use of a scope function is really just answering those two questions.

```check
You want to log a value in the middle of a chain without changing what flows through. Which scope function?
- [ ] `let` :: `let` returns the lambda's result, so the logging call's return value would replace the chained value.
- [x] `also`: it passes the value in as `it`, runs the side effect, and returns the same value unchanged :: `x.also { log(it) }` can go anywhere in a chain.
- [ ] `run` :: `run` also returns the block's result.
```

## Recognition

```text
Today: let, run, with, apply, also — five variations on "run code in an
object's context"

Also recognized in: JavaScript/TypeScript's optional chaining plus a
manual IIFE achieving something similar to let, Ruby's tap (functionally
identical to also — "do something with this value, then hand it back
unchanged"), and Groovy's with block, one of Kotlin's direct inspirations
for this whole family of functions.
```

## Challenge: scope_function_practice

Use the scope function that fits each job:

- `fun buildGreeting(name: String?): String`: `"Hello, NAME!"` for a real name (trimmed), or `"Hello!"` when the name is `null` or blank. Use `?.let { ... }` so the block runs only when there's a name;
- `data class Config(var host: String = "", var port: Int = 0, var secure: Boolean = false)` and `fun defaultConfig(): Config`, which uses `apply` on a new `Config()` to set `host = "localhost"` and `port = 8080`;
- `fun describe(config: Config): String` using `with(config) { ... }`: `"https://localhost:8443"` or `"http://localhost:8080"`, depending on `secure`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`return name?.trim()?.takeIf { it.isNotEmpty() }?.let { "Hello, $it!" } ?: "Hello!"`.
---
`Config().apply { host = "localhost"; port = 8080 }`. Inside the block, `this` is the new config.
---
`with(config) { (if (secure) "https" else "http") + "://$host:$port" }`. `with` returns the block's result.
```

```challenge
data class Config(var host: String = "", var port: Int = 0, var secure: Boolean = false)

fun buildGreeting(name: String?): String = TODO("?.let")

fun defaultConfig(): Config = TODO("apply")

fun describe(config: Config): String = TODO("with")
```

```test
assert buildGreeting("Alice") == "Hello, Alice!" && buildGreeting("  Bob ") == "Hello, Bob!"
assert buildGreeting(null) == "Hello!" && buildGreeting("   ") == "Hello!"
val config = defaultConfig()
assert config == Config("localhost", 8080, false) && defaultConfig() !== config
assert describe(config) == "http://localhost:8080" && describe(Config("example.com", 8443, true)) == "https://example.com:8443"
```

```solution
data class Config(var host: String = "", var port: Int = 0, var secure: Boolean = false)

fun buildGreeting(name: String?): String =
    name?.trim()?.takeIf { it.isNotEmpty() }?.let { "Hello, $it!" } ?: "Hello!"

fun defaultConfig(): Config = Config().apply {
    host = "localhost"
    port = 8080
}

fun describe(config: Config): String = with(config) {
    (if (secure) "https" else "http") + "://$host:$port"
}
```

## Challenge: email_builder

A lambda can have a **receiver**: in `Email.() -> Unit`, the block runs as if it were inside `Email`, so it can set properties directly. That's what `apply` uses, and it's how Kotlin builders read like a small language.

The starter has `class Email` with `var to`, `var subject` and a `lines` list, plus `fun line(text: String)`. Write:

- `fun email(block: Email.() -> Unit): Email`, which makes an `Email`, applies `block`, then checks it: a blank `to` or a `to` without `@` throws `IllegalArgumentException`, and a blank subject becomes `"(no subject)"`;
- `fun Email.render(): String`, which gives `"To: ...\nSubject: ...\n\n"` followed by the lines joined with `\n`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`val e = Email().apply(block)`. `apply` takes exactly this kind of lambda.
---
`require(e.to.isNotBlank() && "@" in e.to) { "a valid recipient is required" }`, then `if (e.subject.isBlank()) e.subject = "(no subject)"`.
---
`render`: `"To: $to\nSubject: $subject\n\n" + lines.joinToString("\n")`.
```

```challenge
class Email {
    var to = ""
    var subject = ""
    val lines = mutableListOf<String>()

    fun line(text: String) {
        lines.add(text)
    }
}

fun email(block: Email.() -> Unit): Email = TODO()

fun Email.render(): String = TODO()
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
val e = email { to = "ada@example.com"; subject = "Hello"; line("First line"); line("Second") }
assert e.to == "ada@example.com" && e.lines == listOf("First line", "Second")
assert e.render() == "To: ada@example.com\nSubject: Hello\n\nFirst line\nSecond"
assert email { to = "b@x.io" }.subject == "(no subject)" && email { to = "b@x.io" }.render() == "To: b@x.io\nSubject: (no subject)\n\n"
assert throws(IllegalArgumentException::class.java) { email { subject = "no recipient" } } && throws(IllegalArgumentException::class.java) { email { to = "not-an-address" } }
```

```solution
class Email {
    var to = ""
    var subject = ""
    val lines = mutableListOf<String>()

    fun line(text: String) {
        lines.add(text)
    }
}

fun email(block: Email.() -> Unit): Email {
    val e = Email().apply(block)
    require(e.to.isNotBlank() && "@" in e.to) { "a valid recipient is required" }
    if (e.subject.isBlank()) e.subject = "(no subject)"
    return e
}

fun Email.render(): String = "To: $to\nSubject: $subject\n\n" + lines.joinToString("\n")
```

## Challenge: logged_pipeline

Write a generic extension `fun <T> T.logged(log: MutableList<String>, label: String): T` that adds `"LABEL: VALUE"` to `log` and returns the value unchanged. Use `also`.

Then `fun normalizeTag(raw: String, log: MutableList<String>): String`, a chain that trims, lower-cases, and replaces spaces with `-`, logging after each step with the labels `raw`, `trimmed`, `lower` and `final`. `"  Kotlin Tips "` gives `"kotlin-tips"`, and the log records every stage, so a strange result can be traced to the step that produced it.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`fun <T> T.logged(log: MutableList<String>, label: String): T = also { log.add("$label: $it") }`.
---
`raw.logged(log, "raw").trim().logged(log, "trimmed")` and so on: each step returns the value that the next step works on.
---
`.replace(' ', '-')` on the last step, then `.logged(log, "final")`.
```

```challenge
fun <T> T.logged(log: MutableList<String>, label: String): T = TODO("also")

fun normalizeTag(raw: String, log: MutableList<String>): String = TODO()
```

```test
val log = mutableListOf<String>()
assert normalizeTag("  Kotlin Tips ", log) == "kotlin-tips"
assert log == listOf("raw:   Kotlin Tips ", "trimmed: Kotlin Tips", "lower: kotlin tips", "final: kotlin-tips")
val other = mutableListOf<String>()
assert 42.logged(other, "n") == 42 && listOf(1, 2).logged(other, "xs") == listOf(1, 2) && other == listOf("n: 42", "xs: [1, 2]")
assert normalizeTag("A B C", mutableListOf()) == "a-b-c"
```

```solution
fun <T> T.logged(log: MutableList<String>, label: String): T = also { log.add("$label: $it") }

fun normalizeTag(raw: String, log: MutableList<String>): String =
    raw.logged(log, "raw")
        .trim().logged(log, "trimmed")
        .lowercase().logged(log, "lower")
        .replace(' ', '-').logged(log, "final")
```
