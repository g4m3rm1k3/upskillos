---
series: software-architecture
level: 0
title: What Architecture Is
lang: javascript
---

# What Architecture Is

Software architecture is the set of decisions that are **hard to reverse**. Every system has an architecture — the question is whether it was chosen deliberately or accumulated by accident. Martin Fowler describes architecture as "the important stuff — whatever that is." The key is: architectural decisions affect quality attributes (performance, reliability, scalability) and changing them later requires large-scale restructuring. Implementation decisions (which library, how to name variables) can be refactored cheaply. By the end of this lesson you will understand what makes a decision architectural, which quality attributes drive architecture, and how to reason about structural trade-offs.

## Architectural Decisions vs Implementation Decisions

```javascript
function classifyDecisions() {
  const decisions = [
    {
      decision: 'Monolith vs microservices',
      type: 'architectural',
      why: 'Affects deployment, scalability, reliability; expensive to reverse',
      costToReverse: 'high',
    },
    {
      decision: 'Synchronous HTTP vs async message queue',
      type: 'architectural',
      why: 'Changes how components couple, affects reliability and latency model',
      costToReverse: 'high',
    },
    {
      decision: 'SQL vs document store',
      type: 'architectural',
      why: 'Affects query model, transactions, schema evolution — hard to migrate',
      costToReverse: 'high',
    },
    {
      decision: 'Which HTTP library to use',
      type: 'implementation',
      why: 'Swappable behind an abstraction; one week to migrate',
      costToReverse: 'low',
    },
    {
      decision: 'Variable naming convention',
      type: 'implementation',
      why: 'Automated refactoring, no structural change',
      costToReverse: 'low',
    },
    {
      decision: 'Which logging library',
      type: 'implementation',
      why: 'Not visible across system boundaries; easy to replace',
      costToReverse: 'low',
    },
  ]

  console.log('=== Architectural vs Implementation Decisions ===\n')
  for (const d of decisions) {
    console.log(`[${d.type.toUpperCase()}] ${d.decision}`)
    console.log(`  Reversal cost: ${d.costToReverse}`)
    console.log(`  Why: ${d.why}`)
  }
}

classifyDecisions()
```

```output
=== Architectural vs Implementation Decisions ===

[ARCHITECTURAL] Monolith vs microservices
  Reversal cost: high
  Why: Affects deployment, scalability, reliability; expensive to reverse
[ARCHITECTURAL] Synchronous HTTP vs async message queue
  Reversal cost: high
  Why: Changes how components couple, affects reliability and latency model
[ARCHITECTURAL] SQL vs document store
  Reversal cost: high
  Why: Affects query model, transactions, schema evolution — hard to migrate
[IMPLEMENTATION] Which HTTP library to use
  Reversal cost: low
  Why: Swappable behind an abstraction; one week to migrate
[IMPLEMENTATION] Variable naming convention
  Reversal cost: low
  Why: Automated refactoring, no structural change
[IMPLEMENTATION] Which logging library
  Reversal cost: low
  Why: Not visible across system boundaries; easy to replace
```

**CS lens:** The distinction is about **coupling**. An architectural decision couples many components to a shared assumption — changing it requires changing all of them simultaneously. An implementation decision is local — it can be changed without affecting the interface. This is why architectural decisions have high reversal cost: the coupling spreads through the entire system.

## Quality Attributes — What Architecture Optimises For

Architecture decisions are driven by quality attributes — the properties of how a system behaves under load, change, and failure.

