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
3. **Type it.** Don't paste. Typing makes you read every token.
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
            // name -> the method to run. Add one line per lab as you create it.
            var labs = new SortedDictionary<string, Action>
            {
                { "01 Types and values", Lab01.Run },
                { "02 Methods", Lab02.Run },
                { "03 Parsing", Lab03.Run },
            };

            while (true)
            {
                Console.WriteLine();
                foreach (string name in labs.Keys) Console.WriteLine(name);
                Console.Write("Lab number (or q): ");
                string pick = Console.ReadLine();
                if (pick == "q") return;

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

Things already worth noticing:

- `Action` is a **type for a method that takes nothing and returns nothing**. `Lab01.Run` (no parentheses) is the *method itself*, not a call. We store methods in a dictionary and call them later with `kv.Value()`. In Python that's `labs = {"01": lab01.run}`; in JavaScript it's the same. Keep this idea; it returns in Lab 15.
- Each lab is a file containing `public static class Lab01 { public static void Run() { ... } }`. Add a file per lab (*right-click the project, Add, Class*), then add its line to the dictionary.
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

## Lab 1. Types and values

**Idea.** Every value has a **type**, decided *when you write the code*, not when it runs. A type is a promise: "this holds a whole number" or "this holds text", plus the list of things you may do with it. The compiler enforces the promise before the program ever starts.

**Compared to what you know.** In Python `x = 5` then `x = "five"` is fine. In JavaScript too. In C#, `int x = 5;` then `x = "five";` is a **compile error**: the program won't build. That feels strict, but it moves a whole class of bugs from "crashes at 2 a.m." to "red squiggle now".

**Type it** (`Lab01.cs`):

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

            Console.WriteLine(0.1 + 0.2);                 // ?
            Console.WriteLine(0.1 + 0.2 == 0.3);          // ?
            Console.WriteLine(0.1m + 0.2m == 0.3m);       // ?  (the 'm' means decimal)

            byte small = 250;
            small += 10;                                  // error? wrap-around?
            Console.WriteLine(small);

            string s = "hello";
            s.ToUpper();                                  // does s change?
            Console.WriteLine(s);
            string t = s.ToUpper();
            Console.WriteLine(t);

            var x = 5;              // hover over x: what type did the compiler pick?
            // x = "five";          // un-comment it, and write down the error number

            char c = 'A';
            Console.WriteLine(c + 1);                     // ?  a number, not 'B'
            Console.WriteLine((char)(c + 1));             // ?
        }
    }
}
```

**Predict, run, compare.** Then **break it**:

- Wrap `small += 10;` in `checked { ... }` and run again. What happens, and why might you want that?
- Replace `int a = 7` with `int a = 7.5;`. Read the error. Then try `int a = (int)7.5;` (a *cast*). What happens to the .5?

**What you should now know.**

- Integer division throws away the remainder (`7 / 2` is `3`), unlike Python 3.
- `double` stores binary fractions, so `0.1 + 0.2` isn't exactly `0.3`; **`decimal`** stores decimal fractions and is for money-like exact values. Same behaviour as JavaScript numbers.
- Strings are **immutable**: `ToUpper()` returns a *new* string and leaves `s` alone. (Python is the same.)
- `var` means "compiler, work out the type"; it is *not* dynamic.

**Explain back.** (1) Why is `int x = 7.5;` an error but `double x = 7;` is fine? (2) Why does `0.1m + 0.2m == 0.3m` work? (3) What's the difference between a *compile error* and a *runtime error*, and which would you rather have?

---

## Lab 2. Methods: inputs and outputs

**Idea.** A method is a named block of code with **inputs** (parameters) and **one output** (the return type). Notice "one". Python lets you `return a, b`; C# methods return a single value. That limitation is the reason Lab 3 exists.

**Type it** (`Lab02.cs`):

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
            Console.WriteLine(Greet("Sam"));
            Console.WriteLine(Greet("Sam", excited: true));   // a named argument

            var (lo, hi) = MinMax(new[] { 5, 2, 9, 1 });      // returns TWO things as a tuple
            Console.WriteLine(lo + " to " + hi);

            int x = 10;
            Double(x);
            Console.WriteLine(x);                              // ?  did Double change x?
            DoubleRef(ref x);
            Console.WriteLine(x);                              // ?
        }

        static int Add(int a, int b) { return a + b; }
        static double Add(double a, double b) => a + b;        // same name, different types: an 'overload'

        static string Greet(string name, bool excited = false)  // 'excited' has a default
            => excited ? "Hi " + name + "!!!" : "Hi " + name;

        static (int min, int max) MinMax(int[] xs)              // a tuple is a bundle of values
        {
            int min = xs[0], max = xs[0];
            foreach (int v in xs) { if (v < min) min = v; if (v > max) max = v; }
            return (min, max);
        }

        static void Double(int n) { n = n * 2; }
        static void DoubleRef(ref int n) { n = n * 2; }         // 'ref': work on the caller's variable
    }
}
```

**Break it:** remove `return` from `Add`. Read the error (CS0161). Call `Add("a", "b")`. Remove the `static` from `Add` and see what the compiler asks for.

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

**Type it** (`Lab03.cs`):

```csharp
using System;
using System.Globalization;

namespace DotNetGym
{
    public static class Lab03
    {
        public static void Run()
        {
            // 1. The exception way
            try
            {
                Console.WriteLine(int.Parse("42"));
                Console.WriteLine(int.Parse("abc"));              // never reaches the next line
                Console.WriteLine("unreachable");
            }
            catch (FormatException ex) { Console.WriteLine("Parse threw: " + ex.Message); }

            // 2. The Try way
            int n;                                                   // declare the 'tray'
            bool ok = int.TryParse("abc", out n);
            Console.WriteLine("ok=" + ok + "  n=" + n);            // predict n when it FAILS

            if (int.TryParse("42", out int answer))                  // declare the tray inline
                Console.WriteLine(answer + 1);

            // 3. Many inputs. Write your prediction (true/false and the value) first.
            string[] inputs = { "42", " 42 ", "+42", "-0", "4 2", "42.0", "2147483648", "", null, "0x10" };
            foreach (string s in inputs)
            {
                bool good = int.TryParse(s, out int v);
                Console.WriteLine("[" + s + "] -> " + good + ", " + v);
            }

            // 4. Build your OWN Try method
            Console.WriteLine(TryParsePositive("17", out int p1) + " " + p1);
            Console.WriteLine(TryParsePositive("-3", out int p2) + " " + p2);
            Console.WriteLine(TryParsePositive("x",  out int p3) + " " + p3);

            // 5. Culture: the same text means different numbers on different PCs
            Console.WriteLine("This PC's culture: " + CultureInfo.CurrentCulture.Name);
            double d;
            Console.WriteLine(double.TryParse("1.5", NumberStyles.Float, CultureInfo.InvariantCulture, out d) + " " + d);
            Console.WriteLine(double.TryParse("1,5", NumberStyles.Float, new CultureInfo("de-DE"), out d) + " " + d);
            Console.WriteLine(double.TryParse("1,5", NumberStyles.Float, CultureInfo.InvariantCulture, out d) + " " + d);
        }

        // Returns true and fills 'result' on success. On failure returns false and result is 0.
        static bool TryParsePositive(string text, out int result)
        {
            result = 0;                                   // an 'out' parameter MUST be assigned on every path
            if (string.IsNullOrWhiteSpace(text)) return false;
            if (!int.TryParse(text.Trim(), out int n)) return false;
            if (n <= 0) return false;
            result = n;
            return true;
        }
    }
}
```

