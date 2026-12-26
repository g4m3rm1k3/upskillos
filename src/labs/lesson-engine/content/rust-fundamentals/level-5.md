---
series: rust-fundamentals
level: 5
title: Collections and Strings
lang: rust
---

# Collections and Strings

Almost every program stores many values and works with text. Rust's standard library gives you a small set of collections, each with a clear job: `Vec<T>` for an ordered list, `HashMap<K, V>` for looking up values by key, `HashSet<T>` for "have I seen this?", and `BTreeMap` when you need keys kept in order. Text comes in two forms, the owned `String` and the borrowed `&str`, and both are always valid UTF-8. This level shows how to use each one the Rust way, what each costs, and the mistakes the compiler and the run time catch.

## Vec: The Default Collection

```rust
fn main() {
    let mut v = vec![5, 3, 8, 3];
    v.push(1);
    println!("{:?} len {}", v, v.len());

    println!("{:?} {:?}", v.get(2), v.get(10)); // Option: None when out of range
    println!("{}", v[2]);                      // indexing: panics when out of range

    v.sort();
    v.dedup(); // removes repeats that sit next to each other
    println!("{:?}", v);
    println!("{}", v.contains(&8));

    let removed = v.remove(0); // shifts every later element left
    println!("removed {}, now {:?}", removed, v);

    let total: i32 = v.iter().sum();
    println!("sum {}", total);
}
```

```output
[5, 3, 8, 3, 1] len 5
Some(8) None
8
[1, 3, 5, 8]
true
removed 1, now [3, 5, 8]
sum 16
```

**Walkthrough:**

- `v.get(i)` returns an `Option<&T>`, so a bad position is a value you handle. `v[i]` returns the element directly and **panics** if `i` is out of range. Use `get` when the position comes from outside your code; use `[]` when a bad position would be your own bug.
- `sort()` sorts in place. `dedup()` only removes **adjacent** repeats, so it's usually called after `sort()`.
- `remove(0)` has to shift every later element, so it gets slower as the list grows; `pop()` from the end doesn't. A `VecDeque` from `std::collections` is the queue type for removing from the front.
- `v.iter().sum()` adds the elements. `sum` can produce several number types, so the result's type is written on `total`.

## String and &str

```rust
fn main() {
    let mut s = String::from("Hello");
    s.push_str(", world");
    s.push('!');
    println!("{}", s);

    let greeting = format!("{} ({} bytes)", s, s.len());
    println!("{}", greeting);

    let word = "héllo";
    println!("{} bytes, {} chars", word.len(), word.chars().count());
    println!("{}", word.to_uppercase());

    let csv = " a, b ,c ";
    let parts: Vec<&str> = csv.split(',').map(|p| p.trim()).collect();
    println!("{:?}", parts);

    println!("{}", "one two".replace(' ', "_"));
    println!("{}", "Rust".starts_with("Ru"));

    let owned: String = "slice".to_string(); // &str -> String
    let borrowed: &str = &owned;            // String -> &str
    println!("{} {}", owned, borrowed);
}
```

```output
Hello, world!
Hello, world! (13 bytes)
6 bytes, 5 chars
HÉLLO
["a", "b", "c"]
one_two
true
slice slice
```

**Walkthrough:**

- A `String` owns growable text on the heap; a `&str` borrows text from somewhere else (a `String`, or a literal in the program). Functions take `&str` and return `String` when they create new text.
- Text is UTF-8, so a character can take more than one byte: `é` takes two. `len()` counts bytes; `chars().count()` counts characters. For that reason Rust doesn't allow `word[1]`: indexing a string by position doesn't compile, because "the second byte" might be half of a character. Use `chars()`, or slice at positions you got from methods like `find` or `char_indices`.
- `csv.split(',').map(|p| p.trim()).collect()` splits, trims each part and gathers the parts into a `Vec<&str>`. `collect` can build several kinds of collection, so the variable's type says which. The parts are slices of `csv`: nothing was copied. Level 6 covers this iterator style.
- `.to_string()` (or `String::from`) makes an owned copy; `&owned` borrows it as `&str`.

