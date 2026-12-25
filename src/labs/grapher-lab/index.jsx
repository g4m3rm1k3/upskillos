// Grapher Lab: learn the maths by building a 2D/3D graphing calculator in JavaScript.
// Three panes: the curriculum, the step (why → maths → predict → type it), and the workbench
// (the learner's own project of files, a console and the checks). See docs/plans/grapher-lab-plan.md
// and docs/plans/grapher-masterclass-plan.md.
import { useEffect, useMemo, useRef, useState } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { MODULES, STEPS } from './curriculum.js'
import { applyOp, applyOps, diffLines, findFunction, newLines } from './project.js'
import { expandedOps, referenceFiles } from './reference.js'
import { PURPOSE } from './layout.js'
import { splitProject } from './migrate.js'
import { grade } from './runner-core.js'
import { runInSandbox } from './sandbox.js'
import { CodeView, ProjectEditor } from './code.jsx'
import { ValueView } from './values.jsx'
import { Widget, useResolvedColors } from './widgets.jsx'
import CalculatorTab from './Calculator.jsx'
import FramePlayer from './animation.jsx'
import ProblemsTab from './Problems.jsx'
import ReviewTab, { pool } from './Review.jsx'
import ToolkitTab from './Toolkit.jsx'
import { useEntryLink } from '../../utils/entryLinks.js'
import { useDesktop } from '../../components/desktop/DesktopProvider.jsx'
import { commented, lensCall, lensIsLong, lensProgram, openStepInCodeLens } from './lens.js'
import { codeLinks, ideasFor, stepIndexById } from './connections.js'
import { PROBLEMS } from './problems.js'
import MarkdownProse from '../../components/math/MarkdownProse.jsx'
import { useThemeColors } from '../../hooks/useThemeColors.js'
import './lab.css'

const KEY = 'grapher-lab-v1'
const HUES = [['#b45309', '#fbbf24'], ['#be123c', '#fb7185'], ['#6d28d9', '#a78bfa'], ['#1d4ed8', '#60a5fa'], ['#0e7490', '#22d3ee'], ['#a21caf', '#e879f9'], ['#047857', '#34d399'], ['#c2410c', '#fb923c'], ['#4338ca', '#818cf8'], ['#be185d', '#f472b6']]
const hue = module => { const [light, dark] = HUES[Math.max(0, MODULES.indexOf(module)) % HUES.length]; return { '--mod-l': light, '--mod-d': dark } }
const pad = n => String(n).padStart(2, '0')

// The project used to be one file, grapher.js (store.project). It is now a set of files (store.files);
// an old project is split into files the first time the lab opens.
function readStore() {
  const empty = { files: {}, done: {}, assisted: {} }
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}')
    const store = { ...empty, ...saved }
    if (!saved.files && typeof saved.project === 'string') {
      store.files = saved.project.trim() ? splitProject(saved.project) : {}
      store.migrated = Boolean(saved.project.trim())
    }
    delete store.project
    return store
  } catch { return empty }
}
const firstFile = (files, ops) => ops.find(op => !op.import && files[op.file] !== undefined)?.file ?? ops.find(op => !op.import)?.file

function Md({ children }) { return <div className="gr-prose"><MarkdownProse text={children} /></div> }
function Tex({ children }) {
  const html = useMemo(() => katex.renderToString(children, { displayMode: true, throwOnError: false }), [children])
  return <div className="gr-tex" dangerouslySetInnerHTML={{ __html: html }} />
}

// A wrong pick is marked wrong but the right option is not shown: think again and pick another.
// The explanation appears once the right one is picked, or when the learner asks for it.
function Quiz({ items }) {
  const [tries, setTries] = useState({})
  const [shown, setShown] = useState({})
  return <section className="gr-card"><div className="gr-eyebrow">Quick check · the maths, not the syntax</div>
    {items.map((item, qi) => {
      const picks = tries[qi] || [], right = picks.includes(item.answer) || shown[qi], last = picks.at(-1)
      return <fieldset key={qi} className="gr-quiz"><legend>{item.q}</legend>
        <div className="gr-options">{item.options.map((option, oi) => {
          const state = right && oi === item.answer ? 'gr-right' : picks.includes(oi) && oi !== item.answer ? 'gr-wrong' : ''
          return <button key={oi} type="button" className={`gr-option ${state}`} aria-pressed={picks.includes(oi)} disabled={right && oi !== item.answer} onClick={() => setTries(t => ({ ...t, [qi]: [...(t[qi] || []).filter(p => p !== oi), oi] }))}>{option}</button>
        })}</div>
        {right ? <p className={`gr-feedback ${picks.includes(item.answer) ? 'gr-success' : ''}`} role="status"><strong>{picks.at(-1) === item.answer && picks.length === 1 ? 'Right.' : picks.includes(item.answer) ? 'Right, on another try.' : 'The answer is marked.'}</strong> {item.why}</p>
          : last !== undefined && <p className="gr-feedback" role="status"><strong>Not that one.</strong> Work it through on paper and pick again.{picks.length >= 2 && <> <button type="button" onClick={() => setShown(s => ({ ...s, [qi]: true }))}>Show the answer</button></>}</p>}
      </fieldset>
    })}
  </section>
}

