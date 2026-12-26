---
series: go-fundamentals
level: 4
title: Testing and the Go Philosophy
lang: go
---

# Testing and the Go Philosophy

Go ships with testing built in: the `testing` package and the `go test` command, and no framework to choose. A test is an ordinary function in a file ending `_test.go`, it reports failures with ordinary Go code, and the community has settled on one main style, the **table-driven test**. This level covers writing and reading tests, table tests with subtests, designing code so it can be tested (small interfaces and fakes), benchmarks, and the ideas behind Go's plain style.

## A Table-Driven Test

The code under test. In a real project it lives in `price.go` in `package shop`; here it has a small `main` so you can run it:

```go
package main

import "fmt"

// Price formats an amount in cents as dollars, like "$12.05".
func Price(cents int) string {
    sign := ""
    if cents < 0 {
        sign = "-"
        cents = -cents
    }
    return fmt.Sprintf("%s$%d.%02d", sign, cents/100, cents%100)
}

func main() {
    fmt.Println(Price(1205), Price(-50), Price(0))
}
```

```output
$12.05 -$0.50 $0.00
```

Its test, in `price_test.go` beside it:

```go
package shop

import "testing"

func TestPrice(t *testing.T) {
    tests := []struct {
        name  string
        cents int
        want  string
    }{
        {"whole dollars", 1200, "$12.00"},
        {"cents need padding", 1205, "$12.05"},
        {"negative", -50, "-$0.50"},
        {"zero", 0, "$0.00"},
    }
    for _, tc := range tests {
        t.Run(tc.name, func(t *testing.T) {
            if got := Price(tc.cents); got != tc.want {
                t.Errorf("Price(%d) = %q, want %q", tc.cents, got, tc.want)
            }
        })
    }
}
```

`go test -v` runs it:

```text
=== RUN   TestPrice
=== RUN   TestPrice/whole_dollars
=== RUN   TestPrice/cents_need_padding
=== RUN   TestPrice/negative
=== RUN   TestPrice/zero
--- PASS: TestPrice (0.00s)
    --- PASS: TestPrice/whole_dollars (0.00s)
    --- PASS: TestPrice/cents_need_padding (0.00s)
    --- PASS: TestPrice/negative (0.00s)
    --- PASS: TestPrice/zero (0.00s)
PASS
ok      example.com/shop    0.295s
```

**Walkthrough:**

- A test function's name starts with `Test` and it takes a `*testing.T`. `go test` finds and runs every such function in the package's `_test.go` files, which are left out of normal builds.
- The **table** is a slice of anonymous structs, one row per case: a name, the input and the expected output. Adding a case is adding a line. The loop runs the same check for every row.
- `t.Run(tc.name, ...)` makes each row a **subtest** with its own name, so a failure names the case, and `go test -run 'TestPrice/negative'` runs just that one.
- `t.Errorf` records a failure and carries on with the next row; `t.Fatalf` records one and stops this test. There are no assertion functions: an `if` and a clear message do the job.

Change the expected value of the "negative" row to `"$-0.50"` and the report reads:

```text
--- FAIL: TestPrice (0.00s)
    --- FAIL: TestPrice/negative (0.00s)
        price_test.go:19: Price(-50) = "-$0.50", want "$-0.50"
FAIL
```

The message format `Func(input) = got, want expected` is the Go convention: anyone reading the failure knows the call, what came back and what was expected, without opening the test file.

```check
Why do Go tests usually use `t.Errorf` in a table loop rather than `t.Fatalf`?
- [x] `Errorf` records the failure and keeps going, so one run shows every failing row, not just the first :: Use `Fatalf` when continuing makes no sense, such as when setup failed or a nil result would crash the next line.
- [ ] `Fatalf` doesn't print a message :: Both print the message; `Fatalf` also stops the test.
- [ ] `Errorf` makes the test pass :: Any `Errorf` call marks the test as failed.
```

## The Same Idea, Runnable Here

`go test` isn't available on this page, so challenges here run their checks from `main`. The table pattern works the same way:

```go
package main

import "fmt"

func Abs(n int) int {
    if n < 0 {
        return -n
    }
    return n
}

func main() {
    tests := []struct {
        name    string
        in, want int
    }{
        {"positive", 3, 3},
        {"negative", -4, 4},
        {"zero", 0, 0},
    }
    failures := 0
    for _, tc := range tests {
        if got := Abs(tc.in); got != tc.want {
            fmt.Printf("%s: Abs(%d) = %d, want %d\n", tc.name, tc.in, got, tc.want)
            failures++
        }
    }
    fmt.Printf("%d of %d passed\n", len(tests)-failures, len(tests))
}
```

```output
3 of 3 passed
```

## Designing for Tests: Small Interfaces and Fakes

Code that calls `time.Now()` directly, or a real database, is hard to test. Depending on a small interface lets a test pass in a fake.

```go
package main

import (
    "fmt"
    "time"
)

type Clock interface {
    Now() time.Time
}

type fixedClock struct{ t time.Time } // a fake for tests: always the same time

func (c fixedClock) Now() time.Time { return c.t }

func greeting(c Clock) string {
    h := c.Now().Hour()
    switch {
    case h < 12:
        return "good morning"
    case h < 18:
        return "good afternoon"
    default:
        return "good evening"
    }
}

func main() {
    for _, h := range []int{9, 13, 20} {
        c := fixedClock{time.Date(2024, 1, 1, h, 0, 0, 0, time.UTC)}
        fmt.Println(h, greeting(c))
    }
}
```

```output
9 good morning
13 good afternoon
20 good evening
```

**Walkthrough:** `greeting` asks for a `Clock`, anything with a `Now()` method, instead of calling `time.Now()` itself. Production code passes a real clock (a one-line type whose `Now` calls `time.Now()`); tests pass `fixedClock` and check every branch on demand, instead of waiting for evening. Because Go interfaces are satisfied implicitly, the interface can live next to the code that uses it, and it only needs the one method used. "Accept interfaces, return structs" is the Go proverb for it.

```check
A function sends email through a real mail server. How do you test what it sends without sending email?
- [ ] Run the tests only at night :: Tests should run anywhere, any time, with nothing outside the program.
- [x] Make it depend on a small interface (`type Mailer interface { Send(to, body string) error }`), and pass a fake in tests that records the calls :: The fake can also return an error, to test the failure path, which is hard to trigger with a real server.
- [ ] Skip testing it :: The logic around sending (who gets what, what happens on failure) is exactly what tests should cover.
```

## Benchmarks

```go
package shop

import "testing"

func BenchmarkPrice(b *testing.B) {
    for i := 0; i < b.N; i++ {
        Price(123456)
    }
}
```

`go test -bench=.` runs it, raising `b.N` until the timing is stable:

```text
BenchmarkPrice-16        6523011           172.9 ns/op
```

Each call took about 173 nanoseconds on the machine that ran it (your numbers will differ), and the loop ran 6.5 million times to measure that. `-16` is the number of CPU threads Go used. Benchmarks are for comparing two versions on the same machine: measure before optimizing, and keep the benchmark so a later change can't quietly make things slower.

## The Go Philosophy, in Practice

- **Clear is better than clever.** A loop that anyone can read beats a one-liner that needs a comment.
- **Errors are values; handle them where they happen.** Level 2's `if err != nil` is the visible cost of that choice.
- **A little copying is better than a little dependency.** Pulling in a package for one small function adds a maintenance cost forever.
- **Make the zero value useful.** A `var b strings.Builder` or `var mu sync.Mutex` works with no constructor.
- **gofmt's style is no one's favourite, yet gofmt is everyone's favourite.** One layout ends the arguments.

**SE lens:** Table-driven tests turn requirements into data. A row like `{"negative", -50, "-$0.50"}` is a requirement someone can read and review without reading code, and a bug report becomes a new row before it becomes a fix.

## Challenge: mini_test_framework

Write `func RunTable(f func(string) int, cases []Case) (int, []string)` that runs `f` on every case's `Input` and returns how many passed, plus one message per failure, in the order of the cases:

- a wrong result gives `NAME: got GOT, want WANT`;
- if `f` panics, the case fails with `NAME: panic: VALUE` (VALUE printed with `%v`), and the remaining cases still run.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A helper that runs one case safely keeps `RunTable` simple: `func runOne(f func(string) int, in string) (got int, panicked interface{})` with a deferred `recover()` that stores the panic value.
---
In the helper: `defer func() { panicked = recover() }()` then `return f(in), nil`. `recover()` returns `nil` when nothing panicked.
---
In `RunTable`: `if p != nil { failures = append(failures, fmt.Sprintf("%s: panic: %v", c.Name, p)) } else if got != c.Want { ... "%s: got %d, want %d" ... } else { passed++ }`. Add `import "fmt"`.
```

```challenge
type Case struct {
    Name  string
    Input string
    Want  int
}

