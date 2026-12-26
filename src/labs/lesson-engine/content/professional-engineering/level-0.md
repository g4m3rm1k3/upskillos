---
series: professional-engineering
level: 0
title: From a Request to a Decision
lang: javascript
---

# From a Request to a Decision

"Can you add a button to delete an account? Should be quick."

Writing the button is quick. But whoever wrote that sentence hasn't said what happens to the invoices of a deleted customer, whether a mistake can be undone, or who else may press the button. Somebody will decide these things. If nobody asks, the person typing the code decides them by accident.

This course is about that part of the work: everything around the code that decides whether it helps. You will write small programs in every lesson, because rules that run are easier to argue about than advice.

## The code that answers more than it was asked

Here is the quick version. What do you think happens to Ada's invoice?

```javascript
const users = new Map([[1, { name: 'Ada' }], [2, { name: 'Bo' }]])
const invoices = [{ id: 501, userId: 1, amount: 90 }, { id: 502, userId: 2, amount: 40 }]

function deleteAccount(id) {
  users.delete(id)
}

deleteAccount(1)
for (const invoice of invoices) {
  console.log(invoice.id, users.get(invoice.userId)?.name ?? '(nobody)', invoice.amount)
}
```

```output
501 (nobody) 90
502 Bo 40
```

The code does exactly what was asked. It also made four decisions that nobody took: the invoice stays but no longer belongs to anyone, there is no way back, there is no trace of who did it, and anybody who can call the function may delete anybody.

A useful habit is to put the same few questions to every request:

| Question | For this button |
|---|---|
| **Who** may do it? | the person themselves, and an administrator |
| **What else** hangs on it? | invoices have to be kept by law, comments could stay without a name |
| **What if** it was a mistake? | 30 days to come back, then it's final |
| **What if** it fails halfway? | everything or nothing |
| **How will we know** that it works? | a log entry for each deletion, an alert if there are suddenly hundreds |
| **What is the smallest version** that helps? | an administrator does it by hand when a customer writes |

The last question is the most valuable one. If two customers a year want this, the smallest version is an instruction on a page, and no code at all.

```check
A colleague asks for an export of all orders as a file. What do you ask first?
- [ ] Which file format do you want? :: That comes later. You'd be polishing an answer before you know the question.
- [x] What will you do with the file? :: Perhaps they add up one column every Monday. Then a number on a page helps more than any file.
- [ ] How soon do you need it? :: Useful for planning, but you still don't know what it's for.
```

## Examples settle arguments

Words are soft. "Free shipping from 50" sounds clear until you write down a few cases. Is it 50 before or after the discount? Is 50.00 itself enough? Write the cases as a table, and let the person who asked fill in the right-hand column. The table then becomes your test:

```javascript
const shipping = (total, discount) => (total - discount > 50 ? 0 : 5)

const examples = [
  { total: 60, discount: 0, wanted: 0 },
  { total: 50, discount: 0, wanted: 0 },
  { total: 60, discount: 20, wanted: 0 },
  { total: 10, discount: 0, wanted: 5 },
]
for (const { total, discount, wanted } of examples) {
  const got = shipping(total, discount)
  console.log(got === wanted ? 'ok      ' : 'DIFFERS ', `total ${total}, discount ${discount}: wanted ${wanted}, got ${got}`)
}
```

```output
ok       total 60, discount 0: wanted 0, got 0
DIFFERS  total 50, discount 0: wanted 0, got 5
DIFFERS  total 60, discount 20: wanted 0, got 5
ok       total 10, discount 0: wanted 5, got 5
```

Two of the four differ, and neither is a typing mistake. The programmer guessed "more than 50, after the discount". The shop meant "from 50 on, before the discount". Four lines of examples found that before any customer did.

Good examples sit on the **edges**: exactly 50, nothing in the cart, two rules at the same time.

## Which decisions deserve your time

You can't think about everything for a week. So look at two things: what does it cost to change your mind later, and how many people does it touch?

