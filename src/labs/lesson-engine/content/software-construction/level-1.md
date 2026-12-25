---
series: software-construction
level: 1
title: Decomposing Problems
lang: javascript
---

# Decomposing Problems

The hardest part of building software is not writing code. It is deciding what code to write before you write it. Decomposition is the discipline of breaking a problem into pieces that are each small enough to solve independently, and that compose back into the whole solution cleanly.

Without decomposition, developers write in one direction — forward — accumulating code until the task is done. With decomposition, developers map the problem first, identify the natural fault lines, and build each piece with a clear contract. The difference shows up immediately when something needs to change.

By the end of this lesson you will understand what decomposition is and why it produces better software than accretion, be able to find the natural fault lines in a problem before writing code, and know when a decomposition is well-formed versus when it has gone wrong.

## What decomposition is

Decomposition is the act of breaking a large problem into smaller sub-problems, each of which can be solved independently and whose solutions compose to solve the original problem.

```text
Problem: Build a user registration system

Surface decomposition (by feature):
  → Registration

Better decomposition (by responsibility):
  → Validate input         (knows what makes an email valid, what makes a password strong)
  → Check uniqueness       (knows how to ask the database if the email exists)
  → Hash the password      (knows how to safely store a secret)
  → Persist the user       (knows how to write to the database)
  → Send welcome email     (knows how to communicate with the email service)
  → Return the result      (knows what a successful registration response looks like)

Each sub-problem has one clear owner, one clear contract, and one clear reason to change.
```

The test of a decomposition: can you explain what each piece does in one sentence without using the word "and"? If a piece requires "and", it contains at least two responsibilities and should be split further.

```check
How do you know a problem has been decomposed far enough?
- [x] Each piece can be described in one sentence without "and", and can be written and tested on its own :: When a piece still does two things, split it again.
- [ ] When every function is under five lines :: Length is a symptom; one job per piece is the goal.
- [ ] When there are at least ten functions :: The count follows from the problem, not a target.
```

```check
You decompose a search into normalise → match → rank → take the top N. Which is the main benefit?
- [ ] It runs faster :: Splitting rarely changes speed.
- [x] Each step can be tested alone, and one can change (a new ranking rule) without touching the others :: The coordinating function shows the whole flow in four lines.
- [ ] Nobody needs to read the code :: Small named steps make code easier to read, not unnecessary to read.
```

## Top-down vs bottom-up

There are two approaches to decomposition. Both are valid. They are tools, not rules.

```text
TOP-DOWN: start from the whole and divide.

  registerUser()
    ├── validateInput(email, password)
    │     ├── isValidEmail(email)
    │     └── isStrongPassword(password)
    ├── checkEmailUnused(email)
    ├── hashPassword(password)
    ├── saveUser(email, hashedPassword)
    └── sendWelcomeEmail(email)

  You decide the structure before writing any code.
  Risk: you may discover the structure is wrong once implementation begins.
  Strength: forces clear thinking before commitment.

BOTTOM-UP: start from the pieces and compose.

  Write isValidEmail() first — small, testable, obvious.
  Write isStrongPassword() — same.
  Write hashPassword() — depends on nothing.
  Compose: validateInput() calls the two validators.
  Compose: registerUser() calls everything.

  You discover the structure through the process of building.
  Risk: you may build pieces that do not compose cleanly.
  Strength: each piece is validated before the whole exists.
```

```javascript
// Bottom-up example: building from atomic pieces

function isValidEmail(email) {
  return typeof email === 'string' && email.includes('@') && email.includes('.')
}

function isStrongPassword(password) {
  return typeof password === 'string' && password.length >= 8
}

function validateInput(email, password) {
  // Composes two already-verified pieces
  return {
    emailValid: isValidEmail(email),
    passwordValid: isStrongPassword(password),
  }
}

console.log(validateInput('alice@example.com', 'hunter2222'))
// { emailValid: true, passwordValid: true } — both atomic pieces passed

console.log(validateInput('not-an-email', 'short'))
// { emailValid: false, passwordValid: false } — each piece caught its own problem,
// independently, because each was built and verified in isolation first
```

```output
{ emailValid: true, passwordValid: true }
{ emailValid: false, passwordValid: false }
```

Each check can also fail on its own: `validateInput('alice@example.com', 'hunter2')` gives `{ emailValid: true, passwordValid: false }`, because `'hunter2'` has 7 characters and the rule needs 8.

**CS lens:** Decomposition is the computational equivalent of **divide and conquer** — the algorithmic strategy where a problem is split into sub-problems of the same form, each solved independently, and the solutions combined. Merge sort is the canonical example: split the array in two, sort each half (recursively), merge the results. Software decomposition applies the same principle to structure rather than algorithms: divide the responsibility, solve each piece, compose the results. The guarantee both strategies rely on is the same — that the sub-problems are independent enough that solving one does not invalidate the solution to another.

**SE lens:** Decomposition decisions are among the most expensive decisions in a codebase because they determine the shape of everything that follows. A decomposition that puts validation inside the persistence layer means you cannot validate without accessing the database. A decomposition that puts formatting inside the business logic means you cannot change the output format without touching domain rules. These decisions are cheap to make well at the start and expensive to undo after thousands of lines depend on them.

