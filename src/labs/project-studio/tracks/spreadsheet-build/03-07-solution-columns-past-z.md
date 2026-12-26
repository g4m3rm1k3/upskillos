---
title: 3.7 — Solution: Columns Past Z
runtime: none
experiments: Step through it
teaches: bijective numeration, tracing, debugger stepping, loop invariants
uses: while loops, remainder, devtools
---

### The story so far

The challenge (3.6) asked for a `columnName(index)` that names any column: `AA` after `Z`, `ZZ` at 701, `AAA` at 702, and an empty name, not an endless loop, for `-1`. The sprint was then merged into `main` and pushed.

### What this lesson builds

Understanding, more than code. One solution, a few lines long, and four steps to understanding it:

| way | what it shows |
|---|---|
| a prediction about plain base 26 | why the obvious idea gives the wrong answer |
| a trace of `columnName(27)`, by hand | every variable at every pass of the loop |
| the debugger, stepping through `columnName(28)` | the same trace, done by the browser |
| a loop invariant | why the loop finishes for **every** input, without trying them all |

This lesson explains one solution to the columns challenge, why it works, and why it always finishes. **If yours passed, keep it**: read this to compare, not to replace. If yours didn't pass, this is how to see where it went another way.

## Why it isn't quite base 26

A column name looks like a number written in base 26, with the letters A to Z as its digits. In ordinary base 10, the digits are 0 to 9 and the number after 9 is written `10`: a 1, then a **zero**. Predict what plain base 26 would do at the same point:

```predict
question: In plain base 26 with the digits A = 0, B = 1, … Z = 25, how is the number 26 written?
choice: AA
choice: BA
choice: ZA
answer: BA
explain: 26 is one 26 and nothing left over: the digit for 1 (B), then the digit for 0 (A), so `BA`. But spreadsheets write column 26 as `AA`. Column names have **no zero**: A means 1 in every position, and there's no "A0". That's called **bijective** base 26, and it's why the obvious solution is off by one.
verify: node -e "const d = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; console.log(d[Math.floor(26 / 26)] + d[26 % 26])"
```

## The solution

```javascript
function columnName(index) {
  let name = "";
  while (index >= 0) {
    name = String.fromCharCode(65 + (index % 26)) + name;
    index = Math.floor(index / 26) - 1;
  }
  return name;
}
```

Line by line, for one pass of the loop:

- **`index % 26`** is the last "digit": 0 to 25, so `65 + (index % 26)` is the code of a letter from A to Z.
- **`... + name`** puts that letter **in front of** the name built so far, because the loop works from the last letter backwards, as you'd find the digits of a number by dividing by 10 again and again.
- **`Math.floor(index / 26)`** is what's left after taking that letter off, as in ordinary base 26.
- **`- 1`** is the bijective part. Because A means 1, not 0, in every position, each position counts one more than plain base 26 would, so one comes off before the next letter is worked out.
- **`while (index >= 0)`** stops once nothing is left. A finished name has had its last subtraction take `index` below 0.

## Where the − 1 comes from {#where-the-minus-one-comes-from}

"One comes off" is a rule you'd forget by next week. Derive it, and you'll never have to remember it. Write the columns in blocks of 26:

| the names | their indexes | the letters in front |
|---|---|---|
| `A` … `Z` | 0 to 25 | none |
| `AA` … `AZ` | 26 to 51 | `A`, which is index **0** |
| `BA` … `BZ` | 52 to 77 | `B`, which is index **1** |
| `CA` … `CZ` | 78 to 103 | `C`, which is index **2** |

The number of the block is `Math.floor(index / 26)`: 0, 1, 2, 3. But the letters in front are index 0 for block **1**, 1 for block 2, and 2 for block 3. They're one behind, since block 0 has nothing in front and still uses up a number. So the index of what stands in front is the block's number **minus 1**. And for block 0 this gives −1, which means "nothing in front, stop". One subtraction does both jobs.

```predict
question: Which index does the name in front have, for column 730?
answer: 27
explain: 730 / 26 is 28.07, so it's in block 28, and 28 − 1 = 27. That's AB. And 730 % 26 is 2, a C. So column 730 is ABC.
verify: node -p "Math.floor(730 / 26) - 1"
```

## Tracing columnName(27)

Tracing means following the variables by hand, pass by pass. For `columnName(27)`:

| Pass | `index` at the start | `index % 26` | letter | `name` after | `index` after |
|---|---|---|---|---|---|
| 1 | 27 | 1 | B | `B` | 27 / 26 rounded down is 1, minus 1 is **0** |
| 2 | 0 | 0 | A | `AB` | 0 / 26 is 0, minus 1 is **−1** |

`−1` is below 0, so the loop stops: `AB`, column 27. Now with the real thing. Step through it, and then change the number:

```trace javascript columnName, pass by pass
function columnName(index) {
  let name = "";
  while (index >= 0) {
    name = String.fromCharCode(65 + (index % 26)) + name;
    index = Math.floor(index / 26) - 1;
  }
  return name;
}

console.log(columnName(27));
console.log(columnName(730));
console.log(columnName(-1) === "");
> Write "+ name" in front instead of behind: name + String.fromCharCode(...). What's column 730 then?
```

Now predict one yourself:

```predict
question: How many times does the loop run for `columnName(702)`, which is `AAA`?
answer: 3
explain: Once per letter. 702 gives A and leaves 26; 26 gives A and leaves 0; 0 gives A and leaves −1, and the loop stops. Three letters, three passes.
verify: node -e "let index = 702, passes = 0; while (index >= 0) { passes++; index = Math.floor(index / 26) - 1; } console.log(passes)"
```

## Step through it

