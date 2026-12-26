---
series: rust-fundamentals
level: 3
title: Error Handling with Result
lang: rust
---

# Error Handling with Result

Rust has no exceptions. A function that can fail says so in its return type: it returns a `Result`, which is either `Ok(value)` or `Err(problem)`. The caller can't use the value without deciding what to do about the problem, so failures can't slip past unnoticed the way an uncaught exception or an unchecked error code can. This level covers `Result`, the `?` operator that keeps error handling short, your own error types, and when a **panic** (crashing on purpose) is the right call instead.

## Result: Failure in the Type

`Result` is an enum, like `Option` in Level 2: `enum Result<T, E> { Ok(T), Err(E) }`. `T` is the type of the value on success, `E` the type of the error.

```rust
fn parse_age(text: &str) -> Result<u8, String> {
    let n: i32 = match text.trim().parse() {
        Ok(n) => n,
        Err(_) => return Err(format!("'{}' is not a number", text)),
    };
    if n < 0 || n > 150 {
        return Err(format!("{} is out of range", n));
    }
    Ok(n as u8)
}

fn main() {
    for input in ["42", " 7 ", "abc", "-3", "200"] {
        match parse_age(input) {
            Ok(age) => println!("ok: {}", age),
            Err(e) => println!("error: {}", e),
        }
    }
}
```

```output
ok: 42
ok: 7
error: 'abc' is not a number
error: -3 is out of range
error: 200 is out of range
```

**Walkthrough:**

- `text.trim().parse()` turns text into a number. Which number type is decided by what the result is assigned to: here `let n: i32`. `parse` itself returns a `Result`, because the text might not be a number.
- The `match` takes the number out of `Ok(n)`, or, on `Err(_)`, leaves the function early with an error of our own. `_` ignores the original error value.
- The range check returns another error. On success the function ends with `Ok(n as u8)`. `as u8` converts the `i32` to a `u8` (0 to 255). That conversion would silently cut off bits for numbers out of range, which is why the range check comes first.
- The caller handles both outcomes with `match`. Forgetting to is not possible: `parse_age("42") + 1` doesn't compile, because a `Result<u8, String>` isn't a number.

## The Standard Library's Errors

```rust
fn main() {
    let good: Result<i32, std::num::ParseIntError> = "12".parse();
    let bad = "12x".parse::<i32>();
    println!("{:?}", good);
    println!("{:?}", bad);
    if let Err(e) = &bad {
        println!("{}", e);
    }
    println!("{:?}", "".parse::<i32>());
}
```

```output
Ok(12)
Err(ParseIntError { kind: InvalidDigit })
invalid digit found in string
Err(ParseIntError { kind: Empty })
```

**Walkthrough:** `parse::<i32>()` names the target type directly, with the `::<>` syntax (nicknamed "turbofish"), instead of through a variable's annotation. Its error type is `std::num::ParseIntError`, a struct that records which kind of problem occurred. Printing it with `{:?}` shows its structure for debugging; with `{}` it prints a message meant for people. Every well-made error type offers both.

```check
`let n: i32 = "5".parse();` doesn't compile. Why?
- [ ] `"5"` must be written `5` :: `parse` exists exactly to turn text into numbers.
- [x] `parse` returns a `Result<i32, ParseIntError>`, not an `i32`, so the number has to be taken out of `Ok` first :: For example `let n: i32 = "5".parse().unwrap();` (crash on bad text), or a `match`, or `?` (next section).
- [ ] `i32` can't be parsed; only `u32` can :: Every integer type can be parsed, negatives included.
```

## The ? Operator

Most functions that call fallible functions don't handle the error themselves: they pass it up to their caller. `?` does exactly that in one character.

```rust
use std::num::ParseIntError;

fn add_strs(a: &str, b: &str) -> Result<i32, ParseIntError> {
    let x: i32 = a.trim().parse()?; // on Err, return that Err from add_strs right now
    let y: i32 = b.trim().parse()?;
    Ok(x + y)
}

fn main() {
    println!("{:?}", add_strs("2", "40"));
    println!("{:?}", add_strs("2", "forty"));
}
```

```output
Ok(42)
Err(ParseIntError { kind: InvalidDigit })
```

**Walkthrough:** `expr?` means: if `expr` is `Ok(v)`, the whole expression is `v`; if it's `Err(e)`, return `Err(e)` from the current function immediately. It's short for

```text
match a.trim().parse() {
    Ok(v) => v,
    Err(e) => return Err(From::from(e)),
}
```

Two consequences:

- `?` can only be used inside a function that itself returns a `Result` (or an `Option`, where `?` passes `None` up). In a function returning `i32` it doesn't compile: there would be nowhere to send the error.
- The `From::from(e)` step converts the error into the function's own error type, if a conversion has been defined with `impl From<TheirError> for MyError`. That lets one function call several libraries and still return a single error type.

