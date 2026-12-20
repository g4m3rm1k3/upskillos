// Practice to mastery: short cases, one at a time, until enough are right in a row.
//
// { kind: 'practice', teach, prompt?, need?: 4, rounds: [round] }
// A round is one small case and one kind of answer:
//   { id, type: 'choose', case?, sheet?, question, options: [{ text, correct, why }] }
//   { id, type: 'sort', case?, question, categories: [{ id, label }], items: [{ id, text, correct, why }] }
//   { id, type: 'crud', case?, question?, things: ['Member', ...], steps: [{ id, text, crud: { Member: 'CR' } }] }
// A wrong answer explains itself, resets the run, and its case comes back three cases later.
// When the cases run out before the run is long enough, they come round again in a new order.
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react'
import { Choice, Sheet, Teach, shuffled } from './common.jsx'

const LETTERS = ['C', 'R', 'U', 'D']
const LETTER_WORD = { C: 'creates', R: 'reads', U: 'changes', D: 'deletes' }
export const needOf = stage => Math.min(stage.need ?? 4, stage.rounds.length)
const letters = s => LETTERS.filter(x => String(s || '').includes(x)).join('')

// Whether the learner's picks answer the round. picks: choose → option index; sort → { itemId: cat };
// crud → { stepId: { thing: 'CR' } }.
export function isRight(round, picks) {
  if (picks === undefined || picks === null) return false
  if (round.type === 'choose') return Boolean(round.options[picks]?.correct)
  if (round.type === 'sort') return round.items.every(it => picks[it.id] === it.correct)
  if (round.type === 'crud') return round.steps.every(st => round.things.every(th => letters(picks[st.id]?.[th]) === letters(st.crud[th])))
  return false
}

// The order cases are served in: each pass is a fresh shuffle, so a repeat pass isn't memorised.
export const passOrder = (stage, pass) => shuffled(stage.rounds.map(r => r.id), `${stage.id}#${pass}`, x => x)

// The state after the current case is checked: the run grows or restarts, a missed case is queued again.
export function afterCheck(stage, state, right) {
  const queue = [...state.queue]
  const id = queue.shift()
  if (!right) queue.splice(Math.min(3, queue.length), 0, id)
  const streak = right ? state.streak + 1 : 0
  return { ...state, queue, streak, best: Math.max(state.best || 0, streak), served: (state.served || 0) + 1, done: state.done || streak >= needOf(stage) }
}

export function startState(stage) {
  return { queue: passOrder(stage, 0), pass: 0, streak: 0, best: 0, served: 0, done: false, picks: undefined, checked: false }
}

export function PracticeStage({ stage, answers, save }) {
  const st = answers.queue ? answers : startState(stage)
  const need = needOf(stage)
  const round = stage.rounds.find(r => r.id === st.queue[0]) || stage.rounds[0]
  const right = st.checked && isRight(round, st.picks)

  const set = patch => save({ ...st, ...patch })
  const check = picks => {
    const ok = isRight(round, picks)
    const after = afterCheck(stage, st, ok)
    save({ ...after, queue: st.queue, pendingQueue: after.queue, picks, checked: true })
  }
  const next = () => {
    let queue = st.pendingQueue || st.queue.slice(1)
    let pass = st.pass
    if (!queue.length) { pass += 1; queue = passOrder(stage, pass) }
    set({ queue, pass, pendingQueue: undefined, picks: undefined, checked: false })
  }

  return (
    <>
      <Teach stage={stage} />
      <div className="db-pr-bar" aria-label="Progress">
        <span className="db-pr-dots" aria-hidden="true">
          {Array.from({ length: need }, (_, i) => <span key={i} className={i < st.streak ? 'on' : ''} />)}
        </span>
        <span>{st.done ? `Done: ${need} right in a row.${st.checked || st.served ? ' Keep going for more practice, or move on.' : ''}` : `${st.streak} of ${need} right in a row`}</span>
      </div>
      <div className="db-gcard db-pr-case" key={`${round.id}-${st.served}`}>
        {round.case && <p className="db-pr-scene">{round.case}</p>}
        {round.sheet && <Sheet sheet={round.sheet} />}
        {round.type === 'choose' && <ChooseRound round={round} st={st} onPick={i => !st.checked && check(i)} stageId={stage.id} />}
        {round.type === 'sort' && <SortRound round={round} st={st} set={set} check={check} />}
        {round.type === 'crud' && <CrudRound round={round} st={st} set={set} check={check} />}
        {st.checked && (
          <div className="db-pr-after">
            <p className={right ? 'db-text-ok' : 'db-text-err'}>
              {right ? <><CheckCircle2 size={14} /> Right.</> : <><XCircle size={14} /> Not this time. The run starts again, and this case comes back in a few.</>}
            </p>
            <button type="button" className="db-btn-primary" onClick={next}>Next case</button>
          </div>
        )}
      </div>
      {st.served > 0 && (
        <button type="button" className="db-btn-ghost db-pr-restart" onClick={() => save({ ...startState(stage), done: st.done })}>
          <RotateCcw size={13} /> Start the cases again
        </button>
      )}
      {st.done && stage.closing && <p className="db-gclosing">{stage.closing}</p>}
    </>
  )
}

