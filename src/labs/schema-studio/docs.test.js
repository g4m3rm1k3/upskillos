import { describe, expect, it } from 'vitest'
import { exampleDesign } from './examples.js'
import { designDoc, docImages, mermaidErd } from './docs.js'

describe('design document', () => {
  const design = exampleDesign()
  const md = designDoc(design, { title: 'Vet clinic', date: '2026-12-20' })

  it('fills in the parts the design knows and leaves the rest blank', () => {
    expect(md).toMatch(/^# Vet clinic: Database Requirements and Design/)
    expect(md).toContain('| STOCK_ORDER | order_id (PK), item_id (FK),')
    expect(md).toContain('#### visit_sheet')
    expect(md).toContain('2NF? No: partial dependencies on part of the key (visit_id, treatment_code): visit_id → visit_date, pet_id, vet_id; treatment_code → treatment_name, unit_price.')
    expect(md).toContain('3NF? No (it isn’t in 2NF either): transitive dependencies through non-key columns: pet_id → pet_name, species, owner_id;')
    expect(md).toContain('\n\nEntity: supplier. Identifier: supplier_id\n\n| Attribute')
    expect(md).toContain('- Author:')
    expect(md).toContain('| UR-01 |')
    expect(md).toMatch(/Each supplier has zero or many stock_item; each stock_item belongs to exactly one supplier/)
    expect(md).toMatch(/\| BR-01 \| .+ CHECK constraint/)
  })

  it('links every image the export renders', () => {
    const imgs = docImages(design)
    expect(imgs.finalDesign).toBeTruthy()
    for (const p of [imgs.draft, imgs.final, ...Object.values(imgs.deps).flat().map(s => s.path)]) expect(md).toContain(`](${p})`)
  })

  it('writes a Mermaid ERD with crow’s-foot ends', () => {
    const m = mermaidErd(design)
    expect(m).toMatch(/^erDiagram/)
    expect(m).toContain('supplier ||--o{ stock_item : "supplier_id"')
    expect(m).toMatch(/DECIMAL_8_2 unit_price/)
  })

  it('refreshes only the generated parts, keeping what the person wrote', async () => {
    const { refreshDoc, stripMarkers, docTitle } = await import('./docs.js')
    const mine = md.replace('- Author:', '- Author: Sam').replace('Purpose: The database exists to ___', 'Purpose: The database exists to track stock')
    const renamed = { ...design, tables: design.tables.map(t => (t.name === 'supplier' ? { ...t, columns: t.columns.map(c => (c.name === 'email' ? { ...c, note: 'Where orders are sent' } : c)) } : t)) }
    const out = refreshDoc(mine, renamed)
    expect(out).toContain('- Author: Sam')
    expect(out).toContain('track stock')
    expect(out).toContain('| email | Where orders are sent |')
    expect(refreshDoc(out, renamed)).toBe(out)
    expect(stripMarkers(out)).not.toContain('auto:')
    expect(docTitle(out)).toBe('Vet clinic')
  })
})

