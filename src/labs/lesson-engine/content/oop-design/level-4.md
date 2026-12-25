---
series: oop-design
level: 4
title: OOP Design — Putting It Together
lang: javascript
---

# OOP Design — Putting It Together

The four concepts you have learned — encapsulation and polymorphism, inheritance vs. composition, SOLID principles, and design patterns — form the vocabulary and toolkit of object-oriented design. This capstone lesson integrates them by designing a realistic system from scratch: a notification delivery service.

The design challenge: a system must send notifications through multiple channels (email, SMS, push) to multiple users. Channels are added over time. Notification delivery may fail and needs retry logic. The system must be testable without sending real emails or texts.

## The design problem

```text
NOTIFICATION SERVICE REQUIREMENTS:
  1. Send notifications through: email, SMS, in-app push (more channels will be added)
  2. A notification can be sent to multiple channels simultaneously
  3. If a channel fails, retry up to 3 times before giving up
  4. Log every delivery attempt (success and failure)
  5. In tests: no real emails, no real SMS, no real push
  6. Adding a new channel must not require changing existing code

DESIGN QUESTIONS:
  → Which things should be classes? (SOLID: identify single responsibilities)
  → Which behaviours should be composed vs inherited?
  → Which pattern handles "multiple channels, same interface"?
  → Which pattern handles retry without modifying the channel?
  → Which pattern handles dependency injection for testability?
```

## The design

```text
CLASSES AND THEIR RESPONSIBILITIES:

  EmailChannel, SmsChannel, PushChannel
    → Each owns one channel's delivery logic
    → All implement the same interface: { send(notification) }
    → Pattern: Strategy / Polymorphism (one interface, multiple implementations)
    → OCP: adding SlackChannel doesn't touch Email, Sms, or Push

  RetryingChannel (Decorator)
    → Wraps any channel, adds retry logic
    → Does not care which channel it wraps
    → Pattern: Decorator
    → SRP: retry logic is one responsibility, separate from delivery

  LoggingChannel (Decorator)
    → Wraps any channel, logs attempts
    → Pattern: Decorator
    → SRP: logging is one responsibility

  NotificationService
    → Owns: list of channel instances
    → Knows how to: fan out a notification to all channels
    → Pattern: Observer / Facade
    → DIP: depends on channel interface, not concrete classes

  Notification (data object)
    → { to, subject, body, metadata }
    → Plain data — no behaviour needed
```

## The implementation

```javascript
// The channel interface (implicit — JavaScript duck-typing)
// All channels must implement: async send(notification) → { ok: boolean, error?: string }

class EmailChannel {
  constructor(config) {
    this.apiKey = config.apiKey
    this.from = config.from
  }

  async send(notification) {
    // Real implementation would call an email API
    console.log(`[EMAIL] Sending to ${notification.to}: ${notification.subject}`)
    return { ok: true }
  }
}

class SmsChannel {
  constructor(config) {
    this.accountSid = config.accountSid
    this.authToken = config.authToken
  }

  async send(notification) {
    console.log(`[SMS] Sending to ${notification.to}: ${notification.body}`)
    return { ok: true }
  }
}

// Decorator: adds retry logic around any channel
class RetryingChannel {
  constructor(inner, maxRetries = 3, delayMs = 1000) {
    this.inner = inner
    this.maxRetries = maxRetries
    this.delayMs = delayMs
  }

  async send(notification) {
    let lastError
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        const result = await this.inner.send(notification)
        if (result.ok) return result
        lastError = new Error(result.error ?? 'Channel returned ok: false')
      } catch (err) {
        lastError = err
      }
      if (attempt < this.maxRetries) {
        await new Promise(r => setTimeout(r, this.delayMs * attempt))
      }
    }
    return { ok: false, error: `Failed after ${this.maxRetries} attempts: ${lastError.message}` }
  }
}

// Decorator: adds logging around any channel
class LoggingChannel {
  constructor(inner, logger = console) {
    this.inner = inner
    this.logger = logger
  }

  async send(notification) {
    const channelName = this.inner.constructor.name
    this.logger.log(`[${channelName}] Attempting delivery to ${notification.to}`)
    const result = await this.inner.send(notification)
    if (result.ok) {
      this.logger.log(`[${channelName}] Delivered successfully to ${notification.to}`)
    } else {
      this.logger.error(`[${channelName}] Delivery failed to ${notification.to}: ${result.error}`)
    }
    return result
  }
}

// Fan-out service: sends to all channels
class NotificationService {
  constructor(channels) {
    this.channels = channels   // injected — DIP
  }

  async send(notification) {
    const results = await Promise.allSettled(
      this.channels.map(channel => channel.send(notification))
    )

    return results.map((result, i) => ({
      channel: this.channels[i].constructor.name,
      ok: result.status === 'fulfilled' && result.value.ok,
      error: result.status === 'rejected' ? result.reason.message : result.value?.error,
    }))
  }
}
```