Watch the trace happen instead of writing it. Start the page as in lesson 3.6, open DevTools (**F12**), and in the **Sources** tab open `grid.js` (**Ctrl+P**, then type its name).

1. Click the line number of `name = String.fromCharCode(…)` to put a **breakpoint** there: the program will pause just before running that line.
2. In the **Console**, type `columnName(28)` and press Enter. The page pauses at your breakpoint.
3. Hover over `index` and `name`, or read them in the **Scope** pane: `28` and `""`.
4. Press **F8** (resume) to run until the breakpoint is reached again: `index` is now `0`, and `name` is `"C"`.
5. Press **F8** once more: the loop ends, and the Console prints `'AC'`. Click the breakpoint again to remove it.

The debugger is lesson 6.5's subject; this is a first taste. Tracing on paper teaches you what to expect; the debugger shows you whether you were right.

## Why it always finishes

A loop that can run forever is a bug, and on user input it's a security bug: anyone who can make it spin freezes the page. So it's worth saying exactly why this one can't:

- **Every pass makes `index` smaller**, and by a lot: 730 → 27 → 0 → −1. For any `index` of 0 or more, `Math.floor(index / 26) - 1` is less than `index`. Whole numbers that only go down must end up below 0.
- **The loop stops as soon as `index` is below 0.**
- **Bad input finishes immediately.** `columnName(-1)` starts below 0, so the loop never runs and the name is empty. That's the challenge's last check.

A quantity that gets smaller with every pass and can't go below a limit is called a **loop variant**, and it's how professionals convince themselves that a loop ends, without trying every input. (Its partner, the *invariant*, is a fact that stays true in every pass. Here: *the letters found so far are the correct end of the name*. The variant proves that the loop ends, and the invariant that the result is right.)

How fast does it end? Look at the index alone:

```trace javascript How many passes?
function passes(index) {
  let count = 0;
  while (index >= 0) {
    index = Math.floor(index / 26) - 1;
    count = count + 1;
  }
  return count;
}

for (const index of [25, 26, 701, 702, 1000000]) {
  console.log(index, passes(index));
}
> Which numbers in the list are the last with their count, and which are the first?
```

A million needs five passes. With 26 times as many columns, it needs only one more.

## Break it, and turn it round {#break-it}

**Break it.** Change the function in the trace above in two ways, one after the other. Take away the `- 1`, and it hangs: the stepper stops after 2,000 steps. Change `>=` to `>` as well, and it ends again, with wrong names.

```predict
question: Without the − 1, and with while (index > 0), what's columnName(0)?
choice: A
choice: An empty text
choice: BA
answer: An empty text
explain: 0 > 0 is false at once, so the body never runs. The first column would have no name. That's why 0 was in the list of checks: it's the edge.
```

```predict
question: The function was tried with 0, 25, 26 and 702, and all four were right. Does that prove it for 5,000?
choice: Yes: it worked at the edges
choice: No: four examples are four examples
answer: No: four examples are four examples
explain: They make it likely, no more. What proves it is an argument that covers every index, like the blocks of 26 above, or a check of so many cases that nothing can hide.
```

How do you know that a function like this is right for *all* columns, and not only for the ten in the table? Write the way back, and let the two check each other. To read a name as a number, go from left to right. Count A as 1, B as 2, up to Z as 26. Each new letter pushes what you have one place up, so multiply by 26 and add the letter:

| `ABC` | so far |
|---|---|
| A | 1 |
| B | 1 × 26 + 2 = 28 |
| C | 28 × 26 + 3 = 731 |

Counting from 0, that's index 730, and it is. No letter is worth zero, and there it is again, the reason for the whole lesson.

```predict
question: Which index has the column BA? Work it out from the left.
answer: 52
explain: B is 2, then 2 × 26 + 1 = 53, and minus 1 is 52. It's in the challenge's table: 52 is BA.
verify: node -p "2 * 26 + 1 - 1"
```

Two functions that undo each other are the best test there is: take any index, make the name, turn the name back into a number, and you must be where you started. No table of right answers is needed. You'll write the way back in sprint 6, and let a program try 20,000 columns.

## Your turn: the first four-letter column

Which column is the first to need **four** letters, `AAAA`? Find it with code, not by hand: in `playground/js/four.js`, copy `columnName`, then loop through column numbers until you reach the first whose name is four letters long, and print that number (counted from 0, like `columnName`'s argument).

Before you run it, guess: is it nearer ten thousand, or twenty thousand? Then run it, commit and push.

```check
run "node playground/js/four.js" stdout="18278" label="it prints 18278" -- Print the first number whose name has 4 letters, counting from 0.
git-clean -- Commit it: git add playground, then git commit.
git-pushed -- Push it: git push
```

```hints
nudge: A loop that keeps going until a condition about the name is true, then stops and prints where it stopped.
concept: A string's `.length` is its number of characters. A `while` loop can run "while the name is shorter than 4", adding 1 each pass; when it stops, the number is the first one that wasn't shorter.
shape: Copy the function; `let index = 0;` then `while (columnName(index).length < 4) { index++; }` and `console.log(index)`.
answer: ~~~javascript
function columnName(index) {
  let name = "";
  while (index >= 0) {
    name = String.fromCharCode(65 + (index % 26)) + name;
    index = Math.floor(index / 26) - 1;
  }
  return name;
}

let index = 0;
while (columnName(index).length < 4) {
  index++;
}
console.log(index);
~~~
There are 26 one-letter names, 26 × 26 = 676 two-letter names and 26 × 26 × 26 = 17,576 three-letter ones: 26 + 676 + 17,576 = 18,278 names before the first four-letter one.
```
