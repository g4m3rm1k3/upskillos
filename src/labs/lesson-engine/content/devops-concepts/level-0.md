---
series: devops-concepts
level: 0
title: What DevOps Is
lang: javascript
---

# What DevOps Is

A programmer who only knows how to write code is like a chef who only knows how to cook but has never seen a kitchen, a supplier, or a customer. DevOps is the discipline that connects writing code to running code — the entire pipeline from your local machine to a production server that real users hit.

DevOps is not a job title, a toolset, or a department. It is a set of practices that close the gap between software development (Dev) and software operations (Ops). The core insight: the people who write code and the people who run it should work as one team, sharing responsibility for the software's behaviour in production. By the end of this series you will understand how code gets from your laptop to a server, why CI/CD pipelines exist, what containers are and why they matter, how environment variables keep secrets out of code, and what deployment means in practice.

## What "running code" means

When you run `node server.js` on your laptop, you are a developer. When that same code runs on a server, processes requests from users, and must not go down at 3 AM — that is operations. DevOps merges these two worlds.

```text
THE JOURNEY OF A LINE OF CODE:

  You write:
    git commit -m "add search feature"
    git push

  Automated pipeline runs:
    → build: npm install && tsc (compile TypeScript, bundle JS)
    → test:  npm test (unit tests, integration tests)
    → lint:  eslint . (catch common mistakes)
    → If all pass: the code is eligible for deployment

  Deployment:
    → Code is packaged (as a container image, a zip file, a binary, etc.)
    → Package is pushed to a server (EC2, Heroku, Fly.io, Render, etc.)
    → Server process restarts with the new version
    → Real users now run your code

  Monitoring:
    → Server logs requests, errors, and performance
    → Alerts fire if error rates spike
    → On-call engineer investigates and fixes
```

**CS lens:** The journey from source code to running process is a **compilation and deployment pipeline** — a directed acyclic graph (DAG) of transformations. Each step (lint → test → build → package → deploy) takes its input from the previous step's output and produces a new artifact. This is the same pattern as a compiler's multi-pass architecture: parsing → type-checking → optimisation → code generation. The difference is that a DevOps pipeline's final artifact is not a binary but a running process in a known environment.

## The problem DevOps solves

Before DevOps was formalised, the typical workflow looked like this:

```text
BEFORE DEVOPS (the "wall of confusion"):

  Developer:  "It works on my machine."
              Zips up the code, throws it over to Ops.

  Operations: "It crashed on the server."
              Sends it back.

  Developer:  "But it works on MY machine..."

WHY DOES THIS HAPPEN?
  The developer's laptop and the production server are DIFFERENT environments:
  → Different operating systems (macOS vs Ubuntu Linux)
  → Different versions of Node.js (18.x vs 20.x)
  → Different installed packages (global npm packages on one, not the other)
  → Different environment variables (DATABASE_URL is set on one, not the other)
  → Different file paths, available ports, network configuration

DevOps practices fix this by:
  → Defining the environment precisely (containers, lock files, .nvmrc)
  → Automating the deployment (CI/CD pipelines — no manual steps)
  → Making the production environment observable (logs, metrics, alerts)
  → Treating infrastructure as code (reproducible, reviewable, versioned)
```

## The four core DevOps practices

```text
1. VERSION CONTROL
   All code (and ideally, all infrastructure configuration) lives in Git.
   Every change is reviewed, logged, and reversible.
   No change goes to production without going through Git.

2. CONTINUOUS INTEGRATION (CI)
   Every push to the repository automatically runs tests and checks.
   If tests fail, the build is "red" — no deployment until it is green.
   Goal: catch bugs in the integration step (when code merges), not in production.

3. CONTINUOUS DELIVERY / DEPLOYMENT (CD)
   Once CI passes, code is automatically packaged and made ready to deploy.
   Continuous Delivery:   the pipeline can deploy at any time (with a human click).
   Continuous Deployment: the pipeline deploys automatically on every green build.

4. MONITORING AND OBSERVABILITY
   Running code must be observed: logs, metrics, health checks, error tracking.
   If a deployment breaks production, monitoring detects it; alerts fire; engineers respond.
   Without monitoring, broken production code is invisible until a user complains.
```

