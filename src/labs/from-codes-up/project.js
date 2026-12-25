// The learner's project: one file per stage, all sharing one set of names, run in stage order the way a
// web page runs several <script> tags. Nothing here imports anything: a later file may use what an
// earlier file defines, and a name may be defined only once in the whole project.
import { STAGES, STEPS, codeOf } from './curriculum.js'
import { namesIn } from '../grapher-lab/modules.js'

/** The file each stage writes into, in run order. */
export const FILES = [
  ['stage-0', 'signals.js', 'Lamps, Morse, Braille, relays'],
  ['stage-1', 'logic.js', 'Gates, numbers, text codes, adders'],
  ['stage-2', 'memory.js', 'Latches, registers, RAM'],
  ['stage-2b', 'cpu.js', 'The first processor'],
  ['stage-3', 'assembler.js', 'Text to machine words'],
  ['stage-3b', 'machine2.js', 'The bigger machine: stack, calls'],
  ['stage-4', 'compiler.js', 'Tokens, trees, code generation'],
  ['stage-4b', 'language2.js', 'Tally 2: functions, lists, text, a library'],
  ['stage-4c', 'devices.js', 'Screen, keyboard, plot, a graphing calculator'],
  ['stage-5', 'algorithms.js', 'Sorting, searching, cost'],
  ['stage-6', 'kernel.js', 'Processes, scheduling, isolation'],
  ['stage-7', 'storage.js', 'Pages, indexes, logs'],
  ['stage-8', 'network.js', 'Packets, routes, retries'],
  ['stage-9', 'cluster.js', 'Replicas, consensus, failure'],
  ['stage-10', 'geometry.js', 'Vectors, transforms, motion'],
  ['stage-11', 'parallel.js', 'Threads, locks, speedup'],
  ['stage-12', 'learning.js', 'Fitting, training, testing'],
  ['stage-13', 'product.js', 'State, screens, undo, saves'],
  ['stage-14', 'invention.js', 'Claims, benchmarks, discovery'],
].map(([stage, name, about]) => ({ stage, name, about }))

if (FILES.length !== STAGES.length || FILES.some((f, i) => f.stage !== STAGES[i].id)) throw new Error('FILES must list every stage, in order')

const stageOfStep = new Map(STAGES.flatMap(stage => stage.steps.map(step => [step, stage])))

/** The file a lesson's code goes into. */
export const fileOf = step => FILES.find(f => f.stage === stageOfStep.get(step).id).name
/** The position of a file in run order (and so in the layers: a file should only use files before it). */
export const layerOf = name => FILES.findIndex(f => f.name === name)

const tidy = text => text.trim() ? text.trim() + '\n' : ''

/** The project after (or, with `before`, just before) lesson `index`: the reference code, per file. */
export function referenceFiles(index, { before = false } = {}) {
  const out = {}
  STEPS.slice(0, before ? index : index + 1).forEach(step => {
    const name = fileOf(step)
    out[name] = (out[name] ? out[name] + '\n' : '') + codeOf(step).map(c => c.trim()).join('\n\n') + '\n'
  })
  for (const name of Object.keys(out)) out[name] = tidy(out[name])
  return out
}

/** Problems that stop the project running, as [{ file, message }]: typos, and a name defined in two places. */
export function checkFiles(files) {
  const problems = [], home = {}
  for (const { name } of FILES) {
    const text = files[name]
    if (!text?.trim()) continue
    try { new Function(text) } catch (e) { problems.push({ file: name, message: `${name} has a typo the browser cannot read: ${e.message}. Look near the last lines you typed in ${name}.` }); continue }
    for (const def of topDefinitions(text)) {
      if (home[def] && home[def] !== name) problems.push({ file: name, message: `${def} is defined in both ${home[def]} and ${name}. A name lives in one file; delete one of them.` })
      home[def] ??= name
    }
  }
  return problems
}

/** The whole project as one program, files in run order. Returns { source } or { error, file }. */
export function joinFiles(files) {
  const problems = checkFiles(files)
  if (problems.length) return { error: problems[0].message, file: problems[0].file }
  return { source: FILES.filter(f => files[f.name]?.trim()).map(f => `// ── ${f.name} ──\n${files[f.name]}`).join('\n') }
}

/** A short fingerprint of some code (FNV-1a, 32 bits, with the length): enough to tell "the same code". */
export function fingerprint(text) {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 }
  return `${text.length.toString(36)}-${h.toString(36)}`
}

