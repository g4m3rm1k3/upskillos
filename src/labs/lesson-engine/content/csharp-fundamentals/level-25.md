---
series: csharp-fundamentals
level: 25
title: Debugging & Professional Practices
lang: csharp
---

# Debugging & Professional Practices

Every lesson so far has taught a specific feature of the language. This last one teaches something different: what to actually do when code doesn't work, and how to write code a real team can trust — closing out this course by naming skills its own challenges have quietly required all along.

## Reading an Exception's Real Details

```csharp
using System;

class Program
{
    static int Divide(int a, int b)
    {
        return a / b;
    }

    static void Main()
    {
        try
        {
            Divide(10, 0);
        }
        catch (Exception ex)
        {
            Console.WriteLine("Type: " + ex.GetType().Name);
            Console.WriteLine("Message: " + ex.Message);
            Console.WriteLine("Has a stack trace: " + (ex.StackTrace.Length > 0));
        }
    }
}
```

```output
Type: DivideByZeroException
Message: Attempted to divide by zero.
Has a stack trace: True
```

`ex.GetType().Name` — the exception's real, specific runtime type (Level 11's own `GetType()` idea) — `DivideByZeroException` here, not just "some error." `ex.Message` — a human-readable description of exactly what went wrong. `ex.StackTrace` — a string recording exactly which methods were being run, in order, at the moment the exception was thrown — in a real IDE (not this sandboxed runner), it prints as a readable, clickable list naming every method and line involved.

**SE lens:** The single most common debugging mistake is reading only the first line of an error and guessing. `ex.GetType().Name` names the exact category of failure; `ex.Message` usually says exactly what's wrong (which value, which operation); `ex.StackTrace` says exactly where. Reading all three, in that order, before changing a single line of code, resolves most real bugs faster than guessing ever does.

## A Bug, Found by Reading — Not Guessing

```csharp
using System;
using System.Collections.Generic;

class Program
{
    static double Average(List<int> numbers)
    {
        int total = 0;
        foreach (int n in numbers) total += n;
        return total / numbers.Count;
    }

    static void Main()
    {
        var scores = new List<int> { 1, 2, 4 };
        Console.WriteLine(Average(scores));
    }
}
```

```output
2
```

The real, correct average of `1, 2, 4` is `7 / 3 = 2.333...` — but this prints `2`. Reading the method instead of guessing: `total` is `int`, `numbers.Count` is `int`, and `int / int` in C# always performs **integer division**, truncating any remainder (Level 0's own arithmetic rules, resurfacing here as a genuine bug). `Average`'s own return type, `double`, never actually forced the *division itself* to happen as a `double` — only the already-truncated `int` result gets implicitly converted afterward.

The fix is one cast: `return (double)total / numbers.Count;` — converting `total` to `double` *before* the division runs, so the division itself is real, non-truncating floating-point division.

**CS lens:** This is a real, common category of bug: code that runs without throwing anything, produces a plausible-looking (not obviously wrong) number, and is wrong anyway. `Divide`'s `DivideByZeroException` above announces itself loudly; a silent truncation bug like this one doesn't — it only shows up when the *actual* expected value is known and checked against, which is exactly what a real test (Level 24) is for.

```check
An exception's message says `Object reference not set to an instance of an object`. Where do you look first?
- [x] The stack trace's top line in *your* code: the file and line where a null was used :: The message names the kind of failure; the stack trace names the place.
- [ ] The message again, more slowly :: It doesn't say which variable was null.
- [ ] Every variable in the program :: The stack trace narrows it to one line.
```

## Guard Clauses — Validating at the Boundary

```csharp
using System;

class BankAccount
{
    public decimal Balance { get; private set; }

    public BankAccount(decimal openingBalance)
    {
        if (openingBalance < 0)
            throw new ArgumentException("Opening balance cannot be negative");
        Balance = openingBalance;
    }

    public void Withdraw(decimal amount)
    {
        if (amount <= 0)
            throw new ArgumentException("Withdrawal amount must be positive");
        if (amount > Balance)
            throw new InvalidOperationException("Insufficient funds");
        Balance -= amount;
    }
}

class Program
{
    static void Main()
    {
        var account = new BankAccount(100);
        account.Withdraw(30);
        Console.WriteLine(account.Balance);

        try
        {
            account.Withdraw(-5);
        }
        catch (ArgumentException ex)
        {
            Console.WriteLine("Caught: " + ex.Message);
        }

        try
        {
            account.Withdraw(1000);
        }
        catch (InvalidOperationException ex)
        {
            Console.WriteLine("Caught: " + ex.Message);
        }
    }
}
```

```output
70
Caught: Withdrawal amount must be positive
Caught: Insufficient funds
```

