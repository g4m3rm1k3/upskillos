---
series: typescript-fundamentals
level: 6
title: Classes and Access Modifiers
lang: typescript
---

# Classes and Access Modifiers

JavaScript classes added syntactic sugar for constructor functions and prototypes in ES2015. TypeScript builds on this with access modifiers that control which code can read or write each property, and shorthand syntax that eliminates constructor boilerplate.

TypeScript classes are unique in that they serve two roles at once: they are a **runtime construct** (produce real JavaScript class code) and a **type construct** (define a type that describes instances). A class named `CourseRepo` both creates the `CourseRepo` constructor function and introduces a type named `CourseRepo`.

By the end of this lesson you will be able to use `public`, `private`, `protected`, and `readonly` access modifiers, write the parameter shorthand to declare and assign properties in one line, and understand when to use a class versus an interface.

## Access modifiers

`public` (default), `private`, and `protected` control what code can access class members.

```typescript
class BankAccount {
  public readonly accountId: string;
  private balance: number;
  protected owner: string;

  constructor(accountId: string, owner: string, initialBalance: number) {
    this.accountId = accountId;
    this.owner = owner;
    this.balance = initialBalance;
  }

  public deposit(amount: number): void {
    if (amount <= 0) throw new Error("Deposit must be positive");
    this.balance += amount;
  }

  public withdraw(amount: number): void {
    if (amount > this.balance) throw new Error("Insufficient funds");
    this.balance -= amount;
  }

  public getBalance(): number {
    return this.balance;
  }
}
const account = new BankAccount("ACC-001", "Alice", 1000);
account.deposit(500);
console.log(account.getBalance());
```

```output
1500
```

Reaching past the public methods is a compile error:

```text
account.balance             // Error: Property 'balance' is private and only accessible within class 'BankAccount'.
account.accountId = "XXX"   // Error: Cannot assign to 'accountId' because it is a read-only property.
```

`private balance` — only code inside `BankAccount` can read or write `balance`. External code must use `deposit`, `withdraw`, and `getBalance`. This is **encapsulation**: the implementation (a number) is hidden; the interface (deposit/withdraw/getBalance) is exposed.

## Constructor parameter shorthand

TypeScript lets you combine parameter declarations and property assignments in one step.

```typescript
// The verbose way:
class CourseA {
  public id: string;
  public title: string;
  private levelCount: number;

  constructor(id: string, title: string, levelCount: number) {
    this.id = id;
    this.title = title;
    this.levelCount = levelCount;
  }
}

// TypeScript shorthand — identical result:
class Course {
  constructor(
    public readonly id: string,
    public title: string,
    private levelCount: number
  ) {}

  getLevelCount(): number { return this.levelCount; }
}
const course = new Course("python-fundamentals", "Python Fundamentals", 37);
console.log(course.id);
console.log(course.title);
console.log(course.getLevelCount());
```

```output
python-fundamentals
Python Fundamentals
37
```

The private parameter is private like any other field:

```text
course.levelCount  // Error: Property 'levelCount' is private and only accessible within class 'Course'.
```

```check
`balance` is declared `private` in TypeScript. What happens when plain JavaScript code (no type checker) reads `account.balance` after compiling?
- [x] It reads the value: `private` exists only for the type checker :: The compiled JavaScript has an ordinary property. Only `#balance` (a JavaScript private field) is private at runtime.
- [ ] It throws an error :: Nothing in the compiled code checks access; the `private` keyword is erased.
- [ ] It gives `undefined` :: The property is there with its value; only TypeScript code is stopped from reading it.
```

**CS lens:** `private` in TypeScript is a **compile-time constraint** — it doesn't exist at runtime. The compiled JavaScript has no `private` keyword. TypeScript's `#field` syntax (JavaScript private fields) provides true runtime privacy. For production code requiring actual encapsulation at runtime, use `#field`. For development-time encapsulation (catching misuse in TypeScript codebases), `private` is sufficient and more readable.

## Implements — classes and interfaces

A class can declare that it `implements` an interface. TypeScript verifies the class has all required properties and methods.

