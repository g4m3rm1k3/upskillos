---
series: devops-concepts
level: 4
title: Deployment — Getting Code to Production
lang: javascript
---

# Deployment — Getting Code to Production

Deployment is the moment your code leaves the safety of your development environment and becomes the thing real users interact with. It is the most consequential step in the development cycle — and historically, the most feared. Deployments failed unpredictably, required manual steps that different people performed differently, and took the site offline for maintenance windows.

Modern deployment practices make deployment routine: small changes, automated, frequent, with fast rollback. By the end of this lesson you will understand deployment strategies (how to move from old code to new code without downtime), what hosting platforms do, and how to reason about production incidents.

## What deployment means at each layer

```text
WHAT CHANGES IN A DEPLOYMENT:

  Code:
    New version of the application is available (built and tested).

  Deployment step:
    The running process is replaced with the new version.
    For a Node.js server, this means: stop the old process, start the new one.
    OR: for zero-downtime deployments, new processes start BEFORE old ones stop.

  The goal:
    Users must not notice. No requests should fail. No data should be lost.
    The transition from old version to new version should be seamless.
```

## Deployment strategies

```text
STRATEGY 1: RECREATE (simplest, has downtime)
  Stop all old instances. Start all new instances.
  → Brief downtime between stop and start.
  → Simple to implement.
  → Only acceptable for development/staging or for services with no real users.

STRATEGY 2: ROLLING UPDATE (most common)
  Replace instances one at a time (or a few at a time).
  At any moment, some instances run the old version, some the new.
  → No downtime (traffic is always being served).
  → Risk: old and new versions run simultaneously — be careful with breaking changes.
  → Used by: Kubernetes (default), most PaaS platforms.

STRATEGY 3: BLUE-GREEN
  Two identical environments: "blue" (current production) and "green" (new version).
  Deploy to green. Test green. Switch traffic from blue to green (instant load balancer flip).
  Keep blue running for fast rollback.
  → No downtime. Instant rollback (flip back to blue).
  → More expensive (two environments).
  → Best for high-traffic, low-risk-tolerance systems.

STRATEGY 4: CANARY
  Route a small percentage of traffic (e.g. 1%, 5%) to the new version.
  Monitor error rates and performance.
  Gradually increase the percentage if metrics are healthy.
  Roll back if metrics degrade.
  → Limits blast radius of a bad deployment.
  → Used by: Netflix, Google, Amazon for large-scale services.
```

**CS lens:** These deployment strategies are all variants of **state transition with invariant preservation**. The invariant is: "at least one healthy instance is serving traffic at all times." Recreate violates this invariant (there is a gap). Rolling update, blue-green, and canary preserve it. The tradeoff is complexity vs. risk. Violating the invariant is only acceptable when the service is not mission-critical or when the window of downtime is planned and communicated.

## Hosting platforms

You do not need to manage your own servers to deploy. Platform-as-a-Service (PaaS) providers manage the infrastructure; you provide the code or container.

```text
HOSTING OPTIONS (roughly in order of abstraction):

  BARE METAL / VPS (e.g. DigitalOcean Droplet, Hetzner):
    You provision a virtual machine, install the OS, Node.js, configure nginx, etc.
    Full control. Full responsibility. Steep operational overhead.

  PLATFORM AS A SERVICE (e.g. Heroku, Render, Railway, Fly.io):
    You push code or a container. The platform handles OS, networking, scaling.
    Simple deployments. Limited configuration. Higher cost at scale.
    Render: git push → auto-deploy. Docker support. Free tier.
    Fly.io:  docker build → fly deploy. Global anycast networking.

  CONTAINER ORCHESTRATION (e.g. AWS ECS, Kubernetes, Google Cloud Run):
    You provide a container image. The platform schedules and runs it.
    Scales to many instances. More configuration. Used for production at scale.

  SERVERLESS (e.g. AWS Lambda, Cloudflare Workers, Vercel Edge Functions):
    You provide a function. The platform runs it on demand (per request).
    No servers to manage. Scales to zero (no cost when idle).
    Cold starts, execution time limits, stateless-only.
```

## A deployment to Render (example)

Render is a common PaaS for Node.js applications. Connecting it to GitHub enables automatic deployments on push.