```check
Why doesn't `let c = word[0];` compile when `word` is a `String`?
- [ ] Strings are immutable :: Indexing only reads, and `String` can change anyway.
- [x] A string is UTF-8 bytes, and a byte position might fall inside a character, so Rust doesn't offer indexing by position :: Use `word.chars().next()` for the first character, or `word.as_bytes()[0]` if you really want the first byte.
- [ ] You must write `word.get(0)` :: `get` on a string takes a range of bytes, like `word.get(0..1)`, and returns `Option<&str>`. It isn't a character lookup.
```

## HashMap: Lookup by Key

```rust
use std::collections::HashMap;

fn main() {
    let mut stock: HashMap<String, u32> = HashMap::new();
    stock.insert(String::from("apple"), 3);
    stock.insert(String::from("pear"), 0);
    stock.insert(String::from("apple"), 5); // same key: the value is replaced

    println!("{:?}", stock.get("apple")); // Option<&u32>
    println!("{:?}", stock.get("kiwi"));
    println!("{}", stock.contains_key("pear"));

    let text = "the cat and the hat and the bat";
    let mut counts: HashMap<&str, usize> = HashMap::new();
    for word in text.split_whitespace() {
        *counts.entry(word).or_insert(0) += 1;
    }

    let mut pairs: Vec<(&str, usize)> = counts.into_iter().collect();
    pairs.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(b.0)));
    println!("{:?}", pairs);
}
```

```output
Some(5)
None
true
[("the", 3), ("and", 2), ("bat", 1), ("cat", 1), ("hat", 1)]
```

**Walkthrough:**

- `insert` adds a key and value, replacing any value already there. `get` returns `Option<&V>`. A `HashMap<String, _>` can be searched with a plain `&str` like `"apple"`, so there's no need to build a `String` just to look something up.
- `counts.entry(word).or_insert(0)` finds the entry for `word`, inserts `0` if it's missing, and returns a `&mut usize` to the value. `*... += 1` adds to it. This **entry API** does the look-up once, where "check, then insert, then update" would do it two or three times.
- A `HashMap` has **no order**: printing or looping over one gives an order that can differ between runs. To show results, put them in a `Vec` and sort it. `sort_by` takes a closure that compares two items: `b.1.cmp(&a.1)` sorts counts from high to low, and `.then(a.0.cmp(b.0))` breaks ties by word, A to Z. `cmp` returns an `Ordering` (`Less`, `Equal`, `Greater`).
- `counts.into_iter()` consumes the map and yields its `(key, value)` pairs.

```check
A program prints a `HashMap` with `{:?}` and the test compares the printed text. The test passes on one run and fails on the next. Why?
- [x] A `HashMap`'s iteration order isn't fixed, and Rust deliberately varies it between runs :: Sort the entries into a `Vec` first, or use a `BTreeMap`, whose keys are always in order.
- [ ] `{:?}` output is random for maps :: The printing is faithful; it's the order of the entries that varies.
- [ ] The test has a race condition :: Nothing runs in parallel here. The hashing uses a random seed per run, which protects against attacks that feed in keys chosen to collide.
```

## HashSet and BTreeMap

```rust
use std::collections::{BTreeMap, HashSet};

fn main() {
    let mut seen = HashSet::new();
    for tag in ["rust", "web", "rust", "cli"] {
        if !seen.insert(tag) { // insert returns false if the value was already there
            println!("repeat: {}", tag);
        }
    }
    println!("{} unique", seen.len());

    let a: HashSet<i32> = [1, 2, 3, 4].into_iter().collect();
    let b: HashSet<i32> = [3, 4, 5].into_iter().collect();
    let mut both: Vec<i32> = a.intersection(&b).copied().collect();
    both.sort();
    println!("{:?}", both);

    let mut by_len: BTreeMap<usize, Vec<&str>> = BTreeMap::new();
    for w in ["kiwi", "fig", "apple", "pear", "yam"] {
        by_len.entry(w.len()).or_insert_with(Vec::new).push(w);
    }
    println!("{:?}", by_len); // keys always in sorted order
}
```

```output
repeat: rust
3 unique
[3, 4]
{3: ["fig", "yam"], 4: ["kiwi", "pear"], 5: ["apple"]}
```

**Walkthrough:**

