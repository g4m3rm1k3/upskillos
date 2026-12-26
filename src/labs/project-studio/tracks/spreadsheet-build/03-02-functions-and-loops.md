---
title: 3.2 — Functions and Loops: Naming the Columns
runtime: none
experiments: Predict, then check
teaches: functions, for loops, camelcase, character codes, join
uses: javascript, arrays
---

### The story so far

The page loads a script, `grid.js` (3.1), which prints to the browser's Console. Lesson 3.1 also showed where JavaScript and Python differ: `+` with a string joins text, `===` compares without converting, a missing value is `undefined` rather than an error, and `let` and `const` make variables.

### What this lesson builds

A function that turns a column's position into its letter, used 26 times in a loop. The Console shows:

```text
A B C D E F G H I J K L M N O P Q R S T U V W X Y Z
```

Then you'll find where it goes wrong: the 27th column, which a spreadsheet calls `AA`.

Before the script can build a grid, it needs the column names: A, B, C, all the way to Z. That's a function (turn a column's position into its letter) and a loop (do it 26 times). Both work like Python's, with different punctuation.

## A function

Replace `grid.js` with this:

```javascript file=grid.js
const columns = 26;
const rows = 100;

function columnName(index) {
  return String.fromCharCode(65 + index);
}

const names = [];
for (let i = 0; i < columns; i++) {
  names.push(columnName(i));
}
console.log(names.join(" "));
```

Refresh the page and look at the Console:

```text
A B C D E F G H I J K L M N O P Q R S T U V W X Y Z
```

**`columnName`'s input, and what it gives back:**

| | what it is | example |
|---|---|---|
| input `index` | a column's position, counted from 0 | `2` |
| returns | that column's letter | `"C"` |

**How it finds the letter.** Every character has a number, its **character code**, and the capital letters are numbered in order, `A` to `Z`, from 65 to 90:

| `index` | `65 + index` | `String.fromCharCode(…)` |
|---|---|---|
| 0 | 65 | `"A"` |
| 1 | 66 | `"B"` |
| 2 | 67 | `"C"` |
| 25 | 90 | `"Z"` |
| 26 | 91 | `"["`: not a letter at all |

The last row is this lesson's prediction, below.

Who decided on 65? The people who made the ASCII table in 1963, and they chose with care. In binary, 65 is `100 0001`. The letter's place in the alphabet, 1, stands in the last five bits, and the two bits in front say "capital letter". A small `a` is 97, `110 0001`: the same five bits, and one bit more in front.

```trace python The pattern in the letters
for letter in "ABZabz":
    code = ord(letter)
    print(letter, code, f"{code:07b}", "place", code % 32)

print("a - A =", ord("a") - ord("A"))
> What is the place of "[" , the character after Z?
> Add 32 to the code of "Q" and turn it back into a character with chr().
```

So capital and small letters are always exactly 32 apart. And you never have to remember 65: JavaScript tells you with `"A".charCodeAt(0)`.

```predict
question: The code of A is 65. What's the code of J, the tenth letter?
answer: 74
explain: Nine steps after A: 65 + 9 = 74. Ten letters have nine steps between the first and the last, so the tenth letter has index 9. That's why columnName takes an index counted from 0.
verify: node -p "'J'.charCodeAt(0)"
```

### The function, next to Python

```javascript
function columnName(index) {
  return String.fromCharCode(65 + index);
}
```

is Python's

```python
def column_name(index):
    return chr(65 + index)
```

- **`function`** instead of `def`, and the body goes between **`{` `}`** instead of being indented after a `:`. Indent it anyway: JavaScript ignores indentation, but people read it.
- **`return`** works exactly as in Python.
- Names: Python uses `snake_case`; JavaScript's convention is **`camelCase`**: `columnName`, not `column_name`.
- **`String.fromCharCode(65)`** is Python's `chr(65)`: the character with that number. Letters are numbered in order and `A` is 65, so `65 + 0` is `A`, `65 + 1` is `B`, and so on. (`"B".charCodeAt(0)` is Python's `ord("B")`, giving 66.)

### The loop, next to Python

```javascript
for (let i = 0; i < columns; i++) {
  names.push(columnName(i));
}
```

is Python's `for i in range(columns): names.append(column_name(i))`. The round brackets after `for` hold three parts, separated by `;`:

1. **`let i = 0`**: before the loop starts, make a variable `i` set to 0.
2. **`i < columns`**: before each pass, check this. When it's false, the loop ends.
3. **`i++`**: after each pass, add 1 to `i`. (`i++` is short for `i = i + 1`.)

So `i` goes 0, 1, …, 25, the same numbers `range(26)` gives. The first passes and the last, with `names` after each:

| pass | `i` | `i < columns`? | `columnName(i)` | `names` afterwards |
|---|---|---|---|---|
| 1 | 0 | yes | `"A"` | `["A"]` |
| 2 | 1 | yes | `"B"` | `["A", "B"]` |
| … | | | | |
| 26 | 25 | yes | `"Z"` | `["A", …, "Z"]`, 26 items |
| (stop) | 26 | **no** | | the loop ends |

