---
series: rust-fundamentals
level: 0
title: Ownership — Why Rust Exists
lang: rust
---

# Ownership — Why Rust Exists

Before Rust, a systems language made you choose. In C and C++ you manage memory yourself: full control, and full freedom to corrupt it. In Java, Go or Python a garbage collector manages it: safe, but it costs time and memory while the program runs. Rust removes the choice. Its **ownership** rules let the compiler prove, before the program ever runs, that every piece of memory is freed exactly once and never used after it is freed. Nothing is checked at run time, so there is no cost.

This level teaches just enough Rust syntax to read the examples, then the three ownership rules, moves, copies, and when values are freed. Every example on this page is a real program: press **▶ Run** on any of them.

## Just Enough Rust to Read the Examples

```rust
fn double(n: i32) -> i32 {
    n * 2 // no semicolon: this expression is the function's result
}

fn main() {
    let x = 5;         // a variable; it can't change
    let mut total = 0; // `mut` lets it change
    for i in 1..=3 {   // 1, 2, 3 (`..=` includes the end; `1..3` would stop at 2)
        total += double(i);
    }
    let label = if total > 10 { "big" } else { "small" };
    println!("x = {}, total = {}, {}", x, total, label);
}
```

```output
x = 5, total = 12, big
```

**Walkthrough:**

- `fn double(n: i32) -> i32` takes a 32-bit integer and returns one. Parameter and return types are always written out.
- The body `n * 2` has no semicolon. In Rust the last expression of a block, without a semicolon, is the block's value, so it is what the function returns. `return n * 2;` also works and is used for returning early.
- `let` makes a variable that can't be changed. `let mut` makes one that can. Immutable is the default because most variables never need to change, and the compiler can then warn you when one changes by mistake.
- `if` is an expression too: `let label = if ... { "big" } else { "small" };` picks one of two values, like `?:` in other languages.
- `println!` ends in `!` because it is a **macro**, code that writes code. Each `{}` in the text is replaced by the next argument. `{:?}` prints a value in its debugging form, which you'll see below for lists and options.

```check
You delete the `mut` from `let mut total = 0;` and run the program. What happens?
- [ ] It runs and prints `total = 0` :: Rust doesn't silently ignore the change: assigning to an immutable variable is a compile error.
- [x] It doesn't compile: `cannot assign twice to immutable variable` :: `total += ...` changes `total`, so it must be declared `mut`. The error points at both the declaration and the assignment.
- [ ] It panics when the loop runs :: The mistake is caught before the program runs at all. Rust's compiler catches as much as it can before run time.
```

```check
`fn double(n: i32) -> i32 { n * 2; }`, with a semicolon after `n * 2`. What does the compiler say?
- [ ] Nothing; the semicolon is optional :: The semicolon matters: it turns the expression into a statement.
- [x] `mismatched types`: the body now ends in a statement, so it produces `()`, not an `i32` :: `()` (say "unit") is Rust's "no value". A block that ends with a statement has the value `()`, and the declared return type `i32` doesn't match it.
- [ ] It returns 0 :: Rust never invents a default return value.
```

## The Problem Rust Solves

Programs keep long-lived or variable-sized data, such as text, lists and maps, on the **heap**: memory that is requested while the program runs and must be given back when it is no longer needed. Three classic bugs come from giving it back wrongly:

- **Use after free:** memory is given back, then read or written through a pointer that still refers to it. The memory may already hold something else.
- **Double free:** two parts of the program each think they are responsible for the same memory and both give it back, corrupting the allocator.
- **Leak:** nobody gives it back, and the program's memory grows until it is killed.

These bugs are the cause of a large share of security vulnerabilities in C and C++ software. A garbage collector prevents them by finding unreachable memory at run time. Rust prevents them at compile time with a simple rule about who is responsible for each value.

## The Three Ownership Rules

1. Every value has exactly one **owner**, a variable.
2. There is one owner at a time.
3. When the owner goes out of scope, the value is **dropped**: its memory is freed.

```rust
fn main() {
    {
        let s = String::from("hello"); // s owns a String; its text lives on the heap
        println!("inside: {}", s);
    } // s goes out of scope here, so the String is dropped and its memory freed
    println!("after the block");
}
```

```output
inside: hello
after the block
```

**Walkthrough:** `String::from("hello")` makes a `String`: growable text whose characters live on the heap. The variable `s` owns it. The closing `}` ends `s`'s scope, and Rust inserts the code that frees the text right there. There is no `free()` to forget and no collector: the place memory is freed is decided by where the owner's scope ends. Adding `println!("{}", s);` after the block would not compile (`cannot find value s in this scope`): the name is gone, so nothing can use the freed memory.

