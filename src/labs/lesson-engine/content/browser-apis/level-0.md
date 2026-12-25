---
series: browser-apis
level: 0
title: The Browser Environment
lang: javascript
---

# The Browser Environment

JavaScript runs in many environments: Node.js, Deno, browser extensions, mobile apps. But the browser is where JavaScript was born and where its most distinctive APIs live — a window object, a DOM, a network layer, storage, events, and a rendering pipeline that connects all of them. Understanding the browser environment is understanding what your JavaScript can do and why it is constrained in specific ways.

The browser environment is not just a runtime for JavaScript. It is a sandboxed container that runs untrusted code from any website while preventing that code from harming the user's machine, reading other websites' data, or persisting beyond what the user permits. Every API in the browser — Fetch, localStorage, Clipboard, Geolocation — is a door through which JavaScript can access a resource that the browser normally locks down. By the end of this lesson you will understand the browser's structure, the global object, what the browser sandbox allows and restricts, and the browser's security model.

## The browser's major components

```text
BROWSER COMPONENTS (simplified):

  RENDERING ENGINE (Blink in Chrome, Gecko in Firefox, WebKit in Safari):
    Parses HTML → builds the DOM.
    Parses CSS → builds the CSSOM.
    Combines DOM + CSSOM → Render Tree.
    Lays out elements → computes positions and sizes.
    Paints → writes pixels to the screen.
    This is why "DOM manipulation is expensive" — it triggers parts of this pipeline.

  JAVASCRIPT ENGINE (V8 in Chrome/Edge/Node, SpiderMonkey in Firefox, JavaScriptCore in Safari):
    Compiles and executes JavaScript.
    Runs on ONE THREAD (the main thread — shared with the rendering engine).
    While JavaScript runs, the rendering engine cannot paint.
    This is why long-running JS blocks the UI.

  NETWORK LAYER:
    Handles HTTP(S) requests: Fetch API, XMLHttpRequest, loading images/scripts/CSS.
    Enforces same-origin policy (more below).
    Manages cookies and HTTP headers.

  BROWSER APIS (Web APIs):
    Provided by the browser runtime, not by the JavaScript engine.
    Examples: fetch(), setTimeout(), document, localStorage, navigator, Clipboard, Geolocation.
    These are not JavaScript — they are C++ code in the browser exposed to JS.
```

## The global object: `window`

In the browser, the global object is `window`. Every global variable and function is a property of `window`. The browser APIs you use without qualification — `setTimeout`, `fetch`, `document`, `location` — are all properties of `window`.

```javascript
// These are the same:
window.setTimeout(() => {}, 100)
setTimeout(() => {}, 100)          // window is implicit

window.document === document       // true
window.fetch === fetch             // true
window.location.href               // the current URL

// Global variables become window properties:
var greeting = 'hello'
console.log(window.greeting)      // 'hello'

// let/const do NOT become window properties:
let message = 'world'
console.log(window.message)       // undefined — block-scoped, not global
```

**What this shows:**

```text
The window object provides:
  Timers:     setTimeout, setInterval, clearTimeout, clearInterval
  Navigation: location (URL), history (back/forward)
  Dialog:     alert, confirm, prompt (avoid in production — blocks the UI)
  DOM access: document (the HTML document), document.querySelector()
  Size:       innerWidth, innerHeight (viewport dimensions)
  Storage:    localStorage, sessionStorage
  Events:     addEventListener on window for resize, scroll, keyboard events
  Network:    fetch()
  Workers:    Worker (run scripts off the main thread)
```

**CS lens:** The `window` object is a **global execution context** — the outermost scope in which JavaScript code in a browser page runs. When the JavaScript engine encounters an unqualified name like `setTimeout`, it looks up the scope chain: current function scope → enclosing scopes → the global scope (window). Finding `setTimeout` on window resolves the name. This is why every global API is accessible without a prefix — they are all properties of the default scope. In Node.js, the equivalent is `global` (or `globalThis`, which works in all environments).

## The browser's security model: the sandbox and same-origin policy

The browser runs JavaScript from any website. Without restrictions, any website could read your banking data, access your files, or send requests to other services on your behalf. The **same-origin policy** is the central security constraint that prevents this.