**Predict first.** For each of the ten inputs in section 3, write *true or false* and the value. Then run it. Which surprised you? (`" 42 "` and `"+42"` and `"-0"` usually do.)

**Break it.**

- Delete the line `result = 0;` in `TryParsePositive`. Read the compiler error (CS0177). The compiler *forces* the tray to be filled.
- Change `int.TryParse(text.Trim(), out int n)` to `int.Parse(text.Trim())`. Call it with `"x"`. Now the method crashes the caller instead of returning `false`.
- Write `ParsePositiveOrNull(string text)` that returns `int?` (a nullable int: a number *or* nothing) using `TryParsePositive` inside it. This is a second legitimate way to say "maybe a number". Which do you find easier to use at the call site?
- Write `static (bool ok, int value) ParsePositiveTuple(string text)` returning a tuple. A third way.

**What you should now know.**

- The `out` parameter exists *because a method can only return one value* and a parse needs two answers.
- `TryXxx` is a **naming convention** all over .NET: `TryGetValue`, `TryParse`, `TryEnter`. When you see `Try`, expect `bool` plus `out`.
- When it fails, the `out` value is the type's default (`0`, `null`, `false`). **Never use it unless the bool said true.**
- Culture changes how numbers parse. On a German PC `"1,5"` is one-and-a-half; with `InvariantCulture` it isn't a valid number at all. **Always pass `CultureInfo.InvariantCulture` for data from files or Mastercam.**

**Explain back.** (1) Why can't `int.Parse` just return `-1` for bad input? (2) Why is `TryParse` better than `try/catch` for a number box? (3) What does the compiler force you to do with an `out` parameter, and why? (4) Where in the Master Control Center did you see `double.TryParse(..., out double d)`, and why was `InvariantCulture` in it?

---

## Lab 4. Null: the "nothing" that crashes programs

**Idea.** A variable of a *reference type* (string, any class, arrays) can point at **nothing**: `null`. Using nothing as if it were something is the most common .NET crash: *NullReferenceException: Object reference not set to an instance of an object*.

**Compared to what you know.** Python's `None` and `AttributeError: 'NoneType' ...`. JavaScript's `null`/`undefined` and "cannot read properties of undefined". Same bug, different words.

**Type it** (`Lab04.cs`):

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
            Console.WriteLine(string.IsNullOrEmpty(name));   // ?
            Console.WriteLine(string.IsNullOrWhiteSpace("   "));  // ?

            int? maybe = null;                               // a value type that CAN be null
            Console.WriteLine(maybe.HasValue);               // ?
            maybe = 5;
            Console.WriteLine(maybe.Value + 1);              // ?

            var ages = new Dictionary<string, int> { { "Sam", 30 } };
            Console.WriteLine(ages["Sam"]);                  // ?
            // Console.WriteLine(ages["Alex"]);              // un-comment: which exception?
            if (ages.TryGetValue("Alex", out int age)) Console.WriteLine(age);
            else Console.WriteLine("Alex isn't in the dictionary");

            Console.WriteLine(name.Length);                  // CRASH on purpose. Read the message and the line number.
        }
    }
}
```

**Break it, then fix it three ways:** `if (name != null)`, `name?.Length`, and `(name ?? "").Length`. Which reads best?

**What you should now know.**

- `?.` means "if the thing on the left is null, the whole expression is null instead of crashing". The result type becomes nullable (`int?`), which is why it printed blank.
- `??` means "use the left side, or this default if it's null".
- Value types (`int`, `bool`, `double`) can't be null unless you write `int?`.
- Dictionary `[]` **throws** on a missing key (`KeyNotFoundException`); `TryGetValue` is the Try pattern again.

**Explain back.** (1) Where does a `NullReferenceException` message tell you the line? (2) Why does `name?.Length` print nothing instead of `0`? (3) For a Mastercam value that might be missing, which of `?.`, `??`, or an `if` would you choose, and why?

---

*Labs 5 to 21 follow.*

## Lab 5. Collections and generics

**Idea.** You'll store things in four main containers: an **array** (fixed size), a **`List<T>`** (grows), a **`Dictionary<K,V>`** (lookup by key) and a **`HashSet<T>`** (no duplicates). The `<T>` is a **type parameter** (this feature is called *generics*): it tells the container what it holds, so the compiler can refuse a string in a list of ints.

**Compared to what you know.** Python's `list`, `dict`, `set`; JavaScript's array, `Map`, `Set`. Same ideas. The difference: the type is fixed, so `List<int>` can never hold `"x"`.

**Type it** (`Lab05.cs`):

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
            // arr.Add(1);             // un-comment: arrays can't grow. Why might that be useful?

            var list = new List<int> { 5, 3, 8 };
            list.Add(1);
            list.Sort();
            Console.WriteLine(string.Join(", ", list));
            // list.Add("x");          // un-comment: read the error. That is generics protecting you.

            var counts = new Dictionary<string, int>();
            foreach (string w in "the cat and the hat and the bat".Split(' '))
            {
                if (counts.ContainsKey(w)) counts[w]++;
                else counts[w] = 1;
            }
            foreach (var kv in counts) Console.WriteLine(kv.Key + " = " + kv.Value);

            var seen = new HashSet<string>();
            Console.WriteLine(seen.Add("a"));          // ?
            Console.WriteLine(seen.Add("a"));          // ?

            // Two names, one list?
            var a = new List<int> { 1, 2, 3 };
            var b = a;
            b.Add(4);
            Console.WriteLine(a.Count);                // ?
            var c = new List<int>(a);                  // a COPY
            c.Add(5);
            Console.WriteLine(a.Count);                // ?

            // Changing a list while looping over it
            // foreach (int n in a) if (n == 2) a.Remove(n);    // un-comment: what exception, and why?
        }
    }
}
```

