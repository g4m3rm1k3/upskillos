// What a characteristic's data says: its control chart (stage by stage), its signals, its
// capability, a status for the overview tile, and the same results in plain sentences.
import { CHART_NAMES, RULES, capability, chartKindFor, chartPoints, limitsFrom, spreadTests, tests } from './engine/spc.js'
import { samplesOf } from './model.js'
import { toleranceText } from './engine/parse.js'

export const STATUS = {
  act: { rank: 3, label: 'Act', text: 'Needs attention now' },
  watch: { rank: 2, label: 'Watch', text: 'Keep an eye on it' },
  ok: { rank: 1, label: 'Good', text: 'Stable and capable' },
  new: { rank: 0, label: 'Collecting', text: 'Not enough readings yet' },
}
export const RECENT = 5 // how many latest points decide whether a signal is current

/** Readings of a characteristic, in order: [{ sample, values, excluded, out }]. */
export function seriesOf(study, item, char) {
  return samplesOf(study, item.id)
    .map(sample => ({ sample, values: (sample.values[char.id] ?? []).filter(v => Number.isFinite(v)), excluded: !!sample.excluded[char.id] }))
    .filter(r => r.values.length)
    .map(r => ({ ...r, out: r.values.filter(v => isOut(char, v)).length }))
}
export const isOut = (char, v) => (char.lsl != null && v < char.lsl) || (char.usl != null && v > char.usl)

