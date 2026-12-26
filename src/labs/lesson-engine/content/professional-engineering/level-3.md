---
series: professional-engineering
level: 3
title: Working in a Team
lang: javascript
---

# Working in a Team

Five good programmers can be slower than two. They wait for one another, solve the same problem twice, and each of them owns a part that nobody else understands.

None of that is about talent. It's about how the work flows, and you can see it in data that every team already has: who changed what, when it was merged, and when it reached the users.

## Your program looks like your team

In 1967 Melvin Conway wrote that organisations build systems which copy the way they talk to each other. Three teams that work on a compiler produce a compiler in three stages.

There's a simple reason. Inside a team, a change costs a word across the table. Between teams it costs a meeting. So the borders between teams turn into borders in the code, whether they make sense there or not.

How many teams does a feature need? Here are two ways to divide the same nine people:

```javascript
const byTechnology = { pages: 'web team', api: 'server team', tables: 'database team' }
const byTopic = { pages: 'checkout team', api: 'checkout team', tables: 'checkout team' }

const feature = { name: 'pay by invoice', touches: ['pages', 'api', 'tables'] }
for (const [label, owner] of [['by technology', byTechnology], ['by topic', byTopic]]) {
  const teams = [...new Set(feature.touches.map((part) => owner[part]))]
  console.log(`${label}: ${teams.length} team(s), ${teams.length - 1} handover(s): ${teams.join(' -> ')}`)
}
```

```output
by technology: 3 team(s), 2 handover(s): web team -> server team -> database team
by topic: 1 team(s), 0 handover(s): checkout team
```

Every handover is a queue. The server team has other work, so the feature waits. That's why many companies build teams around a **topic**, with everyone in them who is needed to finish something. Other teams exist to make their life easier, for example with tools and servers that work without a request.

If you want a different architecture, look at the teams first. Code that is supposed to be separate, but is written by the same three people in the same week, grows together again.

```check
Two teams work on one module, and get in each other's way all the time. What is the most lasting cure?
- [ ] A weekly meeting :: It makes the pain bearable, and it costs an hour from everybody, for ever.
- [x] Split the module along the border between the two topics, and give each team one part :: Now the border in the code and the border between the people fit. Most changes need only one team.
- [ ] A rule that only one team may change it at a time :: Then one of them always waits.
```

## Small pieces travel fast

A change of 900 lines waits for days until somebody finds the time to read it. Then they write "looks good", because nobody can judge 900 lines. What does the waiting cost?

```javascript
const changes = [
  { lines: 40, writingHours: 2, waitingHours: 1, comments: 3 },
  { lines: 60, writingHours: 3, waitingHours: 2, comments: 4 },
  { lines: 900, writingHours: 30, waitingHours: 50, comments: 2 },
]
for (const { lines, writingHours, waitingHours, comments } of changes) {
  const share = Math.round((100 * waitingHours) / (writingHours + waitingHours))
  console.log(`${lines} lines: ${share} % of the time is waiting, ${(comments / lines * 100).toFixed(1)} comments per 100 lines`)
}
```

```output
40 lines: 33 % of the time is waiting, 7.5 comments per 100 lines
60 lines: 40 % of the time is waiting, 6.7 comments per 100 lines
900 lines: 63 % of the time is waiting, 0.2 comments per 100 lines
```

In the large change almost nothing was found. Not because it was so good. The reader gave up.

So split the work, so that each piece can be read in a quarter of an hour: first clean up without changing what it does, then the new table, then the logic, then the page. And treat **reading as urgent**. Somebody who answers a review within two hours unblocks a colleague, and that's usually worth more than their own next line.

What a reviewer is for, in this order: does it solve the right problem, is it correct on the edges, will the next person understand it? Spaces and quotation marks are a job for a tool. And write what you mean: "**Must**: this loses the order if the payment fails" is different from "Just an idea: a shorter name?"

## Four numbers

The DORA research group has studied thousands of teams since 2014. Four measures come up again and again:

| Measure | Question |
|---|---|
| **Deployment frequency** | How often does something new reach the users? |
| **Lead time for changes** | How long from the commit to the users? |
| **Change failure rate** | How many deployments cause a failure that needs a repair? |
| **Recovery time** | How long until such a failure is over? |

The first two are about speed, and the last two about stability. The surprise in their data: teams that are good at one are mostly good at the other. That fits the lesson so far. Small changes are quick to read, easy to understand when they fail, and easy to take back.

