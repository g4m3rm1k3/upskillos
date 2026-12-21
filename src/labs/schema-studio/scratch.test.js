import { describe, expect, it } from 'vitest'
import { emptyDesign } from './model.js'
import { addToTable, columnNames, groupsOf, guessType, itemsFromLines, makeTable, makeTablesFromGroups, newItem, parkItem, parseDelimited, pasteIntoSheet, pendingCount, scratchOf, sheetRepeats, sheetToItems, sheetToTable, updateItem, withScratch } from './scratch.js'
import { docDataOf } from './docs.js'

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
    // Each table starts with <table>_id as its key, numbered in the sample rows.
    expect(tables[0].columns.map(c => c.name)).toEqual(['owner_id', 'owner_name', 'owner_phone'])
    expect(tables[0].columns.filter(c => c.pk).map(c => [c.name, c.type])).toEqual([['owner_id', 'INTEGER']])
    expect(tables[0].rows).toEqual([['1', 'Sam Lee', '555-0101']])
    // The ungrouped item stays in the list.
    expect(scratchOf(design).items.filter(i => !i.tableId).map(i => i.name)).toEqual(['visit date'])
  })

  it('adds picked items to an existing table', () => {
    let d = withScratch(emptyDesign(), { items })
    d = makeTable(d, [items[0]], 'owner').design
    const owner = d.tables[0]
    d = addToTable(d, [items[2], items[3]], owner.id)
    expect(d.tables[0].columns.map(c => [c.name, c.type])).toEqual([['owner_id', 'INTEGER'], ['owner_name', 'TEXT'], ['owner_phone', 'TEXT'], ['visit_date', 'DATE']])
    expect(d.tables[0].rows).toEqual([['1', 'Sam Lee', '555-0101', '']])
    expect(scratchOf(d).items.filter(i => !i.tableId).map(i => i.name)).toEqual(['pet name'])
    // Nothing is lost: deleting the table brings its items back to the list.
    expect(scratchOf(d).items).toHaveLength(items.length)
    expect(pendingCount(d)).toBe(1)
    const gone = { ...d, tables: [] }
    expect(scratchOf(gone).items.filter(i => !i.tableId).map(i => i.name)).toEqual(items.map(i => i.name))
    expect(pendingCount(gone)).toBe(items.length)
  })

  it('turns the scratch sheet into items or a table', () => {
    const sheet = { headings: ['owner', 'visits', ''], rows: [['Sam', '3', ''], ['Ana', '1', ''], ['', '', '']] }
    expect(sheetToItems(sheet).map(i => [i.name, i.type, i.example])).toEqual([['owner', 'TEXT', 'Sam'], ['visits', 'INTEGER', '3']])
    const { table } = sheetToTable(emptyDesign(), sheet, 'Visit sheet')
    expect(table.name).toBe('visit_sheet')
    expect(table.columns[0]).toMatchObject({ name: 'visit_sheet_id', pk: true })
    expect(table.rows).toEqual([['1', 'Sam', '3'], ['2', 'Ana', '1']])
    // An ID already among the columns becomes the key; no second one is added.
    const own = sheetToTable(emptyDesign(), { headings: ['id', 'owner'], rows: [['7', 'Sam']] }, 'Owner').table
    expect(own.columns.map(c => [c.name, c.pk])).toEqual([['id', true], ['owner', false]])
    expect(own.rows).toEqual([['7', 'Sam']])
  })
})

