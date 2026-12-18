import { describe, expect, it } from 'vitest'
import { runCommandLine } from '../../engines/git/commands'
import { PRACTICES } from './practices.js'
import { createRepository } from './useGitRepository.js'

const textOf = result => result.lines.flat().map(part => part.text).join('\n')

describe.each(Object.entries(PRACTICES))('Git practice %s', (_id, { files, setup, goals, solution }) => {
  it('is not solved at the start, and the solution reaches each goal in turn', () => {
    const git = createRepository(files, setup)
    expect(solution).toHaveLength(goals.length)
    goals.forEach((goal, i) => {
      expect(Boolean(goal.done(git)), `before: ${goal.text}`).toBe(false)
      for (const command of solution[i]) {
        const result = runCommandLine(git, command)
        expect(result.lines.flat().filter(part => part.color === 'red'), `${command}\n${textOf(result)}`).toEqual([])
      }
      expect(goal.done(git), `after: ${goal.text}`).toBe(true)
    })
  })

  it('gives every goal a hint', () => {
    for (const goal of goals) expect(goal.hint.length).toBeGreaterThan(20)
  })
})