```javascript
function demonstrateTradeoffs() {
  // A monolith vs microservices example: no architecture wins on all attributes
  const architectures = {
    monolith: {
      performance:    'high',   // in-process calls, no network hops
      reliability:    'medium', // one process failing takes down everything
      deployability:  'low',    // deploy entire system for any change
      maintainability:'medium', // easier to understand but can become a big ball of mud
      scalability:    'low',    // scale entire app, cannot scale components independently
    },
    microservices: {
      performance:    'medium', // network hops between services add latency
      reliability:    'high',   // one service fails, others can continue
      deployability:  'high',   // deploy each service independently
      maintainability:'low',    // distributed debugging, service contracts, versioning
      scalability:    'high',   // scale individual services independently
    },
  }

  const attributes = ['performance', 'reliability', 'deployability', 'maintainability', 'scalability']
  const rank = { low: 0, medium: 1, high: 2 }

  console.log('Quality Attribute Comparison:\n')
  console.log('Attribute'.padEnd(20), 'Monolith'.padEnd(12), 'Microservices')
  console.log('-'.repeat(50))
  for (const attr of attributes) {
    const mono  = architectures.monolith[attr]
    const micro = architectures.microservices[attr]
    const better = rank[mono] > rank[micro] ? '← monolith wins'
                 : rank[micro] > rank[mono] ? '→ microservices win' : ''
    console.log(attr.padEnd(20), mono.padEnd(12), micro.padEnd(8), better)
  }
  console.log('\nConclusion: choose based on which attributes YOUR system needs most')
}

demonstrateTradeoffs()
```

```output
Quality Attribute Comparison:

Attribute            Monolith     Microservices
--------------------------------------------------
performance          high         medium   ← monolith wins
reliability          medium       high     → microservices win
deployability        low          high     → microservices win
maintainability      medium       low      ← monolith wins
scalability          low          high     → microservices win

Conclusion: choose based on which attributes YOUR system needs most
```

**SE lens:** The most common architectural mistake is choosing a pattern because it is fashionable rather than because it fits the system's actual quality attribute requirements. Netflix, Amazon, and Google switched to microservices because they had specific scalability and deployability requirements at massive scale. A startup with 5 engineers and 1000 users almost certainly has different requirements. "What problem are we solving?" must precede "which architecture should we use?"

## The Architecture Description

A useful architecture record answers three questions:

```javascript
function createArchitectureRecord(decision) {
  // Architecture Decision Record (ADR) — lightweight documentation pattern
  return {
    title: decision.title,
    status: decision.status,        // proposed | accepted | deprecated | superseded
    context: decision.context,      // why this decision needs to be made
    decision_text: decision.text,   // what we decided
    consequences: decision.consequences,  // what changes, what gets harder
    alternatives: decision.alternatives,  // what else was considered and why rejected
  }
}

const adr = createArchitectureRecord({
  title: 'ADR-001: Use a shared relational database',
  status: 'accepted',
  context: 'We have 3 services that share user and order data. Need to decide whether each service owns its own database or all services share one.',
  text: 'All three services will share a single PostgreSQL database. Each service gets its own schema.',
  consequences: [
    'Simpler to operate — one database to manage',
    'Joins across service data are possible',
    'Services cannot be deployed or scaled independently of each other — all couple to the same DB',
    'Schema changes require coordinating across all teams',
  ],
  alternatives: [
    { name: 'Database per service', rejectedBecause: 'Too complex to operate for our current team size; cross-service queries would require service calls' },
    { name: 'Event sourcing', rejectedBecause: 'Steep learning curve; overkill for current requirements' },
  ],
})

console.log(`\n${adr.title} [${adr.status}]`)
console.log(`\nContext: ${adr.context}`)
console.log(`\nDecision: ${adr.decision_text}`)
console.log('\nConsequences:')
adr.consequences.forEach(c => console.log(`  · ${c}`))
console.log('\nAlternatives rejected:')
adr.alternatives.forEach(a => console.log(`  · ${a.name}: ${a.rejectedBecause}`))
```

```output
ADR-001: Use a shared relational database [accepted]

Context: We have 3 services that share user and order data. Need to decide whether each service owns its own database or all services share one.

Decision: All three services will share a single PostgreSQL database. Each service gets its own schema.

Consequences:
  · Simpler to operate — one database to manage
  · Joins across service data are possible
  · Services cannot be deployed or scaled independently of each other — all couple to the same DB
  · Schema changes require coordinating across all teams

Alternatives rejected:
  · Database per service: Too complex to operate for our current team size; cross-service queries would require service calls
  · Event sourcing: Steep learning curve; overkill for current requirements
```

