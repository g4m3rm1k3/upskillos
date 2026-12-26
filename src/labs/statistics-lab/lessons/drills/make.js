// Small pieces the drill files share: the import lines and Python lists of fresh numbers.
import { int } from '../handwork.js'

export const NP = 'import numpy as np'
export const PD = 'import pandas as pd'
export const STATS = 'from scipy import stats'

/** n whole numbers from lo to hi, not all the same (all different when `distinct`). */
export function list(rng, n, lo, hi, distinct = false) {
  for (;;) {
    const xs = Array.from({ length: n }, () => int(rng, lo, hi)), kinds = new Set(xs).size
    if (distinct ? kinds === n : kinds > 1) return xs
  }
}
/** n readings scattered around mu, rounded to `places` decimals. */
export function readings(rng, n, mu, sd, places = 1) {
  const normal = () => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng())
  return Array.from({ length: n }, () => Number((mu + sd * normal()).toFixed(places)))
}
export const array = (name, xs) => `${name} = np.array([${xs.join(', ')}])`
export const words = xs => `[${xs.map(x => `'${x}'`).join(', ')}]`
