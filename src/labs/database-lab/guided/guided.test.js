// Every guided sprint, walked stage by stage on the real SQLite engine: each choice has exactly
// one right answer with a reason, each table design is buildable, each SQL stage's starting code
// fails its checks and its answer passes them, and each prediction is what the database really does.
import { describe, expect, it } from 'vitest'
import { createDatabase, runQuery, runSqlScript } from '../../db-shared/dbEngine.js'
import { checkTable, createTableSql, correctBuild, newColumn } from './tableDesign.js'
import { lastResult } from './sqlChecks.js'
import { GUIDED_SPRINTS } from '../curriculum/guided/index.js'
import { candidateKeys, checkKey, closure, decompose, parseFds, verdictOf } from '../../db-shared/fd.js'
import { shuffled } from './stages/common.jsx'
import { afterCheck, isRight, needOf, startState } from './stages/PracticeStage.jsx'

describe('practice to mastery', () => {
  const stage = { id: 'p', need: 2, rounds: [
    { id: 'a', type: 'choose', question: 'q', options: [{ text: 'x', correct: true, why: 'because x' }, { text: 'y', why: 'not y' }] },
    { id: 'b', type: 'sort', question: 'q', categories: [{ id: 'k' }, { id: 'm' }], items: [{ id: 'i', text: 'i', correct: 'k' }] },
    { id: 'c', type: 'crud', things: ['Loan'], steps: [{ id: 's', text: 'lend', crud: { Loan: 'CR' } }] },
    { id: 'd', type: 'choose', question: 'q', options: [{ text: 'x', correct: true }] },
  ] }
  it('checks each kind of answer', () => {
    expect(isRight(stage.rounds[0], 0)).toBe(true)
    expect(isRight(stage.rounds[0], 1)).toBe(false)
    expect(isRight(stage.rounds[1], { i: 'k' })).toBe(true)
    expect(isRight(stage.rounds[2], { s: { Loan: 'RC' } })).toBe(true)
    expect(isRight(stage.rounds[2], { s: { Loan: 'C' } })).toBe(false)
  })
  it('is done after enough right in a row; a miss restarts the run and brings its case back later', () => {
    let st = startState(stage)
    const first = st.queue[0]
    st = afterCheck(stage, st, false)
    expect(st.streak).toBe(0)
    expect(st.queue.indexOf(first)).toBe(3)
    st = afterCheck(stage, st, true)
    expect(st.done).toBe(false)
    st = afterCheck(stage, st, true)
    expect(st.done).toBe(true)
    expect(needOf({ rounds: [1, 2] })).toBe(2)
  })
})

const KINDS = ['message', 'classify', 'choose', 'fd', 'build', 'sql', 'prove', 'injection', 'practice']

async function freshDb(sql) {
  const db = await createDatabase()
  const res = runSqlScript(db, sql)
  return { db, res }
}

describe('tableDesign', () => {
  const design = {
    name: 'orders',
    columns: {
      order_id: { type: 'INTEGER', pk: true, req: 'R1' },
      customer_id: { type: 'INTEGER', nn: true, fk: 'customers', req: 'R2' },
      note: { type: 'TEXT', req: 'R3' },
    },
    distractors: { colour: { type: 'TEXT', why: 'Not a fact about an order.' } },
  }
  const reqs = [{ id: 'R1', text: 'one' }, { id: 'R2', text: 'two' }, { id: 'R3', text: 'three' }]

  it('accepts the correct table and writes REFERENCES for a foreign key', () => {
    const built = correctBuild(design)
    expect(checkTable(design, built, reqs)).toEqual([])
    expect(createTableSql(design, built, { customers: 'customer_id' })).toContain('customer_id INTEGER NOT NULL REFERENCES customers(customer_id)')
  })

  it('treats NOT NULL and UNIQUE on the primary key as already true', () => {
    const built = correctBuild(design).map(c => (c.pk ? { ...c, nn: true, unique: true } : c))
    expect(checkTable(design, built, reqs)).toEqual([])
  })

  it('explains each mistake by the requirement it breaks', () => {
    const built = correctBuild(design)
      .map(c => (c.name === 'customer_id' ? { ...c, fk: null } : c.name === 'note' ? { ...c, nn: true } : c))
      .concat([newColumn('colour')])
    const messages = checkTable(design, built, reqs).map(p => p.message)
    expect(messages).toHaveLength(3)
    expect(messages.some(m => m.startsWith("colour doesn't belong"))).toBe(true)
    expect(messages.some(m => m.includes('foreign key to customers') && m.includes('R2'))).toBe(true)
    expect(messages.some(m => m.startsWith('note is NOT NULL') && m.includes('R3'))).toBe(true)
  })

  it('refuses two primary keys', () => {
    const built = correctBuild(design).map(c => (c.name === 'note' ? { ...c, pk: true } : c))
    expect(checkTable(design, built, reqs).some(p => p.message.includes('both marked PK'))).toBe(true)
  })
})

