---
series: design-patterns
level: 4
title: Design Patterns — Putting It Together
lang: javascript
---

# Design Patterns — Putting It Together

In this lesson you build one thing, a notification service, and add a pattern only when a new requirement calls for it. Watch the order: the requirement always comes first. At the end you'll have used five patterns, and you'll be able to say for each one what it is doing there.

## Requirement 1: send an email, later a text message

The simplest thing that works is a function that sends an email. The second channel arrives a week later, and text messages have a limit of 160 characters. So there are two ways to send, and the rest of the program shouldn't care which. That is **Strategy**: both channels get the same method, `send(message)`.

```javascript
const outbox = []

const emailChannel = {
  async send({ to, text }) { outbox.push(`email to ${to}: ${text}`) },
}
const smsChannel = {
  async send({ to, text }) { outbox.push(`sms to ${to}: ${text.slice(0, 160)}`) },
}

for (const channel of [emailChannel, smsChannel]) {
  await channel.send({ to: 'ada', text: 'Your order has shipped' })
}
console.log(outbox.join('\n'))
```

```output
email to ada: Your order has shipped
sms to ada: Your order has shipped
```

Everything that follows depends on this one agreement: *a channel is an object with an async `send(message)` that rejects when it fails*. Write such an agreement down. Each new part is judged by whether it keeps to it.

## Requirement 2: try again when the network fails

Retrying has nothing to do with email or text messages. If you wrote it into both channels, you would have it twice, and a third time next month. It is something added around a `send`, with the same interface, so it is a **Decorator**.

```javascript
const withRetry = (channel, attempts, sleep) => ({
  async send(message) {
    for (let attempt = 1; ; attempt++) {
      try {
        return await channel.send(message)
      } catch (error) {
        if (attempt === attempts) throw error
        await sleep(100 * 2 ** (attempt - 1))
      }
    }
  },
})

let failures = 2
const shaky = {
  async send({ to }) {
    if (failures-- > 0) throw new Error('network down')
    console.log(`delivered to ${to}`)
  },
}
// A sleep that only writes down how long it would have waited.
const sleep = async (ms) => console.log(`wait ${ms} ms`)

await withRetry(shaky, 3, sleep).send({ to: 'ada' })
```

```output
wait 100 ms
wait 200 ms
delivered to ada
```

The waiting time doubles each time, so a service that is struggling gets room to recover. And `sleep` is passed in: in the program it really waits, and here and in tests it doesn't. That's the dependency injection from level 1.

```check
A channel fails with "no such phone number". Should `withRetry` try again?
- [ ] Yes, a decorator treats every error alike :: It can, but three attempts won't make the number exist.
- [x] No, only failures that may pass are worth repeating, so the channel has to say which kind it was :: For example with a property `error.temporary`. The second challenge does this.
- [ ] It depends on how long the message is :: The length has nothing to do with whether the number exists.
```

## Requirement 3: build it from settings

Each channel is wrapped differently, and the settings come from a file. The code that puts the layers together belongs in one place, a **Factory**. It is also where the order of the layers is decided:

```javascript
const trace = (name) => (inner) => ({
  async send(message) {
    console.log(`${name} >`)
    await inner.send(message)
    console.log(`< ${name}`)
  },
})

const makers = { email: () => ({ send: async () => console.log('email sent') }) }

function createChannel({ type, layers }) {
  if (!Object.hasOwn(makers, type)) throw new Error(`Unknown channel: ${type}`)
  return layers.reduce((channel, layer) => layer(channel), makers[type]())
}

const channel = createChannel({ type: 'email', layers: [trace('log'), trace('retry')] })
await channel.send({})
```

```output
retry >
log >
email sent
< log
< retry
```

`reduce` starts with the bare channel and wraps it once for each layer. The last layer in the list ends up on the outside, so `retry` is entered first. Here the log is inside the retry and gets a line for every attempt.

## Requirement 4: others want to know

Support wants a list of failures, and the statistics team wants numbers. The service shouldn't know either of them. That is **Observer**.

And support asks for a button: "send it again". For that, a sent message must be more than something that happened. It has to be a value that you can keep and repeat, a **Command**.

```javascript
function createService(channels) {
  const listeners = []
  const history = []
  const tell = (event, record) => listeners.forEach((listener) => listener(event, record))

  async function send(channel, message) {
    const record = { channel, message, status: 'sent' }
    try {
      await channels[channel].send(message)
    } catch (error) {
      record.status = 'failed'
    }
    history.push(record)
    tell(record.status, record)
  }

  return {
    send,
    onChange: (listener) => listeners.push(listener),
    failed: () => history.filter((record) => record.status === 'failed'),
    repeat: (record) => send(record.channel, record.message),
  }
}

let up = false
const service = createService({ email: { async send() { if (!up) throw new Error('down') } } })
service.onChange((event, { message }) => console.log(event, message.to))

await service.send('email', { to: 'ada' })
up = true
await service.repeat(service.failed()[0])
```

