import { useState } from 'react'
import PracticeGoals from '../../../components/terminal/PracticeGoals.jsx'
import TerminalWindow from '../../../components/terminal/TerminalWindow.jsx'
import { runCommandLine } from '../../../engines/git/commands'
import { PRACTICES } from '../practices/index.js'
import { useGitRepository } from '../useGitRepository.js'

/**
 * A practice terminal. The commands are in src/engines/git/commands.ts.
 * With `practice`, it opens one of PRACTICES and shows its goals above the terminal.
 */
export default function GitTerminal({ params = {} }) {
  const { label = 'dungeon-explorer', prompt = '$' } = params
  const practice = PRACTICES[params.practice]
  const { git, refresh, restart } = useGitRepository(params)
  const [restarts, setRestarts] = useState(0)

  const run = (line) => {
    const result = runCommandLine(git, line.trim())
    refresh()
    return result.clear ? { lines: [], isCleared: true } : { lines: result.lines, isCleared: false }
  }

  const { modified, untracked, deleted, unmerged } = git.status()
  const changed = modified.length + untracked.length + deleted.length + unmerged.length

  return (
    <div>
      {practice && (
        <PracticeGoals practiceId={params.practice} goals={practice.goals} state={git} onRestart={() => { restart(); setRestarts(restarts + 1) }} />
      )}
      <TerminalWindow
        key={restarts}
        title={label}
        prompt={prompt}
        welcome={[[{ text: 'Type "git help" for the commands you can use.', color: 'gray' }]]}
        help="git help: all commands"
        run={run}
        status={
          <>
            <span className="rounded-full bg-app-accent-soft px-2 py-0.5 text-app-ok">{git.isDetached ? `detached at ${git.head.slice(0, 7)}` : git.head}</span>
            {changed > 0 && <span className="text-app-warn">✦ {changed} changed</span>}
          </>
        }
      />
    </div>
  )
}