**Predict, run.** Then **break it** with the three commented lines.

**What you should now know.**

- `var b = a;` doesn't copy the list; it gives it a **second name**. (Python's `b = a` does exactly the same.) A real copy is `new List<int>(a)`. Lab 7 explains why.
- Looping with `foreach` while adding or removing from the same collection throws `InvalidOperationException`. The fix is to loop over a copy (`a.ToList()`) or build a new list.
- `Dictionary` has no guaranteed order. If order matters, don't rely on it (this is why the Master Control Center tutorial uses a `List<ProgramGroup>`).
- `HashSet.Add` returns `false` if the item was already there: a free "have I seen this?" test.

**Explain back.** (1) What is `T`? (2) Why does `b.Add(4)` change `a`? (3) When would you pick a `Dictionary` over a `List`?

---

## Lab 6. LINQ: queries over collections (and why they are lazy)

**Idea.** LINQ (*Language Integrated Query*) is a set of methods for asking questions about collections: filter, transform, sort, group. Each takes a **lambda** (a tiny anonymous function like `t => t.Dia > 0.2`).

**Compared to what you know.** JavaScript's `filter`/`map`/`reduce`, Python's list comprehensions and `sorted(key=...)`. LINQ: `Where` = filter, `Select` = map, `OrderBy` = sort, `GroupBy` = group.

**Type it** (`Lab06.cs`; you need `using System.Linq;`):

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
            Console.WriteLine(string.Join(", ", tools.OrderBy(t => t.Dia).Select(t => t.Num)));
            Console.WriteLine(tools.Any(t => t.Type == "Tap"));
            Console.WriteLine(tools.Sum(t => t.Dia));

            foreach (var g in tools.GroupBy(t => t.Type))
                Console.WriteLine(g.Key + ": " + g.Count() + " tool(s)");

            Console.WriteLine(tools.First(t => t.Type == "Drill").Num);
            Console.WriteLine(tools.FirstOrDefault(t => t.Type == "Reamer") == null);   // ?
            // tools.First(t => t.Type == "Reamer");     // un-comment: which exception?

            // ---- The important experiment: when does the query actually run? ----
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

            var frozen = numbers.Where(n => n % 2 == 0).ToList();       // runs NOW, once
            numbers.Add(6);
            Console.WriteLine(frozen.Count);                           // ?
        }
    }
}
```

**Predict the output of the "important experiment" line by line**, then run it. Most people guess wrong, and the gap is the lesson.

**What you should now know.**

- **A LINQ query doesn't run when you write it.** It describes *how* to compute; it runs each time something **enumerates** it (`foreach`, `ToList()`, `Count()`, `First()`). This is called **deferred execution**. It's why `numbers.Add(4)` was visible to the query, and why the loop ran the filter twice.
- `ToList()` runs the query **once** and keeps the results. Use it when you want a snapshot, or when the query is expensive and you'll use it several times.
- `First` throws when nothing matches; `FirstOrDefault` returns `null` (or `0`/`false` for value types). `Single` throws unless there is *exactly one*.
- The `new { ... }` objects are **anonymous types**: throwaway classes the compiler invents. Handy in a lab, rare in real code.

**Explain back.** (1) In one sentence, why did "checking" print *after* "query defined"? (2) Why did `frozen.Count` stay the same after `Add(6)`? (3) What's the difference between `First` and `FirstOrDefault`, and which Try-pattern idea from Lab 3 is it close to?

---

## Lab 7. Objects: classes, and the difference between a value and a reference

**Idea.** A **class** bundles data (properties) and behaviour (methods). The most important fact about classes: **a variable of class type holds a *reference* (an address), not the object itself.** Think of a sticky note with a locker number: copying the note gives you a second note for the *same locker*. Types like `int`, `bool`, `double`, and **structs** are different: the variable *is* the data, so copying makes a genuinely separate copy.

**Compared to what you know.** In Python and JavaScript, *all* objects (lists, dicts, class instances) behave like C# classes: assignment shares them. Numbers and strings behave like values. C# makes the distinction explicit in the type: `class` is shared by reference, `struct` is copied.

**Type it** (`Lab07.cs`):

```csharp
using System;

namespace DotNetGym
{
    class Tool
    {
        public int Number { get; set; }
        public string Name { get; set; }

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

        public Tool(int number, string name) { Number = number; Name = name; }     // constructor
        public override string ToString() => "T" + Number + " " + Name;           // controls how it prints
    }

    struct Point { public int X, Y; }

    public static class Lab07
    {
        public static void Run()
        {
            var t1 = new Tool(1, "Drill");
            var t2 = t1;                         // copy the sticky note, not the locker
            t2.Name = "Reamer";
            Console.WriteLine(t1);               // ?

            var p1 = new Point { X = 1, Y = 1 };
            var p2 = p1;                         // copy of the data
            p2.X = 99;
            Console.WriteLine(p1.X);             // ?

            Console.WriteLine(t1 == t2);                          // ?
            Console.WriteLine(t1 == new Tool(1, "Reamer"));       // ?  same data, different object
            Console.WriteLine("abc" == "ab" + "c");               // ?  strings are a special case

            Rename(t1);
            Console.WriteLine(t1);               // ?
            Replace(t1);
            Console.WriteLine(t1);               // ?  why didn't Replace work?

            try { t1.Dia = -5; }
            catch (ArgumentOutOfRangeException ex) { Console.WriteLine(ex.Message); }
        }

        static void Rename(Tool t)  { t.Name = "Renamed"; }
        static void Replace(Tool t) { t = new Tool(9, "Replaced"); }
    }
}
```

**Predict.** Especially `Rename` versus `Replace`: both receive the "sticky note". One uses it to *change the locker's contents*; the other writes a *new locker number on its own copy of the note*.

**Break it.** Change `struct Point` to `class Point` and rerun. What does `p1.X` print now? Remove the `Tool` constructor and see what the compiler says about `new Tool(1, "Drill")`.

**What you should now know.**

- `==` on classes compares **references** (same locker?), not contents. To compare contents you write your own `Equals` or compare fields.
- This is the root of many "I changed one and the other changed too" bugs, including `var b = a` in Lab 5.
- A **property** looks like a field but can run code when read or written. The setter above rejects bad values *at the source*, which is why properties beat public fields for anything with rules.
- `ToString()` is called automatically by `Console.WriteLine` and string concatenation; override it to make debugging output readable.

**Explain back.** (1) Draw the sticky-note picture for `t1`/`t2`. (2) Why does `Replace` not change `t1`? (3) Why is `==` between two `Tool`s with identical data `false`?

---

## Lab 8. Interfaces: parts you can swap

**Idea.** An **interface** is a contract: "anything that calls itself an `IGreeter` has a `Greet(string)` method". Code that needs a greeter asks only for the *contract*, not for a particular class. That lets you swap the real thing for a different one: a fake for testing, a new data source, a different database.

**Compared to what you know.** Python and JavaScript use *duck typing*: "if it has a `greet` method, it works". C# makes the contract explicit and checks it at compile time.

**Type it** (`Lab08.cs`):

```csharp
using System;

