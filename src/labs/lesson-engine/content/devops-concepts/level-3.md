---
series: devops-concepts
level: 3
title: Containers and Docker
lang: javascript
---

# Containers and Docker

Every computer is different. Your MacBook runs macOS; the CI server runs Ubuntu 22.04; the production server runs Amazon Linux 2. Your project requires Node.js 20.11.0; a colleague installed 18.x; the production server has 16.x from an old project. Your code uses a library that behaves differently on macOS versus Linux.

Containers solve this by bundling the application, its runtime, and all its dependencies into a single portable artifact. The container runs identically on any machine that has a container runtime — the host OS is irrelevant. "Works on my machine" becomes "works in the container," and the container goes everywhere. By the end of this lesson you will understand what containers are, how Docker works, and how to write a Dockerfile for a Node.js application.

## What a container is

```text
THE CONTAINER MENTAL MODEL:

  VIRTUAL MACHINES (before containers):
    Full operating system per VM (kernel + userland).
    Starts in minutes. Takes gigabytes of disk. Slow to build and share.
    Useful for complete OS isolation (different kernels).

  CONTAINERS:
    Share the host machine's OS kernel.
    Contain only: the application, runtime (Node.js), and dependencies.
    Starts in seconds. Takes megabytes. Fast to build and share.
    Provides: process isolation, filesystem isolation, network isolation.
    Does NOT provide: kernel-level isolation (all containers share the host kernel).

ANALOGY:
  A VM is like renting an entire house — you have your own plumbing, electricity, walls.
  A container is like renting a room in a shared house — you have your own space,
  but you share the building's infrastructure (the kernel).

  Both isolate your "stuff" from your neighbours.
  The container is cheaper, faster, and lighter — the right tool for most applications.
```

## The Dockerfile

A Dockerfile is a text file that describes how to build a container image — a snapshot of a filesystem and its metadata (what command to run, what ports to expose, what user to use).

```dockerfile
# Dockerfile for a Node.js API server

# Base image: an official Docker image with Node.js 20 on Alpine Linux (tiny — ~5 MB)
FROM node:20-alpine

# Set the working directory inside the container:
WORKDIR /app

# Copy dependency files FIRST (for Docker's layer cache):
# If package.json hasn't changed, Docker reuses the cached npm ci layer.
COPY package.json package-lock.json ./

# Install dependencies:
RUN npm ci --omit=dev     # --omit=dev skips devDependencies (smaller image)

# Copy the rest of the source code:
COPY . .

# Build the application (if using TypeScript):
RUN npm run build

# Document which port the app listens on (informational — does not publish it):
EXPOSE 3000

# The command to run when the container starts:
CMD ["node", "dist/server.js"]
```

```text
DOCKERFILE INSTRUCTIONS:
  FROM:     Base image. The starting point. Everything builds on top of this.
  WORKDIR:  Set the working directory for all subsequent commands.
  COPY:     Copy files from the host into the image.
  RUN:      Execute a shell command during the BUILD step (installs packages, compiles, etc.).
  EXPOSE:   Document which port the application listens on.
  CMD:      The default command to run when a container starts from this image.
            Only one CMD per Dockerfile (the last one wins).
  ENV:      Set environment variables in the image.
  ARG:      Build-time arguments (not available at runtime, unlike ENV).
```

## Building and running a container

```text
DOCKER COMMANDS:

  Build an image from the Dockerfile in the current directory:
    docker build -t my-app:1.0 .
      -t my-app:1.0      name:tag for the image

  List images:
    docker images

  Run a container from an image:
    docker run -p 3000:3000 my-app:1.0
      -p 3000:3000       map host port 3000 → container port 3000
      (without -p, the container's port is unreachable from the host)

  Run with environment variables:
    docker run -p 3000:3000 -e DATABASE_URL=postgres://... my-app:1.0

  Run in the background (detached):
    docker run -d -p 3000:3000 my-app:1.0

  List running containers:
    docker ps

  Stop a container:
    docker stop <container-id>

  View logs:
    docker logs <container-id>
    docker logs -f <container-id>   ← follow (like tail -f)

  Open a shell inside a running container:
    docker exec -it <container-id> sh
```

**CS lens:** A container image is a **content-addressed, layered filesystem**. Each instruction in the Dockerfile creates a new layer — a set of filesystem changes on top of the previous layer. Docker caches each layer by its content hash. If the instruction and its inputs have not changed, Docker reuses the cached layer. This is why `COPY package.json ...` and `RUN npm ci` come before `COPY . .`: if source code changes but `package.json` does not, the `npm ci` layer is reused from cache, and only the source copy layer runs fresh. This cache strategy makes builds fast.

