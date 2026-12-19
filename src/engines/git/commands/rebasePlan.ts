// The list `git rebase -i` opens.
// Real Git opens the list in a text editor. The terminal has none, so short commands edit it.
import type { Line } from '../../terminalText'
import { firstLine, shortHash, type GitRepository, type RebaseStep } from '../repository'
import { fail, line, lines } from './shared'
import { showRebase } from './show'

const ACTIONS: Record<string, RebaseStep['action']> = { pick: 'pick', p: 'pick', reword: 'reword', r: 'reword', squash: 'squash', s: 'squash', fixup: 'fixup', f: 'fixup', drop: 'drop', d: 'drop' }

export function showPlan(git: GitRepository): Line[] {
  return [
    ...git.plan!.steps.map((step, i): Line => [{ text: `${i + 1}  `, color: 'gray' }, { text: step.action.padEnd(7), color: step.action === 'pick' ? 'green' : 'yellow' }, { text: `${shortHash(step.hash)} ${firstLine(step.newMessage ?? step.message)}` }]),
    [],
    ...lines([
      'Oldest first. Real Git opens this list in your editor; here you change it with:',
      '  squash 2              join commit 2 with the one above (fixup 2: and drop its message)',
      '  reword 1 "message"    give commit 1 (or the one you squash into it) a new message',
      '  drop 3                leave commit 3 out',
      '  move 3 1              move commit 3 to place 1',
      '  done                  save and run the list      cancel   change nothing',
    ].join('\n'), 'gray'),
  ]
}

export function editPlan(git: GitRepository, [action, ...args]: string[]): Line[] {
  const { steps, onto } = git.plan!
  if (action === 'cancel' || action === ':q!') { git.plan = null; return [line('Nothing was changed.')] }
  if (action === 'done' || action === ':wq') {
    git.plan = null
    // A message given to a commit that others are squashed into belongs to the joined commit.
    const toRun = steps.filter(step => step.action !== 'drop').map((step, i, kept) => {
      let first = i
      while (first > 0 && (kept[first].action === 'squash' || kept[first].action === 'fixup')) first--
      return { ...step, newMessage: step.newMessage ?? kept[first].newMessage }
    })
    return showRebase(git, git.rebase(onto, toRun))
  }
  const at = (text: string | undefined) => (steps[Number(text) - 1] ? Number(text) - 1 : fail(`There is no commit ${text ?? ''} in the list. Use a number from 1 to ${steps.length}.`))
  if (action === 'move') { const from = at(args[0]), to = at(args[1]); steps.splice(to, 0, ...steps.splice(from, 1)); return showPlan(git) }
  if (!ACTIONS[action]) fail("You are editing the rebase list. Use squash, fixup, reword, drop, pick or move with a number, then 'done' or 'cancel'.")
  const step = steps[at(args[0])]
  step.action = ACTIONS[action]
  if (step.action === 'reword') step.newMessage = args[1] ?? fail('Use: reword 1 "the new message"')
  return showPlan(git)
}
