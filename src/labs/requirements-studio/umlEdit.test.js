import { describe, expect, it } from 'vitest'
import * as E from './umlEdit.js'
import { parseSequence, parseStates, useCases } from './uml.js'
import { exampleDoc } from './example.js'
import { idOf } from './model.js'

describe('use cases edit stakeholders and stories', () => {
  it('adds an actor as a stakeholder and a use case as a story it plays', () => {
    let d = exampleDoc()
    const r = E.addActor(d, 'Volunteer')
    d = E.addUseCase(r.doc, r.name, 'shelve returned copies')
    expect(d.stakeholders.at(-1)).toMatchObject({ name: 'Volunteer', type: 'user' })
    expect(d.prd.stories.at(-1)).toMatchObject({ role: 'Volunteer', action: 'shelve returned copies' })
    const uc = useCases(d)
    expect(uc.cases.at(-1)).toMatchObject({ id: 'US-07', actor: 'volunteer' })
  })

  it('renames an actor in its stakeholder, the requirements that name it, and its stories', () => {
    const d = E.renameActor(exampleDoc(), 'librarian', 'Desk staff')
    expect(d.stakeholders[1].name).toBe('Desk staff')
    expect(d.brd.needs.find(n => idOf('needs', n) === 'SR-01').stakeholder).toBe('Desk staff')
    expect(d.prd.stories.filter(s => s.role === 'Desk staff')).toHaveLength(3)
  })

  it('moves a use case to another actor, and deletes one', () => {
    let d = E.updateStory(exampleDoc(), 'US-05', { role: 'librarian' })
    expect(useCases(d).cases.find(c => c.id === 'US-05').actor).toBe('librarian')
    d = E.removeUseCase(d, 'US-05')
    expect(d.prd.stories.map(s => idOf('stories', s))).not.toContain('US-05')
  })
})

describe('activities edit the steps', () => {
  it('keeps what Schema Studio added to a process step', () => {
    let d = exampleDoc()
    d.brd.processes[0].steps[1].touches = [{ thing: 'Copy', crud: ['R'] }]
    const ref = { kind: 'process', index: 0 }
    d = E.addStep(d, ref, 0, 'Greet the member')
    d = E.renameStep(d, ref, 2, 'Scan the barcode')
    expect(d.brd.processes[0].steps[2]).toMatchObject({ text: 'Scan the barcode', touches: [{ thing: 'Copy', crud: ['R'] }] })
    d = E.moveStep(d, ref, 0, 1)
    expect(E.activitySteps(d, ref).slice(0, 2)).toEqual(['Identify the member', 'Greet the member'])
  })

  it('writes a flow’s steps back as a → b → c', () => {
    const ref = { kind: 'flow', index: 0 }
    const d = E.removeStep(exampleDoc(), ref, 3)
    expect(d.prd.flows[0].steps).toBe('Open site → sign in → see items with due dates')
  })
})

describe('sequence diagrams edit their Mermaid', () => {
  const start = 'sequenceDiagram\n  actor Librarian\n  participant System\n  Librarian->>System: scan the copy\n'

  it('adds participants and messages, renames one everywhere, and wraps a message in a frame', () => {
    let t = E.seqAddParticipant(start, 'Email service')
    t = E.seqAddMessage(t, undefined, { from: 'System', to: 'EmailService', style: 'async', text: 'send reminder' })
    t = E.seqRenameParticipant(t, 'System', 'Lending')
    t = E.seqWrapInFrame(t, 1, 'opt', 'loan due in 3 days')
    expect(t).toBe(`sequenceDiagram
  actor Librarian
  participant Lending
  participant EmailService as Email service
  Librarian->>Lending: scan the copy
  opt loan due in 3 days
    Lending-)EmailService: send reminder
  end
`)
    expect(parseSequence(t).errors).toEqual([])
  })

  it('removes a frame but keeps what was in it, and adds an else branch', () => {
    let t = E.seqWrapInFrame(start, 0, 'alt', 'copy available')
    t = E.seqAddElse(t, 0)
    expect(parseSequence(t).events.map(e => e.kind)).toEqual(['open', 'msg', 'else', 'msg', 'close'])
    t = E.seqRemoveEvent(t, 0)
    expect(parseSequence(t).events.map(e => e.kind)).toEqual(['msg', 'msg'])
  })
})

describe('state machines edit their Mermaid', () => {
  it('adds states and transitions, marks start and end, renames by label', () => {
    let t = E.smAddState('stateDiagram-v2\n', 'Placed')
    t = E.smAddState(t, 'Out for delivery')
    t = E.smAddTransition(t, 'Placed', 'OutForDelivery', 'driver leaves')
    t = E.smSetStart(t, 'Placed', true)
    t = E.smSetEnd(t, 'OutForDelivery', true)
    t = E.smRenameState(t, 'Placed', 'Order placed')
    expect(t).toBe(`stateDiagram-v2
  state "Order placed" as Placed
  state "Out for delivery" as OutForDelivery
  [*] --> Placed
  Placed --> OutForDelivery : driver leaves
  OutForDelivery --> [*]
`)
    const sm = parseStates(t)
    expect(sm.errors).toEqual([])
    t = E.smRemoveState(t, 'OutForDelivery')
    expect(parseStates(t).transitions).toEqual([{ from: '[*]', to: 'Placed', label: '', line: 3 }])
    expect(parseStates(t).states.map(x => x.label)).toEqual(['Order placed'])
  })

  it('keeps a state that has no transitions yet', () => {
    expect(parseStates(E.smAddState('stateDiagram-v2\n', 'Idle')).states.map(s => s.id)).toEqual(['Idle'])
  })
})