`if (amount <= 0) throw new ArgumentException(...)` — a **guard clause**: checked immediately, at the very top of the method, before any real work happens. `BankAccount` rejects bad input the instant it arrives, rather than letting `Balance` silently drift into an invalid state (negative, or larger than it should be) that would only surface as a confusing bug somewhere else, much later, far from its real cause.

**SE lens:** Guard clauses belong at a **boundary** — a constructor, a `public` method another class or another team calls — not scattered through every private helper underneath. Once `BankAccount`'s own boundary has already confirmed `amount` is positive and affordable, the private arithmetic beneath it can simply trust that and stay simple; re-checking the same condition redundantly, deep inside code that already only runs after the guard has passed, adds no real safety, only clutter.

```check
Where do guard clauses belong?
- [x] At the top of a public method, before any work is done, so bad input is refused before anything changes :: A half-finished operation is harder to undo than one never started.
- [ ] At the end, after the work, to check the result :: That checks your code, not the caller's input.
- [ ] Only in private methods :: Public methods are where outside input arrives.
```

## XML Documentation Comments

```csharp
using System;

class MathHelper
{
    /// <summary>
    /// Returns the square of the given integer.
    /// </summary>
    /// <param name="n">The number to square.</param>
    /// <returns>n multiplied by itself.</returns>
    public static int Square(int n)
    {
        return n * n;
    }
}

class Program
{
    static void Main()
    {
        Console.WriteLine(MathHelper.Square(7));
    }
}
```

```output
49
```

`/// <summary>...</summary>` — a real, structured comment format (three slashes, not two) a real IDE reads and shows automatically the moment `MathHelper.Square` is typed anywhere else in a project, without needing to open `MathHelper` itself. `<param name="n">` and `<returns>` document each piece specifically enough that a caller never has to guess what a method needs or gives back.

**SE lens:** A comment restating *what* a line already obviously does (`// add one to x`) is worse than no comment — it can silently go stale the moment the code beneath it changes, while still looking authoritative. A real, useful comment (or, better, a real test, per Level 24) explains *why* — a non-obvious constraint, or a public contract like `Square`'s here — the kind of thing reading the code alone can't tell you.

## Challenge: library_system

This closing challenge combines classes, collections, LINQ, custom exceptions and guard clauses in one small system.

- `class BookNotFoundException : Exception` with a constructor `(string title)` that passes a message like `"No book titled 'Emma'"` to `base`, and a get-only `Title`.
- `class Book` with `Title`, `Author` and whether it's checked out.
- `class Library` with:
  - `void AddBook(string title, string author)`: a blank title or author throws `ArgumentException`; a title already in the library (ignoring case) throws `InvalidOperationException`. Titles and authors are stored trimmed.
  - `void CheckOut(string title)`: unknown title → `BookNotFoundException`; already checked out → `InvalidOperationException`.
  - `void Return(string title)`: unknown title → `BookNotFoundException`; returning a book that's already in is fine.
  - `List<string> AvailableTitles()`: titles not checked out, in ordinal order.

Titles match ignoring case and surrounding spaces everywhere: `CheckOut("dune")` checks out `"Dune"`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Write one private helper and use it in every method: `private Book Find(string title) => _books.FirstOrDefault(b => string.Equals(b.Title, title?.Trim(), StringComparison.OrdinalIgnoreCase));`.
---
`Book book = Find(title) ?? throw new BookNotFoundException(title);` is a guard clause in one line: `??` with a `throw` expression.
---
`AvailableTitles`: `_books.Where(b => !b.IsCheckedOut).Select(b => b.Title).OrderBy(t => t, StringComparer.Ordinal).ToList()`.
```

```challenge
class BookNotFoundException : Exception
{
    public BookNotFoundException(string title)
        : base($"No book titled '{title}'")
    {
        // TODO: keep the title
    }

    public string Title { get; }
}

class Book
{
    // TODO: Title, Author, and whether it's checked out
}

class Library
{
    public void AddBook(string title, string author)
    {
        // TODO
    }

    public void CheckOut(string title)
    {
        // TODO
    }

    public void Return(string title)
    {
        // TODO
    }

