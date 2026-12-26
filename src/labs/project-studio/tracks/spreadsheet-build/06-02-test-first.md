---
title: 6.2 — Test First: Red, Green, Refactor
runtime: none
experiments: Red: a test for code that doesn't exist; Red again: two letters
teaches: test-driven development, red green refactor, for of loops, round-trip tests
uses: tests, vitest, functions
---

### The story so far

`columns.test.ts` holds three tests for `columnName` (6.1), run by Vitest with `npm test`. You watched them fail when `columnName` was broken on purpose, and pass again after `git restore`. Tests now check the answers that types can't.

### What this lesson builds

`columnIndex(name)`, the opposite of `columnName`, written **test first**, one small step at a time:

| step | the test says | the code |
|---|---|---|
| red | `columnIndex("A")` is 0 | (none yet: the test fails) |
| green | | one line: the first letter's code, minus 65 |
| red again | `columnIndex("AA")` is 26 | (the one-liner gives 0: fails) |
| green | | a loop over the letters, as digits in base 26 |
| refactor | for every column up to 20,000, `columnIndex(columnName(i))` is `i` | (no change: it passes) |

The spreadsheet will soon need the opposite of `columnName`: given the letters `"AA"`, which column number is it? Formulas will contain addresses like `B3`, and the program must turn `B` back into column 1.

This time, write the test **before** the code. It sounds backwards, and it's one of the most useful habits in programming, called **test-driven development** (TDD). It goes in a cycle:

1. **Red**: write a test for the next small piece of behaviour, and watch it fail. Seeing it fail proves the test can tell right from wrong.
2. **Green**: write the simplest code that makes it pass.
3. **Refactor**: tidy the code (or the tests) without changing what they do, with the tests protecting you while you do.

Then the next test.

## Red: a test for code that doesn't exist

Add a second `describe` to `columns.test.ts`, and import `columnIndex` alongside `columnName`:

```typescript file=columns.test.ts
import { describe, expect, it } from "vitest";
import { columnIndex, columnName } from "./columns.ts";

describe("columnName", () => {
  it("names the first 26 columns A to Z", () => {
    expect(columnName(0)).toBe("A");
    expect(columnName(25)).toBe("Z");
  });

  it("goes on to AA after Z", () => {
    expect(columnName(26)).toBe("AA");
    expect(columnName(27)).toBe("AB");
  });

  it("reaches three letters after ZZ", () => {
    expect(columnName(701)).toBe("ZZ");
    expect(columnName(702)).toBe("AAA");
  });
});

describe("columnIndex", () => {
  it("turns single letters into 0 to 25", () => {
    expect(columnIndex("A")).toBe(0);
    expect(columnIndex("Z")).toBe(25);
  });
});
```

Run the tests:

```text
 ❯ columns.test.ts (4 tests | 1 failed) 4ms
   ❯ columnIndex (1)
     × turns single letters into 0 to 25 2ms

 FAIL  columns.test.ts > columnIndex > turns single letters into 0 to 25
TypeError: columnIndex is not a function
 ❯ columns.test.ts:23:12
     21| describe("columnIndex", () => {
     22|   it("turns single letters into 0 to 25", () => {
     23|     expect(columnIndex("A")).toBe(0);
       |            ^
     24|     expect(columnIndex("Z")).toBe(25);
     25|   });
```

Red, and for the right reason: `columnIndex` doesn't exist yet. (`npx tsc` reports the same thing its own way: *Module '"./columns.ts"' has no exported member 'columnIndex'*.)

```check
run "npx vitest run" exit=1 stderr="turns single letters into 0 to 25" label="the new test fails (red)" -- Add the columnIndex test, and don't write columnIndex yet.
```

## Green: the simplest thing that passes

Add `columnIndex` to `columns.ts`, as simple as the test allows:

```typescript file=columns.ts
export function columnName(index: number): string {
  let name = "";
  while (index >= 0) {
    name = String.fromCharCode(65 + (index % 26)) + name;
    index = Math.floor(index / 26) - 1;
  }
  return name;
}

export function columnIndex(name: string): number {
  return name.charCodeAt(0) - 65;
}
```