**SE lens:** Architecture Decision Records (ADRs) are the most important documentation a software team can write — not because they explain what the system does, but because they explain **why it is the way it is**. A year after a decision, the team will forget the alternatives considered. ADRs prevent the same debates from happening every six months.

```check
Which of these is an **architectural** decision?
- [x] Splitting the system into services that deploy separately :: It shapes deployability, reliability and team structure, and it's expensive to undo.
- [ ] Choosing between a `for` loop and `map` :: Local, cheap to change, invisible from outside one function.
- [ ] Renaming a private helper :: An implementation detail.
```

```check
"The system should be fast" isn't a useful quality requirement. What makes it one?
- [ ] Saying "very fast" :: Still not measurable.
- [x] A scenario with a measure: "under 500 concurrent users, 99% of searches return within 300 ms" :: Now you can design for it and test whether you met it.
- [ ] Picking a fast language :: That's a solution, not a requirement.
```

## Common Mistakes

```javascript
function showCommonMistakes() {
  const mistakes = [
    {
      mistake: 'Resume-driven development',
      example: 'Using Kubernetes and microservices because "it looks good on a resume", not because the system needs it',
      fix: 'Ask: what quality attribute problem does this solve for us specifically?',
    },
    {
      mistake: 'No architecture at all',
      example: 'Never discussing structure; letting every engineer make local decisions that create global incoherence',
      fix: 'Identify the 3-5 significant decisions your system faces and make them deliberately',
    },
    {
      mistake: 'Treating architecture as fixed',
      example: 'Starting with microservices at day 1 before understanding the domain',
      fix: 'Start simple (modular monolith); extract services when you have a proven boundary',
    },
  ]

  for (const { mistake, example, fix } of mistakes) {
    console.log(`Mistake: ${mistake}`)
    console.log(`  Example: ${example}`)
    console.log(`  Fix: ${fix}`)
  }
}

showCommonMistakes()
```

```output
Mistake: Resume-driven development
  Example: Using Kubernetes and microservices because "it looks good on a resume", not because the system needs it
  Fix: Ask: what quality attribute problem does this solve for us specifically?
Mistake: No architecture at all
  Example: Never discussing structure; letting every engineer make local decisions that create global incoherence
  Fix: Identify the 3-5 significant decisions your system faces and make them deliberately
Mistake: Treating architecture as fixed
  Example: Starting with microservices at day 1 before understanding the domain
  Fix: Start simple (modular monolith); extract services when you have a proven boundary
```

## Challenge: architecture_analyser

Classify decisions by whether they are architecturally significant, and say why. `createArchitectureAnalyser()` returns `{ classify, qualityAttributes }`.

`classify(decision)`, where `decision` is `{ name, affects: string[], reversalCost: 'low' | 'medium' | 'high' }`:

- Any other `reversalCost`: throw `Error('Unknown reversal cost: <value>')`.
- `attributes`: the recognised quality attributes in `affects` (`performance`, `reliability`, `scalability`, `maintainability`, `security`, `deployability`, `testability`), in their order in `affects`, without repeats.
- Significant when the reversal cost is `high` or there is at least one attribute.
- Return `{ significant, attributes, reason }`. The reason is `'expensive to reverse'`, `'affects <attributes joined by ", ">'`, both joined by `'; '`, or `'local decision'` when not significant.

