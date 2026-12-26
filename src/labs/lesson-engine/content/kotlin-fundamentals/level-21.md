---
series: kotlin-fundamentals
level: 21
title: Kotlin — Putting It Together
lang: kotlin
---

# Kotlin — Putting It Together

Twenty-one levels ago, this series opened with `fun main() { println("Hello, Kotlin!") }` — the smallest possible removal of Java's ceremony. Since then: `val`/`var` and null safety (Levels 0, 3), data classes and collections (Levels 5, 6), lambdas and collection operations (Levels 7, 8), `when` and sealed classes (Levels 9, 13), extension functions and scope functions (Levels 10, 17), inheritance, objects, generics, and exceptions (Levels 11, 12, 15, 16). This closing lesson combines several of them into one small, real system: a task tracker with priorities, states, and a query layer — built the same way `java-architecture`'s capstone combined Strategy, State, Observer, and Repository into one order-processing core.

## The Complete System

```kotlin
// SEALED CLASS (Level 13) — a closed, exhaustively-checkable set of states.
sealed class TaskStatus {
    object Pending : TaskStatus()
    object InProgress : TaskStatus()
    data class Done(val completedBy: String) : TaskStatus()
}

// ENUM CLASS (Level 14) — a closed set of priorities, each carrying real data.
enum class Priority(val weight: Int) {
    LOW(1), MEDIUM(2), HIGH(3)
}

// DATA CLASS (Level 5) — equals/hashCode/toString/copy, all generated.
data class Task(
    val id: Int,
    val title: String,
    val priority: Priority,
    val status: TaskStatus = TaskStatus.Pending
)

// CUSTOM EXCEPTION (Level 16).
class TaskNotFoundException(id: Int) : Exception("No task with id $id")

class TaskTracker {
    private val tasks = mutableMapOf<Int, Task>()   // Level 6 — MutableMap
    private var nextId = 1

    fun addTask(title: String, priority: Priority): Task {
        val task = Task(nextId, title, priority)
        tasks[nextId] = task
        nextId++
        return task
    }

    fun startTask(id: Int) {
        val task = tasks[id] ?: throw TaskNotFoundException(id)   // Level 3 — elvis operator
        tasks[id] = task.copy(status = TaskStatus.InProgress)      // Level 5 — copy()
    }

    fun completeTask(id: Int, completedBy: String) {
        val task = tasks[id] ?: throw TaskNotFoundException(id)
        tasks[id] = task.copy(status = TaskStatus.Done(completedBy))
    }

    // COLLECTION OPERATIONS (Level 8) — filter + sortedByDescending, chained.
    fun pendingByPriority(): List<Task> {
        return tasks.values
            .filter { it.status is TaskStatus.Pending }
            .sortedByDescending { it.priority.weight }
    }
}

// EXTENSION FUNCTION (Level 10) — a readable one-line summary, defined outside Task itself.
fun Task.summary(): String {
    // WHEN EXPRESSION (Level 9) over a sealed class — no else needed.
    val statusText = when (status) {
        is TaskStatus.Pending -> "pending"
        is TaskStatus.InProgress -> "in progress"
        is TaskStatus.Done -> "done by ${status.completedBy}"
    }
    return "[$priority] $title ($statusText)"
}

fun main() {
    val tracker = TaskTracker()

    tracker.addTask("Write report", Priority.MEDIUM)
    tracker.addTask("Fix critical bug", Priority.HIGH)
    tracker.addTask("Update docs", Priority.LOW)

    tracker.startTask(1)
    tracker.completeTask(1, "Alice")

    for (task in tracker.pendingByPriority()) {
        println(task.summary())
    }

    try {
        tracker.startTask(99)
    } catch (e: TaskNotFoundException) {
        println("Error: ${e.message}")
    }
}
```

```text
[HIGH] Fix critical bug (pending)
[LOW] Update docs (pending)
Error: No task with id 99
```

