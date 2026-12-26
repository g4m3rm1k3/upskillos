---
series: professional-engineering
level: 2
title: When Things Break
lang: javascript
---

# When Things Break

It's Friday, 16:40. Orders have stopped coming in. Three people are searching in three places, a fourth is restarting servers without telling anyone, and the director asks every five minutes how it's going.

Every system fails at some point. What differs between teams is how long it lasts, and whether the same thing happens again. Both can be practised.

## How good is good enough?

"It must always work" sounds right and isn't a plan. A hundred percent isn't possible: your users' own networks fail more often than that. So pick a number and be honest about it. It's called an **SLO**, a *service level objective*: for example, "99.9 % of requests in 30 days succeed".

How much failure does each number allow?

```javascript
const MINUTES = 30 * 24 * 60
for (const slo of [99, 99.9, 99.99]) {
  const allowed = MINUTES * (100 - slo) / 100
  console.log(`${slo} % allows ${allowed.toFixed(1)} minutes of failure in 30 days`)
}
```

```output
99 % allows 432.0 minutes of failure in 30 days
99.9 % allows 43.2 minutes of failure in 30 days
99.99 % allows 4.3 minutes of failure in 30 days
```

The allowed part is the **error budget**. It turns an old quarrel into a sum. Those who want to ship new things and those who want calm look at the same number. If most of the budget is left, ship and take risks. If it's used up, the next piece of work is reliability.

At 99.99 % you have about four minutes a month. A person needs longer than that to find their laptop. So each extra nine doesn't only cost more, it needs a different kind of system, one that repairs itself.

```check
A team hasn't used any of its error budget for a year. What does that tell you?
- [ ] They do everything right :: Perhaps. But they pay for it with something.
- [x] They could ship faster, or they have promised less than they deliver :: An unused budget is a chance not taken. Either take more risk, or ask whether the goal is still right.
- [ ] The measurement is broken :: Worth a look, but it isn't the most likely reason.
```

## Wake somebody up, or not?

An alarm that rings for everything is soon ignored. One that rings late is useless. So don't ask "is there an error?" but "**how fast is the budget burning?**"

A **burn rate** of 1 uses up the budget exactly at the end of the 30 days. At 14.4 the whole month's budget is gone in about two days:

```javascript
const budgetShare = 0.001            // an SLO of 99.9 %
const burn = (failed, total) => failed / total / budgetShare

const situations = [
  { name: 'a few errors, as always', failed: 6, total: 10000 },
  { name: 'something got slower', failed: 30, total: 10000 },
  { name: 'every tenth order fails', failed: 1000, total: 10000 },
]
for (const { name, failed, total } of situations) {
  const rate = burn(failed, total)
  const action = rate >= 14.4 ? 'wake somebody up' : rate > 1 ? 'look at it tomorrow' : 'nothing'
  console.log(`${name}: burn rate ${rate.toFixed(1)}, budget lasts ${(30 / rate).toFixed(1)} days -> ${action}`)
}
```

```output
a few errors, as always: burn rate 0.6, budget lasts 50.0 days -> nothing
something got slower: burn rate 3.0, budget lasts 10.0 days -> look at it tomorrow
every tenth order fails: burn rate 100.0, budget lasts 0.3 days -> wake somebody up
```

An alarm in the middle of the night needs two properties. It's about something that **users notice**, and there is something that a person can **do now**. "Processor at 90 %" has neither. "Every tenth order fails" has both.

## First stop the bleeding

When it happens, the order of the work matters more than the speed:

1. **Say that it's an incident**, and how bad. That gives permission to drop everything else.
2. **One person leads.** This person doesn't search. They decide, keep the overview, and speak with everyone outside. The others search and repair.
3. **Reduce the damage first.** Go back to the last version, switch the new feature off, send people to a simple page. You don't need to know the reason for that.
4. **Then** look for the cause, in peace.

What changed last? Ask that first, because most failures follow a change. Look:

```javascript
const events = [
  { at: '16:05', what: 'deploy: checkout 4.2' },
  { at: '16:12', what: 'errors rise from 0.1 % to 9 %' },
  { at: '16:40', what: 'a customer calls' },
  { at: '16:52', what: 'back to checkout 4.1' },
  { at: '16:55', what: 'errors at 0.1 %' },
]
const minutes = (text) => { const [h, m] = text.split(':').map(Number); return h * 60 + m }
const between = (a, b) => minutes(events[b].at) - minutes(events[a].at)

console.log('until somebody knew:  ', between(1, 2), 'min')
console.log('until it was decided: ', between(2, 3), 'min')
console.log('until it was over:    ', between(1, 4), 'min')
```

```output
until somebody knew:   28 min
until it was decided:  12 min
until it was over:     43 min
```

Of 43 minutes, 28 went by before anybody knew. A cleverer way of repairing it would have saved three. An alarm on the error rate would have saved nearly half an hour. **Measure the parts**, and you see where the time goes.

```check
Orders fail since the last deploy, twenty minutes ago. A colleague says: "I almost have it, it's a small thing, give me ten minutes." You lead. What do you say?
- [ ] "Go on, but hurry." :: Ten minutes often become an hour, and a fix written in a hurry can break the next thing.
- [x] "We go back to the old version now. Then you have all the time you need." :: The customers can order again, and the cause doesn't run away. You have the logs and the code.
- [ ] "Let's all look at it together." :: Then everyone is searching, and still nobody can order.
```

## Learn without blaming

Afterwards you write down what happened. If it says "Bo made a mistake", you've learned nothing: people always make mistakes, and Bo will tell you less next time. Ask how the **system** let a normal mistake through.

A good way is to keep asking why:

```text
Orders failed.             Why?  Checkout 4.2 couldn't read old carts.
                           Why?  The format of carts had changed.
                           Why did no test find it?     All tests make new carts.
                           Why did it take 28 minutes?  There is no alarm for failed orders.
```

There's rarely one single reason. Here there are at least two, and both can be repaired. Each repair becomes a task with a **name and a date**, or it won't happen. "Be more careful" isn't a task.

**Common mistakes:**

- **Looking for the cause while customers wait.**
- **Everybody repairs, nobody leads.** Two people undo each other's work.
- **Silence.** Every half hour, say what you know, even if it's "nothing new". Otherwise people ask, one by one.
- **Alarms that nobody acts on.** Delete them. Each one teaches people to look away.

**Debug tip:** write down what you do **while** you do it, with the time, in one shared place. In the evening nobody remembers whether the restart was before or after the errors stopped.

## Challenge: incident_classifier

Write `createIncidentManager({ now, notify })`. `now()` gives minutes.

- `report({ description, affectedUsers, coreFeatureBroken })` returns `{ id, severity, action }`. Ids are `'inc-1'`, `'inc-2'` and so on.
  - `'P0'`: a core feature is broken **and** at least 1000 users are affected. `'P1'`: one of the two. `'P2'`: at least 100 users. Otherwise `'P3'`.
  - `action` is `'page-oncall'` for P0 and P1, and otherwise `'create-ticket'`. For `'page-oncall'`, `notify('on-call', id)` is called.
- `acknowledge(id, person)`: somebody is on it. The first person counts.
- `tick()` is called every minute. For each open P0 or P1 that nobody has acknowledged for 5 minutes, it calls `notify('manager', id)`, once for each incident.
- `update(id, { affectedUsers, coreFeatureBroken })`: new facts, either of them or both. The severity is worked out again and returned. If it's now P0 or P1 and wasn't before, on-call is notified, and the 5 minutes begin then.
- `resolve(id)`
- `openIncidents()`: a list of `{ id, severity, description, lead }`, most severe first, then oldest first. `lead` is the person, or `null`.

An unknown id, or one that is resolved, throws `new Error('No open incident <id>')`.

**▶ Run Tests** plays through a bad afternoon.

```hint
Keep the open ones in a `Map` from id to an object with everything, `pagedAt` included. A function `classify(facts)` returns the severity, and is used by `report` and `update`.
---
`const isUrgent = (severity) => severity === 'P0' || severity === 'P1'`. A function `page(incident)` sets `pagedAt = now()` and notifies.
---
A `Map` keeps the order in which things were added, and `sort` is stable, so sorting by `severity` alone gives "then oldest first" for free.
```

