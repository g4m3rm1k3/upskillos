// Generated seed data: INSERTs for every table, parents first, that respect primary keys,
// foreign keys (values picked from the parent's keys), UNIQUE, the declared type and length,
// and the simple CHECK shapes (col IN (...), BETWEEN, >=, >). Values come from the column's
// name where it says what it holds (email, phone, name, city, price, date...).
// INSERT OR IGNORE: a row that still breaks a rule (a CHECK too clever to read) is skipped
// rather than stopping the whole script.
import { orderedTables, quoteId, sqlValue } from './model.js'

const FIRST = ['Ava', 'Ben', 'Chloe', 'Dev', 'Elif', 'Femi', 'Grace', 'Hiro', 'Isla', 'Jonas', 'Kemi', 'Luca', 'Maya', 'Noah', 'Omar', 'Priya']
const LAST = ['Adams', 'Brooks', 'Chen', 'Diaz', 'Evans', 'Fischer', 'Garcia', 'Haddad', 'Ito', 'Jones', 'Khan', 'Lopez', 'Mensah', 'Novak']
const CITY = ['Springfield', 'Riverton', 'Lakeside', 'Hillcrest', 'Fairview', 'Kingsport', 'Oakdale', 'Westbrook']
const STREET = ['Main St', 'Oak Ave', 'Pine Rd', 'Maple Dr', 'Cedar Ln', 'Elm St', 'Park Ave', 'Lake Rd']
const STATES = ['CA', 'TX', 'NY', 'WA', 'IL', 'FL', 'CO', 'OR']
const WORDS = ['Alpha', 'Bright', 'Classic', 'Deluxe', 'Everyday', 'Fresh', 'Golden', 'Harvest', 'Island', 'Jumbo']

const pick = (list, i) => list[i % list.length]
const maxLen = type => +(/\((\d+)\)/.exec(type || '')?.[1] ?? 0)
const isNum = type => /INT|REAL|NUM|DEC|FLOAT|DOUBLE/i.test(type || '')
const isInt = type => /INT/i.test(type || '')

// What a CHECK on this column allows, for the shapes we can read.
function checkRule(c) {
  const ck = c.check || ''
  const name = c.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const list = new RegExp(`${name}\\s+IN\\s*\\(([^)]*)\\)`, 'i').exec(ck)
  if (list) return { values: list[1].split(',').map(v => v.trim().replace(/^'(.*)'$/, '$1')) }
  const between = new RegExp(`${name}\\s+BETWEEN\\s+(-?[\\d.]+)\\s+AND\\s+(-?[\\d.]+)`, 'i').exec(ck)
  if (between) return { min: +between[1], max: +between[2] }
  const ge = new RegExp(`${name}\\s*(>=|>)\\s*(-?[\\d.]+)`, 'i').exec(ck)
  const le = new RegExp(`${name}\\s*(<=|<)\\s*(-?[\\d.]+)`, 'i').exec(ck)
  if (ge || le) return { min: ge ? +ge[2] + (ge[1] === '>' ? 1 : 0) : undefined, max: le ? +le[2] - (le[1] === '<' ? 1 : 0) : undefined }
  return {}
}

function valueFor(c, i, seq) {
  const n = c.name.toLowerCase()
  const rule = checkRule(c)
  if (rule.values) return rule.values[i % rule.values.length]
  const date = d => new Date(Date.UTC(2025, 0, 1) + d * 86400000).toISOString().slice(0, 10)
  if (/DATE|TIME/i.test(c.type) || /(_on|_at|date)$/.test(n)) {
    const d = date(((i * 3) % 300) + seq * 4) // later columns, later dates (received after ordered)
    return /TIME/i.test(c.type) ? `${d} ${String(9 + (i % 9)).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}:00` : d
  }
  if (/BOOL/i.test(c.type) || /^(is_|has_)/.test(n)) return String(i % 2)
  if (isNum(c.type)) {
    const lo = rule.min ?? (/qty|quantity|count|stock|on_hand/.test(n) ? 1 : 0)
    const hi = rule.max ?? (/price|cost|amount|total|fee/.test(n) ? 120 : /qty|quantity|count/.test(n) ? 12 : Math.max(lo + 50, 100))
    const span = Math.max(1, hi - lo)
    const v = lo + ((i * 37 + seq * 11) % (span + 1))
    return isInt(c.type) ? String(Math.round(v)) : (Math.min(hi, v + ((i * 13) % 100) / 100)).toFixed(2)
  }
  let s
  if (/email/.test(n)) s = `${pick(FIRST, i).toLowerCase()}.${pick(LAST, i * 3).toLowerCase()}${i}@example.com`
  else if (/phone|mobile/.test(n)) s = `555-${String(100 + ((i * 37) % 900)).padStart(3, '0')}-${String(1000 + i).slice(-4)}`
  else if (/first/.test(n)) s = pick(FIRST, i)
  else if (/last|surname/.test(n)) s = pick(LAST, i * 3)
  else if (/zip|postcode|postal/.test(n)) s = String(10000 + ((i * 7919) % 89999))
  else if (/state/.test(n)) s = pick(STATES, i)
  else if (/city|town/.test(n)) s = pick(CITY, i)
  else if (/street|address|line1/.test(n)) s = `${100 + i * 7} ${pick(STREET, i)}`
  else if (/unit|apt/.test(n)) s = `Apt ${1 + (i % 30)}`
  else if (/name/.test(n)) s = /(person|customer|owner|employee|staff|student|user|vet|borrower)/.test(n) || n === 'name' && seq === 0 ? `${pick(FIRST, i)} ${pick(LAST, i * 3)}` : `${pick(WORDS, i)} ${c.name.replace(/_?name$/i, '').replace(/_/g, ' ') || 'item'} ${i + 1}`.trim()
  else if (/note|comment|desc/.test(n)) s = `Note ${i + 1}`
  else if (/status|type|kind|category/.test(n)) s = pick(['New', 'Active', 'Done'], i)
  else s = `${c.name}_${i + 1}`
  const len = maxLen(c.type)
  return len ? s.slice(0, len) : s
}

