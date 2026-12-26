---
series: go-fundamentals
level: 6
title: Embedding and Interfaces in Depth
lang: go
---

# Embedding and Interfaces in Depth

Go has no classes and no inheritance. It builds bigger types out of smaller ones in two ways: a struct can **embed** another struct, and an interface can **embed** other interfaces. Level 0 showed that a type satisfies an interface just by having its methods. This level covers the parts that cause real bugs: what embedding does and does not do, which values satisfy an interface, how to get the concrete value back out, and the one comparison with `nil` that surprises everyone.

## Embedding: Fields and Methods Are Promoted

```go
package main

import "fmt"

type Logger struct {
    prefix string
}

func (l Logger) Log(msg string) {
    fmt.Println(l.prefix + msg)
}

type Server struct {
    Logger // embedded: a type with no field name
    Addr   string
}

func main() {
    s := Server{Logger: Logger{prefix: "[srv] "}, Addr: ":8080"}
    s.Log("starting on " + s.Addr) // promoted from Logger
    s.Logger.Log("the same call, spelled out")
    fmt.Printf("%q\n", s.prefix) // fields are promoted too
}
```

```output
[srv] starting on :8080
[srv] the same call, spelled out
"[srv] "
```

**Walkthrough:**

- Writing a type inside a struct with no field name embeds it. The field still exists, and its name is the type's name: `s.Logger`.
- The embedded type's fields and methods are **promoted**: `s.Log(...)` is short for `s.Logger.Log(...)`, and `s.prefix` is short for `s.Logger.prefix`.
- So `Server` gets `Logger`'s methods without writing any forwarding code. Because it has a `Log(string)` method, it also satisfies any interface that asks for one.

## Embedding Is Not Inheritance

If the outer type declares a method with the same name, that method **shadows** the promoted one. But the inner type never learns about the outer one. Predict both lines:

```go
package main

import "fmt"

type Animal struct{ Name string }

func (a Animal) Speak() string { return a.Name + " makes a sound" }
func (a Animal) Intro() string { return "I am " + a.Name + ": " + a.Speak() }

type Dog struct{ Animal }

func (d Dog) Speak() string { return d.Name + " barks" }

func main() {
    d := Dog{Animal{Name: "Rex"}}
    fmt.Println(d.Speak())
    fmt.Println(d.Intro())
}
```

```output
Rex barks
I am Rex: Rex makes a sound
```

**Walkthrough:**

- `d.Speak()` finds `Dog.Speak` first, because the outer type's own methods win.
- `d.Intro()` is promoted, so it runs as `d.Animal.Intro()`. Inside it, `a` is just an `Animal`, so `a.Speak()` calls `Animal.Speak`. There is no "virtual" call that comes back to `Dog`.
- In a language with inheritance, the second line would say "Rex barks". In Go, embedding is a shortcut for *delegating*: the outer value hands the call to the inner one.
- To call the shadowed method from the outer one, name the field: `d.Animal.Speak()`. Writing `d.Speak()` inside `Dog.Speak` would call itself forever.

```check
You want `Dog`'s `Intro` to use the dog's own `Speak`. What is the Go way?
- [ ] Mark `Animal.Speak` as virtual :: Go has no such keyword; method calls on a concrete type are fixed when the program compiles.
- [x] Give `Dog` its own `Intro`, or have `Intro` call a `Speak` that it receives through an interface :: Only a call made through an interface is chosen at run time. Passing an interface value in is how Go code gets that behaviour.
- [ ] Embed `*Animal` instead of `Animal` :: A pointer changes what is shared, not which `Speak` gets called: `Animal`'s methods still only see the `Animal`.
```

## Interfaces: Small, Embedded, and Checked

```go
package main

import "fmt"

type Temp float64

func (t Temp) String() string { return fmt.Sprintf("%.1f°C", float64(t)) }

type Reader interface{ Read() string }
type Writer interface{ Write(s string) }

type ReadWriter interface {
    Reader // embedded interfaces: all their methods
    Writer
}

type Buffer struct{ data []string }

func (b *Buffer) Write(s string) { b.data = append(b.data, s) }
func (b *Buffer) Read() string {
    if len(b.data) == 0 {
        return ""
    }
    s := b.data[0]
    b.data = b.data[1:]
    return s
}

var _ ReadWriter = (*Buffer)(nil) // fails to compile if *Buffer ever stops fitting

func main() {
    fmt.Println(Temp(21.456))
    fmt.Printf("%v and %d\n", Temp(3), 7)

    var rw ReadWriter = &Buffer{}
    rw.Write("hello")
    rw.Write("world")
    fmt.Println(rw.Read(), rw.Read(), rw.Read() == "")
}
```

