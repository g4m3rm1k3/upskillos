---
series: csharp-fundamentals
level: 22
title: File I/O
lang: csharp
---

# File I/O

Every program in this course has existed only in memory — every value gone the instant the program ends. Real programs often need to persist data past their own lifetime, or read data another program (or a person) already created. `System.IO` provides that.

## Writing and Reading a Whole File

```csharp
using System;
using System.IO;

class Program
{
    static void Main()
    {
        string path = "test.txt";
        File.WriteAllText(path, "Hello, file!");

        string content = File.ReadAllText(path);
        Console.WriteLine(content);

        File.Delete(path);
        Console.WriteLine(File.Exists(path));
    }
}
```

```output
Hello, file!
False
```

`File.WriteAllText(path, content)` — creates the file at `path` if it doesn't exist, or completely replaces its contents if it does, writing `content` in one call.
`File.ReadAllText(path)` — reads the entire file back as one `string`.
`File.Delete(path)` — removes the file.
`File.Exists(path)` — `true` if a file currently exists at `path`; `false` here, since the line above just deleted it.

**CS lens:** Every one of these methods is `static`, called through the `File` class itself, not through any object — because a file on disk isn't a C# object at all; `File`'s own methods are the interface between C# and the operating system's real, separate file system.

## Working With Lines

```csharp
using System;
using System.IO;

class Program
{
    static void Main()
    {
        string path = "lines.txt";
        string[] lines = { "line1", "line2", "line3" };

        File.WriteAllLines(path, lines);

        string[] readBack = File.ReadAllLines(path);
        foreach (string line in readBack) Console.WriteLine(line);

        File.Delete(path);
    }
}
```

```output
line1
line2
line3
```

`File.WriteAllLines(path, lines)` — writes an array of strings, one per line, handling the line-break characters automatically.
`File.ReadAllLines(path)` — the reverse: reads the file back as a real `string[]`, one element per line — no manual splitting needed, unlike `ReadAllText` followed by `Split` (Level 4) by hand.

```check
`File.WriteAllText(path, "new")` on a file that already has content. What happens to the old content?
- [x] It's replaced: `WriteAllText` creates or **overwrites** the whole file :: Use `AppendAllText` to add to the end instead.
- [ ] "new" is added at the end :: That's `AppendAllText`.
- [ ] It throws because the file exists :: Overwriting is allowed without asking.
```

```check
Why put a `StreamWriter` in a `using` statement?
- [ ] So it can find the file :: The path does that.
- [x] `using` closes the file when the block ends, even if an exception is thrown, so the data is flushed and the file isn't left locked :: The same guarantee as `finally`, written for you.
- [ ] Without `using`, nothing is written :: It may be written eventually, but you can't count on when.
```

## Appending Instead of Overwriting

```csharp
using System;
using System.IO;

class Program
{
    static void Main()
    {
        string path = "append.txt";
        File.WriteAllText(path, "first" + Environment.NewLine);
        File.AppendAllText(path, "second" + Environment.NewLine);

        Console.WriteLine(File.ReadAllText(path));
        File.Delete(path);
    }
}
```

```output
first
second

```

`File.AppendAllText(path, content)` — adds `content` onto the **end** of the existing file, unlike `WriteAllText`, which would have erased `"first"` entirely and left only `"second"`.

`Environment.NewLine` — the correct line-break sequence for whatever operating system the program is actually running on, rather than hard-coding `"\n"` (right on some systems, wrong on others).

## Handling a Missing File

```csharp
using System;
using System.IO;

class Program
{
    static void Main()
    {
        try
        {
            string content = File.ReadAllText("does-not-exist.txt");
        }
        catch (FileNotFoundException ex)
        {
            Console.WriteLine("Caught: " + ex.GetType().Name);
        }
    }
}
```

```output
Caught: FileNotFoundException
```

`File.ReadAllText` on a path that doesn't exist — throws a real, catchable `FileNotFoundException` (Level 10's own `try`/`catch` mechanism), rather than returning `null` or an empty string. Any real program reading a file a user provides needs to expect and handle this — the file might have been moved, deleted, or simply mistyped.

## StreamWriter and StreamReader — Line by Line

```csharp
using System;
using System.IO;

class Program
{
    static void Main()
    {
        string path = "using-test.txt";

        using (StreamWriter writer = new StreamWriter(path))
        {
            writer.WriteLine("written via StreamWriter");
        }

        using (StreamReader reader = new StreamReader(path))
        {
            Console.WriteLine(reader.ReadLine());
        }

        File.Delete(path);
    }
}
```

```output
written via StreamWriter
```

`using (StreamWriter writer = new StreamWriter(path)) { ... }` — `StreamWriter` holds a real, open connection to the file while it's being written to. `using` guarantees that connection is properly closed the moment the block ends, even if an exception is thrown inside it — the same guarantee `finally` (Level 10) provides, written more concisely for exactly this "must clean up a resource" shape.

