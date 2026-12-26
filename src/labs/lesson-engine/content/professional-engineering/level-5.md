---
series: professional-engineering
level: 5
title: Planning and Estimating
lang: javascript
---

# Planning and Estimating

"When will it be finished?" You think for a moment, imagine that all goes well, and say "Friday". Then the test server is down, a colleague is ill, and a rule comes up that nobody knew. It's done the Wednesday after.

This happens to nearly everybody, and trying harder doesn't help. What does help is to stop promising a day, and to work with what you know about the past.

## Why everything takes longer

A task can take a day less than expected, but not ten days less. It can take ten days more. So surprises don't cancel out, they add up:

```javascript
// A small random generator with a start value, so everyone sees the same numbers.
function createRandom(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}
const random = createRandom(7)
const oneTask = () => {
  const dice = random()
  return dice < 0.6 ? 2 : dice < 0.9 ? 3 : 8      // mostly 2 days, now and then 8
}

const projects = Array.from({ length: 10000 }, () => {
  let days = 0
  for (let task = 0; task < 10; task++) days += oneTask()
  return days
}).sort((a, b) => a - b)

const share = projects.filter((days) => days <= 20).length / projects.length
console.log(`"10 tasks, 2 days each, so 20 days": right in ${(share * 100).toFixed(1)} % of cases`)
console.log(`half of them are done after ${projects[5000]} days`)
console.log(`85 % of them are done after ${projects[8500]} days`)
```

```output
"10 tasks, 2 days each, so 20 days": right in 0.6 % of cases
half of them are done after 29 days
85 % of them are done after 35 days
```

Two days is the **most common** length of a task, and still the plan that adds them up is almost never right. To make it, ten tasks in a row must go well.

So don't answer with a day, but with a day **and how sure you are**: "I think about 29 days, and I'm fairly sure of 35." People can plan with that. They choose the second number for the trade fair, and the first for a look at a first version.

The way of getting there is called a **Monte Carlo simulation**: play the project ten thousand times with dice, and count.

```check
You're asked: "How long does it take? Just roughly, I won't hold you to it." What's a good answer?
- [ ] "Two weeks." :: It will be written down as two weeks. "Roughly" doesn't survive the first meeting.
- [x] "Between two and five weeks. After three days of work on the unclear part I can tell you more." :: It's honest, and it says when and how it gets better.
- [ ] "I can't know that." :: True, and useless. You always know more than nothing.
```

## Count instead of guess

You don't even need estimates in days. Teams finish a fairly steady number of things, if the things are small. So write down how many were done each week, and roll the dice with **your own past**:

```javascript
const doneEachWeek = [3, 5, 2, 0, 4, 6, 3]
const remaining = 24
const mean = doneEachWeek.reduce((sum, n) => sum + n, 0) / doneEachWeek.length
console.log(`on average ${mean.toFixed(1)} a week, so about ${Math.ceil(remaining / mean)} weeks`)
```

```output
on average 3.3 a week, so about 8 weeks
```

That's the middle, so in about half of all cases it takes longer. In a challenge you'll turn it into a real forecast. The holidays and the ill colleague are already in the numbers, since they were in the past weeks too.

For this to work, the pieces must be small, a day or two each. If one is larger, you haven't understood it yet. Cut it until each piece is something that a **user or a tester can see**. "The database part" isn't a good piece, because nobody can use it. "Pay by invoice, only for customers at home, without a discount" is one.

## What has to wait for what

Some work can't start before other work is done. Which task may be late without harm, and which one moves the end?

```javascript
const tasks = {
  design: { days: 2, after: [] },
  server: { days: 5, after: ['design'] },
  page: { days: 3, after: ['design'] },
  texts: { days: 1, after: [] },
  test: { days: 2, after: ['server', 'page', 'texts'] },
}
const end = {}
for (const [name, { days, after }] of Object.entries(tasks)) {
  const start = Math.max(0, ...after.map((other) => end[other]))
  end[name] = start + days
  console.log(name.padEnd(7), ' '.repeat(start) + '#'.repeat(days))
}
console.log('done after', Math.max(...Object.values(end)), 'days')
```

```output
design  ##
server    #####
page      ###
texts   #
test           ##
done after 9 days
```

The chain design, server, test decides everything. It's called the **critical path**. One day less for `page` gains nothing, and one day less for `server` gains a day. So the best person helps where the chain is, and not where most of the noise is. (The code relies on the tasks being listed in a good order. In the challenge you can't.)

