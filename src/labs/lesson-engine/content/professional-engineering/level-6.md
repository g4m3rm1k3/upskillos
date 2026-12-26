---
series: professional-engineering
level: 6
title: Changing a Running System
lang: javascript
---

# Changing a Running System

Your tests are green. The review is done. You deploy, and for 20 minutes nobody can log in.

Tests show that a program does what you thought of. Real users bring old data, strange browsers and three clicks at once. So people who deploy ten times a day don't rely on being right. They make sure that **being wrong is cheap**: few people notice it, and one move takes it back.

## Deployed isn't switched on

The most useful idea is to separate two things. **Deploying** puts new code on the servers. **Releasing** lets users have it. In between stands a switch, a **feature flag**:

```javascript
const flags = { newCheckout: { on: false, testers: ['ada'] } }
const isOn = (name, user) => flags[name].on || flags[name].testers.includes(user)
const checkout = (user) => (isOn('newCheckout', user) ? 'new checkout' : 'old checkout')

console.log('ada:', checkout('ada'), '| bo:', checkout('bo'))
flags.newCheckout.on = true
console.log('ada:', checkout('ada'), '| bo:', checkout('bo'))
flags.newCheckout.on = false
console.log('after trouble, bo:', checkout('bo'))
```

```output
ada: new checkout | bo: old checkout
ada: new checkout | bo: new checkout
after trouble, bo: old checkout
```

The way back takes a second and no deployment. And you can merge half-finished work every day, as long as the flag is off. That avoids the branch that lives for six weeks, and then a week of putting it back together.

Each flag doubles the number of ways in which your program can run. So it needs an end: when everybody has the new version, delete the flag **and** the old code.

## A few first

Instead of 0 or 100 percent, start with one. Only: which one? If you roll the dice for each request, the same person sees the new page, then the old one, then the new one again. You need a choice that looks random, and is the same each time:

```javascript
const { createHash } = require('node:crypto')
const bucketOf = (flag, user) => parseInt(createHash('sha256').update(`${flag}:${user}`).digest('hex').slice(0, 8), 16) % 100

const users = Array.from({ length: 1000 }, (_, i) => `user${i}`)
for (const percent of [1, 10, 50]) {
  console.log(`${percent} %:`, users.filter((user) => bucketOf('newCheckout', user) < percent).length, 'of 1000 users')
}
const early = users.filter((user) => bucketOf('newCheckout', user) < 10)
console.log('still in at 50 %:', early.every((user) => bucketOf('newCheckout', user) < 50))
console.log('also early for another flag:', early.filter((user) => bucketOf('newSearch', user) < 10).length, 'of', early.length)
```

```output
1 %: 11 of 1000 users
10 %: 95 of 1000 users
50 %: 516 of 1000 users
still in at 50 %: true
also early for another flag: 10 of 95
```

A **hash** turns a text into a number that looks random, and always into the same one. Whoever is in at 10 % is in at 50 % too. And because the name of the flag is part of the text, it isn't always the same unlucky people who get everything first.

Then you go up in steps, 1 %, 10 %, 50 %, 100 %, and look at your numbers after each: errors, speed, orders. That's called a **canary release**, after the birds that miners took along to warn them of gas.

```check
You release to 1 % of the users. After five minutes there are no errors. 40 people have used it. Do you go on to 100 %?
- [ ] Yes, no errors is no errors :: A mistake that hits one user in a hundred has probably not shown itself among 40.
- [x] Not yet. Wait until enough people have used it, and go to 10 % next :: How long you have to wait depends on how many people there are, and not on the clock.
- [ ] No, stay at 1 % for a month :: Then you get the disadvantages of both versions for a month.
```

## The database can't be switched

For some seconds or minutes, old and new code run **at the same time**. Both use the same database. So if you rename a column, one of the two breaks at once. Whoever deploys the column first loses, and whoever deploys the code first loses too.

The way out is **expand and contract**. No step breaks anything, and each can be taken back:

