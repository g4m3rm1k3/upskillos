---
series: rust-fundamentals
level: 7
title: Lifetimes
lang: rust
---

# Lifetimes

Level 1 promised that a reference can never outlive the value it points at. For most functions the compiler checks that on its own. But when a function takes several references and returns one, or a struct holds a reference, the compiler needs to know **which** input the output is borrowed from, and you tell it with a **lifetime annotation**: a name such as `'a`. Lifetimes don't change how long anything lives. They are labels that describe relationships between references, so the compiler can check every caller. This level covers when you need them, how to read and write them, structs that borrow, and `'static`.

## When the Compiler Asks

```text
fn longest(a: &str, b: &str) -> &str {
    if a.len() >= b.len() { a } else { b }
}

error[E0106]: missing lifetime specifier
  |
1 | fn longest(a: &str, b: &str) -> &str {
  |               ----     ----     ^ expected named lifetime parameter
  = help: this function's return type contains a borrowed value, but the
          signature does not say whether it is borrowed from `a` or `b`
```

The result is a reference into either `a` or `b`, chosen at run time. A caller needs to know how long the result stays valid, and that depends on which input it came from. The signature doesn't say, so the compiler asks. The fix:

```rust
fn longest<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

fn main() {
    let s1 = String::from("long string");
    {
        let s2 = String::from("xyz");
        let result = longest(&s1, &s2);
        println!("{}", result);
    }
    println!("{}", longest("ab", "abc"));
}
```

```output
long string
abc
```

**Walkthrough:**

- `<'a>` declares a lifetime parameter, like `<T>` declares a type parameter. `&'a str` reads "a string slice that is valid for at least the lifetime `'a`".
- Writing `'a` on both inputs and the output says: the result is valid only as long as **both** inputs are. The compiler picks `'a` at each call to be the overlap of the two borrows.
- The body doesn't change. The annotation only tells callers (and the compiler) what the function promises.

## The Compiler Holds Callers to It

Move the `println!` of `result` outside the inner block:

```text
let s1 = String::from("long string");
let result;
{
    let s2 = String::from("xyz");
    result = longest(&s1, &s2);
}
println!("{}", result);

error[E0597]: `s2` does not live long enough
  |         result = longest(&s1, &s2);
  |                               ^^^ borrowed value does not live long enough
  |     }
  |     - `s2` dropped here while still borrowed
  |     println!("{}", result);
  |                    ------ borrow later used here
```

Here `result` happens to point into `s1`, which is still alive. But the signature says the result may come from either input, so the compiler must assume the worst: that `result` points into `s2`, which is dropped at the `}`. The check is based on the signature alone, never on what the body happens to do at run time. That's what makes it reliable: change the body later and every caller is still correct.

```check
`fn pick<'a>(x: &'a str, y: &'a str) -> &'a str` always returns `x`. A caller passes a long-lived `x` and a short-lived `y`, then uses the result after `y` is gone. What happens?
- [ ] It compiles, because the result really comes from `x` :: The compiler checks against the signature, not the body.
- [x] It doesn't compile: the signature ties the result to both inputs, so it can't outlive `y` :: If the result truly only ever comes from `x`, say so: `fn pick<'a>(x: &'a str, y: &str) -> &'a str`. Then `y` can be short-lived.
- [ ] It compiles and the result dangles :: Rust never lets a reference dangle in safe code; that's the whole point.
```

## Elision: Why You Rarely Write Lifetimes

Most functions with references need no annotations, because the compiler fills them in with three **elision rules**:

1. Each reference parameter gets its own lifetime.
2. If there is exactly one input lifetime, the output gets it.
3. If one parameter is `&self` or `&mut self`, the output gets `self`'s lifetime.

```rust
fn first_word(s: &str) -> &str { // rule 2: one input, so the output borrows from s
    s.split_whitespace().next().unwrap_or("")
}

fn first_of<'a>(x: &'a str, _y: &str) -> &'a str { // two inputs: the result is tied to x only
    x
}

