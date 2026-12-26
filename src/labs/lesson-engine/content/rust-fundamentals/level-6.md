---
series: rust-fundamentals
level: 6
title: Closures and Iterators
lang: rust
---

# Closures and Iterators

You've already used small pieces of both: `retain(|w| ...)` in Level 1, `map_err(|_| ...)` in Level 3, `.iter().sum()` in Level 5. This level explains them properly. A **closure** is an unnamed function that can use variables from the place where it's written. An **iterator** is anything that produces a sequence of values one at a time, and Rust's iterator methods (`map`, `filter`, `fold`, `zip` and many more) let you describe a whole data transformation as a chain of small steps. The compiler turns those chains into loops as fast as hand-written ones.

## Closures Capture Their Surroundings

```rust
fn main() {
    let tax = 0.25;
    let with_tax = |price: f64| price * (1.0 + tax); // reads tax: borrows it
    println!("{}", with_tax(10.0));

    let mut count = 0;
    let mut tick = || count += 1; // changes count: borrows it mutably
    tick();
    tick();
    println!("{}", count);

    let name = String::from("Ferris");
    let greet = move || format!("hi {}", name); // move: the closure takes ownership of name
    println!("{}", greet());
}
```

```output
12.5
2
hi Ferris
```

**Walkthrough:**

- `|price: f64| price * (1.0 + tax)` is a closure: parameters between bars, then an expression (or a `{ }` block). Parameter types can usually be left out; Rust infers them from how the closure is used.
- Unlike a `fn`, a closure can use variables around it. It captures each one in the least demanding way that works: `with_tax` only reads `tax`, so it borrows it; `tick` changes `count`, so it borrows it mutably (and `tick` itself must be `let mut`, because calling it changes what it holds).
- `move` makes the closure take ownership of what it uses. That's needed when the closure must outlive the variables, for example when it's returned from a function or sent to another thread.
- Level 1's borrowing rules apply: while `tick` holds its mutable borrow of `count`, `println!("{}", count)` would not compile. Here `tick` is last used before the `println!`, so the borrow has already ended.

## Fn, FnMut and FnOnce

Every closure implements one or more of three traits, depending on what it does with its captures.

```rust
fn apply_twice<F: Fn(i32) -> i32>(f: F, x: i32) -> i32 {
    f(f(x))
}

fn repeat<F: FnMut()>(mut f: F, times: usize) {
    for _ in 0..times {
        f();
    }
}

fn make_adder(n: i32) -> impl Fn(i32) -> i32 {
    move |x| x + n
}

fn make_counter() -> impl FnMut() -> u32 {
    let mut c = 0;
    move || {
        c += 1;
        c
    }
}

fn main() {
    println!("{}", apply_twice(|x| x * 3, 2));
    let add5 = make_adder(5);
    println!("{}", apply_twice(&add5, 1));

    let mut log = Vec::new();
    repeat(|| log.push("hit"), 3);
    println!("{:?}", log);

    let mut next = make_counter();
    println!("{} {} {}", next(), next(), next());
}
```

```output
18
11
["hit", "hit", "hit"]
1 2 3
```

**Walkthrough:**

- `Fn` closures only read their captures, so they can be called any number of times, even from several places at once. `FnMut` closures change their captures, so calling one needs it mutably (`mut f`). `FnOnce` closures consume something they captured, so they can be called only once. Every `Fn` is also `FnMut`, and every `FnMut` is also `FnOnce`: ask for the weakest bound your function needs (`FnOnce` if you call it once) so callers can pass the most kinds of closure.
- `impl Fn(i32) -> i32` as a return type means "some closure type with this signature". Every closure has its own unnamed type, so this is how functions return them. `move` is required: `n` is a parameter that ends with the call, so the closure must own its copy.
- `make_counter`'s closure owns `c` and changes it on every call: state that lives inside the closure, with no global variable.
- `&add5` passes a reference; a reference to an `Fn` closure is itself an `Fn`.

```check
A function will call the closure it's given exactly once, and some callers' closures move a captured `String` out. Which bound should it use?
- [ ] `F: Fn()` :: `Fn` would reject closures that consume their captures, which is exactly what some callers need.
- [ ] `F: FnMut()` :: Also too strict: consuming a capture needs `FnOnce`.
- [x] `F: FnOnce()` :: It accepts every closure, since all closures can be called at least once, and it's all a single call needs.
```

## Iterators Are Lazy

