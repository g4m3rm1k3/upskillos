---
series: java-fundamentals
level: 11
title: Inheritance & Polymorphism
lang: java
---

# Inheritance & Polymorphism

Level 10's `InsufficientFundsException extends Exception` already used `extends` without stopping to explain it. This lesson does: **inheritance** lets one class build directly on another's fields and methods, and **polymorphism** — literally "many forms" — lets code written against the general, parent type automatically run the right, specific version of a method for whatever actual object it's holding.

## Inheritance with extends

```java
class Animal {
    String name;

    Animal(String name) {
        this.name = name;
    }

    String speak() {
        return name + " makes a sound";
    }

    void describe() {
        System.out.println(speak());
    }
}

class Dog extends Animal {
    String breed;

    Dog(String name, String breed) {
        super(name);
        this.breed = breed;
    }

    @Override
    String speak() {
        return name + " barks";
    }
}

class Cat extends Animal {
    Cat(String name) { super(name); }

    @Override
    String speak() { return name + " meows"; }
}

public class Main {
    public static void main(String[] args) {
        Animal a = new Animal("Generic");
        Dog d = new Dog("Rex", "Labrador");
        Cat c = new Cat("Whiskers");

        a.describe();
        d.describe();
        c.describe();
    }
}
```

```text
Generic makes a sound
Rex barks
Whiskers meows
```

`class Dog extends Animal` — `Dog` inherits every field and method `Animal` has (`name`, `speak()`, `describe()`) automatically, without rewriting any of them. The relationship is "is-a": every `Dog` genuinely is an `Animal` — a `Dog` reference can be assigned anywhere an `Animal` is expected.

`super(name);` — calls `Animal`'s own constructor to initialize the inherited `name` field. Must be the very first statement in a subclass constructor — `Dog`'s constructor can't touch `this.breed` or anything else until `Animal`'s own setup has run.

`@Override` — an annotation telling the compiler "this method is meant to replace a method the parent class already defines." Its real value: misspelling the method name (`speek()` instead of `speak()`) with `@Override` present is a compile error instead of silently creating an unrelated new method that never actually overrides anything — a real, common bug the annotation exists specifically to catch.

`void describe()` is inherited by both `Dog` and `Cat`, unchanged. When `d.describe()` runs, it calls `speak()` — but which `speak()`? `Dog`'s own, not `Animal`'s, even though `describe()` itself is defined in `Animal` and has no idea `Dog` even exists. This is **dynamic dispatch**: Java looks at `d`'s actual, real object type at the moment the call happens, not the type of whatever variable is holding the reference.