export function generateSeed(design, perTable = 10) {
  const keys = new Map() // table name -> { column name -> [values] }
  const valuesOf = (table, col) => keys.get(table)?.[col] ?? []
  const out = ['-- Generated seed data. INSERT OR IGNORE skips a row that breaks a rule instead of stopping the script.']

  orderedTables(design).forEach((t, ti) => {
    const pkCols = t.columns.filter(c => c.pk)
    // Start numbering after the sample rows, so generated keys don't collide with them.
    const sampleIdx = name => t.columns.findIndex(c => c.name === name)
    const startAt = Math.max(0, ...pkCols.flatMap(c => t.rows.map(r => +r[sampleIdx(c.name)] || 0)))
    const known = {}
    t.columns.forEach((c, ci) => { known[c.name] = t.rows.map(r => r[ci]).filter(v => v !== '' && v !== undefined) })
    // A key made of several FKs counts through the combinations of their parents' keys,
    // like an odometer: the first column turns fastest.
    const pkFk = pkCols.filter(c => c.fk?.table && c.fk.table !== t.name)
    const comboIndex = (c, i) => {
      let div = 1
      for (const k of pkFk) { if (k === c) break; div *= Math.max(1, valuesOf(k.fk.table, k.fk.column).length) }
      return Math.floor(i / div)
    }
    const rows = []
    const seenKeys = new Set(t.rows.map(r => JSON.stringify(pkCols.map(c => r[sampleIdx(c.name)]))))
    for (let i = 0; rows.length < perTable && i < perTable * 4; i++) {
      const row = t.columns.map((c, ci) => {
        if (c.fk?.table && c.fk.table !== t.name) {
          const parentVals = valuesOf(c.fk.table, c.fk.column)
          if (!parentVals.length) return c.notNull || c.pk ? null : ''
          return parentVals[(pkFk.includes(c) ? comboIndex(c, i) : i + ci) % parentVals.length]
        }
        if (c.fk?.table) return c.notNull || c.pk ? String(startAt + 1) : '' // points at its own table
        if (c.pk) return isNum(c.type) ? String(startAt + i + 1) : `${c.name.replace(/_?(id|code|no|ref)$/i, '').slice(0, 3).toUpperCase() || 'K'}${startAt + i + 1}`
        const v = valueFor(c, i + ti, ci)
        return c.unique && !/@/.test(v) ? (isNum(c.type) ? String(startAt + i + 1000) : `${v}-${i + 1}`) : v
      })
      if (row.includes(null)) continue
      const key = JSON.stringify(pkCols.map(c => row[t.columns.indexOf(c)]))
      if (seenKeys.has(key)) continue
      seenKeys.add(key)
      rows.push(row)
    }
    const cols = {}
    t.columns.forEach((c, ci) => { cols[c.name] = [...known[c.name], ...rows.map(r => r[ci]).filter(v => v !== '')] })
    keys.set(t.name, cols)
    if (!rows.length) { out.push(`-- ${t.name}: no rows (a foreign key it needs has no parent rows).`); return }
    const colList = t.columns.map(c => quoteId(c.name)).join(', ')
    out.push(`INSERT OR IGNORE INTO ${quoteId(t.name)} (${colList}) VALUES\n${rows.map(r => `  (${r.map((v, i) => sqlValue(v, t.columns[i].type)).join(', ')})`).join(',\n')};`)
  })
  return out.join('\n\n') + '\n'
}

// ── Seed scripts kept with the design ─────────────────────────────────────────
// design.seeds: [{ id, name, sql, on }], run in order after the design's tables and sample
// rows whenever the database is rebuilt; only the ones switched on. An older design kept one
// script in design.seedSql: it reads back as a script called seed.sql.
export function seedScripts(design) {
  if (Array.isArray(design.seeds)) return design.seeds
  return design.seedSql?.trim() ? [{ id: 'seed-1', name: 'seed.sql', sql: design.seedSql, on: true }] : []
}

export const enabledSeedSql = design => seedScripts(design).filter(s => s.on).map(s => `-- ${s.name}\n${s.sql}`).join('\n\n')

// The design with its seed list replaced (and the old single script dropped).
export function withSeeds(design, seeds) {
  const { seedSql: _old, ...rest } = design
  return { ...rest, seeds }
}

export function newSeedName(seeds, base) {
  const names = new Set(seeds.map(s => s.name))
  if (!names.has(base)) return base
  const [stem, ext] = /^(.*?)(\.[^.]*)?$/.exec(base).slice(1)
  let i = 2
  while (names.has(`${stem}_${i}${ext || ''}`)) i++
  return `${stem}_${i}${ext || ''}`
}
