// Normalization worked out from the given functional dependencies, one problem at a time:
// pick the key (the closure shows what a set of columns decides), then say what decides each
// other column and which normal form that breaks, then the split follows. Nothing is a pick
// from a list of statements: every answer is checked against what the dependencies imply.
//
// { kind: 'fd', teach, problems: [{ id, title, note, columns, rows, fds: ['a → b'], names: { 'a': 'Table' },
//   worked?: true, reasoning?: [..] }] }
import { useMemo } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'
import {
  VERDICTS, checkKey, closure, candidateKeys, decompose, determinantOf, parseFds, setLabel, verdictHint, verdictOf,
} from '../../../db-shared/fd.js'
import { Teach } from './common.jsx'

export function solveProblem(p) {
  const fds = parseFds(p.fds)
  const key = candidateKeys(p.columns, fds)[0]
  const deps = {}
  for (const col of p.columns.filter(c => !key.includes(c))) deps[col] = { det: determinantOf(col, fds).join(','), verdict: verdictOf(col, key, fds) }
  return { fds, key, deps }
}

export function isProblemSolved(p, a = {}) {
  if (p.worked) return true
  const { fds, deps } = solveProblem(p)
  if (!a.key || checkKey(a.key, p.columns, fds)) return false
  return Object.entries(deps).every(([col, d]) => a.deps?.[col]?.det === d.det && a.deps?.[col]?.verdict === d.verdict)
}

export function FdStage({ stage, answers, save }) {
  const at = Math.min(answers.at || 0, stage.problems.length - 1)
  const problem = stage.problems[at]
  const all = answers.problems || {}
  const mine = problem.worked ? workedAnswers(problem) : (all[problem.id] || {})

  function update(patch) {
    const problems = { ...all, [problem.id]: { ...mine, ...patch } }
    save({ problems, done: stage.problems.every(p => isProblemSolved(p, problems[p.id])) })
  }

  return (
    <>
      <Teach stage={stage} />
      <div className="db-subtabs" role="tablist" aria-label="Problems">
        {stage.problems.map((p, i) => (
          <button
            key={p.id} type="button" role="tab" aria-selected={i === at}
            className={i === at ? 'active' : ''}
            onClick={() => save({ at: i })}
          >
            {isProblemSolved(p, all[p.id]) && <CheckCircle2 size={13} />} {p.title}
          </button>
        ))}
      </div>
      <Problem key={problem.id} problem={problem} answers={mine} update={update} />
      {!problem.worked && isProblemSolved(problem, mine) && at < stage.problems.length - 1 && (
        <button type="button" className="db-btn-primary" onClick={() => save({ at: at + 1 })}>Next problem: {stage.problems[at + 1].title}</button>
      )}
      {answers.done && stage.closing && <p className="db-gclosing">{stage.closing}</p>}
    </>
  )
}

function workedAnswers(p) {
  const { key, deps } = solveProblem(p)
  return { key, keyChecked: true, deps }
}