for (const sprint of GUIDED_SPRINTS) {
  describe(`${sprint.id}: ${sprint.title}`, () => {
    const reqIds = (sprint.requirements || []).map(r => r.id)

    it('is well formed: known stage kinds, unique ids, known requirements', () => {
      const ids = sprint.stages.map(s => s.id)
      expect(new Set(ids).size).toBe(ids.length)
      for (const stage of sprint.stages) {
        expect(KINDS, stage.id).toContain(stage.kind)
        const shown = Array.isArray(stage.showRequirements) ? stage.showRequirements : []
        for (const r of [...(stage.newRequirements || []), ...shown]) expect(reqIds, `${stage.id} ${r}`).toContain(r)
        for (const item of stage.kind === 'choose' ? stage.items : []) if (item.req) expect(reqIds, `${stage.id} ${item.req}`).toContain(item.req)
      }
    })

    it('every choice has exactly one right answer, and every answer a reason', () => {
      for (const stage of sprint.stages) {
        if (stage.kind === 'classify') {
          const cats = stage.categories.map(c => c.id)
          for (const item of stage.items) {
            expect(cats, `${stage.id} ${item.id}`).toContain(item.correct)
            expect(item.why?.length, `${stage.id} ${item.id}`).toBeGreaterThan(10)
          }
          expect(stage.wrongHint || stage.items.every(i => i.hint), stage.id).toBeTruthy()
        }
        if (stage.kind === 'fd') {
          for (const p of stage.problems) {
            const at = `${stage.id} ${p.id}`
            const fds = parseFds(p.fds)
            for (const fd of fds) for (const c of [...fd.from, ...fd.to]) expect(p.columns, at).toContain(c)
            // Every column but the key's is reached by exactly one arrow, so "what decides it" has one answer.
            const keys = candidateKeys(p.columns, fds)
            expect(keys, `${at}: one candidate key`).toHaveLength(1)
            expect(checkKey(keys[0], p.columns, fds), at).toBeNull()
            for (const c of p.columns.filter(c => !keys[0].includes(c))) expect(fds.filter(f => f.to.includes(c)), `${at} ${c}`).toHaveLength(1)
            // The sample rows obey the dependencies.
            for (const fd of fds) {
              const seen = new Map()
              for (const r of p.rows) {
                const val = col => r[p.columns.indexOf(col)]
                const k = fd.from.map(val).join('|'), v = fd.to.map(val).join('|')
                if (seen.has(k)) expect(seen.get(k), `${at}: rows break ${fd.from} → ${fd.to}`).toBe(v)
                seen.set(k, v)
              }
              expect(p.rows.every(r => r.length === p.columns.length), at).toBe(true)
            }
            // Every table of the split has a name, and every column lands somewhere.
            const tables = decompose(p.columns, keys[0], fds)
            for (const t of tables) expect(p.names?.[t.key.join(',')], `${at}: name for ${t.key}`).toBeTruthy()
            for (const c of p.columns) expect(tables.some(t => t.columns.includes(c)), `${at} ${c}`).toBe(true)
          }
          expect(stage.problems.some(p => p.columns.filter(c => !candidateKeys(p.columns, parseFds(p.fds))[0].includes(c)).every(c => verdictOf(c, candidateKeys(p.columns, parseFds(p.fds))[0], parseFds(p.fds)) === 'whole')), `${stage.id}: one problem needs no split`).toBe(true)
        }
        if (stage.kind === 'practice') {
          const ids = stage.rounds.map(r => r.id)
          expect(new Set(ids).size, stage.id).toBe(ids.length)
          expect(stage.rounds.length, `${stage.id}: more cases than the run needs`).toBeGreaterThan(needOf(stage))
          for (const r of stage.rounds) {
            const at = `${stage.id} ${r.id}`
            if (r.type === 'choose') {
              expect(r.options.filter(o => o.correct), at).toHaveLength(1)
              for (const o of r.options) expect(o.why?.length, at).toBeGreaterThan(10)
            } else if (r.type === 'sort') {
              const cats = r.categories.map(c => c.id)
              for (const it of r.items) { expect(cats, `${at} ${it.id}`).toContain(it.correct); expect(it.why?.length, `${at} ${it.id}`).toBeGreaterThan(10) }
            } else if (r.type === 'crud') {
              for (const st of r.steps) for (const [th, v] of Object.entries(st.crud)) { expect(r.things, `${at} ${st.id}`).toContain(th); expect(v, `${at} ${st.id}`).toMatch(/^C?R?U?D?$/) }
              expect(r.steps.every(st => st.why?.length > 10), `${at}: every step explains its letters`).toBe(true)
            } else throw new Error(`${at}: unknown round type ${r.type}`)
          }
        }
        if (stage.kind === 'choose') {
          for (const item of stage.items) {
            expect(item.options.filter(o => o.correct), `${stage.id} ${item.id}`).toHaveLength(1)
            for (const o of item.options) expect(o.why?.length, `${stage.id} ${item.id}`).toBeGreaterThan(10)
          }
        }
      }
    })

    it('walks every database stage on the real engine, as a learner who gets it right', async () => {
      let base = sprint.seedSql || ''
      const seed = await freshDb(base)
      expect(seed.res.ok, `seed SQL runs: ${seed.res.error?.raw}`).toBe(true)
      seed.db.close()

      for (const stage of sprint.stages) {
        if (stage.kind === 'build') {
          for (const t of stage.tables) {
            expect([...t.pool].sort(), `${t.design.name} pool`).toEqual([...Object.keys(t.design.columns), ...Object.keys(t.design.distractors || {})].sort())
            for (const spec of Object.values(t.design.columns)) expect(reqIds, `${t.design.name} ${spec.req}`).toContain(spec.req)
            expect(checkTable(t.design, correctBuild(t.design), sprint.requirements), t.design.name).toEqual([])
          }
          const sql = stage.tables.map(t => createTableSql(t.design, correctBuild(t.design), stage.keys)).join('\n\n')
          const { db, res } = await freshDb(`${base}\n${sql}`)
          expect(res.ok, `${stage.id}: ${res.error?.raw}`).toBe(true)
          db.close()
          base = `${base}\n${sql}`
        }

        if (stage.kind === 'sql') {
          const starter = await freshDb(`${base}\n${stage.starter}`)
          if (starter.res.ok) {
            const checks = await stage.checks({ db: starter.db, result: starter.res })
            expect(checks.every(c => c.pass), `${stage.id}: the starting code must not already pass`).toBe(false)
          }
          starter.db.close()
          const answer = await freshDb(`${base}\n${stage.solution}`)
          expect(answer.res.ok, `${stage.id} solution: ${answer.res.error?.raw}`).toBe(true)
          const checks = await stage.checks({ db: answer.db, result: answer.res })
          expect(checks.filter(c => !c.pass).map(c => c.label), `${stage.id}: the answer must pass every check`).toEqual([])
          answer.db.close()
          base = `${base}\n${stage.solution}`
        }

        if (stage.kind === 'prove') {
          const { db } = await freshDb(base)
          for (const a of stage.attempts) {
            const res = runSqlScript(db, a.sql)
            if (a.after) runSqlScript(db, a.after)
            if (a.options) {
              expect(a.options.map(o => o.id), a.label).toContain(a.answer)
              expect(typeof a.verify, `${a.label} needs verify(rows) to prove its answer`).toBe('function')
              const shown = lastResult(runSqlScript(db, a.show))
              expect(a.verify(shown?.values || []), a.label).toBe(true)
            } else {
              expect(res.ok ? 'accepted' : 'refused', `${a.label}: ${res.error?.raw || ''}`).toBe(a.expect)
              if (a.show) expect(runSqlScript(db, a.show).ok, `${a.label} show`).toBe(true)
            }
          }
          db.close()
        }

        if (stage.kind === 'injection') {
          const { db } = await freshDb(base)
          const glued = input => lastResult(runSqlScript(db, stage.template.replace('{input}', input)))?.values || []
          expect(glued(stage.safeInput)).toHaveLength(1)
          expect(glued(stage.attackInput).length).toBeGreaterThan(1)
          expect(lastResult(runQuery(db, stage.paramSql, [stage.attackInput]))?.values || []).toHaveLength(0)
          db.close()
        }
      }
    })
  })
}

