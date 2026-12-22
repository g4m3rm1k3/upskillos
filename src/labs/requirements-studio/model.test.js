import { describe, expect, it } from 'vitest'
import { addRow, docOf, emptyDoc, idOf, linkTargets, moveRow, numberRows, removeRow, updateRow, withStakeholders } from './model.js'
import { fromSchema, isSchemaFile, refreshFromSchema, toSchemaDocData, toSchemaFile } from './interop.js'
import { checkDoc, traceability } from './checks.js'
import { agentBrief, brdMarkdown, prdMarkdown } from './markdown.js'
import { exampleDoc } from './example.js'

// A Schema Studio file of the shape it saves ({ tables, docData }), with only the fields used.
const schemaFile = () => ({
  tables: [{ id: 't1', name: 'customer', columns: [] }],
  docData: {
    header: { name: 'Pizza nights', version: '1.0', author: 'Sam', inScope: 'Orders\nCustomers', outScope: 'Payroll', assumptions: 'Drivers have phones', dbms: 'SQLite', scenario: 'Late-night delivery' },
    stakeholders: [{ name: 'Owners', type: 'owner', goal: '', data: '', power: 'H', interest: 'H', contact: '' }],
    purpose: 'Support the late-night business.',
    goals: [{ text: 'Deliver within an hour', objectives: ['Order times are stored'] }],
    requirements: [
      { type: 'F', text: 'Order takers must record crust and toppings', stakeholder: 'Owners', priority: 'Must', check: '' },
      { type: 'F', text: 'Drivers must record the delivery time', stakeholder: 'Owners', priority: 'Must', check: '' },
    ],
    rules: [{ text: 'Orders are taken from midnight to 4am', type: 'Validation', where: 'CHECK constraint' }],
    processes: [{ name: 'Take order', steps: [{ text: 'look up customer', data: '', attrs: '', touches: [{ thing: 'Customer', crud: ['R'] }] }] }],
    roles: [{ role: 'driver', for: ['Owners'], perms: {} }],
    candidates: [{ candidate: 'Customer', decision: 'Entity' }],
  },
})

describe('numbered rows', () => {
  it('numbers rows once and never reuses a number', () => {
    let d = emptyDoc()
    d = addRow(d, 'brd.objectives', { text: 'A' })
    d = addRow(d, 'brd.objectives', { text: 'B' })
    d = removeRow(d, 'brd.objectives', 0)
    d = addRow(d, 'brd.objectives', { text: 'C' })
    expect(d.brd.objectives.map(r => idOf('objectives', r))).toEqual(['BO-02', 'BO-03'])
    d = moveRow(d, 'brd.objectives', 0, 1)
    expect(d.brd.objectives.map(r => idOf('objectives', r))).toEqual(['BO-03', 'BO-02'])
  })

  it('numbers business and stakeholder requirements apart, and renumbers on a change of kind', () => {
    let d = emptyDoc()
    d = addRow(d, 'brd.needs', { kind: 'BR', text: 'x' })
    d = addRow(d, 'brd.needs', { kind: 'SR', text: 'y' })
    d = addRow(d, 'brd.needs', { kind: 'SR', text: 'z' })
    expect(d.brd.needs.map(r => idOf('needs', r))).toEqual(['BR-01', 'SR-01', 'SR-02'])
    d = updateRow(d, 'brd.needs', 2, { kind: 'BR' })
    expect(idOf('needs', d.brd.needs[2])).toBe('BR-02')
  })

  it('fills in missing numbers and replaces duplicates', () => {
    expect(numberRows([{ n: 2 }, {}, { n: 2 }], 'functional').map(r => r.n)).toEqual([2, 3, 4])
  })

  it('loads an old or partial save with every field and all nine quality rows', () => {
    const d = docOf({ header: { title: 'X' }, prd: { nfr: [{ characteristic: 'Safety', text: 'N/A' }] } })
    expect(d.header.version).toBe('0.1')
    expect(d.prd.nfr).toHaveLength(9)
    expect(d.prd.nfr.at(-1).text).toBe('N/A')
  })

  it('renames a stakeholder in the requirements that name them', () => {
    const d = fromSchema(schemaFile())
    const next = withStakeholders(d, [{ ...d.stakeholders[0], name: 'Dylan and Sam' }])
    expect(next.brd.needs.every(r => r.stakeholder === 'Dylan and Sam')).toBe(true)
  })
})

