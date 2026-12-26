---
series: java-fundamentals
level: 2
title: Arrays
lang: java
---

# Arrays

Every variable so far has held exactly one value. An **array** holds a fixed number of values of the same type, all accessible by a numeric position — the first real Java data structure in this course, and the foundation every other collection (Level 16's `ArrayList`, in particular) is ultimately built on top of.

## Declaring, Indexing, and Default Values

```java
public class Main {
    public static void main(String[] args) {
        int[] scores = new int[5];
        scores[0] = 90;
        scores[1] = 85;
        System.out.println(scores[0]);
        System.out.println(scores[1]);
        System.out.println(scores.length);
        System.out.println(scores[4]);

        int[] literal = {10, 20, 30};
        for (int i = 0; i < literal.length; i++) {
            System.out.println(literal[i]);
        }
    }
}
```

```text
90
85
5
0
10
20
30
```

`new int[5]` — allocates an array of exactly `5` `int` slots, all starting at `0` (`int`'s own default value — every unassigned slot in a numeric array starts this way, never `null`). `scores[0] = 90;` — assigns into position `0`; array indices always start counting at `0`, not `1`.

`scores[4]` — printed before ever being explicitly assigned, and prints `0` — direct proof of that default-value initialization.

`scores.length` — `.length` is a field, not a method (no parentheses, unlike `String`'s own `.length()` from Level... this course hasn't covered strings yet, but it's worth noting now: arrays and `String` spell "how many elements" two different ways, a real, common source of typos).

`int[] literal = {10, 20, 30};` — an **array literal**: creates and fills a `3`-element array in one expression, sized automatically to match the number of values given.

```check
`int[] a = new int[3]; String[] s = new String[3];` What do `a[0]` and `s[0]` hold?
- [x] `0` and `null`: every slot starts at its type's default value :: Numbers start at 0, booleans at `false`, objects (including strings) at `null`.
- [ ] Random leftover memory :: Java always initialises array slots.
- [ ] `0` and `""` :: An empty string is an object someone has to create; the default is `null`.
```

```check
`int[] a = {1, 2, 3}; int[] b = a; b[0] = 9;` What is `a[0]`?
- [ ] `1` :: Assigning an array doesn't copy it.
- [x] `9`: `a` and `b` name the same array; `b = a` copies the reference, not the elements :: Use `a.clone()` or `Arrays.copyOf` for a real copy.
- [ ] It doesn't compile :: It compiles.
```

## Index Out of Bounds

```java
public class Main {
    public static void main(String[] args) {
        int[] nums = {5, 3, 8, 1};
        try {
            System.out.println(nums[10]);
        } catch (ArrayIndexOutOfBoundsException e) {
            System.out.println("Caught: " + e.getMessage());
        }
    }
}
```

```text
Caught: Index 10 out of bounds for length 4
```

`nums[10]` — `nums` only has `4` valid indices (`0`-`3`); asking for index `10` throws a real, catchable `ArrayIndexOutOfBoundsException`, rather than silently returning garbage the way raw memory access in a language like C would. `try`/`catch` — this course's later Exceptions lesson (Level 10) covers the full mechanism; for now, the shape to recognize is: risky code inside `try`, the specific failure handled inside `catch`.

**CS lens:** This bounds check is not free — every single array access in Java pays a small, real runtime cost to verify the index is legal before reading memory. Languages without it (C, raw pointer arithmetic) are faster per-access but trade away this exact safety: an out-of-bounds C array access doesn't throw anything catchable — it reads or corrupts whatever memory happens to be at that address, a real, historical source of security vulnerabilities.

## Sorting and 2D Arrays

```java
import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        int[] nums = {5, 3, 8, 1};
        Arrays.sort(nums);
        System.out.println(Arrays.toString(nums));

        int[][] grid = new int[2][3];
        grid[0][0] = 1;
        grid[1][2] = 9;
        System.out.println(grid[0][0]);
        System.out.println(grid[1][2]);
        System.out.println(grid.length);
        System.out.println(grid[0].length);
    }
}
```

```text
[1, 3, 5, 8]
1
9
2
3
```

`import java.util.Arrays;` — `Arrays` is a utility class living outside `java.lang` (unlike `String` or `Math`), so it needs an explicit `import` before its name can be used unqualified.

`Arrays.sort(nums)` — sorts `nums` **in place**: `nums` itself is reordered; nothing is returned (`sort`'s return type is `void`).

`Arrays.toString(nums)` — arrays don't override `toString()` the useful way `ArrayList` (Level 16) does; printing `nums` directly would print something like `[I@1b6d3586` (a memory-address-flavored default). `Arrays.toString` is the real, standard way to get a readable `[1, 3, 5, 8]` instead.

`new int[2][3]` — a 2D array: `2` rows, each holding `3` `int`s. `grid[0][0]` — row `0`, column `0`. `grid.length` — the number of rows (`2`); `grid[0].length` — the number of columns in row `0` (`3`) — a genuinely separate `.length`, since in Java a 2D array is really an array of arrays, and each inner array carries its own length.

## Challenge: sum_array

Write two methods over an `int[]`:

- `static long sumArray(int[] arr)`: the sum of every element; 0 for an empty array. Return a `long` and add in one: two `Integer.MAX_VALUE`s already overflow an `int`. A null array throws `NullPointerException` with a clear message; `Objects.requireNonNull(arr, "arr")` does exactly that.
- `static double average(int[] arr)`: the exact average. An empty array has no average and throws `IllegalArgumentException`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`long total = 0; for (int value : arr) total += value;`. The enhanced `for` visits every element without an index.
---
`Objects.requireNonNull(arr, "arr")` throws if `arr` is null and otherwise does nothing; put it first.
---
`average` can reuse `sumArray`: `(double) sumArray(arr) / arr.length`, after checking the length.
```

```challenge
static long sumArray(int[] arr) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static double average(int[] arr) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
assert sumArray(new int[]{1, 2, 3}) == 6 && sumArray(new int[]{}) == 0 && sumArray(new int[]{-5, 5}) == 0
assert sumArray(new int[]{Integer.MAX_VALUE, Integer.MAX_VALUE}) == 4294967294L
assert Check.throwsA(NullPointerException.class, () -> sumArray(null))
assert average(new int[]{1, 2}) == 1.5 && average(new int[]{7}) == 7.0 && average(new int[]{-3, -4}) == -3.5
assert Check.throwsA(IllegalArgumentException.class, () -> average(new int[]{}))
```

```solution
static long sumArray(int[] arr) {
    Objects.requireNonNull(arr, "arr");
    long total = 0;
    for (int value : arr) total += value;
    return total;
}

static double average(int[] arr) {
    if (arr.length == 0) throw new IllegalArgumentException("no values");
    return (double) sumArray(arr) / arr.length;
}
```

## Challenge: rotate_right

Write `static int[] rotateRight(int[] values, int k)` that returns a **new** array with every element moved `k` places to the right, wrapping round the end: `{1, 2, 3, 4, 5}` rotated by 2 is `{4, 5, 1, 2, 3}`.

- The original array is not changed.
- `k` can be bigger than the length (rotating 5 elements by 7 is the same as by 2) or negative (by -1 means one place left).
- An empty array gives an empty array.

Compare arrays in the tests' way, with `Arrays.equals(a, b)`: `a == b` asks whether they're the same array object.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Element `i` moves to position `(i + k) % n`.
---
Java's `%` keeps the sign of the left side: `-1 % 5` is `-1`, not 4. Normalise once: `int shift = ((k % n) + n) % n;`.
---
Check for an empty array before dividing by its length.
```

```challenge
static int[] rotateRight(int[] values, int k) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Run { static boolean untouched() { int[] src = {1, 2, 3}; int[] out = rotateRight(src, 1); return Arrays.equals(src, new int[]{1, 2, 3}) && out != src; } }
assert Arrays.equals(rotateRight(new int[]{1, 2, 3, 4, 5}, 2), new int[]{4, 5, 1, 2, 3}) && Arrays.equals(rotateRight(new int[]{1, 2, 3}, 0), new int[]{1, 2, 3})
assert Arrays.equals(rotateRight(new int[]{1, 2, 3, 4, 5}, 7), new int[]{4, 5, 1, 2, 3}) && Arrays.equals(rotateRight(new int[]{1, 2, 3}, 3), new int[]{1, 2, 3})
assert Arrays.equals(rotateRight(new int[]{1, 2, 3, 4, 5}, -1), new int[]{2, 3, 4, 5, 1}) && Arrays.equals(rotateRight(new int[]{1, 2, 3}, -7), new int[]{2, 3, 1})
assert rotateRight(new int[]{}, 3).length == 0 && Run.untouched()
```

```solution
static int[] rotateRight(int[] values, int k) {
    int n = values.length;
    int[] result = new int[n];
    if (n == 0) return result;
    int shift = ((k % n) + n) % n;
    for (int i = 0; i < n; i++) {
        result[(i + shift) % n] = values[i];
    }
    return result;
}
```

## Challenge: grid_tools

A 2D array in Java is an array of rows, and each row is its own array, so rows can even have different lengths. Write:

- `static int[][] transpose(int[][] grid)`: rows become columns: `{{1, 2, 3}, {4, 5, 6}}` becomes `{{1, 4}, {2, 5}, {3, 6}}`. An empty grid gives an empty grid. Rows of different lengths ("jagged") can't be transposed: throw `IllegalArgumentException`.
- `static boolean sameContents(int[][] a, int[][] b)`: whether two grids hold the same numbers in the same places.

`Arrays.equals(a, b)` on 2D arrays compares the **rows as objects**, so two grids with equal numbers but separately created rows are "not equal". `Arrays.deepEquals` compares inside them.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
The result has the dimensions swapped: `int[][] result = new int[cols][rows];` then `result[c][r] = grid[r][c];`.
---
Before transposing, check every row: `for (int[] row : grid) if (row.length != cols) throw new IllegalArgumentException(...);`.
---
`sameContents` is one call: `Arrays.deepEquals(a, b)`.
```

```challenge
static int[][] transpose(int[][] grid) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static boolean sameContents(int[][] a, int[][] b) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
assert Arrays.deepEquals(transpose(new int[][]{{1, 2, 3}, {4, 5, 6}}), new int[][]{{1, 4}, {2, 5}, {3, 6}})
assert Arrays.deepEquals(transpose(new int[][]{{7}}), new int[][]{{7}}) && transpose(new int[0][0]).length == 0 && Arrays.deepEquals(transpose(transpose(new int[][]{{1, 2}, {3, 4}})), new int[][]{{1, 2}, {3, 4}})
assert Check.throwsA(IllegalArgumentException.class, () -> transpose(new int[][]{{1, 2}, {3}}))
assert sameContents(new int[][]{{1, 2}, {3}}, new int[][]{{1, 2}, {3}}) && !sameContents(new int[][]{{1, 2}}, new int[][]{{2, 1}}) && !sameContents(new int[][]{{1}}, new int[][]{{1}, {}})
```

```solution
static int[][] transpose(int[][] grid) {
    int rows = grid.length;
    if (rows == 0) return new int[0][0];
    int cols = grid[0].length;
    for (int[] row : grid) {
        if (row.length != cols) throw new IllegalArgumentException("rows have different lengths");
    }
    int[][] result = new int[cols][rows];
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
            result[c][r] = grid[r][c];
        }
    }
    return result;
}

static boolean sameContents(int[][] a, int[][] b) {
    return Arrays.deepEquals(a, b);
}
```
