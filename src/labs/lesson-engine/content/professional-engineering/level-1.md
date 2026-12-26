---
series: professional-engineering
level: 1
title: Technical Debt
lang: javascript
---

# Technical Debt

Every program older than a year has a corner that people avoid. Someone opens the file, sighs, and says "we should rewrite this". The manager asks why, and hears "because it's ugly". Nothing happens.

Both of them would like a better conversation. This lesson gives you one: what does the mess cost, where does it cost most, and how do you clean it up without breaking what works?

## A loan with interest

Ward Cunningham compared it to money in 1992. You ship something you know isn't right yet, and get it to users earlier. That's the **loan**. From then on every change in that place takes a little longer. That's the **interest**.

The comparison is useful because it can be worked out. Which of these two would you fix first?

```javascript
const debts = [
  { name: 'invoice code nobody understands', hoursToFix: 40, changesPerMonth: 0.2, extraHours: 6 },
  { name: 'form code, copied four times', hoursToFix: 16, changesPerMonth: 8, extraHours: 1.5 },
]
for (const { name, hoursToFix, changesPerMonth, extraHours } of debts) {
  const interest = changesPerMonth * extraHours
  console.log(name)
  console.log(`  interest ${interest.toFixed(1)} h a month, paid back after ${(hoursToFix / interest).toFixed(1)} months`)
}
```

```output
invoice code nobody understands
  interest 1.2 h a month, paid back after 33.3 months
form code, copied four times
  interest 12.0 h a month, paid back after 1.3 months
```

The invoice code is much worse. But it's touched twice or three times a year, so cleaning it takes almost three years to pay for itself. The copied form code looks harmless and costs a day and a half **every month**.

So the first rule is: **debt costs only where you work.** Ugly code that nobody changes is a loan without interest. Leave it alone.

The numbers are estimates, and they may be wrong by half. It hardly matters. Eight changes a month against 0.2 is a clear answer even then.

```check
A module is a mess. It runs reliably, hasn't changed for two years, and will be switched off next summer. What do you do?
- [ ] Clean it up, since it's a mess :: You'd pay the whole price and get nothing back.
- [x] Nothing :: No changes means no interest. The loan disappears by itself next summer.
- [ ] Write tests for it first :: Tests help people who change it. Nobody does.
```

## Where is the interest highest?

You don't have to guess. Git has written down every change. A file that is **large and changed often** is a **hotspot**: hard to work in, and people work in it all the time.

```javascript
const log = `
a1 checkout.js
a2 checkout.js
a2 cart.js
a3 checkout.js
a4 taxes.js
a5 checkout.js
a5 cart.js
`
const lines = { 'checkout.js': 1400, 'cart.js': 120, 'taxes.js': 2600 }

const changes = {}
for (const line of log.trim().split('\n')) {
  const [, file] = line.split(' ')
  changes[file] = (changes[file] ?? 0) + 1
}
const spots = Object.keys(lines).map((file) => ({ file, score: changes[file] * lines[file] }))
for (const { file, score } of spots.sort((a, b) => b.score - a.score)) {
  console.log(file.padEnd(12), `${changes[file]} changes x ${lines[file]} lines = ${score}`)
}
```

```output
checkout.js  4 changes x 1400 lines = 5600
taxes.js     1 changes x 2600 lines = 2600
cart.js      2 changes x 120 lines = 240
```

`taxes.js` is the largest file, and still only second. In most projects a few files get most of the changes. If you clean up there, everyone feels it within a week.

Adam Tornhill's books describe this way of reading a project. The real command is `git log --numstat`, and you will read its output in a challenge.

## Not every debt is a sin

Martin Fowler sorts debt by two questions: did you **know** what you were doing, and was it **reasonable**?

| | reasonable | careless |
|---|---|---|
| **on purpose** | "We ship before the trade fair, and clean up in May." | "We don't have time for tests." |
| **by accident** | "Now we know how it should have been." | "What are layers?" |

Top left is a tool. It needs a date, and a note that others can find. Bottom left happens to the best teams, since you learn what a program should look like by building it. The right-hand side isn't cured by cleaning up, because next month there's new dirt. There you have to change how people work: reviews, pairing, a check that runs by itself.