```javascript
const decisions = [
  { name: 'colour of the button', hoursToUndo: 0.1, peopleAffected: 1 },
  { name: 'name of an internal function', hoursToUndo: 0.5, peopleAffected: 3 },
  { name: 'address format of a public API', hoursToUndo: 400, peopleAffected: 900 },
  { name: 'how prices are stored', hoursToUndo: 120, peopleAffected: 40 },
]
const care = ({ hoursToUndo, peopleAffected }) =>
  hoursToUndo < 2 ? 'just decide' : peopleAffected > 100 ? 'write it down, let others read it' : 'ask one colleague'

for (const decision of decisions) console.log(`${decision.name}: ${care(decision)}`)
```

```output
colour of the button: just decide
name of an internal function: just decide
address format of a public API: write it down, let others read it
how prices are stored: ask one colleague
```

A decision that is cheap to undo should be made fast, even if it's wrong now and then. One that isn't deserves a page of text: what is the problem, which ways did we look at, which one do we take, and **what do we give up**. That last part is what readers need in two years, when they wonder whether it still holds. Such a page is called a **decision record**.

You can also change which kind of decision it is. If the price format is used in one module only, and not in forty places, it becomes cheap to undo. Much of good design is exactly this.

```check
You have to choose between two libraries for drawing charts. Both look fine. The code that uses them will be in one file of 80 lines. How much time do you spend on the choice?
- [x] An hour: try both on one real chart, and take one :: 80 lines can be rewritten in a day. A week of comparing would cost more than being wrong.
- [ ] A week, with a list of all the differences :: That's right for a database. Here, being wrong is cheaper than searching.
- [ ] None, take the first :: Trying it on a real chart costs little, and finds the one thing that would have ruined it.
```

## What "done" means

"It works" is the smallest part. Before you call something finished, go through four words:

- **Correct**: it does what the examples say, on the edges too.
- **Changeable**: somebody else can understand it, and tests tell them if they break it.
- **Reliable**: when something it needs is missing, it fails in a way that you chose.
- **Visible**: you find out that it's broken before your customers tell you.

Not everything needs all four. A script that you run once needs only the first. Choosing less on purpose is engineering, and forgetting it isn't.

**Common mistakes:**

- **Answering "how long will it take?" before "what is it for?"**
- **Deciding silently.** If you had to guess, say so: "I assumed that 50.00 is enough. Tell me if not."
- **Asking twenty questions at once.** Propose an answer for each: "I'd keep invoices and remove the name. Is that all right?" People answer proposals quickly.
- **Building for all the cases that could come some day**, instead of making it easy to add them.

**Debug tip:** if you and somebody else keep misunderstanding each other, stop using words, and write three examples with numbers.

## Challenge: quality_analyser

A team has written down what a change needs before it ships. Each rule has the form `{ name, applies(change), holds(change), level }`, where `level` is `'must'` or `'should'`.

Write `createQualityAnalyser(rules)`, which returns an object with `evaluate(change)`. It returns `{ recommendation, missing, skipped }`:

- `missing`: the rules that apply and don't hold, as `{ name, level }`, all `'must'` first and otherwise in the order of `rules`
- `skipped`: the names of the rules that don't apply
- `recommendation`: `'stop'` if a `'must'` is missing, `'discuss'` if only `'should'` are missing, and otherwise `'ship'`
- A rule without `applies` always applies.
- If `applies` or `holds` throws an error, the rule counts as applying and not holding. A broken check must never wave a change through.

**▶ Run Tests** judges a few changes.

```hint
Write a small function `judge(rule, change)` that returns `'skipped'`, `'missing'` or `'fine'`, with a `try` around it. After that the rest is only sorting into lists.
---
`const applies = rule.applies ? rule.applies(change) : true`. In the `catch`, return `'missing'`.
---
For the order, put two filtered lists together: first those with `level === 'must'`, then the others.
```

```challenge
function createQualityAnalyser(rules) {
  return {
    evaluate(change) {
      return { recommendation: 'ship', missing: [], skipped: [] }
    },
  }
}
```

