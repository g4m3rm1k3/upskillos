// A small Express 5, Node `http` server and Supertest that work inside the page, with no network:
// a request is an object handed to the app, and the answer is an object handed back. It lets a
// lesson's reader write real route code and send it real requests.
//
// What it covers is meant to behave like the real packages (miniExpress.test.js compares it with
// answers recorded from them): routing, routers, middleware order, errors, JSON bodies, cookies.
// Left out: streams, files, views, automatic ETags, and trust proxy.

import { inspectValue } from './inspectValue.js'

export const STATUS_CODES = {
  200: 'OK', 201: 'Created', 202: 'Accepted', 204: 'No Content', 206: 'Partial Content',
  301: 'Moved Permanently', 302: 'Found', 303: 'See Other', 304: 'Not Modified', 307: 'Temporary Redirect', 308: 'Permanent Redirect',
  400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 406: 'Not Acceptable',
  408: 'Request Timeout', 409: 'Conflict', 410: 'Gone', 412: 'Precondition Failed', 413: 'Payload Too Large', 415: 'Unsupported Media Type',
  418: "I'm a Teapot", 422: 'Unprocessable Entity', 428: 'Precondition Required', 429: 'Too Many Requests',
  500: 'Internal Server Error', 501: 'Not Implemented', 502: 'Bad Gateway', 503: 'Service Unavailable', 504: 'Gateway Timeout',
}
const METHODS = ['get', 'post', 'put', 'patch', 'delete', 'options', 'head']
const NO_ANSWER_MS = 2000

const withCode = (error, code) => Object.assign(error, { code })
const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const byteLength = (text) => new TextEncoder().encode(text).length

// ── Events: enough of EventEmitter for req.on('data'), res.on('finish') ───────