## Move Semantics

What happens when one variable is assigned to another?

```rust
fn main() {
    let a = String::from("data");
    let b = a; // the String moves from a to b
    println!("b = {}", b);
    // println!("a = {}", a); // error[E0382]: borrow of moved value: `a`
}
```

```output
b = data
```

**Walkthrough:** A `String` value is three numbers kept in the variable itself: a pointer to the heap text, its length and its capacity. `let b = a;` copies those three numbers into `b`, so both would point at the same text. If both stayed usable, both would free that text at the end of `main`: a double free. Rust's answer is that the assignment **moves** ownership: `b` is the owner now and `a` can no longer be used. Uncomment the last line and the compiler stops you with `borrow of moved value: a`, and it points at the line where the move happened.

The text itself was not copied. A move is cheap: three numbers, whatever the size of the string.

```check
`let a = String::from("x"); let b = a; println!("{} {}", a, b);` What happens?
- [ ] Prints `x x` :: That would need two owners of the same text, which rule 2 forbids.
- [ ] Prints `x` once, because `a` is now empty :: Rust doesn't leave a moved-from variable empty: it forbids using it at all.
- [x] Compile error: `a` was moved into `b`, so `a` can't be used :: The fix depends on what you meant: use only `b`, or make a real copy with `a.clone()` if you need two separate strings.
```

## Copy Types and clone

```rust
fn main() {
    let x = 42;
    let y = x; // i32 is Copy: x is copied, and both stay usable
    println!("x = {}, y = {}", x, y);

    let s1 = String::from("hi");
    let s2 = s1.clone(); // an explicit, full copy of the heap text
    println!("s1 = {}, s2 = {}", s1, s2);
}
```

```output
x = 42, y = 42
s1 = hi, s2 = hi
```

**Walkthrough:** Numbers, `bool`, `char`, and tuples made only of those are **Copy** types. They live entirely in the variable, with nothing on the heap, so copying them is as cheap as moving them and there's nothing to free twice. For them, `let y = x;` copies and `x` stays usable. A `String` owns heap memory, so it moves. When you really do want two independent strings, `.clone()` copies the heap text too. Rust makes you write `clone()` on purpose: copying a large value costs time and memory, and the word makes that cost visible when you read the code.

## Ownership and Functions

Passing a value to a function works exactly like assigning it: the parameter becomes the owner.

```rust
fn take(s: String) -> usize {
    s.len()
} // s is dropped here: take owned it

fn give_back(mut s: String) -> String {
    s.push_str("!");
    s // returning moves ownership out to the caller
}

fn main() {
    let name = String::from("Ferris");
    let n = take(name); // name moves into take
    println!("length {}", n);
    // println!("{}", name); // error: name was moved

    let word = String::from("hello");
    let word = give_back(word); // moved in, changed, moved back out
    println!("{}", word);
}
```

```output
length 6
hello!
```

**Walkthrough:**

- `take(name)` moves the `String` into the parameter `s`. When `take` returns, `s` goes out of scope and the text is freed, so `name` can't be used afterwards.
- `give_back` takes ownership, changes the string (the parameter is declared `mut s` because `push_str` changes it), and returns it. Returning moves ownership back to the caller.
- `let word = give_back(word);` reuses the name `word` for the returned value. Declaring a new variable with the same name is called **shadowing**, and it's normal Rust for "the same thing, after this step".
- `usize` is the unsigned integer type Rust uses for lengths and positions. `.len()` returns the length in bytes, which equals the number of characters for plain ASCII text.

Moving a value in and back out works, but it's clumsy when a function only needs to look at a value. Level 1 introduces **borrowing** for that.

```check
After `let n = take(name);` you need `name` again. Which change makes that work without changing `take`?
- [x] Call `take(name.clone())`, so `take` gets its own copy :: That works, and costs a copy of the text. Level 1's way is to change `take` to borrow (`&String` or `&str`), so nothing is copied.
- [ ] Declare `name` with `let mut` :: `mut` lets a variable change; it doesn't stop a move.
- [ ] Use `name` before calling `take` :: Uses before the move are fine, but the question is about using it after.
```

## When Values Are Dropped

Predict the order of the lines before you look at the output.

```rust
struct Noisy(&'static str);

impl Drop for Noisy {
    fn drop(&mut self) {
        println!("dropping {}", self.0);
    }
}

fn main() {
    let _a = Noisy("a");
    let _b = Noisy("b");
    {
        let _c = Noisy("c");
        println!("inner scope ends");
    }
    let d = Noisy("d");
    drop(d); // drop takes ownership, so d is freed right now
    println!("main ends");
}
```

