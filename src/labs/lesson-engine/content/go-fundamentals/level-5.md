---
series: go-fundamentals
level: 5
title: Slices, Maps and Strings in Depth
lang: go
---

# Slices, Maps and Strings in Depth

Level 0 used slices, maps and strings at face value. Most real Go bugs with them come from not knowing what they are underneath: a slice is a small **view** onto an array that other slices may share, a map has no order, and a string is a sequence of **bytes** that usually, but not always, hold one character each. This level opens each one up, then shows the standard tools for the everyday jobs: sorting, counting, grouping and building text.

## A Slice Is a View onto an Array

```go
package main

import "fmt"

func main() {
    a := []int{1, 2, 3, 4}
    b := a[1:3] // shares a's memory
    b[0] = 99
    fmt.Println(a, b, len(b), cap(b))

    b = append(b, 100) // fits in the shared array: overwrites a[3]
    fmt.Println(a, b)

    c := make([]int, len(a))
    copy(c, a) // an independent copy
    c[0] = -1
    fmt.Println(a[0], c[0])
}
```

```output
[1 99 3 4] [99 3] 2 3
[1 99 3 100] [99 3 100]
1 -1
```

**Walkthrough:**

- A slice value holds three things: a pointer into an underlying array, a **length** (how many elements it shows) and a **capacity** (how many there are from its start to the end of the array).
- `b := a[1:3]` copies no elements: `b` points into `a`'s array. Changing `b[0]` changes `a[1]`. `b` has length 2 but capacity 3, because `a`'s array continues past it.
- `append` writes into spare capacity when there is some. Here that spare slot is `a[3]`, so appending to `b` silently overwrote `a`'s last element. When there's no room, `append` allocates a new, bigger array and copies, and from then on the two slices are independent. That's why you must always keep `append`'s result.
- `copy(dst, src)` copies elements into a slice you made with `make`, giving a slice that shares nothing.

```check
`func addOne(s []int) { s = append(s, 1) }`, called as `addOne(nums)`. Does `nums` get longer?
- [ ] Yes, slices are passed by reference :: The slice header (pointer, length, capacity) is passed by value. The function's `s` gets a new length; the caller's `nums` keeps its old one.
- [x] No. Its length is unchanged; return the new slice (`return append(s, 1)`) and have the caller keep it :: Even when the append writes into shared capacity, the caller's slice length doesn't include the new element.
- [ ] Only if `nums` was made with `make` :: How it was made doesn't matter; the header is copied either way.
```

## Working With Slices

```go
package main

import "fmt"

func main() {
    var s []int // nil: no array yet, but usable
    fmt.Println(s == nil, len(s))
    s = append(s, 1, 2)
    fmt.Println(s)

    nums := []int{10, 20, 30, 40}
    i := 1
    nums = append(nums[:i], nums[i+1:]...) // remove position 1, in place
    fmt.Println(nums)

    grid := make([][]rune, 2)
    for r := range grid {
        grid[r] = []rune("...")
    }
    grid[1][0] = '#'
    for _, row := range grid {
        fmt.Println(string(row))
    }

    buf := make([]int, 0, 100) // length 0, room for 100 before any reallocation
    fmt.Println(len(buf), cap(buf))
}
```

```output
true 0
[1 2]
[10 30 40]
...
#..
0 100
```

**Walkthrough:**

- A nil slice has length 0 and works with `len`, `range` and `append`. There's rarely a reason to treat it differently from an empty one.
- `append(nums[:i], nums[i+1:]...)` removes an element by shifting the rest left in the same array. `...` spreads a slice into separate arguments. It changes the original array, so don't use it on a slice the caller still needs; copy first.
- A grid is a slice of slices, and each row needs its own `make` or literal.
- `make([]int, 0, 100)` reserves capacity up front when you know roughly how many elements are coming, which avoids repeated reallocation.

## Maps: Counting, Ordering and Keys

```go
package main

import (
    "fmt"
    "sort"
    "strings"
)

type point struct{ x, y int }

func main() {
    counts := map[string]int{}
    for _, w := range strings.Fields("b a c a b a") {
        counts[w]++ // a missing key reads as 0, so counting needs no check
    }

    keys := make([]string, 0, len(counts))
    for k := range counts {
        keys = append(keys, k)
    }
    sort.Strings(keys) // map order varies; sort for stable output
    for _, k := range keys {
        fmt.Println(k, counts[k])
    }

    byLen := map[int][]string{}
    for _, w := range []string{"go", "rust", "c", "zig", "java"} {
        byLen[len(w)] = append(byLen[len(w)], w)
    }
    fmt.Println(byLen)

    visited := map[point]bool{{1, 2}: true}
    fmt.Println(visited[point{1, 2}], visited[point{2, 1}])
}
```