| Step | Database | Code |
|---|---|---|
| 1. Expand | add the new column, keep the old one | old |
| 2. Write both | | writes old and new, reads old |
| 3. Backfill | fill in the new column for old rows, in small portions | |
| 4. Read new | | reads the new one |
| 5. Contract | drop the old column, when nobody uses it | uses only the new one |

It's five small steps where one seemed enough. But each of them is boring, and that's exactly what you want on a Friday. The same goes for an API that others use: add the new field, wait until all have changed over, then remove the old one.

Small portions matter because a single `UPDATE` over ten million rows can keep the table locked for minutes.

```check
Which of these changes to a JSON answer can break a program that somebody else has written?
- [ ] A new field :: Normally not. Programs ignore fields they don't know, if they are written with care.
- [x] A field that used to be a number can now be `null` :: The other program calculates with it. For whoever reads your answers, "can now also be" is a break.
- [ ] The fields come in another order :: In JSON the order of an object's fields has no meaning.
```

## Let the new one run along in secret

For a calculation that must not go wrong, there's something even more careful. Let old and new run side by side. The users get the **old** answer, and you compare:

```javascript
const oldTax = (cents) => Math.floor(cents * 0.25)
const newTax = (cents) => Math.round(cents * 0.25)

const differences = []
for (const cents of [100, 101, 102, 103, 104, 199]) {
  const answer = oldTax(cents)           // this one goes to the customer
  const candidate = newTax(cents)        // this one is only looked at
  if (candidate !== answer) differences.push(`${cents}: ${answer} / ${candidate}`)
}
console.log('different for', differences.join(', '))
```

```output
different for 102: 25 / 26, 103: 25 / 26, 199: 49 / 50
```

This is called a **shadow run**. After a week with real data you know where the two differ, and whether the old or the new one is right. Sometimes it's the new one, and you've found a bug that has been there for years. Be careful with anything that has an effect: a payment in the shadow is still a payment.

**Common mistakes:**

- **Two things in one step.** If the new column and the new code go out together, you can't take back only one of them.
- **A way back that nobody has tried.** Try it while all is well.
- **Looking only at errors.** A page without errors, on which nobody can find the button any more, is broken too. Watch what users achieve.
- **Flags that stay for ever.** Give each a date on which it's removed.

**Debug tip:** put the version of the code **and** the flags that were on into every log line. "It fails only for a few people" is solved in a minute if all of these few have the same flag.

## Challenge: gradual_release

Write `createFlags(config)`. `config` is an object from flag to `{ percent, allow, deny, needs }`. `percent` is a number from 0 to 100, and the others may be missing.

`isOn(flag, user)` returns `true` or `false`, with these rules in this order:

1. A flag that isn't known, or a missing user, gives `false`. The program must never crash because of a flag.
2. If the user is in the list `deny`: `false`
3. If `needs` names another flag, and that one is off for this user: `false`. (If flags need each other in a circle, all of them are off.)
4. If the user is in the list `allow`: `true`
5. Otherwise the bucket decides: `bucketOf(flag, user) < percent`, with a `bucketOf` that has **10,000** buckets, so that 0.5 % is possible too. Users are ids, and `7` and `'7'` are the same user.

`setPercent(flag, percent)` changes a flag. If it isn't a number from 0 to 100, throw `new Error('percent must be from 0 to 100')` and change nothing. An unknown flag throws `new Error('Unknown flag: <flag>')`.

**▶ Run Tests** releases to thousands of users.

```hint
The bucket: `parseInt(hash.slice(0, 8), 16) % 10000`, compared with `percent * 100`. The hash is made from `` `${flag}:${user}` ``.
---
Turn users into texts with `String(user)` before you look for them in a list. A missing user is `undefined` or `null`, and `0` is a user.
---
For the circle, give `isOn` a third parameter, a list of the flags that are being asked for right now. If the flag is in it already, return `false`. Use `Object.hasOwn(config, flag)`.
```

```challenge
const { createHash } = require('node:crypto')

function createFlags(config) {
  return {
    isOn(flag, user) {
      return Math.random() * 100 < config[flag].percent
    },
    setPercent(flag, percent) {
      config[flag].percent = percent
    },
  }
}
```

