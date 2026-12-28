---
title: "Debt and Over-Engineering"
runtime: python
---

You asked an agent for a small thing: "Show the line *Closed on Monday.* under every page of the demo. Make it extensible."

It works. The tests pass, the code is tidy, every class has a comment. And it's 207 lines in 18 files, for one line of text.

Is that good? The code from the last lesson was too messy, and everyone can see that. Here nothing looks wrong, and that makes it harder to say no. This lesson gives you questions with which you can judge both, and then you take the whole thing out again.

**By the end you can:**

- Explain technical debt as a price, and say when it's worth paying back (A).
- Tell structure that carries something from structure that's only a guess (A).
- Remove code safely, and get it back if you need it (A).
- Decide when two copies are better than one shared piece (R).

**You need:** Framework with its pipeline (03-04-02), 03-08-02 (a net first). `framework` is on `main`, with nothing left to commit.

## A line under every page {#a-line-under-every-page}

Create the agent's patch:

```diff file=plugins.patch provided
From e0846723d8b323e55e647b592f3fdaf448e986cb Mon Sep 17 00:00:00 2001
From: An agent <agent@example.com>
Date: Mon, 28 Dec 2026 01:35:44 -0500
Subject: [PATCH] Show a notice under every page, with plugins

---
 Framework.slnx                                |  2 +
 samples/Framework.Demo/Framework.Demo.csproj  |  1 +
 samples/Framework.Demo/NoticePlugin.cs        | 13 ++++++
 samples/Framework.Demo/Program.cs             |  4 ++
 src/Framework.Plugins/AssemblyPluginSource.cs | 13 ++++++
 .../Framework.Plugins.csproj                  | 13 ++++++
 src/Framework.Plugins/IPlugin.cs              | 11 +++++
 src/Framework.Plugins/IPluginOrder.cs         |  7 ++++
 src/Framework.Plugins/IPluginSource.cs        |  7 ++++
 src/Framework.Plugins/OrderByNumber.cs        |  7 ++++
 src/Framework.Plugins/PluginBase.cs           | 11 +++++
 src/Framework.Plugins/PluginContext.cs        |  4 ++
 src/Framework.Plugins/PluginException.cs      |  4 ++
 src/Framework.Plugins/PluginManager.cs        | 31 ++++++++++++++
 src/Framework.Plugins/PluginOptions.cs        | 11 +++++
 .../ReferenceTests.cs                         |  1 +
 .../Framework.Plugins.Tests.csproj            | 25 +++++++++++
 .../PluginManagerTests.cs                     | 42 +++++++++++++++++++
 18 files changed, 207 insertions(+)
 create mode 100644 samples/Framework.Demo/NoticePlugin.cs
 create mode 100644 src/Framework.Plugins/AssemblyPluginSource.cs
 create mode 100644 src/Framework.Plugins/Framework.Plugins.csproj
 create mode 100644 src/Framework.Plugins/IPlugin.cs
 create mode 100644 src/Framework.Plugins/IPluginOrder.cs
 create mode 100644 src/Framework.Plugins/IPluginSource.cs
 create mode 100644 src/Framework.Plugins/OrderByNumber.cs
 create mode 100644 src/Framework.Plugins/PluginBase.cs
 create mode 100644 src/Framework.Plugins/PluginContext.cs
 create mode 100644 src/Framework.Plugins/PluginException.cs
 create mode 100644 src/Framework.Plugins/PluginManager.cs
 create mode 100644 src/Framework.Plugins/PluginOptions.cs
 create mode 100644 tests/Framework.Plugins.Tests/Framework.Plugins.Tests.csproj
 create mode 100644 tests/Framework.Plugins.Tests/PluginManagerTests.cs

diff --git a/Framework.slnx b/Framework.slnx
index 6f22c7c..3ced92b 100644
--- a/Framework.slnx
+++ b/Framework.slnx
@@ -8,2 +8,3 @@
     <Project Path="src/Framework.Middleware/Framework.Middleware.csproj" />
+    <Project Path="src/Framework.Plugins/Framework.Plugins.csproj" />
     <Project Path="src/Framework.Routing/Framework.Routing.csproj" />
@@ -15,2 +16,3 @@
     <Project Path="tests/Framework.Middleware.Tests/Framework.Middleware.Tests.csproj" />
+    <Project Path="tests/Framework.Plugins.Tests/Framework.Plugins.Tests.csproj" />
     <Project Path="tests/Framework.Routing.Tests/Framework.Routing.Tests.csproj" />
diff --git a/samples/Framework.Demo/Framework.Demo.csproj b/samples/Framework.Demo/Framework.Demo.csproj
index cffabdc..cf5f798 100644
--- a/samples/Framework.Demo/Framework.Demo.csproj
+++ b/samples/Framework.Demo/Framework.Demo.csproj
@@ -6,2 +6,3 @@
     <ProjectReference Include="..\..\src\Framework.Middleware\Framework.Middleware.csproj" />
+    <ProjectReference Include="..\..\src\Framework.Plugins\Framework.Plugins.csproj" />
   </ItemGroup>
diff --git a/samples/Framework.Demo/NoticePlugin.cs b/samples/Framework.Demo/NoticePlugin.cs
new file mode 100644
index 0000000..349f3f6
--- /dev/null
+++ b/samples/Framework.Demo/NoticePlugin.cs
@@ -0,0 +1,13 @@
+using Framework.Core;
+using Framework.Plugins;
+
+/// <summary>Puts a line for the visitors under every page that was found.</summary>
+public sealed class NoticePlugin : PluginBase
+{
+    public override IHandler Extend(IHandler next, PluginContext context) => new FunctionHandler(request =>
+    {
+        var answer = next.Handle(request);
+        var notice = context.Options.Settings.GetValueOrDefault("notice", "Closed on Monday.");
+        return answer.Status == 200 ? new Response(200, answer.ContentType, $"{answer.Body}\n{notice}") : answer;
+    });
+}
diff --git a/samples/Framework.Demo/Program.cs b/samples/Framework.Demo/Program.cs
index 7fbca48..cc53e4e 100644
--- a/samples/Framework.Demo/Program.cs
+++ b/samples/Framework.Demo/Program.cs
@@ -3,2 +3,3 @@ using Framework.Hosting;
 using Framework.Middleware;
+using Framework.Plugins;
 using Framework.Routing;
@@ -12,2 +13,4 @@ router.Map("GET", "/broken", new FunctionHandler(_ => throw new InvalidOperation
 router.Map("GET", "/catalogue", new OnFirstUse(() => new Catalogue()));
+var context = new PluginContext(TimeProvider.System, Console.Error, new PluginOptions());
+var plugins = new PluginManager(new AssemblyPluginSource(typeof(NoticePlugin).Assembly), new OrderByNumber(), context);
 // What a request meets, from the first to the last.
@@ -18,2 +21,3 @@ var app = new Pipeline()
     .Use(next => new RefuseWhen(request => request.Path.StartsWith("/staff/") ? "staff only" : null, next))
+    .Use(plugins.Extend)
     .EndWith(router);
diff --git a/src/Framework.Plugins/AssemblyPluginSource.cs b/src/Framework.Plugins/AssemblyPluginSource.cs
new file mode 100644
index 0000000..167e3bb
--- /dev/null
+++ b/src/Framework.Plugins/AssemblyPluginSource.cs
@@ -0,0 +1,13 @@
+using System.Reflection;
+
+namespace Framework.Plugins;
+
+/// <summary>Finds every plugin in a program, and makes one of each.</summary>
+public sealed class AssemblyPluginSource(Assembly assembly) : IPluginSource
+{
+    public IEnumerable<IPlugin> Find() =>
+        from type in assembly.GetTypes()
+        where typeof(IPlugin).IsAssignableFrom(type) && !type.IsAbstract
+        where type.GetConstructor(Type.EmptyTypes) is not null
+        select (IPlugin)Activator.CreateInstance(type)!;
+}
diff --git a/src/Framework.Plugins/Framework.Plugins.csproj b/src/Framework.Plugins/Framework.Plugins.csproj
new file mode 100644
index 0000000..c0f8902
--- /dev/null
+++ b/src/Framework.Plugins/Framework.Plugins.csproj
@@ -0,0 +1,13 @@
+<Project Sdk="Microsoft.NET.Sdk">
+
+  <ItemGroup>
+    <ProjectReference Include="..\Framework.Core\Framework.Core.csproj" />
+  </ItemGroup>
+
+  <PropertyGroup>
+    <TargetFramework>net10.0</TargetFramework>
+    <ImplicitUsings>enable</ImplicitUsings>
+    <Nullable>enable</Nullable>
+  </PropertyGroup>
+
+</Project>
diff --git a/src/Framework.Plugins/IPlugin.cs b/src/Framework.Plugins/IPlugin.cs
new file mode 100644
index 0000000..1017176
--- /dev/null
+++ b/src/Framework.Plugins/IPlugin.cs
@@ -0,0 +1,11 @@
+using Framework.Core;
+
+namespace Framework.Plugins;
+
+/// <summary>Something that can be added to an application without changing it.</summary>
+public interface IPlugin
+{
+    string Name { get; }
+    int Order { get; }
+    IHandler Extend(IHandler next, PluginContext context);
+}
diff --git a/src/Framework.Plugins/IPluginOrder.cs b/src/Framework.Plugins/IPluginOrder.cs
new file mode 100644
index 0000000..27f5f17
--- /dev/null
+++ b/src/Framework.Plugins/IPluginOrder.cs
@@ -0,0 +1,7 @@
+namespace Framework.Plugins;
+
+/// <summary>Decides which plugin comes first.</summary>
+public interface IPluginOrder
+{
+    IEnumerable<IPlugin> Sort(IEnumerable<IPlugin> plugins);
+}
diff --git a/src/Framework.Plugins/IPluginSource.cs b/src/Framework.Plugins/IPluginSource.cs
new file mode 100644
index 0000000..a3fe8e2
--- /dev/null
+++ b/src/Framework.Plugins/IPluginSource.cs
@@ -0,0 +1,7 @@
+namespace Framework.Plugins;
+
+/// <summary>Where plugins come from.</summary>
+public interface IPluginSource
+{
+    IEnumerable<IPlugin> Find();
+}
diff --git a/src/Framework.Plugins/OrderByNumber.cs b/src/Framework.Plugins/OrderByNumber.cs
new file mode 100644
index 0000000..cb6716f
--- /dev/null
+++ b/src/Framework.Plugins/OrderByNumber.cs
@@ -0,0 +1,7 @@
+namespace Framework.Plugins;
+
+/// <summary>The plugin with the smallest Order comes first.</summary>
+public sealed class OrderByNumber : IPluginOrder
+{
+    public IEnumerable<IPlugin> Sort(IEnumerable<IPlugin> plugins) => plugins.OrderBy(plugin => plugin.Order);
+}
diff --git a/src/Framework.Plugins/PluginBase.cs b/src/Framework.Plugins/PluginBase.cs
new file mode 100644
index 0000000..742f660
--- /dev/null
+++ b/src/Framework.Plugins/PluginBase.cs
@@ -0,0 +1,11 @@
+using Framework.Core;
+
+namespace Framework.Plugins;
+
+/// <summary>What most plugins have in common.</summary>
+public abstract class PluginBase : IPlugin
+{
+    public virtual string Name => GetType().Name;
+    public virtual int Order => 0;
+    public abstract IHandler Extend(IHandler next, PluginContext context);
+}
diff --git a/src/Framework.Plugins/PluginContext.cs b/src/Framework.Plugins/PluginContext.cs
new file mode 100644
index 0000000..943bfd2
--- /dev/null
+++ b/src/Framework.Plugins/PluginContext.cs
@@ -0,0 +1,4 @@
+namespace Framework.Plugins;
+
+/// <summary>What a plugin may use.</summary>
+public sealed record PluginContext(TimeProvider Clock, TextWriter Log, PluginOptions Options);
diff --git a/src/Framework.Plugins/PluginException.cs b/src/Framework.Plugins/PluginException.cs
new file mode 100644
index 0000000..42d3253
--- /dev/null
+++ b/src/Framework.Plugins/PluginException.cs
@@ -0,0 +1,4 @@
+namespace Framework.Plugins;
+
+/// <summary>The plugins can't be used as they are.</summary>
+public sealed class PluginException(string message) : Exception(message);
diff --git a/src/Framework.Plugins/PluginManager.cs b/src/Framework.Plugins/PluginManager.cs
new file mode 100644
index 0000000..93245a9
--- /dev/null
+++ b/src/Framework.Plugins/PluginManager.cs
@@ -0,0 +1,31 @@
+using Framework.Core;
+
+namespace Framework.Plugins;
+
+/// <summary>Finds plugins, puts them in order, and puts them in front of a handler.</summary>
+public sealed class PluginManager(IPluginSource source, IPluginOrder order, PluginContext context)
+{
+    public IHandler Extend(IHandler app)
+    {
+        if (!context.Options.Enabled)
+            return app;
+        var plugins = order.Sort(source.Find()).ToList();
+        Check(plugins);
+        // From the last, so that the first one is asked first.
+        foreach (var plugin in Enumerable.Reverse(plugins))
+        {
+            if (context.Options.LogLoading)
+                context.Log.WriteLine($"plugin {plugin.Name}");
+            app = plugin.Extend(app, context);
+        }
+        return app;
+    }
+
+    private void Check(List<IPlugin> plugins)
+    {
+        if (plugins.Count > context.Options.MaximumPlugins)
+            throw new PluginException($"{plugins.Count} plugins, and only {context.Options.MaximumPlugins} are allowed");
+        if (!context.Options.AllowSameNameTwice && plugins.DistinctBy(plugin => plugin.Name).Count() < plugins.Count)
+            throw new PluginException("two plugins have the same name");
+    }
+}
diff --git a/src/Framework.Plugins/PluginOptions.cs b/src/Framework.Plugins/PluginOptions.cs
new file mode 100644
index 0000000..cdf0739
--- /dev/null
+++ b/src/Framework.Plugins/PluginOptions.cs
@@ -0,0 +1,11 @@
+namespace Framework.Plugins;
+
+/// <summary>Settings for the plugin system.</summary>
+public sealed class PluginOptions
+{
+    public bool Enabled { get; init; } = true;
+    public int MaximumPlugins { get; init; } = 100;
+    public bool AllowSameNameTwice { get; init; }
+    public bool LogLoading { get; init; }
+    public Dictionary<string, string> Settings { get; init; } = [];
+}
diff --git a/tests/Framework.Architecture.Tests/ReferenceTests.cs b/tests/Framework.Architecture.Tests/ReferenceTests.cs
index 7e4cb95..cc45b7b 100644
--- a/tests/Framework.Architecture.Tests/ReferenceTests.cs
+++ b/tests/Framework.Architecture.Tests/ReferenceTests.cs
@@ -13,2 +13,3 @@ public class ReferenceTests
         ["Framework.Middleware"] = ["Framework.Core"],
+        ["Framework.Plugins"] = ["Framework.Core"],
         ["Framework.Routing"] = ["Framework.Core"],
diff --git a/tests/Framework.Plugins.Tests/Framework.Plugins.Tests.csproj b/tests/Framework.Plugins.Tests/Framework.Plugins.Tests.csproj
new file mode 100644
index 0000000..b0b881c
--- /dev/null
+++ b/tests/Framework.Plugins.Tests/Framework.Plugins.Tests.csproj
@@ -0,0 +1,25 @@
+<Project Sdk="Microsoft.NET.Sdk">
+
+  <PropertyGroup>
+    <TargetFramework>net10.0</TargetFramework>
+    <ImplicitUsings>enable</ImplicitUsings>
+    <Nullable>enable</Nullable>
+    <IsPackable>false</IsPackable>
+  </PropertyGroup>
+
+  <ItemGroup>
+    <PackageReference Include="coverlet.collector" Version="6.0.4" />
+    <PackageReference Include="Microsoft.NET.Test.Sdk" Version="17.14.1" />
+    <PackageReference Include="xunit" Version="2.9.3" />
+    <PackageReference Include="xunit.runner.visualstudio" Version="3.1.4" />
+  </ItemGroup>
+
+  <ItemGroup>
+    <Using Include="Xunit" />
+  </ItemGroup>
+
+  <ItemGroup>
+    <ProjectReference Include="..\..\src\Framework.Plugins\Framework.Plugins.csproj" />
+  </ItemGroup>
+
+</Project>
diff --git a/tests/Framework.Plugins.Tests/PluginManagerTests.cs b/tests/Framework.Plugins.Tests/PluginManagerTests.cs
new file mode 100644
index 0000000..822fd18
--- /dev/null
+++ b/tests/Framework.Plugins.Tests/PluginManagerTests.cs
@@ -0,0 +1,42 @@
+using Framework.Core;
+
+namespace Framework.Plugins.Tests;
+
+public class PluginManagerTests
+{
+    private sealed class Adds(string text, int order) : PluginBase
+    {
+        public override string Name => text;
+        public override int Order => order;
+        public override IHandler Extend(IHandler next, PluginContext context) =>
+            new FunctionHandler(request => Response.Text(next.Handle(request).Body + text));
+    }
+
+    private sealed class Fixed(params IPlugin[] plugins) : IPluginSource
+    {
+        public IEnumerable<IPlugin> Find() => plugins;
+    }
+
+    private static string Ask(PluginOptions options, params IPlugin[] plugins)
+    {
+        var context = new PluginContext(TimeProvider.System, TextWriter.Null, options);
+        var app = new PluginManager(new Fixed(plugins), new OrderByNumber(), context).Extend(new NotFoundHandler());
+        return app.Handle(new Request("GET", "/")).Body;
+    }
+
+    [Fact]
+    public void The_first_plugin_is_the_outermost() =>
+        Assert.Equal("no page at /ba", Ask(new PluginOptions(), new Adds("b", 2), new Adds("a", 1)));
+
+    [Fact]
+    public void Plugins_can_be_switched_off() =>
+        Assert.Equal("no page at /", Ask(new PluginOptions { Enabled = false }, new Adds("a", 1)));
+
+    [Fact]
+    public void Too_many_are_refused() =>
+        Assert.Throws<PluginException>(() => Ask(new PluginOptions { MaximumPlugins = 1 }, new Adds("a", 1), new Adds("b", 2)));
+
+    [Fact]
+    public void Two_with_the_same_name_are_refused() =>
+        Assert.Throws<PluginException>(() => Ask(new PluginOptions(), new Adds("a", 1), new Adds("a", 2)));
+}
```

