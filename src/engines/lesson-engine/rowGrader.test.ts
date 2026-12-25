import { describe, expect, it } from 'vitest'
import { compareResults, runRowTests, splitDatasets, thenChecks } from './rowGrader'
import { parseLesson } from './parser'

const SETUP = `CREATE TABLE courses (id INTEGER, title TEXT);
INSERT INTO courses VALUES (1,'Python'),(2,'CSS'),(3,'JavaScript'),(4,'Go'),(5,'Rust'),(6,'Ada');
---
CREATE TABLE courses (id INTEGER, title TEXT);
INSERT INTO courses VALUES (1,'Zig'),(2,'C'),(3,'Haskell');`
const SOLUTION = 'SELECT title FROM courses ORDER BY title LIMIT 5;'

describe('splitDatasets', () => {
  it('splits on a line of ---', () => {
    expect(splitDatasets(SETUP)).toHaveLength(2)
    expect(splitDatasets('CREATE TABLE t (x);')).toHaveLength(1)
  })
})

describe('compareResults', () => {
  const want = { columns: ['title'], rows: [['A'], ['B']] }
  it('says when the order is wrong', () => {
    expect(compareResults({ columns: ['title'], rows: [['B'], ['A']] }, want, true)).toEqual(['has the right rows in the wrong order'])
    expect(compareResults({ columns: ['title'], rows: [['B'], ['A']] }, want, false)).toEqual([])
  })
  it('names a missing and an extra row', () => {
    const p = compareResults({ columns: ['title'], rows: [['A'], ['C']] }, want, false)
    expect(p).toEqual(["is missing the row ('B')", "has an extra row ('C')"])
  })
  it('reports a column count before anything else', () => {
    expect(compareResults({ columns: ['id', 'title'], rows: [] }, want, false)[0]).toMatch(/2 columns.*the answer has 1/)
  })
})

describe('runRowTests', () => {
  it('passes a correct query written differently', async () => {
    const r = await runRowTests('select title\nfrom courses\norder by 1 asc\nlimit 5 offset 0', SETUP, SOLUTION)
    expect(r.map(x => x.passed)).toEqual([true, true])
  })
  it('fails a query hard-coded to the visible rows on the hidden set', async () => {
    const r = await runRowTests("SELECT title FROM courses WHERE title IN ('Ada','CSS','Go','JavaScript','Python') ORDER BY title", SETUP, SOLUTION)
    expect(r[0].passed).toBe(true)
    expect(r[1].passed).toBe(false)
    expect(r[1].detail).toMatch(/0 rows; the answer has 3/)
  })
  it('explains a missing ORDER BY and a missing LIMIT', async () => {
    const r1 = await runRowTests('SELECT title FROM courses LIMIT 5', SETUP, SOLUTION)
    expect(r1[0].passed).toBe(false)
    expect(r1[0].detail).toMatch(/it has no ORDER BY/)
    expect(r1[1].label).toMatch(/a second table you can't see/)
    const r2 = await runRowTests('SELECT title FROM courses ORDER BY title', SETUP, SOLUTION)
    expect(r2[0].detail).toMatch(/6 rows; the answer has 5/)
  })
  it('shows the SQLite error and stops', async () => {
    const r = await runRowTests('SELEC title FROM courses', SETUP, SOLUTION)
    expect(r).toHaveLength(1)
    expect(r[0].detail).toMatch(/^SQLite: .*syntax error/)
  })
  it('asks for a query when there is only a comment', async () => {
    const r = await runRowTests('-- Your query:\n', SETUP, SOLUTION)
    expect(r[0].label).toBe('Write a query first')
  })
})

describe('parser: ```test rows', () => {
  it('sets testKind rows and keeps the solution', () => {
    const md = '---\ntitle: T\nlang: sql\n---\n\n## Challenge: x\n\nDo it.\n\n```challenge sql\n-- q\n```\n\n```test rows\nCREATE TABLE t (x);\n```\n\n```solution\nSELECT x FROM t;\n```\n'
    const step = parseLesson(md).steps.find(s => s.challenge)!
    expect(step.testKind).toBe('rows')
    expect(step.solution).toBe('SELECT x FROM t;')
    expect(step.prose).not.toContain('SELECT x FROM t')
  })
})

describe('then: checks', () => {
  const SCHEMA_SETUP = `then: SELECT name, "notnull", pk FROM pragma_table_info('posts') ORDER BY cid
then: INSERT INTO posts (title, author_id) VALUES ('x', 99)`
  const SCHEMA = `CREATE TABLE authors (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE posts (id INTEGER PRIMARY KEY, title TEXT NOT NULL, author_id INTEGER NOT NULL REFERENCES authors(id));`
  it('are read out of the setup and kept out of the datasets', () => {
    expect(thenChecks('CREATE TABLE t (a);\nthen: SELECT a FROM t\n---\nCREATE TABLE t (a);')).toEqual(['SELECT a FROM t'])
    expect(splitDatasets('CREATE TABLE t (a);\nthen: SELECT a FROM t\n---\nCREATE TABLE t (a);')).toEqual(['CREATE TABLE t (a);', 'CREATE TABLE t (a);'])
  })
  it('compare the tables after the statements', async () => {
    const setup = 'CREATE TABLE p (name TEXT, price REAL);\nthen: SELECT name, price FROM p'
    const ok = await runRowTests("insert into p values ('Widget', 9.99); update p set price = 12.99 where name = 'Widget';", setup, "INSERT INTO p (name, price) VALUES ('Widget', 12.99);")
    expect(ok.map(x => x.passed)).toEqual([true])
    const bad = await runRowTests("INSERT INTO p VALUES ('Widget', 9.99);", setup, "INSERT INTO p VALUES ('Widget', 12.99);")
    expect(bad[0].passed).toBe(false)
    expect(bad[0].detail).toContain("is missing the row ('Widget', 12.99)")
  })
  it('need a constraint to reject what the answer rejects, with foreign keys on', async () => {
    const pass = await runRowTests(SCHEMA, SCHEMA_SETUP, SCHEMA)
    expect(pass[0].passed).toBe(true)
    const loose = SCHEMA.replace(' REFERENCES authors(id)', '')
    const r = await runRowTests(loose, SCHEMA_SETUP, SCHEMA)
    expect(r[0].passed).toBe(false)
    expect(r[0].detail).toContain('works on your tables; on the answer\'s it fails (FOREIGN KEY constraint failed)')
  })
})
