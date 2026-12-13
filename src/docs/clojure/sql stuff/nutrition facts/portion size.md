# The .NET Gym

*Fundamentals through small, silly programs. For a self-taught coder who knows Python and JavaScript. Do this **before** rebuilding the Master Control Center.*

## 0. Why a gym?

The Master Control Center tutorial teaches by porting real code. That works, but a real app buries each concept under business logic. This gym does the opposite: tiny programs that do something pointless on purpose (turn words into numbers, run a pretend vending machine) so each one contains **exactly one new idea**.

When you get stuck later, it is almost always one of these ideas misunderstood. After the gym you will recognize which one.

**After this you will be able to explain, in your own words:**

- what a *type* is, and why C# cares so much
- why `int.TryParse` returns a `bool` and hands the number back through `out`
- what `null` is and why it crashes programs
- what *value* versus *reference* means (the thing that makes a copy change the original)
- what an *exception* is, and why `using` exists
- how libraries work: assemblies, references, NuGet, and the three different things people call "binding"
- how to debug with the debugger instead of printing
- how to write and run a unit test, and why that finds bugs faster than clicking around
- what an event, a delegate and a lambda are
- what *data binding* is, and what `async` really does

## 1. How every lab works

Each lab has the same steps. Don't skip the ones that feel silly.

1. **Idea**: in plain words.
2. **Compared to what you know**: the Python/JavaScript version.
3. **Type it.** Don't paste. Most labs are built in short steps of 5 to 15 lines: type a step, predict, run, then add the next. Typing makes you read every token.
4. **Predict.** Before running, write down what each line will print. A wrong prediction is the most valuable thing in the lab: it is a gap in your mental model, found for free.
5. **Run it.**
6. **Break it** on purpose, and read the exact error text and number.
7. **Explain back.** Answer the questions in a notes file. If you can't, reread the idea.

Keep a file called `gym-notes.md`. One line per lesson, in your own words. Reread it every Friday.

### The three questions

Whenever anything in .NET confuses you, ask:

1. **What is its type?** (Hover over it in Visual Studio. The type tells you what you can do with it.)
2. **Who owns it, and when is it released?** (A file handle? A copy or the original?)
3. **When does this code actually run?** (Now? Later, when someone clicks? Only when something enumerates it?)

Nearly every bug in the labs below comes down to one of those three.

## 2. Setup (15 minutes)

Install **Visual Studio 2022 Community** with the **.NET desktop development** workload (includes the .NET Framework 4.8 targeting pack).

Create **one** project for all the labs: *Create a new project, Console App (.NET Framework), C#*, name it `DotNetGym`, framework **.NET Framework 4.8**. We use .NET Framework because Mastercam add-ins run on it; every concept here is identical in modern .NET.

Replace `Program.cs` with a menu so every lab lives in the same project:

```csharp
using System;
using System.Collections.Generic;

namespace DotNetGym
{
    internal static class Program
    {
        static void Main()
        {
            // name -> the method to run. Add one line per lab AFTER you create its file:
            // a line that names a class that doesn't exist yet stops the whole project building.
            var labs = new SortedDictionary<string, Action>
            {
                // { "00 Breaking up code", Lab00.Run },     <- un-comment when Lab00.cs exists
                // { "01 Types and values", Lab01.Run },
                // { "02 Methods", Lab02.Run },
            };

            while (true)
            {
                Console.WriteLine();
                foreach (string name in labs.Keys) Console.WriteLine(name);
                Console.Write("Lab number, two digits like 01 (or q): ");
                string pick = Console.ReadLine();
                if (pick == null || pick == "q") return;   // null: the input was closed
                if (pick.Trim() == "") continue;           // "" would match every name below

                foreach (var kv in labs)
                {
                    if (kv.Key.StartsWith(pick))
                    {
                        kv.Value();                    // run it
                        break;
                    }
                }
            }
        }
    }
}
```

Run it now (**Ctrl+F5**). You should see only the prompt: the list is empty until Lab 0. That's your first working build. Type `q` to quit.

**Reading a C# file, top to bottom.** Every lab file has this same skeleton, so learn it once:

| Piece | What it means | Python / JavaScript equivalent |
| --- | --- | --- |
| `using System;` | "I'll write `Console` instead of `System.Console`." It shortens names; it does **not** load or run anything. | `from x import *`, but for names only |
| `namespace DotNetGym { ... }` | A surname for everything inside, so your `Tool` doesn't clash with someone else's `Tool`. Its full name is `DotNetGym.Tool`. | a package / module path |
| `class Program { ... }` | A container for code and data. In C# **all code lives inside a class**: there are no free-standing functions. | a class, or a module file |
| `static` | Belongs to the class itself, not to an object made from it. You call `Lab01.Run()` without ever writing `new Lab01()`. A `static class` holds only static things: it's a plain bag of functions. Lab 7 shows the non-static kind. | module-level functions |
| `public` / `internal` / (nothing) | Who may use it. `public`: anyone. `internal`: this project only. Nothing written inside a class means `private`: this class only. | `_name` convention in Python, but here the compiler enforces it |
| `void` | The method returns nothing. | a function with no `return` value |
| `static void Main()` | Where the program starts. Exactly one per program. | `if __name__ == "__main__":` |
| `{ }` and `;` | Braces group lines into a block (Python uses indentation). Every statement ends in `;`. Indentation is only for humans. | |
| `// text` | A comment, to the end of the line. | `# text` |
| `Console.WriteLine(x)` | Print `x` and a newline. `Console.Write` prints without the newline. `Console.ReadLine()` waits for a typed line and returns it as a `string`. | `print(x)`, `input()` |

Things already worth noticing in `Program.cs`:

- `Action` is a **type for a method that takes nothing and returns nothing**. `Lab01.Run` (no parentheses) is the *method itself*, not a call. We store methods in a dictionary and call them later with `kv.Value()`. In Python that's `labs = {"01": lab01.run}`; in JavaScript it's the same. Keep this idea; it returns in Lab 15.
- `new SortedDictionary<string, Action> { ... }` makes a dictionary whose keys are `string`s and whose values are `Action`s, kept sorted by key so the menu prints in lab order. The `<...>` part says what types it holds (Lab 5 explains these *generics*). `var labs = ...` lets the compiler write that long type for you (Lab 1).
- `foreach (var kv in labs)` walks the pairs; each `kv` has a `.Key` (the name) and a `.Value` (the method). `kv.Key.StartsWith(pick)` is how typing `01` finds `"01 Types and values"`.
- Each lab is a file containing `public static class Lab01 { public static void Run() { ... } }`. Add a file per lab (*right-click the project, Add, Class*, name it `Lab01.cs`). Visual Studio fills the new file with a template (`internal class Lab01`, several `using` lines): **select all of it and replace it** with the lab's code. Then un-comment or add its line in the dictionary, and run.
- The `Run()` method must be `public`: `Program` is a different class, and anything not public would be invisible to it (error CS0122, "inaccessible due to its protection level").
- Run with **Ctrl+F5** (runs without the debugger and keeps the window open) or **F5** (runs with the debugger; you'll need it from Lab 13).

## 3. The map

| Big idea | Lab |
| --- | --- |
| Types and values | 1 |
| Methods, return values, and "how does a method say it failed?" | 2, 3 |
| Null | 4 |
| Collections and generics | 5 |
| LINQ and laziness | 6 |
| Objects: classes, references vs values | 7 |
| Interfaces: swappable parts | 8 |
| Exceptions | 9 |
| Resources and `IDisposable` | 10 |
| Text, files, culture, encoding | 11 |
| Libraries, assemblies, NuGet, binding | 12 |
| Debugging | 13 |
| Unit tests | 14 |
| Events, delegates, lambdas | 15 |
| Data binding | 16 |
| Async and threads | 17 |
| Reflection | 18 |
| A window (WinForms) | 19 |
| A database (SQLite) | 20 |
| Capstone: a tiny Master Control Center | 21 |

---

## Lab 0. How to break up big code (the skill behind every lab)

**Idea.** Nobody writes a hundred lines and then runs them. Working programmers grow code in **tiny steps where every step compiles and runs**, so a mistake is always in the last few lines they typed. This lab teaches that method on a small example. Then you use it on every big block in this gym, and on the big blocks in the Master Control Center tutorial.

**The staircase method.**

1. **Say the outcome in one sentence.** "Given the line `5, Endmill, 0.5000, 4, TA0123`, make a tool, or a list of what's wrong with the line."
2. **Start with the smallest thing that runs**: often just printing the input.
3. **Make one thing real. Run. Check.** Then the next thing.
4. **Compile after every 5 to 10 lines.** One error is easy to fix; fifty are not.
5. **When a chunk has a name, make it a method.** If you can describe ten lines in one phrase ("parse the diameter"), they want to be a method called that.
6. **Keep a last-known-good copy** (a Git commit, or a copy of the file) before each big step.

**Worked example.** Create `Lab00.cs`, add it to the menu, and build it in six steps. After each step: run it, then compare with the expected output.

**Step 1. Split the line.**

```csharp
using System;

namespace DotNetGym
{
    public static class Lab00
    {
        public static void Run()
        {
            string line = "5, Endmill, 0.5000, 4, TA0123";
            string[] parts = line.Split(',');
            Console.WriteLine(parts.Length);
            foreach (string p in parts) Console.WriteLine("[" + p + "]");
        }
    }
}
```

Before running, un-comment the `Lab00` line in `Program.cs`. Then run and type `00`.

Expected: `5`, then five bracketed items. Notice the spaces inside the brackets: `[ Endmill]`. `Split(',')` cuts exactly at the commas and keeps everything else, spaces included. (Python's `"a, b".split(",")` does the same.) `string[]` means "an array of strings"; `parts[0]` is the first one.

**Step 2. Trim the spaces.** Add `using System.Linq;` at the top and replace the `Split` line:

```csharp
string[] parts = line.Split(',').Select(p => p.Trim()).ToArray();
```

Expected: the spaces are gone.

How that line works, left to right:

- `p => p.Trim()` is a **lambda**: a tiny unnamed function. "Given `p`, give back `p.Trim()`." Python: `lambda p: p.strip()`. JavaScript: `p => p.trim()`.
- `.Select(f)` applies `f` to every item. It's Python's `map`, or JavaScript's `.map`. It comes from **LINQ**, which is why it needs `using System.Linq;` (delete that line and `Select` turns red).
- `.ToArray()` turns the result back into an array. `Select` gives back a lazy sequence that hasn't done any work yet; Lab 6 is about exactly that.

You don't need to master any of this yet. Labs 6 and 15 explain it properly.

**Step 3. Make the first field real.** Add inside `Run()`, after the `foreach`:

```csharp
if (int.TryParse(parts[0], out int number)) Console.WriteLine("number = " + number);
else Console.WriteLine("bad number: " + parts[0]);
```

Expected: `number = 5`. Change the line to start with `five` and run again.

What you just used: `int.TryParse(text, out int number)` *tries* to read `text` as a whole number. It returns `true` or `false` (did it work?), and when it works it puts the number into a new variable `number`. Lab 3 is entirely about why it's built that way. For now, read it as "if this text is a number, call it `number`".

`"number = " + number` glues text and a number together; C# turns the number into text for you, like JavaScript does (Python would need `str(number)`).

**Step 4. Make the diameter real.** Add `using System.Globalization;` and then:

```csharp
if (double.TryParse(parts[2], NumberStyles.Float, CultureInfo.InvariantCulture, out double dia))
    Console.WriteLine("dia = " + dia);
else Console.WriteLine("bad diameter: " + parts[2]);
```

Expected: `dia = 0.5`.

The two extra arguments: `NumberStyles.Float` says what's allowed in the text (a sign, a decimal point, an exponent). `CultureInfo.InvariantCulture` says "the decimal point is `.`". Without it, .NET uses *this PC's* settings, and on a German PC `0.5000` would fail or read as `5000`. Lab 11 shows that happening.

**Step 5. Notice the two blocks each have a name, and pull them into a method.** Add `using System.Collections.Generic;`, then add this class and method *beside* `Run()`:

```csharp
class ToolLine { public int Number; public string Type; public double Dia; public string Ta; }

static ToolLine ParseLine(string line, List<string> errors)
{
    string[] parts = line.Split(',').Select(p => p.Trim()).ToArray();
    if (parts.Length != 5) { errors.Add("Expected 5 fields, found " + parts.Length + ": " + line); return null; }

    if (!int.TryParse(parts[0], out int number))
    { errors.Add("Bad tool number '" + parts[0] + "' in: " + line); return null; }
    if (!double.TryParse(parts[2], NumberStyles.Float, CultureInfo.InvariantCulture, out double dia))
    { errors.Add("Bad diameter '" + parts[2] + "' in: " + line); return null; }

    return new ToolLine { Number = number, Type = parts[1], Dia = dia, Ta = parts[4] };
}
```

The logic is all from Steps 1 to 4. The new *syntax*:

- `class ToolLine { public int Number; ... }` is a tiny class that's just four named fields, like a Python dataclass. It sits inside `Lab00`, which is allowed. Lab 7 covers classes properly.
- `static ToolLine ParseLine(...)`: the method's return type is `ToolLine`. It either gives back a tool, or `null`, which means "no tool" (Python's `None`; Lab 4 is about it).
- `!` means "not". `if (!int.TryParse(...))` reads "if this did *not* parse".
- `List<string> errors` is a growable list of strings (Python's `list`). The caller makes one and passes it in, and `ParseLine` adds messages to it with `errors.Add(...)`. The caller sees those messages afterwards, because both are looking at the same list object (Lab 7 explains why).
- `new ToolLine { Number = number, Type = parts[1], ... }` creates the object and fills its fields in one expression. This is called an *object initializer*.

**Step 6. Replace the body of `Run()` with a test of the method.**

```csharp
var errors = new List<string>();
string[] lines = { "5, Endmill, 0.5000, 4, TA0123", "x, Drill, 0.25, 2, TA9", "6, Tap, abc, 0, TA7", "oops" };
foreach (string l in lines)
{
    ToolLine t = ParseLine(l, errors);
    Console.WriteLine(t == null ? "REJECTED: " + l : "OK: T" + t.Number + " " + t.Type + " " + t.Dia);
}
foreach (string e in errors) Console.WriteLine("  - " + e);
```

Expected: one `OK`, three `REJECTED`, and three messages that say what was wrong with each.

New syntax: `string[] lines = { ... };` writes an array out directly. `condition ? a : b` is an *if-expression*: `a` when the condition is true, otherwise `b`. Python writes it `a if condition else b`; JavaScript uses the same `? :`.

**Look back.** You never typed more than about ten new lines between runs. Had the whole method gone in at once and failed, the mistake could have been anywhere. This is the same shape as `Tool.FromXml` in the Master Control Center tutorial.

**Using it on any big block** (this gym, or the other tutorial):

1. **Find the seams**: `using` lines, class headers, method signatures, and blank lines between "paragraphs" of logic.
2. **Build the skeleton first**: the classes and method signatures, with empty bodies or hard-coded returns, so everything compiles.
3. **Fill one method at a time.** Call it from a scratch `Run()` and print the result.
4. **Write down the expected output before running.** (Predict, as in every lab.)
5. **When something fails, shrink the input** until it's the smallest example that still fails.
6. **Type the skeleton, then add chunks in the order of the tutorial's sub-headings.** Don't paste a hundred lines.

Example. `Tool.FromXml` from the Master Control Center tutorial, Part D2, as steps: (1) the class with its properties, nothing else; (2) the `Parse` helpers with a two-line test; (3) `FromXml` reading only `NUMBER` and `CODE`; (4) add `COMMENT` and `COOLANT`; (5) the missing-coolant check; (6) the diameter check; (7) the length check. Print the errors list after each step.

When any block in either tutorial feels too big, **ask for it to be split**. That's a normal request, not a sign you're behind.

**Explain back.** (1) Why is the bug always in the last few lines you typed? (2) How do you decide that a chunk should become a method? (3) Take Part D2's `Tool` class and write the seven steps above as a plan, with the expected output for each.

---

## Lab 1. Types and values

**Idea.** Every value has a **type**, decided *when you write the code*, not when it runs. A type is a promise: "this holds a whole number" or "this holds text", plus the list of things you may do with it. The compiler enforces the promise before the program ever starts.

**Compared to what you know.** In Python `x = 5` then `x = "five"` is fine. In JavaScript too. In C#, `int x = 5;` then `x = "five";` is a **compile error**: the program won't build. That feels strict, but it moves a whole class of bugs from "crashes at 2 a.m." to "red squiggle now".

**The types you'll use 95% of the time.** You declare a variable by writing its type, then its name: `int count = 0;`.

| Type | Holds | Example | Notes |
| --- | --- | --- | --- |
| `int` | whole numbers, about ±2.1 billion | `42` | the default whole number |
| `long` | whole numbers, about ±9.2 × 10¹⁸ | `42L` | when `int` might be too small |
| `byte` | whole numbers 0 to 255 | `(byte)7` | raw file data |
| `double` | fractions, ~15 significant digits, binary | `0.5` | the default fraction; fast, slightly inexact |
| `decimal` | fractions, 28 digits, exact in base 10 | `0.5m` | money, and anything where `0.1` must be exactly `0.1` |
| `bool` | `true` or `false` | `true` | lowercase, unlike Python's `True` |
| `char` | one character | `'A'` | **single** quotes; it's really a number (a UTF-16 code) |
| `string` | text | `"hi"` | **double** quotes; `'hi'` is an error in C# |

Python has one `int` with no size limit. C# makes you pick a size, and each size has a maximum. Step C shows what happens when you go past it.

**Build it in five short steps** (`Lab01.cs`). Predict, run, compare after each.

**Step A. Whole numbers.**

```csharp
using System;

namespace DotNetGym
{
    public static class Lab01
    {
        public static void Run()
        {
            int a = 7, b = 2;
            Console.WriteLine(a / b);             // ?
            Console.WriteLine((double)a / b);     // ?
            Console.WriteLine(a % b);             // ?
            Console.WriteLine(-7 % 2);            // ?  (what does Python say for -7 % 2?)
        }
    }
}
```

`int a = 7, b = 2;` declares two `int`s in one line. `(double)a` is a **cast**: "treat `a` as a `double` here". `%` is the remainder.

**Step B. Fractions.** Add to `Run()`:

```csharp
Console.WriteLine(0.1 + 0.2);                 // ?
Console.WriteLine(0.1 + 0.2 == 0.3);          // ?
Console.WriteLine(0.1m + 0.2m == 0.3m);       // ?  (the 'm' means decimal)
```

**Step C. A small number type.** Add:

```csharp
byte small = 250;
small += 10;                                  // error? wrap-around?
Console.WriteLine(small);
```

**Step D. Strings don't change in place.** Add:

```csharp
string s = "hello";
s.ToUpper();                                  // does s change?
Console.WriteLine(s);
string t = s.ToUpper();
Console.WriteLine(t);
```

**Step E. `var` and `char`.** Add:

```csharp
var x = 5;              // hover over x: what type did the compiler pick?
// x = "five";          // un-comment it, and write down the error number
char c = 'A';
Console.WriteLine(c + 1);                     // ?  a number, not 'B'
Console.WriteLine((char)(c + 1));             // ?
```

**Predict, run, compare.** Then **break it**:

- Wrap `small += 10;` in `checked { ... }` and run again. What happens, and why might you want that?
- Change `small += 10;` to `small = small + 10;`. It no longer compiles (CS0266). Arithmetic on `byte`s produces an `int`, and an `int` doesn't fit into a `byte` without a cast. `+=` quietly casts it back for you, and that's why the wrap-around in Step C was silent.
- Replace `int a = 7` with `int a = 7.5;`. Read the error. Then try `int a = (int)7.5;` (a *cast*). What happens to the .5?

**What you should now know.**

- Integer division throws away the remainder (`7 / 2` is `3`), unlike Python 3. If either side is a `double`, you get `3.5`. That's why `(double)a / b` works.
- `-7 % 2` is `-1` in C# and JavaScript but `1` in Python: C# gives the remainder the sign of the left-hand number. Watch for this when porting Python code.
- Each number type has a fixed size. Past its maximum, it **wraps around** silently: `250 + 10` in a `byte` is `4`, because 260 − 256 = 4. `checked` turns the silent wrap into an `OverflowException`.
- A `char` is a number underneath. `'A' + 1` is the number `66`; cast back with `(char)` to get `'B'`.
- Casting a `double` to an `int` **cuts off** the fraction (`(int)7.9` is `7`). It doesn't round. Use `Math.Round` when you mean rounding.
- `double` stores binary fractions, so `0.1 + 0.2` isn't exactly `0.3`; **`decimal`** stores decimal fractions and is for money-like exact values. Same behaviour as JavaScript numbers.
- On .NET Framework, `Console.WriteLine(0.1 + 0.2)` prints `0.3` even though `== 0.3` is `false`. The default printing rounds to 15 digits and hides the error. Print it with `(0.1 + 0.2).ToString("R")` to see the true value, `0.30000000000000004` (modern .NET prints that by default). **What a number prints as is not always what it is.** Never compare `double`s with `==`. Check that they're close: `Math.Abs(a - b) < 1e-9`.
- Strings are **immutable**: `ToUpper()` returns a *new* string and leaves `s` alone. (Python is the same.)
- `var` means "compiler, work out the type"; it is *not* dynamic.

**Explain back.** (1) Why is `int x = 7.5;` an error but `double x = 7;` is fine? (2) Why does `0.1m + 0.2m == 0.3m` work? (3) What's the difference between a *compile error* and a *runtime error*, and which would you rather have?

---

## Lab 2. Methods: inputs and outputs

**Idea.** A method is a named block of code with **inputs** (parameters) and **one output** (the return type). Notice "one". Python lets you `return a, b`; C# methods return a single value. That limitation is the reason Lab 3 exists.

**Build it in four short steps** (`Lab02.cs`). Predict, run, compare after each.

**Step A. Two methods with the same name.**

```csharp
using System;

namespace DotNetGym
{
    public static class Lab02
    {
        public static void Run()
        {
            Console.WriteLine(Add(2, 3));
            Console.WriteLine(Add(2.5, 3.5));                 // which Add runs?
        }

        static int Add(int a, int b) { return a + b; }
        static double Add(double a, double b) => a + b;        // same name, different types: an 'overload'
    }
}
```

**Step B. A default value and a named argument.** Add this method beside `Run()`:

```csharp
static string Greet(string name, bool excited = false)      // 'excited' has a default
    => excited ? "Hi " + name + "!!!" : "Hi " + name;
```

and in `Run()`:

```csharp
Console.WriteLine(Greet("Sam"));
Console.WriteLine(Greet("Sam", excited: true));         // a named argument
```

**Step C. Returning two things.** Add this method:

```csharp
static (int min, int max) MinMax(int[] xs)                  // a tuple is a bundle of values
{
    int min = xs[0], max = xs[0];
    foreach (int v in xs) { if (v < min) min = v; if (v > max) max = v; }
    return (min, max);
}
```

and in `Run()`:

```csharp
var (lo, hi) = MinMax(new[] { 5, 2, 9, 1 });
Console.WriteLine(lo + " to " + hi);
```

`new[] { 5, 2, 9, 1 }` makes an `int[]` on the spot; the compiler works out the type from the values. `var (lo, hi) = ...` unpacks the tuple into two variables, just like Python's `lo, hi = min_max([5, 2, 9, 1])`. You can also keep it whole (`var r = MinMax(...)`) and use `r.min` and `r.max`.

**Step D. Copies versus the real variable.** Add these two methods:

```csharp
static void Double(int n) { n = n * 2; }
static void DoubleRef(ref int n) { n = n * 2; }          // 'ref': work on the caller's variable
```

and in `Run()`:

```csharp
int x = 10;
Double(x);
Console.WriteLine(x);                                    // ?  did Double change x?
DoubleRef(ref x);
Console.WriteLine(x);                                    // ?
```

**Break it:** remove `return` from `Add`. Read the error (CS0161). Call `Add("a", "b")`. Remove the `static` from `Add` and see what the compiler asks for. (CS0120: "an object reference is required". A non-static method belongs to an *object*, and a static class never has one. Lab 7 makes objects.)

**Anatomy of a method signature,** using `static string Greet(string name, bool excited = false)`:

| Part | Meaning |
| --- | --- |
| `static` | belongs to the class, not an object (see the table in Setup) |
| `string` | the type it **returns**; `void` means "returns nothing" |
| `Greet` | the name; by convention methods start with a capital letter |
| `(string name, bool excited = false)` | the parameters, each with its type; `= false` makes one optional |
| no `public` | private by default: only code inside `Lab02` can call it |

**What you should now know.**

- By default arguments are passed **by value**: the method gets a *copy*, so `Double(x)` can't change `x`. `ref` says "give me the caller's actual variable". `out` (Lab 3) is a cousin of `ref`.
- `=>` after a method signature is a shortcut for a method that is a single expression.
- Methods can be **overloaded**: same name, different parameter types. This is why `Console.WriteLine` accepts everything.
- A tuple `(int min, int max)` is the C# way to return a few related values without writing a class.

**Explain back.** (1) Why didn't `Double(x)` change `x`? (2) When would you use a tuple instead of a class? (3) What does `static` mean, in your words?

---

## Lab 3. Parsing: why the result is a return value, and what `out` is

**This is the lab for your question.** Take your time.

**Idea.** Turning text into a number can **fail**. So a parse method has two things to tell you: *did it work?* and *what's the number?* But a method returns one thing. And you can't return "failure" as a number, because **every number is a legitimate answer**: if `Parse("abc")` returned `-1`, what would `Parse("-1")` return?

There are three ways out of that corner, and .NET uses all three:

| Approach | Python / JS version | .NET version |
| --- | --- | --- |
| **Throw an exception** on failure | `int("abc")` raises `ValueError` | `int.Parse("abc")` throws `FormatException` |
| **Return a special value** | `parseInt("abc")` returns `NaN` | works for `double` (it has `NaN`), but **`int` has no "not a number" value** |
| **Return success as the result, the value on the side** | (no direct equivalent) | `int.TryParse("abc", out int n)` returns `false`; `n` receives the value |

The third is the **Try pattern**. The method's *return value* answers "did it work?" and an **`out` parameter** carries the number. Think of `out` as handing the method an **empty tray**: it must put something on the tray before it returns, and when it's done you look at the tray.

**Why not always use exceptions?** An exception is for the *unexpected*. A user typing letters into a number box is *expected*. Exceptions also cost far more than a `bool` (thousands of times slower, and with the debugger attached they flood your Output window with "first-chance exception" noise). So: use `TryParse` for input you don't control (user, file, Mastercam), and `Parse` when a bad value would mean a genuine bug.

**Build it in six short steps** (`Lab03.cs`). Run after each one, and write your prediction first.

**Step A. A parse that works.**

```csharp
using System;
using System.Globalization;

namespace DotNetGym
{
    public static class Lab03
    {
        public static void Run()
        {
            Console.WriteLine(int.Parse("42") + 1);        // 43, or "421"? Predict.
        }
    }
}
```

**Step B. A parse that fails (the exception way).** Add inside `Run()`:

```csharp
try
{
    Console.WriteLine(int.Parse("42"));
    Console.WriteLine(int.Parse("abc"));              // never reaches the next line
    Console.WriteLine("unreachable");
}
catch (FormatException ex) { Console.WriteLine("Parse threw: " + ex.Message); }
```

How `try`/`catch` reads (Lab 9 goes deeper): "run the `try` block. If a `FormatException` happens anywhere inside it, stop there and run the `catch` block instead, with the exception object in `ex`." It's Python's `try:` / `except ValueError as ex:`.

Predict which lines print. `42` does; `unreachable` never does: the moment `int.Parse("abc")` throws, the rest of the `try` is skipped and control jumps to `catch`. Read the message. It tells you the exact text that couldn't be read.

**Step C. The Try way, and the tray.** Add:

```csharp
int n;                                             // declare the 'tray'
bool ok = int.TryParse("abc", out n);
Console.WriteLine("ok=" + ok + "  n=" + n);      // predict n when it FAILS

if (int.TryParse("42", out int answer))            // declare the tray inline
    Console.WriteLine(answer + 1);
```

Expected: `ok=False  n=0`, then `43`. Note the capital `F`: a C# `bool` prints as `True` or `False`, even though you write `true` and `false` in code.

**What `out` actually does.** `out n` doesn't pass the *value* of `n`. It passes **the variable itself**, so `TryParse` writes straight into your `n`, the same way `ref` did in Lab 2. Two rules make it an `out` rather than a `ref`. The caller doesn't have to put anything in the variable first (that's why `int n;` with no value is allowed). And the method **must** put something in it before it returns. `out int answer` simply declares the variable in the middle of the call.

**Step D. Ten inputs.** Add this, and **predict all ten (true or false, and the value) before you run**:

```csharp
string[] inputs = { "42", " 42 ", "+42", "-0", "4 2", "42.0", "2147483648", "", null, "0x10" };
foreach (string s in inputs)
{
    bool good = int.TryParse(s, out int v);
    Console.WriteLine("[" + s + "] -> " + good + ", " + v);
}
```

**Step E. Write your own Try method.** Add this method *beside* `Run()`:

```csharp
// Returns true and fills 'result' on success. On failure returns false and result is 0.
static bool TryParsePositive(string text, out int result)
{
    result = 0;                                    // an 'out' parameter MUST be assigned on every path
    if (string.IsNullOrWhiteSpace(text)) return false;
    if (!int.TryParse(text.Trim(), out int n)) return false;
    if (n <= 0) return false;
    result = n;
    return true;
}
```

and call it at the bottom of `Run()`:

```csharp
Console.WriteLine(TryParsePositive("17", out int p1) + " " + p1);
Console.WriteLine(TryParsePositive("-3", out int p2) + " " + p2);
Console.WriteLine(TryParsePositive("x",  out int p3) + " " + p3);
```

**Step F. Culture: the same text, a different number.** Add:

```csharp
Console.WriteLine("This PC's culture: " + CultureInfo.CurrentCulture.Name);
double d;
Console.WriteLine(double.TryParse("1.5", NumberStyles.Float, CultureInfo.InvariantCulture, out d) + " " + d);
Console.WriteLine(double.TryParse("1,5", NumberStyles.Float, new CultureInfo("de-DE"), out d) + " " + d);
Console.WriteLine(double.TryParse("1,5", NumberStyles.Float, CultureInfo.InvariantCulture, out d) + " " + d);
```

**Predict first.** For each of the ten inputs in Step D, write *true or false* and the value. Then run it. Which surprised you? (`" 42 "` and `"+42"` and `"-0"` usually do.)

**Check your Step D predictions** (only after running):

| Input | Result | Why |
| --- | --- | --- |
| `"42"` | `True, 42` | |
| `" 42 "` | `True, 42` | spaces at either **end** are allowed |
| `"+42"` | `True, 42` | a leading sign is allowed |
| `"-0"` | `True, 0` | minus zero is just zero for an `int` |
| `"4 2"` | `False, 0` | a space in the **middle** is not |
| `"42.0"` | `False, 0` | an `int` has no decimal point, even a harmless `.0` |
| `"2147483648"` | `False, 0` | one more than `int.MaxValue`: too big, so it fails instead of wrapping (unlike Lab 1) |
| `""` | `False, 0` | |
| `null` | `False, 0` | `TryParse` never throws, even on `null`. It prints as `[]` because joining `null` into a string adds nothing |
| `"0x10"` | `False, 0` | hex isn't read unless you pass `NumberStyles.HexNumber` (and then without the `0x`) |

Step F prints `True 1.5`, `True 1.5`, then `False 0`: invariant culture has no comma decimal.

**Break it.**

- Delete the line `result = 0;` in `TryParsePositive`. Read the compiler error (CS0177). The compiler *forces* the tray to be filled.
- Change `int.TryParse(text.Trim(), out int n)` to `int.Parse(text.Trim())`. Call it with `"x"`. Now the method crashes the caller instead of returning `false`.
- Write `ParsePositiveOrNull(string text)` that returns `int?` (a nullable int: a number *or* nothing; Lab 4 explains it. You return `null` for "nothing", and the number otherwise) using `TryParsePositive` inside it. This is a second legitimate way to say "maybe a number". Which do you find easier to use at the call site?
- Write `static (bool ok, int value) ParsePositiveTuple(string text)` returning a tuple. A third way.

**What you should now know.**

- The `out` parameter exists *because a method can only return one value* and a parse needs two answers.
- `TryXxx` is a **naming convention** all over .NET: `TryGetValue`, `TryParse`, `TryEnter`. When you see `Try`, expect `bool` plus `out`.
- When it fails, the `out` value is the type's default (`0`, `null`, `false`). **Never use it unless the bool said true.**
- Culture changes how numbers parse. On a German PC `"1,5"` is one-and-a-half; with `InvariantCulture` it isn't a valid number at all. **Always pass `CultureInfo.InvariantCulture` for data from files or Mastercam.**

**Explain back.** (1) Why can't `int.Parse` just return `-1` for bad input? (2) Why is `TryParse` better than `try/catch` for a number box? (3) What does the compiler force you to do with an `out` parameter, and why? (4) Where in the Master Control Center did you see `double.TryParse(..., out double d)`, and why was `InvariantCulture` in it?

---

## Lab 4. Null: the "nothing" that crashes programs

**Idea.** C# has two kinds of type. A **value type** variable (`int`, `double`, `bool`, `char`) holds the value itself, like a box with a number in it. A **reference type** variable (`string`, arrays, lists, any class) holds an *arrow* pointing at an object that lives elsewhere in memory. (Lab 7 shows why that difference matters.) An arrow can point at **nothing**: `null`. Using nothing as if it were something is the most common .NET crash: *NullReferenceException: Object reference not set to an instance of an object*.

**Compared to what you know.** Python's `None` and `AttributeError: 'NoneType' ...`. JavaScript's `null`/`undefined` and "cannot read properties of undefined". Same bug, different words.

**Build it in four short steps** (`Lab04.cs`). Predict, run, compare after each.

**Step A. Safe access to nothing.**

```csharp
using System;
using System.Collections.Generic;

namespace DotNetGym
{
    public static class Lab04
    {
        public static void Run()
        {
            string name = null;
            Console.WriteLine(name?.Length);                 // ?  (prints what? why is it blank?)
            Console.WriteLine(name?.Length ?? 0);            // ?
        }
    }
}
```

Two new operators:

- `name?.Length`: "if `name` is null, stop and give back `null`; otherwise give back `name.Length`". JavaScript has the same `?.`; in Python you'd write `len(name) if name is not None else None`.
- `x ?? 0`: "`x`, unless it's null, in which case `0`". Python: `x if x is not None else 0`. JavaScript has the same `??`.

`Console.WriteLine(null)` prints an empty line. That's the blank you'll see.

**Step B. Check functions, and a number that can be null.** Add:

```csharp
Console.WriteLine(string.IsNullOrEmpty(name));          // ?
Console.WriteLine(string.IsNullOrWhiteSpace("   "));    // ?

int? maybe = null;                                      // a value type that CAN be null
Console.WriteLine(maybe.HasValue);                      // ?
maybe = 5;
Console.WriteLine(maybe.Value + 1);                     // ?
```

**Step C. A missing dictionary key.** Add:

```csharp
var ages = new Dictionary<string, int> { { "Sam", 30 } };
Console.WriteLine(ages["Sam"]);                         // ?
// Console.WriteLine(ages["Alex"]);                     // un-comment: which exception?
if (ages.TryGetValue("Alex", out int age)) Console.WriteLine(age);
else Console.WriteLine("Alex isn't in the dictionary");
```

`new Dictionary<string, int> { { "Sam", 30 } }` makes a dictionary from `string` keys to `int` values and fills in one pair. Each inner `{ key, value }` is one entry. Python: `{"Sam": 30}`. `TryGetValue` is the Lab 3 Try pattern: `true` plus the value on the tray, or `false`.

**Step D. Crash on purpose.** Add at the very end, then read the message and the line number it reports:

```csharp
Console.WriteLine(name.Length);
```

The program stops with an *unhandled exception*. With Ctrl+F5 the console prints `Unhandled Exception: System.NullReferenceException: ...`, then a *stack trace*: the list of methods that were running, with `Lab04.cs:line NN` at the top. That line number is the one to read. With F5, Visual Studio stops on the exact line and highlights it. Either way the menu is gone; start the program again afterwards.

**Break it, then fix it three ways:** `if (name != null)`, `name?.Length`, and `(name ?? "").Length`. Which reads best?

**What you should now know.**

- `?.` means "if the thing on the left is null, the whole expression is null instead of crashing". The result type becomes nullable (`int?`), which is why it printed blank.
- `??` means "use the left side, or this default if it's null".
- Value types (`int`, `bool`, `double`) can't be null unless you write `int?`.
- Dictionary `[]` **throws** on a missing key (`KeyNotFoundException`); `TryGetValue` is the Try pattern again.

**Explain back.** (1) Where does a `NullReferenceException` message tell you the line? (2) Why does `name?.Length` print nothing instead of `0`? (3) For a Mastercam value that might be missing, which of `?.`, `??`, or an `if` would you choose, and why?

---

## Lab 5. Collections and generics

**Idea.** You'll store things in four main containers: an **array** (fixed size), a **`List<T>`** (grows), a **`Dictionary<K,V>`** (lookup by key) and a **`HashSet<T>`** (no duplicates). The `<T>` is a **type parameter** (this feature is called *generics*): it tells the container what it holds, so the compiler can refuse a string in a list of ints.

**Compared to what you know.** Python's `list`, `dict`, `set`; JavaScript's array, `Map`, `Set`. Same ideas. The difference: the type is fixed, so `List<int>` can never hold `"x"`.

**Build it in five short steps** (`Lab05.cs`). Predict, run, compare after each.

**Step A. An array and a list.**

```csharp
using System;
using System.Collections.Generic;

namespace DotNetGym
{
    public static class Lab05
    {
        public static void Run()
        {
            int[] arr = { 5, 3, 8 };
            Console.WriteLine(arr.Length);
            // arr.Add(1);             // un-comment: arrays can't grow

            var list = new List<int> { 5, 3, 8 };
            list.Add(1);
            list.Sort();
            Console.WriteLine(string.Join(", ", list));
            // list.Add("x");          // un-comment: read the error. That is generics protecting you.
        }
    }
}
```

`{ 5, 3, 8 }` after `new List<int>` fills the list as it's created. `string.Join(", ", list)` glues the items into one string with `", "` between them, like Python's `", ".join(...)`, except it converts numbers to text for you.

**Everyday operations, at a glance** (all on `List<T>`; arrays have the first two):

| You want | C# | Python |
| --- | --- | --- |
| how many | `list.Count` (array: `arr.Length`) | `len(xs)` |
| the first item | `list[0]` | `xs[0]` |
| add to the end | `list.Add(x)` | `xs.append(x)` |
| insert at a position | `list.Insert(0, x)` | `xs.insert(0, x)` |
| remove the first match | `list.Remove(x)` (returns `bool`) | `xs.remove(x)` |
| remove by position | `list.RemoveAt(0)` | `del xs[0]` |
| is it in there? | `list.Contains(x)` | `x in xs` |
| where is it? | `list.IndexOf(x)` (`-1` if absent) | `xs.index(x)` (raises if absent) |

There's no negative indexing: `list[-1]` throws `ArgumentOutOfRangeException`. The last item is `list[list.Count - 1]`.

**Step B. A dictionary (count the words).** Add:

```csharp
var counts = new Dictionary<string, int>();
foreach (string w in "the cat and the hat and the bat".Split(' '))
{
    if (counts.ContainsKey(w)) counts[w]++;
    else counts[w] = 1;
}
foreach (var kv in counts) Console.WriteLine(kv.Key + " = " + kv.Value);
```

*Reading* `counts["dog"]` for a missing key throws (Lab 4), but *writing* `counts["dog"] = 1` adds the key. That asymmetry is why the code checks `ContainsKey` before `counts[w]++` (which reads, adds 1 and writes back).

**Step C. A set.** Add:

```csharp
var seen = new HashSet<string>();
Console.WriteLine(seen.Add("a"));          // ?
Console.WriteLine(seen.Add("a"));          // ?
```

**Step D. Two names, one list?** Add:

```csharp
var a = new List<int> { 1, 2, 3 };
var b = a;
b.Add(4);
Console.WriteLine(a.Count);                // ?
var c = new List<int>(a);                  // a COPY
c.Add(5);
Console.WriteLine(a.Count);                // ?
```

**Step E. Changing a list while looping over it.** Add, un-comment, run, and read the exception:

```csharp
// foreach (int n in a) if (n == 2) a.Remove(n);
```

**Step F. Look inside: how a `List` grows.** If arrays can't grow, how does `List` do it? Add:

```csharp
var grow = new List<int>();
for (int i = 0; i < 10; i++)
{
    grow.Add(i);
    Console.WriteLine("Count=" + grow.Count + "  Capacity=" + grow.Capacity);
}
```

Predict before running. Then look at when `Capacity` jumps (0, 4, 8, 16). A `List<T>` is just **an array plus a counter**. When the array is full, `Add` makes a new array twice the size and copies everything across. That's why adding is fast on average, and why `new List<int>(1000)` (setting the starting capacity) helps when you know the size in advance. Python's `list` works the same way.

`Dictionary` and `HashSet` use a different trick, called *hashing*. Each key is turned into a number (`"Sam".GetHashCode()`), and that number picks a slot directly, so a lookup doesn't search through everything. That's why `ContainsKey` stays fast with a million keys, while `List.Contains` checks items one by one.

`for (int i = 0; i < 10; i++)` is the counting loop: start at 0, keep going while `i < 10`, add 1 each time (`i++`). Python: `for i in range(10):`.

**Predict, run.** Then **break it** with the three commented lines.

**What you should now know.**

- `var b = a;` doesn't copy the list; it gives it a **second name**. (Python's `b = a` does exactly the same.) A real copy is `new List<int>(a)`. Lab 7 explains why.
- Looping with `foreach` while adding or removing from the same collection throws `InvalidOperationException`. The fix is to loop over a copy (`a.ToList()`, which needs `using System.Linq;`), build a new list, or use `a.RemoveAll(n => n == 2)`.
- `Dictionary` has no guaranteed order. If order matters, don't rely on it (this is why the Master Control Center tutorial uses a `List<ProgramGroup>`).
- `HashSet.Add` returns `false` if the item was already there: a free "have I seen this?" test.

**Explain back.** (1) What is `T`? (2) Why does `b.Add(4)` change `a`? (3) When would you pick a `Dictionary` over a `List`?

---

## Lab 6. LINQ: queries over collections (and why they are lazy)

**Idea.** LINQ (*Language Integrated Query*) is a set of methods for asking questions about collections: filter, transform, sort, group. Each takes a **lambda** (a tiny anonymous function like `t => t.Dia > 0.2`).

**Compared to what you know.** JavaScript's `filter`/`map`/`reduce`, Python's list comprehensions and `sorted(key=...)`. LINQ: `Where` = filter, `Select` = map, `OrderBy` = sort, `GroupBy` = group.

**Build it in six short steps** (`Lab06.cs`; you need `using System.Linq;`). Predict, run, compare after each.

**Step A. Filter and transform.**

```csharp
using System;
using System.Collections.Generic;
using System.Linq;

namespace DotNetGym
{
    public static class Lab06
    {
        public static void Run()
        {
            var tools = new[]
            {
                new { Num = 1, Type = "Drill",   Dia = 0.250 },
                new { Num = 2, Type = "Endmill", Dia = 0.500 },
                new { Num = 3, Type = "Endmill", Dia = 0.125 },
                new { Num = 4, Type = "Tap",     Dia = 0.190 },
            };

            Console.WriteLine(string.Join(", ", tools.Where(t => t.Dia >= 0.25).Select(t => t.Type + "#" + t.Num)));
        }
    }
}
```

Reading the new pieces:

- `new { Num = 1, Type = "Drill", Dia = 0.250 }` is an **anonymous type**: an object with those three read-only properties, belonging to a class the compiler invents and never names. That's why `tools` has to be a `var`: you can't write the type's name. It's handy in a lab and rare in real code, where you'd write a `Tool` class (Lab 7).
- `t => t.Dia >= 0.25` reads "given a tool `t`, is its diameter at least 0.25?". `Where` calls it once per tool and keeps the ones where it says `true`.
- Chains read left to right: start with `tools`, keep the big ones, turn each into a string, and join the strings.

Expected: `Drill#1, Endmill#2`.

**Step B. Sort, test, total.** Add to `Run()`:

```csharp
Console.WriteLine(string.Join(", ", tools.OrderBy(t => t.Dia).Select(t => t.Num)));
Console.WriteLine(tools.Any(t => t.Type == "Tap"));
Console.WriteLine(tools.Sum(t => t.Dia));
```

**Step C. Group.** Add:

```csharp
foreach (var g in tools.GroupBy(t => t.Type))
    Console.WriteLine(g.Key + ": " + g.Count() + " tool(s)");
```

Each `g` is one group: `g.Key` is the shared value (`"Endmill"`), and `g` itself is a sequence of that group's tools. `Count()` has parentheses because it's a LINQ *method* that counts by walking the sequence. `List.Count` (Lab 5) is a *property* the list already knows.

**Step D. First, and first-or-nothing.** Add:

```csharp
Console.WriteLine(tools.First(t => t.Type == "Drill").Num);
Console.WriteLine(tools.FirstOrDefault(t => t.Type == "Reamer") == null);   // ?
// tools.First(t => t.Type == "Reamer");     // un-comment: which exception?
```

**Step E. The important experiment: when does a query run?** Add:

```csharp
var numbers = new List<int> { 1, 2, 3 };
var evens = numbers.Where(n =>
{
    Console.WriteLine("  checking " + n);
    return n % 2 == 0;
});
Console.WriteLine("query defined");        // has anything printed yet?
numbers.Add(4);
Console.WriteLine("first loop:");
foreach (int e in evens) Console.WriteLine("got " + e);
Console.WriteLine("second loop:");
foreach (int e in evens) Console.WriteLine("got " + e);    // what does the second loop do?
```

The lambda here has a body in braces: several statements and an explicit `return`, like a JavaScript arrow function with `{ }`. We use it to make the filter *announce* each time it runs.

**Step F. Freeze it.** Add:

```csharp
var frozen = numbers.Where(n => n % 2 == 0).ToList();       // runs NOW, once
numbers.Add(6);
Console.WriteLine(frozen.Count);                           // ?
```

**Predict the output of the "important experiment" line by line**, then run it. Most people guess wrong, and the gap is the lesson.

**Check it** (only after running). The output of Step E is:

```text
query defined
first loop:
  checking 1
  checking 2
got 2
  checking 3
  checking 4
got 4
second loop:
  checking 1
  ... (the same six lines as the first loop)
```

Three surprises. (1) Nothing is checked when the query is defined. (2) The `4`, added *after* the query was written, is included. (3) "checking" and "got" **take turns**. The filter doesn't build a list of results first: it hands over one match, waits for the loop to ask for the next, then carries on. Step F prints `2` (the `2` and the `4`), because `ToList()` copied the results at that moment.

**Step G. Look inside: write your own `Where`.** There is no magic in LINQ. Add this method beside `Run()`:

```csharp
static IEnumerable<T> MyWhere<T>(this IEnumerable<T> source, Func<T, bool> keep)
{
    foreach (T item in source)
    {
        Console.WriteLine("  MyWhere looks at " + item);
        if (keep(item)) yield return item;
    }
}
```

and at the end of `Run()`:

```csharp
var mine = numbers.MyWhere(n => n % 2 == 0);
Console.WriteLine("mine defined");
foreach (int e in mine) Console.WriteLine("got " + e);
```

It behaves exactly like Step E. Every piece of that signature is something real LINQ uses:

- `IEnumerable<T>` means "something you can `foreach` over". Arrays, lists, sets and query results all are. It's Python's *iterable*.
- `Func<T, bool>` is the type of "a function that takes a `T` and returns a `bool`". It's the type of the lambda you pass in. (`Action`, from the Setup menu, is the same idea for functions that return nothing.)
- `<T>` after the name makes the method **generic**: it works for any item type, and `T` is filled in from what you call it on (`int` here).
- `this` before the first parameter makes it an **extension method**. You may call it as `numbers.MyWhere(...)` instead of `MyWhere(numbers, ...)`. The real `Where` is an extension method in a static class called `Enumerable`. `using System.Linq;` is what brings those methods into view, and that's why `.Where` vanishes when you delete that line. (Extension methods must live in a top-level `static class`, which `Lab06` is.)
- `yield return` is what makes the method **lazy**. The compiler rewrites the method into an object that runs only up to the next `yield return` each time the `foreach` asks for an item, then pauses. That's exactly the take-turns behaviour you saw. Python generators (`yield`) work the same way.

**What you should now know.**

- **A LINQ query doesn't run when you write it.** It describes *how* to compute; it runs each time something **enumerates** it (`foreach`, `ToList()`, `Count()`, `First()`). This is called **deferred execution**. It's why `numbers.Add(4)` was visible to the query, and why the loop ran the filter twice.
- `ToList()` runs the query **once** and keeps the results. Use it when you want a snapshot, or when the query is expensive and you'll use it several times.
- `First` throws when nothing matches; `FirstOrDefault` returns `null` (or `0`/`false` for value types). `Single` throws unless there is *exactly one*.
- LINQ methods are ordinary extension methods built on `IEnumerable<T>` and `yield return`. You could have written all of them yourself.

**Explain back.** (1) In one sentence, why did "checking" print *after* "query defined"? (2) Why did `frozen.Count` stay the same after `Add(6)`? (3) What's the difference between `First` and `FirstOrDefault`, and which Try-pattern idea from Lab 3 is it close to?

---

## Lab 7. Objects: classes, and the difference between a value and a reference

**Idea.** A **class** bundles data (properties) and behaviour (methods). The most important fact about classes: **a variable of class type holds a *reference* (an address), not the object itself.** Think of a sticky note with a locker number: copying the note gives you a second note for the *same locker*. Types like `int`, `bool`, `double`, and **structs** are different: the variable *is* the data, so copying makes a genuinely separate copy.

**Compared to what you know.** In Python and JavaScript, *all* objects (lists, dicts, class instances) behave like C# classes: assignment shares them. Numbers and strings behave like values. C# makes the distinction explicit in the type: `class` is shared by reference, `struct` is copied.

**Build it in six short steps** (`Lab07.cs`). Run after each one, and predict first.

**Step A. A class, and how it prints.**

```csharp
using System;

namespace DotNetGym
{
    class Tool
    {
        public int Number { get; set; }
        public string Name { get; set; }
        public Tool(int number, string name) { Number = number; Name = name; }     // constructor
        public override string ToString() => "T" + Number + " " + Name;
    }

    public static class Lab07
    {
        public static void Run()
        {
            var t1 = new Tool(1, "Drill");
            Console.WriteLine(t1);                 // T1 Drill
        }
    }
}
```

The new pieces of `class Tool`:

- `public int Number { get; set; }` is a **property**: a value stored on each `Tool` that outsiders may read (`get`) and change (`set`). It looks like a field from outside; Step F shows why it's more than that.
- `public Tool(int number, string name) { ... }` is the **constructor**: the method that runs when you write `new Tool(1, "Drill")`. It has the class's name and no return type. Python's `__init__`, JavaScript's `constructor`.
- `new Tool(...)` creates an **object** (an *instance*): one actual tool in memory, built from the class blueprint. Unlike the `static` labs, every object has its own `Number` and `Name`. That's what non-static means.
- `override string ToString()` replaces the text that every object prints as. Every class inherits a default `ToString()` from `object`, the root of all types, and `override` says "use mine instead". Python's `__str__`.

Try deleting the `ToString` line and see what prints instead. It's the default: the class's full name, `DotNetGym.Tool`.

**Step B. Two names, one object?** Add to `Run()`:

```csharp
var t2 = t1;                         // copy the sticky note, not the locker
t2.Name = "Reamer";
Console.WriteLine(t1);               // ?
```

**Step C. A struct is different.** Add this beside `class Tool` (above `Lab07`):

```csharp
struct Point { public int X, Y; }
```

and in `Run()`:

```csharp
var p1 = new Point { X = 1, Y = 1 };
var p2 = p1;                         // a copy of the data
p2.X = 99;
Console.WriteLine(p1.X);             // ?
```

**Step D. Equality.** Add:

```csharp
Console.WriteLine(t1 == t2);                          // ?
Console.WriteLine(t1 == new Tool(1, "Reamer"));       // ?  same data, different object
Console.WriteLine("abc" == "ab" + "c");               // ?  strings are a special case
```

**Step E. Rename versus Replace.** Add these two methods *beside* `Run()`:

```csharp
static void Rename(Tool t)  { t.Name = "Renamed"; }
static void Replace(Tool t) { t = new Tool(9, "Replaced"); }
```

and in `Run()`:

```csharp
Rename(t1);   Console.WriteLine(t1);       // ?
Replace(t1);  Console.WriteLine(t1);       // ?  why didn't Replace work?
```

Then make `Replace` work by giving it the caller's actual variable, as in Lab 2: change it to `static void Replace(ref Tool t)` and call `Replace(ref t1);`. Now `t1` itself gets the new note.

**Step F. A property that guards itself.** Add *inside* `class Tool`:

```csharp
private double _dia;
public double Dia
{
    get { return _dia; }
    set
    {
        if (value <= 0) throw new ArgumentOutOfRangeException("value", "Diameter must be positive.");
        _dia = value;
    }
}
```

and in `Run()`:

```csharp
try { t1.Dia = -5; }
catch (ArgumentOutOfRangeException ex) { Console.WriteLine(ex.Message); }
```

How it works: `_dia` is a private **field**, the actual storage, hidden from outside. `Dia` is the public door to it. Reading `t1.Dia` runs `get`. Writing `t1.Dia = -5` runs `set`, with the new value arriving in the keyword `value`. `throw new ...` creates an exception and throws it (Lab 9). The short `{ get; set; }` form from Step A is the same thing, with the compiler writing the hidden field for you.

**Predict.** Especially `Rename` versus `Replace`: both receive the "sticky note". One uses it to *change the locker's contents*; the other writes a *new locker number on its own copy of the note*.

**Break it.** Change `struct Point` to `class Point` and rerun. What does `p1.X` print now? Remove the `Tool` constructor and see what the compiler says about `new Tool(1, "Drill")`.

**What you should now know.**

- `==` on classes compares **references** (same locker?), not contents. To compare contents you write your own `Equals` or compare fields.
- `string` is a class, but it **overrides `==`** to compare the characters, which is why `"abc" == "ab" + "c"` is `true`. Python's `==` always compares contents, and `is` asks "same object?". C# class `==` behaves like Python's `is` unless the class says otherwise.
- This is the root of many "I changed one and the other changed too" bugs, including `var b = a` in Lab 5.
- A **property** looks like a field but can run code when read or written. The setter above rejects bad values *at the source*, which is why properties beat public fields for anything with rules.
- `ToString()` is called automatically by `Console.WriteLine` and string concatenation; override it to make debugging output readable.

**Explain back.** (1) Draw the sticky-note picture for `t1`/`t2`. (2) Why does `Replace` not change `t1`? (3) Why is `==` between two `Tool`s with identical data `false`?

---

## Lab 8. Interfaces: parts you can swap

**Idea.** An **interface** is a contract: "anything that calls itself an `IGreeter` has a `Greet(string)` method". Code that needs a greeter asks only for the *contract*, not for a particular class. That lets you swap the real thing for a different one: a fake for testing, a new data source, a different database.

**Compared to what you know.** Python and JavaScript use *duck typing*: "if it has a `greet` method, it works". C# makes the contract explicit and checks it at compile time.

**Build it in three short steps** (`Lab08.cs`). Predict, run, compare after each.

**Step A. One contract, two behaviours.**

```csharp
using System;

namespace DotNetGym
{
    interface IGreeter { string Greet(string name); }

    class FormalGreeter : IGreeter { public string Greet(string name) => "Good day, " + name + "."; }
    class CasualGreeter : IGreeter { public string Greet(string name) => "yo " + name; }

    public static class Lab08
    {
        public static void Run()
        {
            IGreeter g = new FormalGreeter();
            Console.WriteLine(g.Greet("Sam"));
            g = new CasualGreeter();
            Console.WriteLine(g.Greet("Sam"));        // same variable, different behaviour
        }
    }
}
```

Reading it: `interface IGreeter { string Greet(string name); }` lists what a greeter must have, with no body; interface names start with `I` by convention. `class FormalGreeter : IGreeter` means "`FormalGreeter` **implements** `IGreeter`": it promises to have every member the interface lists, and the compiler holds it to that. `IGreeter g` is a variable that can hold *any* object that keeps the promise.

**Step B. A class that only knows the contract.** Add these beside `CasualGreeter`:

```csharp
class FakeGreeter : IGreeter { public string Greet(string name) => "FAKE"; }

class Receptionist
{
    readonly IGreeter _greeter;                         // knows only the contract
    public Receptionist(IGreeter greeter) { _greeter = greeter; }   // 'handed in' from outside
    public void Welcome(string who) { Console.WriteLine(_greeter.Greet(who)); }
}
```

and in `Run()`:

```csharp
new Receptionist(new FormalGreeter()).Welcome("Sam");
new Receptionist(new CasualGreeter()).Welcome("Sam");
new Receptionist(new FakeGreeter()).Welcome("Sam");
```

`readonly` means the field can be set only in the constructor, never changed afterwards. The `_` at the start of `_greeter` is a naming habit for private fields, nothing more.

**Step C. What is really behind the variable?** First give `CasualGreeter` one extra method that is *not* in the interface. Replace the one-line `CasualGreeter` with:

```csharp
class CasualGreeter : IGreeter
{
    public string Greet(string name) => "yo " + name;
    public string Shout() => "YO!";                   // not part of IGreeter
}
```

Then add to `Run()`:

```csharp
IGreeter who = new CasualGreeter();
Console.WriteLine(who is CasualGreeter);          // ?
Console.WriteLine(who is FormalGreeter);          // ?
// Console.WriteLine(who.Shout());                // un-comment: the object HAS Shout. Why can't you call it?
if (who is CasualGreeter casual) Console.WriteLine(casual.Shout());   // check, then use
```

`who is CasualGreeter` asks the **object** what it really is, while it runs. But the compiler only lets you use what the **variable's type** (`IGreeter`) promises. The last line does both at once: "if `who` really is a `CasualGreeter`, give me a variable called `casual` of that type", and through `casual`, `Shout` is allowed.

**Exercise (the vending machine).** Write `interface IPayment { bool Pay(decimal amount); }` with `CoinPayment` (accepts if the amount is under 2.00) and `CardPayment` (always accepts), and a `VendingMachine` class that takes an `IPayment` in its constructor and has `Buy(string item, decimal price)`. Test both payments. Then add a `BrokenPayment` that always returns `false` and check that the machine handles it.

**Break it.** Remove the `Greet` method from `CasualGreeter` and read the error (CS0535). Make the `Receptionist` constructor take `FormalGreeter` instead of `IGreeter`, and see what you lose.

**What you should now know.**

- Handing collaborators *in* (through the constructor) instead of creating them inside is called **dependency injection**. It's a fancy name for "don't hard-wire the part you may want to swap".
- The `FakeGreeter` is the seed of **testing**: in Lab 14 you'll test code by giving it fake collaborators.
- This is exactly what `IPartSource` does in the Master Control Center: one interface, an XML implementation now, an API implementation later.
- A variable of interface type only exposes the interface's members, no matter what object is behind it.

**Explain back.** (1) What does `Receptionist` *not* know about its greeter? (2) Why is that useful? (3) What would you swap in for a database during a test?

---

## Lab 9. Exceptions: what they are, how to read one, how to handle one

**Idea.** When something goes wrong, code can **throw** an exception. It travels **up the call stack**, from the method that threw to the one that called it, and so on, until some `catch` handles it. If nothing does, the program crashes. (Inside Mastercam, *Mastercam* crashes. That is why every entry point in your add-in gets a try/catch.)

**Compared to what you know.** Python's `try/except/finally` and tracebacks; JavaScript's `try/catch/finally` and `Error`. Same ideas.

**Build it in five short steps** (`Lab09.cs`). Predict, run, compare after each.

**Step A. Read a stack trace.** Start at the top: that's where it was thrown.

```csharp
using System;

namespace DotNetGym
{
    public static class Lab09
    {
        public static void Run()
        {
            try { A(); }
            catch (Exception ex) { Console.WriteLine(ex.ToString()); }
        }

        static void A() { B(); }
        static void B() { C(); }
        static void C() { throw new InvalidOperationException("boom from C"); }
    }
}
```

`throw new InvalidOperationException("boom from C")` creates an exception **object** (it's just a class, with a message) and throws it. `catch (Exception ex)` catches *any* exception, because every exception type is a kind of `Exception`.

You'll see something like:

```text
System.InvalidOperationException: boom from C
   at DotNetGym.Lab09.C() in C:\...\Lab09.cs:line 15
   at DotNetGym.Lab09.B() in C:\...\Lab09.cs:line 14
   at DotNetGym.Lab09.A() in C:\...\Lab09.cs:line 13
   at DotNetGym.Lab09.Run() in C:\...\Lab09.cs:line 9
```

Line 1 is **what** went wrong: the type and the message. Each `at` line is **where**, starting at the method that threw and going outward through whoever called it. That list is the *call stack* at the moment of the throw. Python prints the same thing in the opposite order (the last line of a Python traceback is the innermost). `ex.Message` is line 1's text only; `ex.StackTrace` is the `at` lines only; `ex.ToString()` is both.

**Step B. `throw ex;` versus `throw;`.** Compare the two stack traces. Add to `Run()`:

```csharp
try { try { A(); } catch (Exception ex) { throw ex; } }
catch (Exception ex2) { Console.WriteLine("--- throw ex ---\n" + ex2.StackTrace); }
try { try { A(); } catch { throw; } }
catch (Exception ex3) { Console.WriteLine("--- throw ---\n" + ex3.StackTrace); }
```

A `try` inside a `try`: the inner `catch` catches the exception and throws it again, and the outer `catch` prints what's left of the trace. `catch { throw; }` with no brackets catches anything and re-throws *the same* exception. `\n` inside a string is a line break.

**Step C. `finally` always runs.** Add:

```csharp
try { Console.WriteLine("try"); throw new Exception("x"); }
catch (Exception) { Console.WriteLine("catch"); }
finally { Console.WriteLine("finally"); }
Console.WriteLine(WhatReturns());                     // what prints, and in which order?
```

and this method beside `Run()`:

```csharp
static int WhatReturns() { try { return 1; } finally { Console.WriteLine("cleanup"); } }
```

Expected: `try`, `catch`, `finally`, `cleanup`, `1`. `return 1` decides the answer, but before the method actually leaves, `finally` runs. Then `WriteLine` gets the `1`.

**Step D. Your own exception type, and a filter.** Add this class inside the namespace:

```csharp
class ToolNotFoundException : Exception
{
    public int Number { get; }
    public ToolNotFoundException(int number) : base("Tool " + number + " not found") { Number = number; }
}
```

and in `Run()`:

```csharp
try { throw new ToolNotFoundException(205); }
catch (ToolNotFoundException ex) when (ex.Number > 200) { Console.WriteLine("big tool: " + ex.Message); }
catch (ToolNotFoundException ex) { Console.WriteLine("small tool: " + ex.Message); }
```

New syntax, piece by piece:

- `class ToolNotFoundException : Exception` is **inheritance**: "a `ToolNotFoundException` is an `Exception`, plus whatever I add". It gets `Message`, `StackTrace` and everything else for free. (In Lab 8, `:` followed by an interface meant "implements"; followed by a class it means "inherits from".) The name should end in `Exception`.
- `public int Number { get; }` is a property with no `set`: it can be given a value only in the constructor. That makes it read-only for everyone else.
- `: base("Tool " + number + " not found")` passes the message up to `Exception`'s own constructor, which stores it in `Message`. Python: `super().__init__(msg)`.
- `catch (...) when (ex.Number > 200)` is an **exception filter**: this `catch` takes the exception only if the condition is true. Otherwise the next `catch` gets a chance. Catches are tried top to bottom.

Change `205` to `5` and run again to see the other branch.

**Step E. Which exception does each common mistake throw?** Add this helper beside `Run()`:

```csharp
static void Try(Func<object> action)
{
    try { action(); }
    catch (Exception ex) { Console.WriteLine(ex.GetType().Name + ": " + ex.Message); }
}
```

and in `Run()`:

```csharp
Try(() => int.Parse("abc"));
Try(() => { string s = null; return s.Length; });
Try(() => (new int[3])[5]);
Try(() => 10 / int.Parse("0"));
Try(() => System.IO.File.ReadAllText("C:/nope/nothing.txt"));
```

(`Try(...)` takes a **`Func<object>`**: "a method that takes nothing and returns something". The `() => ...` after it is a lambda. Lab 15 explains this fully.)

**Predict, run.** In Step B, what's different between the two stack traces? (Look for the line where `A` appears.)

**Break it.** Remove the `try` around Step A and run. The program dies. Read the unhandled-exception message in the console. Then, in Visual Studio, press F5 (with the debugger) and watch where it stops.

**What you should now know.**

- Read a stack trace **top to bottom**: first line is the exception type and message, next lines are "where" from the innermost call outward. Line numbers appear only when the `.pdb` file is beside the DLL.
- **`throw;` keeps the original stack trace. `throw ex;` resets it**, hiding where the error really began. Always use bare `throw;` to re-throw.
- `finally` runs whether or not an exception happened, and even when you `return` inside `try`. It's for cleanup.
- Catch **specific** exceptions where you can recover; catch plain `Exception` only at the outermost boundary (to log and show a message).
- Don't use exceptions for ordinary flow (Lab 3).

**Explain back.** (1) What does "the exception bubbles up" mean? (2) Why `throw;` and not `throw ex;`? (3) In what order did `cleanup` and the returned `1` appear, and what does that tell you about `finally`?

---

## Lab 10. Resources and `using`: things that must be released

**Idea.** Some objects hold something *outside* your program's memory: an open file, a database connection, a window handle. .NET's garbage collector frees memory *eventually*, but it doesn't promise to release those external things *promptly*. Types that hold them implement **`IDisposable`**, which has one method, `Dispose()`. The `using` statement calls `Dispose()` for you at the end of its block, **even if an exception is thrown**.

**Compared to what you know.** Python's `with open(...) as f:`. JavaScript has no direct equivalent (newer versions have `using`). Same purpose.

**Build it in three short steps** (`Lab10.cs`). Predict, run, compare after each.

**Step A. Forget to release the file.**

```csharp
using System;
using System.IO;

namespace DotNetGym
{
    public static class Lab10
    {
        public static void Run()
        {
            string path = Path.Combine(Path.GetTempPath(), "gym.txt");
            File.WriteAllText(path, "hello");
            var reader = new StreamReader(path);
            Console.WriteLine(reader.ReadLine());
            try { File.Delete(path); Console.WriteLine("deleted"); }
            catch (IOException ex) { Console.WriteLine("Cannot delete: " + ex.Message); }
            reader.Dispose();
            File.Delete(path);
            Console.WriteLine("deleted after Dispose");
        }
    }
}
```

What each line does: `Path.GetTempPath()` is your Windows temp folder, and `Path.Combine` joins it to a file name with the right `\`. `File.WriteAllText` creates the file, writes and **closes** it in one call. `new StreamReader(path)` **opens** the file and keeps it open, so you can read it bit by bit. Windows records that this program has the file open.

Does the first `File.Delete` succeed? Predict before you run. (It doesn't: `Cannot delete: The process cannot access the file ... because it is being used by another process`. The "other process" is *you*: your own reader still has it open. After `Dispose()` closes it, the delete works.)

**Step B. The same with `using`.** Add:

```csharp
File.WriteAllText(path, "hello");
using (var r2 = new StreamReader(path)) { Console.WriteLine(r2.ReadLine()); }
File.Delete(path);
Console.WriteLine("deleted after using");
```

**Step C. `using` closes things in reverse order, even when something breaks.** Add this class inside the namespace:

```csharp
class Noisy : IDisposable
{
    readonly string _name;
    public Noisy(string name) { _name = name; Console.WriteLine("open  " + name); }
    public void Dispose() { Console.WriteLine("close " + _name); }
}
```

`Noisy` implements `IDisposable` (Lab 8), so it promises a `Dispose()` method, and that's all `using` needs. Instead of releasing a real file it just prints, so you can *see* when `using` calls it.

and in `Run()`:

```csharp
try
{
    using (var a = new Noisy("A"))
    using (var b = new Noisy("B"))
    {
        Console.WriteLine("working");
        throw new Exception("something broke");
    }
}
catch (Exception ex) { Console.WriteLine("caught: " + ex.Message); }
```

Two `using` lines stacked with one block are the same as one `using` nested inside the other.

**Predict.** In Step C, in what order do `open A`, `open B`, `working`, `close A`, `close B` and `caught` appear? (Answer: `open A`, `open B`, `working`, `close B`, `close A`, `caught`. Last opened is first closed, and both are closed *before* the `catch` runs.)

**Step D. Look inside: `using` written out by hand.** The compiler turns every `using` block into a `try`/`finally`. Write that version yourself and check that it behaves the same:

```csharp
var m = new Noisy("Manual");
try
{
    Console.WriteLine("working");
}
finally
{
    if (m != null) m.Dispose();      // runs on success, on exception, on return
}
```

That's all `using` is. Now that you've seen it, the rule "if it has `Dispose`, wrap it in `using`" is just "always put the cleanup in a `finally`".

**Break it.** Make `Noisy.Dispose` throw an exception and see whether `close A` still prints. Remove the `using` from Step B (keep the `new StreamReader` line on its own) and watch `File.Delete` fail exactly as it did in Step A.

**What you should now know.**

- Anything that opens a file, a connection (SQLite!), a socket or a lock is `IDisposable`. **If it has `Dispose`, wrap it in `using`.**
- Windows won't let you delete or overwrite a file that something still holds open. The error is an `IOException`, and in the Master Control Center it shows up as "database file in use" or a lock that never releases. Now you know why.
- `using` is `try { ... } finally { x.Dispose(); }` written compactly.
- Visual Studio's code analysis warns (CA2000) when you create a disposable and never dispose it. Take those warnings seriously.

**Explain back.** (1) What's the difference between memory the GC frees and a resource you must dispose? (2) Why did the first `Delete` fail? (3) Rewrite `using (var x = new Noisy("X")) { ... }` as a `try/finally` from memory.

---

## Lab 11. Text, files, encoding and culture

**Idea.** A string is a sequence of characters. A *file* is a sequence of bytes. An **encoding** is the rule that converts between them (UTF-8, UTF-16, ...). Read a file with the wrong rule and you get garbage (*mojibake*). **Culture** is a separate set of rules: how *this PC* writes numbers and dates (`1,5` or `1.5`). Both cause bugs that "work on my machine".

**Why you care.** Mastercam writes its XML reports in **UTF-16**. Your G-code files must be byte-exact. Your numbers come from files that don't know what country the PC is in.

**Build it in five short steps** (`Lab11.cs`). Predict, run, compare after each.

**Step A. The same text as bytes, under different rules.**

```csharp
using System;
using System.Globalization;
using System.IO;
using System.Text;

namespace DotNetGym
{
    public static class Lab11
    {
        public static void Run()
        {
            Console.OutputEncoding = Encoding.UTF8;            // let the console window show the special characters
            string text = "\u00D8 0.500 \u00B1 .005";          // a diameter symbol and a plus-minus sign

            var encodings = new Encoding[]
            {
                new UTF8Encoding(false), Encoding.Unicode, Encoding.ASCII, Encoding.GetEncoding(1252)
            };
            foreach (Encoding enc in encodings)
            {
                byte[] bytes = enc.GetBytes(text);
                Console.WriteLine(enc.EncodingName + ": " + bytes.Length + " bytes: " + BitConverter.ToString(bytes));
            }
        }
    }
}
```

The new pieces:

- `Ø` inside a string is a character written by its Unicode number (hexadecimal `D8`, which is `Ø`). It saves you typing special characters into the source file. Python and JavaScript use the same escape.
- `Console.OutputEncoding = Encoding.UTF8;` matters because the console window *also* turns your strings into bytes, and by default it uses an old encoding with no `Ø`. Without this line the console shows `?`, and you'd wrongly blame your file code. Delete the line later and see.
- `enc.GetBytes(text)` is the encoding at work: characters in, bytes out. `BitConverter.ToString(bytes)` shows the bytes as hex pairs (`C3-98-20-...`), one pair per byte.
- `new UTF8Encoding(false)` is UTF-8 **without** a BOM (see Step C). `Encoding.UTF8` is UTF-8 *with* one, which is a classic surprise. `Encoding.Unicode` is .NET's name for UTF-16. `1252` is the old Western-Windows code page.

**Check it.** The text has 14 characters. UTF-8 takes **16 bytes**: `Ø` becomes `C3-98` and `±` becomes `C2-B1`, while plain English letters stay one byte each. UTF-16 takes **28**: two bytes for every character. ASCII takes **14**, but `Ø` and `±` both became `3F`, which is `?`. ASCII has no such characters, so they're *lost*. 1252 takes **14**, and gets them right as `D8` and `B1`.

**Step B. Write with one rule, read with another.** Add:

```csharp
string path = Path.Combine(Path.GetTempPath(), "gym_enc.txt");
File.WriteAllText(path, text, new UTF8Encoding(false));
Console.WriteLine(File.ReadAllText(path, Encoding.UTF8));                   // ?
Console.WriteLine(File.ReadAllText(path, Encoding.ASCII));                  // ?
Console.WriteLine(File.ReadAllText(path, Encoding.GetEncoding(1252)));      // ?
```

(After running: UTF-8 reads back perfectly. ASCII shows `??` for each symbol: each 2-byte symbol is two bytes it doesn't know. 1252 shows `Ã˜` and `Â±`: each byte read as its own character. When you see `Ã` followed by junk in real life, it's almost always UTF-8 read as 1252.)

**Step C. The BOM: a few bytes that announce the encoding.** Add:

```csharp
File.WriteAllText(path, text, Encoding.Unicode);
byte[] raw = File.ReadAllBytes(path);
Console.WriteLine(BitConverter.ToString(raw, 0, 6));            // FF-FE = UTF-16 BOM
Console.WriteLine(File.ReadAllText(path));                       // how did it know?
```

`BitConverter.ToString(raw, 0, 6)` shows the first 6 bytes: `FF-FE-D8-00-20-00`. `FF-FE` is the BOM (*byte order mark*), a fixed signature at the very start of the file that says "UTF-16, low byte first". `D8-00` is `Ø` and `20-00` is the space. `ReadAllText` with no encoding looks for a BOM and uses what it finds, falling back to UTF-8 when there isn't one.

**Step D. Culture: same number, different text.** Add:

```csharp
double x = 1234.5;
Console.WriteLine(x.ToString(CultureInfo.InvariantCulture));
Console.WriteLine(x.ToString(new CultureInfo("de-DE")));
Console.WriteLine(x.ToString("N2", new CultureInfo("fr-FR")));
DateTime d = new DateTime(2026, 12, 12, 9, 5, 0);
Console.WriteLine(d.ToString("yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture));
Console.WriteLine(d.ToString("yyyy-mm-dd", CultureInfo.InvariantCulture));   // what's wrong here?
```

Expected: `1234.5`, `1234,5`, `1 234,50` (French groups thousands with a space), `2026-12-12 09:05`, then `2026-05-12`. That `05` is the **minutes**, not the month.

**Step E. Paths.** Add:

```csharp
string p = Path.Combine("C:\\parts", "1234567.nc");
Console.WriteLine(p);
Console.WriteLine(Path.GetFileName(p) + " | " + Path.GetFileNameWithoutExtension(p) + " | " + Path.GetExtension(p));
Console.WriteLine(Path.GetInvalidFileNameChars().Length);
```

`"C:\\parts"`: inside a normal string, `\` starts an escape (`\n`, `\u00D8`), so a real backslash is written `\\`. The alternative is a *verbatim* string, `@"C:\parts"`, where `\` means just `\`. That's handy for Windows paths. `GetInvalidFileNameChars()` lists the characters Windows forbids in a file name (`<>:"/\|?*` and the control characters). Check a part name against it before using it as a file name.

**Predict.** What do the ASCII bytes of `\u00D8` become? What does the Windows-1252 reader show for the UTF-8 bytes? Which format string prints *minutes* where you meant *month*?

**What you should now know.**

- Text is not bytes. **Always say which encoding you mean** (`File.WriteAllText(path, text, new UTF8Encoding(false))`; the `false` means no BOM).
- `File.ReadAllText(path)` *detects* UTF-8 and UTF-16 by the BOM; it can't detect an encoding that has no BOM, which is how files silently turn into `?` and `Ã¸`.
- **`ToString()` and `Parse()` use the PC's culture unless you pass one.** Use `CultureInfo.InvariantCulture` for files, JSON, SQL and Mastercam data. Use the current culture only for text a human reads on screen.
- Format strings are case-sensitive: `MM` is month, `mm` is minutes, `HH` is 24-hour, `hh` is 12-hour.
- Build paths with `Path.Combine`, never string `+` (it fixes the separators for you).

**Explain back.** (1) What is a BOM for? (2) Why did a different encoding turn the `\u00D8` into something else? (3) When is `InvariantCulture` the right choice?

---

## Lab 12. Libraries, assemblies, NuGet, and what "binding" means

**Idea.** A *library* is a `.dll` file, called an **assembly**, that holds compiled code. Your project **references** it: at compile time the compiler checks your names against it; at run time .NET **finds and loads** it. **NuGet** is the package manager that downloads libraries (and the libraries they need) into your project.

The word **binding** is used for three different things. Keep them apart:

| Term | Meaning | Lab |
| --- | --- | --- |
| **Assembly binding** | At run time, .NET works out *which DLL file* satisfies "I need Newtonsoft.Json version 13" and loads it | 12 (this one) |
| **Binding redirect** | A config line saying "if anyone asks for version 12, give them version 13 instead" | 12 |
| **Data binding** | Connecting a UI control's property (like a TextBox's text) to a property of your data so they stay in sync | 16 |

**Step 1. Look before you build.** Build the project, then open the output folder (`bin\Debug`). You'll see `DotNetGym.exe`, `DotNetGym.pdb` (debug symbols: the thing that gives stack traces their line numbers) and maybe a `.config` file. Your program *is* an assembly.

**Step 2. Add a library.** *Tools, NuGet Package Manager, Manage NuGet Packages for Solution*. Search `Newtonsoft.Json` and install it into `DotNetGym`. Then look at three things: the new entry under **References** (right-click it, Properties: note **Copy Local = True**), a new file in `bin\Debug` (`Newtonsoft.Json.dll`), and the `packages.config` or PackageReference entry in the project that records the version.

**Step 3. Use it and interrogate it, in five small steps** (`Lab12.cs`). Run after each one.

**3A. Turn an object into JSON.**

```csharp
using System;
using Newtonsoft.Json;

namespace DotNetGym
{
    public static class Lab12
    {
        public static void Run()
        {
            var tool = new { name = "T1", dia = 0.25, flutes = new[] { 2, 3 } };
            Console.WriteLine(JsonConvert.SerializeObject(tool, Formatting.Indented));
        }
    }
}
```

Expected: a small JSON document. A red squiggle under `Newtonsoft` means Step 2 (the NuGet install) isn't done.

*Serializing* means turning an object into text (or bytes) that can be saved or sent; *deserializing* is the reverse. `JsonConvert.SerializeObject` does it by looking at the object's properties while the program runs, and writing each one's name and value. (Lab 18 shows how a library can do that.) Python: `json.dumps`. JavaScript: `JSON.stringify`.

**3B. Read it back.** Add `using System.Collections.Generic;` and, at the bottom of `Run()`:

```csharp
string json = JsonConvert.SerializeObject(tool);
var back = JsonConvert.DeserializeObject<Dictionary<string, object>>(json);
Console.WriteLine(back["name"] + " / " + back["dia"].GetType().Name);    // what type did dia come back as?
Console.WriteLine(back["flutes"].GetType().Name);                         // and the array?
```

`DeserializeObject<Dictionary<string, object>>` reads "turn this JSON into a dictionary of names to *anything*". `object` is the type every other type is a kind of, so it can hold anything. `GetType().Name` asks a value what it really is while the program runs.

Expected: `T1 / Double`, then `JArray`. JSON text only knows "number", "string" and "list", so the library has to **guess** a .NET type. It guesses `Double` for `0.25`, `Int64` (`long`) for whole numbers, and its own `JArray` for lists. To get exactly the types you want, give it a class to fill instead:

```csharp
var typed = JsonConvert.DeserializeObject<ToolDto>(json);
Console.WriteLine(typed.name + " has " + typed.flutes.Length + " flute options");
```

with this class beside `Lab12` (inside the namespace):

```csharp
class ToolDto { public string name { get; set; } public double dia { get; set; } public int[] flutes { get; set; } }
```

The library matches JSON names to property names, and now `flutes` is a real `int[]`. That's how the Master Control Center reads its JSON snapshots.

**3C. Ask which DLL you are using.** Add:

```csharp
var a = typeof(JsonConvert).Assembly;
Console.WriteLine(a.FullName);
Console.WriteLine(a.Location);
```

`typeof(JsonConvert)` gets the *description* of the `JsonConvert` class (Lab 18 uses this a lot), and `.Assembly` asks which DLL that class came from.

Expected: a version number, a public key token, and a path inside `bin\Debug`. The **public key token** is a fingerprint of the publisher's signing key. Together, the name, version, culture and token are the assembly's full identity, and the runtime matches all four when it binds.

**3D. See everything that's loaded.** Add `using System.Linq;` and:

```csharp
foreach (var asm in AppDomain.CurrentDomain.GetAssemblies().OrderBy(x => x.GetName().Name))
    Console.WriteLine(asm.GetName().Name + " " + asm.GetName().Version
                      + (asm.GlobalAssemblyCache ? "   [GAC]" : ""));
```

`[GAC]` marks assemblies loaded from the Global Assembly Cache, the machine-wide store shared by every .NET Framework program (like `mscorlib` and the `System.*` libraries). Yours and NuGet's come from your output folder instead.

Expected: `mscorlib`, some `System.*`, `DotNetGym`, and `Newtonsoft.Json` (it's only there because steps A to C already used it).

**3E. Watch the runtime look for a DLL.** The runtime loads a dependency when it **compiles the method that uses it**, so to catch that moment we need the library's code in its *own* method, and the watcher registered *before* that method runs. Add `using System.Runtime.CompilerServices;`, then give the lab this shape. The comment marks where steps 3A to 3D move:

```csharp
public static void Run()
{
    AppDomain.CurrentDomain.AssemblyResolve += (s, e) =>
    {
        Console.WriteLine("  [resolve] runtime is looking for: " + e.Name);
        return null;
    };
    UseJson();
}

[MethodImpl(MethodImplOptions.NoInlining)]
static void UseJson()
{
    // move everything from 3A to 3D in here
}
```

The new pieces (Lab 15 explains events in full):

- `AppDomain.CurrentDomain.AssemblyResolve` is an **event**: a list of methods the runtime promises to call when something happens, here "I couldn't find a DLL". `+=` adds your method to that list.
- `(s, e) => { ... }` is the method being added: a lambda with two parameters. `s` is who raised the event, and `e` carries the details. `e.Name` is the full identity of the DLL being searched for. Returning `null` means "I can't help either".
- `[MethodImpl(MethodImplOptions.NoInlining)]` is an **attribute**: a label attached to the method that tools and the runtime can read (Lab 18). This one tells the runtime never to merge `UseJson`'s code into `Run`'s, which it might otherwise do for speed. If it did, Newtonsoft would be needed the moment `Run` started, *before* your handler was registered.

Run it normally. You should see **no** `[resolve]` lines: the handler only fires when the runtime's normal search for a DLL *fails*. That's exactly what Step 4 makes happen.

**Step 4. Break it on purpose** (the most important minute in this lab):

1. Build, then **delete `Newtonsoft.Json.dll` from `bin\Debug`**.
2. Double-click `DotNetGym.exe` and run Lab 12.
3. First you'll see `[resolve] runtime is looking for: Newtonsoft.Json, Version=13.0.0.0, ...`. That's your handler being asked for help as a last resort. It returns `null`, so the program dies with: *"Could not load file or assembly 'Newtonsoft.Json, Version=13.0.0.0, Culture=neutral, PublicKeyToken=...'"* (a `FileNotFoundException`). That message is the runtime's **assembly binding** failing. It names the **exact version** it wanted. Note *where* it fails: at the call to `UseJson()`, the moment that method needed compiling, not at program start.
4. Rebuild to restore the DLL. (Running with F5 rebuilds and copies it back automatically. That's why this step uses the `.exe` directly.)

**What you should now know.**

- A reference is two things: a compile-time check *and* a run-time need. The DLL must be **beside your program** (or in the GAC, or found by an `AssemblyResolve` handler) when it runs.
- The runtime loads a dependency when it **compiles the method that uses it** (this is why `UseJson` is its own method, and why the resolve handler had to be registered *before* calling it).
- If two libraries need different versions of a third, .NET Framework may need a **binding redirect** in the program's `app.config` (`<bindingRedirect oldVersion="0.0.0.0-13.0.0.0" newVersion="13.0.0.0"/>`). In a Mastercam add-in the *host's* config applies, not yours. That's why the tutorial says to match the version Mastercam already loaded.
- Mastercam's own DLLs are references with **Copy Local = False**: Mastercam.exe has already loaded them, so shipping your own copy would cause exactly the conflicts above.

**How to learn any library** (a method you'll reuse for every NuGet package and for the Mastercam SDK):

1. Find the type you need: type its name and let IntelliSense suggest it, or search in **View, Object Browser**.
2. Press **F12** on a member to read its signature (Lab 2/3 rules).
3. Read its page on Microsoft Learn or the library's README. Look for **a short example** before the reference.
4. Copy that example into a lab like this one, and run it with *your* data. Print everything.
5. Only then use it in the real app.

**Explain back.** (1) What does "Copy Local" do? (2) What does the runtime do when it can't find a DLL, and where does the message tell you the version? (3) Name the three meanings of "binding" and say which one a form's TextBox uses.

---

## Lab 13. Debugging: stop the program and look

**Idea.** `Console.WriteLine` shows you what you *thought to print*. The **debugger** lets you pause the program at any line and look at *everything*: every variable, the chain of calls that got you there, even run code on the fly. Learning it is worth more than any language feature.

**How it works, in two sentences.** F5 starts your program *attached* to Visual Studio, which can freeze it between any two lines and read its memory. The `.pdb` file from Lab 12 is the map from the running machine code back to your source lines and variable names. Without the map, the debugger can't show you lines. This is also why you debug the **Debug** build (the dropdown in the toolbar): the **Release** build is optimized, so lines get merged and some variables disappear, and stepping through it jumps around confusingly.

**The buggy program** (`Lab13.cs`). It has four bugs. (The helper class is called `Cutter`, not `Tool`, because Lab 7 already defines a `Tool` in this namespace; two types with the same name in one namespace is error CS0101. If you ever see it, rename one.) **Don't read the answers** until you've found each one using the debugger.

**Step A. The data, and Bug 1.** Type this and run it:

```csharp
using System;
using System.Collections.Generic;
using System.Linq;

namespace DotNetGym
{
    class Cutter
    {
        public int Number; public string Name; public double Dia; public int Flutes;
        public Cutter(int n, string name, double dia, int flutes) { Number = n; Name = name; Dia = dia; Flutes = flutes; }
    }

    public static class Lab13
    {
        static List<Cutter> Load() => new List<Cutter>
        {
            new Cutter(1, "Drill",   0.2500, 0),
            new Cutter(2, "Endmill", 0.5000, 4),
            new Cutter(3, "Endmill", 0.1250, 3),
            new Cutter(4, "Drill",   0.1875, 0),
        };

        public static void Run()
        {
            Bug1();
        }

        // Should print 0.2656 (the average of the four diameters)
        static void Bug1()
        {
            var tools = Load();
            double total = 0;
            for (int i = 1; i < tools.Count; i++) total += tools[i].Dia;
            Console.WriteLine("Average dia: " + total / tools.Count);
        }
    }
}
```

**Stop here.** Find Bug 1 with the debugger (see the table below) before you add anything else.

**Step B. Bug 2.** Add this method beside `Bug1`, and add `Bug2();` to `Run()`:

```csharp
// Should print which tool is the endmill
static void Bug2()
{
    var tools = Load();
    var em = tools.FirstOrDefault(t => t.Name == "endmill");
    Console.WriteLine("Endmill is T" + em.Number);
}
```

**Step C. Bug 3.** (Comment out `Bug2();` once you've fixed it.) Add this, and `Bug3();` in `Run()`:

```csharp
// Should remove all drills
static void Bug3()
{
    var tools = Load();
    foreach (var t in tools)
        if (t.Name == "Drill") tools.Remove(t);
    Console.WriteLine("Left: " + tools.Count);
}
```

**Step D. Bug 4.** Add this, and `Bug4();` in `Run()`:

```csharp
// Should print 50 (half the tools have flutes)
static void Bug4()
{
    var tools = Load();
    int withFlutes = tools.Count(t => t.Flutes > 0);
    Console.WriteLine("Percent with flutes: " + (withFlutes / tools.Count * 100) + "%");
}
```

**Learn these debugger moves** (do each one at least once):

| Move | How |
| --- | --- |
| Start with the debugger | **F5** |
| Breakpoint on a line | click the left margin, or **F9** |
| Step over / into / out | **F10** / **F11** / **Shift+F11** |
| See variable values | hover, or the **Locals** and **Autos** windows (Debug, Windows) |
| Watch an expression | add it to **Watch 1**, e.g. `total / tools.Count` |
| Who called this? | the **Call Stack** window |
| Run a line of code while paused | the **Immediate** window: type `?tools.Count` |
| Break only when something is true | right-click the breakpoint, *Conditions*, e.g. `i == 3` |
| Stop at the moment an exception is *thrown* | **Debug, Windows, Exception Settings**, tick *Common Language Runtime Exceptions* |
| Print without editing code | right-click a breakpoint, *Actions*, *Log a message* (a "tracepoint") |

**How to hunt each bug.**

1. *Bug 1:* breakpoint on the `for`. Step with F10 and watch `i` and `total` change. Ask: what is `i` the first time through?
2. *Bug 2:* run with F5. The debugger stops on the exception. Look in **Locals**: what is `em`? Hover `tools` and expand it to read the names exactly.
3. *Bug 3:* run it, read the exception text, then look at the **Call Stack** to see *which line* changed the list while it was being enumerated.
4. *Bug 4:* breakpoint on the `Console.WriteLine`. In **Immediate** type `?withFlutes / tools.Count` and `?withFlutes / (double)tools.Count`. What do you get?

**Rules of a good debugging session.** Form a *guess* before you look ("I think `i` starts at 1"). Check *one* thing at a time. Write down what you learned. And **fix only the bug you understand**.

**Answers** (stop reading here until you've tried all four):

- *Bug 1:* the loop starts at `i = 1`, skipping the first tool (an off-by-one). Start at 0.
- *Bug 2:* `"endmill"` is not `"Endmill"`; string comparison is case-sensitive, `FirstOrDefault` returned `null`, and `em.Number` crashed. Compare with `string.Equals(t.Name, "endmill", StringComparison.OrdinalIgnoreCase)`, and check `em` for `null` before using it.
- *Bug 3:* you can't modify a list inside a `foreach` over it. Use `tools.RemoveAll(t => t.Name == "Drill")`.
- *Bug 4:* `withFlutes / tools.Count` is *integer* division (`2 / 4 = 0`), so the answer is `0`. Use `100.0 * withFlutes / tools.Count`.

**Explain back.** (1) What does a breakpoint do? (2) What does the **Call Stack** tell you that the exception message alone doesn't? (3) Why is debugging better than printing?

---

## Lab 14. Unit tests: ask the computer to check your work

**Idea.** A **unit test** is a small method that runs a piece of your code with a known input and checks that the output is what you expect. A pile of them is a safety net: after any change, press one button, and in seconds you know whether you broke something. It's also the fastest way to **reproduce a bug** and **prove it's fixed**.

**Compared to what you know.** Python's `pytest` or `unittest`; JavaScript's Jest. The idea is identical. We use **MSTest**, which ships with Visual Studio.

**Setup.**

1. In the solution, *Add, New Project, Unit Test Project (.NET Framework)*, named `DotNetGym.Tests`, targeting .NET Framework 4.8.
2. In the test project, *Add Reference, Projects*, tick `DotNetGym`.
3. In `DotNetGym`, make a **public** class for the code you want to test (tests can only see `public` things in another project):

**Step 1. One method to test.** Create `TextTools.cs` in `DotNetGym`:

```csharp
namespace DotNetGym
{
    public static class TextTools
    {
        public static string Left(string s, int n)
            => string.IsNullOrEmpty(s) ? "" : (s.Length <= n ? s : s.Substring(0, n));
    }
}
```

**Step 2. A Try method.** Add inside the class:

```csharp
public static bool TryParsePositive(string text, out int result)
{
    result = 0;
    if (string.IsNullOrWhiteSpace(text)) return false;
    if (!int.TryParse(text.Trim(), out int n)) return false;
    if (n <= 0) return false;
    result = n;
    return true;
}
```

**Step 3. A method you haven't written yet.** Add `using System;` at the top, and inside the class:

```csharp
// You will write this one. It starts as a failing test.
public static string Slugify(string s) { throw new NotImplementedException(); }
```

**The tests** (`TextToolsTests.cs` in `DotNetGym.Tests`):

**Test 1. The simplest test.**

```csharp
using Microsoft.VisualStudio.TestTools.UnitTesting;
using DotNetGym;

namespace DotNetGym.Tests
{
    [TestClass]
    public class TextToolsTests
    {
        [TestMethod]
        public void Left_ShortString_ReturnsWholeString()
        {
            // Arrange: set up the input
            string input = "abc";
            // Act: call the code
            string result = TextTools.Left(input, 10);
            // Assert: check the result
            Assert.AreEqual("abc", result);
        }
    }
}
```

Open *Test, Test Explorer* (**Ctrl+E, T**) and run it. One green test.

**How a test runner works** (no magic here either):

- `[TestClass]` and `[TestMethod]` are **attributes**, labels like the `[MethodImpl]` in Lab 12. Test Explorer loads your test DLL, looks for classes labelled `[TestClass]` and, inside them, methods labelled `[TestMethod]` (Lab 18 shows how a program can search for labels like that). Then it calls each one.
- A test **passes** if the method returns normally, and **fails** if an exception escapes from it. That's the whole rule.
- `Assert.AreEqual(expected, actual)` is an ordinary method: if the two differ, it *throws* an `AssertFailedException` whose message shows both values. Expected value first, so the message reads right.

See it for yourself: add `throw new Exception("not an assert");` as the first line of the test and run it. It goes red with your message, exactly as a failed assert would. Remove the line again.

In `Left`, `s.Substring(0, n)` means "the `n` characters starting at position 0", Python's `s[:n]`. Unlike Python, it throws if `n` is past the end, which is why `Left` checks the length first.

**Test 2. An edge case.** Add inside the class:

```csharp
[TestMethod]
public void Left_Null_ReturnsEmpty()
{
    Assert.AreEqual("", TextTools.Left(null, 3));
}

[TestMethod]
public void Left_LongString_IsCut()
{
    Assert.AreEqual("abc", TextTools.Left("abcdef", 3));
}
```

**Test 3. Many cases, one test.** Add:

Each `[DataRow(...)]` is one set of arguments. The runner calls the method once per row, and each row shows as its own result in Test Explorer.

```csharp
[DataTestMethod]
[DataRow("42", true, 42)]
[DataRow(" 7 ", true, 7)]
[DataRow("abc", false, 0)]
[DataRow("-3", false, 0)]
[DataRow("", false, 0)]
public void TryParsePositive_Cases(string input, bool expectedOk, int expectedValue)
{
    bool ok = TextTools.TryParsePositive(input, out int value);
    Assert.AreEqual(expectedOk, ok);
    Assert.AreEqual(expectedValue, value);
}
```

**Test 4. A test for code that doesn't exist yet.** Add:

```csharp
[TestMethod]
public void Slugify_MixedText_BecomesLowerCaseWithDashes()
{
    Assert.AreEqual("hello-world", TextTools.Slugify("  Hello   World "));
}
```

Run them: *Test, Test Explorer* (or **Ctrl+E, T**), then **Run All**. The `Slugify` test is **red** (failing) because the method throws. That's the point.

**Exercise (red, green, refactor).**

1. **Red.** Write two more `Slugify` tests *before* any code: `"A & B"` becomes `"a-b"`, and `""` (or `null`) becomes `""`. Run: all fail.
2. **Green.** Implement `Slugify` just enough to pass: trim, lowercase, replace each run of non-letter/digit characters with one dash, trim dashes. Run: all green.
3. **Refactor.** Tidy the code; run again. Still green? Safe.
4. **Make a test fail on purpose.** Change `s.Substring(0, n)` to `s.Substring(0, n - 1)` in `Left`. Which test turns red? (`Left_LongString_IsCut`. That's how you know your tests can actually catch a mistake.) Put it back.
5. **A change no test notices.** Now change `s.Length <= n` to `s.Length < n`. Everything stays green. Is that a gap in the tests? Work out what happens when the length *equals* `n`: `Substring(0, n)` returns the whole string anyway, so this change can't break anything. When a deliberate change survives your tests, either a test is missing or the change made no difference. Working out which is the skill.

**Turn a bug into a test.** Copy the Lab 13 `Average` logic into a public method `Stats.AverageDiameter(IList<double>)`. Write the test that expects `0.2656` (use `Assert.AreEqual(expected, actual, 0.0001)` for doubles). Watch it fail on the buggy loop, fix the loop, watch it pass. That bug can **never return unnoticed**.

**Useful asserts.** `Assert.AreEqual(expected, actual)`, `Assert.IsTrue(cond)`, `Assert.IsNull(x)`, `Assert.ThrowsException<ArgumentException>(() => Foo(null))`, `CollectionAssert.AreEqual(list1, list2)`.

**Testing code that needs a collaborator.** Remember `IGreeter` and `FakeGreeter` from Lab 8? Change `Receptionist.Welcome` to *return* the greeting instead of printing it, then test `new Receptionist(new FakeGreeter()).Welcome("Sam")` equals `"FAKE"`. You've just tested the receptionist without needing a real greeter. In the Master Control Center the same trick lets you test the parser without Mastercam and the merge without a network.

**What you should now know.**

- A good test has three parts (Arrange, Act, Assert), tests **one thing**, and has a name that says what: `Method_Condition_ExpectedResult`.
- Tests need `public` access to the code they test.
- A test that never fails proves nothing. Break the code on purpose once.
- Red, green, refactor: write the failing test first, make it pass, tidy.

**Explain back.** (1) Why write the test *first*? (2) What does the `[DataRow]` attribute let you avoid? (3) Which kinds of code in your Master Control Center would be easiest to test, and which hardest?

---

## Lab 15. Delegates, lambdas and events

**Idea.** A **delegate** is a variable that holds a *method*. `Action` (no result) and `Func<...>` (returns a result) are the ready-made ones. A **lambda** (`x => x * 2`) is an inline, unnamed method. An **event** is a delegate that outsiders may *subscribe* to (`+=`) but only its owner may *raise*. That's all a button click is.

**Compared to what you know.** Python functions as values and `lambda`; JavaScript functions, arrow functions, `addEventListener`. Same ideas.

**Build it in four short steps** (`Lab15.cs`). Predict, run, compare after each.

**Step A. Methods as values.**

```csharp
using System;
using System.Collections.Generic;

namespace DotNetGym
{
    public static class Lab15
    {
        public static void Run()
        {
            Func<int, int> square = x => x * x;
            Func<int, int, int> add = (a, b) => a + b;
            Action<string> say = Console.WriteLine;
            say(square(7).ToString());
            say(add(2, 3).ToString());
        }
    }
}
```

Reading the types: in `Func<int, int, int>`, every type but the last is a parameter, and **the last is the return type**. So that's "takes two `int`s, returns an `int`". `Action<string>` is "takes a `string`, returns nothing". `say = Console.WriteLine` stores the existing method itself (no parentheses, as in the Setup menu); the compiler picks the `WriteLine(string)` overload because that's the one that fits `Action<string>`.

**Step B. Passing behaviour into a method.** Add this beside `Run()`:

```csharp
static List<int> Apply(int[] xs, Func<int, int> f)
{
    var result = new List<int>();
    foreach (int x in xs) result.Add(f(x));
    return result;
}
```

and in `Run()`:

```csharp
Console.WriteLine(string.Join(", ", Apply(new[] { 1, 2, 3 }, x => x * 10)));
```

**Step C. An event: subscribe, raise, unsubscribe.** Add this class inside the namespace:

```csharp
class FakeButton
{
    public event EventHandler Click;                                  // the event
    public void Press() { Click?.Invoke(this, EventArgs.Empty); }     // only the owner raises it
}
```

and this method beside `Run()`:

```csharp
static void OnClick(object sender, EventArgs e) { Console.WriteLine("handler 2 (a named method)"); }
```

and in `Run()`:

```csharp
var button = new FakeButton();
button.Click += (s, e) => Console.WriteLine("handler 1");
button.Click += OnClick;
button.Press();
button.Click -= OnClick;
Console.WriteLine("after unsubscribing:");
button.Press();
```

The pieces:

- `EventHandler` is a ready-made delegate type: "a method taking `(object sender, EventArgs e)` and returning nothing". `sender` is who raised the event (the button), and `e` carries details (`EventArgs.Empty` means "no details"). Every WinForms event has this shape.
- `Click?.Invoke(this, EventArgs.Empty)` calls every subscribed method, if there are any.
- The word `event` adds one restriction: outside `FakeButton`, code may only `+=` and `-=`. It can't call `Click(...)` itself or wipe the list with `= null`.

**Look inside: a delegate can hold several methods.** That's how one event reaches two handlers. Try this in `Run()`:

```csharp
Action both = () => Console.WriteLine("one");
both += () => Console.WriteLine("two");
both();                                   // calls both, in the order added
```

An event is a delegate like `both`, guarded by the `event` keyword.

**Step D. The closure trap.** Add:

```csharp
var actions = new List<Action>();
for (int i = 0; i < 3; i++) actions.Add(() => Console.WriteLine("i = " + i));
foreach (var a in actions) a();                       // predict all three lines

var fixedActions = new List<Action>();
for (int i = 0; i < 3; i++) { int copy = i; fixedActions.Add(() => Console.WriteLine("copy = " + copy)); }
foreach (var a in fixedActions) a();
```

**Predict.** What do the three ` i =  ` lines print? Python has the same trap with late-binding lambdas; JavaScript `var` loops have it too.

**Break it.** Raise the event with `Click(this, EventArgs.Empty)` and no subscribers: `NullReferenceException`. That's why we write `Click?.Invoke(...)`. Make a handler throw an exception and see that it travels back through `Press()` to the caller.

**What you should now know.**

- `Lab01.Run` (no parentheses) in the menu was a method stored as an `Action`. Same idea.
- A lambda **captures variables, not values**: all three actions shared the *same* `i`, which was `3` when they ran. A fresh variable per iteration (`copy`) fixes it. (`foreach` already makes a fresh variable each time round, so `foreach` loops don't have this trap; `for` loops do.)
- `+=` and `-=` subscribe and unsubscribe. Forgetting to unsubscribe from something long-lived keeps your object alive (a common leak).
- Every WinForms `button.Click += ...` in the Master Control Center tutorial is exactly this.

**Explain back.** (1) What's the difference between `Action` and `Func`? (2) Why does `event` stop outsiders from raising it? (3) Why did the first loop print `3` three times?

---

## Lab 16. Data binding: keeping a screen and its data in sync

**Idea.** Without binding, you copy values between your data and the controls by hand (`textBox.Text = person.Name;` and back again) and forget one direction. **Data binding** says *this control's property is tied to that data property*; the framework does the copying. For *changes in the data* to appear on screen, the data object must **announce** them, which is done with an event, `PropertyChanged`.

**Part 1: the pattern in a console, in three steps** (`Lab16.cs`). Run after each.

**Step A. A plain property.**

```csharp
using System;
using System.ComponentModel;

namespace DotNetGym
{
    class Person { public string Name { get; set; } }

    public static class Lab16
    {
        public static void Run()
        {
            var p = new Person { Name = "Sam" };
            Console.WriteLine(p.Name);
        }
    }
}
```

Expected: `Sam`. Nothing here announces that `Name` changed.

**Step B. Make the property announce changes.** Replace `class Person` with:

```csharp
class Person : INotifyPropertyChanged
{
    string _name;
    public string Name
    {
        get { return _name; }
        set
        {
            if (_name == value) return;                    // no change: say nothing
            _name = value;
            PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(nameof(Name)));
        }
    }
    public event PropertyChangedEventHandler PropertyChanged;
}
```

Run it. Same output, because nobody is listening yet. `?.Invoke` is the safe "raise if anyone subscribed" from Lab 15.

`INotifyPropertyChanged` is a one-member interface from .NET (in `System.ComponentModel`): "I have a `PropertyChanged` event". Every binding system in .NET looks for it. `nameof(Name)` produces the text `"Name"`, but it's checked by the compiler, so renaming the property can't leave a stale string behind.

**Step C. Listen for the announcement.** Replace the body of `Run()`:

```csharp
var p = new Person();
p.PropertyChanged += (s, e) =>
    Console.WriteLine("UI would now re-read '" + e.PropertyName + "' = " + ((Person)s).Name);

p.Name = "Sam";       // ?
p.Name = "Sam";       // ?  why no second message?
p.Name = "Alex";      // ?
```

Expected: a message for `Sam`, nothing for the second `Sam` (the setter's `if` saw no change), then a message for `Alex`. `(Person)s` is a cast: `s` arrives typed as plain `object`, and the cast says "I know it's a `Person`".

That is *all* data binding is: an event (Lab 15) raised from a property setter. A bound control subscribes to `PropertyChanged` and refreshes itself.

**Part 2: a real window, in three more steps.** Add references (*Add Reference, Assemblies, Framework*) to `System.Windows.Forms` and `System.Drawing`, and put `[STAThread]` above `static void Main()` in `Program.cs`. Keep working in the same `Lab16.cs` file.

`[STAThread]` is an attribute telling Windows that the main thread will host windows, using the threading rules Windows' own controls require (*single-threaded apartment*). Without it, some controls, like the clipboard and file dialogs, fail in odd ways.

Window vocabulary for this lab (Lab 19 goes further): a **`Form`** is a window, and `class BindingForm : Form` makes your own kind of window that inherits everything a window can do. A **control** is anything placed on it (grid, label, text box, button), and `Controls.Add(x)` puts it there. **`Dock`** glues a control to an edge (`Top`, `Bottom`) or makes it fill the remaining space (`Fill`). `Application.Run(form)` shows the window and **waits** until it's closed, handling clicks and redraws meanwhile. Then your lab menu continues.

**Step D. A grid bound to a list.** Add `using System.Windows.Forms;` at the top of the file, then add these two classes *beside* `Person` (inside the namespace):

```csharp
class ToolRow
{
    public int Number { get; set; }          // PROPERTIES, not fields: the grid only sees properties
    public string Name { get; set; }
    public double Dia { get; set; }
}

class BindingForm : Form
{
    public BindingForm()
    {
        Text = "Data binding lab"; Width = 520; Height = 380;
        var tools = new BindingList<ToolRow>
        {
            new ToolRow { Number = 1, Name = "Drill",   Dia = 0.25 },
            new ToolRow { Number = 2, Name = "Endmill", Dia = 0.50 },
        };
        Controls.Add(new DataGridView { Dock = DockStyle.Fill, DataSource = tools });
    }
}
```

Show it by adding, at the bottom of `Lab16.Run()`: `Application.EnableVisualStyles(); Application.Run(new BindingForm());`. Expected: a window with a two-row grid. Edit a cell.

**Step E. A TextBox and a Label bound to the same object.** In the `BindingForm` constructor, after the `Controls.Add(new DataGridView ...)` line:

```csharp
var person = new Person { Name = "Sam" };
var label = new Label { Dock = DockStyle.Top, Height = 30 };
var box = new TextBox { Dock = DockStyle.Top };
label.DataBindings.Add("Text", person, "Name");     // (control property, data object, data property)
box.DataBindings.Add("Text", person, "Name");
Controls.Add(label); Controls.Add(box);
```

Expected: the box and the label both show `Sam`. Type in the box and press Tab: the label follows.

**Step F. Change the data from code.** In the constructor, below Step E:

```csharp
var add = new Button { Text = "Add a tool in code", Dock = DockStyle.Bottom };
add.Click += (s, e) => tools.Add(new ToolRow { Number = tools.Count + 1, Name = "New", Dia = 0.1 });
var rename = new Button { Text = "Set person.Name in code", Dock = DockStyle.Bottom };
rename.Click += (s, e) => person.Name = "Set by code " + DateTime.Now.Second;
Controls.Add(add); Controls.Add(rename);
```

Expected: the buttons change the grid and the label without you touching any control.

`person` and `tools` are local variables of the constructor, yet the click lambdas still use them long after the constructor has finished. That's the variable capture from Lab 15 at work.

**Try.** Type in the TextBox and press Tab: the label updates (control to data to label). Click *Set person.Name in code*: the box *and* the label update (data to controls: `PropertyChanged` at work). Click *Add a tool in code*: the grid grows, because `BindingList<T>` announces additions the same way. Edit a diameter cell in the grid, then check the `tools` list in a debugger: the underlying object changed.

**Break it.** Change `ToolRow`'s `Name` property to a public *field* (`public string Name;`) and rerun. The column vanishes. Remove `INotifyPropertyChanged` from `Person` (keep the setter): the label stops updating when you set the name in code.

**What you should now know.**

- Data binding = a *subscription* to a change notification, plus automatic copying. It's your Lab 15 event wearing a framework.
- A list used as a grid's data source should be a `BindingList<T>` (or implement the equivalent) so adds and removes show up.
- Bound members must be **properties**.
- In the Master Control Center tutorial, option 2 in F5 ("set `grid.DataSource`") is this lab.

**Explain back.** (1) What does a bound label subscribe to? (2) Why didn't the second `p.Name = "Sam"` print anything, and why is that good? (3) Why must `ToolRow.Name` be a property?

---

## Lab 17. Async and threads: don't freeze the window

**Idea.** A Windows program has one **UI thread** that draws the window and handles clicks. If a click handler does 3 seconds of work on that thread, the window is dead for 3 seconds. `async`/`await` lets a method *wait for something without holding the UI thread*; `Task.Run` runs work on a **different thread**.

**Compared to what you know.** Python's `asyncio` and JavaScript's `async/await` + promises. The syntax is nearly identical. The big difference from JavaScript: C# has real threads, so `Task.Run` really runs in parallel.

**Part 1: threads in a console, in three steps** (`Lab17.cs`). Run after each.

**Step A. Which thread am I on?**

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;

namespace DotNetGym
{
    public static class Lab17
    {
        public static void Run()
        {
            Console.WriteLine("main thread: " + Thread.CurrentThread.ManagedThreadId);
        }
    }
}
```

**Step B. Run work on another thread.** Add to `Run()`:

```csharp
var t = Task.Run(() =>
{
    Thread.Sleep(500);
    return Thread.CurrentThread.ManagedThreadId;
});
Console.WriteLine("worker thread: " + t.Result);          // .Result waits for it
```

Expected: a different number from the main thread.

The vocabulary: a **thread** is a separate line of execution. Your program can run several at once, each with its own place in the code. `Thread.Sleep(500)` makes *the current* thread do nothing for 500 ms. A **`Task<int>`** is a promise of an `int` that will exist later (JavaScript's `Promise`, Python's `Future`). `Task.Run(...)` hands the lambda to a pool of spare threads and gives you that promise immediately. `t.Result` waits, **blocking** this thread, until the value exists.

**Step C. An `async` method.** Add this beside `Run()`:

```csharp
static async Task<int> SlowAdd(int a, int b)
{
    Console.WriteLine("  before await, thread " + Thread.CurrentThread.ManagedThreadId);
    await Task.Delay(1000);          // 'wait here, but let the thread do other things'
    Console.WriteLine("  after await,  thread " + Thread.CurrentThread.ManagedThreadId);
    return a + b;
}
```

and at the bottom of `Run()`:

```csharp
Console.WriteLine(SlowAdd(2, 3).GetAwaiter().GetResult());
```

Expected: one second's pause, then `5`.

How to read it: `async` marks a method that may contain `await`. Its return type `Task<int>` means "I'll *eventually* produce an `int`", but inside you just `return a + b;` and the compiler wraps the value for you. `await Task.Delay(1000)` means: "start a 1-second timer, **leave this method** for now and hand the caller an unfinished `Task`, then come back to this exact line when the timer fires". `.GetAwaiter().GetResult()` blocks until the task is finished, like `.Result`, but if the method threw, it gives you the original exception instead of a wrapper.

**Look inside: where does the method come back?** Compare the two thread numbers. In a console they usually **differ**: after the timer fires, the rest of `SlowAdd` runs on whichever pool thread is free. Keep this result in mind for Step G, where the answer is different.

**Part 2: a window that does and doesn't freeze, in four steps.** (Needs the `System.Windows.Forms` reference from Lab 16.) Add `using System.Windows.Forms;` to the top of `Lab17.cs`.

**Step D. A window with a heartbeat.** Add this class inside the namespace:

```csharp
class AsyncForm : Form
{
    readonly Label _ticks = new Label { Dock = DockStyle.Top, Height = 30 };
    readonly Label _result = new Label { Dock = DockStyle.Top, Height = 30 };
    int _count;

    public AsyncForm()
    {
        Text = "Async lab"; Width = 360; Height = 260;

        // A heartbeat on the UI thread: if it stops, the UI is frozen.
        var timer = new System.Windows.Forms.Timer { Interval = 200 };
        timer.Tick += (s, e) => _ticks.Text = "heartbeat: " + (++_count);
        timer.Start();

        Controls.Add(_result); Controls.Add(_ticks);
    }
}
```

Show it by adding, at the bottom of `Lab17.Run()`: `Application.EnableVisualStyles(); Application.Run(new AsyncForm());`. Expected: a counter ticking about five times a second.

Why `System.Windows.Forms.Timer` in full: this file also has `using System.Threading;`, which has its own `Timer`, so a plain `Timer` would be ambiguous (error CS0104). The WinForms timer raises `Tick` **on the UI thread**, between other UI work, so if the UI thread is busy, the ticks stop. That makes it a freeze detector. `++_count` adds 1 and then gives the new value.

**Step E. A button that freezes the window.** In the constructor, before `Controls.Add(_result); ...`:

```csharp
var freeze = new Button { Text = "Freeze the UI for 3 s", Dock = DockStyle.Top };
freeze.Click += (s, e) => Thread.Sleep(3000);
Controls.Add(freeze);
```

Click it. The heartbeat stops and the window won't respond for three seconds.

**Step F. A button that waits without freezing.** Add:

```csharp
var wait = new Button { Text = "await Task.Delay(3 s)", Dock = DockStyle.Top };
wait.Click += async (s, e) =>
{
    wait.Enabled = false;
    await Task.Delay(3000);                       // the UI keeps running
    wait.Enabled = true;
};
Controls.Add(wait);
```

Click it. The button greys out, the heartbeat keeps going.

**Step G. Real work on another thread.** Add:

```csharp
var work = new Button { Text = "Work on another thread", Dock = DockStyle.Top };
work.Click += async (s, e) =>
{
    _result.Text = "working...";
    int answer = await Task.Run(() => { Thread.Sleep(3000); return 42; });
    _result.Text = "result: " + answer;            // back on the UI thread here
};
Controls.Add(work);
```

Click it. The heartbeat keeps going, then the label shows `result: 42`.

**Look inside: why it's safe to touch `_result` after the `await`.** Add `Text = "UI thread " + Thread.CurrentThread.ManagedThreadId;` as the first line of the handler and `Text += ", resumed on " + Thread.CurrentThread.ManagedThreadId;` as the last line (this `Text` is the window title). Unlike Step C, the two numbers are **the same**. A UI thread has a *synchronization context*, a mailbox that `await` posts "continue here" into. A console has no such mailbox, which is why Step C came back on a pool thread. This is the mechanism behind "the method resumes on the UI thread if it started there".

**Try.** Click each button and watch the heartbeat. Which one stops it?

**Break it.**

- Inside the `Task.Run` lambda, write `_result.Text = "from worker";`. Read the exception (*Cross-thread operation not valid*). Only the UI thread may touch controls. The fix: finish the work on the worker, return the value, and set the label *after* `await` (as the code already does), or use `_result.Invoke((Action)(() => ...))`.
- **Deadlock on purpose** (you'll have to stop the program from Visual Studio, with Shift+F5). Add this method to `AsyncForm`:

  ```csharp
  static async Task Foo() { await Task.Delay(100); }
  ```

  and a button whose handler blocks on it:

  ```csharp
  var stuck = new Button { Text = "Deadlock", Dock = DockStyle.Top };
  stuck.Click += (s, e) => Foo().Wait();
  Controls.Add(stuck);
  ```

  Click it: the window freezes **forever**, not for 100 ms. `Wait()` blocks the UI thread until `Foo` finishes. But `Foo`, after its delay, posts "continue here" to the UI thread's mailbox (the look-inside in Step G), and the UI thread is stuck in `Wait()`, never reading its mail. Each waits for the other. Never block on async work from the UI thread: use `await` all the way up.

**What you should now know.**

- `await` doesn't block: the method *pauses*, the thread goes back to its work, and the method resumes (on the UI thread, if it started there) when the awaited work finishes.
- `Task.Run` is for CPU or blocking work (a database call, a big file). Don't use it for things that are already async.
- `async void` is only for event handlers. Everywhere else return `Task` or `Task<T>`, or exceptions get lost.
- **For Mastercam:** the SDK must be called from Mastercam's main thread, so *never* call it inside `Task.Run`. Reading data first and then handing the plain copy to a worker is fine.

**Explain back.** (1) Why did `Thread.Sleep` freeze the heartbeat but `await Task.Delay` didn't? (2) Why can't a worker thread set `_result.Text`? (3) What would you do for a 10-second database save in the Master Control Center?

---

## Lab 18. Generics and reflection

**Idea.** *Generics* let you write code once for **any type** (`List<T>` you've used since Lab 5). *Reflection* lets a program **inspect itself**: list an object's properties, read their values, read attributes, call methods by name. It's how serializers like Newtonsoft.Json work, and how you explore an SDK you have no documentation for.

**Build it in four short steps** (`Lab18.cs`). Predict, run, compare after each.

**Step A. Generics: one piece of code, any type.**

```csharp
using System;
using System.Reflection;

namespace DotNetGym
{
    class Box<T>
    {
        public T Value;
        public Box(T value) { Value = value; }
        public override string ToString() => "Box(" + Value + ") of " + typeof(T).Name;
    }

    public static class Lab18
    {
        static T Max<T>(T a, T b) where T : IComparable<T> => a.CompareTo(b) >= 0 ? a : b;

        public static void Run()
        {
            Console.WriteLine(new Box<int>(5));
            Console.WriteLine(new Box<string>("hi"));
            Console.WriteLine(Max(3, 9));
            Console.WriteLine(Max("apple", "pear"));
            // Console.WriteLine(Max(new object(), new object()));   // un-comment: why not?
        }
    }
}
```

Reading it: `class Box<T>` is a class with a **type parameter**. `T` is a placeholder, and `new Box<int>(5)` fills it in, so for that box, `Value` is an `int`. `Max<T>` is a generic *method*: `Max(3, 9)` works out `T = int` from the arguments. `typeof(T).Name` asks, while running, what `T` turned out to be. `IComparable<T>` is the .NET interface for "can compare itself to another `T`": `a.CompareTo(b)` returns a negative number, zero or a positive number. `int` and `string` both implement it. `"pear"` wins because it comes later alphabetically.

**Look inside.** Add `Console.WriteLine(typeof(Box<int>) == typeof(Box<string>));`. It prints `False`. The runtime builds a real, separate type for each `T` you use, which is why `List<int>` stores plain `int`s with no conversion. (Python's lists hold "anything" and check nothing.)

**Step B. Reflection: list an object's properties.** Add this class inside the namespace:

```csharp
class Part
{
    public string PartNumber { get; set; } = "1234567";
    public int Rev { get; set; } = 2;
    public string Description => "Bracket";          // read-only property
}
```

and in `Run()`:

```csharp
object o = new Part();
foreach (PropertyInfo p in o.GetType().GetProperties())
    Console.WriteLine(p.Name + " = " + p.GetValue(o, null)
                      + "   (" + p.PropertyType.Name + ", can write: " + p.CanWrite + ")");
```

The loop knows nothing about `Part`: it asked the object.

How: `o.GetType()` returns a `Type` object, a full description of the object's class: its name, properties, methods and attributes. (`typeof(Part)` gets the same description when you know the class while writing code; `GetType()` asks an object you only have in hand.) `GetProperties()` returns one `PropertyInfo` per public property, and `p.GetValue(o, null)` reads that property from `o`. (The `null` is "no index", for properties like `list[0]`.) `= "1234567"` after a property gives it a starting value. `Description => "Bracket"` is a property with only a `get`, so `CanWrite` is `False`.

**Step C. Attributes: a tag that reflection can read.** Add this class inside the namespace:

```csharp
[AttributeUsage(AttributeTargets.Property)]
class LabelAttribute : Attribute
{
    public string Text { get; }
    public LabelAttribute(string text) { Text = text; }
}
```

put `[Label("Part number")]` on the line above `PartNumber` in `Part`, and change the `Console.WriteLine` inside the loop to:

```csharp
{
    var label = p.GetCustomAttribute<LabelAttribute>();
    Console.WriteLine((label != null ? label.Text : p.Name) + " = " + p.GetValue(o, null));
}
```

(wrap the loop body in braces).

An attribute is a class that inherits from `Attribute`. When you use one, C# lets you drop the `Attribute` ending, so `[Label(...)]` means `LabelAttribute`. The `[AttributeUsage(...)]` on top is itself an attribute, saying where this one may be placed. `p.GetCustomAttribute<LabelAttribute>()` returns the label on that property, or `null` if it has none. Expected: `Part number = 1234567`, then `Rev = 2` and `Description = Bracket` under their own names.

**Step D. Call a method by name; create an object from a type.** Add:

```csharp
MethodInfo m = typeof(string).GetMethod("ToUpper", Type.EmptyTypes);
Console.WriteLine(m.Invoke("hello", null));

object made = Activator.CreateInstance(typeof(Part));
Console.WriteLine(made.GetType().FullName);
```

`GetMethod("ToUpper", Type.EmptyTypes)` finds the `ToUpper` that takes **no** arguments. There's also a `ToUpper(CultureInfo)`, so the name alone would be ambiguous. `m.Invoke("hello", null)` calls it on `"hello"` with no arguments and prints `HELLO`. `Activator.CreateInstance` does `new Part()` from just a `Type`. Neither name was checked by the compiler: misspell `"ToUpper"` and `m` is `null`, so you only find out when it runs.

**Exercise.** Write `static string Dump(object o)` that prints every public property as `Name = value`, and goes one level deeper into nested objects. This is the **ObjectDumper** from Part M of the Master Control Center tutorial: after this lab you can write it yourself, and you'll use it to explore the Mastercam API.

**What you should now know.**

- `where T : IComparable<T>` is a **constraint**: "T must be something that can compare itself". It's why `Max(3, 9)` works but `Max(object, object)` doesn't compile.
- An **attribute** (`[Label("...")]`) is a tag attached to a class or member. It does nothing by itself; reflection (or a framework) reads it and acts. `[TestMethod]` from Lab 14 is one.
- Reflection is slower and unchecked by the compiler (a misspelled name fails at **run time**). Use it for exploring and tooling, not for ordinary logic.

**Explain back.** (1) What does `<T>` let you avoid writing? (2) How did `foreach` list the properties of an object whose type it didn't know? (3) Where would you use reflection in an SDK you can't read the docs for?

---

## Lab 19. A window you build yourself

**Idea.** In WinForms a window is a `Form`; everything on it is a *control*; you react to *events* (Lab 15) and read *properties* (Lab 7). A dialog is a form you open with `ShowDialog()` that hands back an answer.

**Build it in five short steps** (`Lab19.cs`; needs the `System.Windows.Forms` and `System.Drawing` references). Run after each.

**Step A. A window with a label and a button.**

```csharp
using System;
using System.Drawing;
using System.Windows.Forms;

namespace DotNetGym
{
    class NameTagForm : Form
    {
        readonly Label _tag = new Label
        {
            Text = "HELLO my name is ...", Dock = DockStyle.Fill,
            TextAlign = ContentAlignment.MiddleCenter, Font = new Font("Arial", 20, FontStyle.Bold),
            BackColor = Color.Gold
        };

        public NameTagForm()
        {
            Text = "Name tag"; Width = 460; Height = 240;
            var ask = new Button { Text = "Ask me", Dock = DockStyle.Bottom, Height = 36 };
            Controls.Add(_tag); Controls.Add(ask);
        }
    }

    public static class Lab19
    {
        public static void Run()
        {
            Application.EnableVisualStyles();
            Application.Run(new NameTagForm());
        }
    }
}
```

**Step B. A dialog that hands back an answer.** Add this class inside the namespace:

```csharp
class AskDialog : Form
{
    readonly TextBox _box = new TextBox { Dock = DockStyle.Top };
    public string Answer { get { return _box.Text.Trim(); } }

    public AskDialog(string prompt)
    {
        Text = prompt; Width = 320; Height = 140;
        StartPosition = FormStartPosition.CenterParent;

        var ok = new Button { Text = "OK", DialogResult = DialogResult.OK, Dock = DockStyle.Right };
        var cancel = new Button { Text = "Cancel", DialogResult = DialogResult.Cancel, Dock = DockStyle.Right };
        var bottom = new Panel { Dock = DockStyle.Bottom, Height = 36 };
        bottom.Controls.Add(ok); bottom.Controls.Add(cancel);
        Controls.Add(_box); Controls.Add(bottom);
    }
}
```

How the dialog hands back an answer: a `Button` with `DialogResult = DialogResult.OK` needs no click handler. Clicking it sets the *form's* `DialogResult` to `OK`, and in a dialog, that closes the form. `Answer` is a read-only property that reads the text box. The caller reads it **after** the dialog closes: the form object still exists until it's disposed, even though its window is gone. A `Panel` is a plain container control, used here to hold the two buttons in a strip along the bottom.

**Step C. Open it from the button.** In the `NameTagForm` constructor, after the `var ask` line:

```csharp
ask.Click += (s, e) =>
{
    using (var dlg = new AskDialog("Your name?"))
    {
        if (dlg.ShowDialog(this) == DialogResult.OK && dlg.Answer.Length > 0)
            _tag.Text = "HELLO my name is " + dlg.Answer;
    }
};
```

Run it, click *Ask me*, type a name, press OK.

**Step D. Enter and Esc.** In the `AskDialog` constructor, before the `Controls.Add` line:

```csharp
AcceptButton = ok; CancelButton = cancel;           // Enter and Esc
```

**Step E. Confirm before closing.** In the `NameTagForm` constructor:

```csharp
FormClosing += (s, e) =>
{
    var answer = MessageBox.Show("Close the name tag?", "Confirm", MessageBoxButtons.YesNo);
    if (answer == DialogResult.No) e.Cancel = true;        // cancel the closing
};
```

`FormClosing` is raised *before* the window closes, and its `e` has a `Cancel` property. Setting `e.Cancel = true` tells the form "don't close after all". This is a common event pattern: the event asks the subscribers for permission. `MessageBox.Show` is a ready-made dialog that returns which button was pressed.

**Try.** Run it. Press Enter and Esc in the dialog. Resize the main window: the tag follows because of `Dock`.

**Break it.**

- Add the controls in the opposite order (`Controls.Add(ask); Controls.Add(_tag);`) and see how the layout changes. With `Dock`, the **last control added is laid out first**.
- Change the click handler to loop for 5 seconds. Lab 17 explains what you'll see.
- Remove the `using` around the dialog. It works, but you've leaked a window handle (Lab 10).

**What you should now know.**

- `ShowDialog()` blocks until the form closes, then returns the `DialogResult` of the button pressed. Reading `dlg.Answer` *after* it returns is the standard way to get a value out.
- `Dock` fills edges; `Anchor` keeps distances. Layout is the main WinForms skill; the visual **Designer** (open a Form with *View Designer*) writes the same code you just typed.
- In the Master Control Center tutorial, Part F builds everything from exactly these pieces.

**Explain back.** (1) How does the main form learn what the user typed in the dialog? (2) What does `e.Cancel = true` do? (3) Why does the order of `Controls.Add` matter with `Dock`?

---

## Lab 20. A database: SQLite, parameters, transactions

**Idea.** SQLite is a database in a single file (or in memory). You send it SQL text; it returns rows. Three habits matter: **parameters** (never build SQL from user text), **transactions** (all or nothing), and **disposing** connections (Lab 10).

**Setup.** NuGet: `System.Data.SQLite.Core` into `DotNetGym`. Build, then look in `bin\Debug` for the `x64` and `x86` folders holding `SQLite.Interop.dll`: it's a **native** DLL (not .NET), the kind that causes "could not load" errors inside hosts like Mastercam. (Set the project's platform to x64 if you see a bad-image error.)

**Build it in four short steps** (`Lab20.cs`). Predict, run, compare after each.

**Step A. An in-memory database and four small helpers.** Type the helpers once; every later step uses them.

```csharp
using System;
using System.Data.SQLite;

namespace DotNetGym
{
    public static class Lab20
    {
        public static void Run()
        {
            using (var conn = new SQLiteConnection("Data Source=:memory:;Version=3;"))   // an in-memory database
            {
                conn.Open();
                Exec(conn, "CREATE TABLE tools (num INTEGER PRIMARY KEY, name TEXT NOT NULL, dia REAL)");
                Exec(conn, "INSERT INTO tools (num, name, dia) VALUES (?, ?, ?)", 1, "Drill", 0.25);
                Exec(conn, "INSERT INTO tools (num, name, dia) VALUES (?, ?, ?)", 2, "Endmill", 0.5);

                object count = Scalar(conn, "SELECT COUNT(*) FROM tools");
                Console.WriteLine(count + "  (" + count.GetType().Name + ")");     // which type? why?
            }
        }

        static SQLiteCommand Make(SQLiteConnection c, string sql, object[] args)
        {
            var cmd = c.CreateCommand();
            cmd.CommandText = sql;
            foreach (object a in args) cmd.Parameters.Add(new SQLiteParameter { Value = a ?? DBNull.Value });
            return cmd;
        }
        static int Exec(SQLiteConnection c, string sql, params object[] args)
        { using (var cmd = Make(c, sql, args)) return cmd.ExecuteNonQuery(); }
        static object Scalar(SQLiteConnection c, string sql, params object[] args)
        { using (var cmd = Make(c, sql, args)) return cmd.ExecuteScalar(); }
        static int CountRows(SQLiteConnection c, string sql, params object[] args)
        {
            int n = 0;
            using (var cmd = Make(c, sql, args))
            using (var r = cmd.ExecuteReader()) while (r.Read()) n++;
            return n;
        }
    }
}
```

The helpers, one at a time:

- `SQLiteConnection` is the open line to the database, so it's `IDisposable` (Lab 10) and sits in a `using`. `:memory:` means "a database that lives in RAM and vanishes when the connection closes", which is perfect for experiments.
- `Make` builds a **command**: the SQL text plus its **parameters**. Each `?` in the SQL is a slot, filled in order from `args`. The values travel *separately* from the SQL text; Step C shows why that matters. `a ?? DBNull.Value`: databases have their own "nothing", `DBNull.Value`, which is not C#'s `null`.
- `params object[] args` lets the caller list any number of arguments, `Exec(conn, sql, 1, "Drill", 0.25)`, and C# packs them into an array. Python: `*args`.
- The three ways to run a command: `ExecuteNonQuery()` for SQL that returns no rows (`CREATE`, `INSERT`); it returns how many rows changed. `ExecuteScalar()` returns just the first column of the first row, which is ideal for `COUNT(*)`. `ExecuteReader()` gives a *reader* for walking through many rows (Step B).

Expected: `2  (Int64)`. SQLite's whole numbers are 64-bit, so `COUNT(*)` arrives as a `long`, not an `int`.

**Step B. Read the rows back.** Inside the `using (var conn ...)` block, after the count line:

```csharp
using (var cmd = conn.CreateCommand())
{
    cmd.CommandText = "SELECT num, name, dia FROM tools ORDER BY num";
    using (var r = cmd.ExecuteReader())
        while (r.Read())
            Console.WriteLine(r.GetInt32(0) + " " + r.GetString(1) + " " + r.GetDouble(2));
}
```

A reader is a **cursor**, like the lazy LINQ query in Lab 6: it doesn't load every row at once. `r.Read()` moves to the next row and returns `false` when there are none left, so `while (r.Read())` visits each row once. `GetInt32(0)` reads column 0 of the *current* row as an `int`; the numbers are positions in the `SELECT` list.

**Step C. SQL injection: text becomes code when you glue it in.** Add:

```csharp
string input = "x' OR '1'='1";
string glued = "SELECT * FROM tools WHERE name = '" + input + "'";
Console.WriteLine(glued);                                      // look at the SQL you actually built
Console.WriteLine("unsafe rows: " + CountRows(conn, glued));
Console.WriteLine("safe rows:   " + CountRows(conn, "SELECT * FROM tools WHERE name = ?", input));
```

The printed SQL is `SELECT * FROM tools WHERE name = 'x' OR '1'='1'`. The user's apostrophe *closed your quote*, and the rest of their text became SQL: "name is x, **or one equals one**", which is true for every row. So the unsafe count is `2`. With `?`, the whole input is one value, and no tool is literally named `x' OR '1'='1`, so the safe count is `0`.

**Step D. A transaction: all or nothing.** Add:

```csharp
try
{
    using (var tx = conn.BeginTransaction())
    {
        Exec(conn, "INSERT INTO tools VALUES (3, 'Tap', 0.19)");
        Exec(conn, "INSERT INTO tools VALUES (3, 'Duplicate', 0.1)");   // same primary key: fails
        tx.Commit();
    }
}
catch (Exception ex) { Console.WriteLine("failed: " + ex.Message); }
Console.WriteLine("rows now: " + Scalar(conn, "SELECT COUNT(*) FROM tools"));   // 2 or 3? why?
```

How it works: `BeginTransaction()` tells SQLite "hold every change from now on as provisional". In SQLite the transaction belongs to the *connection*, so the commands that `Exec` makes on `conn` are inside it. `tx.Commit()` makes the changes permanent. Here, the second insert throws (`UNIQUE constraint failed`), so `Commit` is never reached, and as the exception leaves the `using`, `Dispose` **rolls back** everything since `BeginTransaction`. The `Tap` row disappears too, and the count stays `2`.

**Predict.** How many rows does the *unsafe* query return for `x' OR '1'='1`? What does the transaction leave behind when the second insert fails?

**Break it.** Remove `tx.Commit();` and run: what's the row count? Change the connection string to a **file**, `@"Data Source=C:\temp\gym.db;Version=3;"` (make the `C:\temp` folder first). The `@` matters: without it, the `\t` in `C:\temp` would be read as a *tab character* (Lab 11). Run twice, then try to delete the file while the program is running. (Lab 10 again.)

**What you should now know.**

- `?` placeholders keep data separate from code; it's the one defence against injection and also fixes quoting bugs (an apostrophe in a tool name!).
- `COUNT(*)` comes back as `Int64` (a `long`), not `int`: use `Convert.ToInt32(...)` when you need an `int`.
- A transaction that isn't committed is rolled back when disposed. The `using` around it is doing the work.
- This helper is the `Sql` class in Part L of the Master Control Center tutorial.

**Explain back.** (1) Why did the unsafe query return everything? (2) What does "all or nothing" protect in a save of a part with five sequences? (3) Why is an in-memory database good for tests?

---

## Lab 21. Capstone: a tiny Master Control Center

Now combine the labs. You write this one yourself, in pieces, from the labs above. It's a miniature of the real app: **parse messy text, validate it, group it, store it, and test it.**

**The input** (`tools.txt`, with deliberate mistakes):

```text
1, Drill, 0.2500, 2, TA0101
2, Endmill, 0.5000, 4, TA0102
3, Endmill, 0.1250, 3,
4, Tap, abc, 0, TA0104
five, Reamer, 0.3750, 4, TA0105
6, Drill, -0.2, 2, TA0106
7, Endmill, 0.5000, 4, TA0102
```

**Requirements.**

1. **Parse.** Read the file (UTF-8, `Path.Combine`, `using`). Split each line. Build a `ToolLine` class (number, type, diameter, flutes, TA). Use `TryParse` with `InvariantCulture`. A bad line must **not** stop the others.
2. **Validate.** Collect messages in a `List<string>` with the **line number**, like `[line 4] Non-numeric diameter 'abc'.`. Expect these: line 3 missing TA, line 4 bad diameter, line 5 bad tool number, line 6 negative diameter. Line 7 is a judgement call: it reuses `TA0102` from line 2 with identical tool details (but a different tool number). Decide your own rule for a reused TA, write it down in `gym-notes.md`, and make the code follow it.
3. **Group.** With LINQ, print tool count and average diameter per type, sorted by type.
4. **Store.** Save the good tools two ways: (a) as JSON with Newtonsoft; (b) into a SQLite **file** with parameters and one transaction. Load them back and check they match.
5. **Guard.** Make the file-saving part use the **check-out idea**: copy the database to a temp folder, work on the copy, copy it back with a temp-then-move, using a `FileLock` like Part L's (read the lock code, then write your own version).
6. **Test.** In `DotNetGym.Tests`, write tests for: the parser on each bad line; the validator's messages; and the grouping (average diameter of the endmills). Add at least one `DataRow` test.
7. **Debug.** Introduce a bug on purpose (start your loop at `1`), let a test catch it, then find it using only a breakpoint and the Watch window.
8. **Explain.** In `gym-notes.md`, write a paragraph answering: *Which lines of this program are "parse", which are "store", which are "output", and what would have to change to read the tools from a different source?* (That is exactly the `IPartSource` question from the real app.)

**A build order** (Lab 0's staircase; run after every step):

1. Read the file and print each line with its line number. Nothing else.
2. Paste in Lab 0's `ParseLine` and adapt it to the five fields. Print `OK` or the errors per line.
3. Add the validation rules one at a time, each with its message. Check every message against the expected list above.
4. Write the parser and validator tests now (requirement 6), while the code is fresh.
5. Add the LINQ summary.
6. Add the JSON save and load, then compare.
7. Add the SQLite save and load, then compare.
8. Add the check-out guard last: it's the most complex part, and everything before it should already work.

**Acceptance test.** Run it on `tools.txt`. You should see (1) the valid tools listed, (2) one message per bad line, with line numbers, (3) the group summary, (4) a JSON file and a database that load back identical, and (5) all your tests green.

**Stretch.** (a) Show the results in a `DataGridView` with a `BindingList` (Lab 16). (b) Add an `IToolSource` interface with a `TextFileSource` and a `FakeSource` (Lab 8). (c) Load the file on a worker thread (Lab 17). (d) Write an `ObjectDumper` (Lab 18) and dump a `ToolLine`.

---

## Appendix A. When you're stuck: a playbook

1. **Read the first error only.** Copy the **exact** text and the code (compiler errors have a number like CS0103; look it up).
2. **Ask the three questions** (section 1): what is its type, who owns it, when does it run?
3. **Shrink it.** Copy the problem into a *new lab* with no other code. If the bug disappears, the cause was in what you removed.
4. **Trace one input** by hand, or with a breakpoint, writing down each variable's value.
5. **Write the failing test** that captures the bug. Now you can try fixes safely.
6. **Change one thing at a time.** Re-run after each.
7. **After 20 minutes**, stop and ask, with: the smallest code, the exact error, what you expected, what you tried.

**Common error cheat sheet.**

| You see | It usually means |
| --- | --- |
| CS0103 name does not exist | misspelled, or declared in another scope |
| CS0246 type or namespace not found | missing `using` or reference |
| CS1061 no definition for X | wrong type, or wrong name; check IntelliSense |
| CS0029 / CS0266 cannot convert | types differ; cast or convert deliberately |
| CS0165 unassigned variable | a path never sets it |
| CS0161 not all paths return | a branch is missing `return` |
| NullReferenceException | something is `null`; the debugger names which |
| InvalidOperationException (collection modified) | changing a list while looping it |
| FormatException / OverflowException | parsing: use `TryParse`; check culture |
| FileNotFoundException (assembly) | DLL not beside the program, or wrong version |
| IOException (in use) | something didn't `Dispose` |
| InvalidOperationException (cross-thread) | touched a control from a worker thread |

## Appendix B. Concept checklist

Tick each only when you can explain it *without looking*.

- [ ] A type is a promise; the compiler checks it before the program runs.
- [ ] Value types are copied; reference types share one object (sticky note vs box).
- [ ] A method returns one thing; `out`, tuples and `int?` are ways to return "success plus a value".
- [ ] Why `TryParse` returns a `bool` and fills an `out` tray.
- [ ] What `null` is, and how `?.`, `??` and `TryGetValue` avoid crashes.
- [ ] `List`, `Dictionary` and `HashSet`, and what `<T>` means.
- [ ] LINQ queries are lazy; `ToList()` runs them now.
- [ ] An interface is a contract that lets me swap a part (and a fake).
- [ ] Exceptions travel up the call stack; `throw;` keeps the trace; `finally` always runs.
- [ ] `IDisposable` and `using`: external resources are released at the end of the block.
- [ ] Text is not bytes: encoding; and `InvariantCulture` for data.
- [ ] A library is an assembly; references, NuGet, Copy Local; what **assembly binding** and a **binding redirect** are.
- [ ] How to use breakpoints, the Watch and Call Stack windows, and the Immediate window.
- [ ] How to write a test (Arrange, Act, Assert), a data-driven test, and why to write it first.
- [ ] A delegate holds a method; a lambda captures variables; an event is a delegate others subscribe to.
- [ ] **Data binding** is a `PropertyChanged` subscription plus copying.
- [ ] `await` doesn't block; only the UI thread touches controls; never call Mastercam off the main thread.
- [ ] Reflection reads types at run time; attributes are tags that something reads.
- [ ] Parameters beat string-building in SQL; a transaction is all or nothing.

## Appendix C. Where each lab shows up in the Master Control Center tutorial

| Lab | You will recognize it in |
| --- | --- |
| 1 Types | every `ToDict()` and model class |
| 2 Methods | `Parse.Int`, `Sql.Exec`, every helper |
| 3 Parsing | `Tool.FromXml`, the `Parse` class, CheckPositive |
| 4 Null | `XmlExt.Text`, `?.` on SDK objects |
| 5 Collections | `ProgramGroup` list, `Dictionary<int, Sequence>` |
| 6 LINQ | `GroupBy` in regroup and Excel export, `Annotations.Build` |
| 7 Objects | Part, Sequence, Tool; "copy vs share" bugs |
| 8 Interfaces | `IPartSource`, `IPartStore`, `ITaRegistry` |
| 9 Exceptions | `Guard.Run`, `throw;`, custom `DuplicateToolException` |
| 10 `using` | `FileLock`, `CheckedOutDb`, SQLite connections |
| 11 Text and culture | UTF-16 XML, `InvariantCulture`, `PartKey` file names |
| 12 Libraries | NuGet, `Copy Local = False` for Mastercam DLLs, `AssemblyResolve` |
| 13 Debugging | attaching to `Mastercam.exe`, Part B5 |
| 14 Tests | the golden files and the harness (Part J) |
| 15 Events | every `button.Click += ...` |
| 16 Data binding | `grid.DataSource = list` in Part F |
| 17 Async | `await Task.Run(...)` saves, and "never call the SDK off-thread" |
| 18 Reflection | `ObjectDumper`, the template-tag reference dialog |
| 19 Windows | the `OffsetDialog`, `MainForm` |
| 20 Database | `Sql` helper, transactions, the merge |
| 21 Capstone | the whole app in miniature |

## What next

When the checklist is mostly ticked and the capstone passes, open the **Master Control Center tutorial** and start at **Part B** (Hello World inside Mastercam). It will read very differently: you now know what each piece is *for*. If a gym lab didn't stick, redo it; they take half an hour each, and redoing is the point. And when something breaks, run the playbook in Appendix A and bring me the smallest version.