- A `HashSet<T>` keeps each value once. `insert` returns `true` if the value was new, which makes "first time I've seen this?" a single call. Sets also offer `intersection`, `union` and `difference`.
- `.copied()` turns the `&i32`s the intersection yields into `i32`s.
- A `BTreeMap` is a map that keeps its keys sorted. It's a little slower than a `HashMap` for single look-ups, and its output order is predictable. `or_insert_with(Vec::new)` makes the empty list only when the key is missing.
- Keys of a `HashMap` or `HashSet` must implement `Eq` and `Hash`; keys of a `BTreeMap` must implement `Ord`. `#[derive(PartialEq, Eq, Hash)]` makes your own types usable as keys.

## Choosing a Collection

| Need | Use |
|---|---|
| An ordered list, add at the end | `Vec<T>` |
| Add or remove at both ends | `VecDeque<T>` |
| Find a value by key | `HashMap<K, V>` |
| The same, with keys in order | `BTreeMap<K, V>` |
| "Have I seen it?", unique values | `HashSet<T>` (or `BTreeSet<T>` for order) |

Start with `Vec`. A short `Vec` searched in a loop is often faster than a map, because its elements sit side by side in memory. Switch to a map or set when look-ups by key become frequent or the collection grows large.

**SE lens:** The collection you pick documents intent. A `HashSet` tells the reader "duplicates don't matter here"; a `BTreeMap` tells them "order of keys matters". Picking the type that matches the meaning removes code: no hand-written duplicate checks, no sorting before every print.

## Challenge: word_frequency

Write `fn word_frequency(text: &str) -> Vec<(String, usize)>` that counts the words in `text`:

- words are separated by whitespace;
- each word is made lower case, and punctuation at its start and end is removed: `"Hello,"` and `"hello"` are the same word. A word that is only punctuation, such as `"--"`, is skipped;
- the result is sorted by count, highest first, then by word, A to Z.

`w.trim_matches(|c: char| !c.is_alphanumeric())` removes every non-letter, non-digit character from both ends of `w`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`let mut counts: HashMap<String, usize> = HashMap::new();` (with `use std::collections::HashMap;` at the top), then `for raw in text.split_whitespace()`.
---
`let w = raw.trim_matches(|c: char| !c.is_alphanumeric()).to_lowercase(); if w.is_empty() { continue; }` then `*counts.entry(w).or_insert(0) += 1;`.
---
`let mut pairs: Vec<(String, usize)> = counts.into_iter().collect(); pairs.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(&b.0))); pairs`.
```

```challenge
use std::collections::HashMap;

fn word_frequency(text: &str) -> Vec<(String, usize)> {
    todo!()
}
```

```test
fn pairs(list: &[(&str, usize)]) -> Vec<(String, usize)> { list.iter().map(|(w, n)| (w.to_string(), *n)).collect() }
assert word_frequency("the cat and the hat") == pairs(&[("the", 2), ("and", 1), ("cat", 1), ("hat", 1)])
assert word_frequency("Hello, hello! HELLO?") == pairs(&[("hello", 3)])
assert word_frequency("") == pairs(&[]) && word_frequency("  -- !! ") == pairs(&[])
assert word_frequency("b a c a b a") == pairs(&[("a", 3), ("b", 2), ("c", 1)])
assert word_frequency("(Rust's) rust's\tnew\nNew") == pairs(&[("new", 2), ("rust's", 2)]) && word_frequency("x1 X1 y2") == pairs(&[("x1", 2), ("y2", 1)])
```

```solution
use std::collections::HashMap;

fn word_frequency(text: &str) -> Vec<(String, usize)> {
    let mut counts: HashMap<String, usize> = HashMap::new();
    for raw in text.split_whitespace() {
        let w = raw.trim_matches(|c: char| !c.is_alphanumeric()).to_lowercase();
        if w.is_empty() {
            continue;
        }
        *counts.entry(w).or_insert(0) += 1;
    }
    let mut pairs: Vec<(String, usize)> = counts.into_iter().collect();
    pairs.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(&b.0)));
    pairs
}
```

## Challenge: group_by_initial

Write `fn group_by_initial(words: &[&str]) -> BTreeMap<char, Vec<String>>` that groups words under their first letter:

- the key is the word's first character, made lower case (`c.to_ascii_lowercase()`);
- each list keeps the words in their original order and spelling;
- empty strings are skipped.

`BTreeMap` keeps the keys in order, so the result prints the same way every time.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`let mut groups = BTreeMap::new();` (with `use std::collections::BTreeMap;`), then `for &w in words`.
---
`let first = match w.chars().next() { Some(c) => c.to_ascii_lowercase(), None => continue };` skips empty strings.
---
`groups.entry(first).or_insert_with(Vec::new).push(w.to_string());`, and return `groups`.
```