```output
inner scope ends
dropping c
dropping d
main ends
dropping b
dropping a
```

**Walkthrough:**

- `struct Noisy(&'static str);` declares a type that holds one piece of fixed text. You'll meet structs properly in Level 2. `impl Drop for Noisy` gives it a `drop` function that Rust calls automatically when a `Noisy` is dropped; here it only prints, so we can watch.
- `_c` lives in the inner block, so it is dropped at that block's `}`, after `inner scope ends`.
- `drop(d)` is an ordinary function from the standard library whose parameter takes ownership and then goes out of scope. Ending ownership early is how you free something before the scope ends.
- At the end of `main`, `_b` is dropped before `_a`: variables are dropped in **reverse** order of declaration. A later value may refer to an earlier one, so the later one must go first.
- The leading `_` in `_a` tells the compiler the variable is deliberately unused, so it doesn't warn.

```check
Why does Rust drop `_b` before `_a`?
- [ ] Alphabetical order :: The names don't matter; the order of declaration does.
- [x] Values are dropped in reverse order of declaration, because a later value may depend on an earlier one :: If `_b` held a reference to `_a`, dropping `_a` first would leave `_b` pointing at freed memory during its own drop.
- [ ] Shorter-lived values first, and `_b` is shorter-lived :: Both live until the end of `main`; reverse declaration order breaks the tie.
```

## Moving Values Out of a Vec

A `Vec<T>` is Rust's growable list; `vec![...]` builds one. A `Vec` owns its elements, so taking an element out moves it.

```rust
fn main() {
    let mut stack = vec![String::from("first"), String::from("second")];
    let top = stack.pop(); // Option<String>: the last element, moved out
    println!("{:?}", top);
    println!("{:?}", stack);

    let mut empty: Vec<String> = Vec::new();
    println!("{:?}", empty.pop());

    let names = vec![String::from("Ada"), String::from("Grace")];
    for name in names { // a `for` loop over a Vec takes ownership of each element in turn
        println!("{} has {} letters", name, name.len());
    }
    // names can't be used here: the loop consumed it
}
```

```output
Some("second")
["first"]
None
Ada has 3 letters
Grace has 5 letters
```

**Walkthrough:**

- `pop()` might find the list empty, so it doesn't return a `String`; it returns an `Option<String>`, which is either `Some(value)` or `None`. Rust has no null: a value that might be missing says so in its type, and the compiler makes you handle the missing case. Level 2 covers `Option` in depth. For now you need three things: build one with `Some(x)` or `None`, test it with `.is_none()` or `.is_some()`, and compare two of them with `==`.
- `Vec::new()` makes an empty list. The annotation `Vec<String>` tells Rust what it will hold, because nothing in an empty list shows the type.
- `for name in names` moves each element into `name`, one at a time, and consumes the vector. To loop without consuming, you borrow it (`for name in &names`), which is Level 1.

## When Not to Move

Moving is the default, not always the right choice:

- **The caller still needs the value.** Don't make every function take ownership and hand the value back. Borrow it instead (Level 1).
- **Cloning to calm the compiler.** Adding `.clone()` wherever there's a "moved value" error compiles, but it hides the design question of who should own the data, and copies cost time. Clone when you truly need two independent values.
- **Small plain values** like numbers and `bool` are Copy, so the question doesn't arise.

**SE lens:** Ownership turns a question that is usually answered in comments ("who frees this?") into something the compiler checks. When you design a Rust function, its signature says whether it consumes a value (`String`), only reads it (`&str`) or changes it in place (`&mut String`). A reader learns the function's effect on its arguments without opening it.

## Challenge: ownership_tracker

Write `fn take_longest(words: Vec<String>) -> Option<String>` that returns the longest word, moved out of the vector: no `clone()`.

