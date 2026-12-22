// Reading what people paste: a balloon list from a drawing, and CSV files from a gauge, a CMM or
// a spreadsheet. Everything here is a pure function, so the screens stay thin and testable.

// ── Numbers and tolerances ──────────────────────────────────────────────────
const NUM = /^[+\-−]?(\d+\.?\d*|\.\d+)$/
const UNITS = ['mm', 'in', 'inch', 'µm', 'um', '°', 'deg', 'g', 'kg', 'mg', 'ml', 'mL', 'l', 'L', '%', 's', 'sec', 'mins', 'h', 'MPa', 'psi', 'N', 'Nm', 'cP', 'pH', 'Ra', 'µin', 'HRC', 'kPa', 'bar', '°C', '°F', 'V', 'A', 'Ω']
const UNIT_SET = new Set(UNITS.map(u => u.toLowerCase()))

/** "Ø12,500" → 12.5; "-.02" → -0.02; anything else → null. Accepts a decimal comma when there is no point. */
export function toNumber(raw) {
  if (raw == null) return null
  let t = String(raw).trim().replace(/^[Ø⌀]/, '').replace(/−/g, '-')
  if (/^[+\-]?\d+,\d+$/.test(t)) t = t.replace(',', '.')
  if (!NUM.test(t)) return null
  return Number(t)
}
export const decimalsOf = raw => {
  const m = String(raw ?? '').trim().match(/[.,](\d+)$/)
  return m ? m[1].length : 0
}

// Split "±0.010", "+0.05/-0.02", "0.05max" into tokens a person would see as separate words.
function tokens(text) {
  return text
    .replace(/\+\/-|\+-(?=\s*[\d.])/g, ' ± ')
    .replace(/±\s*/g, ' ±')
    .replace(/(\d)\s*\/\s*([+\-−])/g, '$1 $2')
    .replace(/(\d)(max|min|MAX|MIN|Max|Min)\b/g, '$1 $2')
    .replace(/([≤≥<>]=?)\s*/g, ' $1 ')
    .split(/\t|\s{1,}/)
    .map(t => t.trim())
    .filter(Boolean)
}

const isBalloon = t => /^#?[A-Za-z]?\d{1,4}[A-Za-z]?\.?$/.test(t) && !/^\d+\.\d/.test(t)

/**
 * One line of a balloon list → { balloon, name, nominal, lsl, usl, unit, decimals } or { error }.
 * Understands: 12.000 ±0.010 · 25.4 +0.05 -0.02 · 25.4 +0.05/-0.02 · 6.0 5.988 6.012 (nominal and
 * limits) · 5.988 - 6.012 · 0.05 max · ≤ 0.05 · 10 min · Ø12.0 · a decimal comma. Columns may be
 * separated by tabs (pasted from a spreadsheet) or spaces.
 */
