// @vitest-environment node
import { describe, expect, it } from 'vitest'
import recorded from './__fixtures__/express-answers.json'
import { createExpress, createHttp, supertest } from './miniExpress.js'
import { answers } from './miniExpress.scenarios.js'

const log = JSON.parse(JSON.stringify(await answers(createExpress(), supertest, createHttp())))

describe(`miniExpress answers like Express ${recorded.express}`, () => {
  it('has an answer to every recorded request', () => { expect(log.map((e) => e.label)).toEqual(recorded.log.map((e) => e.label)) })
  recorded.log.forEach((entry, i) => { it(entry.label, () => { expect(log[i]).toEqual(entry) }) })
})

describe('what only the page needs', () => {
  it('says so when no handler answers', async () => {
    const app = createExpress()().get('/', () => {})
    await expect(supertest(app).get('/')).rejects.toThrow('No answer to GET / after 2 s. Some handler neither answered nor called next().')
  })
})
