import { useEffect, useRef, useState } from 'react'
import { TERMINAL_COLORS as COLOR } from '../../utils/themeTokens.js'

const MAX_RECALL = 100
const FONT = "'Fira Code', 'Cascadia Code', Consolas, monospace"

function Line({ parts }) {
  return (
    <div className="min-h-[1.25rem] whitespace-pre-wrap break-words leading-5">
      {parts.map((part, i) => <span key={i} style={{ color: COLOR[part.color ?? 'white'] }}>{part.text}</span>)}
    </div>
  )
}

/**
 * The window of a practice terminal: what was printed, the line to type in, and the keys people
 * expect (arrows, Tab, Ctrl+L, Ctrl+C). What a command does is the engine's business:
 *   run(line)       returns { lines, isCleared }, see src/engines/terminalText.ts
 *   complete(line)  returns { line, choices }; leave it out if there is nothing to complete
 * To start again with an empty window, give it a new `key`.
 */
export default function TerminalWindow({ title, status, prompt, welcome = [], help, run, complete }) {
  const [output, setOutput] = useState(welcome)
  const [input, setInput] = useState('')
  const [typed, setTyped] = useState([])          // earlier lines, newest first
  const [recalled, setRecalled] = useState(-1)    // which of them is in the input line
  const outputRef = useRef(null), inputRef = useRef(null)

  useEffect(() => {
    if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight
  }, [output])

  const typedLine = () => [{ text: `${prompt} `, color: 'green' }, { text: input }]
  const show = (...lines) => setOutput(before => [...before, ...lines])
  const replaceInput = (text) => { setInput(text); setRecalled(-1) }

  const enter = () => {
    const line = input.trim()
    if (line) setTyped(before => [line, ...before].slice(0, MAX_RECALL))
    const { lines, isCleared } = run(input)
    if (isCleared) setOutput(lines)
    else show(typedLine(), ...lines)
    replaceInput('')
  }

  const recall = (step) => {
    const next = Math.max(-1, Math.min(recalled + step, typed.length - 1))
    setRecalled(next)
    setInput(typed[next] ?? '')
  }

  const completeName = () => {
    const { line, choices } = complete(input)
    if (line !== input) replaceInput(line)
    else if (choices.length > 1) show(typedLine(), [{ text: choices.join('  '), color: 'gray' }])
  }

  const cancel = () => {
    show([...typedLine(), { text: '^C' }])
    replaceInput('')
  }

  const actionFor = ({ key, ctrlKey, shiftKey }) => {
    if (shiftKey) return null
    if (key === 'Enter') return enter
    if (key === 'ArrowUp') return () => recall(1)
    if (key === 'ArrowDown') return () => recall(-1)
    // With nothing typed, Tab goes to the next control, so that it does not trap the keyboard.
    if (key === 'Tab' && complete && input) return completeName
    if (key === 'l' && ctrlKey) return () => setOutput([])
    if (key === 'c' && ctrlKey && !window.getSelection()?.toString()) return cancel
    return null
  }
  const handleKeyDown = (event) => {
    const action = actionFor(event)
    if (!action) return
    event.preventDefault()
    event.stopPropagation()
    action()
  }

  return (
    <div
      className="flex h-full max-h-[640px] min-h-[400px] flex-col overflow-hidden rounded-lg border border-app-line bg-app-panel"
      style={{ fontFamily: FONT }}
      onClick={() => { if (!window.getSelection()?.toString()) inputRef.current?.focus() }}
    >
      <div className="flex flex-shrink-0 items-center justify-between gap-3 border-b border-app-line bg-app-sunk px-4 py-2">
        <div className="flex min-w-0 items-center gap-1.5">
          {['#ff5f56', '#ffbd2e', '#27c93f'].map(color => <div key={color} className="h-3 w-3 flex-shrink-0 rounded-full" style={{ background: color }} />)}
          <span className="ml-2 truncate text-xs text-app-muted">{title}</span>
        </div>
        <div className="flex flex-shrink-0 items-center gap-2 text-[10px]">{status}</div>
      </div>

      <div ref={outputRef} className="flex-1 overflow-auto p-4 text-xs" role="log" aria-label="Terminal output">
        {output.map((parts, i) => <Line key={i} parts={parts} />)}
        <div className="mt-1 flex items-center">
          <span className="whitespace-pre" style={{ color: COLOR.green }}>{prompt} </span>
          <input
            ref={inputRef}
            aria-label="Terminal command"
            value={input}
            onChange={event => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            className="min-w-0 flex-1 bg-transparent text-xs outline-none"
            style={{ color: COLOR.white, fontFamily: 'inherit' }}
            spellCheck={false}
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
          />
        </div>
      </div>

      <div className="flex flex-shrink-0 items-center gap-4 border-t border-app-line bg-app-sunk px-4 py-1 text-[10px] text-app-muted">
        <span>↑↓ earlier commands</span>
        {complete && <span>Tab complete</span>}
        <span>Ctrl+L clear</span>
        <span className="ml-auto">{help}</span>
      </div>
    </div>
  )
}
