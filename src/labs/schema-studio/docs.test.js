import { describe, expect, it } from 'vitest'
import { unzipSync, strFromU8 } from 'fflate'
import { exampleDesign } from './examples.js'
import { SECTIONS, withStakeholders, deleteMap, designDoc, docDataOf, emptyDocData, exportChecks, mermaidErd, moveMap, relink } from './docs.js'

const design = exampleDesign()
const md = designDoc(design, { date: '2026-12-20' })

describe('design document', () => {
  it('writes the example’s filled-in answers and the generated parts', () => {
    expect(md).toMatch(/^# Riverbend Vet Clinic Records: Database Requirements and Design/)
    expect(md).toContain('- Owner: Dana Ruiz, practice manager')
    expect(md).toContain('  - A-2: A treatment’s price is fixed until the clinic changes its price list.')
    expect(md).toContain('| UR-01 | F | Receptionists register an owner')
    expect(md).toContain('| Practice manager | R | R | C R U | all | R |')
    expect(md).toContain('| BR-08 | Stock is reordered when it falls to its reorder level |')
    expect(md).toMatch(/\| C-01 \| .+ \| Validation \| CHECK constraint on visit_sheet\./)
    expect(md).toContain('- O3.1: The practice manager can list every item')
    expect(md).toContain('- [x] All five questions can be answered from the tables')
    expect(md).toContain('| email | Where orders are sent |')
    expect(md).toContain('2NF: No. Partial dependencies on part of the key (visit_id, treatment_code): visit_id → visit_date, pet_id, vet_id; treatment_code → treatment_name, unit_price.')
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
    expect(checks.some(c => c.text === '1.2 Requirements and roles is empty.')).toBe(true)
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

  it('leaves out whole sections, and links only to items in the document', () => {
    const d = exampleDesign()
    const data = docDataOf(d)
    expect(exportChecks(d, data).filter(c => /link/.test(c.text))).toEqual([])
    data.excludeSections = ['0.2', '1.3']
    const md = designDoc(d, { data, date: '2026-12-20' })
    expect(md).not.toContain('0.2 Stakeholders')
    expect(md).not.toContain('Business rules:')
    expect(md).toContain('1.2 Requirements and roles')
    // The rules are gone, so links to them point at nothing.
    const texts = exportChecks(d, data).map(c => c.text)
    expect(texts.some(t => /links to BR-01, which isn’t in the document/.test(t))).toBe(true)
    expect(texts.some(t => /Stakeholders is empty/.test(t))).toBe(false)
  })

  it('warns about made-up links and items nothing links to', () => {
    const d = exampleDesign()
    const data = docDataOf(d)
    data.candidates[0].ref = 'UR-01, UR-42'
    data.trace = data.trace.filter(x => !x.item.includes('UR-08'))
    const texts = exportChecks(d, data).map(c => c.text)
    expect(texts).toContain('2.1: row 1 links to UR-42, which isn’t in the document.')
    expect(texts).toContain('UR-08 isn’t linked from any table (2.1, 4.2, or a links column).')
  })

  it('renumbers links when items move or are deleted', () => {
    const data = docDataOf(exampleDesign())
    // Swap UR-01 and UR-02.
    let next = relink({ ...data, requirements: [data.requirements[1], data.requirements[0], ...data.requirements.slice(2)] }, 'requirement', moveMap(8, 0, 1))
    expect(next.candidates[0].ref).toBe('UR-02')
    expect(next.trace[1].item).toBe('UR-01')
    // Delete BR-01: links to it go, later rules move up one.
    next = relink({ ...data, rules: data.rules.slice(1) }, 'rule', deleteMap(9, 0))
    expect(next.candidates[1].ref).toBe('UR-01')
    expect(next.candidates[4].ref).toBe('UR-02, BR-02')
    // Moving goal 1 renumbers its objectives too.
    next = relink(data, 'goal', moveMap(3, 0, 1))
    expect(next.trace[0].item).toBe('G2, O2.1, UR-01')
  })

  it('has a complete example: every field filled, every section noted, nothing to check', () => {
    const d = exampleDesign()
    const data = docDataOf(d)
    const blanks = []
    const walk = (v, path) => {
      if (Array.isArray(v)) { if (!v.length && !/exclude/.test(path)) blanks.push(`${path} (empty list)`); v.forEach((x, i) => walk(x, `${path}[${i}]`)) }
      else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, `${path}.${k}`))
      else if (typeof v === 'string' && !v.trim()) blanks.push(path)
    }
    walk({ ...data, notes: undefined, columns: undefined }, 'doc')
    for (const s of SECTIONS) if (!data.notes[s.id]?.trim()) blanks.push(`notes ${s.id}`)
    for (const t of d.tables) {
      for (const c of t.columns) if (!c.note?.trim()) blanks.push(`${t.name}.${c.name} description`)
      if (!t.rows.length) blanks.push(`${t.name} sample rows`)
    }
    expect(blanks).toEqual([])
    expect(exportChecks(d, data).filter(c => c.level !== 'info')).toEqual([])
  })

  it('takes requirement stakeholders from 0.2, follows renames, and flags unknown ones', () => {
    const d = exampleDesign()
    let data = docDataOf(d)
    const i = data.stakeholders.findIndex(s => s.name === 'Vets')
    data = withStakeholders(data, data.stakeholders.map((s, k) => (k === i ? { ...s, name: 'Veterinarians' } : s)))
    expect(data.requirements[1].stakeholder).toBe('Veterinarians')
    expect(exportChecks(d, data).filter(c => /stakeholder/.test(c.text))).toEqual([])
    data.requirements[0].stakeholder = 'Customer'
    expect(exportChecks(d, data).map(c => c.text)).toContain('1.2: row 1 names the stakeholder “Customer”, who isn’t in 0.2.')
  })

  it('links roles to stakeholders: renames follow, unknown names warn, unserved ones are a note', () => {
    const d = exampleDesign()
    let data = docDataOf(d)
    const i = data.stakeholders.findIndex(s => s.name === 'Vets')
    data = withStakeholders(data, data.stakeholders.map((s, k) => (k === i ? { ...s, name: 'Veterinarians' } : s)))
    expect(data.roles.find(r => r.role === 'Vet').for).toEqual(['Veterinarians'])
    const checks = exportChecks(d, data)
    expect(checks.find(c => /No role is for/.test(c.text))).toMatchObject({ level: 'info', text: 'No role is for Pet owners, Suppliers. That’s fine if they never use the database directly.' })
    data.roles[0].for = ['Front desk']
    expect(exportChecks(d, data).map(c => c.text)).toContain('1.2: the role “Receptionist” is for “Front desk”, who isn’t in 0.2.')
    expect(designDoc(d, { data, date: '2026-12-20' })).toContain('| Role | For |')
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
    for (const s of SECTIONS) expect(guide).toMatch(new RegExp(`^### ${s.id.replace('.', '\\.')} `, 'm'))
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

describe('the report holds only data and the writer’s notes', () => {
  it('leaves out empty columns, Mermaid text and the app’s own explanations', () => {
    const design = exampleDesign()
    const data = { ...docDataOf(design), stakeholders: [{ name: 'Clinic owner', type: 'Owner', goal: '', data: '', power: 'H', interest: 'H', contact: '' }] }
    const doc = designDoc(design, { data })
    expect(doc).not.toMatch(/mermaid/i)
    expect(doc).not.toContain('Keys are in 3.2')
    expect(doc).not.toContain('____')
    const s02 = doc.slice(doc.indexOf('### 0.2'), doc.indexOf('### 1.1'))
    expect(s02).toContain('| Stakeholder | Type | Power H/M/L | Interest H/M/L |')
    expect(s02).not.toContain('Goal')
  })
})

describe('dependency diagrams', () => {
  it('label a table already in 3NF as 3NF, and show the 1NF to 3NF series only for a table that is split', () => {
    const md = designDoc(exampleDesign())
    expect(md).toContain('3NF · supplier')
    expect(md).not.toContain('1NF · supplier')
    expect(md).toContain('1NF · visit_sheet')
  })
  it('stand as captioned figures in the Markdown, not inside a list', () => {
    const md = designDoc(exampleDesign())
    expect(md).toMatch(/\n\n!\[3NF · supplier\]\(images\/dependency\/supplier\/3NF_supplier\.png\)\n\n\*Dependency diagram: 3NF · supplier\*\n\n/)
    expect(md).not.toContain('Dependency diagrams:')
  })
})

describe('pasting rows into a form table', () => {
  it('fills rules from copied rows, drops their IDs and rejoins a line that wrapped', async () => {
    const { pasteIntoGrid, gridCols, emptyDocData } = await import('./docs.js')
    const cols = gridCols(emptyDocData(), 'rules')
    const existing = [{ text: 'Orders are taken from 12:00am to 4:00 am', type: 'Validation', where: 'CHECK constraint' }, { text: '', type: '', where: '' }]
    const text = 'BR-04	Each order belongs to exactly one customer	Relationship	NOT NULL FK orders.customer_id\nBR-05	Each order has one or more pizzas	Cardinality	FK pizza.order_id (NOT NULL); "one or more" is application-enforced (can\'t easily CHECK)\nBR-08	Fixed prices: Thin/Regular \n13\n,\nP\na\nn\n13,Pan15, topping $2 each	Domain/validation	CHECK or values in crust/topping tables\nBR-11	Order type is Pickup or Delivery	Validation	CHECK orders.order_type IN (\'Pickup\',\'Delivery\')'
    const out = pasteIntoGrid(existing, cols, 1, 0, text, { numbered: true, blankRow: { text: '', type: '', where: '' } })
    expect(out).toHaveLength(5)
    expect(out[0].text).toBe('Orders are taken from 12:00am to 4:00 am')
    expect(out[1]).toEqual({ text: 'Each order belongs to exactly one customer', type: 'Relationship', where: 'NOT NULL FK orders.customer_id' })
    expect(out[2].where).toBe(`FK pizza.order_id (NOT NULL); "one or more" is application-enforced (can't easily CHECK)`)
    expect(out[3]).toEqual({ text: 'Fixed prices: Thin/Regular 13 , P a n 13,Pan15, topping $2 each', type: 'Domain/validation', where: 'CHECK or values in crust/topping tables' })
    expect(out[4].type).toBe('Validation')
  })
  it('has a "What it is" line in the guide for every section (the guided step card shows it)', async () => {
    const { whatItIs, parseGuide } = await import('./DocsView.jsx')
    const fs = await import('node:fs')
    const guide = parseGuide(fs.readFileSync(new URL('./docGuide.md', import.meta.url), 'utf8'))
    for (const s of SECTIONS) expect(whatItIs(guide[s.id]), s.id).not.toBe('')
  })
})