Use the **median** for times, not the average. Why?

```javascript
const leadHours = [3, 4, 4, 5, 6, 400]
const mean = leadHours.reduce((sum, h) => sum + h, 0) / leadHours.length
const sorted = [...leadHours].sort((a, b) => a - b)
const middle = sorted.length / 2
const median = (sorted[middle - 1] + sorted[middle]) / 2
console.log(`mean ${mean.toFixed(1)} h, median ${median} h`)
```

```output
mean 70.3 h, median 4.5 h
```

One change that was forgotten over the holidays, and the average tells a story about a team that doesn't exist.

A warning. As soon as a number becomes a **goal**, people make the number look good. Count deployments, and you get many empty ones. Use such numbers to find out where it gets stuck, never to compare people.

```check
Your team's recovery time is good, but every fourth deployment causes a failure. What would you try first?
- [ ] Deploy only once a month :: Then each deployment carries a month of changes. It fails just as often, and it's harder to find out why.
- [x] Smaller changes, and an automatic check for what broke the last few times :: You attack the cause, and keep the speed.
- [ ] A manager signs off each deployment :: The research found that this kind of approval makes teams slower and not safer.
```

## Nobody should be irreplaceable

Imagine one person wins the lottery tomorrow. Which part of the system can nobody else repair? The number of people who would have to leave before that happens is called the **bus factor**, or more kindly the lottery factor. For many parts of many systems it is 1.

You raise it by letting people work where they aren't experts yet: read reviews in turns, pair on difficult things, and let the second-best person do the job while the best one helps. It's slower this week.

**Common mistakes:**

- **Starting more to be faster.** Five half-finished things help nobody. Finish one.
- **Criticising the person.** "Why did you do that?" makes people defend themselves. "What happens here if the list is empty?" makes them look.
- **Knowledge in private messages.** The next person with that question can't search there.

**Debug tip:** if work is slow, follow **one** change from the idea to the user, and note each time it waits. You will find days of waiting, and hours of work.

## Challenge: team_health_monitor

A single bad week means nothing. Write `createTeamHealthMonitor(limits)`, which looks at the last weeks. `limits` looks like this: `{ reviewHours: { warning: 24, critical: 48 }, … }`. Values up to and including `warning` are healthy, above it `'warning'`, and above `critical` `'critical'`. Higher is always worse.

- `recordMetric(metric, value)`: one value for each week. An unknown metric throws `new Error('Unknown metric: <metric>')`.
- `score()` returns `{ overall, metrics, issues }`:
  - `metrics`: for each metric in `limits` that has values, `{ median, status, trend }`. The median is that of the last 4 values (or of fewer, if there are fewer). The status follows from the median.
  - `trend`: `'worse'` if the newest value is more than 20 % above the median, `'better'` if it's more than 20 % below, otherwise `'steady'`
  - `overall`: the worst status, or `'unknown'` if there are no values at all
  - `issues`: a text for each metric that isn't healthy, or is healthy with the trend `'worse'`: `'reviewHours: critical (median 50)'`, or `'reviewHours: healthy, but getting worse'`. In the order of `limits`.

**▶ Run Tests** watches a team for some weeks.

```hint
The median of an even number of values is the mean of the two in the middle. Sort a **copy** with `(a, b) => a - b`.
---
Rank the statuses with a list: `['healthy', 'warning', 'critical']`. The worst is the one with the largest `indexOf`.
---
Keep a list of values for each metric, and use `values.slice(-4)`. Trend: compare `values.at(-1)` with `median * 1.2` and `median * 0.8`.
```

```challenge
function createTeamHealthMonitor(limits) {
  const latest = {}
  return {
    recordMetric(metric, value) { latest[metric] = value },
    score() {
      return { overall: 'healthy', metrics: {}, issues: [] }
    },
  }
}
```

