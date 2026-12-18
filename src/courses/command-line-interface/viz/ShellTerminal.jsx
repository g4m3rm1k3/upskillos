import { useEffect, useState } from 'react'
import PracticeGoals from '../../../components/terminal/PracticeGoals.jsx'
import TerminalWindow from '../../../components/terminal/TerminalWindow.jsx'
import { fullPath, HOME } from '../../../engines/shell/files'
import { Shell } from '../../../engines/shell/shell'
import { PRACTICES } from '../practices.js'

const NO_FILES = {}
const WELCOME = 'Type help to see the commands, or man <name> to read about one.'

/**
 * A practice terminal. The shell and its commands are in src/engines/shell/. Its params:
 *   practice        opens one of PRACTICES, with its goals above the terminal
 *   initialFiles    path -> text, or null for a folder; a relative path starts at /home/user
 *   initialCwd      the folder to start in
 *   welcomeMessage  the first lines shown
 *   liveFiles       files that an editor beside the terminal writes while it is open
 */
export default function ShellTerminal({ params = {} }) {
  // Another lesson's files mean another computer: start afresh.
  return <Terminal key={params.practice ?? JSON.stringify(params.initialFiles)} {...params} />
}

function Terminal({ practice: practiceId, initialFiles = NO_FILES, initialCwd = HOME, welcomeMessage = WELCOME, liveFiles = NO_FILES }) {
  const practice = PRACTICES[practiceId]
  const create = () => new Shell({ files: practice?.files ?? initialFiles, cwd: practice?.cwd ?? initialCwd })
  const [shell, setShell] = useState(create)
  const [restarts, setRestarts] = useState(0)
  const [, setRunCount] = useState(0)

  useEffect(() => {
    for (const [path, text] of Object.entries(liveFiles)) shell.files.write(fullPath(HOME, path), text)
  }, [shell, liveFiles])

  const run = (line) => {
    const result = shell.run(line)
    setRunCount(count => count + 1)   // the shell changed in place: draw the prompt and the goals again
    return result
  }
  const restart = () => { setShell(create()); setRestarts(restarts + 1) }

  return (
    <div>
      {practice && <PracticeGoals practiceId={practiceId} goals={practice.goals} state={shell} onRestart={restart} />}
      <TerminalWindow
        key={restarts}
        title="practice terminal"
        prompt={shell.prompt}
        welcome={welcomeMessage.split('\n').map(text => [{ text, color: 'gray' }])}
        help="help: all commands"
        run={run}
        complete={line => shell.complete(line)}
      />
    </div>
  )
}
