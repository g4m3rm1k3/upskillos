import { describe, expect, it } from 'vitest'
import { addEdge, addMember, addNode, docOf, emptyDoc, readEdge, removeNode, reverseEdge, updateMember } from './model.js'
import { autoLayout, edgePoint, rectsOf, routeEdges } from './geometry.js'
import { checkDesign, classMermaid, componentMermaid, designMarkdown, trace } from './design.js'
import { exampleDesign } from './example.js'
import { exampleDoc } from '../requirements-studio/example.js'
import { docOf as reqDocOf } from '../requirements-studio/model.js'

const req = reqDocOf(exampleDoc())

describe('UML Studio model', () => {
  it('adds classes, members and relationships with ids never reused', () => {
    let doc = emptyDoc()
    const g = doc.diagrams[0].id
    let r = addNode(doc, g, { name: 'Order' }); doc = r.doc; const order = r.id
    r = addNode(doc, g, { name: 'OrderLine' }); doc = r.doc; const line = r.id
    expect(order).not.toBe(line)
    doc = addMember(doc, g, order, 'attrs')
    doc = updateMember(doc, g, order, 'attrs', 0, { name: 'placedOn', type: 'Date' })
    r = addEdge(doc, g, order, line, 'composition'); doc = r.doc
    expect(doc.diagrams[0].nodes[0].attrs[0]).toEqual({ vis: '-', name: 'placedOn', type: 'Date' })
    expect(doc.diagrams[0].edges).toHaveLength(1)
    doc = removeNode(doc, g, line)
    expect(doc.diagrams[0].edges).toHaveLength(0)
  })

  it('reads each relationship as a sentence', () => {
    const g = exampleDesign().diagrams[0]
    const say = id => readEdge(g, g.edges.find(e => e.id === id))
    expect(say('e1')).toBe('Each Member holds 0..5 Loans; each Loan belongs to one Member.')
    expect(say('e4')).toBe('A Loan is made of at most one Fine; it can’t exist without the Loan.')
    expect(say('e6')).toBe('EmailNotifier implements Notifier: it does everything Notifier promises.')
    expect(say('e3')).toBe('Each Title has one or more Copies; each Copy belongs to one Title.')
  })

  it('reverses a relationship with its multiplicities', () => {
    const d = exampleDesign()
    const e = reverseEdge(d, 'd1', 'e1').diagrams[0].edges[0]
    expect([e.from, e.to, e.fromMult, e.toMult]).toEqual(['n2', 'n1', '0..5', '1'])
  })
})

describe('Geometry', () => {
  it('leaves a box on its edge, towards the target', () => {
    expect(edgePoint({ x: 0, y: 0, w: 100, h: 50 }, 300, 25)).toEqual({ x: 100, y: 25 })
    expect(edgePoint({ x: 0, y: 0, w: 100, h: 50 }, 50, -200)).toEqual({ x: 50, y: 0 })
  })
  it('bows two edges between the same pair apart', () => {
    let d = exampleDesign()
    d = addEdge(d, 'd1', 'n2', 'n1', 'dependency').doc
    const g = d.diagrams[0]
    const routes = routeEdges(g, rectsOf(g))
    const pair = routes.filter(r => [r.e.from, r.e.to].sort().join() === 'n1,n2')
    expect(pair).toHaveLength(2)
    expect(pair[0].path).not.toBe(pair[1].path)
  })
  it('lays parents above the classes that inherit or implement them', () => {
    const g = autoLayout(exampleDesign().diagrams[0])
    const y = name => g.nodes.find(n => n.name === name).y
    expect(y('Notifier')).toBeLessThan(y('EmailNotifier'))
  })
})

describe('Mermaid and the design document', () => {
  it('writes a class diagram Mermaid can read', () => {
    const m = classMermaid(exampleDesign().diagrams[0])
    expect(m).toContain('  class Member {\n    -name: Text\n    -email: Email\n    +openLoans() Loan[*]\n    +canBorrow() Boolean\n  }')
    expect(m).toContain('  Member "1" --> "0..5" Loan : holds')
    expect(m).toContain('  Loan "1" *-- "0..1" Fine')
    expect(m).toContain('  Notifier <|.. EmailNotifier')
    expect(m).toContain('  class CopyStatus {\n    <<enumeration>>\n    Available')
  })
  it('writes a component diagram as a flowchart', () => {
    const m = componentMermaid(exampleDesign().diagrams[1])
    expect(m).toContain('LibraryDatabase[("Library database")]')
    expect(m).toContain('EmailService{{"Email service"}}')
    expect(m).toContain('DeskApp -.->|"HTTPS: lend, return, register"| LendingAPI')
    expect(m).toContain('LendingAPI -->|"loans, returns, fines"| LibraryDatabase')
  })
  it('traces every requirement to what serves it', () => {
    const t = trace(exampleDesign(), req)
    const row = id => t.rows.find(r => r.id === id)
    expect(row('FR-02').by).toEqual(['Loan', 'Lending API'])
    expect(row('FR-07').by).toEqual([])
    expect(t.unknown).toEqual([])
    const md = designMarkdown(exampleDesign(), req)
    expect(md).toMatch(/^# Pinecrest lending system: Design/)
    expect(md).toContain('```mermaid\nclassDiagram')
    expect(md).toContain('| FR-07 | Won’t | The system shall let members renew online | **nothing yet** |')
    expect(md).toContain('- Each Member holds 0..5 Loans; each Loan belongs to one Member.')
  })
})

describe('Checks', () => {
  it('passes the example with no warnings', () => {
    expect(checkDesign(exampleDesign(), req).filter(c => c.level === 'warn')).toEqual([])
  })
  it('flags what a reviewer would', () => {
    let d = exampleDesign()
    d = { ...d, diagrams: d.diagrams.map(g => (g.id !== 'd1' ? g : {
      ...g,
      nodes: g.nodes.map(n => (n.id === 'n1' ? { ...n, serves: 'FR-01, FR-99' } : n.id === 'n2' ? { ...n, serves: '' } : n)),
      edges: [...g.edges, { id: 'e20', from: 'n2', to: 'n5', kind: 'composition', label: '', fromMult: '0..*', toMult: '1' }, { id: 'e21', from: 'n1', to: 'n4', kind: 'inheritance' }, { id: 'e22', from: 'n4', to: 'n1', kind: 'inheritance' }],
    })) }
    const msgs = checkDesign(docOf(d), req).map(c => `${c.level}: ${c.message}`)
    expect(msgs).toContain('warn: Member serves FR-99, which is not in the requirements.')
    expect(msgs.some(m => /^warn: Loan is made of Fine, but a part belongs to one whole/.test(m))).toBe(true)
    expect(msgs).toContain('warn: Member inherits from itself, through a loop of inheritance.')
    expect(msgs.some(m => /^tip: Loan doesn’t say which requirement it serves/.test(m))).toBe(true)
    expect(msgs).toContain('tip: “Title” isn’t a term in the requirements’ glossary. Use the business’s word, or add it to the glossary.')
  })
})
