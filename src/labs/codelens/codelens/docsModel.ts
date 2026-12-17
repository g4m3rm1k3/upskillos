// The Docs tab's data: what the functions in a program say about themselves
// (python/codelens_docs.py), and which of it belongs to the step on screen.
import type { TraceEvent } from './types'

export interface DocEntry {
  /** As the language names it: "AppController.login", "Connection.execute". */
  name: string
  kind: 'function' | 'method' | 'class'
  signature: string | null
  doc: string
  /** The learner's own code, with where it is; otherwise the library's module. */
  own: boolean
  file?: string
  line?: number
  endLine?: number
  module?: string
}
/** A call in the source and the entries it reached: more than one when the object differs. */
export interface DocCall { file: string; from: number; to: number; code: string; entries: number[] }
export interface ProgramDocs { entries: DocEntry[]; calls: DocCall[] }

/** The function the step is in, and what its line calls, in the order the calls run. */
export function docsAt(docs: ProgramDocs, event: TraceEvent | null): { inside: DocEntry | null; calls: { code: string; entry: DocEntry }[] } {
  const line = event?.sourceLocation?.line
  if (!event || line == null) return { inside: null, calls: [] }
  const file = event.sourceLocation?.file ?? ''
  // The innermost function around the line. A `def` or `class` line runs outside what it defines,
  // except at the call itself, which is reported on the `def` line.
  const entering = event.type === 'function_call'
  const inside = docs.entries
    .filter(e => e.own && e.kind !== 'class' && e.file === file && (entering ? e.line! <= line : e.line! < line || e.line === e.endLine) && line <= e.endLine!)
    .filter(e => e.name.split('.').at(-1) === event.stackSnapshot?.at(-1)?.name)
    .at(-1) ?? null
  const leaving = event.type === 'function_call' || event.type === 'function_return' || event.type === 'program_end'
  const calls = leaving ? [] : docs.calls
    .filter(call => call.file === file && call.from <= line && line <= call.to)
    .flatMap(call => call.entries.map(i => ({ code: call.code, entry: docs.entries[i] })))
  const seen = new Set<string>()
  return { inside, calls: calls.filter(({ code, entry }) => { const key = `${code} ${entry.name}`; return !seen.has(key) && !!seen.add(key) }) }
}

/** The learner's own functions and classes by file, in the order they are written. */
export function ownDocs(docs: ProgramDocs): [file: string, entries: DocEntry[]][] {
  const files = new Map<string, DocEntry[]>()
  for (const entry of docs.entries) if (entry.own) files.set(entry.file ?? '', [...(files.get(entry.file ?? '') ?? []), entry])
  return [...files]
}

/** A docstring's first paragraph, and whether there is more. */
export function summaryOf(doc: string): { text: string; more: boolean } {
  const [first] = doc.split(/\n\s*\n/)
  return { text: first.replace(/\s*\n\s*/g, ' '), more: first.length < doc.trim().length }
}