```test
const people = Array.from({ length: 3000 }, (_, i) => `user${i}`), on = (flags, name) => people.filter((user) => flags.isOn(name, user))
const f = createFlags({ page: { percent: 10 }, tiny: { percent: 0.5 }, none: { percent: 0, allow: ['ada', 7], deny: ['bo'] }, all: { percent: 100, deny: ['bo', 'eve'], allow: ['eve'] }, extra: { percent: 100, needs: 'page', allow: ['user1', 'user2', 'user3', 'user4'] }, a: { percent: 100, needs: 'b' }, b: { percent: 100, needs: 'a' } })
const ten = on(f, 'page'), tiny = on(f, 'tiny')
assert ten.length > 230 && ten.length < 370 && tiny.length > 3 && tiny.length < 40 && on(f, 'page').join() === ten.join()
f.setPercent('page', 40); const forty = new Set(on(f, 'page')); f.setPercent('tiny', 10)
assert forty.size > 1080 && forty.size < 1320 && ten.every((user) => forty.has(user)) && on(f, 'tiny').filter((user) => ten.includes(user)).length < 90
assert on(f, 'none').length === 0 && f.isOn('none', 'ada') && f.isOn('none', '7') && f.isOn('none', 7) && !f.isOn('none', 'bo') && f.isOn('all', 0) && on(f, 'all').length === 3000 && !f.isOn('all', 'bo') && !f.isOn('all', 'eve')
assert people.every((user) => f.isOn('extra', user) === forty.has(user)) && !f.isOn('a', 'x') && !f.isOn('b', 'x') && f.isOn('nope', 'x') === false && f.isOn('constructor', 'x') === false && f.isOn('all', undefined) === false && f.isOn('all', null) === false
const fail = (...args) => { try { f.setPercent(...args); return 'no error' } catch (error) { return error.message } }, before = on(f, 'page').length
assert ['5', -1, 101, NaN, undefined].every((p) => fail('page', p) === 'percent must be from 0 to 100') && fail('nope', 5) === 'Unknown flag: nope' && on(f, 'page').length === before
```

```solution
const { createHash } = require('node:crypto')

function createFlags(config) {
  const BUCKETS = 10000
  const flags = new Map(Object.entries(config).map(([name, flag]) => [name, { ...flag }]))

  function bucketOf(flag, user) {
    const hash = createHash('sha256').update(`${flag}:${user}`).digest('hex')
    return parseInt(hash.slice(0, 8), 16) % BUCKETS
  }
  const lists = (people = [], user) => people.some((one) => String(one) === String(user))

  function isOn(name, user, asking = []) {
    if (!flags.has(name) || user === undefined || user === null || asking.includes(name)) return false
    const { percent, allow, deny, needs } = flags.get(name)

    if (lists(deny, user)) return false
    if (needs !== undefined && !isOn(needs, user, [...asking, name])) return false
    if (lists(allow, user)) return true
    return bucketOf(name, user) < (percent / 100) * BUCKETS
  }

  return {
    isOn: (name, user) => isOn(name, user),
    setPercent(name, percent) {
      if (!flags.has(name)) throw new Error(`Unknown flag: ${name}`)
      if (typeof percent !== 'number' || !(percent >= 0 && percent <= 100)) throw new Error('percent must be from 0 to 100')
      flags.get(name).percent = percent
    },
  }
}
```

## Challenge: expand_and_contract

The table `people (id INTEGER PRIMARY KEY, name TEXT NOT NULL)` holds names such as `Ada Lovelace`. You want two columns, `first` and `last`, and no moment at which anything stops working. Write three functions:

`expand(db)`: adds the columns `first` and `last`. From then on, old and new programs run at the same time, and the **database** keeps the two forms equal:

- An old program writes only `name`, in an `INSERT` or an `UPDATE`. Then `first` and `last` are set: `last` is what comes after the first space, and `first` what comes before. Without a space, `last` is `''`.
- A new program changes `first` or `last` of a row, or both. Then `name` is set to both of them with a space between, or only to `first` if `last` is `''`. (New programs also send a `name` when they insert, because the column is still required.)

`backfill(db, size)`: fills in at most `size` rows in which `first` is still `NULL`, and returns how many it filled in. It is called again and again until it returns 0.