const Where = ({ badge, children }) => <p className="gr-where"><span className="gr-badge">{badge}</span><span>{children}</span></p>
const C = ({ children }) => <CodeView code={children} inline />
// When more than this share of a function's lines change, the step shows the whole new version.
const MOSTLY = 0.6

/** A few changed lines, with the unchanged line above them for a landmark. */
function Hunk({ hunk, lines }) {
  const above = hunk.before >= 0 ? lines[hunk.before] : null
  const onlyExport = hunk.removed.length === 1 && hunk.added.length === 1 && hunk.added[0] === `export ${hunk.removed[0]}`
  const where = onlyExport ? <>Put <C>export</C> in front of the first line, so other files can import it:</>
    : hunk.removed.length && hunk.added.length ? <>Change {hunk.removed.length > 1 ? 'these lines' : 'this line'}{above ? <> (just after <C>{above.trim()}</C>)</> : null}:</>
      : hunk.removed.length ? <>Delete {hunk.removed.length > 1 ? 'these lines' : 'this line'}{above ? <> after <C>{above.trim()}</C></> : null}:</>
        : above ? <>After the line <C>{above.trim()}</C>, add:</> : <>At the very start, add:</>
  return <div className="gr-hunk"><p className="gr-hunk-where">{where}</p>
    <div className="gr-diff" role="group" aria-label="The change: removed lines then added lines">
      {above && !onlyExport && <CodeLine kind="same" text={above} />}
      {hunk.removed.map((text, i) => <CodeLine key={`r${i}`} kind="removed" text={text} />)}
      {hunk.added.map((text, i) => <CodeLine key={`a${i}`} kind="added" text={text} />)}
    </div>
  </div>
}
const SIGN = { same: ' ', removed: '−', added: '+' }
const CodeLine = ({ kind, text }) => <div className={`gr-diff-line gr-diff-${kind}`}><span className="gr-diff-sign" aria-label={kind === 'same' ? 'unchanged' : kind}>{SIGN[kind]}</span><CodeView code={text || ' '} inline /></div>

/** Where each piece of code goes, and the code: new files, additions, changes and imports. */
function CodePiece({ step, index, comments }) {
  // With comments on, each line's note sits above it as // comments; highlights follow their lines.
  const show = (code, marked) => {
    if (!comments) return { code, marked }
    const { text, origin } = commented(code, step.explain)
    return { code: text, marked: marked && new Set(origin.flatMap((o, k) => (marked.has(o) ? [k] : []))) }
  }
  let before = referenceFiles(index)
  return expandedOps(index).map((op, i) => {
    const files = before
    before = applyOp(before, op)
    if (op.import) {
      const line = before[op.file].split('\n').find(l => l.includes(`'./${op.from}'`) && /^import/.test(l))
      const had = files[op.file]?.includes(`'./${op.from}'`)
      return <div key={i} className="gr-piece"><Where badge="Import">At the top of <strong>{op.file}</strong>, {had ? <>add {op.import.map((n, k) => <span key={n}>{k ? ', ' : ''}<C>{n}</C></span>)} to the import from <C>{`'./${op.from}'`}</C>, so the line reads:</> : <>import from <strong>{op.from}</strong>:</>}</Where><CodeView code={line} label="Import line" copy /></div>
    }
    if (op.append !== undefined) {
      const code = op.append.trim()
      return <div key={i} className="gr-piece"><Where badge={op.newFile ? 'New file' : 'Add'}>{op.newFile
        ? <>Make a new file called <strong>{op.file}</strong> (the <strong>＋ New file</strong> button above the editor) and type this into it. {PURPOSE[op.file]}</>
        : <>Add this to the <strong>end</strong> of <strong>{op.file}</strong>.</>}</Where><CodeView code={show(code).code} label="Code to type" copy /></div>
    }
    const code = op.code.trim(), range = findFunction(files[op.file] ?? '', op.replace)
    const old = range ? files[op.file].slice(range[0], range[1]) : ''
    const hunks = diffLines(old, code), lines = code.split('\n')
    const what = /^[A-Z_]+$/.test(op.replace) ? 'table' : 'function'
    const changed = hunks.reduce((n, h) => n + h.added.length, 0)
    if (!old || changed > MOSTLY * lines.length) return <div key={i} className="gr-piece"><Where badge="Rewrite">Most of <C>{op.replace}</C> in <strong>{op.file}</strong> changes, so here is the whole new {what}. Replace yours with it; the highlighted lines are new.</Where><CodeView {...show(code, newLines(old, code))} label="Code to type" copy /></div>
    return <div key={i} className="gr-piece"><Where badge="Change">In <strong>{op.file}</strong>, change the {what} <C>{op.replace}</C> in {hunks.length === 1 ? 'one place' : `${hunks.length} places`}. Leave the other lines as they are.</Where>
      {hunks.map((hunk, k) => <Hunk key={k} hunk={hunk} lines={lines} />)}
      <details className="gr-whole"><summary>Show the whole {what} after the change</summary><CodeView {...show(code, newLines(old, code))} label="The whole new version" copy /></details>
    </div>
  })
}