```check
Why do Dockerfiles copy `package.json` and the lock file, run `npm ci`, and only then `COPY . .`?
- [x] Docker reuses a cached layer until a step's inputs change; this way editing source code doesn't reinstall dependencies :: The install layer depends only on the two package files.
- [ ] `npm ci` can't see files copied with `COPY . .` :: It could; the order is about the cache.
- [ ] It makes the image smaller :: The final contents are the same; the rebuild time differs.
```

```check
`docker run -p 8080:3000 my-app`, and the app listens on 3000 inside the container. Which URL do you open?
- [ ] `http://localhost:3000` :: 3000 is the port inside the container.
- [x] `http://localhost:8080` :: `-p HOST:CONTAINER`: the host's 8080 forwards to the container's 3000.
- [ ] Either works :: Only the mapped host port is open on your machine.
```

## Why containers matter for DevOps

```text
CONTAINERS IN THE DEVOPS PIPELINE:

  Developer's laptop:
    docker build -t my-app:1.0 .
    docker run -p 3000:3000 my-app:1.0
    → exactly the same environment as production

  CI pipeline:
    docker build -t my-app:$GITHUB_SHA .   ← tag with git commit hash
    docker push my-registry/my-app:$GITHUB_SHA
    → image is pushed to a registry (Docker Hub, AWS ECR, GitHub Container Registry)

  Production deployment:
    docker pull my-registry/my-app:$GITHUB_SHA
    docker run -d -p 80:3000 my-registry/my-app:$GITHUB_SHA
    → exact same image that was built and tested in CI

THE GUARANTEE:
  The same container image that passed CI is deployed to production.
  No difference between test environment and production environment.
  "Works in CI" == "works in production" (for environment reasons, at least).
```

**SE lens:** Container images are **immutable artifacts**. Once built and pushed to a registry, the image at a given tag does not change. This immutability is what makes rollbacks reliable: if the new version breaks production, you deploy the previous container image. You are not redeploying code — you are deploying a known, tested, previous artifact. This is the same principle as treating deployed software as versioned, immutable releases rather than as a mutable state that gets updated in place.

**Common mistakes:**
- Copying `.env` into the container — environment variables for secrets should be injected at runtime (`docker run -e SECRET=...`), not baked into the image (which would leak secrets to anyone who has the image). Add `.env` to `.dockerignore`.
- Running as root inside the container — by default, Docker containers run as root. If the container is compromised, the attacker has root access. Add a non-root user: `USER node` at the end of the Dockerfile (the official `node` image pre-creates a `node` user).
- Not using `.dockerignore` — without it, `COPY . .` copies `node_modules`, `.git`, `.env`, and everything else into the image. Create `.dockerignore` with `node_modules`, `.env`, `.git`, `dist` (it will be built fresh).

**Debug tip:** When a container fails to start, check the logs first: `docker logs <container-id>`. The most common causes: the `CMD` command references a file that was not built or copied (check your build step), a required environment variable is not set (`process.env.DATABASE_URL` is undefined), or a port conflict on the host (`-p 3000:3000` fails if the host port is already in use — change the host port: `-p 3001:3000`).

## Challenge: dockerfile_analysis

Simulate Docker's layer cache. `rebuildPlan(steps, changedFiles)` takes the Dockerfile's steps as strings and the files that changed since the last build, and returns `'cached'` or `'rebuild'` for each step.

- A `COPY` step's inputs are its source paths: every word after `COPY` except the last (the destination). It's invalidated when a changed file is one of its sources or inside a source directory. A source of `.` (or `./`) covers every file.
- Once one step rebuilds, **every later step** rebuilds too: each layer is built on top of the one before.
- Other steps (`FROM`, `WORKDIR`, `RUN`, `CMD`) depend only on their text, which isn't changing here, so they're cached unless something before them rebuilt.

Directory sources: `src` or `src/` covers `src/app.js`, but not `srcmap.txt`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep one flag, `invalidated`. Map over the steps; once it's true, every step is `'rebuild'`.
---
`const sources = step.trim().split(/\s+/).slice(1, -1)` for a `COPY` step.
---
Normalise a source by removing a leading `./` and a trailing `/`; it covers a file when it's `.` or empty, equal to the file, or the file starts with `source + '/'`.
```

```challenge javascript
function rebuildPlan(steps, changedFiles) {
  // 'cached' or 'rebuild' for each step
}
```