export function parseBalloonLine(line, fallbackBalloon = '') {
  const raw = line.trim()
  if (!raw) return null
  const parts = tokens(raw)
  let balloon = ''
  if (parts.length > 1 && isBalloon(parts[0])) balloon = parts.shift().replace(/^#/, '').replace(/\.$/, '')
  // The name is every word before the first number (or tolerance sign).
  const nameWords = []
  while (parts.length && toNumber(parts[0]) == null && !/^±/.test(parts[0]) && !/^[≤≥<>]=?$/.test(parts[0]) && !/^(max|min)$/i.test(parts[0])) nameWords.push(parts.shift())
  const name = nameWords.join(' ')
  let unit = ''
  const rest = parts.filter(p => {
    if (UNIT_SET.has(p.toLowerCase())) { unit ||= p; return false }
    return true
  })
  const nums = []
  let decimals = 0
  let bound = null // 'max' | 'min'
  let sym = null
  for (const p of rest) {
    if (/^(max|min)$/i.test(p)) { bound = p.toLowerCase(); continue }
    if (/^[≤<]=?$/.test(p)) { bound = 'max'; continue }
    if (/^[≥>]=?$/.test(p)) { bound = 'min'; continue }
    if (p === '-' || p === '–' || p === 'to' || p === '/' || p === '..') continue
    if (/^±/.test(p)) {
      const v = toNumber(p.slice(1))
      if (v == null) return { error: `“${p}” is not a tolerance`, line: raw }
      sym = Math.abs(v); decimals = Math.max(decimals, decimalsOf(p)); continue
    }
    const range = p.match(/^([\d.,]+)\s*[-–]\s*([\d.,]+)$/)
    if (range) { nums.push({ v: toNumber(range[1]), signed: false, raw: range[1] }, { v: toNumber(range[2]), signed: false, raw: range[2] }); continue }
    const v = toNumber(p)
    if (v == null) return { error: `“${p}” is not a number`, line: raw }
    nums.push({ v, signed: /^[+\-−]/.test(p), raw: p })
    decimals = Math.max(decimals, decimalsOf(p))
  }
  const out = { balloon: balloon || fallbackBalloon, name: name || (balloon ? `Feature ${balloon}` : 'Feature'), nominal: null, lsl: null, usl: null, unit, decimals }
  if (bound && nums.length >= 1) {
    const v = nums[nums.length - 1].v
    if (bound === 'max') out.usl = v
    else out.lsl = v
    if (nums.length >= 2) out.nominal = nums[0].v
    return out
  }
  if (sym != null && nums.length >= 1) {
    out.nominal = nums[0].v; out.lsl = round(out.nominal - sym); out.usl = round(out.nominal + sym)
    return out
  }
  if (nums.length === 3) {
    const [n, a, b] = nums
    out.nominal = n.v
    const looksLikeLimits = !a.signed && !b.signed && Math.min(a.v, b.v) <= n.v && n.v <= Math.max(a.v, b.v) && n.v !== 0 && Math.abs(a.v - n.v) < Math.abs(n.v) * 0.5
    if (looksLikeLimits) { out.lsl = Math.min(a.v, b.v); out.usl = Math.max(a.v, b.v); return out }
    // Tolerances: signed as written, or unsigned meaning +a / −b.
    const up = a.signed ? a.v : Math.abs(a.v)
    const down = b.signed ? b.v : -Math.abs(b.v)
    out.usl = round(n.v + Math.max(up, down)); out.lsl = round(n.v + Math.min(up, down))
    return out
  }
  if (nums.length === 2) {
    const [a, b] = nums
    if (b.signed || Math.abs(b.v) < Math.abs(a.v) * 0.2) {
      out.nominal = a.v; out.lsl = round(a.v - Math.abs(b.v)); out.usl = round(a.v + Math.abs(b.v))
    } else {
      out.lsl = Math.min(a.v, b.v); out.usl = Math.max(a.v, b.v); out.nominal = round((a.v + b.v) / 2)
    }
    return out
  }
  if (nums.length === 1) return { error: 'One number but no tolerance: add ±, max or min', line: raw }
  return { error: 'No numbers found', line: raw }
}
const round = v => Math.round(v * 1e9) / 1e9

const HEADER = /^(balloon|no\.?|#|item|char|characteristic|feature|description)\b/i

/** A whole pasted list → { rows, errors }. Blank lines and a header line are skipped. */
export function parseBalloonList(text) {
  const rows = []
  const errors = []
  let auto = 0
  for (const [i, line] of text.split(/\r?\n/).entries()) {
    if (!line.trim()) continue
    if (i === 0 && HEADER.test(line.trim()) && !/\d/.test(line)) continue
    auto++
    const r = parseBalloonLine(line, String(auto))
    if (!r) continue
    if (r.error) errors.push({ ...r, lineNo: i + 1 })
    else rows.push(r)
  }
  return { rows, errors }
}

/** How a tolerance reads back: "12.000 ±0.010", "25.40 +0.05 / −0.02", "≤ 0.050". */
export function toleranceText({ nominal, lsl, usl, decimals = 3 }) {
  const f = v => v.toFixed(decimals)
  if (lsl == null && usl == null) return 'no limits'
  if (lsl == null) return `≤ ${f(usl)}`
  if (usl == null) return `≥ ${f(lsl)}`
  if (nominal == null) return `${f(lsl)} – ${f(usl)}`
  const up = round(usl - nominal)
  const down = round(nominal - lsl)
  if (Math.abs(up - down) < 1e-9) return `${f(nominal)} ±${up.toFixed(decimals)}`
  return `${f(nominal)} +${up.toFixed(decimals)} / −${down.toFixed(decimals)}`
}

// ── CSV ─────────────────────────────────────────────────────────────────────
/** RFC 4180 CSV with quotes; the delimiter is guessed from the first line (comma, semicolon or tab). */
export function parseCsv(text) {
  const first = text.split(/\r?\n/, 1)[0] ?? ''
  const count = ch => first.split(ch).length - 1
  const delim = ['\t', ';', ','].reduce((best, ch) => (count(ch) > count(best) ? ch : best), ',')
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === delim) { row.push(cell); cell = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += ch
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row) }
  const clean = rows.filter(r => r.some(c => c.trim() !== ''))
  return { headers: (clean[0] ?? []).map(h => h.trim()), rows: clean.slice(1), delimiter: delim }
}