```output
failed ada
sent ada
```

The record is the command. It has everything needed to do the job again: which channel, and which message.

## Read the finished design

Follow one message: the service looks up the channel (Strategy), which the factory has wrapped (Decorator). The outcome is kept as a record (Command), and the listeners are told (Observer).

Now test the design by asking what a change would touch:

| Change | What you edit |
|---|---|
| a new channel, push messages | one line in `makers` |
| at most 10 messages a minute | a new decorator |
| a chart of failures | a new listener |
| messages may have attachments | the agreement itself, and so **every channel** |

The last row is the important one. No design makes every change cheap. You choose which changes will be cheap, and patterns are how you carry out that choice.

```check
You are writing a script that emails one report every Monday. How much of this design do you use?
- [ ] All of it, so that it can grow :: You would be paying today for changes that may never come.
- [x] One function that sends the email :: If text messages are asked for, you'll add the agreement then, and it will take minutes.
- [ ] The factory and the decorators, but no observers :: With one channel and one layer, there is nothing to choose and nothing to stack.
```

**Common mistakes:**

- **Swallowed errors.** The short service above turns a failure into a record and tells the caller nothing. Decide on purpose: in the challenge, the caller gets the error too.
- **A listener that breaks the sender.** If a chart throws, the message was still sent. Protect the loop.
- **Handing out your own array.** Return a copy of the history, or a caller can empty it.

**Debug tip:** when a stack of layers misbehaves, take them off one at a time and send through each: the bare channel, then the channel with one layer. The first stack that fails contains the culprit.

## Challenge: createNotificationService

Write `createNotificationService({ now })`. `now()` returns the current time. The service has:

- `registerChannel(name, channel)`: a channel has an async `send(message)`.
- `send(name, message)`: sends through the channel. Afterwards a record is added to the history: `{ channel, message, status, at, error }`. `status` is `'sent'` or `'failed'`, `at` is `now()` when the sending ended, and `error` is `null` or the error's message. The promise resolves to the record. If the channel fails, the record is still written, and the promise rejects with the channel's error.
- An unknown name rejects with `new Error('Unknown channel: <name>')` and writes no record.
- `on(event, listener)`: `event` is `'sent'` or `'failed'`. Listeners get the record. Returns a function that signs off. A listener that throws must not affect the sending or the other listeners.
- `history()`: a new array of the records, oldest first.
- `resend(record)`: sends the message of a record again, through the same channel, as a new record.

**▶ Run Tests** sends through a channel that fails on demand.

```hint
Write `send` as an async function: check the channel, `await` it inside `try`, remember the error in `catch`, then make the record, add it, and tell the listeners. At the very end, `if (failure) throw failure`, otherwise return the record.
---
An `async` function turns every `throw` into a rejected promise, so unknown channels need no special care.
---
Protect each listener by itself: `for (const listener of [...listeners[status]]) { try { listener(record) } catch {} }`. `resend` is `(record) => send(record.channel, record.message)`.
```

```challenge
function createNotificationService({ now }) {
  const channels = new Map()
  return {
    registerChannel(name, channel) { channels.set(name, channel) },
    async send(name, message) {},
    on(event, listener) {},
    history() { return [] },
    async resend(record) {},
  }
}
```

```test
let time = 1000, down = false
const service = createNotificationService({ now: () => time }), delivered = [], heard = []
service.registerChannel('email', { async send(message) { await null; time += 5; if (down) throw new Error('server down'); delivered.push(message.to) } })
service.on('sent', () => { throw new Error('bad listener') })
const stop = service.on('sent', (r) => heard.push('sent ' + r.message.to)); service.on('failed', (r) => heard.push('failed ' + r.message.to))
const record = await service.send('email', { to: 'ada' })
assert JSON.stringify(record) === JSON.stringify({ channel: 'email', message: { to: 'ada' }, status: 'sent', at: 1005, error: null }) && heard.join() === 'sent ada'
down = true
const reason = await service.send('email', { to: 'bo' }).then(() => 'resolved', (error) => error.message)
assert reason === 'server down' && heard.join() === 'sent ada,failed bo' && service.history()[1].status === 'failed' && service.history()[1].error === 'server down' && service.history()[1].at === 1010
assert (await service.send('fax', { to: 'cy' }).catch((error) => error.message)) === 'Unknown channel: fax' && service.history().length === 2
down = false
const again = await service.resend(service.history()[1])
assert again.status === 'sent' && again.message.to === 'bo' && delivered.join() === 'ada,bo' && service.history().map((r) => r.status).join() === 'sent,failed,sent'
stop(); service.history().length = 0; await service.send('email', { to: 'di' })
assert heard.join() === 'sent ada,failed bo,sent bo' && service.history().length === 4
```

