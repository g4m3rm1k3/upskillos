// Command window: everything printed, errors in red, and a `>>` prompt that
// runs in the same workspace as the script. Up/Down recall earlier commands.
import { useEffect, useRef, useState } from 'react'

export interface ConsoleEntry {
  kind: 'input' | 'output' | 'error'
  text: string
  /** for errors: jump to this place in the editor */
  file?: string | null
  line?: number | null
}

interface Props {
  entries: ConsoleEntry[]
  onCommand: (text: string) => void
  onJump: (file: string, line: number) => void
  onClear: () => void
}

export default function CommandWindow({ entries, onCommand, onJump, onClear }: Props) {
  const [draft, setDraft] = useState('')
  const [recall, setRecall] = useState<number | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const commands = entries.filter(e => e.kind === 'input').map(e => e.text)

  useEffect(() => { endRef.current?.scrollIntoView?.({ block: 'end' }) }, [entries.length])

  const submit = () => {
    const text = draft.trim()
    if (!text) return
    onCommand(text)
    setDraft('')
    setRecall(null)
  }
  const step = (dir: -1 | 1) => {
    if (commands.length === 0) return
    const next = recall == null ? (dir < 0 ? commands.length - 1 : null) : recall + dir
    if (next == null || next >= commands.length) { setRecall(null); setDraft(''); return }
    const k = Math.max(0, next)
    setRecall(k)
    setDraft(commands[k])
  }

  return (
    <div className="flex h-full min-h-0 flex-col font-mono text-xs">
      <div className="flex items-center justify-between border-b border-slate-200 px-2 py-1 dark:border-slate-800">
        <span className="font-sans text-[11px] font-semibold text-slate-500 dark:text-slate-400">Command Window</span>
        <button type="button" onClick={onClear} className="font-sans text-[11px] text-slate-500 hover:underline dark:text-slate-400">Clear</button>
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-2 py-1" role="log" aria-label="Command window output">
        {entries.map((e, k) => (
          <pre key={k} className={`whitespace-pre-wrap break-words ${e.kind === 'error' ? 'text-red-600 dark:text-red-400' : e.kind === 'input' ? 'text-slate-500 dark:text-slate-400' : 'text-slate-800 dark:text-slate-200'}`}>
            {e.kind === 'input' ? `>> ${e.text}` : e.text}
            {e.kind === 'error' && e.file && e.line ? (
              <>
                {'\n'}
                <button type="button" onClick={() => onJump(e.file!, e.line!)} className="font-sans text-[11px] underline">
                  Go to line {e.line} of {e.file}
                </button>
              </>
            ) : null}
          </pre>
        ))}
        <div ref={endRef} />
      </div>
      <label className="flex items-center gap-1 border-t border-slate-200 px-2 py-1 dark:border-slate-800">
        <span className="text-slate-500">&gt;&gt;</span>
        <input
          aria-label="Command"
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') { e.preventDefault(); submit() }
            else if (e.key === 'ArrowUp') { e.preventDefault(); step(-1) }
            else if (e.key === 'ArrowDown') { e.preventDefault(); step(1) }
          }}
          className="min-w-0 flex-1 bg-transparent text-slate-800 outline-none dark:text-slate-100"
          spellCheck={false}
        />
      </label>
    </div>
  )
}