```test
const limits = { reviewHours: { warning: 24, critical: 48 }, alertsPerWeek: { warning: 5, critical: 15 } }
const run = (data) => { const m = createTeamHealthMonitor(limits); for (const [name, values] of Object.entries(data)) values.forEach((v) => m.recordMetric(name, v)); return m.score() }
assert JSON.stringify(run({})) === '{"overall":"unknown","metrics":{},"issues":[]}' && JSON.stringify(run({ reviewHours: [24] })) === '{"overall":"healthy","metrics":{"reviewHours":{"median":24,"status":"healthy","trend":"steady"}},"issues":[]}'
const spike = run({ reviewHours: [10, 10, 10, 100] })
assert spike.overall === 'healthy' && spike.metrics.reviewHours.median === 10 && spike.metrics.reviewHours.trend === 'worse' && spike.issues.join() === 'reviewHours: healthy, but getting worse'
const both = run({ alertsPerWeek: [6, 7, 5], reviewHours: [500, 500, 40, 50, 60, 9] })
assert both.overall === 'warning' && both.metrics.reviewHours.median === 45 && both.metrics.reviewHours.trend === 'better' && both.issues.join('|') === 'reviewHours: warning (median 45)|alertsPerWeek: warning (median 6)'
const edge = run({ reviewHours: [48], alertsPerWeek: [100, 16, 9, 15.5] })
assert edge.metrics.reviewHours.status === 'warning' && edge.overall === 'critical' && edge.metrics.alertsPerWeek.median === 15.75 && edge.issues[1] === 'alertsPerWeek: critical (median 15.75)'
const steady = run({ reviewHours: [10, 10, 12], alertsPerWeek: [10, 10, 10, 8] }), unknown = (name) => { try { createTeamHealthMonitor(limits).recordMetric(name, 1); return 'no error' } catch (error) { return error.message } }
assert steady.metrics.reviewHours.trend === 'steady' && steady.metrics.alertsPerWeek.trend === 'steady' && unknown('lines') === 'Unknown metric: lines' && unknown('constructor') === 'Unknown metric: constructor'
```

```solution
function createTeamHealthMonitor(limits) {
  const RANKS = ['healthy', 'warning', 'critical']
  const history = new Map(Object.keys(limits).map((metric) => [metric, []]))

  function median(values) {
    const sorted = [...values].sort((a, b) => a - b)
    const middle = Math.floor(sorted.length / 2)
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
  }
  function judge(metric, values) {
    const typical = median(values.slice(-4))
    const newest = values.at(-1)
    const { warning, critical } = limits[metric]
    return {
      median: typical,
      status: typical > critical ? 'critical' : typical > warning ? 'warning' : 'healthy',
      trend: newest > typical * 1.2 ? 'worse' : newest < typical * 0.8 ? 'better' : 'steady',
    }
  }

  return {
    recordMetric(metric, value) {
      if (!history.has(metric)) throw new Error(`Unknown metric: ${metric}`)
      history.get(metric).push(value)
    },

    score() {
      const metrics = {}
      const issues = []
      let worst = -1
      for (const [metric, values] of history) {
        if (values.length === 0) continue
        const result = judge(metric, values)
        metrics[metric] = result
        worst = Math.max(worst, RANKS.indexOf(result.status))
        if (result.status !== 'healthy') issues.push(`${metric}: ${result.status} (median ${result.median})`)
        else if (result.trend === 'worse') issues.push(`${metric}: healthy, but getting worse`)
      }
      return { overall: RANKS[worst] ?? 'unknown', metrics, issues }
    },
  }
}
```

## Challenge: four_numbers

Write `deliveryNumbers(deployments, { from, to })`. All times are in hours. A deployment looks like this:

```text
{ at: 100, commits: [80, 95], failed: true, restoredAt: 102 }
```

`commits` holds the time of each commit in it. `restoredAt` is there only if `failed` is true, and missing if the failure isn't over yet.

Count the deployments with `from <= at < to`, and return:

- `perWeek`: deployments for each 168 hours, rounded to one decimal
- `leadTime`: the median time from **each commit** to its deployment. A deployment with 5 commits counts 5 times.
- `failureRate`: failed deployments in whole percent
- `recoveryTime`: the median time from a failed deployment to its `restoredAt`. Those that aren't over yet are left out here.
- `stillBroken`: how many failures aren't over at the time `to`. That includes those with a `restoredAt` of `to` or later. (Their recovery time does count above, because it's known.)

Medians are rounded to one decimal. If there is nothing to measure, `leadTime`, `failureRate` and `recoveryTime` are `null`, and `perWeek` is 0.

**▶ Run Tests** measures several teams.