```challenge
function createIncidentManager({ now, notify }) {
  const open = []
  return {
    report(facts) {
      open.push(facts)
      return { id: 'inc-1', severity: 'P3', action: 'create-ticket' }
    },
    acknowledge(id, person) {},
    tick() {},
    update(id, facts) {},
    resolve(id) {},
    openIncidents() { return open },
  }
}
```

```test
let time = 0; const calls = [], im = createIncidentManager({ now: () => time, notify: (who, id) => calls.push(`${who} ${id}`) }), say = (users, core, description = 'x') => im.report({ description, affectedUsers: users, coreFeatureBroken: core })
const kinds = [say(100, false, 'slow'), say(1000, true, 'login'), say(999, true, 'pay'), say(1000, false, 'search'), say(99, false, 'icon')]
assert kinds.map((k) => k.severity).join() === 'P2,P0,P1,P1,P3' && JSON.stringify(kinds[0]) === '{"id":"inc-1","severity":"P2","action":"create-ticket"}' && kinds[2].action === 'page-oncall' && calls.join() === 'on-call inc-2,on-call inc-3,on-call inc-4'
im.acknowledge('inc-3', 'Ada'); im.acknowledge('inc-3', 'Bo')
assert im.openIncidents().map((i) => i.id).join() === 'inc-2,inc-3,inc-4,inc-1,inc-5' && JSON.stringify(im.openIncidents()[1]) === '{"id":"inc-3","severity":"P1","description":"pay","lead":"Ada"}' && im.openIncidents()[0].lead === null
calls.length = 0; time = 4; im.tick(); const quiet = calls.length; time = 5; im.tick(); time = 6; im.tick()
assert quiet === 0 && calls.join() === 'manager inc-2,manager inc-4'
calls.length = 0; time = 10; const worse = im.update('inc-1', { affectedUsers: 5000 }), same = im.update('inc-1', { coreFeatureBroken: true }); time = 14; im.tick(); const before = calls.join(); time = 15; im.tick()
assert worse === 'P1' && same === 'P0' && before === 'on-call inc-1' && calls.join() === 'on-call inc-1,manager inc-1' && im.update('inc-2', { affectedUsers: 5 }) === 'P1' && im.openIncidents()[0].id === 'inc-1'
im.resolve('inc-1'); const fail = (name, ...args) => { try { im[name](...args); return 'no error' } catch (error) { return error.message } }
assert fail('resolve', 'inc-1') === 'No open incident inc-1' && fail('update', 'inc-1', {}) === 'No open incident inc-1' && fail('acknowledge', 'inc-9', 'Bo') === 'No open incident inc-9' && im.openIncidents().length === 4 && say(1, false).id === 'inc-6'
```

```solution
function createIncidentManager({ now, notify }) {
  const PATIENCE = 5
  const open = new Map()
  let count = 0

  const isUrgent = (severity) => severity === 'P0' || severity === 'P1'
  function classify({ affectedUsers, coreFeatureBroken }) {
    const isLarge = affectedUsers >= 1000
    if (coreFeatureBroken && isLarge) return 'P0'
    if (coreFeatureBroken || isLarge) return 'P1'
    return affectedUsers >= 100 ? 'P2' : 'P3'
  }
  function page(incident) {
    incident.pagedAt = now()
    notify('on-call', incident.id)
  }
  function find(id) {
    if (!open.has(id)) throw new Error(`No open incident ${id}`)
    return open.get(id)
  }

  return {
    report({ description, affectedUsers, coreFeatureBroken }) {
      const facts = { affectedUsers, coreFeatureBroken }
      const incident = { id: `inc-${++count}`, description, facts, severity: classify(facts), lead: null, isEscalated: false }
      open.set(incident.id, incident)
      if (isUrgent(incident.severity)) page(incident)
      return { id: incident.id, severity: incident.severity, action: isUrgent(incident.severity) ? 'page-oncall' : 'create-ticket' }
    },

    acknowledge(id, person) { find(id).lead ??= person },

    tick() {
      for (const incident of open.values()) {
        const isWaiting = isUrgent(incident.severity) && incident.lead === null && !incident.isEscalated
        if (isWaiting && now() - incident.pagedAt >= PATIENCE) {
          incident.isEscalated = true
          notify('manager', incident.id)
        }
      }
    },

    update(id, changes) {
      const incident = find(id)
      const wasUrgent = isUrgent(incident.severity)
      Object.assign(incident.facts, changes)
      incident.severity = classify(incident.facts)
      if (!wasUrgent && isUrgent(incident.severity)) page(incident)
      return incident.severity
    },

    resolve(id) {
      find(id)
      open.delete(id)
    },

    openIncidents() {
      return [...open.values()]
        .sort((a, b) => a.severity.localeCompare(b.severity))
        .map(({ id, severity, description, lead }) => ({ id, severity, description, lead }))
    },
  }
}
```

