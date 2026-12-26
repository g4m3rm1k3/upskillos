---
series: rust-fundamentals
level: 8
title: Smart Pointers — Box, Rc and RefCell
lang: rust
---

# Smart Pointers — Box, Rc and RefCell

Ownership as you've used it so far has one owner per value, and borrowing rules checked at compile time. That covers most programs, but not all data shapes. A tree's node contains more nodes, of a size nobody knows in advance. Several parts of a program may need to share one value, with none of them clearly its owner. Sometimes a value must be changed through a shared reference. **Smart pointers** are standard-library types that own a value and add one ability each: `Box<T>` puts a value on the heap, `Rc<T>` lets several owners share it, and `RefCell<T>` moves the borrowing check from compile time to run time. This level covers each one, the common combination `Rc<RefCell<T>>`, and `Weak` for breaking reference cycles.

## Box: A Value on the Heap

```rust
#[derive(Debug)]
enum List {
    Cons(i32, Box<List>),
    Nil,
}

use List::{Cons, Nil};

fn sum(list: &List) -> i32 {
    match list {
        Cons(value, rest) => value + sum(rest),
        Nil => 0,
    }
}

fn main() {
    let b = Box::new(5);
    println!("{}", *b + 1);

    let list = Cons(1, Box::new(Cons(2, Box::new(Cons(3, Box::new(Nil))))));
    println!("{}", sum(&list));
    println!("{:?}", list);
}
```

```output
6
6
Cons(1, Cons(2, Cons(3, Nil)))
```

**Walkthrough:**

- `Box::new(5)` puts the 5 on the heap and gives you a `Box<i32>` that owns it. `*b` follows the pointer, like a reference. When the box is dropped, the heap memory is freed: ownership as usual, plus one heap allocation.
- Why `List` needs it: Rust must know the size of every type to store it. Written as `Cons(i32, List)`, a `List` would contain a `List`, which contains a `List`, forever, and the compiler stops with `error[E0072]: recursive type List has infinite size`. A `Box<List>` is a pointer, one fixed size, so the recursion now goes through the heap.
- `use List::{Cons, Nil};` lets the variants be written without the `List::` prefix.
- In `sum`, `rest` is a `&Box<List>`, and passing it where a `&List` is expected works automatically (deref coercion, as with `&String` to `&str` in Level 1).

Use `Box` for recursive types (trees, linked lists, expression trees), for `Box<dyn Trait>` (Level 4), and to move a very large value without copying its bytes.

## Rc: Several Owners

```rust
use std::rc::Rc;

fn main() {
    let shared = Rc::new(String::from("config"));
    println!("owners: {}", Rc::strong_count(&shared));

    let a = Rc::clone(&shared);
    {
        let b = Rc::clone(&shared);
        println!("owners: {}", Rc::strong_count(&shared));
        println!("{} {}", a, b);
    } // b is dropped: one owner fewer
    println!("owners: {}", Rc::strong_count(&shared));
}
```

```output
owners: 1
owners: 3
config config
owners: 2
```

**Walkthrough:** `Rc<T>` ("reference counted") keeps the value on the heap together with a count of its owners. `Rc::clone(&shared)` doesn't copy the `String`: it adds one to the count and returns another pointer to the same value. Each dropped `Rc` takes one off, and when the count reaches zero the value is freed. Writing `Rc::clone(&x)` rather than `x.clone()` is a convention that shows readers this is the cheap kind of clone.

An `Rc` gives only **shared** access: you can read the value but not change it, because other owners might be reading it too. `Rc` also only works within one thread. `Arc<T>` is the thread-safe version, at a small extra cost per clone.

```check
`let a = Rc::new(vec![1, 2, 3]); let b = Rc::clone(&a);` How many vectors are there now?
- [x] One, with two owners; `Rc::strong_count(&a)` is 2 :: `Rc::clone` copies a pointer and adds to the count. The vector is freed when both `a` and `b` are gone.
- [ ] Two: `clone` always copies :: `Vec::clone` would copy; `Rc::clone` only adds an owner. That's why the convention is to write `Rc::clone(&a)`.
- [ ] One, and `a` can no longer be used :: That's a move. Both `a` and `b` stay usable.
```

