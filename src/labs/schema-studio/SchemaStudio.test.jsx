// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import SchemaStudio from './index.jsx'

describe('Schema Studio', () => {
  beforeEach(() => localStorage.clear())
  afterEach(cleanup)

  it('loads the example, flags it 1NF, and splits it into four 3NF tables', () => {
    const { container } = render(<SchemaStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Example/ }))
    const props = screen.getByRole('complementary', { name: 'Properties' })
    const list = within(props).getByRole('button', { name: /enrolment/ })
    expect(list.textContent).toContain('1NF')
    fireEvent.click(list)
    fireEvent.click(screen.getByRole('button', { name: /Apply the split/ }))
    const cards = container.querySelectorAll('.ss-card')
    expect(cards).toHaveLength(4)
    expect([...container.querySelectorAll('.ss-form text')].map(t => t.textContent)).toEqual(['3NF', '3NF', '3NF', '3NF'])
    expect(container.querySelector('.ss-code').textContent).toContain('CREATE TABLE lecturer')
  })

  it('adds a table and a column from the panel', () => {
    const { container } = render(<SchemaStudio />)
    fireEvent.click(screen.getByRole('button', { name: /Add table/ }))
    fireEvent.click(screen.getByRole('button', { name: /Add column/ }))
    expect(container.querySelector('.ss-code').textContent).toMatch(/CREATE TABLE new_table \(\n {2}new_table_id INTEGER PRIMARY KEY,\n {2}column_2 TEXT\n\);/)
  })
})