```hint
First filter the deployments. After that, everything is a list and a median.
---
All lead times: `inPeriod.flatMap(({ at, commits }) => commits.map((commit) => at - commit))`.
---
`restoredAt` can be 0, in theory, so compare with `undefined` and not with `!`. Still broken: `failed && (restoredAt === undefined || restoredAt >= to)`.
```

```challenge
function deliveryNumbers(deployments, { from, to }) {
  const leads = deployments.map(({ at, commits }) => at - commits[0])
  return {
    perWeek: deployments.length,
    leadTime: leads.reduce((sum, h) => sum + h, 0) / leads.length,
    failureRate: 0,
    recoveryTime: null,
    stillBroken: 0,
  }
}
```

```test
const d = (at, commits, more) => ({ at, commits, ...more }), week = { from: 0, to: 168 }
const team = [d(10, [8, 4]), d(50, [47, 46, 45], { failed: true, restoredAt: 52 }), d(100, [0]), d(160, [159], { failed: true, restoredAt: 161 })]
assert JSON.stringify(deliveryNumbers(team, week)) === '{"perWeek":4,"leadTime":4,"failureRate":50,"recoveryTime":1.5,"stillBroken":0}'
assert JSON.stringify(deliveryNumbers([], week)) === '{"perWeek":0,"leadTime":null,"failureRate":null,"recoveryTime":null,"stillBroken":0}' && JSON.stringify(deliveryNumbers([d(5, [])], week)) === '{"perWeek":1,"leadTime":null,"failureRate":0,"recoveryTime":null,"stillBroken":0}'
assert deliveryNumbers([], week).failureRate === null && deliveryNumbers([], week).leadTime === null
const edges = deliveryNumbers([d(0, [-3]), d(168, [0]), d(-1, [-50])], week), month = deliveryNumbers([d(1, [0]), d(2, [0]), d(3, [0])], { from: 0, to: 672 })
assert edges.perWeek === 1 && edges.leadTime === 3 && month.perWeek === 0.8 && month.leadTime === 2
const open = deliveryNumbers([d(1, [0], { failed: true }), d(2, [0], { failed: true, restoredAt: 168 }), d(3, [0], { failed: true, restoredAt: 9 })], week)
assert open.stillBroken === 2 && open.recoveryTime === 86 && open.failureRate === 100 && deliveryNumbers([d(1, [0], { failed: true }), d(2, [0]), d(3, [0.75])], week).failureRate === 33
```

```solution
function deliveryNumbers(deployments, { from, to }) {
  const WEEK = 168
  const round = (number) => Math.round(number * 10) / 10
  function median(values) {
    if (values.length === 0) return null
    const sorted = [...values].sort((a, b) => a - b)
    const middle = Math.floor(sorted.length / 2)
    return round(sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2)
  }

  const inPeriod = deployments.filter(({ at }) => at >= from && at < to)
  const failures = inPeriod.filter(({ failed }) => failed)
  const isOver = ({ restoredAt }) => restoredAt !== undefined

  return {
    perWeek: round(inPeriod.length / ((to - from) / WEEK)),
    leadTime: median(inPeriod.flatMap(({ at, commits }) => commits.map((commit) => at - commit))),
    failureRate: inPeriod.length ? Math.round((100 * failures.length) / inPeriod.length) : null,
    recoveryTime: median(failures.filter(isOver).map(({ at, restoredAt }) => restoredAt - at)),
    stillBroken: failures.filter((one) => !isOver(one) || one.restoredAt >= to).length,
  }
}
```

## Challenge: choose_reviewers

Who should read a change? Write `chooseReviewers({ files, author, owners, teams, load, history })`.

- `owners` is a list of `[pattern, team]`, like GitHub's file `CODEOWNERS`: for each file, the **last** pattern that fits decides. A pattern that ends in `/` fits everything in that folder, `*` fits every file, `*.sql` every file with that ending in any folder, and anything else is an exact path.
- `teams` is an object from team to a list of names. `load` is an object from name to the number of reviews that the person has open. Someone who isn't in it has 0.
- `history` is an object from file to the list of people who have changed it before.

Return `{ required, learner, unowned }`:

- `required`: for each team that owns a changed file, one person: not the author, with the smallest load, and the first in the team's list if there are several. In the order in which the teams first appear in `files`. Somebody who has been chosen already for another team is taken again if they are in this team too, because one person is enough for both. A team without anyone available gives no one.
- `learner`: somebody to spread the knowledge: from the teams that own the files, the person with the smallest load who has changed **none** of the files, and is neither the author nor in `required`. With the same load, the first in the order of the teams above. `null` if there is no one.
- `unowned`: the files without an owner, in order