class Emitter {
  #listeners = {}
  on(name, listener) { (this.#listeners[name] ??= []).push(listener); return this }
  once(name, listener) {
    const wrapped = (...args) => { this.off(name, wrapped); listener.apply(this, args) }
    return this.on(name, wrapped)
  }
  off(name, listener) { this.#listeners[name] = (this.#listeners[name] ?? []).filter((l) => l !== listener); return this }
  emit(name, ...args) {
    const listeners = [...(this.#listeners[name] ?? [])]
    listeners.forEach((listener) => listener.apply(this, args))
    return listeners.length > 0
  }
}

// ── Request and response ──────────────────────────────────────────────────────

class Request extends Emitter {
  constructor({ method, url, headers, text }) {
    super()
    Object.assign(this, { method, url, originalUrl: url, baseUrl: '', headers, params: Object.create(null), httpVersion: '1.1' })
    this.rawText = text
    this.socket = { remoteAddress: '127.0.0.1' }
    this.ip = '127.0.0.1'
    this.protocol = 'http'
    this.secure = false
  }
  get path() { return this.url.split('?')[0] }
  get query() {
    const query = Object.create(null)
    for (const [key, value] of new URLSearchParams(this.url.split('?')[1] ?? '')) {
      query[key] = key in query ? [].concat(query[key], value) : value
    }
    return query
  }
  get hostname() { return (this.headers.host ?? '').split(':')[0] }
  get(name) { return this.headers[name.toLowerCase()] }
  header(name) { return this.get(name) }
  is(type) {
    const own = (this.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase()
    if (!own || this.rawText === undefined) return this.rawText === undefined ? null : false
    const wanted = type.includes('/') ? type : { json: 'application/json', html: 'text/html', text: 'text/plain', urlencoded: 'application/x-www-form-urlencoded' }[type]
    return own === wanted ? (type.includes('/') ? own : type) : false
  }
  on(name, listener) {
    super.on(name, listener)
    // The body arrives once somebody listens for it.
    if (name === 'data' && !this.flowing) {
      this.flowing = true
      queueMicrotask(() => { if (this.rawText) this.emit('data', this.rawText); this.emit('end') })
    } else if (name === 'end' && !this.flowing && !this.rawText) {
      this.flowing = true
      queueMicrotask(() => this.emit('end'))
    }
    return this
  }
  setEncoding() { return this }
  async* [Symbol.asyncIterator]() { if (this.rawText) yield this.rawText }
}

class Response extends Emitter {
  #headers = new Map()
  #chunks = []
  statusCode = 200
  statusMessage = undefined
  headersSent = false
  writableEnded = false
  locals = Object.create(null)

  constructor(req, onDone) {
    super()
    this.req = req
    this.onDone = onDone
  }

  // Node's own methods
  setHeader(name, value) {
    if (this.headersSent) throw withCode(new Error('Cannot set headers after they are sent to the client'), 'ERR_HTTP_HEADERS_SENT')
    this.#headers.set(name.toLowerCase(), Array.isArray(value) ? value.map(String) : typeof value === 'number' ? String(value) : value)
    return this
  }
  getHeader(name) { return this.#headers.get(name.toLowerCase()) }
  hasHeader(name) { return this.#headers.has(name.toLowerCase()) }
  getHeaders() { return Object.fromEntries(this.#headers) }
  removeHeader(name) {
    if (this.headersSent) throw withCode(new Error('Cannot remove headers after they are sent to the client'), 'ERR_HTTP_HEADERS_SENT')
    this.#headers.delete(name.toLowerCase())
  }
  writeHead(status, message, headers) {
    if (this.headersSent) throw withCode(new Error('Cannot write headers after they are sent to the client'), 'ERR_HTTP_HEADERS_SENT')
    const all = typeof message === 'object' ? message : headers
    this.statusCode = status
    for (const [name, value] of Object.entries(all ?? {})) this.setHeader(name, value)
    this.headersSent = true
    return this
  }
  write(chunk) {
    if (this.writableEnded) throw withCode(new Error('write after end'), 'ERR_STREAM_WRITE_AFTER_END')
    this.headersSent = true
    this.#chunks.push(String(chunk))
    return true
  }
  end(chunk) {
    if (this.writableEnded) return this
    if (chunk !== undefined && chunk !== null && typeof chunk !== 'function') this.#chunks.push(String(chunk))
    const hasNoBody = this.req.method === 'HEAD' || this.statusCode === 204 || this.statusCode === 304
    if (!this.headersSent && !hasNoBody && !this.hasHeader('Content-Length')) this.setHeader('Content-Length', byteLength(this.#chunks.join('')))
    this.headersSent = true
    this.writableEnded = true
    const text = hasNoBody ? '' : this.#chunks.join('')
    this.onDone({ status: this.statusCode, headers: Object.fromEntries(this.#headers), text })
    queueMicrotask(() => { this.emit('finish'); this.emit('close') })
    return this
  }

  // Express's helpers
  status(code) {
    if (!Number.isInteger(code)) throw withCode(new TypeError(`Invalid status code: ${JSON.stringify(code)}. Status code must be an integer.`), 'ERR_HTTP_INVALID_STATUS_CODE')
    if (code < 100 || code > 999) throw withCode(new RangeError(`Invalid status code: ${JSON.stringify(code)}. Status code must be greater than 99 and less than 1000.`), 'ERR_HTTP_INVALID_STATUS_CODE')
    this.statusCode = code
    return this
  }
  set(name, value) {
    if (typeof name === 'object') Object.entries(name).forEach(([key, v]) => this.set(key, v))
    else {
      let text = Array.isArray(value) ? value.map(String) : String(value)
      if (name.toLowerCase() === 'content-type' && !/;\s*charset\s*=/.test(text) && /^text\/|\/json$/.test(text)) text += '; charset=utf-8'
      this.setHeader(name, text)
    }
    return this
  }
  header(name, value) { return this.set(name, value) }
  get(name) { return this.getHeader(name) }
  append(name, value) { return this.set(name, [this.get(name) ?? [], value].flat()) }
  vary(name) { return this.set('Vary', this.get('Vary') ? `${this.get('Vary')}, ${name}` : name) }
  type(type) {
    const known = { json: 'application/json', html: 'text/html', text: 'text/plain', txt: 'text/plain', css: 'text/css', js: 'text/javascript', csv: 'text/csv', xml: 'application/xml' }
    return this.set('Content-Type', type.includes('/') ? type : known[type] ?? 'application/octet-stream')
  }
  json(value) {
    const text = JSON.stringify(value)
    if (!this.get('Content-Type')) this.set('Content-Type', 'application/json')
    return this.#finish(text)
  }
  send(body) {
    if (typeof body === 'object' && body !== null || typeof body === 'number' || typeof body === 'boolean') return this.json(body)
    if (typeof body === 'string' && !this.get('Content-Type')) this.type('html')
    return this.#finish(body === null || body === undefined ? '' : body)
  }
  #finish(text = '') {
    if (this.statusCode === 204 || this.statusCode === 304) {
      for (const name of ['Content-Type', 'Content-Length', 'Transfer-Encoding']) this.removeHeader(name)
      return this.end()
    }
    this.setHeader('Content-Length', byteLength(text))
    return this.end(text)
  }
  sendStatus(code) { this.status(code).type('txt'); return this.send(STATUS_CODES[code] ?? String(code)) }
  location(url) { return this.set('Location', url) }
  redirect(status, url) {
    if (url === undefined) return this.redirect(302, status)
    this.status(status).location(url).vary('Accept').type('txt')
    return this.send(`${STATUS_CODES[status]}. Redirecting to ${url}`)
  }
  cookie(name, value, options = {}) {
    const text = typeof value === 'object' ? `j:${JSON.stringify(value)}` : String(value)
    const parts = [`${name}=${encodeURIComponent(text)}`]
    const o = { path: '/', ...options }
    if (o.maxAge !== undefined && o.maxAge !== null) { o.expires = new Date(Date.now() + o.maxAge); parts.push(`Max-Age=${Math.floor(o.maxAge / 1000)}`) }
    if (o.domain) parts.push(`Domain=${o.domain}`)
    if (o.path) parts.push(`Path=${o.path}`)
    if (o.expires) parts.push(`Expires=${o.expires.toUTCString()}`)
    if (o.httpOnly) parts.push('HttpOnly')
    if (o.secure) parts.push('Secure')
    if (o.sameSite) parts.push(`SameSite=${o.sameSite === true ? 'Strict' : o.sameSite[0].toUpperCase() + o.sameSite.slice(1).toLowerCase()}`)
    return this.append('Set-Cookie', parts.join('; '))
  }
  clearCookie(name, options = {}) {
    const { maxAge: _maxAge, ...rest } = options
    return this.cookie(name, '', { path: '/', ...rest, expires: new Date(1) })
  }
}

// ── Paths: '/courses/:id', '/files/*rest', '/a{/:b}' ──────────────────────────

function compilePath(path, isPrefix) {
  if (path instanceof RegExp) return (url) => { const m = url.match(path); return m && { matched: m[0], params: { ...m.slice(1), ...m.groups } } }
  if (Array.isArray(path)) {
    const all = path.map((p) => compilePath(p, isPrefix))
    return (url) => { for (const match of all) { const found = match(url); if (found) return found } return null }
  }
  const names = []
  let source = ''
  for (let i = 0; i < path.length; i++) {
    const char = path[i]
    if (char === ':' || char === '*') {
      const name = path.slice(i + 1).match(/^[\p{ID_Start}$_][\p{ID_Continue}$]*/u)?.[0]
      if (!name) throw new TypeError(`Missing parameter name at index ${i + 1}: ${path}`)
      names.push({ name, isSplat: char === '*' })
      source += char === '*' ? '(.+)' : '([^/]+?)'
      i += name.length
    } else if (char === '{') source += '(?:'
    else if (char === '}') source += ')?'
    else if (/[()[\]+?!]/.test(char)) throw new TypeError(`Unexpected ${char} at index ${i}, expected end: ${path}`)
    else source += char.replace(/[.^$|\\/]/g, '\\$&')
  }
  if (isPrefix) source = source.replace(/(\\\/)+$/, '')
  const regexp = new RegExp(`^${source}${isPrefix ? '(?:\\/$)?(?=\\/|$)' : '\\/?$'}`, 'i')
  return (url) => {
    const m = url.match(regexp)
    if (!m) return null
    const params = Object.create(null)
    names.forEach(({ name, isSplat }, i) => {
      if (m[i + 1] === undefined) return
      const decode = (text) => {
        try { return decodeURIComponent(text) } catch { throw Object.assign(new URIError(`Failed to decode param '${text}'`), { status: 400, statusCode: 400 }) }
      }
      params[name] = isSplat ? m[i + 1].split('/').map(decode) : decode(m[i + 1])
    })
    return { matched: m[0], params }
  }
}

// ── Routers ───────────────────────────────────────────────────────────────────

// Calls one handler. Anything it throws, or a promise it returns that rejects, goes to next(error).
function call(handler, error, req, res, next) {
  const takesErrors = handler.length === 4
  if (error ? !takesErrors : handler.length > 3) return next(error)
  try {
    const result = error ? handler(error, req, res, next) : handler(req, res, next)
    if (typeof result?.then === 'function') result.then(null, (e) => next(e || new Error('Rejected promise')))
  } catch (e) {
    next(e)
  }
}

function checkHandlers(handlers, name) {
  const flat = handlers.flat(Infinity)
  if (!flat.length) throw new TypeError(name === 'use' ? 'argument handler is required' : 'argument handler is required')
  for (const handler of flat) if (typeof handler !== 'function') throw new TypeError('argument handler must be a function')
  return flat
}

export function Router({ mergeParams = false } = {}) {
  const stack = []
  const paramHandlers = {}

  function router(req, res, done) {
    const { url: fullUrl, baseUrl: parentBase, params: parentParams } = req
    let index = 0

    function finish(error) {
      req.params = parentParams
      done(error)
    }
    function next(error) {
      req.url = fullUrl
      req.baseUrl = parentBase
      if (error === 'route') error = undefined
      if (error === 'router') return finish()

      while (index < stack.length) {
        const layer = stack[index++]
        let match
        try { match = layer.match(req.path) } catch (e) { error ??= e; continue }
        if (!match) continue
        if (layer.isRoute) {
          if (error) continue
          if (!layer.method || layer.method === req.method || (req.method === 'HEAD' && layer.method === 'GET')) {
            req.params = mergeParams ? { ...parentParams, ...match.params } : match.params
            return runParams(req, res, Object.keys(match.params), (e) => (e ? next(e) : runRoute(layer.handlers, req, res, next)))
          }
          if (req.method === 'OPTIONS') (req.allowed ??= new Set()).add(layer.method)
          continue
        }
        req.params = mergeParams ? { ...parentParams, ...match.params } : match.params
        req.baseUrl = parentBase + match.matched.replace(/\/$/, '')
        const rest = fullUrl.slice(match.matched.replace(/\/$/, '').length)
        req.url = rest.startsWith('/') ? rest : `/${rest}`
        return call(layer.handler, error, req, res, next)
      }
      finish(error)
    }
    next()
  }

  function runParams(req, res, names, done) {
    const waiting = names.flatMap((name) => (paramHandlers[name] ?? []).map((handler) => ({ name, handler })))
    const step = (error) => {
      if (error || !waiting.length) return done(error)
      const { name, handler } = waiting.shift()
      try {
        const result = handler(req, res, step, req.params[name], name)
        if (typeof result?.then === 'function') result.then(null, step)
      } catch (e) { step(e) }
    }
    step()
  }

  function runRoute(handlers, req, res, done) {
    let index = 0
    const next = (error) => {
      if (error === 'route' || error === 'router' || index === handlers.length) return done(error)
      call(handlers[index++], error, req, res, next)
    }
    next()
  }

  router.use = (...args) => {
    const hasPath = typeof args[0] === 'string' || args[0] instanceof RegExp || (Array.isArray(args[0]) && typeof args[0][0] !== 'function')
    const path = hasPath ? args[0] : '/'
    for (const handler of checkHandlers(hasPath ? args.slice(1) : args, 'use')) stack.push({ match: compilePath(path, true), handler })
    return router
  }
  const addRoute = (method, path, handlers) => {
    stack.push({ isRoute: true, method, path, match: compilePath(path, false), handlers: checkHandlers(handlers, method) })
    return router
  }
  for (const method of METHODS) router[method] = (path, ...handlers) => addRoute(method.toUpperCase(), path, handlers)
  router.all = (path, ...handlers) => addRoute(null, path, handlers)
  router.route = (path) => {
    const route = {}
    for (const method of [...METHODS, 'all']) route[method] = (...handlers) => { router[method](path, ...handlers); return route }
    return route
  }
  router.param = (name, handler) => { (paramHandlers[name] ??= []).push(handler); return router }
  router.stack = stack
  return router
}

// ── The app ───────────────────────────────────────────────────────────────────

const page = (text) => `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Error</title>\n</head>\n<body>\n<pre>${text}</pre>\n</body>\n</html>\n`

// What Express answers when no handler did.
function finalHandler(req, res, error, env) {
  if (res.headersSent) { if (!res.writableEnded) res.end(); return }
  if (!error && req.method === 'OPTIONS' && req.allowed) {
    const allowed = [...req.allowed].flatMap((m) => (m === 'GET' ? ['GET', 'HEAD'] : [m])).join(', ')
    res.set({ Allow: allowed, 'X-Content-Type-Options': 'nosniff' })
    res.setHeader('Content-Type', 'text/plain')
    return res.send(allowed)
  }
  let status = 404
  let text = escapeHtml(`Cannot ${req.method} ${req.originalUrl.split('?')[0]}`)
  if (error) {
    const own = [error.status, error.statusCode, res.statusCode].find((code) => Number.isInteger(code) && code >= 400 && code < 600)
    status = own ?? 500
    text = env === 'production' ? STATUS_CODES[status] ?? String(status) : escapeHtml(error instanceof Error ? `${error.name}: ${error.message}` : error.message ?? error)
  }
  for (const name of Object.keys(res.getHeaders())) if (name !== 'x-powered-by') res.removeHeader(name)
  for (const [name, value] of Object.entries(error?.headers ?? {})) res.setHeader(name, value)
  res.statusCode = status
  res.setHeader('Content-Security-Policy', "default-src 'none'")
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  const html = page(text)
  res.setHeader('Content-Length', byteLength(html))
  res.end(html)
}

const LIMIT_UNITS = { b: 1, kb: 1024, mb: 1024 ** 2 }
const toBytes = (limit) => {
  if (typeof limit === 'number') return limit
  const [, amount, unit] = String(limit).toLowerCase().match(/^([\d.]+)\s*(b|kb|mb)?$/) ?? [0, 100, 'kb']
  return Number(amount) * LIMIT_UNITS[unit ?? 'b']
}
const httpError = (error, status, type) => Object.assign(error, { status, statusCode: status, expose: status < 500, type })

// `type` is what the `type` option of the real parsers takes: a type, several of them, or a function.
function bodyParser(type, limit, parse) {
  const fits = (req) => (typeof type === 'function' ? type(req) : [].concat(type).some((one) => req.is(one)))
  return (req, res, next) => {
    if (req.body !== undefined) return next()
    if (!('body' in req)) req.body = undefined
    if (req.rawText === undefined || !fits(req)) return next()
    if (byteLength(req.rawText) > toBytes(limit)) return next(httpError(Object.assign(new Error('request entity too large'), { name: 'PayloadTooLargeError' }), 413, 'entity.too.large'))
    try { req.body = parse(req.rawText) } catch (e) { return next(httpError(e, 400, 'entity.parse.failed')) }
    next()
  }
}

/** Makes an `express` function. `onListen({ port, app })` is told about every app that starts listening. */
export function createExpress(onListen = () => {}) {
  function express() {
    const router = Router()
    const settings = { env: 'development', 'x-powered-by': true }
    const app = (req, res, next) => {
      if (settings['x-powered-by'] && !res.headersSent) res.setHeader('X-Powered-By', 'Express')
      req.app = app
      req.res = res
      router(req, res, next ?? ((error) => finalHandler(req, res, error, settings.env)))
    }
    for (const method of [...METHODS, 'all', 'use', 'param']) app[method] = (...args) => { router[method](...args); return app }
    app.route = router.route
    // app.get('name') reads a setting; app.get('/path', handler) adds a route.
    app.get = (path, ...handlers) => {
      if (!handlers.length) return settings[path]
      router.get(path, ...handlers)
      return app
    }
    app.set = (name, value) => { settings[name] = value; return app }
    app.enable = (name) => app.set(name, true)
    app.disable = (name) => app.set(name, false)
    app.enabled = (name) => Boolean(settings[name])
    app.disabled = (name) => !settings[name]
    app.engine = () => app
    app.locals = Object.create(null)
    app.router = router
    app.listen = (port, ...rest) => createHttp(onListen).createServer(app).listen(port, ...rest)
    return app
  }
  express.Router = Router
  express.json = ({ limit = '100kb', strict = true, type = 'application/json' } = {}) => bodyParser(type, limit, (text) => {
    if (text.trim() === '') return {}
    if (strict && !/^\s*[[{]/.test(text)) { JSON.parse(text); throw new SyntaxError(`Unexpected token '${text.trim()[0]}', "${text}" is not valid JSON`) }
    return JSON.parse(text)
  })
  express.urlencoded = ({ limit = '100kb', type = 'application/x-www-form-urlencoded' } = {}) => bodyParser(type, limit, (text) => {
    const body = {}
    for (const [key, value] of new URLSearchParams(text)) body[key] = key in body ? [].concat(body[key], value) : value
    return body
  })
  express.text = ({ limit = '100kb', type = 'text/plain' } = {}) => bodyParser(type, limit, (text) => text)
  express.static = () => (req, res, next) => next()
  express.default = express
  return express
}

/** Node's `http`, as far as makes sense in a page: a server that keeps its handler. */
export function createHttp(onListen = () => {}) {
  return {
    STATUS_CODES,
    createServer(options, handler = options) {
      const server = Object.assign(new Emitter(), {
        handler: typeof handler === 'function' ? handler : (req, res) => { server.emit('request', req, res) },
        listening: false,
        listen(port = 0, ...rest) {
          const callback = rest.find((arg) => typeof arg === 'function')
          server.listening = true
          server.port = typeof port === 'object' ? port.port : port
          onListen({ port: server.port, app: server.handler })
          if (callback) queueMicrotask(callback)
          return server
        },
        close(callback) {
          const wasListening = server.listening
          server.listening = false
          queueMicrotask(() => {
            callback?.(wasListening ? undefined : withCode(new Error('Server is not running.'), 'ERR_SERVER_NOT_RUNNING'))
            if (wasListening) server.emit('close')
          })
          return server
        },
        address: () => (server.listening ? { address: '::', family: 'IPv6', port: server.port } : null),
      })
      return server
    },
  }
}

// ── Sending requests: Supertest's interface ───────────────────────────────────

/** Sends one request to an app, a server or a plain (req, res) function. Resolves to { status, headers, text }. */
export function dispatch(target, { method = 'GET', url = '/', headers = {}, text } = {}) {
  const handler = target.handler ?? target
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`No answer to ${method} ${url} after ${NO_ANSWER_MS / 1000} s. Some handler neither answered nor called next().`)), NO_ANSWER_MS)
    const settle = (act) => (value) => { clearTimeout(timer); act(value) }
    const all = { host: '127.0.0.1', ...headers }
    if (text !== undefined) all['content-length'] = String(byteLength(text))
    const req = new Request({ method, url, headers: all, text })
    const res = new Response(req, settle(resolve))
    try {
      const result = handler(req, res)
      if (typeof result?.then === 'function') result.then(null, settle(reject))
    } catch (e) { settle(reject)(e) }
  })
}

const show = (value) => (typeof value === 'string' ? `'${value}'` : inspectValue(value))
const isSame = (a, b) => JSON.stringify(sortKeys(a)) === JSON.stringify(sortKeys(b))
const sortKeys = (v) => (Array.isArray(v) ? v.map(sortKeys) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])])) : v)

function makeTest(target, method, url, jar) {
  const headers = {}
  const checks = []
  const queries = []
  let text, promise

  async function run() {
    const search = new URLSearchParams(queries.flatMap((q) => (typeof q === 'string' ? [...new URLSearchParams(q)] : Object.entries(q).flatMap(([k, v]) => [].concat(v).map((one) => [k, one]))))).toString().replace(/\+/g, '%20')
    const cookies = jar?.header(url)
    if (cookies && !headers.cookie) headers.cookie = cookies
    const { pathname, search: own } = new URL(url, 'http://127.0.0.1')
    const fullUrl = `${pathname}${own}${search && `${own ? '&' : '?'}${search}`}`
    const raw = await dispatch(target, { method, url: fullUrl, headers, text })
    // Node joins repeated headers for the client, except cookies.
    for (const [name, value] of Object.entries(raw.headers)) if (Array.isArray(value) && name !== 'set-cookie') raw.headers[name] = value.join(', ')
    if (method === 'HEAD') raw.text = undefined
    jar?.store(raw.headers['set-cookie'])
    const type = (raw.headers['content-type'] ?? '').split(';')[0]
    let body = {}
    if (/[/+]json$/.test(type) && raw.text) body = JSON.parse(raw.text)
    const response = {
      status: raw.status, statusCode: raw.status, ok: raw.status >= 200 && raw.status < 300, headers: raw.headers, header: raw.headers, type, text: raw.text, body,
      get: (name) => raw.headers[name.toLowerCase()],
    }
    for (const check of checks) { const problem = check(response); if (problem) throw problem }
    return response
  }

  const test = {
    set(name, value) {
      if (typeof name === 'object') Object.entries(name).forEach(([k, v]) => test.set(k, v))
      else headers[name.toLowerCase()] = String(value)
      return test
    },
    query(value) { queries.push(value); return test },
    type(value) { return test.set('content-type', { json: 'application/json', form: 'application/x-www-form-urlencoded' }[value] ?? value) },
    auth(user, password, options) {
      return test.set('authorization', options?.type === 'bearer' || password?.type === 'bearer' ? `Bearer ${user}` : `Basic ${btoa(`${user}:${password}`)}`)
    },
    send(body) {
      if (typeof body === 'string') {
        text = (text ?? '') + body
        headers['content-type'] ??= 'application/x-www-form-urlencoded'
      } else if (body !== undefined) {
        headers['content-type'] ??= 'application/json'
        text = headers['content-type'] === 'application/x-www-form-urlencoded' ? new URLSearchParams(body).toString() : JSON.stringify(body)
      }
      return test
    },
    expect(a, b) {
      if (typeof a === 'function') checks.push((res) => { const result = a(res); return result instanceof Error ? result : null })
      else if (typeof a === 'number') {
        checks.push((res) => (res.status === a ? null : new Error(`expected ${a} "${STATUS_CODES[a]}", got ${res.status} "${STATUS_CODES[res.status]}"`)))
        if (b !== undefined) test.expect(b)
      } else if (b !== undefined) {
        checks.push((res) => {
          const got = res.headers[a.toLowerCase()]
          if (got === undefined) return new Error(`expected "${a}" header field`)
          const fits = b instanceof RegExp ? b.test(got) : String(got) === String(b)
          return fits ? null : new Error(b instanceof RegExp ? `expected "${a}" matching ${b}, got "${got}"` : `expected "${a}" of "${b}", got "${got}"`)
        })
      } else {
        checks.push((res) => {
          if (a instanceof RegExp) return a.test(res.text) ? null : new Error(`expected body ${show(res.text)} to match ${a}`)
          const got = typeof a === 'string' ? res.text : res.body
          return isSame(got, a) ? null : new Error(`expected ${show(a)} response body, got ${show(got)}`)
        })
      }
      return test
    },
    then(resolve, reject) { promise ??= run(); return promise.then(resolve, reject) },
    catch(reject) { return test.then(undefined, reject) },
    finally(done) { return test.then().finally(done) },
    end(callback) { test.then((res) => callback(null, res), (error) => callback(error)); return test },
  }
  return test
}

// The cookies one browser would keep.
function cookieJar() {
  const cookies = new Map()
  return {
    store(lines = []) {
      for (const line of [].concat(lines)) {
        const [pair, ...rest] = line.split('; ')
        const at = pair.indexOf('=')
        const options = Object.fromEntries(rest.map((part) => { const [k, v] = part.split('='); return [k.toLowerCase(), v ?? true] }))
        const maxAge = options['max-age'] === undefined ? null : Number(options['max-age'])
        const expires = maxAge !== null ? Date.now() + maxAge * 1000 : options.expires ? Date.parse(options.expires) : Infinity
        const name = pair.slice(0, at)
        // A Secure cookie isn't sent over plain http, which is what a test uses.
        if (expires <= Date.now()) cookies.delete(name)
        else if (!options.secure) cookies.set(name, { value: pair.slice(at + 1), path: options.path ?? '/', expires })
      }
    },
    header(url) {
      const path = url.split('?')[0]
      const fits = (own) => own === '/' || path === own || path.startsWith(own.endsWith('/') ? own : `${own}/`)
      return [...cookies].filter(([, c]) => c.expires > Date.now() && fits(c.path)).map(([name, c]) => `${name}=${c.value}`).join('; ')
    },
  }
}

const sender = (target, jar) => {
  const send = {}
  for (const method of METHODS) send[method] = (url) => makeTest(target, method.toUpperCase(), url, jar)
  send.del = send.delete
  return send
}

export function supertest(target) { return sender(target, null) }
supertest.agent = (target) => sender(target, cookieJar())
supertest.default = supertest
