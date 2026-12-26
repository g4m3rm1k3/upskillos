// "Your turn, by hand" for module 7. Same shape as the other modules' turns: fresh friendly numbers, one
// step at a time, every step checked. The data never have ties, and every decision is clear.
import { signTest } from '../bench/ranks.js'
import { int, list, median, pick, show, sorted, sum } from './handwork.js'

const table = rows => [`| ${rows[0].join(' | ')} |`, `|${rows[0].map(() => '---').join('|')}|`, ...rows.slice(1).map(r => `| ${r.join(' | ')} |`)].join('\n')
const Z5 = [-1.28, -0.52, 0, 0.52, 1.28]
// Two-sided 5% tables: reject when the statistic is this small or smaller.
const W_CUT = { 6: 0, 7: 2, 8: 3 }
const U_CUT = { '4,4': 0, '4,5': 1, '5,5': 2 }
/** n different whole numbers from lo to hi. */
function different(rng, n, lo, hi) {
  const xs = new Set()
  while (xs.size < n) xs.add(int(rng, lo, hi))
  return [...xs]
}

const signed = d => {
  const order = sorted(d.map(Math.abs)), ranks = d.map(v => order.indexOf(Math.abs(v)) + 1)
  const plus = sum(ranks.filter((_, i) => d[i] > 0)), minus = sum(ranks.filter((_, i) => d[i] < 0))
  return { ranks, plus, minus, W: Math.min(plus, minus), cut: W_CUT[d.length] }
}
const twoRanks = ({ a, b }) => {
  const order = sorted([...a, ...b]), rank = v => order.indexOf(v) + 1
  const R = sum(a.map(rank)), least = a.length * (a.length + 1) / 2, U = R - least, pairs = a.length * b.length
  return { order, ranks: a.map(rank), R, least, U, other: pairs - U, small: Math.min(U, pairs - U), pairs, cut: U_CUT[`${a.length},${b.length}`] }
}
const cutEnds = d => { const s = sorted(d.boot); return { s, low: s[1], high: s[s.length - 2] } }

