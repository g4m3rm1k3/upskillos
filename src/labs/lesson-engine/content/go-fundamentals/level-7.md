---
series: go-fundamentals
level: 7
title: Generics
lang: go
---

# Generics

For its first ten years, Go had no way to write one function that works on a `[]int` and on a `[]string` while keeping the types checked. You copied the code, or you took `interface{}` and gave up the checks. Go 1.18 added **type parameters**. This level covers generic functions, **constraints** (which say what a type parameter is allowed to be), generic types, and when an ordinary interface is still the better tool.

## Generic Functions

```go
package main

import (
    "fmt"
    "strings"
)

func Map[T, U any](xs []T, f func(T) U) []U {
    out := make([]U, 0, len(xs))
    for _, x := range xs {
        out = append(out, f(x))
    }
    return out
}

func Index[T comparable](xs []T, want T) int {
    for i, x := range xs {
        if x == want {
            return i
        }
    }
    return -1
}

func main() {
    words := []string{"go", "rust", "zig"}
    lens := Map(words, func(s string) int { return len(s) })
    fmt.Println(lens)
    fmt.Println(Map(lens, func(n int) string { return strings.Repeat("*", n) }))
    fmt.Println(Index(words, "zig"), Index([]float64{1.5, 2}, 3))
    fmt.Println(Map[int, bool](lens, func(n int) bool { return n > 2 }))
}
```

```output
[2 4 3]
[** **** ***]
2 -1
[false true true]
```

**Walkthrough:**

- `[T, U any]` declares two **type parameters** before the normal parameters. Inside the function, `T` and `U` stand for real types chosen by each call.
- Go usually **infers** them from the arguments: `Map(words, ...)` sees a `[]string` and a `func(string) int`, so `T` is `string` and `U` is `int`. You can also name them, as in `Map[int, bool](...)`.
- Each call is fully type-checked. `lens` is a `[]int`, not a `[]interface{}`, so no type assertions are needed afterwards.
- The word after the type parameter is its **constraint**. `any` allows every type, but then you can't do much with a `T`: no `+`, no `<`, not even `==`. `Index` needs `==`, so it asks for `comparable`. Slices, maps and functions are not comparable, so `Index` can't be used with a slice of slices.

## Constraints: What a Type Parameter Can Do

A constraint is an interface. Besides methods, it can list the types it allows. Each operator in the function body must work for every type in that list.

```go
package main

import "fmt"

type Number interface {
    ~int | ~int64 | ~float64
}

type Ordered interface {
    ~int | ~int64 | ~float64 | ~string
}

func Sum[T Number](xs []T) T {
    var total T // the zero value of whatever T is
    for _, x := range xs {
        total += x
    }
    return total
}

func Max[T Ordered](a, b T) T {
    if a > b {
        return a
    }
    return b
}

type Celsius float64

func main() {
    fmt.Println(Sum([]int{1, 2, 3}))
    fmt.Println(Sum([]float64{0.5, 0.25}))
    fmt.Println(Sum([]Celsius{20, 1.5}))
    fmt.Printf("%T\n", Sum([]Celsius{1}))
    fmt.Println(Max("pear", "apple"), Max(3, 9))
}
```

```output
6
0.75
21.5
main.Celsius
pear 9
```

**Walkthrough:**

- `~int | ~int64 | ~float64` is a **type set**: `T` must be one of those types. `+=` works on all of them, so `Sum` compiles. `Max` needs `>`, and `Ordered` adds `string`, where `>` compares alphabetically.
- The `~` means "this type, or any named type built on it". `Celsius` is a named type whose underlying type is `float64`, so `~float64` admits it, and `Sum` returns a `Celsius`, not a plain `float64`.
- `var total T` is the zero value of whatever `T` turns out to be: `0` for numbers, `""` for strings, `nil` for pointers.
- The standard library has these ready-made in Go 1.21 and later (`cmp.Ordered`, and the `slices` and `maps` packages). This level writes them out so you can see what they are.

