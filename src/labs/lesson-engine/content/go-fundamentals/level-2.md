---
series: go-fundamentals
level: 2
title: Error Handling and Packages
lang: go
---

# Error Handling and Packages

Go has no exceptions. A function that can fail returns an `error` as its last result, and the caller checks it right there, with `if err != nil`. That looks repetitive at first, and it is deliberate: every place a failure can happen is visible in the code, and handling it is a decision the reader can see. This level covers `error` values, wrapping errors with context, inspecting them with `errors.Is` and `errors.As`, your own error types, `defer`, the rare cases for `panic` and `recover`, and how packages decide what other code may use.

## Errors Are Values

```go
package main

import (
    "errors"
    "fmt"
    "strconv"
)

func parseAge(s string) (int, error) {
    n, err := strconv.Atoi(s)
    if err != nil {
        return 0, fmt.Errorf("age %q is not a number", s)
    }
    if n < 0 || n > 150 {
        return 0, errors.New("age out of range")
    }
    return n, nil
}

func main() {
    for _, in := range []string{"42", "abc", "200"} {
        age, err := parseAge(in)
        if err != nil {
            fmt.Println("error:", err)
            continue
        }
        fmt.Println("age", age)
    }
}
```

```output
age 42
error: age "abc" is not a number
error: age out of range
```

**Walkthrough:**

