---
series: rust-fundamentals
level: 2
title: Structs, Enums, and Pattern Matching
lang: rust
---

# Structs, Enums, and Pattern Matching

Rust has no classes. You describe data with two kinds of type: a **struct** groups several values that belong together ("a point has an x **and** a y"), and an **enum** is one of several alternatives ("a command is Quit **or** Move **or** Say"). Behaviour goes in separate `impl` blocks. `match` then takes values apart, and the compiler checks that you handled every alternative. This level covers all three, and `Option`, the enum that replaces null.

## Structs and Methods

```rust
#[derive(Debug, Clone, PartialEq)]
struct Point {
    x: f64,
    y: f64,
}

impl Point {
    fn new(x: f64, y: f64) -> Point { // no self: called as Point::new(...)
        Point { x, y }                // short for Point { x: x, y: y }
    }

    fn distance_to(&self, other: &Point) -> f64 { // &self: only reads the point
        ((self.x - other.x).powi(2) + (self.y - other.y).powi(2)).sqrt()
    }

    fn shift(&mut self, dx: f64, dy: f64) { // &mut self: changes the point
        self.x += dx;
        self.y += dy;
    }
}

fn main() {
    let a = Point::new(0.0, 0.0);
    let mut b = Point::new(3.0, 4.0);
    println!("{}", a.distance_to(&b));
    b.shift(1.0, -1.0);
    println!("{:?}", b);
    let c = b.clone();
    println!("{}", b == c);
}
```

```output
5
Point { x: 4.0, y: 3.0 }
true
```

**Walkthrough:**

- `struct Point { x: f64, y: f64 }` declares a type with two named fields. `f64` is a 64-bit floating-point number. A struct value is built by naming every field: `Point { x: 1.0, y: 2.0 }`.
- `impl Point { ... }` holds the functions that belong to `Point`. A function without `self`, like `new`, is an **associated function**, called with `Point::new(...)`. `new` is only a naming convention for "make one"; Rust has no constructors.
- A **method** has `self` as its first parameter, and its form says what the method does to the value: `&self` reads it, `&mut self` changes it (so `b` must be `let mut`), and plain `self` consumes it, taking ownership. These are Level 1's borrowing rules, applied to the value a method is called on.
- `#[derive(Debug, Clone, PartialEq)]` asks the compiler to write three standard abilities for you: printing with `{:?}`, `.clone()`, and comparing with `==`. Without `PartialEq`, `b == c` wouldn't compile: Rust doesn't assume what "equal" means for your type.

```check
A method `fn rename(&mut self, name: &str)` is called as `user.rename("Ann")`. What must be true of `user`?
- [x] It is declared `let mut user`, and nothing else borrows it during the call :: `&mut self` is a mutable borrow of `user`, so the variable must be mutable and the one-writer rule applies.
- [ ] It is moved into `rename` :: Only a method taking `self` by value consumes the value.
- [ ] Nothing special: any method can change its value :: A `&self` method can't change fields. `&mut self` is required, and the caller's variable must be `mut`.
```

## Enums Carry Data

Each alternative of an enum, called a **variant**, can carry its own data.

```rust
enum Command {
    Quit,
    Move { x: i32, y: i32 },
    Say(String),
    Volume(u8),
}

fn describe(cmd: &Command) -> String {
    match cmd {
        Command::Quit => String::from("quit"),
        Command::Move { x, y } => format!("move to ({}, {})", x, y),
        Command::Say(text) => format!("say \"{}\"", text),
        Command::Volume(v) if *v > 10 => String::from("volume too high"),
        Command::Volume(v) => format!("volume {}", v),
    }
}

fn main() {
    let commands = vec![
        Command::Move { x: 3, y: -1 },
        Command::Say(String::from("hi")),
        Command::Volume(7),
        Command::Volume(11),
        Command::Quit,
    ];
    for c in &commands {
        println!("{}", describe(c));
    }
}
```

```output
move to (3, -1)
say "hi"
volume 7
volume too high
quit
```

