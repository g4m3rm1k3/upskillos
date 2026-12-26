---
series: go-fundamentals
level: 0
title: What Go Is and Why It Exists
lang: go
---

# What Go Is and Why It Exists

Go was designed at Google in 2007 by Robert Griesemer, Rob Pike and Ken Thompson, and released in 2009. They were tired of waiting for huge C++ programs to compile, and of codebases so full of features that every team wrote a different dialect. Their goals: compile in seconds, be small enough to hold in your head, make concurrent programs easy to write, and make code written by thousands of people look the same. Go has one loop keyword, no classes, no inheritance and no exceptions, and a standard formatter, `gofmt`, that settles every argument about layout.

This level teaches the syntax you need to read every later example (variables, functions, loops, slices and maps), then structs, methods and Go's most distinctive idea: interfaces that a type satisfies without ever saying so. Every example is a real program; press **▶ Run** on any of them.

## A First Program

```go
package main

import "fmt"

func main() {
    name := "Gopher"
    var count int
    count = 3
    for i := 0; i < count; i++ {
        fmt.Println("hello", name, i)
    }
    fmt.Printf("%s has %d letters\n", name, len(name))
}
```

```output
hello Gopher 0
hello Gopher 1
hello Gopher 2
Gopher has 6 letters
```

**Walkthrough:**

- Every Go file starts with `package`. A program's entry point is `func main()` in `package main`.
- `import "fmt"` brings in the formatting package. Names from it are written `fmt.Println`: the package name is always part of the call, so a reader knows where every function comes from.
- `name := "Gopher"` declares a variable and infers its type (`string`). `var count int` declares one with an explicit type; it starts at `0`.
- `for` is Go's only loop. This is the C-style form: start; condition; step. There are no brackets around the condition, but the braces are required.
- `fmt.Println` prints its arguments separated by spaces. `fmt.Printf` fills in a template: `%s` for a string, `%d` for an integer, `%v` for any value, and `\n` ends the line.

```check
You declare `x := 5` inside `main` and never use it. What happens?
- [ ] A warning, and the program runs :: Go has no warnings for this.
- [x] It doesn't compile: `declared and not used` :: Go treats unused variables, and unused imports, as errors. Leftover variables are often a sign of a bug, and the rule keeps code free of dead names.
- [ ] `x` is removed by the compiler and nothing is said :: The compiler refuses the program and names the line.
```

## Zero Values and Multiple Results

```go
package main

import "fmt"

func divmod(a, b int) (int, int) {
    return a / b, a % b
}

func main() {
    var i int
    var f float64
    var s string
    var ok bool
    fmt.Printf("%d %v %q %v\n", i, f, s, ok)

    q, r := divmod(17, 5)
    fmt.Println(q, r)
    _, rest := divmod(9, 4)
    fmt.Println(rest)

    fmt.Println(7/2, 7.0/2)
}
```

```output
0 0 "" false
3 2
1
3 3.5
```

**Walkthrough:**

- Every type has a **zero value**, and a variable declared without a value holds it: `0`, `0.0`, `""`, `false`. There is no "uninitialized" memory in Go.
- `divmod(a, b int)` shares one type between two parameters. `(int, int)` declares two results, returned together and received together: `q, r := divmod(17, 5)`. Multiple results are how Go returns a value **and** an error, which Level 2 builds on.
- `_` is the blank identifier: it receives a value you don't need, so it isn't an unused variable.
- `%q` prints a string with quotes, which makes an empty string visible.
- Integer division rounds toward zero: `7/2` is `3`. Write `7.0` to get a floating-point result. Go never converts between number types silently: adding an `int` to a `float64` doesn't compile until you write `float64(n)`.

## if, switch and the Other for Loops

```go
package main

import (
    "fmt"
    "strconv"
)

func classify(n int) string {
    switch {
    case n < 0:
        return "negative"
    case n == 0:
        return "zero"
    case n%2 == 0:
        return "even"
    default:
        return "odd"
    }
}

func main() {
    for _, n := range []int{-4, 0, 7, 10} {
        fmt.Println(n, classify(n))
    }

    total := 0
    for total < 10 { // a for with only a condition is Go's while loop
        total += 3
    }
    fmt.Println(total)

    if v, err := strconv.Atoi("42"); err == nil {
        fmt.Println(v + 1)
    }
}
```

```output
-4 negative
0 zero
7 odd
10 even
12
43
```

**Walkthrough:**