/** Notes the lab writes for import lines and export keywords, which every step treats the same way. */
function moduleNotes(index) {
  const notes = []
  for (const op of expandedOps(index)) {
    if (op.import) notes.push({ code: `import { ${op.import.join(', ')} } from './${op.from}'`, meaning: `${op.file} uses ${op.import.join(' and ')}, which ${op.import.length > 1 ? 'live' : 'lives'} in ${op.from}. A file can use only its own names and the names it imports; \`import\` brings in names that another file exports.` })
    const code = op.append ?? op.code ?? ''
    for (const m of code.matchAll(/^export (?:function|const) ([A-Za-z_$][\w$]*)/gm)) if (op.append !== undefined || !referenceFiles(index)[op.file]?.includes(`export ${m[0].slice(7)}`)) notes.push({ code: m[0], meaning: `\`export\` in front of ${m[1]} lets other files import it. Names without export stay private to ${op.file}.` })
  }
  return notes
}

/** Questions from earlier modules, answered from memory before the module starts. */
function Recall({ items }) {
  return <section className="gr-card gr-recall"><div className="gr-eyebrow">Remember? · before this module</div>
    <p className="gr-muted">Answer each one in your head or on paper first. Pulling an idea back from memory is what makes it stay.</p>
    <ol>{items.map((item, i) => <li key={i}><Md>{item.q}</Md><details><summary>Check</summary><Md>{item.a}</Md></details></li>)}</ol>
  </section>
}

/** A short argument for why a result is true. */
function Proof({ proof }) {
  return <section className="gr-card gr-proof"><div className="gr-eyebrow">Why it is true</div><h2>{proof.title}</h2>
    <div className="gr-claim"><strong>Claim.</strong> <Md>{proof.claim}</Md></div>
    <ol>{proof.steps.map((s, i) => <li key={i}><Md>{s}</Md></li>)}</ol>
  </section>
}

/** The learner writes the module's main idea in their own words, then compares with a model answer. */
function ExplainBack({ step, store, setStore }) {
  const text = store.explained?.[step.id] ?? ''
  return <section className="gr-card gr-explain-back"><div className="gr-eyebrow">Explain it back · end of the module</div>
    <label htmlFor={`eb-${step.id}`}><Md>{step.explainBack.prompt}</Md></label>
    <textarea id={`eb-${step.id}`} rows={5} value={text} placeholder="Write it as if to a friend who missed the lesson." onChange={e => { const value = e.target.value; setStore(s => ({ ...s, explained: { ...s.explained, [step.id]: value } })) }} />
    <details><summary>Compare with a model answer</summary><Md>{step.explainBack.model}</Md><p className="gr-muted">Did yours say the same things, in any words? If a part is missing, that is the part to reread.</p></details>
  </section>
}

/** "See this code run in CodeLens": first what CodeLens will show and what will run, then the button. */
function LensPanel({ step, index }) {
  const [open, setOpen] = useState(false)
  const desktop = useDesktop()
  const program = useMemo(() => (open ? lensProgram(index) : ''), [open, index])
  const call = lensCall(step)
  if (!call) return null
  const earlier = [...new Set(codeLinks(index).buildsOn.map(b => b.name))]
  const launch = () => { openStepInCodeLens(index); desktop?.minimizeWindow?.('grapher-lab'); window.location.hash = '#/codelens' }
  return <div className="gr-lens">
    <button type="button" className="gr-lens-toggle" aria-expanded={open} onClick={() => setOpen(!open)}><span aria-hidden="true">◎</span> See this code run in CodeLens</button>
    {open && <div className="gr-lens-read">
      <h3>Before you open it</h3>
      <p>CodeLens runs the code one line at a time. You will see a flowchart of each function, every variable as it changes, the call stack (which function called which, and what each one returned) and what is printed at the end.</p>
      <dl className="gr-lens-facts">
        <div><dt>It runs</dt><dd><CodeView code={`console.log(${call})`} inline />, one of this step's examples. Work out what it should print before you press Run.</dd></div>
        <div><dt>The program</dt><dd>This step's code, with each line's note as a comment above it{earlier.length ? <>, plus the earlier functions it calls ({earlier.map((n, k) => <span key={n}>{k ? ', ' : ''}<C>{n}</C></span>)}) and the ones those call, without comments</> : null}.</dd></div>
        <div><dt>Watch for</dt><dd>{step.objective}</dd></div>
      </dl>
      {lensIsLong(step) && <p className="gr-lens-long">This example does a lot of work, so CodeLens steps through its first 25,000 steps and then stops. That is plenty to watch the pattern repeat.</p>}
      <details><summary>Read the whole program first</summary><CodeView code={program} label="The program CodeLens will run" copy /></details>
      <div className="gr-lens-go"><button type="button" className="gr-primary" onClick={launch}>Open in CodeLens →</button><span className="gr-muted">CodeLens's back button returns you to this step.</span></div>
    </div>}
  </div>
}