`"A".charCodeAt(0)` is 65 (lesson 3.2), so `A` gives 0 and `Z` gives 25.

**`columnIndex`'s input, and what it gives back:**

| | what it is | example |
|---|---|---|
| input `name` | a column's letters | `"Z"` |
| returns | the column's position, counted from 0, like `columnName`'s input | `25` |

```predict
question: What does this simple `columnIndex` give for `"AA"`?
answer: 0
explain: It only looks at the first letter, and `A` is 0. That's why the next test is about two letters: it will fail on exactly this.
verify: node -e "console.log('AA'.charCodeAt(0) - 65)"
```

It's obviously not finished. That's deliberate. The tests haven't asked for more yet, and code nobody asked for is code nobody checked.

```text
 Test Files  1 passed (1)
      Tests  4 passed (4)
```

```check
run "npx vitest run" stdout="4 passed" label="green: 4 tests pass"
```

## Red again: two letters

Add a test for the next piece of behaviour, inside the `columnIndex` group:

```typescript file=columns.test.ts
import { describe, expect, it } from "vitest";
import { columnIndex, columnName } from "./columns.ts";

describe("columnName", () => {
  it("names the first 26 columns A to Z", () => {
    expect(columnName(0)).toBe("A");
    expect(columnName(25)).toBe("Z");
  });

  it("goes on to AA after Z", () => {
    expect(columnName(26)).toBe("AA");
    expect(columnName(27)).toBe("AB");
  });

  it("reaches three letters after ZZ", () => {
    expect(columnName(701)).toBe("ZZ");
    expect(columnName(702)).toBe("AAA");
  });
});

describe("columnIndex", () => {
  it("turns single letters into 0 to 25", () => {
    expect(columnIndex("A")).toBe(0);
    expect(columnIndex("Z")).toBe(25);
  });

  it("turns AA into 26", () => {
    expect(columnIndex("AA")).toBe(26);
  });
});
```

```text
 FAIL  columns.test.ts > columnIndex > turns AA into 26
AssertionError: expected +0 to be 26 // Object.is equality

- Expected
+ Received

- 26
+ 0
```

(`+0` is how Vitest writes zero; JavaScript technically has a `+0` and a `-0`.) The simple version looked only at the first letter. Now the test demands more.

```check
run "npx vitest run" exit=1 stderr="turns AA into 26" label="the AA test fails (red)"
```

## Green: letters as digits

Think of the letters as digits in base 26, the way lesson 3.6's challenge did, but now reading the name left to right: each new letter multiplies what you have so far by 26, then adds itself. With `A` counting as 1 (not 0), `AA` is 1 × 26 + 1 = 27, and subtracting 1 at the end gives column 26.

```typescript file=columns.ts
export function columnName(index: number): string {
  let name = "";
  while (index >= 0) {
    name = String.fromCharCode(65 + (index % 26)) + name;
    index = Math.floor(index / 26) - 1;
  }
  return name;
}

export function columnIndex(name: string): number {
  let index = 0;
  for (const letter of name) {
    index = index * 26 + (letter.charCodeAt(0) - 64);
  }
  return index - 1;
}
```

Here it is on `"AB"`. `letter.charCodeAt(0) - 64` gives each letter's value, with `A` as 1:

| pass | `letter` | its value | `index * 26 + value` | `index` afterwards |
|---|---|---|---|---|
| 1 | `A` | 1 | 0 × 26 + 1 | 1 |
| 2 | `B` | 2 | 1 × 26 + 2 | 28 |
| after the loop | | | `return 28 - 1` | **27** |

Column 27, counted from 0, is `AB`: `columnName(27)` gives `"AB"`, as lesson 3.7's trace showed. The two functions undo each other.

**`for (const letter of name)`** goes through a string one character at a time, like Python's `for letter in name:`. (`for...of` works on arrays too: `for (const item of items)`.)