describe('Schema Studio interop', () => {
  it('reads a Schema Studio file: requirements become SR, rules become RULE, numbers kept', () => {
    const f = schemaFile()
    expect(isSchemaFile(f)).toBe(true)
    expect(isSchemaFile(exampleDoc())).toBe(false)
    const d = fromSchema(f)
    expect(d.header.title).toBe('Pizza nights')
    expect(d.brd.needs.map(r => idOf('needs', r))).toEqual(['SR-01', 'SR-02'])
    expect(idOf('rules', d.brd.rules[0])).toBe('RULE-01')
    expect(d.brd.objectives[0]).toMatchObject({ text: 'Deliver within an hour', objectives: ['Order times are stored'] })
    expect(d.brd.scopeIn.map(r => r.text)).toEqual(['Orders', 'Customers'])
    expect(d.brd.raid[0]).toMatchObject({ type: 'Assumption', text: 'Drivers have phones' })
  })

  it('writes back what it edits and keeps everything else Schema Studio had', () => {
    const f = schemaFile()
    let d = fromSchema(f)
    d = updateRow(d, 'brd.needs', 0, { text: 'Order takers must record the crust and each topping' })
    d = addRow(d, 'brd.needs', { kind: 'BR', text: 'The business needs sales by night', priority: 'Should' })
    const out = toSchemaFile(d)
    expect(out.tables).toEqual(f.tables)
    expect(out.docData.roles).toEqual(f.docData.roles)
    expect(out.docData.candidates).toEqual(f.docData.candidates)
    expect(out.docData.processes).toEqual(f.docData.processes)
    expect(out.docData.requirements.map(r => r.text)).toEqual([
      'Order takers must record the crust and each topping', 'Drivers must record the delivery time', 'The business needs sales by night'])
    expect(out.docData.requirements[0]).not.toHaveProperty('kind')
    expect(out.docData.rules[0]).toEqual(f.docData.rules[0])
    expect(out.docData.goals).toEqual(f.docData.goals)
    // Reading it back gives the same project, IDs and all.
    const again = fromSchema(out)
    expect(again.brd.needs.map(r => [idOf('needs', r), r.text])).toEqual(d.brd.needs.map(r => [idOf('needs', r), r.text]))
  })

  it('gives an unedited Schema Studio file back exactly as it came', () => {
    const f = schemaFile()
    expect(toSchemaFile(fromSchema(f))).toEqual(f)
    expect(JSON.stringify(toSchemaFile(fromSchema(f)).docData.requirements)).toBe(JSON.stringify(f.docData.requirements))
  })

  it('takes a linked project’s latest rows and keeps what only this studio holds', () => {
    let d = fromSchema(schemaFile())
    d = updateRow(d, 'brd.needs', 0, { serves: 'BO-01' })
    d = updateRow(d, 'brd.rules', 0, { owner: 'Owners' })
    d = { ...d, stakeholders: [{ ...d.stakeholders[0], raci: 'A' }] }
    d = addRow(d, 'prd.functional', { text: 'The system shall record the order time' })
    const later = schemaFile()
    later.docData.requirements.push({ type: 'F', text: 'Owners must see sales by night', stakeholder: 'Owners', priority: 'Should', check: '' })
    later.docData.rules[0].text = 'Orders are taken from midnight to 4:00 am'
    const r = refreshFromSchema(d, later)
    expect(r.brd.needs.map(n => [idOf('needs', n), n.serves])).toEqual([['SR-01', 'BO-01'], ['SR-02', ''], ['SR-03', '']])
    expect(r.brd.rules[0]).toMatchObject({ text: 'Orders are taken from midnight to 4:00 am', owner: 'Owners' })
    expect(r.stakeholders[0].raci).toBe('A')
    expect(r.prd.functional).toHaveLength(1)
  })

  it('gives a new project to Schema Studio as a file it opens', () => {
    const data = toSchemaDocData(exampleDoc())
    expect(data.header.name).toBe('Pinecrest lending system')
    expect(data.requirements).toHaveLength(5)
    expect(data.rules.map(r => r.text)[0]).toBe('A member holds at most 5 items at once')
  })
})