const DEF = /^(?:async\s+)?(?:function\s*\*?\s*([A-Za-z_$][\w$]*)|(?:const|let|var|class)\s+([A-Za-z_$][\w$]*))/gm
/** Top-level names defined in a file. */
export const topDefinitions = text => [...text.matchAll(DEF)].map(m => m[1] || m[2])

/**
 * Split code into its top-level statements, each with the comment lines just above it. Brackets are
 * counted outside strings, template text and comments, so a statement ends only at depth 0.
 */
export function statements(code) {
  const lines = code.replace(/\r\n/g, '\n').split('\n')
  const out = []
  let current = [], depth = 0, inBlock = false, inTemplate = false, pendingComments = []
  const flush = () => { if (current.length) out.push(current.join('\n')); current = [] }
  for (const line of lines) {
    const atTop = depth === 0 && !inBlock && !inTemplate
    if (atTop && !line.trim()) { flush(); if (pendingComments.length) { out.push(pendingComments.join('\n')); pendingComments = [] } continue }
    if (atTop && /^\s*\/\//.test(line) && !current.length) { pendingComments.push(line); continue }
    if (atTop && current.length && /^[A-Za-z_$]/.test(line) && !/^(else|catch|finally)\b/.test(line)) flush()
    if (!current.length) { current = pendingComments; pendingComments = [] }
    current.push(line)
    // Count brackets on this line.
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (inBlock) { if (ch === '*' && line[i + 1] === '/') { inBlock = false; i++ } continue }
      if (inTemplate) { if (ch === '\\') i++; else if (ch === '`') inTemplate = false; continue }
      if (ch === '/' && line[i + 1] === '/') break
      if (ch === '/' && line[i + 1] === '*') { inBlock = true; i++; continue }
      if (ch === '"' || ch === "'") { i++; while (i < line.length && line[i] !== ch) i += line[i] === '\\' ? 2 : 1; continue }
      if (ch === '`') { inTemplate = true; continue }
      if ('([{'.includes(ch)) depth++
      else if (')]}'.includes(ch)) depth = Math.max(0, depth - 1)
    }
  }
  flush()
  if (pendingComments.length) out.push(pendingComments.join('\n'))
  return out
}

const squash = text => text.replace(/\/\/.*$/gm, '').replace(/\s+/g, '')
const subject = text => {
  const body = text.split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n')
  const def = topDefinitions(body)[0]
  if (def) return def
  const m = /^([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*|\[[^\]]*\])*)\s*=/m.exec(body)
  return m ? m[1] : null
}

/** For each lesson's code: its statements' fingerprints and subjects, with the file they belong in. */
let referenceIndex = null
function reference() {
  if (referenceIndex) return referenceIndex
  const exact = new Map(), bySubject = new Map()
  for (const step of STEPS) for (const piece of codeOf(step)) for (const s of statements(piece)) {
    const file = fileOf(step)
    exact.set(squash(s), file)
    const key = subject(s)
    if (key && !bySubject.has(key)) bySubject.set(key, file)
  }
  return (referenceIndex = { exact, bySubject })
}

/**
 * Turn one old codes.js into the stage files. Each statement goes to the file of the lesson that wrote
 * the same statement (or defined the same name); anything the lab doesn't know stays with the statement
 * before it. The order inside each file is the order in codes.js, so the joined project runs the same.
 */
export function splitCode(code) {
  const { exact, bySubject } = reference()
  const out = {}
  let file = FILES[0].name
  for (const s of statements(code)) {
    const code = s.split('\n').some(l => l.trim() && !/^\s*\/\//.test(l))
    if (code) file = exact.get(squash(s)) ?? bySubject.get(subject(s)) ?? file
    out[file] = (out[file] ? out[file] + '\n\n' : '') + s
  }
  for (const name of Object.keys(out)) out[name] = tidy(out[name])
  return out
}

/** Names each file defines, uses from other files, and is used for: the project's map. */
export function projectMap(files) {
  const home = {}
  for (const { name } of FILES) for (const def of topDefinitions(files[name] ?? '')) home[def] ??= name
  const uses = {}
  for (const { name } of FILES) {
    const own = new Set(topDefinitions(files[name] ?? ''))
    const { used, local } = namesIn(files[name] ?? '')
    const found = {}
    for (const n of used) {
      const other = home[n]
      if (other && other !== name && !own.has(n) && !local.has(n)) (found[other] ??= new Set()).add(n)
    }
    uses[name] = Object.fromEntries(Object.entries(found).map(([k, v]) => [k, [...v].sort()]))
  }
  return { home, uses }
}
