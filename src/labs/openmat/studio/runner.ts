// Where code runs. In the browser: a Web Worker, so a slow script never freezes
// the page and Stop can end it at once (the worker is thrown away and a new one
// made). In tests, or where there is no Worker: in place, and `done` is called
// before `run` returns.
import { runCode, runProject, runSection, type Project, type RunCodeOptions, type Section, type StudioRun } from './project'

export type RunRequest =
  | { kind: 'project'; project: Project; controlValues: Record<string, number> }
  | { kind: 'section'; project: Project; path: string; line: number; history: string[]; controlValues: Record<string, number> }
  | { kind: 'code'; code: string; project: Project; options: RunCodeOptions }

export interface RunResponse {
  run: StudioRun
  /** for a section run: the section and its text */
  section?: Section
  code?: string
}

/** Run a request here and now. The worker calls this too. */
export function perform(req: RunRequest): RunResponse {
  if (req.kind === 'project') return { run: runProject(req.project, req.controlValues) }
  if (req.kind === 'section') return runSection(req.project, req.path, req.line, req.history, req.controlValues)
  return { run: runCode(req.code, req.project, req.options) }
}

export const STOPPED: RunResponse = {
  run: { output: '', error: { message: 'Stopped.', line: null, file: null, id: 'OpenMAT:stopped' }, workspace: [], figureJson: null, plot3D: null, controls: [], written: {} },
}

export interface Runner {
  /** start a run; `done` gets its result (STOPPED if Stop ended it) */
  run(req: RunRequest, done: (res: RunResponse) => void): void
  /** end the run in progress; false if nothing was running */
  stop(): boolean
  dispose(): void
}

function inPlaceRunner(): Runner {
  return { run: (req, done) => done(perform(req)), stop: () => false, dispose() {} }
}

function workerRunner(): Runner {
  let worker: Worker | null = null
  let nextId = 1
  const pending = new Map<number, (res: RunResponse) => void>()
  const start = () => {
    const w = new Worker(new URL('./run.worker.ts', import.meta.url), { type: 'module' })
    w.onmessage = (e: MessageEvent<{ id: number; res: RunResponse }>) => {
      const done = pending.get(e.data.id)
      pending.delete(e.data.id)
      done?.(e.data.res)
    }
    w.onerror = e => {
      // a crash inside the worker: report it on every waiting run and start fresh next time
      const res: RunResponse = { run: { ...STOPPED.run, error: { message: `The runner failed: ${e.message || 'unknown error'}`, line: null, file: null } } }
      for (const done of pending.values()) done(res)
      pending.clear()
      w.terminate()
      if (worker === w) worker = null
    }
    return w
  }
  return {
    run(req, done) {
      worker ??= start()
      const id = nextId++
      pending.set(id, done)
      worker.postMessage({ id, req })
    },
    stop() {
      if (!worker || pending.size === 0) return false
      worker.terminate()
      worker = null
      const waiting = [...pending.values()]
      pending.clear()
      for (const done of waiting) done(STOPPED)
      return true
    },
    dispose() {
      worker?.terminate()
      worker = null
      pending.clear()
    },
  }
}

export function createRunner(): Runner {
  const testing = (import.meta as any).env?.MODE === 'test'
  return !testing && typeof Worker === 'function' ? workerRunner() : inPlaceRunner()
}
