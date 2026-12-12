// The new OpenMAT studio: project files | editor over command window | figure over workspace.
// F5 (or Run) runs the main script in a fresh workspace; Ctrl+Enter runs the
// current %% section and the command window runs a line, both in the workspace
// that is already there.
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Control } from '@opencalc/openmat'
import FigureRenderer from '../../../components/notebooks/FigureRenderer.jsx'
import { useLocalStorage } from '../../../hooks/useLocalStorage.js'
import { useThemeColors } from '../../../hooks/useThemeColors'
import { DEFAULT_CODE, EXAMPLES } from '../data/examples.js'
import type { Project, StudioRun, WorkspaceRow } from './project'
import { createRunner, type RunRequest, type RunResponse } from './runner'
import { guessMain } from './files'
import EditorPane from './EditorPane'
import CommandWindow, { type ConsoleEntry } from './CommandWindow'
import FilesPanel from './FilesPanel'
import WorkspaceTable from './WorkspaceTable'
import ExamplesMenu, { type Example } from './ExamplesMenu'
import ControlsPanel from './ControlsPanel'

// three.js is large: load the 3-D viewer only when a script draws in 3-D
const Grapher3D = lazy(() => import('../OpenMatGrapher3D.jsx'))

const DEFAULT_PROJECT: Project = { main: 'main.m', files: { 'main.m': DEFAULT_CODE } }

const STOPPED_ID = 'OpenMAT:stopped'

/** A run that was stopped or ran out of time is not replayed before later commands: it would stall every one of them. */
const replayable = (run: StudioRun) => run.error?.id !== STOPPED_ID && run.error?.id !== 'OpenMAT:timeout'

interface Job {
  /** a slider rerun (at most one waits in the queue) */
  slider?: boolean
  /** called when the job's turn comes: builds the request from the state at that moment */
  start: () => { req: RunRequest; finish: (res: RunResponse) => void }
}

function nextName(files: Record<string, string>): string {
  for (let k = 1; ; k++) if (!(`untitled${k}.m` in files)) return `untitled${k}.m`
}