namespace DotNetGym
{
    interface IGreeter { string Greet(string name); }

    class FormalGreeter : IGreeter { public string Greet(string name) => "Good day, " + name + "."; }
    class CasualGreeter : IGreeter { public string Greet(string name) => "yo " + name; }
    class FakeGreeter   : IGreeter { public string Greet(string name) => "FAKE"; }

    class Receptionist
    {
        readonly IGreeter _greeter;                         // knows only the contract
        public Receptionist(IGreeter greeter) { _greeter = greeter; }   // 'handed in' from outside
        public void Welcome(string who) { Console.WriteLine(_greeter.Greet(who)); }
    }

    public static class Lab08
    {
        public static void Run()
        {
            new Receptionist(new FormalGreeter()).Welcome("Sam");
            new Receptionist(new CasualGreeter()).Welcome("Sam");
            new Receptionist(new FakeGreeter()).Welcome("Sam");

            IGreeter g = new CasualGreeter();
            Console.WriteLine(g is CasualGreeter);          // ?
            Console.WriteLine(g is FormalGreeter);          // ?
            // g.Shout();                                   // un-comment: even though CasualGreeter... why can't you?
        }
    }
}
```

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

**Type it** (`Lab09.cs`):

```csharp
using System;

namespace DotNetGym
{
    class ToolNotFoundException : Exception
    {
        public int Number { get; }
        public ToolNotFoundException(int number) : base("Tool " + number + " not found") { Number = number; }
    }

    public static class Lab09
    {
        public static void Run()
        {
            // 1. Read a stack trace. Start at the top: that's where it was thrown.
            try { A(); }
            catch (Exception ex) { Console.WriteLine(ex.ToString()); }

            // 2. 'throw ex;' versus 'throw;'. Compare the stack traces.
            try { try { A(); } catch (Exception ex) { throw ex; } }
            catch (Exception ex2) { Console.WriteLine("--- throw ex ---\n" + ex2.StackTrace); }
            try { try { A(); } catch { throw; } }
            catch (Exception ex3) { Console.WriteLine("--- throw ---\n" + ex3.StackTrace); }

            // 3. finally ALWAYS runs
            try { Console.WriteLine("try"); throw new Exception("x"); }
            catch (Exception) { Console.WriteLine("catch"); }
            finally { Console.WriteLine("finally"); }
            Console.WriteLine(WhatReturns());                     // what prints, and in which order?

            // 4. Your own exception type, and a filter
            try { throw new ToolNotFoundException(205); }
            catch (ToolNotFoundException ex) when (ex.Number > 200) { Console.WriteLine("big tool: " + ex.Message); }
            catch (ToolNotFoundException ex) { Console.WriteLine("small tool: " + ex.Message); }

            // 5. Which exception types do the common mistakes throw?
            Try(() => int.Parse("abc"));
            Try(() => { string s = null; return s.Length; });
            Try(() => (new int[3])[5]);
            Try(() => 10 / int.Parse("0"));
            Try(() => System.IO.File.ReadAllText("C:/nope/nothing.txt"));
        }

        static void A() { B(); }
        static void B() { C(); }
        static void C() { throw new InvalidOperationException("boom from C"); }

        static int WhatReturns() { try { return 1; } finally { Console.WriteLine("cleanup"); } }

        static void Try(Func<object> action)
        {
            try { action(); }
            catch (Exception ex) { Console.WriteLine(ex.GetType().Name + ": " + ex.Message); }
        }
    }
}
```

(`Try(...)` takes a **`Func<object>`**: "a method that takes nothing and returns something". The `() => ...` after it is a lambda. Lab 15 explains this fully.)

**Predict, run.** In part 2, what's different between the two stack traces? (Look for the line where `A` appears.)

**Break it.** Remove the `try` around part 1 and run. The program dies. Read the unhandled-exception message in the console. Then, in Visual Studio, press F5 (with the debugger) and watch where it stops.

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

**Type it** (`Lab10.cs`):

```csharp
using System;
using System.IO;

namespace DotNetGym
{
    class Noisy : IDisposable
    {
        readonly string _name;
        public Noisy(string name) { _name = name; Console.WriteLine("open  " + name); }
        public void Dispose() { Console.WriteLine("close " + _name); }
    }