**Common mistakes:**
- Decomposing by technology instead of responsibility — "all the database code in one place, all the validation in another." This creates coupling between unrelated features that happen to share infrastructure.
- Stopping too early — a function called `processUserData()` that does six things has been named but not decomposed. Naming is not decomposition.
- Stopping too late — a function `getFirstCharacterOfFirstWordOfEmailLocalPart()` is atomic but useless. Decompose to the level where each piece is independently meaningful, not to the level of individual operations.
- Decomposing in isolation — the sub-problems must compose. A decomposition that produces pieces with no clean way to combine is wrong, however clean each piece looks individually.

**Debug tip:** When a bug touches four files to fix one behaviour, the decomposition is wrong. The files that change together should live together — or at minimum, the responsibility should be owned by one place, not distributed across many. "Shotgun surgery" (many small changes across many files for one logical change) is the diagnostic symptom of responsibility that was not decomposed correctly.

## Challenge: decompose_search

Build the search feature as the decomposition it describes: four small functions and one that coordinates them.

- `normaliseQuery(raw)`: trim, lower-case, and collapse runs of spaces into one.
- `findMatches(query, items)`: the items (strings) that contain **every** word of the query, compared in lower case.
- `rankResults(query, matches)`: sorted so that items **starting with** the query's first word come first; ties keep their original order.
- `topN(results, n)`: the first `n`.
- `search(raw, items)`: normalise, match, rank, then the top **5**.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`raw.trim().toLowerCase().replace(/\s+/g, ' ')`.
---
`query.split(' ').every(word => item.toLowerCase().includes(word))`.
---
`Array.prototype.sort` is stable: sort by `(starts(b) ? 1 : 0) - (starts(a) ? 1 : 0)` and equal items keep their order.
```

```challenge javascript
function normaliseQuery(raw) {}
function findMatches(query, items) {}
function rankResults(query, matches) {}
function topN(results, n) {}
function search(raw, items) {}
```

```test
assert normaliseQuery('  Red   Shoes ') === 'red shoes'
assert JSON.stringify(findMatches('red shoe', ['Red Shoes', 'Blue shoes', 'shoe, red', 'Red hat'])) === '["Red Shoes","shoe, red"]'
assert JSON.stringify(rankResults('shoe', ['red shoe', 'Shoe rack', 'blue shoe', 'shoelace'])) === '["Shoe rack","shoelace","red shoe","blue shoe"]'
assert JSON.stringify(topN([1, 2, 3], 2)) === '[1,2]' && JSON.stringify(topN([1], 5)) === '[1]'
const items = ['lamp', 'desk lamp', 'Lamp shade', 'floor lamp', 'lamp oil', 'lampshade', 'reading lamp', 'chair']
assert JSON.stringify(search('  LAMP ', items)) === '["lamp","Lamp shade","lamp oil","lampshade","desk lamp"]'
```

```solution
function normaliseQuery(raw) {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ')
}
function findMatches(query, items) {
  const words = query.split(' ')
  return items.filter(item => words.every(word => item.toLowerCase().includes(word)))
}
function rankResults(query, matches) {
  const first = query.split(' ')[0]
  const starts = item => item.toLowerCase().startsWith(first) ? 1 : 0
  return [...matches].sort((a, b) => starts(b) - starts(a))
}
function topN(results, n) {
  return results.slice(0, n)
}
function search(raw, items) {
  const query = normaliseQuery(raw)
  return topN(rankResults(query, findMatches(query, items)), 5)
}
```

## Challenge: decompose_word_report

Decompose "the most common words in a text" yourself. The tests only call `topWords(text, n)`, but write it as small steps (for example: split into words, count them, sort the counts).

- Words are runs of letters and apostrophes, compared in lower case (`Don't` and `don't` are the same word).
- Return the `n` most common as `[word, count]` pairs, most common first; equal counts in alphabetical order.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Words: `text.toLowerCase().match(/[a-z']+/g) ?? []`.
---
Count with a `Map`: `counts.set(word, (counts.get(word) ?? 0) + 1)`.
---
Sort `[...counts]` by count descending, then `a[0].localeCompare(b[0])`; slice to `n`.
```

```challenge javascript
function topWords(text, n) {
  return []
}
```

```test
assert JSON.stringify(topWords('the cat and the hat', 1)) === '[["the",2]]'
assert JSON.stringify(topWords('b a c a b a', 3)) === '[["a",3],["b",2],["c",1]]'
assert JSON.stringify(topWords("Don't stop. don't STOP now!", 2)) === '[["don\'t",2],["stop",2]]'
assert JSON.stringify(topWords('zeta alpha mid', 2)) === '[["alpha",1],["mid",1]]' && JSON.stringify(topWords('', 3)) === '[]'
assert JSON.stringify(topWords('One, two; two... THREE three three', 5)) === '[["three",3],["two",2],["one",1]]'
```

```solution
function words(text) {
  return text.toLowerCase().match(/[a-z']+/g) ?? []
}
function countWords(list) {
  const counts = new Map()
  for (const word of list) counts.set(word, (counts.get(word) ?? 0) + 1)
  return counts
}
function topWords(text, n) {
  return [...countWords(words(text))]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n)
}
```