`qualityAttributes(decisions)`: the attributes affected by **significant** decisions only, without repeats, in the order of the recognised list above.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Filter `affects` with `QUALITY_ATTRIBUTES.includes(a)`, then `[...new Set(...)]` removes repeats and keeps the first order.
---
Build `reasons` as an array: push `'expensive to reverse'` for high cost, then the `affects ...` text. Empty means not significant.
---
`qualityAttributes` can reuse `classify`, collect into a `Set`, then `QUALITY_ATTRIBUTES.filter((a) => found.has(a))` gives the fixed order.
```

```challenge javascript
function createArchitectureAnalyser() {
  const QUALITY_ATTRIBUTES = ['performance', 'reliability', 'scalability', 'maintainability', 'security', 'deployability', 'testability']
  return {
    classify(decision) {
      return { significant: false, attributes: [], reason: '' }
    },
    qualityAttributes(decisions) {
      return []
    },
  }
}
```

```test
const errorOf = (fn) => { try { fn(); return 'no error' } catch (error) { return error.message } }
const analyser = createArchitectureAnalyser()
const d1 = analyser.classify({ name: 'microservices', affects: ['scalability', 'deployability'], reversalCost: 'high' })
assert d1.significant === true && d1.reason === 'expensive to reverse; affects scalability, deployability' && d1.attributes.join() === 'scalability,deployability'
const d2 = analyser.classify({ name: 'variable naming', affects: ['readability'], reversalCost: 'low' })
assert d2.significant === false && d2.reason === 'local decision' && d2.attributes.length === 0
assert analyser.classify({ name: 'auth', affects: ['security', 'cost', 'security'], reversalCost: 'medium' }).reason === 'affects security' && analyser.classify({ name: 'db', affects: [], reversalCost: 'high' }).reason === 'expensive to reverse'
const attrs = analyser.qualityAttributes([{ name: 'event-driven', affects: ['scalability', 'reliability'], reversalCost: 'high' }, { name: 'logging lib', affects: [], reversalCost: 'low' }, { name: 'sql', affects: ['performance', 'cost'], reversalCost: 'high' }, { name: 'lint', affects: ['readability'], reversalCost: 'medium' }])
assert attrs.join() === 'performance,reliability,scalability'
assert errorOf(() => analyser.classify({ name: 'x', affects: [], reversalCost: 'huge' })) === 'Unknown reversal cost: huge'
```

```solution
function createArchitectureAnalyser() {
  const QUALITY_ATTRIBUTES = ['performance', 'reliability', 'scalability', 'maintainability', 'security', 'deployability', 'testability']
  const COSTS = ['low', 'medium', 'high']

  function classify(decision) {
    if (!COSTS.includes(decision.reversalCost)) throw new Error(`Unknown reversal cost: ${decision.reversalCost}`)
    const attributes = [...new Set(decision.affects.filter((a) => QUALITY_ATTRIBUTES.includes(a)))]
    const reasons = []
    if (decision.reversalCost === 'high') reasons.push('expensive to reverse')
    if (attributes.length > 0) reasons.push(`affects ${attributes.join(', ')}`)
    if (reasons.length === 0) return { significant: false, attributes, reason: 'local decision' }
    return { significant: true, attributes, reason: reasons.join('; ') }
  }

  return {
    classify,
    qualityAttributes(decisions) {
      const found = new Set()
      for (const decision of decisions) {
        const result = classify(decision)
        if (result.significant) result.attributes.forEach((a) => found.add(a))
      }
      return QUALITY_ATTRIBUTES.filter((a) => found.has(a))
    },
  }
}
```

## Challenge: decision_log

Architecture Decision Records (ADRs) are never edited or deleted: a newer decision **supersedes** an old one, so the history of why stays readable. Write `createDecisionLog()`, returning:

- `propose(id, title)`: adds a decision with status `'proposed'`. An existing id: `Error('Decision <id> already exists')`.
- `accept(id)`, `reject(id)`: only from `'proposed'`, else `Error('Decision <id> is <status>')`.
- `supersede(oldId, newId)`: the old one must be `'accepted'` and the new one `'proposed'` (same error otherwise). The old becomes `'superseded'` with `supersededBy: newId`; the new becomes `'accepted'` with `supersedes: oldId`.
- `get(id)`: a **copy** of `{ id, title, status, supersedes, supersededBy }` (both `null` until set). Any method given an unknown id: `Error('No decision <id>')`.
- `current()`: the ids of accepted decisions, in the order proposed.
- `history(id)`: the whole chain the decision belongs to, oldest first: `['ADR-1', 'ADR-4', 'ADR-7']` from any of the three.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep records in a `Map`, and write one `find(id)` helper that throws `No decision ...`; every method starts with it.
---
A small `requireStatus(record, status)` helper throws `Decision <id> is <status>` and keeps the transitions short.
---
`history`: walk back through `supersedes` to the oldest, then forward through `supersededBy`, pushing ids.
```

