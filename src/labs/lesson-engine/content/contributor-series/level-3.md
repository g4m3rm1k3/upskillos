---
series: contributor-series
level: 3
title: Reading Code You Didn't Write
lang: javascript
---

# Reading Code You Didn't Write

A survey of professional developers found they spend roughly 10x more time reading code than writing it. Every bug fix, feature addition, and code review starts with reading — understanding what exists before changing anything. Contributors to an unfamiliar codebase spend even more time reading.

The difference between a contributor who reads code well and one who doesn't is strategy. A poor reader opens random files and tries to absorb them from top to bottom. A good reader starts with structure, follows the entry points, and uses the tools available (`grep`, call graphs, git log) to build a mental map before reading individual files in depth.

By the end of this lesson you will have a systematic approach to orienting in an unfamiliar codebase, be able to find where a feature is implemented by tracing from the UI to the data, and know how to use `grep` and git history as navigation tools.

## Start with the big picture

```text
When you open an unfamiliar codebase, don't start reading files.
Start with the structure:

1. Read the README first
   → What does this project do? What's the stack?

2. Look at the top-level directory layout
   → Where is the source code? Where are tests? Scripts? Config?

3. Find the entry point
   → For a web app: usually src/main.tsx or src/App.tsx
   → For a Node app: usually src/index.ts or server.ts
   → For a library: usually src/index.ts

4. Follow the imports
   → The entry point imports other files. Those import others.
   → The import graph tells you the dependency structure.
```

## Following imports

```javascript
// Example: You want to know how the lesson engine renders a lesson.
// Start at the entry point: LessonEngineLab.tsx

// You see:
import { parseLesson } from '../../engines/lesson-engine/parser'
import { executeCode } from '../../engines/lesson-engine/executor'
import LessonView from '../../engines/lesson-engine/LessonView'

// The file is src/labs/lesson-engine/LessonEngineLab.tsx, so '../../' climbs to src/.
// Now you know:
// - Lessons are parsed by: src/engines/lesson-engine/parser.ts
// - Code is run by:        src/engines/lesson-engine/executor.ts
// - Lessons are shown by:  src/engines/lesson-engine/LessonView.tsx

// Open parser.ts. You see:
export function parseLesson(rawMarkdown: string): ParsedLesson {
  // reads the frontmatter, splits the lesson into steps at each '## ' heading...
}

// Now you understand one layer deeper. Keep following imports until
// you've reached the level of detail you need.
```

These examples are TypeScript from the real files, to read rather than run. Your editor follows imports for you:

```text
VS Code navigation shortcuts:
  Cmd+Click (Mac) / Ctrl+Click (Win) on any import → opens that file
  Cmd+P / Ctrl+P → fuzzy-search any file by name
  Cmd+Shift+F / Ctrl+Shift+F → search all files for a string
  F12 on a function call → jump to its definition
  Shift+F12 → find all uses of a function
```

**CS lens:** A codebase is a **call graph** — a graph where nodes are functions and edges are calls between them. When you read code top-down, you're traversing this graph from the entry point. You don't need to understand every node — just the path from where you are to where you're going. This is the same as navigating a city: you don't need to know every street, just the route from A to B.

```check
In `src/labs/lesson-engine/LessonEngineLab.tsx`, which file does `import { SERIES } from './series'` load?
- [x] `src/labs/lesson-engine/series.ts` :: `./` is the importing file's own folder, and the extension is left off.
- [ ] `src/series.ts` :: That would be `'../../series'`.
- [ ] A package called `series` from `node_modules` :: A path starting with `.` is a file in the project; a bare name is a package.
```

```check
Which question should you answer first when you open an unfamiliar function?
- [ ] How every helper it calls works :: That is reading bottom-up; you may never need most of them.
- [x] What it receives and what it produces (or changes) :: Inputs and outputs tell you its job; the body tells you how, which matters only if that's where your change goes.
- [ ] Who wrote it :: `git blame` can tell you, but it doesn't explain the code.
```

## Reading a function without running it

```javascript
// You're reading this function and want to understand it without running it:
function openLesson(file: string, series: SeriesMeta) {
  const raw = LESSON_FILES[file]
  if (!raw) return
  setView({ kind: 'lesson', lesson: parseLesson(raw), series })
}

// Read it line by line:
// 1. Takes a 'file' (string path) and 'series' (SeriesMeta object)
// 2. Looks up the file in LESSON_FILES (a dictionary of file path → markdown string)
// 3. If not found, does nothing and returns
// 4. Otherwise, parses the markdown and sets the current view to show the lesson

// Questions to ask while reading:
//   What does this function receive? (parameters)
//   What does it produce? (return value or side effect)
//   What could go wrong? (the if(!raw) guard handles the not-found case)
//   What does it depend on? (LESSON_FILES, parseLesson, setView)
```

## Finding where to make a change

```text
Scenario: you want to add a new series to the lesson engine.
You don't know where to start.

Strategy:
1. Search for something you know exists:
   → Cmd+Shift+F → search for "python-fundamentals"
   → Results show: series.ts, seriesGroups.ts, LessonEngineLab.tsx and the lesson files
   
2. Open series.ts — you can see all existing series entries.
   Now you know: add your series here.

3. Open LessonEngineLab.tsx — you can see each level imported (?raw) and listed in LESSON_FILES.
   Now you know: add your imports and entries here.

4. Open seriesGroups.ts — every course belongs to one group on the course list,
   and its test fails until yours does.

5. Look at one existing series as a template.
   Copy the pattern. Fill in your values.
```

