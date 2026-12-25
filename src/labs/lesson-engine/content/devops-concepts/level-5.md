---
series: devops-concepts
level: 5
title: DevOps — Putting It Together
lang: javascript
---

# DevOps — Putting It Together

The four concepts you have learned — environment variables, CI pipelines, containers, and deployment strategies — do not stand alone. In a real project, they form an interlocking system: a container image is built in the CI pipeline, secrets are injected via environment variables, and the image is deployed using a strategy matched to the application's risk tolerance.

This capstone lesson integrates all four into a single realistic pipeline: a complete path from a developer's `git push` to a running server in production, with health checks, rollback, and incident response built in.

## The complete DevOps pipeline

```text
FULL PIPELINE: git push → production

  DEVELOPER'S LAPTOP:
    git push origin main
    → GitHub receives the push

  GITHUB ACTIONS CI:
    Trigger: push to main
    Steps:
      1. checkout code
      2. npm ci
      3. eslint (linter)
      4. tsc --noEmit (type check)
      5. npm test (unit + integration tests — uses TEST_DATABASE_URL secret)
      6. docker build -t my-registry/my-app:$GITHUB_SHA .
      7. docker push my-registry/my-app:$GITHUB_SHA
    If any step fails: pipeline stops. No image is pushed. Slack alert fires.

  DEPLOYMENT (CD — triggered after CI passes):
    Steps:
      1. Pull the new image: docker pull my-registry/my-app:$GITHUB_SHA
      2. Run a canary: route 5% of traffic to the new version
      3. Wait 5 minutes. Monitor error rate and latency.
      4. If healthy: roll out to 100%
      5. If unhealthy: rollback (route all traffic back to previous image)

  PRODUCTION:
    Container running with injected env vars:
      DATABASE_URL, JWT_SECRET, NODE_ENV=production, PORT=3000
    Health check endpoint: GET /health → 200 OK
    Logs flowing to Datadog
    Alerts configured: error rate > 1% → page on-call
```

## A production-ready Node.js server structure

```javascript
// server.js — startup sequence that reflects DevOps discipline

import 'dotenv/config'   // loads .env in development; no-op in production (env vars are injected)

// 1. Validate configuration immediately — fail fast if misconfigured
const config = {
  port:        parseInt(process.env.PORT ?? '3000', 10),
  nodeEnv:     process.env.NODE_ENV ?? 'development',
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret:   process.env.JWT_SECRET,
}

const required = ['databaseUrl', 'jwtSecret']
const missing = required.filter(k => !config[k])
if (missing.length > 0) {
  console.error('FATAL: missing required env vars:', missing.join(', '))
  process.exit(1)   // exit code 1 = failure; the platform will restart and alert
}

// 2. Connect to database
const db = await connectDatabase(config.databaseUrl)

// 3. Create and configure the server
const app = createApp({ db, config })

// 4. Health check endpoint — used by the platform and load balancer
app.get('/health', async (req, res) => {
  try {
    await db.query('SELECT 1')   // verify database is reachable
    res.json({ status: 'ok', version: process.env.RENDER_GIT_COMMIT ?? 'unknown' })
  } catch (err) {
    res.status(503).json({ status: 'error', message: 'Database unavailable' })
  }
})

// 5. Start listening
const server = app.listen(config.port, () => {
  console.log(`Server running on port ${config.port} (${config.nodeEnv})`)
})

// 6. Graceful shutdown: finish in-flight requests before stopping
process.on('SIGTERM', () => {
  console.log('SIGTERM received — shutting down gracefully')
  server.close(() => {
    db.close()
    process.exit(0)
  })
})
```

**What this shows:**

```text
WHY EACH PART EXISTS IN DEVOPS:

  dotenv/config:    No-op in production (env vars come from platform).
                    In development, reads .env for local secrets.

  fail fast:        exit(1) on startup lets the platform detect misconfiguration
                    immediately. The process manager restarts it and triggers alerts.
                    Without this, the server appears healthy until the first DB call fails.

  /health endpoint: The platform polls /health on a schedule (every few seconds to every 30, set per platform).
                    If it returns 503, the platform stops routing traffic to this instance.
                    Rolling updates wait for /health to return 200 before considering
                    the new instance healthy.

  SIGTERM handler:  When deploying, the platform sends SIGTERM to the old process.
                    Graceful shutdown means: stop accepting new requests, finish current
                    ones, close DB connections, exit cleanly.
                    Without it: in-flight requests are dropped (error 502 for users).
```

**CS lens:** The `SIGTERM` signal is the operating system's standard way to ask a process to shut down. It is the "please stop" signal — unlike `SIGKILL` ("stop now, no negotiation"). The graceful shutdown pattern is a well-known distributed systems technique: a process receiving `SIGTERM` should drain its work queue (finish current requests), release its resources (close database connections, flush write buffers), and then exit. This prevents data corruption and user-visible errors during rolling deployments.

```check
The platform sends your server `SIGTERM` before a deploy replaces it. What should it do?
- [x] Stop accepting new connections, finish the requests in flight, close the database pool, then exit :: That's a graceful shutdown: no user sees a dropped request.
- [ ] Exit immediately :: Requests in flight get cut off mid-response.
- [ ] Ignore it :: The platform then kills it with `SIGKILL`, which can't be handled at all.
```