describe('answers are not given away by their position', () => {
  it('the right answer is not usually the first one shown', () => {
    let first = 0, total = 0
    for (const sprint of GUIDED_SPRINTS) for (const stage of sprint.stages) {
      if (stage.kind !== 'choose') continue
      for (const it of stage.items) {
        const shown = shuffled(it.options.map((o, i) => ({ id: i, label: o.text, correct: o.correct })), `${stage.id}/${it.id}`)
        total++
        if (shown[0].correct) first++
      }
    }
    expect(first / total).toBeLessThan(0.5)
  })
})

describe('functional dependencies', () => {
  const fds = parseFds(['(a, b) → c', 'a → d', 'd → e'])
  const cols = ['a', 'b', 'c', 'd', 'e']
  it('follows arrows through other columns', () => {
    expect([...closure(['a'], fds)].sort()).toEqual(['a', 'd', 'e'])
    expect(candidateKeys(cols, fds)).toEqual([['a', 'b']])
  })
  it('explains a key that falls short or has a spare column', () => {
    expect(checkKey(['a'], cols, fds)).toMatch(/doesn’t decide b, c/)
    expect(checkKey(['a', 'b', 'd'], cols, fds)).toMatch(/without d/)
  })
  it('names the broken rule and splits on it', () => {
    expect(verdictOf('c', ['a', 'b'], fds)).toBe('whole')
    expect(verdictOf('d', ['a', 'b'], fds)).toBe('part')
    expect(verdictOf('e', ['a', 'b'], fds)).toBe('nonkey')
    expect(decompose(cols, ['a', 'b'], fds)).toEqual([
      { key: ['a', 'b'], columns: ['a', 'b', 'c'], foreign: ['a'] },
      { key: ['a'], columns: ['a', 'd'], foreign: ['d'] },
      { key: ['d'], columns: ['d', 'e'], foreign: [] },
    ])
  })
})
