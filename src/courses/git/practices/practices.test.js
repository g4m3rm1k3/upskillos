import { describe, expect, it } from 'vitest'
import { runCommandLine } from '../../../engines/git/commands'
import { createRepository } from '../useGitRepository.js'
import { PRACTICES } from './index.js'

const lessons = Object.values(import.meta.glob('../1-git/*.js', { eager: true })).map(module => module.default)
const views = lesson => [...(lesson.intuition?.visualizations ?? []), ...(lesson.rigor?.visualizations ?? [])].filter(view => view.id.startsWith('Git'))
const textOf = result => result.lines.flat().map(part => part.text).join('\n')

describe.each(Object.entries(PRACTICES))('Git practice %s', (_id, { files, setup, goals, solution }) => {
  it('has a setup in which every command works', () => {
    const git = createRepository(files)
    for (const command of setup) {
      const result = runCommandLine(git, command)
      const errors = result.lines.flat().filter(part => /^(error|fatal|usage|command not found|CONFLICT)|: No such file/.test(part.text))
      expect(errors, command).toEqual([])
    }
  })

  it('is not solved at the start, and the solution reaches each goal in turn', () => {
    const git = createRepository(files, setup)
    expect(solution).toHaveLength(goals.length)
    goals.forEach((goal, i) => {
      expect(Boolean(goal.done(git)), `before: ${goal.text}`).toBe(false)
      for (const step of solution[i]) {
        const { command, fails, conflicts } = typeof step === 'object' ? step : { command: typeof step === 'function' ? step(git) : step }
        const text = textOf(runCommandLine(git, command))
        expect(/^(error|fatal|usage|command not found|There is no commit| ! \[rejected)|: No such file/m.test(text), `${command}\n${text}`).toBe(Boolean(fails))
        if (conflicts) expect(text).toContain('CONFLICT')
      }
      expect(goal.done(git), `after: ${goal.text}`).toBe(true)
    })
  })

  it('gives every goal a hint', () => {
    for (const goal of goals) expect(goal.hint.length).toBeGreaterThan(20)
  })
})

describe.each(lessons.map(lesson => [lesson.slug, lesson]))('Git lesson %s', (_slug, lesson) => {
  it('opens one practice in all its views, and lists its goals in a terminal', () => {
    const practices = new Set(views(lesson).map(view => view.props.practice))
    expect([...practices]).toHaveLength(1)
    expect(Object.keys(PRACTICES)).toContain([...practices][0])
    expect(views(lesson).some(view => view.id === 'GitTerminal')).toBe(true)
  })
})