```check
`Number` is written as `int | int64 | float64`, without the `~`. What happens to `Sum([]Celsius{20, 1.5})`?
- [ ] It works, and returns a float64 :: Without `~`, the type set holds exactly those three types, and `Celsius` is a different type.
- [x] It doesn't compile: `Celsius` is not in the type set :: `~float64` means "any type whose underlying type is float64"; plain `float64` means only `float64` itself.
- [ ] It compiles but panics when it runs :: Constraints are checked by the compiler. A generic call never fails at run time because of a type argument.
```

## Generic Types

```go
package main

import "fmt"

type Stack[T any] struct {
    items []T
}

func (s *Stack[T]) Push(v T) { s.items = append(s.items, v) }

func (s *Stack[T]) Pop() (T, bool) {
    var zero T
    if len(s.items) == 0 {
        return zero, false
    }
    v := s.items[len(s.items)-1]
    s.items = s.items[:len(s.items)-1]
    return v, true
}

type Pair[K comparable, V any] struct {
    Key K
    Val V
}

func main() {
    var s Stack[string]
    s.Push("a")
    s.Push("b")
    v, ok := s.Pop()
    fmt.Println(v, ok)
    s.Pop()
    v, ok = s.Pop()
    fmt.Printf("%q %v\n", v, ok)

    nums := &Stack[int]{}
    nums.Push(7)
    n, _ := nums.Pop()
    fmt.Println(n + 1)

    p := Pair[string, int]{"age", 30}
    fmt.Println(p)
}
```

```output
b true
"" false
8
{age 30}
```

**Walkthrough:**

- A type can have type parameters too. `Stack[string]` and `Stack[int]` are two separate types, each fully checked, so pushing an `int` onto a `Stack[string]` is a compile error.
- Methods repeat the parameter list in the receiver, `(s *Stack[T])`, but don't redeclare its constraint.
- Popping an empty stack has nothing to return, so `Pop` returns `zero`, the zero value of `T`, together with `false`. This `(value, ok)` pair is the usual Go shape for "maybe nothing", the same as map lookups.
- One limit: a **method can't have type parameters of its own**. If you need `Map` from a `Stack[T]` to a `Stack[U]`, write it as a function, `func MapStack[T, U any](s *Stack[T], f func(T) U) *Stack[U]`.

## Generics or Interfaces?

Both let one piece of code work with many types. They suit different jobs:

- Use **an interface** when the code needs some *behaviour* from the values, such as `Write`, `String` or `Area`. Each value brings its own method, and one slice can mix types: `[]Shape` can hold a circle and a square.
- Use **a type parameter** when the code only stores, moves or compares values and doesn't care what they are: containers, `Map`, `Filter`, `Max`, a cache. Every element of a `Stack[T]` has the same type, and you get that type back without an assertion.
- Don't add type parameters "in case". Write the plain version first. If you then find yourself copying it for a second type, make it generic.

```check
You need `func TotalArea(shapes ...) float64` over a mix of circles and rectangles in one list. Which signature fits?
- [x] `func TotalArea(shapes []Shape) float64`, with `type Shape interface{ Area() float64 }` :: The values differ in type and each brings its own `Area`. An interface does exactly that, and `[]Shape` can hold both kinds at once.
- [ ] `func TotalArea[T any](shapes []T) float64` :: With `any`, the function can't call `Area` on a `T`. And all elements of a `[]T` share one type, so circles and rectangles can't be mixed.
- [ ] `func TotalArea[T Shape](shapes []T) float64` :: It compiles, but every element of `shapes` must be the same concrete type, so you still can't mix circles and rectangles in one call.
```

## Challenge: generic_utils

Write four generic helpers:

- `Filter[T any](xs []T, keep func(T) bool) []T`: the elements for which `keep` is true, in order;
- `Reduce[T, A any](xs []T, start A, f func(A, T) A) A`: start from `start` and fold each element in with `f`, left to right;
- `Uniq[T comparable](xs []T) []T`: each value once, in order of first appearance, without changing `xs`;
- `GroupBy[T any, K comparable](xs []T, key func(T) K) map[K][]T`: elements grouped by `key`, each group in its original order.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`Filter`: `var out []T; for _, x := range xs { if keep(x) { out = append(out, x) } }; return out`. `Reduce` is the same loop with `acc := start` and `acc = f(acc, x)`.
---
`Uniq` keeps a `seen := map[T]bool{}`; that's why `T` has to be `comparable` (map keys must support `==`). Build a new slice: don't write into `xs`.
---
`GroupBy`: `out := map[K][]T{}`, then `k := key(x); out[k] = append(out[k], x)`. Appending to a missing key works, because a missing key gives a nil slice.
```

```challenge
func Filter[T any](xs []T, keep func(T) bool) []T {
    panic("TODO")
}

func Reduce[T, A any](xs []T, start A, f func(A, T) A) A {
    panic("TODO")
}

func Uniq[T comparable](xs []T) []T {
    panic("TODO")
}

func GroupBy[T any, K comparable](xs []T, key func(T) K) map[K][]T {
    panic("TODO")
}
```

```test
assert fmt.Sprint(Filter([]int{5, 2, 8, 1, 9}, func(n int) bool { return n > 4 })) == "[5 8 9]" && len(Filter([]string{"a"}, func(s string) bool { return false })) == 0
assert Reduce([]int{1, 2, 3, 4}, 0, func(a, n int) int { return a + n }) == 10 && Reduce([]string{"a", "b", "c"}, ">", func(a string, s string) string { return a + s }) == ">abc" && Reduce([]int{3, 4}, 1, func(a, n int) int { return a*10 + n }) == 134
assert Reduce([]string{"go", "rust"}, 0, func(a int, s string) int { return a + len(s) }) == 6 && Reduce([]int(nil), "empty", func(a string, n int) string { return "x" }) == "empty"
assert func() bool { in := []int{3, 1, 3, 2, 1}; out := Uniq(in); return fmt.Sprint(out) == "[3 1 2]" && fmt.Sprint(in) == "[3 1 3 2 1]" && fmt.Sprint(Uniq([]string{"b", "a", "b"})) == "[b a]" }()
assert fmt.Sprint(GroupBy([]string{"apple", "bob", "avocado", "cat", "banana"}, func(s string) byte { return s[0] })) == "map[97:[apple avocado] 98:[bob banana] 99:[cat]]" && len(GroupBy([]int{}, func(n int) int { return n })) == 0
assert fmt.Sprint(GroupBy([]int{1, 2, 3, 4, 5, 6}, func(n int) bool { return n%2 == 0 })) == "map[false:[1 3 5] true:[2 4 6]]"
```

```solution
func Filter[T any](xs []T, keep func(T) bool) []T {
    var out []T
    for _, x := range xs {
        if keep(x) {
            out = append(out, x)
        }
    }
    return out
}

func Reduce[T, A any](xs []T, start A, f func(A, T) A) A {
    acc := start
    for _, x := range xs {
        acc = f(acc, x)
    }
    return acc
}

func Uniq[T comparable](xs []T) []T {
    seen := map[T]bool{}
    var out []T
    for _, x := range xs {
        if !seen[x] {
            seen[x] = true
            out = append(out, x)
        }
    }
    return out
}

func GroupBy[T any, K comparable](xs []T, key func(T) K) map[K][]T {
    out := map[K][]T{}
    for _, x := range xs {
        k := key(x)
        out[k] = append(out[k], x)
    }
    return out
}
```

## Challenge: lru_cache

Write a generic **least-recently-used cache**: it holds at most `capacity` entries, and when a new key would go over that, it drops the entry used longest ago.

- `NewCache[K comparable, V any](capacity int) *Cache[K, V]`; a capacity below 1 counts as 1;
- `Put(key, value)` adds or updates an entry and makes it the most recently used. If that leaves too many entries, remove the least recently used one;
- `Get(key) (V, bool)` returns the value and `true`, and makes the entry the most recently used. A missing key returns the zero value and `false`, and changes nothing;
- `Len()` is the number of entries; `Keys()` lists them from most to least recently used.

```hint
Keep two things: `values map[K]V` for lookup, and `order []K` with the most recent key first. Add the fields to the struct and set them up in `NewCache`.
---
A helper `func (c *Cache[K, V]) touch(key K)` removes `key` from `order` if it's there, then puts it at the front: `c.order = append([]K{key}, c.order...)`.
---
In `Put`, after `touch`, `if len(c.order) > c.capacity { oldest := c.order[len(c.order)-1]; c.order = c.order[:len(c.order)-1]; delete(c.values, oldest) }`. Return a copy from `Keys` so callers can't change your order.
```

```challenge
type Cache[K comparable, V any] struct {
    // your fields
}

