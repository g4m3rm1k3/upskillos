# Sample Lesson: Your First STL Triangle

Nov 29, 2026 · @Designing Software Architectures: A Practical Approach (SEI Seri

In this lesson you read the first triangle of an STL file, adding a few lines at a time and running after each step. It covers C#, files, the STL format and a little Godot. It's a sample of the teaching style, so it stops at one triangle.

## Before you start

You need the .NET version of Godot 4. We also need a file whose contents we know: a tetrahedron, which is a solid with four triangular faces. Save this Python script as `make_stl.py` in your Godot project folder, and run it once from that folder. It's only a tool for making the test file.

```python
import struct

O, X, Y, Z = (0,0,0), (10,0,0), (0,10,0), (0,0,10)
faces = [(O,Y,X), (O,X,Z), (O,Z,Y), (X,Y,Z)]

with open("test.stl", "wb") as f:
    f.write(bytes(80))
    f.write(struct.pack("<I", len(faces)))
    for face in faces:
        f.write(struct.pack("<3f", 0, 0, 0))
        for corner in face:
            f.write(struct.pack("<3f", *corner))
        f.write(struct.pack("<H", 0))
```

## Step 1: Run one line

**Need:** before reading anything, find out how our code gets run.

In Godot, a **scene** is made of **nodes**. A script adds behavior to a node. Create a scene with one plain **Node** as its root, attach a C# script named `StlLab.cs`, save the scene and make the script look like this:

```csharp
using Godot;

public partial class StlLab : Node
{
    public override void _Ready()
    {
        GD.Print("Ready");
    }
}
```

**Run:** press **F6** (Run Current Scene; on macOS, use the toolbar button). Godot builds the C# code, then starts the scene. Look in the **Output** panel for `Ready`. After each later change, stop the scene and run it again.

| Code | What it is |
| --- | --- |
| `using Godot;` | Lets us use names from the `Godot` namespace, a named group of code, without the prefix |
| `class StlLab` | A class: a definition that groups data and behavior |
| `: Node` | Our class inherits what a Godot `Node` can do |
| `public` | Code outside can access it |
| `partial` | The class can be split into parts; Godot generates another part |
| `_Ready()` | A method (a function belonging to a class) |
| `override` | Replaces the inherited version of a method |
| `void` | The method returns no value |
| `{ }` | Marks where a block starts and ends |
| `;` | Ends this kind of statement |

**Flow:** you start the scene → Godot creates the node → the node enters the running scene → Godot calls `_Ready()`. You never call it yourself here. It normally runs once for this node.

## Step 2: Load the file

**Need:** get the file's contents into memory. A file is a sequence of **bytes**. A byte holds a number from 0 to 255. What those numbers mean depends on the file's format.

Replace the line inside `_Ready` with:

```csharp
byte[] bytes = Godot.FileAccess.GetFileAsBytes("res://test.stl");
GD.Print(bytes.Length);
```

- `byte[]` is the type: an array of bytes. `bytes` is our variable's name.
- The method's **argument** is the path. Its **return value** is the array, which `=` stores in `bytes`.
- `res://` means the Godot project's resource folder. This works for our run from the editor. Exported games need files like this included in the export.
- We write `Godot.FileAccess` in full because .NET also has a type named `FileAccess`.
- `.Length` is a **property**: a value we access on the array. It needs no parentheses.

**Run:** you should see `284`. If you see `0`, check the file name and folder. This method returns an empty array if it can't open the file, but a real empty file also gives 0.

**Try:** misspell the path, predict the output, run it, then restore the path.

## Step 3: Look at the count's raw bytes

**STL idea:** STL describes a surface as triangles. It has a text form and a binary form. Our file is binary, laid out like this:

| Byte positions | Contents |
| --- | --- |
| 0–79 | Header |
| 80–83 | Triangle count |
| 84 onward | Triangle records, 50 bytes each |

Positions start at zero, so the byte after the 80-byte header is at **index** 80.

Add below your existing lines:

```csharp
for (int i = 80; i < 84; i++)
{
    GD.Print(bytes[i]);
}
```

- `bytes[i]` gets the byte at index `i`.
- A `for` loop has three parts: start (`int i = 80`), condition (`i < 84`) and the change after each pass (`i++`, add one).
- `int` is a 32-bit whole number that can be positive or negative.

**Predict:** how many values will this print? **Run:** after `284`, you should see `4`, `0`, `0`, `0`, each on its own line.

Those four bytes together mean 4. Binary STL stores the **least significant byte first**, called *little-endian*. The value is 4 + 0×256 + 0×65,536 + 0×16,777,216. For a count of 260, the bytes would be 4, 1, 0, 0.

## Step 4: Turn four bytes into a number

Delete the loop. Add `using System;` at the top of the file, then add this at the end of `_Ready`:

```csharp
uint count = BitConverter.ToUInt32(bytes, 80);
GD.Print(count);
```

- `ToUInt32(bytes, 80)` interprets four bytes, starting at index 80, as one number.
- `uint` means **unsigned** 32-bit integer: it can't be negative. This matches the STL count.
- `BitConverter` uses the computer's byte order. This lesson assumes a little-endian computer, as typical desktop PCs are.

**Run:** `284`, then `4`.

**What changed?** The bytes didn't. We chose how to interpret them. Reading a binary format means knowing **where** a value starts, **what type** it is and its **byte order**.

## Step 5: Check that the layout fits

**Logic:** 80 header bytes + 4 count bytes + 4 triangles × 50 bytes = 284.

Add:

```csharp
long expectedSize = 84 + (long)count * 50;
GD.Print(expectedSize == bytes.Length);
```

- `long` is a 64-bit whole number.
- `(long)count` is a **cast**: it converts `count` before multiplying. A very large count then can't overflow 32-bit arithmetic.
- `=` stores a value. `==` asks whether two values are equal.

**Run:** the new line prints `True`.

A matching size is good evidence that this is binary STL, but it doesn't prove the contents are valid. Text STL starts differently and is read as words, which would be a later lesson.

## Step 6: Read one coordinate

**STL idea:** each 50-byte triangle record contains:

| Part | Bytes | First record's positions |
| --- | --- | --- |
| Normal: a direction facing out from the surface | 12 | 84–95 |
| Corner 0 | 12 | 96–107 |
| Corner 1 | 12 | 108–119 |
| Corner 2 | 12 | 120–131 |
| Attribute byte count, normally zero | 2 | 132–133 |

A corner is three 4-byte decimal numbers: x, y, z. So corner 1's y value starts at 108 + 4 = **112**. We skip the stored normal; our test file leaves it as zeros.

From here on, delete the earlier lines in `_Ready` after each test, but **keep the line that loads `bytes`**. Add:

```csharp
float y = BitConverter.ToSingle(bytes, 112);
GD.Print(y);
```

`float` is a 32-bit floating-point number, also called single precision. That's why the method is `ToSingle`.

**Run:** `10`. Change 112 to 108, predict, and run. You should get `0`, which is x.

## Step 7: Make one point

**Need:** x, y and z belong together. Godot's `Vector3` type holds all three. Replace the test lines with:

```csharp
var point = new Vector3(
    BitConverter.ToSingle(bytes, 108),
    BitConverter.ToSingle(bytes, 112),
    BitConverter.ToSingle(bytes, 116));
GD.Print(point);
```

- `new Vector3(...)` builds a value from three arguments.
- `var` lets the compiler infer the type. `point` is a `Vector3` and can't later hold a string.
- A statement can span several lines. The `;` ends it.

**Run:** the point is (0, 10, 0). Number formatting may differ.

**C# idea:** `Vector3` is a **struct**, a value type. Assigning it to another variable copies x, y and z. An array such as `bytes` is a reference type: assigning it copies a reference, so both variables refer to the same array.

## Step 8: Give the work a name

**Need:** every corner requires the same operation. Only the starting position changes. That changing input becomes a **parameter**.

Add this method **after the closing brace of `_Ready`, but before the closing brace of the class**:

```csharp
static Vector3 ReadPoint(byte[] bytes, int at)
{
    return new Vector3(
        BitConverter.ToSingle(bytes, at),
        BitConverter.ToSingle(bytes, at + 4),
        BitConverter.ToSingle(bytes, at + 8));
}
```

Inside `_Ready`, replace the point-building and printing lines with:

```csharp
GD.Print(ReadPoint(bytes, 108));
```

- In `static Vector3 ReadPoint(...)`, `Vector3` is the return type.
- `byte[] bytes` and `int at` are parameters: the method's inputs.
- `return` sends the result back to the caller.
- `static` means the method belongs to the class and needs no particular `StlLab` object. It uses only what we pass in and shared tools. With no access word, this method is private to the class.

**Run:** the output is the same. We changed the code's organization, not its result.

**Flow:** Godot calls `_Ready` → `_Ready` calls `ReadPoint` → the point returns → `GD.Print` displays it. Writing a method doesn't run it. Calling it does.

**Abstraction:** the caller says *which point* it wants. `ReadPoint` handles *how three numbers become that point*.

**Try:** call it with 96, then 120. Predict each point first. You should get (0, 0, 0) and (10, 0, 0).

## Step 9: Read the whole triangle

**Logic:** the corners start 12 bytes apart.

| `corner` | `96 + corner * 12` | Point |
| --- | --- | --- |
| 0 | 96 | (0, 0, 0) |
| 1 | 108 | (0, 10, 0) |
| 2 | 120 | (10, 0, 0) |

Replace your test calls with:

```csharp
for (int corner = 0; corner < 3; corner++)
{
    int at = 96 + corner * 12;
    GD.Print(ReadPoint(bytes, at));
}
```

**Run:** you should see the table's three points in order.

**What you built:** a method that reads one point, and a loop that uses it for one triangle. These offsets assume our valid binary test file.

**Your turn:** the second triangle's record starts 50 bytes after the first. Change one number to read its corners. *Answer: change 96 to 146. You should get (0, 0, 0), (10, 0, 0) and (0, 0, 10).*

**Where a full lesson goes next:** store the three points instead of printing them, then add an outer loop for every triangle. Test that before giving it the name `ReadBinary`. Drawing, text STL and moving the methods into `StlReader` follow in the same small steps.