```solution
function createNotificationService({ now }) {
  const channels = new Map()
  const listeners = { sent: new Set(), failed: new Set() }
  const records = []

  async function send(name, message) {
    if (!channels.has(name)) throw new Error(`Unknown channel: ${name}`)

    let failure = null
    try {
      await channels.get(name).send(message)
    } catch (error) {
      failure = error
    }

    const status = failure ? 'failed' : 'sent'
    const record = { channel: name, message, status, at: now(), error: failure ? failure.message : null }
    records.push(record)
    for (const listener of [...listeners[status]]) {
      try {
        listener(record)
      } catch {
        // A listener's problem is not the sender's problem.
      }
    }
    if (failure) throw failure
    return record
  }

  return {
    registerChannel(name, channel) { channels.set(name, channel) },
    send,
    on(event, listener) {
      listeners[event].add(listener)
      return () => listeners[event].delete(listener)
    },
    history: () => [...records],
    resend: (record) => send(record.channel, record.message),
  }
}
```

## Challenge: retry_and_limit

Write two decorators for channels. Both take a channel and return one.

`withRetry(channel, { attempts, sleep })`

- Tries up to `attempts` times. It only tries again if the error has `error.temporary === true`; any other error goes straight to the caller.
- Between attempts it awaits `sleep(100)`, then `sleep(200)`, `sleep(400)`, and so on, doubling each time. It doesn't sleep after the last attempt.
- Resolves to what the channel resolved to, or rejects with the last error.

`withLimit(channel, { max, perMs, now })`

- Lets at most `max` messages through in any stretch of `perMs` milliseconds. A message more than that rejects with an error whose message is `'Too many messages'` and whose `temporary` is `true`, without reaching the channel.
- A message that was let through at time `t` stops counting at `t + perMs`. Refused messages don't count.

Because the limit's error is temporary, the two work together: `withRetry(withLimit(channel, …), …)` waits until there is room again.

**▶ Run Tests** uses a clock that only moves when `sleep` is called.

```hint
In `withRetry`, a loop with `try { return await channel.send(message) }`. The `await` is needed: without it the error isn't caught here.
---
In `catch`: `if (!error.temporary || attempt === attempts) throw error`, and then the sleep.
---
In `withLimit`, keep an array of the times of messages that were let through. At each call, first drop the old ones: `times = times.filter((t) => now() < t + perMs)`. Then compare `times.length` with `max`.
```

```challenge
function withRetry(channel, { attempts, sleep }) {
  return channel
}

function withLimit(channel, { max, perMs, now }) {
  return channel
}
```

```test
let time = 0; const waits = []
const sleep = async (ms) => { waits.push(ms); time += ms }
const now = () => time
const failing = (times, error) => { let calls = 0; return { get calls() { return calls }, async send(m) { calls++; if (calls <= times) throw error; return 'ok ' + m } } }
const temporary = Object.assign(new Error('busy'), { temporary: true })
const a = failing(2, temporary), result = await withRetry(a, { attempts: 4, sleep }).send('hi')
assert result === 'ok hi' && a.calls === 3 && waits.join() === '100,200'
waits.length = 0
const b = failing(9, temporary), lost = await withRetry(b, { attempts: 3, sleep }).send('x').catch((e) => e)
assert lost === temporary && b.calls === 3 && waits.join() === '100,200'
waits.length = 0
const c = failing(9, new Error('no such number')), wrong = await withRetry(c, { attempts: 3, sleep }).send('x').catch((e) => e.message)
assert wrong === 'no such number' && c.calls === 1 && waits.length === 0
time = 1000
const d = failing(0), limited = withLimit(d, { max: 2, perMs: 100, now })
const first = [await limited.send(1), await limited.send(2)], refused = await limited.send(3).catch((e) => e)
assert first.join() === 'ok 1,ok 2' && refused.message === 'Too many messages' && refused.temporary === true && d.calls === 2
time = 1099; const stillFull = await limited.send(4).catch((e) => e.message); time = 1100; const room = await limited.send(5)
assert stillFull === 'Too many messages' && room === 'ok 5' && d.calls === 3
time = 5000; waits.length = 0
const e = failing(0), both = withRetry(withLimit(e, { max: 1, perMs: 250, now }), { attempts: 5, sleep }); await both.send('p'); const second = await both.send('q')
assert second === 'ok q' && waits.join() === '100,200' && e.calls === 2
```

