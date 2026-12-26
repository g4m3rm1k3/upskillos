---
series: rust-fundamentals
level: 1
title: Borrowing and References
lang: rust
---

# Borrowing and References

Level 0 ended with a clumsy pattern: to let a function look at a `String`, you moved it in and moved it back out. Real Rust code rarely does that. Instead a function **borrows** the value: it gets a **reference**, uses it, and gives it back automatically when it's done, while the caller keeps ownership the whole time. This level covers shared and mutable references, the two borrowing rules and the bugs they prevent, and **slices**, references to part of a string or list.

## References: Borrowing Without Owning

```rust
fn length(s: &String) -> usize {
    s.len()
} // s is only a reference, so nothing is dropped here

fn main() {
    let name = String::from("Ferris");
    let n = length(&name); // lend name to length; main keeps ownership
    println!("{} has {} letters", name, n);
}
```

```output
Ferris has 6 letters
```

**Walkthrough:** `&name` makes a **reference** to `name`: a pointer that lets `length` read the `String` without owning it. The parameter type `&String` says "a reference to a String". When `length` ends, the reference goes away but the `String` doesn't, because `length` never owned it. That's why `name` is still usable on the next line. Calling a method on a reference (`s.len()`) works exactly as on the value itself; Rust follows the reference for you.

## Mutable References

A plain `&` reference is read-only. To let a function change the value, lend it with `&mut`.

```rust
fn add_suffix(s: &mut String) {
    s.push_str(" the crab");
}

fn main() {
    let mut name = String::from("Ferris");
    add_suffix(&mut name);
    println!("{}", name);

    let mut count = 10;
    let r = &mut count;
    *r += 1; // * follows the reference to the value it points at
    println!("{}", count);
}
```

```output
Ferris the crab
11
```

**Walkthrough:**

- Three things must agree: the variable is `let mut`, the caller writes `&mut name`, and the parameter type is `&mut String`. Each `mut` is a visible promise: anyone reading `add_suffix(&mut name)` knows this call may change `name`.
- `*r += 1` uses `*`, the **dereference** operator: `r` is the reference, `*r` is the number it points at. Methods follow references automatically (`s.push_str(...)`), but operators like `+=` on a plain number need the `*`.

```check
A function signature is `fn total(prices: &Vec<u32>) -> u32`. What can you tell without reading its body?
- [x] It reads the prices but can't change them, and the caller keeps the vector :: That's the point of writing borrowing into the type: `&` means read-only access for the length of the call.
- [ ] It takes the vector away from the caller :: Taking ownership would be `prices: Vec<u32>`, with no `&`.
- [ ] It may sort the prices in place :: Sorting changes the vector, which needs `&mut Vec<u32>`.
```

## The Two Borrowing Rules

At any moment, a value can have **either**:

1. any number of shared references (`&T`), **or**
2. exactly one mutable reference (`&mut T`),

but never both at once. And every reference must be valid: it can't outlive the value it points at.

A borrow lasts from where the reference is made to where it is **last used**, not to the end of the block. This program is fine:

```rust
fn main() {
    let mut scores = vec![10, 20, 30];
    let first = &scores[0]; // a shared borrow of scores starts
    let last = &scores[2];  // more shared borrows are fine
    println!("{} {}", first, last); // last use: both shared borrows end here
    scores.push(40);        // so changing scores is allowed now
    println!("{:?}", scores);
}
```

```output
10 30
[10, 20, 30, 40]
```

Now move the first `println!` below the `push`. The compiler refuses:

```text
error[E0502]: cannot borrow `scores` as mutable because it is also borrowed as immutable
  |     let first = &scores[0];
  |                  ------ immutable borrow occurs here
  |     scores.push(40);
  |     ^^^^^^^^^^^^^^^ mutable borrow occurs here
  |     println!("{} {}", first, last);
  |                       ----- immutable borrow later used here
```

