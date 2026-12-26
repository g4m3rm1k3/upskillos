---
series: rust-fundamentals
level: 4
title: Traits and Generics
lang: rust
---

# Traits and Generics

A **trait** names a set of methods that different types can provide: "anything that can describe itself", "anything with an area". A **generic** function or type works for many types at once, and a trait **bound** says which abilities those types must have. Together they replace both inheritance and interfaces from other languages, and the compiler turns generic code into fast, type-specific code. This level covers defining and implementing traits, default methods, generics with bounds, the two ways of calling through a trait (static and dynamic), and the standard traits every Rust type is expected to know.

## Defining and Implementing a Trait

```rust
trait Describe {
    fn name(&self) -> String; // required: every implementer must write it

    fn describe(&self) -> String { // provided: a default that implementers may replace
        format!("This is {}.", self.name())
    }
}

struct Dog;

struct Robot {
    model: u32,
}

impl Describe for Dog {
    fn name(&self) -> String {
        String::from("a dog")
    }
}

impl Describe for Robot {
    fn name(&self) -> String {
        format!("robot #{}", self.model)
    }

    fn describe(&self) -> String { // replaces the default
        format!("BEEP. I AM {}.", self.name().to_uppercase())
    }
}

fn main() {
    println!("{}", Dog.describe());
    println!("{}", Robot { model: 7 }.describe());
}
```

```output
This is a dog.
BEEP. I AM ROBOT #7.
```

**Walkthrough:**