```challenge javascript
function createDecisionLog() {
  // return { propose, accept, reject, supersede, get, current, history }
}
```

```test
const errorOf = (fn) => { try { fn(); return 'no error' } catch (error) { return error.message } }
const log = createDecisionLog()
log.propose('ADR-1', 'Use PostgreSQL'); log.propose('ADR-2', 'Use GraphQL'); log.accept('ADR-1'); log.reject('ADR-2')
assert log.get('ADR-1').status === 'accepted' && log.get('ADR-2').status === 'rejected' && log.get('ADR-1').supersedes === null && log.current().join() === 'ADR-1'
log.propose('ADR-3', 'Use DynamoDB for sessions'); log.supersede('ADR-1', 'ADR-3')
const old = log.get('ADR-1')
assert old.status === 'superseded' && old.supersededBy === 'ADR-3' && log.get('ADR-3').supersedes === 'ADR-1' && log.current().join() === 'ADR-3'
log.propose('ADR-4', 'Use Redis for sessions'); log.supersede('ADR-3', 'ADR-4')
assert log.history('ADR-3').join() === 'ADR-1,ADR-3,ADR-4' && log.history('ADR-1').join() === 'ADR-1,ADR-3,ADR-4' && log.history('ADR-2').join() === 'ADR-2'
assert errorOf(() => log.accept('ADR-1')) === 'Decision ADR-1 is superseded' && errorOf(() => log.propose('ADR-2', 'again')) === 'Decision ADR-2 already exists' && errorOf(() => log.get('ADR-9')) === 'No decision ADR-9'
log.propose('ADR-5', 'x')
assert errorOf(() => log.supersede('ADR-2', 'ADR-5')) === 'Decision ADR-2 is rejected' && errorOf(() => log.supersede('ADR-4', 'ADR-3')) === 'Decision ADR-3 is superseded' && (log.get('ADR-4').title = 'changed') && log.get('ADR-4').title === 'Use Redis for sessions'
```

```solution
function createDecisionLog() {
  const records = new Map()

  function find(id) {
    const record = records.get(id)
    if (!record) throw new Error(`No decision ${id}`)
    return record
  }

  function requireStatus(record, status) {
    if (record.status !== status) throw new Error(`Decision ${record.id} is ${record.status}`)
  }

  return {
    propose(id, title) {
      if (records.has(id)) throw new Error(`Decision ${id} already exists`)
      records.set(id, { id, title, status: 'proposed', supersedes: null, supersededBy: null })
    },
    accept(id) {
      const record = find(id)
      requireStatus(record, 'proposed')
      record.status = 'accepted'
    },
    reject(id) {
      const record = find(id)
      requireStatus(record, 'proposed')
      record.status = 'rejected'
    },
    supersede(oldId, newId) {
      const older = find(oldId)
      const newer = find(newId)
      requireStatus(older, 'accepted')
      requireStatus(newer, 'proposed')
      older.status = 'superseded'
      older.supersededBy = newId
      newer.status = 'accepted'
      newer.supersedes = oldId
    },
    get(id) {
      return { ...find(id) }
    },
    current() {
      return [...records.values()].filter((record) => record.status === 'accepted').map((record) => record.id)
    },
    history(id) {
      let record = find(id)
      while (record.supersedes !== null) record = find(record.supersedes)
      const chain = [record.id]
      while (record.supersededBy !== null) {
        record = find(record.supersededBy)
        chain.push(record.id)
      }
      return chain
    },
  }
}
```