## In which order?

Suppose that three things are waiting. Each brings in some money for every week that it's finished. What comes first?

```javascript
const jobs = [
  { name: 'big report', valuePerWeek: 8, weeks: 8 },
  { name: 'reminder mail', valuePerWeek: 5, weeks: 1 },
  { name: 'new search', valuePerWeek: 9, weeks: 3 },
]
function lost(order) {
  let time = 0
  let sum = 0
  for (const job of order) { time += job.weeks; sum += job.valuePerWeek * time }
  return sum
}
const byValue = [...jobs].sort((a, b) => b.valuePerWeek - a.valuePerWeek)
const byRatio = [...jobs].sort((a, b) => b.valuePerWeek / b.weeks - a.valuePerWeek / a.weeks)
console.log('most valuable first:', byValue.map((j) => j.name).join(', '), '- lost', lost(byValue))
console.log('value per week of work:', byRatio.map((j) => j.name).join(', '), '- lost', lost(byRatio))
```

```output
most valuable first: new search, big report, reminder mail - lost 175
value per week of work: reminder mail, new search, big report - lost 137
```

While you build something, all the others wait and earn nothing. So a small thing with a decent value goes before a large one with a high value. Divide the value by the work, and take the largest. The numbers are rough, but the order is often clear anyway.

```check
Three people each have three tasks under way at the same time. The team wonders why nothing gets finished. What helps most?
- [ ] A fourth person :: They'd need explanations from the three, and would soon have three tasks too.
- [x] Fewer tasks at the same time, for instance one for each person :: Little's law from the last level works here too: time to finish = tasks under way / tasks finished per week. Fewer inside means that each one gets out sooner.
- [ ] Longer days :: That works for a week or so. Then mistakes eat up the gain.
```

## When it gets late

It will. What matters is **when** you say it. "We won't make the 1st of May" is a problem on the 30th of April, and a decision on the 1st of April.

You can change three things: the date, the content, or the people. The last one helps only early on. Fred Brooks described this in 1975: new people in a late project make it later, because those who know it stop to explain. Quality isn't on the list. Skipping tests moves the work to next month, with interest.

So the usual answer is **less content**. That's why you build the most important piece first, and always have something that works. If time runs out, the rest is missing, and not the whole.

**Common mistakes:**

- **"90 % done."** It often takes just as long again. Count only what is finished.
- **An estimate that becomes a promise**, because nobody asked how sure it was.
- **Adding up best cases.** You've seen how often that's right.
- **The unclear part last.** Start with what you understand least. If it fails, it should fail early.

**Debug tip:** your estimates are always too low by about the same factor. Write down ten of them with the real times, and work out yours. Between 1.5 and 3 is normal.

## Challenge: critical_path

Write `planTasks(tasks)`. `tasks` is an object like the one in the lesson, but in any order. Return `{ days, tasks, critical }`:

- `days`: when everything is finished, if whatever can run side by side does
- `tasks`: an object with `{ start, end, slack }` for each task, in the order in which it was given. `start` is the earliest possible one. `slack` is the number of days that the task may be late without moving the end of the whole.
- `critical`: the names of the tasks without slack, ordered by `start`, and by name if they are equal

If a task waits for one that doesn't exist, throw `new Error('Unknown task: <name>')`. If tasks wait for each other in a circle, throw `new Error('Circle: a -> b -> a')`, with the circle beginning and ending at the same task, and the one it starts with being the first of the circle in the order given.

**▶ Run Tests** plans small and large projects.

```hint
Work out `end` with a function that calls itself for the tasks in `after`, and remember results. While a task is being worked out, keep it on a path. If you come to a task that's on the path already, you've found a circle.
---
For the circle: take the path from that task to its end. If you start your search with the tasks in the given order, the circle isn't necessarily entered at its first task. Turn it, so that the one that comes first in `Object.keys(tasks)` is at the front. Each arrow means "waits for".
---
Slack needs the way back: the latest possible end of a task is the smallest latest **start** of all tasks that wait for it, or `days` if none does. This too is easy as a function that calls itself. `slack = latestEnd - end`.
```

```challenge
function planTasks(tasks) {
  const result = {}
  let days = 0
  for (const [name, task] of Object.entries(tasks)) {
    result[name] = { start: days, end: days + task.days, slack: 0 }
    days += task.days
  }
  return { days, tasks: result, critical: Object.keys(tasks) }
}
```