**SE lens:** The most important skill in reading unfamiliar code is **pattern recognition** — noticing that "this file has the same shape as that other file I understand." When you read `series.ts` and see ten entries with the same structure, you don't need to understand how the engine works to know that your series should have the same structure. Templates and conventions reduce the cognitive load of contributing to a codebase significantly.

**Common mistakes:**
- Trying to understand everything before making any change — you don't need to understand the whole codebase to contribute a lesson. You need to understand the pattern for the specific thing you're adding.
- Reading bottom-up (start with utility functions) instead of top-down (start with the feature entry point) — entry points give you context; utilities without context are hard to interpret.

**Debug tip:** When you find a file but don't understand what uses it, right-click its name in VS Code → "Find All References." This shows every file that imports or calls it — giving you the context you need.

**Next:** How to write good educational content — the craft of teaching through code.

## Challenge: reading_code

"Find All References" answers: which files use this one? Write the core of it.

`importersOf(files, target)` gets an object of `path → source code` and a path in it, and returns the paths of the files that import `target`, sorted. Read only `import … from '…'` lines. Relative paths start with `./` or `../` and are resolved from the importing file's folder; the extension may be left off (try the path as written, then with `.js`). Imports of packages (no leading `.`) never match.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
For each file, find import paths with `/from ['"](.+?)['"]/`.
---
Resolve: start from the importer's folder (its path without the last part), then for each part of the import, `..` removes a folder, `.` does nothing, anything else is added.
---
Join with `/` and compare with `target` and `target` minus `.js`.
```

```challenge javascript
function importersOf(files, target) {
  return []
}
```

```test
const files = {   'src/main.js': "import { start } from './app'\nstart()",   'src/app.js': "import { parse } from './lesson/parser'\nimport { run } from './lesson/run.js'\nexport function start() {}",   'src/lesson/parser.js': "import { split } from '../util/text'\nexport function parse() {}",   'src/lesson/run.js': "import { parse } from './parser'\nexport function run() {}",   'src/util/text.js': "export function split() {}", }
assert JSON.stringify(importersOf(files, 'src/lesson/parser.js')) === '["src/app.js","src/lesson/run.js"]'
assert JSON.stringify(importersOf(files, 'src/util/text.js')) === '["src/lesson/parser.js"]'
assert JSON.stringify(importersOf(files, 'src/app.js')) === '["src/main.js"]' && JSON.stringify(importersOf(files, 'src/main.js')) === '[]'
assert JSON.stringify(importersOf({ 'a/b/c.js': "import x from '../../d'", 'd.js': '', 'a/d.js': '' }, 'd.js')) === '["a/b/c.js"]'
assert JSON.stringify(importersOf({ 'x.js': "import React from 'react'", 'react.js': '' }, 'react.js')) === '[]'
assert JSON.stringify(importersOf({ 'a/use.js': "import t from './text'", 'a/text.js': '', 'b/text.js': '', 'b/use.js': "import t from './text.js'" }, 'b/text.js')) === '["b/use.js"]'
```

```solution
function importersOf(files, target) {
  const found = []
  for (const [path, source] of Object.entries(files)) {
    for (const match of source.matchAll(/from ['"](.+?)['"]/g)) {
      const spec = match[1]
      if (!spec.startsWith('.')) continue
      const parts = path.split('/').slice(0, -1)
      for (const part of spec.split('/')) {
        if (part === '..') parts.pop()
        else if (part !== '.') parts.push(part)
      }
      const resolved = parts.join('/')
      if (resolved === target || resolved + '.js' === target) { found.push(path); break }
    }
  }
  return found.sort()
}
```

## Challenge: where_is_it_defined

"Go to Definition" answers: where is this name made? Write `definedIn(files, name)`: the sorted paths of files that **export** a function, class or variable called `name`: `export function name`, `export async function name`, `export class name`, `export const name` (or `let`/`var`), or `export default function name`. A file that only uses or imports the name doesn't count, and `nameX` is a different name.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Build one regular expression from the name.
---
`new RegExp('export\\s+(default\\s+)?(async\\s+)?(function|class|const|let|var)\\s+' + name + '\\b')`.
---
Filter the entries of `files` whose source matches; sort the paths.
```

```challenge javascript
function definedIn(files, name) {
  return []
}
```

```test
assert JSON.stringify(definedIn({ 'p.js': 'export function parse() {}', 'r.js': "import { parse } from './p'\nparse()" }, 'parse')) === '["p.js"]'
assert JSON.stringify(definedIn({ 'a.js': 'export const SERIES = []', 'b.js': 'export class SERIES {}', 'c.js': 'const SERIES = 1' }, 'SERIES')) === '["a.js","b.js"]'
assert JSON.stringify(definedIn({ 'v.jsx': 'export default function LessonView() {}' }, 'LessonView')) === '["v.jsx"]'
assert JSON.stringify(definedIn({ 'x.js': 'export function parseLesson() {}' }, 'parse')) === '[]'
assert JSON.stringify(definedIn({ 'z.js': 'export async function load() {}', 'y.js': 'export let load = 1' }, 'load')) === '["y.js","z.js"]'
```

```solution
function definedIn(files, name) {
  const pattern = new RegExp('export\\s+(default\\s+)?(async\\s+)?(function|class|const|let|var)\\s+' + name + '\\b')
  return Object.keys(files).filter(path => pattern.test(files[path])).sort()
}
```
