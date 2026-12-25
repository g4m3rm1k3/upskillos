// The calculator's Logic and Networks pages (1.7 and 1.8). Each one sends what the learner typed to
// the sandbox, where their own logic and graph functions (Modules 38 and 45) do all the work.
import { useEffect, useRef } from 'react'
import { PICTURE } from './runner-core.js'
import { runInSandbox } from './sandbox.js'
import { fmtNumber } from './values.jsx'
import { useSandboxJob } from './WorkshopPages.jsx'
import { LOGIC_EXAMPLES, LOGIC_START, NETWORK_EXAMPLES, NETWORK_MODES, NETWORK_START, logicCall, networkCall, networkPicture, readNetwork } from './discrete-pages.js'

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const truth = v => <span className={v ? 'gr-lg-t' : 'gr-lg-f'}>{v ? 'T' : 'F'}</span>

export function LogicPage({ source, calc, update }) {
  const setup = { ...LOGIC_START, ...calc.logic }
  const set = patch => update({ logic: { ...setup, ...patch } })
  const [out, busy] = useSandboxJob(() => runInSandbox(source, [logicCall(setup)]), [source, setup.formulas, setup.conclusion], 250)
  const result = out?.results?.[0]
  const data = result?.ok ? result.value : null
  const failed = out?.error || (result && !result.ok ? result.error : null)
  const texts = setup.formulas.split('\n').map(s => s.trim()).filter(Boolean)
  const goal = setup.conclusion.trim()
  const headers = goal ? [...texts, goal] : texts
  const example = LOGIC_EXAMPLES.find(e => e.formulas === setup.formulas && e.conclusion === setup.conclusion)
  const table = data && !data.errors.length ? data : null
  const premisesHold = row => row.values.slice(0, table.count).every(Boolean)
  const mark = row => goal ? (premisesHold(row) ? (row.values.at(-1) ? 'gr-lg-ok' : 'gr-lg-bad') : '')
    : table?.equivalent !== null && texts.length === 2 && row.values[0] !== row.values[1] ? 'gr-lg-bad' : ''
  const bad = table ? table.rows.filter(r => mark(r) === 'gr-lg-bad').length : 0
  const verdict = !table ? null
    : goal ? (table.valid ? { good: true, title: 'Valid', say: 'In every row where all the premises are true, the conclusion is true too.' }
      : { good: false, title: 'Invalid', say: `${plural(bad, 'row')} make${bad === 1 ? 's' : ''} every premise true and the conclusion false: a counterexample, marked in the table.` })
      : table.equivalent === true ? { good: true, title: 'Equivalent', say: 'The two formulas agree in every row.' }
        : table.equivalent === false ? { good: false, title: 'Not equivalent', say: `They disagree in ${plural(bad, 'row')}, marked in the table.` }
          : null
  const cell = i => [i === 0 && 'gr-lg-first', i === texts.length && 'gr-lg-goal'].filter(Boolean).join(' ')
  const where = at => at < 0 ? '' : at < texts.length ? `Line ${at + 1}: ` : 'Conclusion: '
  return <div className="gr-graphs-page">
    <aside className="gr-fn-list" aria-label="Logic formulas">
      <div className="gr-ws-presets" role="group" aria-label="Examples">
        {LOGIC_EXAMPLES.map(e => <button key={e.label} type="button" aria-pressed={example === e} onClick={() => update({ logic: { formulas: e.formulas, conclusion: e.conclusion } })}>{e.label}</button>)}
      </div>
      {example && <p className="gr-muted">{example.note}</p>}
      <label className="gr-ws-text"><span className="gr-eyebrow">Premises or formulas, one per line</span>
        <textarea value={setup.formulas} onChange={e => set({ formulas: e.target.value })} spellCheck={false} rows={5} aria-describedby="gr-lg-help" /></label>
      <label className="gr-ws-text"><span className="gr-eyebrow">Conclusion (leave empty to compare formulas)</span>
        <input value={setup.conclusion} onChange={e => set({ conclusion: e.target.value })} spellCheck={false} placeholder="for example  q" /></label>
      <p className="gr-muted" id="gr-lg-help">Single letters or words for statements, joined by <code>not</code>, <code>and</code>, <code>or</code>, <code>-&gt;</code> (if … then) and <code>&lt;-&gt;</code> (if and only if), with brackets. <code>&amp;</code> and <code>|</code> are not used.</p>
      {data?.errors?.length > 0 && <ul className="gr-ws-problems" role="alert">{data.errors.map((p, i) => <li key={i}>{where(p.at)}{p.message}</li>)}</ul>}
      {failed && <p className="gr-error-text" role="alert">{failed}</p>}
      {table && <><span className="gr-eyebrow">Each formula on its own</span>
        <ul className="gr-ws-list">{headers.map((h, i) => <li key={i}><strong>{i === texts.length ? '∴ ' : ''}{h}</strong><span>{table.kinds[i]}</span></li>)}</ul></>}
    </aside>
    <div className="gr-graph-area gr-ws-steps-area">
      <h3 className="gr-ws-heading">Truth table{table ? ` · ${plural(table.rows.length, 'row')}` : ''}</h3>
      {verdict && <div className={`gr-lg-verdict ${verdict.good ? 'gr-lg-verdict-good' : 'gr-lg-verdict-bad'}`} aria-live="polite"><strong>{verdict.title}</strong><span>{verdict.say}</span></div>}
      {table ? <div className="gr-lg-scroll"><table className="gr-lg-table">
        <thead><tr>{table.names.map(n => <th key={n} scope="col" className="gr-lg-letter">{n}</th>)}{headers.map((h, i) => <th key={i} scope="col" className={cell(i)}>{i === texts.length ? '∴ ' : ''}{h}</th>)}</tr></thead>
        <tbody>{table.rows.map((row, i) => <tr key={i} className={mark(row)}>
          {row.letters.map((v, j) => <td key={j} className="gr-lg-letter">{truth(v)}</td>)}
          {row.values.map((v, j) => <td key={j} className={cell(j)}>{truth(v)}</td>)}
        </tr>)}</tbody>
      </table></div> : <div className="gr-ws-empty gr-lg-empty">{busy ? 'Working…' : 'Type a formula to see its truth table.'}</div>}
      <p className="gr-muted">The rows come from your truthRows; each value is your evalLogic on the tree your parseLogic built. The verdicts come from your logicKind, equivalent and counterexample.</p>
    </div>
  </div>
}