Apply it in `framework`, look at its size, and start the demo:

```
git am --ignore-whitespace ../plugins.patch
git show --stat
dotnet run --project samples/Framework.Demo
```

Type `GET /`, then `GET /nowhere`. The first answer has the notice under it. The second one doesn't, since that page doesn't exist. Stop with Ctrl+C.

Now open the files in `src/Framework.Plugins`, one after another. Take two minutes. Try to find the place where a page and the notice come together.

```predict
question: How many files did you have to look at to follow one request to the text "Closed on Monday."?
choice: One or two
choice: Five or more
answer: Five or more
explain: Program.cs makes a PluginManager. That asks an IPluginSource (AssemblyPluginSource), sorts with an IPluginOrder (OrderByNumber), and calls Extend, which PluginBase declares and NoticePlugin has. The text is there, unless the settings in PluginOptions say something else. Every one of these files is easy. The way through them isn't.
```

```check
run "cd framework; git log --format=%s -5 -- src/Framework.Plugins" stdout="Show a notice under every page, with plugins" -- Apply plugins.patch in framework.
```

## Debt has a price {#debt-has-a-price}

People call such things **technical debt**, and they often just mean "code that I don't like". The word comes from Ward Cunningham, and it's more exact than that. As with money, there are two amounts:

- **The principal:** what it costs to put it right, once.
- **The interest:** what every change costs you *more*, as long as you don't.

