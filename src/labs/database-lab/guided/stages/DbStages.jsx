// The stages that work on the real database: build tables, write SQL, predict what the
// database will do, and attack a query with SQL injection. Each starts from `base`: the
// sprint's starting database plus what the learner built in earlier stages.
import { useEffect, useState } from 'react'
import { CheckCircle2, Database, Lightbulb, Play, XCircle } from 'lucide-react'
import GuidedTableBuilder from '../GuidedTableBuilder.jsx'
import { checkTable, createTableSql } from '../tableDesign.js'
import { lastResult } from '../sqlChecks.js'
import { Requirements, ResultTable, Teach, shuffled } from './common.jsx'

// { kind: 'build', prompt, tables: [{ design, pool }], keys: { customers: 'customer_id', ... } }
export function BuildStage({ stage, answers, save, requirements, db, base }) {
  const builtAll = answers.built || {}
  const [current, setCurrent] = useState(0)
  const fkTargets = Object.keys(stage.keys || {})
  const checkAll = () => stage.tables.map(t => ({ table: t.design.name, list: checkTable(t.design, builtAll[t.design.name] || [], requirements) }))
  // A table already created (say, before a reload) shows its passed check and the created state again.
  const [problems, setProblems] = useState(() => (answers.done ? checkAll() : null))
  const sqlFor = t => createTableSql(t.design, builtAll[t.design.name] || [], stage.keys)

  useEffect(() => { db.reset(answers.applied ? `${base}\n${answers.applied}` : base) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const edit = (name, built) => {
    save({ built: { ...builtAll, [name]: built }, applied: null, done: false })
    setProblems(null)
  }
  const check = () => setProblems(checkAll())
  const allRight = problems && problems.every(p => p.list.length === 0)
  const create = async () => {
    const sql = stage.tables.map(sqlFor).join('\n\n')
    const res = await db.reset(`${base}\n${sql}`)
    if (res?.ok) save({ applied: sql, done: true })
    else setProblems([{ table: 'database', list: [{ message: res?.error?.title || 'The database refused this SQL.' }] }])
  }
  const t = stage.tables[current]

  return (
    <>
      <Teach stage={stage} />
      <Requirements list={requirements.filter(r => (stage.showRequirements || []).includes(r.id))} title="The requirements this table must meet" />
      {stage.tables.length > 1 && (
        <div className="db-subtabs" role="tablist">
          {stage.tables.map((tb, i) => (
            <button key={tb.design.name} type="button" role="tab" aria-selected={i === current} className={i === current ? 'active' : ''} onClick={() => setCurrent(i)}>
              {tb.design.name}
            </button>
          ))}
        </div>
      )}
      <GuidedTableBuilder
        key={t.design.name}
        design={t.design}
        pool={t.pool}
        built={builtAll[t.design.name] || []}
        onChange={built => edit(t.design.name, built)}
        keys={stage.keys || {}}
        fkTargets={fkTargets.filter(name => name !== t.design.name)}
      />
      <div className="db-btn-row">
        <button type="button" className="db-btn-primary" onClick={check}>Check against the requirements</button>
        {allRight && (
          <button type="button" className="db-btn-accent" onClick={create} disabled={Boolean(answers.done)}>
            <Database size={14} /> {answers.done ? 'Created in the database' : 'Create it in the database'}
          </button>
        )}
      </div>
      {problems && problems.map(p => p.list.length > 0 && (
        <div key={p.table}>
          {stage.tables.length > 1 && <h4 className="db-gproblems-head">{p.table}</h4>}
          <ul className="db-gproblems" aria-label={`Problems in ${p.table}`}>
            {p.list.map((x, i) => <li key={i}><XCircle size={14} /> {x.message}</li>)}
          </ul>
        </div>
      ))}
      {allRight && <p className="db-text-ok"><CheckCircle2 size={14} style={{ verticalAlign: -2 }} /> Every column and every flag traces back to a requirement.</p>}
    </>
  )
}

// { kind: 'sql', prompt, starter, hints: [...], solution, checks: async ({ db, result }) => [{ label, pass, why }] }
export function SqlStage({ stage, answers, save, db, base, onRescue }) {
  const code = typeof answers.code === 'string' ? answers.code : stage.starter
  const [run, setRun] = useState(null)
  const [checks, setChecks] = useState(null)
  const [hintsShown, setHintsShown] = useState(0)

  useEffect(() => { db.reset(base) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function runIt() {
    const res = await db.reset(`${base}\n${code}`)
    setRun(res)
    if (!res?.ok) {
      setChecks(null)
      save({ code, done: false, applied: null })
      return
    }
    const list = await stage.checks({ db: db.handle(), result: res })
    setChecks(list)
    const pass = list.every(c => c.pass)
    save({ code, done: pass, applied: pass ? code : null })
  }

  return (
    <>
      <Teach stage={stage} />
      <textarea
        className="db-gsql-editor"
        aria-label="Your SQL"
        spellCheck={false}
        value={code}
        onChange={e => save({ code: e.target.value, done: false, applied: null })}
        rows={Math.min(24, Math.max(8, code.split('\n').length + 1))}
      />
      <div className="db-btn-row">
        <button type="button" className="db-btn-primary" onClick={runIt}><Play size={14} /> Run and check</button>
        {hintsShown < (stage.hints || []).length && (
          <button type="button" className="db-btn-ghost" onClick={() => setHintsShown(h => h + 1)}><Lightbulb size={14} /> Hint</button>
        )}
        {hintsShown >= (stage.hints || []).length && stage.solution && (
          <button type="button" className="db-btn-ghost" onClick={() => { save({ code: stage.solution, done: false, applied: null }); onRescue?.() }}>
            Show me the answer
          </button>
        )}
      </div>
      {(stage.hints || []).slice(0, hintsShown).map((h, i) => <p key={i} className="db-ghint"><Lightbulb size={13} /> {h}</p>)}
      {run && !run.ok && (
        <div className="db-gproblems">
          <p className="db-text-err"><XCircle size={14} style={{ verticalAlign: -2 }} /> {run.error?.title}</p>
          {run.error?.hint && <p className="db-muted">{run.error.hint}</p>}
          {run.failedSql && <pre className="db-gsql">{run.failedSql}</pre>}
        </div>
      )}
      {run?.ok && <ResultTable result={lastResult(run)} caption="What your SQL returned" />}
      {checks && (
        <ul className="db-gchecks">
          {checks.map((c, i) => (
            <li key={i} className={c.pass ? 'db-text-ok' : 'db-text-err'}>
              {c.pass ? <CheckCircle2 size={14} /> : <XCircle size={14} />} <strong>{c.label}</strong>{c.why ? ` ${c.why}` : ''}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

// { kind: 'prove', prompt, attempts: [...], show? }
// An attempt either asks "accepted or refused?" ({ sql, expect }) or asks a question about what
// the database holds afterwards ({ sql, question, options: [{ id, label }], answer, show }).
export function ProveStage({ stage, answers, save, db, base }) {
  const [predictions, setPredictions] = useState({})
  const [results, setResults] = useState({})
  const [ready, setReady] = useState(false)

  useEffect(() => {
    Promise.resolve(db.reset(base)).then(() => setReady(true))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function runAttempt(i) {
    const a = stage.attempts[i]
    const res = await db.run(a.sql)
    if (a.after) await db.run(a.after)
    const shown = a.show ? lastResult(await db.run(a.show)) : null
    const next = { ...results, [i]: { outcome: res?.ok ? 'accepted' : 'refused', error: res?.error?.raw, shown } }
    setResults(next)
    if (stage.attempts.every((_, j) => next[j])) save({ done: true })
  }

  return (
    <>
      <Teach stage={stage} />
      {stage.attempts.map((a, i) => {
        const predicted = predictions[i]
        const result = results[i]
        const options = a.options ? shuffled(a.options, `${stage.id}/${i}`) : [{ id: 'accepted', label: 'Accepted' }, { id: 'refused', label: 'Refused' }]
        const right = a.options ? a.answer : a.expect
        const actual = a.options ? a.answer : result?.outcome
        return (
          <div key={i} className="db-gcard">
            <p className="db-gquote"><strong>{a.label}</strong></p>
            <pre className="db-gsql">{a.sql}{a.after ? `\n${a.after}` : ''}</pre>
            {a.question && <p className="db-gquote">{a.question}</p>}
            <div className="db-btn-row">
              {options.map(o => (
                <button key={o.id} type="button" className={`db-defense-opt ${predicted === o.id ? 'picked' : ''}`} aria-pressed={predicted === o.id} disabled={Boolean(result)} onClick={() => setPredictions(p => ({ ...p, [i]: o.id }))}>
                  {a.options ? o.label : `I predict: ${o.label.toLowerCase()}`}
                </button>
              ))}
              <button type="button" className="db-btn-primary" disabled={!ready || !predicted || Boolean(result) || (i > 0 && !results[i - 1])} onClick={() => runAttempt(i)}>
                Run it
              </button>
            </div>
            {result && (
              <>
                <p className={predicted === right ? 'db-text-ok' : 'db-text-err'}>
                  {predicted === right ? <CheckCircle2 size={14} style={{ verticalAlign: -2 }} /> : <XCircle size={14} style={{ verticalAlign: -2 }} />}{' '}
                  {a.options
                    ? `${options.find(o => o.id === actual)?.label}. `
                    : `The database ${result.outcome} it${result.error ? ` (${result.error})` : ''}. `}
                  {a.why}
                </p>
                <ResultTable result={result.shown} caption={a.show} />
              </>
            )}
          </div>
        )
      })}
      {answers.done && stage.closing && <p className="db-gclosing">{stage.closing}</p>}
    </>
  )
}

// { kind: 'injection', prompt, template: "SELECT ... WHERE email = '{input}'", paramSql: '... WHERE email = ?',
//   safeInput, attackInput, steps text }
export function InjectionStage({ stage, answers, save, db, base }) {
  const [input, setInput] = useState(stage.safeInput)
  const [mode, setMode] = useState('glued')
  const [result, setResult] = useState(null)
  const seen = answers.seen || {}

  useEffect(() => { db.reset(base) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const gluedSql = stage.template.replace('{input}', input)
  async function search() {
    const res = mode === 'glued' ? await db.run(gluedSql) : await db.query(stage.paramSql, [input])
    setResult(res)
    const attack = input === stage.attackInput
    const nextSeen = { ...seen, [`${mode}-${attack ? 'attack' : 'safe'}`]: true }
    save({ seen: nextSeen, done: Boolean(nextSeen['glued-attack'] && nextSeen['param-attack']) })
  }

  return (
    <>
      <Teach stage={stage} />
      <div className="db-gcard">
        <h4>The search box</h4>
        <div className="db-btn-row">
          <input className="db-sqli-input" aria-label="Search by email" value={input} onChange={e => setInput(e.target.value)} />
          <button type="button" className="db-btn-ghost" onClick={() => setInput(stage.attackInput)}>Type the attack</button>
        </div>
        <div className="db-subtabs" role="tablist">
          <button type="button" role="tab" aria-selected={mode === 'glued'} className={mode === 'glued' ? 'active' : ''} onClick={() => setMode('glued')}>Glue the text into the SQL</button>
          <button type="button" role="tab" aria-selected={mode === 'param'} className={mode === 'param' ? 'active' : ''} onClick={() => setMode('param')}>Send it as a parameter</button>
        </div>
        <pre className="db-gsql">{mode === 'glued' ? gluedSql : `${stage.paramSql}\n-- parameter 1: ${JSON.stringify(input)}`}</pre>
        <button type="button" className="db-btn-primary" onClick={search}><Play size={14} /> Search</button>
      </div>
      {result && !result.ok && <p className="db-text-err">{result.error?.title}</p>}
      {result?.ok && <ResultTable result={lastResult(result) || { columns: ['(no rows)'], values: [] }} caption="What the search returned" />}
      <ul className="db-gchecks">
        {stage.steps.map(s => (
          <li key={s.id} className={seen[s.id] ? 'db-text-ok' : 'db-muted'}>{seen[s.id] ? <CheckCircle2 size={14} /> : '○'} {s.text}</li>
        ))}
      </ul>
      {answers.done && stage.closing && <p className="db-gclosing">{stage.closing}</p>}
    </>
  )
}