- A `switch` with no value tests each `case` condition in order and runs the first true one. Cases don't fall through to the next, so there's no `break` to forget.
- `for _, n := range list` visits each element; `range` gives the position and the value, and `_` drops the position.
- `for total < 10 { ... }` repeats while the condition holds. `for { ... }` with nothing repeats forever, until a `break` or `return`.
- `if v, err := strconv.Atoi("42"); err == nil { ... }` runs a short statement before the condition. `v` and `err` exist only inside the `if`. `strconv.Atoi` turns text into an `int` and also returns an error value, which is `nil` when nothing went wrong.
- Several imports go in one bracketed `import ( ... )` block.

## Slices and Maps

```go
package main

import "fmt"

func main() {
    nums := []int{3, 1, 4}
    nums = append(nums, 1, 5)
    fmt.Println(nums, len(nums), nums[1:3])

    ages := map[string]int{"ann": 31}
    ages["bo"] = 25
    age, found := ages["cy"]
    fmt.Println(ages["ann"], age, found, len(ages))
    fmt.Println(ages)

    delete(ages, "ann")
    for name, a := range ages {
        fmt.Println(name, a)
    }
}
```

```output
[3 1 4 1 5] 5 [1 4]
31 0 false 2
map[ann:31 bo:25]
bo 25
```

**Walkthrough:**

- `[]int{3, 1, 4}` is a **slice**: a growable list. `append` returns the slice with values added, and you must keep the result (`nums = append(nums, ...)`), for reasons Level 5 explains. `nums[1:3]` is the part from position 1 up to, not including, 3.
- `map[string]int` maps string keys to integer values. Looking up a missing key gives the zero value; the two-result form `age, found := ages["cy"]` tells you whether the key was there.
- `fmt.Println` prints a map with its keys sorted. But a `for ... range` over a map visits keys in an order that Go deliberately varies from run to run, so never rely on it.

## Structs and Methods

```go
package main

import "fmt"

type Rect struct {
    W, H float64
}

func (r Rect) Area() float64 { // value receiver: works on a copy
    return r.W * r.H
}

func (r *Rect) Scale(k float64) { // pointer receiver: changes the original
    r.W *= k
    r.H *= k
}

func main() {
    r := Rect{W: 2, H: 3}
    fmt.Println(r.Area())
    r.Scale(2)
    fmt.Println(r, r.Area())
    fmt.Printf("%+v\n", r)
}
```

```output
6
{4 6} 24
{W:4 H:6}
```

**Walkthrough:**

- `type Rect struct { W, H float64 }` declares a struct type with two fields. `Rect{W: 2, H: 3}` builds one, naming the fields.
- A **method** is a function with a **receiver** written before its name: `func (r Rect) Area()`. A value receiver gets a copy of the struct, so it can't change the caller's value. A pointer receiver, `(r *Rect)`, gets the address, so `Scale` changes `r` itself. Go takes the address for you when you call `r.Scale(2)`.
- Rule of thumb: if any method needs a pointer receiver, give all of the type's methods pointer receivers, so the type behaves consistently.
- `%+v` prints a struct with its field names.

## Interfaces Are Satisfied Implicitly

```go
package main

import (
    "fmt"
    "math"
)

type Shape interface {
    Area() float64
    Perimeter() float64
}

type Rect struct{ W, H float64 }
type Circle struct{ R float64 }

func (r Rect) Area() float64      { return r.W * r.H }
func (r Rect) Perimeter() float64 { return 2 * (r.W + r.H) }

func (c Circle) Area() float64      { return math.Pi * c.R * c.R }
func (c Circle) Perimeter() float64 { return 2 * math.Pi * c.R }

func describe(s Shape) string {
    return fmt.Sprintf("area %.2f, perimeter %.2f", s.Area(), s.Perimeter())
}

func main() {
    shapes := []Shape{Rect{3, 4}, Circle{1}}
    for _, s := range shapes {
        fmt.Println(describe(s))
    }
}
```

```output
area 12.00, perimeter 14.00
area 3.14, perimeter 6.28
```

**Walkthrough:**

- `type Shape interface { ... }` lists methods. Any type that has those methods **is** a `Shape`. `Rect` never says `implements Shape`; it just has `Area` and `Perimeter`.
- This is the opposite of Java or C#, where a class must name every interface it implements. In Go the user of a type defines the interface it needs, after the fact, even for types from other packages. Interfaces stay small, often one or two methods.
- `[]Shape{...}` holds values of different types behind one interface. `fmt.Sprintf` is `Printf` that returns the text instead of printing it, and `%.2f` prints two decimals.

