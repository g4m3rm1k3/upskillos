// Requests sent both to the real Express 5 + Supertest and to miniExpress.js, which must answer alike.
// The real answers are in __fixtures__/express-answers.json. To record them again, in an empty folder:
//   npm i express@5 supertest@7
//   node <repo>/scripts/record-express-answers.mjs <that folder>
export async function answers(express, request, http) {
  const log = []
  const note = async (label, sent) => {
    try {
      const { status, headers, text, body } = await sent
      const kept = Object.fromEntries(Object.entries(headers).filter(([name]) => !['date', 'etag', 'connection', 'keep-alive', 'transfer-encoding', 'x-powered-by'].includes(name)).sort())
      // The default error page holds a stack trace, which has paths of its own.
      const isErrorPage = text?.startsWith('<!DOCTYPE')
      if (isErrorPage) delete kept['content-length']
      log.push({ label, status, headers: kept, text: isErrorPage ? text.match(/<pre>([^<]*)/)[1].split('<br>')[0] : text, body })
    } catch (error) { log.push({ label, error: error.message }) }
  }
  const attempt = (label, fn) => { try { fn(); log.push({ label, ok: true }) } catch (error) { log.push({ label, error: error.name }) } }

  const app = express()
  app.set('env', 'test')
  const trail = []
  app.use((req, res, next) => { trail.push(`${req.method} ${req.url}`); next() })
  app.use(express.json({ limit: '1kb' }))
  app.get('/', (req, res) => res.send('<h1>hi</h1>'))
  app.get('/json', (req, res) => res.json({ a: 1, none: undefined, nested: [null] }))
  app.get('/number', (req, res) => res.send(42))
  app.get('/nothing', (req, res) => res.send())
  app.get('/null', (req, res) => res.json(null))
  app.get('/gone', (req, res) => res.status(204).json({ hidden: true }))
  app.get('/teapot', (req, res) => res.sendStatus(418))
  app.get('/plain', (req, res) => res.type('text').send('pläin'))
  app.get('/old', (req, res) => res.redirect('/new'))
  app.get('/moved', (req, res) => res.redirect(301, '/new'))
  app.get('/headers', (req, res) => res.set({ 'X-One': 1, 'Cache-Control': 'no-store' }).append('X-Two', 'a').append('X-Two', 'b').vary('Accept').json(req.get('X-Asked') ?? null))
  app.get('/cookie', (req, res) => { res.cookie('sid', 'a b;c', { httpOnly: true, secure: true, sameSite: 'lax', path: '/x' }); res.cookie('plain', 'v'); res.clearCookie('old'); res.json(req.headers.cookie ?? null) })
  app.get('/set', (req, res) => { res.cookie('sid', '1'); res.cookie('admin', 'yes', { path: '/admin' }); res.cookie('safe', 'z', { secure: true }); res.end() })
  app.get('/unset', (req, res) => { res.clearCookie('sid'); res.end() })
  app.get('/query', (req, res) => res.json({ query: req.query, path: req.path, url: req.url }))
  app.get('/users/new', (req, res) => res.send('form'))
  app.get('/users/:id', (req, res) => res.json(req.params))
  app.get('/users/:id/posts/:post', (req, res) => res.json(req.params))
  app.get('/files/*rest', (req, res) => res.json(req.params))
  app.get('/opt{/:maybe}', (req, res) => res.json(req.params))
  app.post('/echo', (req, res) => res.status(201).location('/echo/1').json({ body: req.body, isBody: 'body' in req }))
  app.route('/things').get((req, res) => res.send('list')).post((req, res) => res.send('made'))
  app.get('/chain', (req, res, next) => { req.steps = ['a']; next() }, [(req, res, next) => { req.steps.push('b'); next() }], (req, res) => res.json(req.steps))
  app.get('/skip', (req, res, next) => next('route'), (req, res) => res.send('wrong'))
  app.get('/skip', (req, res) => res.send('second route'))
  app.get('/throw', () => { throw new Error('sync boom') })
  app.get('/reject', async () => { await null; throw new Error('async boom') })
  app.get('/next', (req, res, next) => next(Object.assign(new Error('not yours'), { status: 403 })))
  app.get('/odd', (req, res, next) => next(Object.assign(new Error('odd'), { status: 200 })))
  app.get('/late', (req, res) => { res.json({ sent: 1 }); res.json({ sent: 2 }) })
  app.get('/badstatus', (req, res) => res.status('200').send('x'))
  app.get('/caught', () => { throw Object.assign(new Error('for my handler'), { code: 'MINE' }) })

  const api = express.Router()
  api.use((req, res, next) => { res.locals.seen = [req.baseUrl, req.url, req.originalUrl]; next() })
  api.param('id', (req, res, next, id) => { if (id === 'x') return next(Object.assign(new Error('bad id'), { status: 400 })); req.item = `item ${id}`; next() })
  api.get('/', (req, res) => res.json({ root: true, seen: res.locals.seen }))
  api.get('/items/:id', (req, res) => res.json({ item: req.item, seen: res.locals.seen }))
  api.get('/leave', (req, res, next) => next('router'))
  api.use('/deep/:who', express.Router().get('/end', (req, res) => res.json({ params: req.params, base: req.baseUrl })))
  api.use('/merged/:who', express.Router({ mergeParams: true }).get('/end', (req, res) => res.json({ params: req.params })))
  app.use('/api', api)
  app.get('/api/leave', (req, res) => res.send('left the router'))
  app.use('/adm', (req, res) => res.send(`mounted ${req.url}`))

  app.use((error, req, res, next) => (error.code === 'MINE' ? res.status(422).json({ mine: error.message }) : next(error)))

  for (const url of ['/', '/json', '/number', '/nothing', '/null', '/gone', '/teapot', '/plain', '/old', '/moved', '/cookie', '/missing', '/missing?q=<b>', '/<i>',
    '/query?a=1&b=2&a=3&c=&d=x%20y', '/users/new', '/users/7', '/users/7/', '/USERS/a%20b', '/users/%zz', '/users/7/posts/9', '/users', '/files/a/b/c.txt', '/files', '/opt', '/opt/1',
    '/things', '/chain', '/skip', '/throw', '/reject', '/next', '/odd', '/late', '/badstatus', '/caught',
    '/api', '/api/', '/api?x=1', '/api/items/5', '/api/items/x', '/api/nope', '/api/leave', '/apix', '/api/deep/me/end', '/api/merged/me/end', '/adm', '/adm/', '/adm/users?x=1', '/admin']) {
    await note(`GET ${url}`, request(app).get(url))
  }
  await note('headers', request(app).get('/headers').set('X-Asked', 'yes'))
  await note('own cookie', request(app).get('/cookie').set('Cookie', 'a=1; b=2'))
  await note('HEAD', request(app).head('/json'))
  await note('OPTIONS', request(app).options('/things'))
  await note('POST where only GET', request(app).post('/json'))
  await note('DELETE nothing', request(app).delete('/missing'))
  await note('post json', request(app).post('/echo').send({ title: 'SQL', tags: ['a'] }))
  await note('post in two parts', request(app).post('/echo').send({ title: 'SQL' }).set('X-A', '1'))
  await note('post nothing', request(app).post('/echo'))
  await note('post form', request(app).post('/echo').send('a=1&b=2'))
  await note('post text', request(app).post('/echo').set('Content-Type', 'text/plain').send('{"a":1}'))
  await note('post broken json', request(app).post('/echo').set('Content-Type', 'application/json').send('{oops'))
  await note('post a bare value', request(app).post('/echo').set('Content-Type', 'application/json').send('"text"'))
  await note('post empty json', request(app).post('/echo').set('Content-Type', 'application/json').send(''))
  await note('post too much', request(app).post('/echo').send({ text: 'x'.repeat(2000) }))
  await note('query()', request(app).get('/query').query({ page: 2 }).query({ tag: 'a b' }))
  await note('expect passes', request(app).get('/json').expect(200).expect('Content-Type', /json/).expect({ a: 1, nested: [null] }))
  await note('expect status', request(app).get('/missing').expect(200))
  await note('expect header', request(app).get('/json').expect('X-Nope', '1'))
  await note('expect body', request(app).get('/plain').expect('plain'))
  await note('two bodies parsers', request(express().use(express.json(), express.json()).post('/', (req, res) => res.json(req.body))).post('/').send({ once: 1 }))
  await note('form parser', request(express().use(express.urlencoded()).post('/', (req, res) => res.json(req.body))).post('/').type('form').send({ a: 1, b: 'x y' }))
  const parsedBy = (parser) => express().use(parser).post('/', (req, res) => res.json(req.body ?? 'not parsed'))
  await note('JSON as text', request(parsedBy(express.text({ type: 'application/json' }))).post('/').type('json').send('{ "a":1 }'))
  await note('text parser leaves JSON alone', request(parsedBy(express.text())).post('/').send({ a: 1 }))
  await note('several types', request(parsedBy(express.json({ type: ['application/json', 'text/plain'] }))).post('/').type('text/plain').send('{"a":1}'))
  await note('type as a function', request(parsedBy(express.text({ type: (req) => req.headers['x-raw'] === '1' }))).post('/').set('X-Raw', '1').send({ a: 1 }))
  await note('no routes at all', request(express().set('env', 'test')).get('/'))
  await note('in production', request(express().set('env', 'production').get('/', () => { throw new Error('secret detail') })).get('/'))

  const browser = request.agent(app)
  await browser.get('/set')
  await note('cookies come back', browser.get('/headers').set('X-Asked', 'agent'))
  const jar = request.agent(express().get('/set', (req, res) => { res.cookie('sid', '1'); res.cookie('admin', 'yes', { path: '/admin' }); res.cookie('safe', 'z', { secure: true }); res.end() }).get('/unset', (req, res) => { res.clearCookie('sid'); res.end() }).use((req, res) => res.json(req.headers.cookie ?? null)))
  await jar.get('/set')
  await note('jar at /', jar.get('/'))
  await note('jar at /admin', jar.get('/admin/x'))
  await jar.get('/unset')
  await note('jar after clearing', jar.get('/'))

  const server = http.createServer(async (req, res) => {
    if (req.method === 'POST') { let text = ''; for await (const chunk of req) text += chunk; res.writeHead(201, { 'Content-Type': 'text/plain' }); return res.end(`got ${text}`) }
    if (req.url === '/on') { let text = ''; req.on('data', (c) => { text += c }); return req.on('end', () => res.end(`ended ${text}`)) }
    res.setHeader('X-Raw', 'yes')
    res.statusCode = 202
    res.write('one ')
    res.end('two')
  })
  await note('raw server', request(server).get('/'))
  await note('raw server, events', request(server).get('/on'))
  await note('raw server, body', request(server).post('/').send('hello'))

  attempt('star path', () => express().get('*', () => {}))
  attempt('unnamed splat', () => express().get('/a/*', () => {}))
  attempt('old optional', () => express().get('/a/:b?', () => {}))
  attempt('no handler', () => express().use())
  attempt('handler not a function', () => express().get('/', 'x'))
  log.push({ label: 'trail', trail: trail.slice(0, 5) })
  return log
}
