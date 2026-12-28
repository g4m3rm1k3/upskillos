// The measurements that lesson 1's model is built from. Invented, with the kind of wobble real
// ones have: the true line is 90 + 0.33 × °C, and each reading is off by up to 0.4 kPa.
export const READINGS = [[10, 93.6], [25, 98.0], [40, 103.5], [55, 107.9], [70, 113.2]]
export const KEPT_BACK = [85, 118.4]
export const RULE = { start: 90.3, slope: 0.327 }
export const predict = (t, { start, slope } = RULE) => start + slope * t