```check
`Rect`'s `Area` method has a pointer receiver, `func (r *Rect) Area() float64`. Which of these compiles?
- [ ] `var s Shape = Rect{1, 2}` :: The method set of the value type `Rect` doesn't include pointer-receiver methods, so the compiler says `Rect does not implement Shape (method Area has pointer receiver)`.
- [x] `var s Shape = &Rect{1, 2}` :: A `*Rect` has both value- and pointer-receiver methods, so it satisfies the interface.
- [ ] Neither: interfaces can't hold structs :: Interfaces can hold any type whose methods match.
```

## What Go Leaves Out, on Purpose

- **No classes or inheritance.** Structs plus methods, and **embedding** (Level 6) to reuse code.
- **No exceptions.** Errors are ordinary values returned from functions (Level 2).
- **One loop keyword, no `?:` operator, no default arguments, no overloading.** Fewer ways to write the same thing.
- **Generics arrived late** (Go 1.18, in 2022), after years of deliberate caution (Level 7).

**SE lens:** Go optimizes for **reading** code, by many people, years later. Fewer features means fewer styles; `gofmt` means one layout; explicit package prefixes and explicit error handling mean little hidden behaviour. The cost is more typing. Go's designers judged that trade worth it for large teams.

## Challenge: interface_system

Implement the `Shape` interface for `Rect`, `Circle` and `Triangle`, then write two functions over a slice of shapes:

- `Rect`: area W × H, perimeter 2 × (W + H). `Circle`: area π × R², perimeter 2 × π × R (`math.Pi`).
- `Triangle` has three sides A, B, C. Perimeter A + B + C; area by Heron's formula: s = (A + B + C) / 2, area = √(s(s − A)(s − B)(s − C)) (`math.Sqrt`).
- `TotalArea(shapes)` returns the sum of the areas (0 for none).
- `LargestIndex(shapes)` returns the position of the shape with the largest area, the first one on ties, or `-1` for an empty slice.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Each method is one line, like `func (r Rect) Area() float64 { return r.W * r.H }`. You'll need `import "math"` at the top.
---
Triangle area: `s := (t.A + t.B + t.C) / 2` then `return math.Sqrt(s * (s - t.A) * (s - t.B) * (s - t.C))`.
---
`LargestIndex`: start with `best := -1`, and in `for i, s := range shapes` set `best = i` when `best == -1 || s.Area() > shapes[best].Area()`.
```

```challenge
type Shape interface {
    Area() float64
    Perimeter() float64
}

type Rect struct{ W, H float64 }
type Circle struct{ R float64 }
type Triangle struct{ A, B, C float64 }

func (r Rect) Area() float64 { panic("TODO") }
func (r Rect) Perimeter() float64 { panic("TODO") }
func (c Circle) Area() float64 { panic("TODO") }
func (c Circle) Perimeter() float64 { panic("TODO") }
func (t Triangle) Area() float64 { panic("TODO") }
func (t Triangle) Perimeter() float64 { panic("TODO") }

func TotalArea(shapes []Shape) float64 {
    panic("TODO")
}

func LargestIndex(shapes []Shape) int {
    panic("TODO")
}
```

```test
near := func(a, b float64) bool { return math.Abs(a-b) < 1e-9 }
assert near(Rect{3, 4}.Area(), 12) && near(Rect{3, 4}.Perimeter(), 14) && near(Circle{2}.Area(), 4*math.Pi) && near(Circle{0.5}.Perimeter(), math.Pi)
assert near(Triangle{3, 4, 5}.Area(), 6) && near(Triangle{3, 4, 5}.Perimeter(), 12) && near(Triangle{2, 2, 2}.Area(), math.Sqrt(3))
assert near(TotalArea([]Shape{Rect{2, 5}, Triangle{3, 4, 5}}), 16) && near(TotalArea(nil), 0)
assert LargestIndex([]Shape{Rect{1, 1}, Circle{1}, Rect{4, 1}}) == 2 && LargestIndex([]Shape{}) == -1 && LargestIndex([]Shape{Circle{10}}) == 0
assert LargestIndex([]Shape{Rect{2, 2}, Rect{1, 4}, Triangle{3, 4, 5}}) == 2 && LargestIndex([]Shape{Rect{2, 3}, Rect{3, 2}}) == 0 && LargestIndex([]Shape{Rect{10, 0.1}, Circle{1}}) == 1
```

```solution
import "math"

type Shape interface {
    Area() float64
    Perimeter() float64
}

type Rect struct{ W, H float64 }
type Circle struct{ R float64 }
type Triangle struct{ A, B, C float64 }

