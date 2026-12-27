// The layout tests need a real browser: e2e/checks.mjs solves every challenge there.
import { expect, it } from 'vitest'
import { PAGES } from '../../reference/style-a-page-data.js'
import { CHALLENGES, TOPICS } from './challenges.js'
import { checkTask, doneTasks } from './check.js'

const exists = (id, topic) => Boolean(PAGES.find(page => page.id === id)?.steps.some(step => step.id === topic))
const filesOf = challenge => ({ html: '', css: '', js: '', ...challenge.starter })

it('has guided, brief and match-it for every page with steps, and something to pass in each', () => {
  for (const page of PAGES) expect(TOPICS.find(topic => topic.id === page.id).challenges.map(c => c.level)).toEqual(['Guided', 'Brief', 'Match it'])
  expect(TOPICS.flatMap(topic => topic.challenges)).toHaveLength(CHALLENGES.length)
  expect(new Set(CHALLENGES.map(c => c.id)).size).toBe(CHALLENGES.length)
  for (const c of CHALLENGES) expect([c.tasks, c.tests, c.checks].filter(Boolean), c.id).toHaveLength(1)
})

it('sends the learner to parts of the reference that exist', () => {
  for (const c of CHALLENGES) {
    for (const [, id, topic] of c.help) expect(exists(id, topic), `${id}/${topic}`).toBe(true)
    for (const { read } of c.tasks ?? []) expect(exists(...read.split('/')), read).toBe(true)
  }
})

it('guides without giving the code away', () => {
  for (const c of CHALLENGES.filter(item => item.tasks)) {
    expect(doneTasks(c, filesOf(c)), c.id).not.toContain(true)
    for (const task of c.tasks) {
      expect(task.do && task.hint, task.do).toBeTruthy()
      const line = task.css?.[1] ?? task.add
      expect(`${task.do} ${task.hint} ${checkTask(task, filesOf(c)).note}`, line).not.toContain(line.replace(';', ''))
    }
  }
})

it('accepts a style however it is written, and says how close it is', () => {
  const task = { css: ['h1, p', 'background: white;'] }
  const check = css => checkTask(task, { html: '', css, js: '' })
  for (const css of ['h1, p { background: white }', 'p,h1{\n  color: red;\n  Background-Color:white;\n}', '/* x */ h1, p { background: red; background: white; }']) expect(check(css).done, css).toBe(true)
  expect(check('').note).toContain('no rule for h1, p')
  expect(check('h1, p { color: red; }').note).toContain('goes inside it')
  expect(check('h1, p { background: red; }').note).toContain('right property')
})

it('accepts either kind of quote, and semicolons, in JavaScript', () => {
  const task = { file: 'js', add: "const button = document.querySelector('button')" }
  expect(checkTask(task, { html: '', css: '', js: 'const button = document.querySelector("button");' }).done).toBe(true)
  expect(checkTask(task, { html: '', css: '', js: "// const button = document.querySelector('button')" }).done).toBe(false)
})