```text
SETUP:
  1. Connect repository: Render → New Web Service → Connect GitHub repo
  2. Configure:
     Runtime: Node
     Build command: npm ci && npm run build
     Start command: node dist/server.js
     Environment variables: set DATABASE_URL, PORT, NODE_ENV in Render dashboard
  3. Every push to 'main' triggers:
     → Render clones the repo
     → Runs the build command
     → Starts the new process (rolling update)
     → Old process is stopped when the new one is healthy

FOR DOCKER DEPLOYMENTS:
  Build command: docker build -t my-app .
  Start: docker run -p 3000:3000 my-app
  OR:   push the image to a registry, configure Render to pull it
```

## Environment variables in production

```javascript
// On any PaaS:
//   You set environment variables in the platform's dashboard (NOT in .env).
//   The platform injects them into the process at runtime.
//   Your code reads them as always: process.env.DATABASE_URL

// The critical ones for a Node.js server in production:
const requiredVars = [
  'DATABASE_URL',      // where the database is
  'JWT_SECRET',        // long random string for signing tokens
  'NODE_ENV',          // 'production'
  'PORT',              // usually set automatically by the platform
]

// On startup, validate all required env vars exist:
function validateEnv() {
  const missing = requiredVars.filter(name => !process.env[name])
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`)
  }
}

validateEnv()   // call before doing anything else — fail fast if misconfigured
```

**SE lens:** The "fail fast" principle applied to environment variables means that a misconfigured server crashes immediately on startup with a clear error message, rather than running for 30 minutes and then crashing when it first tries to connect to the database. Fast failures are easier to diagnose and fix than slow failures. In production, a quick restart with a clear log entry beats a prolonged degraded state with cryptic errors.

```check
A release drops a database column that the **old** version of the app still reads, and it goes out as a rolling update. What happens?
- [x] Old instances still serving traffic start failing as soon as the migration runs :: Expand and contract: first ship code that stops reading the column, drop the column in a later release.
- [ ] Nothing: the rolling update replaces old instances first :: During a rolling update old and new run side by side.
- [ ] The migration waits until all old instances are gone :: Migrations don't know which app versions are running.
```

```check
Right after a deploy, an instance's `/health` starts returning 503. What should the platform do?
- [ ] Keep sending it traffic; it may recover :: Users would hit the failing instance meanwhile.
- [x] Stop routing traffic to it, and stop or roll back the rollout :: Health checks exist so a bad instance never serves users.
- [ ] Restart the load balancer :: The load balancer is fine; the instance isn't.
```

## Production incidents: what happens when things break

```text
THE PRODUCTION INCIDENT LIFECYCLE:

  DETECTION:
    Monitoring detects elevated error rates (> 1% of requests returning 500).
    OR: a user reports a problem.
    OR: a health check endpoint (/health) starts returning a non-200 status.

  RESPONSE:
    On-call engineer is paged (PagerDuty, OpsGenie, Slack alert).
    Incident channel is opened. Others are notified.

  DIAGNOSIS:
    Check logs: what errors are appearing? (log aggregation: Datadog, Logtail, Papertrail)
    Check metrics: which service is affected? Is it the DB, the API, a specific endpoint?
    Check recent deployments: was there a deploy in the last hour?

  MITIGATION (stop the bleeding):
    If a bad deployment: ROLLBACK immediately (deploy the previous version).
    If a dependency outage: enable a fallback or disable the affected feature.
    Prioritise restoring service over diagnosing the root cause.

  ROOT CAUSE ANALYSIS (after service is restored):
    What happened? Why? What did we miss?
    Write a blameless post-mortem: facts only, no blame, systemic improvements.
```

**Common mistakes:**
- Not testing the production deployment process before needing it for real — practice rollbacks when things are calm, not during an incident.
- Not having a health check endpoint — a `/health` route that returns `200 OK` (or `503 Service Unavailable` if the DB is down) lets the platform detect unhealthy instances and restart them automatically. Without it, the platform may route traffic to a broken process.
- Deploying too many changes at once — large deployments are harder to diagnose when they break. Small, frequent deployments are easier to roll back and easier to diagnose.

**Debug tip:** When a production deployment breaks and you need to diagnose it quickly: first look at logs from around the deployment time. Look for the first error — that is likely the root cause, not subsequent errors that cascade from it. Then compare the diff: `git diff <previous-tag> <new-tag>` shows exactly what changed. The combination of "first error in logs" and "what changed in the code" almost always points to the cause within a few minutes.

## Challenge: deployment_reasoning

Simulate a rolling update with automatic rollback. `rollingUpdate(instances, newVersion, isHealthy)`:

- Replace instances **one at a time, in order**. After each replacement, call `isHealthy(index, newVersion)`.
- If it returns false, put **every** replaced instance back to the version it had before, in one step, and stop.
- Record a snapshot (a copy of the array) after every change, the rollback included.
- Return `{ result, instances, history }`, with `result` `'complete'` or `'rolled back'`. Don't change the array you were given: it's the record of what was running before.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Work on a copy: `const current = [...instances]`. The original array is how you know what to restore.
---
After `current[i] = newVersion`, push `[...current]` to `history`, then check health.
---
To roll back: `for (let j = 0; j <= i; j++) current[j] = instances[j]`, then one more snapshot.
```

