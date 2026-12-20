import { describe, expect, it } from 'vitest'
import { emptyDesign } from './model.js'
import { addToTable, columnNames, groupsOf, guessType, makeTable, makeTablesFromGroups, newItem, scratchOf, sheetToItems, sheetToTable, withScratch } from './scratch.js'

const items = [
  newItem({ name: 'Owner name', type: 'TEXT', example: 'Sam Lee', group: 'Owner' }),
  newItem({ name: 'pet name', example: 'Biscuit', group: 'Pet' }),
  newItem({ name: 'owner phone', example: '555-0101', group: 'owner ' }),
  newItem({ name: 'visit date', type: 'DATE' }),
]

describe('scratch', () => {
  it('names columns and guesses types', () => {
    expect(columnNames(['Owner Name', 'ownerName', '', 'Pet #', 'owner name'])).toEqual(['owner_name', 'owner_name_2', 'column_3', 'pet_number', 'owner_name_3'])
    expect(guessType(['1', '22', ''])).toBe('INTEGER')
    expect(guessType(['45.00', '$12.50'])).toBe('DECIMAL(10,2)')
    expect(guessType(['2026-12-20'])).toBe('DATE')
    expect(guessType(['007'])).toBe('TEXT')
  })

  it('groups items, ignoring case and spaces, and makes a table per group', () => {
    expect(groupsOf(items).map(g => [g.name, g.items.length])).toEqual([['Owner', 2], ['Pet', 1]])
    const { design, tables } = makeTablesFromGroups(withScratch(emptyDesign(), { items }))
    expect(tables.map(t => t.name)).toEqual(['owner', 'pet'])
    expect(tables[0].columns.map(c => c.name)).toEqual(['owner_name', 'owner_phone'])
    expect(tables[0].columns.some(c => c.pk)).toBe(false)
    expect(tables[0].rows).toEqual([['Sam Lee', '555-0101']])
    // The ungrouped item stays in the list.
    expect(scratchOf(design).items.map(i => i.name)).toEqual(['visit date'])
  })

  it('adds picked items to an existing table', () => {
    let d = withScratch(emptyDesign(), { items })
    d = makeTable(d, [items[0]], 'owner').design
    const owner = d.tables[0]
    d = addToTable(d, [items[2], items[3]], owner.id)
    expect(d.tables[0].columns.map(c => [c.name, c.type])).toEqual([['owner_name', 'TEXT'], ['owner_phone', 'TEXT'], ['visit_date', 'DATE']])
    expect(d.tables[0].rows).toEqual([['Sam Lee', '555-0101', '']])
    expect(scratchOf(d).items.map(i => i.name)).toEqual(['pet name'])
  })

  it('turns the scratch sheet into items or a table', () => {
    const sheet = { headings: ['owner', 'visits', ''], rows: [['Sam', '3', ''], ['Ana', '1', ''], ['', '', '']] }
    expect(sheetToItems(sheet).map(i => [i.name, i.type, i.example])).toEqual([['owner', 'TEXT', 'Sam'], ['visits', 'INTEGER', '3']])
    const { table } = sheetToTable(emptyDesign(), sheet, 'Visit sheet')
    expect(table.name).toBe('visit_sheet')
    expect(table.rows).toEqual([['Sam', '3'], ['Ana', '1']])
  })
})