describe('checks', () => {
  it('finds nothing a reviewer would send back in the worked example', () => {
    expect(checkDoc(exampleDoc()).filter(c => c.level === 'warn')).toEqual([])
  })

  it('traces every example objective down to tested requirements', () => {
    const t = traceability(exampleDoc())
    expect(t.rows.map(r => [r.id, r.needs.length > 0, r.frs.length > 0, r.tests > 0])).toEqual([
      ['BO-01', true, true, true], ['BO-02', true, true, true], ['BO-03', true, true, true]])
    expect(t.gaps).toEqual({ objectives: [], needs: [], untested: [] })
    expect(t.orphans).toEqual({ needs: [], frs: [], stories: [] })
  })

  it('flags the guide’s weak requirements', () => {
    let d = exampleDoc()
    d = addRow(d, 'brd.needs', { kind: 'SR', text: 'Librarians need a dropdown of members', serves: '' })
    d = addRow(d, 'prd.functional', { text: 'Search should be fast and easy', traces: 'SR-09' })
    d = addRow(d, 'brd.objectives', { text: 'Launch the system' })
    const text = checkDoc(d).map(c => c.text).join('\n')
    expect(text).toMatch(/Free of design: “dropdown”/)
    expect(text).toMatch(/SR-04 serves no objective/)
    expect(text).toMatch(/Unambiguous: “fast”/)
    expect(text).toMatch(/Links to SR-09/)
    expect(text).toMatch(/BO-04 is an activity/)
    expect(text).toMatch(/Gap: BO-04/)
  })

  it('knows every ID a link can name', () => {
    const ids = linkTargets(exampleDoc()).map(t => t.id)
    expect(ids).toEqual(expect.arrayContaining(['BO-01', 'BR-02', 'SR-03', 'RULE-03', 'TR-01', 'US-06', 'FR-09']))
  })
})

describe('documents', () => {
  it('writes the BRD, the PRD and the agent brief from the example', () => {
    const d = exampleDoc()
    const brd = brdMarkdown(d)
    expect(brd).toMatch(/^# Pinecrest lending system: Business Requirements Document/)
    expect(brd).toContain('| BO-01 | Reduce overdue loans | 14% | 7% |')
    expect(brd).toContain('**Build a small system ($12,000 setup, $1,200 a year)** (recommended)')
    const prd = prdMarkdown(d)
    expect(prd).toContain('Scenario: Loan limit reached\n    Given a member with 5 open loans')
    expect(prd).toContain('    And the copy shows as on loan')
    expect(prd).toContain('| FR-03 | If a member has 5 open loans, the system shall refuse another | Must | RULE-01 | US-02 |')
    expect(prd).toContain('## 10. UML models')
    expect(prd).toContain('```mermaid\nsequenceDiagram\n  actor Librarian')
    expect(prd).toContain('```mermaid\nstateDiagram-v2')
    const brief = agentBrief(d)
    expect(brief).toContain('## Models: build to these')
    expect(brief).toContain('## Open questions: do not guess these')
    expect(brief).toContain('Implement all Must requirements (FR IDs)')
  })

  it('leaves out what was not filled in', () => {
    const brd = brdMarkdown(emptyDoc())
    expect(brd.trim()).toBe('# Untitled project: Business Requirements Document\n\n| Field | Value |\n| --- | --- |\n| Version | 0.1, Draft |')
  })
})
