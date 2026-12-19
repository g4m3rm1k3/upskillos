// The stages without a database: a message from the business, sorting things into groups,
// and choosing the right answer to each of several questions.
import { MessageSquareQuote } from 'lucide-react'
import { Choice, Requirements, Sheet, Teach, shuffled } from './common.jsx'

// { kind: 'message', from, paragraphs, spreadsheet?, newRequirements?: ['R6', ...], closing? }
export function MessageStage({ stage, requirements }) {
  const fresh = requirements.filter(r => (stage.newRequirements || []).includes(r.id))
  return (
    <>
      {(stage.teach || []).map((p, i) => <p key={i} className="db-gteach">{p}</p>)}
      {(stage.messages || [{ from: stage.from, paragraphs: stage.paragraphs }]).map((m, i) => (
        <div key={i} className="db-gmsg">
          <div className="db-gmsg-from"><MessageSquareQuote size={15} /> {m.from}</div>
          {m.paragraphs.map((p, j) => <p key={j}>{p}</p>)}
        </div>
      ))}
      {stage.spreadsheet && <Sheet sheet={stage.spreadsheet} />}
      {fresh.length > 0 && <Requirements list={fresh} title={stage.requirementsTitle || 'New requirements'} highlight={stage.newRequirements} />}
      {stage.closing && <p className="db-gclosing">{stage.closing}</p>}
    </>
  )
}

// { kind: 'classify', prompt, categories: [{ id, label }], items: [{ id, text, correct, why }], wrongHint }
export function ClassifyStage({ stage, answers, save }) {
  const picks = answers.picks || {}
  const pick = (itemId, cat) => {
    const next = { ...picks, [itemId]: cat }
    save({ picks: next, done: stage.items.every(it => next[it.id] === it.correct) })
  }
  return (
    <>
      <Teach stage={stage} />
      <div className={stage.compact ? 'db-gwords' : 'db-gstack'}>
        {stage.items.map(it => {
          const picked = picks[it.id]
          return (
            <div key={it.id} className="db-gcard">
              <p className="db-gquote">{stage.quoted ? `“${it.text}”` : <strong>{it.text}</strong>}</p>
              <Choice
                options={stage.categories.map(c => ({ id: c.id, label: c.label, correct: c.id === it.correct }))}
                picked={picked}
                onPick={cat => pick(it.id, cat)}
                why={picked === it.correct ? it.why : (it.hint || stage.wrongHint)}
              />
            </div>
          )
        })}
      </div>
      {answers.done && stage.closing && <p className="db-gclosing">{stage.closing}</p>}
    </>
  )
}

// { kind: 'choose', prompt, items: [{ id, quote?, question?, req?, options: [{ text, correct, why }] }],
//   showRequirements?: 'Requirements, version 2' }
export function ChooseStage({ stage, answers, save, requirements }) {
  const picks = answers.picks || {}
  const pick = (itemId, idx) => {
    const next = { ...picks, [itemId]: idx }
    save({ picks: next, done: stage.items.every(it => it.options[next[it.id]]?.correct) })
  }
  const gained = stage.items.filter(it => it.req && it.options[picks[it.id]]?.correct).map(it => it.req)
  return (
    <>
      <Teach stage={stage} />
      {stage.items.map(it => {
        const picked = picks[it.id]
        return (
          <div key={it.id} className="db-gcard">
            {it.quote && <p className="db-gquote">“{it.quote}”</p>}
            {it.question && <p className="db-gquote"><strong>{it.question}</strong></p>}
            {it.code && <pre className="db-gsql">{it.code}</pre>}
            <Choice
              options={shuffled(it.options.map((o, i) => ({ id: i, label: o.text, correct: o.correct })), `${stage.id}/${it.id}`)}
              picked={picked}
              onPick={i => pick(it.id, i)}
              why={picked !== undefined ? it.options[picked].why : null}
            />
          </div>
        )
      })}
      {stage.showRequirements && (
        <Requirements list={requirements.filter(r => gained.includes(r.id))} title={stage.showRequirements} highlight={gained} />
      )}
      {answers.done && stage.closing && <p className="db-gclosing">{stage.closing}</p>}
    </>
  )
}
