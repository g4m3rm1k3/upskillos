---
series: typescript-fundamentals
level: 7
title: Modules and Declaration Files
lang: typescript
---

# Modules and Declaration Files

TypeScript's type system is only useful at scale if types can flow between files. A `Course` interface defined in one file needs to be importable in ten others without re-declaring it. And when you install a third-party JavaScript package (like Express), TypeScript needs to know what types its functions accept and return.

TypeScript uses the same ESModule `import`/`export` syntax as JavaScript, extended with type-only imports and exports. **Declaration files** (`.d.ts`) carry type information for JavaScript packages that were not written in TypeScript — installed from `@types/...` packages on npm.

By the end of this lesson you will be able to import and export values and types, understand the difference between `import` and `import type`, read a `.d.ts` file, and know when to write your own declaration file versus finding one on DefinitelyTyped.

## Export and import

TypeScript uses the same `import`/`export` syntax as JavaScript ESModules, plus the ability to import and export types.

```typescript
// math.ts — exporting functions and a type
export type MathResult = { value: number; error?: string };

export function add(a: number, b: number): MathResult {
  return { value: a + b };
}

export function divide(a: number, b: number): MathResult {
  if (b === 0) return { value: 0, error: "Division by zero" };
  return { value: a / b };
}

export const PI = 3.14159265358979;
```

```typescript
// app.ts — importing from math.ts
import { add, divide, PI, type MathResult } from "./math.js";
// 'type' keyword — tells bundlers this import is type-only (erased at compile time)

const result: MathResult = add(2, 3);
console.log(result.value);  // → 5

const safe = divide(10, 0);
if (safe.error) {
  console.log(safe.error);  // → "Division by zero"
}
```

In a project with both files, `app.ts` prints `5` and then `Division by zero`. This page runs one file at a time, so it can't run the pair.

The `type` in `type MathResult` marks a type-only import: it compiles to nothing, because types are erased. `export type` is the same idea on the exporting side. Marking type-only imports lets a bundler drop them safely.

```check
`math.ts` contains `export function add(...)` and also `function round2(...)` without `export`. What can `app.ts` import from it?
- [x] Only `add` :: A module's names are private unless exported. `round2` is visible only inside `math.ts`.
- [ ] Both, because they are in the same file :: Being in the file isn't enough; only exported names cross the module boundary.
- [ ] Neither, until `math.ts` has a default export :: Named exports work on their own. A default export is optional.
```

**CS lens:** TypeScript modules follow the **module pattern** — each file is a private scope by default. Only exported identifiers are visible to importers. This is the same concept as Python's module system or Java's package-private visibility. The `import type` / `export type` distinction exists because TypeScript types are erased at compile time — bundlers (like Vite, esbuild) can dead-code-eliminate imports that are type-only. Without `type`, the bundler doesn't know if an import has a runtime value.

## Ambient declarations — typing JavaScript

Some packages are pure JavaScript with no TypeScript types. Declaration files (`.d.ts`) add types without any runtime code.

```typescript
// Imagine a JavaScript library that exports: window.Analytics = { track, identify }
// Its declaration file would be:

// analytics.d.ts
declare namespace Analytics {
  function track(event: string, properties?: Record<string, unknown>): void;
  function identify(userId: string, traits?: Record<string, unknown>): void;
}

// After this declaration, TypeScript knows the shape of Analytics:
Analytics.track("course_started", { courseId: "python-fundamentals" });
Analytics.identify("user-123", { plan: "pro" });
```

The `@types/*` packages on npm are community-maintained declaration files for popular JavaScript packages. `npm install --save-dev @types/node` adds types for Node.js's built-in modules; `@types/react` adds them for React. Without a declaration file, everything imported from an untyped package is `any`.

## Re-exports and barrel files

A **barrel file** (`index.ts`) re-exports everything from a folder, creating a clean public API for a module.

```typescript
// src/types/index.ts — barrel file
export type { Course } from "./course";
export type { User } from "./user";
export type { Level } from "./level";
export { SERIES } from "./series";

// Now consumers import from one place:
import { Course, User, SERIES } from "./types";
// Instead of:
// import { Course } from "./types/course"
// import { User } from "./types/user"
// import { SERIES } from "./types/series"
```

A barrel file can be paired with path aliases in `tsconfig.json`, so imports don't depend on how deep the importing file sits:

```text
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@app-types/*": ["src/types/*"],
      "@utils/*": ["src/utils/*"]
    }
  }
}
```

With that, `import { Course } from "@app-types/course"` resolves to `src/types/course.ts`. (Avoid aliasing `@types/*`: that prefix belongs to the type packages from npm.)

**SE lens:** Barrel files implement the **facade pattern** — a single entry point that hides the internal module structure. The internal structure can be reorganized freely without affecting importers. This is why React can move internal code between files between versions without breaking `import { useState } from 'react'`. The public API is stable; the implementation is free to change.

**Common mistakes:**
- Circular imports — file A imports from file B which imports from file A. This causes runtime errors in JavaScript (the module is undefined when first imported). TypeScript warns about this. Barrel files can accidentally create circular imports — check `madge` (a CLI tool) if you suspect cycles.
- Re-exporting everything with `export * from "./module"` — this exports internal implementation details alongside the public API, making it impossible to know what's intentionally public. Always be explicit: `export { specificThing } from "./module"`.

**Debug tip:** Run `tsc --noEmit` to type-check your entire project without producing output. This is the standard "type check only" command for CI pipelines. The output is all TypeScript errors across all files — zero output means zero type errors.

**Congratulations — TypeScript Fundamentals complete!** You've covered types, interfaces, unions, generics, utility types, narrowing, classes, and modules. The curriculum continues with SQL Fundamentals.

## Challenge: export_import

Write a function `formatCourse(name: string): string` that returns `"Course: " + name`, and **export** it, so other files can import it.

The grader looks at the file's exports, the way an importing file would: a function that isn't exported can't be imported, even if it works.

```hint
`export` goes in front of the declaration: `export function formatCourse(name: string): string { ... }`.
---
The body is one line: `` return `Course: ${name}` ``.
---
If the tests say `exports.formatCourse` is undefined, the function works but isn't exported yet.
```

```challenge typescript
function formatCourse(name: string): string {
  // implement, then export the function
}
```

```test
assert typeof exports.formatCourse === "function"
assert exports.formatCourse("Python") === "Course: Python"
assert formatCourse("CSS") === "Course: CSS"
assert formatCourse("SQL") === "Course: SQL"
rejects: formatCourse(42)
```

## Challenge: export_type

Export a type and a function that uses it. `Grade` is exactly one of `"A"`, `"B"` or `"C"`. `grade(score: number): Grade` gives `"A"` from 90, `"B"` from 70, and `"C"` below that.

Exporting the type lets other files declare variables of type `Grade`, and TypeScript then rejects `"D"` anywhere in the project.

```hint
A type is exported like a function: `export type Grade = "A" | "B" | "C";`.
---
`export function grade(score: number): Grade { ... }` with `if (score >= 90) return "A"`, then the `"B"` check, then `return "C"`.
---
Because the return type is `Grade`, TypeScript rejects a typo such as `return "a"` inside the function as well.
```

```challenge typescript
type Grade = string;

function grade(score: number): Grade {
  if (score >= 90) return "A";
  if (score >= 70) return "B";
  return "C";
}
```

```test
assert typeof exports.grade === "function"
assert exports.grade(95) === "A"
assert exports.grade(70) === "B"
assert exports.grade(69) === "C"
rejects: const g: Grade = "D"
accepts: const top: Grade = "A"
```
