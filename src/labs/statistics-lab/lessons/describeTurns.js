// "Your turn, by hand" for module 1. Each exercise deals fresh, friendly numbers, asks for one step at
// a time in plain words, and checks each answer. No step assumes the learner already knows the maths:
// the question says what to do, the hint says how, and the working shows every line.
// Shape: { title, intro, make(rng) -> data, show(data) -> markdown, steps(data) -> [step], working(data) }
// A step is { ask, answer, shown?, tol?, unit?, hint } or a choice { ask, options, correct, hint }.
import { int, list, mean, median, pick, round, show, sorted, sum, wholeMean } from './handwork.js'

const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map(r => `| ${r.join(' | ')} |`)].join('\n')

export const describeTurns = {
  'stat-data-tables': {
    title: 'Read this table',
    intro: 'A short inspection record. Before calculating anything, answer what the table holds.',
    make(rng) {
      const n = int(rng, 4, 6)
      for (;;) {
        const rows = Array.from({ length: n }, (_, i) => [`P${i + 1}`, pick(rng, ['A', 'B']), (24.99 + int(rng, 0, 20) / 1000).toFixed(3), pick(rng, ['yes', 'yes', 'no'])])
        const yes = rows.filter(r => r[3] === 'yes').length
        if (yes > 0 && yes < n) return { rows, yes }
      }
    },
    show: d => table(['part', 'machine', 'diameter_mm', 'passed'], d.rows),
    steps: d => [
      { ask: 'How many **rows of data** are there? (Don\'t count the header, the row of names at the top.)', answer: d.rows.length, tol: 0, hint: 'Count the parts: P1, P2, … Each part is one row.' },
      { ask: 'How many **columns** are there?', answer: 4, tol: 0, hint: 'Count the names in the header row.' },
      { ask: 'How many parts **passed**?', answer: d.yes, tol: 0, hint: 'Count the rows with "yes" in the passed column.' },
      { ask: 'What **percent** of the parts passed?', answer: round(d.yes / d.rows.length * 100), unit: '%', tol: 0.1, hint: 'Divide the number that passed by the number of parts, then multiply by 100.' },
      { ask: 'Which column does it make sense to **average**?', options: ['part', 'machine', 'diameter_mm', 'passed'], correct: 2, hint: 'Only a column of measured amounts can be averaged. The others are names or labels: you count those instead.' },
    ],
    working: d => `There are **${d.rows.length} rows** (one per part) and **4 columns**. **${d.yes}** passed, so the share is ${d.yes} ÷ ${d.rows.length} × 100 = **${show(d.yes / d.rows.length * 100)}%**. Only **diameter_mm** holds measured amounts, so it is the only column you can average. "machine" and "passed" are labels: count them.`,
  },

  'stat-center': {
    title: 'Find the mean and the median',
    intro: 'Cycle times, in seconds, for a few parts. The **mean** shares the total out equally. The **median** is the middle value once they are in order.',
    make: rng => ({ xs: wholeMean(rng, pick(rng, [5, 6, 7]), 40, 60) }),
    show: d => `Cycle times (s): **${list(d.xs)}**`,
    steps: d => {
      const m = mean(d.xs), md = median(d.xs)
      return [
        { ask: 'Add all the values up. What is the **total**?', answer: sum(d.xs), tol: 0, hint: 'Add them one at a time, or use a calculator.' },
        { ask: 'Divide the total by how many values there are. What is the **mean**?', answer: m, tol: 0.01, hint: `There are ${d.xs.length} values. Total ÷ ${d.xs.length}.` },
        { ask: 'Now put the values in order, smallest first, and find the middle one. What is the **median**?', answer: md, shown: show(md), tol: 0.01, hint: d.xs.length % 2 ? `With ${d.xs.length} values, the middle one is number ${(d.xs.length + 1) / 2} in the sorted list.` : `With ${d.xs.length} values there are two in the middle (numbers ${d.xs.length / 2} and ${d.xs.length / 2 + 1} in the sorted list). Add those two and divide by 2.` },
        { ask: 'Compare them. The mean is …', options: ['bigger than the median', 'smaller than the median', 'the same as the median'], correct: m > md ? 0 : m < md ? 1 : 2, hint: `Look at your two answers: ${show(m)} and ${show(md)}.` },
      ]
    },
    working: d => {
      const s = sorted(d.xs), n = s.length
      return `Total: ${d.xs.join(' + ')} = **${sum(d.xs)}**. Mean: ${sum(d.xs)} ÷ ${n} = **${show(mean(d.xs))}**.\n\nIn order: ${list(s)}. ${n % 2 ? `The middle (number ${(n + 1) / 2}) is **${median(s)}**.` : `The two middle values are ${s[n / 2 - 1]} and ${s[n / 2]}; (${s[n / 2 - 1]} + ${s[n / 2]}) ÷ 2 = **${show(median(s))}**.`}`
    },
  },

  'stat-spread': {
    title: 'Find the standard deviation',
    intro: 'Five measurements. You will find how spread out they are, the same way as the worked example above: mean, distances, squares, divide, square root.',
    make: rng => ({ xs: wholeMean(rng, 5, 20, 32) }),
    show: d => `Values: **${list(d.xs)}**`,
    steps: d => {
      const m = mean(d.xs), ss = sum(d.xs.map(x => (x - m) ** 2)), v = ss / (d.xs.length - 1)
      return [
        { ask: 'Warm up: what is the **range** (the largest value minus the smallest)?', answer: Math.max(...d.xs) - Math.min(...d.xs), tol: 0, hint: 'Find the biggest and the smallest, and subtract.' },
        { ask: 'What is the **mean**?', answer: m, tol: 0, hint: 'Add the five values and divide by 5.' },
        { ask: 'For each value, find its distance from the mean (value − mean), then **square** it (multiply it by itself). Add up the five squares. What is the **total**?', answer: ss, tol: 0, hint: `The distances should add up to 0, which is a good check. A negative distance squared is positive: (−3) × (−3) = 9.` },
        { ask: 'Divide that total by **one less than the number of values** (5 − 1 = 4). This is the **variance**.', answer: v, shown: show(v), tol: 0.01, hint: 'Total of squares ÷ 4.' },
        { ask: 'Take the **square root** of the variance. This is the **standard deviation**.', answer: Math.sqrt(v), shown: show(Math.sqrt(v)), tol: 0.01, hint: 'Use the √ key on a calculator. Check: your answer times itself should be close to the variance.' },
      ]
    },
    working: d => {
      const m = mean(d.xs), rows = d.xs.map(x => [x, show(x - m), show((x - m) ** 2)]), ss = sum(d.xs.map(x => (x - m) ** 2))
      return `Mean: ${sum(d.xs)} ÷ 5 = **${m}**.\n\n${table(['value', 'value − mean', 'squared'], [...rows, ['**total**', '0', `**${ss}**`]])}\n\nVariance: ${ss} ÷ 4 = **${show(ss / 4)}**. Standard deviation: √${show(ss / 4)} ≈ **${show(Math.sqrt(ss / 4))}**.`
    },
  },

  'stat-boxplot': {
    title: 'Five numbers and the outlier fence',
    intro: 'Nine values. This lab finds quartiles the way pandas does: **sort the nine values**, then Q1 (the first quartile) is the **3rd**, the median the **5th** and Q3 (the third quartile) the **7th**.',
    make(rng) {
      const xs = Array.from({ length: 8 }, () => int(rng, 40, 60))
      xs.splice(int(rng, 0, 8), 0, rng() < 0.5 ? int(rng, 75, 95) : int(rng, 50, 62))
      return { xs }
    },
    show: d => `Values: **${list(d.xs)}**`,
    steps: d => {
      const s = sorted(d.xs), q1 = s[2], q3 = s[6], iqr = q3 - q1, hi = q3 + 1.5 * iqr
      return [
        { ask: 'Sort the values. What is **Q1**, the 3rd value?', answer: q1, tol: 0, hint: 'Write the nine values in order from smallest to largest, then count to the 3rd.' },
        { ask: 'What is the **median**, the 5th value?', answer: s[4], tol: 0, hint: 'The middle of nine sorted values is the 5th: four values on each side.' },
        { ask: 'What is **Q3**, the 7th value?', answer: q3, tol: 0, hint: 'Count to the 7th value in your sorted list.' },
        { ask: 'What is the **IQR** (Q3 − Q1)? It is the width of the box.', answer: iqr, tol: 0, hint: 'Subtract Q1 from Q3.' },
        { ask: 'The **upper fence** is Q3 + 1.5 × IQR. What is it?', answer: hi, shown: show(hi), tol: 0.01, hint: 'Multiply the IQR by 1.5 first, then add Q3.' },
        { ask: `Is the largest value, ${s[8]}, an **outlier** (above the fence)?`, options: ['Yes', 'No'], correct: s[8] > hi ? 0 : 1, hint: `Compare ${s[8]} with your fence, ${show(hi)}.` },
      ]
    },
    working: d => {
      const s = sorted(d.xs), q1 = s[2], q3 = s[6], iqr = q3 - q1, hi = q3 + 1.5 * iqr
      return `Sorted: ${s.map((x, i) => ([2, 4, 6].includes(i) ? `**${x}**` : x)).join(', ')}. Q1 = **${q1}**, median = **${s[4]}**, Q3 = **${q3}**.\n\nIQR = ${q3} − ${q1} = **${iqr}**. Upper fence = ${q3} + 1.5 × ${iqr} = **${show(hi)}**. The largest value, ${s[8]}, is ${s[8] > hi ? '**above** the fence: an outlier, drawn as a dot' : '**inside** the fence: not an outlier, the whisker reaches it'}.`
    },
  },

  'stat-histograms': {
    title: 'Tally a histogram',
    intro: 'Twelve values and three bins: **40 to under 45**, **45 to under 50**, **50 to 55**. A value exactly on an edge, like 45, goes in the bin to its **right**.',
    make(rng) {
      const xs = Array.from({ length: 11 }, () => int(rng, 40, 54))
      xs.splice(int(rng, 0, 11), 0, pick(rng, [45, 50]))
      return { xs }
    },
    show: d => `Values: **${list(d.xs)}**`,
    steps: d => {
      const c = [d.xs.filter(x => x < 45).length, d.xs.filter(x => x >= 45 && x < 50).length, d.xs.filter(x => x >= 50).length]
      const top = Math.max(...c)
      return [
        { ask: 'How many values are in the **first bin**, 40 to under 45?', answer: c[0], tol: 0, hint: 'Count the values from 40 up to 44. A 45 does not count here.' },
        { ask: 'How many in the **second bin**, 45 to under 50?', answer: c[1], tol: 0, hint: 'Count 45, 46, 47, 48 and 49. A 50 belongs to the next bin.' },
        { ask: 'How many in the **third bin**, 50 to 55?', answer: c[2], tol: 0, hint: 'Count 50 and above. Check: your three counts should add up to 12.' },
        { ask: 'What **percent** of the values are in the tallest bar?', answer: round(top / 12 * 100), unit: '%', tol: 0.1, hint: `The tallest bar holds ${top} values. Divide by 12, then multiply by 100.` },
      ]
    },
    working: d => {
      const bins = [d.xs.filter(x => x < 45), d.xs.filter(x => x >= 45 && x < 50), d.xs.filter(x => x >= 50)]
      return table(['Bin', 'Values', 'Count'], [['40 to under 45', list(sorted(bins[0])) || '—', bins[0].length], ['45 to under 50', list(sorted(bins[1])) || '—', bins[1].length], ['50 to 55', list(sorted(bins[2])) || '—', bins[2].length], ['**total**', '', '**12**']])
    },
  },

  'stat-shape': {
    title: 'Which way is the tail?',
    intro: 'Seven repair times. Most are close together, but one is not. Use the mean and the median to say which way the data leans.',
    make(rng) {
      const right = rng() < 0.5
      const xs = right ? [...Array.from({ length: 6 }, () => int(rng, 2, 6)), int(rng, 13, 18)] : [...Array.from({ length: 6 }, () => int(rng, 14, 18)), int(rng, 2, 6)]
      xs.splice(int(rng, 0, 6), 0, xs.pop())
      return { xs }
    },
    show: d => `Hours: **${list(d.xs)}**`,
    steps: d => {
      const m = mean(d.xs), md = median(d.xs)
      return [
        { ask: 'What is the **mean**?', answer: m, shown: show(m), tol: 0.01, hint: 'Add the seven values and divide by 7.' },
        { ask: 'What is the **median** (the 4th value once sorted)?', answer: md, tol: 0, hint: 'Sort the seven values; the middle one is the 4th.' },
        { ask: 'The mean is pulled toward the long tail. So where is the tail?', options: ['On the right (a few unusually big values)', 'On the left (a few unusually small values)'], correct: m > md ? 0 : 1, hint: `Is the mean (${show(m)}) above or below the median (${md})? The tail is on that side.` },
      ]
    },
    working: d => {
      const m = mean(d.xs), md = median(d.xs)
      return `Mean: ${sum(d.xs)} ÷ 7 = **${show(m)}**. Sorted: ${list(sorted(d.xs))}, so the median is **${md}**. The mean is ${m > md ? 'above' : 'below'} the median, so the long tail is on the **${m > md ? 'right' : 'left'}**: ${m > md ? 'right' : 'left'}-skewed. The one value far from the rest dragged the mean toward it, and the median barely noticed.`
    },
  },

  'stat-scatter': {
    title: 'Work out r for five points',
    intro: 'Five pairs of values. You will build r step by step, just like the worked example: the two means, the distances from them, and three totals.',
    make(rng) {
      const start = int(rng, 1, 5)
      for (;;) {
        const ys = wholeMean(rng, 5, 2, 12)
        if (new Set(ys).size > 2) return { xs: [0, 1, 2, 3, 4].map(i => start + i), ys }
      }
    },
    show: d => table(['x', ...d.xs], [['y', ...d.ys]]),
    steps: d => {
      const mx = mean(d.xs), my = mean(d.ys), dx = d.xs.map(x => x - mx), dy = d.ys.map(y => y - my)
      const sp = sum(dx.map((v, i) => v * dy[i])), sxx = sum(dx.map(v => v * v)), syy = sum(dy.map(v => v * v)), r = sp / Math.sqrt(sxx * syy)
      return [
        { ask: 'What is the **mean of x**?', answer: mx, tol: 0, hint: 'Add the five x values and divide by 5.' },
        { ask: 'What is the **mean of y**?', answer: my, tol: 0, hint: 'Add the five y values and divide by 5.' },
        { ask: 'For each point, multiply its x-distance (x − mean of x) by its y-distance (y − mean of y). Add the five **products**. Total?', answer: sp, tol: 0, hint: 'A point above average on both gives a positive product. Above on one and below on the other gives a negative one. Keep the signs.' },
        { ask: 'Add up the **x-distances squared**. Total?', answer: sxx, tol: 0, hint: 'Square each x − mean of x, then add.' },
        { ask: 'Add up the **y-distances squared**. Total?', answer: syy, tol: 0, hint: 'Square each y − mean of y, then add.' },
        { ask: 'Now r = (total of products) ÷ √(x-squares total × y-squares total). What is **r**?', answer: r, shown: show(r), tol: 0.01, hint: 'Multiply the two squared totals, take the square root, and divide the products total by that.' },
        { ask: 'What does the sign of r tell you?', options: ['As x goes up, y tends to go up', 'As x goes up, y tends to go down', 'There is no straight-line pattern'], correct: Math.abs(r) < 0.1 ? 2 : r > 0 ? 0 : 1, hint: 'Positive r: up together. Negative r: one up, the other down. Near 0: no straight-line pattern.' },
      ]
    },
    working: d => {
      const mx = mean(d.xs), my = mean(d.ys), dx = d.xs.map(x => x - mx), dy = d.ys.map(y => y - my)
      const sp = sum(dx.map((v, i) => v * dy[i])), sxx = sum(dx.map(v => v * v)), syy = sum(dy.map(v => v * v))
      return `Means: x̄ = ${mx}, ȳ = ${my}.\n\n${table(['x', 'y', 'x − x̄', 'y − ȳ', 'product', '(x − x̄)²', '(y − ȳ)²'], [...d.xs.map((x, i) => [x, d.ys[i], show(dx[i]), show(dy[i]), show(dx[i] * dy[i]), dx[i] ** 2, dy[i] ** 2]), ['**total**', '', '', '', `**${sp}**`, `**${sxx}**`, `**${syy}**`]])}\n\nr = ${sp} ÷ √(${sxx} × ${syy}) = ${sp} ÷ ${show(Math.sqrt(sxx * syy))} ≈ **${show(sp / Math.sqrt(sxx * syy))}**.`
    },
  },

  'stat-charts': {
    title: 'From counts to a pie and a Pareto',
    intro: 'Rejected parts by defect, for one week. Turn the counts into shares, a pie slice and a running total.',
    make(rng) {
      for (;;) {
        const counts = { scratch: int(rng, 2, 20), burr: int(rng, 2, 20), dimension: int(rng, 2, 20), other: int(rng, 2, 20) }
        const v = Object.values(counts).sort((a, b) => b - a)
        if (v[0] > v[1]) return { counts }
      }
    },
    show: d => table(Object.keys(d.counts), [Object.values(d.counts)]),
    steps: d => {
      const v = Object.values(d.counts), total = sum(v), s = [...v].sort((a, b) => b - a)
      const name = Object.keys(d.counts).find(k => d.counts[k] === s[0])
      return [
        { ask: 'How many parts were rejected in **total**?', answer: total, tol: 0, hint: 'Add the four counts.' },
        { ask: `What **percent** of the rejects were **${name}** (the biggest group)?`, answer: round(s[0] / total * 100), unit: '%', tol: 0.1, hint: `${s[0]} ÷ ${total} × 100.` },
        { ask: `How many **degrees** would ${name}'s slice take up in a pie chart?`, answer: round(s[0] / total * 360, 1), unit: '°', tol: 0.5, hint: 'A full circle is 360°. Its share of the rejects, times 360.' },
        { ask: 'Sort the defects from biggest to smallest. What percent of all rejects do the **top two** cover together? (That is the Pareto chart\'s running total at the second bar.)', answer: round((s[0] + s[1]) / total * 100), unit: '%', tol: 0.1, hint: `Add the two biggest counts (${s[0]} and ${s[1]}), divide by ${total}, multiply by 100.` },
      ]
    },
    working: d => {
      const entries = Object.entries(d.counts).sort((a, b) => b[1] - a[1]), total = sum(Object.values(d.counts))
      let run = 0
      return table(['Defect', 'Count', 'Share', 'Pie slice', 'Running total'], entries.map(([k, c]) => { run += c; return [k, c, `${show(c / total * 100)}%`, `${show(c / total * 360, 1)}°`, `${show(run / total * 100)}%`] }))
    },
  },

  'stat-sampling': {
    title: 'A sample\'s honest error',
    intro: 'Pretend you know the whole population: 8 parts. A random sample of 3 of them gives an estimate. See how far off an honest sample can be.',
    make(rng) {
      const pop = Array.from({ length: 8 }, () => int(rng, 40, 60))
      const idx = []
      while (idx.length < 3) { const i = int(rng, 0, 7); if (!idx.includes(i)) idx.push(i) }
      return { pop, idx: idx.sort((a, b) => a - b) }
    },
    show: d => `${table(['part', ...d.pop.map((_, i) => `#${i + 1}`)], [['value', ...d.pop]])}\n\nThe random sample drew parts **${d.idx.map(i => `#${i + 1}`).join(', ')}**.`,
    steps: d => {
      const mu = mean(d.pop), sample = d.idx.map(i => d.pop[i]), m = mean(sample)
      return [
        { ask: 'What is the **population mean** (all 8 parts)?', answer: mu, shown: show(mu), tol: 0.01, hint: 'Add all eight values and divide by 8.' },
        { ask: 'What is the **sample mean** (just the 3 drawn parts)?', answer: m, shown: show(m), tol: 0.01, hint: `Find parts ${d.idx.map(i => `#${i + 1}`).join(', ')} in the table, add their three values, divide by 3.` },
        { ask: 'How far off is the sample? **Sample mean − population mean**:', answer: m - mu, shown: show(m - mu), tol: 0.03, hint: 'Subtract the population mean from the sample mean. It can be negative.' },
        { ask: 'Is this error a sign that the sample was **biased**?', options: ['No: random samples wobble, sometimes high, sometimes low', 'Yes: any error means the sample was biased'], correct: 0, hint: 'Bias means being off in the same direction every time. One random sample being off is just wobble.' },
        { ask: 'With a **bigger** random sample, the error would usually be …', options: ['smaller', 'bigger', 'the same'], correct: 0, hint: 'More values average out more of the wobble.' },
      ]
    },
    working: d => {
      const mu = mean(d.pop), sample = d.idx.map(i => d.pop[i]), m = mean(sample)
      return `Population: ${d.pop.join(' + ')} = ${sum(d.pop)}; ÷ 8 = **${show(mu)}**.\n\nSample: ${sample.join(' + ')} = ${sum(sample)}; ÷ 3 = **${show(m)}**.\n\nError: ${show(m)} − ${show(mu)} = **${show(m - mu)}**. That is sampling wobble, not bias: another random sample would miss by a different amount, sometimes high, sometimes low.`
    },
  },
}
