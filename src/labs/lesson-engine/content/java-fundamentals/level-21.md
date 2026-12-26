---
series: java-fundamentals
level: 21
title: File I/O
lang: java
---

# File I/O

Every program in this course has existed only in memory — every value gone the instant the program ends. Real programs often need to persist data past their own lifetime, or read data another program (or a person) already created. `java.nio.file` — the modern, standard way to do this in Java — provides that.

## Writing and Reading a Whole File

```java
import java.nio.file.*;
import java.io.IOException;

public class Main {
    public static void main(String[] args) throws IOException {
        Path path = Path.of("test.txt");
        Files.writeString(path, "Hello, file!");

        String content = Files.readString(path);
        System.out.println(content);

        Files.delete(path);
        System.out.println(Files.exists(path));
    }
}
```

```text
Hello, file!
false
```

`Path.of("test.txt")` — a `Path` represents a location on the filesystem; it doesn't read or write anything by itself. `Files.writeString(path, content)` — creates the file if it doesn't exist, or completely replaces its contents if it does. `Files.readString(path)` — reads the whole file back as one `String`.

`Files.delete(path)` — removes the file. `Files.exists(path)` — `false` here, since the line above just deleted it.

`public static void main(String[] args) throws IOException` — every one of these `Files` methods can throw a checked `IOException` (Level 10's checked-exception rule): the file might not be writable, the disk might be full, permissions might be wrong. `main` here declares `throws IOException` rather than catching it, letting any real I/O failure propagate all the way out and stop the program — acceptable for this small example, though the missing-file case below shows the more careful, real alternative.

## Working With Lines

```java
import java.nio.file.*;
import java.io.IOException;
import java.util.List;

public class Main {
    public static void main(String[] args) throws IOException {
        Path path = Path.of("lines.txt");
        List<String> lines = List.of("line1", "line2", "line3");

        Files.write(path, lines);

        List<String> readBack = Files.readAllLines(path);
        for (String line : readBack) System.out.println(line);

        Files.delete(path);
    }
}
```

```text
line1
line2
line3
```

`List.of("line1", "line2", "line3")` — an immutable list literal (Level 16's `ArrayList` is mutable; `List.of(...)` deliberately is not — attempting `.add(...)` on it would throw `UnsupportedOperationException`). `Files.write(path, lines)` — writes one list element per line, handling line-break characters automatically. `Files.readAllLines(path)` — the reverse: reads the file back as a real `List<String>`, one element per line, no manual splitting (Level 4's `.split()`) needed.

## Handling a Missing File

```java
import java.nio.file.*;
import java.io.IOException;

public class Main {
    public static void main(String[] args) {
        try {
            String content = Files.readString(Path.of("does-not-exist.txt"));
        } catch (NoSuchFileException e) {
            System.out.println("Caught: " + e.getClass().getSimpleName());
        } catch (IOException e) {
            System.out.println("Other IOException");
        }
    }
}
```

```text
Caught: NoSuchFileException
```

`Files.readString` on a path that doesn't exist — throws `NoSuchFileException`, a specific subtype of `IOException`, rather than returning `null` or an empty string. `catch (NoSuchFileException e)` comes *before* the broader `catch (IOException e)` — Java requires more specific exception types to be caught first; a `catch (IOException e)` written first would silently swallow the more specific `NoSuchFileException` case, since every `NoSuchFileException` genuinely is an `IOException` too (Level 11's own inheritance rules, applied to the exception hierarchy).

Any real program reading a file a user provides needs to expect and handle this — the file might have been moved, deleted, or simply mistyped.

```check
What does `Files.readAllLines(Path.of("missing.txt"))` do when the file doesn't exist?
- [ ] Returns an empty list :: An empty file gives an empty list; a missing file is an error.
- [x] Throws `NoSuchFileException`, a checked `IOException`, so the caller must catch it or declare it :: Catch `NoSuchFileException` on its own when a missing file has a sensible meaning, such as "no log yet".
- [ ] Returns `null` :: The `Files` methods report problems with exceptions, never with `null`.
```

