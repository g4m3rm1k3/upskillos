# Rebuilding the Master Control Center as a Mastercam Add-In

*A C# / .NET tutorial built around your own code*

## 0. Read this first

This tutorial takes the single-file Python/PySide6 app you shared and shows, piece by piece, how each part becomes C# running inside Mastercam. Every concept is tied to a function you already wrote (`modify_xml`, `Tool.from_xml`, `regroup_operations_by_subprogram`, `GenerateDialog`, `_open_db`, `color()` and so on), so when you open your *newest* version at work you can find the equivalent piece and apply the same pattern.

**Honest limits, so you are not surprised:**

- I have only seen this one file. I have not seen `db.py`, `balloon_tab.py`, your templates, or your newest features. Where those matter I describe the pattern and you apply it.
- Mastercam SDK class and member names change between Mastercam versions. Anything marked **⚠ Verify** is from memory; confirm it in IntelliSense, the Object Browser, or the SDK help file on your work machine.
- Add-ins run on **.NET Framework 4.8** (not modern .NET 8) for current Mastercam releases. Confirm for your version. All code here targets that.

**Before you start.** This tutorial assumes you've done the **.NET Gym** (the companion file): types, `out` and `TryParse`, `null`, collections, LINQ, classes and references, interfaces, exceptions, `using`, encodings, NuGet, the debugger, unit tests, events, data binding, `async`, reflection, WinForms and SQLite. Where a section leans on one of those ideas, it names the Gym lab in brackets, like *(Gym 10)*. If a section loses you, do that lab first.

**Suggested path:**