```rust
fn main() {
    let nums = vec![1, 2, 3, 4, 5, 6];
    let evens_squared: Vec<i32> = nums.iter().copied().filter(|n| n % 2 == 0).map(|n| n * n).collect();
    println!("{:?}", evens_squared);

    let total: i32 = nums.iter().sum();
    let product = nums.iter().fold(1, |acc, n| acc * n);
    println!("{} {}", total, product);
    println!("{} {:?} {:?}", nums.iter().any(|&n| n > 5), nums.iter().find(|&&n| n > 3), nums.iter().position(|&n| n == 4));

    let squares = (1..).map(|n| {
        println!("computing {}", n);
        n * n
    });
    let first_two: Vec<i32> = squares.take(2).collect();
    println!("{:?}", first_two);
}
```

```output
[4, 16, 36]
21 720
true Some(4) Some(3)
computing 1
computing 2
[1, 4]
```

**Walkthrough:**

- `nums.iter()` yields `&i32` references. `.copied()` turns them into plain `i32`s, which keeps the closures after it simple. `filter` keeps items for which its closure returns `true`; `map` transforms each item; `collect` gathers the results into the collection named by the type annotation.
- `fold(start, |acc, item| ...)` carries a running value through the whole sequence: here a product. `sum`, `count`, `max` and `min` are ready-made folds.
- `any`, `find` and `position` stop as soon as they have an answer. The patterns `|&n|` and `|&&n|` take references apart: `find` hands its closure a reference to each item, and the items of `nums.iter()` are already references, hence `&&`.
- **Laziness:** `map` on its own does nothing. It builds a description of the work, and the work happens only when something pulls values through, here `collect`. `(1..)` counts up forever, yet this finishes, because `take(2)` stops pulling after two values: only `computing 1` and `computing 2` ever print. Lazy chains also never build the in-between lists that `map` followed by `filter` would build in many other languages.

```check
`let v = vec![1, 2, 3]; v.iter().map(|x| { println!("{}", x); x * 2 });` — what does this print?
- [ ] `1`, `2`, `3` on three lines :: `map` is lazy; nothing pulls values through it.
- [x] Nothing. The compiler warns that the iterator is unused :: Add `.collect::<Vec<_>>()`, or use a `for` loop when you want side effects such as printing.
- [ ] It doesn't compile :: It compiles, with an "unused `Map` that must be used" warning.
```

## More Adaptors: zip, enumerate, windows, collect

```rust
fn main() {
    let names = ["ann", "bo", "cy"];
    let scores = [90, 72, 85];
    for (i, (name, score)) in names.iter().zip(scores.iter()).enumerate() {
        println!("{}. {} {}", i + 1, name, score);
    }

    let best = names.iter().zip(scores).max_by_key(|&(_, s)| s).unwrap();
    println!("{:?}", best);

    let initials: String = names.iter().map(|n| n.chars().next().unwrap().to_ascii_uppercase()).collect();
    println!("{}", initials);

    let rises = [3, 5, 4, 8, 9].windows(2).filter(|w| w[1] > w[0]).count();
    println!("{}", rises);

    let all: Result<Vec<i32>, _> = ["1", "2", "x"].iter().map(|s| s.parse::<i32>()).collect();
    println!("{}", all.is_err());
    let ok: Result<Vec<i32>, std::num::ParseIntError> = ["1", "2"].iter().map(|s| s.parse::<i32>()).collect();
    println!("{:?}", ok);
}
```

```output
1. ann 90
2. bo 72
3. cy 85
("ann", 90)
ABC
3
true
Ok([1, 2])
```

**Walkthrough:**

- `zip` pairs two sequences item by item and stops at the shorter. `enumerate` adds a position. Patterns in the `for` take the nested tuple apart in one go.
- `max_by_key(|&(_, s)| s)` picks the item with the largest key. On ties it returns the **last** maximum; `min_by_key` returns the first minimum.
- `collect` can build a `String` from `char`s, and, usefully, a `Result<Vec<T>, E>` from an iterator of `Result`s: it stops at the first `Err` and returns it, or returns `Ok` with all the values.
- `windows(2)` on a slice gives every pair of neighbours: `[3,5]`, `[5,4]`, `[4,8]`, `[8,9]`.

## Writing Your Own Iterator

Any type with a `next` method can be an iterator, and then every adaptor works on it.

```rust
struct Countdown {
    n: u32,
}

impl Iterator for Countdown {
    type Item = u32;

    fn next(&mut self) -> Option<u32> {
        if self.n == 0 {
            None
        } else {
            self.n -= 1;
            Some(self.n + 1)
        }
    }
}

fn main() {
    let v: Vec<u32> = Countdown { n: 3 }.collect();
    println!("{:?}", v);
    let even_sum: u32 = Countdown { n: 4 }.filter(|n| n % 2 == 0).sum();
    println!("{}", even_sum);
    for (i, n) in (Countdown { n: 2 }).enumerate() { // a struct literal right after `in` needs brackets
        println!("step {}: {}", i, n);
    }
}
```

