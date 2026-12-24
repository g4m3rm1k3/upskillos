// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import RequirementsStudio from './index.jsx'
import { GUIDE, SECTIONS } from './sections.js'

describe('Requirements Studio', () => {
  beforeEach(() => localStorage.clear())
  afterEach(cleanup)

  it('has the guide’s help for every section it shows', () => {
    for (const s of SECTIONS) expect(GUIDE[s.id], s.id).toMatch(/\S/)
    expect(GUIDE.intro).toMatch(/BRD says why/)
    expect(GUIDE.agent).toMatch(/Implement all Must/)
  })

  it('adds a requirement with a stable ID and flags it until it serves an objective', () => {
    const { container } = render(<RequirementsStudio />)
    fireEvent.click(screen.getByRole('button', { name: /B5 Business and stakeholder requirements/ }))
    fireEvent.click(screen.getByRole('button', { name: /Add a requirement/ }))
    expect(container.querySelector('.rs-grid .rs-id').textContent).toBe('SR-01')
    fireEvent.change(screen.getByRole('textbox', { name: /needs to…, row 1/ }), { target: { value: 'Librarians need a dropdown of members' } })
    const review = () => screen.getByRole('region', { name: 'Review of this section' }).textContent
    expect(review()).toMatch(/Free of design: “dropdown”/)
    expect(review()).toMatch(/SR-01 serves no objective/)
    // An unknown link is marked.
    fireEvent.change(screen.getByRole('textbox', { name: /Serves, row 1/ }), { target: { value: 'BO-07' } })
    expect(review()).toMatch(/Links to BO-07, which is not in the document/)
  })

  it('previews the document beside the form, at the part this section writes, as you type', () => {
    render(<RequirementsStudio />)
    fireEvent.click(screen.getByRole('button', { name: /B5 Business and stakeholder requirements/ }))
    fireEvent.click(screen.getByRole('tab', { name: /Preview/ }))
    const preview = () => screen.getByRole('complementary', { name: 'Preview' })
    expect(preview().textContent).toMatch(/still empty, so the BRD leaves it out/)
    fireEvent.click(screen.getByRole('button', { name: /Add a requirement/ }))
    fireEvent.change(screen.getByRole('textbox', { name: /needs to…, row 1/ }), { target: { value: 'Members need to see what they owe' } })
    expect(preview().textContent).toContain('Members need to see what they owe')
    const here = preview().querySelector('.is-here')
    expect(here.textContent).toBe('6. Business and stakeholder requirements')
    // A PRD section opens the PRD; the tabs pick another document.
    fireEvent.click(screen.getByRole('button', { name: /P5 Functional requirements/ }))
    expect(within(preview()).getByRole('tab', { name: 'PRD' }).getAttribute('aria-selected')).toBe('true')
    fireEvent.click(within(preview()).getByRole('tab', { name: 'Build brief' }))
    expect(preview().querySelector('h1').textContent).toMatch(/^Build brief/)
  })

  it('opens the example, walks the stories, and writes the PRD and the build brief', () => {
    render(<RequirementsStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Example/ })); fireEvent.click(screen.getByRole('menuitem', { name: /Pinecrest/ }))
    fireEvent.click(screen.getByRole('button', { name: /P4 User stories/ }))
    const story = screen.getByRole('article', { name: 'Story US-02' })
    expect(within(story).getByRole('textbox', { name: 'US-02 action' }).value).toBe('to lend a copy by scanning it')
    fireEvent.click(screen.getByRole('button', { name: /Q2 Traceability/ }))
    expect(screen.getByRole('table').textContent).toContain('BO-01')
    fireEvent.click(screen.getByRole('tab', { name: 'Documents' }))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Pinecrest lending system: Business Requirements Document')
    fireEvent.click(screen.getByRole('tab', { name: 'Build brief' }))
    expect(screen.getByRole('heading', { level: 2, name: 'Open questions: do not guess these' })).toBeTruthy()
  })

  it('draws every diagram into the documents, not their Mermaid text', () => {
    const { container } = render(<RequirementsStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Example/ })); fireEvent.click(screen.getByRole('menuitem', { name: /Pinecrest/ }))
    fireEvent.click(screen.getByRole('tab', { name: 'Documents' }))
    // The BRD draws its future processes.
    expect(container.querySelectorAll('.rs-paper .rs-docfig svg.rs-uml').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('tab', { name: 'PRD' }))
    const paper = container.querySelector('.rs-paper')
    for (const kind of ['Use cases', 'Activity', 'Sequence', 'State machine']) expect(within(paper).getAllByRole('group', { name: new RegExp(`^${kind}:`) }).length, kind).toBeGreaterThan(0)
    // No Mermaid block is left as bare code: each sits folded under its picture.
    expect([...paper.querySelectorAll('pre')].filter(pre => /^(flowchart|sequenceDiagram|stateDiagram)/.test(pre.textContent) && !pre.closest('details'))).toEqual([])
    // A still drawing has nothing to click.
    expect(paper.querySelector('.rs-docfig [role=button]')).toBeNull()
    for (const name of ['Word', 'HTML', 'All documents (.zip)']) expect(screen.getByRole('button', { name: new RegExp(name.replace(/[.()]/g, '\\$&')) })).toBeTruthy()
  })

  const pick = name => fireEvent.keyDown(screen.getByRole('button', { name }), { key: 'Enter' })
  const panel = () => screen.getByRole('complementary', { name: 'Properties' })
  const goTo = sec => fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${sec} `) }))

  it('edits use cases on the canvas, and the stakeholders and stories follow', () => {
    render(<RequirementsStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Example/ })); fireEvent.click(screen.getByRole('menuitem', { name: /Pinecrest/ }))
    goTo('M1')
    pick('Actor Librarians')
    const name = within(panel()).getByRole('textbox', { name: 'Actor name' })
    fireEvent.change(name, { target: { value: 'Desk staff' } })
    fireEvent.keyDown(name, { key: 'Enter' })
    expect(screen.getByRole('button', { name: 'Actor Desk staff' })).toBeTruthy()
    fireEvent.click(within(panel()).getByRole('button', { name: /Use case for Desk staff/ }))
    fireEvent.change(within(panel()).getByRole('textbox', { name: 'Use case action' }), { target: { value: 'to shelve returned copies' } })
    expect(screen.getByRole('button', { name: 'Use case US-07: Shelve returned copies' })).toBeTruthy()
    // The stakeholder and the story are in the document.
    goTo('0.2')
    expect(screen.getByRole('textbox', { name: 'Stakeholder, row 2' }).value).toBe('Desk staff')
    goTo('P4')
    expect(screen.getByRole('textbox', { name: 'US-07 role' }).value).toBe('Desk staff')
  })

  it('zooms a diagram and gives it the whole window', () => {
    const { container } = render(<RequirementsStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Example/ })); fireEvent.click(screen.getByRole('menuitem', { name: /Pinecrest/ }))
    goTo('M1')
    const svg = () => screen.getByRole('group', { name: /Use case/ })
    const w = Number(svg().getAttribute('width'))
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(Number(svg().getAttribute('width'))).toBeCloseTo(w * 1.25)
    fireEvent.click(screen.getByRole('button', { name: '125%' }))
    expect(Number(svg().getAttribute('width'))).toBe(w)
    fireEvent.click(screen.getByRole('button', { name: /Full screen/ }))
    expect(container.querySelector('.rs-root.is-full')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(container.querySelector('.rs-root.is-full')).toBeNull()
  })

  it('edits a sequence diagram on the canvas, and its Mermaid follows', () => {
    render(<RequirementsStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Example/ })); fireEvent.click(screen.getByRole('menuitem', { name: /Pinecrest/ }))
    goTo('M3')
    pick('Message scan the copy')
    fireEvent.change(within(panel()).getByRole('textbox', { name: 'Message text' }), { target: { value: 'scan the copy barcode' } })
    fireEvent.change(within(panel()).getByRole('combobox', { name: 'Wrap in frame' }), { target: { value: 'opt' } })
    const text = screen.getByRole('textbox', { name: 'Lend a copy Mermaid' }).value
    expect(text).toContain('  opt condition\n    Librarian->>System: scan the copy barcode\n  end')
    // And the text edits the canvas.
    fireEvent.change(screen.getByRole('textbox', { name: 'Lend a copy Mermaid' }), { target: { value: `${text}  Librarian->>Reader: hello\n` } })
    expect(screen.getByRole('button', { name: 'Message hello' })).toBeTruthy()
    pick('Participant Reader')
    expect(panel().textContent).toMatch(/“Reader” isn’t a stakeholder, persona or glossary term yet/)
    fireEvent.click(within(panel()).getByRole('button', { name: 'Add to the glossary' }))
    expect(panel().textContent).toMatch(/“Reader” is named in the document/)
  })

  it('edits a state machine on the canvas', () => {
    render(<RequirementsStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Example/ })); fireEvent.click(screen.getByRole('menuitem', { name: /Pinecrest/ }))
    goTo('M4')
    pick('State Lost')
    fireEvent.click(within(panel()).getByRole('checkbox', { name: 'Can end here' }))
    expect(screen.getByRole('textbox', { name: 'A copy’s life Mermaid' }).value).not.toContain('Lost --> [*]')
    fireEvent.click(screen.getByRole('button', { name: /Transition from Lost/ }))
    fireEvent.change(within(panel()).getByRole('textbox', { name: 'Transition event' }), { target: { value: 'found' } })
    fireEvent.change(within(panel()).getByRole('combobox', { name: 'Transition to' }), { target: { value: 'Available' } })
    expect(screen.getByRole('textbox', { name: 'A copy’s life Mermaid' }).value).toContain('Lost --> Available : found')
  })

  it('edits an activity’s steps, and the process follows', () => {
    render(<RequirementsStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Example/ })); fireEvent.click(screen.getByRole('menuitem', { name: /Pinecrest/ }))
    goTo('M2')
    pick('Step 2: Scan the copy')
    fireEvent.click(within(panel()).getByRole('button', { name: 'Move step earlier' }))
    fireEvent.change(within(panel()).getByRole('textbox', { name: 'Step text' }), { target: { value: 'Scan the copy first' } })
    goTo('B6')
    expect(screen.getByRole('textbox', { name: 'Steps, one per line, row 1' }).value.split('\n').slice(0, 2)).toEqual(['Scan the copy first', 'Identify the member'])
  })

  it('opens the project linked to a Schema Studio project, or makes one from it', () => {
    localStorage.setItem('upskillos.schema-studio.projects', JSON.stringify([{ id: 'p1', name: 'Pizza', updatedAt: '2026-12-01T00:00:00Z' }]))
    localStorage.setItem('upskillos.schema-studio.project.p1', JSON.stringify({ tables: [], docData: { header: { name: 'Pizza nights' }, stakeholders: [{ name: 'Owners' }], requirements: [{ type: 'F', text: 'Drivers must record the delivery time' }], rules: [] } }))
    render(<RequirementsStudio />)
    act(() => { window.dispatchEvent(new CustomEvent('entry-link', { detail: { key: 'requirements-studio', search: '?schema=p1&sec=B5' } })) })
    expect(screen.getByRole('combobox', { name: 'Project' }).value).toBeTruthy()
    expect(screen.getByRole('textbox', { name: /needs to…, row 1/ }).value).toBe('Drivers must record the delivery time')
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('B5 Business and stakeholder requirements')
  })

  it('keeps the project between visits', async () => {
    const first = render(<RequirementsStudio />)
    fireEvent.change(screen.getByRole('textbox', { name: 'Title' }), { target: { value: 'Pizza nights' } })
    await new Promise(r => setTimeout(r, 400))
    first.unmount()
    render(<RequirementsStudio />)
    expect(screen.getByRole('textbox', { name: 'Title' }).value).toBe('Pizza nights')
    expect(screen.getByRole('combobox', { name: 'Project' }).textContent).toContain('Pizza nights')
  })
})