So the same mess can be worth a day's work in one place, and not worth a minute in another:

```trace python The same mess in three places
repay = 300
extra = 20

for changes in (2, 12, 50):
    lost = changes * extra
    print(changes, "changes a year:", lost, "minutes lost, paid back in", round(repay / lost, 1), "years")
> A file is ugly, but nobody has changed it for three years. How much interest does it cost?
```

The interest isn't paid by how ugly the code is, but by how often somebody has to work there. A terrible file that nobody touches is free.

Debt also differs in how you got into it:

| | You knew | You didn't know |
|---|---|---|
| **With a reason** | "One visitor at a time is enough for now. We'll write it down." | "Now that it's finished, we see how it should have been." |
| **Without one** | "No time for tests." | "What's a layer?" |

Only the top left is a loan. You get something for it, usually time, and you know what you owe. The top right is what learning looks like, and nobody avoids it. The two below are just expensive.

```predict
question: Six of Kit's tools had a copy of the same check, and you found that only in 03-08-01. Which field is that?
choice: You knew, with a reason
choice: You didn't know, with a reason
choice: You didn't know, without a reason
answer: You didn't know, with a reason
explain: With the first tool there was nothing to share, and with the second there might have been. By the sixth, you could see what they had in common. Earlier, you would only have guessed. You paid it back at the time when you knew enough.
```

