---
series: csharp-fundamentals
level: 2
title: Arrays
lang: csharp
---

# Arrays

Every variable so far has held exactly one value. An **array** holds a fixed number of values of the same type, stored contiguously and accessed by position. Arrays are the foundation every other C# collection — `List<T>`, `Dictionary<TKey, TValue>` — is eventually built on top of.

## Declaring and Indexing

```csharp
using System;

class Program
{
    static void Main()
    {
        int[] scores = { 88, 92, 75, 95 };

        Console.WriteLine(scores.Length);
        Console.WriteLine(scores[0]);
        Console.WriteLine(scores[3]);

        scores[1] = 100;
        Console.WriteLine(scores[1]);

        foreach (int s in scores)
        {
            Console.Write(s + " ");
        }
        Console.WriteLine();
    }
}
```

```output
4
88
95
100
88 100 75 95 
```

`int[] scores = { 88, 92, 75, 95 };` — `int[]` is the type "array of `int`". The `{ }` initialiser fixes both the contents and the length at creation — an array's length can never change after this line.

`scores.Length` — the number of elements. A property, not a method — no parentheses.

`scores[0]` — indexing starts at `0`. `scores[0]` is the first element; `scores[3]` is the fourth and last, since the array holds four elements total.

`scores[1] = 100;` — arrays are mutable through their indices, even though their length is fixed. Assigning to `scores[1]` overwrites the second element in place.

`foreach (int s in scores)` — visits every element in order, from the first to the last.

**CS lens:** An array is stored as one contiguous block of memory. `scores[2]` is computed directly as "the base address, plus `2` times the size of one `int`" — an O(1) operation regardless of the array's length, the same reason array indexing is always fast, in any language.

## Every Slot Starts at a Default Value

```csharp
using System;

class Program
{
    static void Main()
    {
        int[] nums = new int[5];
        Console.WriteLine(nums[0]);
        Console.WriteLine(nums.Length);
    }
}
```

```output
0
5
```

`new int[5]` — creates an array of length `5` with no initial values listed. Every slot is filled with that type's **default value** — `0` for numeric types, `false` for `bool`, `null` for reference types like `string`. C# never leaves array memory uninitialised the way some lower-level languages do.

## Out-of-Bounds Access Is a Real, Caught Error

```csharp
using System;

class Program
{
    static void Main()
    {
        int[] nums = { 1, 2, 3 };
        try
        {
            Console.WriteLine(nums[5]);
        }
        catch (IndexOutOfRangeException ex)
        {
            Console.WriteLine("Caught: " + ex.GetType().Name);
        }
    }
}
```

```output
Caught: IndexOutOfRangeException
```

`nums[5]` — `nums` only has indices `0` through `2`; `5` is out of bounds. C# does not silently return garbage memory the way C does — it throws a real, catchable `IndexOutOfRangeException` (a full lesson on `try`/`catch` comes later; this example previews the shape because the failure itself is the point here).

**SE lens:** This is a real, deliberate safety guarantee: every array access is bounds-checked at runtime. It costs a small amount of performance compared to C's unchecked access, in exchange for turning "silently corrupt some unrelated memory" into "a real exception, at the exact line that caused it" — a trade C# (and Java, and most modern managed languages) makes on purpose.

## Sorting and Reversing

```csharp
using System;

class Program
{
    static void Main()
    {
        int[] nums = { 5, 2, 8, 1, 9 };

        Array.Sort(nums);
        foreach (int n in nums) Console.Write(n + " ");
        Console.WriteLine();

        Array.Reverse(nums);
        foreach (int n in nums) Console.Write(n + " ");
        Console.WriteLine();
    }
}
```

```output
1 2 5 8 9 
9 8 5 2 1 
```

`Array.Sort(nums)` — sorts `nums` **in place**, ascending. Nothing is returned; `nums` itself is mutated.
`Array.Reverse(nums)` — reverses `nums` in place, also mutating rather than returning a new array.

**SE lens:** Both methods mutate their argument directly instead of returning a new, sorted array. This is efficient — no second array is ever allocated — but it means calling `Array.Sort(nums)` and then continuing to use an *earlier* reference to the original order is a real bug: there is no earlier order left to read, because `nums` was changed in place.

```check
`int[] slots = new int[3];` What does `slots[1]` hold before you assign anything?
- [x] `0`: new arrays are filled with the default value of their element type :: `false` for bool, `null` for strings and objects.
- [ ] Whatever was in memory before :: That's C and C++; C# always clears new arrays.
- [ ] Reading it throws :: It's a valid index with a default value.
```

```check
What does `Array.Sort(numbers)` return?
- [ ] A new sorted array :: It returns nothing.
- [x] Nothing (`void`): it sorts the array you pass, in place :: Copy the array first if you need the original order too.
- [ ] The number of swaps it made :: It doesn't report that.
```

## Two-Dimensional Arrays

```csharp
using System;

class Program
{
    static void Main()
    {
        int[,] grid = new int[2, 3];
        grid[0, 0] = 1;
        grid[1, 2] = 9;

        Console.WriteLine(grid[0, 0]);
        Console.WriteLine(grid[1, 2]);
        Console.WriteLine(grid.GetLength(0));
        Console.WriteLine(grid.GetLength(1));
    }
}
```

```output
1
9
2
3
```

`int[,]` — a **rectangular** two-dimensional array: two dimensions, comma-separated inside the brackets, one single underlying block of memory. `new int[2, 3]` creates 2 rows of 3 columns each — 6 slots total, all starting at `0`.

`grid[0, 0]` / `grid[1, 2]` — indexed with both coordinates inside one pair of brackets, row then column.