**Walkthrough:**

- `Quit` carries nothing, `Move` carries named fields like a struct, `Say` carries one `String`, `Volume` carries a `u8` (a number from 0 to 255). A `Command` value is exactly one of these at a time.
- `match cmd { pattern => result, ... }` checks the patterns from top to bottom and runs the first that fits. A pattern such as `Command::Move { x, y }` also takes the value apart: `x` and `y` become variables holding the fields.
- `cmd` is a `&Command`, so the variables bound by the patterns are references too: `v` is a `&u8`, which is why the guard compares `*v`.
- `if *v > 10` after a pattern is a **guard**: the arm applies only when the condition is true too. `Volume(11)` fails the first `Volume` arm's guard and falls through to the next.
- `format!` works like `println!` but returns the text as a `String` instead of printing it.

## match Must Cover Every Case

Delete the `Command::Quit` arm from `describe` and the program no longer compiles:

```text
error[E0004]: non-exhaustive patterns: `&Command::Quit` not covered
```

This is the most useful check in the language. When you add a variant to an enum, every `match` that doesn't handle it becomes a compile error, so the compiler hands you the list of places to update. A catch-all arm `_ => ...` matches anything, but it turns that check off for the variants it swallows, so use it for open-ended values like numbers, not for your own enums.

```rust
fn grade(score: u32) -> char {
    match score {
        90..=100 => 'A',
        80..=89 => 'B',
        70..=79 => 'C',
        0..=69 => 'F',
        _ => '?', // above 100: numbers can't all be listed, so a catch-all is needed
    }
}

fn main() {
    for s in [95, 83, 70, 12, 140] {
        print!("{} ", grade(s));
    }
    println!();

    let point = (0, 7);
    match point {
        (0, 0) => println!("origin"),
        (0, y) => println!("on the y axis at {}", y),
        (x, 0) => println!("on the x axis at {}", x),
        _ => println!("somewhere else"),
    }
}
```

```output
A B C F ?
on the y axis at 7
```

**Walkthrough:** Patterns can be ranges (`90..=100`), literals, and tuples whose parts are patterns themselves: `(0, y)` means "first part is 0, call the second part `y`". `char` is a single character, written in single quotes.

```check
You add a variant `Command::Pause` to the enum. What happens to the `describe` function above, which has no `_` arm?
- [ ] It compiles; a `Pause` would fall through to the last arm :: `match` never falls through to an arm whose pattern doesn't fit, and none of them fits `Pause`.
- [x] It stops compiling until `describe` handles `Pause` :: Exhaustiveness checking turns "I forgot to update that function" into a compile error at that `match`.
- [ ] It compiles, and panics if a `Pause` ever reaches it :: Rust refuses to compile a `match` that can't handle every value of its type.
```

## Option Replaces Null

`Option<T>` is an ordinary enum in the standard library: `enum Option<T> { Some(T), None }`. The `<T>` means it works for any type, which Level 4 explains.

```rust
fn find_index(items: &[&str], target: &str) -> Option<usize> {
    for (i, item) in items.iter().enumerate() {
        if *item == target {
            return Some(i);
        }
    }
    None
}

fn main() {
    let fruit = ["apple", "pear", "plum"];
    match find_index(&fruit, "pear") {
        Some(i) => println!("pear is at {}", i),
        None => println!("no pear"),
    }

    if let Some(i) = find_index(&fruit, "kiwi") {
        println!("kiwi at {}", i);
    } else {
        println!("no kiwi");
    }

    let n = find_index(&fruit, "plum").unwrap_or(99);
    let m = find_index(&fruit, "fig").unwrap_or(99);
    println!("{} {}", n, m);
}
```

```output
pear is at 1
no kiwi
2 99
```

**Walkthrough:**