```test
const rules = [
  { name: 'has a description', level: 'should', holds: (c) => c.description.length > 10 },
  { name: 'tests changed with the code', level: 'must', applies: (c) => c.files.some((f) => /\.js$/.test(f)), holds: (c) => c.files.some((f) => /\.test\.js$/.test(f)) },
  { name: 'migration can be undone', level: 'must', applies: (c) => c.migration !== undefined, holds: (c) => Boolean(c.migration.down) },
  { name: 'fewer than 400 lines', level: 'should', holds: (c) => c.lines < 400 },
]
const qa = createQualityAnalyser(rules), good = { description: 'Keep invoices of deleted users', files: ['a.js', 'a.test.js'], lines: 80 }
const fine = qa.evaluate(good)
assert fine.recommendation === 'ship' && fine.missing.length === 0 && fine.skipped.join() === 'migration can be undone'
const big = qa.evaluate({ ...good, lines: 400 })
assert big.recommendation === 'discuss' && JSON.stringify(big.missing) === '[{"name":"fewer than 400 lines","level":"should"}]'
const bad = qa.evaluate({ description: 'fix', files: ['a.js'], lines: 900, migration: {} })
assert bad.recommendation === 'stop' && bad.missing.map((m) => m.name).join('|') === 'tests changed with the code|migration can be undone|has a description|fewer than 400 lines' && bad.skipped.length === 0
const broken = qa.evaluate({ files: ['a.md'], lines: 1 })
assert broken.recommendation === 'discuss' && broken.missing[0].name === 'has a description' && qa.evaluate({ description: 'No files listed at all', lines: 1 }).recommendation === 'stop'
assert createQualityAnalyser([]).evaluate(good).recommendation === 'ship' && JSON.stringify(qa.evaluate(good)) === JSON.stringify(fine)
```

```solution
function createQualityAnalyser(rules) {
  function judge(rule, change) {
    try {
      const applies = rule.applies ? rule.applies(change) : true
      if (!applies) return 'skipped'
      return rule.holds(change) ? 'fine' : 'missing'
    } catch {
      return 'missing'
    }
  }

  return {
    evaluate(change) {
      const judged = rules.map((rule) => ({ name: rule.name, level: rule.level, result: judge(rule, change) }))
      const missing = judged.filter((one) => one.result === 'missing').map(({ name, level }) => ({ name, level }))
      const musts = missing.filter((one) => one.level === 'must')
      const shoulds = missing.filter((one) => one.level !== 'must')

      return {
        recommendation: musts.length ? 'stop' : shoulds.length ? 'discuss' : 'ship',
        missing: [...musts, ...shoulds],
        skipped: judged.filter((one) => one.result === 'skipped').map((one) => one.name),
      }
    },
  }
}
```

## Challenge: shipping_rules

The request was: "Shipping costs 5, free from 50, and express is extra." You asked, and got these answers:

> *Before or after the coupon?* Free shipping looks at the price of the goods **before** the coupon. *Is 50.00 enough?* Yes. *Outside the country?* Only `NO` can be free. Everywhere else it's 15, always. *Express?* 10 more, also when shipping is free. We don't do express to other countries. *Vouchers?* They come by e-mail. They don't count toward the 50, and a cart with nothing but vouchers ships for 0, wherever it goes. *Express for that?* No, an e-mail is quick enough. *An empty cart?* There is nothing to ship: 0.

Write `shippingCost({ items, country, express, coupon })`. `items` is a list of `{ price, quantity, isVoucher }`. All amounts are in whole cents. The function returns the cost in cents, or throws an `Error` with the message `'No express to <country>'`.

`express` and `coupon` may be missing, and so may `isVoucher`.

**▶ Run Tests** holds the answers against your code.

```hint
Start with the goods: the items that aren't vouchers. If there are none, the answer is 0, whatever else is true.
---
Then the country. If it isn't `NO`, express is an error and everything else costs 1500.
---
At home: `goods >= 5000 ? 0 : 500`, plus 1000 for express. The coupon plays no part at all. That it's in the arguments is a trap which real requests are full of.
```

```challenge
function shippingCost({ items, country, express, coupon }) {
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0) - (coupon ?? 0)
  const base = total > 5000 ? 0 : 500
  return express ? base + 1000 : base
}
```