## Challenge: error_budget

Write `createBudget({ slo, days, now })`. `slo` is a number such as `99.9`, and `now()` gives minutes. It returns:

- `record(ok)`: one request, successful or not, at the time `now()`
- `status()`: about the last `days` days: `{ total, failed, allowed, left }`
  - `allowed`: how many of the `total` requests may fail, rounded to one decimal
  - `left`: how much of the budget is left, in whole percent: 100 if nothing has failed, 0 if it's exactly used up, and below 0 if it's overdrawn. Without any requests: 100.
- `burnRate(minutes)`: the share of failed requests in the last `minutes` minutes, divided by the share that the SLO allows, rounded to one decimal. Without requests: 0.
- `shouldPage()`: `true` if the burn rate is at least 14.4 over the last 60 minutes **and** over the last 5. The long period avoids alarms for a short hiccup, and the short one ends the alarm soon after the problem is over.

"The last n minutes" at time `t` contains everything after `t - n`, so not `t - n` itself. `record` is called millions of times: keep one counter for each minute and not one entry for each request, and forget what is older than `days`.

**▶ Run Tests** lets a month pass, with one bad hour.

```hint
Keep a `Map` from minute to `{ total, failed }`, with `Math.floor(now())` as the key. A function `sum(minutes)` adds up the entries whose key is greater than `now() - minutes`.
---
The allowed share is `(100 - slo) / 100`. In JavaScript `100 - 99.9` is `0.09999999999999432`, so round only at the end, and compare the rounded burn rate with 14.4.
---
Forget old entries in `record`: a `Map` keeps its order, so look at the first key, and delete as long as it's too old.
```

```challenge
function createBudget({ slo, days, now }) {
  const requests = []
  return {
    record(ok) { requests.push({ ok, at: now() }) },
    status() {
      const failed = requests.filter((r) => !r.ok).length
      return { total: requests.length, failed, allowed: 0, left: 100 }
    },
    burnRate(minutes) { return 0 },
    shouldPage() { return false },
  }
}
```

```test
let time = 0; const send = (b, ok, bad) => { for (let i = 0; i < ok; i++) b.record(true); for (let i = 0; i < bad; i++) b.record(false) }, make = (slo, days = 30) => createBudget({ slo, days, now: () => time })
const a = make(99.9), empty = JSON.stringify(a.status()); send(a, 9994, 6)
assert empty === '{"total":0,"failed":0,"allowed":0,"left":100}' && JSON.stringify(a.status()) === '{"total":10000,"failed":6,"allowed":10,"left":40}' && a.burnRate(60) === 0.6 && a.burnRate(5) === 0.6
send(a, 0, 4); const used = a.status().left; send(a, 0, 10)
assert used === 0 && a.status().left < -90 && make(99).burnRate(60) === 0 && make(99).shouldPage() === false
time = 1000; const b = make(99.9); send(b, 900, 100); time = 1004; const inFive = b.burnRate(5); time = 1005; const over = [b.burnRate(5), b.burnRate(60), b.shouldPage()]; send(b, 90, 10); const again = b.shouldPage()
assert inFive === 100 && over.join() === '0,100,false' && again === true && (time = 1060, b.burnRate(60)) === 100 && (time = 1065, b.burnRate(60)) === 0
time = 4000; const calm = make(99.9); send(calm, 100000, 0); time = 4030; send(calm, 90, 10); const hiccup = [calm.burnRate(5), calm.shouldPage()]; time = 5000; const c = make(99); send(c, 856, 144); const exact = [c.burnRate(60), c.shouldPage()]; const d = make(99); send(d, 857, 143)
assert exact.join() === '14.4,true' && hiccup.join() === '100,false' && d.shouldPage() === false && d.burnRate(5) === 14.3
time = 0; const e = make(99, 1); send(e, 50, 50); time = 1439; const kept = e.status().total; time = 1440; const gone = e.status().total; send(e, 99, 1)
assert kept === 100 && gone === 0 && JSON.stringify(e.status()) === '{"total":100,"failed":1,"allowed":1,"left":0}'
```