func (r Rect) Area() float64      { return r.W * r.H }
func (r Rect) Perimeter() float64 { return 2 * (r.W + r.H) }

func (c Circle) Area() float64      { return math.Pi * c.R * c.R }
func (c Circle) Perimeter() float64 { return 2 * math.Pi * c.R }

func (t Triangle) Area() float64 {
    s := (t.A + t.B + t.C) / 2
    return math.Sqrt(s * (s - t.A) * (s - t.B) * (s - t.C))
}
func (t Triangle) Perimeter() float64 { return t.A + t.B + t.C }

func TotalArea(shapes []Shape) float64 {
    total := 0.0
    for _, s := range shapes {
        total += s.Area()
    }
    return total
}

func LargestIndex(shapes []Shape) int {
    best := -1
    for i, s := range shapes {
        if best == -1 || s.Area() > shapes[best].Area() {
            best = i
        }
    }
    return best
}
```

## Challenge: word_stats

Write `func WordStats(text string) (int, string)` that returns two results: how many words `text` has, and its longest word (the first one on ties, `""` when there are no words).

Words are separated by any whitespace. `strings.Fields(text)` returns them as a `[]string`, already without spaces. Length is `len(word)`; the tests use ASCII.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Add `import "strings"` at the top, then `words := strings.Fields(text)`.
---
`longest := ""` and loop: `for _, w := range words { if len(w) > len(longest) { longest = w } }`. Strictly greater keeps the first of equal-length words.
---
`return len(words), longest`.
```

```challenge
func WordStats(text string) (int, string) {
    panic("TODO")
}
```

```test
n, w := WordStats("the quick brown fox")
assert n == 4 && w == "quick"
assert func() bool { n, w := WordStats("  spaced   out\ttext\n"); return n == 3 && w == "spaced" }()
assert func() bool { n, w := WordStats(""); return n == 0 && w == "" }() && func() bool { n, w := WordStats("   "); return n == 0 && w == "" }()
assert func() bool { n, w := WordStats("ab cd ef"); return n == 3 && w == "ab" }() && func() bool { n, w := WordStats("solo"); return n == 1 && w == "solo" }()
assert func() bool { n, w := WordStats("a bb ccc dd e"); return n == 5 && w == "ccc" }()
```

```solution
import "strings"

func WordStats(text string) (int, string) {
    words := strings.Fields(text)
    longest := ""
    for _, w := range words {
        if len(w) > len(longest) {
            longest = w
        }
    }
    return len(words), longest
}
```

## Challenge: run_length

Write `func RunLength(s string) string` that compresses runs of the same character: each run becomes the character followed by how many times it repeats.

- `RunLength("aaabcc")` is `"a3b1c2"`.
- An empty string gives `""`.
- Characters are compared as **runes** (Unicode characters), not bytes: `RunLength("ééx")` is `"é2x1"`.

`for _, r := range s` visits a string rune by rune; `r` is a `rune`, and `string(r)` turns it back into text. `strconv.Itoa(n)` turns an `int` into text. `strings.Builder` builds a string piece by piece: `var b strings.Builder`, `b.WriteString(...)`, `b.String()`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep the current rune and its count: `var cur rune` and `count := 0`. Imports: `"strconv"` and `"strings"`.
---
In the loop, if `count > 0 && r == cur` add one; otherwise write out the previous run (if `count > 0`), then start a new one: `cur, count = r, 1`.
---
After the loop the last run is still unwritten: `if count > 0 { b.WriteString(string(cur) + strconv.Itoa(count)) }`.
```

```challenge
func RunLength(s string) string {
    panic("TODO")
}
```

```test
assert RunLength("aaabcc") == "a3b1c2"
assert RunLength("") == "" && RunLength("x") == "x1"
assert RunLength("abc") == "a1b1c1" && RunLength("zzzzzzzzzzzz") == "z12"
assert RunLength("ééx") == "é2x1" && RunLength("aabbaa") == "a2b2a2"
assert RunLength("  !!") == " 2!2" && RunLength("aAa") == "a1A1a1"
```

```solution
import (
    "strconv"
    "strings"
)

func RunLength(s string) string {
    var b strings.Builder
    var cur rune
    count := 0
    for _, r := range s {
        if count > 0 && r == cur {
            count++
            continue
        }
        if count > 0 {
            b.WriteString(string(cur) + strconv.Itoa(count))
        }
        cur, count = r, 1
    }
    if count > 0 {
        b.WriteString(string(cur) + strconv.Itoa(count))
    }
    return b.String()
}
```