- `trait Describe { ... }` lists method signatures. `name` has no body, so every type that implements the trait must supply one. `describe` has a body, a **default method**, and it's written in terms of `name`: implementers get it for free.
- `impl Describe for Dog { ... }` is the promise "a `Dog` can do everything `Describe` asks". If a required method is missing, it doesn't compile. `Robot` also replaces the default `describe`.
- `struct Dog;` is a struct with no fields. Its only value is written `Dog`.
- There is no inheritance: `Dog` and `Robot` share behaviour by implementing the same trait, not by descending from a common parent class. A type can implement any number of traits, including traits from the standard library and from other crates (Rust's packages).

## Generic Functions and Trait Bounds

```rust
use std::fmt::Display;

fn largest<T: PartialOrd + Copy>(items: &[T]) -> Option<T> {
    let mut best = *items.first()?; // ? on an Option: return None if the slice is empty
    for &item in items {
        if item > best {
            best = item;
        }
    }
    Some(best)
}

fn show_all<T: Display>(items: &[T]) -> String {
    let mut out = String::new();
    for item in items {
        out.push_str(&format!("<{}>", item));
    }
    out
}

fn main() {
    println!("{:?}", largest(&[3, 9, 2]));
    println!("{:?}", largest(&[1.5, -2.0]));
    println!("{:?}", largest(&['x', 'b', 'q']));
    println!("{:?}", largest::<i32>(&[]));
    println!("{}", show_all(&["a", "b"]));
    println!("{}", show_all(&[10, 20, 30]));
}
```

```output
Some(9)
Some(1.5)
Some('x')
None
<a><b>
<10><20><30>
```

**Walkthrough:**

- `fn largest<T: PartialOrd + Copy>` declares a **type parameter** `T` with two bounds. `PartialOrd` is the standard trait behind `<` and `>`, so `item > best` is allowed. `Copy` allows copying items out of the slice into `best`. Without the bounds the body wouldn't compile: Rust checks a generic function once, against its bounds, not separately for every type it's later called with.
- `*items.first()?` uses `?` on an `Option`: `first()` returns `None` for an empty slice, and `?` returns that `None` from `largest` straight away.
- `for &item in items` takes each `&T` apart with the pattern `&item`, which copies the value out (allowed because `T: Copy`).
- The compiler makes a separate copy of `largest` for each type it's used with (`i32`, `f64`, `char`), called **monomorphization**. Generic code therefore runs as fast as hand-written code for each type.
- `largest::<i32>(&[])` names `T` explicitly, because an empty list gives Rust nothing to infer it from.

```check
You remove `+ Copy` from `largest`'s bounds. What happens?
- [ ] Nothing: the bound was only documentation :: Bounds are enforced. Rust checks the body against them.
- [x] It stops compiling: `*items.first()?` and `for &item` copy values out of a borrowed slice, and without `Copy` that's a move out of borrowed data :: You could instead return a reference, `Option<&T>`, which works for every `T: PartialOrd`, including `String`.
- [ ] It compiles, but only works for numbers :: Rust doesn't guess which types will be used; it checks the function once, against the bounds.
```

## Static and Dynamic Dispatch

There are two ways to accept "any type that implements a trait".

```rust
trait Shape {
    fn area(&self) -> f64;
    fn name(&self) -> String;
}

struct Square(f64);
struct Circle(f64);

impl Shape for Square {
    fn area(&self) -> f64 { self.0 * self.0 }
    fn name(&self) -> String { format!("square {}", self.0) }
}

impl Shape for Circle {
    fn area(&self) -> f64 { std::f64::consts::PI * self.0 * self.0 }
    fn name(&self) -> String { format!("circle {}", self.0) }
}

fn report(shape: &impl Shape) -> String { // static: one compiled copy per type
    format!("{} has area {:.2}", shape.name(), shape.area())
}

fn total_area(shapes: &[Box<dyn Shape>]) -> f64 { // dynamic: one copy, the method looked up at run time
    let mut sum = 0.0;
    for s in shapes {
        sum += s.area();
    }
    sum
}

fn main() {
    println!("{}", report(&Square(2.0)));
    println!("{}", report(&Circle(1.0)));

    let shapes: Vec<Box<dyn Shape>> = vec![Box::new(Square(2.0)), Box::new(Circle(1.0))];
    for s in &shapes {
        println!("- {}", s.name());
    }
    println!("total {:.3}", total_area(&shapes));
}
```

```output
square 2 has area 4.00
circle 1 has area 3.14
- square 2
- circle 1
total 7.142
```

**Walkthrough:**

- `struct Square(f64);` is a **tuple struct**: fields have positions instead of names, read as `self.0`.
- `&impl Shape` is short for a generic parameter `<T: Shape>`. Each call is compiled for the exact type, which is **static dispatch**: fast, but one list can't hold a `Square` and a `Circle`, because a `Vec` holds one type.
- `dyn Shape` means "some type that implements `Shape`, decided at run time". Different types have different sizes, so they're kept behind a pointer: `Box<dyn Shape>` owns a value on the heap (`Box::new(...)` puts it there; Level 8 covers `Box`). Each call goes through a small table of function pointers, which is **dynamic dispatch**: a tiny cost per call, in exchange for mixed collections.
- `{:.2}` prints a float with two decimals.

Use generics (`impl Trait`, `<T: Trait>`) by default, and `dyn Trait` when you need a collection of mixed types or want to choose the type at run time.

```check
You need a list that holds both `Square`s and `Circle`s. Which type?
- [ ] `Vec<impl Shape>` :: `impl Trait` stands for one hidden type, so every element would be the same type. It's also not allowed in that position.
- [ ] `Vec<Shape>` :: A trait isn't a type of known size, so it can't be stored directly. Older Rust allowed the bare name; today it's an error.
- [x] `Vec<Box<dyn Shape>>` :: Each element is a pointer to some type implementing `Shape`, and calls are looked up at run time.
```

## Standard Traits: Display, Add, and derive

```rust
use std::fmt;
use std::ops::Add;

#[derive(Debug, Clone, Copy, PartialEq, PartialOrd)]
struct Meters(f64);

impl fmt::Display for Meters {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{} m", self.0)
    }
}

impl Add for Meters {
    type Output = Meters;
    fn add(self, other: Meters) -> Meters {
        Meters(self.0 + other.0)
    }
}

fn main() {
    let a = Meters(1.5);
    let b = Meters(2.0);
    println!("{}", a + b);
    println!("{:?}", a + b);
    println!("{}", a < b);
    println!("{}", a == Meters(1.5));
}
```

```output
3.5 m
Meters(3.5)
true
true
```

**Walkthrough:**

- `Display` is the trait behind `{}`; implement it by hand, because only you know how your type should read. `Debug`, behind `{:?}`, can be derived.
- Operators are traits too: `a + b` calls `Add::add`. `type Output = Meters;` is an **associated type**: part of the trait the implementer fills in, here the type the sum produces.
- `derive` writes `Clone`, `Copy`, `PartialEq` (`==`) and `PartialOrd` (`<`, field by field) for you. Others you'll derive often: `Eq`, `Ord` and `Hash` (needed to sort a type or use it as a map key) and `Default`.
- Wrapping an `f64` in `Meters` costs nothing at run time, and now `Meters(1.0) + Seconds(2.0)` won't compile. This is the **newtype** pattern: a distinct type for a distinct meaning.

## When Not to Use a Trait

- **One implementation, and no prospect of another.** A plain function or method is simpler.
- **A closed set of variants you control.** An enum with `match` (Level 2) lists all cases in one place and is checked exhaustively. A trait suits an open set that others may extend.
- **Generic parameters "just in case".** Each one makes the signature harder to read. Add them when a second type really appears.

**SE lens:** Traits express a contract, "what you need", rather than a lineage, "what you are". Functions that ask for the smallest bound they need (`T: Display` rather than a concrete type) are reusable and easy to test: a test can pass a simple fake that implements the same trait.

## Challenge: trait_system

Implement the `Shape` trait for `Rect` and `Circle`, then write two functions over mixed lists of shapes:

- `Rect`: area width × height, perimeter 2 × (width + height).
- `Circle`: area π × r², perimeter 2 × π × r (`std::f64::consts::PI`).
- `describe` already has a default; `Circle` must replace it so that it returns `"circle r=R"` with R printed with `{}`: `Circle { r: 1.5 }.describe()` is `"circle r=1.5"`.
- `total_perimeter(shapes)` adds up all perimeters (0.0 for none).
- `largest_index(shapes)` returns the position of the shape with the largest area, the first one on ties, or `None` for an empty list.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`impl Shape for Rect { fn area(&self) -> f64 { self.w * self.h } fn perimeter(&self) -> f64 { 2.0 * (self.w + self.h) } }`. Rect doesn't write `describe`, so it keeps the default.
---
Circle writes all three: `fn describe(&self) -> String { format!("circle r={}", self.r) }`.
---
`largest_index`: keep `let mut best: Option<usize> = None;` and loop with `for (i, s) in shapes.iter().enumerate()`. Replace `best` when it's `None` or when `s.area() > shapes[b].area()`, where `b` is the current best: `match best { None => best = Some(i), Some(b) => if s.area() > shapes[b].area() { best = Some(i) } }`.
```

```challenge
trait Shape {
    fn area(&self) -> f64;
    fn perimeter(&self) -> f64;
    fn describe(&self) -> String {
        format!("shape with area {:.1}", self.area())
    }
}

struct Rect {
    w: f64,
    h: f64,
}

struct Circle {
    r: f64,
}

impl Shape for Rect {
    fn area(&self) -> f64 {
        todo!()
    }
    fn perimeter(&self) -> f64 {
        todo!()
    }
}

impl Shape for Circle {
    fn area(&self) -> f64 {
        todo!()
    }
    fn perimeter(&self) -> f64 {
        todo!()
    }
}

fn total_perimeter(shapes: &[Box<dyn Shape>]) -> f64 {
    todo!()
}

fn largest_index(shapes: &[Box<dyn Shape>]) -> Option<usize> {
    todo!()
}
```

```test
fn close(a: f64, b: f64) -> bool { (a - b).abs() < 1e-9 }
fn mixed() -> Vec<Box<dyn Shape>> { vec![Box::new(Rect { w: 2.0, h: 3.0 }), Box::new(Circle { r: 1.0 }), Box::new(Rect { w: 1.0, h: 1.0 })] }
assert close(Rect { w: 2.0, h: 3.0 }.area(), 6.0) && close(Rect { w: 2.0, h: 3.0 }.perimeter(), 10.0) && close(Circle { r: 2.0 }.area(), 4.0 * std::f64::consts::PI) && close(Circle { r: 0.5 }.perimeter(), std::f64::consts::PI)
assert Rect { w: 2.0, h: 3.0 }.describe() == "shape with area 6.0" && Circle { r: 1.5 }.describe() == "circle r=1.5" && Circle { r: 2.0 }.describe() == "circle r=2"
assert close(total_perimeter(&mixed()), 14.0 + 2.0 * std::f64::consts::PI) && close(total_perimeter(&[]), 0.0)
assert largest_index(&mixed()) == Some(0) && largest_index(&[]) == None && largest_index(&[Box::new(Rect { w: 10.0, h: 0.1 }) as Box<dyn Shape>, Box::new(Circle { r: 1.0 })]) == Some(1)
assert { let v: Vec<Box<dyn Shape>> = vec![Box::new(Rect { w: 1.0, h: 3.0 }), Box::new(Circle { r: 10.0 }), Box::new(Rect { w: 3.0, h: 1.0 }), Box::new(Circle { r: 10.0 })]; largest_index(&v) == Some(1) && largest_index(&v[2..]) == Some(1) && largest_index(&v[..1]) == Some(0) }
```

```solution
trait Shape {
    fn area(&self) -> f64;
    fn perimeter(&self) -> f64;
    fn describe(&self) -> String {
        format!("shape with area {:.1}", self.area())
    }
}

struct Rect {
    w: f64,
    h: f64,
}

struct Circle {
    r: f64,
}

impl Shape for Rect {
    fn area(&self) -> f64 {
        self.w * self.h
    }
    fn perimeter(&self) -> f64 {
        2.0 * (self.w + self.h)
    }
}

impl Shape for Circle {
    fn area(&self) -> f64 {
        std::f64::consts::PI * self.r * self.r
    }
    fn perimeter(&self) -> f64 {
        2.0 * std::f64::consts::PI * self.r
    }
    fn describe(&self) -> String {
        format!("circle r={}", self.r)
    }
}

fn total_perimeter(shapes: &[Box<dyn Shape>]) -> f64 {
    let mut sum = 0.0;
    for s in shapes {
        sum += s.perimeter();
    }
    sum
}

fn largest_index(shapes: &[Box<dyn Shape>]) -> Option<usize> {
    let mut best: Option<usize> = None;
    for (i, s) in shapes.iter().enumerate() {
        match best {
            None => best = Some(i),
            Some(b) => {
                if s.area() > shapes[b].area() {
                    best = Some(i)
                }
            }
        }
    }
    best
}
```

## Challenge: generic_helpers

Write three generic functions that work for any type with the abilities they need:

- `count_above<T: PartialOrd>(items: &[T], threshold: &T) -> usize`: how many items are strictly greater than `threshold`. It must work for `String`s, which aren't `Copy`, so compare through references.
- `min_max<T: PartialOrd + Copy>(items: &[T]) -> Option<(T, T)>`: the smallest and largest item, or `None` for an empty slice.
- `most_common<T: PartialEq + Copy>(items: &[T]) -> Option<T>`: the value that appears most often, the one appearing first on ties, `None` for empty. (A `HashMap` would need `Hash`; with only `PartialEq`, count by comparing.)

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`count_above`: `for item in items { if item > threshold { n += 1; } }`. Both sides are `&T`, and `PartialOrd` compares references too.
---
`min_max`: `let first = *items.first()?; let (mut lo, mut hi) = (first, first);` then a loop updating each.
---
`most_common`: for each position `i`, count how many items equal `items[i]`; keep the value with the highest count, replacing it only when a count is strictly higher, so the first stays on ties.
```

```challenge
fn count_above<T: PartialOrd>(items: &[T], threshold: &T) -> usize {
    todo!()
}

fn min_max<T: PartialOrd + Copy>(items: &[T]) -> Option<(T, T)> {
    todo!()
}

fn most_common<T: PartialEq + Copy>(items: &[T]) -> Option<T> {
    todo!()
}
```

```test
assert count_above(&[1, 5, 3, 5, 9], &4) == 3 && count_above(&[1, 2], &2) == 0 && count_above::<i32>(&[], &0) == 0
assert count_above(&[String::from("apple"), String::from("pear"), String::from("fig")], &String::from("banana")) == 2 && count_above(&[0.5, 1.5], &1.0) == 1
assert min_max(&[3, -1, 7, 2]) == Some((-1, 7)) && min_max(&['q', 'a', 'z']) == Some(('a', 'z')) && min_max(&[4]) == Some((4, 4)) && min_max::<i32>(&[]) == None
assert most_common(&[1, 2, 2, 3, 3, 3]) == Some(3) && most_common(&['a', 'b', 'b', 'a']) == Some('a') && most_common::<u8>(&[]) == None
assert most_common(&["x", "y", "z"]) == Some("x") && most_common(&[true, false, false]) == Some(false) && min_max(&[2.5, -0.5, 1.0]) == Some((-0.5, 2.5))
```

```solution
fn count_above<T: PartialOrd>(items: &[T], threshold: &T) -> usize {
    let mut n = 0;
    for item in items {
        if item > threshold {
            n += 1;
        }
    }
    n
}

fn min_max<T: PartialOrd + Copy>(items: &[T]) -> Option<(T, T)> {
    let first = *items.first()?;
    let (mut lo, mut hi) = (first, first);
    for &x in items {
        if x < lo {
            lo = x;
        }
        if x > hi {
            hi = x;
        }
    }
    Some((lo, hi))
}

fn most_common<T: PartialEq + Copy>(items: &[T]) -> Option<T> {
    let mut best: Option<(T, usize)> = None;
    for &x in items {
        let mut count = 0;
        for &y in items {
            if y == x {
                count += 1;
            }
        }
        match best {
            Some((_, c)) if c >= count => {}
            _ => best = Some((x, count)),
        }
    }
    best.map(|(value, _)| value)
}
```

## Challenge: money

Make `Money`, an amount in whole cents, behave like a value:

- `Display` prints dollars with two decimal places of cents: `Money(1205)` prints `$12.05`, `Money(-50)` prints `-$0.50`, `Money(7)` prints `$0.07`.
- `Add` adds two amounts: `Money(150) + Money(275) == Money(425)`.
- `sum(items: &[Money]) -> Money` adds a list (`Money(0)` for none), using your `+`.

`Money` derives `Copy`, `PartialEq` and `PartialOrd` already.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
In `fmt`: `let sign = if self.0 < 0 { "-" } else { "" }; let c = self.0.abs();`. Dollars are `c / 100`, cents `c % 100`.
---
`write!(f, "{}${}.{:02}", sign, c / 100, c % 100)`: `{:02}` pads to two digits with a zero.
---
`impl Add for Money { type Output = Money; fn add(self, other: Money) -> Money { Money(self.0 + other.0) } }`. Then `sum` is `let mut total = Money(0); for &m in items { total = total + m; } total`.
```

```challenge
use std::fmt;
use std::ops::Add;

#[derive(Debug, Clone, Copy, PartialEq, PartialOrd)]
struct Money(i64);

impl fmt::Display for Money {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        todo!()
    }
}