- If several words share the longest length, return the **first** of them.
- An empty vector returns `None`.
- A vector of only empty strings returns `Some("")` (the first one).
- Length means `.len()`. The tests use plain ASCII words.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Loop with `for w in words`: each `w` is a `String` you own, so you can move it into your answer.
---
Keep two variables: `let mut best: Option<String> = None;` and `let mut best_len = 0;`.
---
Take `w` when `best.is_none() || w.len() > best_len`. Strictly greater keeps the first of equal-length words, and `is_none()` makes sure the first word is taken even when it is empty. Then `best_len = w.len(); best = Some(w);`, in that order: after `Some(w)` has moved `w`, you can't call `w.len()`.
```

```challenge
fn take_longest(words: Vec<String>) -> Option<String> {
    todo!()
}
```

```test
assert take_longest(vec![String::from("kiwi"), String::from("banana"), String::from("fig")]) == Some(String::from("banana"))
assert take_longest(vec![String::from("abc"), String::from("xyz"), String::from("pq")]) == Some(String::from("abc"))
assert take_longest(Vec::new()) == None
assert take_longest(vec![String::from("solo")]) == Some(String::from("solo")) && take_longest(vec![String::from("a"), String::from("bb"), String::from("ccc")]) == Some(String::from("ccc"))
assert take_longest(vec![String::new(), String::from("a"), String::new()]) == Some(String::from("a")) && take_longest(vec![String::new(), String::new()]) == Some(String::new())
```

```solution
fn take_longest(words: Vec<String>) -> Option<String> {
    let mut best: Option<String> = None;
    let mut best_len = 0;
    for w in words {
        if best.is_none() || w.len() > best_len {
            best_len = w.len();
            best = Some(w);
        }
    }
    best
}
```

## Challenge: shout

Write `fn shout(s: String) -> String` that takes ownership of the text and returns it in capitals with one `!` on the end:

- `shout(String::from("hello"))` is `"HELLO!"`.
- Text that already ends in `!` doesn't get a second one: `"wow!"` becomes `"WOW!"`.
- Empty text stays empty: `""` becomes `""`.

Three `String` methods you'll need: `s.to_uppercase()` returns a new `String` in capitals; `s.ends_with('!')` returns `true` or `false`; `s.push('!')` adds one character, and needs a `mut` variable. `s.is_empty()` tells you whether there is any text.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Handle the empty case first: `if s.is_empty() { return s; }`. `return` leaves the function early.
---
`let mut loud = s.to_uppercase();` makes a new string you own and can change.
---
`if !loud.ends_with('!') { loud.push('!'); }` and then end the function with `loud`, no semicolon.
```

```challenge
fn shout(s: String) -> String {
    todo!()
}
```

```test
assert shout(String::from("hello")) == "HELLO!"
assert shout(String::from("wow!")) == "WOW!" && shout(String::from("Rust is fun")) == "RUST IS FUN!"
assert shout(String::new()) == ""
assert shout(String::from("!")) == "!" && shout(String::from("a")) == "A!"
assert shout(String::from("stop!!")) == "STOP!!" && shout(String::from("x1 y2")) == "X1 Y2!"
```

```solution
fn shout(s: String) -> String {
    if s.is_empty() {
        return s;
    }
    let mut loud = s.to_uppercase();
    if !loud.ends_with('!') {
        loud.push('!');
    }
    loud
}
```

## Challenge: split_by_length

Write `fn split_by_length(words: Vec<String>, max: usize) -> (Vec<String>, Vec<String>)` that sorts the words into two new vectors and returns both as a **tuple**, a pair of values written `(first, second)`:

- the first vector holds the words whose length is at most `max`;
- the second holds the longer ones;
- both keep the words in their original order.

Move each `String` into its vector: no `clone()`. The function owns `words`, so it can give every element away.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Start with two empty vectors: `let mut short = Vec::new();` and `let mut long = Vec::new();`. Rust works out that they hold `String`s from what you push into them.
---
`for w in words { ... }` gives you each `String` by value, ready to move.
---
`if w.len() <= max { short.push(w) } else { long.push(w) }`, then end with `(short, long)`.
```

```challenge
fn split_by_length(words: Vec<String>, max: usize) -> (Vec<String>, Vec<String>) {
    todo!()
}
```

```test
fn owned(list: &[&str]) -> Vec<String> { list.iter().map(|s| s.to_string()).collect() }
assert split_by_length(owned(&["a", "abcd", "ab", "abcdef"]), 2) == (owned(&["a", "ab"]), owned(&["abcd", "abcdef"]))
assert split_by_length(owned(&["one", "three", "two"]), 3) == (owned(&["one", "two"]), owned(&["three"]))
assert split_by_length(Vec::new(), 5) == (Vec::new(), Vec::new())
assert split_by_length(owned(&["", "x"]), 0) == (owned(&[""]), owned(&["x"]))
assert split_by_length(owned(&["long", "longer"]), 10) == (owned(&["long", "longer"]), Vec::new()) && split_by_length(owned(&["zz", "yy"]), 1) == (Vec::new(), owned(&["zz", "yy"]))
```

```solution
fn split_by_length(words: Vec<String>, max: usize) -> (Vec<String>, Vec<String>) {
    let mut short = Vec::new();
    let mut long = Vec::new();
    for w in words {
        if w.len() <= max {
            short.push(w)
        } else {
            long.push(w)
        }
    }
    (short, long)
}
```