```check
In the complete system, which feature stops a book's status being anything other than available or checked out?
- [x] The sealed class: its subtypes are a closed list, so every `when` over a status is checked to handle exactly those cases :: The type itself rules out invalid states, rather than code that has to remember to check.
- [ ] The data class :: A data class gives equality and `copy`, not a closed set of states.
- [ ] The extension functions :: They add behaviour; they don't restrict states.
```

## Tracing One Call Through Every Feature

```text
tracker.startTask(1) flows through:

  1. NULL SAFETY (Level 3): tasks[id] ?: throw TaskNotFoundException(id)
     -> tasks[1] returns Task?, elvis throws if it were null (it isn't here)

  2. DATA CLASS copy() (Level 5): task.copy(status = TaskStatus.InProgress)
     -> builds a NEW Task, changing only status, leaving id/title/priority untouched

  3. SEALED CLASS (Level 13): TaskStatus.InProgress is a real, closed subtype
     -> no other TaskStatus can exist beyond Pending/InProgress/Done

  4. COLLECTION OPERATIONS (Level 8), inside pendingByPriority():
     -> .filter { it.status is TaskStatus.Pending } keeps only pending tasks
     -> .sortedByDescending { it.priority.weight } orders HIGH before LOW

  5. EXTENSION FUNCTION + WHEN (Levels 10, 9), inside task.summary():
     -> when (status) branches exhaustively over the sealed TaskStatus,
        no else needed — the compiler already proved these three cases are all of them

ALL OF IT sits on ENUM CLASS Priority (Level 14) for closed, data-carrying
priorities, and a CUSTOM EXCEPTION (Level 16) for a specific, catchable
failure — the same discipline java-architecture's capstone applied to
Strategy, State, Observer, and Repository, now in Kotlin's own idioms.
```

**CS lens:** Every pattern here is doing exactly one job, independently of the others — `sealed class` closes the state space, `data class` gives structural equality and cheap updates, `enum class` closes the priority space, collection operations express "select and order" without a hand-written loop, and the extension function keeps display logic separate from `Task`'s own core definition. None of these five ideas depend on each other's internals; each could be swapped or extended without touching the rest — the same **orthogonality** `java-architecture`'s own capstone named explicitly.

**SE lens:** Compare `completeTask`'s three lines to what the equivalent Java code (from `java-architecture`, adapted) would need: a `null` check written out by hand, a full object reconstruction instead of `copy()`, and a `switch` statement requiring a `default` case that can never actually prove it's exhaustive. Every Kotlin feature in this file exists because it removes one specific piece of ceremony Java requires — not as abstract language trivia, but because each one, individually, closes a real gap this series demonstrated with a real, broken example first.

```check
`checkOut` returns a new `Book` through `copy(status = CheckedOut(...))` instead of changing the old one. What does that buy?
- [ ] Speed :: Copying is slightly more work, not less.
- [x] A `Book` value never changes under anyone holding it, so a list handed out earlier stays true to what it was :: Only the library's map is updated, in one place, so every change goes through `Library`'s own rules.
- [ ] Nothing; it's only style :: It changes what other code can rely on.
```

## Course Complete

Twenty-two levels, starting from `println("Hello, Kotlin!")` and ending with a real, sealed-state, exception-throwing, collection-querying task tracker — every one of them verified by real, live-run Kotlin code, exactly like this final one. Every idea in between — null safety, data classes, sealed classes, extension functions, coroutines' language-level foundation — is a real, standard part of professional Kotlin, not a simplified stand-in for it. If you've also completed `java-fundamentals` and `java-architecture`, you now have both halves of the JVM's two dominant languages, and — more usefully — a working sense of exactly which of Kotlin's features are solving problems you've already felt firsthand in Java.

## Challenge: library_catalog

Combine the course's main ideas in one small system. The starter declares the types: `sealed class BookStatus` (`Available`, `CheckedOut(borrower)`), `data class Book(isbn, title, status)` and `BookNotFoundException`. Write `class Library`, keeping books in a private `MutableMap<String, Book>`:

- `fun addBook(isbn: String, title: String)`: a duplicate ISBN throws `IllegalArgumentException`;
- `fun checkOut(isbn: String, borrower: String)`: throws `BookNotFoundException` for an unknown ISBN and `IllegalStateException` if the book is already out; otherwise stores a `copy()` with the new status;
- `fun returnBook(isbn: String)`: `BookNotFoundException` if unknown, `IllegalStateException` if the book isn't out;
- `fun availableBooks(): List<Book>`, in the order books were added, and `fun loansOf(borrower: String): List<String>`, that borrower's titles in alphabetical order.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A private helper `fun find(isbn: String) = books[isbn] ?: throw BookNotFoundException(isbn)` serves both `checkOut` and `returnBook`.
---
`checkOut`: `val book = find(isbn); check(book.status is BookStatus.Available) { "already checked out" }; books[isbn] = book.copy(status = BookStatus.CheckedOut(borrower))`.
---
`loansOf`: `books.values.filter { (it.status as? BookStatus.CheckedOut)?.borrower == borrower }.map { it.title }.sorted()`.
```

```challenge
sealed class BookStatus {
    object Available : BookStatus()
    data class CheckedOut(val borrower: String) : BookStatus()
}

data class Book(val isbn: String, val title: String, val status: BookStatus = BookStatus.Available)

class BookNotFoundException(isbn: String) : Exception("No book with ISBN $isbn")

class Library {
    private val books = mutableMapOf<String, Book>()

    fun addBook(isbn: String, title: String) {
        TODO()
    }

    fun checkOut(isbn: String, borrower: String) {
        TODO()
    }

    fun returnBook(isbn: String) {
        TODO()
    }

    fun availableBooks(): List<Book> = TODO()

    fun loansOf(borrower: String): List<String> = TODO()
}
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
val lib = Library()
lib.addBook("111", "Kotlin in Action"); lib.addBook("222", "Effective Java"); lib.addBook("333", "Clean Code")
lib.checkOut("111", "Alice"); lib.checkOut("333", "Alice")
assert lib.availableBooks().map { it.isbn } == listOf("222") && lib.loansOf("Alice") == listOf("Clean Code", "Kotlin in Action") && lib.loansOf("Bob").isEmpty()
assert throws(IllegalStateException::class.java) { lib.checkOut("111", "Bob") } && lib.loansOf("Alice").size == 2
assert throws(BookNotFoundException::class.java) { lib.checkOut("999", "Carol") } && throws(BookNotFoundException::class.java) { lib.returnBook("999") }
lib.returnBook("111")
assert lib.availableBooks().map { it.isbn } == listOf("111", "222") && throws(IllegalStateException::class.java) { lib.returnBook("222") }
assert throws(IllegalArgumentException::class.java) { lib.addBook("222", "Dup") } && lib.availableBooks().first().status == BookStatus.Available
```

```solution
sealed class BookStatus {
    object Available : BookStatus()
    data class CheckedOut(val borrower: String) : BookStatus()
}

data class Book(val isbn: String, val title: String, val status: BookStatus = BookStatus.Available)

class BookNotFoundException(isbn: String) : Exception("No book with ISBN $isbn")

class Library {
    private val books = mutableMapOf<String, Book>()

    private fun find(isbn: String): Book = books[isbn] ?: throw BookNotFoundException(isbn)

    fun addBook(isbn: String, title: String) {
        require(isbn !in books) { "duplicate ISBN $isbn" }
        books[isbn] = Book(isbn, title)
    }

    fun checkOut(isbn: String, borrower: String) {
        val book = find(isbn)
        check(book.status is BookStatus.Available) { "already checked out" }
        books[isbn] = book.copy(status = BookStatus.CheckedOut(borrower))
    }