**▶ Run Tests** hands out reviews.

```hint
Write `fits(pattern, file)` first, with four cases. Then `ownerOf(file)`: `owners.findLast(([pattern]) => fits(pattern, file))?.[1]`.
---
The teams, in order and without repeats: `[...new Set(files.map(ownerOf).filter(Boolean))]`.
---
`const lightest = (people) => people.reduce((best, one) => …, undefined)`, or a sort by load, which is stable. It's used for both `required` and `learner`.
```

```challenge
function chooseReviewers({ files, author, owners, teams, load, history }) {
  const everyone = Object.values(teams).flat()
  return { required: [everyone[0]], learner: null, unowned: [] }
}
```

```test
const teams = { shop: ['Ada', 'Bo', 'Cy'], data: ['Di', 'Bo'], web: ['Ed'] }, owners = [['src/', 'shop'], ['*.sql', 'data'], ['src/web/', 'web'], ['README.md', 'web']]
const choose = (files, more = {}) => chooseReviewers({ files, author: 'Zoe', owners, teams, load: {}, history: {}, ...more })
assert JSON.stringify(choose(['src/cart.js'])) === '{"required":["Ada"],"learner":"Bo","unowned":[]}' && choose(['src/cart.js'], { author: 'Ada' }).required.join() === 'Bo' && choose(['src/cart.js'], { load: { Ada: 2, Bo: 2, Cy: 1 } }).required.join() === 'Cy'
assert choose(['src/db/a.sql']).required.join() === 'Di' && choose(['src/web/x.js']).required.join() === 'Ed' && choose(['src/web/x.sql']).required.join() === 'Ed' && choose(['srcs/a.js', 'docs/README.md', 'README.md', 'a.sqlx', 'lib/src/a.js']).unowned.join() === 'srcs/a.js,docs/README.md,a.sqlx,lib/src/a.js'
assert choose(['b.sql', 'src/a.js']).required.join() === 'Di,Ada' && choose(['src/a.js', 'b.sql'], { load: { Ada: 9, Cy: 9, Di: 0 } }).required.join() === 'Bo' && choose(['src/web/x.js'], { author: 'Ed' }).required.length === 0
const known = choose(['src/a.js', 'src/b.js'], { history: { 'src/a.js': ['Bo'], 'src/other.js': ['Cy'] } }), light = choose(['src/a.js', 'x.sql'], { load: { Bo: 3, Cy: 2, Ada: 0, Di: 1 }, author: 'Di' })
assert known.learner === 'Cy' && light.required.join() === 'Ada,Bo' && light.learner === 'Cy' && choose(['src/web/x.js']).learner === null
assert chooseReviewers({ files: ['a.txt', 'src/x'], author: 'Zoe', owners: [['src/', 'shop'], ['*', 'data']], teams, load: {}, history: {} }).required.join() === 'Di' && JSON.stringify(choose([])) === '{"required":[],"learner":null,"unowned":[]}'
```

```solution
function chooseReviewers({ files, author, owners, teams, load, history }) {
  function fits(pattern, file) {
    if (pattern === '*') return true
    if (pattern.startsWith('*')) return file.endsWith(pattern.slice(1))
    if (pattern.endsWith('/')) return file.startsWith(pattern)
    return file === pattern
  }
  const ownerOf = (file) => owners.findLast(([pattern]) => fits(pattern, file))?.[1]
  const loadOf = (person) => load[person] ?? 0
  const lightest = (people) => [...people].sort((a, b) => loadOf(a) - loadOf(b))[0]

  const owning = [...new Set(files.map(ownerOf).filter(Boolean))]
  const required = []
  for (const team of owning) {
    if (teams[team].some((person) => required.includes(person))) continue
    const person = lightest(teams[team].filter((one) => one !== author))
    if (person) required.push(person)
  }

  const experienced = new Set(files.flatMap((file) => history[file] ?? []))
  const others = owning.flatMap((team) => teams[team])
    .filter((person) => person !== author && !required.includes(person) && !experienced.has(person))

  return { required, learner: lightest(others) ?? null, unowned: files.filter((file) => !ownerOf(file)) }
}
```
