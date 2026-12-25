---
series: devops-concepts
level: 2
title: CI/CD — Automating the Pipeline
lang: javascript
---

# CI/CD — Automating the Pipeline

Before continuous integration existed, teams integrated code infrequently — sometimes only once every few weeks. Each integration was a painful event: merging code that had diverged for weeks, resolving hundreds of conflicts, discovering that things that worked separately did not work together. The longer you waited to integrate, the worse the integration became.

CI/CD inverts this: integrate constantly (every push), test automatically, and deliver quickly. The result is a system where bugs are caught at the moment they are introduced, not weeks later when the context is gone and the fix is expensive. By the end of this lesson you will understand what CI/CD pipelines do, how to write a basic GitHub Actions workflow, and what makes a pipeline trustworthy.

## What CI/CD is

```text
CONTINUOUS INTEGRATION (CI):
  Every time code is pushed to the repository, a pipeline runs automatically:
    1. Check out the code
    2. Install dependencies
    3. Run linters and type checkers
    4. Run tests
    5. Build the application
  If any step fails, the pipeline is "red" — the build is broken.
  The team's first priority is to fix a broken build (it blocks everyone else).

CONTINUOUS DELIVERY (CD):
  After CI passes, the build artifact (container image, zip, binary) is:
    1. Packaged automatically
    2. Pushed to a staging environment (for final human verification)
    3. Made available to deploy to production with a single click

CONTINUOUS DEPLOYMENT:
  Same as Continuous Delivery but the production deployment is also automated.
  Every green build goes to production automatically.
  Requires very high confidence in the test suite.
```

## A GitHub Actions workflow

GitHub Actions is the most common CI/CD platform for open-source and many commercial projects. A workflow is a YAML file that lives in `.github/workflows/`.

```yaml
# .github/workflows/ci.yml

name: CI

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  build-and-test:
    runs-on: ubuntu-latest          # the OS the pipeline runs on

    steps:
      - name: Check out code
        uses: actions/checkout@v4

      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'              # cache node_modules between runs (faster)

      - name: Install dependencies
        run: npm ci                 # ci installs exactly what's in the lock file

      - name: Run linter
        run: npm run lint

      - name: Run type check
        run: npm run typecheck      # tsc --noEmit

      - name: Run tests
        run: npm test

      - name: Build
        run: npm run build
```

```text
KEY GITHUB ACTIONS CONCEPTS:

  on:           When to run the workflow. 'push' and 'pull_request' are most common.
  jobs:         Independent units of work. Each job runs on its own VM.
  steps:        Sequential tasks within a job. Each step is either a shell command
                (run:) or a pre-built action (uses:).
  uses:         A reusable action from the GitHub Actions marketplace or a local file.
  runs-on:      The operating system. 'ubuntu-latest' is the default (cheapest/fastest).
  env:          Environment variables for the job or step.
    env:
      DATABASE_URL: ${{ secrets.DATABASE_URL }}
  secrets:      Encrypted values stored in GitHub repository settings.
                Accessed as ${{ secrets.SECRET_NAME }} in workflows.
```

**CS lens:** A CI pipeline is a **directed acyclic graph** (DAG) of computational steps. Each step depends on the output of previous steps. If any step fails, the subsequent steps do not run (short-circuit evaluation). GitHub Actions parallelises independent jobs — if you have a `lint` job and a `test` job with no dependency between them, they run simultaneously on separate VMs. This is pipeline parallelism: the same principle used in CPU instruction pipelines and data stream processing.

## What `npm ci` vs `npm install` means

```javascript
// npm install:
//   Resolves dependencies freshly. May update package-lock.json.
//   Good for: initial setup on developer machines, adding packages.

// npm ci:
//   Installs EXACTLY what is in package-lock.json. Never updates the lock file.
//   Deletes node_modules first, then installs from scratch.
//   Fails if package.json and package-lock.json are out of sync.
//   Good for: CI pipelines (reproducible, no surprises).

// WHY THIS MATTERS:
//   If you use 'npm install' in CI, the lock file may be silently ignored and
//   you could get a different version of a dependency than what's on your machine.
//   'npm ci' guarantees the exact same dependency tree as the lock file specifies.
```