```output
21.5°C
3.0°C and 7
hello world true
```

**Walkthrough:**

- `fmt.Stringer` is the interface `interface{ String() string }`. Any value with that method is printed by `fmt` through it. `error` works the same way, with `Error() string`.
- An interface can embed other interfaces. `ReadWriter` asks for everything `Reader` and `Writer` ask for. The standard library builds `io.ReadWriter` this way from one-method interfaces.
- `var _ ReadWriter = (*Buffer)(nil)` creates nothing at run time. It makes the compiler confirm that `*Buffer` fits `ReadWriter`, next to the type rather than at some distant call.
- **Method sets.** `Buffer`'s methods have *pointer* receivers, so only `*Buffer` has them. That is why the code assigns `&Buffer{}`.

```check
Why does `var rw ReadWriter = Buffer{}` (without `&`) fail to compile?
- [ ] Structs can never satisfy interfaces; only pointers can :: `Temp` above is not a pointer and it satisfies `fmt.Stringer`. It's about the receivers.
- [x] `Read` and `Write` have pointer receivers, so they belong to `*Buffer`, not to `Buffer` :: A value stored in an interface can't be addressed, so Go can't call a pointer method on it. Value-receiver methods belong to both `T` and `*T`.
- [ ] `ReadWriter` embeds other interfaces, which makes it pointer-only :: Embedding interfaces only combines their method lists.
```

## Getting the Concrete Value Back: Assertions and Type Switches

```go
package main

import (
    "errors"
    "fmt"
)

type Temp float64

func (t Temp) String() string { return fmt.Sprintf("%.1f°C", float64(t)) }

func describe(v interface{}) string {
    switch x := v.(type) {
    case nil:
        return "nothing"
    case int:
        return fmt.Sprintf("int, doubled %d", x*2)
    case float64:
        return fmt.Sprintf("float64 %.2f", x)
    case error:
        return "error: " + x.Error()
    case fmt.Stringer:
        return "stringer: " + x.String()
    default:
        return fmt.Sprintf("something else: %T", x)
    }
}

func main() {
    fmt.Println(describe(21))
    fmt.Println(describe(2.5))
    fmt.Println(describe(Temp(5)))
    fmt.Println(describe(errors.New("disk full")))
    fmt.Println(describe(nil))
    fmt.Println(describe([]int{1}))

    var s fmt.Stringer = Temp(1)
    t, ok := s.(Temp)
    fmt.Println(t, ok)
    _, ok = s.(error)
    fmt.Println(ok)
}
```

```output
int, doubled 42
float64 2.50
stringer: 5.0°C
error: disk full
nothing
something else: []int
1.0°C true
false
```

**Walkthrough:**

- `v.(type)` is only allowed in a `switch`. In each `case`, `x` has that case's type, so `x*2` is integer maths and `x.Error()` is allowed.
- The cases are tried **in order**. `Temp(5)` is not matched by `case float64`: `Temp` is its own named type, even though it is stored as a float64. It reaches `case fmt.Stringer`. A value that is both an error and a Stringer would stop at `case error`, because that case comes first.
- `case nil` matches an interface holding nothing at all.
- Outside a switch, `s.(Temp)` asserts one type. The two-result form `t, ok := ...` never panics: `ok` is false and `t` is the zero value if the assertion fails. The one-result form panics on a wrong guess.
- You can assert to an *interface* too: `s.(error)` asks "does this value also have an `Error` method?"

## The nil Interface Trap

An interface value holds two things: a type and a value. It equals `nil` only when **both** are empty.

```go
package main

import "fmt"

type MyErr struct{ msg string }

func (e *MyErr) Error() string { return e.msg }

func find(ok bool) error {
    var e *MyErr // a nil pointer
    if !ok {
        e = &MyErr{"not found"}
    }
    return e // always a non-nil error!
}

func findFixed(ok bool) error {
    if !ok {
        return &MyErr{"not found"}
    }
    return nil
}

func main() {
    err := find(true)
    fmt.Println(err == nil)
    fmt.Printf("%T %v\n", err, err == (*MyErr)(nil))
    fmt.Println(findFixed(true) == nil)
}
```

```output
false
*main.MyErr true
true
```