func RunTable(f func(string) int, cases []Case) (int, []string) {
    panic("TODO")
}
```

```test
length := func(s string) int { return len(s) }
assert func() bool { p, f := RunTable(length, []Case{{"empty", "", 0}, {"three", "abc", 3}}); return p == 2 && len(f) == 0 }()
assert func() bool { p, f := RunTable(length, []Case{{"one", "a", 1}, {"wrong", "ab", 5}, {"also wrong", "", 1}}); return p == 1 && len(f) == 2 && f[0] == "wrong: got 2, want 5" && f[1] == "also wrong: got 0, want 1" }()
assert func() bool { p, f := RunTable(length, nil); return p == 0 && len(f) == 0 }()
assert func() bool { atoi := func(s string) int { n, err := strconv.Atoi(s); if err != nil { panic("not a number: " + s) }; return n }; p, f := RunTable(atoi, []Case{{"bad", "x", 0}, {"good", "7", 7}}); return p == 1 && len(f) == 1 && f[0] == "bad: panic: not a number: x" }()
assert func() bool { p, f := RunTable(func(s string) int { var m map[string]int; m[s] = 1; return 0 }, []Case{{"nil map", "k", 0}}); return p == 0 && len(f) == 1 && strings.HasPrefix(f[0], "nil map: panic: assignment to entry in nil map") }()
```

```solution
import "fmt"

type Case struct {
    Name  string
    Input string
    Want  int
}

func runOne(f func(string) int, in string) (got int, panicked interface{}) {
    defer func() { panicked = recover() }()
    return f(in), nil
}

func RunTable(f func(string) int, cases []Case) (int, []string) {
    passed := 0
    var failures []string
    for _, c := range cases {
        got, p := runOne(f, c.Input)
        if p != nil {
            failures = append(failures, fmt.Sprintf("%s: panic: %v", c.Name, p))
        } else if got != c.Want {
            failures = append(failures, fmt.Sprintf("%s: got %d, want %d", c.Name, got, c.Want))
        } else {
            passed++
        }
    }
    return passed, failures
}
```

## Challenge: slugify

Write `func Slugify(s string) string` that turns a title into a URL-friendly slug. The tests are a table: each row is a requirement.

- letters become lower case; letters and digits are kept (any Unicode letter, so `é` stays `é`);
- every run of other characters (spaces, punctuation, symbols) becomes a single `-`;
- no `-` at the start or end.

`unicode.IsLetter(r)`, `unicode.IsDigit(r)` and `unicode.ToLower(r)` work on runes.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Loop over runes with a `strings.Builder` and a flag `pendingDash := false`. Imports: `"strings"` and `"unicode"`.
---
For a letter or digit: if `pendingDash && b.Len() > 0`, write `'-'` first; then write `unicode.ToLower(r)` and set `pendingDash = false`. For anything else: set `pendingDash = true`.
---
Writing the dash only just before the next kept character means a dash never ends up at the start (`b.Len() > 0`) or the end (nothing comes after it). `b.WriteRune(r)` writes one rune.
```

```challenge
func Slugify(s string) string {
    panic("TODO")
}
```

```test
assert Slugify("Hello World") == "hello-world" && Slugify("Go 1.22 Released!") == "go-1-22-released"
assert Slugify("  --Leading and trailing--  ") == "leading-and-trailing" && Slugify("a   b") == "a-b"
assert Slugify("") == "" && Slugify("!!!") == "" && Slugify("x") == "x"
assert Slugify("Café au lait") == "café-au-lait" && Slugify("C++ & Go: a comparison") == "c-go-a-comparison"
assert Slugify("ALL_CAPS_snake") == "all-caps-snake" && Slugify("2024-01-05") == "2024-01-05"
```

```solution
import (
    "strings"
    "unicode"
)

func Slugify(s string) string {
    var b strings.Builder
    pendingDash := false
    for _, r := range s {
        if unicode.IsLetter(r) || unicode.IsDigit(r) {
            if pendingDash && b.Len() > 0 {
                b.WriteRune('-')
            }
            b.WriteRune(unicode.ToLower(r))
            pendingDash = false
        } else {
            pendingDash = true
        }
    }
    return b.String()
}
```