**Why this rule exists:** a `Vec` keeps its elements in one block of heap memory. When `push` runs out of room, it moves every element to a bigger block and frees the old one. If `first` still pointed into the old block, reading it would be a use-after-free: exactly the bug from Level 0. In C++ the same mistake (keeping a pointer or iterator into a vector, then adding to it) compiles and fails at random at run time. In Rust it can't compile. The rule "readers or one writer, never both" is what makes that guarantee possible without checking anything at run time.

```check
Which of these compiles?
- [ ] `let r = &v; v.push(1); println!("{:?}", r);` :: `r` is used after the `push`, so a shared borrow is alive while `push` borrows `v` mutably.
- [x] `let r = &v; println!("{:?}", r); v.push(1);` :: `r` is last used before the `push`, so its borrow has already ended when `push` needs `v` mutably.
- [ ] `let a = &mut v; let b = &mut v; a.push(1); b.push(2);` :: Two mutable borrows are alive at once (`a` is used after `b` is made). Only one writer at a time.
```

## References Must Not Outlive Their Value

What if a function makes a `String` and tries to return a reference to it?

```text
fn make_name() -> &String {
    let s = String::from("Ferris");
    &s
} // s is dropped here, so the reference would point at freed memory

error[E0106]: missing lifetime specifier
  = help: this function's return type contains a borrowed value,
          but there is no value for it to be borrowed from
```

The `String` is dropped when `make_name` ends, so the reference would dangle. The compiler's message says it plainly: there is nothing for the result to be borrowed **from**. The fix is to return the `String` itself (`-> String`, ending with `s`), which moves ownership to the caller. A function can return a reference only to something that outlives the call, which in practice means something passed in through a parameter. Level 7 (lifetimes) shows how Rust tracks that.

## Slices: References to Part of a Value

A **slice** is a reference to a run of elements inside a string or list. `&str` is a string slice, `&[T]` a slice of a list.

```rust
fn main() {
    let text = String::from("hello brave world");
    let hello: &str = &text[0..5]; // bytes 0 up to, not including, 5
    let world = &text[12..];       // from byte 12 to the end
    println!("{} | {}", hello, world);

    let numbers = [3, 1, 4, 1, 5, 9];
    let middle: &[i32] = &numbers[2..4];
    println!("{:?} has {} items", middle, middle.len());

    let literal: &str = "string literals are &str already";
    println!("{}", literal.len());
}
```

```output
hello | world
[4, 1] has 2 items
32
```

**Walkthrough:**

- `&text[0..5]` borrows bytes 0 to 4 of `text` without copying them. A slice is a pointer plus a length.
- `[3, 1, 4, 1, 5, 9]` is an **array**: a fixed-size list, unlike a `Vec`. Slicing works the same on arrays and `Vec`s.
- A string literal like `"hello"` is already a `&str`: a slice of text stored inside the compiled program.
- Indexes into a string count **bytes**. `"é"` takes two bytes, so `&s[0..1]` on `"é"` would cut a character in half, and Rust panics rather than produce broken text. Methods such as `chars()` and `split_whitespace()`, below, always cut at character boundaries.

## Prefer &str and &[T] in Parameters

```rust
fn count_vowels(s: &str) -> usize {
    let mut n = 0;
    for c in s.chars() { // each character in turn
        if "aeiouAEIOU".contains(c) {
            n += 1;
        }
    }
    n
}

fn main() {
    let owned = String::from("Borrowing");
    println!("{}", count_vowels(&owned));      // a &String becomes &str automatically
    println!("{}", count_vowels("ownership")); // a literal is already &str
    println!("{}", count_vowels(&owned[0..3])); // a slice of a String works too
}
```

```output
3
3
1
```

**Walkthrough:** Writing the parameter as `&str` instead of `&String` makes `count_vowels` accept every kind of text: a borrowed `String` (Rust converts `&String` to `&str` for you, a **deref coercion**), a literal, or a slice of either. In the same way, write `&[T]` rather than `&Vec<T>` for a function that only reads a list. Ask for the least you need: a read-only slice is the most flexible thing a caller can give.

