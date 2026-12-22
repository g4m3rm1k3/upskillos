// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import SchemaStudio from './index.jsx'

const sqlText = container => {
  fireEvent.click(screen.getByRole('tab', { name: 'SQL' }))
  return screen.getByRole('textbox', { name: 'SQL schema (editable)' }).value
}

describe('Schema Studio', () => {
  beforeEach(() => localStorage.clear())
  afterEach(cleanup)

  it('keeps foreign key destinations visible and editable in Properties', () => {
    render(<SchemaStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Example/ }))
    const panel = () => within(screen.getByRole('complementary', { name: 'Properties' }))
    fireEvent.click(panel().getByRole('button', { name: /stock_order/ }))
    const link = panel().getByRole('button', { name: 'FK → stock_order.order_id' })
    fireEvent.click(link)
    expect(link.getAttribute('aria-expanded')).toBe('true')
    expect(panel().getByRole('combobox', { name: 'References column' }).value).toBe('order_id')
    fireEvent.click(panel().getByRole('button', { name: 'Show only related' }))
    expect(panel().getByRole('button', { name: 'FK → stock_item.item_id' })).toBeTruthy()
  })

  it('creates the first table from the empty diagram and selects it for editing', () => {
    const { container } = render(<SchemaStudio />)
    fireEvent.click(screen.getByRole('button', { name: 'Create first table' }))
    expect(screen.queryByText('Create first table')).toBeNull()
    expect(screen.getByRole('button', { name: /Add column/ })).toBeTruthy()
    expect(sqlText(container)).toContain('CREATE TABLE new_table')
  })

  it('loads the example, flags the sheet 1NF, and splits it into 3NF tables', () => {
    const { container } = render(<SchemaStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Example/ }))
    const list = screen.getByRole('complementary', { name: 'Properties' }).querySelector('.ss-tablelist')
    const item = within(list).getByRole('button', { name: /visit_sheet/ })
    expect(item.textContent).toContain('1NF')
    fireEvent.click(item)
    fireEvent.click(screen.getByRole('button', { name: /Apply the split/ }))
    expect(container.querySelectorAll('.ss-card')).toHaveLength(9)
    expect(new Set([...container.querySelectorAll('.ss-form text')].map(t => t.textContent))).toEqual(new Set(['3NF']))
    expect(sqlText(container)).toContain('CREATE TABLE owner')
  })

  it('walks the document guided: a step card per section, its lesson, and on to the next', () => {
    render(<SchemaStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Example/ }))
    fireEvent.click(screen.getByRole('tab', { name: 'Docs' }))
    fireEvent.click(screen.getByRole('button', { name: /Guided/ }))
    const card = () => screen.getByLabelText('Guided step')
    expect(card().textContent).toContain('Step 1 of 16')
    fireEvent.click(within(card()).getByRole('button', { name: /0.2 Stakeholders/ }))
    expect(card().textContent).toContain('Step 2 of 16')
    expect(within(card()).getByRole('button', { name: /Learn it first: Sprint 8/ })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: '0.2 Stakeholders' })).toBeTruthy()
  })

  it('adds a table and a column from the panel', () => {
    const { container } = render(<SchemaStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Add table/ }))
    fireEvent.click(screen.getByRole('button', { name: /Add column/ }))
    expect(sqlText(container)).toMatch(/CREATE TABLE new_table \(\n {2}new_table_id INTEGER PRIMARY KEY,\n {2}column_2 TEXT\n\);/)
  })

  it('renames a table by double-clicking its title on the diagram', () => {
    const { container } = render(<SchemaStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Example/ }))
    const card = [...container.querySelectorAll('.ss-card')].find(g => g.textContent.includes('supplier'))
    fireEvent.pointerDown(card, { button: 0 })
    fireEvent.pointerDown(card, { button: 0 })
    const input = screen.getByRole('textbox', { name: 'Table name' })
    fireEvent.change(input, { target: { value: 'vendor' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    // The ID column follows the table's name, and so do the foreign keys named for it.
    expect(sqlText(container)).toMatch(/vendor_id INTEGER( NOT NULL)? REFERENCES vendor\(vendor_id\)/)
  })

  it('changes a line end from the diagram, and the column follows', () => {
    const { container } = render(<SchemaStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Example/ }))
    // The first relationship is stock_item.supplier_id → supplier; its child end is the first target.
    fireEvent.pointerDown(container.querySelector('.ss-endhit'))
    fireEvent.click(screen.getByRole('menuitemradio', { name: /Zero or one/ }))
    expect(sqlText(container)).toContain('supplier_id INTEGER NOT NULL UNIQUE REFERENCES supplier(supplier_id)')
  })

  it('marks unchecked FDs 3NF?, and an FD entered in the grid shows the 3NF break', () => {
    const { container } = render(<SchemaStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Add table/ }))
    fireEvent.click(screen.getByRole('button', { name: /Add column/ }))
    fireEvent.click(screen.getByRole('button', { name: /Add column/ }))
    expect(container.querySelector('.ss-form text').textContent).toBe('3NF?')
    fireEvent.click(screen.getByRole('tab', { name: 'Normalization' }))
    const grid = screen.getByRole('table', { name: /Functional dependencies of new_table/ })
    const row3 = within(grid).getAllByRole('row')[1]
    fireEvent.click(within(row3).getByRole('button', { name: 'column_2' }))
    expect(within(grid).getByText('Transitive (breaks 3NF)')).toBeTruthy()
    fireEvent.click(screen.getByRole('tab', { name: 'Diagram' }))
    expect(container.querySelector('.ss-form text').textContent).toBe('2NF')
  })

  it('browses and queries the live database', async () => {
    const { container } = render(<SchemaStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Example/ }))
    fireEvent.click(screen.getByRole('tab', { name: 'Database' }))
    fireEvent.click(await screen.findByTitle('Browse supplier'))
    expect(container.querySelector('.db-grid').textContent).toContain('PetMed Wholesale')
    fireEvent.change(screen.getByRole('textbox', { name: 'SQL query' }), { target: { value: "INSERT INTO stock_item VALUES (9, 'Gauze', 1, -5, 1);" } })
    fireEvent.click(screen.getByRole('button', { name: /Run/ }))
    expect(container.querySelector('.ss-err').textContent).toMatch(/CHECK/)
  })

  it('colours the SQL and can hide the normal-form marks', () => {
    const { container } = render(<SchemaStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Example/ }))
    expect(container.querySelectorAll('.ss-badge-NF').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('checkbox', { name: /Normal forms/ }))
    expect(container.querySelectorAll('.ss-badge-NF, .ss-form').length).toBe(0)
    sqlText(container)
    expect([...container.querySelectorAll('.ss-sqled-layer .token.keyword')].map(k => k.textContent)).toContain('CREATE')
  })
})