```output
[3, 2, 1]
6
step 0: 2
step 1: 1
```

**Walkthrough:** `impl Iterator for Countdown` needs only two things: `type Item`, the type of value produced, and `next`, which returns `Some(value)` for each item and then `None` to say the sequence is over. `filter`, `sum`, `enumerate`, `collect` and the rest come for free as default methods of the `Iterator` trait, the same mechanism as Level 4's `describe`. A `for` loop is itself just repeated calls to `next`.

## iter, iter_mut and into_iter

| Call | Yields | The collection afterwards |
|---|---|---|
| `v.iter()` or `for x in &v` | `&T` | unchanged, still usable |
| `v.iter_mut()` or `for x in &mut v` | `&mut T` | changed in place |
| `v.into_iter()` or `for x in v` | `T` (owned) | consumed, gone |

Choose the one that matches what the loop does with each element: read it, change it, or keep it.

**SE lens:** A chain like `orders.iter().filter(|o| o.paid).map(|o| o.total).sum()` states **what** is computed; the equivalent loop with a counter and an `if` states **how**. The chain is easier to check against a requirement, and each step can be tested or reordered on its own. Use a plain `for` loop when the body has side effects, early exits with complex conditions, or several outputs at once.

## Challenge: top_scorers

Write `fn top_scorers(scores: &[(&str, u32)], n: usize) -> Vec<String>` that returns the names of the `n` highest scores, highest first. Equal scores are ordered by name, A to Z. If there are fewer than `n` entries, return them all.

Build it as an iterator chain: copy the entries into a `Vec`, sort it, then `take(n)`, `map` to owned names and `collect`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`let mut sorted: Vec<(&str, u32)> = scores.to_vec();` makes your own copy to sort; `scores` is borrowed and can't be sorted in place.
---
`sorted.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(b.0)));`: scores high to low, then names A to Z.
---
`sorted.into_iter().take(n).map(|(name, _)| name.to_string()).collect()`.
```

```challenge
fn top_scorers(scores: &[(&str, u32)], n: usize) -> Vec<String> {
    todo!()
}
```

```test
fn owned(list: &[&str]) -> Vec<String> { list.iter().map(|s| s.to_string()).collect() }
assert top_scorers(&[("ann", 70), ("bo", 95), ("cy", 82)], 2) == owned(&["bo", "cy"])
assert top_scorers(&[("zed", 80), ("amy", 80), ("max", 90)], 3) == owned(&["max", "amy", "zed"])
assert top_scorers(&[("solo", 1)], 5) == owned(&["solo"]) && top_scorers(&[], 3) == owned(&[])
assert top_scorers(&[("a", 1), ("b", 2)], 0) == owned(&[]) && top_scorers(&[("x", 0), ("y", 0)], 1) == owned(&["x"])
assert top_scorers(&[("d", 5), ("c", 5), ("b", 9), ("a", 1)], 3) == owned(&["b", "c", "d"])
```

```solution
fn top_scorers(scores: &[(&str, u32)], n: usize) -> Vec<String> {
    let mut sorted: Vec<(&str, u32)> = scores.to_vec();
    sorted.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(b.0)));
    sorted.into_iter().take(n).map(|(name, _)| name.to_string()).collect()
}
```

## Challenge: closure_factory

Write three functions that **return closures**:

- `make_multiplier(k)` returns a closure that multiplies its argument by `k`.
- `make_accumulator()` returns a closure that adds its argument to a running total and returns the new total: calling it with 5, then 3, returns 5, then 8. Each accumulator has its own total.
- `compose(f, g)` returns a closure that applies `f`, then `g`: `compose(f, g)(x)` is `g(f(x))`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`make_multiplier`: `move |x| x * k`. `move` gives the closure its own copy of `k`.
---
`make_accumulator`: `let mut total = 0; move |x| { total += x; total }`. The return type is `impl FnMut`, because calling it changes `total`.
---
`compose`: `move |x| g(f(x))`. The closure owns `f` and `g`, and only calls them, so it is `Fn`.
```