```text
SAME-ORIGIN POLICY:
  "Origin" = scheme + hostname + port.
    https://example.com:443 is one origin.
    https://api.example.com:443 is a DIFFERENT origin (different hostname).
    http://example.com:80 is a DIFFERENT origin (different scheme).

  The same-origin policy says:
    JavaScript on page A can only READ the response of requests TO THE SAME ORIGIN.
    JavaScript on page A can SEND requests to any origin, but cannot read the response
    from a different origin (unless the other origin permits it via CORS headers).
    JavaScript on page A cannot access the DOM of a page from a different origin.

WHY THIS MATTERS:
  Without it: a malicious site could load your bank's page in an iframe and
              read your balance by accessing the iframe's DOM.
  With it:    the malicious site can show the iframe, but cannot access its DOM
              because the iframe is a different origin.

CORS (Cross-Origin Resource Sharing):
  An HTTP header mechanism by which the SERVER grants permission for cross-origin reads.
  The server sends: Access-Control-Allow-Origin: https://trusted-site.com
  The browser then allows JavaScript on trusted-site.com to read the response.
  Without CORS headers, cross-origin responses are blocked by the browser.
```

```text
SANDBOX RESTRICTIONS:
  JavaScript in a browser page CANNOT:
  ✗ Access the local filesystem (except via File input element, drag-and-drop, or File System API)
  ✗ Make system calls (open processes, read environment variables)
  ✗ Access other tabs' data (different origin)
  ✗ Read or write other websites' cookies
  ✗ Open network sockets (other than HTTP via fetch, or WebSocket)

  JavaScript MUST ask permission for:
  ✓ Geolocation (location.getCurrentPosition)
  ✓ Camera and microphone (getUserMedia)
  ✓ Notifications (Notification.requestPermission)
  ✓ Clipboard access (navigator.clipboard.readText)
  ✓ Persistent storage (navigator.storage.persist)

The permission model: the user must explicitly grant access to sensitive capabilities.
The browser shows a permission prompt; the user approves or denies.
Your code receives a Promise that resolves on approval or rejects on denial.
```

**SE lens:** The same-origin policy and CORS are the most common source of confusion for developers working with APIs for the first time. "Why does this fetch work in Postman but not in the browser?" — because Postman has no same-origin policy; it is a tool, not a browsing context. The browser enforces CORS; Postman does not. When a CORS error appears in the browser console, the fix is always on the server: add the appropriate `Access-Control-Allow-Origin` header. There is no client-side fix for a CORS error (and there should not be — it is a security feature).

**Common mistakes:**
- Trying to fix CORS errors by modifying the fetch request — the browser blocks the response based on the server's headers. Changing the request does not change the server's headers. Fix: add CORS headers on the server.
- Using `var` in global scope and accidentally creating window properties — `var x = 10` at the top level of a script creates `window.x`, which can conflict with other scripts. Use `let`/`const` or module scope.
- Blocking the main thread with long computations — while JavaScript runs, the browser cannot paint or respond to user events. Long loops or heavy computations should be moved to a Web Worker (a background thread).

```check
Your page is on `https://myapp.com`. Which request is same-origin?
- [ ] `https://api.myapp.com/users` :: A different hostname is a different origin, even a subdomain.
- [ ] `http://myapp.com/users` :: A different scheme (and port, 80 instead of 443) is a different origin.
- [x] `https://myapp.com:443/users` :: 443 is the default port for https, so scheme, host and port all match.
```

```check
The console shows a CORS error for `fetch('https://api.other.com/data')`. Where is the fix?
- [x] On the server: it must send `Access-Control-Allow-Origin` naming your origin :: The browser made the request; it refuses to hand your code the response because the server didn't allow it.
- [ ] Add `mode: 'no-cors'` to the fetch :: That gives you an opaque response you still can't read.
- [ ] Set an `Origin` header yourself :: The browser sets `Origin`; scripts can't override it.
```

```check
A click handler runs a loop that takes 3 seconds. What does the user see?
- [ ] The page keeps responding; the loop runs in the background :: JavaScript on the page runs on the main thread, the same thread that paints and handles input.
- [x] A frozen page: no painting, no scrolling response, no clicks handled, until the loop ends :: Long work belongs in a Web Worker or in chunks that yield back to the browser.
- [ ] The browser stops the loop after one second :: Browsers eventually offer to stop a hung page, but not after one second.
```

**Debug tip:** When a fetch fails with a CORS error, open the Network tab in DevTools. Click the failed request. Check the Response Headers for `Access-Control-Allow-Origin`. If it is missing, the server has not configured CORS for this origin. Check the server configuration, not the fetch code.

## Challenge: browser_environment

Write the same-origin rule as code. `compareOrigins(pageUrl, requestUrl)` returns the parts of the origin that differ, in the order `'scheme'`, `'host'`, `'port'`. An empty array means same origin.

The port that counts is the **effective** port: a URL with no port uses its scheme's default, 80 for `http:` and 443 for `https:`. So `https://myapp.com` and `https://myapp.com:443` are the same origin, and `https://myapp.com` against `http://myapp.com` differs in both scheme and port.

