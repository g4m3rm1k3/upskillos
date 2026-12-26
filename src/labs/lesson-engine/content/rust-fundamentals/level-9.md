---
series: rust-fundamentals
level: 9
title: Modules, Tests and a Capstone
lang: rust
---

# Modules, Tests and a Capstone

Real Rust programs are split into **modules**, and each module decides what the rest of the program may see. That isn't only tidiness: when a struct's fields are private, only its own module can change them, so the rules that keep the struct valid can be checked in one place. Rust also has testing built in: functions marked `#[test]` sit beside the code they check and run with one command. This last level covers both, then pulls the whole course together in three capstone challenges: a type that can't be built in an invalid state, a command parser, and an inventory system.

## Modules and Privacy

```rust
mod bank {
    pub struct Account {
        owner: String, // private: only code inside `bank` can see it
        balance: u64,
    }

    impl Account {
        pub fn open(owner: &str) -> Account {
            Account { owner: owner.to_string(), balance: 0 }
        }

        pub fn deposit(&mut self, amount: u64) {
            self.balance += amount;
        }

        pub fn withdraw(&mut self, amount: u64) -> Result<(), String> {
            if amount > self.balance {
                return Err(format!("only {} available", self.balance));
            }
            self.balance -= amount;
            Ok(())
        }

        pub fn balance(&self) -> u64 {
            self.balance
        }

        pub fn owner(&self) -> &str {
            &self.owner
        }
    }
}

use bank::Account;

fn main() {
    let mut acct = Account::open("Ada");
    acct.deposit(50);
    println!("{:?}", acct.withdraw(80));
    acct.withdraw(20).unwrap();
    println!("{} has {}", acct.owner(), acct.balance());
}
```

```output
Err("only 50 available")
Ada has 30
```

**Walkthrough:**

- `mod bank { ... }` creates a module, a named space for items. Everything inside is **private by default**: visible inside `bank` (and modules nested in it), invisible outside.
- `pub` makes an item visible to the parent module. `pub struct Account` makes the type visible, but its fields stay private unless marked `pub` one by one.
- So outside `bank`, `acct.balance = 1_000_000;` doesn't compile: `error[E0616]: field balance of struct Account is private`. The only ways to change a balance are `deposit` and `withdraw`, and `withdraw` refuses to overdraw. "A balance never goes below zero" is now guaranteed by six lines of code instead of by every caller remembering.
- Private fields also mean outside code can't build an `Account { ... }` directly; it has to call `Account::open`.
- `use bank::Account;` brings the name into scope, so it can be written without `bank::`.

```check
`Account`'s fields are private. Which of these compiles in `main`?
- [ ] `let a = bank::Account { owner: String::from("x"), balance: 5 };` :: Building a struct literal needs every field to be visible, and these are private.
- [x] `let a = bank::Account::open("x");` :: `open` is `pub`, and it's inside `bank`, where the fields are visible.
- [ ] `println!("{}", a.balance);` :: Reading a private field is refused too; use the `balance()` method.
```

## Paths, Nesting and Files

```rust
mod shapes {
    const SCALE: f64 = 3.0; // private to shapes, but visible to modules inside it

    pub mod circle {
        pub fn area(r: f64) -> f64 {
            super::SCALE * r * r // super: the parent module
        }
    }

    pub mod square {
        pub fn area(side: f64) -> f64 {
            side * side
        }
    }
}

use shapes::{circle, square};

fn main() {
    println!("{}", circle::area(2.0));
    println!("{}", square::area(2.0));
    println!("{}", crate::shapes::square::area(3.0)); // crate: the root of this program
}
```

```output
12
4
9
```

**Walkthrough:** Modules nest. A path names an item through them: `shapes::circle::area`. `super::` starts from the parent module, `crate::` from the top of the program, the **crate root**. A child module can see its ancestors' private items (`circle` reads `SCALE`), but a parent can't see its children's private ones.

In a real project each module usually lives in its own file. Writing `mod bank;` (with a semicolon, no body) in `src/main.rs` tells the compiler to read the module from `src/bank.rs`:

```text
my_shop/
├── Cargo.toml        name, version, dependencies (crates from crates.io)
└── src/
    ├── main.rs       mod bank;  mod inventory;  fn main() { ... }
    ├── bank.rs       the contents of `mod bank`
    └── inventory.rs  the contents of `mod inventory`
```

