// Retakes the README screenshots in docs/images/ against a temporary dev server,
// which is always closed. Usage: node scripts/take-readme-screenshots.mjs
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

const out = process.argv[2] ?? 'docs/images'
mkdirSync(out, { recursive: true })
const SHOTS = [
  ['home.png', '/#/', 4000],
  ['lesson.png', '/#/chapter/calculus-3/derivatives-introduction', 6000],
  ['lab-openmat.png', '/#/openmat', 6000, 'Run'],
]
let server, browser
const deadline = setTimeout(() => { console.error('timed out'); process.exit(1) }, 240000)
try {
  server = await createServer({ server: { host: '127.0.0.1', port: 5199, strictPort: true } })
  await server.listen()
  browser = await chromium.launch({ headless: true })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  for (const [file, route, wait, click] of SHOTS) {
    await page.goto(`http://127.0.0.1:5199${route}`, { waitUntil: 'load', timeout: 120000 })
    await page.waitForTimeout(wait)
    // The guide greets first-time visitors; dismiss it so it does not cover the page.
    const skip = page.getByRole('button', { name: 'Skip', exact: true })
    if (await skip.count()) { await skip.first().click(); await page.waitForTimeout(800) }
    if (click) { await page.getByRole('button', { name: click, exact: true }).first().click(); await page.waitForTimeout(4000) }
    await page.screenshot({ path: join(out, file) })
    console.log('saved', file)
  }
  if (errors.length) console.log('page errors:', errors)
} finally {
  await browser?.close()
  await server?.close()
  clearTimeout(deadline)
}
