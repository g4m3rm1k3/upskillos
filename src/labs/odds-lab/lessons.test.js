import { describe, expect, it } from 'vitest'
import { card, DECK, dealerOutcomes, handValue, hiLo, oneCardOdds, playHand, standOdds } from './cards.js'
import { judge, readNumber, trapFor } from './answers.js'
import { groupTest, LESSONS, problemWith } from './lessons.js'

// Every answer again, by listing all the outcomes instead of using the formula the lesson teaches.
const faces = [1, 2, 3, 4, 5, 6]
const all = (n, sides) => (n === 0 ? [[]] : all(n - 1, sides).flatMap(r => sides.map(s => [...r, s])))
const share = (list, test) => list.filter(test).length / list.length
const pairs = all(2, faces)
const deals = DECK.flatMap(a => DECK.filter(b => b !== a).map(b => [a, b]))
const average = (list, value) => list.reduce((sum, x) => sum + value(x), 0) / list.length
const sum = ([a, b]) => a + b
// Six-sided dice as 6 faces; the loaded one has three sixes.
const box = n => [[1, 2, 3, 6, 6, 6], ...Array(n - 1).fill(faces)]
const loadedShare = (n, rolls, clue) => {
  const seen = box(n).map(die => all(rolls, die).filter(clue).length)
  return seen[0] / seen.reduce((a, b) => a + b)
}

const SECOND_WAY = {
  'count/sum': ({ s }) => share(pairs, r => sum(r) === s),
  'count/at-least': ({ k }) => share(pairs, r => sum(r) >= k),
  'count/one-shows': ({ k, exact }) => share(pairs, r => { const n = r.filter(x => x === k).length; return exact ? n === 1 : n > 0 }),
  'or-not/not': ({ g }) => share(DECK, c => !groupTest(g)(c)),
  'or-not/or': ({ a, b }) => share(DECK, c => groupTest(a)(c) || groupTest(b)(c)),
  'in-a-row/row': ({ n, w }) => share(all(n, Array.from({ length: w }, (_, i) => i)), r => r.every(x => x === 0)),
  'in-a-row/at-least-once': ({ n }) => share(all(n, faces), r => r.includes(6)),
  'in-a-row/memory': ({ pockets }) => 18 / pockets,
  'seen-cards/next': ({ seen, g }) => share(DECK.filter(c => !seen.includes(c.id)), groupTest(g)),
  'seen-cards/two': ({ g }) => share(deals, d => d.every(groupTest(g))),
  'seen-cards/blackjack': ({ g }) => share(deals, ([a, b]) => (a.rank === 'A' && groupTest(g)(b)) || (b.rank === 'A' && groupTest(g)(a))),
  'value/ev': ({ pays }) => average(pairs, r => (sum(r) === 7 ? pays : -1)),
  'value/fair': ({ s }) => { const p = share(pairs, r => sum(r) === s); return (1 - p) / p },
  'value/edge': ({ pockets, win, pays }) => average(Array.from({ length: pockets }, (_, i) => i), i => (i < win ? pays : -1)),
  'long-run/average': ({ n, bet }) => -n * bet * average(Array.from({ length: 38 }, (_, i) => i), i => (i < 18 ? 1 : -1)),
  'long-run/spread': ({ n }) => Math.sqrt(n),
  'long-run/luck': ({ n }) => (n / 19) / Math.sqrt(n),
  'sixteen/bust': ({ hand, up }) => share(DECK.filter(c => ![...hand, up].includes(c.id)), c => handValue([...hand.map(card), c]).total > 21),
  'sixteen/stand': ({ up, total }) => { const { win, lose } = standOdds(total, up); return win - lose },
  'sixteen/double': ({ total, up }) => { const { win, lose } = oneCardOdds(total, up); return 2 * (win - lose) },
  'counting/running': ({ seen }) => seen.reduce((t, id) => t + hiLo(card(id)), 0),
  'counting/true': ({ r, d }) => r / d,
  'counting/rich': ({ k }) => share(DECK.filter(c => hiLo(c) === 1).slice(k).concat(DECK.filter(c => hiLo(c) !== 1)), groupTest('ten')),
  'loaded/one-six': ({ n }) => loadedShare(n, 1, r => r[0] === 6),
  'loaded/two-sixes': ({ n }) => loadedShare(n, 2, r => r.every(x => x === 6)),
  'loaded/no-six': ({ n }) => loadedShare(n, 1, r => r[0] !== 6),
}
// These two give the learner chances rounded to whole percents, so the exact value is only close.
const ROUNDED = { 'sixteen/stand': 0.011, 'sixteen/double': 0.021 }

const cases = LESSONS.flatMap(l => l.problems.flatMap(p => p.variants.map((v, i) => [`${l.id}/${p.id}`, i, problemWith(p, i), v])))

describe('every problem', () => {
  it.each(cases)('%s, numbers %i: the answer is right', (key, _i, problem, numbers) => {
    expect(Math.abs(problem.answer - SECOND_WAY[key](numbers))).toBeLessThan(ROUNDED[key] ?? 1e-9)
  })
  it.each(cases)('%s, numbers %i: teaches, and no trap is the right answer', (_key, _i, { ask, answer, hints, why, traps }) => {
    for (const text of [ask, why, ...hints, ...traps.map(t => t.says)]) expect(text).not.toMatch(/undefined|NaN|Infinity/)
    expect(hints.length).toBeGreaterThan(1)
    for (const t of traps) expect(Math.abs(t.value - answer), t.says).toBeGreaterThan(1e-6)
    expect(judge(answer.toPrecision(3), answer)).toBe('right')
    expect(trapFor(answer.toPrecision(4), traps)).toBeNull()
  })
  it('has new numbers to try after an answer is shown, with a different question', () => {
    for (const l of LESSONS) for (const p of l.problems) {
      expect(new Set(p.variants.map(v => p.make(v).ask)).size, `${l.id}/${p.id}`).toBe(p.variants.length)
      expect(p.variants.length).toBeGreaterThan(2)
    }
  })
})

describe('blackjack', () => {
  it('gives the dealer the known chances', () => {
    expect(dealerOutcomes('6').bust).toBeCloseTo(0.4232, 3)
    expect(dealerOutcomes('10').bust).toBeCloseTo(0.2121 / (12 / 13), 3)
    expect(Object.values(dealerOutcomes('A')).reduce((a, b) => a + b)).toBeCloseTo(1, 9)
  })
  it('plays hands that agree with the exact value', () => {
    let seed = 7
    const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647 }
    let total = 0
    for (let i = 0; i < 40000; i++) total += playHand([card('10S'), card('6D')], card('10H'), 'stand', random)
    const { win, lose } = standOdds(16, '10')
    expect(Math.abs(total / 40000 - (win - lose))).toBeLessThan(0.02)
  })
})

describe('reading an answer', () => {
  it('takes fractions, percents, decimals and money', () => {
    for (const text of ['1/6', '6/36', '16.7%', '17%', '0.167', '.1667', ' 16.67 % ']) expect(judge(text, 1 / 6), text).toBe('right')
    expect(judge('−$0.17', -1 / 6)).toBe('right')
    expect(judge('+2', 2)).toBe('right')
  })
  it('refuses a wrong rounding, asks for more digits, and says when it can’t read', () => {
    expect(judge('0.16', 1 / 6)).toBe('wrong')
    expect(judge('0.2', 1 / 6)).toBe('rough')
    expect(judge('16.7', 1 / 6)).toBe('wrong')
    for (const text of ['', 'six', '1/0', '%', '-', '1/2/3']) expect(readNumber(text), text).toBeNull()
  })
})
