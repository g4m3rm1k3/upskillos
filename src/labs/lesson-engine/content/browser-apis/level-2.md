---
series: browser-apis
level: 2
title: Fetch — Network Requests in the Browser
lang: javascript
---

# Fetch — Network Requests in the Browser

The Fetch API is the browser's interface for making HTTP requests from JavaScript. It replaced XMLHttpRequest (XHR), which was verbose and callback-based, with a Promise-based API that integrates naturally with async/await. Every modern browser application that communicates with an API uses Fetch.

Understanding Fetch means understanding HTTP: requests have methods (GET, POST, PUT, DELETE, PATCH), headers, and bodies; responses have status codes, headers, and bodies. Fetch exposes all of these explicitly. By the end of this lesson you will be able to make authenticated requests, handle errors correctly, send and receive JSON, upload files, and reason about Fetch's abort mechanism.

## A basic Fetch request

```javascript
// GET request — fetches JSON from a URL:
async function loadUser(id) {
  const response = await fetch(`/api/users/${id}`)
  // response: a Response object — it does NOT contain the body yet.
  // The body is a stream that must be read explicitly.

  if (!response.ok) {
    // response.ok is true for status 200–299; false for 4xx, 5xx.
    // Fetch does NOT throw on HTTP errors — it only throws on network failures.
    throw new Error(`HTTP ${response.status}: failed to load user ${id}`)
  }

  const user = await response.json()   // reads and parses the JSON body
  return user
}
```

**What this shows:**

```text
response properties:
  response.ok:       boolean — true if status is 200–299
  response.status:   number — HTTP status code (200, 404, 500, etc.)
  response.headers:  Headers object — iterate or get specific headers
  response.url:      string — the final URL (after redirects)

response body-reading methods (each returns a Promise):
  response.json()   → parses body as JSON, returns the parsed value
  response.text()   → reads body as a string
  response.blob()   → reads body as a Blob (binary data — images, files)
  response.arrayBuffer() → reads body as ArrayBuffer (raw binary)
  
IMPORTANT: the body can only be read ONCE. After calling response.json(),
  the stream is consumed. Calling response.text() afterwards throws.
  If you need to read the body twice: const text = await response.text(); JSON.parse(text).
```

## Sending data: POST with JSON

```javascript
async function createUser(userData) {
  const response = await fetch('/api/users', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',   // tells server the body is JSON
      'Authorization': `Bearer ${getToken()}`,  // authentication token
    },
    body: JSON.stringify(userData),         // serialise the object to JSON string
  })

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({ message: 'Unknown error' }))
    throw new Error(errorBody.message ?? `HTTP ${response.status}`)
  }

  return response.json()
}
```

**What this shows:**

```text
Fetch options:
  method:   'GET' (default), 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'
  headers:  object or Headers instance — key-value pairs sent with the request
  body:     request body — for POST/PUT/PATCH
            JSON.stringify(obj) for JSON
            FormData for form submissions and file uploads
            Blob or ArrayBuffer for binary data
            URLSearchParams for URL-encoded forms
  
Content-Type header:
  'application/json'     — body is JSON
  'multipart/form-data'  — DO NOT SET for FormData (browser sets it with the boundary)
  'application/x-www-form-urlencoded' — URL-encoded form data (URLSearchParams)
```

```check
`fetch('/api/users/99')` gets a 404 response. What does the promise do?
- [x] It resolves, with `response.ok === false` and `response.status === 404` :: `fetch` rejects only when no response arrives at all; checking `ok` is your job.
- [ ] It rejects with an HTTP error :: That's the classic mistake: the `catch` never sees a 404.
- [ ] It resolves with `null` :: You get a full `Response` object.
```

```check
Which request actually sends JSON?
- [ ] `fetch(url, { method: 'POST', body: { name: 'Ada' } })` :: An object body is sent as the string `[object Object]`.
- [x] `fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Ada' }) })` :: The body must be a string, and the header tells the server how to parse it.
- [ ] `fetch(url, { method: 'POST', json: { name: 'Ada' } })` :: `fetch` has no `json` option.
```

## Aborting requests with AbortController

Long-running requests or requests that are no longer needed (the user navigated away) should be cancelled.

```javascript
// AbortController — abort a fetch request
async function loadWithTimeout(url, timeoutMs = 5000) {
  const controller = new AbortController()

  // Auto-cancel after timeoutMs:
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(url, { signal: controller.signal })
    clearTimeout(timeoutId)   // request completed — cancel the timeout
    return response.json()
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(`Request to ${url} timed out after ${timeoutMs}ms`)
    }
    throw err   // network error — re-throw
  }
}
```

**What this shows:**

```text
AbortController:
  controller.signal: an AbortSignal object, passed to fetch as { signal }.
  controller.abort(): triggers the abort. The fetch Promise rejects with AbortError.
  err.name === 'AbortError': distinguishes an abort from a network error.

Use cases for AbortController:
  → Timeout: cancel if the request takes too long.
  → Navigation: cancel pending requests when the user navigates away.
  → Superseded: cancel a previous search request when the user types a new query.
    (Only the latest search result matters; cancel earlier ones to avoid race conditions.)