```test
const lamp = (price, quantity = 1) => ({ price, quantity }), gift = { price: 9000, quantity: 1, isVoucher: true }
const cost = (items, more = {}) => { try { return shippingCost({ items, country: 'NO', ...more }) } catch (error) { return error.message } }
assert cost([lamp(4999)]) === 500 && cost([lamp(5000)]) === 0 && cost([lamp(2500, 2)]) === 0 && cost([lamp(1000), lamp(1000, 3)]) === 500
assert cost([lamp(6000)], { coupon: 2000 }) === 0 && cost([lamp(4000)], { coupon: 500 }) === 500
assert cost([lamp(6000)], { express: true }) === 1000 && cost([lamp(100)], { express: true }) === 1500 && cost([lamp(100)], { express: false }) === 500
assert cost([lamp(6000)], { country: 'SE' }) === 1500 && cost([lamp(100)], { country: 'SE' }) === 1500 && cost([lamp(100)], { country: 'SE', express: true }) === 'No express to SE'
assert cost([lamp(100), gift]) === 500 && cost([gift]) === 0 && cost([gift], { country: 'SE', express: true }) === 0 && cost([gift], { express: true }) === 0 && cost([]) === 0
```

```solution
function shippingCost({ items, country, express = false }) {
  const HOME = 'NO'
  const goods = items.filter((item) => !item.isVoucher)
  if (goods.length === 0) return 0

  if (country !== HOME) {
    if (express) throw new Error(`No express to ${country}`)
    return 1500
  }
  const price = goods.reduce((sum, item) => sum + item.price * item.quantity, 0)
  return (price >= 5000 ? 0 : 500) + (express ? 1000 : 0)
}
```

## Challenge: delete_account

Now the button, with everything that was decided. Write `createAccounts({ users, invoices, now })`. `users` is an array of `{ id, name, email, role }` and `invoices` one of `{ id, userId, amount }`. `now()` gives milliseconds.

- `remove(actorId, userId)`: people may delete themselves, and somebody with the role `'admin'` may delete anybody. The last admin can't be deleted. The account is only marked, so it can come back.
- `restore(actorId, userId)`: only an admin, and only within 30 days (exactly 30 days is still in time).
- `purge()`: makes deletions final that are older than 30 days. Removes the user from `users`, and keeps the invoices, with `userId: null`. Returns how many users were removed.
- `active()`: the users who aren't deleted, as `{ id, name }`
- `log`: an array of `{ at, actor, action, user }`, with the actions `'remove'` and `'restore'` with the actor's id, and `'purge'` with `actor: 'system'`. The log holds ids only, no names or addresses. Refused attempts aren't in it.

What isn't allowed throws an `Error`: `'Not allowed'`, `'The last admin has to stay'`, `'Too late'`, or `'Not found'` for a user who doesn't exist, or whose state doesn't fit (deleted already, or not deleted when restoring). An actor who is unknown or deleted isn't allowed to do anything. Check the actor first, and `'Not found'` next.

**▶ Run Tests** deletes, regrets and waits.

```hint
Keep a `Map` from user id to the time of deletion. `isActive(user)` means that the user exists and isn't in it.
---
For `remove`: the actor must be active, and be the person or an admin. Then the user must be active. Then, if the user is an admin, count the active admins.
---
In `purge`, go through the `Map`, and remove a user from the array that you were given with `splice`, so that the caller's list changes too.
```

```challenge
function createAccounts({ users, invoices, now }) {
  const log = []
  return {
    log,
    remove(actorId, userId) {
      users.splice(users.findIndex((user) => user.id === userId), 1)
    },
    restore(actorId, userId) {},
    purge() { return 0 },
    active: () => users,
  }
}
```

