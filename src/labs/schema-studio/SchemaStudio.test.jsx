// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import SchemaStudio from './index.jsx'

const sqlText = container => {
  fireEvent.click(screen.getByRole('tab', { name: 'SQL' }))
  return container.querySelector('.ss-code').textContent
}

describe('Schema Studio', () => {
  beforeEach(() => localStorage.clear())
  afterEach(cleanup)

  it('loads the example, flags the sheet 1NF, and splits it into 3NF tables', () => {
    const { container } = render(<SchemaStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Example/ }))
    const props = screen.getByRole('complementary', { name: 'Properties' })
    const item = within(props).getByRole('button', { name: /visit_sheet/ })
    expect(item.textContent).toContain('1NF')
    fireEvent.click(item)
    fireEvent.click(screen.getByRole('button', { name: /Apply the split/ }))
    expect(container.querySelectorAll('.ss-card')).toHaveLength(9)
    expect(new Set([...container.querySelectorAll('.ss-form text')].map(t => t.textContent))).toEqual(new Set(['3NF']))
    expect(sqlText(container)).toContain('CREATE TABLE owner')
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
    expect(sqlText(container)).toContain('REFERENCES vendor(supplier_id)')
  })

  it('changes a line end from the diagram, and the column follows', () => {
    const { container } = render(<SchemaStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Example/ }))
    // The first relationship is stock_item.supplier_id → supplier; its child end is the first target.
    fireEvent.pointerDown(container.querySelector('.ss-endhit'))
    fireEvent.click(screen.getByRole('menuitemradio', { name: /Zero or one/ }))
    expect(sqlText(container)).toContain('supplier_id INTEGER NOT NULL UNIQUE REFERENCES supplier(supplier_id)')
  })
})
