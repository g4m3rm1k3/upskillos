// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import UmlStudio from './index.jsx'

const panel = () => screen.getByRole('complementary', { name: 'Properties' })
const pick = name => fireEvent.keyDown(screen.getByRole('button', { name }), { key: 'Enter' })

describe('UML Studio', () => {
  beforeEach(() => localStorage.clear())
  afterEach(cleanup)

  it('starts a class diagram from the canvas and brings back the prompt on undo', () => {
    render(<UmlStudio />)
    fireEvent.click(screen.getByRole('button', { name: 'Add first class' }))
    expect(screen.getByRole('button', { name: 'class NewClass' })).toBeTruthy()
    expect(screen.queryByText('Add first class')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(screen.getByRole('button', { name: 'Add first class' })).toBeTruthy()
  })

  it('opens the example with its requirements, and edits a class in the properties panel', () => {
    render(<UmlStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Example/ })); fireEvent.click(screen.getByRole('menuitem', { name: /Pinecrest/ }))
    expect(screen.getByRole('combobox', { name: 'Requirements project' }).selectedOptions[0].textContent).toBe('Example: Pinecrest lending system')
    pick('class Member')
    expect(within(panel()).getByRole('textbox', { name: 'Attributes 1 name' }).value).toBe('name')
    fireEvent.click(within(panel()).getByRole('button', { name: /Attribute$/ }))
    fireEvent.change(within(panel()).getByRole('textbox', { name: 'Attributes 3 name' }), { target: { value: 'joinedOn' } })
    fireEvent.change(within(panel()).getByRole('textbox', { name: 'Attributes 3 type' }), { target: { value: 'Date' } })
    expect(screen.getByRole('button', { name: 'class Member' }).textContent).toContain('-joinedOn: Date')
    // It serves stories and requirements, picked from the linked project.
    expect(within(panel()).getByText('FR-01').closest('li').textContent).toMatch(/register a member/)
    fireEvent.change(within(panel()).getByRole('combobox', { name: 'Add a requirement it serves' }), { target: { value: 'FR-04' } })
    expect(within(panel()).getByText('FR-04')).toBeTruthy()
    // Renaming happens on Enter.
    const name = within(panel()).getByRole('textbox', { name: 'Name' })
    fireEvent.change(name, { target: { value: 'Borrower' } })
    fireEvent.keyDown(name, { key: 'Enter' })
    expect(screen.getByRole('button', { name: 'class Borrower' })).toBeTruthy()
  })

  it('opens the Quality Lab example: its design serves every Must requirement', () => {
    render(<UmlStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Example/ }))
    fireEvent.click(screen.getByRole('menuitem', { name: /Quality Lab/ }))
    expect(screen.getByRole('combobox', { name: 'Requirements project' }).selectedOptions[0].textContent).toBe('Example: Quality Lab')
    expect(screen.getByRole('list', { name: 'Requirements served' }).querySelectorAll('.is-gap')).toHaveLength(0)
    fireEvent.click(screen.getByRole('tab', { name: /Checks/ }))
    expect(screen.queryAllByText('Fix')).toHaveLength(0)
  })

  it('reads a relationship aloud, and changes it', () => {
    render(<UmlStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Example/ })); fireEvent.click(screen.getByRole('menuitem', { name: /Pinecrest/ }))
    pick('Relationship Member to Loan')
    expect(within(panel()).getByLabelText('Read aloud').textContent).toBe('Each Member holds 0..5 Loans; each Loan belongs to one Member.')
    fireEvent.change(within(panel()).getByRole('combobox', { name: 'Relationship kind' }), { target: { value: 'aggregation' } })
    expect(within(panel()).getByLabelText('Read aloud').textContent).toBe('A Member has 0..5 Loans, which can exist without it.')
    fireEvent.click(within(panel()).getByRole('button', { name: /Reverse/ }))
    expect(within(panel()).getByLabelText('Read aloud').textContent).toBe('A Loan has one Member, which can exist without it.')
  })

  it('adds classes and connects them by dragging the handle', () => {
    render(<UmlStudio />)
    fireEvent.click(screen.getByRole('button', { name: /^Class$/ }))
    fireEvent.click(screen.getByRole('button', { name: /^Class$/ }))
    expect(screen.getByRole('button', { name: 'class NewClass2' })).toBeTruthy()
    pick('class NewClass')
    const handle = screen.getByRole('button', { name: 'Drag to another element to connect' })
    const svg = screen.getByRole('group', { name: 'Classes' })
    fireEvent.pointerDown(handle, { button: 0, clientX: 200, clientY: 80 })
    // The second class sits to the right of the first (x 280 onwards).
    fireEvent.pointerMove(svg, { clientX: 320, clientY: 70 })
    fireEvent.pointerUp(svg, { clientX: 320, clientY: 70 })
    expect(within(panel()).getByLabelText('Read aloud').textContent).toMatch(/^Each NewClass is linked to some NewClass2/)
  })

  it('writes the design document, and lists the checks', () => {
    render(<UmlStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Example/ })); fireEvent.click(screen.getByRole('menuitem', { name: /Pinecrest/ }))
    fireEvent.click(screen.getByRole('tab', { name: /Document/ }))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Pinecrest lending system: Design')
    expect(screen.getByRole('heading', { level: 2, name: 'Traceability' })).toBeTruthy()
    expect(screen.getAllByRole('group', { name: /Lending: classes|System: components/ })).toHaveLength(2)
    fireEvent.click(screen.getByRole('tab', { name: /Checks/ }))
    expect(screen.queryAllByText('Fix')).toHaveLength(0)
    expect(screen.getAllByText('Tip').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('tab', { name: /Guide/ }))
    expect(screen.getByRole('heading', { level: 2, name: 'Relationships' })).toBeTruthy()
  })
})