- `items.iter().enumerate()` goes through the slice giving `(position, &element)` pairs. Each element is a `&str`, so `item` is a `&&str`, and `*item` is the `&str` to compare.
- A function that might not find anything returns `Option<usize>`. The caller can't use the result as a number by accident: `find_index(...) + 1` doesn't compile, because an `Option<usize>` isn't a `usize`. The "missing" case has to be handled first.
- `if let Some(i) = expr { ... } else { ... }` is a `match` with one interesting pattern, for when you care about only one case.
- `.unwrap_or(99)` gives the value inside `Some`, or the default for `None`. `.unwrap()` gives the value or **panics** on `None`: use it only when `None` would be a bug in your own program, never for input that might really be missing.

```check
Why doesn't `let i = find_index(&fruit, "pear"); println!("{}", i + 1);` compile?
- [ ] Because `find_index` might panic :: `find_index` never panics; it returns `None` when nothing matches.
- [x] `i` is an `Option<usize>`, not a number, so the `None` case has to be handled before doing arithmetic :: That's what replacing null with `Option` buys: the type tells you a value may be missing, and the compiler holds you to it.
- [ ] `usize` can't be printed :: It can. The problem is the `Option` around it.
```

## Common Mistakes

- **A catch-all `_` arm on your own enum.** It hides the arms you'll forget when a variant is added. List the variants.
- **`.unwrap()` on values from outside the program** (input, files, the network). Use `match`, `if let` or `unwrap_or`, or return the problem to the caller (Level 3).
- **Fields that can be inconsistent.** A struct with `is_open: bool` and `closed_reason: String` can say "open, closed because…". An enum `Status { Open, Closed(String) }` can't be in a contradictory state.

**SE lens:** "Make illegal states unrepresentable": design types so that invalid combinations can't be built at all. Enums with data plus exhaustive `match` are the main tool for that, and they remove whole categories of `if` checks and bugs from the code that uses the type.

## Challenge: shape_calculator

Complete `area` and `perimeter` for the `Shape` enum below, and `total_area`, which adds up the areas of a slice of shapes (`0.0` for none).

- A circle's area is π × radius², its perimeter 2 × π × radius. Use `std::f64::consts::PI`.
- A rectangle's area is width × height, its perimeter 2 × (width + height).
- A triangle is given by its three side lengths. Its perimeter is a + b + c. For its area use Heron's formula: with s = (a + b + c) / 2, the area is √(s(s − a)(s − b)(s − c)). `x.sqrt()` is the square root of an `f64`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`match self { Shape::Circle { radius } => ..., Shape::Rectangle { width, height } => ..., Shape::Triangle { a, b, c } => ... }`. `self` is a `&Shape`, so the bound names are `&f64`; arithmetic on them works (`radius * radius`), or write `*radius`.
---
Triangle area: `let s = (a + b + c) / 2.0; (s * (s - a) * (s - b) * (s - c)).sqrt()`. Rust doesn't mix integers and floats, so write `2.0`, not `2`.
---
`total_area`: `let mut sum = 0.0; for shape in shapes { sum += shape.area(); } sum`.
```

```challenge
enum Shape {
    Circle { radius: f64 },
    Rectangle { width: f64, height: f64 },
    Triangle { a: f64, b: f64, c: f64 },
}

impl Shape {
    fn area(&self) -> f64 {
        todo!()
    }

    fn perimeter(&self) -> f64 {
        todo!()
    }
}

fn total_area(shapes: &[Shape]) -> f64 {
    todo!()
}
```

```test
fn close(a: f64, b: f64) -> bool { (a - b).abs() < 1e-9 }
assert close(Shape::Circle { radius: 1.0 }.area(), std::f64::consts::PI) && close(Shape::Circle { radius: 2.0 }.perimeter(), 4.0 * std::f64::consts::PI)
assert close(Shape::Rectangle { width: 3.0, height: 4.0 }.area(), 12.0) && close(Shape::Rectangle { width: 3.0, height: 4.0 }.perimeter(), 14.0)
assert close(Shape::Triangle { a: 3.0, b: 4.0, c: 5.0 }.area(), 6.0) && close(Shape::Triangle { a: 3.0, b: 4.0, c: 5.0 }.perimeter(), 12.0)
assert close(Shape::Triangle { a: 2.0, b: 2.0, c: 2.0 }.area(), 3f64.sqrt()) && close(Shape::Circle { radius: 0.5 }.area(), std::f64::consts::PI / 4.0)
assert close(total_area(&[Shape::Rectangle { width: 2.0, height: 5.0 }, Shape::Triangle { a: 3.0, b: 4.0, c: 5.0 }]), 16.0) && close(total_area(&[]), 0.0)
```

```solution
enum Shape {
    Circle { radius: f64 },
    Rectangle { width: f64, height: f64 },
    Triangle { a: f64, b: f64, c: f64 },
}

