// The history as a graph, as in a program such as GitKraken, with buttons to push, pull and fetch.
import { useState } from 'react'
import { runCommandLine } from '../../../engines/git/commands'
import { chartColor } from '../../../utils/themeTokens.js'
import { layoutGraph } from '../graphLayout.js'
import { useGitRepository } from '../useGitRepository.js'
import { useTimedMessage } from '../useTimedMessage.js'
import BranchList from './graph/BranchList.jsx'
import CommitDetails from './graph/CommitDetails.jsx'
import HistoryGraph from './graph/HistoryGraph.jsx'

const LANE_COLORS = ['blue', 'green', 'orange', 'purple', 'red', 'teal'].map(chartColor)
const laneColor = lane => LANE_COLORS[lane % LANE_COLORS.length]
const ACTIONS = [{ icon: '↑', name: 'Push' }, { icon: '↓', name: 'Pull' }, { icon: '⟳', name: 'Fetch' }]

/** params: label, and initialFiles, instanceId or practice (see useGitRepository.js). */
export default function GitKrakenView({ params = {} }) {
  const { git, attempt } = useGitRepository(params)
  const [selected, setSelected] = useState(null)
  const [message, showMessage] = useTimedMessage()

  const tips = [
    ...Object.entries(git.branches),
    ...Object.entries(git.remoteBranches),
    ...[...git.tags].map(([name, tag]) => [`tag: ${name}`, tag.target]),
  ]
  // Every commit that a name or HEAD leads to, newest first.
  const commits = git.reachable([git.tip, ...tips.map(([, hash]) => hash)])
  const layout = layoutGraph(git, commits, tips)

  /** Does what the terminal would do, and shows what it would print. */
  const run = (command) => {
    let answer = ''
    attempt(() => {
      const { lines } = runCommandLine(git, command)
      answer = lines.map(line => line.map(part => part.text).join('')).join('\n')
    })
    showMessage(answer || `${command}: nothing new`)
  }

  return (
    <div className="relative flex h-full max-h-[640px] min-h-[460px] flex-col overflow-hidden rounded-lg border border-app-line bg-app-panel">
      <div className="flex flex-shrink-0 items-center gap-2 border-b border-app-line bg-app-sunk px-4 py-2">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-app-accent">
          <path d="M12 2L3 7l9 5 9-5-9-5z" fill="currentColor" />
          <path d="M3 17l9 5 9-5M3 12l9 5 9-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span className="text-sm font-semibold text-app-text">{params.label ?? 'dungeon-explorer'}</span>
        <span className="mr-auto text-xs text-app-muted">local</span>
        {ACTIONS.map(({ icon, name }) => (
          <button key={name} onClick={() => run(`git ${name.toLowerCase()}`)}
            className="flex items-center gap-1 rounded border border-app-line bg-app-panel px-3 py-1 text-xs text-app-text hover:bg-app-accent-soft">
            <span>{icon}</span><span>{name}</span>
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1">
        <BranchList git={git} colorOf={name => laneColor(layout.laneOf.get(git.branches[name]) ?? 0)} onSwitch={name => showMessage(attempt(() => git.checkout(name)))} />
        <div className="min-w-0 flex-1 overflow-auto">
          {commits.length
            ? <HistoryGraph git={git} commits={commits} layout={layout} colorOf={laneColor} selected={selected} onSelect={setSelected} />
            : <p className="flex h-full items-center justify-center text-sm text-app-muted">No commits yet. Use the terminal to make your first commit.</p>}
        </div>
        <CommitDetails git={git} hash={selected} />
      </div>

      {message && (
        <div role="status" className="absolute bottom-4 left-1/2 z-50 -translate-x-1/2 whitespace-pre-wrap rounded-lg border border-app-line bg-app-panel px-4 py-2 font-mono text-xs text-app-text shadow-lg">{message}</div>
      )}
    </div>
  )
}