```challenge javascript
function rollingUpdate(instances, newVersion, isHealthy) {
  // replace one at a time; roll back on the first unhealthy instance
}
```

```test
const done = rollingUpdate(['v1', 'v1', 'v1'], 'v2', () => true)
assert done.result === 'complete' && done.instances.join() === 'v2,v2,v2' && done.history.length === 3 && done.history[0].join() === 'v2,v1,v1'
assert done.history.every((snapshot, k) => snapshot.filter((v) => v === 'v2').length === k + 1)
const calls = []
const original = ['v1', 'v1', 'v1']
const failed = rollingUpdate(original, 'v2', (index) => { calls.push(index); return index < 1 })
assert failed.result === 'rolled back' && failed.instances.join() === 'v1,v1,v1' && failed.history.length === 3 && failed.history[1].join() === 'v2,v2,v1'
const input = ['v1', 'v1']
rollingUpdate(input, 'v2', () => true)
assert calls.join() === '0,1' && original.join() === 'v1,v1,v1' && input.join() === 'v1,v1'
assert rollingUpdate(['v1', 'v1.1', 'v1'], 'v2', (index) => index !== 2).instances.join() === 'v1,v1.1,v1'
```

```solution
function rollingUpdate(instances, newVersion, isHealthy) {
  const current = [...instances]
  const history = []

  for (let i = 0; i < current.length; i++) {
    current[i] = newVersion
    history.push([...current])
    if (!isHealthy(i, newVersion)) {
      for (let j = 0; j <= i; j++) current[j] = instances[j]
      history.push([...current])
      return { result: 'rolled back', instances: current, history }
    }
  }

  return { result: 'complete', instances: current, history }
}
```

## Challenge: canary_routing

A canary release sends a small share of users to the new version first. Write `routeRequest(userId, canaryPercent)`, returning `'canary'` or `'stable'`:

- **Sticky**: the same user always gets the same answer for the same percentage, so nobody flips between versions on every click. No randomness.
- Roughly `canaryPercent` percent of users get `'canary'`.
- Raising the percentage only **adds** users: everyone on the canary at 5% is still on it at 20%.

Hash the id to a bucket from 0 to 99 and compare it with the percentage. A good hash spreads similar ids (`user-1`, `user-2`, ...) across buckets: multiply as you go, `hash = (hash * 31 + charCode) % 1000003`. Just adding the character codes clusters them.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`const bucket = [...userId].reduce((hash, ch) => (hash * 31 + ch.charCodeAt(0)) % 1000003, 7) % 100`.
---
`return bucket < canaryPercent ? 'canary' : 'stable'`.
---
That comparison is also why raising the percentage only adds users: a bucket below 5 is below 20 too.
```

```challenge javascript
function routeRequest(userId, canaryPercent) {
  // 'canary' or 'stable', the same answer every time for a user
}
```

```test
const users = Array.from({ length: 1000 }, (_, i) => `user-${i}`)
const share = (percent) => users.filter((id) => routeRequest(id, percent) === 'canary').length
assert [1, 2, 3, 4, 5].every(() => routeRequest('user-42', 30) === routeRequest('user-42', 30))
assert share(0) === 0 && share(100) === 1000
assert share(10) >= 50 && share(10) <= 150 && share(50) >= 400 && share(50) <= 600
assert users.filter((id) => routeRequest(id, 5) === 'canary').every((id) => routeRequest(id, 20) === 'canary')
```

```solution
function bucketOf(userId) {
  return [...userId].reduce((hash, ch) => (hash * 31 + ch.charCodeAt(0)) % 1000003, 7) % 100
}

function routeRequest(userId, canaryPercent) {
  return bucketOf(userId) < canaryPercent ? 'canary' : 'stable'
}
```