`contract(db)`: removes the column `name`, and whatever you set up to keep the two equal. If there are still rows without `first`, it throws `new Error('Backfill is not finished')` and changes nothing.

**▶ Run Tests** lets old and new programs work during the change.

```hint
A **trigger** is a piece of SQL that the database runs by itself: `CREATE TRIGGER people_from_name AFTER UPDATE OF name ON people BEGIN UPDATE people SET first = …, last = … WHERE id = NEW.id; END`. You need one for `INSERT`, one for `UPDATE OF name`, and one for `UPDATE OF first, last`.
---
The two update triggers would call each other. Stop that with a condition that is true only when something is still different: `AFTER UPDATE OF name ON people WHEN NEW.name IS NOT OLD.name`, and for the other one compare the name that should be there with `NEW.name`.
---
First part: `CASE WHEN instr(name, ' ') = 0 THEN name ELSE substr(name, 1, instr(name, ' ') - 1) END`. Last part: `CASE WHEN instr(name, ' ') = 0 THEN '' ELSE substr(name, instr(name, ' ') + 1) END`. Drop the triggers before the column.
```

```challenge
const { DatabaseSync } = require('node:sqlite')

function expand(db) {
  db.exec('ALTER TABLE people ADD COLUMN first TEXT; ALTER TABLE people ADD COLUMN last TEXT')
}

function backfill(db, size) {
  return 0
}

function contract(db) {
  db.exec('ALTER TABLE people DROP COLUMN name')
}
```

```test
const db = new DatabaseSync(':memory:'); db.exec("CREATE TABLE people (id INTEGER PRIMARY KEY, name TEXT NOT NULL); INSERT INTO people (name) VALUES ('Ada Lovelace'), ('Bo'), ('Cy van Dyke'), ('Di Prince'), ('Ed Lee')")
const row = (id) => { const r = db.prepare('SELECT * FROM people WHERE id = ?').get(id); return [r.name, r.first, r.last].join('|') }, columns = () => db.prepare('SELECT * FROM people LIMIT 1').get(), caught = (fn) => { try { fn(); return 'no error' } catch (error) { return error.message } }
expand(db); const early = caught(() => contract(db)); db.exec("INSERT INTO people (name) VALUES ('Flo Rida Man'); UPDATE people SET name = 'Bob Ross' WHERE id = 2")
assert early === 'Backfill is not finished' && Object.keys(columns()).sort().join() === 'first,id,last,name' && row(6) === 'Flo Rida Man|Flo|Rida Man' && row(2) === 'Bob Ross|Bob|Ross' && row(1) === 'Ada Lovelace||'
const portions = [backfill(db, 3), backfill(db, 3), backfill(db, 3)]
assert portions.join() === '3,1,0' && row(1) === 'Ada Lovelace|Ada|Lovelace' && row(3) === 'Cy van Dyke|Cy|van Dyke' && row(5) === 'Ed Lee|Ed|Lee'
db.exec("UPDATE people SET last = 'King' WHERE id = 1; UPDATE people SET first = 'Dee', last = '' WHERE id = 4; INSERT INTO people (name, first, last) VALUES ('Gus Fring', 'Gus', 'Fring')")
assert row(1) === 'Ada King|Ada|King' && row(4) === 'Dee|Dee|' && row(7) === 'Gus Fring|Gus|Fring'
db.exec("UPDATE people SET name = 'Cher' WHERE id = 3; UPDATE people SET last = 'Ross' WHERE id = 3; UPDATE people SET name = 'Eddy Lee' WHERE id = 5")
assert row(3) === 'Cher Ross|Cher|Ross' && row(5) === 'Eddy Lee|Eddy|Lee' && row(2) === 'Bob Ross|Bob|Ross'
contract(db); db.exec("INSERT INTO people (first, last) VALUES ('Hal', 'Jordan'); UPDATE people SET last = 'Byron' WHERE id = 1")
assert Object.keys(columns()).sort().join() === 'first,id,last' && row(1) === '|Ada|Byron' && row(8) === '|Hal|Jordan' && db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type = 'trigger'").get().n === 0
```