## RefCell: Borrowing Checked While Running

```rust
use std::cell::RefCell;

fn main() {
    let log = RefCell::new(Vec::new());
    log.borrow_mut().push("start"); // a mutable borrow through a shared `log`
    {
        let mut writer = log.borrow_mut();
        writer.push("work");
    } // writer dropped: the mutable borrow ends
    println!("{:?}", log.borrow());

    let reader = log.borrow();
    println!("{}", log.try_borrow_mut().is_err()); // a reader is alive, so writing is refused
    drop(reader);
    println!("{}", log.try_borrow_mut().is_ok());
}
```

```output
["start", "work"]
true
true
```

**Walkthrough:**

- `log` isn't declared `mut`, yet its contents change. A `RefCell<T>` allows changes through a shared reference, which is called **interior mutability**.
- The borrowing rules still hold (many readers or one writer), but `RefCell` checks them **while the program runs**. `borrow()` returns a guard that counts as a reader until it's dropped; `borrow_mut()` returns one that counts as the writer.
- Breaking the rule panics: `let a = c.borrow(); let b = c.borrow_mut();` compiles, then stops the program with a panic saying the `RefCell` is already borrowed. `try_borrow_mut()` returns a `Result` instead, for code that wants to check.
- Keep `RefCell` borrows short, usually one expression like `log.borrow_mut().push(...)`, so two of them never overlap by accident.

## Rc<RefCell<T>>: Shared and Changeable

The two combine into the standard pattern for data that several owners share **and** change:

```rust
use std::cell::RefCell;
use std::rc::Rc;

#[derive(Debug)]
struct Account {
    balance: i64,
}

fn main() {
    let account = Rc::new(RefCell::new(Account { balance: 100 }));
    let alice = Rc::clone(&account);
    let bob = Rc::clone(&account);

    alice.borrow_mut().balance -= 30;
    bob.borrow_mut().balance += 5;

    println!("{:?}", account.borrow());
    println!("owners: {}", Rc::strong_count(&account));
}
```

```output
Account { balance: 75 }
owners: 3
```

**Walkthrough:** `Rc` provides the several owners and `RefCell` the permission to change. Every owner sees every change, because there is only one `Account`. It's convenient, and it moves mistakes from compile time to run time, so reach for it only when the shape of the data really needs shared, changing state: a graph, a cache several components write to, an observer list. Often a different design, such as one owner that the others ask through `&mut` methods, removes the need.

```check
Why does `alice.borrow_mut().balance -= 30;` compile when `alice` isn't declared `mut`?
- [ ] `Rc` makes everything mutable :: `Rc` alone allows only reading.
- [x] `RefCell` allows changes through a shared reference, checking the one-writer rule at run time instead of compile time :: That's interior mutability: the "is anyone else borrowing?" check moves into the running program.
- [ ] The compiler doesn't check fields :: It checks fields like any other place; `RefCell` is what grants the permission.
```

## Weak: Breaking Cycles

```rust
use std::rc::Rc;

fn main() {
    let strong = Rc::new(42);
    let weak = Rc::downgrade(&strong);
    println!("{:?}", weak.upgrade());
    println!("strong {}, weak {}", Rc::strong_count(&strong), Rc::weak_count(&strong));
    drop(strong);
    println!("{:?}", weak.upgrade());
}
```

```output
Some(42)
strong 1, weak 1
None
```

**Walkthrough:** If two `Rc`s point at each other, say a parent node owning its children and each child holding an `Rc` to its parent, neither count ever reaches zero and the memory is never freed: a **leak**, the one memory bug safe Rust doesn't prevent. A `Weak<T>` is a pointer that doesn't count as an owner. `upgrade()` returns `Some(Rc)` while the value is still alive and `None` once it's gone. The rule for trees: parents own children with `Rc`, children point back with `Weak`.

## Which Pointer?

