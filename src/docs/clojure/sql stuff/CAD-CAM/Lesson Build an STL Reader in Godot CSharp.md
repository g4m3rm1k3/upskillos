# Lesson: Build an STL Reader in Godot C#

Nov 29, 2026 · @Designing Software Architectures: A Practical Approach (SEI Seri

This lesson builds a Godot STL reader in eight runnable stages, going from raw bytes to a model on screen. It's for programmers who are new to C#. Each stage has a goal, new ideas, code, expected output and a checkpoint.

## Setup

You need the .NET version of Godot 4. Create a scene with a **Node3D** root, attach a C# script named `StlLab.cs`, and run that scene for each stage.

We also need a file whose contents we already know. Our test shape is a tetrahedron: a four-faced solid with three 10-unit edges along the axes. This optional Python script writes it as a binary STL. Run it in your Godot project folder. You don't need to study it.

```python
import struct

O, X, Y, Z = (0,0,0), (10,0,0), (0,10,0), (0,0,10)
faces = [(O,Y,X), (O,X,Z), (O,Z,Y), (X,Y,Z)]

with open("test.stl", "wb") as f:
    f.write(bytes(80))                      # header
    f.write(struct.pack("<I", len(faces)))  # triangle count
    for face in faces:
        f.write(struct.pack("<3f", 0, 0, 0))  # normal, ignored by our reader
        for corner in face:
            f.write(struct.pack("<3f", *corner))
        f.write(struct.pack("<H", 0))         # attribute
```

**The binary STL layout:**

| Part | Bytes |
| --- | --- |
| Header | 80 |
| Triangle count | 4 |
| Each triangle: normal | 12 |
| Each triangle: three corners | 36 |
| Each triangle: attribute | 2 |

Each corner is three 4-byte floating-point numbers: x, y and z.

## Stage 1: Load the bytes

**Goal:** prove that C# runs and can find your file.

```csharp
using Godot;

public partial class StlLab : Node3D
{
    public override void _Ready()
    {
        byte[] bytes = Godot.FileAccess.GetFileAsBytes("res://test.stl");
        GD.Print($"Read {bytes.Length} bytes");
    }
}
```

- `using Godot;` lets you write `Node3D` instead of `Godot.Node3D`. We spell out `Godot.FileAccess` because .NET also has a `FileAccess`.
- `: Node3D` means our class inherits from `Node3D`.
- `partial` lets a class be defined in several pieces. Godot generates another piece for you.
- `override` replaces an inherited method. Godot calls `_Ready` when the node is ready in the scene.
- `public` means other code can access it. `void` means nothing is returned.
- `byte[]` is an array of bytes. An array's length is fixed once created.
- `$"...{value}"` is string interpolation.

**Expected:** `Read 284 bytes`

**Checkpoint:** why 284? *Answer: 80 + 4 + (4 × 50).* If you get 0, check the file's name and location.

## Stage 2: Read the triangle count

**Goal:** turn four bytes into a number. Add these **inside the class, above `_Ready`**:

```csharp
const int HeaderBytes = 80;
const int CountBytes = 4;
const int BytesPerTriangle = 50;
```

Add this at the end of `_Ready`:

```csharp
uint triangleCount = BitConverter.ToUInt32(bytes, HeaderBytes);
long binarySize = HeaderBytes + CountBytes + (long)triangleCount * BytesPerTriangle;
GD.Print($"Triangles: {triangleCount}, expected size: {binarySize}");
```

Also add `using System;` at the top.

- `const` is a value fixed at compile time. Names are clearer than unexplained numbers.
- `BitConverter.ToUInt32(bytes, 80)` reads four bytes starting at index 80 as one number. It uses the computer's byte order. STL is little-endian, as are typical desktop computers.
- `uint` is an unsigned 32-bit integer. `long` is a signed 64-bit integer.
- `(long)triangleCount` is a **cast**. It makes the multiplication use 64 bits, so a huge count doesn't wrap around.

**Expected:** `Triangles: 4, expected size: 284`

A matching size is how our reader will recognize binary STL. It's a practical test, not full validation.

**Checkpoint:** what size should a 12-triangle binary STL be? *Answer: 684 bytes.*

## Stage 3: Read one triangle

**Goal:** turn bytes into three points. Add two more constants:

```csharp
const int NormalBytes = 12;
const int CornerBytes = 12;
```

Add to the end of `_Ready`:

```csharp
int start = HeaderBytes + CountBytes + NormalBytes;
for (int corner = 0; corner < 3; corner++)
{
    int at = start + corner * CornerBytes;
    var point = new Vector3(
        BitConverter.ToSingle(bytes, at),
        BitConverter.ToSingle(bytes, at + 4),
        BitConverter.ToSingle(bytes, at + 8));
    GD.Print(point);
}
```

- `ToSingle` reads a 4-byte `float`. "Single" means single precision.
- `Vector3` is a Godot **struct** holding X, Y and Z. A struct is a *value type*: assigning it copies its value. A class, and an array, is a *reference type*: assigning it copies a reference to the same object.
- `new` here constructs a value or object.
- `var` asks the compiler to infer the type. `point` is still strictly a `Vector3`.

**Expected:** the points (0, 0, 0), (0, 10, 0) and (10, 0, 0). The exact number formatting may differ.

**Checkpoint:** where does the first corner start? *Answer: byte 96, which is 80 + 4 + 12.*

## Stage 4: Read every triangle

**Goal:** collect all the points, then give that job its own method. Add this method inside the class, outside `_Ready`:

```csharp
static Vector3[] ReadBinary(byte[] bytes, uint triangleCount)
{
    var corners = new Vector3[triangleCount * 3];
    for (int triangle = 0; triangle < triangleCount; triangle++)
    {
        int start = HeaderBytes + CountBytes + triangle * BytesPerTriangle + NormalBytes;
        for (int corner = 0; corner < 3; corner++)
        {
            int at = start + corner * CornerBytes;
            corners[triangle * 3 + corner] = new Vector3(
                BitConverter.ToSingle(bytes, at),
                BitConverter.ToSingle(bytes, at + 4),
                BitConverter.ToSingle(bytes, at + 8));
        }
    }
    return corners;
}
```

Replace the stage 3 lines in `_Ready` with:

```csharp
Vector3[] corners = ReadBinary(bytes, triangleCount);
GD.Print($"Corners: {corners.Length}");
foreach (Vector3 point in corners)
    GD.Print(point);
```

- `Vector3[]` before the method name is its return type.
- `static` means the method belongs to the class itself. It doesn't use any particular node's data.
- `foreach` visits each item in a collection.
- The index `triangle * 3 + corner` packs groups of three into one flat array.
- The reader assumes the count and size were checked first. Use only the binary test file until stage 8.

**Expected:** `Corners: 12`, followed by 12 points.

**Checkpoint:** which array indexes hold the third triangle? *Answer: 6, 7 and 8.*

## Stage 5: Draw one hand-typed triangle

**Goal:** learn drawing without depending on the file reader. Add this method:

```csharp
void ShowMesh(ArrayMesh mesh)
{
    AddChild(new MeshInstance3D { Mesh = mesh });

    Aabb box = mesh.GetAabb();
    Vector3 center = box.GetCenter();
    float size = box.Size.Length();

    var camera = new Camera3D { Far = size * 10 };
    AddChild(camera);
    Vector3 direction = new Vector3(1, 0.8f, 1.5f).Normalized();
    camera.LookAtFromPosition(center + direction * size * 1.5f, center, Vector3.Up);

    AddChild(new DirectionalLight3D { RotationDegrees = new Vector3(-45, 30, 0) });
}
```

- A **mesh** is geometry. A `MeshInstance3D` is the node that places it in the scene.
- `{ Mesh = mesh }` is an **object initializer**: create an object and set its properties.
- The `f` in `0.8f` makes it a `float`. Without it, `0.8` is a `double`.
- The *AABB* is a box around the mesh. We use it to aim and place the camera.
- `Show`Mesh isn't `static` because it adds children to *this* node.

At the end of `_Ready`, add:

```csharp
Vector3[] points = { new(0, 0, 0), new(0, 10, 0), new(10, 0, 0) };

var arrays = new Godot.Collections.Array();
arrays.Resize((int)Mesh.ArrayType.Max);
arrays[(int)Mesh.ArrayType.Vertex] = points;

var mesh = new ArrayMesh();
mesh.AddSurfaceFromArrays(Mesh.PrimitiveType.Triangles, arrays);
ShowMesh(mesh);
```

- `new(0, 0, 0)` omits the type name because the compiler already knows it.
- `Godot.Collections.Array` is Godot's resizable array, able to hold mixed Godot-compatible values. It differs from C#'s typed `Vector3[]`.
- Godot expects a list of slots. Each slot holds one kind of vertex data, such as positions or normals.
- An **enum** is a set of named numbers. `(int)` converts a name to its slot number. Here, `Max` gives the number of slots.

**Expected:** one triangle. It has no normals yet, so don't judge its shading.

**Experiment:** swap the last two points and run again. The triangle should disappear: you're now looking at its back, which is hidden by default. Swap them back.

## Stage 6: Draw the file

**Goal:** handle winding order and normals. Godot treats clockwise corners as the front. STL uses counter-clockwise.

A **normal** is a direction pointing away from a surface, used here for lighting. For STL corners A, B and C, `(B - A).Cross(C - A)` points outward. `Normalized()` makes its length 1. We calculate it from the original order, then store the corners as A, C, B.

```csharp
static ArrayMesh BuildMesh(Vector3[] corners)
{
    var positions = new Vector3[corners.Length];
    var normals = new Vector3[corners.Length];
    for (int i = 0; i + 2 < corners.Length; i += 3)
    {
        Vector3 first = corners[i], second = corners[i + 1], third = corners[i + 2];
        Vector3 outward = (second - first).Cross(third - first).Normalized();
        positions[i] = first;
        positions[i + 1] = third;
        positions[i + 2] = second;
        normals[i] = normals[i + 1] = normals[i + 2] = outward;
    }

    var arrays = new Godot.Collections.Array();
    arrays.Resize((int)Mesh.ArrayType.Max);
    arrays[(int)Mesh.ArrayType.Vertex] = positions;
    arrays[(int)Mesh.ArrayType.Normal] = normals;
    var mesh = new ArrayMesh();
    mesh.AddSurfaceFromArrays(Mesh.PrimitiveType.Triangles, arrays);
    return mesh;
}
```

Replace all the hand-typed drawing lines in `_Ready` with `ShowMesh(BuildMesh(corners));`.

**Expected:** a solid tetrahedron. Some faces will be darker than others because there is one directional light. If your own model lies on its side, it may use Z as up; Godot uses Y.

**Checkpoint:** why not calculate the normal using A, C, B? *Answer: reversing the order reverses the cross product, so the normal would point inward.*

## Stage 7: Read text STL

**Goal:** produce the same kind of `Vector3[]` from a second format. Save this one-triangle file as `text.stl` in your project folder:

```
solid demo
  facet normal 0 0 1
    outer loop
      vertex 0 0 0
      vertex 10 0 0
      vertex 0 10 0
    endloop
  endfacet
endsolid demo
```

Add these at the top of the script:

```csharp
using System.Collections.Generic;
using System.Globalization;
using System.Text;
```

Add the method:

```csharp
static Vector3[] ReadText(byte[] bytes)
{
    string[] words = Encoding.ASCII.GetString(bytes)
        .Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries);
    var corners = new List<Vector3>();
    for (int i = 0; i + 3 < words.Length; i++)
    {
        if (words[i] != "vertex") continue;
        corners.Add(new Vector3(
            float.Parse(words[i + 1], CultureInfo.InvariantCulture),
            float.Parse(words[i + 2], CultureInfo.InvariantCulture),
            float.Parse(words[i + 3], CultureInfo.InvariantCulture)));
    }
    return corners.ToArray();
}
```

Temporarily replace the whole body of `_Ready` with:

```csharp
byte[] bytes = Godot.FileAccess.GetFileAsBytes("res://text.stl");
Vector3[] corners = ReadText(bytes);
GD.Print($"Corners: {corners.Length}");
ShowMesh(BuildMesh(corners));
```

- `List<Vector3>` is a resizable list. We use it because we don't know the point count in advance. `<Vector3>` is a **generic type argument**: this list holds `Vector3` values.
- `Split((char[]?)null, ...)` splits on whitespace. The cast selects which version of `Split` to use. The `?` says the array may be null. If your project has nullable annotations off, you may see warning CS8632; adding `#nullable enable` at the top of the file enables them.
- `InvariantCulture` makes `.` the decimal separator regardless of the computer's regional settings.
- `continue` skips to the next loop pass.
- `ToArray()` gives both readers the same return type.

**Interfaces, briefly:** an interface is a contract listing members a type promises to provide. `List<T>` implements several, including `IEnumerable<T>`, which supports `foreach`. This reader doesn't need to declare an interface of its own.

**Expected:** `Corners: 3` and one triangle.

## Stage 8: Make a reusable class

**Goal:** separate *using* the reader from *how it works*.

Create `StlReader.cs`. Move the five constants, `ReadBinary`, `ReadText` and `BuildMesh` into it. Keep `ShowMesh` in `StlLab`. This is the finished file:

```csharp
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;
using Godot;

/// Reads an STL file into a list of triangle corners: three Vector3 per triangle.
public static class StlReader
{
    const int HeaderBytes = 80;
    const int CountBytes = 4;
    const int BytesPerTriangle = 50;   // normal (12) + three corners (36) + attribute (2)
    const int NormalBytes = 12;
    const int CornerBytes = 12;

    public static Vector3[] ReadCorners(string path)
    {
        byte[] bytes = Godot.FileAccess.GetFileAsBytes(path);
        if (bytes.Length < HeaderBytes + CountBytes)
            throw new InvalidOperationException($"Not an STL: {path}");

        uint triangleCount = BitConverter.ToUInt32(bytes, HeaderBytes);
        long binarySize = HeaderBytes + CountBytes + (long)triangleCount * BytesPerTriangle;
        return binarySize == bytes.Length ? ReadBinary(bytes, triangleCount) : ReadText(bytes);
    }

    static Vector3[] ReadBinary(byte[] bytes, uint triangleCount)
    {
        var corners = new Vector3[triangleCount * 3];
        for (int triangle = 0; triangle < triangleCount; triangle++)
        {
            int start = HeaderBytes + CountBytes + triangle * BytesPerTriangle + NormalBytes;
            for (int corner = 0; corner < 3; corner++)
            {
                int at = start + corner * CornerBytes;
                corners[triangle * 3 + corner] = new Vector3(
                    BitConverter.ToSingle(bytes, at),
                    BitConverter.ToSingle(bytes, at + 4),
                    BitConverter.ToSingle(bytes, at + 8));
            }
        }
        return corners;
    }

    static Vector3[] ReadText(byte[] bytes)
    {
        string[] words = Encoding.ASCII.GetString(bytes)
            .Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries);
        var corners = new List<Vector3>();
        for (int i = 0; i + 3 < words.Length; i++)
        {
            if (words[i] != "vertex") continue;
            corners.Add(new Vector3(
                float.Parse(words[i + 1], CultureInfo.InvariantCulture),
                float.Parse(words[i + 2], CultureInfo.InvariantCulture),
                float.Parse(words[i + 3], CultureInfo.InvariantCulture)));
        }
        return corners.ToArray();
    }

    /// Godot draws a triangle's front when its corners go clockwise; STL goes counter-clockwise.
    /// Swapping corners 2 and 3 turns each triangle round. The normal still points out of the part.
    public static ArrayMesh BuildMesh(Vector3[] corners)
    {
        var positions = new Vector3[corners.Length];
        var normals = new Vector3[corners.Length];
        for (int i = 0; i + 2 < corners.Length; i += 3)
        {
            Vector3 first = corners[i], second = corners[i + 1], third = corners[i + 2];
            Vector3 outward = (second - first).Cross(third - first).Normalized();
            positions[i] = first;
            positions[i + 1] = third;
            positions[i + 2] = second;
            normals[i] = normals[i + 1] = normals[i + 2] = outward;
        }

        var arrays = new Godot.Collections.Array();
        arrays.Resize((int)Mesh.ArrayType.Max);
        arrays[(int)Mesh.ArrayType.Vertex] = positions;
        arrays[(int)Mesh.ArrayType.Normal] = normals;
        var mesh = new ArrayMesh();
        mesh.AddSurfaceFromArrays(Mesh.PrimitiveType.Triangles, arrays);
        return mesh;
    }
}
```

In `StlLab`, `_Ready` becomes:

```csharp
Vector3[] corners = StlReader.ReadCorners("res://test.stl");
ShowMesh(StlReader.BuildMesh(corners));
```

`BuildMesh` now needs the `StlReader.` prefix because it lives in that class.

- A `static class` can't be instantiated and contains only static members. Constants count as static.
- `public` methods are what outside code calls. Members without an access modifier here are `private`, so they're internal details of this class.
- `condition ? a : b` chooses one of two values. Here it chooses a reader.
- `throw` raises an exception, which stops normal execution until something catches it.
- `///` starts a documentation comment. C# convention puts XML tags such as `<summary>` inside.

**Expected:** run with `test.stl`, then change the path to `text.stl`. You should see the tetrahedron, then the single triangle.

## Final exercise: What can go wrong?

Predict what happens if a binary file is missing its last byte.

*Answer:* its size no longer matches, so it goes to the text reader. That may return no corners, or fail while parsing if the bytes happen to resemble a vertex entry. The length check at the start only rejects files shorter than 84 bytes. Mesh creation also isn't suitable for an empty array.

**Extension:** after reading, reject a result that is empty or whose length isn't divisible by 3. This improves error reporting, but it still doesn't fully validate STL.

**You're done when you can explain** how bytes become points, why the two readers return the same type, and why `BuildMesh` swaps two corners.