    public static class Lab10
    {
        public static void Run()
        {
            string path = Path.Combine(Path.GetTempPath(), "gym.txt");

            // 1. Forget to release the file
            File.WriteAllText(path, "hello");
            var reader = new StreamReader(path);
            Console.WriteLine(reader.ReadLine());
            try { File.Delete(path); Console.WriteLine("deleted"); }
            catch (IOException ex) { Console.WriteLine("Cannot delete: " + ex.Message); }
            reader.Dispose();
            File.Delete(path);
            Console.WriteLine("deleted after Dispose");

            // 2. The same with 'using'
            File.WriteAllText(path, "hello");
            using (var r2 = new StreamReader(path)) { Console.WriteLine(r2.ReadLine()); }
            File.Delete(path);
            Console.WriteLine("deleted after using");

            // 3. using closes things in reverse order, even if an exception happens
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
        }
    }
}
```

**Predict.** Does the first `File.Delete` succeed? In part 3, in what order do `close A`, `close B`, `working` and `caught` appear?

**Break it.** Make `Noisy.Dispose` throw an exception and see what happens to the second `close`. Remove the `using` from part 2 and check whether Visual Studio's *Output* window or your antivirus complains.

**What you should now know.**

- Anything that opens a file, a connection (SQLite!), a socket or a lock is `IDisposable`. **If it has `Dispose`, wrap it in `using`.**
- Windows won't let you delete or overwrite a file that something still holds open. The error is an `IOException`, and in the Master Control Center it shows up as "database file in use" or a lock that never releases. Now you know why.
- `using` is `try { ... } finally { x.Dispose(); }` written compactly.
- Visual Studio's code analysis warns (CA2000) when you create a disposable and never dispose it. Take those warnings seriously.

**Explain back.** (1) What's the difference between memory the GC frees and a resource you must dispose? (2) Why did the first `Delete` fail? (3) Rewrite `using (var x = new Noisy("X")) { ... }` as a `try/finally` from memory.

---

*Labs 11 to 21 follow.*

## Lab 11. Text, files, encoding and culture

**Idea.** A string is a sequence of characters. A *file* is a sequence of bytes. An **encoding** is the rule that converts between them (UTF-8, UTF-16, ...). Read a file with the wrong rule and you get garbage (*mojibake*). **Culture** is a separate set of rules: how *this PC* writes numbers and dates (`1,5` or `1.5`). Both cause bugs that "work on my machine".

**Why you care.** Mastercam writes its XML reports in **UTF-16**. Your G-code files must be byte-exact. Your numbers come from files that don't know what country the PC is in.

**Type it** (`Lab11.cs`):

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
            string text = "\u00D8 0.500 \u00B1 .005";          // a diameter symbol and a plus-minus sign

            // 1. The same text as bytes, under different encodings
            var encodings = new Encoding[]
            {
                new UTF8Encoding(false), Encoding.Unicode, Encoding.ASCII, Encoding.GetEncoding(1252)
            };
            foreach (Encoding enc in encodings)
            {
                byte[] bytes = enc.GetBytes(text);
                Console.WriteLine(enc.EncodingName + ": " + bytes.Length + " bytes: " + BitConverter.ToString(bytes));
            }

            // 2. Write with one rule, read with another
            string path = Path.Combine(Path.GetTempPath(), "gym_enc.txt");
            File.WriteAllText(path, text, new UTF8Encoding(false));
            Console.WriteLine(File.ReadAllText(path, Encoding.UTF8));       // ?
            Console.WriteLine(File.ReadAllText(path, Encoding.ASCII));      // ?
            Console.WriteLine(File.ReadAllText(path, Encoding.GetEncoding(1252)));   // ?

            // 3. The BOM: a few bytes at the start that announce the encoding
            File.WriteAllText(path, text, Encoding.Unicode);
            byte[] raw = File.ReadAllBytes(path);
            Console.WriteLine(BitConverter.ToString(raw, 0, 6));            // FF-FE = UTF-16 BOM
            Console.WriteLine(File.ReadAllText(path));                       // how did it know?

            // 4. Culture: same number, different text
            double x = 1234.5;
            Console.WriteLine(x.ToString(CultureInfo.InvariantCulture));
            Console.WriteLine(x.ToString(new CultureInfo("de-DE")));
            Console.WriteLine(x.ToString("N2", new CultureInfo("fr-FR")));
            DateTime d = new DateTime(2026, 12, 12, 9, 5, 0);
            Console.WriteLine(d.ToString("yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture));
            Console.WriteLine(d.ToString("yyyy-mm-dd", CultureInfo.InvariantCulture));   // what's wrong here?

            // 5. Paths
            string p = Path.Combine("C:\\parts", "1234567.nc");
            Console.WriteLine(p);
            Console.WriteLine(Path.GetFileName(p) + " | " + Path.GetFileNameWithoutExtension(p) + " | " + Path.GetExtension(p));
            Console.WriteLine(Path.GetInvalidFileNameChars().Length);
        }
    }
}
```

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

**Step 3. Use it and interrogate it** (`Lab12.cs`):

```csharp
using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using System.Runtime.CompilerServices;
using Newtonsoft.Json;

namespace DotNetGym
{
    public static class Lab12
    {
        public static void Run()
        {
            // Fires only when the runtime's normal search for a DLL FAILS (you will see it in Step 4).
            AppDomain.CurrentDomain.AssemblyResolve += (s, e) =>
            {
                Console.WriteLine("  [resolve] runtime is looking for: " + e.Name);
                return null;                       // 'I can't help': let the normal search continue
            };

            UseJson();                             // the library is loaded when THIS method is compiled to machine code

            Assembly a = JsonAssembly();
            Console.WriteLine(a.FullName);
            Console.WriteLine(a.Location);

            Console.WriteLine("--- assemblies loaded right now ---");
            foreach (Assembly asm in AppDomain.CurrentDomain.GetAssemblies().OrderBy(x => x.GetName().Name))
                Console.WriteLine(asm.GetName().Name + " " + asm.GetName().Version + (asm.GlobalAssemblyCache ? "   [GAC]" : ""));
        }

        [MethodImpl(MethodImplOptions.NoInlining)]
        static Assembly JsonAssembly() { return typeof(JsonConvert).Assembly; }

        [MethodImpl(MethodImplOptions.NoInlining)]
        static void UseJson()
        {
            var tool = new { name = "T1", dia = 0.25, flutes = new[] { 2, 3 } };
            string json = JsonConvert.SerializeObject(tool, Formatting.Indented);
            Console.WriteLine(json);

            var back = JsonConvert.DeserializeObject<Dictionary<string, object>>(json);
            Console.WriteLine(back["name"] + " / " + back["dia"].GetType().Name);     // what type did dia come back as?
        }
    }
}
```

**Step 4. Break it on purpose** (the most important minute in this lab):

1. Build, then **delete `Newtonsoft.Json.dll` from `bin\Debug`**.
2. Double-click `DotNetGym.exe` and run Lab 12.
3. Read the exception: *"Could not load file or assembly 'Newtonsoft.Json, Version=13.0.0.0, Culture=neutral, PublicKeyToken=...'"* (a `FileNotFoundException`). That message is the runtime's **assembly binding** failing. It names the **exact version** it wanted.
4. Rebuild to restore the DLL.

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

**The buggy program** (`Lab13.cs`). It has four bugs. **Don't read the answers** until you've found each one using the debugger.

```csharp
using System;
using System.Collections.Generic;
using System.Linq;

namespace DotNetGym
{
    class Tool
    {
        public int Number; public string Name; public double Dia; public int Flutes;
        public Tool(int n, string name, double dia, int flutes) { Number = n; Name = name; Dia = dia; Flutes = flutes; }
    }

    public static class Lab13
    {
        static List<Tool> Load() => new List<Tool>
        {
            new Tool(1, "Drill",   0.2500, 0),
            new Tool(2, "Endmill", 0.5000, 4),
            new Tool(3, "Endmill", 0.1250, 3),
            new Tool(4, "Drill",   0.1875, 0),
        };

        public static void Run()
        {
            Bug1(); Bug2(); Bug3(); Bug4();
        }

        // Should print 0.2656 (the average of the four diameters)
        static void Bug1()
        {
            var tools = Load();
            double total = 0;
            for (int i = 1; i < tools.Count; i++) total += tools[i].Dia;
            Console.WriteLine("Average dia: " + total / tools.Count);
        }

        // Should print which tool is the endmill
        static void Bug2()
        {
            var tools = Load();
            var em = tools.FirstOrDefault(t => t.Name == "endmill");
            Console.WriteLine("Endmill is T" + em.Number);
        }

        // Should remove all drills
        static void Bug3()
        {
            var tools = Load();
            foreach (var t in tools)
                if (t.Name == "Drill") tools.Remove(t);
            Console.WriteLine("Left: " + tools.Count);
        }

        // Should print 50 (half the tools have flutes)
        static void Bug4()
        {
            var tools = Load();
            int withFlutes = tools.Count(t => t.Flutes > 0);
            Console.WriteLine("Percent with flutes: " + (withFlutes / tools.Count * 100) + "%");
        }
    }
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
- *Bug 2:* `"endmill"` is not `"Endmill"`; string comparison is case-sensitive, `FirstOrDefault` returned `null`, and `em.Number` crashed. Use `StringComparison.OrdinalIgnoreCase` and check for `null`.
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

```csharp
using System;
using System.Text;

