---
title: 5.3 — Types in the Workflow, and Their Limits
runtime: none
experiments: What it catches; What it doesn't catch
teaches: type checking in the build, limits of types
uses: npm scripts, typescript
reference: optional
---

### The story so far

The spreadsheet is TypeScript, and `npx tsc` reports zero errors (5.2). Getting there answered every question TypeScript asked: type annotations on `columnName`, a `find` helper that throws instead of returning `null`, `String(r + 1)` for text, a union type for `selected`, and `?.` so a position off the grid can't crash `select`.

### What this lesson builds

Type checking as part of the project's commands, and an honest look at what it can't do:

| command | before | after |
|---|---|---|
| `npm run check` | (didn't exist) | runs `tsc` |
| `npm run build` | `vite build` | `tsc && vite build`: no build if there's a type error |

| mistake | does `npm run check` catch it? |
|---|---|
| the typo `rws` for `rows` | yes, with a suggested fix |
| `select(r, c)` instead of `select(c, r)` | **no**: both are numbers |

A checker you have to remember to run gets forgotten. This lesson makes type checking part of the project's commands, so a build can't happen with type errors, and then looks honestly at what types can't catch.

## A check script, and a build that checks first

Edit the `scripts` in `package.json`. Keep your own version numbers in `devDependencies`.

```json file=package.json
{
  "name": "spreadsheet",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "check": "tsc",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "devDependencies": {
    "typescript": "^7.0.2",
    "vite": "^8.3.2"
  }
}
```

- **`"check": "tsc"`**: `npm run check` type-checks the project.
- **`"build": "tsc && vite build"`**: **`&&`** runs the second command only if the first succeeded (exit code 0, lesson 0.4). If `tsc` finds an error, there's no build.

```powershell
npm run check
npm run build
```

```text
PS C:\Users\you\Documents\spreadsheet> npm run check

> spreadsheet@0.1.0 check
> tsc

PS C:\Users\you\Documents\spreadsheet> npm run build

> spreadsheet@0.1.0 build
> tsc && vite build

vite v8.3.2 building client environment for production...
✓ 6 modules transformed.
computing gzip size...
dist/index.html                 0.46 kB │ gzip: 0.28 kB
dist/assets/index-BZf2s2lK.css  0.58 kB │ gzip: 0.33 kB
dist/assets/index-Dxs5rdyn.js   1.85 kB │ gzip: 0.86 kB

✓ built in 37ms
```

```check
contains package.json "\"check\": \"tsc\"" -- Add "check": "tsc" to the scripts.
contains package.json "\"build\": \"tsc && vite build\"" -- Make the build script "tsc && vite build".
run "npm run build" stdout="built in" label="`npm run build` type-checks and builds"
```

## Why && is a gate {#gate}

Every program ends with a number, and 0 means that it went well. `&&` looks at nothing else:

```trace javascript Commands joined with &&
function run(commands) {
  for (const command of commands) {
    console.log("run " + command.name);
    if (command.exit !== 0) {
      return command.exit;
    }
  }
  return 0;
}

console.log("ends with", run([{ name: "tsc", exit: 0 }, { name: "vite build", exit: 0 }]));
console.log("ends with", run([{ name: "tsc", exit: 1 }, { name: "vite build", exit: 0 }]));
> Swap the two commands in the second list. What would be in dist when tsc finds an error?
```

The order matters. The cheap question comes first, and the step that produces something comes last. And the whole script ends with the exit code of the command that failed, so whoever called it can stop as well. A chain of gates is all that an automatic release is.

```predict
question: There's a type error in grid.ts, and you run npx vite build instead of npm run build. What happens?
choice: Vite refuses
choice: Vite builds, and the error goes along
answer: Vite builds, and the error goes along
explain: Vite never looks at types. The gate is in the script, not in Vite. It only protects people who go through it, which is why a team agrees on one command and its robots use the same one.
```

## What it catches

Make the typo from lesson 3.1 again, in `grid.ts`: change `r < rows` in the body loop to `r < rws`. Then:

```powershell
npm run build
```

```text
PS C:\Users\you\Documents\spreadsheet> npm run build

> spreadsheet@0.1.0 build
> tsc && vite build

grid.ts:28:21 - error TS2552: Cannot find name 'rws'. Did you mean 'rows'?

28 for (let r = 0; r < rws; r++) {
                       ~~~

  grid.ts:4:7 - 'rows' is declared here.
    4 const rows = 100;
            ~~~~


Found 1 error in grid.ts:28
```

In sprint 3 this was a red line in the browser's Console, found only after a refresh. Now it's found before anything runs, with a suggested fix, and the build refuses to go ahead, so a typo can't reach anyone using the app.

Fix the typo, and run `npm run check` to see it pass.

```check
run "npm run check" label="the project type-checks" -- Fix the typo (rws → rows).
```

## What it doesn't catch

Now swap the arguments again, as in lesson 3.4: change the click listener to `() => select(r, c)`, and run `npm run check`. Predict first:

```predict
question: The click listener now calls `select(r, c)`, row and column swapped. Does `npm run check` report an error?
choice: Yes: the arguments are in the wrong order
choice: No: both are numbers, which is what select asks for
answer: No: both are numbers, which is what select asks for
explain: TypeScript checks the *kinds* of values, not what they mean. `select` takes two numbers and gets two numbers, so as far as types go, nothing is wrong.
```

It passes. No errors.

`select` wants two numbers, and it got two numbers. TypeScript checks **kinds** of values, not **meanings**: it has no idea that the first number was meant to be a column. The page outlines the wrong cell, exactly as in sprint 3. The same goes for `"B" + 2 + 1`: adding a number to a string is allowed, so `"B21"` gets through too.

So types are one safety net, not the only one:

- Types catch the wrong **kind** of value: typos, missing elements, a string where a number belongs, a value that might be missing.
- They can't catch the wrong **answer**: `columnName(26)` returning `"BA"` instead of `"AA"` would type-check perfectly.

Wrong answers are caught by **tests**: code that runs your code and checks the results. They're next sprint. And for swapped arguments, sprint 6 also gives a cell's position a type of its own, `{ column, row }`, so the two numbers have names and the mistake is hard to make.

Put the arguments back to `select(c, r)`.

```check
page index.html "(() => { document.querySelectorAll('tbody tr')[2].querySelectorAll('td')[1].click(); return document.querySelector('#name-box').textContent; })()" B3 server=vite label="clicking B3 shows B3" -- Put the arguments back: select(c, r)
run "npm run check" label="the project type-checks"
```

## Find the fault: give the numbers a meaning {#meaning}

`column` and `row` are both `number`, so the checker can't tell them apart. If each value carried its meaning with it, a check would be possible:

```trace javascript Numbers that know what they are
function column(value) {
  return { is: "column", value: value };
}

function row(value) {
  return { is: "row", value: value };
}

function select(c, r) {
  if (c.is !== "column" || r.is !== "row") {
    return "refused: " + c.is + ", " + r.is;
  }
  return "column " + c.value + ", row " + r.value;
}

console.log(select(column(1), row(2)));
console.log(select(row(2), column(1)));
> This check happens while the program runs. What would be better about a check by tsc?
```

A kind that says more catches more. "Number" says little: a column, a row, a price and an age all fit. The Your turn below uses this idea in the way that TypeScript programs usually do.

**Find the fault.** Four mistakes got into the spreadsheet. Three of them pass `npm run check`:

```predict
question: Which one does the type check find?
choice: The grid has 25 columns because a loop starts at 1
choice: The formula bar's text is given to a function that wants a number
choice: The row number is one too small
choice: Enter moves up instead of down
answer: The formula bar's text is given to a function that wants a number
explain: Text and number are different kinds. In the other three, a number is wrong but it's a number. Ask of any mistake "is it the wrong kind, or the wrong one of the right kind?", and you know whether types will help.
```

## Merge the sprint and push

```powershell
git commit -am "Type-check before every build"
git switch main
git merge typescript
git push
git branch -d typescript
```

```check
git-branch main
git-no-branch typescript -- After merging, delete the branch.
git-tracked tsconfig.json label="main has the TypeScript setup"
git-pushed
git-clean
```

The sprint's work on the spreadsheet is done. The code says what kinds of values it works with, and the build refuses code that doesn't fit. The sprint ends with a challenge (5.4): adding types to a colleague's untyped code. Then sprint 6: tests, so wrong answers are caught as reliably as wrong types.

## Your turn: make the swap impossible to miss

Click **Create provided playground/ts/swap.ts**: the swapped-arguments bug, in a few lines. It prints `C2`, though it means column B, row 3:

```typescript file=playground/ts/swap.ts provided
function cellName(column: number, row: number): string {
  return String.fromCharCode(65 + column) + (row + 1);
}

const row = 2;
const column = 1;
console.log(cellName(row, column));
```

Change `cellName` so that it takes **one object**, `{ column, row }`, instead of two numbers, and update the call. Then a swap would have to be written out as `{ column: row, row: column }`, where anyone reading it would see it. Before you do:

```predict
question: The function takes { column, row }. A call passes { row: 2, column: 1 }, in the other order. Is that a mistake?
choice: Yes: column has to come first
choice: No: the parts are found by name
answer: No: the parts are found by name
explain: Arguments are matched by position, and parts of an object by name. So the order can't be wrong any more, and that was the only mistake there was to make.
```

The program should print `B3`, and pass `npx tsc --noEmit --strict --ignoreConfig playground/ts/swap.ts`. Commit it.

```check
run "node playground/ts/swap.ts" stdout="B3" label="it prints B3"
run "npx tsc --noEmit --strict --ignoreConfig playground/ts/swap.ts" label="it type-checks with --strict"
matches playground/ts/swap.ts "cellName\\(\\s*\\{" label="cellName is called with an object" -- Call it as cellName({ column: ..., row: ... }).
git-clean -- Commit it: git add playground, then git commit.
```

```hints
nudge: An object's parts have names; a list of arguments only has positions.
concept: A parameter can be an object with a type written inline: `(cell: { column: number; row: number })`. Inside, `cell.column` and `cell.row` read its parts. At the call, `{ column: 1, row: 2 }` names each value, and since `column` and `row` are already variables here, `{ column, row }` is short for `{ column: column, row: row }`.
shape: `function cellName(cell: { column: number; row: number }): string`, using `cell.column` and `cell.row`; the call becomes `cellName({ column, row })`.
answer: ~~~typescript
function cellName(cell: { column: number; row: number }): string {
  return String.fromCharCode(65 + cell.column) + (cell.row + 1);
}

const row = 2;
const column = 1;
console.log(cellName({ column, row }));
~~~
```
