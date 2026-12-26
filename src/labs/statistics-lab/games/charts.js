// "Spot the trick": charts drawn from fresh numbers, some honest and some not. Each maker returns
// { trick, say: the headline, bars | line | pie } for ChartCard in Games.jsx.
import { int, pick } from '../lessons/handwork.js'

export const TRICKS = {
  none: 'Nothing is wrong',
  cut: 'The bars do not start at 0',
  uneven: 'The time steps are not equal',
  flipped: 'The axis is upside down',
  pie: 'The slices do not make 100%',
  few: 'There is far too little data',
}
export const WHY = {
  none: 'The axis starts at 0, the steps are equal and there is enough data. Do not cry “trick” at every chart.',
  cut: 'The length of a bar stands for its value. Cut the bottom off, and a small gap looks huge.',
  uneven: 'The points are drawn at equal steps, but the years between them are not equal. The slope you see is not the real speed.',
  flipped: 'The numbers get smaller towards the top, so a rise is drawn as a fall. Read the axis before the line.',
  pie: 'A pie shows parts of one whole. People could choose more than one answer here, so the shares go over 100%. Use bars.',
  few: 'A percentage of a handful of parts jumps with every single part. Always ask “out of how many?”.',
}
const LINES = ['Line A', 'Line B', 'Line C']

export const MAKERS = {
  // The honest charts look like the tricky ones, so the look alone gives nothing away.
  none: rng => pick(rng, [
    () => { const v = [int(rng, 30, 45), int(rng, 50, 65), int(rng, 75, 95)]; return { say: 'Line C is far ahead of the others!', bars: { labels: LINES, values: v, from: 0 }, note: 'average of 60 shifts' } },
    () => { const s = int(rng, 30, 38); return { say: 'Accidents have come down since the new rules', line: { labels: ['2021', '2022', '2023', '2024'], values: [s, s - 5, s - 11, s - 16], low: 0, high: 40 }, note: 'accidents a year' } },
    () => { const a = int(rng, 40, 55), b = int(rng, 20, 30); return { say: 'Why customers buy from us', pie: { labels: ['price', 'quality', 'speed'], values: [a, b, 100 - a - b] }, note: '500 customers, one answer each' } },
    () => { const v = int(rng, 8, 12); return { say: 'The new process cuts defects by half!', bars: { labels: ['old', 'new'], values: [v, v / 2], from: 0, unit: '%' }, note: '2,000 parts checked each time' } },
  ])(),
  cut: rng => { const base = int(rng, 80, 90), v = LINES.map((_, i) => base + [1, 3, 6][i] + int(rng, 0, 1)); return { say: 'Line C is far ahead of the others!', bars: { labels: LINES, values: v, from: base - 1 }, note: 'average of 60 shifts' } },
  uneven: rng => { const s = int(rng, 20, 30); return { say: 'Scrap is rising faster and faster', line: { labels: ['2010', '2015', '2018', '2024'], values: [s, s + 5, s + 9, s + 19], low: 0, high: 60 }, note: 'tonnes a year' } },
  flipped: rng => { const s = int(rng, 10, 16); return { say: 'Accidents have come down since the new rules', line: { labels: ['2021', '2022', '2023', '2024'], values: [s, s + 3, s + 9, s + 14], low: 40, high: 0 }, note: 'accidents a year' } },
  pie: rng => { const v = [int(rng, 55, 70), int(rng, 40, 50), int(rng, 25, 35)]; return { say: 'Why customers buy from us', pie: { labels: ['price', 'quality', 'speed'], values: v }, note: '500 customers, any number of answers' } },
  few: rng => { const n = int(rng, 4, 6); return { say: 'The new process cuts defects by half!', bars: { labels: ['old', 'new'], values: [Math.round(200 / n), Math.round(100 / n)], from: 0, unit: '%' }, note: `${n} parts checked each time` } },
}
/** A chart for the round: about a third of them are honest. */
export function makeChart(rng) {
  const trick = rng() < 0.3 ? 'none' : pick(rng, Object.keys(MAKERS).filter(k => k !== 'none'))
  return { trick, ...MAKERS[trick](rng) }
}
