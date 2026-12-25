---
series: typescript-fundamentals
level: 4
title: Utility Types
lang: typescript
---

# Utility Types

A form that edits a user allows changing name or email, but not id or createdAt. Without utility types, you would write a separate `EditableUser` interface manually — and update it every time `User` changes.

TypeScript ships with built-in generic types that transform existing types: make all properties optional, remove some, keep only some, make them all readonly. These are called **utility types** and they are used in virtually every TypeScript codebase.

By the end of this lesson you will be able to use `Partial`, `Required`, `Readonly`, `Pick`, `Omit`, and `Record`, and understand that these are implemented using mapped types — giving you the vocabulary to understand advanced TypeScript library code.

## Partial and Required

`Partial<T>` makes every property optional. `Required<T>` makes every property required.

```typescript
interface Course {
  id: string;
  title: string;
  description: string;
  level: number;
}

// Partial — useful for update payloads (patch endpoints)
type CourseUpdate = Partial<Course>;
// { id?: string; title?: string; description?: string; level?: number; }

function updateCourse(id: string, changes: CourseUpdate): void {
  // Only the provided fields are updated
  console.log(`Updating ${id}:`, changes);
}

updateCourse("python-fundamentals", { title: "Python Fundamentals v2" });
// valid — only title is needed
```

```output
Updating python-fundamentals: { title: 'Python Fundamentals v2' }
```

`Required` is the opposite of `Partial`: every property becomes required.

```typescript
interface Config {
  apiUrl?: string;
  timeout?: number;
  retries?: number;
}

type StrictConfig = Required<Config>;
// { apiUrl: string; timeout: number; retries: number; }
```

## Pick and Omit

`Pick<T, Keys>` creates a type with only the specified properties. `Omit<T, Keys>` creates a type without the specified properties.

```typescript
interface User {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: "admin" | "student";
  createdAt: Date;
}

// Pick — safe public user shape (no password)
type PublicUser = Pick<User, "id" | "name" | "role">;
// { id: number; name: string; role: "admin" | "student"; }

// Omit — same result, different approach
type SafeUser = Omit<User, "passwordHash">;
// { id, name, email, role, createdAt } — everything except passwordHash
const publicProfile: PublicUser = { id: 1, name: "Alice", role: "student" };
console.log(publicProfile);
```

```output
{ id: 1, name: 'Alice', role: 'student' }
```

Use `Pick` when you want a few named fields, and `Omit` when you want everything except a few. Both give a new type; the object itself is ordinary JavaScript.

```check
`interface Course { id: string; title: string }`. Which object is a valid `Partial<Course>`?
- [ ] Only `{ id: "a", title: "b" }` :: That is a full `Course`, which is valid, but it isn't the only one. `Partial` makes every property optional.
- [x] `{}` :: Every property of a `Partial<Course>` is optional, so an empty object is allowed, and so is any mix of `id` and `title`.
- [ ] `{ id: "a", author: "c" }` :: `Partial` makes properties optional; it doesn't allow new ones. `author` isn't in `Course`.
```

**CS lens:** `Pick` and `Omit` are **type-level functions** — they take a type as input and produce a new type as output. TypeScript's utility types are implemented using **mapped types** (`{ [K in keyof T]: T[K] }`) and **conditional types** (`T extends U ? X : Y`). Understanding these underlying mechanisms lets you write your own utility types.

## Record and Readonly

`Record<Keys, Values>` creates an object type with specific key and value types. `Readonly<T>` makes all properties immutable.

```typescript
type SeriesId = "python-fundamentals" | "css-flexbox" | "css-grid";
type SeriesInfo = { label: string; levelCount: number };

const seriesMap: Record<SeriesId, SeriesInfo> = {
  "python-fundamentals": { label: "Python Fundamentals", levelCount: 37 },
  "css-flexbox":         { label: "CSS Flexbox", levelCount: 9 },
  "css-grid":            { label: "CSS Grid", levelCount: 8 },
};
// TypeScript ensures every SeriesId key is present — missing one is an error.

type ImmutableCourse = Readonly<Course>;
// All properties become readonly — cannot be reassigned after creation
console.log(seriesMap["css-grid"].levelCount);
```