`writer.WriteLine(...)` — writes one line at a time, useful when a file is built up incrementally rather than assembled as one complete string first, which `File.WriteAllText`'s all-at-once approach requires.

**SE lens:** `File.WriteAllText`/`ReadAllText`/`WriteAllLines` are the right choice for small files, read or written all at once. `StreamWriter`/`StreamReader` matter once a file is large enough that loading the whole thing into memory at once would be wasteful, or when lines need to be written one at a time as they become available, rather than all collected into one array first.

## Challenge: count_lines

Write two methods that count lines in a text file, returning `-1` when the file can't be found:

- `static int CountLines(string path)`: every line, including blank ones.
- `static int CountNonBlankLines(string path)`: only lines with something other than spaces on them.

"Can't be found" has two forms. A missing file throws `System.IO.FileNotFoundException`, but a path inside a folder that doesn't exist throws `System.IO.DirectoryNotFoundException`, a different exception. Return -1 for both, and let any other error through.

Nothing brings `System.IO` into scope here, so write the full names: `System.IO.File.ReadAllLines(path)`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`try { return System.IO.File.ReadAllLines(path).Length; }` followed by two catches.
---
`catch (System.IO.FileNotFoundException) { return -1; } catch (System.IO.DirectoryNotFoundException) { return -1; }`
---
For non-blank lines: `System.IO.File.ReadLines(path).Count(line => !string.IsNullOrWhiteSpace(line))`, inside the same kind of `try`. `ReadLines` reads one line at a time instead of loading the whole file.
```

```challenge
static int CountLines(string path)
{
    // TODO
    throw new NotImplementedException();
}

static int CountNonBlankLines(string path)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
string Temp(params string[] lines) { string p = System.IO.Path.Combine(System.IO.Path.GetTempPath(), "le-cs-" + Guid.NewGuid().ToString("N") + ".txt"); System.IO.File.WriteAllLines(p, lines); return p; }
string Missing() => System.IO.Path.Combine(System.IO.Path.GetTempPath(), "le-cs-missing-" + Guid.NewGuid().ToString("N") + ".txt");
assert CountLines(Temp("a", "b", "c")) == 3 && CountLines(Temp("only one")) == 1 && CountLines(Temp()) == 0
assert CountLines(Missing()) == -1 && CountLines(System.IO.Path.Combine(Missing(), "inside.txt")) == -1
assert CountNonBlankLines(Temp("a", "", "  ", "b")) == 2 && CountNonBlankLines(Temp()) == 0 && CountNonBlankLines(Missing()) == -1
assert CountLines(Temp("a", "", "b")) == 3 && CountNonBlankLines(System.IO.Path.Combine(Missing(), "x.txt")) == -1
```

```solution
static int CountLines(string path)
{
    try
    {
        return System.IO.File.ReadAllLines(path).Length;
    }
    catch (System.IO.FileNotFoundException)
    {
        return -1;
    }
    catch (System.IO.DirectoryNotFoundException)
    {
        return -1;
    }
}

static int CountNonBlankLines(string path)
{
    try
    {
        return System.IO.File.ReadLines(path).Count(line => !string.IsNullOrWhiteSpace(line));
    }
    catch (System.IO.FileNotFoundException)
    {
        return -1;
    }
    catch (System.IO.DirectoryNotFoundException)
    {
        return -1;
    }
}
```

## Challenge: log_append

Write a tiny numbered log file:

- `static void AppendLog(string path, string message)`: adds one line, `"[n] message"`, where `n` is that line's number in the file (the first line is `[1]`). It creates the file if it doesn't exist and never removes what's already there. A blank message throws `ArgumentException` and leaves the file alone; it doesn't even create it.
- `static List<string> ReadLog(string path)`: all the lines, or an empty list if there is no file yet.

`WriteAllText` would replace the log each time; `AppendAllText` adds to the end.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
The next number is one more than the lines already there: `System.IO.File.Exists(path) ? System.IO.File.ReadAllLines(path).Length + 1 : 1`.
---
`System.IO.File.AppendAllText(path, $"[{next}] {message}" + Environment.NewLine);` creates the file if needed. End each line with a newline, so the next entry starts on its own line.
---
Validate the message before touching the file.
```

