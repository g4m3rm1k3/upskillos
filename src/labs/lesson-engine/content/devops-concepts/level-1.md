---
series: devops-concepts
level: 1
title: Environment Variables and Configuration
lang: javascript
---

# Environment Variables and Configuration

Every non-trivial program needs some information that varies between environments: a database password in production is different from the one on a developer's laptop; an API key for the payment provider is different in test mode versus live mode; the port a server listens on might be 3000 locally and 8080 in a container.

This information must not be hardcoded in source code (it would leak into Git history), must not be different for different developers checking out the repo (it would cause "works on my machine" bugs), and must change between environments without requiring a code change. Environment variables are the standard solution to all three problems. By the end of this lesson you will know how to use environment variables in Node.js, why they exist, what should and should not be stored in them, and how to manage them safely across environments.

## What environment variables are

An environment variable is a named string value that the operating system makes available to every process it runs. Every program — not just Node.js — can read the environment variables set before it was started.

```javascript
// In Node.js, environment variables are on process.env:
console.log(process.env.PATH)           // the OS's executable search path
console.log(process.env.HOME)           // home directory (/Users/alice on macOS)
console.log(process.env.NODE_ENV)       // 'development', 'test', or 'production'
console.log(process.env.DATABASE_URL)   // set by deployment configuration
console.log(process.env.PORT)           // port for the server to listen on

// process.env values are ALWAYS strings (or undefined if not set):
const port = parseInt(process.env.PORT ?? '3000', 10)   // parse with a default
```

**What this shows:**

```text
HOW ENVIRONMENT VARIABLES ARE SET:

  Terminal (temporary — only lasts for that process):
    PORT=8080 node server.js          ← sets PORT for this run only

  Shell session (lasts until the shell closes):
    export PORT=8080
    node server.js

  .env file (read by libraries like 'dotenv' — for local development):
    # .env
    PORT=3000
    DATABASE_URL=postgres://localhost:5432/mydb
    JWT_SECRET=dev-secret-not-real

  CI/CD platform (set in platform UI — for automated pipelines):
    GitHub Actions → repository Settings → Secrets and Variables
    Heroku, Fly.io, Render → app environment settings

  Docker or container orchestration (passed to container at start time):
    docker run -e PORT=8080 -e DATABASE_URL=... my-image
```

**CS lens:** Environment variables are a form of **configuration injection** — the program's behaviour is determined not only by its source code but by the environment it runs in. This is the same principle as dependency injection (injecting the database instead of hardcoding it), applied at the process level rather than the function level. The operating system provides the injection point; the program reads from `process.env`; no source code changes are needed to change the configuration.

## The dotenv pattern for local development

The `dotenv` library is the standard way to manage local environment variables. It reads a `.env` file and populates `process.env` from it when the application starts.

```javascript
// At the very top of your entry point (server.js, index.js):
import 'dotenv/config'   // reads .env, adds variables to process.env

// Now all your .env variables are available:
const db = new Database(process.env.DATABASE_URL)
const server = createServer({ port: parseInt(process.env.PORT ?? '3000', 10) })
```

**What this shows:**

```text
.env FILE RULES:

  ✓ Create .env for local development
  ✓ Add .env to .gitignore — IMMEDIATELY, BEFORE the first commit
  ✓ Create .env.example (committed to Git) showing the NAMES of required vars, no values:
      PORT=
      DATABASE_URL=
      JWT_SECRET=
      STRIPE_SECRET_KEY=
  ✓ In the README: "copy .env.example to .env and fill in the values"
  ✓ In CI/production: set variables in the platform's secret manager, not in a file

  ✗ NEVER commit .env to Git (leaks secrets into Git history forever)
  ✗ NEVER put real secrets in .env.example (it IS committed)
  ✗ NEVER store API keys, passwords, or tokens in source code
```

## What belongs in environment variables