// The roles a column can play, with the header words that suggest each.
export const ROLES = {
  balloon: { label: 'Balloon', hint: 'The number on the drawing', words: /^(balloon|bubble|char(acteristic)?\s*(no|#|id)|feature\s*(no|#|id)|no\.?|#|id)$/i },
  name: { label: 'Feature', hint: 'What is measured', words: /^(feature|characteristic|char|name|description|desc|dimension|label|element|parameter|test)$/i },
  value: { label: 'Value', hint: 'The measured number', words: /^(value|actual|measured|meas|measurement|reading|result|act|x)$/i },
  nominal: { label: 'Nominal', hint: 'The drawing size', words: /^(nominal|nom|target|spec)$/i },
  plus: { label: '+ Tol', hint: 'Upper tolerance', words: /^(\+\s*tol|upper\s*tol|utol|up\s*tol|tol\s*\+|plus|upper\s*tolerance)$/i },
  minus: { label: '− Tol', hint: 'Lower tolerance', words: /^(-\s*tol|lower\s*tol|ltol|low\s*tol|tol\s*-|minus|lower\s*tolerance)$/i },
  lsl: { label: 'LSL', hint: 'Lower limit', words: /^(lsl|lower\s*(spec|limit)|min|lower)$/i },
  usl: { label: 'USL', hint: 'Upper limit', words: /^(usl|upper\s*(spec|limit)|max|upper)$/i },
  time: { label: 'Time', hint: 'When it was measured', words: /^(time|date|timestamp|date\s*time|datetime|measured\s*at|when)$/i },
  part: { label: 'Part / serial', hint: 'Which part', words: /^(serial|serial\s*(no|#|number)|s\/n|sn|piece|piece\s*(no|#)|unit|part\s*serial)$/i },
  sample: { label: 'Subgroup', hint: 'Readings taken together', words: /^(subgroup|sample|group|run)$/i },
  machine: { label: 'Machine', hint: 'Which machine or line', words: /^(machine|station|cell|line|spindle|press|cavity)$/i },
  gauge: { label: 'Gauge', hint: 'What measured it', words: /^(gauge|gage|instrument|cmm|device|tool)$/i },
  lot: { label: 'Lot', hint: 'Material lot or batch', words: /^(lot|batch|heat|lot\s*(no|#|number)|batch\s*(no|#|number))$/i },
  by: { label: 'Operator', hint: 'Who measured', words: /^(operator|inspector|by|user|who)$/i },
}
export const signatureOf = headers => headers.map(h => h.trim().toLowerCase()).join('|')

/**
 * Guess which column plays which role. Long files have a Value column (one row per reading);
 * wide files have one column per characteristic (one row per part). Returns
 * { roles: {role: columnIndex}, layout: 'long'|'wide', measures: [columnIndex] }.
 */
export function guessMapping(headers, rows = []) {
  const roles = {}
  headers.forEach((h, i) => {
    const t = h.trim()
    for (const [role, def] of Object.entries(ROLES)) {
      if (roles[role] == null && def.words.test(t)) { roles[role] = i; break }
    }
  })
  const looksLikeBalloons = i => rows.slice(0, 50).every(r => r[i] == null || String(r[i]).trim() === '' || isBalloon(String(r[i]).trim()))
  // CMM files often call the balloon column "Feature" and put the words in another column.
  if (roles.name != null && roles.balloon == null && looksLikeBalloons(roles.name)) {
    const other = headers.findIndex((h, i) => i !== roles.name && !Object.values(roles).includes(i) && ROLES.name.words.test(h.trim()))
    if (other >= 0) { roles.balloon = roles.name; roles.name = other }
  }
  const used = new Set(Object.values(roles))
  const numeric = i => {
    const vals = rows.slice(0, 50).map(r => r[i]).filter(v => v != null && String(v).trim() !== '')
    return vals.length > 0 && vals.every(v => toNumber(v) != null)
  }
  const layout = roles.value != null ? 'long' : 'wide'
  const measures = layout === 'wide' ? headers.map((_, i) => i).filter(i => !used.has(i) && numeric(i)) : []
  return { roles, layout, measures }
}

/** Parse a time cell; anything unreadable gives null (the import then keeps file order). */
export function toTime(raw) {
  if (raw == null || String(raw).trim() === '') return null
  const t = Date.parse(String(raw).trim().replace(/^(\d{4}-\d\d-\d\d) /, '$1T'))
  return Number.isNaN(t) ? null : t
}

/**
 * Turn a parsed CSV and a mapping into part records: [{ key, time, by, readings: [{ balloon, name,
 * value, nominal, lsl, usl }] }], in measuring order. A record is one part (wide) or one group of
 * rows sharing a part/subgroup/time (long). Without any of those, the k-th reading of each
 * characteristic goes to record k.
 */
export function recordsFrom({ headers, rows }, { roles, layout, measures }) {
  const cell = (r, role) => (roles[role] == null ? '' : String(r[roles[role]] ?? '').trim())
  const records = []
  const bad = []
  if (layout === 'wide') {
    rows.forEach((r, i) => {
      const readings = []
      for (const c of measures) {
        const v = toNumber(r[c])
        if (String(r[c] ?? '').trim() === '') continue
        if (v == null) { bad.push({ row: i + 2, column: headers[c], text: r[c] }); continue }
        const head = headers[c]
        const m = head.match(/^#?(\w{1,6})[\s:._-]+(.+)$/)
        readings.push({ balloon: m && /\d/.test(m[1]) ? m[1] : head, name: m && /\d/.test(m[1]) ? m[2] : head, value: v })
      }
      records.push({ key: cell(r, 'sample') || cell(r, 'part') || String(i + 1), group: cell(r, 'sample') || null, time: toTime(cell(r, 'time')), by: cell(r, 'by'), machine: cell(r, 'machine'), gauge: cell(r, 'gauge'), lot: cell(r, 'lot'), readings })
    })
    return { records, bad }
  }
  const byKey = new Map()
  const counters = new Map()
  rows.forEach((r, i) => {
    const raw = cell(r, 'value')
    if (raw === '') return
    const value = toNumber(raw)
    if (value == null) { bad.push({ row: i + 2, column: headers[roles.value], text: raw }); return }
    const balloon = cell(r, 'balloon') || cell(r, 'name')
    const name = cell(r, 'name') || cell(r, 'balloon')
    const num = role => toNumber(cell(r, role))
    let nominal = num('nominal')
    let lsl = num('lsl')
    let usl = num('usl')
    if (nominal != null && (roles.plus != null || roles.minus != null)) {
      const p = num('plus')
      const m = num('minus')
      if (p != null) usl = round(nominal + p)
      if (m != null) lsl = round(nominal - Math.abs(m))
    }
    const explicit = cell(r, 'sample') || cell(r, 'part') || cell(r, 'time')
    let key = explicit
    if (!key) {
      const k = (counters.get(balloon) ?? 0) + 1
      counters.set(balloon, k)
      key = `#${k}`
    }
    if (!byKey.has(key)) {
      const rec = { key, group: cell(r, 'sample') || null, time: toTime(cell(r, 'time')), by: cell(r, 'by'), machine: cell(r, 'machine'), gauge: cell(r, 'gauge'), lot: cell(r, 'lot'), readings: [] }
      byKey.set(key, rec); records.push(rec)
    }
    byKey.get(key).readings.push({ balloon, name, value, nominal, lsl, usl, decimals: decimalsOf(cell(r, 'nominal') || raw) })
  })
  return { records, bad }
}