`cargo new my_shop` creates this layout, `cargo run` builds and runs it, and `cargo add <crate>` adds a dependency from crates.io to `Cargo.toml`.

## Tests Live Beside the Code

```rust
pub fn add(a: i32, b: i32) -> i32 {
    a + b
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_positive_numbers() {
        assert_eq!(add(2, 3), 5);
    }

    #[test]
    fn adds_negative_numbers() {
        assert_eq!(add(-2, -3), -6); // a deliberate mistake: -2 + -3 is -5
    }

    #[test]
    #[should_panic(expected = "attempt to add with overflow")]
    fn overflow_panics_in_debug_builds() {
        add(i32::MAX, 1);
    }
}

fn main() {}
```

`cargo test` compiles the tests and runs every `#[test]` function. Here is its report for the code above:

```text
running 3 tests
test tests::adds_positive_numbers ... ok
test tests::adds_negative_numbers ... FAILED
test tests::overflow_panics_in_debug_builds - should panic ... ok

---- tests::adds_negative_numbers stdout ----
assertion `left == right` failed
  left: -5
 right: -6

test result: FAILED. 2 passed; 1 failed; 0 ignored; 0 measured; 0 filtered out
```

**Walkthrough:**

- `#[cfg(test)]` compiles the `tests` module only for `cargo test`, so tests add nothing to the real program. Being a child module, `tests` can reach private functions of its parent: `use super::*;` brings them all in.
- Each `#[test]` function passes if it returns normally and fails if it panics. `assert_eq!(left, right)` panics with both values when they differ, which is why the report says `left: -5, right: -6`: the mistake is in the test's expected value, and the report makes that easy to see.
- `#[should_panic(expected = "...")]` passes only if the function panics with a message containing that text.
- The same `assert!`, `assert_eq!` and `assert_ne!` macros work anywhere, not only in tests:

```rust
fn main() {
    let v = vec![1, 2, 3];
    assert_eq!(v.len(), 3);
    assert!(v.contains(&2), "v should contain 2, but it is {:?}", v);
    assert_ne!(v[0], v[2]);
    println!("all checks passed");
}
```

```output
all checks passed
```

The **▶ Run Tests** button in these lessons works the same way: each line of a challenge's tests is an assertion, run separately and reported as passed or failed.

```check
Why do Rust's unit tests usually live in a `mod tests` inside the same file as the code?
- [ ] Rust can't run tests from other files :: Tests in a top-level `tests/` folder are supported too; they test the crate's public interface from outside.
- [x] A child module can see its parent's private items, so tests can check private helper functions, and `#[cfg(test)]` keeps them out of the real build :: Integration tests in `tests/` complement them by using only the public interface, as a real user of the crate would.
- [ ] Tests must be compiled into the program to run :: `#[cfg(test)]` exists precisely to leave them out of the normal build.
```

## Putting It Together

The three capstone challenges use almost everything in the course:

- **module_privacy**: a module with private fields, so an invalid value can't exist (levels 2, 9).
- **parse_commands**: turning text into an enum, with `Result` and clear errors (levels 2, 3, 5).
- **inventory_system**: a `HashMap` of structs behind methods that return `Result`, with sorted reports (levels 1, 3, 5, 6).

**SE lens:** Privacy plus tests is how large Rust codebases stay correct: each module promises a small public interface, keeps the rules that make its data valid inside, and proves its behaviour with tests next to the code. A change inside a module can't break callers as long as its public functions and tests still agree.

## Challenge: module_privacy

Complete the module `limits` so that a `Percent` always holds a whole number from 0 to 100, whatever code outside the module does:

- `Percent::new(v)` returns `Some(Percent)` for `v` from 0 to 100 and `None` otherwise (the input is an `i32`, so negative numbers can arrive);
- `value()` returns the number;
- `add(other)` returns a new `Percent` with the sum, capped at 100;
- `of(amount)` returns that percentage of `amount`, rounded down: `Percent::new(25).unwrap().of(200)` is `50`.

The field is private, so `Percent(150)` can't be written outside the module: `new` is the only way in, and its check is the whole guarantee.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`new`: `if (0..=100).contains(&v) { Some(Percent(v as u8)) } else { None }`. The range check comes first, so the `as u8` conversion can't cut anything off.
---
`add`: the sum of two values up to 100 fits in a `u8` (at most 200), so `Percent((self.0 + other.0).min(100))`.
---
`of`: multiply in a wider type to avoid overflow: `amount * self.0 as u64 / 100`. Multiplying before dividing keeps the precision.
```