```test
const t = (days, ...after) => ({ days, after }), caught = (tasks) => { try { planTasks(tasks); return 'no error' } catch (error) { return error.message } }
const shop = planTasks({ test: t(2, 'server', 'page', 'texts'), page: t(3, 'design'), server: t(5, 'design'), texts: t(1), design: t(2) })
assert shop.days === 9 && shop.critical.join() === 'design,server,test' && JSON.stringify(shop.tasks) === '{"test":{"start":7,"end":9,"slack":0},"page":{"start":2,"end":5,"slack":2},"server":{"start":2,"end":7,"slack":0},"texts":{"start":0,"end":1,"slack":6},"design":{"start":0,"end":2,"slack":0}}'
const chain = planTasks({ a: t(1), b: t(2, 'a'), c: t(3, 'b'), lonely: t(4), d: t(1, 'a') })
assert chain.days === 6 && chain.tasks.lonely.slack === 2 && chain.tasks.b.slack === 0 && chain.tasks.d.slack === 4 && planTasks({}).days === 0 && planTasks({ a: t(1, 'z'), z: t(1) }).critical.join() === 'z,a' && planTasks({ z: t(2), y: t(2) }).critical.join() === 'y,z'
assert caught({ a: t(1, 'ghost') }) === 'Unknown task: ghost' && caught({ a: t(1, 'constructor') }) === 'Unknown task: constructor'
assert caught({ a: t(1, 'a') }) === 'Circle: a -> a' && caught({ x: t(1, 'c'), a: t(1, 'b'), b: t(1, 'c'), c: t(1, 'a') }) === 'Circle: a -> b -> c -> a'
const wide = {}; for (let i = 0; i < 32; i++) wide[`t${i}`] = t(1, ...[`t${i - 1}`, `t${i - 2}`].filter((name) => name in wide)); const start = Date.now()
assert planTasks(wide).days === 32 && Date.now() - start < 500
```

```solution
function planTasks(tasks) {
  const names = Object.keys(tasks)
  const ends = new Map()
  const latest = new Map()

  function circle(path) {
    const first = path.reduce((a, b) => (names.indexOf(b) < names.indexOf(a) ? b : a))
    const at = path.indexOf(first)
    return [...path.slice(at), ...path.slice(0, at), first].join(' -> ')
  }
  function endOf(name, path = []) {
    if (ends.has(name)) return ends.get(name)
    if (!Object.hasOwn(tasks, name)) throw new Error(`Unknown task: ${name}`)
    if (path.includes(name)) throw new Error(`Circle: ${circle(path.slice(path.indexOf(name)))}`)
    const { days, after } = tasks[name]
    const start = Math.max(0, ...after.map((other) => endOf(other, [...path, name])))
    ends.set(name, start + days)
    return start + days
  }
  const days = Math.max(0, ...names.map((name) => endOf(name)))

  function latestEnd(name) {
    if (!latest.has(name)) {
      const waiting = names.filter((other) => tasks[other].after.includes(name))
      latest.set(name, Math.min(days, ...waiting.map((other) => latestEnd(other) - tasks[other].days)))
    }
    return latest.get(name)
  }

  const result = {}
  for (const name of names) {
    const end = endOf(name)
    result[name] = { start: end - tasks[name].days, end, slack: latestEnd(name) - end }
  }
  const critical = names
    .filter((name) => result[name].slack === 0)
    .sort((a, b) => result[a].start - result[b].start || a.localeCompare(b))
  return { days, tasks: result, critical }
}
```

## Challenge: honest_forecast

Write `forecast({ remaining, history, runs, random, maxWeeks = 500 })`. `history` is a list of how many things were finished in each past week. `random()` gives a number from 0 up to, but not including, 1.

Play the project `runs` times. In each run, draw one week from `history` after the other, subtract it from `remaining`, and count the weeks until nothing is left. For each week drawn, call `random()` exactly once, and take `history[Math.floor(random() * history.length)]`.

Return `{ likely, safe, chanceBy }`:

- `likely`: the number of weeks in which at least 50 % of the runs are finished, and `safe`: at least 85 %
- `chanceBy(weeks)`: how many of the runs are finished after that many weeks, in whole percent