```check
You're writing `fn is_palindrome(word: ???) -> bool`, which only reads the word. Which parameter type?
- [ ] `String` :: That takes ownership, so every caller loses their string or has to clone it.
- [ ] `&String` :: It works for `String`s, but callers with a literal or a slice can't call it without first making a `String`.
- [x] `&str` :: Read-only, and it accepts `&String`, literals and slices alike.
```

## Looping Over Borrowed Elements

```rust
fn main() {
    let names = vec![String::from("Ada"), String::from("Grace")];
    for name in &names { // borrow each element: name is a &String
        println!("hello {}", name);
    }
    println!("still have {} names", names.len());

    let mut prices = vec![10, 20, 30];
    for p in &mut prices { // p is a &mut i32
        *p *= 2;
    }
    println!("{:?}", prices);
    for p in prices.iter_mut() { // the same thing, written as a method call
        *p += 1;
    }
    println!("{:?}", prices);

    let line = "  three   spaced words ";
    for word in line.split_whitespace() { // &str slices of line, no spaces
        print!("[{}]", word);
    }
    println!();
}
```

```output
hello Ada
hello Grace
still have 2 names
[20, 40, 60]
[21, 41, 61]
[three][spaced][words]
```

**Walkthrough:** `for name in &names` borrows the vector, so it survives the loop, unlike Level 0's `for name in names`. `for p in &mut prices` borrows it mutably and gives a `&mut i32` for each element, so `*p *= 2` changes the vector in place. `split_whitespace()` hands back slices of the original text between runs of spaces, tabs or newlines. `print!` is `println!` without the line break.

## Common Mistakes

- **Holding a reference while changing the collection.** Copy the value out first (`let first = scores[0];` copies an `i32`), or finish using the reference before the change.
- **Returning a reference to a local variable.** Return the owned value instead.
- **`&String` or `&Vec<T>` in a parameter.** Use `&str` or `&[T]`.
- **Cloning to get past a borrow error.** First check whether the borrow can simply end sooner, by reordering lines.

**SE lens:** The borrowing rules are the same discipline good concurrent code needs everywhere: data is either shared and read-only, or owned by one writer. Rust applies it to single-threaded code too, which is why its compiler can later promise that multi-threaded code has no data races.

## Challenge: borrow_checker

Write `fn first_word(text: &str) -> &str` that returns the first word of `text` as a slice of it:

- spaces at the start are skipped: `first_word("  hello world")` is `"hello"`;
- the word ends at the next space, or at the end of the text;
- text with no words (empty, or only spaces) returns `""`.

Only the space character `' '` separates words here. The result must borrow from `text`: return a slice, not a new `String`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`let t = text.trim_start();` gives a slice of `text` without the leading spaces.
---
`for (i, c) in t.char_indices()` gives each character with its byte position. When `c == ' '`, the word is `&t[..i]`: `return` it.
---
If the loop finishes without finding a space, the whole of `t` is one word (or empty): end the function with `t`.
```

```challenge
fn first_word(text: &str) -> &str {
    todo!()
}
```

```test
assert first_word("hello world") == "hello"
assert first_word("  hello world") == "hello" && first_word("a b c") == "a"
assert first_word("one") == "one" && first_word("one ") == "one"
assert first_word("") == "" && first_word("    ") == ""
assert { let s = String::from("borrowed text"); let w = first_word(&s); w == "borrowed" && w.as_ptr() == s.as_ptr() }
```

```solution
fn first_word(text: &str) -> &str {
    let t = text.trim_start();
    for (i, c) in t.char_indices() {
        if c == ' ' {
            return &t[..i];
        }
    }
    t
}
```

## Challenge: apply_bonus

Write `fn apply_bonus(scores: &mut Vec<u32>, bonus: u32) -> usize` that adds `bonus` to every score **in place**, never letting a score go above 100, and returns how many scores are at 100 afterwards.

For example, with scores `[50, 95, 100]` and a bonus of 10, the scores become `[60, 100, 100]` and the function returns `2`.

The bonus can be any `u32`, even `u32::MAX`. Adding that to a score overflows, and Rust stops the program with a panic rather than wrap around. `a.saturating_add(b)` adds without overflowing: it stops at the largest `u32`. `x.min(100)` gives the smaller of `x` and 100.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`for s in scores.iter_mut()` gives a `&mut u32` for each score.
---
`*s = s.saturating_add(bonus).min(100);` changes the score the reference points at.
---
Count as you go: `let mut capped = 0;` and `if *s == 100 { capped += 1; }` inside the loop, then end with `capped`.
```