```test
const naive = ['FROM node:20-alpine', 'WORKDIR /app', 'COPY . .', 'RUN npm ci', 'CMD ["node", "server.js"]']
const optimised = ['FROM node:20-alpine', 'WORKDIR /app', 'COPY package.json package-lock.json ./', 'RUN npm ci', 'COPY . .', 'CMD ["node", "server.js"]']
assert rebuildPlan(naive, ['server.js']).join() === 'cached,cached,rebuild,rebuild,rebuild'
assert rebuildPlan(optimised, ['server.js']).join() === 'cached,cached,cached,cached,rebuild,rebuild'
assert rebuildPlan(optimised, ['package-lock.json']).join() === 'cached,cached,rebuild,rebuild,rebuild,rebuild' && rebuildPlan(optimised, []).every((s) => s === 'cached')
const dirs = ['FROM node:20', 'COPY src/ ./src/', 'RUN npm run build', 'COPY public ./public']
assert rebuildPlan(dirs, ['public/logo.png']).join() === 'cached,cached,cached,rebuild' && rebuildPlan(dirs, ['src/app.js']).join() === 'cached,rebuild,rebuild,rebuild'
assert rebuildPlan(dirs, ['srcmap.txt']).every((s) => s === 'cached') && rebuildPlan(['FROM node:20', 'COPY ./ .'], ['a.js']).join() === 'cached,rebuild'
```

```solution
function copySources(step) {
  return step.trim().split(/\s+/).slice(1, -1)
}

function covers(source, file) {
  const path = source.replace(/^\.\//, '').replace(/\/$/, '')
  return path === '.' || path === '' || file === path || file.startsWith(path + '/')
}

function rebuildPlan(steps, changedFiles) {
  let invalidated = false
  return steps.map((step) => {
    if (!invalidated && /^COPY\s/.test(step)) {
      invalidated = copySources(step).some((source) => changedFiles.some((file) => covers(source, file)))
    }
    return invalidated ? 'rebuild' : 'cached'
  })
}
```

## Challenge: dockerignore_rules

`COPY . .` copies everything in the build context, including `.env` with your production secrets, unless `.dockerignore` excludes it. Write the matcher: `isIgnored(path, patterns)`, for paths relative to the context root like `'src/app.js'`.

- Patterns are anchored at the root: `*.log` matches `error.log`, not `logs/error.log`.
- `*` matches any characters except `/`; `?` matches one character except `/`.
- `**/` matches any number of directories, including none: `**/*.test.js` matches `app.test.js` and `src/app.test.js`.
- A pattern that matches a directory also excludes everything inside it: `node_modules` excludes `node_modules/express/index.js`. A trailing `/` in the pattern changes nothing.
- A pattern starting with `!` re-includes. Patterns apply in order and the **last** match wins.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Turn each pattern into a regular expression. Escape regex characters first, then `*` becomes `[^/]*` and `?` becomes `[^/]`.
---
Split on `**/` before converting and join the parts with `(?:.*/)?`. Anchor the whole thing: `^...(?:/.*)?$`; the tail is what makes a directory pattern cover its contents.
---
Loop over all patterns; when one matches, set `ignored = !negated`. Don't stop at the first match.
```

```challenge javascript
function isIgnored(path, patterns) {
  // true if the path is excluded from the build context
}
```

```test
const patterns = ['.env', '.git', 'node_modules', '*.log', '**/*.test.js', 'coverage/', '!keep.log']
assert isIgnored('.env', patterns) && !isIgnored('.env.example', patterns) && !isIgnored('server.js', patterns)
assert isIgnored('node_modules/express/index.js', patterns) && isIgnored('.git/config', patterns) && isIgnored('coverage/index.html', patterns)
assert isIgnored('error.log', patterns) && !isIgnored('logs/error.log', patterns) && !isIgnored('keep.log', patterns)
assert isIgnored('src/app.test.js', patterns) && isIgnored('app.test.js', patterns) && !isIgnored('src/app.js', patterns)
assert !isIgnored('src/node_modules_notes.md', patterns) && isIgnored('keep.log', ['!keep.log', '*.log']) && isIgnored('a1.txt', ['a?.txt']) && !isIgnored('a12.txt', ['a?.txt'])
```

```solution
function toRegex(pattern) {
  const body = pattern
    .replace(/^\//, '')
    .replace(/\/$/, '')
    .split('**/')
    .map((part) => part.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]'))
    .join('(?:.*/)?')
  return new RegExp(`^${body}(?:/.*)?$`)
}

function isIgnored(path, patterns) {
  let ignored = false
  for (const pattern of patterns) {
    const negated = pattern.startsWith('!')
    if (toRegex(negated ? pattern.slice(1) : pattern).test(path)) ignored = !negated
  }
  return ignored
}
```
