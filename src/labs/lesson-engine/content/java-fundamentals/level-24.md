---
series: java-fundamentals
level: 24
title: Nested & Anonymous Classes
lang: java
---

# Nested & Anonymous Classes

Level 23's `Counter implements Runnable` was already a class declared *inside* `Main` — without stopping to explain what that actually changes. Java allows a class declaration inside another class in several distinct shapes, each with genuinely different rules about what it can access — plus one more shape, the **anonymous class**, for when a class is needed exactly once and naming it would add nothing.

## A Static Nested Class

```java
public class Main {
    static class Node {
        int value;
        Node next;
        Node(int value) { this.value = value; }
    }

    public static void main(String[] args) {
        Node head = new Node(1);
        head.next = new Node(2);
        System.out.println(head.value + " -> " + head.next.value);
    }
}
```

```text
1 -> 2
```

`static class Node { ... }` — a **static nested class**: declared inside `Main` purely for organization (a `Node` only ever makes sense in the context of something using it, like a linked list `Main` is building here), but otherwise behaves exactly like Level 7's top-level `Rectangle` — `new Node(1)` works the same way `new Rectangle()` did, with no special connection to any particular `Main` object.

This is the shape Level 7's `Stack` challenge and Level 24's own upcoming challenge both use for exactly this reason: a small, tightly-coupled helper type that belongs conceptually inside its one real user, without needing a whole separate top-level file.

## A Non-Static Inner Class

```java
public class Main {
    class Inner {
        void show() {
            System.out.println("Inner sees outerField: " + outerField);
        }
    }

    int outerField = 42;

    public static void main(String[] args) {
        Main outer = new Main();
        Main.Inner inner = outer.new Inner();
        inner.show();
    }
}
```

```text
Inner sees outerField: 42
```

`class Inner { ... }` — no `static` this time: an **inner class**. The real, structural difference from `Node` above: every `Inner` object is tied to one specific `Main` object, and can reach that object's own instance fields directly — `show()` reads `outerField` without ever being handed a `Main` reference explicitly.

`outer.new Inner()` — the real, visible proof of that tie: creating an `Inner` requires an actual `Main` instance to create it *through* (`outer.new Inner()`, not a plain `new Inner()`), because every `Inner` object secretly carries a hidden reference back to the specific `Main` it belongs to.

**SE lens:** A non-static inner class is the right tool specifically when a helper type's entire purpose is manipulating one enclosing object's own state, tightly enough that passing that object in as an explicit constructor argument everywhere would be pure repetition. It's used sparingly in modern Java — a static nested class (needing no outer reference) or a completely separate top-level class is the more common, simpler default; reach for a true inner class only when that implicit outer-object tie is genuinely the point.

```check
`class Outer { class Inner { } }`: `Inner` is not `static`. How do you create an `Inner` from outside `Outer`?
- [ ] `new Outer.Inner()` :: That works only for a `static` nested class; an inner class belongs to an `Outer` object.
- [x] `outer.new Inner()`, from an existing `Outer outer` :: Every `Inner` keeps a hidden reference to its `Outer`, which is how it reads the outer object's fields.
- [ ] You can't; inner classes are private :: Nothing makes an inner class private unless you write `private`.
```

```check
A `static class Node` is nested inside `LinkedListStack`. Can `Node`'s methods read `LinkedListStack`'s instance field `size`?
- [x] No: a static nested class has no outer object, so there is no `size` for it to read :: That is usually what you want for a node: it is just data, and it needn't drag the whole stack around.
- [ ] Yes: nested classes see everything in their outer class :: They may see private members, but a static nested class still needs an object to read an instance field from.
- [ ] Only if `size` is public :: Visibility isn't the issue; there is no outer instance.
```

```check
`class Outer { class Inner { } }`: `Inner` is not `static`. How do you create an `Inner` from outside `Outer`?
- [ ] `new Outer.Inner()` :: That works only for a `static` nested class; an inner class belongs to an `Outer` object.
- [x] `outer.new Inner()`, from an existing `Outer outer` :: Every `Inner` keeps a hidden reference to its `Outer`, which is how it reads the outer object's fields.
- [ ] You can't; inner classes are private :: Nothing makes an inner class private unless you write `private`.
```

```check
A `static class Node` is nested inside `LinkedListStack`. Can `Node`'s methods read `LinkedListStack`'s instance field `size`?
- [x] No: a static nested class has no outer object, so there is no `size` for it to read :: That is usually what you want for a node: it is just data, and it needn't drag the whole stack around.
- [ ] Yes: nested classes see everything in their outer class :: They may see private members, but a static nested class still needs an object to read an instance field from.
- [ ] Only if `size` is public :: Visibility isn't the issue; there is no outer instance.
```

## An Anonymous Class

```java
interface Greeter {
    String greet(String name);
}

public class Main {
    public static void main(String[] args) {
        Greeter g = new Greeter() {
            @Override
            public String greet(String name) {
                return "Hello, " + name + "!";
            }
        };
        System.out.println(g.greet("World"));
    }
}
```

```text
Hello, World!
```

