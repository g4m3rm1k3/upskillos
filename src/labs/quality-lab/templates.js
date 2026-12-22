// Starting points. Each template is a study with invented sample data built to show one thing
// worth learning: drift and a tool change (machined part), a shift after a supplier change (batch
// process), skewed one-sided data (service times). Data comes from a seeded generator, so a
// template always looks the same and the lessons can describe exactly what is there.
import { addCharacteristics, addItem, addSample, emptyStudy, setExcluded, setPointNote, setSampleNote, startStage } from './model.js'

function rng(seed) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const normal = () => {
    const u = next() || 1e-12
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * next())
  }
  return { next, normal }
}
const r = (v, d) => Math.round(v * 10 ** d) / 10 ** d
/** Seeds chosen so each template shows only the effect it is meant to teach (see data.test.js). */
export const SEEDS = { machined: 27, batch: 27, service: 12 }
const START = Date.UTC(2026, 10, 2, 6, 0) // a Monday morning; times are what matter, not the date

export const TEMPLATES = {
  machined: {
    label: 'Machined part',
    blurb: 'A bracket with eight ballooned features, measured five at a time every two hours. One slot drifts as its cutter wears, and a tool change starts a new stage.',
    teaches: 'X-bar/R charts, tool wear, stages, one-sided tolerances, an excluded gauge error',
  },
  batch: {
    label: 'Batch process',
    blurb: 'A filling line making one batch at a time: fill weight, viscosity and pH, one reading per batch. The pH shifts when a new supplier’s material arrives.',
    teaches: 'Individuals and moving range charts, a sustained shift (test 2)',
  },
  service: {
    label: 'Service times',
    blurb: 'A support desk sampling five tickets a day: time to first reply and time to resolve, each with a maximum only. Times are skewed, as times always are.',
    teaches: 'Upper limit only, data that is not normal, reading capability with care',
  },
  blank: {
    label: 'Blank',
    blurb: 'An empty study. Add an item, paste its balloon list or characteristics, and start measuring.',
    teaches: '',
  },
}

/** A new study from a template. */
export function fromTemplate(key, name) {
  const t = TEMPLATES[key] ?? TEMPLATES.blank
  const build = { machined, batch, service, blank }[key] ?? blank
  return build(emptyStudy(name || (key === 'blank' ? 'Untitled study' : `${t.label}: example`), key))
}

function blank(study) {
  return addItem(study, { name: 'New item', sampleSize: 1 }).study
}

function machined(study) {
  const g = rng(SEEDS.machined)
  let s = study
  let item
  ;({ study: s, item } = addItem(s, { name: 'Mounting bracket', number: 'MB-210 rev C', sampleSize: 5, notes: '6061-T6 aluminium. Op 20 on the vertical mill. Five parts measured every two hours.' }))
  let made
  ;({ study: s, made } = addCharacteristics(s, item.id, [
    { balloon: '1', name: 'Bore diameter', nominal: 12, lsl: 11.99, usl: 12.01, unit: 'mm', decimals: 4 },
    { balloon: '2', name: 'Overall length', nominal: 45, lsl: 44.98, usl: 45.05, unit: 'mm', decimals: 3 },
    { balloon: '3', name: 'Hole position', nominal: null, lsl: null, usl: 0.1, unit: 'mm', decimals: 3 },
    { balloon: '4', name: 'Slot width', nominal: 8, lsl: 7.97, usl: 8.03, unit: 'mm', decimals: 3, rules: [1, 2, 3, 5, 6] },
    { balloon: '5', name: 'Flatness', nominal: null, lsl: null, usl: 0.05, unit: 'mm', decimals: 3 },
    { balloon: '6', name: 'Thread depth', nominal: null, lsl: 15, usl: null, unit: 'mm', decimals: 2 },
    { balloon: '7', name: 'Chamfer', nominal: 0.5, lsl: 0.4, usl: 0.6, unit: 'mm', decimals: 3 },
    { balloon: '8', name: 'Surface finish Ra', nominal: null, lsl: null, usl: 1.6, unit: 'µm', decimals: 2 },
  ]))
  const [bore, length, pos, slot, flat, thread, chamfer, ra] = made
  const ids = []
  for (let k = 0; k < 32; k++) {
    const wear = k < 24 ? Math.max(0, k - 11) * 0.0019 : 0 // the slot cutter wears from sample 12; replaced at 24
    const five = f => Array.from({ length: 5 }, f)
    const values = {
      [bore.id]: five(() => r(12.0004 + 0.0019 * g.normal(), 4)),
      [length.id]: five(() => r(45.024 + 0.0045 * g.normal(), 3)),
      [pos.id]: five(() => r(0.018 + 0.012 * Math.exp(0.55 * g.normal()), 3)),
      [slot.id]: five(() => r(7.992 + wear + 0.0035 * g.normal(), 3)),
      [flat.id]: five(() => r(Math.abs(0.012 + 0.004 * g.normal()), 3)),
      [thread.id]: five(() => r(15.42 + 0.07 * g.normal(), 2)),
      [chamfer.id]: five(() => r(0.505 + 0.021 * g.normal(), 3)),
      [ra.id]: five(() => r(0.78 + 0.11 * Math.exp(0.3 * g.normal()), 2)),
    }
    if (k === 17) values[bore.id] = values[bore.id].map(v => r(v + 0.0062, 4)) // gauge not zeroed
    const at = START + k * 2 * 3600e3 + (k >= 4 ? 12 * 3600e3 * Math.floor(k / 4) : 0)
    let sample
    ;({ study: s, sample } = addSample(s, item.id, { at, by: k % 8 < 4 ? 'Day shift' : 'Night shift', machine: 'VMC-2', gauge: 'Bench gauges', lot: `A6-${4410 + Math.floor(k / 8)}`, values }))
    ids.push(sample.id)
  }
  s = setPointNote(s, ids[17], bore.id, 'Bore gauge was not zeroed after the battery change. Re-zeroed and re-checked two parts: both in.')
  s = setExcluded(s, ids[17], bore.id, 'Measurement error: gauge not zeroed')
  s = setPointNote(s, ids[21], slot.id, 'Slot looks bright and a little wide on the comparator.')
  s = setSampleNote(s, ids[24], 'Slot mill T12 replaced (worn).')
  s = startStage(s, item.id, slot.id, ids[24], 'After tool change')
  return s
}