## Write down what you owe {#write-down-what-you-owe}

A loan that nobody knows about is no loan. Framework has one like that. In 03-05-02 you saw that a visitor who never finishes holds up everybody else, and you left it. Create `DEBT.md` in `framework`:

```markdown file=framework/DEBT.md
# What we owe

What we've left as it is on purpose, what it costs us, and when we'll pay.

| What | Interest | Pay it when |
|---|---|---|
| The host answers one visitor at a time, so a slow one holds up the rest | none while the demo has one user | it serves a network |
```

The last column matters most. "Some day" isn't a date. A good entry names an **event** that you'll notice.

```predict
question: Which of these is a useful "pay it when"?
choice: When we have time
choice: When a third page needs the same thing
choice: As soon as possible
answer: When a third page needs the same thing
explain: Whoever writes the third page notices it, and has the reason in front of them. Nobody ever notices that they have time.
```

Commit: `git add DEBT.md`, `git commit -m "Write down what we owe, and when we'll pay"`.

```check
contains framework/DEBT.md "| Pay it when |" -- Create DEBT.md in framework.
run "cd framework; git log --format=%s -5 -- DEBT.md" stdout="Write down what we owe, and when we'll pay" -- Commit DEBT.md.
```

## Who builds on it? {#who-builds-on-it}

