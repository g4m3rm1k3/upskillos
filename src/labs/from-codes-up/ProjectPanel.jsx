// The project as a whole: which file uses which (drawn as layers, hardware at the bottom), where a name
// is defined and used, the last few checkpoints of the learner's own code, and export / import.
import { useMemo, useRef, useState } from 'react'
import { FILES, layerOf, projectMap, splitCode } from './project.js'

const lineOf = (text, index) => text.slice(0, index).split('\n').length

/** Where `name` is defined (file, line) and every line that uses it, by file. */
function findName(files, name) {
  const esc = name.replace(/[$]/g, '\\$')
  const def = new RegExp(`^(?:async\\s+)?(?:function\\s*\\*?\\s*|const\\s+|let\\s+|var\\s+|class\\s+)${esc}(?![\\w$])`, 'm')
  const use = new RegExp(`(?<![\\w$.])${esc}(?![\\w$])`, 'g')
  let home = null
  const uses = []
  for (const { name: file } of FILES) {
    const text = files[file] ?? ''
    const d = def.exec(text)
    if (d && !home) home = { file, line: lineOf(text, d.index) }
    const lines = [...text.matchAll(use)].map(m => lineOf(text, m.index)).filter(line => !(home?.file === file && home.line === line))
    if (lines.length) uses.push({ file, lines: [...new Set(lines)] })
  }
  return { home, uses }
}

function Layers({ files, map, selected, onSelect }) {
  const present = FILES.filter(f => files[f.name]?.trim())
  if (!present.length) return <p className="fcu-muted">Your project is empty. The first lesson's code goes into signals.js.</p>
  return <ol className="fcu-layers" aria-label="Your files as layers, the first at the bottom">
    {[...present].reverse().map(f => {
      const upward = Object.keys(map.uses[f.name] ?? {}).filter(other => layerOf(other) > layerOf(f.name))
      const lines = files[f.name].trimEnd().split('\n').length
      return <li key={f.name}>
        <button type="button" aria-pressed={selected === f.name} className={upward.length ? 'fcu-layer fcu-layer-warn' : 'fcu-layer'} onClick={() => onSelect(f.name)}>
          <b>{f.name}</b><span>{f.about}</span><small>{lines} lines</small>
          {upward.length > 0 && <em>uses {upward.join(', ')}, above it</em>}
        </button>
      </li>
    })}
  </ol>
}

function FileUses({ name, map, onFind }) {
  const below = Object.entries(map.uses[name] ?? {})
  const above = Object.entries(map.uses).filter(([, from]) => from[name]).map(([file, from]) => [file, from[name]])
  const chips = list => list.map(n => <button key={n} type="button" className="fcu-chip" onClick={() => onFind(n)}><code>{n}</code></button>)
  return <div className="fcu-uses">
    <h4>{name} uses</h4>
    {below.length ? below.map(([file, names]) => <p key={file}><span className="fcu-muted">from {file}:</span> {chips(names)}</p>) : <p className="fcu-muted">Nothing from other files: it stands on its own.</p>}
    <h4>{name} is used by</h4>
    {above.length ? above.map(([file, names]) => <p key={file}><span className="fcu-muted">{file}:</span> {chips(names)}</p>) : <p className="fcu-muted">No other file yet.</p>}
  </div>
}