```challenge
static void AppendLog(string path, string message)
{
    // TODO
    throw new NotImplementedException();
}

static List<string> ReadLog(string path)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
string Temp(params string[] lines) { string p = System.IO.Path.Combine(System.IO.Path.GetTempPath(), "le-cs-" + Guid.NewGuid().ToString("N") + ".txt"); System.IO.File.WriteAllLines(p, lines); return p; }
string Missing() => System.IO.Path.Combine(System.IO.Path.GetTempPath(), "le-cs-missing-" + Guid.NewGuid().ToString("N") + ".txt");
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
bool Grows() { string p = Missing(); AppendLog(p, "start"); AppendLog(p, "work"); AppendLog(p, "stop"); return string.Join("|", ReadLog(p)) == "[1] start|[2] work|[3] stop"; }
bool Keeps() { string p = Temp("[1] old"); AppendLog(p, "new"); return string.Join("|", ReadLog(p)) == "[1] old|[2] new"; }
bool NoFile() { string p = Missing(); bool threw = Throws<ArgumentException>(() => AppendLog(p, " ")); return threw && !System.IO.File.Exists(p); }
assert Grows()
assert Keeps()
assert ReadLog(Missing()).Count == 0 && ReadLog(Temp("x")).Count == 1
assert NoFile()
```

```solution
static void AppendLog(string path, string message)
{
    if (string.IsNullOrWhiteSpace(message)) throw new ArgumentException("message is required", nameof(message));
    int next = System.IO.File.Exists(path) ? System.IO.File.ReadAllLines(path).Length + 1 : 1;
    System.IO.File.AppendAllText(path, $"[{next}] {message}" + Environment.NewLine);
}

static List<string> ReadLog(string path)
{
    return System.IO.File.Exists(path) ? System.IO.File.ReadAllLines(path).ToList() : new List<string>();
}
```

## Challenge: csv_column_sum

Write `static decimal SumColumn(string path, int column)` that adds up one column of a simple CSV file:

- The first line is a header: skip it. Blank lines are skipped too.
- Cells are separated by commas; `column` counts from 0. Parse numbers with the invariant culture, so `1.50` means one and a half on every computer.
- A line whose cell is missing or isn't a number throws `FormatException` whose message names the line **as a person would count it** in the file, header included: `"line 3: ..."`. Someone fixing the file needs to know where to look.
- A negative `column` throws `ArgumentOutOfRangeException`; a missing file is allowed to throw its own `FileNotFoundException`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Loop with an index so you know the line number: `for (int i = 1; i < lines.Length; i++)`. Starting at 1 skips the header, and the person-facing line number is `i + 1`.
---
`decimal.TryParse(cells[column].Trim(), System.Globalization.NumberStyles.Number, System.Globalization.CultureInfo.InvariantCulture, out decimal value)`.
---
Check `column >= cells.Length` before reading the cell, and throw `new FormatException($"line {i + 1}: no number in column {column}")` for either problem.
```

```challenge
static decimal SumColumn(string path, int column)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
string Temp(params string[] lines) { string p = System.IO.Path.Combine(System.IO.Path.GetTempPath(), "le-cs-" + Guid.NewGuid().ToString("N") + ".txt"); System.IO.File.WriteAllLines(p, lines); return p; }
string Missing() => System.IO.Path.Combine(System.IO.Path.GetTempPath(), "le-cs-missing-" + Guid.NewGuid().ToString("N") + ".txt");
Exception Catch(Action a) { try { a(); return null; } catch (Exception e) { return e; } }
assert SumColumn(Temp("item,price,qty", "pen,1.50,4", "ink,2.25,1"), 1) == 3.75m && SumColumn(Temp("item,price,qty", "pen,1.50,4", "ink,2.25,1"), 2) == 5m
assert SumColumn(Temp("a,b", "x,1", "", "y,2", "  "), 1) == 3m && SumColumn(Temp("only,header"), 1) == 0m && SumColumn(Temp("n", "-2.5", "1"), 0) == -1.5m
assert Catch(() => SumColumn(Temp("a,b", "x,1", "y,oops"), 1)) is FormatException f && f.Message.StartsWith("line 3")
assert Catch(() => SumColumn(Temp("a,b", "x"), 1)) is FormatException g && g.Message.StartsWith("line 2") && Catch(() => SumColumn(Missing(), 0)) is System.IO.FileNotFoundException
assert Catch(() => SumColumn(Temp("a", "1"), -1)) is ArgumentOutOfRangeException
```

```solution
static decimal SumColumn(string path, int column)
{
    if (column < 0) throw new ArgumentOutOfRangeException(nameof(column));
    string[] lines = System.IO.File.ReadAllLines(path);
    decimal total = 0;
    for (int i = 1; i < lines.Length; i++)
    {
        if (string.IsNullOrWhiteSpace(lines[i])) continue;
        string[] cells = lines[i].Split(',');
        if (column >= cells.Length || !decimal.TryParse(cells[column].Trim(), System.Globalization.NumberStyles.Number, System.Globalization.CultureInfo.InvariantCulture, out decimal value))
            throw new FormatException($"line {i + 1}: no number in column {column}");
        total += value;
    }
    return total;
}
```