Back to the plugins. Nothing in them is messy. What do you ask instead?

An interface is a promise that things can be **exchanged**. A sum: if there are two of them behind it, it saves you from having to know which. If there's only one, you've got a detour: one more file between the question and the answer, and nothing that's exchanged.

So you can count. Kit gets a tool that lists each interface and each abstract class of a C# project, with the types that build on it, its **heirs**. Create `heirs.py`:

```python file=kit/heirs.py
"""Interfaces and abstract classes of a C# project, and who builds on them. python heirs.py FOLDER"""

import pathlib
import re
import sys

from kitargs import expect

# The line that declares a type: maybe abstract, its kind, its name, and after a colon what it builds on.
TYPE = re.compile(r"^\s*(?:(?:public|internal|private|sealed|static|partial|(abstract)) )*(class|record|struct|interface) (\w+)"
                  r"(?:<[^>]*>)?(?:\([^)]*\))?(?:\s*:\s*([^{;]+))?", re.MULTILINE)


# Every type in a folder, as (name, is it abstract, the names it builds on).
def types_in(folder):
    found = []
    for path in sorted(folder.rglob("*.cs")):
        parts = path.relative_to(folder).parts
        if "obj" in parts or "bin" in parts:
            continue
        note = " (tests)" if parts[0] == "tests" else ""
        for abstract, kind, name, bases in TYPE.findall(path.read_text(encoding="utf-8")):
            is_abstract = abstract != "" or kind == "interface"
            found.append((name if is_abstract else name + note, is_abstract, re.findall(r"\w+", bases)))
    return found


# For each abstract type, the names of the types that build on it directly.
def heirs(types):
    return {}


def main():
    [folder] = expect(sys.argv[1:], 1, "FOLDER")
    for name, who in sorted(heirs(types_in(pathlib.Path(folder))).items()):
        print(f"{name}: {', '.join(who) or 'nobody'}")


if __name__ == "__main__":
    main()
```

You needn't understand the long pattern. It finds lines like `public sealed class OrderByNumber : IPluginOrder`. Try it in `kit`:

```
.venv/Scripts/python -c "import heirs, pathlib; print(heirs.types_in(pathlib.Path('../framework/src/Framework.Plugins')))"
```

```
[('AssemblyPluginSource', False, ['IPluginSource']), ('IPlugin', True, []), ('IPluginOrder', True, []), …
```

For each type you get three things: its name, whether it's abstract, and what it builds on.

```check
run "cd kit; .venv/Scripts/python -c \"import heirs, pathlib; print(len(heirs.types_in(pathlib.Path('../framework/src/Framework.Plugins'))))\"" stdout="10" -- heirs.types_in should find the ten types of Framework.Plugins.
```

## Your turn: heirs {#write-heirs}

Write `heirs(types)`. It returns a dictionary: for each abstract type, the list of types that name it after their colon. By hand, for four types:

| Type | Abstract? | Builds on | What it adds |
|---|---|---|---|
| `IDoor` | yes | | an entry `IDoor` |
| `ILock` | yes | | an entry `ILock` |
| `Gate` | no | `IDoor`, `IDisposable` | `Gate` to `IDoor`; `IDisposable` isn't ours |
| `Window` | no | | nothing |

The answer is `{'IDoor': ['Gate'], 'ILock': []}`. Look at `ILock`. Nobody builds on it, and that's exactly why it has to be in there.