```text
SHOULD BE IN ENV VARS:
  ✓ Database connection strings (host, port, credentials)
  ✓ API keys for third-party services (Stripe, SendGrid, AWS, etc.)
  ✓ Secrets: JWT signing secrets, encryption keys, OAuth client secrets
  ✓ URLs for external services that differ between environments
  ✓ Feature flags that differ between environments
  ✓ PORT, HOST, NODE_ENV

SHOULD NOT BE IN ENV VARS:
  ✗ Application logic or business rules — these belong in code
  ✗ Data that changes at runtime (use a database instead)
  ✗ Very large configuration (use a config file, loaded by code)
  ✗ Anything that is the same in every environment (hardcode it in config)

SECURITY RULES:
  Env vars are accessible to all code in the process (including dependencies).
  A compromised npm package can read process.env.
  Use secret managers (AWS Secrets Manager, Doppler, Vault) for production secrets.
  Rotate secrets regularly. Never log process.env — it may print secrets to logs.
```

```check
Why is `.env` in `.gitignore`?
- [x] It holds secrets; once committed, they're in the history for everyone with access to the repository, forever :: Rotating a leaked key is the only real fix. Commit a `.env.example` with names and no values.
- [ ] Git can't store files that start with a dot :: `.gitignore` itself starts with a dot.
- [ ] It's too large :: It's a few lines.
```

```check
`MAX_CONNECTIONS=20` is set. What is `process.env.MAX_CONNECTIONS + 5`?
- [ ] `25` :: Environment variables are always strings.
- [x] `'205'` :: Convert at the boundary, in one config module, so the rest of the code gets real numbers.
- [ ] `NaN` :: `+` with a string concatenates.
```

## The NODE_ENV convention

`NODE_ENV` is the universal convention for indicating which environment a program is running in. It affects behaviour throughout the application and its dependencies.

```javascript
const env = process.env.NODE_ENV ?? 'development'

// Database configuration based on environment:
const dbConfig = {
  development: { url: process.env.DATABASE_URL, pool: 2, logging: true },
  test:        { url: process.env.TEST_DATABASE_URL, pool: 1, logging: false },
  production:  { url: process.env.DATABASE_URL, pool: 10, logging: false },
}[env]

// Express example: detailed error messages in development, minimal in production
if (env === 'production') {
  app.use((err, req, res, next) => {
    res.status(500).json({ error: 'Internal server error' })   // no stack trace to user
  })
} else {
  app.use((err, req, res, next) => {
    res.status(500).json({ error: err.message, stack: err.stack })   // full details for debugging
  })
}
```

**What this shows:**

```text
Standard NODE_ENV values:
  'development' — local developer machine. Verbose errors, hot reload, no optimisations.
  'test'        — running automated tests. Separate database, no console output.
  'production'  — live server. Optimisations, minimal logging, secrets from env vars.
  'staging'     — production-like environment for final testing. Sometimes used.

Many libraries (React, Express, webpack, etc.) change their behaviour based on NODE_ENV:
  React:   development builds include prop-type warnings; production builds are minified.
  Express: different error formats.
  webpack: production mode enables tree-shaking and minification.
```

**SE lens:** The `NODE_ENV` pattern is a specific application of the principle of **environment-specific configuration**. Its power is that it is a convention: every library, framework, and tool recognises `NODE_ENV`. This single variable orchestrates a cascade of environment-appropriate behaviour across your entire dependency tree. The cost: it conflates several distinct concerns (debugging verbosity, database target, security posture) into a single variable. In large codebases, explicit feature flags per concern are often clearer — but `NODE_ENV` is the standard starting point.

**Common mistakes:**
- Not setting a default for `process.env.PORT` — if the environment variable is not set, `process.env.PORT` is `undefined`. `parseInt(undefined, 10)` returns `NaN`. `app.listen(NaN)` throws. Always provide a fallback: `parseInt(process.env.PORT ?? '3000', 10)`.
- Using string comparison without normalising — `process.env.NODE_ENV === 'Production'` (capital P) is false when the value is `'production'`. Normalise: `process.env.NODE_ENV?.toLowerCase()`.
- Accidentally logging secrets — `console.log('Config:', process.env)` logs every environment variable, including secrets, to the console (and therefore to the log aggregation system). Log specific non-secret values instead.