```solution
const { DatabaseSync } = require('node:sqlite')

const firstOf = (name) => `CASE WHEN instr(${name}, ' ') = 0 THEN ${name} ELSE substr(${name}, 1, instr(${name}, ' ') - 1) END`
const lastOf = (name) => `CASE WHEN instr(${name}, ' ') = 0 THEN '' ELSE substr(${name}, instr(${name}, ' ') + 1) END`
const FULL = "CASE WHEN NEW.last = '' THEN NEW.first ELSE NEW.first || ' ' || NEW.last END"

function expand(db) {
  db.exec(`
    ALTER TABLE people ADD COLUMN first TEXT;
    ALTER TABLE people ADD COLUMN last TEXT;

    CREATE TRIGGER people_insert AFTER INSERT ON people WHEN NEW.first IS NULL BEGIN
      UPDATE people SET first = ${firstOf('NEW.name')}, last = ${lastOf('NEW.name')} WHERE id = NEW.id;
    END;
    CREATE TRIGGER people_old_way AFTER UPDATE OF name ON people WHEN NEW.name IS NOT OLD.name BEGIN
      UPDATE people SET first = ${firstOf('NEW.name')}, last = ${lastOf('NEW.name')} WHERE id = NEW.id;
    END;
    CREATE TRIGGER people_new_way AFTER UPDATE OF first, last ON people WHEN NEW.name IS NOT (${FULL}) BEGIN
      UPDATE people SET name = ${FULL} WHERE id = NEW.id;
    END;
  `)
}

function backfill(db, size) {
  return db.prepare(`
    UPDATE people SET first = ${firstOf('name')}, last = ${lastOf('name')}
    WHERE id IN (SELECT id FROM people WHERE first IS NULL ORDER BY id LIMIT ?)
  `).run(size).changes
}

function contract(db) {
  if (db.prepare('SELECT id FROM people WHERE first IS NULL LIMIT 1').get()) throw new Error('Backfill is not finished')
  db.exec(`
    DROP TRIGGER people_insert;
    DROP TRIGGER people_old_way;
    DROP TRIGGER people_new_way;
    ALTER TABLE people DROP COLUMN name;
  `)
}
```

## Challenge: shadow_run

Write `createShadow({ current, candidate, isSame, report, share, random })`. `current` and `candidate` are functions that may be async. It returns an async function that takes the place of `current`:

- It always gives the result, or the error, of `current`, and doesn't wait for `candidate`.
- `candidate` is called with the same arguments in a share of the calls: if `random() < share`. The arguments are **copied** for it with `structuredClone`, so it can't change anything that belongs to others.
- When both are finished, compare:
  - Both have a result, and `isSame(a, b)` is `false`: `report({ kind: 'different', args, current: a, candidate: b })`
  - Only the candidate failed: `report({ kind: 'candidate failed', args, error: <message> })`
  - Only `current` failed: `report({ kind: 'only current failed', args, error: <message> })`
  - Both failed, or both have the same result: no report
- `args` are the arguments as they were at the time of the call.
- Nothing in the shadow ever reaches the caller: not an error in `candidate`, not in `isSame` or `report`, and not one in copying.

`stats()` on the returned function gives `{ compared, different }`: `compared` counts the pairs that were judged, and `different` those with a report.

**▶ Run Tests** puts slow, broken and wrong candidates into the shadow.

```hint
Start `current` first, as a promise: `const main = (async () => current(...args))()`. Return this promise at the end. Everything else happens beside it.
---
The copies must be made **before** `current` runs, because `current` may change its arguments. Make them in a `try`: if copying fails, there's just no comparison this time.
---
`Promise.allSettled([main, shadow])` waits for both and never rejects. Do the comparison in an async function of its own with a `.catch(() => {})` at the end, and don't `await` it.
```

```challenge
function createShadow({ current, candidate, isSame, report, share, random }) {
  const run = async (...args) => {
    const a = await current(...args)
    const b = await candidate(...args)
    if (!isSame(a, b)) report({ kind: 'different', args, current: a, candidate: b })
    return a
  }
  run.stats = () => ({ compared: 0, different: 0 })
  return run
}
```