const num = v => fmtNumber(Number(Number(v).toPrecision(6)))

function eulerSay(facts) {
  const odd = Object.values(facts.degrees).filter(d => d % 2).length
  if (facts.euler === 'circuit') return 'Every degree is even: one walk can cross each edge exactly once and come home (an Euler circuit).'
  if (facts.euler === 'path') return 'Exactly two nodes have odd degree: an Euler path crosses every edge once, starting at one and ending at the other.'
  if (facts.pieces.length > 1) return 'The network is in separate pieces, so no single walk covers every edge.'
  return `${plural(odd, 'node')} with odd degree: no walk crosses every edge exactly once.`
}

export function NetworkPage({ source, calc, update, colors }) {
  const setup = { ...NETWORK_START, ...calc.network }
  const set = patch => update({ network: { ...setup, ...patch } })
  const read = readNetwork(setup.text)
  const ready = read.nodes.length > 0 && !read.errors.length
  const start = read.nodes.includes(setup.start) ? setup.start : read.nodes[0]
  const canvas = useRef(null)
  const [out, busy] = useSandboxJob(() => ready ? runInSandbox(source, [networkCall(read.text, start)], { picture: networkPicture(read.text, start, setup.mode), colors }) : Promise.resolve(null), [source, read.text, start, setup.mode, colors, ready])
  useEffect(() => {
    const bitmap = out?.bitmap, target = canvas.current
    if (bitmap && target) { target.getContext('2d').drawImage(bitmap, 0, 0, target.width, target.height); bitmap.close?.() }
  }, [out])
  const result = out?.results?.[0]
  const facts = ready && result?.ok ? result.value : null
  const failed = out?.error || out?.pictureError || (result && !result.ok ? result.error : null)
  const example = NETWORK_EXAMPLES.find(e => e.setup.text === setup.text && e.setup.mode === setup.mode)
  const byNode = (values, show) => <ul className="gr-ws-list">{facts.nodes.map(v => <li key={v}><strong>{v}</strong><span>{show(values[v], v)}</span></li>)}</ul>
  const modeLabel = NETWORK_MODES.find(m => m[0] === setup.mode)?.[1]
  return <div className="gr-graphs-page">
    <aside className="gr-fn-list" aria-label="Network">
      <div className="gr-ws-presets" role="group" aria-label="Examples">
        {NETWORK_EXAMPLES.map(e => <button key={e.label} type="button" aria-pressed={example === e} onClick={() => update({ network: { ...e.setup } })}>{e.label}</button>)}
      </div>
      {example && <p className="gr-muted">{example.note}</p>}
      <label className="gr-ws-text"><span className="gr-eyebrow">Edges, one per line or separated by commas</span>
        <textarea value={setup.text} onChange={e => set({ text: e.target.value })} spellCheck={false} rows={7} aria-describedby="gr-net-help" /></label>
      <p className="gr-muted" id="gr-net-help"><code>A-B</code> joins A and B · <code>A-B 4</code> gives the edge length 4 · a name on its own adds a node with no edges · repeat an edge for parallel bridges.</p>
      {read.errors.length > 0 && <ul className="gr-ws-problems" role="alert">{read.errors.map((p, i) => <li key={i}>{p.line ? `Line ${p.line}: ` : ''}{p.message}</li>)}</ul>}
      <label className="gr-ws-select"><span>Show</span>
        <select value={setup.mode} onChange={e => set({ mode: e.target.value })}>{NETWORK_MODES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      {(setup.mode === 'dijkstra' || setup.mode === 'bfs') && read.nodes.length > 0 && <label className="gr-ws-select"><span>Start from</span>
        <select value={start} onChange={e => set({ start: e.target.value })}>{read.nodes.map(v => <option key={v} value={v}>{v}</option>)}</select></label>}
      {read.negative && setup.mode === 'dijkstra' && <p className="gr-error-text" role="alert">Dijkstra assumes no edge is negative: with a negative length its distances can be wrong.</p>}
      {facts && <div className="gr-ws-facts" aria-live="polite">
        <div><strong>Network</strong>{plural(facts.nodes.length, 'node')} · {plural(facts.edges, 'edge')} · {plural(facts.pieces.length, 'piece')}</div>
        {setup.mode === 'dijkstra' && <div><strong>Shortest distance from {facts.start}</strong>{byNode(facts.dist, d => d === null ? 'no route' : num(d))}</div>}
        {setup.mode === 'bfs' && <div><strong>Fewest hops from {facts.start}</strong>{byNode(facts.hops, h => h === undefined ? 'unreachable' : h)}</div>}
        {setup.mode === 'kruskal' && <div><strong>Cheapest {facts.pieces.length > 1 ? 'forest' : 'spanning tree'}: total {num(facts.treeWeight)}</strong>
          <ul className="gr-ws-list">{facts.tree.map(e => <li key={e}><span>{e}</span></li>)}</ul></div>}
        {setup.mode === 'colour' && <div><strong>{plural(facts.colours, 'colour')} used</strong>{byNode(facts.colour, c => `colour ${c}`)}</div>}
        {setup.mode === 'degree' && <div><strong>Degrees</strong>{byNode(facts.degrees, d => d)}<span className="gr-ws-note">{eulerSay(facts)}</span></div>}
      </div>}
    </aside>
    <div className="gr-graph-area">
      {ready ? <canvas ref={canvas} width={PICTURE.width * 2} height={PICTURE.height * 2} className="gr-graph-canvas gr-still" role="img" aria-label={`Network of ${plural(read.nodes.length, 'node')}, showing ${modeLabel}.`} />
        : <div className="gr-ws-empty" style={{ aspectRatio: `${PICTURE.width} / ${PICTURE.height}` }}>{busy ? 'Working…' : 'Type some edges, such as A-B 4, to draw a network.'}</div>}
      {failed && <p className="gr-feedback gr-error" role="alert">{failed}</p>}
      <p className="gr-muted">Drawn from your graphFrom; the highlights come from your {{ dijkstra: 'dijkstra', bfs: 'bfs', kruskal: 'kruskal and its union-find', colour: 'colourGraph', degree: 'degrees and eulerKind' }[setup.mode]}.</p>
    </div>
  </div>
}