```solution
function createBudget({ slo, days, now }) {
  const PAGE_AT = 14.4
  const PERIOD = days * 24 * 60
  const allowedShare = (100 - slo) / 100
  const perMinute = new Map()
  const round = (number) => Math.round(number * 10) / 10

  function sum(minutes) {
    const result = { total: 0, failed: 0 }
    for (const [minute, { total, failed }] of perMinute) {
      if (minute <= now() - minutes) continue
      result.total += total
      result.failed += failed
    }
    return result
  }
  function forget() {
    for (const minute of perMinute.keys()) {
      if (minute > now() - PERIOD) return
      perMinute.delete(minute)
    }
  }

  const budget = {
    record(ok) {
      const minute = Math.floor(now())
      if (!perMinute.has(minute)) {
        forget()
        perMinute.set(minute, { total: 0, failed: 0 })
      }
      const entry = perMinute.get(minute)
      entry.total += 1
      if (!ok) entry.failed += 1
    },
    status() {
      const { total, failed } = sum(PERIOD)
      const allowed = total * allowedShare
      const left = failed === 0 ? 100 : Math.round((1 - failed / allowed) * 100) + 0
      return { total, failed, allowed: round(allowed), left }
    },
    burnRate(minutes) {
      const { total, failed } = sum(minutes)
      return total === 0 ? 0 : round(failed / total / allowedShare)
    },
    shouldPage: () => budget.burnRate(60) >= PAGE_AT && budget.burnRate(5) >= PAGE_AT,
  }
  return budget
}
```

## Challenge: postmortem_check

Write `reviewReport(report, people)`, which reads the report of an incident and returns `{ times, problems }`. `people` is the list of names in the company. A report looks like this:

```text
{ events: [{ at: 0, kind: 'started' }, { at: 28, kind: 'detected', by: 'customer' }, { at: 40, kind: 'mitigated' }],
  causes: ['Tests never use old carts'],
  actions: [{ what: 'Alarm for failed orders', owner: 'Ada', due: '2027-02-01' }] }
```

`times` is `{ toDetect, toMitigate, total }`: from `started` to `detected`, from `detected` to `mitigated`, and from `started` to `mitigated`, in minutes. If one of the two events is missing, the value is `null`. Events can be in any order. If a kind occurs more than once, the earliest one counts for `started` and `detected`, and the **latest** for `mitigated`, because the first repair may not have held.

`problems` is a list of texts, in this order:

- `No <kind> event`, for each missing kind, in the order `started`, `detected`, `mitigated`
- `Found by a customer: add an alarm`, if the detection that counts has `by: 'customer'` and no action has the word `alarm` or `alert` in `what`, in any case
- `Only one cause`, if there are fewer than two causes
- `A cause names <person>`, for each cause that contains a name out of `people` as a whole word
- `No owner: <what>` and `No date: <what>`, for each action, in the order of the actions
- `Not a task: <what>`, if an action says `be more careful`, `pay attention` or `try harder`, in any case. It comes after the other two for the same action.

**▶ Run Tests** reads good and bad reports.

```hint
First get the three times. `const times = (kind) => events.filter((e) => e.kind === kind).map((e) => e.at)`, and then `Math.min` or `Math.max`, or `null` for an empty list.
---
A whole word: `` new RegExp(`\\b${name}\\b`) ``. Without `\b`, the name `Bo` is found in `Booking`.
---
You also need the detection event itself, for `by`. Sort the detections by `at` and take the first.
```