**SE lens:** These four practices form a **feedback loop**. Version control captures intent. CI amplifies confidence. CD delivers value. Monitoring closes the loop — it tells you whether what you delivered actually works. A team with a fast, reliable feedback loop ships confidently and recovers from mistakes quickly. A team without one ships fearfully and discovers mistakes from customer support tickets.

```check
What separates continuous **delivery** from continuous **deployment**?
- [x] Delivery keeps every passing change ready to release and a person decides when; deployment releases every passing change automatically :: Both need the same pipeline; deployment removes the human button.
- [ ] Delivery is for front ends, deployment for back ends :: The terms say nothing about the kind of app.
- [ ] They are two names for the same thing :: The difference is who presses release.
```

```check
"It works on my machine." Which practice most directly stops that?
- [ ] More code review :: Reviewers read code; they don't run it in production's environment.
- [x] Building once in CI, in a defined environment (a container), with configuration from environment variables :: The same artifact runs everywhere; only the configuration changes.
- [ ] Deploying less often :: Bigger, rarer releases make it worse.
```

## What a typical project structure looks like

```text
PROJECT FILES WITH DEVOPS IN MIND:

  my-app/
  ├── src/                    ← application code
  ├── tests/                  ← automated tests
  ├── package.json            ← dependencies (the lock file pins exact versions)
  ├── package-lock.json       ← exact dependency tree (reproducible installs)
  ├── .nvmrc                  ← pinned Node.js version ("20.11.0")
  ├── .env.example            ← template showing WHAT env vars are needed (no values)
  ├── .env                    ← actual env vars with values (NOT committed to Git — in .gitignore)
  ├── Dockerfile              ← describes the container image (pinned OS + runtime)
  ├── .github/
  │   └── workflows/
  │       └── ci.yml          ← GitHub Actions: the CI/CD pipeline
  └── README.md               ← how to run the project locally

Key principle: the repository contains EVERYTHING needed to reproduce the build.
  If a new developer clones the repo and follows the README, it should just work.
  This means: pinned dependencies, documented setup steps, no "you also need to install X globally."
```

**Common mistakes:**
- Committing `.env` files to Git — this leaks secrets (API keys, database passwords) to anyone with repository access. Add `.env` to `.gitignore` immediately; it can never be removed from Git history without a full scrub.
- Not pinning dependency versions — `npm install lodash` without a version constraint means different developers (and the CI server) may get different versions. Use `package-lock.json` and commit it.
- Not having automated tests — without tests, CI cannot verify correctness. A pipeline that only runs `npm install` and `npm build` gives false confidence: the build may succeed while the logic is broken.

**Debug tip:** When something works locally but fails on the CI server or in production, the cause is almost always an environment difference: different Node.js version, missing environment variable, different installed dependencies, or different OS behaviour. Compare the environments systematically: node version → npm version → installed packages → environment variables. The `.nvmrc` file, `package-lock.json`, and environment variable documentation exist precisely to eliminate these differences.

## Challenge: devops_concepts

"Never deploy on red" as code. A CI run is `{ event, branch, checks }`, where each check is `{ name, status }` and status is `'passed'`, `'failed'` or `'pending'`. Write `shouldDeploy(run)`, returning `{ deploy, reason }`:

1. Only a `'push'` to `'main'` deploys: otherwise `reason: 'only pushes to main deploy'`.
2. Any failed check: `reason: 'failed: lint, test'` (the failed names, in order).
3. Any check still pending: `reason: 'waiting for: build'`.
4. No checks at all: `reason: 'no checks ran'`. A pipeline that tested nothing hasn't earned a deploy.
5. Otherwise `{ deploy: true, reason: 'all checks passed' }`.