**CS lens:** The JVM decides which `speak()` to call by looking up `d`'s real runtime type in a **virtual method table** — a per-class lookup structure built once when `Dog` is loaded, mapping each overridable method name to the correct implementation for that specific class. This lookup is O(1), not a linear search through the whole inheritance chain — the mechanism that makes polymorphism practical to use everywhere without a real performance cost. The same idea, by name or not, drives Python's method resolution order, C++'s vtables, and C#'s own `virtual`/`override` (if you've taken this course's C# curriculum) — one shared solution to "run the right version of this method for the real object," found independently in nearly every object-oriented language.

## Polymorphism Through a Collection

```java
import java.util.ArrayList;
import java.util.List;

class Animal {
    String name;
    Animal(String name) { this.name = name; }
    String speak() { return name + " makes a sound"; }
}

class Dog extends Animal {
    Dog(String name) { super(name); }
    @Override String speak() { return name + " barks"; }
}

class Cat extends Animal {
    Cat(String name) { super(name); }
    @Override String speak() { return name + " meows"; }
}

public class Main {
    public static void main(String[] args) {
        List<Animal> animals = new ArrayList<>();
        animals.add(new Dog("Rex"));
        animals.add(new Cat("Whiskers"));
        animals.add(new Animal("Generic"));

        for (Animal a : animals) {
            System.out.println(a.speak());
        }
    }
}
```

```text
Rex barks
Whiskers meows
Generic makes a sound
```

`List<Animal> animals` — a single list, declared to hold `Animal`s, but actually holding a `Dog`, a `Cat`, and a plain `Animal` all together — legal precisely because of the "is-a" relationship `extends` establishes. `for (Animal a : animals)` iterates using only the general `Animal` type, yet each call to `a.speak()` still runs the correct, specific override for whatever real object `a` happens to be that iteration — the entire practical point of polymorphism: code written once, against the general type, that automatically does the right thing for every subtype without an `if`/`else` chain checking what kind of `Animal` it's looking at.

```check
`Animal a = new Dog();` and `Dog` overrides `sound()`. Which `sound()` does `a.sound()` run?
- [ ] `Animal`'s, because `a` is declared as an `Animal` :: The declared type decides which methods you may call, not which version runs.
- [x] `Dog`'s: Java picks the override from the object's actual class when the program runs :: That is polymorphism: a `List<Animal>` can hold dogs and cats, and each one answers in its own way.
- [ ] It doesn't compile without a cast :: Calling a method that `Animal` declares needs no cast.
```

```check
Only `Dog` has a `fetch()` method. With `Animal a = new Dog();`, what does `a.fetch()` do?
- [x] It doesn't compile: the compiler only knows `a` is some `Animal`, and not every animal can fetch :: Check and cast first: `if (a instanceof Dog d) d.fetch();`.
- [ ] It runs, because the object really is a `Dog` :: The compiler never looks at the actual object; it only sees the declared type.
- [ ] It throws `ClassCastException` :: That happens with a wrong cast at run time; here nothing compiles at all.
```

## Abstract Classes

```java
abstract class Shape {
    abstract double area();

    void printArea() {
        System.out.printf("Area: %.2f%n", area());
    }
}

class Square extends Shape {
    private double side;
    Square(double side) { this.side = side; }

    @Override
    double area() { return side * side; }
}

public class Main {
    public static void main(String[] args) {
        Shape s = new Square(4.0);
        s.printArea();
    }
}
```

```text
Area: 16.00
```

`abstract class Shape` — a class that can never be instantiated directly. `new Shape();` is a real, enforced compile error:

```text
Main.java:7: error: Shape is abstract; cannot be instantiated
        Shape s = new Shape();
                  ^
1 error
```

`abstract double area();` — no body at all, just a signature. Every concrete (non-abstract) subclass, like `Square`, is required to provide one — the compiler checks this the same way it checks a checked exception's `throws` clause (Level 10).

`printArea()` — a normal, complete method, callable directly, that calls the still-unimplemented `area()` polymorphically — by the time `printArea()` actually runs on a real `Square` object, `area()` resolves to `Square`'s own implementation, the same dynamic dispatch mechanism as `Dog.speak()` above.

**SE lens:** `abstract class` is the right tool specifically when subclasses share real, concrete code worth inheriting (`printArea()` here, usable by *any* future `Shape` subclass without rewriting it) alongside things each subclass must supply itself. When there's no shared concrete code to offer at all — just a pure contract every implementer defines independently — Level 12's `interface` is the better fit instead.

## Challenge: employee_pay

Write an `abstract class Employee` with a `String name`, a constructor that rejects a `null` or blank name with `IllegalArgumentException`, `String getName()`, and `abstract double pay()`, the pay for one month. Then write two subclasses:

- `SalariedEmployee(String name, double annualSalary)`: `pay()` is `annualSalary / 12`.
- `HourlyEmployee(String name, double hourlyRate, double hoursWorked)`: the first 160 hours are paid at the normal rate. Each hour over 160 is paid at 1.5 times the rate.

Last, `static double payroll(List<Employee> staff)` adds up everyone's `pay()`. Put it in `Employee`. It doesn't need to know which kinds of employee are in the list.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Each subclass constructor calls `super(name)` first, so the name check is written once, in `Employee`.
---
Overtime: `double regular = Math.min(hoursWorked, 160); double extra = Math.max(0, hoursWorked - 160); return hourlyRate * (regular + 1.5 * extra);`
---
`payroll` loops with `for (Employee e : staff) total += e.pay();`. Each call runs the subclass's own `pay()`.
```

```challenge
abstract class Employee {
    // TODO
}

class SalariedEmployee extends Employee {
    // TODO
}

class HourlyEmployee extends Employee {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
assert new SalariedEmployee("Ada", 60000).pay() == 5000 && new SalariedEmployee("Ada", 60000).getName().equals("Ada")
assert new HourlyEmployee("Bo", 20, 100).pay() == 2000 && new HourlyEmployee("Bo", 20, 160).pay() == 3200
assert new HourlyEmployee("Bo", 20, 170).pay() == 3500 && new HourlyEmployee("Bo", 10, 0).pay() == 0
assert Employee.payroll(List.of(new SalariedEmployee("A", 36000), new HourlyEmployee("B", 20, 170))) == 6500 && Employee.payroll(List.of()) == 0
assert java.lang.reflect.Modifier.isAbstract(Employee.class.getModifiers()) && Check.throwsA(IllegalArgumentException.class, () -> new SalariedEmployee(" ", 1)) && Check.throwsA(IllegalArgumentException.class, () -> new HourlyEmployee(null, 1, 1))
```

```solution
abstract class Employee {
    private final String name;

    Employee(String name) {
        if (name == null || name.isBlank()) throw new IllegalArgumentException("name is required");
        this.name = name;
    }

    String getName() { return name; }

    abstract double pay();

    static double payroll(List<Employee> staff) {
        double total = 0;
        for (Employee e : staff) total += e.pay();
        return total;
    }
}

class SalariedEmployee extends Employee {
    private final double annualSalary;

    SalariedEmployee(String name, double annualSalary) {
        super(name);
        this.annualSalary = annualSalary;
    }

    @Override
    double pay() { return annualSalary / 12; }
}

class HourlyEmployee extends Employee {
    private final double hourlyRate;
    private final double hoursWorked;

    HourlyEmployee(String name, double hourlyRate, double hoursWorked) {
        super(name);
        this.hourlyRate = hourlyRate;
        this.hoursWorked = hoursWorked;
    }

    @Override
    double pay() {
        double regular = Math.min(hoursWorked, 160);
        double extra = Math.max(0, hoursWorked - 160);
        return hourlyRate * (regular + 1.5 * extra);
    }
}
```

## Challenge: shape_hierarchy

Write an `abstract class Shape` with `abstract double area()`, `abstract String name()`, and one concrete method, `String describe()`, which returns e.g. `"circle with area 12.57"` (two decimals, using `Locale.ROOT`). `describe` is written once, in `Shape`, and calls methods each subclass fills in.

Subclasses:
- `Circle(double radius)`: name `"circle"`.
- `Rectangle(double width, double height)`: name `"rectangle"`.
- `Square(double side)` **extends `Rectangle`**: it calls `super(side, side)` and only changes `name()` to `"square"`.

Also add `static Shape largest(List<Shape> shapes)` to `Shape`: the shape with the biggest area. An empty list throws `IllegalArgumentException`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`describe()`: `return name() + " with area " + String.format(Locale.ROOT, "%.2f", area());`. Calling `area()` here runs the subclass's version.
---
`Square` needs only a constructor and `@Override String name() { return "square"; }`. It gets `area()` from `Rectangle`.
---
`largest`: start with `shapes.get(0)`, after checking that the list isn't empty, then keep whichever shape has the bigger `area()`.
```

```challenge
abstract class Shape {
    // TODO
}

class Circle extends Shape {
    // TODO
}

class Rectangle extends Shape {
    // TODO
}

class Square extends Rectangle {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
assert new Circle(2).describe().equals("circle with area 12.57") && new Rectangle(3, 4).describe().equals("rectangle with area 12.00")
assert new Square(3).describe().equals("square with area 9.00") && new Square(3) instanceof Rectangle
assert Math.abs(new Circle(1).area() - Math.PI) < 1e-9 && new Rectangle(2.5, 4).area() == 10
assert Shape.largest(List.of(new Rectangle(3, 4), new Circle(2), new Square(3))) instanceof Circle && Shape.largest(List.of(new Square(5), new Circle(2))).name().equals("square")
assert Check.throwsA(IllegalArgumentException.class, () -> Shape.largest(List.of())) && java.lang.reflect.Modifier.isAbstract(Shape.class.getModifiers())
```

```solution
abstract class Shape {
    abstract double area();

    abstract String name();

    String describe() {
        return name() + " with area " + String.format(Locale.ROOT, "%.2f", area());
    }

    static Shape largest(List<Shape> shapes) {
        if (shapes.isEmpty()) throw new IllegalArgumentException("no shapes");
        Shape best = shapes.get(0);
        for (Shape s : shapes) {
            if (s.area() > best.area()) best = s;
        }
        return best;
    }
}

class Circle extends Shape {
    private final double radius;

    Circle(double radius) { this.radius = radius; }

    @Override
    double area() { return Math.PI * radius * radius; }

    @Override
    String name() { return "circle"; }
}

class Rectangle extends Shape {
    private final double width;
    private final double height;

    Rectangle(double width, double height) {
        this.width = width;
        this.height = height;
    }

    @Override
    double area() { return width * height; }

    @Override
    String name() { return "rectangle"; }
}

class Square extends Rectangle {
    Square(double side) { super(side, side); }

    @Override
    String name() { return "square"; }
}
```

## Challenge: animal_sounds

Write three classes in a chain:

- `class Animal`: a constructor taking `String name`; `String sound()` returns `"..."`; `String speak()` returns `name + " says " + sound()`.
- `class Dog extends Animal`: overrides `sound()` to return `"Woof"`.
- `class Puppy extends Dog`: overrides `sound()` to return **Dog's** sound plus `"!"`. Write it with `super.sound()`, not by typing `"Woof!"`, so that if `Dog` changes, `Puppy` follows.

Only `Animal` writes `speak()`. Called on a `Puppy`, it still says `"Rex says Woof!"`, because `speak()` calls `sound()`, and Java runs the object's own version.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`Dog` and `Puppy` need constructors that pass the name up: `Dog(String name) { super(name); }`.
---
In `Puppy`: `@Override String sound() { return super.sound() + "!"; }`. `super.sound()` runs `Dog`'s version.
---
`@Override` makes the compiler check that you really are overriding. A misspelt `Sound()` becomes a compile error instead of a new, unused method.
```

```challenge
class Animal {
    // TODO
}

class Dog extends Animal {
    // TODO
}

class Puppy extends Dog {
    // TODO
}
```

```test
List<Animal> pets = List.of(new Animal("Generic"), new Dog("Max"), new Puppy("Rex"));
assert new Animal("Generic").speak().equals("Generic says ...")
assert new Dog("Max").speak().equals("Max says Woof") && new Puppy("Rex").sound().equals("Woof!")
assert pets.get(2).speak().equals("Rex says Woof!") && pets.get(1) instanceof Animal
assert Arrays.stream(Dog.class.getDeclaredMethods()).noneMatch(m -> m.getName().equals("speak")) && Arrays.stream(Puppy.class.getDeclaredMethods()).noneMatch(m -> m.getName().equals("speak"))
assert new Puppy("Rex") instanceof Dog
```

```solution
class Animal {
    private final String name;

    Animal(String name) { this.name = name; }

    String sound() { return "..."; }

    String speak() { return name + " says " + sound(); }
}

class Dog extends Animal {
    Dog(String name) { super(name); }

    @Override
    String sound() { return "Woof"; }
}

class Puppy extends Dog {
    Puppy(String name) { super(name); }

    @Override
    String sound() { return super.sound() + "!"; }
}
```