`new Greeter() { @Override public String greet(String name) { ... } }` — an **anonymous class**: declares and instantiates a class implementing `Greeter` in one single expression, with no name of its own at all. `g` holds a real object, with a real, compiler-generated class behind it — just one that was never given an identifier the way `Node` or `Inner` were.

**CS lens:** This is genuinely the same problem Level 14's lambdas solve — "a small, one-off piece of behavior, used exactly once" — and for a *pure* functional interface (exactly one abstract method, like `Greeter` here), a lambda (`Greeter g = name -> "Hello, " + name + "!";`) is strictly shorter and does the identical thing. Anonymous classes predate lambdas in Java's own history (added in Java 1.1, over a decade before Java 8's lambdas) and remain the *only* option the moment more than one method needs implementing, or real instance state needs to be held across calls — situations no single lambda expression can express.

**SE lens:** Seeing an anonymous class in real, modern Java code today is a genuine signal worth reading: either the interface it implements has more than one abstract method (ruling out a lambda entirely), or the code predates Java 8, or the author specifically needed the extra state or methods an anonymous class allows and a lambda doesn't. Recognizing this pattern in existing codebases — GUI event listeners are the classic historical example — matters even though writing new anonymous classes for simple, single-method cases has mostly given way to lambdas since.

## Challenge: linked_list_stack

Write a `class LinkedListStack` of `int`s built from linked nodes:

- A `private static class Node` inside it, with an `int value`, a `Node next`, and a constructor taking both.
- `void push(int value)`: a new node pointing at the old top becomes the top.
- `int pop()` and `int peek()`: both throw `IllegalStateException` on an empty stack, instead of a `NullPointerException` from `top.value`.
- `int size()`, kept in a field, so it doesn't need a walk through the nodes, and `boolean isEmpty()`.
- `toString()` lists the values from the top down: `"[3, 2, 1]"`, or `"[]"`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`push`: `top = new Node(value, top); size++;`. The new node's `next` is whatever was on top before.
---
`pop`: check `top == null`, then `int v = top.value; top = top.next; size--; return v;`.
---
`toString`: walk from `top` with `for (Node n = top; n != null; n = n.next)`, adding each value to a `StringJoiner(", ", "[", "]")`.
```

```challenge
class LinkedListStack {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
LinkedListStack s = new LinkedListStack();
assert s.isEmpty() && s.size() == 0 && s.toString().equals("[]")
s.push(1); s.push(2); s.push(3);
assert s.toString().equals("[3, 2, 1]") && s.size() == 3 && s.peek() == 3 && s.pop() == 3 && s.pop() == 2 && s.size() == 1
assert s.pop() == 1 && s.isEmpty() && Check.throwsA(IllegalStateException.class, () -> s.pop()) && Check.throwsA(IllegalStateException.class, () -> s.peek())
assert Arrays.stream(LinkedListStack.class.getDeclaredClasses()).anyMatch(k -> k.getSimpleName().equals("Node") && java.lang.reflect.Modifier.isStatic(k.getModifiers()) && java.lang.reflect.Modifier.isPrivate(k.getModifiers()))
class Run { static boolean reuse() { LinkedListStack t = new LinkedListStack(); for (int i = 0; i < 1000; i++) t.push(i); for (int i = 0; i < 999; i++) t.pop(); t.push(42); return t.size() == 2 && t.toString().equals("[42, 0]"); } }
assert Run.reuse()
```

```solution
class LinkedListStack {
    private static class Node {
        final int value;
        final Node next;

        Node(int value, Node next) {
            this.value = value;
            this.next = next;
        }
    }

    private Node top;
    private int size;

    void push(int value) {
        top = new Node(value, top);
        size++;
    }

    int pop() {
        int v = peek();
        top = top.next;
        size--;
        return v;
    }

    int peek() {
        if (top == null) throw new IllegalStateException("stack is empty");
        return top.value;
    }

    int size() { return size; }

    boolean isEmpty() { return top == null; }

    @Override
    public String toString() {
        StringJoiner out = new StringJoiner(", ", "[", "]");
        for (Node n = top; n != null; n = n.next) out.add(String.valueOf(n.value));
        return out.toString();
    }
}
```

## Challenge: range_iterator

Write a `class NumberRange implements Iterable<Integer>`, so a for-each loop works on it: `for (int n : new NumberRange(0, 10, 3))` gives 0, 3, 6, 9.

- `NumberRange(int start, int end, int step)`: `end` is excluded. A `step` of 0 or less throws `IllegalArgumentException`.
- `iterator()` returns a new `RangeIterator`, a **non-static inner class** that reads the outer range's `start`, `end` and `step` directly. Each call starts a fresh iteration, so the same range can be looped over twice.
- `next()` past the end throws `NoSuchElementException`, as every Java iterator must.
- Near `Integer.MAX_VALUE`, adding `step` would wrap around to a negative number that is "less than `end`" again, so the loop would never stop. Keep the position in a `long`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`public Iterator<Integer> iterator() { return new RangeIterator(); }`. Inside `NumberRange`, `private class RangeIterator implements Iterator<Integer> { private long next = start; ... }`.
---
`hasNext()` is `next < end`. `next()`: `if (!hasNext()) throw new NoSuchElementException(); int v = (int) next; next += step; return v;`.
---
`iterator()`, `hasNext()` and `next()` implement interface methods, so they must be `public`.
```

```challenge
class NumberRange implements Iterable<Integer> {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
class Run { static List<Integer> all(NumberRange r) { List<Integer> out = new ArrayList<>(); for (int n : r) out.add(n); return out; } static boolean twice() { NumberRange r = new NumberRange(1, 4, 1); return all(r).equals(List.of(1, 2, 3)) && all(r).equals(List.of(1, 2, 3)); } }
assert Run.all(new NumberRange(0, 10, 3)).equals(List.of(0, 3, 6, 9)) && Run.all(new NumberRange(0, 9, 3)).equals(List.of(0, 3, 6))
assert Run.all(new NumberRange(5, 5, 1)).isEmpty() && Run.all(new NumberRange(-3, 0, 2)).equals(List.of(-3, -1)) && Run.twice()
assert Check.throwsA(NoSuchElementException.class, () -> { Iterator<Integer> it = new NumberRange(0, 1, 1).iterator(); it.next(); it.next(); }) && Check.throwsA(IllegalArgumentException.class, () -> new NumberRange(0, 5, 0))
assert Run.all(new NumberRange(Integer.MAX_VALUE - 2, Integer.MAX_VALUE, 5)).equals(List.of(Integer.MAX_VALUE - 2))
assert Arrays.stream(NumberRange.class.getDeclaredClasses()).anyMatch(k -> k.getSimpleName().equals("RangeIterator") && !java.lang.reflect.Modifier.isStatic(k.getModifiers()))
```

```solution
class NumberRange implements Iterable<Integer> {
    private final int start;
    private final int end;
    private final int step;

    NumberRange(int start, int end, int step) {
        if (step <= 0) throw new IllegalArgumentException("step must be positive");
        this.start = start;
        this.end = end;
        this.step = step;
    }

    @Override
    public Iterator<Integer> iterator() {
        return new RangeIterator();
    }

    private class RangeIterator implements Iterator<Integer> {
        private long next = start;

        @Override
        public boolean hasNext() {
            return next < end;
        }

        @Override
        public Integer next() {
            if (!hasNext()) throw new NoSuchElementException();
            int v = (int) next;
            next += step;
            return v;
        }
    }
}
```

## Challenge: anonymous_classes

A lambda can stand for any one-method interface, but it can't have fields of its own. When an object needs to remember something between calls, an anonymous class can. Write both with `new Interface() { ... }`, not with lambdas:

- `static Comparator<String> byLength()`: shorter strings first, and strings of the same length in alphabetical order.
- `static Iterator<Integer> countdown(int from)`: gives `from`, `from - 1`, …, `0`, then `hasNext()` is false and `next()` throws `NoSuchElementException`. A negative `from` gives nothing. The anonymous class keeps the current number in a field.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`return new Comparator<String>() { @Override public int compare(String a, String b) { int c = Integer.compare(a.length(), b.length()); return c != 0 ? c : a.compareTo(b); } };`
---
`return new Iterator<Integer>() { private int current = from; public boolean hasNext() { return current >= 0; } public Integer next() { ... } };`. The field `current` is the state that a lambda couldn't hold.
---
`next()`: `if (!hasNext()) throw new NoSuchElementException(); return current--;`. `current--` returns the old value, then decreases the field.
```

```challenge
static Comparator<String> byLength() {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static Iterator<Integer> countdown(int from) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
class Run { static List<Integer> drain(Iterator<Integer> it) { List<Integer> out = new ArrayList<>(); while (it.hasNext()) out.add(it.next()); return out; } static List<String> sorted(String... ws) { List<String> l = new ArrayList<>(List.of(ws)); l.sort(byLength()); return l; } }
assert Run.sorted("pear", "fig", "apple", "kiwi", "date").equals(List.of("fig", "date", "kiwi", "pear", "apple")) && byLength().compare("ab", "ab") == 0
assert Run.drain(countdown(3)).equals(List.of(3, 2, 1, 0)) && Run.drain(countdown(0)).equals(List.of(0)) && Run.drain(countdown(-2)).isEmpty()
assert Check.throwsA(NoSuchElementException.class, () -> { Iterator<Integer> it = countdown(0); it.next(); it.next(); })
assert byLength().getClass().isAnonymousClass() && countdown(1).getClass().isAnonymousClass()
assert Run.drain(countdown(2)).size() == 3 && byLength().compare("zz", "aaa") < 0
```

```solution
static Comparator<String> byLength() {
    return new Comparator<String>() {
        @Override
        public int compare(String a, String b) {
            int c = Integer.compare(a.length(), b.length());
            return c != 0 ? c : a.compareTo(b);
        }
    };
}

static Iterator<Integer> countdown(int from) {
    return new Iterator<Integer>() {
        private int current = from;

        @Override
        public boolean hasNext() {
            return current >= 0;
        }

        @Override
        public Integer next() {
            if (!hasNext()) throw new NoSuchElementException();
            return current--;
        }
    };
}
```