```challenge
mod limits {
    #[derive(Debug, Clone, Copy, PartialEq)]
    pub struct Percent(u8);

    impl Percent {
        pub fn new(v: i32) -> Option<Percent> {
            todo!()
        }

        pub fn value(&self) -> u8 {
            todo!()
        }

        pub fn add(self, other: Percent) -> Percent {
            todo!()
        }

        pub fn of(&self, amount: u64) -> u64 {
            todo!()
        }
    }
}
```

```test
use limits::Percent;
assert Percent::new(0).is_some() && Percent::new(100).map(|p| p.value()) == Some(100) && Percent::new(42).unwrap().value() == 42
assert Percent::new(101).is_none() && Percent::new(-1).is_none() && Percent::new(256).is_none() && Percent::new(i32::MIN).is_none()
assert Percent::new(60).unwrap().add(Percent::new(70).unwrap()).value() == 100 && Percent::new(20).unwrap().add(Percent::new(30).unwrap()).value() == 50
assert Percent::new(25).unwrap().of(200) == 50 && Percent::new(33).unwrap().of(10) == 3 && Percent::new(0).unwrap().of(999) == 0
assert Percent::new(100).unwrap().of(u64::MAX / 100) == u64::MAX / 100 && Percent::new(100).unwrap().add(Percent::new(100).unwrap()) == Percent::new(100).unwrap()
```

```solution
mod limits {
    #[derive(Debug, Clone, Copy, PartialEq)]
    pub struct Percent(u8);

    impl Percent {
        pub fn new(v: i32) -> Option<Percent> {
            if (0..=100).contains(&v) {
                Some(Percent(v as u8))
            } else {
                None
            }
        }

        pub fn value(&self) -> u8 {
            self.0
        }

        pub fn add(self, other: Percent) -> Percent {
            Percent((self.0 + other.0).min(100))
        }

        pub fn of(&self, amount: u64) -> u64 {
            amount * self.0 as u64 / 100
        }
    }
}
```

## Challenge: parse_commands

Write `fn parse_command(line: &str) -> Result<Command, String>` for a small shop's command line. Words are separated by whitespace; the command word is case-insensitive; item names are stored in lower case.

| Input | Result |
|---|---|
| `add NAME QTY PRICE` | `Command::Add { name, qty, price_cents }` |
| `sell NAME QTY` | `Command::Sell { name, qty }` |
| `restock NAME QTY` | `Command::Restock { name, qty }` |
| `report` | `Command::Report` |

Errors, checked in this order:

1. a line with no words: `"empty command"`;
2. an unknown command word: `"unknown command: WORD"`, with the word as typed;
3. the wrong number of words: `"usage: add NAME QTY PRICE"`, `"usage: sell NAME QTY"`, `"usage: restock NAME QTY"` or `"usage: report"`;
4. a quantity or price that isn't a whole number of the right type (`u32` for quantities, `u64` for prices): `"bad number: TEXT"`;
5. a quantity of 0: `"quantity must be positive"`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`let words: Vec<&str> = line.split_whitespace().collect();` then `let first = match words.first() { Some(w) => *w, None => return Err(String::from("empty command")) };`.
---
`match first.to_lowercase().as_str() { "add" => ..., "sell" => ..., "restock" => ..., "report" => ..., _ => Err(format!("unknown command: {}", first)) }`. Inside each arm, check `words.len()` first.
---
Two small helpers keep the arms short: `fn qty(text: &str) -> Result<u32, String> { let n: u32 = text.parse().map_err(|_| format!("bad number: {}", text))?; if n == 0 { Err(String::from("quantity must be positive")) } else { Ok(n) } }`, and a similar one for the price without the zero check.
```

```challenge
#[derive(Debug, PartialEq)]
enum Command {
    Add { name: String, qty: u32, price_cents: u64 },
    Sell { name: String, qty: u32 },
    Restock { name: String, qty: u32 },
    Report,
}