Go through a short one yourself, and watch the order of the three parts:

```trace javascript Four columns
const columns = 4;

function columnName(index) {
  return String.fromCharCode(65 + index);
}

const names = [];
for (let i = 0; i < columns; i++) {
  names.push(columnName(i));
}
console.log(names.join(" "));
> How many times is i < columns asked, and how many times does the body run?
> Set columns to 0. What's printed?
```

The question is asked once more than the body runs, since somebody has to find out that it's over. And with 0 columns the body never runs, which is exactly right.

**Why start at 0 and stop before the end?** Because then the count needs no thinking: from 0 to before `n` there are `n` numbers. In general, a loop from `a` to before `b` runs `b − a` times. If the end is included (`<=`), there's one more.

```predict
question: How many times does the body of for (let i = 3; i <= 10; i++) run?
answer: 8
explain: 10 − 3 = 7 with the end left out, and one more because it's included: 3, 4, 5, 6, 7, 8, 9, 10. When you're unsure, count a tiny case on your fingers: from 3 to 4, both included, is two, not one.
verify: node -e "let n = 0; for (let i = 3; i <= 10; i++) n++; console.log(n)"
```

- **`names.push(...)`** adds to the end of an array, like Python's `.append(...)`.
- **`names.join(" ")`** joins the array's items into one string with a space between them: Python's `" ".join(names)`, written the other way round.

```check
page index.html "columnName(0)" A label="columnName(0) is A"
page index.html "columnName(25)" Z label="columnName(25) is Z"
page index.html "true" true console="A B C D E F G H I J K L M N O P Q R S T U V W X Y Z" errors=none label="the Console shows A to Z"
```

## Predict, then check

What is `columnName(26)`, the 27th column? A spreadsheet calls it `AA`.

```predict
question: What does `columnName(26)` return?
choice: AA
choice: [
choice: An error
answer: [
explain: `String.fromCharCode(65 + 26)` is character 91, which comes right after `Z` in the character table, and it's a bracket. The function does exactly what it says; it just wasn't written for more than 26 columns.
verify: page index.html "columnName(26)"
```

Type `columnName(26)` into the Console and press Enter: `'['`. Character 91 comes after `Z` in the character table, and it's a bracket. Try `columnName(27)`, `28` and `29`: `\`, `]` and `^`.

No error, and no warning: a wrong answer that looks like an answer, the pattern from lesson 3.1. The grid only needs A to Z for now, so leave it. Fixing it properly is this sprint's challenge, at the end.

## Break it: one pass too many {#break-it}

**Break it.** In `grid.js`, change `i < columns` to `i <= columns` and refresh.

```predict
question: What does the Console show at the end of the list?
choice: ... X Y Z
choice: ... X Y Z [
choice: An error, because there's no column 27
answer: ... X Y Z [
explain: The body runs once more, with i = 26. columnName doesn't complain, as you've just seen, and the array takes whatever it gets.
```

This is called an **off-by-one error**, and it has company: `<=` for `<`, starting at 1 in place of 0, `length` in place of `length - 1`. They all come from the same question: *is the end included?* You can test for it with the smallest cases. A loop over 0 things and a loop over 1 thing show nearly every mistake of this kind.

Now break the function. Delete the word `return` in `columnName` and refresh. The Console shows 25 spaces and no letter. A function without `return` gives `undefined`, and `join` writes nothing for that. Python does the same with `None`. Put both back.

## Commit

```powershell
git commit -am "Name the columns A to Z"
```

```check
git-clean
```

## Your turn: range

Python has `range`; JavaScript doesn't. Write one. In `playground/js/range.js`, write a function `range(n)` that **returns** an array of the numbers from 0 up to, but not including, `n`: `range(4)` is `[0, 1, 2, 3]`, and `range(0)` is an empty array. Below it, log something with it, such as `console.log(range(5).join(" "))`.

Run it with `node playground/js/range.js`, then commit.

```check
file playground/js/range.js -- Create range.js in playground/js.
run "node playground/js/range.js" label="range.js runs without an error"
run "node -e \"eval(require('fs').readFileSync('playground/js/range.js', 'utf8') + ';console.log(JSON.stringify([range(4), range(1), range(0)]))')\"" stdout="[[0,1,2,3],[0],[]]" label="range(4), range(1) and range(0) are right" -- range must return the array, starting at 0 and stopping before n.
git-clean -- Commit it: git add playground, then git commit.
```

The checks call your function with three values, including the edge case `0`: what a function does at its edges is where bugs live.

```hints
nudge: The column-names code in `grid.js` already builds an array in a loop. A function can do the same, and `return` the array.
concept: Start with an empty array, `push` each number, and `return` the array at the end. The loop's condition `i < n` stops before `n`, as Python's `range` does.
shape: `function range(n) {`, an empty array, a `for` loop that pushes `i`, `return`, `}`.
answer: ~~~javascript
function range(n) {
  const numbers = [];
  for (let i = 0; i < n; i++) {
    numbers.push(i);
  }
  return numbers;
}

console.log(range(5).join(" "));
~~~
```