```check
Why does every channel (email, SMS, push) implement the same `send(notification)`?
- [x] The service can treat them alike, and a new channel is added without touching the service :: That's the Strategy and Open/Closed ideas working together.
- [ ] JavaScript requires classes to share method names :: It doesn't; it's a design choice.
- [ ] So that all channels send at the same speed :: The interface says nothing about speed.
```

```check
The SMS provider is down. What should happen to the email and push notifications?
- [ ] They should fail too, so the results stay consistent :: Users would lose every message because of one provider.
- [x] They still go out; the SMS result records the failure :: Each channel succeeds or fails on its own: failures are isolated.
- [ ] The whole send should be retried until SMS works :: That delays everything else behind one outage.
```

## How this design satisfies the requirements

```text
REQ 1: Send through multiple channels
  → NotificationService.send() fans out to all channels via Promise.allSettled()
  → Each channel is independent; one failure doesn't prevent others from running

REQ 2: Multiple channels simultaneously
  → Promise.allSettled() runs all channels in parallel

REQ 3: Retry logic
  → RetryingChannel wraps any channel and adds retry
  → Applying to email: new LoggingChannel(new RetryingChannel(new EmailChannel(config)))
  → RetryingChannel doesn't know or care that it is wrapping an EmailChannel

REQ 4: Logging
  → LoggingChannel wraps any channel (or any decorator chain)

REQ 5: Testable without real APIs
  → NotificationService accepts channels as constructor arguments (DIP)
  → In tests: inject a FakeChannel that records deliveries
    class FakeChannel {
      deliveries = []
      async send(n) { this.deliveries.push(n); return { ok: true } }
    }

REQ 6: Adding a new channel without changing existing code
  → Implement SlackChannel with send(notification)
  → Instantiate it and add it to the channels array
  → NotificationService, RetryingChannel, LoggingChannel unchanged (OCP)
```

**CS lens:** The decorator stack `new LoggingChannel(new RetryingChannel(new EmailChannel(config)))` is a **function composition** at the object level. Each decorator wraps the interface; the outermost one is what the service calls; the call propagates inward. This is exactly the same structure as `compose(logging, retrying, email)(notification)` in functional style — the pattern is the same, the syntax is different. Both are applications of function composition to build behaviour pipelines.

**SE lens:** The design satisfies all five SOLID principles: SRP (each class has one responsibility), OCP (adding a channel is additive), LSP (all channels are substitutable), ISP (the channel interface is minimal), DIP (service depends on channel interface, not concrete classes). It is not SOLID for SOLID's sake — each principle is satisfied because the design pressure (testability, extensibility) naturally pushed toward it. Design principles are not goals; they are descriptions of designs that are easy to change.

## Challenge: notification_service

Write `createNotificationService(channels)`. Each channel has an optional `name` and an async `send(notification)` that resolves to `{ ok: true }`, resolves to `{ ok: false, error }`, or throws.

- `send(notification)` sends to all channels **at the same time** and resolves to one result per channel, in channel order: `{ channel, ok }`, plus `error` when it failed. `channel` is the channel's `name`, or its index as a string when it has none.
- A channel that **throws** is a failure like any other (`error` is the thrown message); it never rejects the whole send and never stops the other channels.
- `addChannel(channel)` adds one and returns the service, so calls can be chained.
- `channelCount()`.

