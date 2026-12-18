import { useEffect, useRef, useState } from 'react'
import { runCommandLine } from '../../../engines/git/commands'
import GitGoals from '../GitGoals.jsx'
import { PRACTICES } from '../practices.js'
import { useGitRepository } from '../useGitRepository.js'

// A terminal keeps its own dark colours in every theme, like a real one.
const COLOR = {
  white: '#d4d4d4',
  gray: '#858585',
  green: '#73c991',
  red: '#f47067',
  yellow: '#e2c08d',
  cyan: '#4ec9b0',
  blue: '#4fc3f7',
}
const BAR = { background: '#161b22', borderColor: '#30363d' }

function Line({ parts }) {
  return (
    <div className="leading-5 whitespace-pre-wrap break-words min-h-[1.25rem]">
      {parts.map((part, i) => <span key={i} style={{ color: COLOR[part.color ?? 'white'] }}>{part.text}</span>)}
    </div>
  )
}

/**
 * A practice terminal. The commands are in src/engines/git/commands.ts.
 * With `practice`, it opens one of PRACTICES and shows its goals above the terminal.
 */
export default function GitTerminal({ params = {} }) {
  const { label = 'dungeon-explorer', prompt = '$' } = params
  const practice = PRACTICES[params.practice]
  const { git, refresh, restart } = useGitRepository(params)

  const welcome = [
    [{ text: label, color: 'cyan' }, { text: ' — practice terminal', color: 'gray' }],
    [{ text: 'Type "git help" for the commands you can use.', color: 'gray' }],
    [],
  ]
  const [output, setOutput] = useState(welcome)
  const [input, setInput] = useState('')
  const [typed, setTyped] = useState([])          // earlier commands, newest first
  const [recalled, setRecalled] = useState(-1)    // which of them is in the input line

  const outputRef = useRef(null)
  const inputRef = useRef(null)
  useEffect(() => {
    if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight
  }, [output])

  const run = () => {
    const command = input.trim()
    setInput('')
    setRecalled(-1)
    if (command) setTyped(earlier => [command, ...earlier].slice(0, 50))
    const result = runCommandLine(git, command)
    if (result.clear) setOutput([])
    else setOutput(lines => [...lines, [{ text: `${prompt} `, color: 'green' }, { text: command }], ...result.lines])
    refresh()
  }

  const recall = (step) => {
    const next = Math.max(-1, Math.min(recalled + step, typed.length - 1))
    setRecalled(next)
    setInput(typed[next] ?? '')
  }

  const handleKeyDown = (event) => {
    const action = event.key === 'Enter' ? run
      : event.key === 'ArrowUp' ? () => recall(1)
      : event.key === 'ArrowDown' ? () => recall(-1)
      : event.key === 'l' && event.ctrlKey ? () => setOutput([])
      : null
    if (!action) return
    event.preventDefault()
    event.stopPropagation()
    action()
  }

  const status = git.status()
  const changed = status.modified.length + status.untracked.length + status.deleted.length + status.unmerged.length

  const terminal = (
    <div
      className="flex flex-col h-full min-h-[400px] max-h-[640px] rounded-lg overflow-hidden border"
      style={{ background: '#0d1117', borderColor: BAR.borderColor, fontFamily: "'Fira Code', 'Cascadia Code', Consolas, monospace" }}
      onClick={() => { if (!window.getSelection()?.toString()) inputRef.current?.focus() }}
    >
      <div className="flex items-center justify-between px-4 py-2 border-b flex-shrink-0" style={BAR}>
        <div className="flex items-center gap-1.5">
          {['#ff5f56', '#ffbd2e', '#27c93f'].map(color => <div key={color} className="w-3 h-3 rounded-full" style={{ background: color }} />)}
          <span className="text-xs ml-2" style={{ color: COLOR.gray }}>{label}</span>
        </div>
        <div className="flex items-center gap-2 text-[10px]">
          <span className="px-2 py-0.5 rounded-full" style={{ background: '#1f2937', color: COLOR.green }}>
            {git.isDetached ? `detached at ${git.head.slice(0, 7)}` : git.head}
          </span>
          {changed > 0 && <span style={{ color: COLOR.yellow }}>✦ {changed} changed</span>}
        </div>
      </div>

      <div ref={outputRef} className="flex-1 overflow-auto p-4 text-xs" role="log" aria-label="Terminal output">
        {output.map((parts, i) => <Line key={i} parts={parts} />)}
        <div className="flex items-center mt-1">
          <span style={{ color: COLOR.green, whiteSpace: 'pre' }}>{prompt} </span>
          <input
            ref={inputRef}
            aria-label="Terminal command"
            value={input}
            onChange={event => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent outline-none text-xs caret-white"
            style={{ color: COLOR.white, fontFamily: 'inherit' }}
            spellCheck={false}
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
          />
        </div>
      </div>

      <div className="flex items-center gap-4 px-4 py-1 border-t flex-shrink-0 text-[10px]" style={{ ...BAR, color: COLOR.gray }}>
        <span>↑↓ earlier commands</span>
        <span>Ctrl+L clear</span>
        <span className="ml-auto">git help: all commands</span>
      </div>
    </div>
  )

  if (!practice) return terminal
  return (
    <div>
      <GitGoals goals={practice.goals} git={git} onRestart={() => { restart(); setOutput(welcome) }} />
      {terminal}
    </div>
  )
}