If `history` is empty or contains only zeros, throw `new Error('Nothing was ever finished')`. If nothing remains, everything takes 0 weeks. A run that isn't over after `maxWeeks` stops and counts as `maxWeeks`.

**▶ Run Tests** rolls the dice, with prepared ones too.

```hint
First collect the weeks of all runs in an array, and sort it by number.
---
"At least 50 % are finished": with 10 sorted runs it's the 5th, so index 4. In general: `sorted[Math.ceil(runs * 0.5) - 1]`.
---
`Math.ceil(100 * 0.85)` can go wrong when the product is a tiny bit too large, so subtract `1e-9` first. Round `chanceBy` with `Math.round`.
```

```challenge
function forecast({ remaining, history, runs, random, maxWeeks = 500 }) {
  const mean = history.reduce((sum, n) => sum + n, 0) / history.length
  const weeks = Math.ceil(remaining / mean)
  return { likely: weeks, safe: weeks, chanceBy: (n) => (n >= weeks ? 100 : 0) }
}
```

```test
const dice = (...values) => { let i = 0; const roll = () => { roll.count++; return values[i++ % values.length] }; roll.count = 0; return roll }, seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296 }
const steady = forecast({ remaining: 10, history: [2], runs: 7, random: seeded(1) })
assert steady.likely === 5 && steady.safe === 5 && steady.chanceBy(4) === 0 && steady.chanceBy(5) === 100
const roll = dice(0, 0.5, 0.999, 0.5), small = forecast({ remaining: 4, history: [1, 3], runs: 2, random: roll })
assert small.likely === 2 && small.safe === 2 && roll.count === 4 && forecast({ remaining: 4, history: [1, 3], runs: 2, random: dice(0, 0, 0, 0, 0.5, 0.5) }).safe === 4 && forecast({ remaining: 4, history: [1, 3], runs: 2, random: dice(0, 0, 0, 0, 0.5, 0.5) }).chanceBy(2) === 50
const real = forecast({ remaining: 24, history: [3, 5, 2, 0, 4, 6, 3], runs: 4000, random: seeded(42) })
assert real.likely === 8 && real.safe >= 9 && real.safe <= 10 && real.chanceBy(real.safe) >= 85 && real.chanceBy(real.safe - 1) < 85 && real.chanceBy(3) === 0
const many = dice(...Array.from({ length: 100 }, (_, i) => (i < 85 ? 0.9 : 0)).flatMap((v) => (v ? [v] : [0, 0]))), exact = forecast({ remaining: 2, history: [1, 2], runs: 100, random: many })
assert exact.safe === 1 && exact.chanceBy(1) === 85 && exact.chanceBy(2) === 100
const fails = (history) => { try { forecast({ remaining: 5, history, runs: 5, random: () => 0 }); return 'no error' } catch (error) { return error.message } }, idle = forecast({ remaining: 0, history: [1], runs: 5, random: () => 0 })
assert fails([]) === 'Nothing was ever finished' && fails([0, 0]) === 'Nothing was ever finished' && idle.safe === 0 && idle.chanceBy(0) === 100 && forecast({ remaining: 5, history: [0, 1], runs: 3, random: () => 0, maxWeeks: 20 }).likely === 20
```

```solution
function forecast({ remaining, history, runs, random, maxWeeks = 500 }) {
  if (!history.some((done) => done > 0)) throw new Error('Nothing was ever finished')

  function play() {
    let left = remaining
    let weeks = 0
    while (left > 0 && weeks < maxWeeks) {
      left -= history[Math.floor(random() * history.length)]
      weeks += 1
    }
    return weeks
  }
  const results = Array.from({ length: runs }, play).sort((a, b) => a - b)
  const atLeast = (share) => results[Math.ceil(runs * share - 1e-9) - 1]

  return {
    likely: atLeast(0.5),
    safe: atLeast(0.85),
    chanceBy: (weeks) => Math.round((100 * results.filter((one) => one <= weeks).length) / runs),
  }
}
```

## Challenge: what_first

Write `chooseOrder(jobs, { weeks })`. A job is `{ name, valuePerWeek, weeks, needs }`, where `needs` is a list of names of jobs that have to be done before, and may be missing. One team works on one job after the other.

Build the order step by step. At each step, look at the jobs that aren't done yet and whose `needs` are done, and that still fit into the remaining `weeks`. Rank them, and take the best:

- The rank is `valuePerWeek / weeks`.
- But a job may be worth little itself, and open the door to something valuable. So the rank of a job is the largest of its own value and that of the **bundles** it starts: for each job that isn't done and isn't free yet, take it together with everything it still needs, directly or not. If this job is one of them, and the whole bundle fits into the remaining time, the bundle's rank is the sum of all values divided by the sum of all weeks.
- With equal ranks, the job that comes first in `jobs` is taken.

Return `{ order, earned, left }`: the names in order, the value earned until the end of `weeks` (each job earns `valuePerWeek` for each week **after** it's finished), and the names of the jobs that weren't done, in the order of `jobs`.

**▶ Run Tests** fills several quarters.

```hint
Write `bundle(job)`: the set of all jobs that aren't done and are needed for `job`, itself included. A function that calls itself for each of `needs`.
---
In each round: `free` are the jobs whose needs are all done. For each free job collect the ranks: its own, if it fits, and those of all bundles that contain it and fit. A free job that has neither isn't a candidate.
---
If a bundle fits, each of its jobs fits too, so you may take the free job of the best bundle. Compare with `>` and not `>=`, and the first one stays.
```

```challenge
function chooseOrder(jobs, { weeks }) {
  const sorted = [...jobs].sort((a, b) => b.valuePerWeek - a.valuePerWeek)
  return { order: sorted.map((job) => job.name), earned: 0, left: [] }
}
```

```test
const j = (name, valuePerWeek, weeks, ...needs) => (needs.length ? { name, valuePerWeek, weeks, needs } : { name, valuePerWeek, weeks }), show = (jobs, weeks) => { const r = chooseOrder(jobs, { weeks }); return `${r.order.join()} ${r.earned} ${r.left.join()}` }
assert show([j('report', 8, 8), j('mail', 5, 1), j('search', 9, 3)], 12) === 'mail,search,report 127 '
assert show([j('report', 8, 8), j('mail', 5, 1), j('search', 9, 3)], 6) === 'mail,search 43 report'
assert show([j('nice', 4, 2), j('base', 0, 1), j('gold', 30, 2, 'base')], 10) === 'base,gold,nice 230 ' && show([j('nice', 4, 2), j('base', 0, 1), j('gold', 30, 2, 'base')], 2) === 'nice 0 base,gold'
assert show([j('c', 50, 1, 'b'), j('b', 1, 1, 'a'), j('x', 10, 1), j('a', 1, 1)], 5) === 'a,b,c,x 117 ' && show([j('one', 2, 1), j('two', 2, 1)], 2) === 'one,two 2 '
assert show([j('top', 90, 1, 'left', 'right'), j('right', 1, 1), j('left', 1, 1), j('mid', 20, 1)], 4) === 'right,left,top,mid 95 ' && show([], 5) === ' 0 ' && show([j('big', 9, 9)], 3) === ' 0 big'
```

```solution
function chooseOrder(jobs, { weeks }) {
  const byName = new Map(jobs.map((job) => [job.name, job]))
  const done = new Set()
  const order = []
  let time = 0
  let earned = 0

  const isFree = (job) => (job.needs ?? []).every((name) => done.has(name))
  const total = (list, key) => list.reduce((sum, job) => sum + job[key], 0)
  const fits = (list) => time + total(list, 'weeks') <= weeks
  const rank = (list) => total(list, 'valuePerWeek') / total(list, 'weeks')
  function bundle(job, found = new Set()) {
    if (done.has(job.name) || found.has(job)) return found
    found.add(job)
    for (const name of job.needs ?? []) bundle(byName.get(name), found)
    return found
  }

  while (true) {
    const waiting = jobs.filter((job) => !done.has(job.name))
    // A free job is a bundle of one, so it needs no rule of its own.
    const bundles = waiting.map((job) => [...bundle(job)]).filter(fits)
    let best = null
    for (const job of waiting.filter(isFree)) {
      const ranks = bundles.filter((list) => list.includes(job)).map(rank)
      if (ranks.length === 0) continue
      const value = Math.max(...ranks)
      if (best === null || value > best.value) best = { job, value }
    }
    if (best === null) break

    done.add(best.job.name)
    order.push(best.job.name)
    time += best.job.weeks
    earned += best.job.valuePerWeek * (weeks - time)
  }
  return { order, earned, left: jobs.filter((job) => !done.has(job.name)).map((job) => job.name) }
}
```