function ChooseRound({ round, st, onPick, stageId }) {
  return (
    <>
      <p className="db-gquote"><strong>{round.question}</strong></p>
      {round.code && <pre className="db-gsql">{round.code}</pre>}
      <Choice
        options={shuffled(round.options.map((o, i) => ({ id: i, label: o.text, correct: o.correct })), `${stageId}/${round.id}`)}
        picked={st.checked ? st.picks : undefined}
        onPick={onPick}
        why={st.checked ? round.options[st.picks]?.why : null}
      />
      {st.checked && !round.options[st.picks]?.correct && (
        <p className="db-muted">The answer: {round.options.find(o => o.correct).text}. {round.options.find(o => o.correct).why}</p>
      )}
    </>
  )
}

function SortRound({ round, st, set, check }) {
  const picks = st.picks || {}
  const all = round.items.every(it => picks[it.id])
  return (
    <>
      <p className="db-gquote"><strong>{round.question}</strong></p>
      <div className="db-pr-sort">
        {round.items.map(it => {
          const ok = picks[it.id] === it.correct
          return (
            <div key={it.id} className="db-pr-sortrow">
              <span className="db-pr-item">{it.text}</span>
              <span className="db-pr-cats" role="group" aria-label={it.text}>
                {round.categories.map(c => (
                  <button key={c.id} type="button" disabled={st.checked}
                    className={`db-pr-cat ${picks[it.id] === c.id ? (st.checked ? (ok ? 'correct' : 'wrong') : 'picked') : ''} ${st.checked && !ok && c.id === it.correct ? 'answer' : ''}`}
                    aria-pressed={picks[it.id] === c.id}
                    onClick={() => set({ picks: { ...picks, [it.id]: c.id } })}>{c.label}</button>
                ))}
              </span>
              {st.checked && <span className={ok ? 'db-text-ok' : 'db-text-err'}>{ok ? '' : `${round.categories.find(c => c.id === it.correct).label}: `}{it.why}</span>}
            </div>
          )
        })}
      </div>
      {!st.checked && <button type="button" className="db-btn-primary" disabled={!all} onClick={() => check(picks)}>Check</button>}
    </>
  )
}

function CrudRound({ round, st, set, check }) {
  const picks = st.picks || {}
  const toggle = (step, thing, L) => {
    const cur = letters(picks[step]?.[thing])
    const nextLetters = cur.includes(L) ? cur.replace(L, '') : letters(cur + L)
    set({ picks: { ...picks, [step]: { ...(picks[step] || {}), [thing]: nextLetters } } })
  }
  return (
    <>
      <p className="db-gquote"><strong>{round.question || 'Mark what each step does to each thing: C creates, R reads, U changes, D deletes. Leave a cell empty when the step does not touch it.'}</strong></p>
      <div className="db-table-scroll">
        <table className="db-result-table db-pr-crud">
          <thead><tr><th>Step</th>{round.things.map(t => <th key={t}>{t}</th>)}</tr></thead>
          <tbody>
            {round.steps.map(s => (
              <tr key={s.id}>
                <td>{s.text}</td>
                {round.things.map(th => {
                  const mine = letters(picks[s.id]?.[th])
                  const want = letters(s.crud[th])
                  const bad = st.checked && mine !== want
                  return (
                    <td key={th} className={bad ? 'db-gbad' : undefined}>
                      <span className="db-pr-letters">
                        {LETTERS.map(L => (
                          <button key={L} type="button" disabled={st.checked} title={LETTER_WORD[L]}
                            className={`db-pr-letter ${mine.includes(L) ? 'on' : ''}`} aria-pressed={mine.includes(L)}
                            onClick={() => toggle(s.id, th, L)}>{L}</button>
                        ))}
                      </span>
                      {bad && <span className="db-pr-want">should be {want || 'empty'}</span>}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {st.checked && round.steps.some(s => s.why) && (
        <ul className="db-pr-whys">{round.steps.filter(s => s.why).map(s => <li key={s.id}>{s.why}</li>)}</ul>
      )}
      {!st.checked && <button type="button" className="db-btn-primary" onClick={() => check(picks)}>Check</button>}
    </>
  )
}