```challenge
use std::collections::BTreeMap;

fn group_by_initial(words: &[&str]) -> BTreeMap<char, Vec<String>> {
    todo!()
}
```

```test
fn owned(list: &[&str]) -> Vec<String> { list.iter().map(|s| s.to_string()).collect() }
assert { let g = group_by_initial(&["apple", "Avocado", "banana", "apricot"]); g.len() == 2 && g[&'a'] == owned(&["apple", "Avocado", "apricot"]) && g[&'b'] == owned(&["banana"]) }
assert { let g = group_by_initial(&["zeta", "alpha", "Mu"]); g.keys().copied().collect::<Vec<char>>() == vec!['a', 'm', 'z'] && g[&'m'] == owned(&["Mu"]) }
assert group_by_initial(&[]).is_empty() && group_by_initial(&["", ""]).is_empty()
assert { let g = group_by_initial(&["", "x", "", "X"]); g.len() == 1 && g[&'x'] == owned(&["x", "X"]) }
assert { let g = group_by_initial(&["1st", "2nd", "1up"]); g[&'1'] == owned(&["1st", "1up"]) && g[&'2'] == owned(&["2nd"]) }
```

```solution
use std::collections::BTreeMap;

fn group_by_initial(words: &[&str]) -> BTreeMap<char, Vec<String>> {
    let mut groups = BTreeMap::new();
    for &w in words {
        let first = match w.chars().next() {
            Some(c) => c.to_ascii_lowercase(),
            None => continue,
        };
        groups.entry(first).or_insert_with(Vec::new).push(w.to_string());
    }
    groups
}
```

## Challenge: dedupe_tags

Write `fn dedupe_tags(tags: &[&str]) -> (Vec<String>, Vec<String>)` that returns two lists:

- the **unique** tags, each kept once, in the order they first appear;
- the **repeated** tags: each tag that appears more than once, listed once, in the order its second appearance comes.

Tags are compared ignoring case and surrounding spaces, and stored lower case and trimmed: `" Rust"` and `"rust"` are the same tag, `"rust"`. Empty tags (after trimming) are ignored.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Two sets: `seen` (tags met at least once) and `reported` (tags already put in the repeated list), plus the two output vectors. `use std::collections::HashSet;`.
---
For each tag: `let t = tag.trim().to_lowercase(); if t.is_empty() { continue; }`.
---
`if seen.insert(t.clone()) { unique.push(t); } else if reported.insert(t.clone()) { repeated.push(t); }`: `insert` returns `false` when the value was already there.
```

```challenge
use std::collections::HashSet;

fn dedupe_tags(tags: &[&str]) -> (Vec<String>, Vec<String>) {
    todo!()
}
```

```test
fn owned(list: &[&str]) -> Vec<String> { list.iter().map(|s| s.to_string()).collect() }
assert dedupe_tags(&["rust", "web", "rust", "cli"]) == (owned(&["rust", "web", "cli"]), owned(&["rust"]))
assert dedupe_tags(&[" Rust", "rust ", "RUST", "Web"]) == (owned(&["rust", "web"]), owned(&["rust"]))
assert dedupe_tags(&[]) == (Vec::new(), Vec::new()) && dedupe_tags(&["", "  "]) == (Vec::new(), Vec::new())
assert dedupe_tags(&["a", "b", "b", "a", "a"]) == (owned(&["a", "b"]), owned(&["b", "a"]))
assert dedupe_tags(&["x", " ", "y", "z"]) == (owned(&["x", "y", "z"]), Vec::new()) && dedupe_tags(&["q", "Q", "q"]) == (owned(&["q"]), owned(&["q"]))
```

```solution
use std::collections::HashSet;

fn dedupe_tags(tags: &[&str]) -> (Vec<String>, Vec<String>) {
    let mut seen = HashSet::new();
    let mut reported = HashSet::new();
    let mut unique = Vec::new();
    let mut repeated = Vec::new();
    for tag in tags {
        let t = tag.trim().to_lowercase();
        if t.is_empty() {
            continue;
        }
        if seen.insert(t.clone()) {
            unique.push(t);
        } else if reported.insert(t.clone()) {
            repeated.push(t);
        }
    }
    (unique, repeated)
}
```
