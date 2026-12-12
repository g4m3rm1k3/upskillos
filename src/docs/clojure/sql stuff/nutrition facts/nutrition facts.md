# Rebuilding the Master Control Center as a Mastercam Add-In

*A C# / .NET tutorial built around your own code*

## 0. Read this first

This tutorial takes the single-file Python/PySide6 app you shared and shows, piece by piece, how each part becomes C# running inside Mastercam. Every concept is tied to a function you already wrote (`modify_xml`, `Tool.from_xml`, `regroup_operations_by_subprogram`, `GenerateDialog`, `_open_db`, `color()` and so on), so when you open your *newest* version at work you can find the equivalent piece and apply the same pattern.

**Honest limits, so you are not surprised:**

- I have only seen this one file. I have not seen `db.py`, `balloon_tab.py`, your templates, or your newest features. Where those matter I describe the pattern and you apply it.
- Mastercam SDK class and member names change between Mastercam versions. Anything marked **⚠ Verify** is from memory; confirm it in IntelliSense, the Object Browser, or the SDK help file on your work machine.
- Add-ins run on **.NET Framework 4.8** (not modern .NET 8) for current Mastercam releases. Confirm for your version. All code here targets that.

**Suggested path:**

1. Part A (big picture) - 15 minutes.
2. Part B (setup + Hello World inside Mastercam) - do this *before* anything else, so you have a working loop.
3. Part C (C# for a Python programmer) - read once, come back as reference.
4. Parts D to I - port one layer at a time, bottom up.
5. Part J is the step-by-step procedure for your real newest version. Part K is a glossary of the .NET things that usually confuse Python people.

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
5. Add two more projects to the solution: *Class Library (.NET Framework)* named `MCC.Core`, and *Console App (.NET Framework)* named `MCC.Harness`. Add project references: AddIn to Core, Harness to Core.

In each `.csproj`, tell the compiler to use a modern C# language version (the default for net48 is old):

```xml
<PropertyGroup>
  <LangVersion>latest</LangVersion>
</PropertyGroup>
```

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
- `Init`/`Run` are your `if __name__ == "__main__": main()`. There is no `QApplication(sys.argv)` and no `app.exec()`: **Mastercam already owns the Windows message loop**, so you just show a form.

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

**Checkpoint:** you can press F5, run your add-in, hit a breakpoint, and see a form. Do not continue until this works.

---

# Part C. C# for a Python programmer

The fastest way to learn C# when you already know Python is to **see your own lines translated**. Keep this part open as a reference.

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

`$"...{x}..."` is an f-string. `TryGetValue(key, out var value)` is `dict.get` with a success flag: it returns `true/false` and fills `value` through the `out` parameter.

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
public static string Left(this string s, int n)
    => string.IsNullOrEmpty(s) ? "" : (s.Length <= n ? s : s.Substring(0, n));
```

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

`+=` subscribes a handler; `-=` unsubscribes. Handlers always have the `(object sender, EventArgs e)` shape for WinForms. You can also pass a lambda: `btn.Click += (s, e) => OpenOffsets();`.

*Parts D onward continue below.*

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

Same pattern. The A/B/C rotation extraction uses regex, ported once as a helper:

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

`regroup_operations_by_subprogram` is a straight port: group by `ExtractSubprogramNumber(op.Comment)`, preserving order. In C#, `GroupBy` on LINQ *does* preserve first-appearance order of groups, so:

```csharp
var grouped = sequence.AllOps
    .GroupBy(op => { var n = ExtractSubprogramNumber(op.Comment); return n != "" ? "O" + n : originalProg; })
    .Select(g => new ProgramGroup { Key = g.Key }.WithOps(g))   // or fill Ops in a loop
    .ToList();
```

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

**Forgiving slices.** `comment.text[0:padding+2].isnumeric()` becomes `Left(text, padding + 2)` (C3 trap 1) followed by an "all digits and non-empty" check:

```csharp
static bool IsNumeric(string s) => s.Length > 0 && s.All(char.IsDigit);
```

**Observations about the code as shared** (check whether your newest version still has them):

- `tool_plane` is built with `tool_plane += f"A: {A}{tool_plane}"`, which appends itself to itself, and is then never used. Safe to drop when porting.
- `found` is set `True` in the first branch and tested as `elif not found` in the next, but `elif` already means the first failed, so those tests are redundant.
- `modify_xml` mutates the Mastercam report **in place** and `parse_mastercam_xml` writes it back to disk (`tree.write(...)`). In an add-in, prefer to normalize the XDocument **in memory** and parse from that, so a bug can never corrupt the user's original report. Only write the file back if something downstream truly reads it.

Writing the XML in UTF-16 when you do need to:

```csharp
var settings = new XmlWriterSettings { Encoding = Encoding.Unicode };   // UTF-16 LE with BOM
using (var w = XmlWriter.Create(path, settings)) doc.Save(w);
```

## D6. `parse_mastercam_xml`

Keep the same structure: load, optionally normalize, build `Part`, loop NCFILE then OPERATION then TOOL, group operations into sequences. The sequence bookkeeping uses a dict *and* an ordered list:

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

Return a small result object instead of a Python tuple:

```csharp
public class ParseResult { public Part Part; public List<string> Errors; }
```

(C# does have tuples, `(Part, List<string>)`, but a named class reads better and is easier to extend.)

## D7. Prove it: the harness and the golden-file test

In `MCC.Harness`:

```csharp
static int Main(string[] args)
{
    var result = MastercamXmlParser.Parse(args[0], modify: false);
    var json = JsonConvert.SerializeObject(result.Part.ToDict(), Formatting.Indented);
    File.WriteAllText(args[1], json);
    File.WriteAllLines(args[1] + ".errors.txt", result.Errors);
    return 0;
}
```

Then, **for each of 5 to 10 real XML reports** (include your ugliest ones: SSB/MIN files, repeated tools, missing comments, rotations):

1. Run your Python app's `_save_json` (or a 5-line script calling `parse_mastercam_xml` then `json.dump(part.to_dict())`) to get the **golden** JSON and validation messages.
2. Run the harness to get the C# JSON and errors.
3. Compare. Easiest: a short Python script that `json.load`s both and prints the first path where they differ (whitespace and key order won't matter), or WinMerge on the files.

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

Phase 1: the UI calls `new XmlPartSource(newestXmlPath).Load()`. Phase 2: you write `ApiPartSource : IPartSource` in `MCC.AddIn` (the project that references the Mastercam DLLs) that fills the **same** `Part` object from SDK calls. Nothing downstream changes: not the DB, not the coloring book, not the templates. An **interface** is simply a promise that a class has certain methods; it's how you swap implementations (Python gets this for free through duck typing).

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

*Parts F onward (UI, database, templates, deployment, porting procedure, glossary) follow.*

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

Notes:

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
        grid.Rows.Add(s.Number, s.Tool.Assembly.TaNumber, s.Tool.Number,
                      string.IsNullOrEmpty(s.Tool.Comment) ? s.Tool.Description : s.Tool.Comment,
                      s.Tool.Type, s.Tool.Diameter, string.Join(", ", s.Programs.Select(p => p.Key)));

    grid.ReadOnly = true;
    grid.AllowUserToAddRows = false;
    grid.SelectionMode = DataGridViewSelectionMode.FullRowSelect;
    grid.AutoSizeColumnsMode = DataGridViewAutoSizeColumnsMode.AllCells;
}
```

`string.Join(", ", items)` is `", ".join(items)`. Notice the argument order flips.

**Option 2: data binding.** Set `grid.DataSource = list` where `list` is a `BindingList<RowModel>` and the columns appear from the public properties. This is the "C# way" and gets you sorting and edit tracking cheaply. Use it for the Tool Editor, where you want edits written back (your `ToolEditorDialog._save` copies 16 cells by index, which is exactly what binding removes).

**Double-click handler** (your `cellDoubleClicked.connect`):

```csharp
grid.CellDoubleClick += (s, e) =>
{
    if (e.RowIndex < 0) return;                  // header double-click
    ShowSequenceDetail(_part.Sequences[e.RowIndex]);
};
```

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
        var cancel = new Button { Text = "Cancel", DialogResult = DialogResult.Cancel, Dock = DockStyle.Right };
        var buttons = new Panel { Dock = DockStyle.Bottom, Height = 40 };
        buttons.Controls.Add(ok); buttons.Controls.Add(cancel);
        AcceptButton = ok; CancelButton = cancel;     // Enter / Esc work for free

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

Concepts to absorb here: `DialogResult` buttons close the form automatically and make `ShowDialog` return that value; `AcceptButton`/`CancelButton` give Enter/Esc; `CellValidating` plus `e.Cancel = true` replaces your per-cell `textChanged` styling trick; the `(int)` is an explicit cast (C# won't silently convert `decimal` to `int`); `out _` discards an out value you don't need; `using` disposes the form (releases window handles) when done.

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
2. **`RichTextBox` + your same regex rules.** Run each rule over the text and color the matches. Wrap with the redraw trick to avoid flicker, and only re-run it when the preview text changes (not per keystroke):

```csharp
void Highlight(RichTextBox rtb, IEnumerable<(Regex rx, Color color)> rules)
{
    rtb.SuspendLayout();
    int selStart = rtb.SelectionStart, selLen = rtb.SelectionLength;
    rtb.SelectAll(); rtb.SelectionColor = Theme.Fg;
    foreach (var (rx, color) in rules)
        foreach (Match m in rx.Matches(rtb.Text))
        { rtb.Select(m.Index, m.Length); rtb.SelectionColor = color; }
    rtb.Select(selStart, selLen);
    rtb.ResumeLayout();
}
```

Your Python rules list (`(compiled_regex, QTextCharFormat)`) becomes a `List<(Regex, Color)>`: a **tuple list**. Your `controller` branches (`fanuc` / `siemens` / `okuma`) just append different rules to the list. 3. **A real editor control**: *ScintillaNET* (NuGet, supports lexers and styles, ships a native DLL you must deploy) or *AvalonEdit* (WPF, hosted via `ElementHost`).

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
    _widgets[d.Key] = w;       // Dictionary<string, Control>
    // add label + w to your TableLayoutPanel here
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

`async/await` is similar in spirit to Python's, but `await Task.Run(...)` really runs on another thread. Rules: `async void` is only for event handlers; **never** touch controls or **any Mastercam SDK object** from inside the `Task.Run` lambda; if you must update the UI from a worker thread, use `control.Invoke(() => ...)`.

---

# Part G. The database (`db.py` to ADO.NET)

I haven't seen `db.py`, so this part covers the patterns from what your main file does with it: open with pragmas, integrity check, backup/restore/repair, parameterized queries, custom exceptions, JSON snapshots, change history.

## G1. Choose the SQLite library and test it on day one

- **`System.Data.SQLite.Core`** (NuGet): the classic. Includes native `SQLite.Interop.dll` for x86 and x64.
- **`Microsoft.Data.Sqlite`** + `SQLitePCLRaw.bundle_e_sqlite3`: lighter, also native.

Both ship a **native DLL**, and inside Mastercam the process's "application folder" is Mastercam's, not yours. ⚠ Verify early: in your Hello World add-in, open an in-memory SQLite DB and run `SELECT sqlite_version();`. If it fails to load the native library, copy the interop DLL(s) next to your add-in DLL (and, if needed, pre-load with `LoadLibrary` using the full path of your add-in's folder). Find this out in week 1, not week 6.

## G2. Opening, pragmas, integrity check

```csharp
using System.Data.SQLite;

public class Db : IDisposable
{
    readonly SQLiteConnection _conn;

    public Db(string path)
    {
        _conn = new SQLiteConnection($"Data Source={path};Version=3;Busy Timeout=15000;");
        _conn.Open();
        Exec("PRAGMA synchronous=NORMAL;");
        if (!IntegrityOk()) throw new System.Data.DataException("Integrity check failed");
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

(`JObject` comes from Newtonsoft; `(string)d["x"]` casts a JSON value, and yields `null` for missing keys, hence `?? ""`.) The rule of thumb for any model change: **update `FromXml`, `ToDict`, `FromDict`, and the golden files together.** Forgetting one of these three is the most common source of "my new field disappears after Load DB" bugs.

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

*Parts H to K (templates, packaging and deployment, error handling, the porting procedure, glossary) follow.*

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

- `\u26a0 Verify` any entry against the Scriban documentation for the version you install; syntax like `for.index` and the whitespace rules (`{{-` vs `{{~`) are the usual places for off-by-one-newline surprises.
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

Set the version in the project's `AssemblyInfo.cs` (`[assembly: AssemblyVersion("0.1.3.0")]`). Your check `version != "0.1.3"` compares the *exact* string, so decide whether "newer than latest" (a developer build) should also block; usually it should not.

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
    static MccApp()
    {
        AppDomain.CurrentDomain.AssemblyResolve += (s, args) =>
        {
            string dll = new AssemblyName(args.Name).Name + ".dll";
            string path = Path.Combine(AppPaths.BaseDir, dll);
            return File.Exists(path) ? Assembly.LoadFrom(path) : null;
        };
    }
    // Init / Run ...
}
```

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
```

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