```challenge
fn apply_bonus(scores: &mut Vec<u32>, bonus: u32) -> usize {
    todo!()
}
```

```test
assert { let mut v = vec![50, 95, 100]; let n = apply_bonus(&mut v, 10); v == vec![60, 100, 100] && n == 2 }
assert { let mut v = vec![1, 2, 3]; let n = apply_bonus(&mut v, 0); v == vec![1, 2, 3] && n == 0 }
assert { let mut v: Vec<u32> = Vec::new(); apply_bonus(&mut v, 5) == 0 && v.is_empty() }
assert { let mut v = vec![0, 99]; let n = apply_bonus(&mut v, u32::MAX); v == vec![100, 100] && n == 2 }
assert { let mut v = vec![90, 89]; let n = apply_bonus(&mut v, 10); let m = apply_bonus(&mut v, 1); v == vec![100, 100] && n == 1 && m == 2 }
```

```solution
fn apply_bonus(scores: &mut Vec<u32>, bonus: u32) -> usize {
    let mut capped = 0;
    for s in scores.iter_mut() {
        *s = s.saturating_add(bonus).min(100);
        if *s == 100 {
            capped += 1;
        }
    }
    capped
}
```

## Challenge: remove_short

Write `fn remove_short(words: &mut Vec<String>, min_len: usize) -> usize` that removes, in place, every word shorter than `min_len`, keeps the rest in their order, and returns how many it removed.

Two tools: `words.len()` before and after tells you how many went, and `words.retain(|w| w.len() >= min_len)` keeps only the words for which the test after `|w|` is true. `|w| ...` is a **closure**, a small unnamed function; Level 6 covers them. You may instead write a loop with an index and `words.remove(i)`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`let before = words.len();` first.
---
`words.retain(|w| w.len() >= min_len);`: the closure receives each word as a `&String`.
---
End with `before - words.len()`.
```

```challenge
fn remove_short(words: &mut Vec<String>, min_len: usize) -> usize {
    todo!()
}
```

```test
fn owned(list: &[&str]) -> Vec<String> { list.iter().map(|s| s.to_string()).collect() }
assert { let mut w = owned(&["a", "tree", "is", "green"]); let n = remove_short(&mut w, 3); w == owned(&["tree", "green"]) && n == 2 }
assert { let mut w = owned(&["abc", "de", "fgh"]); let n = remove_short(&mut w, 3); w == owned(&["abc", "fgh"]) && n == 1 }
assert { let mut w = owned(&["x", "y"]); let n = remove_short(&mut w, 0); w == owned(&["x", "y"]) && n == 0 }
assert { let mut w: Vec<String> = Vec::new(); remove_short(&mut w, 4) == 0 && w.is_empty() }
assert { let mut w = owned(&["", "ab", "a", "abcd"]); let n = remove_short(&mut w, 10); w.is_empty() && n == 4 }
```

```solution
fn remove_short(words: &mut Vec<String>, min_len: usize) -> usize {
    let before = words.len();
    words.retain(|w| w.len() >= min_len);
    before - words.len()
}
```