| You need | Use |
|---|---|
| One owner, value on the heap (recursive type, `dyn Trait`) | `Box<T>` |
| Several owners, read-only, one thread | `Rc<T>` |
| Change through a shared reference, one thread | `RefCell<T>` (or `Cell<T>` for small `Copy` values) |
| Several owners that change it, one thread | `Rc<RefCell<T>>` |
| A back-pointer that mustn't keep the value alive | `Weak<T>` |
| The same across threads | `Arc<T>`, `Mutex<T>` / `RwLock<T>` |

**SE lens:** Each smart pointer is a visible decision in the type. `Rc<RefCell<Cache>>` tells a reader "shared, changed from several places, checked at run time" before they read any code. Prefer the plainest type that works, a plain owned value or a `&mut` borrow, and move down this table only when the data's shape demands it.

## Challenge: expression_tree

Complete the arithmetic expression tree:

- `eval` computes the value. Dividing by zero (a right-hand side equal to `0.0`) returns `Err("division by zero")`. An error anywhere inside the expression is returned as it is.
- `show` writes the expression with every operation in brackets: `Add(1, Mul(2, 3))` shows as `(1 + (2 * 3))`, and `Neg(5)` as `(-5)`. Numbers are printed with `{}`, so `2.0` prints `2` and `2.5` prints `2.5`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`match self { Expr::Num(n) => Ok(*n), Expr::Add(a, b) => Ok(a.eval()? + b.eval()?), ... }`. `a` is a `&Box<Expr>`, and calling `.eval()` on it reaches the `Expr` inside.
---
Division: `Expr::Div(a, b) => { let top = a.eval()?; let bottom = b.eval()?; if bottom == 0.0 { Err(String::from("division by zero")) } else { Ok(top / bottom) } }`.
---
`show`: `Expr::Add(a, b) => format!("({} + {})", a.show(), b.show())`, and `Expr::Neg(a) => format!("(-{})", a.show())`.
```

```challenge
enum Expr {
    Num(f64),
    Add(Box<Expr>, Box<Expr>),
    Sub(Box<Expr>, Box<Expr>),
    Mul(Box<Expr>, Box<Expr>),
    Div(Box<Expr>, Box<Expr>),
    Neg(Box<Expr>),
}

impl Expr {
    fn eval(&self) -> Result<f64, String> {
        todo!()
    }

    fn show(&self) -> String {
        todo!()
    }
}
```

```test
fn n(x: f64) -> Expr { Expr::Num(x) }
fn add(a: Expr, b: Expr) -> Expr { Expr::Add(Box::new(a), Box::new(b)) }
fn sub(a: Expr, b: Expr) -> Expr { Expr::Sub(Box::new(a), Box::new(b)) }
fn mul(a: Expr, b: Expr) -> Expr { Expr::Mul(Box::new(a), Box::new(b)) }
fn div(a: Expr, b: Expr) -> Expr { Expr::Div(Box::new(a), Box::new(b)) }
fn neg(a: Expr) -> Expr { Expr::Neg(Box::new(a)) }
assert add(n(1.0), mul(n(2.0), n(3.0))).eval() == Ok(7.0) && n(4.5).eval() == Ok(4.5)
assert sub(n(10.0), neg(n(2.5))).eval() == Ok(12.5) && div(n(7.0), n(2.0)).eval() == Ok(3.5)
assert div(n(1.0), n(0.0)).eval() == Err(String::from("division by zero")) && add(n(1.0), div(n(5.0), sub(n(2.0), n(2.0)))).eval() == Err(String::from("division by zero"))
assert add(n(1.0), mul(n(2.0), n(3.0))).show() == "(1 + (2 * 3))" && neg(n(5.0)).show() == "(-5)" && n(2.5).show() == "2.5"
assert div(sub(n(9.0), n(1.0)), neg(n(4.0))).show() == "((9 - 1) / (-4))" && div(sub(n(9.0), n(1.0)), neg(n(4.0))).eval() == Ok(-2.0)
```

```solution
enum Expr {
    Num(f64),
    Add(Box<Expr>, Box<Expr>),
    Sub(Box<Expr>, Box<Expr>),
    Mul(Box<Expr>, Box<Expr>),
    Div(Box<Expr>, Box<Expr>),
    Neg(Box<Expr>),
}