## Challenge: fake_clock

Make business-hours logic testable:

- `FixedClock` is a fake clock: its `Now()` returns its field `T`.
- `IsBusinessHours(c Clock) bool` is `true` Monday to Friday from 09:00 up to, but not including, 17:00, and `false` otherwise.
- `NextOpening(c Clock) time.Time` returns when the business next opens: today at 09:00 if it's a weekday before 09:00, otherwise 09:00 on the next weekday. Keep the clock's time zone (`t.Location()`).

`t.Weekday()` returns `time.Saturday`, `time.Sunday` and so on; `t.Hour()` the hour; `time.Date(y, m, d, 9, 0, 0, 0, loc)` builds a time, and `t.AddDate(0, 0, 1)` moves one day on.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`func (c FixedClock) Now() time.Time { return c.T }`. A small helper `weekday := func(t time.Time) bool { return t.Weekday() != time.Saturday && t.Weekday() != time.Sunday }` is useful in both functions.
---
`IsBusinessHours`: `t := c.Now(); return weekday(t) && t.Hour() >= 9 && t.Hour() < 17`.
---
`NextOpening`: `t := c.Now(); open := time.Date(t.Year(), t.Month(), t.Day(), 9, 0, 0, 0, t.Location())`. If `weekday(t) && t.Before(open)`, return `open`. Otherwise move `open` forward a day at a time (`open = open.AddDate(0, 0, 1)`) until it is a weekday.
```

```challenge
import "time"

type Clock interface {
    Now() time.Time
}

type FixedClock struct {
    T time.Time
}

func (c FixedClock) Now() time.Time {
    panic("TODO")
}

func IsBusinessHours(c Clock) bool {
    panic("TODO")
}

func NextOpening(c Clock) time.Time {
    panic("TODO")
}
```

```test
at := func(day, hour, min int) FixedClock { return FixedClock{time.Date(2024, time.January, day, hour, min, 0, 0, time.UTC)} }
assert IsBusinessHours(at(3, 10, 0)) && IsBusinessHours(at(3, 9, 0)) && IsBusinessHours(at(5, 16, 59))
assert !IsBusinessHours(at(3, 17, 0)) && !IsBusinessHours(at(3, 8, 59)) && !IsBusinessHours(at(6, 12, 0)) && !IsBusinessHours(at(7, 12, 0))
assert NextOpening(at(3, 7, 30)).Equal(time.Date(2024, 1, 3, 9, 0, 0, 0, time.UTC)) && NextOpening(at(3, 12, 0)).Equal(time.Date(2024, 1, 4, 9, 0, 0, 0, time.UTC))
assert NextOpening(at(5, 18, 0)).Equal(time.Date(2024, 1, 8, 9, 0, 0, 0, time.UTC)) && NextOpening(at(6, 8, 0)).Equal(time.Date(2024, 1, 8, 9, 0, 0, 0, time.UTC)) && NextOpening(at(3, 9, 0)).Equal(time.Date(2024, 1, 4, 9, 0, 0, 0, time.UTC))
assert func() bool { loc := time.FixedZone("UTC+5", 5*3600); n := NextOpening(FixedClock{time.Date(2024, 1, 7, 23, 0, 0, 0, loc)}); return n.Location() == loc && n.Day() == 8 && n.Hour() == 9 && FixedClock{n}.Now().Equal(n) }()
```

```solution
import "time"

type Clock interface {
    Now() time.Time
}

type FixedClock struct {
    T time.Time
}

func (c FixedClock) Now() time.Time {
    return c.T
}

func weekday(t time.Time) bool {
    return t.Weekday() != time.Saturday && t.Weekday() != time.Sunday
}

func IsBusinessHours(c Clock) bool {
    t := c.Now()
    return weekday(t) && t.Hour() >= 9 && t.Hour() < 17
}

func NextOpening(c Clock) time.Time {
    t := c.Now()
    open := time.Date(t.Year(), t.Month(), t.Day(), 9, 0, 0, 0, t.Location())
    if weekday(t) && t.Before(open) {
        return open
    }
    open = open.AddDate(0, 0, 1)
    for !weekday(open) {
        open = open.AddDate(0, 0, 1)
    }
    return open
}
```