fn main() {
    let text = String::from("hello world");
    println!("{}", first_word(&text));

    let kept;
    {
        let temporary = String::from("short-lived");
        kept = first_of(&text, &temporary);
    } // temporary is dropped; kept is still fine, because it borrows only from text
    println!("{}", kept);
}
```

```output
hello
hello world
```

**Walkthrough:** `first_word` has one input reference, so rule 2 applies and no annotation is needed. `first_of` has two, so the elision rules can't decide; the annotation ties the result to `x` alone. That is more precise than `longest`, and it's why `kept` stays valid after `temporary` is dropped. When you do annotate, tie the output only to the inputs it really borrows from.

## Structs That Hold References

A struct that stores a reference must say how long that reference is valid, so the struct can never outlive the data it borrows.

```rust
struct Excerpt<'a> {
    text: &'a str,
}

impl<'a> Excerpt<'a> {
    fn first_sentence(&self) -> &'a str {
        match self.text.find('.') {
            Some(i) => &self.text[..=i],
            None => self.text,
        }
    }

    fn word_count(&self) -> usize {
        self.text.split_whitespace().count()
    }
}

fn main() {
    let novel = String::from("Call me Ishmael. Some years ago, never mind how long.");
    let first;
    {
        let ex = Excerpt { text: &novel };
        println!("{} words", ex.word_count());
        first = ex.first_sentence();
    } // ex is gone, but first borrows from novel, not from ex
    println!("{}", first);
}
```

```output
10 words
Call me Ishmael.
```

**Walkthrough:**

- `struct Excerpt<'a> { text: &'a str }` says an `Excerpt` borrows text for some lifetime `'a`, and can't be used after that text is gone.
- `impl<'a> Excerpt<'a>` declares `'a` for the methods, like `impl<T>` for a generic type.
- `first_sentence` returns `&'a str`, not plain `&str`. With plain `&str`, rule 3 would tie the result to `&self`, the short-lived `Excerpt`, and `first` couldn't outlive `ex`. Returning `&'a str` says "this borrows from the original text", which is the truth and lets the result outlive the wrapper.
- `find('.')` returns the byte position of the first `.`, and `..=i` includes it.

Structs that borrow are useful for short-lived views over data, such as parsers and iterators. For data a struct should keep, store owned values (`String`, `Vec`) instead, and the lifetime question disappears.

```check
Why does `first_sentence` return `&'a str` instead of `&str`?
- [ ] Plain `&str` isn't allowed in a method :: It is allowed; elision rule 3 ties it to `&self`.
- [x] So the result is tied to the borrowed text, not to the `Excerpt`, and can outlive the `Excerpt` :: With `&str`, `first = ex.first_sentence()` would stop compiling, because `first` would be borrowing from `ex`.
- [ ] It makes the function faster :: Lifetimes exist only at compile time; they produce no code.
```

## 'static

```rust
fn kind(n: i32) -> &'static str {
    if n < 0 { "negative" } else if n == 0 { "zero" } else { "positive" }
}

fn main() {
    let label: &'static str = "stored inside the compiled program";
    println!("{}", label);
    for n in [-3, 0, 8] {
        println!("{} is {}", n, kind(n));
    }
}
```

```output
stored inside the compiled program
-3 is negative
0 is zero
8 is positive
```

**Walkthrough:** `'static` is the lifetime of the whole program. String literals are `&'static str` because their text is part of the compiled program and never freed, so `kind` can return one without borrowing from any input. When the compiler suggests adding `'static` to fix an error, think first: usually the real fix is to return an owned value (`String`) or to shorten a borrow, not to demand that data live forever.

## Common Mistakes

- **Adding lifetimes everywhere.** Try without them first; add one where the compiler asks, and tie the output only to what it borrows from.
- **Returning a reference to something created inside the function.** No annotation can fix that. Return the owned value.
- **Structs that borrow when they should own.** If a struct is kept around, give it `String` fields, not `&str`.

**SE lens:** A lifetime in a signature is documentation the compiler enforces: `fn get<'a>(map: &'a Cache, key: &str) -> &'a Value` tells every reader that the value lives inside the cache, not inside the key. In C or C++ that fact lives in a comment, and the comment can be wrong.