function batch(study) {
  const g = rng(SEEDS.batch)
  let s = study
  let item
  ;({ study: s, item } = addItem(s, { name: 'Hand cream 250 mL', number: 'HC-250', sampleSize: 1, piece: 'Batch', notes: 'One reading per batch, taken from the filler at the middle of the run.' }))
  let made
  ;({ study: s, made } = addCharacteristics(s, item.id, [
    { balloon: 'F1', name: 'Fill weight', nominal: 252, lsl: 250, usl: 256, unit: 'g', decimals: 1 },
    { balloon: 'V1', name: 'Viscosity', nominal: 12000, lsl: 10000, usl: 14000, unit: 'cP', decimals: 0 },
    { balloon: 'P1', name: 'pH', nominal: 5.5, lsl: 5, usl: 6, unit: 'pH', decimals: 2, rules: [1, 2, 5, 6] },
  ]))
  const [fill, visc, ph] = made
  const ids = []
  for (let k = 0; k < 40; k++) {
    const values = {
      [fill.id]: [r(252.6 + 0.55 * g.normal(), 1)],
      [visc.id]: [r(12150 + 420 * g.normal(), 0)],
      [ph.id]: [r((k >= 24 ? 5.62 : 5.48) + 0.06 * g.normal(), 2)],
    }
    let sample
    ;({ study: s, sample } = addSample(s, item.id, { at: START + k * 8 * 3600e3, by: 'QC lab', machine: 'Filler 1', gauge: 'pH meter 3', lot: k >= 24 ? 'EM-B-7731' : 'EM-A-0412', values }))
    ids.push(sample.id)
  }
  s = setSampleNote(s, ids[24], 'First batch using emulsifier from the new supplier.')
  return s
}

function service(study) {
  const g = rng(SEEDS.service)
  let s = study
  let item
  ;({ study: s, item } = addItem(s, { name: 'Support desk', number: 'Tier 1', sampleSize: 5, piece: 'Ticket', notes: 'Five tickets picked at random each working day.' }))
  let made
  ;({ study: s, made } = addCharacteristics(s, item.id, [
    { balloon: 'T1', name: 'Time to first reply', nominal: null, lsl: null, usl: 60, unit: 'min', decimals: 0 },
    { balloon: 'T2', name: 'Time to resolve', nominal: null, lsl: null, usl: 24, unit: 'h', decimals: 1 },
  ]))
  const [reply, resolve] = made
  for (let k = 0; k < 30; k++) {
    const day = Math.floor(k / 5) * 7 + (k % 5)
    const values = {
      [reply.id]: Array.from({ length: 5 }, () => Math.round(14 * Math.exp(0.55 * g.normal()))),
      [resolve.id]: Array.from({ length: 5 }, () => r(5.5 * Math.exp(0.5 * g.normal()), 1)),
    }
    ;({ study: s } = addSample(s, item.id, { at: START + day * 24 * 3600e3 + 9 * 3600e3, by: 'Desk lead', values }))
  }
  return s
}

/** A CSV like a CMM writes (long: one row per feature per part), for practising the import. */
export function sampleCmmCsv() {
  const g = rng(7)
  const feats = [
    ['1', 'Bore diameter', 12, 0.01, -0.01, 12.0006, 0.002],
    ['2', 'Overall length', 45, 0.05, -0.02, 45.022, 0.0045],
    ['4', 'Slot width', 8, 0.03, -0.03, 7.995, 0.0035],
    ['7', 'Chamfer', 0.5, 0.1, -0.1, 0.503, 0.02],
  ]
  const lines = ['Part No,Serial,Date Time,Feature,Characteristic,Nominal,Upper Tol,Lower Tol,Actual,Operator']
  for (let p = 0; p < 15; p++) {
    const t = new Date(START + 30 * 86400e3 + Math.floor(p / 5) * 2 * 3600e3 + (p % 5) * 240e3).toISOString().replace('T', ' ').slice(0, 16)
    for (const [b, name, nom, up, lo, mu, sd] of feats) lines.push(`MB-210,S${1001 + p},${t},${b},${name},${nom},${up},${lo},${(mu + sd * g.normal()).toFixed(4)},CMM-2`)
  }
  return lines.join('\n')
}