`grid.GetLength(0)` — the size of dimension `0` (rows): `2`. `grid.GetLength(1)` — the size of dimension `1` (columns): `3`. `Length` alone would give the total element count (`6`); `GetLength` asks about one specific dimension.

## Challenge: sum_array

Write `static long SumArray(int[] numbers)`: the sum of every element; an empty array gives 0.

- The return type is `long`, and the total must be a `long` too: two `int.MaxValue` elements add up to 4,294,967,294, which an `int` can't hold.
- `null` isn't an empty array, it's a bug in the caller: throw `ArgumentNullException`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`if (numbers == null) throw new ArgumentNullException(nameof(numbers));`.
---
`long total = 0;` then `foreach (int n in numbers) total += n;`.
---
An `int` total would wrap around to a negative number without any error.
```

```challenge
static long SumArray(int[] numbers)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert SumArray(new int[] { 1, 2, 3, 4 }) == 10 && SumArray(new int[] { 5 }) == 5 && SumArray(new int[] { }) == 0
assert SumArray(new int[] { -3, 3 }) == 0 && SumArray(new int[] { 10, -20, 30 }) == 20
assert SumArray(new int[] { int.MaxValue, int.MaxValue }) == 4294967294L
assert SumArray(new int[] { int.MinValue, -1 }) == -2147483649L
assert Throws<ArgumentNullException>(() => SumArray(null))
```

```solution
static long SumArray(int[] numbers)
{
    if (numbers == null) throw new ArgumentNullException(nameof(numbers));
    long total = 0;
    foreach (int n in numbers) total += n;
    return total;
}
```

## Challenge: rotate_array

Write `static int[] RotateRight(int[] values, int k)`: a **new** array with every element moved `k` places to the right, wrapping around the end. `RotateRight({1, 2, 3, 4, 5}, 2)` is `{4, 5, 1, 2, 3}`.

- `k` can be larger than the length (rotating 5 elements by 7 is the same as by 2) and negative (rotate left).
- The original array must not change, and an empty array gives an empty array.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Normalise first: `int shift = ((k % n) + n) % n;`. In C#, `%` keeps the sign of the left side, so `-1 % 5` is `-1`; adding `n` fixes that.
---
Element `i` moves to `(i + shift) % n`: `result[(i + shift) % n] = values[i];`.
---
Create `new int[n]` for the result, so the input is never written to.
```

```challenge
static int[] RotateRight(int[] values, int k)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
int[] source = { 1, 2, 3, 4, 5 };
assert RotateRight(source, 2).SequenceEqual(new[] { 4, 5, 1, 2, 3 }) && source.SequenceEqual(new[] { 1, 2, 3, 4, 5 })
assert RotateRight(source, 7).SequenceEqual(new[] { 4, 5, 1, 2, 3 }) && RotateRight(source, 5).SequenceEqual(source)
assert RotateRight(source, -1).SequenceEqual(new[] { 2, 3, 4, 5, 1 }) && RotateRight(source, -6).SequenceEqual(new[] { 2, 3, 4, 5, 1 })
assert RotateRight(new int[0], 3).Length == 0 && RotateRight(new[] { 9 }, 4).SequenceEqual(new[] { 9 })
assert !ReferenceEquals(RotateRight(source, 0), source) && RotateRight(source, 0).SequenceEqual(source)
```

```solution
static int[] RotateRight(int[] values, int k)
{
    int n = values.Length;
    int[] result = new int[n];
    if (n == 0) return result;
    int shift = ((k % n) + n) % n;
    for (int i = 0; i < n; i++)
    {
        result[(i + shift) % n] = values[i];
    }
    return result;
}
```

## Challenge: grid_tools

Work with a rectangular 2D array, `int[,]`. Write:

- `static int[] RowSums(int[,] grid)`: one sum per row.
- `static int[,] Transpose(int[,] grid)`: a new grid where rows become columns: a 2×3 grid becomes 3×2, and `result[c, r] == grid[r, c]`.

`grid.GetLength(0)` is the number of rows and `grid.GetLength(1)` the number of columns. (`grid.Length` is the total number of cells, which is rarely what you want.)

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Two nested loops: rows outside, columns inside.
---
For the transpose, create `new int[cols, rows]`, swapping the dimensions.
---
Then `result[c, r] = grid[r, c];` inside both loops.
```

```challenge
static int[] RowSums(int[,] grid)
{
    // TODO
    throw new NotImplementedException();
}

static int[,] Transpose(int[,] grid)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
int[,] grid = { { 1, 2, 3 }, { 4, 5, 6 } };
assert RowSums(grid).SequenceEqual(new[] { 6, 15 }) && RowSums(new int[,] { { -1, 1 } }).SequenceEqual(new[] { 0 })
int[,] t = Transpose(grid);
assert t.GetLength(0) == 3 && t.GetLength(1) == 2
assert t[0, 0] == 1 && t[0, 1] == 4 && t[2, 0] == 3 && t[2, 1] == 6 && grid[0, 2] == 3
assert RowSums(Transpose(grid)).SequenceEqual(new[] { 5, 7, 9 }) && RowSums(new int[0, 0]).Length == 0
```

```solution
static int[] RowSums(int[,] grid)
{
    int rows = grid.GetLength(0);
    int cols = grid.GetLength(1);
    int[] sums = new int[rows];
    for (int r = 0; r < rows; r++)
    {
        for (int c = 0; c < cols; c++) sums[r] += grid[r, c];
    }
    return sums;
}

static int[,] Transpose(int[,] grid)
{
    int rows = grid.GetLength(0);
    int cols = grid.GetLength(1);
    int[,] result = new int[cols, rows];
    for (int r = 0; r < rows; r++)
    {
        for (int c = 0; c < cols; c++) result[c, r] = grid[r, c];
    }
    return result;
}
```