namespace DotNetGym
{
    public static class TextTools
    {
        public static string Left(string s, int n)
            => string.IsNullOrEmpty(s) ? "" : (s.Length <= n ? s : s.Substring(0, n));

        public static bool TryParsePositive(string text, out int result)
        {
            result = 0;
            if (string.IsNullOrWhiteSpace(text)) return false;
            if (!int.TryParse(text.Trim(), out int n)) return false;
            if (n <= 0) return false;
            result = n;
            return true;
        }

        // You will write this one. It starts as a failing test.
        public static string Slugify(string s) { throw new NotImplementedException(); }
    }
}
```

**The tests** (`TextToolsTests.cs` in `DotNetGym.Tests`):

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

        [TestMethod]
        public void Left_Null_ReturnsEmpty()
        {
            Assert.AreEqual("", TextTools.Left(null, 3));
        }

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

        [TestMethod]
        public void Slugify_MixedText_BecomesLowerCaseWithDashes()
        {
            Assert.AreEqual("hello-world", TextTools.Slugify("  Hello   World "));
        }
    }
}
```

Run them: *Test, Test Explorer* (or **Ctrl+E, T**), then **Run All**. The `Slugify` test is **red** (failing) because the method throws. That's the point.

**Exercise (red, green, refactor).**

1. **Red.** Write two more `Slugify` tests *before* any code: `"A & B"` becomes `"a-b"`, and `""` (or `null`) becomes `""`. Run: all fail.
2. **Green.** Implement `Slugify` just enough to pass: trim, lowercase, replace each run of non-letter/digit characters with one dash, trim dashes. Run: all green.
3. **Refactor.** Tidy the code; run again. Still green? Safe.
4. **Make a test fail on purpose.** Change `s.Length <= n` to `s.Length < n` in `Left`; which test turns red? (That's how you know your tests can actually catch a mistake.)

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

**Type it** (`Lab15.cs`):

```csharp
using System;
using System.Collections.Generic;

namespace DotNetGym
{
    class FakeButton
    {
        public event EventHandler Click;                         // the event
        public void Press() { Click?.Invoke(this, EventArgs.Empty); }   // only the owner raises it
    }

    public static class Lab15
    {
        public static void Run()
        {
            // 1. Methods as values
            Func<int, int> square = x => x * x;
            Func<int, int, int> add = (a, b) => a + b;
            Action<string> say = Console.WriteLine;
            say(square(7).ToString());
            say(add(2, 3).ToString());

            // 2. Passing behaviour into a method
            Console.WriteLine(string.Join(", ", Apply(new[] { 1, 2, 3 }, x => x * 10)));

            // 3. Events: subscribe, raise, unsubscribe
            var button = new FakeButton();
            button.Click += (s, e) => Console.WriteLine("handler 1");
            button.Click += OnClick;
            button.Press();
            button.Click -= OnClick;
            Console.WriteLine("after unsubscribing:");
            button.Press();

            // 4. The closure trap
            var actions = new List<Action>();
            for (int i = 0; i < 3; i++) actions.Add(() => Console.WriteLine("i = " + i));
            foreach (var a in actions) a();                       // predict all three lines

            var fixedActions = new List<Action>();
            for (int i = 0; i < 3; i++) { int copy = i; fixedActions.Add(() => Console.WriteLine("copy = " + copy)); }
            foreach (var a in fixedActions) a();
        }

        static void OnClick(object sender, EventArgs e) { Console.WriteLine("handler 2 (a named method)"); }

        static List<int> Apply(int[] xs, Func<int, int> f)
        {
            var result = new List<int>();
            foreach (int x in xs) result.Add(f(x));
            return result;
        }
    }
}
```

**Predict.** What do the three ` i =  ` lines print? Python has the same trap with late-binding lambdas; JavaScript `var` loops have it too.

**Break it.** Raise the event with `Click(this, EventArgs.Empty)` and no subscribers: `NullReferenceException`. That's why we write `Click?.Invoke(...)`. Make a handler throw an exception and see that it travels back through `Press()` to the caller.

**What you should now know.**

- `Lab01.Run` (no parentheses) in the menu was a method stored as an `Action`. Same idea.
- A lambda **captures variables, not values**: all three actions shared the *same* `i`, which was `3` when they ran. A fresh variable per iteration (`copy`) fixes it.
- `+=` and `-=` subscribe and unsubscribe. Forgetting to unsubscribe from something long-lived keeps your object alive (a common leak).
- Every WinForms `button.Click += ...` in the Master Control Center tutorial is exactly this.

**Explain back.** (1) What's the difference between `Action` and `Func`? (2) Why does `event` stop outsiders from raising it? (3) Why did the first loop print `3` three times?

---

## Lab 16. Data binding: keeping a screen and its data in sync

**Idea.** Without binding, you copy values between your data and the controls by hand (`textBox.Text = person.Name;` and back again) and forget one direction. **Data binding** says *this control's property is tied to that data property*; the framework does the copying. For *changes in the data* to appear on screen, the data object must **announce** them, which is done with an event, `PropertyChanged`.

**The pattern in a console, no UI** (`Lab16.cs`, first half):

```csharp
using System;
using System.ComponentModel;

namespace DotNetGym
{
    class Person : INotifyPropertyChanged
    {
        string _name;
        public string Name
        {
            get { return _name; }
            set
            {
                if (_name == value) return;                   // no change: say nothing
                _name = value;
                PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(nameof(Name)));
            }
        }
        public event PropertyChangedEventHandler PropertyChanged;
    }

    public static class Lab16
    {
        public static void Run()
        {
            var p = new Person();
            p.PropertyChanged += (s, e) =>
                Console.WriteLine("UI would now re-read '" + e.PropertyName + "' = " + ((Person)s).Name);

            p.Name = "Sam";       // ?
            p.Name = "Sam";       // ?  why no second message?
            p.Name = "Alex";      // ?
        }
    }
}
```

That is *all* data binding is: an event (Lab 15) raised from a property setter. A bound control subscribes to `PropertyChanged` and refreshes itself.

**With a real window.** Add references (*Add Reference, Assemblies, Framework*) to `System.Windows.Forms` and `System.Drawing`, put `[STAThread]` above `static void Main()` in `Program.cs`, and add this second half:

```csharp
using System.ComponentModel;
using System.Drawing;
using System.Windows.Forms;

namespace DotNetGym
{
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
            Text = "Data binding lab";
            Width = 520; Height = 380;

            var person = new Person { Name = "Sam" };
            var tools = new BindingList<ToolRow>
            {
                new ToolRow { Number = 1, Name = "Drill",   Dia = 0.25 },
                new ToolRow { Number = 2, Name = "Endmill", Dia = 0.50 },
            };

            var grid = new DataGridView { Dock = DockStyle.Fill, DataSource = tools };

            var box = new TextBox { Dock = DockStyle.Top };
            box.DataBindings.Add("Text", person, "Name");            // (control property, data object, data property)

            var label = new Label { Dock = DockStyle.Top, Height = 30 };
            label.DataBindings.Add("Text", person, "Name");

            var add = new Button { Text = "Add a tool in code", Dock = DockStyle.Bottom };
            add.Click += (s, e) => tools.Add(new ToolRow { Number = tools.Count + 1, Name = "New", Dia = 0.1 });

            var rename = new Button { Text = "Set person.Name in code", Dock = DockStyle.Bottom };
            rename.Click += (s, e) => person.Name = "Set by code " + DateTime.Now.Second;

            Controls.Add(grid); Controls.Add(label); Controls.Add(box); Controls.Add(add); Controls.Add(rename);
        }
    }
}
```

Show it from `Lab16.Run()` with `Application.EnableVisualStyles(); Application.Run(new BindingForm());`.

**Try.** Type in the TextBox and press Tab: the label updates (control to data to label). Click *Set person.Name in code*: the box *and* the label update (data to controls: `PropertyChanged` at work). Click *Add a tool in code*: the grid grows, because `BindingList<T>` announces additions the same way. Edit a diameter cell in the grid, then check the `tools` list in a debugger: the underlying object changed.

**Break it.** Change `ToolRow`'s `Name` property to a public *field* (`public string Name;`) and rerun. The column vanishes. Remove `INotifyPropertyChanged` from `Person` (keep the setter): the label stops updating when you set the name in code.

**What you should now know.**

- Data binding = a *subscription* to a change notification, plus automatic copying. It's your Lab 15 event wearing a framework.
- A list used as a grid's data source should be a `BindingList<T>` (or implement the equivalent) so adds and removes show up.
- Bound members must be **properties**.
- In the Master Control Center tutorial, option 2 in F5 ("set `grid.DataSource`") is this lab.

**Explain back.** (1) What does a bound label subscribe to? (2) Why didn't the second `p.Name = "Sam"` print anything, and why is that good? (3) Why must `ToolRow.Name` be a property?

---

*Labs 17 to 21 follow.*

## Lab 17. Async and threads: don't freeze the window

**Idea.** A Windows program has one **UI thread** that draws the window and handles clicks. If a click handler does 3 seconds of work on that thread, the window is dead for 3 seconds. `async`/`await` lets a method *wait for something without holding the UI thread*; `Task.Run` runs work on a **different thread**.

**Compared to what you know.** Python's `asyncio` and JavaScript's `async/await` + promises. The syntax is nearly identical. The big difference from JavaScript: C# has real threads, so `Task.Run` really runs in parallel.

**Part 1: console** (`Lab17.cs`):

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

            var t = Task.Run(() =>
            {
                Thread.Sleep(500);
                return Thread.CurrentThread.ManagedThreadId;
            });
            Console.WriteLine("worker thread: " + t.Result);            // .Result waits for it

            Console.WriteLine(SlowAdd(2, 3).GetAwaiter().GetResult());
        }

        static async Task<int> SlowAdd(int a, int b)
        {
            await Task.Delay(1000);          // 'wait here, but let the thread do other things'
            return a + b;
        }
    }
}
```

**Part 2: a window that does and doesn't freeze.** (Needs the `System.Windows.Forms` reference from Lab 16.)

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace DotNetGym
{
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

            var freeze = new Button { Text = "Freeze the UI for 3 s", Dock = DockStyle.Top };
            freeze.Click += (s, e) => Thread.Sleep(3000);

            var wait = new Button { Text = "await Task.Delay(3 s)", Dock = DockStyle.Top };
            wait.Click += async (s, e) =>
            {
                wait.Enabled = false;
                await Task.Delay(3000);                       // the UI keeps running
                wait.Enabled = true;
            };

            var work = new Button { Text = "Work on another thread", Dock = DockStyle.Top };
            work.Click += async (s, e) =>
            {
                _result.Text = "working...";
                int answer = await Task.Run(() => { Thread.Sleep(3000); return 42; });
                _result.Text = "result: " + answer;            // back on the UI thread here
            };

            Controls.Add(_result); Controls.Add(_ticks);
            Controls.Add(work); Controls.Add(wait); Controls.Add(freeze);
        }
    }
}
```