```check
`notes.txt` already holds text. What does `Files.writeString(Path.of("notes.txt"), "hi")` do?
- [x] Replaces the whole file with `"hi"` :: To add to the end, pass `StandardOpenOption.CREATE, StandardOpenOption.APPEND`.
- [ ] Adds `"hi"` to the end :: Appending has to be asked for; the default replaces the contents.
- [ ] Throws, because the file exists :: That happens only with `StandardOpenOption.CREATE_NEW`.
```

```check
What does `Files.readAllLines(Path.of("missing.txt"))` do when the file doesn't exist?
- [ ] Returns an empty list :: An empty file gives an empty list; a missing file is an error.
- [x] Throws `NoSuchFileException`, a checked `IOException`, so the caller must catch it or declare it :: Catch `NoSuchFileException` on its own when a missing file has a sensible meaning, such as "no log yet".
- [ ] Returns `null` :: The `Files` methods report problems with exceptions, never with `null`.
```

```check
`notes.txt` already holds text. What does `Files.writeString(Path.of("notes.txt"), "hi")` do?
- [x] Replaces the whole file with `"hi"` :: To add to the end, pass `StandardOpenOption.CREATE, StandardOpenOption.APPEND`.
- [ ] Adds `"hi"` to the end :: Appending has to be asked for; the default replaces the contents.
- [ ] Throws, because the file exists :: That happens only with `StandardOpenOption.CREATE_NEW`.
```

## try-with-resources — BufferedWriter and BufferedReader

```java
import java.io.*;

public class Main {
    public static void main(String[] args) throws IOException {
        String path = "buffered-test.txt";

        try (BufferedWriter writer = new BufferedWriter(new FileWriter(path))) {
            writer.write("written via BufferedWriter");
        }

        try (BufferedReader reader = new BufferedReader(new FileReader(path))) {
            System.out.println(reader.readLine());
        }

        new File(path).delete();
    }
}
```

```text
written via BufferedWriter
```

`try (BufferedWriter writer = new BufferedWriter(new FileWriter(path))) { ... }` — **try-with-resources**: `BufferedWriter` holds a real, open connection to the file while writing. This form guarantees that connection is properly closed the instant the block ends, even if an exception is thrown partway through — the same cleanup guarantee `finally` (Level 10) provides, written specifically for the "must close a resource" shape. Any class implementing `AutoCloseable` (as `BufferedWriter` and `BufferedReader` both do) can be used this way.

`writer.write(...)` — writes text incrementally, useful when content is built up piece by piece rather than assembled as one complete `String` first, the way `Files.writeString`'s all-at-once approach requires.

**SE lens:** `Files.writeString`/`readString`/`write`/`readAllLines` are the right choice for small files, handled all at once — the modern, preferred API for most real use. `BufferedWriter`/`BufferedReader` matter once a file is large enough that loading the whole thing into memory at once would be wasteful, or when content needs to be written incrementally as it becomes available rather than collected into one `String` or `List` first.

## Challenge: count_lines

Write two methods that read a file with `Files.readAllLines`:

- `static int countLines(String path)`: how many lines the file has.
- `static int countNonBlank(String path)`: how many lines have something other than spaces.

Both return `-1` when the file doesn't exist: catch `NoSuchFileException`. Any **other** `IOException`, such as a path that is a folder, is a real problem, not "no file". Don't hide it as `-1`; rethrow it as `new UncheckedIOException(e)`, an unchecked exception that keeps the original as its cause.

In the tests, `java.io` and `java.nio.file` are already imported, so `Files`, `Path`, `BufferedReader` and `UncheckedIOException` need no import line. The tests make their own temporary files.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`try { return Files.readAllLines(Path.of(path)).size(); } catch (NoSuchFileException e) { return -1; } catch (IOException e) { throw new UncheckedIOException(e); }`.
---
The order of the `catch` blocks matters. `NoSuchFileException` is a kind of `IOException`, so it must come first, or the compiler reports it as unreachable.
---
`countNonBlank`: read the lines the same way, then count with `lines.stream().filter(l -> !l.isBlank()).count()`, cast to `int`.
```

```challenge
static int countLines(String path) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static int countNonBlank(String path) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
class F { static String make(String... lines) { try { Path p = Files.createTempFile("le", ".txt"); Files.write(p, List.of(lines)); p.toFile().deleteOnExit(); return p.toString(); } catch (IOException e) { throw new UncheckedIOException(e); } } static String missing() { try { Path p = Files.createTempFile("le", ".txt"); Files.delete(p); p.toFile().deleteOnExit(); return p.toString(); } catch (IOException e) { throw new UncheckedIOException(e); } } }
assert countLines(F.make("a", "b", "c")) == 3 && countLines(F.make("only one")) == 1 && countLines(F.make()) == 0
assert countLines(F.missing()) == -1 && countNonBlank(F.missing()) == -1
assert countNonBlank(F.make("a", "", "   ", "b")) == 2 && countLines(F.make("a", "", "   ", "b")) == 4
assert Check.throwsA(UncheckedIOException.class, () -> countLines(System.getProperty("java.io.tmpdir"))) && Check.throwsA(UncheckedIOException.class, () -> countNonBlank(System.getProperty("java.io.tmpdir")))
assert countNonBlank(F.make()) == 0
```

```solution
static int countLines(String path) {
    try {
        return Files.readAllLines(Path.of(path)).size();
    } catch (NoSuchFileException e) {
        return -1;
    } catch (IOException e) {
        throw new UncheckedIOException(e);
    }
}