The types come in the order of their files, so `Gate` may come before `IDoor`.

Also tell `tests/test_usage.py` that there's a new tool: `("heirs.py", 1)`.

```hints
nudge: If you add an entry whenever you find an heir, what about the types that have none?
concept: Go through the types twice. The first time, make an empty list for each abstract type. The second time, put each type into the lists of what it builds on.
shape: found = {name: [] for name, abstract, _ in types if abstract}. Then for name, _, bases in types, and inside that for base in bases: if base is in found, append name. Return found.
answer: In heirs.py:
~~~python
def heirs(types):
    found = {name: [] for name, abstract, _ in types if abstract}
    for name, _, bases in types:
        for base in bases:
            if base in found:
                found[base].append(name)
    return found
~~~
In tests/test_usage.py, in TOOLS:
~~~python
    ("heirs.py", 1),
~~~
Then git add heirs.py tests/test_usage.py, and git commit -m "List the interfaces of a C# project, and who builds on them".
The slip to look for is one single pass. An heir that comes before its interface is then lost, or an interface without heirs never appears.
```

```check
run "cd kit; .venv/Scripts/python -c \"from heirs import heirs; print(heirs([('Gate', False, ['IDoor', 'IDisposable']), ('IDoor', True, []), ('ILock', True, []), ('Window', False, [])]))\"" stdout="{'IDoor': ['Gate'], 'ILock': []}" -- An interface without heirs belongs in the answer, and an heir may come before its interface.
run "cd kit; .venv/Scripts/python -c \"from heirs import heirs; print(heirs([('IA', True, []), ('IB', True, ['IA']), ('Base', True, ['IB']), ('Both', False, ['Base', 'IA']), ('Other', False, ['Both'])]))\"" stdout="{'IA': ['IB', 'Both'], 'IB': ['Base'], 'Base': ['Both']}" -- An abstract type can be an heir too. Only abstract types get an entry, and each type counts for everything it names itself.
run "cd kit; .venv/Scripts/python heirs.py ../framework" stdout="IPluginOrder: OrderByNumber" -- heirs.py ../framework should list who builds on what.
contains kit/tests/test_usage.py "\"heirs.py\", 1" -- Add heirs.py to TOOLS in tests/test_usage.py.
run "cd kit; git status --porcelain -- heirs.py tests/test_usage.py; git log --format=%s -3 -- heirs.py" stdout="List the interfaces of a C# project, and who builds on them" without="heirs.py" -- Commit the tool with its line in the tests.
```

## One heir, twice {#one-heir-twice}

```
.venv/Scripts/python heirs.py ../framework
```

```
IHandler: Catalogue, FunctionHandler, NotFoundHandler, CatchErrors, HeadAsGet, OnFirstUse, …
IPlugin: PluginBase
IPluginOrder: OrderByNumber
IPluginSource: AssemblyPluginSource, Fixed (tests)
ITransport: LineTransport, CutLine (tests), MemoryTransport (tests)
PluginBase: NoticePlugin, Adds (tests)
```

`IHandler` is needed, no question. But `ITransport` and `IPluginSource` look alike: one heir in the program, and stand-ins in the tests.

```predict
question: Does ITransport have to go as well, then?
choice: Yes, one heir is one heir
choice: No, it stands at the edge to the outside
answer: No, it stands at the edge to the outside
explain: Behind ITransport there's something that a test can't have: a person at a keyboard, and later a network. The stand-ins are its second user, and without them Host couldn't be tested. IPluginSource has a stand-in only because of the plugin system itself. Without the system there would be nothing to stand in for.
```

So a number doesn't judge. It tells you where to look. That's true of all measures of a code base's health:

| Measure | Points to | Doesn't know |
|---|---|---|
| Lines in a function (`long.py`) | too much in one place | if it's a plain list |
| Ways through a function (Ruff's C901) | cases nobody has tested | if they belong together |
| Heirs of an interface (`heirs.py`) | detours | if it's an edge to the outside |
| How often a file changes (`git log`) | where interest is paid | if the changes were easy |
| How long a usual change takes | all of it together | the reason |

And if somebody has to reach a number, they'll reach the number. A function of 60 lines, cut into three pieces of 20 that make no sense alone, is worse than before, with a better mark.

## Guesses are expensive {#guesses-are-expensive}

`PluginOptions` has five settings. Who sets them? In `framework`:

```
git grep -n "new PluginOptions"
```

In the demo you find `new PluginOptions()`, with nothing in it. Only the tests set anything, to test the settings. So five values never change, and they're called settings. The rule is: **a value is a constant until two people want it to be different.**

This is called **speculative generality**: built for a need that somebody has imagined. The agent would say, "but you'll be glad to have it later!" Maybe so. Then calculate it. Say it takes 8 hours now, and half an hour a month to read around it and keep it going. Later it takes 10, because you have to find your way in again:

```trace python Now, or when it's needed?
build, carry, later = 8, 0.5, 10

for chance in (0.1, 0.5, 0.9):
    now = build + 12 * carry
    wait = chance * later
    print("needed", round(100 * chance), "times in 100: now", now, "hours, wait", round(wait, 1), "hours")
> Which of the three numbers in the first line has to be different, so that building it now is right?
```

Waiting wins even if you're nearly sure. And one more thing isn't in the sum: if you wait, you'll know what's really needed. The guess is usually a bit off.

It only turns round if *later* gets very expensive. That's so with things that can't be taken back: the format of saved files, an address that others have linked to, an interface that strangers build on. There you think ahead. In your own code, you can change it any afternoon.

```predict
question: Ledger writes a version number into each saved file, although there was only one version at first. Over-engineered?
choice: Yes, a guess about the future
choice: No, it can't be added later
answer: No, it can't be added later
explain: Files that are out there without a number stay without one. The number costs one line now, and later there'd be no price at which you could get it. Compare that with IPluginOrder, which you could write in five minutes on the day when there's a second order.
```

## The detour bites {#the-detour-bites}

"It doesn't do any harm to have it." **Break it**, with a harmless change. The text should come in from outside, as you'd do with any class. In `samples/Framework.Demo/NoticePlugin.cs`, change two places:

```csharp
public sealed class NoticePlugin(string standard) : PluginBase
```

```csharp
        var notice = context.Options.Settings.GetValueOrDefault("notice", standard);
```

You haven't said anywhere which text it is. With an ordinary class, the compiler would refuse this.

```predict
question: What happens now with dotnet run --project samples/Framework.Demo and GET / ?
choice: It doesn't compile
choice: It compiles, and stops with an exception
choice: It compiles and runs, and the notice is gone
answer: It compiles and runs, and the notice is gone
explain: AssemblyPluginSource looks for classes at run time, and takes only those that it can make without arguments. The others it leaves out, without a word. All 44 tests pass, too. A mistake that the compiler would have shown you in a second is now one that a visitor finds.
```

Try it. Then take it back with `git checkout samples`.

Whatever is decided at run time by searching, the compiler can't check. Sometimes that's worth it, for an editor whose extensions are written by strangers. Here you'd pay the price, and get nothing for it.

```check
run "cd framework; git status --porcelain; git grep -c PluginBase samples/Framework.Demo/NoticePlugin.cs" stdout="NoticePlugin.cs:1" without=" M " -- Take the experiment back with git checkout samples.
```

## What has to stay {#what-has-to-stay}

You're going to remove it. Could you simply use `git revert`? No, because the notice is wanted. The structure goes, and the behaviour stays, so this is a refactoring, and you know what comes first: the net.

Create a few requests, one for each kind of answer:

```text file=framework/samples/requests.txt
GET /
HEAD /
GET /nowhere
GET /staff/
GET /broken
GET /catalogue
```

Let the demo answer them, and keep the answers next to the projects:

```
cat samples/requests.txt | dotnet run --project samples/Framework.Demo > ../before.txt
```

The log still appears on the screen, because it goes to standard error. `before.txt` has the six answers, and the notice under two of them. Afterwards you do the same with `../after.txt`, and compare:

```
git diff --no-index ../before.txt ../after.txt
```

If it prints nothing, they're the same.

```predict
question: Why is HEAD / in the list?
choice: To test HTTP
choice: The answer to HEAD has no body, so a notice there would be a mistake that's easy to make
answer: The answer to HEAD has no body, so a notice there would be a mistake that's easy to make
explain: It depends on the place in the pipeline. HeadAsGet takes the body away after everything behind it has answered. If you put the notice in front of HeadAsGet, HEAD gets a body again. The list holds what could go wrong, not what's most common.
```

```check
contains framework/samples/requests.txt "HEAD /" -- Create samples/requests.txt.
run "cd kit; .venv/Scripts/python -c \"import pathlib; raw = pathlib.Path('../before.txt').read_bytes(); text = raw.decode('utf-16' if raw[:2] in (b'\\xff\\xfe', b'\\xfe\\xff') else 'utf-8-sig'); print(text.count('Closed on Monday.'), text.count('404 no page at /nowhere'))\"" stdout="2 1" -- Keep the demo's answers in before.txt, next to the projects, while the plugins are still there.
```

## Your turn: take it out {#take-it-out}

Do with one function what 18 files do now:

- `samples/Framework.Demo/Program.cs` has a function that puts the notice under each page that was found (status 200), as one more step in the pipeline. The six answers are the same as before.
- `Framework.Plugins`, its tests and `NoticePlugin.cs` are gone. No file in `src`, `samples` or `tests`, and not `Framework.slnx` either, mentions a plugin any more. All tests pass.
- The notice does **not** go into `Framework.Middleware`. Only the demo needs it.
- That's the rule from now on, so write it where nobody can miss it who adds a project. In `ReferenceTests.cs`, the comment above `Allowed` should end with: `A new project needs two users that exist today.`
- `DEBT.md` gets a second entry: `Router` answers with the first of two equal mappings and says nothing about the second. What's the interest, and when will you pay?
- Commit everything.

```hints
nudge: Which do you do first, build the new way or tear down the old one? After which steps can you compare?
concept: First the function, as a step in place of plugins.Extend. Compare the answers. Now nobody uses the plugins, and you can remove them from the outside inwards: the demo's reference, the entries in the solution, the files.
shape: A step is a function that gets the next handler and returns a handler, so static IHandler WithNotice(IHandler next) => new FunctionHandler(request => …), and .Use(WithNotice) where .Use(plugins.Extend) was. For the projects: dotnet remove … reference, dotnet sln remove, git rm -r. The architecture test will tell you about its line.
answer: In Program.cs, below host.Run(…):
~~~csharp
// Puts a line for the visitors under every page that was found.
static IHandler WithNotice(IHandler next) => new FunctionHandler(request =>
{
    var answer = next.Handle(request);
    return answer.Status == 200 ? new Response(200, answer.ContentType, $"{answer.Body}\nClosed on Monday.") : answer;
});
~~~
.Use(WithNotice) in place of .Use(plugins.Extend); the lines with context, plugins and using Framework.Plugins go. Then:
~~~
dotnet remove samples/Framework.Demo reference src/Framework.Plugins/Framework.Plugins.csproj
dotnet sln remove src/Framework.Plugins tests/Framework.Plugins.Tests
git rm -r src/Framework.Plugins tests/Framework.Plugins.Tests samples/Framework.Demo/NoticePlugin.cs
~~~
If folders with bin and obj are left, delete them. In ReferenceTests.cs, remove the line with Framework.Plugins, and complete the comment. In DEBT.md:
~~~
| Router says nothing when two mappings are equal, and the first one answers | a search, each time that somebody does it by mistake | it happens to us once |
~~~
Run dotnet test and compare the answers. Then git add -A, and git commit -m "Take the plugins out: one notice needs one function".
The slip to look for is .Use(WithNotice) in front of HeadAsGet. Then HEAD has a body.
```

```check
run "cd framework; git grep -il plugin -- src samples tests Framework.slnx" exit=1 -- Nothing in src, samples, tests or the solution should mention plugins.
run "cd framework; git grep -l Monday -- src" exit=1 -- The notice belongs to the demo, not to Framework.
run "cd kit; .venv/Scripts/python -c \"import subprocess; r = subprocess.run(['dotnet', 'run', '--project', '../framework/samples/Framework.Demo'], input='HEAD /catalogue\\nGET /catalogue\\nGET /staff/x\\nGET /\\nPOST /\\n', capture_output=True, text=True, encoding='utf-8'); print(r.stdout.split('\\n'))\"" stdout="['200 ', '200 three books', 'Closed on Monday.', '403 staff only', '200 hello', 'Closed on Monday.', '404 no page at /', '']" timeout=180 -- The demo should answer as before, the notice included.
run "cd framework; dotnet test" timeout=300 -- All tests should pass.
contains framework/tests/Framework.Architecture.Tests/ReferenceTests.cs "two users" -- Write the rule above Allowed, in ReferenceTests.cs.
matches framework/DEBT.md "^\\|[^|]*Router[^|]*\\|[^|]*\\w[^|]*\\|[^|]*\\w[^|]*\\|" -- DEBT.md should have a row about the Router, with its interest and when to pay.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../framework'); r = subprocess.run(['git', 'status', '--porcelain'], capture_output=True, text=True); print(r.returncode, repr(r.stdout))\"" stdout="0 ''" -- Commit everything, requests.txt included.
```

**What these checks establish, and what they don't.** They search for the word "plugin" and compare the demo's answers with those from before. So they'd notice if something was left or lost. They can't tell if it was right to remove it. That was your judgement, from the list of heirs, the empty settings and the sum. And your two entries in `DEBT.md` are only worth something if somebody reads them.

## Gone, but not lost {#gone-but-not-lost}

`git show --stat` now shows about 210 lines with a minus and fewer than 20 with a plus. That's a good day's work. Every line that isn't there needs no reading, no test and no update, and can't be wrong.

"But what if we need it after all?" It's all still there, in Git:

```
git log --oneline --diff-filter=D -- src/Framework.Plugins
```

This finds the commit that deleted the folder. With its id, `git show <id>^:src/Framework.Plugins/PluginManager.cs` prints a file as it was before. That's also why you don't "comment out" code, or keep it in a folder called `old`.

And the notice? If Board wants one too, there'll be two copies of eight lines. For now, that's right. With two copies you see what's really the same, and with one you'd be guessing. A wrong abstraction is more expensive than a copy, because everybody builds on it, and nobody dares to take it apart. When the second user is there, `WithNotice` moves into Framework, and you'll know which parts have to be different.

```predict
question: The request to the agent was "Make it extensible." How would you word it, so that you'd get the eight lines?
explain: "Extensible" says nothing that anyone could check, and every reader fills it in differently. An agent fills it in generously. Say what's needed now, and where it stops: "Put the line 'Closed on Monday.' under every page of the demo that was found. Only the demo needs this, so change only the demo. No new project, no new interface, no setting. If you think that something will be needed later, tell me what, and don't build it." If you do expect a change, name it: "Next month there'll be a second text, for holidays." That can be checked. "Extensible" can't.
```

## What you can do now

- **Debt has a principal and interest,** and the interest depends on how often somebody works there.
- **A loan is written down,** with an event that says when it'll be paid.
- **An interface with one heir is a detour,** unless it stands at the edge to the outside.
- **A guess about the future nearly always costs more than waiting,** except for what can't be taken back.
- **Deleted code is in Git.** So you can delete it.

**Next:** 03-10-01. Two versions of the same system, one clean and one grown wild, both with fifteen features. You add the sixteenth to each.
