// The studio's model of a MATLAB project and how it is run.
// A project is a set of text files (scripts, function files, CSV, .mat) and
// the one script that F5 runs. Running never throws: an error comes back as
// data, with what the script printed before it and the line it stopped on.
import { executeScript, OpenMatError } from '@opencalc/openmat'
import type { Control, WorkspaceEntry } from '@opencalc/openmat'

export interface Project {
  /** path -> text, e.g. 'main.m', 'lib/beam_deflection.m', 'data/loads.csv' */
  files: Record<string, string>
  /** path of the script F5 runs */
  main: string
}

export interface RunError {
  message: string
  /** 1-based line the error happened on, in `file` */
  line: number | null
  /** file the error happened in (the main script or a function file) */
  file: string | null
  /** MATLAB error identifier, e.g. 'OpenMAT:timeout'; 'OpenMAT:stopped' when the learner pressed Stop */
  id?: string
}

/** A workspace row. `value` is there when the code ran in place; a run in the worker
 *  leaves it out, because engine values cannot always be copied between threads. */
export type WorkspaceRow = Omit<WorkspaceEntry, 'value'> & { value?: WorkspaceEntry['value'] }

export interface StudioRun {
  /** what the code printed (before the error, if there was one) */
  output: string
  error: RunError | null
  workspace: WorkspaceRow[]
  figureJson: string | null
  /** surf/mesh/plot3/scatter3 request for the 3-D viewer, or null */
  plot3D: Record<string, unknown> | null
  /** slider(...), animate(...), openmat_dropdown(...) the code declared */
  controls: Control[]
  /** files the code wrote (writematrix, save, fprintf to a file) */
  written: Record<string, string>
}

export interface RunCodeOptions {
  /** code already run in this workspace, replayed silently first */
  history?: string[]
  /** name shown in error messages for `code` */
  fileName?: string
  /** current values of the script's sliders and dropdowns, by name */
  controlValues?: Record<string, number>
  /** stop the code after this long (the engine's default is 8 s) */
  timeLimitMs?: number
}

/** Run some code with the project's other files available (function files, data). */
export function runCode(code: string, project: Project, options: RunCodeOptions = {}): StudioRun {
  const fileName = options.fileName ?? project.main
  const files: Record<string, string> = {}
  for (const [path, text] of Object.entries(project.files)) if (path !== fileName) files[path] = text
  try {
    const r = executeScript(code, { files, fileName, preludes: options.history ?? [], controlValues: options.controlValues ?? {}, timeLimitMs: options.timeLimitMs })
    // the engine fills an empty run with a placeholder; the command window shows nothing instead
    const output = r.output === 'No output.' || (r.output === 'Plot rendered.' && r.figureJson) ? '' : r.output
    return { output, error: null, workspace: r.workspace, figureJson: r.figureJson, plot3D: r.plot3DRequest ?? null, controls: r.controls ?? [], written: r.files }
  } catch (e) {
    if (e instanceof OpenMatError) {
      const p = e.partial
      return {
        output: p?.output === 'No output.' || p?.output === 'Plot rendered.' ? '' : (p?.output ?? e.output ?? ''),
        error: { message: e.message, line: e.line, file: e.file, id: e.identifier },
        workspace: p?.workspace ?? [],
        figureJson: p?.figureJson ?? null,
        plot3D: p?.plot3DRequest ?? null,
        controls: p?.controls ?? [],
        written: p?.files ?? {},
      }
    }
    return { output: '', error: { message: String((e as Error)?.message ?? e), line: null, file: null }, workspace: [], figureJson: null, plot3D: null, controls: [], written: {} }
  }
}

/** F5: run the project's main script in a fresh workspace. */
export function runProject(project: Project, controlValues: Record<string, number> = {}): StudioRun {
  const main = project.files[project.main]
  if (main == null) {
    return { output: '', error: { message: `The project has no file named ${project.main}.`, line: null, file: null }, workspace: [], figureJson: null, plot3D: null, controls: [], written: {} }
  }
  return runCode(main, project, { fileName: project.main, controlValues })
}

export interface Section {
  /** 1-based first and last line, inclusive */
  start: number
  end: number
  /** text after `%%` on the section's first line, or '' */
  title: string
}

/** Split a script into `%%` sections, like MATLAB's editor. A script with no `%%` is one section. */
export function sections(source: string): Section[] {
  const lines = source.split(/\r?\n/)
  const starts: number[] = []
  lines.forEach((l, k) => { if (/^\s*%%(\s|$)/.test(l)) starts.push(k + 1) })
  if (starts[0] !== 1) starts.unshift(1)
  return starts.map((start, k) => {
    const end = k + 1 < starts.length ? starts[k + 1] - 1 : lines.length
    const m = /^\s*%%\s*(.*)$/.exec(lines[start - 1] ?? '')
    return { start, end, title: m ? m[1].trim() : '' }
  })
}

/** The section that holds a 1-based line. */
export function sectionAt(source: string, line: number): Section {
  const all = sections(source)
  return all.find(s => line >= s.start && line <= s.end) ?? all[all.length - 1]
}

/** Text of a section's lines. */
export function sectionText(source: string, section: Section): string {
  return source.split(/\r?\n/).slice(section.start - 1, section.end).join('\n')
}

/** Ctrl+Enter: run the section of `path` that holds `line`, in the workspace built by `history`.
 *  An error's line is given in the file's numbering, not the section's. */
export function runSection(project: Project, path: string, line: number, history: string[], controlValues: Record<string, number> = {}): { run: StudioRun; code: string; section: Section } {
  const source = project.files[path] ?? ''
  const section = sectionAt(source, line)
  const code = sectionText(source, section)
  const run = runCode(code, project, { history, fileName: path, controlValues })
  if (run.error && run.error.file === path && run.error.line != null) {
    const line = run.error.line + section.start - 1
    run.error = { ...run.error, line, message: run.error.message.replace(/^Line \d+/, `Line ${line}`) }
  }
  return { run, code, section }
}