## Challenge: longest_word

Write `fn longest_word<'a>(a: &'a str, b: &'a str) -> &'a str` that returns the longest **word** in either text (words are separated by whitespace), as a slice of that text:

- if words tie on length, the one from `a` wins, and within one text the earlier word wins;
- if neither text has any words, return `""`;
- length is measured with `.len()`; the tests use ASCII.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`a.split_whitespace().chain(b.split_whitespace())` gives every word of `a`, then every word of `b`, all as `&'a str`.
---
Keep `let mut best = "";` and replace it only when a word is strictly longer: that keeps the first of equal-length words.
---
`for w in a.split_whitespace().chain(b.split_whitespace()) { if w.len() > best.len() { best = w; } } best`
```

```challenge
fn longest_word<'a>(a: &'a str, b: &'a str) -> &'a str {
    todo!()
}
```

```test
assert longest_word("the quick fox", "a lazy dog") == "quick"
assert longest_word("one two", "three four") == "three" && longest_word("abc", "xyz") == "abc"
assert longest_word("", "") == "" && longest_word("   ", " \t ") == ""
assert longest_word("aa bb", "cc") == "aa" && longest_word("", "solo") == "solo"
assert { let x = String::from("tiny words"); let y = String::from("enormous"); let w = longest_word(&x, &y); w == "enormous" && w.as_ptr() == y.as_ptr() }
```

```solution
fn longest_word<'a>(a: &'a str, b: &'a str) -> &'a str {
    let mut best = "";
    for w in a.split_whitespace().chain(b.split_whitespace()) {
        if w.len() > best.len() {
            best = w;
        }
    }
    best
}
```

## Challenge: text_view

Complete `TextView`, a borrowed view over some text:

- `sentences()` returns the sentences: the text split at each `.`, `!` or `?`, each piece trimmed of surrounding whitespace, empty pieces left out. The punctuation itself is not included.
- `longest_sentence()` returns the sentence with the most characters (`.len()`), the first on ties, or `None` if there are none.
- `count_word(word)` counts the words (split on whitespace, punctuation `.,!?` trimmed from each end) equal to `word`, ignoring case.

The return types use `'a`, so the results borrow from the original text and stay usable after the `TextView` itself is gone; one of the tests depends on that.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`self.text.split(|c| c == '.' || c == '!' || c == '?')` splits at any of the three. Then `.map(|s| s.trim()).filter(|s| !s.is_empty()).collect()`.
---
`longest_sentence`: loop over `self.sentences()` keeping the first strictly longer one, or use `max_by_key`, but remember `max_by_key` returns the **last** maximum on ties.
---
`count_word`: `self.text.split_whitespace().map(|w| w.trim_matches(|c| c == '.' || c == ',' || c == '!' || c == '?')).filter(|w| w.eq_ignore_ascii_case(word)).count()`.
```

```challenge
struct TextView<'a> {
    text: &'a str,
}

impl<'a> TextView<'a> {
    fn new(text: &'a str) -> TextView<'a> {
        TextView { text }
    }

    fn sentences(&self) -> Vec<&'a str> {
        todo!()
    }

    fn longest_sentence(&self) -> Option<&'a str> {
        todo!()
    }

    fn count_word(&self, word: &str) -> usize {
        todo!()
    }
}
```

```test
assert TextView::new("Hi there. How are you? Great!").sentences() == vec!["Hi there", "How are you", "Great"]
assert TextView::new("  ...  ").sentences().is_empty() && TextView::new("no punctuation at all").sentences() == vec!["no punctuation at all"]
assert TextView::new("Short. A bit longer. Same size?").longest_sentence() == Some("A bit longer") && TextView::new("ab. cd.").longest_sentence() == Some("ab") && TextView::new("").longest_sentence() == None
assert TextView::new("The cat saw the dog. THE end, the.").count_word("the") == 4 && TextView::new("Wait, wait! Wait?").count_word("WAIT") == 3 && TextView::new("other words").count_word("the") == 0
assert { let text = String::from("First one. Second one!"); let kept; { let view = TextView::new(&text); kept = view.sentences(); } kept == vec!["First one", "Second one"] }
```

```solution
struct TextView<'a> {
    text: &'a str,
}