**Walkthrough:**

- `find(true)` returns `e`, a nil `*MyErr`. Converting it to `error` makes an interface whose *type* is `*MyErr` and whose *value* is nil. Since the type part is set, the interface is not nil, and every `if err != nil` that sees it takes the error branch.
- `%T` shows the type the interface holds. Compared with a typed nil, `(*MyErr)(nil)`, it matches, which proves the pointer inside really is nil.
- The fix: return the literal `nil` on success, never a variable of a concrete error type that happens to be nil. The same applies to a nil slice or map of a type that has an `Error` method.

```check
`func check() error { var errs ValidationErrors; /* append problems */ return errs }`, where `ValidationErrors` is a slice type with an `Error()` method. What does a caller see when there were no problems?
- [ ] `nil`, because an empty slice is nil :: The slice is nil, but the `error` returned holds the type `ValidationErrors`, so it isn't equal to `nil`.
- [x] A non-nil `error`, so the caller reports a failure that didn't happen :: Put `if len(errs) == 0 { return nil }` before `return errs`, so that success returns an interface with nothing in it.
- [ ] A compile error :: It compiles fine, which is what makes the bug dangerous.
```

## Challenge: to_json

Write `func ToJSON(v interface{}) (string, error)`, a small JSON encoder built on a type switch:

- `nil` → `null`; `bool` → `true`/`false`; `int` → its digits;
- `float64` → `strconv.FormatFloat(x, 'f', -1, 64)` (so `3.0` gives `3`);
- `string` → `strconv.Quote(x)`;
- `[]interface{}` → `[a,b,c]` with each element encoded the same way, and no spaces;
- `map[string]interface{}` → `{"k":v,...}` with keys **sorted** and quoted;
- anything else that is a `fmt.Stringer` → its `String()` quoted;
- anything else → the error `unsupported type T`, where `T` is `%T` of the value. An unsupported value anywhere inside a slice or map makes the whole call fail with that error.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Start with `switch x := v.(type) { case nil: return "null", nil; case bool: return strconv.FormatBool(x), nil; ... }` and put `case fmt.Stringer:` after the concrete types.
---
For a slice, encode each element by calling `ToJSON` on it, return its error at once if there is one, and collect the strings; then `"[" + strings.Join(parts, ",") + "]"`.
---
For a map, copy the keys into a slice, `sort.Strings(keys)`, then build `strconv.Quote(k) + ":" + encoded` for each. The default case is `return "", fmt.Errorf("unsupported type %T", v)`.
```

```challenge
func ToJSON(v interface{}) (string, error) {
    panic("TODO")
}
```

```test
must := func(s string, err error) string { if err != nil { return "ERR " + err.Error() }; return s }
assert must(ToJSON(nil)) == "null" && must(ToJSON(true)) == "true" && must(ToJSON(-7)) == "-7" && must(ToJSON(2.5)) == "2.5" && must(ToJSON(3.0)) == "3"
assert must(ToJSON(`he said "hi"`)) == `"he said \"hi\""` && must(ToJSON("")) == `""`
assert must(ToJSON([]interface{}{1, "a", nil, []interface{}{true, false}})) == `[1,"a",null,[true,false]]` && must(ToJSON([]interface{}{})) == "[]"
assert must(ToJSON(map[string]interface{}{"b": 1, "a": []interface{}{}, "c": map[string]interface{}{"z": "q"}})) == `{"a":[],"b":1,"c":{"z":"q"}}`
assert must(ToJSON(1500*time.Millisecond)) == `"1.5s"` && must(ToJSON([]int{1})) == "ERR unsupported type []int"
assert must(ToJSON(map[string]interface{}{"ok": 1, "bad": []interface{}{2, make(chan int)}})) == "ERR unsupported type chan int" && must(ToJSON(struct{}{})) == "ERR unsupported type struct {}"
```

```solution
import (
    "fmt"
    "sort"
    "strconv"
    "strings"
)