## Cleaning without breaking

Before you change old code, you need to know what it **does**. That isn't always what it should do. So write down its answers first, mistakes included. This is called a **characterization test**:

```javascript
function price(kind, qty) {
  let p = 0
  if (kind == 'book') { p = qty * 10; if (qty > 10) p = p * 0.9 }
  else if (kind == 'pen') { p = qty * 2; if (qty > 100) p = p - 5 }
  return Math.round(p)
}
const cleaner = (kind, qty) => {
  const { each, from, factor = 1, off = 0 } = { book: { each: 10, from: 10, factor: 0.9 }, pen: { each: 2, from: 100, off: 5 } }[kind]
  const full = qty * each
  return Math.round(qty >= from ? full * factor - off : full)
}

let different = 0
for (const kind of ['book', 'pen']) {
  for (let qty = 0; qty <= 200; qty++) {
    if (price(kind, qty) !== cleaner(kind, qty)) {
      different++
      console.log(kind, qty, 'was', price(kind, qty), 'is now', cleaner(kind, qty))
    }
  }
}
console.log(different, 'of 402 differ')
```

```output
book 10 was 100 is now 90
pen 100 was 200 is now 195
2 of 402 differ
```

The new version is easier to read, and wrong in exactly two of 402 cases: `>` became `>=`. You wouldn't have seen that in a review. Comparing old and new over many inputs finds it in a second.

Then go in small steps. After each step everything works, and you could stop for good. A cleanup that needs three months before anything runs again is a rewrite, and most of those are abandoned halfway: the old program keeps getting new features while you copy it.

```check
You find a bug in the old code while you're cleaning it up. What now?
- [ ] Fix it along the way, it's only one line :: Then the change contains two things, and when something breaks, nobody knows which one it was.
- [x] Keep the wrong behaviour for now, and fix it in a change of its own :: Cleaning means "the same answers". Somebody may even rely on the bug, and that deserves a look by itself.
- [ ] Leave it and tell nobody :: At least write it down. You know it now, and next month you won't.
```

## How to talk about it

"The code is ugly" is a feeling. Try this instead: "Every change to the forms takes half a day longer than it should, eight times a month. Two days of work would end that. I'd do it before the new sign-up form, because that touches the same code."

That has a cost, a price, and a good moment. The best moment is nearly always just **before** the next change in the same place.

**Common mistakes:**

- **A list of 200 debts that nobody reads.** Keep the ten that cost most, and throw away the rest. What hurts will come back.
- **Asking for permission to write clean code.** Small cleanups belong to the work, like washing up belongs to cooking.
- **"Let's rewrite it"**, before anyone knows what the old one does.

**Debug tip:** if you don't know whether old code is still used, don't guess. Log one line when it runs, and look again in a month.

## Challenge: debt_prioritiser

Write `createDebtPrioritiser({ horizonMonths })`. It returns an object with two functions:

- `add({ name, hoursToFix, changesPerMonth, extraHoursPerChange, monthsLeft })`: `monthsLeft` tells how long the code will still be used, and may be missing. A second debt with the same name replaces the first.
- `prioritise()`: a list of `{ name, saving, paybackMonths, verdict }`, largest `saving` first, and by name if they are equal.
  - `saving`: the interest over the time that counts, minus `hoursToFix`. The time that counts is `horizonMonths`, or `monthsLeft` if that's shorter. Rounded to one decimal.
  - `paybackMonths`: when it has paid for itself, rounded to one decimal, or `null` if there is no interest
  - `verdict`: `'fix'` if the saving is above 0, otherwise `'leave'`

**▶ Run Tests** compares debts.

```hint
Interest per month is `changesPerMonth * extraHoursPerChange`. The time that counts is `Math.min(horizonMonths, monthsLeft ?? Infinity)`.
---
A `Map` by name takes care of replacing. Round with `Math.round(x * 10) / 10`.
---
Decide the verdict from the exact saving, and sort by it too. Round only what you return.
```

```challenge
function createDebtPrioritiser({ horizonMonths }) {
  const items = []
  return {
    add(item) { items.push(item) },
    prioritise() {
      return items.map(({ name }) => ({ name, saving: 0, paybackMonths: null, verdict: 'fix' }))
    },
  }
}
```

