---
series: kotlin-fundamentals
level: 11
title: Inheritance & Interfaces
lang: kotlin
---

# Inheritance & Interfaces

Java classes are inheritable by default — you have to write `final` to stop it. Kotlin inverts that default: every class is effectively `final` unless you explicitly mark it `open`, and every member is non-overridable unless explicitly marked `open` too. This lesson covers inheritance and interfaces in Kotlin, and why that inverted default is considered one of the language's more deliberate design decisions.

## Classes Are Closed by Default

```kotlin
// class Animal { }          // NOT inheritable — this is the default
open class Animal(val name: String) {   // open = "this class CAN be subclassed"
    open fun makeSound(): String = "..."   // open = "this method CAN be overridden"

    fun describe(): String = "$name says ${makeSound()}"
}

class Dog(name: String) : Animal(name) {
    override fun makeSound(): String = "Woof"
}

class Cat(name: String) : Animal(name) {
    override fun makeSound(): String = "Meow"
}

fun main() {
    val dog = Dog("Rex")
    val cat = Cat("Whiskers")

    println(dog.describe())
    println(cat.describe())
}
```

```text
Rex says Woof
Whiskers says Meow
```

**Walkthrough:** `open class Animal(name: String)` explicitly allows subclassing — without `open`, `class Dog(name: String) : Animal(name)` would fail to compile entirely. `open fun makeSound()` explicitly allows overriding that specific method — every other method (`describe`, here) stays non-overridable by default even inside an `open` class, unless marked `open` individually too. `class Dog(name: String) : Animal(name)` uses `:` (not `extends`, like Java) to declare inheritance, immediately calling `Animal`'s own constructor with `name`. `override fun makeSound()` — the `override` keyword is **required**, not optional the way Java's `@Override` annotation is; leaving it off when replacing an `open` member is a compile error, not a silently-accepted convention.

**SE lens:** Josh Bloch's *Effective Java* — one of the most influential Java books ever written — has a whole item titled "Design and document for inheritance or else prohibit it," arguing that most classes are never actually designed to be safely subclassed, and allowing it by accident invites bugs. Kotlin's inverted default (`final` unless `open`) makes that advice the language's own enforced behavior: a class author has to make an active, visible decision — "yes, this can be extended" — rather than subclassing being a silent side effect of forgetting one keyword.

```check
`class Animal(val name: String)` and then `class Dog(name: String) : Animal(name)`. Why doesn't it compile?
- [x] Kotlin classes are closed (`final`) by default; `Animal` has to be declared `open` before anything can extend it :: Kotlin makes "designed for inheritance" a choice the author states. Methods are closed too, until marked `open`.
- [ ] `Dog` must repeat `val` :: Passing `name` on to `Animal(name)` is right; `Dog` doesn't redeclare it.
- [ ] Kotlin has no inheritance :: It does, for classes marked `open` or `abstract`.
```

## Interfaces

```kotlin
interface Shape {
    fun area(): Double
    fun describe(): String = "A shape with area ${area()}"   // interfaces CAN have default implementations
}

class Circle(val radius: Double) : Shape {
    override fun area(): Double = Math.PI * radius * radius
}

class Rectangle(val width: Double, val height: Double) : Shape {
    override fun area(): Double = width * height
    override fun describe(): String = "A ${width}x${height} rectangle"   // overriding the default
}

fun main() {
    val shapes: List<Shape> = listOf(Circle(3.0), Rectangle(4.0, 5.0))
    for (shape in shapes) {
        println(shape.describe())
    }
}
```

```text
A shape with area 28.274333882308138
A 4.0x5.0 rectangle
```

**Walkthrough:** `interface Shape` declares `area()` with no body (every implementing class must provide one) and `describe()` *with* a body — a **default implementation**, usable as-is or overridden. `Circle` uses the default `describe()` unchanged; `Rectangle` overrides it with something more specific. `val shapes: List<Shape> = listOf(Circle(3.0), Rectangle(4.0, 5.0))` holds both concrete types through their shared `Shape` interface type — this is the identical **polymorphism** `java-architecture` Level 4 built the entire Strategy pattern around: code that only knows about `Shape` calls `shape.describe()`, and the JVM dispatches to whichever concrete class's real implementation applies, decided at runtime.

**CS lens:** Java only gained default interface methods in Java 8 (2014) — before that, adding a new method to a published interface broke every existing implementation of it, forcing painful, coordinated updates across an entire ecosystem. Kotlin had default methods from its very first release, precisely because JetBrains watched that exact Java pain firsthand while building tools that depended on Java's own interfaces.

## A Class Implementing Multiple Interfaces

```kotlin
interface Flyable {
    fun fly(): String = "Flying"
}

interface Swimmable {
    fun swim(): String = "Swimming"
}

class Duck : Flyable, Swimmable

fun main() {
    val duck = Duck()
    println(duck.fly())
    println(duck.swim())
}
```

```text
Flying
Swimming
```

