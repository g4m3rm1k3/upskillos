import { describe, expect, it } from 'vitest'
import { createDatabase, introspectSchema, runSqlScript } from '../db-shared/dbEngine.js'
import {
  addColumn, analyzeTable, applySplit, designFromSchema, designSql, newColumn, newTable,
  relationships, removeColumn, renameTable, suggestFds, updateColumn,
} from './model.js'

const col = (name, extra) => newColumn(name, extra)

// The enrolment sheet from the normalization exercises.
function enrolment() {
  const t = newTable('enrolment')
  t.columns = [
    col('student_id', { pk: true, notNull: true }),
    col('student_name', { dependsOn: ['student_id'] }),
    col('course_code', { pk: true, notNull: true }),
    col('course_title', { dependsOn: ['course_code'] }),
    col('lecturer_id', { dependsOn: ['course_code'] }),
    col('lecturer_name', { dependsOn: ['lecturer_id'] }),
    col('enrol_date'),
  ]
  t.rows = [
    ['S1', 'Ana', 'CS101', 'Intro CS', 'L1', 'Dr Lee', '2024-01-10'],
    ['S1', 'Ana', 'MATH201', 'Linear Algebra', 'L2', 'Dr Kim', '2024-01-11'],
    ['S2', 'Ben', 'CS101', 'Intro CS', 'L1', 'Dr Lee', '2024-01-10'],
  ]
  return t
}

describe('normal form', () => {
  it('finds 2NF and 3NF breaks from the FD field', () => {
    const a = analyzeTable(enrolment())
    expect(a.form).toBe('1NF')
    expect(Object.fromEntries(a.issues.map(i => [i.column, i.verdict]))).toEqual({
      student_name: 'part', course_title: 'part', lecturer_id: 'part', lecturer_name: 'nonkey',
    })
  })

  it('treats a column decided by a UNIQUE NOT NULL column as fine (that column is a key)', () => {
    const t = newTable('person')
    t.columns = [col('id', { pk: true, notNull: true }), col('email', { unique: true, notNull: true }), col('name', { dependsOn: ['email'] })]
    expect(analyzeTable(t).form).toBe('3NF')
  })

  it('says a table with no key is not in 1NF', () => {
    const t = newTable('x')
    t.columns = [col('a')]
    expect(analyzeTable(t).form).toBe('none')
  })

  it('splits to 3NF tables, each in 3NF, with foreign keys and de-duplicated rows', () => {
    const design = { tables: [enrolment()] }
    const split = applySplit(design, design.tables[0].id)
    const byName = Object.fromEntries(split.tables.map(t => [t.name, t]))
    expect(Object.keys(byName).sort()).toEqual(['course', 'enrolment', 'lecturer', 'student'])
    for (const t of split.tables) expect(analyzeTable(t).form).toBe('3NF')
    const names = t => t.columns.map(c => c.name)
    expect(names(byName.enrolment)).toEqual(['student_id', 'course_code', 'enrol_date'])
    expect(names(byName.course)).toEqual(['course_code', 'course_title', 'lecturer_id'])
    expect(byName.course.columns.find(c => c.name === 'lecturer_id').fk).toEqual({ table: 'lecturer', column: 'lecturer_id' })
    expect(byName.student.rows).toEqual([['S1', 'Ana'], ['S2', 'Ben']])
  })
})

describe('edits keep references whole', () => {
  it('renames FD and FK references with a column, and drops them when it is removed', () => {
    const parent = newTable('lecturer')
    const child = enrolment()
    child.columns.find(c => c.name === 'lecturer_id').fk = { table: 'lecturer', column: 'lecturer_id' }
    let d = { tables: [parent, child] }
    d = updateColumn(d, parent.id, parent.columns[0].id, { name: 'lid' })
    expect(d.tables[1].columns.find(c => c.name === 'lecturer_id').fk.column).toBe('lid')
    const lec = d.tables[1].columns.find(c => c.name === 'lecturer_id')
    d = updateColumn(d, child.id, lec.id, { name: 'lect' })
    expect(d.tables[1].columns.find(c => c.name === 'lecturer_name').dependsOn).toEqual(['lect'])
    d = removeColumn(d, child.id, lec.id)
    expect(d.tables[1].columns.find(c => c.name === 'lecturer_name').dependsOn).toEqual([])
    expect(d.tables[1].rows[0]).toHaveLength(6)
    d = renameTable(d, parent.id, 'staff')
    d = addColumn(d, child.id, col('x'))
    expect(d.tables[1].rows[0]).toHaveLength(7)
  })
})

describe('SQL', () => {
  it('writes a script real SQLite runs, and reads it back to the same design', async () => {
    const d0 = { tables: [enrolment()] }
    const split = applySplit(d0, d0.tables[0].id)
    split.tables[0].columns.push(col('grade', { type: 'INTEGER', check: 'grade BETWEEN 0 AND 100', default: '0' }))
    split.tables[0].rows = split.tables[0].rows.map(r => [...r, '50'])
    const sql = designSql(split)
    const db = await createDatabase()
    const res = runSqlScript(db, sql)
    expect(res.error ?? null).toBe(null)
    const back = designFromSchema(introspectSchema(db))
    expect(back.tables.map(t => t.name).sort()).toEqual(['course', 'enrolment', 'lecturer', 'student'])
    const enr = back.tables.find(t => t.name === 'enrolment')
    expect(enr.columns.filter(c => c.pk).map(c => c.name)).toEqual(['student_id', 'course_code'])
    expect(enr.columns.find(c => c.name === 'grade')).toMatchObject({ check: 'grade BETWEEN 0 AND 100', default: '0' })
    expect(enr.rows).toHaveLength(3)
    expect(relationships(back).length).toBe(3)
  })
})

describe('suggestions from sample rows', () => {
  it('suggests FDs the rows support', () => {
    const t = enrolment()
    t.columns = t.columns.map(c => ({ ...c, dependsOn: [] }))
    const s = suggestFds(t)
    expect(s).toContainEqual({ from: 'student_id', to: 'student_name' })
    expect(s).toContainEqual({ from: 'lecturer_id', to: 'lecturer_name' })
  })
})