```test
const plan = createDebtPrioritiser({ horizonMonths: 12 }), row = (name) => plan.prioritise().find((d) => d.name === name)
plan.add({ name: 'invoices', hoursToFix: 40, changesPerMonth: 0.2, extraHoursPerChange: 6 }); plan.add({ name: 'forms', hoursToFix: 16, changesPerMonth: 8, extraHoursPerChange: 1.5 })
assert JSON.stringify(plan.prioritise()) === '[{"name":"forms","saving":128,"paybackMonths":1.3,"verdict":"fix"},{"name":"invoices","saving":-25.6,"paybackMonths":33.3,"verdict":"leave"}]'
plan.add({ name: 'old shop', hoursToFix: 10, changesPerMonth: 5, extraHoursPerChange: 1, monthsLeft: 2 }); plan.add({ name: 'long life', hoursToFix: 10, changesPerMonth: 5, extraHoursPerChange: 1, monthsLeft: 99 })
assert row('old shop').saving === 0 && row('old shop').verdict === 'leave' && row('old shop').paybackMonths === 2 && row('long life').saving === 50
plan.add({ name: 'asleep', hoursToFix: 5, changesPerMonth: 0, extraHoursPerChange: 9 })
assert row('asleep').paybackMonths === null && row('asleep').saving === -5 && row('asleep').verdict === 'leave'
plan.add({ name: 'invoices', hoursToFix: 1, changesPerMonth: 8, extraHoursPerChange: 2 }); plan.add({ name: 'also long', hoursToFix: 10, changesPerMonth: 5, extraHoursPerChange: 1 })
assert plan.prioritise().map((d) => d.name).join() === 'invoices,forms,also long,long life,old shop,asleep'
const close = createDebtPrioritiser({ horizonMonths: 1 }); close.add({ name: 'b', hoursToFix: 1, changesPerMonth: 1, extraHoursPerChange: 1.01 }); close.add({ name: 'c', hoursToFix: 1, changesPerMonth: 1, extraHoursPerChange: 1.02 })
assert close.prioritise().map((d) => `${d.name}${d.saving}${d.verdict}`).join() === 'c0fix,b0fix' && createDebtPrioritiser({ horizonMonths: 6 }).prioritise().length === 0
```

```solution
function createDebtPrioritiser({ horizonMonths }) {
  const debts = new Map()
  const round = (number) => Math.round(number * 10) / 10

  return {
    add(debt) { debts.set(debt.name, debt) },
    prioritise() {
      return [...debts.values()]
        .map(({ name, hoursToFix, changesPerMonth, extraHoursPerChange, monthsLeft = Infinity }) => {
          const interest = changesPerMonth * extraHoursPerChange
          return { name, interest, hoursToFix, saving: interest * Math.min(horizonMonths, monthsLeft) - hoursToFix }
        })
        .sort((a, b) => b.saving - a.saving || a.name.localeCompare(b.name))
        .map(({ name, interest, hoursToFix, saving }) => ({
          name,
          saving: round(saving),
          paybackMonths: interest > 0 ? round(hoursToFix / interest) : null,
          verdict: saving > 0 ? 'fix' : 'leave',
        }))
    },
  }
}
```

## Challenge: find_hotspots

This is what `git log --numstat --format="--%h|%an"` prints. For each commit there is a line with its short name and the author, and then, for each file, the lines added, the lines removed and the path, with tabs between them:

```text
--a1b2|Ada
12	3	src/cart.js
-	-	logo.png

--c3d4|Bo
5	5	src/cart.js
```

Write `findHotspots(log, sizes, { top, minCommits = 2 })`. `sizes` is an object from path to number of lines, for the files that exist today.

Return a list of `{ file, commits, authors, score }`, highest score first, and by path if they are equal:

- `commits`: how many commits touched the file, and `authors`: how many different people
- `score`: `commits` × the file's lines today
- Files that no longer exist are left out, and so are binary files, whose lines show `-`, and files with fewer than `minCommits` commits.
- At most `top` entries

An author's name may contain a `|`. Paths may contain spaces.

**▶ Run Tests** reads a small project's history.