export const assumptionsTurns = {
  'stat-normality': {
    title: 'Is the largest value where it should be?',
    intro: 'Five measurements, in order. Find where a bell curve would put the largest one, and compare.',
    make(rng) {
      const m = int(rng, 40, 80), s = pick(rng, [5, 10]), stray = rng() < 0.5
      const xs = Z5.map(z => Math.round(m + z * s))
      xs[4] = Math.round(m + 1.28 * s) + (stray ? 2 * s : int(rng, 0, 1))
      return { xs, m, s }
    },
    show: d => `The five values are **${list(d.xs)}**. Earlier parts from this process had a mean of **${d.m}** and s = **${d.s}**, and that is the bell curve to compare with.\n\nThe ideal places for five values are z = −1.28, −0.52, 0, 0.52 and 1.28.`,
    steps: d => {
      const ideal = d.m + 1.28 * d.s, gap = d.xs[4] - ideal
      return [
        { ask: 'With 5 values, each slice of the curve holds what share of the area?', answer: 0.2, tol: 0.001, hint: '1 ÷ 5.' },
        { ask: 'The largest value is place i = 5. What share of the curve lies below the **middle** of its slice? (i − 0.5) ÷ n:', answer: 0.9, tol: 0.001, hint: '(5 − 0.5) ÷ 5.' },
        { ask: 'Its z is 1.28. Where would a bell curve put the largest value? mean + z × s:', answer: ideal, shown: show(ideal, 1), tol: 0.06, hint: `${d.m} + 1.28 × ${d.s}.` },
        { ask: 'How far is the real largest value from there? (real − ideal)', answer: gap, shown: show(gap, 1), tol: 0.06, hint: `${d.xs[4]} − ${show(ideal, 1)}.` },
        { ask: 'What does the plot show at its right end?', options: ['The last point sits close to the line', 'The last point sits far above the line'], correct: gap > d.s ? 1 : 0, hint: `Compare the gap with s = ${d.s}. More than one whole s is far.` },
      ]
    },
    working: d => {
      const ideal = d.m + 1.28 * d.s, gap = d.xs[4] - ideal
      return `Share below = (5 − 0.5) ÷ 5 = **0.9**, so z = 1.28. Ideal place = ${d.m} + 1.28 × ${d.s} = **${show(ideal, 1)}**. The real value is ${d.xs[4]}, a gap of **${show(gap, 1)}**.\n\n${gap > d.s ? 'That is more than a whole standard deviation too high: one stray point above the line. Find out what happened to that part before you trust a t test.' : 'That is a small gap beside s: the point is on the line, and nothing here speaks against a bell curve.'}`
    },
  },

  'stat-signed-rank': {
    title: 'Signed ranks, by hand',
    intro: 'Minutes saved on each job after a change. Rank the sizes, add up both sides, and decide at α = 0.05.',
    make(rng) {
      for (;;) {
        const n = pick(rng, [6, 7, 8]), works = rng() < 0.6
        const d = different(rng, n, 1, 15).map(v => (rng() < (works ? 0.12 : 0.45) ? -v : v))
        const { W, cut, minus, plus } = signed(d)
        if (minus <= plus && (W <= cut || W > cut + 3)) return { d }
      }
    },
    show: ({ d }) => `${table([['job', ...d.map((_, i) => i + 1)], ['saved', ...d.map(v => show(v))]])}\n\nThe table for ${d.length} pairs says: reject H₀ (two-sided, 5%) when the smaller rank sum is **${W_CUT[d.length]} or less**.`,
    steps: ({ d }) => {
      const r = signed(d), big = d.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a)), n = d.length, first = d[0]
      return [
        { ask: `Ignore the signs. Which **rank** does the ${show(big)} get?`, answer: n, tol: 0.001, hint: `It is the largest of the ${n} sizes.` },
        { ask: `Which rank does job 1's ${show(first)} get?`, answer: r.ranks[0], tol: 0.001, hint: `The sizes in order: ${list(sorted(d.map(Math.abs)))}. Which place is ${Math.abs(first)}?` },
        { ask: '**W⁻**, the ranks of the negative values added up:', answer: r.minus, tol: 0.001, hint: r.minus ? `The negative values are ${list(d.filter(v => v < 0).map(v => show(v)))}. Find the rank of each size, and add them.` : 'There are no negative values, so nothing to add.' },
        { ask: `All the ranks together, 1 + 2 + … + ${n}:`, answer: n * (n + 1) / 2, tol: 0.001, hint: `${n} × ${n + 1} ÷ 2.` },
        { ask: '**W⁺**, the ranks of the positive values:', answer: r.plus, tol: 0.001, hint: `The total less W⁻: ${n * (n + 1) / 2} − ${r.minus}.` },
        { ask: `Decision (reject when the smaller sum is ${r.cut} or less):`, options: ['Reject H₀: the change made a difference', 'Fail to reject H₀'], correct: r.W <= r.cut ? 0 : 1, hint: `The smaller sum is ${r.W}.` },
      ]
    },
    working: ({ d }) => {
      const r = signed(d), n = d.length, s = signTest(d)
      return `${table([['saved', ...d.map(v => show(v))], ['rank of size', ...r.ranks]])}\n\nW⁻ = **${r.minus}**, W⁺ = ${n * (n + 1) / 2} − ${r.minus} = **${r.plus}**. The smaller is ${r.W}; the table's limit is ${r.cut}. ${r.W <= r.cut ? '**Reject H₀**: the losses are few, and small.' : '**Fail to reject H₀**: the losses hold too much of the total to be ruled out as luck.'}\n\nFor comparison, the sign test sees only ${s.k} pluses in ${n}: p = ${show(s.p, 3)}.`
    },
  },

  'stat-rank-tests': {
    title: 'Mann–Whitney, by hand',
    intro: 'Days to deliver from two suppliers. Rank everything together, find U, and decide at α = 0.05.',
    make(rng) {
      for (;;) {
        const [na, nb] = pick(rng, [[4, 4], [4, 5], [5, 5]]), apart = rng() < 0.6 ? int(rng, 8, 12) : int(rng, 0, 3)
        const xs = different(rng, na + nb, 10, 24), a = xs.slice(0, na), b = xs.slice(na).map(v => v + apart)
        if (new Set([...a, ...b]).size < na + nb) continue
        const { small, cut } = twoRanks({ a, b })
        if (small <= cut || small > cut + 2) return { a, b }
      }
    },
    show: d => `Supplier **A**: ${list(d.a)}. Supplier **B**: ${list(d.b)}.\n\nThe table for ${d.a.length} and ${d.b.length} values says: reject H₀ (two-sided, 5%) when the smaller U is **${U_CUT[`${d.a.length},${d.b.length}`]} or less**.`,
    steps: d => {
      const r = twoRanks(d), low = Math.min(...d.a), n = d.a.length
      return [
        { ask: `Put all ${r.order.length} values in one line. Which rank does A's fastest delivery (${low}) get?`, answer: r.order.indexOf(low) + 1, tol: 0.001, hint: `In order: ${list(r.order)}.` },
        { ask: '**R_A**, all of A\'s ranks added up:', answer: r.R, tol: 0.001, hint: `A's ranks are ${list(sorted(r.ranks))}.` },
        { ask: `The smallest R_A could be, if A had the first ${n} places:`, answer: r.least, tol: 0.001, hint: `1 + 2 + … + ${n} = ${n} × ${n + 1} ÷ 2.` },
        { ask: '**U_A** = R_A less that smallest value:', answer: r.U, tol: 0.001, hint: `${r.R} − ${r.least}.` },
        { ask: '**U_B**: the rest of the pairs.', answer: r.other, tol: 0.001, hint: `There are ${n} × ${d.b.length} = ${r.pairs} pairs, and A wins ${r.U}.` },
        { ask: `Decision (reject when the smaller U is ${r.cut} or less):`, options: ['Reject H₀: one supplier tends to be slower', 'Fail to reject H₀'], correct: r.small <= r.cut ? 0 : 1, hint: `The smaller U is ${r.small}.` },
      ]
    },
    working: d => {
      const r = twoRanks(d)
      return `In order, A's in bold: ${r.order.map(v => (d.a.includes(v) ? `**${v}**` : v)).join(', ')}. A's ranks: ${list(sorted(r.ranks))}, so R_A = **${r.R}**.\n\nU_A = ${r.R} − ${r.least} = **${r.U}** and U_B = ${r.pairs} − ${r.U} = **${r.other}**. The smaller is ${r.small}; the table's limit is ${r.cut}. ${r.small <= r.cut ? '**Reject H₀**.' : '**Fail to reject H₀**.'} A has the longer delivery in ${show(100 * r.U / r.pairs, 0)}% of the pairs.`
    },
  },

  'stat-bootstrap': {
    title: 'A small bootstrap, by hand',
    intro: 'Make one resample yourself, then read an interval off twenty that are already done.',
    make(rng) {
      for (;;) {
        const data = sorted(different(rng, 5, 10, 40)), rolls = Array.from({ length: 5 }, () => int(rng, 1, 5))
        const boot = Array.from({ length: 20 }, () => median(Array.from({ length: 5 }, () => pick(rng, data))))
        const claim = int(rng, 5, 45), { low, high } = cutEnds({ boot })
        if (new Set(rolls).size === 5 || high - low < 4 || Math.min(Math.abs(claim - low), Math.abs(claim - high)) < 1) continue
        return { data, rolls, boot, claim }
      }
    },
    show: d => `Your sample is ${d.data.map((v, i) => `**${v}** (no. ${i + 1})`).join(', ')}. The median is ${median(d.data)}.\n\nYou draw five numbers from 1 to 5, putting each one back: **${list(d.rolls)}**. They say which values go into the resample.\n\nA computer has done twenty more. Their medians, in order: ${list(sorted(d.boot))}.`,
    steps: d => {
      const drawn = d.rolls.map(i => d.data[i - 1]), { low, high } = cutEnds(d), missing = d.data.filter(v => !drawn.includes(v)).length
      return [
        { ask: 'What is the **total** of the five values in your resample?', answer: sum(drawn), tol: 0.001, hint: `Number ${d.rolls[0]} is ${drawn[0]}, number ${d.rolls[1]} is ${drawn[1]}, and so on. A number that comes up twice counts twice.` },
        { ask: 'What is your resample\'s **median**?', answer: median(drawn), tol: 0.001, hint: `In order: ${list(sorted(drawn))}. Take the middle one.` },
        { ask: 'How many of the original five values are **missing** from it?', answer: missing, tol: 0.001, hint: 'Which of the numbers 1 to 5 never came up?' },
        { ask: 'Now a **90% interval** from the twenty medians: 5% of 20 is one value to cut off each end. The **lower** end is:', answer: low, tol: 0.001, hint: 'Drop the first one in the list. The next is the lower end.' },
        { ask: 'The **upper** end is:', answer: high, tol: 0.001, hint: 'Drop the last one in the list.' },
        { ask: `Somebody claims that the true median is ${d.claim}. Does your interval allow it?`, options: ['Yes, it is inside', 'No, it is outside'], correct: d.claim >= low && d.claim <= high ? 0 : 1, hint: `Is ${d.claim} between ${low} and ${high}?` },
      ]
    },
    working: d => {
      const drawn = d.rolls.map(i => d.data[i - 1]), { low, high } = cutEnds(d)
      return `The resample is ${list(drawn)}: total **${sum(drawn)}**, median **${median(drawn)}**.\n\nCut one of the twenty medians off each end: the 90% interval is **${low} to ${high}**. The claim of ${d.claim} is ${d.claim >= low && d.claim <= high ? 'inside it, so these data do not rule it out' : 'outside it, so these data speak against it'}. With only five values and twenty resamples this is rough; the computer does the same with thousands.`
    },
  },
}