1. Part A (big picture): 15 minutes.
2. Part B (setup + Hello World inside Mastercam): do this *before* anything else, so you have a working loop.
3. Part C (C# for a Python programmer): read once, come back as reference.
4. Parts D to I: port one layer at a time, bottom up.
5. Part J is the step-by-step procedure for your real newest version. Part K is a glossary of the .NET things that usually confuse Python people.
6. Part L builds the new storage (a database file per part, plus a master). Part M replaces the XML report with direct Mastercam API calls (Phase 2). Part N is how to keep learning .NET on your own. Part O covers the rest of the app: balloons, PDFs and Excel.

**How to work through any code block here.** Don't type a whole class and then build. Use the staircase from Gym Lab 0: type the class with its properties only, build, then add one method at a time, building and running the harness (Part D7) after each. When a block is long, the sub-headings and comments are the seams to stop at.

---

# Part A. The big picture

## A1. What your app is today

Your file is really four programs glued together:

| Layer | Where it lives in your Python | What it does |
| --- | --- | --- |
| **Startup guard** | top of file (`executables`, version check, `SystemExit`) | Blocks old versions and wrong folders |
| **Domain + parsing** | `Holder`, `Assembly`, `Tool`, `Operation`, `Sequence`, `Part`, `modify_xml`, `parse_mastercam_xml` | Turns the Mastercam XML report into objects and validates it |
| **Outputs** | `color()` (HTML coloring book), Jinja2 MPB templates, `to_dict()` JSON | Produces files for the shop floor |
| **UI + persistence** | PySide6 dialogs, `get_db()`, SQLite (`db.py`) | Lets people edit, browse and save |

The most important design fact: **your `to_dict()` JSON is already the contract between layers.** `color()` only reads that dict, and the templates read the same data. That makes your port much safer, because you can compare Python output to C# output file by file (Part J).

## A2. What a Mastercam add-in is

A Mastercam add-in (the SDK calls it a *NetHook*) is a **.NET DLL that Mastercam loads into its own process**. Mastercam calls two methods on your entry class: `Init` (when loaded) and `Run` (when the user launches it). Everything else, forms, parsing, database, is just normal C# that you call from `Run`.

That has one big consequence: **your code is now a guest inside `Mastercam.exe`.** Your Python app could crash, call `SystemExit`, or `os.chdir()` freely because it was its own process. As a guest you cannot (see A5).

## A3. Target architecture

Split the solution so most of your code does **not** reference Mastercam at all:

```
MCC.sln
 |- MCC.Core      class library (net48)  models, XML parser, validation,
 |                                       templates, SQLite, JSON.  NO Mastercam references.
 |- MCC.AddIn     class library (net48)  Mastercam SDK template. Entry class + WinForms UI.
 |                                       References MCC.Core and the Mastercam DLLs.
 |- MCC.Harness   console app (net48)    Runs MCC.Core against saved XML files.
                                         No Mastercam needed.
```

Why this matters:

- **You can develop and test 80% of the work at home (or at your desk) without launching Mastercam.** Run the harness against saved XML reports, compare to your Python output, repeat.
- Mastercam locks the add-in DLL while it is running, so every rebuild means restarting Mastercam. The harness avoids that for logic changes.
- When Mastercam changes versions, only `MCC.AddIn` needs touching.

This mirrors what you already did informally: `parse_mastercam_xml` has no UI in it, and that is exactly what goes in Core.

## A4. Migration strategy: two phases

Your parser reads an **XML report** that Mastercam writes (fields like `TPLANE-PLANE`, `OTI-FPT`, `NCFILE-NAME`, `spAssembly`, `TOOLPATH-GROUP-NAME`). Those are *report template* fields. The Mastercam SDK exposes operations, tools and toolpath groups as objects, but **it may not expose every one of those report fields under the same name**.

So do it in two phases:

- **Phase 1 (recommended first): same data source, new host.** The add-in still reads the newest XML from the Shared Mastercam folder exactly like `_auto_load` does. You port the parser as-is. The result: a working add-in quickly, with identical behaviour to your Python app.
- **Phase 2 (optional, later): replace XML with the API.** Once Phase 1 works, replace pieces one at a time with direct SDK calls (current file name, selected operations, tool numbers) where the SDK gives you the field. Keep the XML path for anything the API doesn't expose. Because the rest of your code only sees `Part`, swapping the source is a small change.

Don't start with Phase 2. It is tempting, and it is how ports stall.

## A5. Six rules of living in someone else's process

1. **Never kill the process.** No `Environment.Exit`, no unhandled exceptions escaping `Run`. Your Python version does `raise SystemExit(...)` when the version is wrong. In an add-in that would close Mastercam with the user's unsaved work. Show a message and return from `Run` instead.
2. **Catch everything at the boundary.** Every public entry point (`Init`, `Run`, every button click handler) gets a try/catch that logs and shows a message (Part I).
3. **Mastercam API calls must happen on the main thread.** Don't touch the SDK inside `Task.Run` or background threads. Database and file work can go to a background thread; Mastercam calls cannot.
4. **Your dependencies share a process with Mastercam's.** If Mastercam already loaded a different version of a library (Newtonsoft.Json is the classic), you can get version-conflict errors. Check Mastercam's install folder when you add NuGet packages.
5. **Don't change process-wide state.** `os.chdir()` in `_save_cbook` and relying on `os.getcwd()` in your startup check both break here: the working directory belongs to Mastercam. Always use absolute paths.
6. **The DLL is locked while Mastercam is running.** Close Mastercam to rebuild. That is why the harness exists.

---

# Part B. Setup, and a working Hello World

Do this first. A tiny add-in that opens a form from Mastercam proves your whole toolchain.

## B1. Install

1. **Visual Studio 2022** (Community is fine for learning; check your company licence for work use). Workload: **.NET desktop development**. This includes the .NET Framework 4.8 targeting pack.
2. **Mastercam SDK** for your Mastercam version. ⚠ Verify where your company gets it (Mastercam Resource Center / developer portal / reseller). It installs Visual Studio project templates and a help file. Install it *after* Visual Studio so the templates register.
3. Mastercam itself installed on the same machine (the template references DLLs in its install folder).

## B2. Create the add-in project

1. Visual Studio, *Create a new project*, search for **Mastercam** and pick the C# add-in template. ⚠ Verify the exact template name.
2. Name the solution `MCC` and the project `MCC.AddIn`.
3. Confirm the target framework is **.NET Framework 4.8** and the platform is **x64** (Mastercam is 64-bit; an "Any CPU" build flagged *Prefer 32-bit* will fail to load).
4. Look at the references the template added (`Mastercam.*.dll`). In each reference's properties, **Copy Local = False**. Mastercam already has these loaded; shipping your own copies causes confusing conflicts.
5. Add two more projects to the solution: *Class Library (.NET Framework)* named `MCC.Core`, and *Console App (.NET Framework)* named `MCC.Harness`. Add project references: AddIn to Core, Harness to Core. (*Right-click the project, Add, Reference, Projects*, tick the other project.)

What a **project reference** does: when you build `MCC.AddIn`, Visual Studio builds `MCC.Core` first and copies `MCC.Core.dll` next to `MCC.AddIn.dll`, the same way NuGet copied `Newtonsoft.Json.dll` in Gym Lab 12. The arrows only go one way. **Core must never reference AddIn or the Mastercam DLLs**: that's what keeps it testable without Mastercam (A3). If you ever find yourself adding a Mastercam reference to Core, the code you're writing belongs in AddIn.

In each `.csproj`, tell the compiler to use a modern C# language version. The default for net48 is C# 7.3, which lacks things this tutorial uses, like `using var` and switch expressions. To edit it, right-click the project, *Edit Project File* (or *Unload Project*, then *Edit*), and add inside the top `<Project>` element:

```xml
<PropertyGroup>
  <LangVersion>latest</LangVersion>
</PropertyGroup>
```

Newer *syntax* works on .NET Framework, but a few features that need newer *runtime* support don't (default interface methods, for example). If the compiler says a feature "is not supported by the target runtime", that's what happened: write it the older way.

## B3. The entry class

The template generates something like this (names vary by SDK version, **⚠ Verify**: older SDKs use `NetHook3App`, newer use `NetHookApp`; keep what the template gives you):

```csharp
using System;
using System.Windows.Forms;
using Mastercam.App;
using Mastercam.App.Types;

namespace MCC.AddIn
{
    public class MccApp : NetHookApp
    {
        // Called when Mastercam loads the add-in. Keep it light and never block here.
        public override MCamReturn Init(int param)
        {
            return MCamReturn.NoErrors;
        }

        // Called when the user runs the add-in (Alt+C, or a ribbon button).
        public override MCamReturn Run(int param)
        {
            try
            {
                using (var form = new MainForm())
                {
                    form.ShowDialog();   // modal: Mastercam waits until closed
                }
            }
            catch (Exception ex)
            {
                MessageBox.Show("MCC failed:\n" + ex, "MCC");
            }
            return MCamReturn.NoErrors;
        }
    }
}
```

Translation to your Python mental model:

- `class MccApp : NetHookApp` means "inherit from". It's `class MccApp(NetHookApp):`.
- `override` is required in C# when you replace a base-class method (Python lets you just redefine it).
- `Init`/`Run` are your `if __name__ == "__main__": main()`. There is no `QApplication(sys.argv)` and no `app.exec()`: **Mastercam already owns the Windows message loop**, so you just show a form. (In the Gym you called `Application.Run(form)` yourself, because a console app has no message loop. Here you **must not**: Mastercam's is already running.)
- `MCamReturn` is how you tell Mastercam how it went. Return `NoErrors` even after you've caught and shown an error, because you handled it. The other values are for telling Mastercam itself that something failed. **⚠ Verify** the names in IntelliSense.
- `catch (Exception ex)` around everything is rule 2 from A5. `"MCC failed:\n" + ex` shows the whole `ToString()`: type, message *and* stack trace (Gym 9). That's ugly for users, but exactly what you need while building. Part I5 replaces it with a friendlier version that logs the details.
- `using (var form = ...)` disposes the form when it closes (Gym 10). A form holds a Windows window handle, and a Mastercam session can run your add-in hundreds of times.

A minimal `MainForm`:

```csharp
using System.Windows.Forms;

namespace MCC.AddIn
{
    public class MainForm : Form
    {
        public MainForm()
        {
            Text = "Master Control Center";
            Width = 900; Height = 600;
            var btn = new Button { Text = "Hello", Dock = DockStyle.Top };
            btn.Click += (s, e) => MessageBox.Show("Hello from inside Mastercam");
            Controls.Add(btn);
        }
    }
}
```

`btn.Click += ...` is the C# version of `btn.clicked.connect(...)`. (More in Part C and Part F.)

## B4. Build, load, run

1. Build (x64, Debug).
2. Make Mastercam able to find the DLL. ⚠ Verify for your version: the template usually sets the build output to a folder Mastercam scans (often a `chooks` folder under the Mastercam install, which needs admin rights to write) or documents another location. Follow the template's README.
3. Start Mastercam, press **Alt+C** (*Run User Application*), pick your DLL. Your form should appear.

**If it doesn't load**, check these in order. Each one is a thing you saw in the Gym:

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| "is not a valid application" / `BadImageFormatException` | built as 32-bit or *Prefer 32-bit* is ticked | platform **x64** (B2 step 3) |
| "Could not load file or assembly 'MCC.Core'" | `MCC.Core.dll` isn't beside `MCC.AddIn.dll` in the folder Mastercam loads from | copy the whole output folder, not just the add-in DLL (Gym 12) |
| "Could not load file or assembly 'Mastercam...'" with another version | you shipped a copy of a Mastercam DLL | **Copy Local = False** on every Mastercam reference |
| Nothing happens, or "operation not supported" on a DLL copied from a network share or email | Windows has *blocked* the downloaded file | right-click the DLL, *Properties*, tick **Unblock** |
| Your changes don't show up | Mastercam loaded an older copy | close Mastercam, rebuild, check the file date in the load folder (rule 6 in A5) |

## B5. Debugging loop (the most valuable five minutes in this document)

- Easiest: project **Properties, Debug, Start external program** = `Mastercam.exe`. Press F5; Mastercam starts under the debugger.
- Or start Mastercam yourself, then in Visual Studio **Debug, Attach to Process**, choose `Mastercam.exe`, type **Managed (.NET Framework)**.
- Set a breakpoint in `Run`, trigger the add-in, and you are stepping through your own code inside Mastercam.
- If breakpoints show as hollow circles, the DLL Mastercam loaded isn't the one you built (stale copy in the load folder) or symbols (.pdb) are missing next to it.

Add a tiny file logger now, because `print()` has nowhere to go inside Mastercam:

```csharp
using System;
using System.IO;

public static class Log
{
    static readonly string Path_ = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "MCC", "mcc.log");

    public static void Info(string msg) => Write("INFO " + msg);
    public static void Error(Exception ex) => Write("ERROR " + ex);

    static void Write(string line)
    {
        try
        {
            Directory.CreateDirectory(Path.GetDirectoryName(Path_));
            File.AppendAllText(Path_, DateTime.Now.ToString("s") + " " + line + Environment.NewLine);
        }
        catch { /* logging must never crash the host */ }
    }
}
```

Reading it:

- The field is called `Path_`, not `Path`, because a member named `Path` would hide the `System.IO.Path` class inside `Log`. `Path.Combine` would then mean "the field's `Combine`" and fail to compile.
- `static readonly`: one value for the whole program, computed the first time `Log` is used, and never changed afterwards.
- `LocalApplicationData` is your per-user app-data folder, so the log is at `%LOCALAPPDATA%\MCC\mcc.log`. Paste that into Explorer's address bar to open it. It's always writable, unlike the Mastercam install folder.
- `Directory.CreateDirectory` does nothing if the folder already exists, so it's safe to call every time. `File.AppendAllText` opens, appends and **closes** the file in one call, so no handle stays open (Gym 10).
- `DateTime.Now.ToString("s")` is a sortable timestamp, `2026-12-13T09:05:00`.
- The empty `catch { }` is the one place where swallowing every error is right. If the log can't be written (disk full, file locked), the logger must not be the thing that takes Mastercam down.

**Prove it works.** Add `Log.Info("Init");` to `Init`, `Log.Info("Run");` as the first line of `Run`, and `Log.Error(ex);` inside the `catch`. Rebuild, run the add-in twice, and open the log. You should see one `Init` and two `Run` lines. Then make the form throw on purpose (`throw new Exception("test");` in its constructor) and confirm the full stack trace lands in the log. Remove it afterwards.

**Checkpoint:** you can press F5, run your add-in, hit a breakpoint, and see a form. Do not continue until this works.

---

# Part C. C# for a Python programmer

The fastest way to learn C# when you already know Python is to **see your own lines translated**. Keep this part open as a reference.

**The `using` lines these snippets need.** A red squiggle under a name that's spelled right usually means a missing `using` (error CS0246 or CS0103). Hover over the name and press **Ctrl+.**, and Visual Studio offers to add it.

| You use | Add |
| --- | --- |
| `List<T>`, `Dictionary<K,V>` | `using System.Collections.Generic;` |
| `.Select`, `.Where`, `.ToList` ... | `using System.Linq;` |
| `XDocument`, `XElement` | `using System.Xml.Linq;` (and a reference to `System.Xml.Linq`, there by default) |
| `XmlException` | `using System.Xml;` |
| `File`, `Path`, `StreamWriter` | `using System.IO;` |
| `UTF8Encoding`, `StringBuilder` | `using System.Text;` |
| `Regex` | `using System.Text.RegularExpressions;` |
| `CultureInfo`, `NumberStyles` | `using System.Globalization;` |

## C1. The five big differences

1. **Static types.** Every variable has a type known at compile time. `int n = 5;` `string s = "a";` Or use `var`, which means "infer the type" (it is *not* dynamic; once inferred it is fixed). In your Python, `op` is sometimes an int and sometimes the string `"A"` (`old_op, op = op, "A"` in `modify_xml`). In C# that is a compile error, so you will use two variables.
2. **Braces and semicolons**, not indentation. Whitespace is cosmetic.
3. **Everything lives in a class** inside a **namespace**. No loose functions; use `static` methods in a `static class`.
4. **Compile step.** Errors show up as red squiggles before you run. This is a gift: it catches the typo-class of bug that `dict.get("A")` hides in Python.
5. **`null` instead of `None`**, and strings/lists are **not** falsy. `if not text:` becomes `if (string.IsNullOrEmpty(text))`.

## C2. Side-by-side, from your own code

**Variables and collections**

```python
errors = []
errors.append(f"[TOOL {tool.number}] Missing coolant")
ops = {}                       # Dict[str, List[Operation]]
ops.setdefault(prog, []).append(op)
```

```csharp
var errors = new List<string>();
errors.Add($"[TOOL {tool.Number}] Missing coolant");
var ops = new Dictionary<string, List<Operation>>();
if (!ops.TryGetValue(prog, out var list)) { list = new List<Operation>(); ops[prog] = list; }
list.Add(op);
```

`$"...{x}..."` is an f-string. `TryGetValue(key, out var value)` is `dict.get` with a success flag: it returns `true/false` and fills `value` through the `out` parameter (Gym 3).

Walking through the `setdefault` line: if `prog` isn't in `ops` yet, `TryGetValue` returns `false`, the `!` makes the `if` run, and the block makes an empty list and stores it under `prog`. Either way `list` now holds *the* list for `prog`. It's the same object that's inside the dictionary (Gym 7), so `list.Add(op)` adds to the dictionary's list. Note that a variable declared with `out var` inside an `if` condition stays usable *after* the `if`. That's why `list.Add(op)` on the next line compiles.

**Dict `.get` with default**

```python
version = executables.get("cbook", "0.1")
```

```csharp
string version = executables.TryGetValue("cbook", out var v) ? v : "0.1";
```

`cond ? a : b` is the ternary (`a if cond else b`).

**Classes (your dataclasses)**

```python
@dataclass
class Holder:
    catalog: str = ""
    name: str = ""
```

```csharp
public class Holder
{
    public string Catalog { get; set; } = "";
    public string Name    { get; set; } = "";
}
```

`{ get; set; }` makes a **property**: looks like a field, can later grow logic. Use properties for everything public. Naming convention: **PascalCase** for classes, methods, properties; camelCase for locals and parameters.

**Optional values**

```python
A: Optional[str] = None
```

```csharp
public string A { get; set; }          // reference types can already be null
public int? Count { get; set; }        // value types need ? to allow null
```

**`@classmethod from_xml`** becomes a **static factory method**:

```csharp
public static Holder FromXml(XElement xml) { ... return new Holder { Name = ... }; }
```

`new Holder { Name = "x" }` is an *object initializer*: construct and set properties in one go.

**Loops and comprehensions (LINQ)**

```python
comments = [op.get("comment", "").strip() for op in op_list if op.get("comment", "").strip()]
```

```csharp
var comments = opList
    .Select(op => (op.Comment ?? "").Trim())
    .Where(c => c.Length > 0)
    .ToList();
```

Add `using System.Linq;`. `x => expr` is a lambda (`lambda x: expr`). LINQ methods you will use constantly: `Select` (map), `Where` (filter), `Any`, `All`, `First`, `FirstOrDefault`, `OrderBy`, `GroupBy`, `Distinct`, `ToList`, `ToDictionary`.

```python
for i, seq in enumerate(part.sequences):
    if i < len(part.sequences) - 1:
        seq.next = part.sequences[i + 1].number
```

```csharp
for (int i = 0; i < part.Sequences.Count; i++)
{
    if (i < part.Sequences.Count - 1)
        part.Sequences[i].Next = part.Sequences[i + 1].Number;
}
```

`len(x)` is `x.Count` for lists, `x.Length` for arrays and strings.

**Exceptions**

```python
try:
    tree = ET.parse(xml_path)
except ET.ParseError as e:
    raise RuntimeError(f"XML parse error in '{xml_path.name}': {e}") from e
```

```csharp
try { doc = XDocument.Load(xmlPath); }
catch (XmlException e)
{
    throw new InvalidOperationException($"XML parse error in '{Path.GetFileName(xmlPath)}': {e.Message}", e);
}
```

The second constructor argument `e` is the "from e" (inner exception). To re-throw while keeping the stack trace, write bare `throw;`, never `throw e;`.

**Files**

```python
with open(path, "w", encoding="utf-8") as f:
    f.write(text)
```

```csharp
File.WriteAllText(path, text, new UTF8Encoding(false));   // false = no BOM
```

For streams use a `using` block: `using (var w = new StreamWriter(path)) { ... }`. `using` is `with`: it guarantees `Dispose()` (closing the file) when the block ends.

**Paths**

```python
Path(folder) / f"{part_number}.html"
```

```csharp
Path.Combine(folder, partNumber + ".html")
```

**Regex**

```python
m = re.search(r"A-?\d+(?:\.\d+)?", plane_str)
value = m.group().strip("A") if m else None
```

```csharp
var m = Regex.Match(planeStr, @"A-?\d+(?:\.\d+)?");
string value = m.Success ? m.Value.Trim('A') : null;
```

`@"..."` is a *verbatim string*: backslashes aren't escapes, same as Python `r"..."`. `re.findall` is `Regex.Matches(...)` and you read `match.Groups[1].Value`. Lookaheads and `(?:...)` work the same. Named groups use `(?<name>...)` instead of `(?P<name>...)`.

## C3. The traps that bite Python programmers

**1. Slicing doesn't forgive you.** Python `comment.text[0:padding+2]` returns a shorter string if the text is short. C# `s.Substring(0, n)` **throws** if `n > s.Length`. Write a helper and use it everywhere you port a slice:

```csharp
public static class StringExt
{
    public static string Left(this string s, int n)
        => string.IsNullOrEmpty(s) ? "" : (s.Length <= n ? s : s.Substring(0, n));
}
```

The `this` makes `Left` an **extension method** (Gym 6, Step G): you call it as `comment.Left(padding + 2)`, as if strings had always had it. Extension methods must live in a top-level `static class`, hence `StringExt`. Put it in `MCC.Core`, so every project can use it.

**2. Number parsing and culture.** `float("1.5")` always works. `double.Parse("1.5")` uses the *Windows regional settings*: on a machine set to a comma-decimal locale it would fail or misread. Always pass the invariant culture for data from Mastercam:

```csharp
using System.Globalization;
bool ok = double.TryParse(text, NumberStyles.Float, CultureInfo.InvariantCulture, out double d);
```

This is your `try: float(x) except ValueError:` in `Tool.from_xml`. `TryParse` returns `false` instead of throwing, so no try/catch needed.

**3. `.text` vs `.Value` in XML.** ElementTree `e.text` is only the text before the first child. `XElement.Value` is *all* descendant text concatenated. For leaf tags (`<COMMENT>hello</COMMENT>`) they match; for container tags they don't. Your `sg()` helper only reads leaves, so you are fine; just remember it.

**4. Dictionary order.** Python dicts keep insertion order by promise. .NET `Dictionary<K,V>` usually behaves that way but **does not guarantee it**. Your program keys (`O1101`, `O1201`) and their order matter (the sidebar tiles, toggle buttons). Part D shows a safe ordered structure.

**5. Integer division and modulo.** `7 / 2` is `3` in C# (integer division) but `3.5` in Python. `-1 % 200` is `-1` in C# but `199` in Python. Your `tool % 200` only sees positive numbers, so it ports unchanged, but know the difference.

**6. Strings are immutable; build big ones with `StringBuilder`.** Your `color()` does `html_content += ...` in loops. That works in C# but gets slow for big output. Use `var sb = new StringBuilder(); sb.Append(...); sb.AppendLine(...); string s = sb.ToString();`.

**7. Truthiness doesn't exist.** `if operation.feedrate:` becomes `if (!string.IsNullOrEmpty(operation.Feedrate))`. `if errors:` becomes `if (errors.Count > 0)`.

**8. Case sensitivity everywhere**, including `"true"`/`"True"` comparisons: use `string.Equals(a, b, StringComparison.OrdinalIgnoreCase)` where your Python used `.lower()`.

## C4. Events: signals and slots, translated

```python
btn.clicked.connect(self._open_offsets)
self.machine_input.textChanged.connect(self._on_machine_changed)
```

```csharp
btn.Click += OpenOffsets_Click;
machineInput.TextChanged += MachineInput_TextChanged;

private void OpenOffsets_Click(object sender, EventArgs e) { ... }
```

`+=` subscribes a handler; `-=` unsubscribes. Handlers always have the `(object sender, EventArgs e)` shape for WinForms. You can also pass a lambda: `btn.Click += (s, e) => OpenOffsets();`. (Gym 15 builds an event from scratch.)

One difference from Qt: a PySide `Signal` can carry any arguments you declare. A .NET event handler always gets `sender` and an `EventArgs` object, and extra data travels as properties on a subclass of `EventArgs`, like `FormClosingEventArgs.Cancel` (Gym 19).

---

# Part D. Port the data model and parser (MCC.Core)

Work bottom-up: models first, then the parser, then prove it with the harness. Nothing in this Part touches Mastercam or a UI.

## D1. A tiny XML helper (replaces your `sg()` closures)

In Python you wrote `def sg(tag)` inside almost every `from_xml`. In C# write it once as an **extension method**: a static method that appears to be a method on an existing type.

```csharp
using System.Xml.Linq;

namespace MCC.Core
{
    public static class XmlExt
    {
        // Same as your sg(): text of a direct child tag, trimmed, or "" if missing.
        public static string Text(this XElement parent, string tag)
        {
            var e = parent == null ? null : parent.Element(tag);
            return e == null ? "" : (e.Value ?? "").Trim();
        }
    }
}
```

Usage: `toolXml.Text("COMMENT")`. Mapping from ElementTree to `System.Xml.Linq`:

| Python `ElementTree` | C# `XElement` |
| --- | --- |
| `root.find("TOOL")` (direct child) | `root.Element("TOOL")` |
| `root.findall("NCFILE")` | `root.Elements("NCFILE")` |
| `root.find(".//X")` (anywhere below) | `root.Descendants("X").FirstOrDefault()` |
| `e.text` | `e.Value` (see C3 trap 3) |
| `ET.Element("X")` | `new XElement("X")` |
| `ET.parse(path).getroot()` | `XDocument.Load(path).Root` |

`Element(...)` returns `null` when absent (like `find` returns `None`), so `e == null` is your `is None` check.

**Try it before going on** (Gym Lab 0's staircase). In `MCC.Harness`, `Main` can be just:

```csharp
var x = XElement.Parse("<TOOL><COMMENT>  hello  </COMMENT><NUMBER>5</NUMBER></TOOL>");
Console.WriteLine("[" + x.Text("COMMENT") + "]");      // [hello]
Console.WriteLine("[" + x.Text("MISSING") + "]");      // []
Console.WriteLine("[" + ((XElement)null).Text("X") + "]");   // [] : no crash, even on null
```

`XElement.Parse` builds an element from a string, which is perfect for small experiments. The last line works because an extension method is really a static call, `XmlExt.Text(null, "X")`, and `Text` checks for `null` itself. A normal method call on `null` would have thrown (Gym 4).

## D2. Holder, Assembly, Tool

One naming trap: **don't call your class `Assembly`.** `System.Reflection.Assembly` already exists and the compiler will pick the wrong one in places. Name it `ToolAssembly`.

```csharp
using System.Collections.Generic;
using System.Xml.Linq;

namespace MCC.Core
{
    public class Holder
    {
        public string Catalog { get; set; } = "";
        public string Length { get; set; } = "";
        public string Manufacturer { get; set; } = "";
        public string Name { get; set; } = "";
        public string Description { get; set; } = "";
        public string Library { get; set; } = "";

        public static Holder FromXml(XElement xml)
        {
            if (xml == null) return new Holder();
            return new Holder
            {
                Catalog = xml.Text("Catalog"),
                Length = xml.Text("Length"),
                Manufacturer = xml.Text("ManufacturerName"),
                Name = xml.Text("Name"),
                Description = xml.Text("Description"),
                Library = xml.Text("LibraryName"),
            };
        }

        public Dictionary<string, object> ToDict() => new Dictionary<string, object>
        {
            ["catalog"] = Catalog, ["length"] = Length, ["manufacturer"] = Manufacturer,
            ["name"] = Name, ["description"] = Description, ["library"] = Library,
        };
    }

    public class ToolAssembly
    {
        public Holder Holder { get; set; } = new Holder();
        public string TaNumber { get; set; } = "0";
        public string StickOut { get; set; } = "";

        public static ToolAssembly FromXml(XElement spAssembly, XElement spHolder)
        {
            if (spAssembly == null) return new ToolAssembly();
            return new ToolAssembly
            {
                Holder = Holder.FromXml(spHolder),
                TaNumber = spAssembly.Text("Name"),
                StickOut = spAssembly.Text("StickOut"),
            };
        }

        public Dictionary<string, object> ToDict() => new Dictionary<string, object>
        {
            ["ta_number"] = TaNumber, ["stick_out"] = StickOut, ["holder"] = Holder.ToDict(),
        };
    }
}
```

Why `ToDict()` and not automatic JSON? Your Python `to_dict()` uses snake\_case keys (`ta_number`, `stick_out`) and your HTML/Jinja code reads those names. Hand-writing `ToDict()` first keeps the **output JSON byte-for-byte comparable** to what Python produced (Part J). Later you can replace it with serializer attributes if you like.

The `["catalog"] = Catalog` form is a dictionary initializer. Property names go `PascalCase` in C#; the *JSON keys* stay exactly what your Python emitted.

`Dictionary<string, object>`: the values are a mix of strings, numbers and nested dictionaries (`["holder"] = Holder.ToDict()`), and `object` is the one type that holds all of them, like a Python `dict` with mixed values. Newtonsoft writes each value according to what it really is (Gym 12, Step 3B).

`if (xml == null) return new Holder();` copies a Python habit: an absent `<spHolder>` gives an empty holder, never `null`. So code further on can write `tool.Assembly.Holder.Name` without a null check.

`Tool` follows the same pattern. The part worth showing is the validation, because that is where Python's dynamic style needs rewriting:

```csharp
using System.Globalization;

public class Tool
{
    public int Number { get; set; }
    public ToolAssembly Assembly { get; set; } = new ToolAssembly();
    public string Code { get; set; } = "";
    public string Comment { get; set; } = "";
    public string Coolant { get; set; } = "";
    public string Diameter { get; set; } = "";
    public string CornerRadius { get; set; } = "";
    public string Flutes { get; set; } = "";
    public string Type { get; set; } = "";
    public string Oal { get; set; } = "";
    public string FluteLength { get; set; } = "";
    // ... Description, Name, Radius, TipAngle, ShankDiameter, ShoulderLength

    public static Tool FromXml(XElement t, List<string> errors)
    {
        if (t == null) return null;
        var tool = new Tool
        {
            Number = Parse.Int(t.Text("NUMBER"), "[TOOL]", errors, "NUMBER") ?? 0,
            Assembly = ToolAssembly.FromXml(t.Element("spAssembly"), t.Element("spHolder")),
            Code = t.Text("CODE"),
            Comment = t.Text("COMMENT"),
            Coolant = t.Text("COOLANT"),
            Diameter = t.Text("DIAMETER"),
            CornerRadius = t.Text("CORNER-RADIUS"),
            Flutes = t.Text("FLUTES"),
            Type = t.Text("TYPE"),
            Oal = t.Text("OVERALL-LENGTH"),
            FluteLength = t.Text("FLUTE-LENGTH"),
        };

        if (tool.Coolant == "")
            errors.Add($"[TOOL {tool.Number}] Missing coolant — tool may not function properly.");

        if (tool.Diameter == "")
            errors.Add($"[TOOL {tool.Number}] Missing diameter.");
        else if (!Parse.TryDouble(tool.Diameter, out double dia))
            errors.Add($"[TOOL {tool.Number}] Non-numeric diameter '{tool.Diameter}'.");
        else if (dia <= 0)
            errors.Add($"[TOOL {tool.Number}] Invalid diameter '{tool.Diameter}' — must be positive.");

        if (Parse.TryDouble(tool.Oal, out double oal) && Parse.TryDouble(tool.FluteLength, out double fl) && oal <= fl)
            errors.Add($"[TOOL {tool.Number}] Overall length '{oal}' should be greater than flute length '{fl}'.");

        return tool;
    }
}

public static class Parse
{
    public static bool TryDouble(string s, out double d)
        => double.TryParse(s, NumberStyles.Float, CultureInfo.InvariantCulture, out d);

    // Port of your parse_int(): returns null on failure and records an error.
    public static int? Int(string value, string context, List<string> errors, string field)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        if (int.TryParse(value.Trim(), NumberStyles.Integer, CultureInfo.InvariantCulture, out int n)) return n;
        errors.Add($"{context} Invalid integer for {field}: '{value}'");
        return null;
    }
}
```

Things to notice:

- `public ToolAssembly Assembly` is fine as a *property name* even though the type is `ToolAssembly`.
- `Parse.TryDouble(text, out double dia)` declares `dia` right in the call. That `out` variable is visible in the following `else if`, which is why the chain reads like your Python.
- `int?` (nullable int) is how `parse_int(..., default=None)` is represented. `?? 0` means "if null use 0".
- **Copy the error messages character for character** from your Python, including the `—` dash, the spaces and the full stops. D7 compares the C# error text with the Python error text, and one stray space shows up as a difference. If the `—` comes out garbled, save the `.cs` file as UTF-8: *File, Save As*, then the arrow on *Save*, *Save with Encoding*. That's Gym 11 again.
- `CheckPositive` below needs `using System.Text.RegularExpressions;`. Making the `Regex` a `static readonly` field compiles the pattern once, instead of on every call.
- Your Python repeats the same "find the number in a string, check it's positive" block four times (feedrate, spindle, FPT, SFM). When you port, write it once:

```csharp
static readonly Regex FirstNumber = new Regex(@"(\d+\.?\d*)");

public static void CheckPositive(string value, string label, string opId, List<string> errors, double? max = null)
{
    if (string.IsNullOrEmpty(value)) { errors.Add($"[OPERATION {opId}] Missing {label}."); return; }
    var m = FirstNumber.Match(value);
    if (!m.Success || !Parse.TryDouble(m.Groups[1].Value, out double v))
    { errors.Add($"[OPERATION {opId}] No numeric value in {label} '{value}'."); return; }
    if (v <= 0) errors.Add($"[OPERATION {opId}] Invalid {label} '{value}' — must be positive.");
    else if (max.HasValue && v > max.Value) errors.Add($"[OPERATION {opId}] {label} '{v}' seems too high.");
}
```

Note that your FPT/SFM checks only run when the value is present, while feedrate and spindle speed are required. Keep that behaviour: call `CheckPositive` for FPT/SFM only `if (!string.IsNullOrEmpty(...))`.

## D3. Operation

Same pattern as `Tool`. Later code relies on a few members, so here is the skeleton to start from. The tag names in `FromXml` are the ones your Python `Operation.from_xml` reads: copy them from there, one `sg(...)` line at a time.

```csharp
public class Operation
{
    public string Number { get; set; } = "";      // the program key, e.g. "O1101" (D4 groups by it)
    public string Comment { get; set; } = "";
    public string Plane { get; set; } = "";       // the TPLANE-PLANE text
    public string Op { get; set; } = "";
    public string A { get; set; }                 // null when the plane has no A rotation
    public string B { get; set; }
    public string C { get; set; }
    public string Feedrate { get; set; } = "";
    public string SpindleSpeed { get; set; } = "";
    public string Fpt { get; set; } = "";
    public string Sfm { get; set; } = "";
    public Operation Next { get; set; }           // your linked-list 'next' (set by Sequence.AddOperation)
    // ... the rest of your dataclass fields

    public static Operation FromXml(XElement opXml, XElement ncfile)
    {
        var o = new Operation
        {
            Comment = opXml.Text("COMMENT"),       // ⚠ use your Python's exact tag names
            Plane   = opXml.Text("TPLANE-PLANE"),
            // ...
        };
        o.A = Axis(o.Plane, "A"); o.B = Axis(o.Plane, "B"); o.C = Axis(o.Plane, "C");
        o.Op = string.IsNullOrEmpty(o.Plane) ? "" : o.Plane.Split(' ')[0].Trim().Replace("OP", "");
        return o;
    }

    public Dictionary<string, object> ToDict() => new Dictionary<string, object>
    {
        // the same snake_case keys as your Python to_dict(); never include Next (it would loop forever)
    };
}
```

`Next` must **not** go into `ToDict()`. The ops point at each other, and a serializer following `Next` would walk the whole chain from every op. If your Python `to_dict()` writes the next op's *number*, write that: `["next"] = Next?.Number`.

The A/B/C rotation extraction uses regex, ported once as a helper. Put it inside `Operation`, since `FromXml` calls it:

```csharp
static string Axis(string plane, string letter)
{
    var m = Regex.Match(plane ?? "", letter + @"-?\d+(?:\.\d+)?");
    return m.Success ? m.Value.Trim(letter[0]) : null;
}
// A = Axis(plane, "A"), B = Axis(plane, "B"), C = Axis(plane, "C")
```

and `op = plane.split(" ")[0].strip().replace("OP","")` becomes:

```csharp
Op = string.IsNullOrEmpty(plane) ? "" : plane.Split(' ')[0].Trim().Replace("OP", "");
```

Careful: Python `"".split(" ")[0]` returns `""`; C# `"".Split(' ')[0]` also returns `""` (an array with one empty string), so this is safe, but any `[1]` index on a split needs a length check in C# (Python raises `IndexError`, C# raises `IndexOutOfRangeException`; same idea, just don't forget).

## D4. Sequence: solving the ordered-dictionary problem

Your Python `Sequence.operations` is `Dict[str, List[Operation]]` and you rely on insertion order. Use a small class instead:

```csharp
public class ProgramGroup
{
    public string Key { get; set; }                         // "O1101"
    public List<Operation> Ops { get; } = new List<Operation>();
}

public class Sequence
{
    public int Number { get; set; }
    public Tool Tool { get; set; }
    public int? Next { get; set; }
    public List<ProgramGroup> Programs { get; set; } = new List<ProgramGroup>();

    public IEnumerable<Operation> AllOps => Programs.SelectMany(p => p.Ops);

    public void AddOperation(Operation op, string programKey = null)
    {
        string key = programKey ?? op.Number;
        if (key == null) throw new ArgumentException("Program key is null.");
        var g = Programs.FirstOrDefault(p => p.Key == key);
        if (g == null) { g = new ProgramGroup { Key = key }; Programs.Add(g); }
        if (g.Ops.Count > 0) g.Ops[g.Ops.Count - 1].Next = op;   // your linked-list 'next'
        g.Ops.Add(op);
    }
}
```

- `public Tool Tool { get; set; }` (a property named the same as its type) is legal and common in C#.
- `AllOps => ...` is an *expression-bodied property*: a read-only computed property. Your `iter_all_ops()` and `get_programs()` become properties/methods like this. `Programs.Select(p => p.Key)` replaces `get_programs()`.
- `programKey = null` is a default argument, like `program_key=None`.

**Look inside before moving on.** In the harness:

```csharp
var s = new Sequence { Number = 5 };
s.AddOperation(new Operation { Number = "O1101", Comment = "a" });
s.AddOperation(new Operation { Number = "O1201", Comment = "b" });
s.AddOperation(new Operation { Number = "O1101", Comment = "c" });
foreach (var p in s.Programs) Console.WriteLine(p.Key + ": " + string.Join(",", p.Ops.Select(o => o.Comment)));
Console.WriteLine(s.Programs[0].Ops[0].Next.Comment);   // ?
```

Expected: `O1101: a,c`, then `O1201: b`, then `c`. The groups keep the order they first appeared in, and `Next` links ops *within* a program group, not across groups. Check that this matches what your Python does with `next`. If it doesn't, change `AddOperation` now, while it's three lines long.

`regroup_operations_by_subprogram` is a straight port: move each op to the program named in its comment, or keep it where it was, preserving first-appearance order. The simplest correct C# reuses `AddOperation`, which already keeps that order and the `Next` links:

```csharp
public static Sequence Regroup(Sequence sequence)
{
    var regrouped = new Sequence { Number = sequence.Number, Tool = sequence.Tool, Next = sequence.Next };
    foreach (var prog in sequence.Programs)
        foreach (var op in prog.Ops.ToList())               // ToList: a snapshot, since we change Next below
        {
            string n = ExtractSubprogramNumber(op.Comment);
            op.Next = null;                                  // AddOperation re-links it inside its new group
            regrouped.AddOperation(op, n != "" ? "O" + n : prog.Key);
        }
    return regrouped;
}
```

`prog.Key` is the program the op was in before regrouping: the fallback when its comment names no subprogram. ⚠ Compare against your Python: if it builds the new groups differently (for example, regrouping across all sequences at once), port *that*. The golden files in D7 will tell you either way.

and the subprogram extractor:

```csharp
public static string ExtractSubprogramNumber(string comment)
{
    if (string.IsNullOrEmpty(comment)) return "";
    foreach (var pattern in new[] { @"\bO(\d+)", @"\bSUB\s*(\d+)", @"\bGROUP\s*(\d+)", @"^\s*(\d+)" })
    {
        var m = Regex.Match(comment, pattern, RegexOptions.IgnoreCase);
        if (m.Success) return m.Groups[1].Value;
    }
    return "";
}
```

⚠ Watch one subtle behaviour: your first pattern `\bO(\d+)` is case-*sensitive* in Python but `RegexOptions.IgnoreCase` makes it case-insensitive in the loop above. If that matters (an `o12` in a comment), use two calls or add `(?-i)` inline. Port the **behaviour**, not just the text.

The `raise ValueError(...)` paths become `throw new InvalidOperationException(...)`, caught in the parser exactly as before.

## D5. `modify_xml`: the hardest port, and what changes

This function is long, mutates the XML, and was written in Python's dynamic style. Port it as a class `XmlNormalizer` with one public method returning the errors. The mechanical parts:

**Insert-after helpers** (index math disappears):

```csharp
static XElement ElemExists(XElement parent, string tag, string afterTag)
{
    var e = parent.Element(tag);
    if (e != null) return e;
    var sib = parent.Element(afterTag)
        ?? throw new InvalidOperationException($"Cannot insert <{tag}>: missing <{afterTag}>.");
    e = new XElement(tag);
    sib.AddAfterSelf(e);
    return e;
}
```

`a ?? throw ...` means "use a unless it's null, otherwise throw".

**Python's tuple-unpack of a split:**

```python
dialog1.text, _, dialog2.text, dialog3.text = get_machine_group_name(machineGroupName)   # split(" ", 3)
```

```csharp
var parts = group.Text.Split(new[] { ' ' }, 4);      // max 4 pieces, like split(" ", 3)
if (parts.Length < 4) { errors.Add("[ROOT > MACHINE-GROUP-NAME] You must follow ... naming convention"); }
else { dialog1.Value = parts[0]; dialog2.Value = parts[2]; dialog3.Value = parts[3]; }
```

In Python a short string raises `ValueError` and your outer `except` turns it into that same message. In C#, check the length explicitly. Setting text is `.Value = ...`.

**The type-changing variables.** Inside the operation loop you do:

```python
old_op, op = op, "A"
old_number, number = number, int(number) + 200 * (increment - 1)
old_increment, increment = increment, "",
```

`op` flips from `int` to `"A"`, and `increment` flips from `int` to `""` (and that trailing comma even makes it a tuple, harmless but accidental). C# won't allow that, so keep the numbers numeric and compute **display labels** separately:

```csharp
string opLabel = op.ToString();          // "1"
string incLabel = increment.ToString();  // "1"
int toolSlot = number;

if (isSsbOrMin && toolNumberInt > 99)
{
    opLabel = "A";
    toolSlot = number + 200 * (increment - 1);
    incLabel = "";
}
string progId = opLabel + incLabel + toolSlot.ToString().PadLeft(padding, '0');
```

`PadLeft(padding, '0')` is `f"{n:0{padding}d}"`. No more `old_op` / `old_number` bookkeeping, because you never overwrote the originals.

**Forgiving slices.** `comment.text[0:padding+2].isnumeric()` becomes `text.Left(padding + 2)` (C3 trap 1) followed by an "all digits and non-empty" check:

```csharp
static bool IsNumeric(string s) => s.Length > 0 && s.All(char.IsDigit);
```

`s.All(char.IsDigit)` treats the string as a sequence of `char`s and asks LINQ whether every one passes `char.IsDigit`, which is passed as a method (Gym 15). ⚠ Python's `isnumeric()` also accepts characters like `²` and `½`, and `char.IsDigit` doesn't. Mastercam comments won't contain them, but this is exactly the kind of difference to know about when porting.

**Observations about the code as shared** (check whether your newest version still has them):

- `tool_plane` is built with `tool_plane += f"A: {A}{tool_plane}"`, which appends itself to itself, and is then never used. Safe to drop when porting.
- `found` is set `True` in the first branch and tested as `elif not found` in the next, but `elif` already means the first failed, so those tests are redundant.
- `modify_xml` mutates the Mastercam report **in place** and `parse_mastercam_xml` writes it back to disk (`tree.write(...)`). In an add-in, prefer to normalize the XDocument **in memory** and parse from that, so a bug can never corrupt the user's original report. Only write the file back if something downstream truly reads it.

Writing the XML in UTF-16 when you do need to:

```csharp
var settings = new XmlWriterSettings { Encoding = Encoding.Unicode };   // UTF-16 LE with BOM
using (var w = XmlWriter.Create(path, settings)) doc.Save(w);
```

(`XmlWriterSettings` and `XmlWriter` need `using System.Xml;`, and `Encoding` needs `using System.Text;`.)

**How to build `XmlNormalizer` without drowning.** `modify_xml` is the one function where Gym Lab 0's method matters most:

1. Create the class with one method, `public List<string> Normalize(XDocument doc)`, that returns an empty list. Build.
2. Port the root-level checks first (machine group name, the dialog fields). Run the harness on one XML file, and print the errors and `doc.ToString()`.
3. Port the per-operation loop **one rule at a time**, in the same order as your Python. After each rule, run the harness and compare the modified XML with what Python produced for the same file. (Have Python write its modified copy to a different file name for this.)
4. Only when every rule matches, connect it to the parser (D6).

## D6. `parse_mastercam_xml`

Keep the same structure: load, optionally normalize, build `Part`, loop NCFILE then OPERATION then TOOL, group operations into sequences.

First, the two classes everything returns. `Part`'s header fields are whatever your Python `Part` dataclass has; the ones below are placeholders to show the shape:

```csharp
public class Part
{
    public string PartNumber { get; set; } = "";       // ⚠ placeholders: copy your dataclass's fields
    public string MachineGroup { get; set; } = "";
    public string Programmer { get; set; } = "";
    public List<Sequence> Sequences { get; set; } = new List<Sequence>();

    public Dictionary<string, object> ToDict() => new Dictionary<string, object>
    {
        ["part_number"] = PartNumber,                   // ⚠ your Python to_dict()'s exact keys
        ["machine_group"] = MachineGroup,
        ["programmer"] = Programmer,
        ["sequences"] = Sequences.Select(s => s.ToDict()).ToList(),
    };
}

public class ParseResult { public Part Part; public List<string> Errors; }
```

(`Sequence` needs a `ToDict()` too, built the same way from its fields and its `Programs`.) A result class replaces the Python tuple `(part, errors)`. C# does have tuples, `(Part, List<string>)`, but a named class reads better and is easier to extend.

Then the parser's outline. The loop below goes where the comment is:

```csharp
public static class MastercamXmlParser
{
    public static ParseResult Parse(string xmlPath, bool modify)
    {
        var errors = new List<string>();
        XDocument doc;
        try { doc = XDocument.Load(xmlPath); }
        catch (XmlException e)
        {
            throw new InvalidOperationException($"XML parse error in '{Path.GetFileName(xmlPath)}': {e.Message}", e);
        }

        if (modify) errors.AddRange(new XmlNormalizer().Normalize(doc));   // D5

        XElement root = doc.Root;
        var part = new Part { /* header fields from root, as your Python reads them */ };

        // ... the sequence loop below ...

        part.Sequences = sequences;
        return new ParseResult { Part = part, Errors = errors };
    }
}
```

`XDocument.Load` reads the whole file, works out the encoding from the BOM and the `<?xml ... encoding=...?>` line (Gym 11), and gives back the tree. It throws `XmlException` for broken XML, and the `catch` turns that into your Python's message, keeping the original as the inner exception.

The sequence bookkeeping uses a dict *and* an ordered list:

```csharp
var sequences = new List<Sequence>();
var byNumber = new Dictionary<int, Sequence>();
Sequence last = null;

foreach (var ncfile in root.Elements("NCFILE"))
foreach (var opXml in ncfile.Elements("OPERATION"))
{
    var toolXml = opXml.Element("TOOL");
    if (toolXml == null) continue;

    Tool tool; Operation operation;
    try { tool = Tool.FromXml(toolXml, errors); operation = Operation.FromXml(opXml, ncfile); }
    catch (Exception ex) { errors.Add($"[PARSE] {ex.Message}"); continue; }
    if (tool == null) continue;

    if (last != null && last.Tool.Number == tool.Number)
    {   // same tool as previous op: stay in the current sequence
        last.AddOperation(operation);
        continue;
    }

    int repeats = byNumber.Keys.Count(n => (n - tool.Number) % 200 == 0);
    int next = tool.Number + 200 * repeats;
    if (!byNumber.TryGetValue(next, out var seq))
    {
        seq = new Sequence { Number = next, Tool = tool };
        byNumber[next] = seq;
        sequences.Add(seq);
    }
    seq.AddOperation(operation);
    last = seq;
}
```

Two C# details: two `foreach` statements stacked without braces is legal (the second is the body of the first), and `(n - tool.Number) % 200 == 0` is safe with negatives because you only compare against zero.

Walking through the numbering with an example: tool 5 is used, then tool 7, then tool 5 again. First op: no sequences yet, `repeats = 0`, so `next = 5`. A new sequence 5 is created. Tool 7: `next = 7`, a new sequence. Tool 5 again: `byNumber` has keys 5 and 7. Only `5` satisfies `(5 - 5) % 200 == 0`, so `repeats = 1` and `next = 205`, a new sequence 205. That's your "same tool reused later gets +200" rule. Trace one of your real files this way, on paper or with a breakpoint (Gym 13), before trusting it.

## D7. Prove it: the harness and the golden-file test

In `MCC.Harness`:

```csharp
static int Main(string[] args)
{
    if (args.Length < 2)
    {
        Console.WriteLine("usage: MCC.Harness <report.xml> <out.json>");
        return 1;
    }
    var result = MastercamXmlParser.Parse(args[0], modify: false);
    var json = JsonConvert.SerializeObject(result.Part.ToDict(), Formatting.Indented);
    File.WriteAllText(args[1], json, new UTF8Encoding(false));
    File.WriteAllLines(args[1] + ".errors.txt", result.Errors);
    Console.WriteLine($"{result.Part.Sequences.Count} sequences, {result.Errors.Count} errors");
    return 0;
}
```

`args` holds the command-line arguments, like Python's `sys.argv[1:]` (without the program name). To pass them while debugging: harness project *Properties, Debug, Command line arguments*, for example `"C:\reports\1234567.xml" "C:\out\1234567.json"`. The quotes matter if a path has spaces. The harness needs Newtonsoft (NuGet, Gym 12) and `using Newtonsoft.Json; using System.IO; using System.Text;`. Returning `1` instead of `0` is the usual way for a console program to say "failed" to whatever ran it.

Then, **for each of 5 to 10 real XML reports** (include your ugliest ones: SSB/MIN files, repeated tools, missing comments, rotations):

1. Run your Python app's `_save_json` (or a 5-line script calling `parse_mastercam_xml` then `json.dump(part.to_dict())`) to get the **golden** JSON and validation messages.
2. Run the harness to get the C# JSON and errors.
3. Compare. A text diff (WinMerge) gets confused by formatting, because Python escapes `Ø` as `\u00d8` and Newtonsoft doesn't. Compare the *data* instead, with this script:

```python
import json, sys

def diff(a, b, path="$"):
    if type(a) != type(b):
        return f"{path}: type {type(a).__name__} vs {type(b).__name__} ({a!r} vs {b!r})"
    if isinstance(a, dict):
        for k in sorted(set(a) | set(b)):
            if k not in a or k not in b:
                return f"{path}.{k}: only in {'python' if k in a else 'c#'}"
            d = diff(a[k], b[k], f"{path}.{k}")
            if d: return d
    elif isinstance(a, list):
        if len(a) != len(b): return f"{path}: {len(a)} items vs {len(b)}"
        for i, (x, y) in enumerate(zip(a, b)):
            d = diff(x, y, f"{path}[{i}]")
            if d: return d
    elif a != b:
        return f"{path}: {a!r} vs {b!r}"
    return None

py, cs = (json.load(open(p, encoding="utf-8")) for p in sys.argv[1:3])
print(diff(py, cs) or "identical")
```

Run it as `python jsondiff.py golden.json csharp.json`. It prints the **first** place they differ, with the full path (`$.sequences[3].programs[0].ops[2].feedrate: '12.5' vs '12.50'`). Fix that, rerun, and repeat. A `type` difference (`int` vs `str`) usually means a field is a string in Python but a number in your C# class, or the other way round. Compare the `.errors.txt` files with a plain text diff: they should be identical line by line.

Work until all golden files match, **including the validation error text**. Keep these golden files forever; they are your regression suite for every future change.

Newtonsoft.Json is the usual serializer (`Install-Package Newtonsoft.Json`). ⚠ Mastercam installs its own copy of some libraries. If you hit "could not load file or assembly" errors in Part B's loop after adding a NuGet package, that is a version clash: check Mastercam's folder for the same DLL name, and consider the built-in `System.Web.Extensions` `JavaScriptSerializer` or `DataContractJsonSerializer` as dependency-free alternatives.

---

# Part E. Talking to Mastercam itself (Phase 2)

## E1. Put a seam between "where data comes from" and everything else

Before touching the SDK, add one interface to Core:

```csharp
public interface IPartSource
{
    ParseResult Load();
}

public class XmlPartSource : IPartSource
{
    readonly string _path;
    public XmlPartSource(string path) { _path = path; }
    public ParseResult Load() => MastercamXmlParser.Parse(_path, modify: true);
}
```

Phase 1: the UI calls `new XmlPartSource(newestXmlPath).Load()`. Phase 2: you write `ApiPartSource : IPartSource` in `MCC.AddIn` (the project that references the Mastercam DLLs) that fills the **same** `Part` object from SDK calls. Nothing downstream changes: not the DB, not the coloring book, not the templates. An **interface** is simply a promise that a class has certain methods; it's how you swap implementations (Python gets this for free through duck typing). This is the `Receptionist` and `IGreeter` from Gym 8, with real stakes.

The rule that makes it work: everything after the source asks for an `IPartSource`, never an `XmlPartSource`. For example, the main form takes one in its constructor, `public MainForm(IPartSource source)`, and `Run` decides which one to hand it. The harness can then hand it a fake source that returns a hand-built `Part`, so you can test the UI and the database without any XML at all.

## E2. Finding out what the SDK gives you

The honest workflow, because I can't see your exact SDK version:

1. In Visual Studio, open **View, Object Browser** and expand the `Mastercam.*` references. Look at namespaces such as `Mastercam.Operations`, `Mastercam.Tools`, `Mastercam.IO`, `Mastercam.Database`, `Mastercam.Math`. ⚠ Verify names.
2. Read the SDK **help file** and sample projects that came with it.
3. Decompile the DLLs with **ILSpy** or **dotPeek** (free) to see exactly what members exist and how the sample code uses them.
4. Write a throwaway add-in command that logs what you can read, for example:

```csharp
// ⚠ Verify: names from memory. Use IntelliSense to confirm.
using Mastercam.Operations;

foreach (var op in SearchManager.GetOperations())
{
    Log.Info(op.Name + " | " + op.GetType().Name);
}
```

5. For each field your parser needs (tool number, TA name, feeds, planes, group names), write down whether the API exposes it or only the XML report does. That table is your Phase 2 plan. Fields that are not exposed stay on the XML path.

## E3. Rules when calling the SDK

- **Main thread only** (A5 rule 3).
- Reading is safe; **writing to the Mastercam database** (changing operations) is the kind of thing you do deliberately, usually inside the SDK's documented patterns. Your current app is read-only against Mastercam, so keep it that way until you need otherwise.
- Wrap SDK calls in try/catch near the boundary, log the exception with `Log.Error`, and show a friendly message. SDK exceptions are often terse.
- Don't cache SDK objects across runs: Mastercam may invalidate them when the user opens another file. Copy the values into your own `Part` and release the SDK objects.

---

# Part F. The UI: PySide6 to Windows Forms

## F1. WinForms or WPF?

Both work inside Mastercam. My recommendation for you:

- **Start with WinForms.** Your Python UI is built imperatively in code (`QVBoxLayout`, `addWidget`, `connect`). WinForms is the same mental model: create controls, add them to containers, subscribe to events. You will be productive in a day.
- **Consider WPF later** if you want your dark/gold look with real styling. WPF has XAML, data binding and MVVM; it is more powerful and has a bigger learning curve. Because your logic lives in `MCC.Core`, switching UI technology later is possible without redoing the rest.

## F2. Widget translation table

| PySide6 (yours) | WinForms | Notes |
| --- | --- | --- |
| `QMainWindow`, `QDialog` | `Form` | Modal: `ShowDialog()`; modeless: `Show()` |
| `QVBoxLayout` / `QHBoxLayout` | `FlowLayoutPanel`, `TableLayoutPanel`, or `Dock`/`Anchor` | Docking replaces most layouts |
| `QGridLayout` | `TableLayoutPanel` | Rows/columns you define |
| `QLabel` | `Label` |  |
| `QLineEdit` | `TextBox` | `PlaceholderText` exists only on newer .NET; on net48 use a hint label or a cue-banner helper |
| `QTextEdit` (read-only log) | `TextBox` (Multiline, ReadOnly) or `RichTextBox` | Use `RichTextBox` for color |
| `QPushButton` | `Button` | `Click` event |
| `QComboBox` | `ComboBox` with `DropDownStyle = DropDownList` | `.SelectedItem`, `.Text` |
| `QSpinBox` | `NumericUpDown` | `.Minimum`, `.Maximum`, `.Value` (decimal) |
| `QCheckBox` | `CheckBox` | `.Checked` |
| `QGroupBox` | `GroupBox` |  |
| `QTabWidget` | `TabControl` + `TabPage` |  |
| `QTableWidget` | `DataGridView` | The big one; see F5 |
| `QFileDialog` | `OpenFileDialog`, `SaveFileDialog`, `FolderBrowserDialog` | Always in `using` |
| `QMessageBox` | `MessageBox.Show(...)` | Replaces your `ctypes.windll...MessageBoxW` hack |
| `QStatusBar` | `StatusStrip` + `ToolStripStatusLabel` |  |
| menu bar / `QAction` | `MenuStrip` + `ToolStripMenuItem` |  |
| `QSyntaxHighlighter` | **none built in** | See F9 |
| QSS stylesheet (`STYLE`) | **none** | See F8 |
| signals / slots | events (`+=`) | See C4 |

## F3. Build a form in code (your "FILE & MACHINE" group)

You don't *have* to use the Visual Studio drag-and-drop designer. Code-only forms are fully normal and closest to your PySide style. Here is the top control strip from `_setup_ui`:

```csharp
public class MainForm : Form
{
    readonly ComboBox _year = new ComboBox { DropDownStyle = ComboBoxStyle.DropDownList, Width = 80 };
    readonly TextBox _machine = new TextBox { Width = 160 };
    readonly NumericUpDown _numParts = new NumericUpDown { Minimum = 1, Maximum = 200, Value = 1, Width = 70 };
    readonly ToolStripStatusLabel _status = new ToolStripStatusLabel("Ready");

    Part _part;                                   // like self.part
    List<string> _validation = new List<string>();
    Dictionary<string, Dictionary<string, string>> _offsets = new Dictionary<string, Dictionary<string, string>>();

    public MainForm()
    {
        Text = $"<<< {Environment.UserName.ToUpper()}'s  - Master Control Center >>>";
        Width = 1680; Height = 1020;

        int yr = DateTime.Now.Year;
        for (int y = yr + 1; y > yr - 10; y--) _year.Items.Add(y.ToString());
        _year.SelectedItem = yr.ToString();
        _year.SelectedIndexChanged += (s, e) => AutoLoad();

        _machine.TextChanged += (s, e) => OnMachineChanged(_machine.Text);

        var strip = new FlowLayoutPanel { Dock = DockStyle.Top, AutoSize = true, WrapContents = true, Padding = new Padding(8) };
        strip.Controls.Add(new Label { Text = "Year", AutoSize = true });
        strip.Controls.Add(_year);
        strip.Controls.Add(new Label { Text = "Machine", AutoSize = true });
        strip.Controls.Add(_machine);
        strip.Controls.Add(new Label { Text = "# Parts", AutoSize = true });
        strip.Controls.Add(_numParts);

        AddButton(strip, "Reload", (s, e) => SafeRun(AutoLoad));
        AddButton(strip, "Open", (s, e) => SafeRun(OpenFileDialogAndLoad));
        AddButton(strip, "Offsets", (s, e) => SafeRun(OpenOffsets));
        // ... one line per button, same as your `buttons` list

        var status = new StatusStrip();
        status.Items.Add(_status);

        Controls.Add(strip);
        Controls.Add(status);
    }

    static void AddButton(Control parent, string text, EventHandler onClick)
    {
        var b = new Button { Text = text, AutoSize = true };
        b.Click += onClick;
        parent.Controls.Add(b);
    }
}
```

**To make it build today**, before the real versions exist, add empty stand-ins inside `MainForm`. Then fill them in one at a time:

```csharp
void AutoLoad() { _status.Text = "AutoLoad not written yet"; }
void OpenFileDialogAndLoad() { }
void OpenOffsets() { }
void OnMachineChanged(string text) { }
void SafeRun(Action a) { try { a(); } catch (Exception ex) { MessageBox.Show(ex.Message); } }   // the real one is in Part I5
```

Run it: you should see the strip of controls along the top and "Ready" in the status bar along the bottom. That's the whole form skeleton working before any logic exists.

Notes:

- `AddButton(strip, "Reload", (s, e) => SafeRun(AutoLoad))`: `EventHandler` is the type of a click handler, `(object sender, EventArgs e)` with no return value. The lambda matches it. `SafeRun(AutoLoad)` passes the method itself, without parentheses, as an `Action` (Gym 15).
- `readonly` on a field means "assign once (here or in the constructor)". It is `Final`-ish; it does *not* make the object's contents immutable.
- `new ComboBox { Width = 80 }` is the object initializer again.
- A **constructor** is a method named like the class: your `__init__`.
- `SafeRun(...)` is the error wrapper from Part I. **Wrap every handler** so one exception never escapes into Mastercam.
- Years: you built the list descending with `range(yr+1, yr-10, -1)`. That's the `for` loop above.
- Layout in WinForms is mostly **Dock** (`Top`, `Fill`, `Left`...) and containers. Add controls in the right *order*: with `Dock`, the last control added gets laid out first, which surprises everyone once. If something is hidden behind another control, right-click it, *Bring to Front* (or call `control.BringToFront()`).

## F4. What the Designer and `partial class` are

If you create a Form with Visual Studio's template, you get **two files** for one class: `MainForm.cs` (your code) and `MainForm.Designer.cs` (generated control creation inside `InitializeComponent()`). The keyword `partial class MainForm` just means "this class is defined across several files". The designer is optional. Use it for pixel-ish layout, or skip it as above. Never hand-edit the `.Designer.cs`; the tool will overwrite you.

## F5. Tables: `DataGridView` (your `QTableWidget` everywhere)

You fill `QTableWidget` cell by cell with `setItem(r, c, QTableWidgetItem(...))`. Two options in WinForms.

**Option 1: same cell-by-cell style** (fine for a few hundred rows):

```csharp
void FillSequences(DataGridView grid, IList<Sequence> seqs)
{
    grid.Columns.Clear();
    foreach (var h in new[] { "Seq#", "TA#", "Tool#", "Description", "Type", "Diameter", "Programs" })
        grid.Columns.Add(h, h);

    grid.Rows.Clear();
    foreach (var s in seqs)
    {
        int row = grid.Rows.Add(s.Number, s.Tool.Assembly.TaNumber, s.Tool.Number,
                      string.IsNullOrEmpty(s.Tool.Comment) ? s.Tool.Description : s.Tool.Comment,
                      s.Tool.Type, s.Tool.Diameter, string.Join(", ", s.Programs.Select(p => p.Key)));
        grid.Rows[row].Tag = s;                   // remember which Sequence this row shows
    }

    grid.ReadOnly = true;
    grid.AllowUserToAddRows = false;
    grid.SelectionMode = DataGridViewSelectionMode.FullRowSelect;
    grid.AutoSizeColumnsMode = DataGridViewAutoSizeColumnsMode.AllCells;
}
```

`string.Join(", ", items)` is `", ".join(items)`. Notice the argument order flips.

`grid.Columns.Add(name, headerText)` makes a text column. `grid.Rows.Add(a, b, c, ...)` takes one value per column, in column order, and returns the new row's index. Every row has a spare `Tag` property that can hold any object. We put the `Sequence` there, so the row itself knows what it shows.

**Option 2: data binding.** Set `grid.DataSource = list` where `list` is a `BindingList<RowModel>` and the columns appear from the public properties. This is the "C# way" and gets you sorting and edit tracking cheaply. Use it for the Tool Editor, where you want edits written back (your `ToolEditorDialog._save` copies 16 cells by index, which is exactly what binding removes).

**Double-click handler** (your `cellDoubleClicked.connect`):

```csharp
grid.CellDoubleClick += (s, e) =>
{
    if (e.RowIndex < 0) return;                  // header double-click
    ShowSequenceDetail((Sequence)grid.Rows[e.RowIndex].Tag);
};
```

Why `Tag` and not `_part.Sequences[e.RowIndex]`: clicking a column header **sorts** the grid (it's on by default). After sorting, row 0 on screen is no longer sequence 0, and an index-based lookup silently opens the wrong sequence. The `Tag` travels with its row, wherever sorting puts it. Try it: sort by Diameter, then double-click a row.

## F6. A modal dialog end to end: `OffsetDialog`

The whole pattern (build, validate, return a result) in one example:

```csharp
public class OffsetDialog : Form
{
    readonly DataGridView _grid = new DataGridView { Dock = DockStyle.Fill, AllowUserToAddRows = false };
    readonly Label _error = new Label { Dock = DockStyle.Bottom, ForeColor = Color.Firebrick, AutoSize = true };
    readonly List<string> _opKeys = new List<string>();
    readonly int _numParts;

    public OffsetDialog(Part part, int numParts, Dictionary<string, Dictionary<string, string>> existing)
    {
        _numParts = numParts;
        Text = $"Work Offsets - {part.PartNumber} - {numParts} part(s)";
        Width = 1000; Height = 550;
        StartPosition = FormStartPosition.CenterParent;

        // one column per distinct operation, in first-seen order (HashSet = Python set)
        var seen = new HashSet<string>();
        foreach (var op in part.Sequences.SelectMany(s => s.AllOps))
        {
            string key = "OP" + (string.IsNullOrEmpty(op.Op) ? "UNK" : op.Op);
            if (seen.Add(key)) { _opKeys.Add(key); _grid.Columns.Add(key, string.IsNullOrEmpty(op.Op) ? "UNK" : op.Op); }
        }

        for (int r = 0; r < numParts; r++)
        {
            int idx = _grid.Rows.Add();
            _grid.Rows[idx].HeaderCell.Value = "Part " + (r + 1);
            for (int c = 0; c < _opKeys.Count; c++)
            {
                string v = "";
                if (existing != null && existing.TryGetValue((r + 1).ToString(), out var po)) po.TryGetValue(_opKeys[c], out v);
                _grid[c, idx].Value = v ?? "";
            }
        }

        // validation: reject non-numeric when the user tries to leave the cell
        _grid.CellValidating += (s, e) =>
        {
            string text = (e.FormattedValue ?? "").ToString().Trim();
            if (text != "" && !Parse.TryDouble(text, out _))
            {
                _error.Text = $"'{text}' is not a number.";
                e.Cancel = true;                       // keeps the cursor in the cell
            }
            else _error.Text = "";
        };

        var ok = new Button { Text = "Accept", DialogResult = DialogResult.OK, Dock = DockStyle.Right };
        var cancel = new Button { Text = "Cancel", DialogResult = DialogResult.Cancel, Dock = DockStyle.Right,
                                  CausesValidation = false };   // Cancel must work even with a bad cell
        var buttons = new Panel { Dock = DockStyle.Bottom, Height = 40 };
        buttons.Controls.Add(ok); buttons.Controls.Add(cancel);
        AcceptButton = ok; CancelButton = cancel;     // Enter / Esc (see the note below about Enter)

        Controls.Add(_grid); Controls.Add(buttons); Controls.Add(_error);
    }

    public Dictionary<string, Dictionary<string, string>> GetOffsets()
    {
        var result = new Dictionary<string, Dictionary<string, string>>();
        for (int r = 0; r < _numParts; r++)
        {
            var po = new Dictionary<string, string>();
            for (int c = 0; c < _opKeys.Count; c++)
            {
                string v = (_grid[c, r].Value ?? "").ToString().Trim();
                if (v != "") po[_opKeys[c]] = v;
            }
            result[(r + 1).ToString()] = po;
        }
        return result;
    }
}
```

Calling it (your `if dlg.exec() == QDialog.Accepted:`):

```csharp
using (var dlg = new OffsetDialog(_part, (int)_numParts.Value, _offsets))
{
    if (dlg.ShowDialog(this) == DialogResult.OK)
    {
        _offsets = dlg.GetOffsets();
        RefreshOffsetsView();
    }
}
```

Concepts to absorb here: `DialogResult` buttons close the form automatically and make `ShowDialog` return that value (Gym 19); `AcceptButton`/`CancelButton` give Enter/Esc; `CellValidating` plus `e.Cancel = true` replaces your per-cell `textChanged` styling trick; the `(int)` is an explicit cast (C# won't silently convert `decimal` to `int`); `out _` discards an out value you don't need; `using` disposes the form (releases window handles) when done.

Three traps in this dialog, each easy to hit:

- **`_grid[c, r]` is column first, then row**, the opposite of the `[row][col]` habit from Python lists of lists. Swap them and you get the wrong cell, or an `ArgumentOutOfRangeException` when the grid isn't square.
- **`CausesValidation = false` on Cancel.** Clicking a button normally makes the grid validate the cell you're leaving. With `e.Cancel = true` on a bad value, focus can't leave, so without this line the user couldn't even *cancel* out of a typo.
- **Enter inside the grid** moves to the next row (the grid handles the key itself) instead of pressing *Accept*. Enter means Accept only when focus is outside the grid. That's normal grid behaviour, but tell your users, or they'll think Enter is broken.

## F7. Modal vs. modeless inside Mastercam

- **Modal** (`ShowDialog`): Mastercam is blocked until the user closes your dialog. Simplest and safest; use it by default (your Generate, Offsets, TA Detail, Duplicate/Mismatch dialogs).
- **Modeless** (`Show`): your window stays open while the user keeps working in Mastercam, like your separate **Balloons** window. Give it Mastercam's main window as the owner so it stacks and minimizes with Mastercam:

```csharp
using System.Diagnostics;
using System.Windows.Forms;

class HostWindow : IWin32Window
{
    public IntPtr Handle { get; }
    public HostWindow(IntPtr h) { Handle = h; }
}

// keep ONE instance in a field; don't create a new window per click
if (_balloons == null || _balloons.IsDisposed)
{
    _balloons = new BalloonForm();
    _balloons.FormClosing += (s, e) =>            // hide instead of destroy, like WA_DeleteOnClose=False
    {
        if (e.CloseReason == CloseReason.UserClosing) { e.Cancel = true; _balloons.Hide(); }
    };
}
_balloons.Show(new HostWindow(Process.GetCurrentProcess().MainWindowHandle));
_balloons.BringToFront();
```

A modeless window outlives `Run`, so make sure the object that owns it isn't disposed, and test closing Mastercam while your window is open. ⚠ Verify how your SDK version expects add-ins to keep state between `Run` calls (a `static` field is the simple, common choice).

What `HostWindow` is: `Show(owner)` and `ShowDialog(owner)` want an `IWin32Window`, a one-property interface meaning "something with a Windows window handle". Mastercam's main window isn't a .NET `Form`, but you can get its raw handle, and the five-line class wraps that handle so it fits the interface (Gym 8). **Use it for modal dialogs too:** `form.ShowDialog(new HostWindow(...))` in B3's `Run` keeps your dialog in front of Mastercam. Without an owner, a dialog can open *behind* Mastercam, and then Mastercam looks frozen because it's waiting for a window nobody can see.

## F8. Styling: your dark/gold `STYLE`

WinForms has no stylesheet. Two realistic choices:

1. **Apply colors recursively** with a small helper called once per form (good enough for a tool window):

```csharp
public static class Theme
{
    public static readonly Color Bg = ColorTranslator.FromHtml("#0D0D0D");
    public static readonly Color Panel = ColorTranslator.FromHtml("#1A1A1A");
    public static readonly Color Fg = ColorTranslator.FromHtml("#DEDEDE");
    public static readonly Color Gold = ColorTranslator.FromHtml("#D4AF37");

    public static void Apply(Control c)
    {
        c.BackColor = c is TextBox || c is ComboBox || c is Button ? Panel : Bg;
        c.ForeColor = Fg;
        if (c is Button b) { b.FlatStyle = FlatStyle.Flat; b.FlatAppearance.BorderColor = Gold; }
        if (c is DataGridView g)
        {
            g.EnableHeadersVisualStyles = false;           // otherwise header colors are ignored
            g.BackgroundColor = Bg;
            g.DefaultCellStyle.BackColor = Panel; g.DefaultCellStyle.ForeColor = Fg;
            g.ColumnHeadersDefaultCellStyle.BackColor = Bg; g.ColumnHeadersDefaultCellStyle.ForeColor = Gold;
        }
        foreach (Control child in c.Controls) Apply(child);
    }
}
// in each form's constructor, after adding controls:  Theme.Apply(this);
```

`c is Button b` is a *pattern match*: test the type and name the cast in one step.

2. **Move that dialog to WPF** where `Style` resources do what QSS did. Worth it only if the look is a priority.

TabControl, scrollbars and menu strips resist coloring in WinForms; accept some imperfection or use `ToolStripProfessionalRenderer` customization.

## F9. Syntax highlighting (`TemplateHighlighter`, `GCodeHighlighter`)

There's no `QSyntaxHighlighter`. Options, simplest first:

1. **Don't highlight in v1.** Show the preview in a plain monospace `TextBox`. Add highlighting later.
2. **`RichTextBox` + your same regex rules.** Run each rule over the text and color the matches. Only re-run it when the preview text changes (not per keystroke):

```csharp
using System.Runtime.InteropServices;

[DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr hWnd, int msg, IntPtr wParam, IntPtr lParam);
const int WM_SETREDRAW = 0x000B;

void Highlight(RichTextBox rtb, IEnumerable<(Regex rx, Color color)> rules)
{
    SendMessage(rtb.Handle, WM_SETREDRAW, IntPtr.Zero, IntPtr.Zero);       // stop painting
    try
    {
        int selStart = rtb.SelectionStart, selLen = rtb.SelectionLength;
        rtb.SelectAll(); rtb.SelectionColor = Theme.Fg;
        foreach (var (rx, color) in rules)
            foreach (Match m in rx.Matches(rtb.Text))
            { rtb.Select(m.Index, m.Length); rtb.SelectionColor = color; }
        rtb.Select(selStart, selLen);
    }
    finally
    {
        SendMessage(rtb.Handle, WM_SETREDRAW, (IntPtr)1, IntPtr.Zero);     // paint again
        rtb.Invalidate();                                                   // and repaint once now
    }
}
```

How it works: a `RichTextBox` can only color the **selected** text, so the code selects each match in turn and colors it, then puts your cursor back where it was. Done on screen, each of those selections is drawn, which flickers. `WM_SETREDRAW` is a Windows message that switches a control's painting off and on. `[DllImport]` declares a function that lives in Windows itself (`user32.dll`) rather than in .NET, so C# can call it. (`SuspendLayout` sounds like it should help, but it only pauses *layout*, the positioning of child controls, not painting.) The `finally` makes sure painting is always switched back on, even if a regex throws (Gym 9).

Your Python rules list (`(compiled_regex, QTextCharFormat)`) becomes a `List<(Regex, Color)>`: a **tuple list**, built like `rules.Add((new Regex(@"\bG\d+"), Color.Gold));`. Note the double parentheses: the inner pair makes the tuple. Your `controller` branches (`fanuc` / `siemens` / `okuma`) just append different rules to the list.

3. **A real editor control**: *ScintillaNET* (NuGet, supports lexers and styles, ships a native DLL you must deploy) or *AvalonEdit* (WPF, hosted via `ElementHost`).

## F10. Dynamic form from `fields.json` (`ExtraFieldsPanel`)

Same idea, three steps: deserialize definitions, create a control per definition, read values back by type.

```csharp
public class FieldDef
{
    public string Key, Label, Type, Placeholder;
    public List<string> Options;
    public object Default;        // bool, int, or string depending on Type
}

// JSON keys are lower-case in your file; Newtonsoft matches case-insensitively by default.
var defs = JsonConvert.DeserializeObject<List<FieldDef>>(File.ReadAllText(path)) ?? new List<FieldDef>();

foreach (var d in defs)
{
    Control w;
    switch ((d.Type ?? "text").ToLowerInvariant())
    {
        case "dropdown":
            var cb = new ComboBox { DropDownStyle = ComboBoxStyle.DropDownList };
            cb.Items.Add("");
            if (d.Options != null) cb.Items.AddRange(d.Options.ToArray());
            w = cb; break;
        case "checkbox":  w = new CheckBox { Checked = d.Default is bool b && b }; break;
        case "int":       w = new NumericUpDown { Maximum = 999999 }; break;
        default:          w = new TextBox(); break;
    }
    ApplyDefault(w, d.Default);
    _widgets[d.Key] = w;       // Dictionary<string, Control>
    _table.Controls.Add(new Label { Text = d.Label ?? d.Key, AutoSize = true, Anchor = AnchorStyles.Left });
    _table.Controls.Add(w);
}

public Dictionary<string, string> GetValues()
{
    var result = new Dictionary<string, string>();
    foreach (var kv in _widgets)
    {
        string val;
        if (kv.Value is CheckBox chk) val = chk.Checked ? "true" : "false";
        else if (kv.Value is NumericUpDown num) val = ((int)num.Value).ToString();
        else if (kv.Value is ComboBox c) val = c.Text;
        else val = kv.Value.Text.Trim();
        if (val != "") result[kv.Key] = val;
    }
    return result;
}
```

`_table` is a `TableLayoutPanel` with two columns, created once: `new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = 2, AutoScroll = true }`. Each `Controls.Add` fills the next cell, left to right and then down a row, so a label then a widget makes one row per field. That's your `QFormLayout.addRow(label, widget)`.

The defaults need care, because of the guessing you saw in Gym 12 Step 3B. `Default` is declared as `object`, so Newtonsoft decides the real type from the JSON: `true` becomes `bool`, `5` becomes **`long`** (`Int64`), not `int`, and `"x"` becomes `string`. Convert instead of casting:

```csharp
static void ApplyDefault(Control w, object def)
{
    if (def == null) return;
    if (w is NumericUpDown num) num.Value = Convert.ToDecimal(def);       // long, int, double, "5": all fine
    else if (w is ComboBox cb) cb.SelectedItem = def.ToString();
    else if (w is TextBox tb) tb.Text = def.ToString();
    // CheckBox was already handled when it was created
}
```

A direct cast like `(int)def` throws `InvalidCastException` when the box holds a `long`. A *boxed* value can only be cast back to its exact type. `Convert.ToDecimal` reads whatever is there.

Public *fields* (no `{ get; set; }`) are okay for simple serializer-bound classes like `FieldDef`, but prefer properties elsewhere.

## F11. Keeping the UI responsive: threads and `async`

WinForms has **one UI thread**. Long work on it freezes the window (and Mastercam, since you're in its process). Your PySide code ran DB calls and file parsing on the UI thread too, so you already live with this; do better only where it hurts (network DB, large reports).

```csharp
private async void SaveToDb_Click(object sender, EventArgs e)
{
    try
    {
        SetStatus("Saving...");
        var data = _part.ToDict();                          // read UI state BEFORE leaving the UI thread
        await Task.Run(() => _db.SavePart(data));           // background thread: DB only
        SetStatus("Saved to database.");                    // back on the UI thread automatically
    }
    catch (Exception ex) { Log.Error(ex); MessageBox.Show(ex.Message); }
}
```

`async/await` is similar in spirit to Python's, but `await Task.Run(...)` really runs on another thread. Rules: `async void` is only for event handlers; **never** touch controls or **any Mastercam SDK object** from inside the `Task.Run` lambda; if you must update the UI from a worker thread, use `control.Invoke((Action)(() => ...))`. The `(Action)` cast is required: `Invoke` accepts any kind of delegate, so the compiler can't guess which one your lambda should become (error CS1660 without it).

Why "back on the UI thread automatically" is true: the click handler started on the UI thread, which has a synchronization context, so `await` posts the rest of the method back there (Gym 17, Step G). The same is true inside Mastercam, because your form runs on Mastercam's UI thread. That's also why the Gym 17 deadlock applies here in full: **never** write `.Wait()` or `.Result` on a task from a click handler. In Mastercam it freezes Mastercam, not just your window.

---

# Part G. The database (`db.py` to ADO.NET)

I haven't seen `db.py`, so this part covers the patterns from what your main file does with it: open with pragmas, integrity check, backup/restore/repair, parameterized queries, custom exceptions, JSON snapshots, change history.

## G1. Choose the SQLite library and test it on day one

- **`System.Data.SQLite.Core`** (NuGet): the classic. Includes native `SQLite.Interop.dll` for x86 and x64.
- **`Microsoft.Data.Sqlite`** + `SQLitePCLRaw.bundle_e_sqlite3`: lighter, also native.

Both ship a **native DLL**, and inside Mastercam the process's "application folder" is Mastercam's, not yours. ⚠ Verify early: in your Hello World add-in, open an in-memory SQLite DB and run `SELECT sqlite_version();`. If it fails to load the native library, copy the interop DLL(s) next to your add-in DLL (and, if needed, pre-load with `LoadLibrary` using the full path of your add-in's folder). Find this out in week 1, not week 6.

The day-one test, as a second button on B3's `MainForm`:

```csharp
var sql = new Button { Text = "Test SQLite", Dock = DockStyle.Top };
sql.Click += (s, e) =>
{
    try
    {
        using (var c = new SQLiteConnection("Data Source=:memory:;Version=3;"))
        {
            c.Open();
            using (var cmd = new SQLiteCommand("SELECT sqlite_version();", c))
                MessageBox.Show("SQLite " + cmd.ExecuteScalar() + " works inside Mastercam");
        }
    }
    catch (Exception ex) { Log.Error(ex); MessageBox.Show(ex.ToString()); }
};
Controls.Add(sql);
```

A *native* DLL (Gym 20 setup) is plain Windows machine code, not .NET. It's found by Windows' own search rules, not by .NET's assembly binding, so neither Copy Local nor `AssemblyResolve` (I4) helps it. A failure shows up as `DllNotFoundException: Unable to load DLL 'SQLite.Interop.dll'`. System.Data.SQLite looks for it in an `x64` folder beside `System.Data.SQLite.dll`, so deploy that folder too (I6).

## G2. Opening, pragmas, integrity check

```csharp
using System.Data.SQLite;

public class Db : IDisposable
{
    readonly SQLiteConnection _conn;

    public Db(string path)
    {
        var cs = new SQLiteConnectionStringBuilder { DataSource = path, Version = 3 };
        _conn = new SQLiteConnection(cs.ToString());
        _conn.Open();
        try
        {
            Exec("PRAGMA busy_timeout=15000;");   // wait up to 15 s for another writer, instead of failing at once
            Exec("PRAGMA synchronous=NORMAL;");
            if (!IntegrityOk()) throw new System.Data.DataException("Integrity check failed");
        }
        catch
        {
            _conn.Dispose();                     // a constructor that throws never gets Dispose() called
            throw;
        }
    }

    public void Exec(string sql)
    {
        using (var cmd = _conn.CreateCommand()) { cmd.CommandText = sql; cmd.ExecuteNonQuery(); }
    }

    public bool IntegrityOk()
    {
        try
        {
            using (var cmd = _conn.CreateCommand())
            {
                cmd.CommandText = "PRAGMA integrity_check;";
                return (cmd.ExecuteScalar() as string) == "ok";
            }
        }
        catch { return false; }
    }

    public void Dispose() => _conn.Dispose();
}
```

`IDisposable` + `using` is how .NET releases files, connections and window handles deterministically. Anything that opens an external resource implements it; wrap those in `using`.

Three details in this class, each one a bug avoided:

- **`SQLiteConnectionStringBuilder`** instead of `$"Data Source={path};..."`. A connection string is `key=value;` pairs, so a path containing `;` or `=` would break a hand-glued one. That's the same idea as SQL injection (Gym 20), one level up. The builder quotes the values correctly.
- **The `try`/`catch` in the constructor.** Callers write `using (var db = new Db(path))`. If the constructor throws, the `using` never gets an object to dispose, so a connection opened before the throw would stay open, and keep the file locked (Gym 10), until the garbage collector happened to notice. The `catch` closes it, then `throw;` passes the original error on (Gym 9).
- **`PRAGMA busy_timeout`.** When another user is writing, SQLite reports "database is locked" *immediately* unless told to wait. 15 seconds of retrying is what your Python got from `sqlite3.connect(timeout=15)`.

`IntegrityOk` uses `as string`: "treat this as a `string`, or give `null` if it isn't one". It never throws, unlike the cast `(string)`.

⚠ **Your own code raises two flags worth checking against your newest version:**

1. **`PRAGMA journal_mode=WAL` on a network share (`M:\...`).** SQLite's documentation says WAL does not work over network filesystems, and rollback-journal mode over SMB is also fragile with several writers. Your elaborate backup / restore / repair routine suggests you may have already been bitten by corruption. In C# either (a) stay in the default `DELETE` journal mode, keep transactions short, and retry on `SQLITE_BUSY`, or (b) move to a server database (G6).
2. **A backup file is created on every open** (`_safe_copy_database(db_path, "backup")` with a timestamp). That's a new copy of the whole database per user per launch on the share. Add retention (keep the newest N, or one per day), or it will quietly fill the drive.

The backup/restore/repair flow itself ports almost line for line: `File.Copy(src, dst, overwrite: true)` for `shutil.copy2`, `Directory.GetFiles(dir, pattern)` ordered by `File.GetLastWriteTime` for the glob+mtime sort, and the same `ATTACH DATABASE` SQL for repair.

## G3. Queries: parameters and readers

Python's `sqlite3` returns tuples; ADO.NET returns a reader you loop over. Always **parameterize values** (never build SQL with string concatenation for values):

```csharp
public Dictionary<string, object> GetTa(string taNumber)
{
    using (var cmd = _conn.CreateCommand())
    {
        cmd.CommandText = "SELECT * FROM tas WHERE ta_number = @ta";
        cmd.Parameters.AddWithValue("@ta", taNumber);
        using (var r = cmd.ExecuteReader())
        {
            if (!r.Read()) return null;
            var row = new Dictionary<string, object>();
            for (int i = 0; i < r.FieldCount; i++)
                row[r.GetName(i)] = r.IsDBNull(i) ? null : r.GetValue(i);
            return row;
        }
    }
}
```

`@ta` is a *named* parameter. The Gym used `?` placeholders, filled by position; names are clearer once a query has more than two values, and both work in SQLite. `r.FieldCount` is the number of columns, and `r.GetName(i)` is the column's name, so the loop works for any `SELECT *` without knowing the columns in advance.

A row-as-dictionary helper like this gets you very close to what `db.py` returns today (`ta.get("holder_name", "")`), so your UI code ports unchanged. `DBNull` is the database's NULL, a different thing from C# `null`; the `IsDBNull` check handles it. Also consider **Dapper** (NuGet, tiny): `conn.Query<TaRow>("SELECT * FROM tas WHERE ta_number=@ta", new { ta })` maps rows straight to classes.

## G4. Transactions

```csharp
using (var tx = _conn.BeginTransaction())
{
    // several inserts/updates ...
    tx.Commit();          // if an exception skips this line, Dispose() rolls back
}
```

Your `save_part` writes the TA rows, the part, the sequences and the history; do it in **one** transaction so a failure halfway doesn't leave half a part saved.

Prove the rollback once, on a copy of the database. Make the third of several inserts fail on purpose (a duplicate key), then check that the first two aren't there either (Gym 20, Step D). Until you've seen it roll back, you're trusting it.

## G5. Your custom exceptions

```csharp
public class DuplicateToolException : Exception
{
    public string NewTa { get; }
    public string ExistingTa { get; }
    public Dictionary<string, string> Fingerprint { get; }

    public DuplicateToolException(string newTa, string existingTa, Dictionary<string, string> fingerprint)
        : base($"TA {newTa} has the same configuration as {existingTa}")
    {
        NewTa = newTa; ExistingTa = existingTa; Fingerprint = fingerprint;
    }
}
```

`: base(...)` is `super().__init__(...)`. The UI handler keeps your structure, with `catch` blocks ordered **most specific first**:

```csharp
try { warnings = _db.SavePart(data); }
catch (DuplicateToolException e) { /* show DuplicateToolDialog(e) */ }
catch (MismatchedTaException e)  { /* show MismatchedTaDialog(e) */ }
catch (Exception e)              { /* log and show generic error */ }
```

## G6. Part snapshots as JSON, and the `_reconstruct_part_from_dict` problem

Your `_reconstruct_part_from_dict` is \~70 lines of manual rebuilding. In C# write the **mirror of `ToDict()`**, `FromDict()`, next to it in each model class, so the two always change together:

```csharp
public static Holder FromDict(JObject d) => new Holder
{
    Catalog = (string)d["catalog"] ?? "", Name = (string)d["name"] ?? "", /* ... */
};
```

(`JObject` comes from Newtonsoft, in `using Newtonsoft.Json.Linq;`. It's a parsed JSON object you can index by key, made with `JObject.Parse(jsonText)`. `(string)d["x"]` converts a JSON value to a C# string, and yields `null` for missing keys, hence `?? ""`. For numbers use `(int?)d["x"]` or `(double?)d["x"]`, with the `?` so a missing key gives `null` instead of an exception.)

**The round-trip test** catches every "forgot one of the three" bug at once. For each golden XML: parse it, `ToDict()`, serialize, `JObject.Parse`, `FromDict()`, `ToDict()` again, serialize again, and assert the two JSON strings are equal. If a field is missing from `FromDict`, the second JSON lacks it and the test names it. Put it in the unit tests (Gym 14) as a `[DataRow]` per golden file. The rule of thumb for any model change: **update `FromXml`, `ToDict`, `FromDict`, and the golden files together.** Forgetting one of these three is the most common source of "my new field disappears after Load DB" bugs.

## G7. Many users, one database

If several programmers share the same `.db` on `M:\`, SQLite will eventually bite you regardless of language. The pattern that keeps the option open: define an interface once in Core and code the UI only against it.

```csharp
public interface IPartRepository
{
    IList<Dictionary<string, object>> GetAllParts();
    IList<Dictionary<string, object>> SearchTas(string query);
    IList<string> SavePart(Dictionary<string, object> part);   // returns warnings
    // ...every method db.py exposes today
}
public class SqlitePartRepository : IPartRepository { /* G2-G5 */ }
// later, if you outgrow SQLite:
// public class SqlServerPartRepository : IPartRepository { /* System.Data.SqlClient is built into net48 */ }
```

If your company already runs SQL Server or PostgreSQL, ask IT; moving to it makes locking and corruption a server's job, and your backup/repair code largely retires. The port is mostly swapping `SQLiteConnection` for `SqlConnection` and adjusting a few SQL dialect differences.

## G8. Change tracking ("who made the edit")

`getpass.getuser()` becomes `Environment.UserName` (or `WindowsIdentity.GetCurrent().Name` for `DOMAIN\user`). `datetime.now().strftime("%Y-%m-%d %H:%M:%S")` becomes `DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture)`. Format strings differ (`yyyy`, `MM` for month, **lower-case `mm` is minutes**), and passing `InvariantCulture` guards against a different regional calendar or separators.

---

# Part H. Outputs: templates and the coloring book

## H1. Jinja2 in .NET: choose a template engine

There is no official Jinja for .NET. Options:

| Engine | Syntax | Notes |
| --- | --- | --- |
| **Scriban** (NuGet) | `{{ for x in list }} ... {{ end }}` | Most capable and closest in spirit. Recommended |
| **Fluid** or **DotLiquid** (NuGet) | Liquid: `{% for x in list %} ... {% endfor %}` | Looks most like Jinja visually; fewer features (no real expressions or functions) |
| **No engine** | C# code with `StringBuilder` | Best when the logic is heavy and only programmers edit it |

**How to decide:** if shop people edit the `.JINJA` files, keep a template engine. If only you do, and the G-code templates are full of counters, `namespace(...)`, and macros, plain C# is often *easier to debug* (breakpoints, unit tests) than a template language. A hybrid works: C# builds a clean model; templates only format it.

The porting work is *mechanical*, but you must test it against your existing outputs (Part J: golden `.nc` files), because G-code is whitespace sensitive and every engine handles newlines slightly differently.

## H2. Rendering with Scriban

```csharp
using Scriban;
using Scriban.Runtime;

public static string RenderFile(string templatePath, object model)
{
    var template = Template.Parse(File.ReadAllText(templatePath), templatePath);
    if (template.HasErrors)
        throw new InvalidOperationException(string.Join(Environment.NewLine, template.Messages));

    var context = new TemplateContext();
    var globals = new ScriptObject();
    globals.Import(model);                 // each public property of 'model' becomes a template variable
    context.PushGlobal(globals);
    return template.Render(context);
}

// Usage: same context your GenerateDialog builds today
var text = RenderFile(path, new
{
    part = _part.ToDict(),
    extra_fields = _extraFields,           // Dictionary<string,string>
    offsets = _offsets,
    now = DateTime.Now.ToString("yyyy-MM-dd HH:mm"),
});
```

`new { part = ..., now = ... }` is an **anonymous type**: a throwaway object with those properties. Handy for template models.

How it works: `Template.Parse` reads the template text once and checks its syntax, and `HasErrors` lists mistakes with line numbers. `ScriptObject.Import(model)` reads the model's public properties **by reflection** (Gym 18) and makes each one a variable the template can use. `Render` runs the template against those variables and returns the text.

**Try it in the harness before porting a real template:**

```csharp
var t = Template.Parse("Hello {{ name }}! {{ for x in items }}[{{ x }}]{{ end }}");
var so = new ScriptObject(); so.Import(new { name = "MCC", items = new[] { 1, 2, 3 } });
var ctx = new TemplateContext(); ctx.PushGlobal(so);
Console.WriteLine(t.Render(ctx));            // Hello MCC! [1][2][3]
```

Then change it to pass `new { part = somePart.ToDict() }` and print `{{ part.part_number }}`. This proves that dictionaries from `ToDict()` work the way H2's point 1 says, before you depend on it.

Two behaviours that matter for porting:

1. **Scriban renames members to snake\_case by default.** A C# property `TaNumber` is `ta_number` in the template. Your templates already use snake\_case names (they were built on your `to_dict()` output), so passing the **`ToDict()` dictionaries** (keys already snake\_case) is the lowest-risk path: `part.sequences`, `seq.tool.assembly.ta_number` just work.
2. **Prefer properties over methods.** Your MPB classes have `kme_flag()` and `seq.get_programs()` methods. In C#, expose them as read-only **properties** (`public bool KmeFlag => ...;`) and change the template call from `seq.kme_flag()` to `seq.kme_flag`. ⚠ Verify in the Scriban docs how your version exposes .NET methods; properties are the safe route.

## H3. Translation guide: Jinja2 to Scriban

```text
Jinja2                                      Scriban
------------------------------------------  ------------------------------------------
{% for seq in part.sequences %}             {{ for seq in part.sequences }}
{% endfor %}                                {{ end }}
{% if x %} ... {% elif y %} ... {% else %}  {{ if x }} ... {{ else if y }} ... {{ else }}
{% endif %}                                 {{ end }}
{{ value }}                                 {{ value }}
{{ value | upper }}                         {{ value | string.upcase }}
{{ items | length }}                        {{ items | array.size }}     (or items.size)
{{ items | join(', ') }}                    {{ items | array.join ', ' }}
{{ value | default('x') }}                  {{ value ?? 'x' }}
{% set x = 5 %}                             {{ x = 5 }}
loop.index (1-based)                        for.index + 1   (for.index is 0-based; verify)
loop.first / loop.last                      for.first / for.last
{# comment #}                               {{ # comment }}
{%- tag -%}  (strip whitespace)             {{- tag -}}
{% macro f(a) %} ... {% endmacro %}         {{ func f(a) }} ... {{ end }}
{% for p, ops in seq.operations.items() %}  iterate a list of {key, ops} objects (see D4)
{% include 'x.j2' %}                        needs a custom template loader
trim_blocks / lstrip_blocks (your Environment)  no equivalent; use {{- -}} where needed
```

Notes:

- \u26a0 Verify any entry against the Scriban documentation for the version you install; syntax like `for.index` and the whitespace rules (`{{-` vs `{{~`) are the usual places for off-by-one-newline surprises.
- Your `get_jinja_env()` sets `trim_blocks=True, lstrip_blocks=True`. Those make Jinja swallow the newline after a block tag and indentation before it. Scriban has **no global switch**; you adjust each template's `{{ ... }}` tags with `-`. This is the single biggest source of diff noise in the golden files. Budget time for it.
- `ProgramGroup` (D4) is why `.items()` disappears: iterate `seq.programs`, then `prog.key` and `prog.ops`.
- Raw literal blocks in Scriban are written `{%{ ... }%}`.

## H4. Where templates live

Your Python loads templates from `get_base_path() / "templates"` (the PyInstaller bundle). In an add-in, put them in a **`templates` folder next to your DLL** and load them from disk. That way a template fix is a file copy, not a rebuild and a Mastercam restart. Keep a copy in the repo, include them in the deployment script (Part I), and list them with:

```csharp
static string[] ListTemplates(string dir) =>
    Directory.GetFiles(dir, "*.jinja").Concat(Directory.GetFiles(dir, "*.j2"))
             .Select(Path.GetFileNameWithoutExtension).Distinct().OrderBy(n => n).ToArray();
```

(Windows file matching is case-insensitive, so `*.jinja` already finds `.JINJA`; on your Python glob you listed both for portability.)

For the MPB flow, `MPB_CHOICES` becomes a `Dictionary<string, string[]>` with exactly the same entries. The context object you build in `_generate_mpb` becomes a class or an anonymous type, and `convert_part_to_mpb_sequences` becomes a static method returning `List<MpbSequence>`. The classic trap there: `offsets.get(op_key, {}).values()` yields values in dictionary order, so in C# build those lists with an explicit, ordered loop over `_opKeys`.

## H5. The coloring book (`color()`)

The 700-line f-string is the part that looks scariest and is actually the easiest to improve.

**Problem in Python:** every CSS/JS brace is doubled (`{{ ... }}`) so f-strings don't treat it as a placeholder. In C# you avoid this by **not building the page inside a string literal**:

1. Move the static parts into files in `MCC.Core/Templates/`: `coloring_book.css`, `coloring_book.js` and `coloring_book_page.html`. Edit them as real CSS/JS (with syntax highlighting and no doubled braces).
2. In Visual Studio, select each file, set **Build Action = Embedded Resource**. They are compiled *into* your DLL, so nothing can go missing at deploy time (this is the `sys._MEIPASS` replacement).
3. Read them at runtime:

```csharp
static string ReadResource(string fileName)
{
    var asm = typeof(ColoringBook).Assembly;
    // resource name = DefaultNamespace + folder + filename, joined with dots
    string name = asm.GetManifestResourceNames().First(n => n.EndsWith(fileName, StringComparison.OrdinalIgnoreCase));
    using (var s = asm.GetManifestResourceStream(name))
    using (var r = new StreamReader(s, Encoding.UTF8))
        return r.ReadToEnd();
}
```

How it works: an *embedded resource* is a file stored inside the DLL itself, next to the compiled code. `GetManifestResourceNames()` lists them by their full names (like `MCC.Core.Templates.coloring_book.css`), and `GetManifestResourceStream` opens one for reading, like a file. If `First(...)` throws *"Sequence contains no matching element"*, the Build Action wasn't set to *Embedded Resource*, so the file isn't in the DLL. Print `GetManifestResourceNames()` to see what *is* there.

4. Put **simple tokens** in the page file, like `@@PART_NUMBER@@`, `@@CSS@@`, `@@JS@@`, `@@SEQUENCE_TILES@@`, `@@SEQUENCE_CARDS@@`, and fill them with `string.Replace`. Tokens avoid every brace conflict with CSS, JavaScript template literals (`${...}`) and Scriban.
5. Build only the **dynamic** HTML (tiles and cards per sequence, program cards, balloon spans) in C# with `StringBuilder`.

The JavaScript that has Python variables injected (`{part_number}`, `{programs_list_json}`, `{offset}`) becomes a small `const CBOOK = { partNumber: "...", programs: [...], offset: 1 };` block that C# writes in (serialize with `JsonConvert.SerializeObject`), and the static JS reads from `CBOOK`. That also eliminates quoting bugs.

Things to improve while porting:

- **HTML-encode text.** Python inserts `{comment}`, `{tool_comment}`, `{holder_name}` raw into the page; a `<` or `&` in a comment breaks the layout. Use `System.Net.WebUtility.HtmlEncode(text)` for anything that came from Mastercam. (Be careful to encode *before* you add your own `<span>` wrappers, not after.)
- **The letter-to-number mapping.** Your loops use `string.ascii_letters.index(char.upper()) - 25` to turn a program-key letter prefix into a number (`A` becomes `1`, `B` becomes `2`...) while *mutating the string you're iterating*. Replace with one tested function:

```csharp
// Program keys like "O1101" or "OA101": first meaningful character as an operation number.
public static int? OpNumber(string programKey)
{
    string s = (programKey ?? "").Trim().Replace("O", "");
    if (s.Length == 0) return null;
    char c = char.ToUpperInvariant(s[0]);
    if (char.IsDigit(c)) return c - '0';
    if (c >= 'A' && c <= 'Z') return c - 'A' + 1;
    return null;
}
```

Then confirm against your golden outputs that behaviour for keys *with letters* is what you intend (the original has subtle behaviour there).

- **Minifying.** `minify_html_fallback` (BeautifulSoup + jsmin + csscompressor) can simply go; a few KB of whitespace isn't worth three dependencies. If you want it, **NUglify** (NuGet) minifies HTML/CSS/JS.
- **`os.chdir`** disappears: pass `outputFolder` into `ColoringBook.Write(part, outputFolder)` and use `Path.Combine`.
- The image placeholder files (`This file is a temporary file...` saved as `.png`) become `Directory.CreateDirectory(...)` and `File.WriteAllText(...)`. Keep the `if (File.Exists(...)) continue;` guard so you never overwrite real screenshots.
- Opening the result: `subprocess.Popen(["cmd","/c","start",...])` becomes

```csharp
Process.Start(new ProcessStartInfo(htmlFile) { UseShellExecute = true });
```

**Test the output the way you test everything else:** generate the same part from Python and C#, then diff the HTML (normalize whitespace first), and open both in a browser.

---

# Part I. Running safely in Mastercam: startup, paths, errors, deployment

## I1. The startup guard (your top-of-file code)

Your Python version, on an old version, shows a Win32 message box and then `raise SystemExit`. In an add-in:

- **Never exit.** Show a message and **return from `Run`**.
- **Do the network check in `Run`, not `Init`.** If the share `\\FS-PEASE\...` is slow or down, a blocking read in `Init` can make *Mastercam's startup hang*. In `Run`, add a timeout and **fail open** (let the user work) if the server can't be reached, unless your policy is the opposite.

```csharp
static bool VersionIsCurrent(out string message)
{
    message = null;
    try
    {
        var read = Task.Run(() => File.ReadAllText(SysFile));
        if (!read.Wait(3000)) return true;                  // server unreachable: don't block the user
        var json = JObject.Parse(read.Result);
        string latest = (string)json["cbook"] ?? "0.1";
        string mine = typeof(MccApp).Assembly.GetName().Version.ToString(3);   // 0.1.3
        if (latest == mine) return true;
        message = $"A new version of the MCC is available!\nPlease update from:\n{(string)json["cbookloc"] ?? FolderPath}";
        return false;
    }
    catch (Exception ex) { Log.Error(ex); return true; }
}
```

The names `SysFile` and `FolderPath` are your Python's `executables` JSON path and `cbookloc` folder: make them `const string` fields in `MccApp`. `Task.Run(...).Wait(3000)` is how to put a time limit on a call that has none: the read runs on a worker thread (Gym 17), and `Wait(3000)` gives up waiting after 3 seconds and returns `false`. The read may carry on in the background, but nobody is stuck behind it. Use it at the top of `Run`:

```csharp
if (!VersionIsCurrent(out string msg))
{
    MessageBox.Show(msg, "Master Control Center");
    return MCamReturn.NoErrors;          // stop this run; Mastercam carries on
}
```

Set the version in the project's `AssemblyInfo.cs` (under *Properties* in Solution Explorer) with `[assembly: AssemblyVersion("0.1.3.0")]`. Your check `version != "0.1.3"` compares the *exact* string, so decide whether "newer than latest" (a developer build) should also block; usually it should not.

Your "can't run from the root folder" check (`os.getcwd() == cbookloc`) disappears: an add-in is *installed*, not double-clicked. The equivalent question is "where do my DLLs live?" (I2).

## I2. Never use the current directory

In a Python app the working directory is yours. Inside Mastercam, `Environment.CurrentDirectory` and `Application.StartupPath` belong to Mastercam. Resolve everything from your **DLL's own location**:

```csharp
public static class AppPaths
{
    public static readonly string BaseDir =
        Path.GetDirectoryName(new Uri(typeof(AppPaths).Assembly.CodeBase).LocalPath);

    public static string Templates => Path.Combine(BaseDir, "templates");
    public static string Config    => Path.Combine(BaseDir, "config");
}
```

(`CodeBase` gives the original location even if .NET shadow-copied the DLL; `Assembly.Location` is the other common choice. Either is fine; just never `Environment.CurrentDirectory`.) This is your `get_base_path()`.

## I3. Configuration

A DLL's own `app.config` is **ignored** inside a host process (the host's config wins). Use what you already have: JSON files in `config/` (your `fields.json`), read with `JsonConvert`. For per-user settings (last machine, window size) write JSON under `%LOCALAPPDATA%\MCC\`.

## I4. Dependencies and the "could not load file or assembly" error

When you add NuGet packages (Newtonsoft.Json, Scriban, System.Data.SQLite), Visual Studio copies their DLLs into your output folder. For the add-in to work they must be **deployed beside your add-in DLL**. If .NET can't find them, add a resolver in a static constructor so it looks in your folder:

```csharp
public class MccApp : NetHookApp
{
    // Computed from THIS assembly, so it works even when MCC.Core.dll is the thing that's missing.
    static readonly string MyDir = Path.GetDirectoryName(typeof(MccApp).Assembly.Location);

    static MccApp()
    {
        AppDomain.CurrentDomain.AssemblyResolve += (s, args) =>
        {
            string dll = new AssemblyName(args.Name).Name + ".dll";
            string path = Path.Combine(MyDir, dll);
            return File.Exists(path) ? Assembly.LoadFrom(path) : null;
        };
    }
    // Init / Run ...
}
```

How it works (Gym 12, Step 3E): when .NET's normal search fails, it raises `AssemblyResolve` with the full name of what it wants, like `"Scriban, Version=5.0.0.0, Culture=neutral, PublicKeyToken=..."`. `new AssemblyName(...).Name` takes just `Scriban` from that, and the handler looks for `Scriban.dll` in your folder. Returning `null` means "not mine". A file-name check also quietly skips requests for things like `MCC.AddIn.resources` (localized-text assemblies .NET sometimes asks for), which you don't ship.

A `static MccApp()` constructor runs **once**, automatically, before the class is first used, so the handler is in place before `Init`. Two traps it avoids:

- `MyDir` uses only `MccApp`'s own assembly. `AppPaths` lives in `MCC.Core`, so using it here would make the handler *need* `MCC.Core.dll` in order to find `MCC.Core.dll`, and it would fail at exactly the moment it's needed.
- Nothing in this constructor may use a type from a dependency (no Newtonsoft, no Core). Same reason.

These need `using System.IO; using System.Reflection;`.

If two components want *different versions* of the same library (the classic is Newtonsoft.Json), prefer the version Mastercam already loaded: find Mastercam's version in its install folder and **install exactly that NuGet version** in your project. The alternative, merging your dependency into your DLL, is possible with tools such as ILRepack but is an advanced fallback.

## I5. Error handling pattern: one wrapper, used everywhere

```csharp
public static class Guard
{
    public static void Run(string what, Action action)
    {
        try { action(); }
        catch (Exception ex)
        {
            Log.Error(ex);
            MessageBox.Show($"{what} failed:\n\n{ex.Message}\n\nDetails were written to the log.",
                            "Master Control Center", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }
    }
}
```

Then every entry point is `Guard.Run("Load file", () => LoadFile(path));`: `Run`, `Init`, every button handler, every grid event. In `MainForm` keep `SafeRun(Action a) => Guard.Run("Operation", a);`.

Your Python `traceback.format_exc()` into the JSON/Traceback tab is `ex.ToString()` in C# (message, type and full stack trace). Keep that tab; it's very useful. Your idea of showing *origin* in validation messages (`[OPERATION 3 > ...]`) carries over unchanged since those are plain strings.

Guidelines: catch **specific** exceptions where you can recover (`XmlException`, `IOException`); use the broad `catch (Exception)` only at the boundary; **`throw;`** to rethrow; don't swallow silently (your empty `except Exception: pass` blocks exist in the DB repair code. Log those instead).

## I6. Deployment

Developers run from Visual Studio; users need your DLLs copied somewhere Mastercam can load them. ⚠ Verify exact folder and registration for your Mastercam version, then script it:

- Publish a **release folder** to the network (the equivalent of your `cbookloc`): your add-in DLL, all dependency DLLs (including `x64\SQLite.Interop.dll`), `templates\`, `config\`.
- A small `install.bat` or PowerShell script copies that folder to the *local* machine (so Mastercam never loads code over the network) and unblocks the files (`Unblock-File`) because Windows may flag DLLs copied from a share. It likely needs admin rights if the target is under `Program Files`. Ask IT.
- Use the version check (I1) to nag users to re-run the installer when a new release appears.
- Keep **per-Mastercam-year builds**: the SDK DLLs differ each year. Reference the Mastercam folder through an MSBuild property in the `.csproj` (`$(MastercamDir)`) so the year changes in one place.
- Put the solution in **Git**. Don't commit `bin/` and `obj/`. *Do* commit the golden test files.

---

# Part J. The procedure: port your real newest version

You have a larger app than the one I saw. Here is the order I would follow, with a stop-and-verify point after each step. Keep the Python app working the whole time; it is your **oracle** (the thing you compare against).

**Step 1. Inventory (half a day).** Open your newest Python code and list every `.py` file, class, and top-level function. Put each into a table with three columns: *Core* (no UI, no Mastercam), *UI*, *AddIn*. Rules of thumb: anything that doesn't `import PySide6` is Core. Mark which Python packages you import and look up the .NET replacement (Part K table). Mark anything that touches `os.getcwd()`, `sys.exit`, `ctypes`, `subprocess`: those need rethinking (Part I).

**Step 2. Hello World in Mastercam (Part B).** Don't proceed until you can hit a breakpoint inside Mastercam.

**Step 3. Golden files.** Pick 5 to 10 XML reports. With the Python app, save for each: the JSON (`to_dict`), the validation messages, the HTML coloring book, and the generated `.nc` set. Commit them under `/golden`.

**Step 4. Models (D1 to D4).** Port the dataclasses, `FromXml`, `ToDict`. Harness-compare JSON. Stop when all golden JSON matches.

**Step 5. Normalizer and parser (D5, D6).** Port `modify_xml` and `parse_mastercam_xml`. Compare validation messages **as text**. This is the step that will take the longest; the dynamic typing (`op` flipping from int to string) and forgiving slices are where bugs hide.

**Step 6. Outputs (Part H).** Coloring book first (it's one function and only reads the dict), then templates. Diff against golden outputs. Fix whitespace last.

**Step 7. Database (Part G).** Port `db.py` method by method behind `IPartRepository`. Write a small console test that opens a **copy** of your real database and calls each method, comparing results with what Python returns. Never develop against the production `.db` file.

**Step 8. UI (Part F).** Main window shell first, then dialogs in order of independence: help/about, validation panel, TA detail, TA browser, offsets, generate, tool editor. Each dialog is a Form with a constructor taking the data it needs and a result property. Add the Balloon window last, after you have read `balloon_tab.py` with the same Core/UI split in mind.

**Step 9. Wire into the add-in (Part B, I).** `Run` shows `MainForm`. Add `Guard`, logging, version check, resource paths.

**Step 10. Pilot.** Install on one programmer's machine, with the Python app still available. Collect failures in the log files, not in screenshots.

**Step 11. Phase 2 (Part E)** only after the pilot is stable: replace XML input with direct SDK calls, one field at a time.

**How to port a single function** (use this loop for each one):

1. Paste the Python function into a new C# file as a comment.
2. List its inputs and outputs and decide the C# types.
3. Translate line by line using Parts C and D, leaving the Python comment lines.
4. Compile; fix red squiggles.
5. Run the harness against the golden files; fix differences.
6. Delete the Python comment; commit.

When something resists, paste the function (and the inputs/outputs you expect) back here and ask. That's a much smaller problem than the whole app.

---

# Part K. Glossary of .NET things that usually don't make sense at first

**Solution / project / assembly / DLL.** A *solution* (`.sln`) groups *projects* (`.csproj`). Each project compiles to one *assembly*, a `.dll` or `.exe` file. Your add-in is an assembly that Mastercam loads.

**Namespace and `using`.** A namespace is a folder-like name (`MCC.Core.Models`) that prevents name clashes. `using System.IO;` at the top lets you write `File` instead of `System.IO.File`. This is `import`. (A *different* `using (var x = ...) { }` statement is the `with` block. Same keyword, two meanings.)

**NuGet.** The package manager (pip). *Tools, NuGet Package Manager* or `Install-Package Name`. Packages land in your project's references. `packages.config` or `PackageReference` records versions. Prefer `PackageReference` style.

**Reference, and Copy Local.** A *reference* makes another assembly usable by your project. *Copy Local = True* copies that DLL beside yours at build; set it **False** for Mastercam's own DLLs.

**Class vs struct vs interface vs enum.** *Class*: reference type, what you use 95% of the time. *Struct*: small value type. *Interface*: a contract of members (`IDisposable`, your `IPartSource`). *Enum*: a named set of constants (`MCamReturn.NoErrors`). Python dataclass = class.

**Field vs property.** A field is raw storage; a property (`{ get; set; }`) is a field with accessors and can hold logic later. Use properties for public members. Backing fields are named `_camelCase` by convention.

**Access modifiers.** `public` (everyone), `private` (this class only, the default for members), `internal` (this assembly), `protected` (this class and subclasses). Python's `_name` is only a convention; C# enforces it.

**`static`.** Belongs to the class itself, not an instance. `static class Parse` holds helpers (module-level functions). `Parse.Int(...)` is called without creating anything.

**`var`.** Compiler infers the type. Still statically typed. `var errors = new List<string>();` is the same as `List<string> errors = new List<string>();`.

**Generics** (`List<T>`, `Dictionary<K,V>`, `IEnumerable<T>`). Type parameters in angle brackets. `List<string>` is `List[str]` and the compiler enforces it.

**`IEnumerable<T>` and LINQ.** The "anything you can loop over" type (Python's iterable). LINQ operators are **lazy**: `Where(...)` doesn't run until you enumerate (`foreach`, `ToList()`, `Count()`). If you enumerate a lazy query twice it runs twice; call `ToList()` to freeze it.

**Nullable.** Reference types (`string`, classes) can be `null`; value types (`int`, `bool`, `double`) cannot, unless declared `int?`. `?.` is null-safe access (`a?.B` is `a.B if a else None`). `??` means "if null use this". Calling a member on `null` throws `NullReferenceException`, the C# `AttributeError: 'NoneType'...`.

**Delegates, events, lambdas.** A delegate is a function-typed variable (`Action`, `Func<int,bool>`). An event is a delegate other code may subscribe to with `+=`. A lambda `(a, b) => a + b` is an anonymous function. Everything in Part C4 builds on these.

**Extension methods.** A static method in a static class, with `this` on the first parameter, that you can call as if it belonged to that type (`xml.Text("NAME")`, `str.Left(7)`).

**`IDisposable`, `using`, and the garbage collector.** The GC frees *memory* eventually; it doesn't promptly release *files, connections, window handles*. Anything holding those implements `IDisposable`; `using` calls `Dispose()` at the end of the block even if an exception occurs. If a type has `Dispose`, wrap it.

**`async` / `await`.** Lets a method wait for something without freezing the UI thread. `await Task.Run(() => work)` runs `work` on a pool thread. See F11 for the Mastercam restriction.

**Culture and encoding.** *Culture* affects number/date parsing and formatting. Use `CultureInfo.InvariantCulture` for anything coming from or going to files. *Encoding*: `File.WriteAllText(path, text)` writes UTF-8 *without* a BOM by default in modern frameworks, but explicitly pass `new UTF8Encoding(false)` when output must be byte-exact (G-code!). Mastercam XML reports are UTF-16.

**Attributes** `[Like("this")]`. Metadata on classes/members: serializer rules (`[JsonProperty("ta_number")]`), assembly version, designer hints. Python decorators are the nearest analog, but attributes don't run code by themselves.

**Reflection.** Inspect types at runtime. This is your `dataclasses.fields(Tool)` trick in the Template Tag Reference dialog:

```csharp
foreach (var p in typeof(Tool).GetProperties())
    rows.Add(($"{{{{ seq.tool.{ToSnake(p.Name)} }}}}", "Tool." + p.Name));

// "FluteLength" -> "flute_length", the same renaming Scriban does (H2)
static string ToSnake(string name) =>
    string.Concat(name.Select((ch, i) => i > 0 && char.IsUpper(ch) ? "_" + char.ToLowerInvariant(ch) : char.ToLowerInvariant(ch).ToString()));
```

Inside a `$"..."` string, `{` starts a placeholder, so a literal brace is written doubled: `{{{{` prints `{{`. The line produces `{{ seq.tool.flute_length }}`. `Select((ch, i) => ...)` is the LINQ overload that also hands you each item's position, Python's `enumerate`.

**Exceptions.** Same model as Python. `finally` runs always. Custom exceptions derive from `Exception` (G5). Use `throw;` to rethrow.

**Partial classes and the Designer.** See F4.

**Debug vs Release; x64 vs Any CPU.** Debug builds include symbols and aren't optimized. Build x64 for Mastercam. Release is what you deploy once it works.

**Binding redirects and `app.config`.** .NET Framework resolves exact assembly versions and sometimes needs *redirects* for version mismatches. In a host process these come from the host. This is why version-matching Mastercam's libraries (I4) matters.

**String equality.** `==` on strings compares *content* (like Python). Case-sensitive. For case-insensitive use `string.Equals(a, b, StringComparison.OrdinalIgnoreCase)`.

## K2. Python to C# cheat sheet

| Python (yours) | C# |
| --- | --- |
| `import json; json.load(f)` | `JsonConvert.DeserializeObject<T>(File.ReadAllText(p))` or `JObject.Parse(...)` |
| `json.dumps(d, indent=2)` | `JsonConvert.SerializeObject(d, Formatting.Indented)` |
| `dataclass` | `class` with `{ get; set; }` properties |
| `Optional[str]` | `string` (may be `null`) / `int?` |
| `List[X]` / `Dict[K,V]` | `List<X>` / `Dictionary<K,V>` |
| `d.get(k, default)` | `d.TryGetValue(k, out var v) ? v : default` |
| `x in list` | `list.Contains(x)` |
| `x in dict` | `dict.ContainsKey(x)` |
| `set()` | `HashSet<T>` (`.Add` returns false if present) |
| `len(x)` | `x.Count` (collections) / `x.Length` (string, array) |
| `[f(x) for x in xs if c(x)]` | `xs.Where(c).Select(f).ToList()` |
| `sorted(xs)` | `xs.OrderBy(x => x).ToList()` |
| `", ".join(xs)` | `string.Join(", ", xs)` |
| `s.strip()` / `.lstrip("O")` | `s.Trim()` / `s.TrimStart('O')` |
| `s.replace(a, b)` | `s.Replace(a, b)` |
| `s.startswith(x)` | `s.StartsWith(x, StringComparison.Ordinal)` |
| `s.isnumeric()` | `s.Length > 0 && s.All(char.IsDigit)` |
| `s[0:n]` | `s.Left(n)` helper (C3) |
| `f"{x:05d}"` | `x.ToString("D5")` or `x.ToString().PadLeft(5, '0')` |
| `float(s)` in try/except | `double.TryParse(s, NumberStyles.Float, CultureInfo.InvariantCulture, out d)` |
| `re.search / findall / sub` | `Regex.Match / Matches / Replace` |
| `os.path.exists(p)` | `File.Exists(p)` / `Directory.Exists(p)` |
| `os.makedirs(p, exist_ok=True)` | `Directory.CreateDirectory(p)` |
| `shutil.copy2(a, b)` | `File.Copy(a, b, true)` |
| `Path(p).glob("*.xml")` | `Directory.GetFiles(p, "*.xml")` |
| `getpass.getuser()` | `Environment.UserName` |
| `datetime.now()` | `DateTime.Now` |
| `subprocess.Popen(["cmd","/c","start",...])` | `Process.Start(new ProcessStartInfo(f) { UseShellExecute = true })` |
| `ctypes.windll.user32.MessageBoxW` | `MessageBox.Show(text, title, buttons, icon)` |
| `traceback.format_exc()` | `ex.ToString()` |
| `raise SystemExit` | **Don't.** Show a message and `return` |
| `sys._MEIPASS` / `__file__` | `typeof(X).Assembly` location, or embedded resources |
| `getattr(obj, name)` | reflection: `obj.GetType().GetProperty(name).GetValue(obj)` |
| PyInstaller bundle | folder of DLLs + `install.bat` |
| `pip install x` | NuGet package |
| BeautifulSoup / jsmin / csscompressor | none needed, or NUglify |
| `jinja2` | Scriban (or Fluid) |
| `sqlite3` | System.Data.SQLite / Microsoft.Data.Sqlite |
| `PySide6` | Windows Forms (or WPF) |
| `xml.etree.ElementTree` | `System.Xml.Linq` (`XDocument`, `XElement`) |

## K3. Where to go next

- The **Mastercam SDK help and sample projects** are your most reliable source for exact member names; start with the sample that opens a form.
- Microsoft's **C# documentation and "Tour of C#"** on Microsoft Learn, plus Windows Forms docs, cover everything in Part C and F in more depth.
- Your Mastercam reseller or the Mastercam developer community for SDK-specific questions (licensing, ribbon integration, version changes).
- Bring any function, error message or stack trace back to me, with the Python original beside it; I can translate it with you, and explain every new .NET concept it uses.

Good luck. Do Part B first.

---

# Part L. Building the new storage: per-part files plus a master

*Added after we looked at your `db.py`. This replaces the single shared database from Part G with the design you proposed: one database per part and machine, and a master that is updated only when a new project is generated. Read Part G first for the basics (connections, parameters, transactions); this part builds on them.*

## L1. The design in one picture

```text
\\server\MCC\
  parts\
    1234567__OM09.db            one file per part + machine (source of truth)
    1234567__OM09.db.lock       exists only while someone is editing that file
  master\
    master.db                   DERIVED: TAs, usage index, parts summary
    master.db.lock
  backups\                      rotating copies made on every save

On each user's PC (fast and safe):
  %LOCALAPPDATA%\MCC\work\     the copy you actually open with SQLite
  %LOCALAPPDATA%\MCC\cache\    read-only copy of master.db for browsing
```

Four rules. Everything below exists to enforce them:

1. **Never run SQLite directly on the share.** Copy the file to your PC, work there, copy it back. SQLite was designed for local disks; the network is where your corruption came from.
2. **One writer per file**, enforced by a lock file.
3. **The master is disposable.** If it ever breaks, delete it and rebuild it from the part files.
4. **Boring SQLite settings:** default rollback journal (not WAL), connection pooling off, schema migration only when the version number says so.

This also fixes the bug from your current code where part + machine isn't really the key: **now it's literally the filename.**

## L2. Five .NET ideas you need before the code

The code in this part leans on five ideas. If one is fuzzy, reread it here, then look at where it appears.

1. **`FileMode.CreateNew`** opens a file *only if it doesn't exist yet* and otherwise throws `IOException`. The check-and-create is one step performed by the operating system, so two people can't both succeed. That's what makes it usable as a lock.
2. **`IDisposable` and `using`.** An object that holds something external (a file, a connection, a lock) has a `Dispose()` method that releases it. `using (var x = ...) { }` calls `Dispose()` when the block ends, even if an exception happens inside. We'll make our *lock* disposable so "release the lock" can never be forgotten.
3. **`try / catch / finally`.** `finally` always runs. `catch { cleanup; throw; }` means "clean up, then let the error continue upward".
4. **Transactions.** `BeginTransaction()` ... `Commit()`: either every statement in between is saved or none are. If the `using` block ends without `Commit()`, SQLite rolls back.
5. **`out` parameters.** A method can hand back a second result through a parameter marked `out`. `TryAcquire(path, out string heldBy)` returns the lock (or null) *and* tells you who has it if it failed.

## L3. A key for part + machine

```csharp
using System;
using System.IO;

public sealed class PartKey
{
    public string PartNumber { get; }
    public string Machine { get; }

    public PartKey(string partNumber, string machine)
    {
        if (string.IsNullOrWhiteSpace(partNumber)) throw new ArgumentException("Part number is required.", nameof(partNumber));
        if (string.IsNullOrWhiteSpace(machine)) throw new ArgumentException("Machine is required.", nameof(machine));
        PartNumber = partNumber.Trim().ToUpperInvariant();
        Machine = machine.Trim().ToUpperInvariant();
    }

    // "1234567__OM09": safe to use as a file name
    public string FileStem => Clean(PartNumber) + "__" + Clean(Machine);

    static string Clean(string s)
    {
        foreach (char c in Path.GetInvalidFileNameChars()) s = s.Replace(c, '_');
        return s;
    }
}
```

What's new here: `sealed` (nobody can inherit from this class; use it by default for classes you don't plan to extend), a **get-only property** (`{ get; }`) that can only be assigned in the constructor, `nameof(partNumber)` (the parameter's name as a string, which stays correct if you rename it), and throwing `ArgumentException` to refuse bad input early.

## L4. A tiny SQL helper that keeps your Python SQL unchanged

Your Python uses `?` placeholders and tuples. `System.Data.SQLite` supports the same positional `?` style, so with one helper you can paste your existing SQL almost untouched:

```csharp
using System;
using System.Collections.Generic;
using System.Data.SQLite;

public static class Sql
{
    static SQLiteCommand Make(SQLiteConnection c, string sql, object[] args)
    {
        var cmd = c.CreateCommand();
        cmd.CommandText = sql;
        foreach (var a in args)
            cmd.Parameters.Add(new SQLiteParameter { Value = a ?? DBNull.Value });   // filled in order, one per '?'
        return cmd;
    }

    public static int Exec(SQLiteConnection c, string sql, params object[] args)
    {
        using (var cmd = Make(c, sql, args)) return cmd.ExecuteNonQuery();
    }

    public static object Scalar(SQLiteConnection c, string sql, params object[] args)
    {
        using (var cmd = Make(c, sql, args)) return cmd.ExecuteScalar();
    }

    // Like your cursor.fetchall() + dict(row)
    public static List<Dictionary<string, object>> Rows(SQLiteConnection c, string sql, params object[] args)
    {
        var result = new List<Dictionary<string, object>>();
        using (var cmd = Make(c, sql, args))
        using (var r = cmd.ExecuteReader())
        {
            while (r.Read())
            {
                var row = new Dictionary<string, object>();
                for (int i = 0; i < r.FieldCount; i++)
                    row[r.GetName(i)] = r.IsDBNull(i) ? null : r.GetValue(i);
                result.Add(row);
            }
        }
        return result;
    }

    // Safe readers for row values (null becomes "")
    public static string Str(Dictionary<string, object> row, string key)
        => row.TryGetValue(key, out var v) && v != null ? Convert.ToString(v) : "";
}
```

`params object[] args` means "any number of extra arguments", so `Sql.Exec(c, "DELETE FROM t WHERE a = ? AND b = ?", a, b)` works like `execute(sql, (a, b))`. `a ?? DBNull.Value` is "use `a`, or the database's NULL if it's null". This is the helper you built in Gym 20, plus `Rows`.

**Try it before building on it**, in the harness, against an in-memory database:

```csharp
using (var c = new SQLiteConnection("Data Source=:memory:;Version=3;"))
{
    c.Open();
    Sql.Exec(c, "CREATE TABLE t (a TEXT, b INTEGER)");
    Sql.Exec(c, "INSERT INTO t VALUES (?, ?)", "x", 1);
    Sql.Exec(c, "INSERT INTO t VALUES (?, ?)", null, 2);          // null becomes SQL NULL
    foreach (var row in Sql.Rows(c, "SELECT * FROM t"))
        Console.WriteLine("[" + Sql.Str(row, "a") + "] " + row["b"] + " (" + row["b"].GetType().Name + ")");
}
```

Expected: `[x] 1 (Int64)`, then `[] 2 (Int64)`. Note the `Int64` again (Gym 20): an `INTEGER` column always comes back as `long`. That's why the code below uses `Convert.ToInt32(...)` and `Convert.ToInt64(...)` rather than casts.

## L5. The per-part database and versioned migration

Each part file contains everything about *one* part on *one* machine. (The balloon tables are ported from `db_balloons.py`, which I haven't seen; copy those `CREATE TABLE` statements across and drop the `partnumber` column if it's redundant.)

```csharp
public static class PartSchema
{
    public const int Current = 1;

    const string Version1 = @"
CREATE TABLE part_info (
    id INTEGER PRIMARY KEY CHECK (id = 1),         -- exactly one row
    partnumber TEXT, machine TEXT, rev TEXT, description TEXT,
    programnumber TEXT, programmer TEXT, updated_at TEXT);
CREATE TABLE part_versions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    part_data TEXT NOT NULL, saved_by TEXT, saved_at TEXT, note TEXT);
CREATE TABLE part_changes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    changed_at TEXT, changed_by TEXT, field_path TEXT, field_name TEXT,
    old_value TEXT, new_value TEXT);
CREATE TABLE sequence_tools (                      -- the tool as used on this part
    seq_number INTEGER PRIMARY KEY,
    ta_number TEXT, holder_name TEXT, holder_catalog TEXT, holder_manufacturer TEXT,
    tool_code TEXT, tool_comment TEXT, tool_diameter TEXT, tool_type TEXT,
    tool_oal TEXT, tool_flutes TEXT, stick_out TEXT,
    programs TEXT, op_numbers TEXT, rotations TEXT, fpt_range TEXT, sfm_range TEXT);
CREATE TABLE seq_edits (
    seq_number INTEGER PRIMARY KEY,
    ta_number TEXT, tool_comment TEXT, holder_name TEXT, stick_out TEXT, updated_at TEXT);
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT);   -- pdf path, etc.
";

    public static void Migrate(SQLiteConnection conn)
    {
        int version = Convert.ToInt32(Sql.Scalar(conn, "PRAGMA user_version;"));
        if (version >= Current) return;            // already up to date: do nothing on every later open

        using (var tx = conn.BeginTransaction())
        {
            if (version < 1) RunScript(conn, Version1);
            // if (version < 2) RunScript(conn, "ALTER TABLE ... ;");   // future changes go here
            Sql.Exec(conn, "PRAGMA user_version = " + Current + ";");
            tx.Commit();
        }
    }

    static void RunScript(SQLiteConnection c, string script)
    {
        using (var cmd = c.CreateCommand()) { cmd.CommandText = script; cmd.ExecuteNonQuery(); }
    }
}
```

The key habit: **`user_version` is a number stored inside the database file.** `Migrate` only touches the schema when the file is older than the code. When you later add a column, you add an `if (version < 2)` block and bump `Current`; you never edit old blocks. That replaces your "migrate on every open" and means two people opening at once can't both be altering tables.

`@"..."` is a verbatim string that can span lines (used here for a SQL script). `const` is a value fixed at compile time.

`RunScript` sends the whole multi-statement script in one command. System.Data.SQLite runs the statements one after another. All of them run inside `Migrate`'s transaction, so if statement 4 fails, statements 1 to 3 are rolled back and `user_version` stays at 0. The next open simply tries again from the start.

**See the version number yourself.** Open a migrated part file in **DB Browser for SQLite** (free) and run `PRAGMA user_version;`: it says `1`. Set it back to `0` with `PRAGMA user_version = 0;`, drop a table, and open the file through your code again. `Migrate` sees `0`, tries to recreate *all* tables, and fails on the ones that still exist. That's why version blocks must only ever **add** to what the previous version left.

## L6. The lock: a file that says "I'm editing this"

```csharp
using System;
using System.IO;
using System.Text;

public sealed class FileLock : IDisposable
{
    readonly string _path;
    FileStream _stream;

    FileLock(string path, FileStream stream) { _path = path; _stream = stream; }

    // Returns the lock if we got it. Otherwise returns null and 'heldBy' says who has it.
    public static FileLock TryAcquire(string lockPath, out string heldBy)
    {
        heldBy = null;
        Directory.CreateDirectory(Path.GetDirectoryName(lockPath));

        for (int attempt = 0; attempt < 2; attempt++)
        {
            try
            {
                // CreateNew: fails if the file already exists. FileShare.Read: others may read it
                // but can NOT delete or write it while we hold it open.
                var fs = new FileStream(lockPath, FileMode.CreateNew, FileAccess.Write, FileShare.Read);
                string who = Environment.UserName + " on " + Environment.MachineName + " since " + DateTime.Now.ToString("s");
                byte[] bytes = Encoding.UTF8.GetBytes(who);
                fs.Write(bytes, 0, bytes.Length);
                fs.Flush();
                return new FileLock(lockPath, fs);
            }
            catch (IOException)
            {
                // The file exists. Is someone really using it, or did a crash leave it behind?
                try { File.Delete(lockPath); continue; }          // deletes only if nobody has it open => it was stale
                catch (IOException) { }                           // still open elsewhere => genuinely locked
                catch (UnauthorizedAccessException) { }
                heldBy = ReadWho(lockPath);
                return null;
            }
        }
        return null;
    }

    static string ReadWho(string path)
    {
        try
        {
            using (var fs = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite))
            using (var r = new StreamReader(fs)) return r.ReadToEnd();
        }
        catch { return "another user"; }
    }

    public void Dispose()
    {
        if (_stream == null) return;
        _stream.Dispose();
        _stream = null;
        try { File.Delete(_path); } catch { /* best effort */ }
    }
}
```

How it works, step by step:

- Taking the lock is creating a file. Only one person's `CreateNew` can succeed.
- We **keep the file open** (`_stream`) for as long as we hold the lock. While it's open, Windows refuses to delete it.
- If the program or Mastercam crashes, Windows closes the handle automatically. The file is left behind, *but nobody has it open any more*, so the next person's `File.Delete` succeeds. That's the stale-lock detection. If the delete fails, someone really is holding it.
- The two-attempt loop is just "if you cleared a stale lock, try once more".

⚠ Verify on your own network: crash an app that holds a lock (kill it in Task Manager from another PC's view) and confirm the next person can take it over. Some servers keep a dead client's handle alive for a short time; if so, add a retry with a pause.

The `FileStream` arguments are where the guarantee comes from, so read them slowly. `FileMode.CreateNew` means "create, and fail if it exists". `FileAccess.Write`: we'll write to it. `FileShare.Read` is the permission we grant **others while we hold it open**: they may read it (so `ReadWho` works), but not write it and **not delete it**. The stale-lock test relies on that last part. `ReadWho` opens with `FileShare.ReadWrite` because *it* must allow the holder's existing write access, or Windows would refuse to open it at all.

**Try it on your own PC first**, with two console windows. Make a harness command that takes the lock, prints "got it", and waits for Enter (`Console.ReadLine()`) before disposing. Start it twice: the second prints the first one's user and time. Press Enter in the first, run the second again, and it gets the lock. Then kill the first with Task Manager while it holds the lock, and run the second again: it clears the stale file and gets it.

## L7. Check out, work locally, check in: `CheckedOutDb`

One class handles the whole routine, and you use it for both part files and the master:

```csharp
public sealed class CheckedOutDb : IDisposable
{
    readonly string _serverFile, _localFile, _backupDir;
    FileLock _lock;
    public SQLiteConnection Conn { get; private set; }

    CheckedOutDb(string serverFile, string localFile, string backupDir, FileLock l, SQLiteConnection conn)
    { _serverFile = serverFile; _localFile = localFile; _backupDir = backupDir; _lock = l; Conn = conn; }

    // Returns null (and says who) if somebody else is editing the file.
    public static CheckedOutDb Open(string serverFile, string localDir, string backupDir,
                                    Action<SQLiteConnection> migrate, out string heldBy)
    {
        var l = FileLock.TryAcquire(serverFile + ".lock", out heldBy);
        if (l == null) return null;
        try
        {
            Directory.CreateDirectory(localDir);
            string local = Path.Combine(localDir, Path.GetFileName(serverFile));
            if (File.Exists(serverFile)) File.Copy(serverFile, local, true);    // fresh local copy
            else if (File.Exists(local)) File.Delete(local);                    // brand-new part: start empty

            var conn = new SQLiteConnection("Data Source=" + local + ";Version=3;Pooling=False;Journal Mode=Delete;");
            conn.Open();
            migrate(conn);
            return new CheckedOutDb(serverFile, local, backupDir, l, conn);
        }
        catch
        {
            l.Dispose();          // we took the lock but failed afterwards: give it back, then rethrow
            throw;
        }
    }

    // Copy the local file back to the server. Call it after each logical save (no open transaction).
    public void Save()
    {
        Directory.CreateDirectory(Path.GetDirectoryName(_serverFile));
        Directory.CreateDirectory(_backupDir);

        string tmp = _serverFile + ".tmp";
        File.Copy(_localFile, tmp, true);
        if (new FileInfo(tmp).Length != new FileInfo(_localFile).Length)
            throw new IOException("Copy to server was incomplete. Nothing was replaced.");

        if (File.Exists(_serverFile))
        {
            string bak = Path.Combine(_backupDir, Path.GetFileName(_serverFile) + "." + DateTime.Now.ToString("yyyyMMdd_HHmmss") + ".bak");
            File.Replace(tmp, _serverFile, bak, true);       // swaps in the new file, keeps the old one as 'bak'
            Prune(_backupDir, Path.GetFileName(_serverFile) + ".*.bak", 10);
        }
        else File.Move(tmp, _serverFile);
    }

    static void Prune(string dir, string pattern, int keep)
    {
        var old = new DirectoryInfo(dir).GetFiles(pattern).OrderByDescending(f => f.LastWriteTimeUtc).Skip(keep);
        foreach (var f in old) { try { f.Delete(); } catch { } }
    }

    public void Dispose()
    {
        if (Conn != null) { Conn.Dispose(); Conn = null; }
        if (_lock != null) { _lock.Dispose(); _lock = null; }
    }
}
```

All the locations in one place, so the share's path is written exactly once:

```csharp
public static class Paths
{
    public static string Root = @"\\server\MCC";            // ⚠ your share; read it from config/ (I3) in the real app
    public static string PartsDir   => Path.Combine(Root, "parts");
    public static string MasterFile => Path.Combine(Root, "master", "master.db");
    public static string Backups    => Path.Combine(Root, "backups");
    static string Local => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MCC");
    public static string LocalWork  => Path.Combine(Local, "work");
    public static string Cache      => Path.Combine(Local, "cache");
    public static string PartFile(PartKey k) => Path.Combine(PartsDir, k.FileStem + ".db");
}
```

For testing, set `Paths.Root` to a local folder like `C:\temp\mcc-test` (L11). The same code then runs against a safe copy.

Using it from the UI (`machine` is whatever your app calls the machine, such as the text in the Machine box from F3):

```csharp
string heldBy;
var key = new PartKey(part.PartNumber, machine);
var db = CheckedOutDb.Open(Paths.PartFile(key), Paths.LocalWork, Paths.Backups, PartSchema.Migrate, out heldBy);
if (db == null)
{
    MessageBox.Show("This part is being edited by:\n" + heldBy, "Locked");
    return;
}
using (db)
{
    string now = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture);
    using (var tx = db.Conn.BeginTransaction())
    {
        Sql.Exec(db.Conn, @"INSERT OR REPLACE INTO part_info (id, partnumber, machine, programmer, updated_at)
                            VALUES (1, ?, ?, ?, ?)", key.PartNumber, key.Machine, Environment.UserName, now);
        Sql.Exec(db.Conn, "INSERT INTO part_versions (part_data, saved_by, saved_at) VALUES (?, ?, ?)",
                 JsonConvert.SerializeObject(part.ToDict()), Environment.UserName, now);
        // ... sequence_tools rows, one Sql.Exec per sequence ...
        tx.Commit();
    }
    db.Save();       // copies the file back to the server, keeping a backup
}                    // Dispose(): closes the connection and releases the lock
```

`PartSchema.Migrate` is passed without parentheses: it's the method itself, as an `Action<SQLiteConnection>` (Gym 15). `Open` calls it on the fresh connection, so `CheckedOutDb` works for both schemas without knowing either. `INSERT OR REPLACE` with the fixed `id = 1` keeps `part_info` at exactly one row: the `CHECK (id = 1)` in L5 refuses any other.

Things worth understanding:

- **`Pooling=False`** stops the library from keeping the file open after you dispose the connection, which would block deleting or copying it.
- **`Journal Mode=Delete`** is the default rollback journal. Copying the `.db` while a connection is open but idle (no transaction running) gives a consistent file; that's why `Save()` is only called *after* a commit.
- **`File.Replace`** swaps files in one operation and keeps the old one as the backup. The temp file (`.tmp`) plus the size check means a network hiccup can't leave you with half a file in place of a good one. It needs all three files (`.tmp`, the server file and the backup) on the **same drive or share**, which is why `.tmp` sits beside the server file and `backups\` is on the same share. A backup folder on another server would make it throw.
- **`OrderByDescending(...).Skip(keep)`** is LINQ: sort newest first, skip the 10 newest, delete the rest. (You'll need `using System.Linq;`.) That's the "backup retention" your current code lacks.
- A **read-only view** of someone else's part needs no lock: copy the file to your cache folder and open it with `Read Only=True` in the connection string.

## L8. The master database and the TA rules

The master is *derived* data and lives at `master\master.db`. Same checkout routine, a different schema (note that `parts` is now keyed by part **and** machine):

```sql
CREATE TABLE tas (ta_number TEXT PRIMARY KEY, holder_name TEXT, holder_catalog TEXT,
    holder_manufacturer TEXT, tool_code TEXT, tool_comment TEXT, tool_diameter TEXT,
    tool_type TEXT, tool_oal TEXT, tool_flutes TEXT, stick_out TEXT, first_seen TEXT, last_seen TEXT);
CREATE INDEX idx_tas_fp ON tas (holder_name, tool_code);
CREATE TABLE ta_parts (id INTEGER PRIMARY KEY AUTOINCREMENT,
    ta_number TEXT NOT NULL REFERENCES tas(ta_number),
    partnumber TEXT NOT NULL, machine TEXT NOT NULL, seq_number INTEGER,
    programs TEXT, op_numbers TEXT, rotations TEXT, fpt_range TEXT, sfm_range TEXT, recorded_at TEXT);
CREATE INDEX idx_ta_parts_ta ON ta_parts (ta_number);
CREATE TABLE parts (partnumber TEXT NOT NULL, machine TEXT NOT NULL, rev TEXT,
    description TEXT, programnumber TEXT, programmer TEXT, merged_at TEXT,
    PRIMARY KEY (partnumber, machine));
CREATE TABLE ta_changes (id INTEGER PRIMARY KEY AUTOINCREMENT, ta_number TEXT NOT NULL,
    changed_at TEXT, changed_by TEXT, field_name TEXT, old_value TEXT, new_value TEXT);
CREATE TABLE merged_files (file_name TEXT PRIMARY KEY, size_bytes INTEGER,
    modified_utc TEXT, merged_at TEXT, merged_by TEXT);
CREATE TABLE merge_warnings (id INTEGER PRIMARY KEY AUTOINCREMENT,
    merged_at TEXT, file_name TEXT, message TEXT);
```

`merged_files` is how the master remembers what it has already absorbed. `merge_warnings` is where the "consider TA123 instead" notes go so a person can review them later instead of the merge failing.

**Fixing the NA-number collision.** Instead of a counter (which two people can bump at the same time), make the `NA` number a **hash of the tool's fingerprint**. Every PC computes the same number for the same tool, with no coordination:

```csharp
using System.Globalization;
using System.Security.Cryptography;

public static class Fingerprint
{
    public static string Norm(string s) => (s ?? "").Trim().ToUpperInvariant();

    // your norm_float(): "1.50" and "1.5" must compare equal
    public static string NormFloat(string s)
    {
        string t = (s ?? "").Trim();
        return Parse.TryDouble(t, out double d) ? Math.Round(d, 4).ToString("0.####", CultureInfo.InvariantCulture) : t;
    }

    public static string Key(string holder, string code, string stickOut)
        => Norm(holder) + "|" + Norm(code) + "|" + NormFloat(stickOut);

    public static string NaNumber(string holder, string code, string stickOut)
    {
        using (var sha = SHA1.Create())          // not for security, just a stable short fingerprint
        {
            byte[] h = sha.ComputeHash(Encoding.UTF8.GetBytes(Key(holder, code, stickOut)));
            return "NA" + BitConverter.ToString(h, 0, 6).Replace("-", "");     // e.g. NA3FA2C19B07E4
        }
    }
}
```

(`Encoding` needs `using System.Text;`.)

How it works: a *hash* turns any text into a fixed-size jumble of bytes. The same text always gives the same bytes, on every PC, and a tiny change to the text gives completely different bytes. SHA-1 gives 20 bytes, and we keep the first 6 as 12 hex characters.

**Why 6 bytes and not 3.** Two *different* tools can get the same short number by chance, and the odds grow much faster than you'd guess (the "birthday problem"). With 3 bytes there are about 16.7 million possible numbers. That sounds like plenty, but with 5,000 distinct tools the chance that *some* two collide is about 50%, and then the second tool's `INSERT` fails on the primary key and that part's merge fails. With 6 bytes (281 trillion values), 5,000 tools have about a 1-in-10-billion chance. Check it yourself: the rough odds are `n² / (2 × number of values)`.

Try it in the harness: print `NaNumber("BT40 ER32", "EM-500", "1.50")` and `NaNumber("bt40 er32 ", "EM-500", "1.5")`. They're the same, because `Norm` and `NormFloat` ran first. Change one letter of the code and the whole number changes.

Now your `_validate_and_upsert_ta`, ported as a class that works inside the merge's transaction. The three cases are the same as your Python: *unknown tool* (mint or reuse an NA), *new real TA* (insert, warn about duplicates), *existing real TA* (update, warn about mismatches):

```csharp
public class ToolSnapshot
{
    public string TaNumber, HolderName, HolderCatalog, HolderManufacturer, ToolCode, ToolComment,
                  ToolDiameter, ToolType, ToolOal, ToolFlutes, StickOut;

    public static ToolSnapshot FromRow(Dictionary<string, object> r) => new ToolSnapshot
    {
        TaNumber = Sql.Str(r, "ta_number"), HolderName = Sql.Str(r, "holder_name"),
        HolderCatalog = Sql.Str(r, "holder_catalog"), HolderManufacturer = Sql.Str(r, "holder_manufacturer"),
        ToolCode = Sql.Str(r, "tool_code"), ToolComment = Sql.Str(r, "tool_comment"),
        ToolDiameter = Sql.Str(r, "tool_diameter"), ToolType = Sql.Str(r, "tool_type"),
        ToolOal = Sql.Str(r, "tool_oal"), ToolFlutes = Sql.Str(r, "tool_flutes"), StickOut = Sql.Str(r, "stick_out"),
    };
}

public class TaRegistry
{
    readonly SQLiteConnection _c;
    public TaRegistry(SQLiteConnection master) { _c = master; }

    // Returns the TA number to link this tool to (null = nothing worth storing).
    public string Resolve(ToolSnapshot t, string now, out string warning)
    {
        warning = null;
        string ta = (t.TaNumber ?? "").Trim();
        bool isReal = ta.StartsWith("TA", StringComparison.OrdinalIgnoreCase);
        string key = Fingerprint.Key(t.HolderName, t.ToolCode, t.StickOut);

        if (!isReal)
        {
            if (Fingerprint.Norm(t.HolderName) == "" || Fingerprint.Norm(t.ToolCode) == "") return null;

            string match = FindByFingerprint(key, preferReal: true);
            if (match != null)
            {
                if (match.StartsWith("TA"))
                    warning = "Tool '" + t.ToolComment + "' has no TA number but matches existing TA " + match + ". Consider assigning it in Mastercam.";
                return match;
            }
            string na = Fingerprint.NaNumber(t.HolderName, t.ToolCode, t.StickOut);
            Insert(na, t, now);
            return na;
        }

        var existing = Sql.Rows(_c, "SELECT * FROM tas WHERE ta_number = ?", ta).FirstOrDefault();
        if (existing == null)
        {
            string dup = FindByFingerprint(key, preferReal: false);
            if (dup != null)
                warning = "TA " + ta + " has the same fingerprint as existing TA " + dup + ". Consider consolidating.";
            Insert(ta, t, now);
            return ta;
        }

        if (Fingerprint.Key(Sql.Str(existing, "holder_name"), Sql.Str(existing, "tool_code"), Sql.Str(existing, "stick_out")) != key)
            warning = "TA " + ta + " differs from the database (holder / code / stickout). Using the new values from Mastercam.";

        // Paste the UPDATE ... COALESCE(NULLIF(...)) statement from your Python here, with ? placeholders:
        // Sql.Exec(_c, "UPDATE tas SET holder_name = ?, ... WHERE ta_number = ?", t.HolderName, ..., now, ta);
        return ta;
    }

    string FindByFingerprint(string key, bool preferReal)
    {
        string found = null;
        foreach (var r in Sql.Rows(_c, "SELECT ta_number, holder_name, tool_code, stick_out FROM tas"))
        {
            if (Fingerprint.Key(Sql.Str(r, "holder_name"), Sql.Str(r, "tool_code"), Sql.Str(r, "stick_out")) != key) continue;
            string n = Sql.Str(r, "ta_number");
            if (!preferReal || n.StartsWith("TA")) return n;      // a real TA wins immediately
            found = found ?? n;                                    // otherwise remember the first NA
        }
        return found;
    }

    void Insert(string ta, ToolSnapshot t, string now)
    {
        Sql.Exec(_c, @"INSERT INTO tas (ta_number, holder_name, holder_catalog, holder_manufacturer, tool_code,
            tool_comment, tool_diameter, tool_type, tool_oal, tool_flutes, stick_out, first_seen, last_seen)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
            ta, t.HolderName, t.HolderCatalog, t.HolderManufacturer, t.ToolCode, t.ToolComment,
            t.ToolDiameter, t.ToolType, t.ToolOal, t.ToolFlutes, t.StickOut, now, now);
    }
}
```

The second `FindByFingerprint` call compares in C# instead of SQL, exactly as your Python does, because "1.5" versus "1.50" needs `NormFloat`, which SQL can't do. For a few thousand TAs this is fast; at hundreds of thousands, you'd add a computed fingerprint column instead.

## L9. The merge: absorbing new part files into the master

The merge runs **only when a new project is generated**. It is built to be **idempotent**: running it twice in a row changes nothing the second time.

```csharp
public class MergeReport
{
    public List<string> Merged = new List<string>();
    public List<string> Failed = new List<string>();
    public string Message;           // e.g. "Master is busy (alex on PC12)."
}

public class MasterMerger
{
    public MergeReport Run(string partsDir, string masterFile, string localDir, string backupDir)
    {
        var report = new MergeReport();
        string heldBy;
        using (var master = CheckedOutDb.Open(masterFile, localDir, backupDir, MasterSchema.Migrate, out heldBy))
        {
            if (master == null) { report.Message = "Master is busy (" + heldBy + "). Skipped; try again later."; return report; }

            string now = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture);
            foreach (string file in Directory.GetFiles(partsDir, "*.db"))
            {
                var fi = new FileInfo(file);
                if (AlreadyMerged(master.Conn, fi)) continue;
                try
                {
                    string tmp = Path.Combine(localDir, "merge_" + fi.Name);
                    File.Copy(file, tmp, true);                      // never read a SQLite file over the network
                    MergeOne(master.Conn, tmp, fi, now);
                    File.Delete(tmp);
                    report.Merged.Add(fi.Name);
                }
                catch (Exception ex)
                {
                    Log.Error(ex);
                    report.Failed.Add(fi.Name + ": " + ex.Message);   // one bad file never stops the others
                }
            }
            if (report.Merged.Count > 0) master.Save();
        }
        return report;
    }

    static bool AlreadyMerged(SQLiteConnection master, FileInfo fi)
    {
        var row = Sql.Rows(master, "SELECT size_bytes, modified_utc FROM merged_files WHERE file_name = ?", fi.Name).FirstOrDefault();
        return row != null
            && Convert.ToInt64(row["size_bytes"]) == fi.Length
            && Sql.Str(row, "modified_utc") == fi.LastWriteTimeUtc.ToString("o");
    }

    static void MergeOne(SQLiteConnection master, string localPartFile, FileInfo fi, string now)
    {
        using (var src = new SQLiteConnection("Data Source=" + localPartFile + ";Version=3;Pooling=False;Read Only=True;"))
        {
            src.Open();
            var info = Sql.Rows(src, "SELECT * FROM part_info").FirstOrDefault();
            if (info == null) throw new InvalidOperationException("part_info is empty.");
            string pn = Sql.Str(info, "partnumber"), mch = Sql.Str(info, "machine");
            var tools = Sql.Rows(src, "SELECT * FROM sequence_tools ORDER BY seq_number");

            using (var tx = master.BeginTransaction())        // all of this part's changes, or none
            {
                var registry = new TaRegistry(master);

                Sql.Exec(master, @"INSERT OR REPLACE INTO parts
                    (partnumber, machine, rev, description, programnumber, programmer, merged_at) VALUES (?,?,?,?,?,?,?)",
                    pn, mch, Sql.Str(info, "rev"), Sql.Str(info, "description"),
                    Sql.Str(info, "programnumber"), Sql.Str(info, "programmer"), now);

                Sql.Exec(master, "DELETE FROM ta_parts WHERE partnumber = ? AND machine = ?", pn, mch);

                foreach (var row in tools)
                {
                    string resolved = registry.Resolve(ToolSnapshot.FromRow(row), now, out string warning);
                    if (warning != null)
                        Sql.Exec(master, "INSERT INTO merge_warnings (merged_at, file_name, message) VALUES (?,?,?)", now, fi.Name, warning);
                    if (resolved == null) continue;

                    Sql.Exec(master, @"INSERT INTO ta_parts (ta_number, partnumber, machine, seq_number, programs,
                        op_numbers, rotations, fpt_range, sfm_range, recorded_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
                        resolved, pn, mch, row["seq_number"], Sql.Str(row, "programs"), Sql.Str(row, "op_numbers"),
                        Sql.Str(row, "rotations"), Sql.Str(row, "fpt_range"), Sql.Str(row, "sfm_range"), now);
                }

                Sql.Exec(master, "INSERT OR REPLACE INTO merged_files VALUES (?,?,?,?,?)",
                    fi.Name, fi.Length, fi.LastWriteTimeUtc.ToString("o"), now, Environment.UserName);
                tx.Commit();
            }
        }
    }
}
```

Why it's designed this way (these are the ideas to hold onto):

- **Idempotent by design.** A file that hasn't changed is skipped (`merged_files`). A file that *has* changed replaces that part's `ta_parts` rows. TA rows are upserts. Run it ten times, same result.
- **Per-file transaction.** If part 7 of 20 fails, parts 1 to 6 are already merged and part 7 leaves no half-written rows. The failure goes in the report; the others continue.
- **We read the part file through a second connection, not `ATTACH`.** SQLite forbids `ATTACH` inside a transaction. Reading two small tables into memory is simpler and easy to debug.
- **We don't hold up the user.** If the master is locked, the merge is skipped with a message and project generation continues. The next generation picks up whatever was missed, because nothing is lost.
- **`MasterSchema.Migrate`** is `PartSchema.Migrate` with the master's SQL from above and its own `user_version`. Copy the `PartSchema` class, rename it, and paste L8's `CREATE` statements in as its `Version1`.
- **`ToString("o")`** is the *round-trip* date format (`2026-12-13T09:05:00.1234567Z`). It keeps every digit, so "has this file changed since we merged it?" compares exactly. A format that drops the fractions of a second could miss a save made in the same second.

Where you call it, in your generate flow:

```csharp
var report = new MasterMerger().Run(Paths.PartsDir, Paths.MasterFile, Paths.LocalWork, Paths.Backups);
SetStatus(report.Message ?? (report.Merged.Count + " part file(s) merged into the master."));
if (report.Failed.Count > 0) validationPanel.SetMessages(report.Failed);
```

## L10. Reading the master quickly and safely

Browsing TAs shouldn't take locks or touch the network database. Keep a local snapshot and refresh it only when the server copy is newer:

```csharp
public static string MasterSnapshot(string serverMaster, string cacheDir)
{
    Directory.CreateDirectory(cacheDir);
    string local = Path.Combine(cacheDir, "master.db");
    if (!File.Exists(serverMaster)) return File.Exists(local) ? local : null;
    if (!File.Exists(local) || File.GetLastWriteTimeUtc(serverMaster) > File.GetLastWriteTimeUtc(local))
    {
        try { File.Copy(serverMaster, local, true); }
        catch (IOException ex)                     // someone's Save() is swapping it in right now
        {
            Log.Error(ex);
            if (!File.Exists(local)) throw;        // no older copy to fall back on
        }                                          // otherwise: browse the slightly older copy
    }
    return local;
}
// open the returned path with "Read Only=True" and run your search_tas / list_all_tas / get_ta_history SQL
```

Why the timestamps compare correctly: `File.Copy` gives the copy the **same** last-write time as the original, so "server newer than cache" is only true after someone has saved a new master.

Editing a TA (your `update_ta` and the TA editor dialog) is the one write that goes to the master outside a merge. Do it with the **same `CheckedOutDb` routine**: open the master, run the `UPDATE` plus the `ta_changes` insert inside one transaction, `Save()`, dispose. It's rare and quick; if someone else holds the master, tell the user to try again in a moment.

## L11. How to test it before trusting it

Write these as small functions in `MCC.Harness`, run them on a **copy of a folder**, never your real share:

1. **Create** three part files (your parsed golden XMLs, saved through the new code). Check the file names.
2. **Merge twice.** The second run must report `0 merged`, and the master's row counts must not change.
3. **Touch one part file** (re-save it). Merge. Only that one is reprocessed, and its `ta_parts` rows are replaced, not duplicated.
4. **Lock test:** open a part in two copies of the harness at once. The second must say who has it. Kill the first (Task Manager) and confirm the second can take over.
5. **Same unknown tool in two parts** produces **one** `NA...` entry, and both parts link to it.
6. **Delete `master.db`**, merge everything, and compare the TA list to before. This proves rule 3: the master is disposable.
7. **Pull the network cable** (or point at a bad path) mid-save: the server file must be either the old good one or the new good one, never half a file.

## L12. Keep the door open for a real server

When you later move TAs to SQL Server or PostgreSQL, you shouldn't have to touch the UI. So code the UI against two small interfaces, and let the classes above be the first implementations:

```csharp
public interface IPartStore                 // one part + machine
{
    PartHandle Open(PartKey key, out string heldBy);       // null if locked
}
public interface ITaRegistry                // the shared, cross-part knowledge
{
    IList<Dictionary<string, object>> SearchTas(string query);
    Dictionary<string, object> GetTa(string taNumber);
    IList<Dictionary<string, object>> GetTaHistory(string taNumber);
    MergeReport MergeNewParts();
    void UpdateTa(string taNumber, Dictionary<string, string> fields, string changedBy);
}
```

`PartHandle` is whatever your UI needs from an open part. Today that's simply `CheckedOutDb` (so `IPartStore.Open` can return one), and later it might wrap a server connection instead.

Today `ITaRegistry` is implemented by "master.db plus merger". Later it's implemented by "SQL Server", where `MergeNewParts()` becomes either a no-op (every save writes straight to the server) or the same idea with INSERT statements. The forms don't change.

---

# Part M. Replacing the XML source with the Mastercam API

You already use the API in scripts, which is the hard part. What's new is doing it from C# and feeding the same `Part` object your parser produces. Because of the `IPartSource` seam from Part E, nothing downstream (storage, coloring book, templates, UI) changes.

## M1. The method: Dump, Find, Map, Fill, Compare

I can't see your SDK version, so instead of guessing member names I'll give you a **method that discovers them reliably**:

1. **Dump**: write a small command that prints everything the API exposes for one operation, one tool, one group. (M2, M3)
2. **Find**: look for values you already know from the Mastercam screen (a TA name, a feed rate, a comment) inside that dump. Wherever it appears is the property you want. (M4)
3. **Map**: fill in a table: *my field, where the XML had it, where the API has it*. (M4)
4. **Fill**: write `ApiPartSource`, reusing the validation and grouping code you already have. (M6, M7)
5. **Compare**: run both sources on the same open file and diff the JSON. Fix differences until the diff is empty. (M8)

Do them in that order. Most people skip to step 4 and drown.

## M2. A reflection-based dumper (your API explorer)

**Reflection** means a program looking at its own types at runtime: "what properties does this object have, and what are their values?" That is exactly what you need when the documentation is thin.

```csharp
using System;
using System.Collections;
using System.Reflection;
using System.Text;

public static class ObjectDumper
{
    public static string Dump(object o, int maxDepth = 2)
    {
        var sb = new StringBuilder();
        Write(sb, o, "(root)", 0, maxDepth);
        return sb.ToString();
    }

    static void Write(StringBuilder sb, object o, string name, int depth, int maxDepth)
    {
        string pad = new string(' ', depth * 2);
        if (o == null) { sb.AppendLine(pad + name + " = null"); return; }

        Type t = o.GetType();
        if (t.IsPrimitive || t.IsEnum || o is string || o is decimal || o is DateTime)
        {
            sb.AppendLine(pad + name + " = " + o + "    (" + t.Name + ")");
            return;
        }

        sb.AppendLine(pad + name + " : " + t.FullName);
        if (depth >= maxDepth) return;                  // stops runaway loops (A refers to B refers to A)

        if (o is IEnumerable items)
        {
            int i = 0;
            foreach (object item in items)
            {
                if (i >= 3) { sb.AppendLine(pad + "  ... more items"); break; }
                Write(sb, item, "[" + i + "]", depth + 1, maxDepth);
                i++;
            }
            return;
        }

        foreach (PropertyInfo p in t.GetProperties(BindingFlags.Public | BindingFlags.Instance))
        {
            if (p.GetIndexParameters().Length > 0) continue;       // skip this[...] indexers
            object v;
            try { v = p.GetValue(o, null); }
            catch (Exception ex) { sb.AppendLine(pad + "  " + p.Name + " = <" + ex.GetType().Name + ">"); continue; }
            Write(sb, v, p.Name, depth + 1, maxDepth);
        }
    }

    // What can I CALL on this type? One line per public method.
    public static string Methods(Type t)
    {
        var sb = new StringBuilder();
        foreach (MethodInfo m in t.GetMethods(BindingFlags.Public | BindingFlags.Instance | BindingFlags.Static | BindingFlags.DeclaredOnly))
            sb.AppendLine(m.ToString());
        return sb.ToString();
    }
}
```

**Try it on your own classes first**, in the harness, where nothing can go wrong: `Console.WriteLine(ObjectDumper.Dump(someParsedPart, 3));`. You know exactly what a `Part` contains, so you can check that the dump shows it correctly before trusting it on Mastercam's objects. Also try `ObjectDumper.Methods(typeof(string))`.

What to notice: `o is IEnumerable items` tests the type and names the cast in one step; a property getter can throw (some SDK properties only work in certain states), so each read is wrapped in `try/catch` and the dump keeps going; `maxDepth` stops it from following references forever. It deliberately prints **names and values together**, which is what makes step 2 possible.

## M3. The exploration command

Temporarily make your add-in's `Run` do this instead of opening the form. ⚠ Verify the namespace and method names with IntelliSense; type `SearchManager.` and look at what it offers.

```csharp
using System.Linq;
using Mastercam.Operations;           // ⚠ Verify

Guard.Run("Explore", () =>
{
    var ops = SearchManager.GetOperations();          // ⚠ Verify: all operations in the open file
    var sb = new StringBuilder();
    sb.AppendLine("Operation count: " + ops.Count());
    foreach (var op in ops)
    {
        sb.AppendLine(ObjectDumper.Dump(op, 3));
        sb.AppendLine(new string('=', 60));
    }
    string file = Path.Combine(Path.GetTempPath(), "mcc_dump.txt");
    File.WriteAllText(file, sb.ToString());
    MessageBox.Show("Wrote " + file);
});
```

Run it on a **small, known file** (3 or 4 operations you understand well). Repeat for the other objects you need: the tool, the toolpath group, the machine group, the file/job info (look in `Mastercam.IO`, `Mastercam.Tools`, and the group managers in the Object Browser). Use `ObjectDumper.Methods(typeof(SomeType))` to see what you can call, not just read.

## M4. Find the fields by searching for values you know

Open `mcc_dump.txt` in Notepad. On the Mastercam screen you already know that, say, operation 2 uses tool 5, assembly `TA0123`, feed 40, comment `O1201 ROUGH`. Press **Ctrl+F** for `TA0123`, then `ROUGH`, then `40`. The indentation above each hit shows you the chain of properties, for example `Operation.Tool.Assembly.Name`. Each hit is one row of your mapping table.

If a search finds nothing, that field is probably **not exposed** (see M5). Also try **ILSpy** or **dotPeek** on the `Mastercam.*.dll` files and search member names for words like `Feed`, `Plane`, `Holder`, `StickOut`.

Fill in this table (copy it into your own notes; it becomes your Phase 2 spec):

| Your field | Where the XML had it | Where the API has it | Verified |
| --- | --- | --- | --- |
| tool number | `TOOL/NUMBER` | ? |  |
| TA number | `spAssembly/Name` | ? |  |
| holder name, stick out | `spHolder/Name`, `spAssembly/StickOut` | ? |  |
| tool code, coolant | `CODE`, `COOLANT` | ? |  |
| diameter, flutes, OAL, type | `DIAMETER`, `FLUTES`, ... | ? |  |
| operation comment | `OPERATION/COMMENT` | ? |  |
| plane and rotations (A/B/C) | `TPLANE-PLANE` | ? |  |
| feed rate, spindle speed | `FEEDRATE`, `SPINDLE-SPEED` | ? |  |
| FPT, SFM | `OTI-FPT`, `OTI-SFM` | ? (these look like report-only fields) |  |
| program number | `NCFILE-NAME` | ? (tied to NC file / post) |  |
| toolpath group name | `TOOLPATH-GROUP-NAME` | ? |  |
| part number, rev, description | `MACHINE-GROUP-NAME` | ? |  |

## M5. What if a field isn't exposed?

This is likely for a few of them (report-computed values and post-related program numbers are the usual suspects). Your options, in the order I'd try them:

1. **Compute it yourself.** FPT and SFM come from feed, spindle speed, flutes and diameter. If the API gives you those four, you can calculate them (SFM = RPM x diameter x pi / 12 for inches; verify against your report so units and rounding match).
2. **Derive it from what you do have.** You already parse subprogram numbers out of comments (`extract_subprogram_number`) and group names. If the group/comment holds the program number, use it.
3. **Hybrid.** Use the API for what it provides and read the XML report for the rest, joining by operation order (and tool number as a check). Slower to build but always works.
4. **Ask.** Your reseller or the SDK support channel can tell you whether a field exists under another name or in a newer SDK, or whether a report can be triggered from code. ⚠ I don't know if your version supports running a report programmatically; don't assume it.

Decide per field and record the decision in the mapping table. A mixed result (API for 80%, XML for 20%) is a perfectly good outcome.

## M6. Share the grouping code between both sources

The sequence-building logic from D6 (same tool means same sequence; repeated tools get +200) must behave identically for XML and API input. Don't copy it; **extract it into one class** both sources call:

```csharp
public sealed class SequenceBuilder
{
    readonly List<Sequence> _sequences = new List<Sequence>();
    readonly Dictionary<int, Sequence> _byNumber = new Dictionary<int, Sequence>();
    Sequence _last;

    public void Add(Tool tool, Operation op)
    {
        if (_last != null && _last.Tool.Number == tool.Number) { _last.AddOperation(op); return; }

        int repeats = _byNumber.Keys.Count(n => (n - tool.Number) % 200 == 0);
        int number = tool.Number + 200 * repeats;
        if (!_byNumber.TryGetValue(number, out var seq))
        {
            seq = new Sequence { Number = number, Tool = tool };
            _byNumber[number] = seq;
            _sequences.Add(seq);
        }
        seq.AddOperation(op);
        _last = seq;
    }

    public List<Sequence> Finish(List<string> errors)
    {
        for (int i = 0; i < _sequences.Count - 1; i++) _sequences[i].Next = _sequences[i + 1].Number;
        for (int i = 0; i < _sequences.Count; i++)
        {
            var s = _sequences[i];
            try { _sequences[i] = s = Sequence.Regroup(s); }                  // D4
            catch (Exception e) when (e is InvalidOperationException || e is ArgumentException)
            { errors.Add("[SEQUENCE " + s.Number + "] " + e.Message); }
            if (!s.Programs.Any()) errors.Add("[SEQUENCE " + s.Number + "] No operations found for tool " + s.Tool.Number + ".");
        }
        return _sequences;
    }
}
```

`Regroup` is the static method from D4; put it inside the `Sequence` class so it can be called as `Sequence.Regroup(s)`. It returns a *new* sequence, so the list slot is replaced (`_sequences[i] = ...`), and a `foreach` loop couldn't do that (Gym 5). The `when (...)` filter (Gym 9) catches the two exception types the regroup can throw. Anything else is a real bug and should travel up to `Guard`.

Same idea for validation: pull the checks out of `Tool.FromXml` into `ToolValidator.Validate(tool, errors)` and the feed/spindle/FPT/SFM checks into `OperationValidator.Validate(op, errors)`. The XML reader and the API reader both build plain `Tool` and `Operation` objects and then call the *same* validators and the *same* builder. That's why a swap of the source is small: only the "read the raw values" part differs.

## M7. `ApiPartSource`

This lives in `MCC.AddIn` (the project that references the Mastercam DLLs). Mastercam types and your model types have the **same names** (`Operation`), so use an **alias** to keep them apart:

```csharp
using McOperation = Mastercam.Operations.Operation;     // ⚠ Verify the real type name
using MCC.Core;                                          // your Operation, Tool, Part ...

public class ApiPartSource : IPartSource
{
    public ParseResult Load()
    {
        var errors = new List<string>();
        var builder = new SequenceBuilder();
        var part = new Part { Programmer = Environment.UserName.ToUpperInvariant() };
        // TODO: partnumber / rev / description from your mapping table

        foreach (McOperation apiOp in SearchManager.GetOperations())      // ⚠ Verify; selected-only or all?
        {
            try
            {
                Tool tool = MapTool(apiOp, errors);
                MCC.Core.Operation op = MapOperation(apiOp, errors);
                if (tool != null && op != null) builder.Add(tool, op);
            }
            catch (Exception ex)
            {
                Log.Error(ex);
                errors.Add("[API] Could not read an operation: " + ex.Message);   // keep going; report at the end
            }
        }

        part.Sequences = builder.Finish(errors);
        return new ParseResult { Part = part, Errors = errors };
    }

    static Tool MapTool(McOperation apiOp, List<string> errors)
    {
        var tool = new Tool
        {
            // Number = ..., Code = ..., Comment = ..., Diameter = FormatLikeXml(...), etc.
            // Every line comes from a verified row in your mapping table.
        };
        ToolValidator.Validate(tool, errors);
        return tool;
    }

    static MCC.Core.Operation MapOperation(McOperation apiOp, List<string> errors) { /* same idea */ return null; }
}
```

While `MapOperation` still returns `null`, the `if (tool != null && op != null)` skips every operation, so `Load()` returns a part with **no sequences and no errors**. That's expected, not a bug. Fill `MapTool` first and `Log.Info` its `tool.Number` for each op to see it working, then fill `MapOperation`.

`using Alias = Full.Type.Name;` is a **using alias**. When two types share a name, either alias one (as above) or write the full name (`MCC.Core.Operation`). Name collisions are a classic stumbling block; the compiler error is *"is an ambiguous reference"* (CS0104).

Phase 2 order that works well: get `Part` header fields working first, then tools, then operations, then planes/rotations, then feeds and speeds, comparing after each step.

## M8. Compare both sources on the same open file

With a file open in Mastercam: generate its XML report as usual, then run both sources and compare their `ToDict()` JSON. A small recursive diff tells you *exactly where* they differ:

```csharp
using Newtonsoft.Json.Linq;

public static List<string> Diff(JToken a, JToken b, string path = "$")
{
    var diffs = new List<string>();
    if (a.Type != b.Type) { diffs.Add(path + ": type " + a.Type + " vs " + b.Type); return diffs; }

    if (a is JObject ao)
    {
        var bo = (JObject)b;
        var keys = ao.Properties().Select(p => p.Name).Union(bo.Properties().Select(p => p.Name));
        foreach (string k in keys)
        {
            if (!ao.TryGetValue(k, out JToken av)) diffs.Add(path + "." + k + ": only in B");
            else if (!bo.TryGetValue(k, out JToken bv)) diffs.Add(path + "." + k + ": only in A");
            else diffs.AddRange(Diff(av, bv, path + "." + k));
        }
    }
    else if (a is JArray aa)
    {
        var ba = (JArray)b;
        if (aa.Count != ba.Count) diffs.Add(path + ": length " + aa.Count + " vs " + ba.Count);
        for (int i = 0; i < Math.Min(aa.Count, ba.Count); i++) diffs.AddRange(Diff(aa[i], ba[i], path + "[" + i + "]"));
    }
    else if (!JToken.DeepEquals(a, b))
        diffs.Add(path + ": '" + a + "' vs '" + b + "'");

    return diffs;
}
// JToken a = JToken.FromObject(xmlResult.Part.ToDict());  JToken b = JToken.FromObject(apiResult.Part.ToDict());
```

Expect noise at first. The usual causes are in M9; fix them one at a time until the diff is empty on three or four different parts, then you've earned the switch.

## M9. Gotchas when reading from the SDK

- **Number formatting.** The XML gave you strings like `"0.5000"`. The API likely gives a `double` `0.5`. Pick one string format (for example `value.ToString("0.0000", CultureInfo.InvariantCulture)`) and use it for every numeric field, or the diff, your fingerprints and the UI will disagree. Always use `InvariantCulture`.
- **Units.** Check whether the SDK reports inch or metric values for the open file, and match what the XML used.
- **Enums and codes.** The API may give numbers or enum values where the XML gave words (coolant, cutter comp, planes). Map them to the same strings your validators expect.
- **Order.** Operation order in the API should match the toolpath manager order; confirm, because your sequence logic depends on it.
- **All vs selected.** Decide whether you want every operation or only the selected ones, and make it visible to the user.
- **Don't keep SDK objects.** Copy values into your own `Tool` / `Operation`, then let go. The user can close or change the file under you.
- **Main thread only**, and **Reading is safe**; don't change the Mastercam database unless you mean to.
- **Version differences.** Re-run the explorer when Mastercam updates. A renamed property shows up as a compile error, which is much better than a silent wrong value.

---

# Part N. How to learn .NET when the docs assume you already know it

You said the docs and tutorials are written for a junior who was mentored. You're right, and that's a fixable gap, because it's a small set of ideas nobody writes down. This part is the mentor material.

## N1. The six things the docs assume you know

1. **How a project is organized**: solution, project, namespace, `using`, references (Part K).
2. **What a type is**, and that every variable, parameter and return value has one.
3. **How to read a method signature** (N2). Docs are mostly signatures.
4. **That objects have members** (properties, methods, events) and IntelliSense will list them.
5. **What an error message is telling you** (N3). Compiler errors are precise once decoded.
6. **That you debug by stopping the program and looking**, not by adding `print()`.

If you can do these six, most documentation becomes readable.

## N2. Reading a signature, token by token

```csharp
public static bool TryParse(string s, NumberStyles style, IFormatProvider provider, out double result)
```

| Token | Meaning |
| --- | --- |
| `public` | anyone can call it |
| `static` | call it on the **class** (`double.TryParse(...)`), not on an object |
| `bool` | it returns true/false |
| `TryParse` | the name; "Try" means it won't throw, it tells you success by the return value |
| `string s` | first argument: a string |
| `NumberStyles style` | an enum choosing what formats are allowed |
| `IFormatProvider provider` | pass `CultureInfo.InvariantCulture` here |
| `out double result` | a second return value: the method fills this variable in |

```csharp
public static IEnumerable<TSource> Where<TSource>(this IEnumerable<TSource> source, Func<TSource, bool> predicate)
```

| Token | Meaning |
| --- | --- |
| `IEnumerable<TSource>` | a sequence of anything; `TSource` is a placeholder for the item type |
| `Where<TSource>` | a **generic** method: the compiler works out `TSource` from what you pass |
| `this IEnumerable<TSource> source` | **extension method**: you call it as `myList.Where(...)` |
| `Func<TSource, bool> predicate` | a function that takes an item and returns bool: you pass a lambda like `x => x.Length > 0` |

When a signature scares you, read it right to left: *what do I get back, what do I have to give it.*

## N3. Compiler errors you'll meet in your first week

| Error | What it really means | Usual fix |
| --- | --- | --- |
| **CS0103** name does not exist | Misspelled, or out of scope | Check spelling and where the variable was declared |
| **CS0246** type or namespace not found | Missing `using` or missing reference | Add the `using` (Ctrl+.) or add the reference / NuGet package |
| **CS1061** no definition for 'X' | The type doesn't have a member named X | Check the type, case, and IntelliSense for the real name |
| **CS0029 / CS0266** cannot convert | Types don't match (`decimal` to `int`, `object` to `string`) | Cast `(int)x`, or `Convert.ToInt32`, or fix the type |
| **CS0165** use of unassigned variable | Some path never sets it | Give it a starting value |
| **CS0161** not all code paths return a value | A branch ends without `return` | Add the missing return |
| **CS0104** ambiguous reference | Two types with the same name | Alias or fully qualify (M7) |
| **CS0120** needs an object reference | Calling an instance member from a `static` context | Make it static, or create/use an instance |
| **NullReferenceException** (runtime) | You used something that is null | Debugger: which variable? Add a null check or fix where it's set |
| **InvalidCastException** (runtime) | The object isn't the type you cast to | Check with `is`, or print `obj.GetType()` |
| **FileNotFoundException: could not load file or assembly** | A DLL isn't beside your add-in, or its version clashes | Part I4 |
| **IOException: file in use** | Something has the file open | Dispose connections; pooling off; Part L |

Two habits: **read the first error only** (the rest are often consequences of it), and **double-click the error** to jump to the line.

## N4. The ten keystrokes that replace googling

| Do this | Keys |
| --- | --- |
| See what members something has | type `.` after it, or **Ctrl+Space** |
| See a method's parameters | **Ctrl+Shift+Space** inside the parentheses |
| Jump to a definition (yours or the SDK's metadata) | **F12** on the name |
| Find everywhere something is used | **Shift+F12** |
| Quick fix (add a `using`, create the method) | **Ctrl+.** on a red squiggle |
| Run with debugger / without | **F5** / **Ctrl+F5** |
| Breakpoint on a line | **F9** |
| Step over / into / out | **F10** / **F11** / **Shift+F11** |
| Look at a variable | hover it while paused, or the **Locals / Watch** windows |
| Run a line of code while paused | **Debug, Windows, Immediate** (try `?x.Count`) |

Pausing at a breakpoint and **hovering over variables** is the equivalent of your Python habit of printing things, except you can see everything at once.

## N5. A learning path made of small programs with your own data

Each milestone is a console program (in `MCC.Harness`) that finishes in an evening or two and ends with a question you must be able to answer *out loud*. Don't move on until you can.

1. **Print an XML file's tools.** Load one XML report, print each tool's number, code, and TA. *Why does `Element(...)` sometimes return null, and what happens if you use it anyway?*
2. **Make `Tool` and `Operation` classes** and fill them. Print them. *What's the difference between a field and a property?*
3. **Add validation** for diameter and feed. Print the error list. *Why `TryParse` and not `Parse`? What is `InvariantCulture` protecting you from?*
4. **Group into sequences** with `SequenceBuilder` (M6). Print them. *What does the `+ 200 * repeats` rule do, in your own words?*
5. **Write JSON** and diff it against your Python's JSON (D7). *Why must the key names be exactly the same?*
6. **Open an in-memory SQLite database**, create one table, insert, query. *What happens to the data when the connection closes? Why is `using` there?*
7. **Save and load a part file** with `CheckedOutDb` (Part L). *What does the lock file do if the program crashes?*
8. **Merge two part files** into a master twice. *Why does the second run change nothing?*
9. **Make a form** with a button that runs milestone 1 and shows the result in a grid. *Where does a click handler's code run, and what happens if it takes 30 seconds?*
10. **Run it inside Mastercam** with the XML source (Part B). *Which of the six rules from A5 apply here?*
11. **Run the explorer** (M2, M3) and fill the first rows of your mapping table.
12. **Swap one field** at a time from XML to API (M7, M8), diffing as you go.

There's no deadline, but a steady pace of one milestone a week gets you to a working add-in in about three months, with real understanding instead of copied code.

## N6. How to use me as your mentor

I can be a good mentor if you use me the way you'd use a person.

**Type the code yourself; don't paste it.** Typing forces you to notice every token. When you paste, you've learned where to paste.

**Do the explain-back test.** After any piece of code works, write one sentence per line saying what it does and why. If you can't, ask me about that line. It's fine to ask "what does `=>` mean here?" or "why `out` and not return?" a hundred times.

**When you ask me for help, give me four things:**

1. the code (the smallest part that shows the problem),
2. the **exact** error text (copy it, don't paraphrase),
3. what you expected to happen,
4. what you already tried.

**Ask the "why not" question.** "Why a class and not a dictionary here?" and "what would go wrong if I didn't use a transaction?" are what turn instructions into understanding, and they're the things a mentor would normally say out loud.

**The 20-minute rule.** Stuck for 20 minutes on the same error: stop, shrink the problem to the smallest program that shows it, and bring me that. Half the time the shrinking finds the bug.

**Keep a "things I learned" file.** One line each: *CS0246 means missing using. `out` returns a second value. Copy SQLite files locally.* Reread it every Friday.

**Be suspicious of fluent answers**, including mine. Test claims with a tiny program. Anything marked ⚠ Verify in this document is exactly where I'm least sure, so those are the places to check against your SDK first. That habit is what separates understanding from repeating what an AI told you, which is the goal you set yourself.

## N7. The mental model in one paragraph

Your app takes **data from a source** (an XML file now, the Mastercam API later), turns it into **plain objects** (`Part`, `Sequence`, `Tool`, `Operation`), **checks** those objects and reports problems, **stores** them (per-part files plus a derived master), and **produces outputs** from them (coloring book, G-code templates). The user interface is a thin layer that asks those pieces to do their jobs. Mastercam is just the host that gives you a window to run in and, eventually, a better source of data. Every part of this tutorial is one of those boxes. When you feel lost, find the box you're in, and the rest of the app can wait.

Good luck, and bring me your first error message.

---

# Part O. Balloons, PDFs and Excel: the rest of your app

*Added after we read `balloon_tab.py`, `pdf_parser.py` and `excel_export.py`. These were the parts that didn't fully work. The goal here isn't only to port them but to show you **how to find out why code doesn't work** and how to structure it so you can test it.*

## O1. Debugging by tracing one example

When code "mostly works", don't read it top to bottom. Pick **one concrete input** and follow it by hand. Take the dimension text `1.250` through `_detect_text_layer` in your Python:

1. `BALLOON_PATTERNS[1]` is `(\d{1,3})` with `search`, not `fullmatch`, so it finds the `1` inside `1.250`. The word is accepted as **balloon #1**.
2. `DIM_RE` is `...\d+(?:\.\d+)*...`, which matches any word containing a digit, so `1.250` (and every other number, including real balloons) is also added to the **dimension** list.
3. For balloon #1 the nearest dimension is the same word at distance 0, so `dim_text = "1.250"` and confidence is `0.9`.
4. Real balloons suffer the same way: balloon `7` pairs with itself and gets dimension text `"7"`.

So the bug isn't in a line; it's in the **idea**: "a small number is a balloon" cannot work, because prints are full of small numbers. A real balloon is a **circle with a number in it**. The fix is to detect circles (O4). Notice how we found this: one input, traced slowly, asking at each step "what does this variable contain?". In Visual Studio you'd do the same by pausing in the debugger and hovering.

Bugs in the other two files, found the same way:

- `_auto_detect` puts **every** detected balloon on `seqs[0]` with type `"D"`. It's a placeholder, not a pairing. (You'll replace it with "suggest, then the user assigns".)
- `BalloonPairingDialog` never shows the print, so you can't click on a balloon. That is a UI limitation, not a bug: the fix is to render the PDF page as an image (O5).
- `SequenceEditDialog._save` reaches into `db._conn` and re-implements the NA counter. Part L replaced the counter with a hash.
- `_build_part_dict_from_db` throws information away (one fake operation per program, no comments, rotations read with the wrong key). Use the saved part snapshot instead (Part G6).
- `excel_export` sorts balloon numbers with `key=int`: fine until a value isn't numeric.

## O2. What goes where: add-in or external app?

| Piece | Needs Mastercam? | Heavy or native dependencies? | Put it in |
| --- | --- | --- | --- |
| Balloon **model** and storage (save, load, annotations) | No | No (SQLite) | **MCC.Core** |
| Balloon **detection logic** (the decision rules) | No | No | **MCC.Core** |
| Reading a PDF (words, circles) | No | PdfPig is pure managed code | **MCC.Core** |
| **Rendering** a PDF page as an image, clicking on it | No | **Yes**, a native PDF renderer | **External app** |
| OCR for scanned prints (Tesseract) | No | **Yes**, native | **External app** |
| Excel export | No | Medium (several NuGet packages) | **Core**, but watch version clashes; else external |
| Coloring book generation (reads balloons) | No | No | **MCC.Core**, called from the add-in |
| Button to start it all | **Yes** |  | **MCC.AddIn** |

The solution grows by one project:

```text
MCC.sln
 |- MCC.Core       models, parser, storage, balloon logic, PDF reading, Excel
 |- MCC.AddIn      Mastercam add-in (thin): main window, coloring book, launches the balloon tool
 |- MCC.Balloons   external WinForms app: PDF view, balloon pairing   (references MCC.Core)
 |- MCC.Harness    console tests
```

Both the add-in and the external app use the **same `MCC.Core`**, so a balloon saved by one is read by the other with no extra code: they just open the same per-part file from Part L. Why external for the PDF piece? Native libraries (PDF renderer, Tesseract) inside Mastercam's process are exactly where "could not load file or assembly" and version-clash problems appear (rule 4 in A5). A separate `.exe` has its own process and its own DLL folder.

## O3. Balloons in the per-part file

In Part L the per-part schema had a placeholder for balloons. Adding them is a perfect first use of **versioned migration**. Edit `PartSchema` (L5):

```csharp
public const int Current = 2;      // was 1

const string Version2 = @"
CREATE TABLE balloons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    balloon_num INTEGER NOT NULL,
    dim_type TEXT NOT NULL,                -- D, H, T, P
    dim_text TEXT,
    seq_number INTEGER NOT NULL,
    program_key TEXT NOT NULL,
    note TEXT, updated_at TEXT, changed_by TEXT);
";

// inside Migrate(), after the version < 1 block:
if (version < 2) RunScript(conn, Version2);
```

Files created at version 1 upgrade themselves the next time someone opens them; new files get both blocks. You never edit `Version1`. (The PDF path already has a home in the `settings` table; use key `pdf_path`.)

The model and repository, built on your `Sql` helper from L4:

```csharp
public class Balloon
{
    public long Id;
    public int BalloonNum;
    public string DimType = "D";
    public string DimText = "";
    public int SeqNumber;
    public string ProgramKey = "";
    public string Note = "";
    public string UpdatedAt = "";
}

public class BalloonRepository
{
    readonly SQLiteConnection _c;
    public BalloonRepository(SQLiteConnection conn) { _c = conn; }

    public List<Balloon> All() =>
        Sql.Rows(_c, "SELECT * FROM balloons ORDER BY balloon_num").Select(FromRow).ToList();

    public void Save(Balloon b, string user)
    {
        string now = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture);
        if (b.Id == 0)
            Sql.Exec(_c, @"INSERT INTO balloons (balloon_num, dim_type, dim_text, seq_number, program_key, note, updated_at, changed_by)
                           VALUES (?,?,?,?,?,?,?,?)", b.BalloonNum, b.DimType, b.DimText, b.SeqNumber, b.ProgramKey, b.Note, now, user);
        else
            Sql.Exec(_c, @"UPDATE balloons SET balloon_num=?, dim_type=?, dim_text=?, seq_number=?, program_key=?, note=?, updated_at=?, changed_by=?
                           WHERE id=?", b.BalloonNum, b.DimType, b.DimText, b.SeqNumber, b.ProgramKey, b.Note, now, user, b.Id);
    }

    public void Delete(long id) => Sql.Exec(_c, "DELETE FROM balloons WHERE id = ?", id);

    static Balloon FromRow(Dictionary<string, object> r) => new Balloon
    {
        Id = Convert.ToInt64(r["id"]),
        BalloonNum = Convert.ToInt32(r["balloon_num"]),
        DimType = Sql.Str(r, "dim_type"), DimText = Sql.Str(r, "dim_text"),
        SeqNumber = Convert.ToInt32(r["seq_number"]), ProgramKey = Sql.Str(r, "program_key"),
        Note = Sql.Str(r, "note"), UpdatedAt = Sql.Str(r, "updated_at"),
    };
}
```

`Select(FromRow)` passes a method where a function is expected; it's the same as `.Select(r => FromRow(r))`. A class with only public **fields** (no `{ get; set; }`) is fine for a simple data holder like this, and keeps it short.

Three things to check as you type it:

- `Sql.Rows`, `Sql.Exec` and `Sql.Str` are your helpers from L4. `Sql.Str(r, "note")` returns `""` when the column is `NULL`, so the model never holds `null` strings.
- `Convert.ToInt32(r["balloon_num"])`, not `(int)r["balloon_num"]`: SQLite hands every integer back as a **boxed `long`** (you saw `Int64` in the L4 "Try it"), and unboxing a `long` straight to `int` throws `InvalidCastException`.
- `Save` decides between INSERT and UPDATE by looking at `Id`. A new `Balloon` has `Id == 0` (the default for a `long` field), and SQLite's `AUTOINCREMENT` never hands out 0, so 0 safely means "not saved yet".

**Try it** in the harness with an in-memory database (`Data Source=:memory:`) after running `PartSchema.Migrate`: save two balloons, change one's `Note` and save it again, then print `All()`. You should see two rows, not three; if you see three, the update path took the insert branch.

**The annotation text** that `build_comment_annotations` produces (`D<1,2> H<3>`) is what your coloring book already parses out of Mastercam comments. Port it with LINQ; `GroupBy` is `defaultdict` plus sorting:

```csharp
public static class Annotations
{
    // key = (sequence number, program key), value = "D<1,2> H<3>"
    public static Dictionary<(int, string), string> Build(IEnumerable<Balloon> balloons)
    {
        return balloons
            .GroupBy(b => (b.SeqNumber, b.ProgramKey))
            .ToDictionary(
                g => g.Key,
                g => string.Join(" ", new[] { "D", "H", "T", "P" }
                    .Where(t => g.Any(b => b.DimType == t))
                    .Select(t => t + "<" + string.Join(",", g.Where(b => b.DimType == t).Select(b => b.BalloonNum).OrderBy(n => n)) + ">")));
    }
}
```

That chain is dense. Read it from the inside out, one step at a time:

1. `GroupBy(b => (b.SeqNumber, b.ProgramKey))` puts balloons with the same sequence *and* program into one group. Each group `g` has a `g.Key` (the pair) and is itself a list of balloons.
2. `ToDictionary(g => g.Key, g => ...)` makes one dictionary entry per group: key on the left lambda, value on the right.
3. The value starts from the fixed list `D, H, T, P`, so the output order is always the same no matter what order the balloons were saved in.
4. `.Where(t => g.Any(b => b.DimType == t))` drops the types this group doesn't have, so you never get an empty `H<>`.
5. For each remaining type, the inner `string.Join(",", ...)` collects that type's balloon numbers, sorted, separated by commas, and wraps them in `D<` ... `>`.
6. The outer `string.Join(" ", ...)` puts the pieces side by side.

**Try it** with balloons you make by hand:

```csharp
var test = new[]
{
    new Balloon { BalloonNum = 2, DimType = "D", SeqNumber = 201, ProgramKey = "O1101" },
    new Balloon { BalloonNum = 1, DimType = "D", SeqNumber = 201, ProgramKey = "O1101" },
    new Balloon { BalloonNum = 3, DimType = "H", SeqNumber = 201, ProgramKey = "O1101" },
    new Balloon { BalloonNum = 4, DimType = "T", SeqNumber = 202, ProgramKey = "O1101" },
};
foreach (var kv in Annotations.Build(test))
    Console.WriteLine(kv.Key + " -> " + kv.Value);
// (201, O1101) -> D<1,2> H<3>
// (202, O1101) -> T<4>
```

Balloon 2 was added before balloon 1, yet the output says `D<1,2>`: that's the `OrderBy(n => n)`. Feed the same four balloons to your Python `build_comment_annotations` and compare the text.

`(int, string)` is a **tuple type**: a small unnamed bundle you can use as a dictionary key. Two tuples are equal when all their parts are equal, which is exactly what a dictionary key needs (a plain class would compare by reference instead, Gym 4). For the coloring book, the cleanest approach is to pass these annotations to `ColoringBook.Write(...)` as data and let it add them to each program card, instead of writing them into operation comments and re-parsing them (your Python `inject_balloon_annotations` does that round trip). Keep the `D<..>` *format* because programmers can also type it by hand into Mastercam comments and your book already understands it.

## O4. Detecting balloons: separate "read the PDF" from "decide"

This is the most important design idea in this part. In your Python the PDF reading and the decisions are tangled in one function, so the only way to test a rule is to find a PDF that triggers it. Split them:

1. **Reader** (touches the PDF library): produces plain lists of **words** and **circles** with coordinates.
2. **Logic** (touches only those lists): decides what is a balloon. It can be tested with hand-made lists, no PDF needed.

```csharp
// All coordinates: points, origin at the TOP-LEFT of the page (like pdfplumber).
public class WordBox
{
    public string Text; public double X0, Y0, X1, Y1, Size;
    public double CX => (X0 + X1) / 2;
    public double CY => (Y0 + Y1) / 2;
}

public class CircleBox
{
    public double X0, Y0, X1, Y1;
    public double CX => (X0 + X1) / 2;
    public double CY => (Y0 + Y1) / 2;
    public bool Contains(double x, double y) => x >= X0 && x <= X1 && y >= Y0 && y <= Y1;
}

public class BalloonCandidate
{
    public int Number; public string DimText = ""; public string DimType = "?";
    public int Page; public double X, Y;          // normalized 0..1, like your pdf_parser
    public double Confidence; public string Method = "";
    internal double Cx, Cy;                       // page coordinates, used for pairing
}
```

The decision logic, the corrected version of your strategy 1:

```csharp
using System.Text.RegularExpressions;

public static class BalloonLogic
{
    // fullmatch semantics: ^...$ means the WHOLE word is 1 to 3 digits. "1.250" no longer matches.
    static readonly Regex IntOnly = new Regex(@"^\d{1,3}$");

    // A dimension must LOOK like one: diameter/radius symbol, decimal number, tolerance/degree sign, or a callout word.
    static readonly Regex DimLike = new Regex(
        @"(\u00D8|\u2300|\u00F8|\u03C6|R\s*\d|\d+\.\d+|[\u00B1\u00B0]|MAX|MIN|REF|THRU|DEEP)",
        RegexOptions.IgnoreCase);

    public static List<BalloonCandidate> Detect(IList<WordBox> words, IList<CircleBox> circles,
                                                int page, double pageW, double pageH, double proximity = 150)
    {
        var found = new List<BalloonCandidate>();
        var balloonWords = new HashSet<WordBox>();

        // 1. Strong signal: a small whole-number word whose centre is INSIDE a circle.
        foreach (var c in circles)
        {
            var w = words.FirstOrDefault(x => IntOnly.IsMatch(x.Text.Trim()) && c.Contains(x.CX, x.CY));
            if (w == null) continue;
            balloonWords.Add(w);
            found.Add(Make(int.Parse(w.Text.Trim()), c.CX, c.CY, 0.9, "circle", page, pageW, pageH));
        }

        // 2. Weak fallback, only when there were no circles at all (text-only or odd CAD output).
        if (found.Count == 0)
            foreach (var w in words.Where(x => IntOnly.IsMatch(x.Text.Trim())))
            {
                balloonWords.Add(w);
                found.Add(Make(int.Parse(w.Text.Trim()), w.CX, w.CY, 0.3, "text", page, pageW, pageH));
            }

        // 3. Pair each balloon with the nearest dimension-like word. A balloon's own number is never a dimension.
        var dims = words.Where(w => !balloonWords.Contains(w) && DimLike.IsMatch(w.Text)).ToList();
        foreach (var b in found)
        {
            WordBox best = null; double bestD = double.MaxValue;
            foreach (var d in dims)
            {
                double dist = Math.Sqrt((d.CX - b.Cx) * (d.CX - b.Cx) + (d.CY - b.Cy) * (d.CY - b.Cy));
                if (dist < bestD && dist < proximity) { bestD = dist; best = d; }
            }
            if (best != null) { b.DimText = best.Text.Trim(); b.DimType = GuessType(best.Text); }
            else b.Confidence = Math.Min(b.Confidence, 0.5);       // no dimension nearby: less sure
        }

        // 4. One result per balloon number: keep the most confident.
        return found.GroupBy(f => f.Number).Select(g => g.OrderByDescending(f => f.Confidence).First())
                    .OrderBy(f => f.Number).ToList();
    }

    // Only 'D' can be inferred from the text; H, T and P are a human decision.
    static string GuessType(string dim) =>
        dim.IndexOfAny(new[] { '\u00D8', '\u2300', '\u00F8', '\u03C6' }) >= 0 ? "D" : "?";

    static BalloonCandidate Make(int n, double cx, double cy, double conf, string method, int page, double w, double h)
        => new BalloonCandidate { Number = n, Cx = cx, Cy = cy, X = Math.Round(cx / w, 4), Y = Math.Round(cy / h, 4),
                                  Confidence = conf, Method = method, Page = page };
}
```

How the pieces work:

- **The regexes.** `^` and `$` anchor the pattern to the start and end of the text, which is how you get Python's `fullmatch` from .NET's `IsMatch` (which behaves like `search`). The `Ø` codes inside an `@"..."` string are not turned into characters by C# (verbatim strings don't process escapes); they reach the regex engine as text, and the **regex engine** understands `Ø` as "the character Ø". Writing the codes instead of the symbols keeps the file safe from editors that mangle special characters.
- **`FirstOrDefault(condition)`** returns the first item that passes the test, or `null` when none does. That's why the next line checks `if (w == null) continue;`.
- **`HashSet<WordBox>`** remembers which word objects became balloons. `WordBox` is a class, so the set compares **references**: it asks "is this the very same object?", not "does it have the same text?". That's what you want here: a dimension `7` elsewhere on the page is a different object and is not excluded.
- **Step 3** is the Pythagorean distance between two centres, keeping the smallest one under `proximity` (150 points is about 2 inches).
- **Step 4**: `GroupBy(f => f.Number)` collects duplicates (the same number found in two circles), and `OrderByDescending(...).First()` keeps the most confident of each group.

The test (the whole point of the split): no PDF involved.

```csharp
var words = new List<WordBox>
{
    new WordBox { Text = "1.250", X0 = 100, Y0 = 100, X1 = 130, Y1 = 110, Size = 10 },
    new WordBox { Text = "7",     X0 = 203, Y0 = 98,  X1 = 209, Y1 = 108, Size = 9 },
};
var circles = new List<CircleBox> { new CircleBox { X0 = 196, Y0 = 94, X1 = 216, Y1 = 114 } };

var result = BalloonLogic.Detect(words, circles, 1, 612, 792);
// Expect exactly ONE balloon: Number 7, DimText "1.250". Not two, and not 7 paired with "7".
Console.WriteLine(result.Count);
foreach (var b in result)
    Console.WriteLine(b.Number + " '" + b.DimText + "' " + b.DimType + " " + b.Confidence + " " + b.Method);
// 1
// 7 '1.250' ? 0.9 circle
```

Trace it by hand once, the way O1 traced the Python, so you know *why* that's the answer:

1. The circle spans x 196..216, y 94..114. Word `7` has its centre at (206, 103), inside the circle, and it is whole digits: balloon 7, confidence 0.9. Word `1.250` fails `IntOnly` (the `$` stops at the dot), so it's never a balloon.
2. `found` isn't empty, so the text-only fallback doesn't run.
3. Dimension candidates: `7` is excluded (it's in `balloonWords`), `1.250` matches `\d+\.\d+`. Its centre is (115, 105); distance to (206, 104) is about 91, under 150. Paired.
4. `GuessType("1.250")` finds no diameter symbol: `?`, for the user to decide.

Then change one number at a time and predict before you run: move the dimension to `X0 = 400, X1 = 430` (distance about 209, over 150, so `DimText` stays `""` and confidence drops to 0.5), or delete the circle (the fallback runs, and you'll see confidence 0.3 and method `text`).

Every time you meet a new problem print (a balloon that wasn't found, a false one), reproduce it as a **small test like this with a few boxes**, then change the logic until it passes. Keep all of them; they protect your fixes.

**The reader** converts a real PDF into those boxes. Use **PdfPig** (NuGet `PdfPig`): pure managed code, no native DLLs, so it's safe even inside Mastercam. ⚠ Verify against the version you install: the `Paths` property used for circles only exists in newer versions.

```csharp
using UglyToad.PdfPig;
using UglyToad.PdfPig.Content;

public static class PdfBalloonReader
{
    public static List<BalloonCandidate> Detect(string pdfPath)
    {
        var all = new List<BalloonCandidate>();
        try
        {
            using (var doc = PdfDocument.Open(pdfPath))
            {
                foreach (Page page in doc.GetPages())
                {
                    double w = page.Width, h = page.Height;
                    var words = page.GetWords().Select(x => new WordBox
                    {
                        Text = x.Text,
                        X0 = x.BoundingBox.Left,  X1 = x.BoundingBox.Right,
                        Y0 = h - x.BoundingBox.Top, Y1 = h - x.BoundingBox.Bottom,   // PDF's y goes UP; flip it
                        Size = x.Letters.Count > 0 ? x.Letters[0].FontSize : 0
                    }).ToList();

                    all.AddRange(BalloonLogic.Detect(words, ReadCircles(page, h), page.Number, w, h));
                }
            }
        }
        catch (Exception ex) { Log.Error(ex); }       // same promise as your Python: never throws, may return empty
        return all;
    }

    static List<CircleBox> ReadCircles(Page page, double pageH)
    {
        var circles = new List<CircleBox>();
        foreach (var path in page.Paths)                   // ⚠ Verify: vector shapes on the page
        {
            var r = path.GetBoundingRectangle();           // ⚠ Verify: nullable rectangle
            if (r == null) continue;
            double w = r.Value.Width, h = r.Value.Height;
            if (w < 8 || w > 45 || h < 8 || h > 45) continue;                     // balloon-sized, in points
            if (Math.Abs(w - h) / Math.Max(w, h) > 0.12) continue;                // nearly square bounding box
            circles.Add(new CircleBox { X0 = r.Value.Left, X1 = r.Value.Right,
                                        Y0 = pageH - r.Value.Top, Y1 = pageH - r.Value.Bottom });
        }
        return circles;
    }
}
```

**Why the `h - ...` flip.** A PDF measures y **upwards** from the bottom of the page, in points (1/72 inch; a letter page is 612 by 792). pdfplumber, your Python and `WordBox` measure y **downwards** from the top, like a screen. So a word whose PDF box has `Bottom = 680, Top = 690` on a 792-point page becomes `Y0 = 792 - 690 = 102` and `Y1 = 792 - 680 = 112`. Note that the PDF's *Top* gives your *Y0*: the higher edge in PDF terms is the smaller number after the flip. Get this backwards and every box has `Y0 > Y1`, `Contains` is never true, and no balloon is ever found, with no error message. **Look inside** on a real print: print the first five `WordBox`es with their coordinates and check that a word near the top of the page has a small `Y0`.

`page.Number` starts at 1, like a page number on paper. `Letters[0].FontSize` is the size of the word's first letter, used only as a hint.

Tuning notes. The size limits (8 to 45 points) are guesses; measure a balloon on one of your prints and adjust. A square also has a square bounding box, so if you get false circles check that the path contains **curve** commands (look in the Object Browser or with your `ObjectDumper` from M2). A scanned print has no text or vectors at all: that's the OCR case, which belongs in the external app.

**Measure instead of eyeballing.** For five of your prints, write down the balloon numbers that really exist. Then:

```csharp
public static string Score(IEnumerable<int> expected, IEnumerable<int> found)
{
    var e = new HashSet<int>(expected); var f = new HashSet<int>(found);
    int hit = e.Intersect(f).Count();
    return "found " + hit + " of " + e.Count + " expected; " + (f.Count - hit) + " extra";
}
```

Now "it doesn't work 100%" becomes "38 of 40 found, 6 extra", and every rule change either improves that number or doesn't.

## O5. Showing the print and clicking on balloons (external app)

Your current dialog can't show the PDF, so the user can't click on a balloon. Options:

| Option | Pros | Cons |
| --- | --- | --- |
| Open in the default viewer (what you do) | trivial | no connection to your detected balloons |
| Edge **WebView2** control | shows the PDF easily | can't map clicks to PDF coordinates; needs the WebView2 runtime |
| **Render the page to an image** with a PDFium wrapper (e.g. the `PdfiumViewer` or `PDFtoImage` NuGet packages) | you draw circles over detected balloons and handle clicks | native PDFium library to deploy; ⚠ check the package's current status and licence |

The third gives the real pairing experience, and it's why this tool should be a separate `.exe`. The core ideas are about **drawing and hit-testing**, which are worth learning in any case:

```csharp
// A PictureBox shows the rendered page. Detected balloons have X, Y in 0..1.
void Overlay_Paint(object sender, PaintEventArgs e)
{
    foreach (var b in _candidates)
    {
        float px = (float)(b.X * _pic.Width), py = (float)(b.Y * _pic.Height);
        using (var pen = new Pen(ConfidenceColor(b.Confidence), 2))
            e.Graphics.DrawEllipse(pen, px - 12, py - 12, 24, 24);
        e.Graphics.DrawString(b.Number.ToString(), Font, Brushes.Gold, px - 6, py - 7);
    }
}

void Overlay_MouseClick(object sender, MouseEventArgs e)
{
    // which balloon is under the cursor?
    var hit = _candidates.FirstOrDefault(b =>
        Math.Abs(b.X * _pic.Width - e.X) < 14 && Math.Abs(b.Y * _pic.Height - e.Y) < 14);
    if (hit != null) SelectBalloon(hit);
}
// wire up: _pic.Paint += Overlay_Paint; _pic.MouseClick += Overlay_MouseClick; call _pic.Invalidate() to redraw
```

Because `X` and `Y` are fractions of the page (0 to 1), the same code works at any zoom level: multiply by the displayed size. That is why your pdf\_parser stored them that way.

How this works in WinForms:

- **`Paint`** runs whenever Windows decides the control needs redrawing (it was uncovered, resized, or you called `Invalidate()`). You never call `Overlay_Paint` yourself: you change `_candidates`, then call `_pic.Invalidate()`, and Windows calls your handler soon after. Anything drawn *outside* `Paint` disappears the next time the control redraws.
- `e.Graphics` is the drawing surface for this one paint. `DrawEllipse(pen, x, y, width, height)` takes the **top-left corner** of the box around the circle, hence `px - 12` to centre a 24-pixel circle on the balloon.
- `using (var pen = ...)`: pens and brushes hold Windows drawing handles, so you dispose them (Gym 10). `Brushes.Gold` is a shared built-in brush, which you must **not** dispose.
- **`MouseClick`** gives `e.X`, `e.Y` in pixels relative to the PictureBox's top-left corner, the same coordinate system the drawing used. The hit test is the drawing in reverse.
- The `b.X * _pic.Width` arithmetic is only right if the image fills the PictureBox exactly: set `_pic.SizeMode = PictureBoxSizeMode.StretchImage`, and keep the PictureBox's shape the same as the page's. With `Zoom`, the image is centred with empty bands at the sides, and every click would be off by the band's width.

**Try it before you have a PDF renderer:** put a PictureBox on a test form with a plain white background, fill `_candidates` with three made-up candidates (`X = 0.2, Y = 0.3` and so on), and click on the circles. When clicking selects the right number, rendering the real page underneath is a separate, smaller problem.

## O6. Porting `BalloonTab` and the dialogs

The UI port follows Part F. The balloon-specific points:

| PySide6 (yours) | WinForms |
| --- | --- |
| `class BalloonTab(QWidget)` placed in a tab | `class BalloonPanel : UserControl` (a reusable panel) |
| `rebuild_requested = Signal()` | `public event EventHandler RebuildRequested;` |
| `QSplitter(Qt.Vertical)` | `SplitContainer { Orientation = Orientation.Horizontal }` |
| `QListWidgetItem` with `setData(Qt.UserRole, obj)` | put the **object itself** in `ListBox.Items` (it shows `ToString()`) |
| `combo.addItem(text, data)` | `combo.Items.Add(obj)` with a `ToString()` override, read back with `SelectedItem` |
| `_get_db()` via `sys.modules['__main__']` | **constructor parameter** (below) |
| `QMessageBox.question(...)` | `MessageBox.Show(text, title, MessageBoxButtons.YesNo)` returning `DialogResult.Yes` |

Objects in lists replace the `UserRole` trick:

```csharp
class SeqChoice
{
    public Sequence Seq;
    public override string ToString() =>
        "T" + (Seq.Number % 200).ToString("00") + "  TA#" + Seq.Tool.Assembly.TaNumber + "  " + Seq.Tool.Comment.Left(35);   // your extension method from C3
}
// fill:     foreach (var s in sequences) _seqCombo.Items.Add(new SeqChoice { Seq = s });
// read:     var chosen = ((SeqChoice)_seqCombo.SelectedItem).Seq;
```

A ComboBox or ListBox can hold **any object**. To show it, the control calls that object's `ToString()`, which is why `SeqChoice` overrides it (`override`, Gym 9). When the user picks a line, `SelectedItem` gives you back the very object you added, typed as `object`, so you cast it back to `SeqChoice`. If nothing is selected, `SelectedItem` is `null` and the cast-then-`.Seq` throws `NullReferenceException`: check `if (_seqCombo.SelectedItem is SeqChoice choice)` when the user might not have picked anything.

Your Python hack of finding the database through `sys.modules["__main__"]` (and the `color()` function the same way) exists because the tab can't import the main file without a circular import. In C# you avoid the whole problem by **passing what the panel needs into its constructor**:

```csharp
public class BalloonPanel : UserControl
{
    readonly BalloonRepository _repo;
    readonly Func<Part> _getPart;          // "give me the current part" without knowing about MainForm

    public event EventHandler RebuildRequested;

    public BalloonPanel(BalloonRepository repo, Func<Part> getPart)
    {
        _repo = repo; _getPart = getPart;
        // build the controls, as in Part F
    }

    void OnRebuild() => RebuildRequested?.Invoke(this, EventArgs.Empty);   // ?. = only if someone subscribed
}
```

`Func<Part>` is a function-typed parameter (Gym 15): the main form passes `() => _currentPart`, and the panel calls `_getPart()` whenever it needs the part. Why a function and not just the `Part`? Because the user can load a different part later; a function always returns the *current* one, while a `Part` passed once would go stale.

`RebuildRequested?.Invoke(this, EventArgs.Empty)` raises the event. An event with no subscribers is `null`, so without `?.` it would crash when nobody listens. The main form subscribes once: `panel.RebuildRequested += (s, e) => RebuildColoringBook();`. That's your PySide6 `rebuild_requested.connect(...)`.

This idea, where a class receives its collaborators instead of finding them, is called **dependency injection**, and it is the single biggest reason C# code is easier to test than the Python above. The main form creates the repository and hands it down.

**Fix these while you port** (they're logic bugs, not Python vs C# differences):

- Auto-detect should only **suggest**: show candidates, let the user assign sequence and program, then save. Don't dump everything on `seqs[0]`.
- Prevent **duplicate assignments** of the same balloon number (the pairing dialog's `_pairings` list allows it).
- `dim_type` comes from `GuessType` (D when there is a diameter symbol), otherwise the user picks.
- Use `Balloon.Id` for edits and deletes, as the Python does, and keep `changed_by` consistent (`Environment.UserName`, never the literal `"user"` or `"auto_detect"`).
- The sequence **override** dialog must not mint NA numbers itself. Call `Fingerprint.NaNumber(...)` (L8) so the same tool always gets the same NA number.

## O7. Excel export

`openpyxl` becomes a .NET package. Options:

| Library | Licence | Notes |
| --- | --- | --- |
| **ClosedXML** | MIT | Friendly API, closest to openpyxl. Pulls in `DocumentFormat.OpenXml` and a few others. ⚠ Check which versions support .NET Framework 4.8 |
| EPPlus | **Not free for commercial use since version 5** | Avoid unless your company buys a licence |
| NPOI | Apache 2.0 | Works, older API style |
| Plain **CSV** | n/a | Zero dependencies; opens in Excel. A fine first version |

The several dependencies are the catch: inside Mastercam they risk the version clashes from I4. Two safe routes: **export CSV from the add-in** and offer real Excel from the external tool, or accept the dependency and test early. The port with ClosedXML:

```csharp
using ClosedXML.Excel;

public static class BalloonExcel
{
    static readonly Dictionary<string, string> TypeColor = new Dictionary<string, string>
        { { "D", "#1A6EA8" }, { "H", "#1A7A3C" }, { "T", "#A07800" }, { "P", "#6B3FA0" } };

    public static void Export(IList<Balloon> balloons, IList<Sequence> sequences, string partNumber, string path)
    {
        // seq number -> info, like your seq_map dict
        var seqInfo = sequences.ToDictionary(s => s.Number);

        using (var wb = new XLWorkbook())
        {
            // ---- Sheet 1: one row per pairing ----
            var ws = wb.Worksheets.Add("Balloon Pairings");
            ws.ShowGridLines = false;
            ws.Cell(1, 1).Value = "BALLOON PAIRINGS - " + partNumber + " - Generated " + DateTime.Now.ToString("yyyy-MM-dd HH:mm");
            ws.Range(1, 1, 1, 12).Merge().Style.Fill.BackgroundColor = XLColor.FromHtml("#FFF8DC");

            string[] headers = { "Balloon #", "Type", "Annotation", "Dimension Text", "Seq # (T##)", "TA #",
                                 "Tool Comment", "Holder", "Diameter", "Stick-out", "Program Key", "Note" };
            for (int c = 0; c < headers.Length; c++) ws.Cell(2, c + 1).Value = headers[c];
            var head = ws.Range(2, 1, 2, headers.Length);
            head.Style.Fill.BackgroundColor = XLColor.FromHtml("#0D0D0D");
            head.Style.Font.FontColor = XLColor.FromHtml("#D4AF37");
            head.Style.Font.Bold = true;

            int row = 3;
            foreach (var b in balloons.OrderBy(x => x.BalloonNum))
            {
                seqInfo.TryGetValue(b.SeqNumber, out Sequence s);              // s may be null if the sequence is gone
                ws.Cell(row, 1).Value = b.BalloonNum;
                ws.Cell(row, 2).Value = b.DimType;
                if (TypeColor.TryGetValue(b.DimType, out string hex)) ws.Cell(row, 2).Style.Font.FontColor = XLColor.FromHtml(hex);
                ws.Cell(row, 3).Value = b.DimType + "<" + b.BalloonNum + ">";
                ws.Cell(row, 4).Value = b.DimText;
                ws.Cell(row, 5).Value = "T" + (b.SeqNumber % 200).ToString("00");
                ws.Cell(row, 6).Value = s?.Tool.Assembly.TaNumber ?? "";
                ws.Cell(row, 7).Value = s?.Tool.Comment ?? "";
                ws.Cell(row, 8).Value = s?.Tool.Assembly.Holder.Name ?? "";
                ws.Cell(row, 9).Value = s?.Tool.Diameter ?? "";
                ws.Cell(row, 10).Value = s?.Tool.Assembly.StickOut ?? "";
                ws.Cell(row, 11).Value = b.ProgramKey;
                ws.Cell(row, 12).Value = b.Note;
                row++;
            }
            ws.SheetView.FreezeRows(2);
            ws.Columns().AdjustToContents();

            // ---- Sheet 2: grouped by sequence and program ----
            var ws2 = wb.Worksheets.Add("By Sequence");
            string[] h2 = { "Seq #", "TA #", "Tool Comment", "Program Key", "D Balloons", "H Balloons", "T Balloons", "P Balloons", "Full Annotation" };
            for (int c = 0; c < h2.Length; c++) ws2.Cell(2, c + 1).Value = h2[c];

            var groups = balloons.GroupBy(b => new { b.SeqNumber, b.ProgramKey })      // your defaultdict
                                 .OrderBy(g => g.Key.SeqNumber).ThenBy(g => g.Key.ProgramKey);
            int r2 = 3;
            foreach (var g in groups)
            {
                seqInfo.TryGetValue(g.Key.SeqNumber, out Sequence s);
                ws2.Cell(r2, 1).Value = "T" + (g.Key.SeqNumber % 200).ToString("00");
                ws2.Cell(r2, 2).Value = s?.Tool.Assembly.TaNumber ?? "";
                ws2.Cell(r2, 3).Value = s?.Tool.Comment ?? "";
                ws2.Cell(r2, 4).Value = g.Key.ProgramKey;
                string[] types = { "D", "H", "T", "P" };
                for (int t = 0; t < 4; t++)
                    ws2.Cell(r2, 5 + t).Value = string.Join(", ", g.Where(b => b.DimType == types[t]).Select(b => b.BalloonNum).OrderBy(n => n));
                ws2.Cell(r2, 9).Value = Annotations.Build(g)[(g.Key.SeqNumber, g.Key.ProgramKey)];
                r2++;
            }
            ws2.SheetView.FreezeRows(2);
            ws2.Columns().AdjustToContents();

            wb.SaveAs(path);
        }
    }
}
```

New things here: `s?.Tool.Comment ?? ""` (`?.` returns null instead of crashing when `s` is null, then `?? ""` supplies a default); `TryGetValue(..., out Sequence s)` declaring the out variable inline; and sorting numbers as **numbers** (`OrderBy(n => n)` on `int`), which removes the `key=int` crash risk from your Python.

Two more things to know before you run it:

- `sequences.ToDictionary(s => s.Number)` throws `ArgumentException: An item with the same key has already been added` if two sequences share a number. Your numbering (the `+ 200` rule, D6) should make them unique; if this ever throws, that's a parser bug worth finding, not something to hide.
- `ws.Cell(row, col)` counts from **1**, like Excel's own row and column numbers, unlike C# arrays which count from 0. That's why the header loop writes to `c + 1`.

**A CSV first version** needs no package at all, and is a good way to check your rows before adding ClosedXML:

```csharp
static string Csv(string s) => "\"" + (s ?? "").Replace("\"", "\"\"") + "\"";   // quote every field, double any quotes

var lines = new List<string> { "Balloon #,Type,Dimension Text,Seq #,Program Key,Note" };
foreach (var b in balloons.OrderBy(x => x.BalloonNum))
    lines.Add(string.Join(",", b.BalloonNum, Csv(b.DimType), Csv(b.DimText),
                          "T" + (b.SeqNumber % 200).ToString("00"), Csv(b.ProgramKey), Csv(b.Note)));
File.WriteAllLines(path, lines, new UTF8Encoding(true));   // with BOM, so Excel reads Ø and ± correctly
```

Quoting matters because a note like `deburr, then check` contains a comma, which would otherwise split into two columns. Here, unlike the JSON in D7, you *want* the BOM: without it Excel guesses the encoding and turns `Ø` into `Ã˜`.

Some ClosedXML member names (`ShowGridLines`, `SheetView.FreezeRows`) are from memory: ⚠ Verify with IntelliSense.

## O8. Launching the external tool from the add-in

The add-in only needs to **start the program and tell it which part**. The data they share is already in the per-part file, so there's no inter-process communication to build.

```csharp
// in MCC.AddIn
void OpenBalloonTool(PartKey key)
{
    string exe = Path.Combine(AppPaths.BaseDir, "MCC.Balloons.exe");
    if (!File.Exists(exe)) { MessageBox.Show("Balloon tool not found:\n" + exe); return; }
    Process.Start(new ProcessStartInfo
    {
        FileName = exe,
        Arguments = "--part \"" + key.PartNumber + "\" --machine \"" + key.Machine + "\"",
        UseShellExecute = false
    });
}
```

```csharp
// in MCC.Balloons: Program.cs
[STAThread]                               // required for WinForms on the main thread
static void Main(string[] args)
{
    string part = Arg(args, "--part"), machine = Arg(args, "--machine");
    Application.EnableVisualStyles();
    Application.Run(new BalloonForm(part, machine));      // here you DO own the message loop
}

static string Arg(string[] args, string name)
{
    int i = Array.IndexOf(args, name);
    return (i >= 0 && i + 1 < args.Length) ? args[i + 1] : "";
}
```

`Application.Run` is correct here (and wrong inside Mastercam) because this is its own process. `string[] args` is `sys.argv`, except that it does **not** include the program's name: `args[0]` is the first real argument.

Details in the launcher:

- `Process` and `ProcessStartInfo` need `using System.Diagnostics;`.
- `"--part \"" + key.PartNumber + "\""` puts quotes around each value, so a part number with a space in it stays one argument. `\"` inside a C# string is a literal `"` character.
- `UseShellExecute = false` starts the `.exe` directly instead of asking Windows "how do I open this file?". It's the right choice for running your own program.
- `AppPaths.BaseDir` is the add-in's folder (I1), so `MCC.Balloons.exe` and its DLLs must be copied there. In the `MCC.Balloons` project, set the output folder to the same place, or add a post-build copy step.

**Try it without Mastercam:** in Visual Studio, right-click `MCC.Balloons`, **Properties, Debug**, and put `--part 12345-A --machine HAAS1` in **Command line arguments**. Press F5 and put a breakpoint after the two `Arg` calls: `part` should be `12345-A`. Then try it with `--machine` missing and check that `Arg` returns `""` instead of crashing, which is what the `i + 1 < args.Length` test is for.

**Locking.** If the add-in held the part's lock the whole time Mastercam was open, the balloon tool could never edit the same file. So both programs take the lock **only while writing**: check out, write, `Save()`, release (L7). If the balloon tool finds the part locked it shows "in use by ..." and retries, exactly like the add-in would.

## O9. Order of work for this part

1. `BalloonLogic.Detect` plus the tests from O4 (no PDF, no UI). Run them until they pass.
2. `PdfBalloonReader` on two or three of your real prints; measure with `Score`.
3. Version-2 schema, `BalloonRepository`, `Annotations.Build` (harness: save some balloons, print the annotation text, compare with what `build_comment_annotations` returns for the same data).
4. Feed annotations into the coloring book; diff the HTML against the Python output (Part J).
5. Excel (or CSV first).
6. `BalloonPanel` inside the add-in for adding, editing and deleting balloons by hand.
7. The external pairing tool with page rendering and click-to-select.

Steps 1 to 5 contain no UI and no Mastercam, so they can all be developed and tested in the harness. Step 7 is last on purpose: it's the most work and the least certain, and by then everything it depends on is proven.

What to remember from this part: **separate reading from deciding**, **trace one example when something is wrong**, **measure instead of eyeballing**, and **pass collaborators in instead of finding them**. Those four habits will fix more of your bugs than any language feature.