```

## Handling errors completely

Fetch has three error categories that require separate handling:

```javascript
async function safeFetch(url, options = {}) {
  try {
    const response = await fetch(url, options)

    // Category 1: HTTP error (4xx, 5xx) — fetch does NOT throw, must check manually
    if (!response.ok) {
      const body = await response.text()
      throw Object.assign(new Error(`HTTP ${response.status}`), {
        status: response.status,
        body,
      })
    }

    return response

  } catch (err) {
    // Category 2: Network failure (offline, DNS failure, CORS blocked)
    // Match the type, not the message: Chrome says 'Failed to fetch', Safari 'Load failed'.
    if (err.name === 'TypeError') {
      throw new Error('Network error: could not reach the server', { cause: err })
    }

    // Category 3: Abort
    if (err.name === 'AbortError') {
      throw new Error('Request was cancelled', { cause: err })
    }

    // Category 1 re-throw (the HTTP error from above) or other unexpected errors
    throw err
  }
}
```

**What this shows:**

```text
ERROR CATEGORY SUMMARY:
  Network failure → fetch() throws TypeError ("Failed to fetch", "NetworkError when attempting to fetch")
  CORS blocked    → fetch() throws TypeError (looks like a network error, checked in console)
  HTTP error      → fetch() resolves normally; response.ok === false; response.status is 4xx/5xx
  Abort           → fetch() throws AbortError

The most common mistake: checking only for exceptions and missing HTTP errors.
A 404 or 500 response does not throw — it resolves with response.ok === false.
```

**CS lens:** The Fetch API uses the **streaming** model for response bodies: rather than loading the entire response into memory before exposing it, the browser provides the body as a ReadableStream. Calling `response.json()` or `response.text()` reads from this stream and collects the bytes until the stream ends. This design allows large responses (files, long API responses) to be processed incrementally without allocating the full content in memory. For small API responses, the difference is invisible — but for file downloads or large JSON objects, streaming enables handling data larger than available RAM.

**SE lens:** The pattern of separating the Fetch call from the data-processing logic (the `safeFetch` wrapper pattern) is standard practice in production code. The wrapper handles the error categories uniformly; the callers only deal with resolved data or structured errors. This is the same separation-of-concerns principle from software construction: the infrastructure concern (HTTP, error handling) is separate from the business concern (what to do with the user data).

**Common mistakes:**
- Not checking `response.ok` — treating a 404 or 500 response as success because no exception was thrown. Always check `response.ok` or `response.status`.
- Setting `Content-Type: multipart/form-data` manually when using FormData — the browser sets this header automatically with the correct boundary string. Setting it manually breaks the boundary.
- Not aborting requests when navigating away in single-page applications — pending requests may resolve after the component that launched them is unmounted, causing "setState on an unmounted component" errors.

**Debug tip:** When Fetch returns unexpected results, open the Network tab in DevTools, find the request, and check: Status (HTTP status code), Response headers (Content-Type, CORS headers), Preview (parsed response body), and Timing (how long it took). The Network tab shows the full request and response without any JavaScript parsing — it is ground truth for what was actually sent and received.

## Challenge: fetch_with_error_handling

Write `fetchPage(baseUrl, page, signal)`: GET `baseUrl + '?page=' + page`, passing `signal` to `fetch`, and return the parsed JSON. Turn each kind of failure into one clear error:

- an HTTP error status: `Error('HTTP <status>')`, for example `'HTTP 404'`;
- the request was aborted (the error's `name` is `'AbortError'`): `Error('cancelled')`;
- no response at all (`fetch` rejects with a `TypeError`): `Error('network error')`.

The tests replace `fetch` with a fake that records each request, and put the real one back at the end.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Wrap only the `fetch` call in `try`/`catch`: that's where aborts and network failures appear. Check `error.name === 'AbortError'` to tell them apart.
---
After the `try`, `if (!response.ok) throw new Error(`HTTP ${response.status}`)`.
---
Pass the signal through: `fetch(url, { signal })`.
```

```challenge javascript
async function fetchPage(baseUrl, page, signal) {
  // GET baseUrl?page=page; turn each failure into one clear error
}
```

```test
const realFetch = globalThis.fetch
const requests = []
globalThis.fetch = async (url, options = {}) => {
requests.push({ url, signal: options.signal })
if (options.signal && options.signal.aborted) throw new DOMException('The operation was aborted.', 'AbortError')
if (/page=1$/.test(url)) return { ok: true, status: 200, json: async () => ({ items: [1, 2, 3] }) }
if (/page=99$/.test(url)) return { ok: false, status: 404, json: async () => ({ error: 'not found' }) }
if (/page=500$/.test(url)) return { ok: false, status: 500, json: async () => ({}) }
throw new TypeError('Failed to fetch')
}
const errorOf = async (promise) => { try { await promise; return 'no error' } catch (error) { return error.message } }
const data = await fetchPage('https://api.example.com/items', 1)
assert data.items.length === 3 && requests[0].url === 'https://api.example.com/items?page=1'
assert await errorOf(fetchPage('https://api.example.com/items', 99)) === 'HTTP 404' && await errorOf(fetchPage('https://api.example.com/items', 500)) === 'HTTP 500'
const controller = new AbortController()
controller.abort()
assert await errorOf(fetchPage('https://api.example.com/items', 1, controller.signal)) === 'cancelled' && requests[requests.length - 1].signal === controller.signal
assert await errorOf(fetchPage('https://offline.example.com/items', 2)) === 'network error'
globalThis.fetch = realFetch
```

