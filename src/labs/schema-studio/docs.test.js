import { describe, expect, it } from 'vitest'
import { unzipSync, strFromU8 } from 'fflate'
import { exampleDesign } from './examples.js'
import { SECTIONS, designDoc, docDataOf, emptyDocData, exportChecks, mermaidErd } from './docs.js'

const design = exampleDesign()
const md = designDoc(design, { date: '2026-12-20' })

describe('design document', () => {
  it('writes the example’s filled-in answers and the generated parts', () => {
    expect(md).toMatch(/^# Riverbend Vet Clinic Records: Database Requirements and Design/)
    expect(md).toContain('- Author: Your name')
    expect(md).toContain('  - A-2: A treatment’s price is fixed until the clinic changes its price list.')
    expect(md).toContain('| UR-01 | F | Receptionists register an owner')
    expect(md).toContain('| Practice manager | R | R | C R U | all | R |')
    expect(md).toContain('| BR-08 | Stock is reordered when it falls to its reorder level |')
    expect(md).toMatch(/\| C-01 \| .+ \| Validation \| CHECK constraint on visit_sheet\./)
    expect(md).toContain('- O3.1: The practice manager can list every item')
    expect(md).toContain('- [x] All five questions can be answered from the tables')
    expect(md).toContain('| email | Where orders are sent |')
    expect(md).toContain('2NF? No: partial dependencies on part of the key (visit_id, treatment_code): visit_id → visit_date, pet_id, vet_id; treatment_code → treatment_name, unit_price.')
  })

  it('leaves out the noise: no blanks, no empty rows, no repeated key listings', () => {
    expect(md).not.toContain('____')
    expect(md).not.toContain('auto:')
    const empty = designDoc(design, { data: emptyDocData(), date: '2026-12-20' })
    expect(empty).not.toMatch(/\| UR-01 \|/)
    expect(empty).not.toMatch(/Q1:/)
    expect(empty).not.toContain('## Sources')
    // 3.1 has the at-a-glance table; 3.2 doesn't repeat it; 3.4 doesn't repeat keys.
    const sec = (a, b) => md.slice(md.indexOf(`### ${a}`), md.indexOf(`### ${b}`))
    expect(sec('3.1', '3.2')).toContain('| STOCK_ORDER | order_id (PK), item_id (FK),')
    expect(sec('3.2', '3.3')).not.toContain('(PK)')
    expect(sec('3.4', '3.5')).not.toMatch(/PRIMARY KEY|REFERENCES|UNIQUE/)
  })

  it('leaves tables out of the document without touching the design', () => {
    const data = { ...docDataOf(design), excludeTables: ['stock_order'] }
    const out = designDoc(design, { data })
    // The generated parts drop it (text the person typed is theirs to edit).
    expect(out).not.toContain('#### stock_order')
    expect(out).not.toMatch(/^\| stock_order \| order_id/m)
    expect(out).not.toMatch(/CHECK constraint on stock_order/)
    expect(design.tables.some(t => t.name === 'stock_order')).toBe(true)
  })

  it('lists what to look at before exporting', () => {
    expect(exportChecks(design, docDataOf(design)).filter(c => c.level !== 'info')).toEqual([])
    const bare = { tables: design.tables.map(t => ({ ...t, fdReviewed: false, columns: t.columns.map(c => ({ ...c, dependsOn: [] })) })) }
    const checks = exportChecks(bare, emptyDocData())
    expect(checks.some(c => /not reviewed/.test(c.text) && c.section === '3.5')).toBe(true)
    expect(checks.some(c => c.text === '1.2 User requirements is empty.')).toBe(true)
  })

  it('uses the writer’s own columns: renamed, hidden, and added', () => {
    const d = exampleDesign()
    const data = docDataOf(d)
    data.stakeholders[0].budget = '£5k'
    data.columns = { stakeholders: { labels: { name: 'Who' }, hidden: ['contact'], extra: [{ key: 'budget', label: 'Budget' }] } }
    const md = designDoc(d, { data, date: '2026-12-20' })
    const head = md.split('\n').find(l => l.startsWith('| Who'))
    expect(head).toContain('| Power H/M/L |')
    expect(head).toContain('| Budget |')
    expect(head).not.toContain('How I will hear')
    expect(md).toContain('£5k')
    expect(md).not.toContain('Weekly meeting')
  })

  it('writes a Mermaid ERD with crow’s-foot ends', () => {
    const m = mermaidErd(design)
    expect(m).toContain('supplier ||--o{ stock_item : "supplier_id"')
    expect(m).toMatch(/DECIMAL_8_2 unit_price/)
  })

  it('has a guide chunk for every section, with the vet clinic examples', async () => {
    const { readFileSync } = await import('node:fs')
    const guide = readFileSync(new URL('./docGuide.md', import.meta.url), 'utf8')
    expect(guide).not.toMatch(/Pinecrest|member_id/)
    for (const s of SECTIONS.filter(x => x.id !== 'sources')) expect(guide).toMatch(new RegExp(`^### ${s.id.replace('.', '\\.')} `, 'm'))
  })

  it('turns the document into a Word file with its tables and images', async () => {
    const { markdownToDocx } = await import('./exportDocx.js')
    // A 1×1 PNG stands in for every diagram.
    const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='), c => c.charCodeAt(0))
    const images = Object.fromEntries([...md.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map(m => [m[1], { data: png, width: 800, height: 400 }]))
    const blob = await markdownToDocx(md, images, { title: 'Riverbend' })
    const files = unzipSync(new Uint8Array(await blob.arrayBuffer()))
    const xml = strFromU8(files['word/document.xml'])
    expect(xml).toContain('Riverbend Vet Clinic Records: Database Requirements and Design')
    expect(xml).toContain('<w:tbl>')
    // Identical pictures are stored once; count where they are placed.
    expect((xml.match(/<pic:pic\b/g) || []).length).toBe(Object.keys(images).length + (md.match(/!\[/g).length - Object.keys(images).length))
  })
})