```test
const rest = (ms = 5) => new Promise((resolve) => setTimeout(resolve, ms)), setup = (current, candidate, more = {}) => { const reports = [], run = createShadow({ current, candidate, isSame: (a, b) => a === b, report: (r) => reports.push(r), share: 1, random: () => 0.5, ...more }); return { run, reports, t: (...args) => run(...args).catch((error) => `error ${error.message}`) } }
const no = (text) => () => { throw new Error(text) }
const a = setup((x) => x * 2, async (x) => (x === 3 ? 7 : x * 2)), got = [await a.t(2), await a.t(3)]; await rest()
assert got.join() === '4,6' && JSON.stringify(a.reports) === '[{"kind":"different","args":[3],"current":6,"candidate":7}]' && JSON.stringify(a.run.stats()) === '{"compared":2,"different":1}'
const b = setup((x) => (x > 5 ? no('too large')() : x), async (x) => (x === 1 || x === 9 ? no('oops')() : x)), mixed = []; for (const x of [1, 2, 8, 9]) mixed.push(await b.t(x)); await rest()
assert mixed.join() === '1,2,error too large,error too large' && JSON.stringify(b.reports) === '[{"kind":"candidate failed","args":[1],"error":"oops"},{"kind":"only current failed","args":[8],"error":"too large"}]' && b.run.stats().compared === 4
let calls = 0; const c = setup(async () => 'fast', async () => { calls++; await rest(60); return 'slow' }), start = Date.now(), quick = await c.t(), took = Date.now() - start; const half = setup(() => 1, () => { calls++; return 1 }, { share: 0.5 }); await half.t(); await rest()
assert quick === 'fast' && took < 40 && calls === 1 && half.run.stats().compared === 0 && c.reports.length === 0
const d = setup((list) => { list.push(1); return list.length }, (list) => { list.push(1, 1); return list.length }), mine = ['x'], size = await d.t(mine); await rest()
assert size === 2 && mine.length === 2 && JSON.stringify(d.reports) === '[{"kind":"different","args":[["x"]],"current":2,"candidate":3}]'
const e = [setup(() => 1, () => 2, { report: no('log is full') }), setup(() => 1, () => 2, { isSame: no('cannot compare') }), setup((fn) => fn(), () => 5)], calm = [await e[0].t(), await e[1].t(), await e[2].t(() => 'function')]; await rest(80)
assert calm.join() === '1,1,function' && e[2].run.stats().compared === 0 && e[2].reports.length === 0
```

```solution
function createShadow({ current, candidate, isSame, report, share, random }) {
  const stats = { compared: 0, different: 0 }

  function judge(main, shadow) {
    const mainFailed = main.status === 'rejected'
    const shadowFailed = shadow.status === 'rejected'
    if (mainFailed && shadowFailed) return null
    if (shadowFailed) return { kind: 'candidate failed', error: shadow.reason.message }
    if (mainFailed) return { kind: 'only current failed', error: main.reason.message }
    if (isSame(main.value, shadow.value)) return null
    return { kind: 'different', current: main.value, candidate: shadow.value }
  }

  async function compare(mainRun, copies) {
    const shadowRun = (async () => candidate(...copies.forCandidate))()
    const [main, shadow] = await Promise.allSettled([mainRun, shadowRun])
    const finding = judge(main, shadow)
    stats.compared += 1
    if (!finding) return
    stats.different += 1
    const { kind, ...rest } = finding
    report({ kind, args: copies.forReport, ...rest })
  }

  function copyTwice(args) {
    try {
      return { forCandidate: structuredClone(args), forReport: structuredClone(args) }
    } catch {
      return null
    }
  }

  const run = async (...args) => {
    // Copy first: `current` may change what it was given.
    const copies = random() < share ? copyTwice(args) : null
    const mainRun = (async () => current(...args))()
    // Whatever goes wrong in the shadow stays there.
    if (copies) compare(mainRun, copies).catch(() => {})
    return mainRun
  }
  run.stats = () => ({ ...stats })
  return run
}
```