```check
Why does CI run `npm ci` instead of `npm install`?
- [x] `npm ci` installs exactly what the lock file says and fails if `package.json` and the lock file disagree :: CI tests the dependency versions you'll ship, not whatever was newest today.
- [ ] `npm ci` is the only command that works without internet :: Both download packages.
- [ ] `npm install` can't run in a container :: It can; it just may change the lock file.
```

```check
Why run the pipeline on pull requests, not only on pushes to `main`?
- [ ] To deploy each pull request to production :: Pull requests are checked, not deployed.
- [x] To catch a broken change before it's merged, while `main` stays green :: The merge button is the cheapest place to stop a bug.
- [ ] GitHub requires it :: It's a choice you configure.
```

## Adding secrets to the pipeline

The pipeline often needs secrets (database URL for running integration tests, deployment credentials). These are set in the repository's settings and accessed via `secrets`.

```yaml
jobs:
  test:
    runs-on: ubuntu-latest
    env:
      DATABASE_URL: ${{ secrets.TEST_DATABASE_URL }}   # set in repo Settings → Secrets
      NODE_ENV: test

    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'npm' }
      - run: npm ci
      - run: npm test
```

```text
SECRETS IN GITHUB ACTIONS:
  Set at: repository Settings → Secrets and Variables → Actions → New repository secret
  Access in workflow: ${{ secrets.SECRET_NAME }}
  GitHub masks secret values in log output (replaces with ***).
  Never echo secrets in run: commands — they appear in logs before masking.
```

**SE lens:** The key discipline CI enforces is that the **main branch must always be deployable**. A red main branch means every developer on the team is affected — they cannot merge, they cannot deploy, and they inherit the broken state. This constraint creates a social contract: fix broken builds immediately, before anything else. Teams that let a red build sit for days lose the trust in CI that makes it valuable. A green main branch is a shared asset; a red one is a shared liability.

**Common mistakes:**
- Not using `npm ci` in the pipeline — `npm install` may silently install a different version of a package. Use `npm ci` for reproducible builds.
- Checking secrets into the workflow file — `DATABASE_URL: postgres://user:password@host/db` in the YAML file is committed to Git. Use `${{ secrets.DATABASE_URL }}` instead.
- Making the pipeline too slow — a CI pipeline that takes 20 minutes will be bypassed. Keep the fast feedback loop (lint, type check, unit tests) under 5 minutes. Run slower integration tests separately or in parallel.

**Debug tip:** When a CI pipeline fails with "module not found" or "command not found" but the code works locally, the most common cause is a dependency that is installed globally on your machine but not in the CI environment. Check `package.json` — everything the pipeline needs must be in `dependencies` or `devDependencies`. Run `npm ci` locally (it deletes `node_modules` first) to simulate the CI environment.

## Challenge: pipeline_config

Write a tiny CI runner: `runPipeline(event, steps)`, where `event` is `{ name, branch }` and each step is `{ name, run, onlyOnMain }`.