`use std::num::ParseIntError;` at the top brings the name into scope, so it can be written without its full path.

```check
Inside `fn total(a: &str) -> i32`, you write `let n: i32 = a.parse()?;`. What happens?
- [ ] It returns 0 on bad input :: `?` never invents a default value.
- [x] It doesn't compile: `?` needs the function to return a `Result` (or `Option`) to pass the error up in :: Change the return type to `Result<i32, ParseIntError>`, or handle the error right there with `match` or `unwrap_or`.
- [ ] It panics on bad input :: That's `unwrap()`. `?` returns the error; it never panics.
```

## Your Own Error Types

A `String` error is fine for quick programs, but callers can only print it. An enum lets them react to each kind of failure.

```rust
use std::fmt;

#[derive(Debug, PartialEq)]
enum PortError {
    MissingEquals(String),
    NotANumber(String),
    OutOfRange(u32),
}

impl fmt::Display for PortError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            PortError::MissingEquals(line) => write!(f, "no '=' in \"{}\"", line),
            PortError::NotANumber(v) => write!(f, "\"{}\" is not a number", v),
            PortError::OutOfRange(n) => write!(f, "{} is outside 1-65535", n),
        }
    }
}

fn parse_port(line: &str) -> Result<u16, PortError> {
    let (_key, value) = match line.split_once('=') {
        Some(parts) => parts,
        None => return Err(PortError::MissingEquals(line.to_string())),
    };
    let value = value.trim();
    let n: u32 = value.parse().map_err(|_| PortError::NotANumber(value.to_string()))?;
    if n == 0 || n > 65535 {
        return Err(PortError::OutOfRange(n));
    }
    Ok(n as u16)
}

fn main() {
    for line in ["port=8080", "port 8080", "port=http", "port=70000"] {
        match parse_port(line) {
            Ok(p) => println!("port {}", p),
            Err(e) => println!("error: {}", e),
        }
    }
    println!("{:?}", parse_port("port=0"));
}
```

```output
port 8080
error: no '=' in "port 8080"
error: "http" is not a number
error: 70000 is outside 1-65535
Err(OutOfRange(0))
```

**Walkthrough:**

- `impl fmt::Display for PortError` is what lets `{}` print the error. Implementing a trait, a set of methods a type promises to provide, is Level 4's subject; here the pattern is enough: one `fmt` method that `write!`s the message, much as `println!` would.
- `line.split_once('=')` returns `Some((before, after))` or `None`. The `match` turns `None` into our error.
- `value.parse().map_err(|_| PortError::NotANumber(value.to_string()))?` turns the library's error into ours, then `?` passes it up. `|_| ...` is a closure (Level 6) that ignores its argument, the `ParseIntError`, and builds a `PortError` instead.
- `value.to_string()` makes an owned `String` from the `&str`, so the error can keep the text after `line` is gone.
- Deriving `PartialEq` lets tests compare errors: `parse_port("port=0") == Err(PortError::OutOfRange(0))`.

## Panics: unwrap, expect, and When They're Right

```rust
fn main() {
    let v = vec![1, 2, 3];
    let first = v.first().expect("v was just built with three items");
    println!("{}", first);

    let fallback: i32 = "ten".parse().unwrap_or(0);
    println!("{}", fallback);

    let doubled = "21".parse::<i32>().map(|n| n * 2); // change the Ok value, keep any Err
    println!("{:?}", doubled);

    let checked = 250u8.checked_add(10); // None instead of overflowing
    println!("{:?}", checked);
}
```

```output
1
0
Ok(42)
None
```

**Walkthrough:** `.unwrap()` takes the value out of `Ok` or `Some` and panics otherwise; `.expect("why")` does the same with your message. A panic stops the program (or the current thread) with that message. Use them when failure would mean a bug in your own code, as with `first()` on a list you just filled, and write the reason in `expect` for whoever reads the crash. Use `Result` for anything that can legitimately go wrong: user input, files, the network, missing configuration. `.map(f)` changes the value inside `Ok` and leaves an `Err` untouched, and `unwrap_or(default)` swaps an error for a default.

```check
A command-line tool reads a port number from its config file. The file says `port=eighty`. What should the parsing function do?
- [ ] `unwrap()` and crash: the file is wrong :: A crash with "called `Result::unwrap()` on an `Err` value" tells the user nothing about the file. Config is outside input, so it gets a `Result`.
- [x] Return an `Err` describing the bad value, so `main` can print a clear message and exit :: Errors from outside the program are expected events: report them in plain words, with the value and where it came from.
- [ ] Use a default port silently :: Silently ignoring a broken setting hides the mistake; the user thinks their port is in use.
```

## Common Mistakes