Parse with `new URL(url)`: it gives you `protocol`, `hostname` (lower-cased) and `port` (empty when it's the default).

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`const url = new URL('https://MyApp.com:443/x')` gives `url.protocol === 'https:'`, `url.hostname === 'myapp.com'`, `url.port === ''`.
---
Turn each URL into `{ scheme, host, port }` with `port: url.port || DEFAULT_PORTS[url.protocol]`.
---
Then `['scheme', 'host', 'port'].filter((part) => a[part] !== b[part])`.
```

```challenge javascript
function compareOrigins(pageUrl, requestUrl) {
  // return the parts that differ: 'scheme', 'host', 'port'
}
```

```test
assert compareOrigins('https://myapp.com/page', 'https://api.myapp.com/data').join() === 'host'
assert compareOrigins('https://myapp.com', 'http://myapp.com').join() === 'scheme,port'
assert compareOrigins('https://myapp.com', 'https://myapp.com:443/x?y=1').length === 0 && compareOrigins('http://a.com:80/', 'http://a.com/').length === 0
assert compareOrigins('http://localhost:3000', 'http://localhost:8080/api').join() === 'port'
assert compareOrigins('https://MyApp.com/a', 'https://myapp.com/b').length === 0 && compareOrigins('http://a.com:8080', 'https://b.com').join() === 'scheme,host,port'
```

```solution
const DEFAULT_PORTS = { 'http:': '80', 'https:': '443' }

function originParts(url) {
  const parsed = new URL(url)
  return {
    scheme: parsed.protocol,
    host: parsed.hostname,
    port: parsed.port || DEFAULT_PORTS[parsed.protocol],
  }
}

function compareOrigins(pageUrl, requestUrl) {
  const page = originParts(pageUrl)
  const request = originParts(requestUrl)
  return ['scheme', 'host', 'port'].filter((part) => page[part] !== request[part])
}
```

## Challenge: cors_decision

The browser makes the cross-origin request either way; CORS decides whether your code may **read** the response. Write the browser's decision: `canReadResponse(pageOrigin, headers, withCredentials)`, where `headers` has lower-case names.

- No `access-control-allow-origin` header: `false`.
- Without credentials: readable when the header is `'*'` or exactly `pageOrigin`.
- With credentials (cookies sent): `'*'` is **not** enough. The header must be exactly `pageOrigin`, and `access-control-allow-credentials` must be `'true'`.

"Exactly" matters: a server that allows `https://myapp.com` hasn't allowed `https://myapp.com.evil.io`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Read the header once: `const allowed = headers['access-control-allow-origin']`.
---
Handle the credentials case first: `return allowed === pageOrigin && headers['access-control-allow-credentials'] === 'true'`.
---
Otherwise: `allowed === '*' || allowed === pageOrigin`. Compare with `===`, never `includes`.
```

```challenge javascript
function canReadResponse(pageOrigin, headers, withCredentials = false) {
  // apply the CORS rules
}
```

```test
const page = 'https://myapp.com'
assert canReadResponse(page, {}) === false && canReadResponse(page, { 'access-control-allow-origin': '*' }) === true
assert canReadResponse(page, { 'access-control-allow-origin': page }) === true && canReadResponse(page, { 'access-control-allow-origin': 'https://other.com' }) === false
assert canReadResponse(page, { 'access-control-allow-origin': '*', 'access-control-allow-credentials': 'true' }, true) === false && canReadResponse(page, { 'access-control-allow-origin': page }, true) === false
assert canReadResponse(page, { 'access-control-allow-origin': page, 'access-control-allow-credentials': 'true' }, true) === true
assert canReadResponse('https://myapp.com.evil.io', { 'access-control-allow-origin': page }) === false && canReadResponse(page, { 'access-control-allow-origin': 'https://myapp.com.evil.io' }) === false
```

```solution
function canReadResponse(pageOrigin, headers, withCredentials = false) {
  const allowed = headers['access-control-allow-origin']
  if (allowed === undefined) return false
  if (withCredentials) {
    return allowed === pageOrigin && headers['access-control-allow-credentials'] === 'true'
  }
  return allowed === '*' || allowed === pageOrigin
}
```