export default function ProjectPanel({ files, current, checkpoints, onOpen, onReplace }) {
  const map = useMemo(() => projectMap(files), [files])
  const [selected, setSelected] = useState(current)
  const [query, setQuery] = useState('')
  const [confirm, setConfirm] = useState(null)
  const [message, setMessage] = useState('')
  const picker = useRef(null)
  const found = useMemo(() => query.trim() ? findName(files, query.trim()) : null, [files, query])
  const known = useMemo(() => Object.keys(map.home).sort(), [map])

  const replace = (key, next, done) => {
    if (confirm !== key) { setConfirm(key); return }
    onReplace(next); setConfirm(null); setMessage(done)
  }
  function download() {
    const blob = new Blob([JSON.stringify({ app: 'from-codes-up', version: 1, files }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob); a.download = 'from-codes-up-project.json'; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    setMessage('Saved from-codes-up-project.json to your downloads.')
  }
  async function load(file) {
    if (!file) return
    const text = await file.text()
    let next = null
    try {
      const data = JSON.parse(text)
      if (data?.app === 'from-codes-up' && data.files && typeof data.files === 'object') next = Object.fromEntries(FILES.filter(f => typeof data.files[f.name] === 'string').map(f => [f.name, data.files[f.name]]))
    } catch { next = /function|const|let/.test(text) ? splitCode(text) : null } // an old codes.js
    if (!next) { setMessage(`${file.name} isn't a From Codes Up project: nothing was changed.`); return }
    setConfirm({ load: next, from: file.name })
  }

  return <div className="fcu-project">
    <p className="fcu-muted">Your project is one file per stage. The lab runs them in order, bottom layer first, the way a web page runs its scripts one after another: a file can use any name from a file below it. A file that uses one <em>above</em> it is marked: that layer now depends on something built later.</p>
    <div className="fcu-project-grid">
      <Layers files={files} map={map} selected={selected} onSelect={name => { setSelected(name); onOpen(name) }} />
      {files[selected]?.trim() ? <FileUses name={selected} map={map} onFind={setQuery} /> : <p className="fcu-muted">Pick a file to see what it uses and what uses it.</p>}
    </div>

    <h3 className="fcu-eyebrow">Find a name</h3>
    <input className="fcu-find" list="fcu-names" aria-label="Find a name: where it is defined and used" placeholder="nand, assemble, schedule…" value={query} onChange={e => setQuery(e.target.value)} spellCheck={false} />
    <datalist id="fcu-names">{known.map(n => <option key={n} value={n} />)}</datalist>
    {found && (found.home || found.uses.length ? <div className="fcu-found">
      {found.home ? <p>Defined in <button type="button" className="fcu-textlink" onClick={() => onOpen(found.home.file, { line: found.home.line })}>{found.home.file}, line {found.home.line}</button></p> : <p className="fcu-muted">Not defined anywhere in your project (a built-in, or a lesson still to come).</p>}
      {found.uses.length > 0 && <p>Used in {found.uses.map(u => <span key={u.file} className="fcu-use">{u.file}: {u.lines.slice(0, 8).map(line => <button key={line} type="button" className="fcu-textlink" onClick={() => onOpen(u.file, { line })}>{line}</button>)}{u.lines.length > 8 ? ` +${u.lines.length - 8}` : ''}</span>)}</p>}
    </div> : <p className="fcu-muted">No name {query.trim()} in your project.</p>)}

    <h3 className="fcu-eyebrow">Checkpoints</h3>
    {checkpoints.length ? <ul className="fcu-checkpoints">{checkpoints.map(c => <li key={c.id}>
      <span>Your code when you passed <b>{c.label}</b> <small className="fcu-muted">{new Date(c.at).toLocaleString()}</small></span>
      <button type="button" className={confirm === c.id ? 'fcu-danger' : ''} onBlur={() => setConfirm(null)} onClick={() => replace(c.id, c.files, `Restored your code from ${c.label}.`)}>{confirm === c.id ? 'Click again: replace every file' : 'Restore'}</button>
    </li>)}</ul> : <p className="fcu-muted">Each time a lesson's checks all pass, your files are kept here (the last five), so a change that breaks things can be undone.</p>}

    <h3 className="fcu-eyebrow">Move your project</h3>
    <div className="fcu-move">
      <button type="button" onClick={download}>Download project</button>
      <button type="button" onClick={() => picker.current?.click()}>Load a project…</button>
      <input ref={picker} type="file" accept=".json,.js" hidden onChange={e => { load(e.target.files?.[0]); e.target.value = '' }} />
      {confirm?.load && <button type="button" className="fcu-danger" onClick={() => { onReplace(confirm.load); setMessage(`Loaded ${confirm.from}.`); setConfirm(null) }}>Replace every file with {confirm.from}</button>}
    </div>
    {message && <p className="fcu-muted" role="status">{message}</p>}
  </div>
}