function Problem({ problem, answers, update }) {
  const { fds, key: trueKey } = useMemo(() => solveProblem(problem), [problem])
  const locked = Boolean(problem.worked)
  const picked = answers.key || []
  const reach = closure(picked, fds)
  const keyProblem = answers.keyChecked ? checkKey(picked, problem.columns, fds) : undefined
  const keyRight = answers.keyChecked && keyProblem === null
  const determinants = [...new Map(fds.map(f => [f.from.join(','), f.from])).values()]

  const toggle = col => {
    if (locked) return
    const next = picked.includes(col) ? picked.filter(c => c !== col) : problem.columns.filter(c => c === col || picked.includes(c))
    update({ key: next, keyChecked: false, deps: {} })
  }
  const setDep = (col, patch) => update({ deps: { ...answers.deps, [col]: { ...answers.deps?.[col], ...patch } } })
  const nonKey = problem.columns.filter(c => !trueKey.includes(c))
  const depsRight = keyRight && nonKey.every(c => {
    const a = answers.deps?.[c]
    return a?.det === determinantOf(c, fds).join(',') && a?.verdict === verdictOf(c, trueKey, fds)
  })

  return (
    <div className="db-gcard db-gfd">
      <h4>{problem.title}{problem.worked && <span className="db-gbadge">worked example</span>}</h4>
      {problem.note && <p className="db-muted">{problem.note}</p>}
      <div className="db-table-scroll">
        <table className="db-result-table">
          <thead><tr>{problem.columns.map(c => (
            <th key={c} className={`${picked.includes(c) ? 'db-gfd-key' : ''} ${picked.length && reach.has(c) ? 'db-gfd-reached' : ''}`}>{c}</th>
          ))}</tr></thead>
          <tbody>{problem.rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{v === '' ? <em className="db-muted">(blank)</em> : v}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <h5 className="db-gfd-label">Functional dependencies (given)</h5>
      <ul className="db-gfd-list">{problem.fds.map(f => <li key={f}>{f}</li>)}</ul>

      <h5 className="db-gfd-label">1 · The candidate key</h5>
      <p className="db-muted">Click columns to build a set. The headers light up for every column your set decides, following the arrows. A key decides them all, with nothing spare.</p>
      <div className="db-gchips">
        {problem.columns.map(c => (
          <button key={c} type="button" disabled={locked} aria-pressed={picked.includes(c)}
            className={`db-gchip ${picked.includes(c) ? 'on' : ''}`} onClick={() => toggle(c)}>{c}</button>
        ))}
      </div>
      {picked.length > 0 && (
        <p className="db-muted">{setLabel(picked)} decides {reach.size} of {problem.columns.length} columns{reach.size < problem.columns.length ? `; not ${problem.columns.filter(c => !reach.has(c)).join(', ')}` : ''}.</p>
      )}
      {!locked && <button type="button" className="db-btn-primary" disabled={!picked.length} onClick={() => update({ keyChecked: true })}>Check the key</button>}
      {keyProblem && <p className="db-text-err"><XCircle size={14} style={{ verticalAlign: -2 }} /> {keyProblem}</p>}
      {keyRight && <p className="db-text-ok"><CheckCircle2 size={14} style={{ verticalAlign: -2 }} /> Key: {setLabel(picked)}. {picked.length > 1 ? 'A composite key, so 2NF has something to check.' : 'A single column, so no column can depend on part of it: 2NF holds already.'}</p>}

      {keyRight && (
        <>
          <h5 className="db-gfd-label">2 · What decides each other column?</h5>
          <p className="db-muted">Find the arrow that reaches the column. Then ask: is its left side the whole key, part of the key, or a column outside the key?</p>
          <div className="db-gstack">
            {nonKey.map(col => {
              const a = answers.deps?.[col] || {}
              const detRight = a.det === determinantOf(col, fds).join(',')
              const verdict = verdictOf(col, trueKey, fds)
              return (
                <div key={col} className="db-gfd-row">
                  <code>{col}</code>
                  <label className="db-gfd-det">decided by{' '}
                    <select aria-label={`${col} is decided by`} disabled={locked} value={a.det || ''} onChange={e => setDep(col, { det: e.target.value })}>
                      <option value="">choose…</option>
                      {determinants.map(d => <option key={d.join(',')} value={d.join(',')}>{setLabel(d)}</option>)}
                    </select>
                  </label>
                  <div className="db-gfd-verdicts" role="group" aria-label={`${col}: which normal form`}>
                    {VERDICTS.map(v => (
                      <button key={v.id} type="button" disabled={locked || !a.det} aria-pressed={a.verdict === v.id}
                        className={`db-gflag ${a.verdict === v.id ? 'on' : ''}`} onClick={() => setDep(col, { verdict: v.id })}>{v.label}</button>
                    ))}
                  </div>
                  {a.det && !detRight && <p className="db-text-err">No arrow from {setLabel(a.det.split(','))} reaches {col}. Find {col} on the right of an arrow.</p>}
                  {a.det && detRight && a.verdict && a.verdict !== verdict && <p className="db-text-err">{verdictHint(col, trueKey, fds)}</p>}
                  {detRight && a.verdict === verdict && !locked && <p className="db-text-ok">{verdictHint(col, trueKey, fds)}</p>}
                </div>
              )
            })}
          </div>
        </>
      )}

      {depsRight && <Split problem={problem} fds={fds} keyCols={trueKey} />}
      {problem.reasoning && (
        <div className="db-gfd-reasoning">{problem.reasoning.map((r, i) => <p key={i}>{r}</p>)}</div>
      )}
    </div>
  )
}

function Split({ problem, fds, keyCols }) {
  const tables = decompose(problem.columns, keyCols, fds)
  const broken = problem.columns.filter(c => !keyCols.includes(c) && verdictOf(c, keyCols, fds) !== 'whole')
  return (
    <>
      <h5 className="db-gfd-label">3 · The split</h5>
      {broken.length === 0
        ? <p className="db-text-ok">Every column depends on the key, the whole key and nothing but the key. Already in 3NF: no split needed.</p>
        : <p className="db-muted">Each column that broke a rule moves to a table keyed by what decides it; the original keeps only a foreign key to that table.</p>}
      {broken.length > 0 && (
        <pre className="db-gsql">{tables.map(t => {
          const cols = t.columns.map(c => `${c}${t.key.includes(c) && t.key.length === 1 ? ' PK' : ''}${t.foreign.includes(c) ? ' FK' : ''}`)
          return `${problem.names?.[t.key.join(',')] || setLabel(t.key)}(${cols.join(', ')})${t.key.length > 1 ? `   -- PK ${setLabel(t.key)}` : ''}`
        }).join('\n')}</pre>
      )}
    </>
  )
}