The tests time it: two channels that take 60 ms each must finish in well under 120 ms.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`Promise.all(channels.map(async (channel, index) => { ... }))` starts them all at once and keeps the order.
---
Inside, wrap `await channel.send(notification)` in `try`/`catch` and turn every outcome into a result object.
---
Copy the starting array (`[...channels]`) so `addChannel` doesn't change the caller's array.
```

```challenge javascript
function createNotificationService(channels = []) {
  // send, addChannel, channelCount
}
```

```test
const log = []
const makeChannel = (name, behaviour = 'ok') => ({ name, async send(notification) { log.push(`${name}:${notification.to}`); await new Promise((resolve) => setTimeout(resolve, 60)); if (behaviour === 'throw') throw new Error(`${name} is down`); if (behaviour === 'refuse') return { ok: false, error: `${name} refused` }; return { ok: true } } })
const channels = [makeChannel('email'), makeChannel('sms')]
const service = createNotificationService(channels)
const started = Date.now()
const results = await service.send({ to: 'ada@example.com' })
const elapsed = Date.now() - started
assert results.length === 2 && results.every((r) => r.ok) && results.map((r) => r.channel).join() === 'email,sms'
assert elapsed < 110 && log.join() === 'email:ada@example.com,sms:ada@example.com'
assert service.addChannel(makeChannel('push', 'throw')).addChannel(makeChannel('slack', 'refuse')) === service && service.channelCount() === 4 && channels.length === 2
const mixed = await service.send({ to: 'bo@example.com' })
assert mixed[2].ok === false && mixed[2].error === 'push is down' && mixed[3].error === 'slack refused' && mixed[0].ok === true
assert (await createNotificationService([{ send: async () => ({ ok: true }) }]).send({})).map((r) => r.channel).join() === '0'
```

```solution
function createNotificationService(channels = []) {
  const all = [...channels]

  async function sendTo(channel, index, notification) {
    const name = channel.name ?? String(index)
    try {
      const result = await channel.send(notification)
      if (result && result.ok === false) return { channel: name, ok: false, error: result.error }
      return { channel: name, ok: true }
    } catch (error) {
      return { channel: name, ok: false, error: error.message }
    }
  }

  const service = {
    send: (notification) => Promise.all(all.map((channel, index) => sendTo(channel, index, notification))),
    addChannel(channel) {
      all.push(channel)
      return service
    },
    channelCount: () => all.length,
  }
  return service
}
```

## Challenge: channel_policy

Which channels should a notification use? Put the rules in one place: `chooseChannels(notification, user, hour)` returns the channel names to use, in the order of `user.channels` (for example `['push', 'email', 'sms']`).

1. `priority: 'critical'`: every one of the user's channels. Nothing below applies.
2. If the notification's `type` is in `user.optOut`: none.
3. `type: 'marketing'`: email only.
4. During the user's quiet hours, drop `'sms'` and `'push'`. `user.quietHours` is `{ start, end }` in whole hours, start included and end excluded, and it can wrap past midnight (`{ start: 22, end: 7 }`). No `quietHours` means never quiet.

Return a new array: changing it must not change the user.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Critical first: `if (notification.priority === 'critical') return [...user.channels]`.
---
Quiet hours that wrap: if `start <= end`, quiet means `hour >= start && hour < end`; otherwise `hour >= start || hour < end`.
---
Filter in steps: start from a copy of the channels (or only email for marketing), then filter out `sms` and `push` when quiet.
```

```challenge javascript
function chooseChannels(notification, user, hour) {
  // return the channels to use, in the user's order
}
```

```test
const ada = { channels: ['push', 'email', 'sms'], optOut: ['marketing'], quietHours: { start: 22, end: 7 } }
assert chooseChannels({ type: 'order-shipped' }, ada, 12).join() === 'push,email,sms'
assert chooseChannels({ type: 'order-shipped' }, ada, 23).join() === 'email' && chooseChannels({ type: 'order-shipped' }, ada, 3).join() === 'email' && chooseChannels({ type: 'order-shipped' }, ada, 7).join() === 'push,email,sms'
assert chooseChannels({ type: 'security-alert', priority: 'critical' }, ada, 3).join() === 'push,email,sms' && chooseChannels({ type: 'marketing' }, ada, 12).length === 0 && chooseChannels({ type: 'marketing', priority: 'critical' }, ada, 12).length === 3
const bo = { channels: ['sms', 'email'], quietHours: { start: 13, end: 14 } }
assert chooseChannels({ type: 'marketing' }, bo, 9).join() === 'email' && chooseChannels({ type: 'reminder' }, bo, 13).join() === 'email' && chooseChannels({ type: 'reminder' }, bo, 14).join() === 'sms,email'
const cy = { channels: ['email', 'push'] }
const result = chooseChannels({ type: 'reminder', priority: 'critical' }, cy, 3); result.push('x')
assert chooseChannels({ type: 'reminder' }, cy, 3).join() === 'email,push' && cy.channels.length === 2
```

```solution
const INTERRUPTING = ['sms', 'push']

function inQuietHours(quietHours, hour) {
  if (!quietHours) return false
  const { start, end } = quietHours
  return start <= end ? hour >= start && hour < end : hour >= start || hour < end
}

function chooseChannels(notification, user, hour) {
  if (notification.priority === 'critical') return [...user.channels]
  if ((user.optOut ?? []).includes(notification.type)) return []

  let channels = notification.type === 'marketing'
    ? user.channels.filter((channel) => channel === 'email')
    : [...user.channels]
  if (inQuietHours(user.quietHours, hour)) {
    channels = channels.filter((channel) => !INTERRUPTING.includes(channel))
  }
  return channels
}
```