```typescript
interface Serializable {
  serialize(): string;
  deserialize(data: string): void;
}

interface Validatable {
  validate(): boolean;
  errors: string[];
}

class UserForm implements Serializable, Validatable {
  errors: string[] = [];
  private name: string = "";
  private email: string = "";

  setName(name: string): void { this.name = name; }
  setEmail(email: string): void { this.email = email; }

  validate(): boolean {
    this.errors = [];
    if (!this.name) this.errors.push("Name is required");
    if (!this.email.includes("@")) this.errors.push("Email is invalid");
    return this.errors.length === 0;
  }

  serialize(): string {
    return JSON.stringify({ name: this.name, email: this.email });
  }

  deserialize(data: string): void {
    const parsed = JSON.parse(data);
    this.name = parsed.name;
    this.email = parsed.email;
  }
}
const form = new UserForm();
form.setName("Alice");
form.setEmail("alice@example.com");
console.log(form.validate());
console.log(form.serialize());

form.setEmail("invalid");
console.log(form.validate());
console.log(form.errors);
```

```output
true
{"name":"Alice","email":"alice@example.com"}
false
[ 'Email is invalid' ]
```

**SE lens:** `implements` is a **contract declaration** — the class promises to provide everything the interface requires. TypeScript will immediately report an error if the promise is broken (a method is missing or has the wrong signature). This is the same principle as Go interfaces, but explicit. The power of `implements` over inheritance is that a class can implement multiple interfaces, mixing concerns from different contracts — while only being able to extend one base class.

**Common mistakes:**
- Overusing classes — TypeScript (and modern JavaScript) often prefers plain objects and functions over classes. Classes are most appropriate when you need encapsulation (private state), inheritance, or instance identity. For plain data, use interfaces; for logic, use functions.
- Making everything `public` because it's the default — treat visibility as a design decision. `private` is documentation that says "callers should not depend on this implementation detail."

**Debug tip:** TypeScript immediately underlines class members that violate interface contracts. The error message shows exactly which interface method or property is missing or incompatible, making it trivial to identify what needs to be added.

**Next:** Modules and declaration files — `import`/`export`, ambient declarations, and working with third-party JavaScript packages.

## Challenge: class_access

Create a class with proper access modifiers.

Create a `Counter` class with:
- `private count: number` initialized to 0
- `public increment(): void` — increases count by 1
- `public decrement(): void` — decreases count by 1 (min 0)
- `public getCount(): number` — returns current count

The compiler checks that `count` really is private: code outside the class must not be able to read or set it.

```hint
Declare and initialise the field in one line inside the class: `private count: number = 0;`.
---
Methods use `this.count`: `increment(): void { this.count++ }`.
---
`decrement` must not go below 0: `if (this.count > 0) { this.count-- }`.
```

```challenge typescript
class Counter {
  // implement the class
}
```

```test
var c = new Counter()
rejects: new Counter().count
rejects: new Counter().count = 5
assert c.getCount() === 0
c.increment()
c.increment()
assert c.getCount() === 2
c.decrement()
assert c.getCount() === 1
c.decrement()
c.decrement()
assert c.getCount() === 0
```

## Challenge: implements_contract

Write a class `Circle` that implements the `Shape` interface below. Its constructor takes the radius and keeps it as a **private** field, using the constructor parameter shorthand. `name` is `"circle"`, and `area()` returns `Math.PI * radius ** 2`.

`implements Shape` makes TypeScript check that the class keeps the interface's promises: leave out `name` or `area` and it won't compile.

```hint
Start with `class Circle implements Shape { ... }`.
---
The shorthand puts the field in the constructor's parameter list: `constructor(private radius: number) {}`.
---
Add `name = "circle";` as a field and `area(): number { return Math.PI * this.radius ** 2 }` as a method.
```

```challenge typescript
interface Shape {
  name: string;
  area(): number;
}

// TODO: class Circle implements Shape
```

```test
assert new Circle(1).name === "circle"
assert Math.round(new Circle(1).area() * 100) === 314
assert Math.round(new Circle(2).area()) === 13
assert new Circle(0).area() === 0
accepts: const s: Shape = new Circle(3)
rejects: new Circle(3).radius
```