- Run the steps **in order**, one at a time. `run()` may return a value or a promise; `false`, or throwing, means the step failed.
- After a failure, every later step is `'skipped'` and is **not** run.
- A step with `onlyOnMain: true` (deploy) runs only for a `'push'` to `'main'`; otherwise it's `'skipped'`. A pull request **from** a branch **into** main is not a push to main.
- Return `{ ok, steps }`, with `steps` as `{ name, status }` in order and `status` one of `'passed'`, `'failed'`, `'skipped'`. `ok` is false if any step failed.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A `for...of` loop with `await step.run()` inside runs them one at a time; `forEach` with an async callback would not wait.
---
Wrap the call: `try { passed = (await step.run()) !== false } catch { passed = false }`.
---
Keep a `failed` flag; while it's set, push `'skipped'` without calling `run`.
```

```challenge javascript
async function runPipeline(event, steps) {
  // run steps in order; return { ok, steps }
}
```

```test
const ran = []
const step = (name, result, extra = {}) => ({ name, ...extra, run: async () => { ran.push(name); await new Promise((resolve) => setTimeout(resolve, 1)); if (result === 'throw') throw new Error('boom'); return result } })
const steps = [step('install', true), step('lint', true), step('test', true), step('build', true), step('deploy', true, { onlyOnMain: true })]
const pr = await runPipeline({ name: 'pull_request', branch: 'main' }, steps)
assert pr.ok === true && pr.steps.map((s) => s.status).join() === 'passed,passed,passed,passed,skipped' && ran.join() === 'install,lint,test,build'
const main = await runPipeline({ name: 'push', branch: 'main' }, steps)
assert main.steps[4].status === 'passed' && ran.filter((name) => name === 'deploy').length === 1
ran.length = 0
const red = await runPipeline({ name: 'push', branch: 'main' }, [step('lint', true), step('test', false), step('build', true), step('deploy', true, { onlyOnMain: true })])
assert red.ok === false && red.steps.map((s) => s.status).join() === 'passed,failed,skipped,skipped' && ran.join() === 'lint,test'
const crash = await runPipeline({ name: 'push', branch: 'feature' }, [step('lint', 'throw'), step('test', true)])
assert crash.ok === false && crash.steps.map((s) => s.status).join() === 'failed,skipped'
assert (await runPipeline({ name: 'push', branch: 'feature' }, [step('deploy', true, { onlyOnMain: true })])).steps[0].status === 'skipped'
```

```solution
async function runPipeline(event, steps) {
  const onMain = event.name === 'push' && event.branch === 'main'
  const results = []
  let failed = false

  for (const step of steps) {
    if (failed || (step.onlyOnMain && !onMain)) {
      results.push({ name: step.name, status: 'skipped' })
      continue
    }
    let passed
    try {
      passed = (await step.run()) !== false
    } catch {
      passed = false
    }
    results.push({ name: step.name, status: passed ? 'passed' : 'failed' })
    if (!passed) failed = true
  }

  return { ok: !failed, steps: results }
}
```

## Challenge: semver_ranges

`package.json` says `"express": "^4.18.2"`, and the lock file records the exact version installed. To know what `npm install` is allowed to pick, you need the range rules. Write `satisfies(version, range)` for versions like `'1.2.3'`:

- `'1.2.3'`: exactly that version.
- `'*'`: anything.
- `'~1.2.3'`: at least 1.2.3, same major **and** minor (patch updates only).
- `'^1.2.3'`: at least 1.2.3, same major. But for a 0.x version the minor is treated as breaking: `'^0.2.3'` allows 0.2.x from 0.2.3 up, and `'^0.0.3'` allows only 0.0.3.

Compare versions as **numbers**: 1.10.0 is newer than 1.9.0, though as text it sorts first.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`const parse = (v) => v.split('.').map(Number)`, and a `compare(a, b)` that returns the first non-zero difference of the three parts.
---
For `^` and `~`, reject anything below the base version first: `if (compare(v, base) < 0) return false`.
---
Caret: if the major is above 0, same major; else if the minor is above 0, major 0 and same minor; else exactly the base.
```

```challenge javascript
function satisfies(version, range) {
  // exact, *, ~ and ^ ranges
}
```

```test
assert satisfies('1.2.3', '^1.2.3') && satisfies('1.9.0', '^1.2.3') && satisfies('1.10.0', '^1.9.0') && !satisfies('2.0.0', '^1.2.3') && !satisfies('1.2.2', '^1.2.3')
assert satisfies('1.2.9', '~1.2.3') && !satisfies('1.3.0', '~1.2.3') && satisfies('1.2.10', '~1.2.9')
assert satisfies('1.2.3', '1.2.3') && !satisfies('1.2.4', '1.2.3') && satisfies('3.0.0', '*')
assert satisfies('0.2.9', '^0.2.3') && !satisfies('0.3.0', '^0.2.3') && !satisfies('0.2.2', '^0.2.3')
assert satisfies('0.0.3', '^0.0.3') && !satisfies('0.0.4', '^0.0.3') && !satisfies('1.0.0', '^0.2.3')
```

```solution
const parse = (version) => version.split('.').map(Number)

function compare(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] - b[i]
  }
  return 0
}

function satisfies(version, range) {
  if (range === '*') return true
  const v = parse(version)
  const operator = range[0]
  if (operator !== '^' && operator !== '~') return compare(v, parse(range)) === 0

  const base = parse(range.slice(1))
  if (compare(v, base) < 0) return false
  if (operator === '~') return v[0] === base[0] && v[1] === base[1]
  if (base[0] > 0) return v[0] === base[0]
  if (base[1] > 0) return v[0] === 0 && v[1] === base[1]
  return compare(v, base) === 0
}
```