impl Shape {
    fn area(&self) -> f64 {
        match self {
            Shape::Circle { radius } => std::f64::consts::PI * radius * radius,
            Shape::Rectangle { width, height } => width * height,
            Shape::Triangle { a, b, c } => {
                let s = (a + b + c) / 2.0;
                (s * (s - a) * (s - b) * (s - c)).sqrt()
            }
        }
    }

    fn perimeter(&self) -> f64 {
        match self {
            Shape::Circle { radius } => 2.0 * std::f64::consts::PI * radius,
            Shape::Rectangle { width, height } => 2.0 * (width + height),
            Shape::Triangle { a, b, c } => a + b + c,
        }
    }
}

fn total_area(shapes: &[Shape]) -> f64 {
    let mut sum = 0.0;
    for shape in shapes {
        sum += shape.area();
    }
    sum
}
```

## Challenge: traffic_light

Complete the traffic light:

- `next` gives the light that follows: Red → Green → Yellow → Red.
- `duration_secs` gives how long each light stays on: Red 30, Green 25, Yellow 5.
- `light_after(start, seconds)` gives the light showing `seconds` after `start` came on. `light_after(Light::Red, 29)` is still Red; at 30 it is Green; at 55 Yellow; at 60 Red again.

`Light` derives `Copy`, so the methods take `self` by value and calling them doesn't use up the light.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`next`: `match self { Light::Red => Light::Green, Light::Green => Light::Yellow, Light::Yellow => Light::Red }`. `duration_secs` is the same shape.
---
`light_after`: keep `let mut light = start;` and `let mut left = seconds;`. While `left >= light.duration_secs()`, subtract that duration and move to `light.next()`.
---
A full cycle is 60 seconds, so `let mut left = seconds % 60;` keeps the loop short even for huge inputs.
```

```challenge
#[derive(Debug, Clone, Copy, PartialEq)]
enum Light {
    Red,
    Green,
    Yellow,
}

impl Light {
    fn next(self) -> Light {
        todo!()
    }

    fn duration_secs(self) -> u32 {
        todo!()
    }
}

fn light_after(start: Light, seconds: u32) -> Light {
    todo!()
}
```

```test
assert Light::Red.next() == Light::Green && Light::Green.next() == Light::Yellow && Light::Yellow.next() == Light::Red
assert Light::Red.duration_secs() == 30 && Light::Green.duration_secs() == 25 && Light::Yellow.duration_secs() == 5
assert light_after(Light::Red, 0) == Light::Red && light_after(Light::Red, 29) == Light::Red && light_after(Light::Red, 30) == Light::Green
assert light_after(Light::Red, 55) == Light::Yellow && light_after(Light::Red, 60) == Light::Red && light_after(Light::Yellow, 5) == Light::Red
assert light_after(Light::Green, 3600) == Light::Green && light_after(Light::Green, 26) == Light::Yellow && light_after(Light::Yellow, u32::MAX) == Light::Red
```

```solution
#[derive(Debug, Clone, Copy, PartialEq)]
enum Light {
    Red,
    Green,
    Yellow,
}

impl Light {
    fn next(self) -> Light {
        match self {
            Light::Red => Light::Green,
            Light::Green => Light::Yellow,
            Light::Yellow => Light::Red,
        }
    }

    fn duration_secs(self) -> u32 {
        match self {
            Light::Red => 30,
            Light::Green => 25,
            Light::Yellow => 5,
        }
    }
}

fn light_after(start: Light, seconds: u32) -> Light {
    let mut light = start;
    let mut left = seconds % 60;
    while left >= light.duration_secs() {
        left -= light.duration_secs();
        light = light.next();
    }
    light
}
```

