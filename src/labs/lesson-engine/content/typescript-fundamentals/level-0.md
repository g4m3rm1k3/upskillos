---
series: typescript-fundamentals
level: 0
title: Types and Type Annotations
lang: typescript
---

# Types and Type Annotations

JavaScript is a great language for getting things done quickly. It is a poor language for maintaining a large codebase safely. The problem is dynamic typing — a variable can hold any value, and mistakes (passing a number where a string is expected, calling a method that does not exist) are only discovered when that specific code path runs. In production, that might be months after the bug was introduced.

**TypeScript** adds a type system on top of JavaScript. Every `.ts` file compiles to plain `.js` — TypeScript types are completely erased at compile time and add zero runtime overhead. The type system's entire job is to find bugs before the code runs, by verifying that every value is used in a way consistent with its type.

By the end of this lesson you will be able to write TypeScript type annotations on variables and function signatures, understand how TypeScript infers types from initial values, and know why `any` is a last resort rather than a shortcut.

## Why types catch bugs

JavaScript is dynamically typed — variables can hold any value and the type is checked at runtime. TypeScript is statically typed — the compiler knows the type of every variable before the code runs.

```typescript
// JavaScript — no error until runtime
function greet(name) {
  return "Hello, " + name.toUpperCase();
}
greet(42); // Runtime crash: name.toUpperCase is not a function
```

```text
TypeError: name.toUpperCase is not a function
```

The same function with types:

```typescript
function greet(name: string): string {
  return "Hello, " + name.toUpperCase();
}
greet(42);
```

This version never runs with the bad call. TypeScript stops at `greet(42)` and reports it in your editor, before the code runs:

```text
greet(42);
//    ^^
// Argument of type 'number' is not assignable to parameter of type 'string'.
```

The TypeScript compiler reads your code and checks types. Errors appear in your editor (VSCode underlines them in red) and in the terminal when you run `tsc`. The code never reaches the browser with a type error.

## Primitive type annotations

TypeScript's primitive types mirror JavaScript's: `string`, `number`, `boolean`, `null`, `undefined`.

```typescript
let courseName: string = "Python Fundamentals";
let levelCount: number = 36;
let isPublished: boolean = true;
let authorId: number | null = null; // can be a number or null
```

Compiled to JavaScript, the annotations are gone; only the values remain:

```text
let courseName = "Python Fundamentals";
let levelCount = 36;
let isPublished = true;
let authorId = null;
```

`: string` is a **type annotation**. It tells TypeScript what type this variable holds. TypeScript checks that every assignment to `courseName` is a `string`. `number | null` is a **union type** — it can be either.

```check
What is left of `let levelCount: number = 36` once TypeScript has compiled it?
- [x] `let levelCount = 36` :: Types exist only for the checker. The compiled JavaScript keeps the value and drops the annotation.
- [ ] `let levelCount = 36` plus a check that runs whenever it is assigned :: TypeScript adds no runtime checks. Everything it verifies, it verifies before the code runs.
- [ ] `let levelCount: number = 36`, unchanged :: Browsers and Node run JavaScript, which has no annotation syntax, so the annotation has to go.
```

**CS lens:** TypeScript's type system is **structural** — a type is defined by its shape (properties and methods), not its name. This is different from Java's **nominal** type system where two types with identical properties but different names are incompatible. In TypeScript, if it has the right shape, it's the right type.

## Type inference — TypeScript guesses the type

Annotating every variable manually would be tedious. TypeScript infers the type from the initial value — you only need annotations when inference can't determine the type or when you want to document intent.

```typescript
// TypeScript infers the type — no annotation needed
let name = "Alice";        // inferred: string
let score = 42;            // inferred: number
let active = true;         // inferred: boolean

// Inference can't help here — TypeScript uses 'any'
let data;                  // inferred: any (avoid this)
data = "hello";
data = 42;                 // both allowed — 'any' disables type checking
```