- **`unwrap()` everywhere** "for now". Each one is a crash waiting for unusual input. Prefer `?` in functions that return `Result`.
- **Errors as plain `String`s in a library.** Callers can't tell kinds apart without comparing text. Use an enum.
- **Throwing away the cause.** `map_err(|_| ...)` is fine when your error says everything needed; otherwise keep the original inside your variant.
- **Changing state before checking everything.** If a function can fail halfway, check first and change afterwards, so an `Err` leaves things as they were.

**SE lens:** A function's signature in Rust is an honest contract: `-> Result<u16, PortError>` lists exactly how it can fail, and the compiler makes every caller decide. Compare a Java method that can throw any unchecked exception, or a C function whose error code is easy to ignore.

## Challenge: validator

Write `fn validate_username(name: &str) -> Result<String, UsernameError>`. Check these rules **in this order** and return the first one broken:

1. the length, in characters, must be 3 to 16: otherwise `TooShort` or `TooLong`;
2. the first character must not be a digit: `StartsWithDigit`;
3. every character must be an ASCII letter, an ASCII digit or `_`: otherwise `InvalidChar(c)` for the first character that isn't.

A valid name is returned in lower case: `validate_username("Ferris_1")` is `Ok("ferris_1")`. Spaces count as characters: they aren't trimmed.

Useful methods: `name.chars().count()`, `name.chars().next()` (an `Option<char>`), `c.is_ascii_digit()`, `c.is_ascii_alphanumeric()`, `name.to_lowercase()`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`let len = name.chars().count(); if len < 3 { return Err(UsernameError::TooShort); }`, and the same for more than 16. Count characters, not bytes: `"ééé"` is 3 characters but 6 bytes.
---
After the length check the name has at least one character, so `if name.chars().next().unwrap().is_ascii_digit()` is safe; that `unwrap` can't fail, which is exactly when `unwrap` is fine.
---
`for c in name.chars() { if !(c.is_ascii_alphanumeric() || c == '_') { return Err(UsernameError::InvalidChar(c)); } }`, then `Ok(name.to_lowercase())`.
```

```challenge
#[derive(Debug, PartialEq)]
enum UsernameError {
    TooShort,
    TooLong,
    StartsWithDigit,
    InvalidChar(char),
}

fn validate_username(name: &str) -> Result<String, UsernameError> {
    todo!()
}
```

```test
assert validate_username("Ferris_1") == Ok(String::from("ferris_1")) && validate_username("abc") == Ok(String::from("abc"))
assert validate_username("ab") == Err(UsernameError::TooShort) && validate_username("") == Err(UsernameError::TooShort) && validate_username("abcdefghijklmnopq") == Err(UsernameError::TooLong)
assert validate_username("1abc") == Err(UsernameError::StartsWithDigit) && validate_username("9-x") == Err(UsernameError::StartsWithDigit)
assert validate_username("bad name") == Err(UsernameError::InvalidChar(' ')) && validate_username("a-b!c") == Err(UsernameError::InvalidChar('-'))
assert validate_username("ééé") == Err(UsernameError::InvalidChar('é')) && validate_username("éé") == Err(UsernameError::TooShort) && validate_username("ABCDEFGHIJKLMNOP") == Ok(String::from("abcdefghijklmnop"))
```

```solution
#[derive(Debug, PartialEq)]
enum UsernameError {
    TooShort,
    TooLong,
    StartsWithDigit,
    InvalidChar(char),
}

fn validate_username(name: &str) -> Result<String, UsernameError> {
    let len = name.chars().count();
    if len < 3 {
        return Err(UsernameError::TooShort);
    }
    if len > 16 {
        return Err(UsernameError::TooLong);
    }
    if name.chars().next().unwrap().is_ascii_digit() {
        return Err(UsernameError::StartsWithDigit);
    }
    for c in name.chars() {
        if !(c.is_ascii_alphanumeric() || c == '_') {
            return Err(UsernameError::InvalidChar(c));
        }
    }
    Ok(name.to_lowercase())
}
```

## Challenge: sum_csv

Write `fn sum_csv(line: &str) -> Result<i64, String>` that adds up comma-separated whole numbers:

- spaces around each number are ignored: `sum_csv("1, 2 ,3")` is `Ok(6)`;
- a line with nothing but spaces, or nothing at all, is `Ok(0)`;
- the first part that isn't a number gives `Err` with the text `bad number: 'PART'`, where PART is that part with its spaces trimmed: `sum_csv("1,x,3")` is `Err("bad number: 'x'")`, and an empty part between commas gives `Err("bad number: ''")`.

Use `?` with `map_err` for the parse.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Handle the empty line first: `if line.trim().is_empty() { return Ok(0); }`.
---
`for part in line.split(',') { let part = part.trim(); ... }` visits each piece.
---
`total += part.parse::<i64>().map_err(|_| format!("bad number: '{}'", part))?;`
```