static int countNonBlank(String path) {
    try {
        return (int) Files.readAllLines(Path.of(path)).stream().filter(l -> !l.isBlank()).count();
    } catch (NoSuchFileException e) {
        return -1;
    } catch (IOException e) {
        throw new UncheckedIOException(e);
    }
}
```

## Challenge: log_append

Write a tiny log file:

- `static void appendLog(String path, String message)`: adds one line, numbered from 1: `"[1] started"`, `"[2] stopped"`. It creates the file if it isn't there. A message containing a line break throws `IllegalArgumentException`, because it would split one entry over two lines and throw off the numbering.
- `static List<String> readLog(String path)`: the log's lines, or an empty list if there is no log yet.

`IOException` is a checked exception, and neither method declares it: wrap it in `UncheckedIOException`.

In the tests, `java.io` and `java.nio.file` are already imported, so `Files`, `Path`, `BufferedReader` and `UncheckedIOException` need no import line. The tests make their own temporary files.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
The next number is the current line count plus 1, or 1 for a missing file: `Files.exists(p) ? Files.readAllLines(p).size() + 1 : 1`.
---
`Files.writeString(p, "[" + n + "] " + message + System.lineSeparator(), StandardOpenOption.CREATE, StandardOpenOption.APPEND);`. Without `APPEND`, each call would replace the file.
---
A line break is `message.contains("\n") || message.contains("\r")`. Check it before touching the file.
```

```challenge
static void appendLog(String path, String message) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static List<String> readLog(String path) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
class F { static String make(String... lines) { try { Path p = Files.createTempFile("le", ".txt"); Files.write(p, List.of(lines)); p.toFile().deleteOnExit(); return p.toString(); } catch (IOException e) { throw new UncheckedIOException(e); } } static String missing() { try { Path p = Files.createTempFile("le", ".txt"); Files.delete(p); p.toFile().deleteOnExit(); return p.toString(); } catch (IOException e) { throw new UncheckedIOException(e); } } }
class Run { static List<String> three() { String log = F.missing(); appendLog(log, "started"); appendLog(log, "working"); appendLog(log, "stopped"); return readLog(log); } static List<String> existing() { String log = F.make("[1] old"); appendLog(log, "new"); return readLog(log); } static List<String> refused() { String log = F.missing(); appendLog(log, "ok"); try { appendLog(log, "two\nlines"); } catch (IllegalArgumentException e) { } return readLog(log); } }
assert Run.three().equals(List.of("[1] started", "[2] working", "[3] stopped"))
assert Run.existing().equals(List.of("[1] old", "[2] new"))
assert readLog(F.missing()).isEmpty() && readLog(F.make()).isEmpty()
assert Run.refused().equals(List.of("[1] ok")) && Check.throwsA(IllegalArgumentException.class, () -> appendLog(F.missing(), "a\rb"))
assert Check.throwsA(UncheckedIOException.class, () -> readLog(System.getProperty("java.io.tmpdir")))
```

