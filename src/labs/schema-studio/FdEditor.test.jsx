// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import FdEditor from './FdEditor.jsx'
import { exampleToolList, sheetToTable } from './scratch.js'

afterEach(cleanup)

describe('FD suggestions', () => {
  it('groups what the rows suggest by the deciding column, and accepts a group at once', () => {
    let { design } = sheetToTable({ tables: [] }, exampleToolList(), 'tool_list')
    const commit = d => { design = d }
    render(<FdEditor design={design} table={design.tables[0]} commit={commit} />)
    const btn = screen.getByRole('button', { name: /Accept all/, description: /Set manufacturer_part as what decides/ })
    fireEvent.click(btn)
    const t = design.tables[0]
    for (const n of ['description', 'diameter', 'flutes', 'manufacturer']) expect(t.columns.find(c => c.name === n).dependsOn).toEqual(['manufacturer_part'])
    expect(t.columns.find(c => c.name === 'drawer').dependsOn).toEqual([])
  })
})

describe('suggestion groups', () => {
  it('leaves out what is only true through another column, and merges columns that decide each other', async () => {
    const { suggestionGroups } = await import('./model.js')
    const { table } = sheetToTable({ tables: [] }, exampleToolList(), 'tool_list')
    const g = Object.fromEntries(suggestionGroups(table).map(x => [x.from, x]))
    expect(g.manufacturer_part.also).toEqual(['description'])
    expect(g.manufacturer_part.to).toContain('manufacturer')
    expect(g.manufacturer_part.to).not.toContain('manufacturer_phone')
    expect(g.description).toBeUndefined()
    expect(g.manufacturer.to).toEqual(['manufacturer_phone'])
    expect(g.holder.to).toEqual(['holder_type'])
  })
})

describe('the tool list, all suggestions accepted', () => {
  it('splits into tools, cutters, makers and holders', async () => {
    const { splitTable, suggestionGroups, updateColumn } = await import('./model.js')
    let { design } = sheetToTable({ tables: [] }, exampleToolList(), 'tool_list')
    for (const g of suggestionGroups(design.tables[0])) for (const to of g.to) {
      const t = design.tables[0]
      design = updateColumn(design, t.id, t.columns.find(c => c.name === to).id, { dependsOn: [g.from] })
    }
    const parts = splitTable(design.tables[0], ['tool_list'])
    const shape = Object.fromEntries(parts.map(p => [p.columns.find(c => c.pk).name, p.columns.filter(c => !c.pk).map(c => c.name).sort()]))
    expect(shape).toEqual({
      tool_list_id: ['cabinet', 'drawer', 'gauge_length', 'holder', 'manufacturer_part', 'tool_number'],
      manufacturer_part: ['corner_radius', 'description', 'diameter', 'flutes', 'length_of_cut', 'manufacturer', 'overall_length', 'type'],
      manufacturer: ['manufacturer_phone'],
      holder: ['holder_type'],
    })
  })
})