```solution
function withRetry(channel, { attempts, sleep }) {
  return {
    async send(message) {
      let pause = 100
      for (let attempt = 1; ; attempt++) {
        try {
          return await channel.send(message)
        } catch (error) {
          if (!error.temporary || attempt === attempts) throw error
          await sleep(pause)
          pause *= 2
        }
      }
    },
  }
}

function withLimit(channel, { max, perMs, now }) {
  let times = []
  return {
    async send(message) {
      times = times.filter((t) => now() < t + perMs)
      if (times.length >= max) throw Object.assign(new Error('Too many messages'), { temporary: true })
      times.push(now())
      return channel.send(message)
    },
  }
}
```

## Challenge: channel_factory

Write `createChannelFactory()`. It puts channels together from settings, as they might come from a JSON file.

- `defineType(name, make)`: `make(options)` returns a channel.
- `defineLayer(name, wrap)`: `wrap(channel, options)` returns a wrapped channel.
- `create({ type, options, layers })`: makes the channel and wraps it. `layers` is an array whose **first entry is the outermost** layer, so that settings read from the outside in. Each entry is a name such as `'log'`, or an object such as `{ name: 'retry', attempts: 3 }`; `wrap` gets the object's other fields as its options, and `{}` for a plain name. `options` and `layers` may be missing.

Mistakes in settings should be found when the program starts, all of them together. `create` collects every unknown name, and if there are any, throws `new Error('Unknown type: fax; unknown layer: zip; unknown layer: tar')`, with the type first and then the layers in the order of the settings. Nothing may be made before the settings have been checked.

**▶ Run Tests** defines types and layers that write down when they are used.

```hint
Bring all layers into one form first: `const wanted = layers.map((layer) => (typeof layer === 'string' ? { name: layer } : layer))`.
---
Collect the problems in an array, and `throw new Error(…)` with `problems.join('; ')` if it isn't empty. The first word needs a capital only if it comes first: with no unknown type, the message begins `Unknown layer: …`.
---
Outermost first means the last one in the list goes on first, so use `reduceRight`. Take the options apart with `const { name, ...rest } = layer`.
```

```challenge
function createChannelFactory() {
  return {
    defineType(name, make) {},
    defineLayer(name, wrap) {},
    create({ type, options, layers }) {},
  }
}
```

```test
const log = [], factory = createChannelFactory(), messageOf = (fn) => { try { fn(); return 'no error' } catch (error) { return error.message } }
factory.defineType('email', (options) => { log.push('make ' + JSON.stringify(options)); return { send: (m) => `<${m}>` } })
const tag = (name) => (channel, options) => { log.push(`${name} ${JSON.stringify(options)}`); return { send: (m) => `${name}(${channel.send(m)})` } }
factory.defineLayer('log', tag('log')); factory.defineLayer('retry', tag('retry')); factory.defineLayer('limit', tag('limit'))
const channel = factory.create({ type: 'email', options: { host: 'x' }, layers: ['log', { name: 'retry', attempts: 3 }, 'limit'] })
assert channel.send('hi') === 'log(retry(limit(<hi>)))'
assert log.join(' | ') === 'make {"host":"x"} | limit {} | retry {"attempts":3} | log {}'
log.length = 0
assert factory.create({ type: 'email' }).send('a') === '<a>' && log.join() === 'make {}'
log.length = 0
assert messageOf(() => factory.create({ type: 'fax', layers: ['zip', 'log', { name: 'tar', level: 9 }] })) === 'Unknown type: fax; unknown layer: zip; unknown layer: tar' && log.length === 0
assert messageOf(() => factory.create({ type: 'email', layers: ['toString'] })) === 'Unknown layer: toString' && log.length === 0
const settings = { type: 'email', layers: [{ name: 'retry', attempts: 2 }] }; factory.create(settings)
assert JSON.stringify(settings) === '{"type":"email","layers":[{"name":"retry","attempts":2}]}' && messageOf(() => createChannelFactory().create({ type: 'email' })) === 'Unknown type: email'
```

```solution
function createChannelFactory() {
  const types = new Map()
  const wrappers = new Map()

  return {
    defineType(name, make) { types.set(name, make) },
    defineLayer(name, wrap) { wrappers.set(name, wrap) },
    create({ type, options = {}, layers = [] }) {
      const wanted = layers.map((layer) => (typeof layer === 'string' ? { name: layer } : layer))

      const problems = []
      if (!types.has(type)) problems.push(`unknown type: ${type}`)
      for (const { name } of wanted) {
        if (!wrappers.has(name)) problems.push(`unknown layer: ${name}`)
      }
      if (problems.length) {
        const text = problems.join('; ')
        throw new Error(text[0].toUpperCase() + text.slice(1))
      }

      return wanted.reduceRight((channel, { name, ...rest }) => wrappers.get(name)(channel, rest), types.get(type)(options))
    },
  }
}
```