fn parse_command(line: &str) -> Result<Command, String> {
    todo!()
}
```

```test
fn err(s: &str) -> Result<Command, String> { Err(s.to_string()) }
assert parse_command("add Apple 3 120") == Ok(Command::Add { name: String::from("apple"), qty: 3, price_cents: 120 }) && parse_command("  SELL  pear 2 ") == Ok(Command::Sell { name: String::from("pear"), qty: 2 })
assert parse_command("restock kiwi 10") == Ok(Command::Restock { name: String::from("kiwi"), qty: 10 }) && parse_command("Report") == Ok(Command::Report)
assert parse_command("") == err("empty command") && parse_command("   ") == err("empty command") && parse_command("Buy x 1") == err("unknown command: Buy")
assert parse_command("add apple 3") == err("usage: add NAME QTY PRICE") && parse_command("sell pear") == err("usage: sell NAME QTY") && parse_command("report now") == err("usage: report") && parse_command("restock a b c") == err("usage: restock NAME QTY")
assert parse_command("sell pear two") == err("bad number: two") && parse_command("add fig 1 -5") == err("bad number: -5") && parse_command("sell pear 0") == err("quantity must be positive") && parse_command("add fig 0 x") == err("bad number: x")
```

```solution
#[derive(Debug, PartialEq)]
enum Command {
    Add { name: String, qty: u32, price_cents: u64 },
    Sell { name: String, qty: u32 },
    Restock { name: String, qty: u32 },
    Report,
}

fn number<T: std::str::FromStr>(text: &str) -> Result<T, String> {
    text.parse().map_err(|_| format!("bad number: {}", text))
}

fn quantity(n: u32) -> Result<u32, String> {
    if n == 0 {
        Err(String::from("quantity must be positive"))
    } else {
        Ok(n)
    }
}

fn parse_command(line: &str) -> Result<Command, String> {
    let words: Vec<&str> = line.split_whitespace().collect();
    let first = match words.first() {
        Some(w) => *w,
        None => return Err(String::from("empty command")),
    };
    match first.to_lowercase().as_str() {
        "add" => {
            if words.len() != 4 {
                return Err(String::from("usage: add NAME QTY PRICE"));
            }
            let qty: u32 = number(words[2])?;
            let price_cents: u64 = number(words[3])?;
            Ok(Command::Add { name: words[1].to_lowercase(), qty: quantity(qty)?, price_cents })
        }
        "sell" | "restock" => {
            let is_sell = first.eq_ignore_ascii_case("sell");
            if words.len() != 3 {
                return Err(String::from(if is_sell { "usage: sell NAME QTY" } else { "usage: restock NAME QTY" }));
            }
            let qty = quantity(number(words[2])?)?;
            let name = words[1].to_lowercase();
            Ok(if is_sell { Command::Sell { name, qty } } else { Command::Restock { name, qty } })
        }
        "report" => {
            if words.len() != 1 {
                return Err(String::from("usage: report"));
            }
            Ok(Command::Report)
        }
        _ => Err(format!("unknown command: {}", first)),
    }
}
```

## Challenge: inventory_system

Build the shop's `Inventory`. Item names are case-insensitive: store them in lower case, and look them up in lower case.

- `add(name, qty, price_cents)` adds a new item; an existing name gives `Err(InvError::Duplicate(name))`, with the stored lower-case name.
- `restock(name, qty)` adds to an item's quantity and returns the new quantity; a missing item gives `Err(InvError::NotFound(name))`.
- `sell(name, qty)` removes stock and returns the total price in cents (qty × price); a missing item gives `NotFound`, and too little stock gives `Insufficient { name, available }` **without changing anything**.
- `total_value()` is the sum of quantity × price over all items.
- `low_stock(threshold)` lists the names of items whose quantity is at most `threshold`, sorted A to Z.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Start each method with `let key = name.to_lowercase();`. For `add`: `if self.items.contains_key(&key) { return Err(InvError::Duplicate(key)); }`, then insert an `Item`.
---
`sell`: `let item = self.items.get_mut(&key).ok_or_else(|| InvError::NotFound(key.clone()))?;` gives a `&mut Item`. Check `item.qty < qty` and return `Insufficient` before subtracting.
---
`total_value`: `self.items.values().map(|i| i.qty as u64 * i.price_cents).sum()`. `low_stock`: filter the entries, map to the names, collect into a `Vec<String>`, then `sort()` it, since a `HashMap` has no order.
```

