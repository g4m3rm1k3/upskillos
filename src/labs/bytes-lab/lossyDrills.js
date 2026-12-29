// Practice for the part on leaving things out. See drills.js for what make() returns.
const minus = n => String(n).replace('-', '−')
export const LOSSY_DRILLS = {
  rowtimes: {
    title: 'One row of the machine',
    make(pick) {
      const n = pick(2, 3), row = Array.from({ length: n }, () => pick(-3, 5)), v = Array.from({ length: n }, () => pick(0, 9)), all = row.map((r, i) => r * v[i]), sum = all.reduce((a, b) => a + b, 0)
      return { q: `One row of a grid is \`[${row.map(minus).join(', ')}]\`, and the list that goes in is \`[${v.join(', ')}]\`. Which number comes out for this row?`, answer: sum, hint: 'Multiply the first by the first, the second by the second, and so on. Then add.', why: `${row.map((r, i) => `${minus(r)} × ${v[i]}`).join(' + ')} = ${minus(sum)}.` }
    },
  },
  missing: {
    title: 'Fill in the layer',
    make(pick) {
      const a = pick(1, 5), k = pick(2, 6), b = pick(2, 9), h = pick(5, 40), w = pick(5, 40), l = pick(1, 6)
      return [
        { q: `A table is a single layer, so every row is the same row, only stronger. The first row is **${a}, ${b}**. The second row begins with **${a * k}**. What comes next in the second row?`, answer: b * k, hint: `How many times stronger is the second row? Compare ${a} and ${a * k}.`, why: `${a * k} is ${k} times ${a}. So the other number is ${k} times ${b}: ${b * k}.` },
        { q: `A picture of **${h} rows** and **${w} columns** is made of **${l}** ${l === 1 ? 'layer' : 'layers'}. Each layer is one column and one row of numbers. How many numbers are that?`, answer: l * (h + w), hint: `One layer needs a column of ${h} and a row of ${w}.`, why: `${l} × (${h} + ${w}) = ${l * (h + w)}. The picture has ${h * w} dots.` },
      ][pick(0, 1)]
    },
  },
  svdsize: {
    title: 'How many numbers?',
    make(pick) {
      const size = [64, 100, 128, 256, 500][pick(0, 4)], k = pick(1, 30)
      return { q: `A picture of **${size} × ${size}** dots is kept in **${k}** ${k === 1 ? 'layer' : 'layers'}. Each needs a column, a row, and its strength. How many numbers are stored?`, answer: k * (2 * size + 1), hint: `One layer: ${size} + ${size} + 1.`, why: `${k} × ${2 * size + 1} = ${(k * (2 * size + 1)).toLocaleString('en')}. The picture has ${(size * size).toLocaleString('en')} dots.` }
    },
  },
  howmuchwave: {
    title: 'How much of this pattern is in there?',
    make(pick) {
      const patterns = [[1, 1, 1, 1], [1, 1, -1, -1], [1, -1, -1, 1], [1, -1, 1, -1]], amounts = [pick(10, 30), pick(-6, 6), pick(-4, 4), pick(-3, 3)]
      const row = [0, 1, 2, 3].map(i => patterns.reduce((s, p, k) => s + p[i] * amounts[k], 0)), k = pick(0, 3), sign = v => v > 0 ? '+1' : '−1'
      return { q: `Four dots are **${row.map(minus).join(', ')}**. How much of the pattern \`${patterns[k].map(sign).join(' ')}\` is in them?`, answer: amounts[k], hint: 'Multiply each dot by the number below it in the pattern, add the four, and divide by 4.', why: `${row.map((v, i) => `${i ? (patterns[k][i] > 0 ? '+ ' : '− ') : patterns[k][i] > 0 ? '' : '−'}${minus(v)}`).join(' ')} = ${minus(amounts[k] * 4)}, and divided by 4 that is ${minus(amounts[k])}.` }
    },
  },
  steps: {
    title: 'Store it in steps',
    make(pick) {
      const step = pick(3, 20), n = pick(-6, 9), off = pick(-Math.floor((step - 1) / 2), Math.floor((step - 1) / 2)), a = n * step + off
      return [
        { q: `An amount is **${minus(a)}**, and it is stored in steps of **${step}**. Which whole number is stored?`, answer: n, hint: `${minus(a)} ÷ ${step}, rounded to the nearest whole number.`, why: `${minus(a)} ÷ ${step} = ${minus(+(a / step).toFixed(2))}, and the nearest whole number is ${minus(n)}.` },
        { q: `The number **${minus(n)}** is stored, and the steps are **${step}**. Which amount does the reader get?`, answer: n * step, hint: 'Times the step.', why: `${minus(n)} × ${step} = ${minus(n * step)}. It could have been anything up to ${step / 2} above or below.` },
      ][pick(0, 1)]
    },
  },
  shadow: {
    title: 'In the shadow?',
    make(pick) {
      const loud = pick(5, 40) * 100, up = pick(0, 1) === 1
      return { q: `With the rule of this lesson, a loud tone at **${loud.toLocaleString('en')}** hides much quieter tones up to a fifth of ${loud.toLocaleString('en')} away. What is the **${up ? 'highest' : 'lowest'}** frequency it can hide?`, answer: loud + (up ? 1 : -1) * loud / 5, hint: `A fifth of ${loud.toLocaleString('en')} is ${(loud / 5).toLocaleString('en')}.`, why: `${loud.toLocaleString('en')} ${up ? '+' : '−'} ${(loud / 5).toLocaleString('en')} = ${(loud + (up ? 1 : -1) * loud / 5).toLocaleString('en')}.` }
    },
  },
}
