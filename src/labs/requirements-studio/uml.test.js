import { describe, expect, it } from 'vitest'
import { activities, layoutSequence, layoutStates, layoutUseCases, modelChecks, parseSequence, parseStates, useCaseMermaid, useCases } from './uml.js'
import { exampleDoc } from './example.js'
import { setPath } from './model.js'

describe('sequence diagrams', () => {
  it('reads participants, messages, notes and frames in Mermaid syntax', () => {
    const s = parseSequence(`sequenceDiagram
  actor Librarian
  participant System as Lending system
  Librarian->>System: scan copy
  alt limit reached
    System-->>Librarian: the limit is 5
  else
    System-->>Librarian: due date
  end
  Note over Librarian,System: one desk visit`)
    expect(s.errors).toEqual([])
    expect(s.participants.map(p => [p.id, p.label, p.actor])).toEqual([['Librarian', 'Librarian', true], ['System', 'Lending system', false]])
    expect(s.events.map(e => e.kind)).toEqual(['msg', 'open', 'msg', 'else', 'msg', 'close', 'note'])
    expect(s.events[2]).toMatchObject({ from: 'System', to: 'Librarian', style: 'reply' })
    const l = layoutSequence(s)
    expect(l.frames[0].dividers).toHaveLength(1)
    expect(l.frames[0].h).toBeGreaterThan(60)
  })

  it('says which line it could not read, and why', () => {
    const s = parseSequence('A->>B scan\nalt x\nA->>B: ok')
    expect(s.errors).toEqual([
      { line: 1, message: 'A message needs a colon and its text: A->>B: what is sent.' },
      { line: 2, message: 'This frame is never closed with “end”.' }])
  })
})

describe('state machines', () => {
  it('reads states, events, start and end, and lays out back edges under the row', () => {
    const sm = parseStates(`stateDiagram-v2
  state "Out for delivery" as Out
  [*] --> Placed
  Placed --> Out : driver leaves
  Out --> Delivered : handed over
  Out --> Placed : address wrong
  Delivered --> [*]`)
    expect(sm.errors).toEqual([])
    expect(sm.states.map(s => s.label)).toEqual(['Out for delivery', 'Placed', 'Delivered'])
    const l = layoutStates(sm)
    const back = l.lines.find(e => e.label === 'address wrong')
    expect(back.path).toMatch(/ C /)
    expect(l.nodes.find(n => n.kind === 'end')).toBeTruthy()
  })

  it('flags no start, unreachable states and dead ends', () => {
    let d = exampleDoc()
    d = setPath(d, 'models.states', [{ name: 'Order', entity: 'Order', text: 'A --> B\nC --> A' }])
    const text = modelChecks(d).map(c => c.text).join('\n')
    expect(text).toMatch(/Order: no start/)
    d = setPath(d, 'models.states', [{ name: 'Order', entity: 'Loan', text: '[*] --> A\nA --> B\nC --> A' }])
    const again = modelChecks(d).map(c => c.text).join('\n')
    expect(again).toMatch(/nothing leads to C/)
    expect(again).toMatch(/B has no way out/)
  })
})

describe('drawn from the document', () => {
  it('makes a use case per story, with actors matched to stakeholders by name', () => {
    const uc = useCases(exampleDoc())
    expect(uc.actors.map(a => a.name)).toEqual(['Librarians', 'Members', 'Director'])
    expect(uc.cases[1]).toMatchObject({ id: 'US-02', label: 'Lend a copy by scanning it', actor: 'librarian' })
    const l = layoutUseCases(uc)
    expect(l.lines).toHaveLength(6)
    expect(useCaseMermaid(exampleDoc())).toContain('US_02(["Lend a copy by scanning it (US-02)"])')
  })

  it('makes an activity per process and flow', () => {
    expect(activities(exampleDoc()).map(a => [a.name, a.steps.length])).toEqual([['Borrow a book', 5], ['Member checks loans', 4], ['Librarian lends a copy', 4]])
  })

  it('finds nothing to fix in the example’s models', () => {
    expect(modelChecks(exampleDoc()).filter(c => c.level === 'warn')).toEqual([])
  })
})