```test
const DAY = 86400000, setup = () => { const w = { time: 1000, users: [{ id: 1, name: 'Ada', email: 'a@x', role: 'admin' }, { id: 2, name: 'Bo', email: 'b@x', role: 'member' }, { id: 3, name: 'Cy', email: 'c@x', role: 'member' }], invoices: [{ id: 9, userId: 2, amount: 40 }, { id: 8, userId: 3, amount: 10 }] }; const accounts = createAccounts({ users: w.users, invoices: w.invoices, now: () => w.time }); w.log = accounts.log; w.t = (name, ...args) => { try { return accounts[name](...args) } catch (error) { return error.message } }; w.names = () => accounts.active().map((u) => u.name).join(); return w }
const a = setup(), stranger = a.t('remove', 3, 2), nobody = a.t('remove', 77, 2), self = a.t('remove', 2, 2)
assert stranger === 'Not allowed' && nobody === 'Not allowed' && self === undefined && a.names() === 'Ada,Cy' && JSON.stringify(a.t('active')[0]) === '{"id":1,"name":"Ada"}'
const ghost = a.t('restore', 2, 2), twice = a.t('remove', 1, 2), lost = a.t('remove', 1, 50), last = a.t('remove', 1, 1), notGone = a.t('restore', 1, 3)
assert ghost === 'Not allowed' && a.t('remove', 2, 2) === 'Not allowed' && twice === 'Not found' && lost === 'Not found' && last === 'The last admin has to stay' && notGone === 'Not found' && a.t('restore', 3, 2) === 'Not allowed'
a.time += 30 * DAY; const early = a.t('purge'), back = a.t('restore', 1, 2)
assert early === 0 && back === undefined && a.names() === 'Ada,Bo,Cy' && a.users.length === 3
a.t('remove', 1, 2); a.time += 30 * DAY + 1; const late = a.t('restore', 1, 2), purged = a.t('purge')
assert late === 'Too late' && purged === 1 && a.t('purge') === 0 && a.users.map((u) => u.id).join() === '1,3' && JSON.stringify(a.invoices) === '[{"id":9,"userId":null,"amount":40},{"id":8,"userId":3,"amount":10}]' && a.t('restore', 1, 2) === 'Not found'
assert a.log.map((l) => `${l.actor} ${l.action} ${l.user}`).join('|') === '2 remove 2|1 restore 2|1 remove 2|system purge 2' && a.log[0].at === 1000 && !/Bo|b@x/.test(JSON.stringify(a.log))
const b = setup(); b.users[2].role = 'admin'; const one = b.t('remove', 1, 3), two = b.t('remove', 1, 1); b.t('restore', 1, 3)
assert one === undefined && two === 'The last admin has to stay' && b.t('remove', 1, 1) === undefined && b.names() === 'Bo,Cy'
```

```solution
function createAccounts({ users, invoices, now }) {
  const KEEP_MS = 30 * 24 * 60 * 60 * 1000
  const deletedAt = new Map()
  const log = []

  const find = (id) => users.find((user) => user.id === id)
  const isActive = (user) => user !== undefined && !deletedAt.has(user.id)
  const isAdmin = (user) => isActive(user) && user.role === 'admin'
  const isOver = (id) => now() - deletedAt.get(id) > KEEP_MS
  const note = (actor, action, user) => log.push({ at: now(), actor, action, user })

  return {
    log,
    remove(actorId, userId) {
      const actor = find(actorId)
      const user = find(userId)
      if (!isActive(actor) || (actorId !== userId && !isAdmin(actor))) throw new Error('Not allowed')
      if (!isActive(user)) throw new Error('Not found')
      if (isAdmin(user) && users.filter(isAdmin).length === 1) throw new Error('The last admin has to stay')
      deletedAt.set(userId, now())
      note(actorId, 'remove', userId)
    },

    restore(actorId, userId) {
      if (!isAdmin(find(actorId))) throw new Error('Not allowed')
      if (!deletedAt.has(userId)) throw new Error('Not found')
      if (isOver(userId)) throw new Error('Too late')
      deletedAt.delete(userId)
      note(actorId, 'restore', userId)
    },

    purge() {
      const over = [...deletedAt.keys()].filter(isOver)
      for (const id of over) {
        for (const invoice of invoices) if (invoice.userId === id) invoice.userId = null
        users.splice(users.findIndex((user) => user.id === id), 1)
        deletedAt.delete(id)
        note('system', 'purge', id)
      }
      return over.length
    },

    active: () => users.filter(isActive).map(({ id, name }) => ({ id, name })),
  }
}
```
