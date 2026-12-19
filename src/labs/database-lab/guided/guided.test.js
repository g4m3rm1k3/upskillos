// Every guided sprint, walked stage by stage on the real SQLite engine: each choice has exactly
// one right answer with a reason, each table design is buildable, each SQL stage's starting code
// fails its checks and its answer passes them, and each prediction is what the database really does.
import { describe, expect, it } from 'vitest'
import { createDatabase, runQuery, runSqlScript } from '../dbEngine.js'
import { checkTable, createTableSql, correctBuild, newColumn } from './tableDesign.js'
import { lastResult } from './sqlChecks.js'
import { GUIDED_SPRINTS } from '../curriculum/guided/index.js'

const KINDS = ['message', 'classify', 'choose', 'build', 'sql', 'prove', 'injection']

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
