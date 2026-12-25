---
series: typescript-fundamentals
level: 5
title: Narrowing and Type Guards
lang: typescript
---

# Narrowing and Type Guards

A value of type `string | number | null` cannot be used as a string until you have verified that it actually is one. TypeScript enforces this — trying to call `.toUpperCase()` on `string | number` is a compile error.

**Narrowing** is the process of reducing a union type to one of its members inside a conditional branch. TypeScript's control flow analysis tracks the type at every point in your code — after an `if (typeof x === 'string')` check, TypeScript knows `x` is `string` inside that branch without you having to cast.

By the end of this lesson you will understand the forms of narrowing TypeScript recognises, how to write custom type guards with `is`, and why exhaustiveness checking catches missing cases in switch statements.

## typeof narrowing

```typescript
function formatValue(value: string | number | boolean): string {
  if (typeof value === "string") {
    // Here: value is string
    return value.toUpperCase();
  } else if (typeof value === "number") {
    // Here: value is number
    return value.toFixed(2);
  } else {
    // Here: value is boolean (TypeScript deduced this)
    return value ? "Yes" : "No";
  }
}
console.log(formatValue("hello"));
console.log(formatValue(3.14159));
console.log(formatValue(true));
console.log(formatValue(false));
```

```output
HELLO
3.14
Yes
No
```

TypeScript uses **control flow analysis** — it follows the branches of your code and narrows the type based on what checks you've already done. After the `if (typeof value === "string")` check, TypeScript knows `value` is a `string` and allows `.toUpperCase()`. Without the check, `.toUpperCase()` on `string | number | boolean` would be an error.

## instanceof narrowing

`instanceof` narrows class types.

```typescript
class NetworkError extends Error {
  statusCode: number;
  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

class ValidationError extends Error {
  fields: string[];
  constructor(message: string, fields: string[]) {
    super(message);
    this.fields = fields;
  }
}

function handleError(error: NetworkError | ValidationError): string {
  if (error instanceof NetworkError) {
    return `Network ${error.statusCode}: ${error.message}`;
  } else {
    return `Validation failed on: ${error.fields.join(", ")}`;
  }
}
console.log(handleError(new NetworkError("Not Found", 404)));
console.log(handleError(new ValidationError("Invalid input", ["email", "password"])));
```

```output
Network 404: Not Found
Validation failed on: email, password
```

```check
In `formatValue`, what type does TypeScript give `value` inside the final `else`?
- [ ] `string | number | boolean` :: The two checks above have already ruled out `string` and `number`, and TypeScript remembers that.
- [x] `boolean` :: Each check removes a type from the union. After `string` and `number`, only `boolean` is left.
- [ ] `never` :: `never` would mean no type is left. One is: `boolean`.
```

**CS lens:** TypeScript's control flow analysis is a form of **abstract interpretation** — the compiler interprets the code abstractly to determine what types are possible at each point. This is the same technique used by static analysis tools and verifiers. The key insight: branching on a runtime check gives the compiler information it can use statically.

## Custom type guards — is predicates

When `typeof` and `instanceof` aren't enough (for plain objects), write a **type predicate** — a function that returns `value is Type`.

```typescript
interface AdminUser {
  role: "admin";
  permissions: string[];
}
interface StudentUser {
  role: "student";
  enrolledCourses: string[];
}

type AppUser = AdminUser | StudentUser;

function isAdmin(user: AppUser): user is AdminUser {
  return user.role === "admin";
}

function getPermissions(user: AppUser): string[] {
  if (isAdmin(user)) {
    // TypeScript narrows user to AdminUser here
    return user.permissions;
  }
  // TypeScript narrows user to StudentUser here
  return [];
}
const admin: AppUser = { role: "admin", permissions: ["read", "write", "delete"] };
const student: AppUser = { role: "student", enrolledCourses: ["python", "css"] };

console.log(getPermissions(admin));
console.log(getPermissions(student));
```

```output
[ 'read', 'write', 'delete' ]
[]
```