```check
Why does the health endpoint start failing as soon as shutdown begins?
- [ ] To alert the on-call engineer :: A deliberate shutdown isn't an incident.
- [x] So the load balancer stops sending new requests to an instance that's about to go away :: The instance drains while the others take the traffic.
- [ ] Because the database is already closed :: It's still open while the last requests finish.
```

## The .dockerignore and security posture

```text
.dockerignore (prevents secrets and large directories from entering the image):
  node_modules
  .env
  .git
  dist
  *.log
  coverage
  .nyc_output
  README.md
  .github

SECURITY CHECKLIST FOR A PRODUCTION CONTAINER:
  ✓ .env is in .dockerignore (secrets not in the image)
  ✓ Image runs as non-root user (USER node in Dockerfile)
  ✓ No development dependencies in the image (npm ci --omit=dev)
  ✓ Base image is pinned (node:20.11.0-alpine not node:latest — latest can change)
  ✓ No secrets in Dockerfile (use ENV with runtime injection, not baked values)
  ✓ Image is scanned for vulnerabilities (docker scout, Snyk, Trivy in CI)
```

**SE lens:** Pinning the base image (`node:20.11.0-alpine` rather than `node:20-alpine`) applies the same principle as the package lock file: the exact version is recorded so that rebuilding the image next month uses the same base, not a newer one that might have breaking changes or new vulnerabilities. The tradeoff: you must manually update the pin to get security patches. Most teams automate this with Dependabot or Renovate, which opens a PR when a new Node.js image is available.

**Common mistakes in production:**
- Not handling SIGTERM — the platform sends SIGTERM when deploying. If the process ignores it (the default Node.js behaviour kills the process immediately after a 30-second grace period), in-flight requests are dropped. Always handle SIGTERM.
- Health check that always returns 200 — a health check that does not verify the database connection hides DB outages. The platform thinks the instance is healthy, keeps routing traffic, and all requests fail. Make the health check actually check dependencies.
- Leaking environment variables in logs — `console.log('Starting with config:', config)` logs `jwtSecret` to the log aggregation system. Log only non-secret fields: `console.log('Starting with port:', config.port, 'env:', config.nodeEnv)`.

**Debug tip:** To simulate the production environment locally:
```text
  docker build -t my-app .
  docker run \
    -p 3000:3000 \
    -e DATABASE_URL=postgres://localhost:5432/mydb \
    -e JWT_SECRET=test-secret \
    -e NODE_ENV=production \
    my-app

  Then: curl http://localhost:3000/health
  Expected: {"status":"ok","version":"unknown"}
```
Running the container locally with production env vars is the closest you can get to reproducing a production issue without actually having access to production. Many "works locally, breaks in production" bugs are caught this way.

## Challenge: production_startup

Write the lifecycle of a production server: `createProductionServer(env, deps)` returns `{ start, stop, getHealth }`. `deps` is the platform: `listen(port)` and `close()` return promises (`close` resolves once the requests in flight have finished), `checkDb()` resolves to true or false or rejects, and `onSignal(name, handler)` registers a signal handler.

