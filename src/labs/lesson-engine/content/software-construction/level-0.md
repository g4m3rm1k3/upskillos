---
series: software-construction
level: 0
title: From Script to Program
lang: javascript
---

# From Script to Program

Every working developer has a script they're embarrassed by. It started small — twenty lines, one task, did the job. Then it grew. Features were added at the bottom, then the top, then the middle. Now it's four hundred lines, nothing is named well, changing one thing breaks another, and nobody wants to touch it.

That script is not a program. A script is code that does a task. A program is code that can be understood, changed, and extended without fear. The difference is not size. The difference is structure — a deliberate organisation of responsibilities that keeps each part of the code honest about what it does.

By the end of this lesson you will understand what a program is that a script is not, be able to identify where responsibilities have collapsed into each other, and know how to begin separating them.

## What a script is

A script runs top to bottom. It is designed to be written once and run. It does not need to be changed, because it has one task and no variations.

```javascript
// A script: fetch today's weather, print it
const city = 'London'
const response = await fetch(`https://api.weather.com?city=${city}`)
const data = await response.json()
console.log(`${city}: ${data.temperature}°C, ${data.condition}`)
```

**What this shows:**

```text
This is a valid script. It does exactly one thing, it is clear, and it will
never need to grow. Scripts are not bad. They are correct for tasks that
genuinely do not change.

A script becomes a problem the moment someone asks:
  "Can it also do Paris?"
  "Can it email the result?"
  "Can it run on a schedule?"
  "Can it handle the API being down?"

Each new requirement reveals that the script was never structured to accept change.
```

## What structure is, and why it exists

Structure is the answer to one question: **what is this piece of code responsible for?**

Every piece of code has at least one responsibility — a thing it is the authority on. Structure is the discipline of keeping responsibilities from bleeding into each other.

```javascript
// Unstructured: three responsibilities in one place
async function run() {
  // 1. Configuration (where to get data)
  const city = process.env.CITY || 'London'
  const apiKey = process.env.WEATHER_API_KEY
  const url = `https://api.weather.com?city=${city}&key=${apiKey}`

  // 2. Data fetching (network I/O)
  const response = await fetch(url)
  if (!response.ok) {
    console.error('API call failed:', response.status)
    process.exit(1)
  }
  const data = await response.json()

  // 3. Formatting and output (presentation)
  const degrees = Math.round(data.temperature)
  const label = degrees > 20 ? 'warm' : 'cool'
  console.log(`${city}: ${degrees}°C — ${label} today`)
}
```

**What this shows:**

```text
Three responsibilities have collapsed into one function:
  1. Configuration  — knows where credentials live and what city to use
  2. Fetching       — knows how to talk to the network and handle failures
  3. Presentation   — knows how to format and display the result

Symptoms:
  • You cannot test the formatting logic without hitting the real network.
  • You cannot change the API URL without reading the entire function.
  • You cannot reuse the fetching logic in another part of the program.
  • Adding a "retry on failure" feature touches the same function as formatting.

None of these are true because the code is long. They are true because the
responsibilities are not separated.
```

```check
A function reads an order from the database, applies discounts, charges the card and sends an email. Which change would force you to edit it?
- [ ] Only a change to the discount rules :: Every one of its four jobs is a reason to edit it.
- [x] A new database, a new discount rule, a new payment provider or a new email template :: Four reasons to change means four jobs in one place; each change risks breaking the other three.
- [ ] None, if it has tests :: Tests catch breakage; they don't remove the reasons to change.
```

```check
Why is the discount calculation the easiest part of that function to test once it is separated out?
- [x] It needs no database, card or email: give it an order, check the number it returns :: A pure calculation can be tested with plain values in milliseconds.
- [ ] Because it is the shortest part :: Length isn't what makes code testable; dependencies are.
- [ ] Because discounts never change :: They change often, which is why they deserve fast tests.
```

## Separating responsibilities

Separated code is not longer code. It is the same work distributed across pieces that each know exactly one thing.

```javascript
// Configuration: knows where settings come from
function getConfig() {
  return {
    city: process.env.CITY || 'London',
    apiKey: process.env.WEATHER_API_KEY,
  }
}

// Fetching: knows how to get weather data, nothing else
async function fetchWeather(city, apiKey) {
  const url = `https://api.weather.com?city=${city}&key=${apiKey}`
  const response = await fetch(url)
  if (!response.ok) throw new Error(`API failed: ${response.status}`)
  return response.json()
}

// Formatting: knows how to turn data into a readable string
function formatWeather(city, data) {
  const degrees = Math.round(data.temperature)
  const label = degrees > 20 ? 'warm' : 'cool'
  return `${city}: ${degrees}°C — ${label} today`
}

// Entry point: orchestrates, owns nothing itself
async function run() {
  const config = getConfig()
  const data = await fetchWeather(config.city, config.apiKey)
  console.log(formatWeather(config.city, data))
}
```

**What this shows:**

```text
What changed:

  getConfig()     — test it by setting environment variables. No network needed.
  fetchWeather()  — test it by mocking fetch(). No formatting logic to worry about.
  formatWeather() — test it with plain objects. No network, no environment.
  run()           — thin. It connects the pieces. It does no real work itself.

The responsibilities are now separable:
  • "Can it also do Paris?" — change getConfig().
  • "Can it retry on failure?" — change fetchWeather() only.
  • "Can it output JSON instead?" — add formatWeatherJson() alongside formatWeather().
  • "Can it email the result?" — the formatted string is already separate. Pass it anywhere.