**Debug tip:** When a server starts and crashes with "connection refused" or "invalid database URL", the first check is: is `DATABASE_URL` set in the environment? Run `node -e "console.log(process.env.DATABASE_URL)"` in the same terminal/environment where you start the server. If it prints `undefined`, the variable is not set. Check whether `.env` exists, whether `dotenv/config` is imported at the top of the entry point, and whether you are running the command from the right directory.

## Challenge: config_loader

One module reads the environment, checks it, converts it, and hands the rest of the app a typed, frozen config. A server that starts with a broken config fails later and confusingly; one that refuses to start says exactly what's wrong.

Write `loadConfig(env)`:

- `DATABASE_URL` and `SESSION_SECRET` are required (missing or empty). Report **all** missing names at once: `Error('Missing required environment variables: DATABASE_URL, SESSION_SECRET')`, so a deploy doesn't fail once per variable.
- `port` from `PORT`, default 3000. It must be an integer from 1 to 65535, else `Error('PORT must be an integer from 1 to 65535, got "abc"')`.
- `nodeEnv` from `NODE_ENV`, default `'development'`, and only `development`, `test` or `production`, else `Error('NODE_ENV must be development, test or production')`.
- `maxConnections` from `MAX_CONNECTIONS` as a number, default 10.
- `debug`: true for `'true'` or `'1'`.
- Also `databaseUrl` and `sessionSecret`. Return the object frozen.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Missing names first: `['DATABASE_URL', 'SESSION_SECRET'].filter((name) => !env[name])`. `!''` is true, so empty counts as missing.
---
For the port: `const port = Number(raw)`, then `Number.isInteger(port) && port >= 1 && port <= 65535`. `Number('80abc')` is `NaN`.
---
Return `Object.freeze({ ... })`.
```

```challenge javascript
function loadConfig(env) {
  // validate, convert and freeze
}
```

```test
const errorOf = (fn) => { try { fn(); return 'no error' } catch (error) { return error.message } }
const config = loadConfig({ PORT: '8080', NODE_ENV: 'production', DATABASE_URL: 'postgres://db/app', SESSION_SECRET: 's3cret', MAX_CONNECTIONS: '20', DEBUG: '1' })
assert config.port === 8080 && config.maxConnections === 20 && config.debug === true && config.sessionSecret === 's3cret' && Object.isFrozen(config)
const defaults = loadConfig({ DATABASE_URL: 'postgres://db/app', SESSION_SECRET: 'x' })
assert defaults.port === 3000 && defaults.nodeEnv === 'development' && defaults.maxConnections === 10 && defaults.debug === false
assert errorOf(() => loadConfig({})) === 'Missing required environment variables: DATABASE_URL, SESSION_SECRET' && errorOf(() => loadConfig({ DATABASE_URL: 'x', SESSION_SECRET: '' })) === 'Missing required environment variables: SESSION_SECRET'
assert errorOf(() => loadConfig({ DATABASE_URL: 'x', SESSION_SECRET: 'y', PORT: 'abc' })) === 'PORT must be an integer from 1 to 65535, got "abc"'
assert errorOf(() => loadConfig({ DATABASE_URL: 'x', SESSION_SECRET: 'y', PORT: '70000' })) !== 'no error' && errorOf(() => loadConfig({ DATABASE_URL: 'x', SESSION_SECRET: 'y', PORT: '80.5' })) !== 'no error'
assert errorOf(() => loadConfig({ DATABASE_URL: 'x', SESSION_SECRET: 'y', NODE_ENV: 'prod' })) === 'NODE_ENV must be development, test or production'
```

```solution
const REQUIRED = ['DATABASE_URL', 'SESSION_SECRET']
const NODE_ENVS = ['development', 'test', 'production']

function parsePort(raw) {
  if (raw === undefined || raw === '') return 3000
  const port = Number(raw)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`PORT must be an integer from 1 to 65535, got "${raw}"`)
  }
  return port
}

