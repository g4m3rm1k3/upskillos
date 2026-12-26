// Records what the real Express and Supertest answer to src/utils/miniExpress.scenarios.js, for
// src/utils/miniExpress.test.js to compare the page's own version with.
//   node scripts/record-express-answers.mjs <folder where express@5 and supertest@7 are installed>
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const folder = process.argv[2]
if (!folder) { console.error('Usage: node scripts/record-express-answers.mjs <folder with node_modules>'); process.exit(1) }
const load = createRequire(pathToFileURL(path.resolve(folder, 'index.js')))
const utils = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/utils')
const { answers } = await import(pathToFileURL(path.join(utils, 'miniExpress.scenarios.js')))
const log = await answers(load('express'), load('supertest'), http)
const file = path.join(utils, '__fixtures__/express-answers.json')
writeFileSync(file, `${JSON.stringify({ express: load('express/package.json').version, supertest: load('supertest/package.json').version, log }, null, 1)}\n`)
console.log(`${log.length} answers written to ${file}`)
process.exit(0)