```text
 Test Files  1 passed (1)
      Tests  5 passed (5)
```

```check
run "npx vitest run" stdout="5 passed" label="green: 5 tests pass"
```

## Why multiply by 26? {#one-place-left}

You read numbers in this way every day without noticing. Take 352, read from left to right. First you see 3. Then comes a 5, and the 3 turns out to mean 30. Then comes a 2, and the 35 turns out to mean 350. Each new digit moves everything before it **one place to the left**, and in base 10, one place is a factor of 10.

```trace javascript Read a number from left to right
function read(digits, base) {
  let value = 0;
  for (const digit of digits) {
    value = value * base + digit;
    console.log(value);
  }
  return value;
}

console.log("352 = " + read([3, 5, 2], 10));
console.log("AB = " + read([1, 2], 26));
console.log("ABC = " + read([1, 2, 3], 26));
> Now work out ABC the other way: 1 × 26 × 26 + 2 × 26 + 3. Same number? How many multiplications did each way need?
```

With 26 letters, one place is a factor of 26. It's the same loop, and it never needs to know how long the name is.

Now the other number in the formula. Why does `A` count as 1 here, and not as 0?

```predict
question: Suppose A counted as 0, B as 1, and so on. What would the loop give for "A", "AA" and "AAA"?
choice: 0, 26 and 702
choice: 0, 0 and 0
answer: 0, 0 and 0
explain: 0 × 26 + 0 is 0, however often you repeat it. It's like 7, 07 and 007: a zero in front changes nothing. But for columns, A and AA are different names. So no letter may count as nothing, and A has to be 1. The - 1 at the end then goes back to counting from 0.
```

**Break it.** In `columnIndex`, change `* 26` to `* 25`, and predict before you run the tests:

```predict
question: How many of the two columnIndex tests fail?
answer: 1
explain: The AA test fails, with 25 in place of 26. The single letters still pass: for the first letter, the loop multiplies 0, and 0 × 25 is 0 × 26. So a test with one letter can't see this number at all.
verify: node -e "const f = (s) => { let i = 0; for (const c of s) i = i * 25 + c.charCodeAt(0) - 64; return i - 1; }; console.log([f('A') === 0 && f('Z') === 25, f('AA') === 26].filter((ok) => !ok).length)"
```

Put the 26 back.

## Refactor the tests: check every column

`columnIndex` should undo `columnName`, for **every** column. A loop in a test can check far more cases than you'd ever type by hand. Add this test to the `columnIndex` group:

```typescript file=columns.test.ts
import { describe, expect, it } from "vitest";
import { columnIndex, columnName } from "./columns.ts";

describe("columnName", () => {
  it("names the first 26 columns A to Z", () => {
    expect(columnName(0)).toBe("A");
    expect(columnName(25)).toBe("Z");
  });

  it("goes on to AA after Z", () => {
    expect(columnName(26)).toBe("AA");
    expect(columnName(27)).toBe("AB");
  });

  it("reaches three letters after ZZ", () => {
    expect(columnName(701)).toBe("ZZ");
    expect(columnName(702)).toBe("AAA");
  });
});

describe("columnIndex", () => {
  it("turns single letters into 0 to 25", () => {
    expect(columnIndex("A")).toBe(0);
    expect(columnIndex("Z")).toBe(25);
  });

  it("turns AA into 26", () => {
    expect(columnIndex("AA")).toBe(26);
  });

  it("undoes columnName for the first 20,000 columns", () => {
    for (let index = 0; index < 20000; index++) {
      expect(columnIndex(columnName(index))).toBe(index);
    }
  });
});
```

Twenty thousand checks, in milliseconds. It also covers both functions at once: if either one broke, the round trip would break.

