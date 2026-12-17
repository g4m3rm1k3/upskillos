// The bar shown while a project folder is open: what Run runs, and the project's files. The
// editor follows the trace from file to file; choosing a file here shows it until the next step.
import { useMemo } from 'react'
import { FolderOpen, X } from 'lucide-react'
import { useCodeLensTheme } from './ThemeContext'
import { TRY_FILE, type CodeLensProject } from './projectSession'
import type { TraceEvent } from './types'

interface ProjectBarProps {
  project: CodeLensProject
  viewed: string
  events: TraceEvent[]
  running: boolean
  /** What the run is doing, such as waiting for the program's window to be closed. */
  progress: string | null
  onView: (file: string) => void
  onChange: (change: Partial<CodeLensProject>) => void
  onClose: () => void
}

export default function ProjectBar({ project, viewed, events, running, progress, onView, onChange, onClose }: ProjectBarProps) {
  const { theme: { ui } } = useCodeLensTheme()
  const names = [TRY_FILE, ...Object.keys(project.files).sort((a, b) => a.split('/').length - b.split('/').length || a.localeCompare(b))]
  const visited = useMemo(() => new Set(events.map(event => event.sourceLocation?.file)), [events])
  const folder = project.root.split(/[\\/]/).filter(Boolean).at(-1)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', padding: '6px 14px', borderBottom: `1px solid ${ui.border}`, background: ui.headerBg, fontSize: 12, color: ui.textSoft, flexShrink: 0 }}>
      <span title={project.root} style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, color: ui.text }}>
        <FolderOpen size={13} color={ui.accent} /> {folder}
      </span>
      <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        Run
        <select value={project.entry} disabled={running} onChange={e => { onChange({ entry: e.target.value }); onView(e.target.value) }}
          style={{ background: ui.panelBg, color: ui.text, border: `1px solid ${ui.borderStrong}`, borderRadius: 5, padding: '3px 6px', fontSize: 12 }}>
          {names.map(name => <option key={name} value={name}>{name}</option>)}
        </select>
      </label>
      <label title="Python runs each file once, top to bottom, when it's first imported. Tick this to step through that too." style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <input type="checkbox" checked={project.showImports} disabled={running} onChange={e => onChange({ showImports: e.target.checked })} />
        Step through imports
      </label>
      <div role="group" aria-label="Project files" style={{ display: 'flex', gap: 3, flexWrap: 'wrap', flex: 1, minWidth: 220, maxHeight: 84, overflow: 'auto' }}>
        {names.map(name => (
          <button key={name} onClick={() => onView(name)} aria-pressed={name === viewed}
            title={visited.has(name) ? 'The program ran code in this file' : 'Show this file'}
            style={{
              padding: '2px 8px', borderRadius: 5, cursor: 'pointer', fontSize: 11, fontFamily: 'JetBrains Mono, monospace',
              border: `1px solid ${name === viewed ? ui.accentSolid : 'transparent'}`,
              background: name === viewed ? ui.accentBgSolid : 'transparent',
              color: name === viewed ? ui.accentBright : visited.has(name) ? ui.text : ui.textFaint,
              fontWeight: visited.has(name) ? 700 : 400,
            }}>{name}</button>
        ))}
      </div>
      <button onClick={onClose} aria-label="Close the project" title="Close the project" style={{ background: 'none', border: 'none', color: ui.textMuted, cursor: 'pointer' }}><X size={14} /></button>
      <div role="status" style={{ flexBasis: '100%', color: running ? ui.amberSoft : ui.textFaint }}>
        {running ? progress ?? 'Starting…' : 'Runs on a copy, so your files and database never change. Edit files in your own editor: each run reads them again.'}
      </div>
    </div>
  )
}