**Walkthrough:** `class Duck : Flyable, Swimmable` implements two interfaces at once, separated by a comma — Kotlin, like Java, allows a class to implement any number of interfaces (though it can only ever extend one class, since multiple *class* inheritance is what both languages deliberately forbid, for the classic diamond-inheritance ambiguity reasons `java-fundamentals`' interfaces lesson covers). `Duck` needs no body at all here — both `fly()` and `swim()` come entirely from the interfaces' own default implementations, with nothing left to override.

```check
Two interfaces both give `describe()` a default body, and a class implements both. What must the class do?
- [ ] Nothing: the first interface listed wins :: Kotlin refuses to guess.
- [x] Override `describe()` itself. It can still call either version as `super<A>.describe()` or `super<B>.describe()` :: This is the diamond problem, solved by making the class say what it means. A challenge below uses exactly this.
- [ ] Remove one interface :: Implementing both is fine once the conflict is settled.
```

## Recognition

```text
Today: open vs final by default, override, interface default methods

Also recognized in: C++'s virtual keyword (methods are non-overridable
unless explicitly marked virtual — the same closed-by-default philosophy,
decades earlier), Rust's traits (no inheritance at all, only trait
implementation — an even stricter version of "favor composition"), and
Scala's traits, which directly inspired Kotlin's own interface design,
default methods included.
```

## Challenge: employee_hierarchy

Write an open base class and two subclasses:

- `open class Employee(val name: String, protected val baseSalary: Double)` with `open fun calculatePay(): Double = baseSalary`;
- `class Manager(name: String, baseSalary: Double, private val bonus: Double) : Employee(name, baseSalary)`, whose pay is `baseSalary + bonus`. A negative bonus throws `IllegalArgumentException`;
- `class Contractor(name: String, private val hourlyRate: Double, private val hours: Double) : Employee(name, 0.0)`, paid by the hour, with hours over 40 paid at 1.5 times the rate.

Finally `fun payroll(staff: List<Employee>): Double`, the total pay of everyone. It must call `calculatePay()` and never check which subclass it has: the tests pass in an `Employee` subclass of their own.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`override fun calculatePay() = baseSalary + bonus`. `baseSalary` is `protected`, so subclasses can read it but outside code can't.
---
`Contractor`: `val overtime = maxOf(0.0, hours - 40); return (hours - overtime) * hourlyRate + overtime * hourlyRate * 1.5`.
---
`payroll` is `staff.sumOf { it.calculatePay() }`. The right `calculatePay` runs for each element (dynamic dispatch).
```

```challenge
open class Employee(val name: String, protected val baseSalary: Double) {
    open fun calculatePay(): Double = baseSalary
}

class Manager(name: String, baseSalary: Double, private val bonus: Double) : Employee(name, baseSalary) {
    // TODO
}

class Contractor(name: String, private val hourlyRate: Double, private val hours: Double) : Employee(name, 0.0) {
    // TODO
}

fun payroll(staff: List<Employee>): Double = TODO()
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
val alice = Employee("Alice", 50000.0); val bob = Manager("Bob", 60000.0, 15000.0)
assert alice.calculatePay() == 50000.0 && bob.calculatePay() == 75000.0 && bob.name == "Bob"
assert Contractor("Cy", 50.0, 30.0).calculatePay() == 1500.0 && Contractor("Cy", 50.0, 40.0).calculatePay() == 2000.0 && Contractor("Cy", 50.0, 44.0).calculatePay() == 2300.0
class Intern(name: String) : Employee(name, 1000.0) { override fun calculatePay() = baseSalary / 2 }
assert payroll(listOf(alice, bob, Intern("Dee"))) == 125500.0 && payroll(listOf()) == 0.0
assert throws(IllegalArgumentException::class.java) { Manager("Eve", 1.0, -5.0) } && Manager("Fay", 1.0, 0.0).calculatePay() == 1.0
```

```solution
open class Employee(val name: String, protected val baseSalary: Double) {
    open fun calculatePay(): Double = baseSalary
}

class Manager(name: String, baseSalary: Double, private val bonus: Double) : Employee(name, baseSalary) {
    init {
        require(bonus >= 0) { "bonus can't be negative" }
    }

    override fun calculatePay(): Double = baseSalary + bonus
}

class Contractor(name: String, private val hourlyRate: Double, private val hours: Double) : Employee(name, 0.0) {
    override fun calculatePay(): Double {
        val overtime = maxOf(0.0, hours - 40)
        return (hours - overtime) * hourlyRate + overtime * hourlyRate * 1.5
    }
}

fun payroll(staff: List<Employee>): Double = staff.sumOf { it.calculatePay() }
```

## Challenge: shape_interface

Write `interface Shape` with a property `val name: String`, a function `fun area(): Double`, and a default function `fun describe(): String` that returns `"circle with area 3.14"`: the name, then the area to two decimals (`String.format(java.util.Locale.ROOT, "%.2f", area())`).

Then `class Circle(val radius: Double)` and `class Rect(val width: Double, val height: Double)`, both implementing `Shape` (names `"circle"` and `"rectangle"`), and `fun largest(shapes: List<Shape>): Shape?`, which returns the shape with the biggest area, or `null` for an empty list.

An interface can declare a property; each class provides it, for example with `override val name = "circle"`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
In the interface: `val name: String`, `fun area(): Double`, and `fun describe(): String = "$name with area " + String.format(java.util.Locale.ROOT, "%.2f", area())`.
---
`class Circle(val radius: Double) : Shape { override val name = "circle"; override fun area() = Math.PI * radius * radius }`.
---
`fun largest(shapes: List<Shape>): Shape? = shapes.maxByOrNull { it.area() }`.
```

```challenge
interface Shape {
    val name: String
    fun area(): Double
    fun describe(): String = TODO("name, then the area to two decimals")
}

class Circle(val radius: Double) : Shape {
    override val name = "circle"
    override fun area(): Double = TODO()
}

class Rect(val width: Double, val height: Double) : Shape {
    override val name = "rectangle"
    override fun area(): Double = TODO()
}

fun largest(shapes: List<Shape>): Shape? = TODO()
```

```test
assert Circle(1.0).describe() == "circle with area 3.14" && Rect(2.0, 3.5).describe() == "rectangle with area 7.00"
assert Rect(2.0, 3.0).area() == 6.0 && Circle(2.0).name == "circle"
class Tri(val b: Double, val h: Double) : Shape { override val name = "triangle"; override fun area() = b * h / 2 }
assert Tri(4.0, 5.0).describe() == "triangle with area 10.00"
assert largest(listOf(Rect(1.0, 1.0), Tri(10.0, 10.0), Circle(2.0))) is Tri && largest(listOf(Circle(1.0), Rect(1.0, 3.0)))?.name == "circle" && largest(listOf()) == null
```

```solution
interface Shape {
    val name: String
    fun area(): Double
    fun describe(): String = "$name with area " + String.format(java.util.Locale.ROOT, "%.2f", area())
}

class Circle(val radius: Double) : Shape {
    override val name = "circle"
    override fun area() = Math.PI * radius * radius
}

class Rect(val width: Double, val height: Double) : Shape {
    override val name = "rectangle"
    override fun area() = width * height
}

fun largest(shapes: List<Shape>): Shape? = shapes.maxByOrNull { it.area() }
```

## Challenge: document_roles

A class can implement several interfaces, and when two of them give the same function a default body, the class must decide. The starter has three interfaces:

- `Printable` with `fun print(): String`;
- `Saveable` with `fun save(): String` and a default `fun describe() = "saveable"`;
- `Shareable` with a default `fun describe() = "shareable"` and a default `fun shareLink(id: Int) = "https://docs.example/$id"`.

Write `class Document(val title: String, val id: Int) : Printable, Saveable, Shareable`: `print()` returns `"Printing: TITLE"`, `save()` returns `"Saved TITLE as #ID"`, and `describe()` returns `"Document 'TITLE': saveable, shareable"` by calling both interfaces' versions. `shareLink` keeps its default.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`override fun print() = "Printing: $title"`.
---
Call a particular interface's default with `super<Saveable>.describe()`.
---
`override fun describe() = "Document '$title': ${super<Saveable>.describe()}, ${super<Shareable>.describe()}"`.
```

```challenge
interface Printable {
    fun print(): String
}

interface Saveable {
    fun save(): String
    fun describe() = "saveable"
}

interface Shareable {
    fun describe() = "shareable"
    fun shareLink(id: Int) = "https://docs.example/$id"
}

class Document(val title: String, val id: Int) : Printable, Saveable, Shareable {
    override fun print(): String = TODO()
    override fun save(): String = TODO()
    override fun describe(): String = TODO("call both interfaces' versions")
}
```

```test
val d = Document("Plan", 7)
assert d.print() == "Printing: Plan" && d.save() == "Saved Plan as #7"
assert d.describe() == "Document 'Plan': saveable, shareable"
assert d.shareLink(d.id) == "https://docs.example/7"
val asSaveable: Saveable = d; val asShareable: Shareable = d
assert asSaveable.describe() == asShareable.describe() && (d as Printable).print() == "Printing: Plan" && Document("Q", 1).describe() == "Document 'Q': saveable, shareable"
```

```solution
interface Printable {
    fun print(): String
}

interface Saveable {
    fun save(): String
    fun describe() = "saveable"
}

interface Shareable {
    fun describe() = "shareable"
    fun shareLink(id: Int) = "https://docs.example/$id"
}

class Document(val title: String, val id: Int) : Printable, Saveable, Shareable {
    override fun print(): String = "Printing: $title"
    override fun save(): String = "Saved $title as #$id"
    override fun describe(): String = "Document '$title': ${super<Saveable>.describe()}, ${super<Shareable>.describe()}"
}
```