```challenge
use std::collections::HashMap;

#[derive(Debug, PartialEq)]
enum InvError {
    Duplicate(String),
    NotFound(String),
    Insufficient { name: String, available: u32 },
}

struct Item {
    qty: u32,
    price_cents: u64,
}

struct Inventory {
    items: HashMap<String, Item>,
}

impl Inventory {
    fn new() -> Inventory {
        Inventory { items: HashMap::new() }
    }

    fn add(&mut self, name: &str, qty: u32, price_cents: u64) -> Result<(), InvError> {
        todo!()
    }

    fn restock(&mut self, name: &str, qty: u32) -> Result<u32, InvError> {
        todo!()
    }

    fn sell(&mut self, name: &str, qty: u32) -> Result<u64, InvError> {
        todo!()
    }

    fn total_value(&self) -> u64 {
        todo!()
    }

    fn low_stock(&self, threshold: u32) -> Vec<String> {
        todo!()
    }
}
```

```test
fn shop() -> Inventory { let mut s = Inventory::new(); s.add("Apple", 10, 50).unwrap(); s.add("pear", 2, 120).unwrap(); s.add("Fig", 0, 300).unwrap(); s }
assert { let mut s = shop(); s.add("APPLE", 1, 1) == Err(InvError::Duplicate(String::from("apple"))) && s.total_value() == 740 }
assert { let mut s = shop(); s.restock("Pear", 3) == Ok(5) && s.restock("kiwi", 1) == Err(InvError::NotFound(String::from("kiwi"))) && s.total_value() == 1100 }
assert { let mut s = shop(); s.sell("apple", 4) == Ok(200) && s.sell("APPLE", 6) == Ok(300) && s.sell("apple", 1) == Err(InvError::Insufficient { name: String::from("apple"), available: 0 }) }
assert { let mut s = shop(); s.sell("pear", 3) == Err(InvError::Insufficient { name: String::from("pear"), available: 2 }) && s.total_value() == 740 && s.sell("plum", 1) == Err(InvError::NotFound(String::from("plum"))) }
assert { let mut s = shop(); s.add("banana", 5, 10).unwrap(); s.low_stock(2) == vec!["fig", "pear"] && s.low_stock(5) == vec!["banana", "fig", "pear"] && Inventory::new().low_stock(10).is_empty() && Inventory::new().total_value() == 0 }
```

```solution
use std::collections::HashMap;

#[derive(Debug, PartialEq)]
enum InvError {
    Duplicate(String),
    NotFound(String),
    Insufficient { name: String, available: u32 },
}

struct Item {
    qty: u32,
    price_cents: u64,
}

struct Inventory {
    items: HashMap<String, Item>,
}

impl Inventory {
    fn new() -> Inventory {
        Inventory { items: HashMap::new() }
    }

    fn add(&mut self, name: &str, qty: u32, price_cents: u64) -> Result<(), InvError> {
        let key = name.to_lowercase();
        if self.items.contains_key(&key) {
            return Err(InvError::Duplicate(key));
        }
        self.items.insert(key, Item { qty, price_cents });
        Ok(())
    }

    fn restock(&mut self, name: &str, qty: u32) -> Result<u32, InvError> {
        let key = name.to_lowercase();
        let item = self.items.get_mut(&key).ok_or_else(|| InvError::NotFound(key.clone()))?;
        item.qty += qty;
        Ok(item.qty)
    }

    fn sell(&mut self, name: &str, qty: u32) -> Result<u64, InvError> {
        let key = name.to_lowercase();
        let item = self.items.get_mut(&key).ok_or_else(|| InvError::NotFound(key.clone()))?;
        if item.qty < qty {
            return Err(InvError::Insufficient { name: key, available: item.qty });
        }
        item.qty -= qty;
        Ok(qty as u64 * item.price_cents)
    }

    fn total_value(&self) -> u64 {
        self.items.values().map(|i| i.qty as u64 * i.price_cents).sum()
    }

    fn low_stock(&self, threshold: u32) -> Vec<String> {
        let mut names: Vec<String> = self
            .items
            .iter()
            .filter(|(_, item)| item.qty <= threshold)
            .map(|(name, _)| name.clone())
            .collect();
        names.sort();
        names
    }
}
```