impl Expr {
    fn eval(&self) -> Result<f64, String> {
        match self {
            Expr::Num(n) => Ok(*n),
            Expr::Add(a, b) => Ok(a.eval()? + b.eval()?),
            Expr::Sub(a, b) => Ok(a.eval()? - b.eval()?),
            Expr::Mul(a, b) => Ok(a.eval()? * b.eval()?),
            Expr::Div(a, b) => {
                let top = a.eval()?;
                let bottom = b.eval()?;
                if bottom == 0.0 {
                    Err(String::from("division by zero"))
                } else {
                    Ok(top / bottom)
                }
            }
            Expr::Neg(a) => Ok(-a.eval()?),
        }
    }

    fn show(&self) -> String {
        match self {
            Expr::Num(n) => format!("{}", n),
            Expr::Add(a, b) => format!("({} + {})", a.show(), b.show()),
            Expr::Sub(a, b) => format!("({} - {})", a.show(), b.show()),
            Expr::Mul(a, b) => format!("({} * {})", a.show(), b.show()),
            Expr::Div(a, b) => format!("({} / {})", a.show(), b.show()),
            Expr::Neg(a) => format!("(-{})", a.show()),
        }
    }
}
```

## Challenge: shared_logger

Build `Logger`, where several handles write into one shared list of lines:

- `Logger::new()` makes a logger with an empty list;
- `handle()` returns another `Logger` writing to the **same** list;
- `log(msg)` adds a line. It takes `&self`, not `&mut self`, so any handle can log through a shared reference;
- `lines()` returns a copy of all lines so far, in order;
- `handles()` returns how many `Logger`s share the list right now.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
The field is `Rc<RefCell<Vec<String>>>`. `new` is `Logger { lines: Rc::new(RefCell::new(Vec::new())) }`, and `handle` is `Logger { lines: Rc::clone(&self.lines) }`.
---
`log`: `self.lines.borrow_mut().push(msg.to_string());`. `lines`: `self.lines.borrow().clone()`.
---
`handles`: `Rc::strong_count(&self.lines)`. Dropping a `Logger` drops its `Rc`, so the count falls.
```

```challenge
use std::cell::RefCell;
use std::rc::Rc;

struct Logger {
    lines: Rc<RefCell<Vec<String>>>,
}

impl Logger {
    fn new() -> Logger {
        todo!()
    }

    fn handle(&self) -> Logger {
        todo!()
    }

    fn log(&self, msg: &str) {
        todo!()
    }

    fn lines(&self) -> Vec<String> {
        todo!()
    }

    fn handles(&self) -> usize {
        todo!()
    }
}
```

```test
assert { let l = Logger::new(); l.lines().is_empty() && l.handles() == 1 }
assert { let l = Logger::new(); l.log("one"); l.log("two"); l.lines() == vec!["one", "two"] }
assert { let a = Logger::new(); let b = a.handle(); a.log("from a"); b.log("from b"); a.lines() == vec!["from a", "from b"] && b.lines() == a.lines() && a.handles() == 2 }
assert { let a = Logger::new(); let n; { let b = a.handle(); let c = b.handle(); c.log("x"); n = a.handles(); } n == 3 && a.handles() == 1 && a.lines() == vec!["x"] }
assert { let a = Logger::new(); let b = Logger::new(); a.log("only a"); b.lines().is_empty() && a.lines().len() == 1 && b.handles() == 1 }
```

```solution
use std::cell::RefCell;
use std::rc::Rc;

struct Logger {
    lines: Rc<RefCell<Vec<String>>>,
}

impl Logger {
    fn new() -> Logger {
        Logger { lines: Rc::new(RefCell::new(Vec::new())) }
    }

    fn handle(&self) -> Logger {
        Logger { lines: Rc::clone(&self.lines) }
    }

    fn log(&self, msg: &str) {
        self.lines.borrow_mut().push(msg.to_string());
    }

    fn lines(&self) -> Vec<String> {
        self.lines.borrow().clone()
    }

    fn handles(&self) -> usize {
        Rc::strong_count(&self.lines)
    }
}
```

