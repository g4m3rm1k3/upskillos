// Pieces every guided stage uses.

// Content lists the right answer wherever it was easiest to write, often first. Shown in that
// order, "pick the top one" wins. This orders a list by a hash of the seed and each item's
// text: mixed, but the same on every visit.
export function shuffled(list, seed, text = x => String(x.label ?? x.text ?? x)) {
  const hash = s => {
    let h = 2166136261
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
    return h >>> 0
  }
  return list.map(x => [hash(`${seed}|${text(x)}`), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x)
}

// One question with several labelled answers; once picked, shows right or wrong and why.
export function Choice({ options, picked, onPick, why }) {
  const pickedOption = options.find(o => o.id === picked)
  return (
    <>
      <div className="db-defense-options">
        {options.map(opt => (
          <button
            key={opt.id}
            type="button"
            className={`db-defense-opt ${picked === opt.id ? (opt.correct ? 'correct' : 'wrong') : ''}`}
            aria-pressed={picked === opt.id}
            onClick={() => onPick(opt.id)}
          >
            {opt.label}
          </button>
        ))}
      </div>
      {pickedOption && why && <p className={pickedOption.correct ? 'db-text-ok' : 'db-text-err'}>{why}</p>}
    </>
  )
}

export function ResultTable({ result, caption }) {
  if (!result || !result.columns?.length) return null
  return (
    <div className="db-gcard">
      {caption && <h4>{caption}</h4>}
      <div className="db-table-scroll">
        <table className="db-result-table">
          <thead><tr>{result.columns.map(c => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>
            {result.values.map((r, i) => (
              <tr key={i}>{r.map((v, j) => <td key={j}>{v === null ? <em className="db-muted">NULL</em> : String(v)}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      {result.values.length === 0 && <p className="db-muted">No rows.</p>}
    </div>
  )
}

// A spreadsheet-like table; badCells ([row, column] pairs) are highlighted, note explains them.
export function Sheet({ sheet }) {
  if (!sheet) return null
  const bad = new Set((sheet.badCells || []).map(([r, c]) => `${r}:${c}`))
  return (
    <div className="db-gcard">
      <h4>{sheet.title}</h4>
      <div className="db-table-scroll">
        <table className="db-result-table">
          <thead><tr>{sheet.headers.map(h => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {sheet.rows.map((r, i) => (
              <tr key={i}>{r.map((c, j) => <td key={j} className={bad.has(`${i}:${j}`) ? 'db-gbad' : undefined}>{c || <em className="db-muted">(blank)</em>}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      {sheet.note && <p className="db-muted">{sheet.note}</p>}
    </div>
  )
}

export function Teach({ stage }) {
  return (
    <>
      {(stage.teach || []).map((p, i) => <p key={i} className="db-gteach">{p}</p>)}
      {stage.sheet && <Sheet sheet={stage.sheet} />}
      {stage.example && <pre className="db-gsql">{stage.example}</pre>}
      {stage.prompt && <p className="db-gprompt">{stage.prompt}</p>}
    </>
  )
}

export function Requirements({ list, title, highlight = [] }) {
  if (!list?.length) return null
  return (
    <div className="db-gcard">
      <h4>{title}</h4>
      <ul className="db-greq-list">
        {list.map(r => <li key={r.id} className={highlight.includes(r.id) ? 'db-req-new' : ''}><strong>{r.id}</strong> {r.text}</li>)}
      </ul>
    </div>
  )
}
