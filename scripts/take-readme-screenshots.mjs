// Retakes the README screenshots in docs/images/ against a temporary dev server,
// which is always closed. Usage: node scripts/take-readme-screenshots.mjs [folder] [only files containing this text]
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

const out = process.argv[2] ?? 'docs/images'
mkdirSync(out, { recursive: true })

const press = (page, name) => page.getByRole('button', { name, exact: true }).first().click()
// The home screen's hint about its background, which would cover the page.
async function closeHint(page) {
  const hint = page.getByText('Right-click the desktop to change your background').locator('xpath=..').getByRole('button')
  if (await hint.count()) await hint.first().click()
}

// The lesson's movable tangent line, instead of its title.
async function showTangentGraph(page) {
  const title = page.getByText('Tangent Line', { exact: false }).filter({ visible: true }).first()
  await title.scrollIntoViewIfNeeded()
  await title.evaluate(node => { node.scrollIntoView({ block: 'start' }); window.scrollBy(0, -90) })
}

// Part-way through the run, when the linked list has its nodes.
async function runToLinkedList(page) {
  await press(page, 'Run')
  const step = page.getByRole('slider', { name: 'Step in the run' })
  await step.waitFor()
  await step.fill('235')
}

// A small page with behaviour: its HTML, CSS and Visual JS beside the live preview.
async function openSayHello(page) {
  await page.getByRole('button', { name: /Examples/ }).last().click()
  await page.getByText('Say Hello', { exact: true }).last().click()
  await press(page, 'OK')
  await press(page, 'Visual JS')
}

// Each shot: file, address, what must be on the page first, and what to do before the picture.
const SHOTS = [
  { file: 'home.png', route: '/#/', ready: 'text=Learning paths', prepare: closeHint },
  { file: 'lesson.png', route: '/#/chapter/calculus-3/derivatives-introduction', ready: 'text=Introduction', prepare: showTangentGraph },
  { file: 'lab-openmat.png', route: '/#/openmat', ready: '.monaco-editor .view-line', prepare: page => press(page, 'Run') },
  { file: 'codelens.png', route: '/#/codelens', ready: '.monaco-editor .view-line', prepare: runToLinkedList },
  { file: 'schema-studio.png', route: '/#/lab/schema-studio', ready: '[title^="Open the vet clinic example"]', prepare: page => page.getByTitle('Open the vet clinic example').click() },
  { file: 'html-lab.png', route: '/#/html-lab', ready: 'text=Examples', prepare: openSayHello },
  { file: 'project-studio.png', route: '/#/lab/project-studio', ready: 'text=Keep going here', prepare: page => press(page, 'Keep going here') },
].filter(shot => shot.file.includes(process.argv[3] ?? ''))

let server, browser
const deadline = setTimeout(() => { console.error('timed out'); process.exit(1) }, 240000)

async function take({ file, route, ready, prepare }) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  page.setDefaultTimeout(10000)
  page.on('pageerror', error => console.log(`${file}: page error: ${error.message}`))
  try {
    await page.goto(`http://127.0.0.1:5199${route}`, { waitUntil: 'load', timeout: 120000 })
    await page.locator(ready).first().waitFor({ timeout: 90000 })
    await page.waitForTimeout(3000)
    // The guide greets first-time visitors; close it so it doesn't cover the page.
    const skip = page.getByRole('button', { name: 'Skip', exact: true })
    if (await skip.count()) await skip.first().click()
    if (prepare) await prepare(page)
    await page.waitForTimeout(4000)
    await page.screenshot({ path: join(out, file) })
    console.log('saved', file)
  } finally {
    await page.close()
  }
}

try {
  server = await createServer({ server: { host: '127.0.0.1', port: 5199, strictPort: true } })
  await server.listen()
  browser = await chromium.launch({ headless: true })
  // The first page warms the dev server; the rest go two at a time.
  const [first, ...rest] = SHOTS
  await take(first)
  await Promise.all([0, 1].map(async () => { while (rest.length) await take(rest.shift()) }))
} finally {
  await browser?.close()
  await server?.close()
  clearTimeout(deadline)
}