```hint
Go through the lines one by one, and remember the author of the current commit. A line that starts with `--` begins a new commit. An empty line is skipped.
---
`-	-	logo.png` starts with a single `-` and a tab, so test for `--` and not for `-`. For the author: `line.slice(line.indexOf('|') + 1)`.
---
Collect into a `Map` from file to `{ commits, authors: new Set() }`. Use `Object.hasOwn(sizes, file)` to see whether the file still exists.
```

```challenge
function findHotspots(log, sizes, { top, minCommits = 2 }) {
  return Object.entries(sizes)
    .map(([file, lines]) => ({ file, commits: 1, authors: 1, score: lines }))
    .slice(0, top)
}
```

```test
const T = '\t', commit = (id, who, ...files) => [`--${id}|${who}`, ...files.map((f) => (/png$/.test(f) ? `-${T}-${T}${f}` : `3${T}1${T}${f}`)), ''].join('\n')
const log = [commit('a1', 'Ada', 'logo.png', 'src/cart.js', 'src/tax rules.js'), commit('a2', 'Bo', 'src/cart.js'), commit('a3', 'Ada', 'src/cart.js', 'old.js', 'src/tax rules.js', 'logo.png'), commit('a4', 'Bo | Cy', 'old.js', 'src/b.js', 'src/a.js'), commit('a5', 'Bo | Di', 'src/a.js', 'src/b.js', 'once.js')].join('\n')
const sizes = { 'src/cart.js': 100, 'src/tax rules.js': 900, 'src/a.js': 50, 'src/b.js': 50, 'once.js': 5000, 'logo.png': 70, 'never.js': 10 }
const all = findHotspots(log, sizes, { top: 10 })
assert JSON.stringify(all.slice(0, 2)) === '[{"file":"src/tax rules.js","commits":2,"authors":1,"score":1800},{"file":"src/cart.js","commits":3,"authors":2,"score":300}]'
assert all.map((h) => h.file).join() === 'src/tax rules.js,src/cart.js,src/a.js,src/b.js' && all[2].authors === 2
assert findHotspots(log, sizes, { top: 1 }).length === 1 && findHotspots(log, sizes, { top: 10, minCommits: 1 })[0].file === 'once.js' && findHotspots(log, sizes, { top: 10, minCommits: 3 }).length === 1
assert findHotspots('', sizes, { top: 5 }).length === 0 && findHotspots(commit('x', 'Ada', 'constructor'), {}, { top: 5, minCommits: 1 }).length === 0
```

```solution
function findHotspots(log, sizes, { top, minCommits = 2 }) {
  const history = new Map()
  let author = ''

  for (const line of log.split('\n')) {
    if (line === '') continue
    if (line.startsWith('--')) {
      author = line.slice(line.indexOf('|') + 1)
      continue
    }
    const [added, , file] = line.split('\t')
    if (added === '-' || !Object.hasOwn(sizes, file)) continue
    if (!history.has(file)) history.set(file, { commits: 0, authors: new Set() })
    const entry = history.get(file)
    entry.commits += 1
    entry.authors.add(author)
  }

  return [...history]
    .filter(([, { commits }]) => commits >= minCommits)
    .map(([file, { commits, authors }]) => ({ file, commits, authors: authors.size, score: commits * sizes[file] }))
    .sort((a, b) => b.score - a.score || a.file.localeCompare(b.file))
    .slice(0, top)
}
```

## Challenge: pay_it_down

`oldPrice(kind, qty, member)` in the starting code grew over five years. Nobody dares to touch it, and now two more kinds are coming.

Write `createPricer(kinds)`, which returns a function `(kind, qty, member) => cents`. All knowledge about a kind is in `kinds`:

```text
{ book: { each: 1000, bulkFrom: 11, bulkPercent: 10, memberPercent: 5 }, … }
```

Then write `OLD_KINDS`, so that `createPricer(OLD_KINDS)` gives **exactly** the same answers as `oldPrice`, for all quantities from 0 and for members and others.