impl Add for Money {
    type Output = Money;
    fn add(self, other: Money) -> Money {
        todo!()
    }
}

fn sum(items: &[Money]) -> Money {
    todo!()
}
```

```test
assert Money(1205).to_string() == "$12.05" && Money(7).to_string() == "$0.07" && Money(0).to_string() == "$0.00"
assert Money(-50).to_string() == "-$0.50" && Money(-123456).to_string() == "-$1234.56" && format!("[{}]", Money(100)) == "[$1.00]"
assert Money(150) + Money(275) == Money(425) && Money(100) + Money(-250) == Money(-150)
assert sum(&[Money(1), Money(2), Money(3)]) == Money(6) && sum(&[]) == Money(0)
assert sum(&[Money(999), Money(1)]).to_string() == "$10.00" && (Money(5) + Money(5) > Money(9))
```

```solution
use std::fmt;
use std::ops::Add;

#[derive(Debug, Clone, Copy, PartialEq, PartialOrd)]
struct Money(i64);

impl fmt::Display for Money {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        let sign = if self.0 < 0 { "-" } else { "" };
        let c = self.0.abs();
        write!(f, "{}${}.{:02}", sign, c / 100, c % 100)
    }
}

impl Add for Money {
    type Output = Money;
    fn add(self, other: Money) -> Money {
        Money(self.0 + other.0)
    }
}

fn sum(items: &[Money]) -> Money {
    let mut total = Money(0);
    for &m in items {
        total = total + m;
    }
    total
}
```