function loadConfig(env) {
  const missing = REQUIRED.filter((name) => !env[name])
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`)
  }

  const nodeEnv = env.NODE_ENV || 'development'
  if (!NODE_ENVS.includes(nodeEnv)) throw new Error('NODE_ENV must be development, test or production')

  return Object.freeze({
    port: parsePort(env.PORT),
    nodeEnv,
    databaseUrl: env.DATABASE_URL,
    sessionSecret: env.SESSION_SECRET,
    maxConnections: env.MAX_CONNECTIONS ? Number(env.MAX_CONNECTIONS) : 10,
    debug: env.DEBUG === 'true' || env.DEBUG === '1',
  })
}
```

## Challenge: dotenv_parser

Write what the `dotenv` package does: `loadEnv(text, env)` reads the text of a `.env` file and returns a **new** object with its variables, where anything already in `env` (the real environment) wins. That's why a platform's settings override the developer's file.

The file format:

- Skip blank lines and lines starting with `#`. Skip lines with no `=`.
- An optional `export ` before the name is allowed (so the file also works with `source .env`).
- Split at the **first** `=`; trim the name and the value.
- A value in matching double or single quotes loses the quotes. Inside double quotes, `\n` becomes a newline.
- In an unquoted value, a space followed by `#` starts a comment.
- Lines may end in `\r\n` (the file was saved on Windows).

Don't change `env`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Split with `text.split(/\r?\n/)` and handle one line at a time, returning `[name, value]` or `null`.
---
`line.trim().replace(/^export\s+/, '')`, then `indexOf('=')` to split at the first `=` only.
---
Quoted: check `value[0]` is `"` or `'` and the value ends with the same character. Unquoted: `value.replace(/\s+#.*$/, '')`. Then `return { ...fromFile, ...env }`.
```

```challenge javascript
function loadEnv(text, env) {
  // parse the .env text; real environment wins
}
```

```test
const file = ['# local settings', 'PORT=4000', 'export DATABASE_URL=postgres://localhost/dev', '', 'GREETING="hello world"   ', "NAME='Ada # not a comment'", 'API_URL=https://api.dev # the staging API', 'MULTI="line one\\nline two"', 'BROKEN LINE', 'EQUATION=a=b'].join('\n')
const env = loadEnv(file, {})
assert env.PORT === '4000' && env.DATABASE_URL === 'postgres://localhost/dev' && env.EQUATION === 'a=b'
assert env.GREETING === 'hello world' && env.NAME === 'Ada # not a comment' && env.API_URL === 'https://api.dev'
assert env.MULTI === 'line one\nline two' && Object.keys(env).length === 7
const real = { PORT: '8080', HOME: '/home/ada' }
const merged = loadEnv(file, real)
assert merged.PORT === '8080' && merged.HOME === '/home/ada' && merged.GREETING === 'hello world' && real.GREETING === undefined
assert loadEnv('A=1\r\nB=2\r\n', {}).A === '1' && loadEnv('A=1\r\nB=2\r\n', {}).B === '2'
```

```solution
function parseLine(line) {
  const trimmed = line.trim().replace(/^export\s+/, '')
  if (trimmed === '' || trimmed.startsWith('#')) return null
  const equals = trimmed.indexOf('=')
  if (equals === -1) return null

  const name = trimmed.slice(0, equals).trim()
  let value = trimmed.slice(equals + 1).trim()
  const quote = value[0]
  if ((quote === '"' || quote === "'") && value.length >= 2 && value.endsWith(quote)) {
    value = value.slice(1, -1)
    if (quote === '"') value = value.replace(/\\n/g, '\n')
  } else {
    value = value.replace(/\s+#.*$/, '')
  }
  return [name, value]
}

function loadEnv(text, env) {
  const fromFile = Object.fromEntries(text.split(/\r?\n/).map(parseLine).filter(Boolean))
  return { ...fromFile, ...env }
}
```
