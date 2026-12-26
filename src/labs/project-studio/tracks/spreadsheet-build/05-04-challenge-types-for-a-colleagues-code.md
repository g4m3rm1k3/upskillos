---
title: 5.4 — Challenge: Types for a Colleague's Code
runtime: none
teaches: typing existing code, type aliases, business rules as validation
uses: typescript, union types, narrowing, git push
---

### The story so far

Sprint 5 converted the spreadsheet to TypeScript (5.1), fixed every error the compiler reported (5.2), and made type checking part of the build (5.3). It also showed the limit: types catch the wrong *kind* of value, not the wrong *answer*. The sprint is merged into `main` and pushed.

A situation you'll meet in every job: a colleague wrote a module without types, it "works", and now it's yours. Adding types is often the fastest way to find out what's wrong with code you didn't write, because the compiler reads every line, every time. But this sprint showed that types can't find every bug, so the module comes with a small program that shows what the rest of the code expects of it.

## The code

Click **Create provided playground/ts/invoice.ts**, and read it as if it had just become yours:

```typescript file=playground/ts/invoice.ts provided
// invoice.ts: a colleague wrote this. "It works," they said.

export function parseQuantity(text) {
  return Number(text);
}

export function lineTotal(line) {
  return line.price * line.quantity;
}

export function invoiceTotal(lines) {
  let total = 0;
  for (let i = 0; i < lines.length; i++) {
    total = total + lines[i].price;
  }
  return total;
}

export function describe(line) {
  return line.qty + " x " + line.name + " at " + line.price;
}
```

## What the rest of the code expects {#check-program}

The module came with a small program that uses it the way the rest of the code does. Click **Create provided playground/ts/invoice-check.ts**:

```typescript file=playground/ts/invoice-check.ts provided
// invoice-check.ts: what the rest of the program expects of invoice.ts. Don't change this file.
import { describe, invoiceTotal, parseQuantity } from "./invoice.ts";

const lines = [
  { name: "Coffee", price: 3.5, quantity: 2 },
  { name: "Bagel", price: 2.25, quantity: 3 },
];

console.log(describe(lines[0]));
console.log(invoiceTotal(lines));
console.log(JSON.stringify(["2", "0", "-3", "2.5", "abc", ""].map(parseQuantity)));
```

Run the check program, `node playground/ts/invoice-check.ts`, and compare what it prints with what it should.

You may notice that some lines look wrong at once, and one looks right and isn't. Before you change anything, put each symptom into words. "It's broken" can't be fixed. "It prints 5.75 and should print 13.75" can.

```predict
question: The check program ran to the end, without any error. What does that prove about invoice.ts?
choice: That it works
choice: Only that nothing in it crashed with these inputs
answer: Only that nothing in it crashed with these inputs
explain: "It works," they said, and this is probably what they saw. JavaScript often gives an answer where it should refuse. Compare what it prints with what you expect, line by line.
```

## What one minus sign can do {#one-minus}

The brief below calls one of its rules a security rule. Here's why. This is a shop that trusts what it's given:

```trace javascript A cart that trusts its input
const cart = [
  { name: "Headphones", price: 90, quantity: 1 },
  { name: "Cable", price: 10, quantity: -8 },
];

let total = 0;
for (const line of cart) {
  total = total + line.price * line.quantity;
  console.log(line.name, total);
}
> What would the customer pay with a quantity of -9? And who pays whom with -10?
```

Headphones for 10. No password was stolen, and every line of the code did what it says. Somebody only typed a value that nobody had thought of.

```predict
question: The web page already refuses a quantity below 1. Does the function still have to check?
choice: No: the page takes care of it
choice: Yes: a request can be sent without the page
answer: Yes: a request can be sent without the page
explain: You sent one yourself with curl.exe in lesson 4.3. A check in the page is a help for honest people. The check that counts is at the place where the value enters the program that acts on it.
```

**Find the fault.** Someone proposes to repair bad quantities instead: `Math.abs(value)` turns -8 into 8.