/** The size a chart is built for: the item's sample size, or the most common subgroup size seen. */
function sizeOf(item, rows) {
  if (!rows.length) return item.sampleSize || 1
  const counts = new Map()
  for (const r of rows) counts.set(r.values.length, (counts.get(r.values.length) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0]
}

/**
 * Everything the chart and capability screens need for one characteristic.
 * Stages split the series; each stage's limits come from its own included points, or are held.
 * Capability is the latest stage's, with Cp/Cpk withheld while that stage shows signals.
 */
export function analyse(study, item, char) {
  const rows = seriesOf(study, item, char)
  const n = sizeOf(item, rows)
  const kind = chartKindFor(n)
  const starts = char.stages.map((t, i) => ({ ...t, index: i === 0 ? 0 : rows.findIndex(r => r.sample.id === t.start) }))
    .filter(t => t.index >= 0).sort((a, b) => a.index - b.index)
  const stages = starts.map((t, i) => {
    const part = rows.slice(t.index, starts[i + 1]?.index ?? rows.length)
    const included = part.filter(r => !r.excluded)
    const subgroups = included.map(r => (kind === 'imr' ? [r.values[0]] : r.values))
    const computed = limitsFrom(kind, subgroups)
    const limits = t.held ?? computed
    let points = []
    let signals = []
    let spreadSignals = []
    if (limits) {
      const all = part.map(r => (kind === 'imr' ? [r.values[0]] : r.values))
      points = chartPoints(kind, all, limits).map((p, j) => ({ ...p, row: part[j], excluded: part[j].excluded }))
      // Excluded points are drawn but not tested; positions map back to `points`.
      const live = points.map((p, j) => ({ p, j })).filter(x => !x.p.excluded)
      signals = tests(live.map(x => x.p), char.rules).map(s => ({ ...s, at: live[s.at].j }))
      spreadSignals = spreadTests(points).filter(s => !points[s.at].excluded)
    }
    return { ...t, rows: part, included, subgroups, computed, limits, points, signals, spreadSignals, kind }
  })
  const last = stages[stages.length - 1] ?? null
  const lastSignals = last ? last.signals.length + last.spreadSignals.length : 0
  const stable = !!last && lastSignals === 0
  const cap = last && last.subgroups.length >= 2 ? capability(last.subgroups, { lsl: char.lsl, usl: char.usl, stable }) : null
  const recentOut = rows.slice(-RECENT).reduce((a, r) => a + r.out, 0)
  const recentSignals = last ? [...last.signals, ...last.spreadSignals].filter(s => s.at >= last.points.length - RECENT) : []
  // A signal someone has written a note against is accounted for; the rest still need a look.
  const noted = p => !!(p.row.sample.notes[char.id] || p.row.sample.note)
  const unexplained = last ? [...last.signals, ...last.spreadSignals].filter(s => !noted(last.points[s.at])).length : 0
  const k = cap ? (cap.cpk ?? cap.ppk) : null
  let status = 'new'
  const reasons = []
  if (rows.length >= 2 && last?.limits) {
    status = 'ok'
    if (recentOut) { status = 'act'; reasons.push(`${recentOut} reading${recentOut > 1 ? 's' : ''} out of tolerance in the last ${RECENT} samples`) }
    if (recentSignals.length) { status = 'act'; reasons.push(`the chart signals: ${[...new Set(recentSignals.map(s => RULES[s.rule].short))].join(', ')}`) }
    else if (unexplained) { status = 'act'; reasons.push(`${plural(unexplained, 'signal')} in this stage with no note saying what caused ${unexplained === 1 ? 'it' : 'them'}`) }
    if (k != null && k < 1) { status = 'act'; reasons.push(`${cap.cpk != null ? 'Cpk' : 'Ppk'} ${k.toFixed(2)} is below 1.00`) }
    if (status === 'ok') {
      if (k != null && k < 1.33) { status = 'watch'; reasons.push(`${cap.cpk != null ? 'Cpk' : 'Ppk'} ${k.toFixed(2)} is below 1.33`) }
      if (lastSignals) { status = 'watch'; reasons.push('signals in this stage are noted but the stage still includes them') }
      if (cap?.preliminary) { status = status === 'ok' ? 'watch' : status; reasons.push('capability is preliminary (too few readings)') }
    }
  }
  return { item, char, rows, n, kind, stages, last, stable, capability: cap, status, reasons, index: k, recentOut, unexplained }
}

/** Every characteristic of a study, worst first: Act, then Watch, then the rest; lower Cpk first. */
export function overview(study) {
  const list = study.items.flatMap(item => item.characteristics.map(char => analyse(study, item, char)))
  return list.sort((a, b) => STATUS[b.status].rank - STATUS[a.status].rank || (a.index ?? 99) - (b.index ?? 99))
}

// ── Plain language ──────────────────────────────────────────────────────────
const fmt = (v, d = 3) => (v == null || !Number.isFinite(v) ? '—' : v.toFixed(d))
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`

/** A reading of the control chart, as paragraphs, for the Explain panel. */
export function explainChart(a) {
  const { char, kind, last, rows } = a
  const d = char.decimals ?? 3
  if (rows.length < 2 || !last?.limits) {
    return [`There ${rows.length === 1 ? 'is one sample' : 'are no samples'} yet. A control chart needs at least two before it can say what normal looks like; twenty or more before its limits mean much.`]
  }
  const L = last.limits
  const p = []
  const what = kind === 'imr'
    ? 'Each point is one reading. The lower chart shows the moving range: how far each reading moved from the one before.'
    : `Each point is the average of a subgroup of ${a.n}. The lower chart shows the ${kind === 'xbars' ? 'standard deviation' : 'range'} inside each subgroup: short-term spread.`
  p.push(`${CHART_NAMES[kind]} chart. ${what}`)
  const first = last.points[0]
  p.push(`The centre line is ${fmt(L.centre, d)}; the control limits, ${fmt(first.lower, d)} to ${fmt(first.upper, d)}, are where this process's own variation would put almost every point (3 standard deviations, σ = ${fmt(L.sigma, d + 1)}). They come from the process, not from the drawing: the tolerance is ${toleranceText(char)}.${last.held ? ' These limits are held: they were fixed from earlier data, so new points are judged against what was normal then.' : ` They are calculated from ${plural(last.subgroups.length, 'point')} in this stage.`}`)
  const sig = last.signals
  if (!sig.length && !last.spreadSignals.length) {
    p.push(`No test fails. The variation you see is the ordinary, common-cause kind: it comes from the process as it is. Adjusting the machine because one point is a little high would add variation, not remove it.`)
  } else {
    const rules = [...new Set(sig.map(s => s.rule))]
    const lines = rules.map(r => `test ${r} (${RULES[r].text.toLowerCase()}), ${plural(sig.filter(s => s.rule === r).length, 'time')}`)
    if (last.spreadSignals.length) lines.push(`the spread chart has ${plural(last.spreadSignals.length, 'point')} beyond its limit`)
    p.push(`Signals: ${lines.join('; ')}. A signal means something changed that the process's ordinary variation does not explain: a special cause. Look at what happened around those samples (a tool, an operator, material, a setting), write it as a note on the point, and fix the cause rather than the number.`)
  }
  if (a.recentOut) p.push(`${plural(a.recentOut, 'reading')} in the last ${RECENT} samples ${a.recentOut === 1 ? 'is' : 'are'} out of tolerance: those parts need to be dealt with whatever the chart says.`)
  if (last.subgroups.length < 20 && !last.held) p.push(`With fewer than 20 points the limits are still settling: treat them as provisional, and hold them once you have 20–25 points from a stable period.`)
  return p
}