impl<'a> TextView<'a> {
    fn new(text: &'a str) -> TextView<'a> {
        TextView { text }
    }

    fn sentences(&self) -> Vec<&'a str> {
        self.text
            .split(|c| c == '.' || c == '!' || c == '?')
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
            .collect()
    }

    fn longest_sentence(&self) -> Option<&'a str> {
        let mut best: Option<&'a str> = None;
        for s in self.sentences() {
            match best {
                Some(b) if b.len() >= s.len() => {}
                _ => best = Some(s),
            }
        }
        best
    }

    fn count_word(&self, word: &str) -> usize {
        self.text
            .split_whitespace()
            .map(|w| w.trim_matches(|c| c == '.' || c == ',' || c == '!' || c == '?'))
            .filter(|w| w.eq_ignore_ascii_case(word))
            .count()
    }
}
```

## Challenge: tokenizer

Make `Tokens` an iterator that splits text into tokens, each a slice of the original text:

- runs of letters, digits and `_` form a **word** token: `"hello"`, `"x1"`, `"snake_case"`;
- each of the punctuation characters `, . ; : ! ? ( )` is a token on its own;
- whitespace separates tokens and is never returned;
- any other character is also a token on its own (so nothing is silently lost).

`tokens("Hi, Bob!")` yields `"Hi"`, `","`, `"Bob"`, `"!"`. The struct keeps `rest`, the part of the text not yet tokenized, and `next` cuts the next token off the front of it.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Start `next` with `self.rest = self.rest.trim_start();` and `let first = self.rest.chars().next()?;`: the `?` ends the iteration when nothing is left.
---
A word: find where it ends with `let end = self.rest.find(|c: char| !(c.is_alphanumeric() || c == '_')).unwrap_or(self.rest.len());`. Any other character is a token of `first.len_utf8()` bytes.
---
Cut it off: `let (token, rest) = self.rest.split_at(end); self.rest = rest; Some(token)`. Because `self.rest` is a `&'a str`, the token is a `&'a str` too, borrowed from the original text, not from `self`.
```

```challenge
struct Tokens<'a> {
    rest: &'a str,
}

fn tokens(text: &str) -> Tokens<'_> {
    Tokens { rest: text }
}

impl<'a> Iterator for Tokens<'a> {
    type Item = &'a str;

    fn next(&mut self) -> Option<&'a str> {
        todo!()
    }
}
```

```test
fn all(text: &str) -> Vec<&str> { tokens(text).collect() }
assert all("Hi, Bob!") == vec!["Hi", ",", "Bob", "!"]
assert all("f(x1, snake_case);") == vec!["f", "(", "x1", ",", "snake_case", ")", ";"]
assert all("") == Vec::<&str>::new() && all("   \n\t ") == Vec::<&str>::new() && all("word") == vec!["word"]
assert all("a+b = c") == vec!["a", "+", "b", "=", "c"] && all("...") == vec![".", ".", "."] && all("café ok") == vec!["café", "ok"]
assert { let src = String::from("  keep: these"); let first = tokens(&src).next().unwrap(); first == "keep" && first.as_ptr() == src[2..].as_ptr() && tokens(&src).count() == 3 }
```

```solution
struct Tokens<'a> {
    rest: &'a str,
}

fn tokens(text: &str) -> Tokens<'_> {
    Tokens { rest: text }
}

impl<'a> Iterator for Tokens<'a> {
    type Item = &'a str;

    fn next(&mut self) -> Option<&'a str> {
        self.rest = self.rest.trim_start();
        let first = self.rest.chars().next()?;
        let end = if first.is_alphanumeric() || first == '_' {
            self.rest
                .find(|c: char| !(c.is_alphanumeric() || c == '_'))
                .unwrap_or(self.rest.len())
        } else {
            first.len_utf8()
        };
        let (token, rest) = self.rest.split_at(end);
        self.rest = rest;
        Some(token)
    }
}
```