```solution
static void appendLog(String path, String message) {
    if (message.contains("\n") || message.contains("\r")) throw new IllegalArgumentException("one line per entry");
    try {
        Path p = Path.of(path);
        int n = Files.exists(p) ? Files.readAllLines(p).size() + 1 : 1;
        Files.writeString(p, "[" + n + "] " + message + System.lineSeparator(), StandardOpenOption.CREATE, StandardOpenOption.APPEND);
    } catch (IOException e) {
        throw new UncheckedIOException(e);
    }
}

static List<String> readLog(String path) {
    try {
        return Files.readAllLines(Path.of(path));
    } catch (NoSuchFileException e) {
        return new ArrayList<>();
    } catch (IOException e) {
        throw new UncheckedIOException(e);
    }
}
```

## Challenge: csv_column_sum

Write `static double sumColumn(String path, String column)` for a simple CSV file: the first line is the header (`name,qty,price`), and each later line holds one row of values separated by commas.

- Read it with a `BufferedReader` in try-with-resources, so the file is closed even when you throw halfway through: `try (BufferedReader in = Files.newBufferedReader(Path.of(path))) { ... }`.
- Find the column by its header name, ignoring spaces around the names. An unknown column throws `IllegalArgumentException`.
- Skip blank lines. A value that isn't a number, or a row too short to have that column, throws `IllegalArgumentException` whose message contains the line number (the header is line 1), so the person can find it in the file.
- A missing file throws `UncheckedIOException`.

In the tests, `java.io` and `java.nio.file` are already imported, so `Files`, `Path`, `BufferedReader` and `UncheckedIOException` need no import line. The tests make their own temporary files.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`String header = in.readLine();`. Split it with `header.split(",")`, and loop to find the index whose trimmed name equals `column`.
---
`while ((line = in.readLine()) != null) { lineNo++; ... }`: `readLine` returns `null` at the end of the file. Start `lineNo` at 1 for the header.
---
Wrap the parse: `try { total += Double.parseDouble(cells[col].trim()); } catch (NumberFormatException | ArrayIndexOutOfBoundsException e) { throw new IllegalArgumentException("line " + lineNo + ": no number in column " + column, e); }`.
```

```challenge
static double sumColumn(String path, String column) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
class F { static String make(String... lines) { try { Path p = Files.createTempFile("le", ".txt"); Files.write(p, List.of(lines)); p.toFile().deleteOnExit(); return p.toString(); } catch (IOException e) { throw new UncheckedIOException(e); } } static String missing() { try { Path p = Files.createTempFile("le", ".txt"); Files.delete(p); p.toFile().deleteOnExit(); return p.toString(); } catch (IOException e) { throw new UncheckedIOException(e); } } }
class Run { static String message(String path, String col) { try { sumColumn(path, col); return ""; } catch (IllegalArgumentException e) { return String.valueOf(e.getMessage()); } } }
String shop = F.make("name, qty ,price", "pen,10,1.25", "", "ink,2,8.50", "pad,0,3");
assert sumColumn(shop, "qty") == 12 && sumColumn(shop, "price") == 12.75
assert sumColumn(F.make("a,b"), "b") == 0 && sumColumn(F.make("x", "-1.5", "2"), "x") == 0.5
assert Run.message(shop, "colour").contains("colour") && Run.message(F.make("n,qty", "a,1", "b,lots"), "qty").contains("3") && Run.message(F.make("n,qty", "a,1", "b"), "qty").contains("3")
assert Check.throwsA(UncheckedIOException.class, () -> sumColumn(F.missing(), "qty"))
```

```solution
static double sumColumn(String path, String column) {
    try (BufferedReader in = Files.newBufferedReader(Path.of(path))) {
        String header = in.readLine();
        if (header == null) throw new IllegalArgumentException("empty file");
        String[] names = header.split(",");
        int col = -1;
        for (int i = 0; i < names.length; i++) {
            if (names[i].trim().equals(column)) col = i;
        }
        if (col < 0) throw new IllegalArgumentException("no column named " + column);
        double total = 0;
        int lineNo = 1;
        String line;
        while ((line = in.readLine()) != null) {
            lineNo++;
            if (line.isBlank()) continue;
            String[] cells = line.split(",");
            try {
                total += Double.parseDouble(cells[col].trim());
            } catch (NumberFormatException | ArrayIndexOutOfBoundsException e) {
                throw new IllegalArgumentException("line " + lineNo + ": no number in column " + column, e);
            }
        }
        return total;
    } catch (IOException e) {
        throw new UncheckedIOException(e);
    }
}
```