## Challenge: quality_scenarios

Quality attribute scenarios make "fast" and "reliable" testable. Write `evaluateScenarios(scenarios, metrics)`:

- Each scenario is `{ name, attribute, responseMeasure: { metric, op, value } }`, where `op` is `'<='` or `'>='`. Any other `op`: throw `Error('Unknown operator: <op>')`.
- `metrics` maps metric names to measured numbers: `{ p99LatencyMs: 280, availability: 0.9991 }`.
- Each result is `{ name, status, actual, target }`: `status` is `'pass'` or `'fail'`, `actual` the measured number, `target` text like `'<= 300'`. A metric that wasn't measured gives `{ name, status: 'unmeasured' }` only. A missing measurement is not a pass.
- Return `{ results, summary: { pass, fail, unmeasured }, ready }`, where `ready` is true only when nothing failed and nothing is unmeasured.
- Results keep the scenarios' order.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Check the metric with `Object.hasOwn(metrics, metric)` before reading it, so `toString` isn't a measurement.
---
Decide `ok` with an `if`/`else if`/`else` on `op`; the `else` throws.
---
Count with `results.filter((r) => r.status === 'pass').length`, and the same for the other two.
```

```challenge javascript
function evaluateScenarios(scenarios, metrics) {
  // { results, summary, ready }
}
```

```test
const errorOf = (fn) => { try { fn(); return 'no error' } catch (error) { return error.message } }
const scenarios = [
  { name: 'search latency', attribute: 'performance', responseMeasure: { metric: 'p99LatencyMs', op: '<=', value: 300 } },
  { name: 'uptime', attribute: 'reliability', responseMeasure: { metric: 'availability', op: '>=', value: 0.999 } },
  { name: 'deploy time', attribute: 'deployability', responseMeasure: { metric: 'deployMinutes', op: '<=', value: 15 } },
]
const report = evaluateScenarios(scenarios, { p99LatencyMs: 280, availability: 0.9985 })
assert report.results.map((r) => r.status).join() === 'pass,fail,unmeasured' && report.results[0].target === '<= 300' && report.results[1].actual === 0.9985
assert report.summary.pass === 1 && report.summary.fail === 1 && report.summary.unmeasured === 1 && report.ready === false && Object.keys(report.results[2]).join() === 'name,status'
assert evaluateScenarios(scenarios, { p99LatencyMs: 300, availability: 0.999, deployMinutes: 9 }).ready === true && evaluateScenarios(scenarios.slice(0, 1), { p99LatencyMs: 300.5 }).results[0].status === 'fail'
assert evaluateScenarios(scenarios.slice(0, 1), {}).ready === false && evaluateScenarios([{ name: 'x', attribute: 'y', responseMeasure: { metric: 'toString', op: '<=', value: 1 } }], {}).results[0].status === 'unmeasured'
assert errorOf(() => evaluateScenarios([{ name: 'x', attribute: 'y', responseMeasure: { metric: 'a', op: '<', value: 1 } }], { a: 0 })) === 'Unknown operator: <' && evaluateScenarios([], {}).ready === true
```

```solution
function evaluateScenarios(scenarios, metrics) {
  const results = scenarios.map((scenario) => {
    const { metric, op, value } = scenario.responseMeasure
    if (!Object.hasOwn(metrics, metric)) return { name: scenario.name, status: 'unmeasured' }
    const actual = metrics[metric]
    let ok
    if (op === '<=') ok = actual <= value
    else if (op === '>=') ok = actual >= value
    else throw new Error(`Unknown operator: ${op}`)
    return { name: scenario.name, status: ok ? 'pass' : 'fail', actual, target: `${op} ${value}` }
  })

  const count = (status) => results.filter((result) => result.status === status).length
  const summary = { pass: count('pass'), fail: count('fail'), unmeasured: count('unmeasured') }
  return { results, summary, ready: summary.fail === 0 && summary.unmeasured === 0 }
}
```