Show it with `Application.Run(new AsyncForm())` (after `[STAThread]` and `EnableVisualStyles`, as in Lab 16).

**Try.** Click each button and watch the heartbeat. Which one stops it?

**Break it.**

- Inside the `Task.Run` lambda, write `_result.Text = "from worker";`. Read the exception (*Cross-thread operation not valid*). Only the UI thread may touch controls. The fix: finish the work on the worker, return the value, and set the label *after* `await` (as the code already does), or use `_result.Invoke((Action)(() => ...))`.
- (Careful: you'll have to stop it from Visual Studio.) Add a button whose handler is `async Task Foo() { await Task.Delay(100); }` called as `Foo().Wait();` The UI **deadlocks**: `Wait()` holds the UI thread while `await` tries to come back to it. Never block on async work from the UI thread.

**What you should now know.**

- `await` doesn't block: the method *pauses*, the thread goes back to its work, and the method resumes (on the UI thread, if it started there) when the awaited work finishes.
- `Task.Run` is for CPU or blocking work (a database call, a big file). Don't use it for things that are already async.
- `async void` is only for event handlers. Everywhere else return `Task` or `Task<T>`, or exceptions get lost.
- **For Mastercam:** the SDK must be called from Mastercam's main thread, so *never* call it inside `Task.Run`. Reading data first and then handing the plain copy to a worker is fine.

**Explain back.** (1) Why did `Thread.Sleep` freeze the heartbeat but `await Task.Delay` didn't? (2) Why can't a worker thread set `_result.Text`? (3) What would you do for a 10-second database save in the Master Control Center?

---

## Lab 18. Generics and reflection

**Idea.** *Generics* let you write code once for **any type** (`List<T>` you've used since Lab 5). *Reflection* lets a program **inspect itself**: list an object's properties, read their values, read attributes, call methods by name. It's how serializers like Newtonsoft.Json work, and how you explore an SDK you have no documentation for.

**Type it** (`Lab18.cs`):

```csharp
using System;
using System.Reflection;

namespace DotNetGym
{
    [AttributeUsage(AttributeTargets.Property)]
    class LabelAttribute : Attribute
    {
        public string Text { get; }
        public LabelAttribute(string text) { Text = text; }
    }

    class Part
    {
        [Label("Part number")] public string PartNumber { get; set; } = "1234567";
        public int Rev { get; set; } = 2;
        public string Description => "Bracket";          // read-only property
    }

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
            // Generics
            Console.WriteLine(new Box<int>(5));
            Console.WriteLine(new Box<string>("hi"));
            Console.WriteLine(Max(3, 9));
            Console.WriteLine(Max("apple", "pear"));
            // Console.WriteLine(Max(new object(), new object()));   // un-comment: why not?

            // Reflection: the program inspects an object it knows nothing about at compile time
            object o = new Part();
            foreach (PropertyInfo p in o.GetType().GetProperties())
            {
                var label = p.GetCustomAttribute<LabelAttribute>();
                Console.WriteLine((label != null ? label.Text : p.Name)
                                  + " = " + p.GetValue(o, null)
                                  + "   (" + p.PropertyType.Name + ", can write: " + p.CanWrite + ")");
            }

            // Call a method by NAME, found at run time
            MethodInfo m = typeof(string).GetMethod("ToUpper", Type.EmptyTypes);
            Console.WriteLine(m.Invoke("hello", null));

            // Create an object from a type
            object made = Activator.CreateInstance(typeof(Part));
            Console.WriteLine(made.GetType().FullName);
        }
    }
}
```

**Exercise.** Write `static string Dump(object o)` that prints every public property as `Name = value`, and goes one level deeper into nested objects. This is the **ObjectDumper** from Part M of the Master Control Center tutorial: after this lab you can write it yourself, and you'll use it to explore the Mastercam API.

**What you should now know.**

- `where T : IComparable<T>` is a **constraint**: "T must be something that can compare itself". It's why `Max(3, 9)` works but `Max(object, object)` doesn't compile.
- An **attribute** (`[Label("...")]`) is a tag attached to a class or member. It does nothing by itself; reflection (or a framework) reads it and acts. `[TestMethod]` from Lab 14 is one.
- Reflection is slower and unchecked by the compiler (a misspelled name fails at **run time**). Use it for exploring and tooling, not for ordinary logic.

**Explain back.** (1) What does `<T>` let you avoid writing? (2) How did `foreach` list the properties of an object whose type it didn't know? (3) Where would you use reflection in an SDK you can't read the docs for?

---

## Lab 19. A window you build yourself

**Idea.** In WinForms a window is a `Form`; everything on it is a *control*; you react to *events* (Lab 15) and read *properties* (Lab 7). A dialog is a form you open with `ShowDialog()` that hands back an answer.

**Type it** (`Lab19.cs`; needs the `System.Windows.Forms` and `System.Drawing` references):

```csharp
using System;
using System.Drawing;
using System.Windows.Forms;

namespace DotNetGym
{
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
            AcceptButton = ok; CancelButton = cancel;           // Enter and Esc

            Controls.Add(_box); Controls.Add(bottom);
        }
    }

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
            ask.Click += (s, e) =>
            {
                using (var dlg = new AskDialog("Your name?"))
                {
                    if (dlg.ShowDialog(this) == DialogResult.OK && dlg.Answer.Length > 0)
                        _tag.Text = "HELLO my name is " + dlg.Answer;
                }
            };
            FormClosing += (s, e) =>
            {
                var answer = MessageBox.Show("Close the name tag?", "Confirm", MessageBoxButtons.YesNo);
                if (answer == DialogResult.No) e.Cancel = true;        // cancel the closing
            };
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

**Type it** (`Lab20.cs`):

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

                using (var cmd = conn.CreateCommand())
                {
                    cmd.CommandText = "SELECT num, name, dia FROM tools ORDER BY num";
                    using (var r = cmd.ExecuteReader())
                        while (r.Read())
                            Console.WriteLine(r.GetInt32(0) + " " + r.GetString(1) + " " + r.GetDouble(2));
                }

                // SQL injection: text becomes CODE when you glue it into the SQL
                string input = "x' OR '1'='1";
                Console.WriteLine("unsafe rows: " + CountRows(conn, "SELECT * FROM tools WHERE name = '" + input + "'"));
                Console.WriteLine("safe rows:   " + CountRows(conn, "SELECT * FROM tools WHERE name = ?", input));

                // Transactions: all or nothing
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

**Predict.** How many rows does the *unsafe* query return for `x' OR '1'='1`? What does the transaction leave behind when the second insert fails?

**Break it.** Remove `tx.Commit();` and run: what's the row count? Change the connection string to a **file** (`Data Source=C:\temp\gym.db`), run twice, then try to delete the file while the program is running. (Lab 10 again.)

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
2. **Validate.** Collect messages in a `List<string>` with the **line number**, like `[line 4] Non-numeric diameter 'abc'.`. Expect these: line 3 missing TA, line 4 bad diameter, line 5 bad tool number, line 6 negative diameter, line 7 duplicate TA with different diameter... no: same TA `TA0102` reused with the same tool details is fine, so decide your own rule and write it down.
3. **Group.** With LINQ, print tool count and average diameter per type, sorted by type.
4. **Store.** Save the good tools two ways: (a) as JSON with Newtonsoft; (b) into a SQLite **file** with parameters and one transaction. Load them back and check they match.
5. **Guard.** Make the file-saving part use the **check-out idea**: copy the database to a temp folder, work on the copy, copy it back with a temp-then-move, using a `FileLock` like Part L's (read the lock code, then write your own version).
6. **Test.** In `DotNetGym.Tests`, write tests for: the parser on each bad line; the validator's messages; and the grouping (average diameter of the endmills). Add at least one `DataRow` test.
7. **Debug.** Introduce a bug on purpose (start your loop at `1`), let a test catch it, then find it using only a breakpoint and the Watch window.
8. **Explain.** In `gym-notes.md`, write a paragraph answering: *Which lines of this program are "parse", which are "store", which are "output", and what would have to change to read the tools from a different source?* (That is exactly the `IPartSource` question from the real app.)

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