func ToJSON(v interface{}) (string, error) {
    switch x := v.(type) {
    case nil:
        return "null", nil
    case bool:
        return strconv.FormatBool(x), nil
    case int:
        return strconv.Itoa(x), nil
    case float64:
        return strconv.FormatFloat(x, 'f', -1, 64), nil
    case string:
        return strconv.Quote(x), nil
    case []interface{}:
        parts := make([]string, 0, len(x))
        for _, e := range x {
            s, err := ToJSON(e)
            if err != nil {
                return "", err
            }
            parts = append(parts, s)
        }
        return "[" + strings.Join(parts, ",") + "]", nil
    case map[string]interface{}:
        keys := make([]string, 0, len(x))
        for k := range x {
            keys = append(keys, k)
        }
        sort.Strings(keys)
        parts := make([]string, 0, len(keys))
        for _, k := range keys {
            s, err := ToJSON(x[k])
            if err != nil {
                return "", err
            }
            parts = append(parts, strconv.Quote(k)+":"+s)
        }
        return "{" + strings.Join(parts, ",") + "}", nil
    case fmt.Stringer:
        return strconv.Quote(x.String()), nil
    default:
        return "", fmt.Errorf("unsupported type %T", v)
    }
}
```

## Challenge: audited_account

`Base` keeps a list of events. `Account` embeds it and **shadows** `Record` so every event it records ends with the balance. Write `Account`'s three methods:

- `Record(e string)` stores `e + " (balance N)"`, where N is the current balance, through `Base`'s `Record`;
- `Deposit(n int) error`: if `n <= 0`, record `rejected deposit N` and return the error `invalid amount`; otherwise add it and record `deposit N`;
- `Withdraw(n int) error`: if `n <= 0`, record `rejected withdraw N` and return `invalid amount`; if `n` is more than the balance, record `rejected withdraw N` and return `insufficient funds`; otherwise subtract it and record `withdraw N`.

Every event `Deposit` and `Withdraw` record goes through `Account.Record`, so it gets the balance after the change. `Events()` is promoted from `Base`: don't write it again.

```hint
Inside `Account.Record`, call the embedded one by name: `a.Base.Record(...)`. Calling `a.Record(...)` there would call itself forever.
---
`a.Record(fmt.Sprintf("deposit %d", n))` after changing the balance, so the suffix shows the new balance. `fmt.Sprintf("%s (balance %d)", e, a.Balance)` builds the suffix.
---
For the errors, `errors.New("invalid amount")` and `errors.New("insufficient funds")`. Check `n <= 0` before comparing with the balance.
```

```challenge
type Base struct {
    events []string
}

func (b *Base) Record(e string)  { b.events = append(b.events, e) }
func (b *Base) Events() []string { return b.events }

type Recorder interface {
    Record(e string)
    Events() []string
}

type Account struct {
    Base
    Balance int
}

func (a *Account) Record(e string) {
    panic("TODO")
}

func (a *Account) Deposit(n int) error {
    panic("TODO")
}

func (a *Account) Withdraw(n int) error {
    panic("TODO")
}
```

```test
assert func() bool { a := &Account{}; return a.Deposit(50) == nil && a.Withdraw(20) == nil && a.Balance == 30 && fmt.Sprint(a.Events()) == "[deposit 50 (balance 50) withdraw 20 (balance 30)]" }()
assert func() bool { a := &Account{}; err := a.Withdraw(500); return err != nil && err.Error() == "insufficient funds" && a.Balance == 0 && fmt.Sprint(a.Events()) == "[rejected withdraw 500 (balance 0)]" }()
assert func() bool { a := &Account{Balance: 10}; e1 := a.Deposit(0); e2 := a.Withdraw(-5); return e1 != nil && e1.Error() == "invalid amount" && e2 != nil && e2.Error() == "invalid amount" && a.Balance == 10 && fmt.Sprint(a.Events()) == "[rejected deposit 0 (balance 10) rejected withdraw -5 (balance 10)]" }()
assert func() bool { a := &Account{Balance: 5}; var r Recorder = a; r.Record("note"); a.Base.Record("raw"); return fmt.Sprint(r.Events()) == "[note (balance 5) raw]" }()
assert func() bool { a, b := &Account{}, &Account{}; a.Deposit(7); b.Deposit(1); return a.Withdraw(7) == nil && b.Withdraw(2) != nil && len(a.Events()) == 2 && len(b.Events()) == 2 && b.Balance == 1 }()
```

```solution
import (
    "errors"
    "fmt"
)

type Base struct {
    events []string
}

func (b *Base) Record(e string)  { b.events = append(b.events, e) }
func (b *Base) Events() []string { return b.events }

type Recorder interface {
    Record(e string)
    Events() []string
}

type Account struct {
    Base
    Balance int
}

func (a *Account) Record(e string) {
    a.Base.Record(fmt.Sprintf("%s (balance %d)", e, a.Balance))
}