The rules apply in that order, so a run with a failure and a pending check reports the failure.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Start with the branch rule: `if (run.event !== 'push' || run.branch !== 'main')`.
---
`const failed = run.checks.filter((check) => check.status === 'failed').map((check) => check.name)`, then `failed.join(', ')` in the reason.
---
The same for pending; then the empty case; then deploy.
```

```challenge javascript
function shouldDeploy(run) {
  // return { deploy, reason }
}
```

```test
const passed = (name) => ({ name, status: 'passed' })
const push = (checks) => ({ event: 'push', branch: 'main', checks })
assert shouldDeploy(push([passed('lint'), passed('test')])).deploy === true && shouldDeploy(push([passed('lint')])).reason === 'all checks passed'
assert shouldDeploy({ event: 'pull_request', branch: 'main', checks: [passed('test')] }).reason === 'only pushes to main deploy' && shouldDeploy({ event: 'push', branch: 'feature', checks: [] }).deploy === false
assert shouldDeploy(push([{ name: 'lint', status: 'failed' }, passed('build'), { name: 'test', status: 'failed' }])).reason === 'failed: lint, test'
assert shouldDeploy(push([passed('lint'), { name: 'build', status: 'pending' }])).reason === 'waiting for: build' && shouldDeploy(push([{ name: 'e2e', status: 'pending' }, { name: 'unit', status: 'failed' }])).reason === 'failed: unit'
assert shouldDeploy(push([])).deploy === false && shouldDeploy(push([])).reason === 'no checks ran'
```

```solution
function namesWith(checks, status) {
  return checks.filter((check) => check.status === status).map((check) => check.name)
}

function shouldDeploy(run) {
  if (run.event !== 'push' || run.branch !== 'main') {
    return { deploy: false, reason: 'only pushes to main deploy' }
  }
  const failed = namesWith(run.checks, 'failed')
  if (failed.length > 0) return { deploy: false, reason: `failed: ${failed.join(', ')}` }
  const pending = namesWith(run.checks, 'pending')
  if (pending.length > 0) return { deploy: false, reason: `waiting for: ${pending.join(', ')}` }
  if (run.checks.length === 0) return { deploy: false, reason: 'no checks ran' }
  return { deploy: true, reason: 'all checks passed' }
}
```

## Challenge: error_rate_alert

CI/CD tells you a change passed its tests; monitoring tells you it works for real users. Write the core of an error-rate alert: `errorRateAlert(requests, now, options)`.

- `requests` is a list of `{ at, status }` (`at` in milliseconds).
- Only requests in the last `options.windowMs` count: `now - at < windowMs`, and not in the future.
- An error is a status of 500 or more. A 404 is the client's mistake, not an outage.
- Return `{ total, errors, rate, alert }`, where `rate` is `errors / total` (0 when there are no requests).
- `alert` is true when `rate > options.threshold` **and** `total >= options.minRequests`: one failure out of one request at 3 a.m. shouldn't page anyone.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Filter first: `requests.filter((r) => r.at <= now && now - r.at < options.windowMs)`.
---
Count errors with `status >= 500`; guard the division: `total === 0 ? 0 : errors / total`.
---
Both conditions for the alert: `rate > options.threshold && total >= options.minRequests`.
```

```challenge javascript
function errorRateAlert(requests, now, options) {
  // return { total, errors, rate, alert }
}
```

```test
const options = { windowMs: 60000, threshold: 0.05, minRequests: 20 }
const ok = Array.from({ length: 18 }, (_, i) => ({ at: 100000 + i * 1000, status: 200 }))
const requests = [...ok, { at: 130000, status: 503 }, { at: 131000, status: 500 }, { at: 132000, status: 404 }, { at: 10000, status: 500 }, { at: 200000, status: 500 }]
const result = errorRateAlert(requests, 150000, options)
assert result.total === 21 && result.errors === 2
assert Math.abs(result.rate - 2 / 21) < 1e-9 && result.alert === true
assert errorRateAlert([{ at: 0, status: 500 }], 10, options).alert === false && errorRateAlert([{ at: 0, status: 500 }], 10, options).rate === 1
assert errorRateAlert([], 0, options).rate === 0 && errorRateAlert([], 0, options).alert === false
assert errorRateAlert(requests, 150000, { ...options, threshold: 0.1 }).alert === false && errorRateAlert(requests, 159999, options).total === 21 && errorRateAlert(requests, 160000, options).total === 20
```

```solution
function errorRateAlert(requests, now, options) {
  const recent = requests.filter((request) => request.at <= now && now - request.at < options.windowMs)
  const total = recent.length
  const errors = recent.filter((request) => request.status >= 500).length
  const rate = total === 0 ? 0 : errors / total
  const alert = rate > options.threshold && total >= options.minRequests
  return { total, errors, rate, alert }
}
```