## Challenge: linked_stack

Build a generic stack as a singly linked list of boxed nodes: each node owns the next one through `Option<Box<Node<T>>>`.

- `push(value)` puts a value on top; `pop()` removes and returns the top, or `None`;
- `peek()` returns a reference to the top value, or `None`;
- `len()` is the number of values;
- `reverse()` reverses the stack **in place**, by relinking the nodes: no new nodes, no copying values.

`Option::take()` is the key tool: `self.head.take()` moves the value out of `self.head` and leaves `None` there, which is how you move out of a field you only have `&mut` access to.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`push`: `let node = Box::new(Node { value, next: self.head.take() }); self.head = Some(node); self.len += 1;`.
---
`pop`: `let node = self.head.take()?; self.head = node.next; self.len -= 1; Some(node.value)`. `peek`: `self.head.as_ref().map(|node| &node.value)`.
---
`reverse` (`while let` is `if let` repeated until the pattern stops matching): `let mut previous = None; let mut current = self.head.take(); while let Some(mut node) = current { current = node.next.take(); node.next = previous; previous = Some(node); } self.head = previous;`.
```

```challenge
struct Node<T> {
    value: T,
    next: Option<Box<Node<T>>>,
}

struct Stack<T> {
    head: Option<Box<Node<T>>>,
    len: usize,
}

impl<T> Stack<T> {
    fn new() -> Stack<T> {
        Stack { head: None, len: 0 }
    }

    fn push(&mut self, value: T) {
        todo!()
    }

    fn pop(&mut self) -> Option<T> {
        todo!()
    }

    fn peek(&self) -> Option<&T> {
        todo!()
    }

    fn len(&self) -> usize {
        todo!()
    }

    fn reverse(&mut self) {
        todo!()
    }
}
```

```test
assert { let s: Stack<i32> = Stack::new(); s.len() == 0 && s.peek() == None }
assert { let mut s = Stack::new(); s.push(1); s.push(2); s.push(3); s.len() == 3 && s.peek() == Some(&3) }
assert { let mut s = Stack::new(); s.push(1); s.push(2); let a = s.pop(); let b = s.pop(); let c = s.pop(); a == Some(2) && b == Some(1) && c == None && s.len() == 0 }
assert { let mut s = Stack::new(); for x in 1..=4 { s.push(x); } s.reverse(); let mut out = Vec::new(); while let Some(x) = s.pop() { out.push(x); } out == vec![1, 2, 3, 4] }
assert { let mut s = Stack::new(); s.push(String::from("a")); s.push(String::from("b")); s.reverse(); let mut e: Stack<String> = Stack::new(); e.reverse(); s.peek() == Some(&String::from("a")) && s.len() == 2 && e.len() == 0 && e.peek() == None }
```

```solution
struct Node<T> {
    value: T,
    next: Option<Box<Node<T>>>,
}

struct Stack<T> {
    head: Option<Box<Node<T>>>,
    len: usize,
}

impl<T> Stack<T> {
    fn new() -> Stack<T> {
        Stack { head: None, len: 0 }
    }

    fn push(&mut self, value: T) {
        let node = Box::new(Node { value, next: self.head.take() });
        self.head = Some(node);
        self.len += 1;
    }

    fn pop(&mut self) -> Option<T> {
        let node = self.head.take()?;
        self.head = node.next;
        self.len -= 1;
        Some(node.value)
    }

    fn peek(&self) -> Option<&T> {
        self.head.as_ref().map(|node| &node.value)
    }

    fn len(&self) -> usize {
        self.len
    }

    fn reverse(&mut self) {
        let mut previous = None;
        let mut current = self.head.take();
        while let Some(mut node) = current {
            current = node.next.take();
            node.next = previous;
            previous = Some(node);
        }
        self.head = previous;
    }
}
```
