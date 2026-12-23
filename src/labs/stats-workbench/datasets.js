// Data sets: the workbench's own (built to show something worth finding) and the Data Bench's.
// Seeded, so a lesson can say exactly what is there.
import { normal, seeded } from '../statistics-lab/stats.js'
import { DATASETS as BENCH } from '../statistics-lab/bench/datasets.js'

const r = (v, d) => Math.round(v * 10 ** d) / 10 ** d

/**
 * Moulded caps: 144 caps from three moulding machines, four cavities, two shifts. Machine M3 runs
 * heavy (its hold pressure is set higher), weight rises with melt temperature, cavity 4 makes
 * slightly smaller diameters, and short shots (defects) are commoner on the night shift.
 */
function caps() {
  const rand = seeded(20261222)
  const rows = []
  let id = 1
  for (let k = 0; k < 12; k++) {
    for (const machine of ['M1', 'M2', 'M3']) {
      for (let cavity = 1; cavity <= 4; cavity++) {
        const shift = k % 4 < 2 ? 'Day' : 'Night'
        const temp = r(normal(rand, 232, 4), 1)
        const pressure = r(normal(rand, machine === 'M3' ? 61 : 55, 1.5), 1)
        const weight = r(4.2 + 0.012 * (temp - 232) + 0.018 * (pressure - 55) + normal(rand, 0, 0.025), 3)
        const diameter = r(28.0 - (cavity === 4 ? 0.035 : 0) + 0.004 * (temp - 232) + normal(rand, 0, 0.012), 3)
        const defect = rand() < (shift === 'Night' ? 0.17 : 0.03) ? 'short shot' : 'none'
        rows.push([id++, machine, cavity, shift, temp, pressure, weight, diameter, defect])
      }
    }
  }
  return { name: 'Moulded caps', columns: ['cap', 'machine', 'cavity', 'shift', 'melt_temp_c', 'hold_pressure_bar', 'weight_g', 'diameter_mm', 'defect'], rows }
}

export const DATASETS = [
  { id: 'caps', label: 'Moulded caps', about: '144 caps from three machines, four cavities, two shifts: weights, diameters, settings and defects. Find which machine runs heavy and why.', make: caps,
    starters: [['fit', { y: 'weight_g', x: 'machine' }], ['distribution', { col: 'weight_g' }]] },
  ...BENCH.filter(d => d.id !== 'empty'),
  BENCH.find(d => d.id === 'empty'),
]
export const dataset = id => DATASETS.find(d => d.id === id) ?? DATASETS[0]