- `start()`: check config **before** listening (`DATABASE_URL` required: `Error('DATABASE_URL is required')`; `PORT` default 3000; `NODE_ENV` default `'production'`), `await listen(port)`, register a `'SIGTERM'` handler that calls `stop()`, and return `{ port, nodeEnv }`.
- `getHealth()`: `{ status: 'shutting down' }` once stopping has begun; otherwise `{ status: 'ok' }` when the database answers true, and `{ status: 'error', message: 'Database unavailable' }` when it answers false **or** throws.
- `stop()`: from its first call, health reports shutting down; it resolves when `close()` does. Calling it twice (a signal and a manual stop) closes once and returns the same promise.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep one variable, `let stopping = null`. `stop()` sets it to `deps.close()` the first time and returns it every time.
---
`getHealth` checks `stopping` first, then wraps `await deps.checkDb()` in `try`/`catch`.
---
In `start`, throw before `listen` is called; register the signal after listening: `deps.onSignal('SIGTERM', () => stop())`.
```

```challenge javascript
function createProductionServer(env, deps) {
  // return { start, stop, getHealth }
}
```

```test
const errorOf = async (promise) => { try { await promise; return 'no error' } catch (error) { return error.message } }
const log = []
let dbUp = true
let releaseClose = null
const signals = {}
const deps = { listen: async (port) => { log.push(`listen:${port}`) }, close: () => new Promise((resolve) => { log.push('close'); releaseClose = resolve }), checkDb: async () => { if (dbUp === 'throw') throw new Error('ECONNREFUSED'); return dbUp }, onSignal: (name, handler) => { signals[name] = handler } }
assert await errorOf(createProductionServer({ PORT: '3000' }, deps).start()) === 'DATABASE_URL is required' && log.length === 0
const server = createProductionServer({ PORT: '8080', DATABASE_URL: 'postgres://db' }, deps)
const info = await server.start()
assert info.port === 8080 && info.nodeEnv === 'production' && log.join() === 'listen:8080' && typeof signals.SIGTERM === 'function'
const healthy = await server.getHealth()
dbUp = false; const down = await server.getHealth(); dbUp = 'throw'; const crashed = await server.getHealth(); dbUp = true
assert healthy.status === 'ok' && down.message === 'Database unavailable' && crashed.status === 'error' && crashed.message === 'Database unavailable'
signals.SIGTERM(); const second = server.stop()
assert (await server.getHealth()).status === 'shutting down' && log.filter((entry) => entry === 'close').length === 1
let stopped = false; second.then(() => { stopped = true }); await new Promise((resolve) => setTimeout(resolve, 5)); const beforeRelease = stopped; releaseClose(); await second
assert beforeRelease === false && stopped === true
```

```solution
function createProductionServer(env, deps) {
  let stopping = null

  async function start() {
    if (!env.DATABASE_URL) throw new Error('DATABASE_URL is required')
    const port = Number(env.PORT || 3000)
    const nodeEnv = env.NODE_ENV || 'production'
    await deps.listen(port)
    deps.onSignal('SIGTERM', () => stop())
    return { port, nodeEnv }
  }

  function stop() {
    if (!stopping) stopping = deps.close()
    return stopping
  }

  async function getHealth() {
    if (stopping) return { status: 'shutting down' }
    try {
      if (await deps.checkDb()) return { status: 'ok' }
    } catch {
      // an unreachable database counts as down
    }
    return { status: 'error', message: 'Database unavailable' }
  }

  return { start, stop, getHealth }
}
```

## Challenge: structured_logger

Production logs are read by machines first: one JSON object per line, filterable by level, searchable by field. And they must never contain secrets, because logs are copied to more places than any database. Write `createLogger({ level, now, write })`:

- Methods `debug`, `info`, `warn`, `error`, each `(message, fields)`. Messages below `level` are dropped (order: debug, info, warn, error).
- Each line is `write(JSON.stringify(...))` of the fields plus `time` (ISO string of `now()` milliseconds), `level` and `message`. Those three always win over a field with the same name.
- Any field whose **name** contains `password`, `token`, `secret`, `authorization` or `apikey`/`api_key` (any case) is replaced by `'[REDACTED]'`, at any depth in nested objects.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`const SECRET = /password|token|secret|authorization|api_?key/i` tests a field's name.
---
A recursive `redact(value)`: for an object, `Object.fromEntries(Object.entries(value).map(([key, v]) => [key, SECRET.test(key) ? '[REDACTED]' : redact(v)]))`; arrays map; anything else is returned as it is.
---
Spread the redacted fields first, then `time`, `level`, `message`, so those win.
```

```challenge javascript
function createLogger({ level = 'info', now = () => Date.now(), write = console.log } = {}) {
  // return { debug, info, warn, error }
}
```

```test
const lines = []
const logger = createLogger({ level: 'info', now: () => 0, write: (line) => lines.push(line) })
logger.debug('cache miss', { key: 'u1' })
logger.info('user signed in', { userId: 42, password: 'hunter2' })
logger.error('payment failed', { order: { id: 7, cardToken: 'tok_123' }, headers: { Authorization: 'Bearer abc' }, level: 'debug', API_KEY: 'k' })
const entries = lines.map((line) => JSON.parse(line))
assert lines.length === 2 && typeof lines[0] === 'string'
assert entries[0].message === 'user signed in' && entries[0].level === 'info' && entries[0].userId === 42 && entries[0].time === '1970-01-01T00:00:00.000Z'
assert entries[0].password === '[REDACTED]' && !/hunter2|tok_123|Bearer/.test(lines.join())
assert entries[1].order.id === 7 && entries[1].order.cardToken === '[REDACTED]' && entries[1].headers.Authorization === '[REDACTED]' && entries[1].API_KEY === '[REDACTED]'
assert entries[1].level === 'error' && entries[1].message === 'payment failed'
const quiet = []; const warnOnly = createLogger({ level: 'warn', now: () => 0, write: (line) => quiet.push(line) }); warnOnly.info('x'); warnOnly.warn('disk 91% full'); warnOnly.error('down')
assert quiet.length === 2 && JSON.parse(quiet[0]).level === 'warn'
```

```solution
const LEVELS = ['debug', 'info', 'warn', 'error']
const SECRET_FIELD = /password|token|secret|authorization|api_?key/i

function redact(value) {
  if (Array.isArray(value)) return value.map(redact)
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [key, SECRET_FIELD.test(key) ? '[REDACTED]' : redact(inner)]),
    )
  }
  return value
}

function createLogger({ level = 'info', now = () => Date.now(), write = console.log } = {}) {
  const minimum = LEVELS.indexOf(level)
  const logger = {}
  for (const name of LEVELS) {
    logger[name] = (message, fields = {}) => {
      if (LEVELS.indexOf(name) < minimum) return
      write(JSON.stringify({ ...redact(fields), time: new Date(now()).toISOString(), level: name, message }))
    }
  }
  return logger
}
```