/** How this step connects: ideas it shares with other steps, the steps it builds on, and where its code is used again. */
function Connections({ step, index, go }) {
  const { buildsOn, usedIn } = codeLinks(index)
  const ideas = ideasFor(step)
  if (!buildsOn.length && !usedIn.length && !ideas.length) return null
  const jump = at => <button type="button" className="gr-jump" onClick={() => go(STEPS[at])}>Step {at + 1}: {STEPS[at].title}</button>
  const groups = [...new Set(buildsOn.map(b => b.at))].map(at => ({ at, names: buildsOn.filter(b => b.at === at).map(b => b.name) }))
  const MAX = 8
  return <section className="gr-card gr-connect"><div className="gr-eyebrow">How this connects</div>
    {ideas.length > 0 && <><h3>The same idea elsewhere</h3><ul className="gr-connect-ideas">{ideas.map(c => <li key={c.to}><Md>{c.idea}</Md>{jump(stepIndexById[c.to])}</li>)}</ul></>}
    {groups.length > 0 && <><h3>Builds on</h3><ul className="gr-connect-list">{groups.slice(-MAX).map(g => <li key={g.at}>{g.names.map((n, k) => <span key={n}>{k ? ', ' : ''}<C>{n}</C></span>)} <span className="gr-muted">from</span> {jump(g.at)}</li>)}</ul>
      {groups.length > MAX && <p className="gr-muted">and {groups.length - MAX} earlier steps.</p>}</>}
    {usedIn.length > 0 && <><h3>Used again in</h3><ul className="gr-connect-list">{usedIn.slice(0, MAX).map(u => <li key={u.module}><strong>{u.module}</strong> <span className="gr-muted">calls</span> {u.names.slice(0, 4).map((n, k) => <span key={n}>{k ? ', ' : ''}<C>{n}</C></span>)}{u.names.length > 4 ? ' …' : ''} · {jump(u.at)}</li>)}</ul>
      {usedIn.length > MAX && <p className="gr-muted">and {usedIn.length - MAX} more modules.</p>}</>}
  </section>
}

/** Copies a link that opens the lab at this step: #/lab/grapher-lab?step=<id>. */
function CopyLink({ step }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    const url = `${window.location.origin}${window.location.pathname}#/lab/grapher-lab?step=${step.id}`
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { window.prompt('Copy this link to the step:', url) }
  }
  return <button type="button" className="gr-copy-link" onClick={copy} title="A link that opens the lab at this step">{copied ? 'Link copied' : 'Copy link'}</button>
}

/** The picture this step draws, drawn by the lab's own finished code for the step. A learner sees
 *  what they are building before typing, and has something to compare their own picture with. */
function ExpectedPicture({ step, index, colors }) {
  const canvas = useRef(null)
  const [frames, setFrames] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!step.picture || !colors) return
    let live = true
    setFrames(null); setFailed(false)
    runInSandbox(referenceFiles(index + 1), [], { picture: step.picture, colors }).then(response => {
      if (!live) { response.bitmap?.close?.(); return }
      if (response.error || response.pictureError) { setFailed(true); return }
      if (response.frames) { setFrames(response.frames); return }
      const bitmap = response.bitmap, target = canvas.current
      if (bitmap && target) { target.width = bitmap.width; target.height = bitmap.height; target.getContext('2d').drawImage(bitmap, 0, 0); bitmap.close?.() }
    })
    return () => { live = false }
  }, [step.id, colors]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!step.picture || failed) return null
  return <figure className="gr-expected">
    {frames ? <FramePlayer frames={frames} colors={colors} label={`What this step draws: ${step.title}`} /> : <canvas ref={canvas} width={1280} height={800} role="img" aria-label={`What this step draws: ${step.title}`} />}
    <figcaption><strong>What this step draws.</strong> The lab drew this with its own finished code for this step. When your code is in, <em>Your picture</em> on the right should match it.</figcaption>
  </figure>
}