## The in operator — narrowing by property

`"property" in object` narrows to the type(s) that have that property.

```typescript
interface Circle { kind: "circle"; radius: number }
interface Rectangle { kind: "rect"; width: number; height: number }
type Shape = Circle | Rectangle;

function area(shape: Shape): number {
  if ("radius" in shape) {
    // TypeScript: shape is Circle here
    return Math.PI * shape.radius ** 2;
  } else {
    // TypeScript: shape is Rectangle here
    return shape.width * shape.height;
  }
}
console.log(area({ kind: "circle", radius: 5 }).toFixed(2));
console.log(area({ kind: "rect", width: 4, height: 6 }));
```

```output
78.54
24
```

**SE lens:** Narrowing is the TypeScript-idiomatic alternative to casting (`as`). Casting (`value as string`) tells TypeScript "trust me, this is a string" — it removes the error but doesn't add any safety. Narrowing (`typeof value === "string"`) proves to TypeScript that the value is a string at runtime, which is actually true. In production code, `as` should appear rarely (only when you genuinely know more than the compiler) — narrowing is almost always the right approach.

**Common mistakes:**
- Using `as` to silence a type error instead of narrowing — `(value as string).toUpperCase()` will crash at runtime if `value` isn't actually a string. Narrowing is safe; casting is a lie.
- Writing type guards that can return the wrong answer — `user is AdminUser` is a promise to TypeScript. If your predicate logic is wrong, TypeScript trusts it and you get runtime crashes.

**Debug tip:** When TypeScript narrows unexpectedly (claims a value is `never`), it means all possible types have been eliminated by prior checks. This usually signals a logic error — review your conditions.

**Next:** Classes and access modifiers — TypeScript's class system with `private`, `protected`, `public`, and `readonly`.

## Challenge: type_guard

Write a type guard function.

Write `isString(value: unknown): value is string` — returns `true` if the value is a string.
Then use it in `processValue(value: unknown): string` — returns the uppercase string if it's a string, or `"not a string"` otherwise.

```hint
`processValue` is already written. Only the body of `isString` is missing.
---
A type guard returns an ordinary boolean. The `value is string` in its signature tells TypeScript what a `true` result proves.
---
`return typeof value === "string"`
```

```challenge typescript
function isString(value: unknown): value is string {
  // implement the type guard
}

function processValue(value: unknown): string {
  if (isString(value)) {
    return value.toUpperCase();
  }
  return "not a string";
}
```

```test
assert isString("hello") === true
assert isString(42) === false
assert isString(null) === false
assert processValue("world") === "WORLD"
assert processValue(99) === "not a string"
assert processValue(null) === "not a string"
```

## Challenge: parse_guard

Data that arrives as JSON has the type `unknown`: TypeScript can't know its shape. Write `isCourse(value: unknown): value is Course`, which returns `true` only for an object whose `id` and `title` are both strings.

Check every part, because the guard is a promise to TypeScript. If it says `true` for `{ id: 1 }`, code that trusts it will crash later.

```hint
First rule out everything that isn't an object: `typeof value === "object" && value !== null`. (`typeof null` is `"object"` too.)
---
`unknown` won't let you read properties. After the object check, use `"id" in value` and `"title" in value`; then TypeScript lets you read them.
---
`return typeof value === "object" && value !== null && "id" in value && typeof value.id === "string" && "title" in value && typeof value.title === "string"`
```

```challenge typescript
interface Course {
  id: string;
  title: string;
}

function isCourse(value: unknown): value is Course {
  return typeof value === "object";
}
```

```test
assert isCourse({ id: "css-grid", title: "CSS Grid" }) === true
assert isCourse({ id: 7, title: "CSS Grid" }) === false
assert isCourse({ id: "css-grid" }) === false
assert isCourse(null) === false
assert isCourse("css-grid") === false
accepts: const data: unknown = JSON.parse("{}"); if (isCourse(data)) { const title: string = data.title }
```
