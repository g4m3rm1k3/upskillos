---
series: typescript-fundamentals
level: 1
title: Interfaces and Type Aliases
lang: typescript
---

# Interfaces and Type Aliases

In Level 0 you annotated primitive values: `let name: string`, `let level: number`. But most real data is structured — a course has an id, a title, a language, and an array of levels. Writing the object type inline every time it is used — `{ id: string; title: string; lang: string }` — means updating three places when the shape changes.

**Type aliases** and **interfaces** give a type a name. Write the shape once, use it everywhere. When it changes, update one declaration.

By the end of this lesson you will be able to define interfaces and type aliases, extend interfaces, mark properties as optional or readonly, and choose between `interface` and `type` for the right reasons.

## Type aliases — naming any type

`type` creates a named alias for any type expression. It can name primitives, unions, objects, and functions.

```typescript
type CourseId = number;
type LevelTitle = string;
type Status = "active" | "draft" | "archived";

type Level = {
  number: number;
  title: string;
  filePath: string;
};

const level: Level = {
  number: 0,
  title: "What CSS Is",
  filePath: "css-fundamentals/level-0.md",
};
console.log(level.title);
```

```output
What CSS Is
```

Leave a property out and TypeScript refuses the object:

```text
const bad: Level = { number: 0, title: "What CSS Is" };
//    ^^^
// Property 'filePath' is missing in type '{ number: number; title: string; }'
// but required in type 'Level'.
```

## Interfaces — naming object shapes

`interface` is nearly identical to `type` for objects. The key difference: interfaces can be extended (merged) — you can add properties to an existing interface. Type aliases cannot be reopened.

```typescript
interface Course {
  id: string;
  label: string;
  lang: string;
  description: string;
}

interface CourseWithLevels extends Course {
  levels: Level[];
}

const pythonCourse: CourseWithLevels = {
  id: "python-fundamentals",
  label: "Python Fundamentals",
  lang: "python",
  description: "Learn Python the way professionals think about it.",
  levels: [
    { number: 0, title: "What Programming Is", filePath: "python-fundamentals/level-0.md" },
  ],
};
console.log(pythonCourse.label, pythonCourse.levels.length);
```

```output
Python Fundamentals 1
```

`CourseWithLevels` has every property of `Course` plus `levels`. `extends` works like inheritance: a `CourseWithLevels` is a `Course` with more in it.

**CS lens:** `interface extends` is **structural subtyping** — `CourseWithLevels` is a subtype of `Course` because it has all of `Course`'s properties plus more. This means a `CourseWithLevels` value can be used anywhere a `Course` is expected. TypeScript checks assignability structurally, not by name — this is fundamentally different from class-based inheritance in Java.

## Optional and readonly properties

```typescript
interface UserProfile {
  readonly id: number;          // cannot be reassigned after creation
  name: string;
  email: string;
  bio?: string;                 // ? makes it optional — can be undefined
  createdAt: Date;
}

const user: UserProfile = {
  id: 1,
  name: "Alice",
  email: "alice@example.com",
  // bio omitted — that's fine, it's optional
  createdAt: new Date(),
};

// user.id = 2; // Error: Cannot assign to 'id' because it is a read-only property.
const displayBio = user.bio ?? "No bio provided";
console.log(displayBio);
```

```output
No bio provided
```

`user.bio` has the type `string | undefined`, so TypeScript makes you deal with the missing case before using it as a string. `??`, the nullish coalescing operator, gives the right side when the left side is `null` or `undefined`.

```check
With `bio?: string` in `UserProfile`, what is the type of `user.bio`?
- [ ] `string` :: The `?` means the property may be missing, and reading a missing property gives `undefined`.
- [x] `string | undefined` :: An optional property can be absent, so reading it may give `undefined`, and TypeScript includes that in the type.
- [ ] `string | null` :: A missing property reads as `undefined`, not `null`.
```

**SE lens:** `readonly` on an interface property enforces the same discipline as `Object.freeze()` but at compile time — TypeScript rejects reassignment before the code runs. In functional programming, immutability (values that never change) eliminates an entire class of bugs: race conditions, accidental mutation, and state that's hard to trace. `readonly` is TypeScript's way of expressing this intention in the type system.

**Common mistakes:**
- Choosing `interface` vs `type` based on personal preference alone — use `interface` for objects that may be extended (especially in library code), `type` for unions, primitives, and closed object shapes.
- Making every property optional with `?` to avoid compiler errors — optional properties proliferate `| undefined` through your codebase. Only use `?` when a property genuinely may not exist.

**Debug tip:** In VSCode, hover over a type alias or interface name to see its full expanded definition. For large nested types, this is the fastest way to understand the shape without reading every file.

**Next:** Union types and intersection types — combining types to express "one of these" or "all of these."

## Challenge: interface_shape

Define an interface and use it.

Define a `Book` interface with: `title: string`, `author: string`, `pages: number`, and optional `isbn?: string`. Then create a `Book` object called `myBook`.

The compiler checks your interface: a book without `isbn` must be accepted, a book without `pages` must not, and an `isbn` that isn't a string must not.

```hint
Each property is `name: type;`. The optional one has `?` before the colon: `isbn?: string;`.
---
`myBook` needs `title`, `author` and `pages`. You can leave `isbn` out, because it is optional.
---
If TypeScript says a property is missing in `myBook`, the interface and the object disagree: compare the names letter by letter.
```

```challenge typescript
interface Book {
  // define properties
}

const myBook: Book = {
  // fill in values
};
```

```test
assert typeof myBook === 'object'
accepts: const noIsbn: Book = { title: "T", author: "A", pages: 1 }
rejects: const noPages: Book = { title: "T", author: "A" }
rejects: const badIsbn: Book = { title: "T", author: "A", pages: 1, isbn: 978 }
assert typeof myBook.title === 'string'
assert typeof myBook.author === 'string'
assert typeof myBook.pages === 'number'
assert myBook.title.length > 0
assert myBook.pages > 0
```

## Challenge: readonly_id

An account's `id` must never change after the account is created; the owner can. Write the `Account` interface so that TypeScript enforces this: `id` (a number) is read-only, `owner` (a string) is not.

Then write `renameOwner(account: Account, owner: string): Account`. It returns a **new** account with the same id and the new owner, and leaves the one it was given unchanged.

```hint
`readonly id: number;` makes TypeScript reject any assignment to `id` after the object is created.
---
To return a new account, build a new object: `{ id: account.id, owner }`, or copy and override with `{ ...account, owner }`.
---
Don't assign to `account.owner`: the test checks that the original account still has its old owner.
```

```challenge typescript
interface Account {
  id: number;
  owner: string;
}

function renameOwner(account: Account, owner: string): Account {
  account.owner = owner;
  return account;
}
```

```test
const original: Account = { id: 7, owner: "Ada" }
const renamed = renameOwner(original, "Grace")
assert renamed.owner === "Grace"
assert renamed.id === 7
assert original.owner === "Ada"
assert renamed !== original
rejects: const fixed: Account = { id: 1, owner: "Ada" }; fixed.id = 8
accepts: const open: Account = { id: 1, owner: "Ada" }; open.owner = "Linus"
```