```output
a 3
b 2
c 1
map[1:[c] 2:[go] 3:[zig] 4:[rust java]]
true false
```

**Walkthrough:**

- Reading a missing key returns the zero value, so `counts[w]++` works on the first sight of a word, and `byLen[n] = append(byLen[n], w)` works on a missing (nil) slice.
- `for k := range counts` visits keys in an order Go deliberately varies between runs. To print or compare results, collect the keys and sort them. (`fmt.Println` of a whole map sorts the keys for you, but loops don't.)
- Any comparable type can be a key, including a struct like `point`: a set of grid positions is `map[point]bool`. Slices can't be keys, because they can't be compared with `==`.
- Maps are reference-like: passing one to a function lets the function change it. A nil map can be read but writing to it panics, so create maps with `map[K]V{}` or `make`.

## Strings, Bytes and Runes

```go
package main

import (
    "fmt"
    "strings"
    "unicode/utf8"
)

func main() {
    s := "héllo"
    fmt.Println(len(s), utf8.RuneCountInString(s), s[1], string([]rune(s)[1]))
    for i, r := range "aé!" {
        fmt.Println(i, string(r))
    }

    fmt.Println(strings.ToUpper(s), strings.Repeat("ab", 3), strings.Split("a,b,c", ","))
    fmt.Println(strings.Join([]string{"x", "y", "z"}, "-"), strings.Contains(s, "ll"), strings.Index(s, "l"))
    fmt.Println(strings.TrimSpace("  hi  "), strings.Replace("aaaa", "a", "b", 2), strings.HasPrefix(s, "hé"))

    var b strings.Builder
    for i := 3; i > 0; i-- {
        fmt.Fprintf(&b, "%d...", i)
    }
    b.WriteString("go!")
    fmt.Println(b.String())
}
```

```output
6 5 195 é
0 a
1 é
3 !
HÉLLO ababab [a b c]
x-y-z true 3
hi bbaa true
3...2...1...go!
```

**Walkthrough:**

- A string is read-only bytes, normally UTF-8 text. `len(s)` counts bytes: `é` takes two, so `"héllo"` is 6 bytes but 5 characters (`utf8.RuneCountInString`).
- `s[1]` is a **byte** (195, the first half of `é`), not a character. To work with characters, convert to `[]rune` or loop with `range`, which decodes one **rune** (Unicode code point) at a time and gives its byte position: note the jump from 1 to 3.
- The `strings` package has the everyday operations. Positions it returns, like `strings.Index`, are byte positions too.
- Strings can't be changed, so building one with `+` in a loop copies everything each time. `strings.Builder` grows a buffer instead; `fmt.Fprintf(&b, ...)` writes formatted text into it.

```check
`s := "naïve"`. What is `len(s)`?
- [ ] 5 :: That's the number of characters. `len` counts bytes.
- [x] 6: `ï` takes two bytes in UTF-8 :: Use `utf8.RuneCountInString(s)` for the number of characters, or `len([]rune(s))`.
- [ ] 10: every character takes two bytes :: ASCII letters take one byte each in UTF-8; only `ï` takes two.
```

## Sorting by Several Keys

```go
package main

import (
    "fmt"
    "sort"
)

type person struct {
    Name string
    Age  int
}

func main() {
    people := []person{{"bo", 30}, {"ann", 25}, {"cy", 30}, {"al", 25}}
    sort.Slice(people, func(i, j int) bool {
        if people[i].Age != people[j].Age {
            return people[i].Age > people[j].Age // older first
        }
        return people[i].Name < people[j].Name // then by name
    })
    fmt.Println(people)
}
```

```output
[{bo 30} {cy 30} {al 25} {ann 25}]
```

**Walkthrough:** `sort.Slice` sorts in place using a "less" function you supply: should element `i` come before element `j`? Compare the most important key first and fall back to the next only on a tie. `sort.Slice` isn't stable (equal elements may be reordered), so a complete set of keys, or `sort.SliceStable`, gives a predictable result. Go 1.21 added a `slices` package with `slices.Sort` and `slices.SortFunc`; `sort.Slice` works in every version.

**SE lens:** Shared backing arrays are Go's sharpest edge. A function that returns a sub-slice of its input, or keeps a slice it was given, quietly ties its result's memory to the caller's. When a slice crosses an API boundary and the other side may change it or keep it for a long time, copy it.

## Challenge: top_words

Write `func TopWords(text string, n int) []string` that returns the `n` most common words as `"word:count"` strings:

- a word is a run of letters or digits (`unicode.IsLetter`, `unicode.IsDigit`); anything else separates words. Words are compared in lower case;
- sort by count, highest first, then by word, A to Z;
- return all of them if there are fewer than `n`.

`strings.FieldsFunc(text, func(r rune) bool { ... })` splits wherever the function returns `true`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`words := strings.FieldsFunc(strings.ToLower(text), func(r rune) bool { return !unicode.IsLetter(r) && !unicode.IsDigit(r) })`, then count them in a `map[string]int`. Imports: `"fmt"`, `"sort"`, `"strings"`, `"unicode"`.
---
Collect the distinct words into a slice and `sort.Slice` it: compare counts first (`counts[a] > counts[b]`), then the words (`a < b`).
---
`if len(keys) > n { keys = keys[:n] }`, then build the results with `fmt.Sprintf("%s:%d", w, counts[w])`.
```

```challenge
func TopWords(text string, n int) []string {
    panic("TODO")
}
```

```test
join := func(s []string) string { return strings.Join(s, " ") }
assert join(TopWords("the cat and the hat and the bat", 3)) == "the:3 and:2 bat:1"
assert join(TopWords("Go, go! GO? stop.", 5)) == "go:3 stop:1"
assert join(TopWords("", 3)) == "" && join(TopWords("--- !!", 2)) == "" && join(TopWords("a b c", 0)) == ""
assert join(TopWords("b a c a b a", 10)) == "a:3 b:2 c:1" && join(TopWords("x1 x1 y2", 1)) == "x1:2"
assert join(TopWords("Café café CAFÉ tea", 2)) == "café:3 tea:1" && join(TopWords("it's its", 3)) == "it:1 its:1 s:1"
```

```solution
import (
    "fmt"
    "sort"
    "strings"
    "unicode"
)

func TopWords(text string, n int) []string {
    words := strings.FieldsFunc(strings.ToLower(text), func(r rune) bool {
        return !unicode.IsLetter(r) && !unicode.IsDigit(r)
    })
    counts := map[string]int{}
    for _, w := range words {
        counts[w]++
    }
    keys := make([]string, 0, len(counts))
    for w := range counts {
        keys = append(keys, w)
    }
    sort.Slice(keys, func(i, j int) bool {
        if counts[keys[i]] != counts[keys[j]] {
            return counts[keys[i]] > counts[keys[j]]
        }
        return keys[i] < keys[j]
    })
    if len(keys) > n {
        keys = keys[:n]
    }
    out := make([]string, 0, len(keys))
    for _, w := range keys {
        out = append(out, fmt.Sprintf("%s:%d", w, counts[w]))
    }
    return out
}
```

## Challenge: safe_slices

Write two functions that **never change or share** the caller's slice:

- `Chunk(items []int, size int) [][]int` splits `items` into consecutive chunks of `size` (the last may be shorter). A `size` below 1 counts as 1. Each chunk is a fresh slice: changing a chunk must not change `items`, and appending to a chunk must not overwrite the next chunk.
- `RemoveAt(items []int, i int) []int` returns a new slice without position `i`, leaving `items` exactly as it was. An `i` outside the slice returns an unchanged copy.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`Chunk`: for each start position `lo` (stepping by `size`), `hi := lo + size`, capped at `len(items)`. Copy instead of slicing: `part := make([]int, hi-lo); copy(part, items[lo:hi])`.
---
`items[lo:hi]` on its own would share memory, and its capacity would run into the next chunk, so an `append` to it would overwrite the next chunk's first element. The tests check both.
---
`RemoveAt`: `out := make([]int, 0, len(items)); out = append(out, items[:i]...); out = append(out, items[i+1:]...)`, after checking `0 <= i < len(items)` (otherwise return `append([]int(nil), items...)`, a copy).
```

```challenge
func Chunk(items []int, size int) [][]int {
    panic("TODO")
}

func RemoveAt(items []int, i int) []int {
    panic("TODO")
}
```

```test
items := []int{1, 2, 3, 4, 5}
assert fmt.Sprint(Chunk(items, 2)) == "[[1 2] [3 4] [5]]" && fmt.Sprint(Chunk(items, 5)) == "[[1 2 3 4 5]]" && fmt.Sprint(Chunk(items, 0)) == "[[1] [2] [3] [4] [5]]"
assert len(Chunk(nil, 3)) == 0 && fmt.Sprint(Chunk([]int{7}, 10)) == "[[7]]"
assert func() bool { src := []int{1, 2, 3, 4}; ch := Chunk(src, 2); ch[0][0] = 99; _ = append(ch[0], 42); return fmt.Sprint(src) == "[1 2 3 4]" && ch[1][0] == 3 }()
assert func() bool { src := []int{10, 20, 30, 40}; out := RemoveAt(src, 1); return fmt.Sprint(out) == "[10 30 40]" && fmt.Sprint(src) == "[10 20 30 40]" }()
assert func() bool { src := []int{1, 2, 3}; a := RemoveAt(src, 5); b := RemoveAt(src, -1); c := RemoveAt(src, 2); a[0] = 0; return fmt.Sprint(b) == "[1 2 3]" && fmt.Sprint(c) == "[1 2]" && src[0] == 1 && len(RemoveAt(nil, 0)) == 0 }()
```

```solution
func Chunk(items []int, size int) [][]int {
    if size < 1 {
        size = 1
    }
    var out [][]int
    for lo := 0; lo < len(items); lo += size {
        hi := lo + size
        if hi > len(items) {
            hi = len(items)
        }
        part := make([]int, hi-lo)
        copy(part, items[lo:hi])
        out = append(out, part)
    }
    return out
}

func RemoveAt(items []int, i int) []int {
    if i < 0 || i >= len(items) {
        return append([]int(nil), items...)
    }
    out := make([]int, 0, len(items)-1)
    out = append(out, items[:i]...)
    out = append(out, items[i+1:]...)
    return out
}
```

## Challenge: group_anagrams

Write `func GroupAnagrams(words []string) [][]string` that groups words that are anagrams of each other (the same letters in a different order, ignoring case):

- groups appear in the order of their first word;
- inside a group, words keep their original order and spelling;
- compare runes, so `"étoile"` and `"toilée"` are anagrams.

A good key for a word: its lower-cased runes, sorted, turned back into a string.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`key := func(w string) string { r := []rune(strings.ToLower(w)); sort.Slice(r, func(i, j int) bool { return r[i] < r[j] }); return string(r) }`. Imports: `"sort"` and `"strings"`.
---
A map from key to the group's position in the result, `index := map[string]int{}`, keeps the groups in first-seen order: a map alone has no order.
---
`if pos, ok := index[k]; ok { groups[pos] = append(groups[pos], w) } else { index[k] = len(groups); groups = append(groups, []string{w}) }`.
```

```challenge
func GroupAnagrams(words []string) [][]string {
    panic("TODO")
}
```

```test
assert fmt.Sprint(GroupAnagrams([]string{"listen", "google", "silent", "enlist", "gogole"})) == "[[listen silent enlist] [google gogole]]"
assert fmt.Sprint(GroupAnagrams([]string{"Tea", "eat", "tan", "ATE", "nat", "bat"})) == "[[Tea eat ATE] [tan nat] [bat]]"
assert len(GroupAnagrams(nil)) == 0 && fmt.Sprint(GroupAnagrams([]string{"solo"})) == "[[solo]]"
assert fmt.Sprint(GroupAnagrams([]string{"étoile", "toilée", "toile"})) == "[[étoile toilée] [toile]]" && fmt.Sprint(GroupAnagrams([]string{"ab", "ab", "ba"})) == "[[ab ab ba]]"
assert fmt.Sprint(GroupAnagrams([]string{"a", "b", "a", "aa"})) == "[[a a] [b] [aa]]" && fmt.Sprint(GroupAnagrams([]string{"", ""})) == "[[ ]]"
```

```solution
import (
    "sort"
    "strings"
)

func GroupAnagrams(words []string) [][]string {
    key := func(w string) string {
        r := []rune(strings.ToLower(w))
        sort.Slice(r, func(i, j int) bool { return r[i] < r[j] })
        return string(r)
    }
    index := map[string]int{}
    var groups [][]string
    for _, w := range words {
        k := key(w)
        if pos, ok := index[k]; ok {
            groups[pos] = append(groups[pos], w)
        } else {
            index[k] = len(groups)
            groups = append(groups, []string{w})
        }
    }
    return groups
}
```