```challenge
fn sum_csv(line: &str) -> Result<i64, String> {
    todo!()
}
```

```test
assert sum_csv("1, 2 ,3") == Ok(6) && sum_csv("42") == Ok(42)
assert sum_csv("") == Ok(0) && sum_csv("   ") == Ok(0)
assert sum_csv("1,x,3") == Err(String::from("bad number: 'x'")) && sum_csv("1,,3") == Err(String::from("bad number: ''"))
assert sum_csv("-5, 10, -5") == Ok(0) && sum_csv("9000000000, 1") == Ok(9000000001)
assert sum_csv("1, 2, three, four") == Err(String::from("bad number: 'three'")) && sum_csv("4,") == Err(String::from("bad number: ''"))
```

```solution
fn sum_csv(line: &str) -> Result<i64, String> {
    if line.trim().is_empty() {
        return Ok(0);
    }
    let mut total = 0;
    for part in line.split(',') {
        let part = part.trim();
        total += part.parse::<i64>().map_err(|_| format!("bad number: '{}'", part))?;
    }
    Ok(total)
}
```

## Challenge: bank_transfer

Write `fn transfer(balances: &mut Vec<u64>, from: usize, to: usize, amount: u64) -> Result<(), BankError>` that moves `amount` from account `from` to account `to` (accounts are positions in `balances`). Return the first problem found, checking in this order:

1. `NoSuchAccount(i)` if `from` or `to` isn't a position in the list (check `from` first);
2. `SameAccount` if `from == to`;
3. `ZeroAmount` if `amount` is 0;
4. `InsufficientFunds { needed, available }` if the `from` account holds less than `amount`.

On any error, **no balance changes**. On success, return `Ok(())`: `()` is "nothing", so `Ok(())` means "it worked, and there's no value to report".

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`if from >= balances.len() { return Err(BankError::NoSuchAccount(from)); }`, then the same for `to`.
---
Read the balance into a variable before changing anything: `let available = balances[from]; if available < amount { return Err(BankError::InsufficientFunds { needed: amount, available }); }`.
---
Only when every check has passed: `balances[from] -= amount; balances[to] += amount; Ok(())`.
```

```challenge
#[derive(Debug, PartialEq)]
enum BankError {
    NoSuchAccount(usize),
    SameAccount,
    ZeroAmount,
    InsufficientFunds { needed: u64, available: u64 },
}

fn transfer(balances: &mut Vec<u64>, from: usize, to: usize, amount: u64) -> Result<(), BankError> {
    todo!()
}
```

```test
assert { let mut b = vec![100, 50]; transfer(&mut b, 0, 1, 30) == Ok(()) && b == vec![70, 80] }
assert { let mut b = vec![100, 50]; transfer(&mut b, 1, 0, 80) == Err(BankError::InsufficientFunds { needed: 80, available: 50 }) && b == vec![100, 50] }
assert { let mut b = vec![10, 20]; transfer(&mut b, 2, 0, 5) == Err(BankError::NoSuchAccount(2)) && transfer(&mut b, 0, 7, 5) == Err(BankError::NoSuchAccount(7)) && transfer(&mut b, 9, 8, 0) == Err(BankError::NoSuchAccount(9)) && b == vec![10, 20] }
assert { let mut b = vec![10, 20]; transfer(&mut b, 1, 1, 5) == Err(BankError::SameAccount) && transfer(&mut b, 0, 1, 0) == Err(BankError::ZeroAmount) && transfer(&mut b, 0, 0, 0) == Err(BankError::SameAccount) && b == vec![10, 20] }
assert { let mut b = vec![5, 0, 0]; let r1 = transfer(&mut b, 0, 2, 5); let r2 = transfer(&mut b, 2, 1, 5); r1 == Ok(()) && r2 == Ok(()) && b == vec![0, 5, 0] }
```

```solution
#[derive(Debug, PartialEq)]
enum BankError {
    NoSuchAccount(usize),
    SameAccount,
    ZeroAmount,
    InsufficientFunds { needed: u64, available: u64 },
}

fn transfer(balances: &mut Vec<u64>, from: usize, to: usize, amount: u64) -> Result<(), BankError> {
    if from >= balances.len() {
        return Err(BankError::NoSuchAccount(from));
    }
    if to >= balances.len() {
        return Err(BankError::NoSuchAccount(to));
    }
    if from == to {
        return Err(BankError::SameAccount);
    }
    if amount == 0 {
        return Err(BankError::ZeroAmount);
    }
    let available = balances[from];
    if available < amount {
        return Err(BankError::InsufficientFunds { needed: amount, available });
    }
    balances[from] -= amount;
    balances[to] += amount;
    Ok(())
}
```
