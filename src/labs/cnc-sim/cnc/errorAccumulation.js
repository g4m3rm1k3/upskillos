// Three holes, 10 mm apart, programmed twice: with positions (G90) and with distances (G91).

export const INTENDED = [10, 20, 30]

const WORDS = {
  G90: [10, 20, 30], // where to go, measured from work zero
  G91: [10, 10, 10], // how far to go from here
}

const round = value => Math.round(value * 100) / 100

/** The X number on each line when the programmer types line `line` (0, 1 or 2) wrong by `error` mm. */
export function programWords(mode, line, error) {
  return WORDS[mode].map((word, i) => round(i === line ? word + error : word))
}

/** Where the tool ends up after each line. */
export function holePositions(mode, words) {
  if (mode === 'G90') return [...words]
  let x = 0
  return words.map(distance => (x = round(x + distance)))
}

export function wrongHoles(mode, line, error) {
  return holePositions(mode, programWords(mode, line, error)).filter((x, i) => x !== INTENDED[i]).length
}