function Lesson({ step, index, done, dark, pictureColors, store, setStore, go }) {
  const comments = store.codeComments !== false
  return <article className="gr-lesson">
    <header className="gr-lesson-header">
      <div className="gr-meta"><span className="gr-chip">{step.module}</span><span>Step {pad(index + 1)} of {STEPS.length}</span><span>about {step.minutes} min</span>{done && <span className="gr-earned">✓ {done.assisted ? 'Checked, with help' : 'Checked'}</span>}<CopyLink step={step} /></div>
      <h1>{step.title}</h1><p>{step.objective}</p>
    </header>
    {step.recall && <Recall items={step.recall} />}
    <section className="gr-card gr-why"><div className="gr-eyebrow">Why this piece</div><h2>{step.why.title}</h2><Md>{step.why.story}</Md></section>
    <section className="gr-card"><div className="gr-eyebrow">The maths</div>{step.math.map((p, i) => <Md key={i}>{p}</Md>)}
      {step.notation?.map((n, i) => <div key={i} className="gr-notation"><Tex>{n.tex}</Tex><Md>{n.say}</Md></div>)}
      <Widget step={step} dark={dark} />
    </section>
    {step.proof && <Proof proof={step.proof} />}
    <section className="gr-card gr-predict"><div className="gr-eyebrow">Predict on paper first</div><Md>{step.predict.question}</Md><details><summary>Compare your answer</summary><Md>{step.predict.answer}</Md></details></section>
    <section className="gr-card gr-type"><div className="gr-eyebrow">Type it into your project →</div><h2>The code</h2>
      <p className="gr-muted">Typing it yourself, rather than pasting, is how the shape of the code sticks. Read each line note as you go. <span className="gr-legend"><span className="gr-diff-sign gr-diff-added">+</span> add · <span className="gr-diff-sign gr-diff-removed">−</span> remove</span></p>
      {step.project && <div className="gr-project-note"><h3>{step.project.title}</h3><Md>{step.project.text}</Md></div>}
      <ExpectedPicture step={step} index={index} colors={pictureColors} />
      <label className="gr-comments-toggle"><input type="checkbox" checked={comments} onChange={e => { const on = e.target.checked; setStore(s => ({ ...s, codeComments: on })) }} /> Write each line's note into the code as a comment (Copy copies them too)</label>
      <CodePiece step={step} index={index} comments={comments} />
      <LensPanel step={step} index={index} />
      <h3>Line by line</h3>
      <dl className="gr-explain">{[...moduleNotes(index), ...step.explain].map((line, i) => <div key={i}><dt><CodeView code={line.code.trim()} inline /></dt><dd><Md>{line.meaning}</Md></dd></div>)}</dl>
      {step.picture && <details className="gr-picture-code"><summary>The picture code: the lab runs this after your code to draw the picture</summary><CodeView code={step.picture.trim()} label="Picture code" /><p className="gr-muted">It uses <code>view</code>, which the lab provides: x from −10 to 10 and y from −6.25 to 6.25, on a canvas 640 pixels wide and 400 tall.</p></details>}
      {step.trace && <><h3>Trace it</h3><div className="gr-table-wrap"><table className="gr-trace"><caption>{step.trace.title}</caption><thead><tr>{step.trace.columns.map(c => <th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{step.trace.rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody></table></div></>}
    </section>
    <Connections step={step} index={index} go={go} />
    <Quiz key={step.id} items={step.quiz} />
    {step.explainBack && <ExplainBack step={step} store={store} setStore={setStore} />}
  </article>
}

/** The file tabs above the editor, with New file and Delete file. */
function FileBar({ store, setStore, active }) {
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState('')
  const [problem, setProblem] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const names = Object.keys(store.files)
  const lines = names.reduce((n, f) => n + store.files[f].split('\n').length, 0)
  function create(e) {
    e.preventDefault()
    const file = name.trim().endsWith('.js') ? name.trim() : `${name.trim()}.js`
    if (!/^[a-z][\w-]*\.js$/i.test(file)) { setProblem('Use letters, digits, - or _, starting with a letter, such as tokens.js.'); return }
    if (store.files[file] !== undefined) { setProblem(`There is already a file called ${file}.`); return }
    setStore(s => ({ ...s, files: { ...s.files, [file]: '' }, active: file })); setNaming(false); setName(''); setProblem(null)
  }
  function remove() {
    if (!confirmDelete) { setConfirmDelete(true); return }
    setStore(s => { const files = { ...s.files }; delete files[active]; return { ...s, files } }); setConfirmDelete(false)
  }
  return <div className="gr-bench-bar">
    <div className="gr-files" role="tablist" aria-label="Files in your project">
      {names.map(file => <button key={file} type="button" role="tab" aria-selected={file === active} className="gr-file" onClick={() => setStore(s => ({ ...s, active: file }))} title={PURPOSE[file]}><i aria-hidden="true" />{file}</button>)}
      {naming ? <form className="gr-new-file" onSubmit={create}><input autoFocus aria-label="New file name" value={name} onChange={e => { setName(e.target.value); setProblem(null) }} onKeyDown={e => { if (e.key === 'Escape') { setNaming(false); setProblem(null) } }} placeholder="tokens.js" spellCheck={false} /><button type="submit">Make it</button></form>
        : <button type="button" className="gr-add-file" onClick={() => setNaming(true)}>＋ New file</button>}
    </div>
    <span className="gr-muted">{names.length} file{names.length === 1 ? '' : 's'} · {lines} lines · saved in this browser · Ctrl+Enter runs · Esc leaves the editor
      {active && <button type="button" className={`gr-delete-file ${confirmDelete ? 'gr-danger' : ''}`} onClick={remove} onBlur={() => setConfirmDelete(false)}>{confirmDelete ? `Click again: delete ${active}` : 'Delete file'}</button>}</span>
    {problem && <p className="gr-error-text gr-file-problem" role="alert">{problem}</p>}
  </div>
}

function Workbench({ step, index, store, setStore, dark, pictureColors }) {
  const picture = useRef(null)
  const [pictureError, setPictureError] = useState(null)
  const [frames, setFrames] = useState(null)
  const [entries, setEntries] = useState([])
  const [checks, setChecks] = useState(null)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [notice, setNotice] = useState(null)
  const log = useRef(null)
  const active = store.files[store.active] !== undefined ? store.active : Object.keys(store.files)[0]
  useEffect(() => { const file = firstFile(store.files, expandedOps(index)); if (file && store.files[file] !== undefined) setStore(s => ({ ...s, active: file })) }, [step.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setEntries([]); setChecks(null); setConfirmReset(false); setNotice(null); setPictureError(null); setFrames(null); if (step.picture && pictureColors) draw() }, [step.id, pictureColors]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { log.current?.scrollTo?.({ top: log.current.scrollHeight }) }, [entries, checks])

  const options = { picture: step.picture || '', colors: pictureColors }
  function show(response) {
    if (!step.picture) return
    setPictureError(response.error ? 'Nothing drawn: your code stopped first (see below).' : response.pictureError)
    setFrames(response.error ? null : response.frames || null)
    const bitmap = response.bitmap, target = picture.current
    if (bitmap && target) { target.width = bitmap.width; target.height = bitmap.height; target.getContext('2d').drawImage(bitmap, 0, 0); bitmap.close?.() }
  }
  async function tryCall(call) {
    if (!call.trim()) return
    setBusy(true)
    const response = await runInSandbox(store.files, [call], options)
    show(response)
    setEntries(list => [...list.slice(-30), { call, response }])
    setBusy(false)
  }
  async function draw() {
    setBusy(true)
    show(await runInSandbox(store.files, [], options))
    setBusy(false)
  }
  async function check() {
    setBusy(true)
    const response = await runInSandbox(store.files, step.checks.map(c => c.call), options)
    show(response)
    const results = step.checks.map((c, i) => ({ check: c, pass: !response.error && grade(c, response.results?.[i]), result: response.results?.[i] }))
    setChecks({ error: response.error, results })
    if (!response.error && results.every(r => r.pass)) setStore(s => ({ ...s, done: { ...s.done, [step.id]: { assisted: Boolean(s.assisted[step.id]), at: new Date().toISOString() } } }))
    setBusy(false)
  }
  function insert() {
    try {
      const ops = expandedOps(index)
      setStore(s => ({ ...s, files: applyOps(s.files, ops), active: ops.filter(op => !op.import).at(-1)?.file ?? s.active, assisted: { ...s.assisted, [step.id]: true } }))
      setNotice('Inserted. Read the new lines in the editor, then run the checks.')
    } catch (error) { setNotice(`${error.message} Your project is missing an earlier piece: use "Reset to the start of this step".`) }
  }
  function reset() {
    if (!confirmReset) { setConfirmReset(true); return }
    setStore(s => ({ ...s, files: referenceFiles(index), loaded: step.id })); setConfirmReset(false); setChecks(null)
    setNotice(`Your project now matches the reference at the start of step ${index + 1}.`)
  }
  const allPass = checks && !checks.error && checks.results.every(r => r.pass)

  return <section className={`gr-bench ${step.picture ? 'gr-bench-picture' : ''}`} aria-label="Workbench">
    <FileBar store={store} setStore={setStore} active={active} />
    {store.migrated && <p className="gr-notice" role="status">Your old grapher.js has been split into files, one job per file, with the import lines filled in. Nothing was lost. <button type="button" onClick={() => setStore(s => ({ ...s, migrated: false }))}>OK</button></p>}
    <div className="gr-editor">{active ? <ProjectEditor path={active} code={store.files[active]} onChange={text => setStore(s => ({ ...s, files: { ...s.files, [active]: text } }))} onRun={check} dark={dark} /> : <p className="gr-muted gr-editor-empty">Your project has no files yet. The first step says which file to make: press <strong>＋ New file</strong> above.</p>}</div>
    <div className="gr-bench-actions">
      <button type="button" className="gr-primary" onClick={check} disabled={busy}>▶ Run the checks</button>
      <button type="button" onClick={insert} disabled={busy} title="Adds this step's code for you. The step then counts as done with help.">Insert it for me</button>
      <button type="button" className={confirmReset ? 'gr-danger' : ''} onClick={reset} onBlur={() => setConfirmReset(false)}>{confirmReset ? 'Click again: replace my code' : 'Reset to the start of this step'}</button>
    </div>
    {notice && <p className="gr-notice" role="status">{notice}</p>}
    {step.picture && <div className="gr-picture">
      {frames && <FramePlayer frames={frames} colors={pictureColors} />}
      <canvas ref={picture} width={1280} height={800} role="img" aria-label="The picture your code draws" hidden={Boolean(frames)} />
      <div className="gr-picture-bar"><span className="gr-eyebrow">Your picture</span>{pictureError ? <span className="gr-error-text">The picture code stopped: {pictureError}</span> : <span className="gr-muted">Drawn by your code with this step's picture code.</span>}<button type="button" onClick={draw} disabled={busy}>↻ Redraw</button></div>
    </div>}
    <div className="gr-console" ref={log} aria-live="polite">
      {checks && <div className={`gr-feedback ${allPass ? 'gr-success' : ''}`}>
        <h3>{checks.error ? 'Your code stopped before the checks could run' : allPass ? (index + 1 < STEPS.length ? 'All checks pass. On to the next step.' : 'All checks pass.') : 'Not yet. Each line says what to fix.'}</h3>
        {checks.error ? <p className="gr-error-text">{checks.error}</p> : <ul>{checks.results.map((r, i) => <li key={i} className={r.pass ? 'gr-pass' : 'gr-fail'}><span aria-hidden="true">{r.pass ? '✓' : '○'}</span><div><CodeView code={r.check.call} inline />{!r.pass && <p>{r.check.message}{r.result && !r.result.ok && !r.check.throws ? <> <span className="gr-error-text">It stopped: {r.result.error}</span></> : r.result?.ok && !r.check.throws ? <> You gave <ValueView value={r.result.value} />.</> : null}</p>}</div></li>)}</ul>}
      </div>}
      {entries.map((entry, i) => <div key={i} className="gr-entry">
        <div className="gr-call"><span aria-hidden="true">›</span><CodeView code={entry.call} inline /></div>
        {entry.response.logs?.map((line, j) => <pre key={j} className="gr-log">{line}</pre>)}
        {entry.response.error ? <p className="gr-error-text">{entry.response.error}</p> : entry.response.results[0].ok ? <div className="gr-out"><ValueView value={entry.response.results[0].value} /></div> : <p className="gr-error-text">{entry.response.results[0].error}</p>}
      </div>)}
      {!entries.length && !checks && <p className="gr-muted gr-console-empty">Try the examples below, or type any expression that uses your functions. Results appear here.</p>}
    </div>
    <div className="gr-try"><span className="gr-eyebrow">Try it</span>{step.tryIt.map(call => <button key={call} type="button" className="gr-try-chip" onClick={() => tryCall(call)} disabled={busy}><code>{call}</code></button>)}</div>
    <form className="gr-repl" onSubmit={e => { e.preventDefault(); tryCall(input); setInput('') }}>
      <span aria-hidden="true">›</span><input aria-label="Console: type an expression and press Enter" value={input} onChange={e => setInput(e.target.value)} placeholder='calculate("1+2")' spellCheck={false} />
      <button type="submit" disabled={busy || !input.trim()}>Run</button>
    </form>
  </section>
}

export default function GrapherLab() {
  const colors = useThemeColors()
  const root = useRef(null)
  const pictureColors = useResolvedColors(root, colors.dark)
  const [store, setStore] = useState(readStore)
  const [menu, setMenu] = useState(true)
  const scroller = useRef(null)
  const step = STEPS.find(s => s.id === store.current) || STEPS[0]
  const index = STEPS.indexOf(step)
  const doneCount = STEPS.filter(s => store.done[s.id]).length
  const missing = store.done[step.id] || store.loaded === step.id ? 0 : STEPS.slice(0, index).filter(s => !store.done[s.id]).length

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(store)) } catch { /* storage full or blocked: work lasts until the lab closes */ } }, [store])
  // The lab open in a second tab or window writes the whole store on every change. Adopt its saves here,
  // or this copy's older store overwrites them on its next change: a reload then lands on a stale step
  // with calculator history lost or repeated.
  useEffect(() => {
    const adopt = e => { if (e.key === KEY && e.newValue) setStore(readStore()) }
    window.addEventListener('storage', adopt)
    return () => window.removeEventListener('storage', adopt)
  }, [])
  const go = s => { setStore(prev => ({ ...prev, current: s.id, tab: 'build' })); scroller.current?.scrollTo?.({ top: 0 }) }
  const tab = store.tab || 'build'
  const [request, setRequest] = useState(null)
  const setTab = value => setStore(prev => ({ ...prev, tab: value }))
  const openInCalculator = open => { setRequest({ ...open, at: Date.now() }); setTab('calculator') }
  const solvedCount = PROBLEMS.filter(p => store.solved?.[p.id]).length
  const dueCount = pool(store).filter(g => store.review?.[g.id] && store.review[g.id].due <= Date.now()).length
  // Deep links: #/lab/grapher-lab?step=<id> opens a step; ?tab=review (or calculator, problems, toolkit) opens a tab.
  useEntryLink('grapher-lab', search => {
    const q = new URLSearchParams(search)
    const target = STEPS.find(s => s.id === q.get('step'))
    if (target) go(target)
    if (['build', 'calculator', 'problems', 'review', 'toolkit'].includes(q.get('tab'))) setTab(q.get('tab'))
  })
  const openSkill = id => setStore(prev => ({ ...prev, toolkitSkill: id, tab: 'toolkit' }))

  return <div ref={root} className={`gr-lab ${colors.dark ? 'gr-dark' : ''} ${menu ? '' : 'gr-menu-closed'}`} style={hue(step.module)}>
    <aside className="gr-sidebar" aria-label="Curriculum">
      <div className="gr-brand"><span className="gr-brand-icon" aria-hidden="true">ƒ</span><div>Grapher Lab<small>Build a 2D/3D graphing calculator</small></div></div>
      <div className="gr-progress"><strong>{doneCount} / {STEPS.length}</strong> steps checked<div className="gr-bar"><i style={{ width: `${100 * doneCount / STEPS.length}%` }} /></div></div>
      <nav>{MODULES.map((module, mi) => {
        const items = STEPS.filter(s => s.module === module)
        return <details key={module} className="gr-module" open={step.module === module || undefined} style={hue(module)}>
          <summary><span className="gr-module-num">{pad(mi + 1)}</span><span>{module}</span><span className="gr-module-count">{items.filter(s => store.done[s.id]).length}/{items.length}</span></summary>
          <ol>{items.map(s => <li key={s.id}><button type="button" aria-current={s.id === step.id ? 'step' : undefined} onClick={() => go(s)}><span className={store.done[s.id] ? 'gr-status gr-complete' : 'gr-status'}>{store.done[s.id] ? '✓' : pad(STEPS.indexOf(s) + 1)}</span>{s.title}</button></li>)}</ol>
        </details>
      })}
        <div className="gr-coming"><div className="gr-module-num">✓</div><p>That is the whole course: all {MODULES.length} modules. Test yourself on the Problems tab, and explore with the Calculator tab: every page runs your own code.</p><p className="gr-muted">Planned next, after Module 45: your own statistics engine (lists, distributions, tests, regression), then numerical and engineering maths, the maths behind machine learning, and links to the Spreadsheet Lab and outside apps. Until then, the Statistics Lab picks up from here.</p></div>
      </nav>
    </aside>
    <main className="gr-main">
      <header className="gr-topbar">
        <button type="button" onClick={() => setMenu(!menu)} aria-expanded={menu}>{menu ? '⟨ Hide steps' : '☰ Steps'}</button>
        <div className="gr-main-tabs" role="tablist" aria-label="Lab sections">
          {[['build', 'Build'], ['calculator', 'Calculator'], ['problems', `Problems ${solvedCount}/${PROBLEMS.length}`], ['review', dueCount ? `Review · ${dueCount} due` : 'Review'], ['toolkit', 'Toolkit']].map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>)}
        </div>
        <span className="gr-crumb">{tab === 'build' && <><i />{step.module}<b>›</b>{step.title}</>}</span>
        {tab === 'build' && <span className="gr-nav-buttons"><button type="button" disabled={index === 0} onClick={() => go(STEPS[index - 1])}>← Previous</button><button type="button" className="gr-primary" disabled={index === STEPS.length - 1} onClick={() => go(STEPS[index + 1])}>Next →</button></span>}
      </header>
      {tab === 'calculator' && <CalculatorTab store={store} setStore={setStore} colors={pictureColors} request={request} />}
      {tab === 'problems' && <ProblemsTab store={store} setStore={setStore} onOpen={openInCalculator} current={step.module} onSkill={openSkill} />}
      {tab === 'review' && <ReviewTab store={store} setStore={setStore} />}
      {tab === 'toolkit' && <ToolkitTab store={store} setStore={setStore} />}
      {tab === 'build' && <div className="gr-panes">
        <div className="gr-scroll" ref={scroller}>
          {missing > 0 && <p className="gr-notice gr-notice-warn" role="status">{missing} earlier step{missing > 1 ? 's are' : ' is'} not checked yet, so your project may be missing pieces this step needs. Go back, or use <strong>Reset to the start of this step</strong> to load the reference project.</p>}
          <Lesson step={step} index={index} done={store.done[step.id]} dark={colors.dark} pictureColors={pictureColors} store={store} setStore={setStore} go={go} />
          <footer className="gr-footer"><button type="button" disabled={index === 0} onClick={() => go(STEPS[index - 1])}>← Previous step</button><span>{index + 1} of {STEPS.length}</span><button type="button" className="gr-primary" disabled={index === STEPS.length - 1} onClick={() => go(STEPS[index + 1])}>Next step →</button></footer>
        </div>
        <Workbench step={step} index={index} store={store} setStore={setStore} dark={colors.dark} pictureColors={pictureColors} />
      </div>}
    </main>
  </div>
}