- `each`: the price of one, in cents
- From `bulkFrom` pieces on, `bulkPercent` is taken off, and after that `memberPercent` for members. Each of the two steps rounds to whole cents with `Math.round`. All of these are optional.
- `minimum`: if the result is above 0 and below it, it's raised to `minimum`. Optional.
- An unknown kind throws `new Error('Unknown kind: <kind>')`. (The old code returned 0 for it. That was decided to be a bug, in a change of its own.)

**▶ Run Tests** compares thousands of prices, and adds a new kind.

```hint
Read `oldPrice` for one kind at a time, and note its four numbers. Watch out for `>` and `>=`: `qty > 10` means that the discount starts at 11.
---
The old code writes discounts in different ways. `p - p * 0.1`, `p * 0.9` and `p / 100 * 90` all mean 10 percent.
---
`const percentOff = (cents, percent = 0) => Math.round((cents * (100 - percent)) / 100)`. Compare the two functions yourself in a loop and print the first difference.
```

```challenge
function oldPrice(kind, qty, member) {
  let p = 0
  if (kind == 'book') {
    p = qty * 1000
    if (qty > 10) { p = Math.round(p - p * 0.1) }
    if (member) p = Math.round(p * 95 / 100)
  } else {
    if (kind == 'pen') {
      p = 199 * qty
      if (!(qty < 100)) p = Math.round(p * 80 / 100)
      if (p > 0 && p < 500) p = 500
    } else if (kind == 'poster') {
      p = qty * 1250
      // members only since 2023
      if (member == true) { p = Math.round(p * 85 / 100) }
    }
  }
  return p
}

const OLD_KINDS = {
  book: { each: 1000 },
}

function createPricer(kinds) {
  return (kind, qty, member) => kinds[kind].each * qty
}
```

```test
const newPrice = createPricer(OLD_KINDS), differs = (kind) => { for (let qty = 0; qty <= 400; qty++) for (const member of [false, true]) if (newPrice(kind, qty, member) !== oldPrice(kind, qty, member)) return `${kind} ${qty} ${member}`; return 'same' }
assert differs('book') === 'same'
assert differs('pen') === 'same'
assert differs('poster') === 'same'
const more = createPricer({ sticker: { each: 33, bulkFrom: 3, bulkPercent: 50, memberPercent: 50, minimum: 40 }, card: { each: 250 } })
assert more('sticker', 1, false) === 40 && more('sticker', 2, false) === 66 && more('sticker', 3, false) === 50 && more('sticker', 3, true) === 40 && more('sticker', 7, true) === 58 && more('sticker', 0, true) === 0 && more('card', 1000, true) === 250000
const message = (kind) => { try { return more(kind, 1, false) } catch (error) { return error.message } }
assert message('book') === 'Unknown kind: book' && message('constructor') === 'Unknown kind: constructor'
```

```solution
function oldPrice(kind, qty, member) {
  let p = 0
  if (kind == 'book') {
    p = qty * 1000
    if (qty > 10) { p = Math.round(p - p * 0.1) }
    if (member) p = Math.round(p * 95 / 100)
  } else {
    if (kind == 'pen') {
      p = 199 * qty
      if (!(qty < 100)) p = Math.round(p * 80 / 100)
      if (p > 0 && p < 500) p = 500
    } else if (kind == 'poster') {
      p = qty * 1250
      // members only since 2023
      if (member == true) { p = Math.round(p * 85 / 100) }
    }
  }
  return p
}

const OLD_KINDS = {
  book: { each: 1000, bulkFrom: 11, bulkPercent: 10, memberPercent: 5 },
  pen: { each: 199, bulkFrom: 100, bulkPercent: 20, minimum: 500 },
  poster: { each: 1250, memberPercent: 15 },
}

function createPricer(kinds) {
  const percentOff = (cents, percent) => Math.round((cents * (100 - percent)) / 100)

  return (kind, qty, member) => {
    if (!Object.hasOwn(kinds, kind)) throw new Error(`Unknown kind: ${kind}`)
    const { each, bulkFrom = Infinity, bulkPercent = 0, memberPercent = 0, minimum = 0 } = kinds[kind]

    let cents = each * qty
    if (qty >= bulkFrom) cents = percentOff(cents, bulkPercent)
    if (member) cents = percentOff(cents, memberPercent)
    return cents > 0 ? Math.max(cents, minimum) : cents
  }
}
```
