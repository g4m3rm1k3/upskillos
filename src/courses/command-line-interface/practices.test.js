import { describe, expect, it } from 'vitest'
import { COMMANDS } from '../../engines/shell/commands'
import { Shell } from '../../engines/shell/shell'
import { PRACTICES } from './practices.js'

describe.each(Object.entries(PRACTICES))('command-line practice %s', (_id, { files, cwd, goals, solution }) => {
  it('is not solved at the start, and the solution reaches each goal in turn', () => {
    const shell = new Shell({ files, cwd })
    expect(solution).toHaveLength(goals.length)
    goals.forEach((goal, i) => {
      expect(Boolean(goal.done(shell)), `before: ${goal.text}`).toBe(false)
      for (const line of solution[i]) shell.run(line)
      expect(Boolean(goal.done(shell)), `after: ${goal.text}\n${shell.last.output}`).toBe(true)
    })
  })

  it('gives every goal a hint', () => {
    for (const goal of goals) expect(goal.hint.length).toBeGreaterThan(20)
  })
})

// Every command that a lesson asks for has to work in the terminal beside it.
describe('commands in the command-line lessons', () => {
  const lessons = import.meta.glob('./1-command-line/*.js', { eager: true, import: 'default' })

  it.each(Object.entries(lessons))('%s', (_path, lesson) => {
    const { mathBridge, props } = lesson.intuition.visualizations.find(({ id }) => id === 'ShellTerminal')
    const practice = PRACTICES[props.practice]
    expect(practice, 'its practice exists').toBeTruthy()

    const block = /```bash\n([^]*?)```/.exec(mathBridge)
    expect(block, 'a ```bash block with commands to try').toBeTruthy()
    const shell = new Shell(practice)
    for (const line of block[1].trim().split('\n')) {
      const [command, comment = ''] = line.split(/\s+# /)
      shell.run(command)
      const isExpectedToFail = comment.startsWith('fails')
      const output = shell.run('echo $?').lines[0]?.[0].text
      expect(output === '0', `${line}\n${shell.last.output}`).toBe(!isExpectedToFail)
    }
  })

  it('names only commands that exist in the lists of the engine', () => {
    for (const { solution } of Object.values(PRACTICES)) {
      for (const line of solution.flat()) if (!['n', 'y', 'hello', 'errors'].includes(line)) expect(COMMANDS.has(line.split(' ')[0]), line).toBe(true)
    }
  })
})