    fun returnBook(isbn: String) {
        val book = find(isbn)
        check(book.status is BookStatus.CheckedOut) { "not checked out" }
        books[isbn] = book.copy(status = BookStatus.Available)
    }

    fun availableBooks(): List<Book> = books.values.filter { it.status is BookStatus.Available }

    fun loansOf(borrower: String): List<String> =
        books.values.filter { (it.status as? BookStatus.CheckedOut)?.borrower == borrower }.map { it.title }.sorted()
}
```

## Challenge: inventory_report

A report built from collection operations and data classes. Given `data class Item(val sku: String, val category: String, val quantity: Int, val unitPrice: Double)` and `data class CategoryTotal(val units: Int, val value: Double)`, write:

- `fun report(items: List<Item>): Map<String, CategoryTotal>`: one entry per category, keys in alphabetical order, each with the total units and the total value (`quantity * unitPrice`) rounded to cents;
- `fun lowStock(items: List<Item>, threshold: Int = 5): List<String>`: the SKUs with a quantity below the threshold, lowest quantity first, ties by SKU.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`items.groupBy { it.category }` gives a map from category to its items.
---
`.mapValues { (_, list) -> CategoryTotal(list.sumOf { it.quantity }, Math.round(list.sumOf { it.quantity * it.unitPrice } * 100) / 100.0) }.toSortedMap()`.
---
`items.filter { it.quantity < threshold }.sortedWith(compareBy<Item> { it.quantity }.thenBy { it.sku }).map { it.sku }`.
```

```challenge
data class Item(val sku: String, val category: String, val quantity: Int, val unitPrice: Double)

data class CategoryTotal(val units: Int, val value: Double)

fun report(items: List<Item>): Map<String, CategoryTotal> = TODO()

fun lowStock(items: List<Item>, threshold: Int = 5): List<String> = TODO()
```

```test
val items = listOf(Item("P-2", "pens", 3, 1.1), Item("N-1", "notebooks", 10, 2.5), Item("P-1", "pens", 20, 0.1), Item("N-2", "notebooks", 1, 4.0), Item("I-1", "ink", 3, 7.25))
assert report(items) == mapOf("ink" to CategoryTotal(3, 21.75), "notebooks" to CategoryTotal(11, 29.0), "pens" to CategoryTotal(23, 5.3))
assert report(items).keys.toList() == listOf("ink", "notebooks", "pens") && report(listOf()).isEmpty()
assert lowStock(items) == listOf("N-2", "I-1", "P-2") && lowStock(items, threshold = 2) == listOf("N-2")
assert lowStock(items, 100).size == 5 && lowStock(listOf()).isEmpty() && lowStock(listOf(Item("X-1", "misc", 5, 1.0))).isEmpty()
```

```solution
data class Item(val sku: String, val category: String, val quantity: Int, val unitPrice: Double)

data class CategoryTotal(val units: Int, val value: Double)

fun report(items: List<Item>): Map<String, CategoryTotal> =
    items.groupBy { it.category }
        .mapValues { (_, list) ->
            CategoryTotal(list.sumOf { it.quantity }, Math.round(list.sumOf { it.quantity * it.unitPrice } * 100) / 100.0)
        }
        .toSortedMap()

fun lowStock(items: List<Item>, threshold: Int = 5): List<String> =
    items.filter { it.quantity < threshold }
        .sortedWith(compareBy<Item> { it.quantity }.thenBy { it.sku })
        .map { it.sku }
```

## Challenge: todo_commands

A tiny command-line app: parse text into a sealed command, then run it against state. The starter declares `sealed class Command` with `Add(title)`, `Done(id)` and `ListAll`. Write:

- `fun parse(line: String): Command`: `"add Buy milk"` → `Add("Buy milk")`, `"done 2"` → `Done(2)`, `"list"` → `ListAll`. Words are case-insensitive and surrounding spaces don't matter. Anything else, an empty title, or a non-numeric id throws `IllegalArgumentException`;
- `class TodoApp` with `fun run(line: String): String`, which parses and executes, and never throws: `Add` → `"added #1"` (ids from 1); `Done` → `"completed #2"`, or `"no task #9"`; `ListAll` → one line per task, `"[x] 1 Buy milk"` or `"[ ] 2 Walk dog"`, joined by `\n`, or `"nothing to do"`. A parse error returns `"error: "` plus its message.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`parse`: `val parts = line.trim().split(Regex("\\s+"), limit = 2)`, then `when (parts[0].lowercase()) { "add" -> ...; "done" -> ...; "list" -> ...; else -> throw IllegalArgumentException("unknown command: ${parts[0]}") }`.
---
Keep tasks in a `LinkedHashMap<Int, Pair<String, Boolean>>` (title and done), plus a `nextId`.
---
`run`: `val cmd = try { parse(line) } catch (e: IllegalArgumentException) { return "error: ${e.message}" }`, then `when (cmd)` with no `else`.
```

```challenge
sealed class Command {
    data class Add(val title: String) : Command()
    data class Done(val id: Int) : Command()
    object ListAll : Command()
}

fun parse(line: String): Command = TODO()

class TodoApp {
    fun run(line: String): String = TODO()
}
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
assert parse("add Buy milk") == Command.Add("Buy milk") && parse("  ADD  Walk the dog ") == Command.Add("Walk the dog") && parse("done 2") == Command.Done(2) && parse("List") == Command.ListAll
assert throws(IllegalArgumentException::class.java) { parse("add") } && throws(IllegalArgumentException::class.java) { parse("done two") } && throws(IllegalArgumentException::class.java) { parse("fly") } && throws(IllegalArgumentException::class.java) { parse("") }
val app = TodoApp()
assert app.run("list") == "nothing to do" && app.run("add Buy milk") == "added #1" && app.run("add Walk dog") == "added #2"
assert app.run("done 1") == "completed #1" && app.run("done 9") == "no task #9" && app.run("list") == "[x] 1 Buy milk\n[ ] 2 Walk dog"
assert app.run("dance").startsWith("error: ") && app.run("done x").startsWith("error: ") && app.run("add   ").startsWith("error: ") && app.run("add Third") == "added #3"
```

```solution
sealed class Command {
    data class Add(val title: String) : Command()
    data class Done(val id: Int) : Command()
    object ListAll : Command()
}

fun parse(line: String): Command {
    val parts = line.trim().split(Regex("\\s+"), limit = 2)
    return when (parts[0].lowercase()) {
        "add" -> {
            val title = parts.getOrNull(1)?.trim().orEmpty()
            require(title.isNotEmpty()) { "add needs a title" }
            Command.Add(title)
        }
        "done" -> {
            val id = parts.getOrNull(1)?.trim()?.toIntOrNull() ?: throw IllegalArgumentException("done needs a task number")
            Command.Done(id)
        }
        "list" -> Command.ListAll
        else -> throw IllegalArgumentException("unknown command: ${parts[0]}")
    }
}

class TodoApp {
    private val tasks = LinkedHashMap<Int, Pair<String, Boolean>>()
    private var nextId = 1

    fun run(line: String): String {
        val cmd = try {
            parse(line)
        } catch (e: IllegalArgumentException) {
            return "error: ${e.message}"
        }
        return when (cmd) {
            is Command.Add -> {
                val id = nextId++
                tasks[id] = cmd.title to false
                "added #$id"
            }
            is Command.Done -> {
                val task = tasks[cmd.id] ?: return "no task #${cmd.id}"
                tasks[cmd.id] = task.first to true
                "completed #${cmd.id}"
            }
            Command.ListAll ->
                if (tasks.isEmpty()) "nothing to do"
                else tasks.entries.joinToString("\n") { (id, t) -> (if (t.second) "[x] " else "[ ] ") + "$id ${t.first}" }
        }
    }
}
```