```output
8
```

A key outside `SeriesId` is a type error, so a typo in a key is caught before the code runs:

```text
seriesMap["sql-fundamentals"]
//         ^^^^^^^^^^^^^^^^^^
// Element implicitly has an 'any' type because expression of type '"sql-fundamentals"'
// can't be used to index type 'Record<SeriesId, SeriesInfo>'.
```

**SE lens:** `Record<K, V>` is the type-safe version of a plain object used as a lookup table. The pattern `Record<string, string>` is equivalent to `{ [key: string]: string }` but reads more clearly. In production codebases, `Record<SomeEnum, SomeType>` ensures that every enum value has an entry in the lookup table — adding a new enum value causes a compile error if the lookup table isn't updated. This is compile-time exhaustiveness checking for object maps.

**Common mistakes:**
- Using `Partial<T>` for DTOs (data transfer objects) where all fields are actually required — Partial communicates "fields may be absent," which is misleading if they're always present. Use a separate "create" interface with required fields.
- `Record<string, any>` — the `any` value defeats type safety. Use `Record<string, unknown>` when the value type is truly unknown, then narrow at the call site.

**Debug tip:** In VSCode, hover over a utility type instantiation (e.g., `Partial<Course>`) to see the fully expanded type. This shows exactly what properties the resulting type has.

**Next:** Narrowing and type guards — using `typeof`, `instanceof`, `in`, and custom type predicates to refine types inside conditional blocks.

## Challenge: utility_types

Use Partial and Pick.

Given `interface Product { id: number; name: string; price: number; stock: number }`:
1. Create `type ProductPreview = Pick<Product, 'id' | 'name'>`
2. Create `type ProductUpdate = Partial<Product>`
3. Create a `preview` object of type `ProductPreview`

The compiler also checks the types: a `ProductPreview` must have exactly `id` and `name`, and a `ProductUpdate` may have any subset of the fields.

```hint
Both types are already written. Only `preview` is missing its values.
---
A `ProductPreview` has `id` (a number) and `name` (a string), and nothing else: adding `price` is an error.
---
`const preview: ProductPreview = { id: 1, name: "Desk lamp" };`
```

```challenge typescript
interface Product {
  id: number;
  name: string;
  price: number;
  stock: number;
}

type ProductPreview = Pick<Product, 'id' | 'name'>;
type ProductUpdate = Partial<Product>;

const preview: ProductPreview = {
  // fill in
};
```

```test
assert typeof preview === 'object'
accepts: const priceOnly: ProductUpdate = { price: 5 }
rejects: const noName: ProductPreview = { id: 2 }
rejects: const extra: ProductPreview = { id: 2, name: "Lamp", price: 9 }
assert typeof preview.id === 'number'
assert typeof preview.name === 'string'
assert preview.id > 0
assert preview.name.length > 0
```

## Challenge: omit_password

A `User` record includes a `passwordHash` that must never be sent to the browser. Define `PublicUser` as everything in `User` except `passwordHash`, using a utility type, and write `toPublic(user: User): PublicUser` that returns a copy without it.

The type and the function check each other: if `PublicUser` still had `passwordHash`, TypeScript would let it leak.

```hint
"Everything except" is `Omit`: `type PublicUser = Omit<User, "passwordHash">`.
---
To copy without one property, destructure it out: `const { passwordHash, ...rest } = user`, and return `rest`.
---
Return a new object. Deleting `passwordHash` from `user` would change the caller's record too.
```

```challenge typescript
interface User {
  id: number;
  name: string;
  passwordHash: string;
}

type PublicUser = User;

function toPublic(user: User): PublicUser {
  return user;
}
```

```test
const stored: User = { id: 1, name: "Ada", passwordHash: "x9!f" }
const shown = toPublic(stored)
assert shown.name === "Ada"
assert shown.id === 1
assert "passwordHash" in shown === false
assert stored.passwordHash === "x9!f"
rejects: const leaked: PublicUser = { id: 1, name: "Ada", passwordHash: "x" }
accepts: const ok: PublicUser = { id: 2, name: "Grace" }
```