```check
run "npx vitest run" stdout="6 passed" label="6 tests pass"
page index.html "(async () => { const { columnIndex } = await import('/columns.ts'); return [columnIndex('A'), columnIndex('Z'), columnIndex('AA'), columnIndex('AZ'), columnIndex('BA'), columnIndex('ZZ'), columnIndex('AAA')].join(','); })()" "0,25,26,51,52,701,702" server=vite label="columnIndex is right for A, Z, AA, AZ, BA, ZZ and AAA"
```

## What a round trip can't see {#round-trip}

Why 20,000? Count the names. There are 26 with one letter, 26 × 26 = 676 with two, and 26 × 26 × 26 = 17,576 with three:

```predict
question: How many columns have a name of one, two or three letters?
answer: 18278
explain: 26 + 676 + 17,576 = 18,278. So 20,000 covers all of them, and goes on into the names with four letters. The number was chosen to cross every edge that matters.
verify: node -e "console.log(26 + 26 ** 2 + 26 ** 3)"
```

A round trip is strong, because you don't have to know a single right answer. That's also its weakness:

```trace javascript There and back, and still wrong
function nameOf(index) {
  return String.fromCharCode(66 + index);
}

function indexOf(name) {
  return name.charCodeAt(0) - 66;
}

let same = 0;
for (let i = 0; i < 25; i++) {
  if (indexOf(nameOf(i)) === i) {
    same = same + 1;
  }
}
console.log(same + " of 25 round trips agree");
console.log("column 0 is called " + nameOf(0));
> Repair only one of the two functions. Does the round trip notice now?
```

**Find the fault.** Both functions start at B, so both are wrong, and they agree perfectly. A round trip shows that two functions **undo each other**, not that either is right. You need a few answers from outside as well: *column 0 is A*. Your first tests have those, and that's why they stay.

## Commit

```powershell
git commit -am "Add columnIndex, test first"
```

```check
git-clean
```

## Your turn: test first, on your own

Use red, green, refactor to write `wordCount(text)`, which counts the words in a piece of text. Words are separated by one or more spaces, and spaces at either end don't count. So:

| Text | Words |
|---|---|
| `"one"` | 1 |
| `"one two three"` | 3 |
| `"  spaced   out  "` | 2 |
| `""` | 0 |

In the playground, with Node's test runner (lesson 6.1's Your turn): write one test in `playground/js/words.check.mjs`, watch it fail, make it pass in `playground/js/words.mjs` (exporting `wordCount`), and repeat, a case at a time. The empty text is the case most first versions get wrong.

```check
run "node --test playground/js/words.check.mjs" label="your tests pass"
run "node -e \"import('./playground/js/words.mjs').then((m) => console.log(JSON.stringify(['one', 'one two three', '  spaced   out  ', ''].map(m.wordCount))))\"" stdout="[1,3,2,0]" label="wordCount is right for all four cases" -- Check the empty text, and text with spaces at the ends.
run "$d = Join-Path $env:TEMP ('m' + (Get-Random)); New-Item -ItemType Directory $d | Out-Null; Copy-Item playground/js/words.check.mjs $d; Set-Content (Join-Path $d 'words.mjs') 'export function wordCount(text) { return text.split(String.fromCharCode(32)).length; }'; node --test (Join-Path $d 'words.check.mjs')" exit=1 label="your tests catch a version that splits on single spaces" -- Test text with several spaces between words, and at the ends.
git-clean -- Commit it: git add playground, then git commit.
```

```hints
nudge: Start with the one-word case, then the case with extra spaces, then the empty text.
concept: `text.trim()` removes the spaces at the ends. `text.split(" ")` splits at every single space, so two spaces in a row leave an empty word between them; `split(/ +/)` splits at runs of spaces instead (a regular expression, as in lesson 6.3's preview). After trimming, empty text needs a case of its own: `"".split(/ +/)` is `[""]`, one empty word.
shape: Trim; if what's left is empty, return 0; otherwise split on runs of spaces and return the length.
answer: ~~~javascript
export function wordCount(text) {
  const trimmed = text.trim();
  if (trimmed === "") {
    return 0;
  }
  return trimmed.split(/ +/).length;
}
~~~
```