- `error` is a built-in interface with one method, `Error() string`. Any type with that method is an error.
- `errors.New("...")` makes a simple error; `fmt.Errorf` makes one from a template. `nil` means "no error".
- The convention: an error is the **last** result, and when it isn't `nil`, the other results shouldn't be used (here they're `0`).
- The caller checks immediately and decides: here, print and move on to the next input. Nothing propagates invisibly.

## Wrapping: Adding Context Without Losing the Cause

```go
package main

import (
    "errors"
    "fmt"
)

var ErrNotFound = errors.New("not found")

func findUser(id int) (string, error) {
    users := map[int]string{1: "ann", 2: "bo"}
    name, ok := users[id]
    if !ok {
        return "", ErrNotFound
    }
    return name, nil
}

func greet(id int) (string, error) {
    name, err := findUser(id)
    if err != nil {
        return "", fmt.Errorf("greet user %d: %w", id, err)
    }
    return "hello " + name, nil
}

func main() {
    msg, _ := greet(2)
    fmt.Println(msg)

    _, err := greet(7)
    fmt.Println(err)
    fmt.Println(errors.Is(err, ErrNotFound))
    fmt.Println(err == ErrNotFound)
}
```

```output
hello bo
greet user 7: not found
true
false
```

**Walkthrough:**

- `ErrNotFound` is a **sentinel error**: one error value, exported, that callers can test for. By convention its name starts with `Err`.
- `fmt.Errorf("greet user %d: %w", id, err)` wraps `err`: the message gains context ("which user, doing what"), and `%w` keeps the original error inside. Each layer adds its own prefix, so a final message reads like a trail: `load page: greet user 7: not found`.
- `errors.Is(err, ErrNotFound)` looks through every layer of wrapping for that value. Plain `==` compares only the outer error, which is now a different value, so it's `false`.
- Use `%v` instead of `%w` when you deliberately want to hide the cause from callers.

```check
A function returns `fmt.Errorf("save order: %w", ErrDiskFull)`. How should a caller test for a full disk?
- [ ] `err == ErrDiskFull` :: The wrapped error is a new value, so `==` is false.
- [x] `errors.Is(err, ErrDiskFull)` :: It unwraps layer by layer, comparing each with the target, so it works however many layers of context were added.
- [ ] `strings.Contains(err.Error(), "disk full")` :: Matching message text breaks as soon as someone rewords the message. `errors.Is` checks identity.
```

## Your Own Error Types

When callers need details, not just "which kind", define a type.

```go
package main

import (
    "errors"
    "fmt"
)

type ValidationError struct {
    Field   string
    Problem string
}

func (e *ValidationError) Error() string {
    return e.Field + ": " + e.Problem
}

func validate(name string, age int) error {
    if name == "" {
        return &ValidationError{Field: "name", Problem: "must not be empty"}
    }
    if age < 0 {
        return &ValidationError{Field: "age", Problem: "must not be negative"}
    }
    return nil
}

func main() {
    err := fmt.Errorf("signup: %w", validate("", 30))
    fmt.Println(err)

    var ve *ValidationError
    if errors.As(err, &ve) {
        fmt.Println("bad field:", ve.Field)
    }
    fmt.Println(validate("ann", 30) == nil)
}
```

```output
signup: name: must not be empty
bad field: name
true
```

**Walkthrough:**

- `*ValidationError` has an `Error() string` method, so it satisfies the `error` interface: Level 0's implicit interfaces at work.
- `errors.As(err, &ve)` searches the wrap chain for an error of `ve`'s type. If it finds one, it stores it in `ve` and returns `true`, and the caller can read its fields. Use `Is` to ask "is it this value?" and `As` to ask "is it this type, and what does it say?".
- The method has a pointer receiver and the function returns `&ValidationError{...}`. Keep that consistent: `errors.As` needs the exact type, here `*ValidationError`.

## defer: Clean-Up That Always Runs

```go
package main

import "fmt"

func process(name string) {
    fmt.Println("open", name)
    defer fmt.Println("close", name) // runs when process returns
    defer fmt.Println("flush", name) // deferred calls run last first
    if name == "" {
        fmt.Println("nothing to do")
        return
    }
    fmt.Println("work on", name)
}

func main() {
    process("report")
    process("")
}
```

```output
open report
work on report
flush report
close report
open
nothing to do
flush
close
```

**Walkthrough:** `defer` schedules a call to run when the surrounding function returns, by any path: the normal end, an early `return`, or a panic. Deferred calls run in reverse order, like Rust's drops. The idiom is to write the clean-up immediately after acquiring the resource, `f, err := os.Open(path)` followed by `defer f.Close()`, so the two can never drift apart. The arguments are evaluated when `defer` runs, not later: `name` here is fixed at that moment.

## panic and recover

```go
package main

import "fmt"

func safeDivide(a, b int) (q int, err error) {
    defer func() {
        if r := recover(); r != nil {
            err = fmt.Errorf("recovered: %v", r)
        }
    }()
    return a / b, nil
}

func main() {
    fmt.Println(safeDivide(10, 2))
    fmt.Println(safeDivide(1, 0))
}
```

```output
5 <nil>
0 recovered: runtime error: integer divide by zero
```

**Walkthrough:**

- A **panic** stops normal execution: dividing by zero, indexing past the end of a slice, or calling `panic(value)` yourself. Deferred calls still run as the panic unwinds the stack, and if nothing stops it, the program crashes with a stack trace.
- `recover()`, called inside a deferred function, stops the panic and returns its value. It returns `nil` when there's no panic.
- `(q int, err error)` are **named results**: variables that the function returns. The deferred function can set `err` after the panic, which is the only way to turn a panic into a returned error.
- Panics are for bugs and impossible states, not for expected failures. A web server recovers per request so one bug doesn't take down every user; ordinary code returns `error`.

## Packages and Visibility

A Go program is a **module** (one `go.mod` file naming it) made of **packages**, one per folder:

```text
shop/
├── go.mod                 module example.com/shop
├── main.go                package main; import "example.com/shop/inventory"
└── inventory/
    ├── inventory.go       package inventory
    └── inventory_test.go  tests for it (Level 4)
```

Visibility is decided by the first letter of a name. `inventory.Item` and `inventory.New` (capital first letter) are **exported**, usable from other packages; `inventory.lowStock` (small letter) can only be used inside the `inventory` package. The same rule applies to struct fields: in `type Item struct { Name string; qty int }`, other packages can read `Name` but not `qty`. There is no `public` or `private` keyword: one glance at a name tells you its visibility. `go mod init`, `go build`, `go run .` and `go test ./...` are the everyday commands.

**SE lens:** Explicit error handling makes the unhappy path part of the design rather than an afterthought: each `if err != nil` is a decision about what this layer knows and adds. Good Go code wraps errors with the context only that layer has (which user, which file), and decides at the top, once, how to report them.

## Challenge: error_chain

Complete the order lookup:

- `FindPrice(item)` returns the price from the `prices` map, or `ErrNotFound` (the sentinel itself, unwrapped) when the item isn't there.
- `OrderTotal(items)` adds up the prices. For the first missing item it returns `0` and an error that wraps the cause with its position and name: `order item 2 (kiwi): not found`, built with `%w` so `errors.Is(err, ErrNotFound)` is still `true`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`FindPrice`: `p, ok := prices[item]; if !ok { return 0, ErrNotFound }; return p, nil`.
---
`OrderTotal`: loop with `for i, item := range items`, call `FindPrice`, and on an error `return 0, fmt.Errorf("order item %d (%s): %w", i, item, err)`.
---
Add `import "fmt"` (the `errors` import is already there for `ErrNotFound`).
```

```challenge
import "errors"

var ErrNotFound = errors.New("not found")

var prices = map[string]int{"apple": 50, "pear": 120, "fig": 300}

func FindPrice(item string) (int, error) {
    panic("TODO")
}

func OrderTotal(items []string) (int, error) {
    panic("TODO")
}
```

```test
assert func() bool { p, err := FindPrice("pear"); return p == 120 && err == nil }()
assert func() bool { p, err := FindPrice("kiwi"); return p == 0 && err == ErrNotFound }()
assert func() bool { t, err := OrderTotal([]string{"apple", "fig", "apple"}); return t == 400 && err == nil }() && func() bool { t, err := OrderTotal(nil); return t == 0 && err == nil }()
assert func() bool { t, err := OrderTotal([]string{"apple", "pear", "kiwi", "plum"}); return t == 0 && err != nil && err.Error() == "order item 2 (kiwi): not found" }()
assert func() bool { _, err := OrderTotal([]string{"plum"}); return errors.Is(err, ErrNotFound) && err != ErrNotFound && err.Error() == "order item 0 (plum): not found" }()
```

```solution
import (
    "errors"
    "fmt"
)

var ErrNotFound = errors.New("not found")

var prices = map[string]int{"apple": 50, "pear": 120, "fig": 300}

func FindPrice(item string) (int, error) {
    p, ok := prices[item]
    if !ok {
        return 0, ErrNotFound
    }
    return p, nil
}

func OrderTotal(items []string) (int, error) {
    total := 0
    for i, item := range items {
        p, err := FindPrice(item)
        if err != nil {
            return 0, fmt.Errorf("order item %d (%s): %w", i, item, err)
        }
        total += p
    }
    return total, nil
}
```

## Challenge: field_errors

Complete signup validation with a custom error type:

- `*FieldError` is an error whose message is `FIELD: PROBLEM`.
- `ValidateSignup(name, age)` returns `&FieldError{"name", "required"}` for an empty name (after trimming spaces), `&FieldError{"age", "must be at least 13"}` for an age under 13, and `nil` otherwise. Check the name first.
- `Describe(err)` returns `"ok"` for `nil`; `"invalid FIELD: PROBLEM"` if a `*FieldError` is anywhere in the wrap chain (use `errors.As`); and `"error: " + err.Error()` for any other error.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`func (e *FieldError) Error() string { return e.Field + ": " + e.Problem }`.
---
`if strings.TrimSpace(name) == "" { return &FieldError{Field: "name", Problem: "required"} }`. Imports: `"errors"` and `"strings"`.
---
`Describe`: `if err == nil { return "ok" }; var fe *FieldError; if errors.As(err, &fe) { return "invalid " + fe.Field + ": " + fe.Problem }; return "error: " + err.Error()`.
```

```challenge
type FieldError struct {
    Field   string
    Problem string
}

func (e *FieldError) Error() string {
    panic("TODO")
}

func ValidateSignup(name string, age int) error {
    panic("TODO")
}

func Describe(err error) string {
    panic("TODO")
}
```

```test
assert ValidateSignup("ann", 20) == nil && Describe(ValidateSignup("bo", 13)) == "ok"
assert func() bool { err := ValidateSignup("  ", 30); fe, ok := err.(*FieldError); return ok && fe.Field == "name" && fe.Problem == "required" && err.Error() == "name: required" }()
assert func() bool { err := ValidateSignup("", 5); fe, ok := err.(*FieldError); return ok && fe.Field == "name" }() && Describe(ValidateSignup("cy", 12)) == "invalid age: must be at least 13"
assert Describe(fmt.Errorf("signup failed: %w", ValidateSignup("", 40))) == "invalid name: required" && Describe(nil) == "ok"
assert Describe(errors.New("disk full")) == "error: disk full" && Describe(fmt.Errorf("save: %w", errors.New("timeout"))) == "error: save: timeout"
```

```solution
import (
    "errors"
    "strings"
)

type FieldError struct {
    Field   string
    Problem string
}

func (e *FieldError) Error() string {
    return e.Field + ": " + e.Problem
}

func ValidateSignup(name string, age int) error {
    if strings.TrimSpace(name) == "" {
        return &FieldError{Field: "name", Problem: "required"}
    }
    if age < 13 {
        return &FieldError{Field: "age", Problem: "must be at least 13"}
    }
    return nil
}

func Describe(err error) string {
    if err == nil {
        return "ok"
    }
    var fe *FieldError
    if errors.As(err, &fe) {
        return "invalid " + fe.Field + ": " + fe.Problem
    }
    return "error: " + err.Error()
}
```

## Challenge: safe_call

Write `func SafeCall(f func() int) (result int, err error)` that calls `f` and returns its result with a `nil` error, but if `f` panics, returns `0` and an error whose message is `panic: VALUE`, where VALUE is the panic value printed with `%v`.

For example, a function that calls `panic("boom")` gives the error `panic: boom`, and one that divides by zero gives `panic: runtime error: integer divide by zero`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Named results let a deferred function change what is returned. Start with `defer func() { ... }()`.
---
Inside: `if r := recover(); r != nil { result = 0; err = fmt.Errorf("panic: %v", r) }`. Add `import "fmt"`.
---
After the `defer`, the body is just `return f(), nil`.
```

```challenge
func SafeCall(f func() int) (result int, err error) {
    panic("TODO")
}
```

```test
assert func() bool { r, err := SafeCall(func() int { return 42 }); return r == 42 && err == nil }()
assert func() bool { r, err := SafeCall(func() int { panic("boom") }); return r == 0 && err != nil && err.Error() == "panic: boom" }()
assert func() bool { zero := 0; r, err := SafeCall(func() int { return 10 / zero }); return r == 0 && err != nil && err.Error() == "panic: runtime error: integer divide by zero" }()
assert func() bool { _, err := SafeCall(func() int { var s []int; return s[3] }); return err != nil && strings.HasPrefix(err.Error(), "panic: runtime error: index out of range") }()
assert func() bool { r, err := SafeCall(func() int { panic(fmt.Sprintf("code %d", 7)) }); r2, err2 := SafeCall(func() int { return -1 }); return r == 0 && err.Error() == "panic: code 7" && r2 == -1 && err2 == nil }()
```

```solution
import "fmt"

func SafeCall(f func() int) (result int, err error) {
    defer func() {
        if r := recover(); r != nil {
            result = 0
            err = fmt.Errorf("panic: %v", r)
        }
    }()
    return f(), nil
}
```