func NewCache[K comparable, V any](capacity int) *Cache[K, V] {
    panic("TODO")
}

func (c *Cache[K, V]) Put(key K, value V) {
    panic("TODO")
}

func (c *Cache[K, V]) Get(key K) (V, bool) {
    panic("TODO")
}

func (c *Cache[K, V]) Len() int {
    panic("TODO")
}

func (c *Cache[K, V]) Keys() []K {
    panic("TODO")
}
```

```test
assert func() bool { c := NewCache[string, int](2); c.Put("a", 1); c.Put("b", 2); c.Put("c", 3); _, okA := c.Get("a"); v, okC := c.Get("c"); return !okA && okC && v == 3 && c.Len() == 2 }()
assert func() bool { c := NewCache[string, int](2); c.Put("a", 1); c.Put("b", 2); c.Get("a"); c.Put("c", 3); _, okB := c.Get("b"); _, okA := c.Get("a"); return !okB && okA && fmt.Sprint(c.Keys()) == "[a c]" }()
assert func() bool { c := NewCache[int, string](3); c.Put(1, "x"); c.Put(2, "y"); c.Put(1, "z"); v, _ := c.Get(1); return v == "z" && c.Len() == 2 && fmt.Sprint(c.Keys()) == "[1 2]" }()
assert func() bool { c := NewCache[string, int](2); c.Put("a", 1); v, ok := c.Get("zzz"); c.Put("b", 2); return v == 0 && !ok && fmt.Sprint(c.Keys()) == "[b a]" }()
assert func() bool { c := NewCache[string, []int](0); c.Put("a", []int{1}); c.Put("b", []int{2}); v, ok := c.Get("b"); return c.Len() == 1 && ok && v[0] == 2 && fmt.Sprint(c.Keys()) == "[b]" }()
assert func() bool { c := NewCache[string, int](3); c.Put("a", 1); c.Put("b", 2); k := c.Keys(); k[0] = "hacked"; return fmt.Sprint(c.Keys()) == "[b a]" }()
```

```solution
type Cache[K comparable, V any] struct {
    capacity int
    values   map[K]V
    order    []K // most recently used first
}

func NewCache[K comparable, V any](capacity int) *Cache[K, V] {
    if capacity < 1 {
        capacity = 1
    }
    return &Cache[K, V]{capacity: capacity, values: map[K]V{}}
}

func (c *Cache[K, V]) touch(key K) {
    for i, k := range c.order {
        if k == key {
            c.order = append(c.order[:i], c.order[i+1:]...)
            break
        }
    }
    c.order = append([]K{key}, c.order...)
}

func (c *Cache[K, V]) Put(key K, value V) {
    c.values[key] = value
    c.touch(key)
    if len(c.order) > c.capacity {
        oldest := c.order[len(c.order)-1]
        c.order = c.order[:len(c.order)-1]
        delete(c.values, oldest)
    }
}

func (c *Cache[K, V]) Get(key K) (V, bool) {
    v, ok := c.values[key]
    if !ok {
        var zero V
        return zero, false
    }
    c.touch(key)
    return v, true
}

func (c *Cache[K, V]) Len() int {
    return len(c.values)
}