describe('scratch, second round', () => {
  it('adds items from typed lines, with optional type, example and group', () => {
    const got = itemsFromLines('owner name\nowner phone | text | 555-0101 | Owner\n\npet birth date | DATE\nnickname | Biscuit\nvet name | | Dr Patel | Vet')
    expect(got.map(i => [i.name, i.type, i.example, i.group])).toEqual([
      ['owner name', 'TEXT', '', ''], ['owner phone', 'TEXT', '555-0101', 'Owner'], ['pet birth date', 'DATE', '', ''], ['nickname', 'TEXT', 'Biscuit', ''],
      ['vet name', 'TEXT', 'Dr Patel', 'Vet'],
    ])
  })

  it('makes required items NOT NULL and only the ticked groups into tables', () => {
    const list = [newItem({ name: 'owner name', group: 'Owner', required: true }), newItem({ name: 'pet name', group: 'Pet' })]
    const { design, tables } = makeTablesFromGroups(withScratch(emptyDesign(), { items: list }), new Set(['owner']))
    expect(tables.map(t => t.name)).toEqual(['owner'])
    expect(tables[0].columns[1]).toMatchObject({ name: 'owner_name', notNull: true })
    expect(scratchOf(design).items.filter(i => !i.tableId).map(i => i.name)).toEqual(['pet name'])
  })

  it('parks an item into 2.2 as left out, keeps its reason in step, and takes it back out', () => {
    const it = newItem({ name: 'visit total' })
    let d = withScratch(emptyDesign(), { items: [it] })
    d = parkItem(d, it.id, true)
    d = updateItem(d, it.id, { reason: 'Derived from the lines and prices' })
    expect(groupsOf(scratchOf(d).items)).toEqual([])
    expect(pendingCount(d)).toBe(0)
    expect(docDataOf(d).candidates).toEqual([{ ref: '', candidate: 'visit total', decision: 'Left out', reason: 'Derived from the lines and prices', fromScratch: it.id }])
    d = parkItem(d, it.id, false)
    expect(docDataOf(d).candidates).toEqual([])
    expect(pendingCount(d)).toBe(1)
  })

  it('pastes spreadsheet cells into the sheet and finds repeated values', () => {
    const sheet = { headings: ['', ''], rows: [['', '']] }
    const pasted = pasteIntoSheet(sheet, -1, 0, 'owner\tphone\tpet\nSam Lee\t555-0101\tBiscuit\nsam lee \t555-0101\tRex\nAna\t555-0199\tMilo\n')
    expect(pasted.headings).toEqual(['owner', 'phone', 'pet'])
    expect(pasted.rows.length).toBe(3)
    const rep = sheetRepeats(pasted)
    expect(rep[0].get('sam lee')).toEqual({ count: 2, n: 0 })
    expect(rep[1].get('555-0101').count).toBe(2)
    expect(rep[2].size).toBe(0)
    expect(parseDelimited('a,"b, c",d\n1,2,3')).toEqual([['a', 'b, c', 'd'], ['1', '2', '3']])
  })
})

describe('the example tool list', () => {
  it('becomes a table whose rows suggest the cutter, maker and holder splits', async () => {
    const { exampleToolList, sheetToTable } = await import('./scratch.js')
    const { suggestFds } = await import('./model.js')
    const { table } = sheetToTable({ tables: [] }, exampleToolList(), 'tool_list')
    expect(table.rows).toHaveLength(14)
    expect(table.columns.find(c => c.name === 'diameter').type).toBe('REAL')
    const fds = suggestFds(table).map(f => `${f.from}>${f.to}`)
    for (const want of ['manufacturer_part>diameter', 'manufacturer_part>manufacturer', 'manufacturer>manufacturer_phone', 'holder>holder_type'])
      expect(fds).toContain(want)
    // Not decided by the cutter: where this copy of it lives.
    expect(fds).not.toContain('manufacturer_part>drawer')
    expect(fds).not.toContain('manufacturer_part>gauge_length')
  })
})

describe('the example tool list, split', () => {
  it('says the cutter does not decide the holder, and lengths are REAL', async () => {
    const { exampleToolList, sheetToTable } = await import('./scratch.js')
    const { suggestFds } = await import('./model.js')
    const { table } = sheetToTable({ tables: [] }, exampleToolList(), 'tool_list')
    const fds = suggestFds(table).map(f => `${f.from}>${f.to}`)
    expect(fds).not.toContain('manufacturer_part>holder')
    expect(table.columns.find(c => c.name === 'gauge_length').type).toBe('REAL')
    expect(table.columns.find(c => c.name === 'overall_length').type).toBe('REAL')
  })
})