```challenge
fn make_multiplier(k: i32) -> impl Fn(i32) -> i32 {
    |_x: i32| -> i32 { todo!() } // replace this closure
}

fn make_accumulator() -> impl FnMut(i32) -> i32 {
    |_x: i32| -> i32 { todo!() } // replace this closure
}

fn compose<F, G>(f: F, g: G) -> impl Fn(i32) -> i32
where
    F: Fn(i32) -> i32,
    G: Fn(i32) -> i32,
{
    |_x: i32| -> i32 { todo!() } // replace this closure
}
```

```test
assert { let triple = make_multiplier(3); triple(4) == 12 && triple(-2) == -6 && make_multiplier(0)(99) == 0 }
assert { let mut acc = make_accumulator(); let a = acc(5); let b = acc(3); let c = acc(-10); a == 5 && b == 8 && c == -2 }
assert { let mut one = make_accumulator(); let mut two = make_accumulator(); one(100); two(1); one(1) == 101 && two(1) == 2 }
assert { let inc_then_double = compose(|x| x + 1, |x| x * 2); inc_then_double(3) == 8 && inc_then_double(0) == 2 }
assert { let double_then_inc = compose(make_multiplier(2), |x| x + 1); let twice = compose(&double_then_inc, &double_then_inc); double_then_inc(3) == 7 && twice(1) == 7 }
```

```solution
fn make_multiplier(k: i32) -> impl Fn(i32) -> i32 {
    move |x| x * k
}

fn make_accumulator() -> impl FnMut(i32) -> i32 {
    let mut total = 0;
    move |x| {
        total += x;
        total
    }
}

fn compose<F, G>(f: F, g: G) -> impl Fn(i32) -> i32
where
    F: Fn(i32) -> i32,
    G: Fn(i32) -> i32,
{
    move |x| g(f(x))
}
```

## Challenge: fibonacci_iterator

Make `Fib` an iterator over the Fibonacci numbers 0, 1, 1, 2, 3, 5, 8, … as `u64`s. It must **end** (return `None`) instead of overflowing: the largest Fibonacci number that fits in a `u64` is the 94th (counting 0 as the first), so `fib().count()` is 94 and the last value is 12200160415121876738.

Then write `even_fib_sum(limit)`, the sum of the even Fibonacci numbers that are at most `limit`, as an iterator chain over `fib()`: `take_while` stops at the first value past the limit.

`a.checked_add(b)` returns `None` instead of overflowing.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
The fields are `Option<u64>`: `a` is the next value to hand out, `b` the one after it; `None` means "past the end". `fib()` returns `Fib { a: Some(0), b: Some(1) }`.
---
In `next`: `let current = self.a?;` (the `?` returns `None` when the sequence is over). The value after `b` is `current + b`, or `None` if `b` is `None` or the sum overflows: `let after = match self.b { Some(b) => current.checked_add(b), None => None };`. Then shift: `self.a = self.b; self.b = after;` and return `Some(current)`.
---
`even_fib_sum`: `fib().take_while(|&x| x <= limit).filter(|x| x % 2 == 0).sum()`.
```

```challenge
struct Fib {
    a: Option<u64>,
    b: Option<u64>,
}

fn fib() -> Fib {
    todo!()
}

impl Iterator for Fib {
    type Item = u64;

    fn next(&mut self) -> Option<u64> {
        todo!()
    }
}

fn even_fib_sum(limit: u64) -> u64 {
    todo!()
}
```

```test
assert fib().take(10).collect::<Vec<u64>>() == vec![0, 1, 1, 2, 3, 5, 8, 13, 21, 34]
assert fib().count() == 94 && fib().last() == Some(12200160415121876738)
assert fib().nth(50) == Some(12586269025) && fib().skip(90).collect::<Vec<u64>>() == vec![2880067194370816120, 4660046610375530309, 7540113804746346429, 12200160415121876738]
assert even_fib_sum(4_000_000) == 4613732 && even_fib_sum(10) == 10 && even_fib_sum(8) == 10
assert even_fib_sum(0) == 0 && even_fib_sum(1) == 0 && even_fib_sum(u64::MAX) == fib().filter(|x| x % 2 == 0).sum::<u64>()
```

```solution
struct Fib {
    a: Option<u64>,
    b: Option<u64>,
}

fn fib() -> Fib {
    Fib { a: Some(0), b: Some(1) }
}

impl Iterator for Fib {
    type Item = u64;

    fn next(&mut self) -> Option<u64> {
        let current = self.a?;
        let after = match self.b {
            Some(b) => current.checked_add(b),
            None => None,
        };
        self.a = self.b;
        self.b = after;
        Some(current)
    }
}

fn even_fib_sum(limit: u64) -> u64 {
    fib().take_while(|&x| x <= limit).filter(|x| x % 2 == 0).sum()
}
```