func (c *Cache[K, V]) Keys() []K {
    out := make([]K, len(c.order))
    copy(out, c.order)
    return out
}
```

## Challenge: number_stats

The constraints are written for you. Write four functions that use them:

- `Sum[T Number](xs []T) T`: the total, of the same type as the elements;
- `Mean[T Number](xs []T) (float64, bool)`: the average as a `float64`, so `[1, 2]` gives `1.5`, not `1`; an empty slice gives `0, false`;
- `MaxBy[T any, K Ordered](xs []T, key func(T) K) (T, bool)`: the element with the largest key, the **first** one if several tie; an empty slice gives the zero value and `false`;
- `Clamp[T Ordered](v, lo, hi T) T`: `v`, moved into the range `lo` to `hi`.

```hint
`Mean`: convert before dividing, `float64(Sum(xs)) / float64(len(xs))`. Dividing first, `Sum(xs) / T(len(xs))`, does integer division when `T` is an int.
---
`MaxBy`: start with `best := xs[0]` and `bestKey := key(best)`, then replace them only when `key(x) > bestKey`. Using `>=` would keep the last of several ties.
---
`Clamp`: `if v < lo { return lo }; if v > hi { return hi }; return v`. It works for strings as well, because `Ordered` includes `~string`.
```

```challenge
type Number interface {
    ~int | ~int64 | ~float64
}

type Ordered interface {
    ~int | ~int64 | ~float64 | ~string
}

func Sum[T Number](xs []T) T {
    panic("TODO")
}

func Mean[T Number](xs []T) (float64, bool) {
    panic("TODO")
}

func MaxBy[T any, K Ordered](xs []T, key func(T) K) (T, bool) {
    panic("TODO")
}

func Clamp[T Ordered](v, lo, hi T) T {
    panic("TODO")
}
```

```test
type Cents int
assert Sum([]int{1, 2, 3}) == 6 && Sum([]float64{0.5, 0.25}) == 0.75 && Sum([]int(nil)) == 0 && Sum([]Cents{150, 250}) == Cents(400) && fmt.Sprintf("%T", Sum([]Cents{1})) == "main.Cents"
assert func() bool { m, ok := Mean([]int{1, 2}); m2, ok2 := Mean([]float64{}); m3, _ := Mean([]Cents{1, 2, 4}); return m == 1.5 && ok && m2 == 0 && !ok2 && m3 > 2.33 && m3 < 2.34 }()
assert func() bool { w, ok := MaxBy([]string{"go", "rust", "java", "c"}, func(s string) int { return len(s) }); e, ok2 := MaxBy([]string{}, func(s string) int { return len(s) }); return w == "rust" && ok && e == "" && !ok2 }()
assert func() bool { type P struct { Name string; Age int }; ps := []P{{"ann", 30}, {"zed", 25}, {"bo", 30}}; a, _ := MaxBy(ps, func(p P) int { return p.Age }); n, _ := MaxBy(ps, func(p P) string { return p.Name }); return a.Name == "ann" && n.Name == "zed" }()
assert Clamp(15, 0, 10) == 10 && Clamp(-1, 0, 10) == 0 && Clamp(5, 0, 10) == 5 && Clamp(2.5, 0.0, 10.0) == 2.5 && Clamp("m", "a", "k") == "k" && Clamp(Cents(3), 5, 9) == Cents(5)
```

```solution
type Number interface {
    ~int | ~int64 | ~float64
}

type Ordered interface {
    ~int | ~int64 | ~float64 | ~string
}

func Sum[T Number](xs []T) T {
    var total T
    for _, x := range xs {
        total += x
    }
    return total
}

func Mean[T Number](xs []T) (float64, bool) {
    if len(xs) == 0 {
        return 0, false
    }
    return float64(Sum(xs)) / float64(len(xs)), true
}

func MaxBy[T any, K Ordered](xs []T, key func(T) K) (T, bool) {
    if len(xs) == 0 {
        var zero T
        return zero, false
    }
    best := xs[0]
    bestKey := key(best)
    for _, x := range xs[1:] {
        if k := key(x); k > bestKey {
            best, bestKey = x, k
        }
    }
    return best, true
}

func Clamp[T Ordered](v, lo, hi T) T {
    if v < lo {
        return lo
    }
    if v > hi {
        return hi
    }
    return v
}
```