```solution
async function fetchPage(baseUrl, page, signal) {
  let response
  try {
    response = await fetch(`${baseUrl}?page=${page}`, { signal })
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('cancelled')
    throw new Error('network error')
  }

  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}
```

## Challenge: post_json

Write `postJson(url, data)`: POST `data` as JSON and return the parsed response body.

- Send `method: 'POST'`, `headers` as a plain object with `'Content-Type': 'application/json'`, and the body as a JSON string.
- When the response isn't ok, the server usually explains why in its JSON body. Throw an `Error` with the body's `message` when there is one, and `'HTTP <status>'` when there isn't.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`body: JSON.stringify(data)`. An object body would be sent as `[object Object]`.
---
Read the body once, `const body = await response.json()`, before checking `ok`: you need it either way.
---
`throw new Error(body.message ?? `HTTP ${response.status}`)`.
```

```challenge javascript
async function postJson(url, data) {
  // POST data as JSON; return the parsed body or throw the server's message
}
```

```test
const realFetch = globalThis.fetch
let sent = null
globalThis.fetch = async (url, options) => {
sent = { url, ...options }
const data = JSON.parse(options.body)
if (!data.email) return { ok: false, status: 422, json: async () => ({ message: 'email is required' }) }
if (data.email === 'crash@example.com') return { ok: false, status: 500, json: async () => ({}) }
return { ok: true, status: 201, json: async () => ({ id: 7, ...data }) }
}
const errorOf = async (promise) => { try { await promise; return 'no error' } catch (error) { return error.message } }
const created = await postJson('/api/users', { name: 'Ada', email: 'ada@example.com' })
assert created.id === 7 && created.name === 'Ada'
assert sent.method === 'POST' && sent.headers['Content-Type'] === 'application/json' && typeof sent.body === 'string'
assert JSON.parse(sent.body).email === 'ada@example.com' && sent.url === '/api/users'
assert await errorOf(postJson('/api/users', { name: 'Bo' })) === 'email is required'
assert await errorOf(postJson('/api/users', { email: 'crash@example.com' })) === 'HTTP 500'
globalThis.fetch = realFetch
```

```solution
async function postJson(url, data) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })

  const body = await response.json()
  if (!response.ok) throw new Error(body.message ?? `HTTP ${response.status}`)
  return body
}
```

## Challenge: fetch_with_timeout

`fetch` has no timeout: a server that never answers keeps your request, and your spinner, waiting forever. Write `fetchWithTimeout(url, ms)`, which **cancels the request itself** after `ms` milliseconds using an `AbortController`.

- If the response comes in time, return it.
- If the time runs out, abort the request and throw `Error('timed out after <ms> ms')`.
- Any other error (a network failure) passes through unchanged.
- When the response arrives in time, clear the timer, so it doesn't abort a finished request later.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`const controller = new AbortController()`, then `setTimeout(() => controller.abort(), ms)`, and pass `controller.signal` to `fetch`.
---
An aborted `fetch` rejects with an error named `'AbortError'`: catch that one and throw the timeout message; rethrow anything else.
---
Clear the timer in `finally`, so it happens on success and failure alike.
```

```challenge javascript
async function fetchWithTimeout(url, ms) {
  // abort the request after ms milliseconds
}
```

```test
const realFetch = globalThis.fetch
const aborted = []
globalThis.fetch = (url, { signal } = {}) => new Promise((resolve, reject) => {
if (/down/.test(url)) return reject(new TypeError('Failed to fetch'))
const timer = setTimeout(() => resolve({ ok: true, status: 200, url }), /slow/.test(url) ? 300 : 10)
if (signal) signal.addEventListener('abort', () => { clearTimeout(timer); aborted.push(url); reject(new DOMException('aborted', 'AbortError')) })
})
const errorOf = async (promise) => { try { await promise; return 'no error' } catch (error) { return error.message } }
const fast = await fetchWithTimeout('/fast', 40)
const started = Date.now()
const slowError = await errorOf(fetchWithTimeout('/slow', 50))
const elapsed = Date.now() - started
await new Promise((resolve) => setTimeout(resolve, 60))
assert fast.url === '/fast'
assert slowError === 'timed out after 50 ms' && elapsed < 250
assert aborted.join() === '/slow'
assert await errorOf(fetchWithTimeout('/down', 50)) === 'Failed to fetch'
globalThis.fetch = realFetch
```

```solution
async function fetchWithTimeout(url, ms) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ms)
  try {
    return await fetch(url, { signal: controller.signal })
  } catch (error) {
    if (error.name === 'AbortError') throw new Error(`timed out after ${ms} ms`)
    throw error
  } finally {
    clearTimeout(timer)
  }
}
```