    public List<string> AvailableTitles()
    {
        // TODO
        return new List<string>();
    }
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
Exception Catch(Action a) { try { a(); return null; } catch (Exception e) { return e; } }
Library Shelf() { var l = new Library(); l.AddBook("Dune", "Frank Herbert"); l.AddBook("1984", "George Orwell"); l.AddBook("Foundation", "Isaac Asimov"); return l; }
bool Flow() { var l = Shelf(); l.CheckOut("1984"); bool out1 = string.Join(",", l.AvailableTitles()) == "Dune,Foundation"; l.Return("1984"); return out1 && l.AvailableTitles().Count == 3; }
bool Twice() { var l = Shelf(); l.CheckOut(" dune "); return Catch(() => l.CheckOut("Dune")) is InvalidOperationException && !l.AvailableTitles().Contains("Dune"); }
bool ReturnIdle() { var l = Shelf(); l.Return("Dune"); return l.AvailableTitles().Count == 3; }
assert string.Join(",", Shelf().AvailableTitles()) == "1984,Dune,Foundation" && new Library().AvailableTitles().Count == 0
assert Flow() && ReturnIdle()
assert Twice()
assert Catch(() => Shelf().CheckOut("Emma")) is BookNotFoundException e1 && e1.Title == "Emma" && Catch(() => Shelf().Return("Emma")) is BookNotFoundException
assert Throws<InvalidOperationException>(() => Shelf().AddBook("DUNE", "Someone")) && Throws<ArgumentException>(() => Shelf().AddBook(" ", "A")) && Throws<ArgumentException>(() => Shelf().AddBook("B", ""))
```

```solution
class BookNotFoundException : Exception
{
    public BookNotFoundException(string title)
        : base($"No book titled '{title}'")
    {
        Title = title;
    }

    public string Title { get; }
}

class Book
{
    public Book(string title, string author)
    {
        Title = title;
        Author = author;
    }

    public string Title { get; }
    public string Author { get; }
    public bool IsCheckedOut { get; set; }
}

class Library
{
    private readonly List<Book> _books = new List<Book>();

    public void AddBook(string title, string author)
    {
        if (string.IsNullOrWhiteSpace(title)) throw new ArgumentException("title is required", nameof(title));
        if (string.IsNullOrWhiteSpace(author)) throw new ArgumentException("author is required", nameof(author));
        if (Find(title) != null) throw new InvalidOperationException($"'{title}' is already in the library");
        _books.Add(new Book(title.Trim(), author.Trim()));
    }

    public void CheckOut(string title)
    {
        Book book = Find(title) ?? throw new BookNotFoundException(title);
        if (book.IsCheckedOut) throw new InvalidOperationException($"'{book.Title}' is already checked out");
        book.IsCheckedOut = true;
    }

    public void Return(string title)
    {
        Book book = Find(title) ?? throw new BookNotFoundException(title);
        book.IsCheckedOut = false;
    }

    public List<string> AvailableTitles()
    {
        return _books.Where(b => !b.IsCheckedOut).Select(b => b.Title).OrderBy(t => t, StringComparer.Ordinal).ToList();
    }

