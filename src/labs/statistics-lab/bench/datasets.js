// Data sets to start from, all made up for this lab, each chosen for the methods it suits. They are
// generated from fixed seeds, so they are the same on every visit and in Python (the bench writes the
// table to data.csv before any Python runs).
import { EBIKES, COLUMNS } from '../data.js'
import { normal, seeded } from '../stats.js'

const r1 = x => Math.round(x * 10) / 10
const r2 = x => Math.round(x * 100) / 100

function sleepStudy() {
  const rand = seeded(311)
  const rows = Array.from({ length: 18 }, (_, i) => {
    const before = r1(normal(rand, 6.3, 0.8)), after = r1(before + normal(rand, 0.5, 0.6))
    const score = Math.round(normal(rand, 71, 8)), scoreAfter = Math.round(score + 2.2 * (after - before) + normal(rand, 1, 3.5))
    return [`S${String(i + 1).padStart(2, '0')}`, before, after, score, scoreAfter]
  })
  return { name: 'Phone-free week', columns: ['student', 'sleep_before_h', 'sleep_after_h', 'quiz_before', 'quiz_after'], rows }
}

function tomatoes() {
  const rand = seeded(97)
  const plans = [['none', 4.1], ['compost', 4.6], ['liquid', 4.9], ['slow_release', 4.4]]
  const rows = []
  for (const [feed, mu] of plans) for (let i = 0; i < 7; i++) rows.push([`${feed[0].toUpperCase()}${i + 1}`, feed, r2(normal(rand, mu, 0.42)), r1(normal(rand, 112, 9))])
  return { name: 'Tomato beds', columns: ['bed', 'feed', 'yield_kg', 'height_cm'], rows }
}

function commuters() {
  const rand = seeded(2024)
  const modes = [['bike', 0.22, 24, 0.8], ['bus', 0.3, 38, 0.52], ['car', 0.36, 31, 0.6], ['walk', 0.12, 19, 0.85]]
  const pick = () => { let u = rand(); for (const m of modes) { if ((u -= m[1]) < 0) return m } return modes[0] }
  const rows = Array.from({ length: 150 }, (_, i) => {
    const [mode, , minutes, happy] = pick()
    const age = rand() < 0.4 ? 'under_30' : rand() < 0.6 ? '30_to_50' : 'over_50'
    return [i + 1, mode, age, Math.max(4, Math.round(normal(rand, minutes, 9))), rand() < happy ? 'yes' : 'no']
  })
  return { name: 'Commuter survey', columns: ['id', 'mode', 'age_group', 'minutes', 'satisfied'], rows }
}

function coffee() {
  const rand = seeded(55)
  const rows = Array.from({ length: 60 }, (_, i) => {
    const temp = r1(normal(rand, 16, 7)), weekend = i % 7 >= 5 ? 1 : 0, promo = rand() < 0.25 ? 1 : 0
    const cups = Math.round(210 - 3.1 * temp + 46 * weekend + 28 * promo + normal(rand, 0, 18))
    return [i + 1, temp, weekend, promo, cups]
  })
  return { name: 'Coffee cart days', columns: ['day', 'temp_c', 'weekend', 'promo', 'cups_sold'], rows }
}

export const DATASETS = [
  { id: 'ebikes', label: 'E-bike fleet', about: '32 bikes, 8 columns: the lessons\' data. Describe, graph, compare types.', make: () => ({ name: 'E-bike fleet', columns: COLUMNS, rows: EBIKES.map(r => COLUMNS.map(c => r[c])) }) },
  { id: 'sleep', label: 'Phone-free week', about: '18 students before and after a week without phones: paired data.', make: sleepStudy },
  { id: 'tomatoes', label: 'Tomato beds', about: '28 beds under four feeds: compare groups (ANOVA, Tukey).', make: tomatoes },
  { id: 'commuters', label: 'Commuter survey', about: '150 people: categories for proportions and chi-square tests.', make: commuters },
  { id: 'coffee', label: 'Coffee cart days', about: '60 days of sales, weather and promotions: regression.', make: coffee },
  { id: 'empty', label: 'Empty table', about: 'Two empty columns to type or paste into.', make: () => ({ name: 'my data', columns: ['x', 'y'], rows: Array.from({ length: 5 }, () => [null, null]) }) },
]

export const dataset = id => DATASETS.find(d => d.id === id) ?? DATASETS[0]
