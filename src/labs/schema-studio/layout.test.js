import { describe, expect, it } from 'vitest'
import { CARD_W, geometry } from './Diagram.jsx'
import { exampleDesign } from './examples.js'
import { arrange } from './layout.js'
import { applySplit, relationships } from './model.js'

function overlaps(design) {
  const geo = geometry(design)
  const box = t => ({ x0: t.x, x1: t.x + CARD_W, y0: t.y, y1: t.y + geo.cards[t.id].height })
  const out = []
  design.tables.forEach((a, i) => design.tables.slice(i + 1).forEach(b => {
    const p = box(a), q = box(b)
    if (p.x0 < q.x1 && q.x0 < p.x1 && p.y0 < q.y1 && q.y0 < p.y1) out.push([a.name, b.name])
  }))
  return out
}

describe('arrange', () => {
  it('puts every parent left of its children, with no overlapping cards', () => {
    const d0 = exampleDesign()
    const d = arrange(applySplit(d0, d0.tables[0].id))
    expect(overlaps(d)).toEqual([])
    for (const r of relationships(d)) {
      if (r.from.id !== r.to.id) expect(r.to.x).toBeLessThan(r.from.x)
    }
  })

  it('survives a cycle of foreign keys', () => {
    const d = exampleDesign()
    const [, supplier, item] = d.tables
    supplier.columns.push({ ...item.columns[0], id: 'cyc', name: 'main_item_id', pk: false, fk: { table: 'stock_item', column: 'item_id' } })
    expect(overlaps(arrange(d))).toEqual([])
  })
})

describe('focus', () => {
  it('keeps a table and its neighbours, as far as asked', async () => {
    const { focusDesign } = await import('./layout.js')
    const { newColumn } = await import('./model.js')
    const t = (id, name, fk) => ({ id, name, x: 0, y: 0, rows: [], columns: [newColumn('id', { pk: true }), ...(fk ? [newColumn(`${fk}_id`, { fk: { table: fk, column: 'id' } })] : [])] })
    const d = { tables: [t('a', 'a'), t('b', 'b', 'a'), t('c', 'c', 'b'), t('d', 'd')] }
    expect(focusDesign(d, 'b', 1).tables.map(x => x.id).sort()).toEqual(['a', 'b', 'c'])
    expect(focusDesign(d, 'a', 1).tables.map(x => x.id).sort()).toEqual(['a', 'b'])
    expect(focusDesign(d, 'a', 2).tables.map(x => x.id).sort()).toEqual(['a', 'b', 'c'])
    // Parents only, all the way up; children only.
    expect(focusDesign(d, 'c', Infinity, { dir: 'up' }).tables.map(x => x.id).sort()).toEqual(['a', 'b', 'c'])
    expect(focusDesign(d, 'b', Infinity, { dir: 'up' }).tables.map(x => x.id).sort()).toEqual(['a', 'b'])
    expect(focusDesign(d, 'b', Infinity, { dir: 'down' }).tables.map(x => x.id).sort()).toEqual(['b', 'c'])
  })

  it('keeps only the linking columns of the other tables, when asked', async () => {
    const { focusDesign } = await import('./layout.js')
    const { newColumn } = await import('./model.js')
    const a = { id: 'a', name: 'a', x: 0, y: 0, rows: [['1', 'x']], columns: [newColumn('id', { pk: true }), newColumn('name')] }
    const b = { id: 'b', name: 'b', x: 0, y: 0, rows: [], columns: [newColumn('id', { pk: true }), newColumn('a_id', { fk: { table: 'a', column: 'id' } }), newColumn('note')] }
    const f = focusDesign({ tables: [a, b] }, 'b', 1, { keysOnly: true })
    expect(f.tables.find(t => t.id === 'a').columns.map(c => c.name)).toEqual(['id'])
    expect(f.tables.find(t => t.id === 'a').rows).toEqual([['1']])
    expect(f.tables.find(t => t.id === 'b').columns).toHaveLength(3)
  })
})