/** A reading of the capability study, as paragraphs. */
export function explainCapability(a) {
  const c = a.capability
  const d = a.char.decimals ?? 3
  if (!c) return a.char.lsl == null && a.char.usl == null ? ['This characteristic has no specification limits, so there is nothing to compare its spread with. Add a tolerance in Setup.'] : ['Capability needs at least two readings in the current stage.']
  const p = []
  const which = c.lsl != null && c.usl != null ? 'both limits' : c.usl != null ? 'an upper limit only' : 'a lower limit only'
  p.push(`Capability compares the spread of the process with the tolerance (${which}). The mean is ${fmt(c.mean, d)}. Within-subgroup σ is ${fmt(c.sigmaWithin, d + 1)} (short-term: what the process does when nothing changes); overall σ is ${fmt(c.sigmaOverall, d + 1)} (everything, including drift between samples).`)
  if (c.cpk == null) {
    p.push(`Cp and Cpk are not shown, because the control chart shows signals in this stage. They describe a process that is predictable; this one is not yet, so they would promise something it cannot keep. Ppk ${fmt(c.ppk, 2)} describes what was actually made.`)
  } else {
    const gap = c.cpk != null && c.ppk != null ? c.cpk - c.ppk : 0
    p.push(`Cpk is ${fmt(c.cpk, 2)} (95% confidence ${fmt(c.cpkInterval[0], 2)} to ${fmt(c.cpkInterval[1], 2)}): the distance from the mean to the nearer limit, in units of 3σ. 1.33 is the common minimum; 1.67 for critical features. ${c.cp != null ? `Cp is ${fmt(c.cp, 2)}: what Cpk would be if the process were centred${c.cp - c.cpk > 0.2 ? ' — the gap says centring the process would gain more than reducing its spread' : ''}.` : ''}`)
    p.push(`Ppk is ${fmt(c.ppk, 2)}.${gap > 0.15 ? ' Ppk is well below Cpk: the process moves between samples more than within them (drift, setups, shifts). Find what changes between samples.' : ' Ppk is close to Cpk: little drift between samples.'}`)
  }
  const ppm = c.cpk != null ? c.ppmWithin?.total : c.ppmOverall?.total
  if (ppm != null) p.push(`Expected out of tolerance: ${ppm < 1 ? 'less than 1 part' : `about ${Math.round(ppm).toLocaleString()} parts`} per million (from the normal curve). Observed: ${c.outOfSpec} of ${c.n} readings.`)
  if (c.normality && Number.isFinite(c.normality.p)) {
    p.push(c.normality.p < 0.05
      ? `The readings do not look normal (Anderson-Darling p = ${fmt(c.normality.p, 3)}). The indices and the ppm assume a normal curve, so read them with care: look at the histogram for skew or two humps (two machines, two setups mixed together).`
      : `The readings are consistent with a normal curve (Anderson-Darling p = ${fmt(c.normality.p, 3)}), so the indices and ppm are fair estimates.`)
  }
  if (c.preliminary) p.push(`This is preliminary: ${c.subgroups} ${a.kind === 'imr' ? 'readings' : 'subgroups'} so far. The confidence interval above shows how far the true value could be; it narrows as data comes in (aim for 25 subgroups or 100 readings).`)
  return p
}