func (a *Account) Deposit(n int) error {
    if n <= 0 {
        a.Record(fmt.Sprintf("rejected deposit %d", n))
        return errors.New("invalid amount")
    }
    a.Balance += n
    a.Record(fmt.Sprintf("deposit %d", n))
    return nil
}

func (a *Account) Withdraw(n int) error {
    if n <= 0 {
        a.Record(fmt.Sprintf("rejected withdraw %d", n))
        return errors.New("invalid amount")
    }
    if n > a.Balance {
        a.Record(fmt.Sprintf("rejected withdraw %d", n))
        return errors.New("insufficient funds")
    }
    a.Balance -= n
    a.Record(fmt.Sprintf("withdraw %d", n))
    return nil
}
```

## Challenge: validate_user

Write a validator that reports **every** problem at once, and returns a true `nil` when there are none.

- `FieldError.Error()` returns `field: reason`, for example `name: required`.
- `FieldErrors.Error()` joins its errors' messages with `"; "`.
- `Validate(u User) error` checks, in this order:
  - the name, with spaces trimmed, is empty → `name: required`;
  - the email does not contain exactly one `@` with something before and after it → `email: invalid`;
  - the age is below 0 or above 150 → `age: out of range`; otherwise, below 13 → `age: too young`.
- It returns the problems as a `FieldErrors`, or `nil` if there are none. A nil `FieldErrors` stored in an `error` is **not** nil.

```hint
`func (e FieldError) Error() string { return e.Field + ": " + e.Reason }`. For `FieldErrors`, collect each `e.Error()` into a `[]string` and `strings.Join(parts, "; ")`.
---
For the email: `strings.Count(u.Email, "@") == 1` and `i := strings.Index(u.Email, "@")` must be greater than 0 and less than `len(u.Email)-1`.
---
Finish with `if len(errs) == 0 { return nil }` and then `return errs`. Returning `errs` on its own is the trap from this level.
```

```challenge
type User struct {
    Name  string
    Email string
    Age   int
}

type FieldError struct {
    Field  string
    Reason string
}

func (e FieldError) Error() string {
    panic("TODO")
}

type FieldErrors []FieldError

func (es FieldErrors) Error() string {
    panic("TODO")
}

func Validate(u User) error {
    panic("TODO")
}
```

```test
assert Validate(User{"Ann", "ann@x.io", 30}) == nil && Validate(User{"Bo", "b@c", 13}) == nil && Validate(User{"Cy", "c@d.e", 150}) == nil
assert func() bool { err := Validate(User{"  ", "bad", -1}); return err != nil && err.Error() == "name: required; email: invalid; age: out of range" }()
assert func() bool { var fes FieldErrors; return errors.As(Validate(User{"Ann", "a@@b", 12}), &fes) && len(fes) == 2 && fes[0] == (FieldError{"email", "invalid"}) && fes[1].Reason == "too young" }()
assert Validate(User{"Ann", "@x", 20}).Error() == "email: invalid" && Validate(User{"Ann", "a@", 20}).Error() == "email: invalid" && Validate(User{"Ann", "ax", 151}).Error() == "email: invalid; age: out of range"
assert (FieldError{"zip", "too short"}).Error() == "zip: too short" && (FieldErrors{{"a", "b"}, {"c", "d"}}).Error() == "a: b; c: d"
```

```solution
import "strings"

type User struct {
    Name  string
    Email string
    Age   int
}

type FieldError struct {
    Field  string
    Reason string
}

func (e FieldError) Error() string {
    return e.Field + ": " + e.Reason
}

type FieldErrors []FieldError

func (es FieldErrors) Error() string {
    parts := make([]string, 0, len(es))
    for _, e := range es {
        parts = append(parts, e.Error())
    }
    return strings.Join(parts, "; ")
}

func Validate(u User) error {
    var errs FieldErrors
    if strings.TrimSpace(u.Name) == "" {
        errs = append(errs, FieldError{"name", "required"})
    }
    i := strings.Index(u.Email, "@")
    if strings.Count(u.Email, "@") != 1 || i <= 0 || i >= len(u.Email)-1 {
        errs = append(errs, FieldError{"email", "invalid"})
    }
    if u.Age < 0 || u.Age > 150 {
        errs = append(errs, FieldError{"age", "out of range"})
    } else if u.Age < 13 {
        errs = append(errs, FieldError{"age", "too young"})
    }
    if len(errs) == 0 {
        return nil
    }
    return errs
}
```