    private Book Find(string title)
    {
        return _books.FirstOrDefault(b => string.Equals(b.Title, title?.Trim(), StringComparison.OrdinalIgnoreCase));
    }
}
```

## Challenge: guard_clauses

Guard clauses check arguments at the top of a method and throw with a precise reason. Put the checks in reusable helpers, then use them:

- `static class Guard`:
  - `public static string NotBlank(string value, string name)`: returns the value trimmed; null or blank throws `ArgumentException` whose `ParamName` is `name`.
  - `public static int InRange(int value, int min, int max, string name)`: returns the value; outside `min..max` (inclusive) throws `ArgumentOutOfRangeException` with `ParamName` = `name` and `ActualValue` = the value.
- `static class Accounts` with `public static string MakeUsername(string first, string last, int year)`: the first initial, the last name without spaces, and the last two digits of the year, all lower case: `("Grace", "Hopper", 1906)` → `"ghopper06"`, `("Jan", "van Dyck", 2000)` → `"jvandyck00"`. The year must be 1900 to 2100. Use `nameof(first)` and so on, so the exception names the right argument.

Mind the argument order: `new ArgumentException(message, paramName)` puts the message **first**, but `new ArgumentOutOfRangeException(paramName, actualValue, message)` puts the name first.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`if (string.IsNullOrWhiteSpace(value)) throw new ArgumentException($"{name} must not be blank", name); return value.Trim();`
---
`throw new ArgumentOutOfRangeException(name, value, $"{name} must be between {min} and {max}");` sets `ParamName`, `ActualValue` and the message in one go.
---
In `MakeUsername`, guard first (`first = Guard.NotBlank(first, nameof(first));`), then build: `char.ToLowerInvariant(first[0]) + last.ToLowerInvariant().Replace(" ", "") + (year % 100).ToString("D2")`.
```

```challenge
static class Guard
{
    public static string NotBlank(string value, string name)
    {
        // TODO
        throw new NotImplementedException();
    }

    public static int InRange(int value, int min, int max, string name)
    {
        // TODO
        throw new NotImplementedException();
    }
}

static class Accounts
{
    public static string MakeUsername(string first, string last, int year)
    {
        // TODO
        throw new NotImplementedException();
    }
}
```

```test
Exception Catch(Action a) { try { a(); return null; } catch (Exception e) { return e; } }
assert Accounts.MakeUsername("Ada", "Lovelace", 1915) == "alovelace15" && Accounts.MakeUsername("  grace ", " Hopper", 1906) == "ghopper06" && Accounts.MakeUsername("Jan", "van Dyck", 2000) == "jvandyck00"
assert Guard.NotBlank("  x ", "v") == "x" && Guard.InRange(5, 1, 10, "n") == 5 && Guard.InRange(1, 1, 10, "n") == 1 && Guard.InRange(10, 1, 10, "n") == 10
assert Catch(() => Guard.NotBlank(" ", "city")) is ArgumentException a1 && a1.ParamName == "city" && Catch(() => Guard.NotBlank(null, "town")) is ArgumentException a0 && a0.ParamName == "town"
assert Catch(() => Guard.InRange(11, 1, 10, "count")) is ArgumentOutOfRangeException a2 && a2.ParamName == "count" && (int)a2.ActualValue == 11
assert Catch(() => Accounts.MakeUsername("Ada", "", 1915)) is ArgumentException a3 && a3.ParamName == "last" && Catch(() => Accounts.MakeUsername("Ada", "L", 1815)) is ArgumentOutOfRangeException a4 && a4.ParamName == "year"
```

```solution
static class Guard
{
    public static string NotBlank(string value, string name)
    {
        if (string.IsNullOrWhiteSpace(value)) throw new ArgumentException($"{name} must not be blank", name);
        return value.Trim();
    }

    public static int InRange(int value, int min, int max, string name)
    {
        if (value < min || value > max) throw new ArgumentOutOfRangeException(name, value, $"{name} must be between {min} and {max}");
        return value;
    }
}

static class Accounts
{
    public static string MakeUsername(string first, string last, int year)
    {
        first = Guard.NotBlank(first, nameof(first));
        last = Guard.NotBlank(last, nameof(last));
        year = Guard.InRange(year, 1900, 2100, nameof(year));
        return char.ToLowerInvariant(first[0]) + last.ToLowerInvariant().Replace(" ", "") + (year % 100).ToString("D2");
    }
}
```

## Challenge: exception_chain

When one failure causes another, good code wraps the first inside the second (`InnerException`), as you did in Level 10. Reading the report means walking that chain. Write:

- `static string Describe(Exception e)`: every exception in the chain, outermost first, as `"<TypeName>: <Message>"`, joined by `" <- "`:
  `InvalidOperationException: save failed <- IOException: disk error <- UnauthorizedAccessException: access denied`
- `static Exception Root(Exception e)`: the innermost exception, the original cause. An exception with no inner one is its own root.

Both throw `ArgumentNullException` for null.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Walk the chain with a loop that follows `InnerException` until it's null: `for (Exception current = e; current != null; current = current.InnerException)`.
---
`current.GetType().Name` gives the short type name, without the namespace.
---
`Root`: `while (e.InnerException != null) e = e.InnerException; return e;`.
```

```challenge
static string Describe(Exception e)
{
    // TODO
    throw new NotImplementedException();
}

static Exception Root(Exception e)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
Exception Chain() => new InvalidOperationException("save failed", new System.IO.IOException("disk error", new UnauthorizedAccessException("access denied")));
bool RootSelf() { var e = new TimeoutException("slow"); return ReferenceEquals(Root(e), e); }
bool Real() { try { try { int.Parse("x"); } catch (FormatException inner) { throw new ArgumentException("bad config", inner); } } catch (Exception e) { return Root(e) is FormatException && Describe(e).StartsWith("ArgumentException: bad config <- FormatException"); } return false; }
assert Describe(new FormatException("bad digits")) == "FormatException: bad digits"
assert Describe(Chain()) == "InvalidOperationException: save failed <- IOException: disk error <- UnauthorizedAccessException: access denied"
assert Root(Chain()) is UnauthorizedAccessException && Root(Chain()).Message == "access denied"
assert RootSelf() && Throws<ArgumentNullException>(() => Root(null)) && Throws<ArgumentNullException>(() => Describe(null))
assert Real()
```

```solution
static string Describe(Exception e)
{
    if (e == null) throw new ArgumentNullException(nameof(e));
    var parts = new List<string>();
    for (Exception current = e; current != null; current = current.InnerException)
    {
        parts.Add($"{current.GetType().Name}: {current.Message}");
    }
    return string.Join(" <- ", parts);
}

static Exception Root(Exception e)
{
    if (e == null) throw new ArgumentNullException(nameof(e));
    while (e.InnerException != null) e = e.InnerException;
    return e;
}
```

## Course Complete

Twenty-six levels, starting from `int x = 5;` and ending with a real, custom-exception-throwing, LINQ-querying system built from scratch. Every idea in between — value types, inheritance, generics, delegates, LINQ, async, testing — is a real, standard part of professional C#, not a simplified stand-in for it. The next real step is a real project: something with its own actual purpose, not a lesson's, applying everything here to a real, honest problem.