```predict
question: What's wrong with repairing the value?
choice: Nothing: 8 is a good quantity
choice: The program now acts on something that the customer never said
answer: The program now acts on something that the customer never said
explain: Did they mean 8, or 0, or was it a mistake in another program? You can't know. A refusal gets noticed and put right by someone who does know. A guess goes through in silence.
```

## The brief

> **Make `invoice.ts` correct, and keep it correct.**
>
> 1. It type-checks with `--strict`: run `npx tsc --noEmit --strict --ignoreConfig --allowImportingTsExtensions playground/ts/invoice-check.ts`.
> 2. `describe` gives `2 x Coffee at 3.5` for the first line.
> 3. `invoiceTotal` gives `13.75` for the two lines.
> 4. **`parseQuantity` accepts only whole numbers of 1 or more**, and gives `null` for everything else: 0, negatives, fractions, text that isn't a number, and blank text. This is a **security** requirement as much as a correctness one: a negative quantity makes a negative total, and in a shop's software a negative total is a refund that nobody approved. Inputs that matter for money are checked where they come in, and rejected, not "fixed".
> 5. **No `any`.** `any` switches the checker off; that's a way to hide bugs, not to fix them.
> 6. Don't change `invoice-check.ts`: it stands for the rest of the program.
> 7. Commit and push.

Two things you'll need that you haven't seen:

- **Naming an object type.** `type Line = { name: string; price: number; quantity: number };` gives the shape a name, and then `line: Line` and `lines: Line[]` (an array of them) can use it.
- **`Number.isInteger(x)`** is true when `x` is a whole number.

## Two tools for the job {#tools}

A type with a name does more than save typing. It's one place that says what a line **is**, and every function is compared with it. This is the comparison that the checker makes when a function reads a part of an object:

```trace javascript Does a line have this part?
const Line = { name: "string", price: "number", quantity: "number" };

function read(part) {
  if (Line[part] === undefined) {
    return "ERROR: no " + part + " on a Line";
  }
  return part + " is a " + Line[part];
}

console.log(read("price"));
console.log(read("total"));
> Which other parts does invoice.ts read? Add a line for each one.
```

And `Number.isInteger(x)` answers a question about the value, so it belongs in an `if`:

```predict
question: What is Number.isInteger(NaN)?
choice: true
choice: false
choice: An error
answer: false
explain: NaN is the result of reading text that isn't a number, and it isn't a whole number either. So one question refuses 2.5 and abc alike. It still accepts 0 and -3, which are whole numbers.
verify: node -e "console.log(Number.isInteger(NaN))"
```

## Your turn: make it right

```check
run "npx tsc --noEmit --strict --ignoreConfig --allowImportingTsExtensions playground/ts/invoice-check.ts" label="1. invoice.ts type-checks with --strict" -- Give every parameter and result a type; a named type for a line helps.
run "node playground/ts/invoice-check.ts" stdout="2 x Coffee at 3.5" label="2. a line is described as 2 x Coffee at 3.5"
run "node playground/ts/invoice-check.ts" stdout="13.75" label="3. the invoice totals 13.75" -- 2 coffees at 3.50 and 3 bagels at 2.25.
run "node playground/ts/invoice-check.ts" stdout="[2,null,null,null,null,null]" label="4. only whole quantities of 1 or more are accepted" -- Reject 0, negatives, fractions, junk and blank text with null.
lacks playground/ts/invoice.ts "any" label="5. no any to silence the checker" -- Write the real types instead of any.
git-clean -- Commit it: git add playground, then git commit.
git-pushed -- Push it: git push
```

Notice which bugs the types found and which they didn't. That difference is this sprint's lesson, and the next sprint's tests are the answer to the ones types miss.

```hints
nudge: Start with types for everything, and run the type check: it will point straight at one bug. Then run the check program for the ones it can't see.
concept: With a `Line` type, `line.qty` is an error, because a line has no `qty`. The total's bug is a correct type and a wrong answer: read what's added to `total`. For the quantities, `Number` reads "-3" and "2.5" as numbers, so the rule needs checks of its own after converting, and blank text needs checking before.
shape: Annotate `parseQuantity` as `(text: string): number | null`, the others with `Line` and `Line[]`; fix `qty`; make the total add each line's total; reject blank text, then anything that isn't a whole number of at least 1.
```