## Challenge: min_stack

Build a stack of numbers that can also report its smallest number instantly, without searching:

- `MinStack::new()` makes an empty stack;
- `push(x)` adds `x` on top; `pop()` removes and returns the top, or `None` when empty;
- `peek()` returns a reference to the top number without removing it, or `None`;
- `min()` returns the smallest number now on the stack, or `None`;
- `len()` and `is_empty()` do what their names say.

`min()` must stay right after pops: push 5, 2, 7, then pop the 7 and the 2, and the minimum is 5 again. Searching all the items on every `min()` call would give the right answer but slowly; the struct below keeps a second vector so it doesn't have to.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Let `mins` hold, at each position, the smallest value from the bottom of the stack up to that position. Then the current minimum is always `mins`'s last element.
---
`push`: the new minimum is `x` if `mins` is empty or `x` is smaller than `mins`'s last element; otherwise it is that last element again. `self.mins.last()` returns an `Option<&i32>`; `match self.mins.last() { Some(&m) if m < x => m, _ => x }` gives the number to push (`&m` in a pattern copies the `i32` out of the reference).
---
`pop`: pop both vectors together: `self.mins.pop(); self.items.pop()`. `peek` is `self.items.last()`; `min` is `self.mins.last().copied()`, which turns `Option<&i32>` into `Option<i32>`.
```

```challenge
struct MinStack {
    items: Vec<i32>,
    mins: Vec<i32>,
}

impl MinStack {
    fn new() -> MinStack {
        todo!()
    }

    fn push(&mut self, x: i32) {
        todo!()
    }

    fn pop(&mut self) -> Option<i32> {
        todo!()
    }

    fn peek(&self) -> Option<&i32> {
        todo!()
    }

    fn min(&self) -> Option<i32> {
        todo!()
    }

    fn len(&self) -> usize {
        todo!()
    }

    fn is_empty(&self) -> bool {
        todo!()
    }
}
```

```test
assert { let s = MinStack::new(); s.is_empty() && s.len() == 0 && s.peek() == None && s.min() == None }
assert { let mut s = MinStack::new(); s.push(5); s.push(2); s.push(7); s.len() == 3 && s.peek() == Some(&7) && s.min() == Some(2) && !s.is_empty() }
assert { let mut s = MinStack::new(); s.push(5); s.push(2); s.push(7); let a = s.pop(); let b = s.pop(); a == Some(7) && b == Some(2) && s.min() == Some(5) && s.peek() == Some(&5) }
assert { let mut s = MinStack::new(); s.push(3); s.push(3); s.push(1); s.pop(); s.pop(); s.min() == Some(3) && s.len() == 1 }
assert { let mut s = MinStack::new(); s.push(-4); let a = s.pop(); let b = s.pop(); s.push(10); a == Some(-4) && b == None && s.min() == Some(10) && s.len() == 1 }
```

```solution
struct MinStack {
    items: Vec<i32>,
    mins: Vec<i32>,
}

impl MinStack {
    fn new() -> MinStack {
        MinStack { items: Vec::new(), mins: Vec::new() }
    }

    fn push(&mut self, x: i32) {
        let m = match self.mins.last() {
            Some(&m) if m < x => m,
            _ => x,
        };
        self.items.push(x);
        self.mins.push(m);
    }

    fn pop(&mut self) -> Option<i32> {
        self.mins.pop();
        self.items.pop()
    }

    fn peek(&self) -> Option<&i32> {
        self.items.last()
    }

    fn min(&self) -> Option<i32> {
        self.mins.last().copied()
    }

    fn len(&self) -> usize {
        self.items.len()
    }

    fn is_empty(&self) -> bool {
        self.items.is_empty()
    }
}
```