Same behaviour. Dramatically different ability to change.
```

**CS lens:** Separation of responsibilities is an application of the **single responsibility principle** — each module, function, or class should have exactly one reason to change. This is a special case of the more general principle of **high cohesion**: the elements of a module should all relate to a single, well-defined purpose. A function that fetches and formats has two reasons to change: if the API changes, and if the display format changes. These are independent axes of change. Keeping them separate means a change on one axis does not risk breaking the other.

**SE lens:** The cost of poor structure compounds over time, not over lines. A one-hundred-line script with three collapsed responsibilities is manageable. A ten-thousand-line codebase with those same collapses everywhere is why senior engineers get paid to rewrite things that technically work. The discipline of asking "what is this responsible for?" before writing a function costs thirty seconds per function and saves hours per feature.

**Common mistakes:**
- Thinking "I'll separate it later" — the cost of separation increases as more code depends on the original structure. Separation is cheapest at the moment of writing.
- Separating by technology instead of responsibility — "all the database code here, all the UI code there" creates files that still contain mixed responsibilities within them. Separate by what changes together, not by what looks similar.
- Over-separating — a two-line helper does not need its own module. The question is not "can this be separate?" but "does separating this make the system clearer and more changeable?"

**Debug tip:** When you cannot write a test for a piece of logic without setting up unrelated infrastructure (a database, a network, a file system), that logic has collapsed with something it should not know about. The inability to test in isolation is the diagnostic symptom of mixed responsibilities.

## Challenge: identify_responsibilities

The order processor above mixes four responsibilities. Pull out the **pricing** one as a pure function, `orderTotal(order)`, that only calculates:

- start from `order.subtotal`;
- customers with **more than 2** loyalty years (`order.customer.loyaltyYears`) get 10% off;
- then, if the total is **over 100**, take off 10 more;
- round to cents (`Math.round(total * 100) / 100`).

No database, no payment, no email: just the number.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Apply the rules in the order given: the 10% first, then the 10 off.
---
`if (order.customer.loyaltyYears > 2) total *= 0.9`.
---
`if (total > 100) total -= 10`, then round.
```

```challenge javascript
function orderTotal(order) {
  return order.subtotal
}
```

```test
assert orderTotal({ subtotal: 50, customer: { loyaltyYears: 0 } }) === 50
assert orderTotal({ subtotal: 50, customer: { loyaltyYears: 3 } }) === 45
assert orderTotal({ subtotal: 200, customer: { loyaltyYears: 1 } }) === 190 && orderTotal({ subtotal: 100, customer: { loyaltyYears: 2 } }) === 100
assert orderTotal({ subtotal: 112, customer: { loyaltyYears: 5 } }) === 90.8
assert orderTotal({ subtotal: 111, customer: { loyaltyYears: 3 } }) === 99.9
```

```solution
function orderTotal(order) {
  let total = order.subtotal
  if (order.customer.loyaltyYears > 2) total *= 0.9
  if (total > 100) total -= 10
  return Math.round(total * 100) / 100
}
```

## Challenge: wire_the_parts

With pricing separated, the processor becomes a short function that **coordinates** the other responsibilities, which it receives as parameters instead of creating them:

`processOrder(order, { charge, notify })`:

1. works out the total with `orderTotal(order)` (from the previous challenge: include it again here);
2. calls `charge(total)`, which returns a charge id;
3. calls `notify(order.customer.email, message)` with the message `Your order <id> total: $<total>`, the total written with two decimals (`total.toFixed(2)`);
4. returns `{ orderId: order.id, total, chargeId }`.

If `charge` throws, the error must reach the caller and **no** email is sent.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
The tests pass in fake `charge` and `notify` functions that record their calls: that is the payoff of taking them as parameters.
---
Charge first, then notify; an exception from `charge` stops the function before `notify` runs.
---
`` notify(order.customer.email, `Your order ${order.id} total: $${total.toFixed(2)}`) ``.
```

```challenge javascript
function orderTotal(order) {
  // paste your pricing function here
}

function processOrder(order, { charge, notify }) {
}
```

```test
const sent = [], charged = [], deps = { charge: amount => { charged.push(amount); return 'ch_1' }, notify: (to, text) => sent.push([to, text]) }
const order = { id: 7, subtotal: 112, customer: { loyaltyYears: 5, email: 'ana@example.com' } }
assert JSON.stringify(processOrder(order, deps)) === '{"orderId":7,"total":90.8,"chargeId":"ch_1"}'
assert JSON.stringify(charged) === '[90.8]' && JSON.stringify(sent) === '[["ana@example.com","Your order 7 total: $90.80"]]'
let mailed = 0, error = ''; try { processOrder(order, { charge: () => { throw new Error('card declined') }, notify: () => mailed++ }) } catch (e) { error = e.message }
assert error === 'card declined' && mailed === 0
assert processOrder({ id: 'x', subtotal: 20, customer: { loyaltyYears: 0, email: 'b@x' } }, { charge: () => 'ch_9', notify: () => {} }).chargeId === 'ch_9'
```

```solution
function orderTotal(order) {
  let total = order.subtotal
  if (order.customer.loyaltyYears > 2) total *= 0.9
  if (total > 100) total -= 10
  return Math.round(total * 100) / 100
}

function processOrder(order, { charge, notify }) {
  const total = orderTotal(order)
  const chargeId = charge(total)
  notify(order.customer.email, `Your order ${order.id} total: $${total.toFixed(2)}`)
  return { orderId: order.id, total, chargeId }
}
```