export default function Studio() {
  const C = useThemeColors()
  const [stored, setStored] = useLocalStorage('openmat-studio-project', DEFAULT_PROJECT) as [Project, (p: Project | ((p: Project) => Project)) => void]
  const project: Project = stored && stored.files && stored.main ? stored : DEFAULT_PROJECT
  const [active, setActive] = useState(project.main)
  const activePath = active in project.files ? active : project.main
  const [entries, setEntries] = useState<ConsoleEntry[]>([])
  const [workspace, setWorkspace] = useState<WorkspaceRow[]>([])
  const [figureJson, setFigureJson] = useState<string | null>(null)
  const [written, setWritten] = useState<Record<string, string>>({})
  const [lastError, setLastError] = useState<{ file: string; line: number; message: string } | null>(null)
  const [reveal, setReveal] = useState<{ line: number; nonce: number } | null>(null)
  const [plot3D, setPlot3D] = useState<Record<string, unknown> | null>(null)
  const [controls, setControls] = useState<Control[]>([])
  const [controlValues, setControlValues] = useState<Record<string, number>>({})
  const [playing, setPlaying] = useState<Record<string, boolean>>({})
  const [busy, setBusy] = useState(false)

  const runner = useMemo(createRunner, [])
  useEffect(() => () => runner.dispose(), [runner])

  // Runs wait in a queue and read these when they start, not when they were asked
  // for: a command typed during a long run still sees what that run made.
  const projectRef = useRef(project)
  projectRef.current = project
  const activeRef = useRef(activePath)
  activeRef.current = activePath
  /** code already run in this workspace, replayed silently before the next section or command */
  const historyRef = useRef<string[]>([])
  const valuesRef = useRef(controlValues)
  const queue = useRef<Job[]>([])
  const running = useRef(false)

  const pump = useCallback(function next() {
    if (running.current) return
    const job = queue.current.shift()
    if (!job) { setBusy(false); return }
    running.current = true
    setBusy(true)
    const { req, finish } = job.start()
    runner.run(req, res => { running.current = false; finish(res); next() })
  }, [runner])

  const enqueue = useCallback((job: Job) => { queue.current.push(job); pump() }, [pump])

  const stop = () => { queue.current = []; runner.stop() }

  /** `quiet`: a slider rerun, which updates figure and workspace but only writes to the console on an error */
  const show = useCallback((run: StudioRun, input?: string, quiet = false) => {
    const add: ConsoleEntry[] = []
    if (input && !(quiet && !run.error)) add.push({ kind: 'input', text: input })
    if (run.output && !quiet) add.push({ kind: 'output', text: run.output })
    if (run.error) add.push({ kind: 'error', text: run.error.message, file: run.error.file, line: run.error.line })
    if (add.length) setEntries(e => [...e, ...add])
    if (run.error?.id === STOPPED_ID) return // Stop leaves the workspace and figure as they were
    setWorkspace(run.workspace)
    if (run.figureJson) { setFigureJson(run.figureJson); setPlot3D(null) }
    if (run.plot3D) setPlot3D(run.plot3D)
    if (Object.keys(run.written).length) setWritten(w => ({ ...w, ...run.written }))
    setLastError(run.error?.file && run.error.line ? { file: run.error.file, line: run.error.line, message: run.error.message } : null)
  }, [])

  // the editor passes its own text for the open file, which may be newer than `project`
  const withText = (text?: string): Project => {
    const p = projectRef.current
    return text == null ? p : { ...p, files: { ...p.files, [activeRef.current]: text } }
  }

  const runAll = useCallback((text?: string, quiet = false) => {
    enqueue({
      slider: quiet,
      start: () => {
        const current = withText(text)
        return {
          req: { kind: 'project', project: current, controlValues: valuesRef.current },
          finish: ({ run }) => {
            const stopped = run.error?.id === STOPPED_ID
            if (!quiet && !stopped) { setFigureJson(null); setPlot3D(null); setWritten({}) }
            show(run, `run ${current.main}`, quiet)
            if (stopped) return
            setControls(run.controls)
            historyRef.current = replayable(run) ? [current.files[current.main] ?? ''] : []
          },
        }
      },
    })
  }, [enqueue, show])

  // slider moves faster than runs finish: one rerun waits at most, and it takes the newest values when it starts
  const changeControl = useCallback((name: string, value: number) => {
    valuesRef.current = { ...valuesRef.current, [name]: value }
    setControlValues(valuesRef.current)
    if (!queue.current.some(j => j.slider)) runAll(undefined, true)
  }, [runAll])

  const runAt = useCallback((line: number, text?: string) => {
    enqueue({
      start: () => {
        const path = activeRef.current
        return {
          req: { kind: 'section', project: withText(text), path, line, history: historyRef.current, controlValues: valuesRef.current },
          finish: ({ run, section, code }) => {
            show(run, section ? `%% run section${section.title ? `: ${section.title}` : ''} (lines ${section.start}–${section.end} of ${path})` : undefined)
            if (run.controls.length) setControls(run.controls)
            if (replayable(run) && code != null) historyRef.current = [...historyRef.current, code]
          },
        }
      },
    })
  }, [enqueue, show])

  const command = useCallback((text: string) => {
    if (/^\s*clc\s*;?\s*$/.test(text)) { setEntries([]); return }
    enqueue({
      start: () => ({
        req: { kind: 'code', code: text, project: projectRef.current, options: { history: historyRef.current, fileName: 'Command Window', controlValues: valuesRef.current } },
        finish: ({ run }) => {
          show(run, text)
          if (replayable(run)) historyRef.current = [...historyRef.current, text]
        },
      }),
    })
  }, [enqueue, show])

  const clearWorkspace = () => { historyRef.current = []; setWorkspace([]); setEntries(e => [...e, { kind: 'output', text: 'Workspace cleared.' }]) }

  const jump = (file: string, line: number) => {
    if (file in project.files) setActive(file)
    setReveal({ line, nonce: Date.now() })
  }

  // an example becomes its own file (MATLAB names: no dashes) and the main script; an edited copy is kept
  const openExample = (example: Example) => {
    const name = `${example.id.replace(/[^A-Za-z0-9_]/g, '_')}.m`
    setFiles(f => (name in f ? f : { ...f, [name]: example.code }), name)
    setActive(name)
  }

  const setFiles = (update: (files: Record<string, string>) => Record<string, string>, main?: string) =>
    setStored(p => {
      const base = p && p.files ? p : DEFAULT_PROJECT
      return { files: update(base.files), main: main ?? base.main }
    })

  return (
    <div className="flex h-full min-h-0 flex-col bg-white text-slate-800 dark:bg-slate-950 dark:text-slate-200">
      <div className="flex shrink-0 items-center gap-2 border-b border-slate-200 px-3 py-1.5 dark:border-slate-800">
        <button type="button" onClick={() => runAll()} className="rounded bg-teal-700 px-3 py-1 text-xs font-semibold text-white hover:bg-teal-800" title="Run the main script (F5)">
          ▶ Run
        </button>
        {busy && (
          <button type="button" onClick={stop} className="rounded bg-rose-700 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-800" title="Stop the code that is running">
            ■ Stop
          </button>
        )}
        {busy && <span className="text-[11px] text-slate-500 dark:text-slate-400" role="status">Running…</span>}
        <ExamplesMenu examples={EXAMPLES as Example[]} onPick={openExample} />
        <span className="text-[11px] text-slate-500 dark:text-slate-400">F5 runs {project.main} · Ctrl+Enter runs the %% section at the cursor</span>
        <button type="button" onClick={clearWorkspace} className="ml-auto text-[11px] text-slate-500 hover:underline dark:text-slate-400">Clear workspace</button>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[13rem_minmax(0,1fr)_minmax(18rem,26rem)]">
        <aside className="min-h-0 border-b border-slate-200 dark:border-slate-800 lg:border-b-0 lg:border-r">
          <FilesPanel
            paths={Object.keys(project.files)}
            active={activePath}
            main={project.main}
            written={written}
            onOpen={setActive}
            onNew={() => { const name = nextName(project.files); setFiles(f => ({ ...f, [name]: '' })); setActive(name) }}
            onDelete={p => setFiles(f => { const { [p]: _, ...rest } = f; return rest })}
            onSetMain={p => setFiles(f => f, p)}
            onImport={(files, replace) => {
              const merged = replace ? files : { ...project.files, ...files }
              const main = (replace ? guessMain(files) : null) ?? (merged[project.main] != null ? project.main : guessMain(merged)) ?? Object.keys(merged)[0] ?? 'main.m'
              setStored({ files: Object.keys(merged).length ? merged : { 'main.m': '' }, main })
              setActive(main)
              historyRef.current = []; setWorkspace([]); setFigureJson(null); setWritten({})
            }}
          />
        </aside>
        <section className="grid min-h-[28rem] grid-rows-[minmax(0,3fr)_minmax(8rem,2fr)]">
          <div className="min-h-0 border-b border-slate-200 dark:border-slate-800">
            <EditorPane
              path={activePath}
              value={project.files[activePath] ?? ''}
              onChange={text => setFiles(f => ({ ...f, [activePath]: text }))}
              onRun={runAll}
              onRunSection={runAt}
              error={lastError && lastError.file === activePath ? { line: lastError.line, message: lastError.message } : null}
              reveal={reveal}
              dark={!!C.isDark}
            />
          </div>
          <CommandWindow entries={entries} onCommand={command} onJump={jump} onClear={() => setEntries([])} />
        </section>
        <aside className="grid min-h-0 min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(14rem,1fr)_minmax(10rem,1fr)] border-t border-slate-200 dark:border-slate-800 lg:border-l lg:border-t-0">
          <div className="flex min-h-0 flex-col border-b border-slate-200 dark:border-slate-800">
          <ControlsPanel
            controls={controls}
            values={controlValues}
            playing={playing}
            onChange={changeControl}
            onPlay={(name, on) => setPlaying(p => ({ ...p, [name]: on }))}
          />
          <div className="min-h-0 flex-1 overflow-auto p-2" aria-label="Figure">
            {plot3D
              ? <Suspense fallback={<p className="p-2 text-xs text-slate-500">Loading the 3-D viewer…</p>}>
                  <div className="h-full min-h-[18rem] min-w-0 overflow-hidden"><Grapher3D embedded isOpen launchConfig={plot3D} onClose={undefined} onSwitchTo2D={undefined} onSwitchToJSX={undefined} /></div>
                </Suspense>
              : figureJson
              ? <FigureRenderer figureJson={figureJson} C={C} />
              : <p className="p-2 text-xs text-slate-500 dark:text-slate-400">Figures from plot, bar, histogram… appear here.</p>}
          </div>
          </div>
          <div className="min-h-0 overflow-auto">
            <WorkspaceTable entries={workspace} />
          </div>
        </aside>
      </div>
    </div>
  )
}