```challenge
function reviewReport({ events, causes, actions }, people) {
  const at = (kind) => events.find((event) => event.kind === kind).at
  return {
    times: { toDetect: at('detected') - at('started'), toMitigate: at('mitigated') - at('detected'), total: 0 },
    problems: [],
  }
}
```

```test
const people = ['Ada', 'Bo'], ev = (at, kind, by) => ({ at, kind, by }), ok = { events: [ev(0, 'started'), ev(28, 'detected', 'alarm'), ev(40, 'mitigated')], causes: ['Tests never use old carts', 'Booking had no alarm'], actions: [{ what: 'Alarm for failed orders', owner: 'Ada', due: '2027-02-01' }] }
const check = (change) => reviewReport({ ...ok, ...change }, people), good = check({})
assert JSON.stringify(good) === '{"times":{"toDetect":28,"toMitigate":12,"total":40},"problems":[]}'
const mixed = check({ events: [ev(90, 'mitigated'), ev(33, 'detected', 'customer'), ev(5, 'started'), ev(50, 'mitigated'), ev(30, 'detected', 'alarm'), ev(9, 'started')] })
assert JSON.stringify(mixed.times) === '{"toDetect":25,"toMitigate":60,"total":85}' && mixed.problems.length === 0
const thin = check({ events: [ev(7, 'started')], causes: [], actions: [] })
assert JSON.stringify(thin.times) === '{"toDetect":null,"toMitigate":null,"total":null}' && thin.problems.join('|') === 'No detected event|No mitigated event|Only one cause' && check({ causes: ['Just this'] }).problems.join() === 'Only one cause' && check({ events: [ev(1, 'detected'), ev(5, 'mitigated')] }).times.toMitigate === 4
const called = [ev(0, 'started'), ev(9, 'detected', 'customer'), ev(10, 'mitigated')], act = (what) => [{ what, owner: 'Bo', due: '2027-01-01' }]
assert check({ events: called }).problems.length === 0 && check({ events: called, actions: act('New ALERT rule') }).problems.length === 0 && check({ events: called, actions: act('Test old carts') }).problems.join() === 'Found by a customer: add an alarm'
const blame = check({ causes: ['Bo forgot the test', 'Ada and Bo were tired'], actions: [{ what: 'Be more careful' }, { what: 'Test old carts', owner: 'Ada' }, { what: 'Pay attention to carts', owner: 'Ada', due: '2027-01-01' }] })
assert blame.problems.join('|') === 'A cause names Bo|A cause names Ada|A cause names Bo|No owner: Be more careful|No date: Be more careful|Not a task: Be more careful|No date: Test old carts|Not a task: Pay attention to carts'
```

```solution
function reviewReport({ events, causes, actions }, people) {
  const ofKind = (kind) => events.filter((event) => event.kind === kind).sort((a, b) => a.at - b.at)
  const started = ofKind('started')[0]
  const detected = ofKind('detected')[0]
  const mitigated = ofKind('mitigated').at(-1)
  const between = (from, to) => (from && to ? to.at - from.at : null)

  const problems = []
  for (const [kind, event] of Object.entries({ started, detected, mitigated })) {
    if (!event) problems.push(`No ${kind} event`)
  }
  if (detected?.by === 'customer' && !actions.some(({ what }) => /alarm|alert/i.test(what))) {
    problems.push('Found by a customer: add an alarm')
  }
  if (causes.length < 2) problems.push('Only one cause')
  for (const cause of causes) {
    for (const name of people) {
      if (new RegExp(`\\b${name}\\b`).test(cause)) problems.push(`A cause names ${name}`)
    }
  }
  for (const { what, owner, due } of actions) {
    if (!owner) problems.push(`No owner: ${what}`)
    if (!due) problems.push(`No date: ${what}`)
    if (/be more careful|pay attention|try harder/i.test(what)) problems.push(`Not a task: ${what}`)
  }

  return {
    times: { toDetect: between(started, detected), toMitigate: between(detected, mitigated), total: between(started, mitigated) },
    problems,
  }
}
```