Hover over a variable in the editor to see the type TypeScript inferred. The TypeScript language server checks in the background as you type, not only when you compile.

**SE lens:** `any` is TypeScript's escape hatch — it disables type checking for that value. Using `any` is sometimes necessary when interacting with third-party libraries that have no type definitions. But `any` spreads: if `data` is `any`, then `data.name` is `any`, then `data.name.toUpperCase()` is `any` — you've lost type safety for that entire chain. The TypeScript team tracks `any` usage as a **type coverage metric**. Production codebases aim for 0% `any`.

## Function type annotations

Every function parameter and return type can be annotated. Annotating return types is especially useful — it catches the case where one branch of the function returns the wrong type.

```typescript
function add(a: number, b: number): number {
  return a + b;
}

function formatLevel(level: number, title: string): string {
  return `Level ${level}: ${title}`;
}

// Arrow function
const double = (n: number): number => n * 2;

// void — function returns nothing
function logMessage(message: string): void {
  console.log(message);
}
console.log(add(1, 2));
console.log(formatLevel(3, "Functions"));
console.log(double(5));
logMessage("Saved");
```

```output
3
Level 3: Functions
10
Saved
```

A call with the wrong type never gets that far:

```text
add("1", 2)
//  ^^^
// Argument of type 'string' is not assignable to parameter of type 'number'.
```

**Common mistakes:**
- Annotating every variable — TypeScript's inference is good. Only annotate when inference gives the wrong type or when you're writing a function signature (which always benefits from explicit parameter types).
- Using `any` as a shortcut when TypeScript complains — the complaint is telling you something. Understand it before silencing it.

**Debug tip:** VSCode's TypeScript integration shows errors in the Problems panel (`Ctrl+Shift+M` / `Cmd+Shift+M`) before you even run `tsc`. Hover over any underlined identifier to see its type and the full error message.

**Next:** Interfaces and type aliases — defining the shape of objects and giving your types names.

## Challenge: type_annotations

Write a function with correct TypeScript type annotations.

Write a function `describe` that takes a `name` (string) and `level` (number) and returns a string `"${name} — Level ${level}"`.

The grader runs the real TypeScript compiler in strict mode: every parameter needs a type, and calls with the wrong types, such as `describe(5, "Python")`, must be rejected.

```hint
A typed parameter is written `name: string`. The return type goes after the parentheses: `function describe(name: string, level: number): string`.
---
Without types, strict TypeScript reports "Parameter 'name' implicitly has an 'any' type". That is the type check failing, even if the result is right.
---
The body is one line: `` return `${name} — Level ${level}` ``. The dash is an em dash (—), as in the examples.
```

```challenge typescript
// Write the function with type annotations
function describe(  ) {

}
```

```test
assert typeof describe === 'function'
rejects: describe(5, "Python")
rejects: describe("Python")
var result = describe("Python", 5)
assert typeof result === 'string'
assert result === 'Python — Level 5'
var result2 = describe("CSS", 12)
assert result2 === 'CSS — Level 12'
```

## Challenge: replace_any

`total` adds up a list of prices. It works, but it is typed `any`, so TypeScript accepts anything, and a list of strings comes back as the text `"0510"` instead of a number.

Replace both `any`s with real types: the parameter is an array of numbers, and the result is a number. Then TypeScript rejects `total(["5", "10"])` before it can run.

```hint
An array of numbers is written `number[]`.
---
The signature becomes `function total(prices: number[]): number`.
---
Inside, the `reduce` callback's parameters now get their types from `prices`, so the body needs no change.
```

```challenge typescript
function total(prices: any): any {
  return prices.reduce((sum, price) => sum + price, 0);
}
```

```test
assert total([5, 10]) === 15
assert total([]) === 0
assert total([1.5, 2.5, 3]) === 7
rejects: total(["5", "10"])
rejects: total("5, 10")
accepts: const sum: number = total([1, 2])
```
