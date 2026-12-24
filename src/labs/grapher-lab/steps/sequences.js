// Sequences and series, in a new file series.js. Lists of numbers, their limits, adding infinitely many
// of them, and the tests that decide whether such a sum has a value (each with a case where it can't decide).
// Each step adds 3–15 lines. Checks pass on the reference after the step and fail before it.
const t = String.raw
const M = 'Sequences and series'

const SEQ_VIEW = `const v = { xmin: -1, xmax: 25, ymin: -0.4, ymax: 2.4, width: view.width, height: view.height }
drawGraph(ctx, v, [])`

export const sequences = [
  {
    id: 'gr-sequence', module: M, title: 'A sequence is a function of n', minutes: 10,
    objective: 'List the terms of a sequence and look at where they are heading.',
    why: { title: 'Infinitely many numbers in a row', story: 'Zeno\'s runner covers half the track, then half of what is left, then half again: 1/2, 3/4, 7/8, … Is there a last step? The 17th century answered with the idea of a limit of a sequence. Calculus 2 builds on it: Taylor polynomials, Fourier series and numerical methods are all sequences closing in on an answer.' },
    math: [
      'A **sequence** is a list a₁, a₂, a₃, …: a function of the whole number n. In code, a function a(k).',
      'It **converges** to L if its terms get and stay as close to L as we like: $\\lim_{n\\to\\infty} a_n = L$. This is a limit at infinity, restricted to whole numbers.',
      'Examples: 1/n → 0; (1 + 1/n)ⁿ → e ≈ 2.71828 (Jacob Bernoulli, compound interest); (−1)ⁿ never settles; n² grows without bound.',
    ],
    notation: [{ tex: t`a_n = \left(1 + \frac{1}{n}\right)^n \to e`, say: 'a n equals one plus one over n, to the n, which tends to e.' }],
    predict: { question: 'What are the first four terms of aₙ = n/(n + 1)? Its limit?', answer: '1/2, 2/3, 3/4, 4/5, heading for 1.' },
    code: [{ append: `function sequence(a, n) {
  const terms = []
  for (let k = 1; k <= n; k = k + 1) terms.push(a(k))
  return terms
}` }],
    explain: [
      { code: 'function sequence(a, n) {', meaning: 'The first n terms of the sequence a, as a list. This is the first function in the new file series.js.' },
      { code: '  const terms = []', meaning: 'An empty list to fill.' },
      { code: '  for (let k = 1; k <= n; k = k + 1) terms.push(a(k))', meaning: 'Terms are numbered from 1: a(1), a(2), …, a(n).' },
      { code: '  return terms', meaning: 'The list.' },
    ],
    tryIt: ['sequence(k => k / (k + 1), 5)', 'sequence(k => (-1) ** k, 6)', 'sequence(k => (1 + 1 / k) ** k, 1000)[999]', 'Math.E', 'sequence(k => Math.sin(k) / k, 5)'],
    checks: [
      { call: 'sequence(k => k * k, 4).join(",")', expect: '1,4,9,16', message: 'The first four squares, starting at k = 1.' },
      { call: 'sequence(k => (1 + 1 / k) ** k, 1000)[999]', expect: (1 + 1 / 1000) ** 1000, tolerance: 1e-12, message: 'The 1000th term of (1 + 1/n)ⁿ is about 2.7169, closing in on e.' },
    ],
    quiz: [
      { q: 'Does aₙ = (−1)ⁿ converge?', options: ['No: it jumps between −1 and 1 forever', 'Yes, to 0', 'Yes, to 1', 'Yes, to −1'], answer: 0, why: 'It never stays close to a single value.' },
      { q: 'Does sin(n)/n converge?', options: ['Yes, to 0: the top stays between −1 and 1 while the bottom grows', 'No, sin oscillates', 'Yes, to 1', 'We can\'t know'], answer: 0, why: 'Squeezed between −1/n and 1/n.' },
    ],
    recall: [
      { q: 'What does limitAtInfinity(f) do?', a: 'It evaluates f at ever larger x and reports the value they settle on.' },
      { q: 'What does toInfinity(f, a) return when an integral does not settle?', a: 'Infinity: the midpoint sums kept changing when refined, meaning diverges or too slow to tell.' },
      { q: 'What is the p-test for ∫₁^∞ x^(−p)?', a: 'It converges exactly when p > 1, to 1/(p − 1).' },
      { q: 'What does dot(ctx, px, py, color) draw?', a: 'A small filled circle at the pixel position (px, py).' },
    ],
  },
  {
    id: 'gr-draw-sequence', module: M, title: 'Seeing a sequence', minutes: 10,
    objective: 'Plot a sequence as dots at whole numbers and watch it approach its limit.',
    why: { title: 'Dots, not a curve', story: 'A sequence lives only at whole numbers, so its graph is a row of dots, not a curve. The picture makes convergence obvious: the dots crowd into a thinner and thinner band around the limit, which is exactly the ε-definition you met with limits.' },
    math: [
      'aₙ → L means: for every band L ± ε there is an N after which every dot stays inside the band.',
      'The picture below shows aₙ = 1 + (−1)ⁿ/n: it jumps above and below 1, but by less each time, so it converges to 1. And bₙ = n/(n + 1), creeping up to 1 from below.',
    ],
    predict: { question: 'For aₙ = 1 + (−1)ⁿ/n, after which N do all dots stay within 0.1 of 1?', answer: '|(−1)ⁿ/n| < 0.1 when n > 10: N = 10.' },
    code: [{ append: `function drawSequence(ctx, view, a, n, color) {
  for (let k = 1; k <= n; k = k + 1) {
    dot(ctx, toScreenX(k, view), toScreenY(a(k), view), color)
  }
}` }],
    explain: [
      { code: 'function drawSequence(ctx, view, a, n, color) {', meaning: 'Draw the first n terms of a sequence as dots.' },
      { code: '  for (let k = 1; k <= n; k = k + 1) {', meaning: 'For each whole number k from 1 to n…' },
      { code: '    dot(ctx, toScreenX(k, view), toScreenY(a(k), view), color)', meaning: '…a dot at (k, a(k)), placed with the screen functions from Module 4.' },
    ],
    picture: `${SEQ_VIEW}
drawSequence(ctx, v, k => 1 + (-1) ** k / k, 24, colors.curves[0])
drawSequence(ctx, v, k => k / (k + 1), 24, colors.curves[1])`,
    tryIt: ['sequence(k => 1 + (-1) ** k / k, 12)', 'typeof drawSequence'],
    checks: [
      { call: 'typeof drawSequence', expect: 'function', message: 'Define drawSequence.' },
    ],
    quiz: [
      { q: 'Why does the picture use a different view from the standard one?', options: ['Sequences start at n = 1 and run to the right; a view from −1 to 25 shows 24 terms', 'Dots need a bigger screen', 'drawGraph requires it', 'No reason'], answer: 0, why: 'Any view object works with drawGraph and the screen functions.' },
      { q: 'Can a convergent sequence have terms on both sides of its limit?', options: ['Yes, like 1 + (−1)ⁿ/n', 'No, it must approach from one side', 'Only finitely many', 'Only if the limit is 0'], answer: 0, why: 'Only the distance to the limit has to shrink.' },
    ],
  },
  {
    id: 'gr-partial-sums', module: M, title: 'Adding forever: partial sums', minutes: 12,
    objective: 'Turn a sequence of terms into its sequence of running totals, and see which settle.',
    why: { title: 'Zeno\'s paradox, settled', story: '1/2 + 1/4 + 1/8 + … has infinitely many terms, yet the runner does reach the wall. The resolution: an infinite sum means the limit of the running totals. If they settle, that limit is the sum. Oresme showed around 1350 that 1 + 1/2 + 1/3 + … does NOT settle, although its terms shrink to zero.' },
    math: [
      'A **series** $\\sum_{k=1}^\\infty a_k$ has **partial sums** $S_n = a_1 + \\dots + a_n$. The series **converges** to S when $S_n \\to S$.',
      '∑ 1/2ᵏ: S₁ = 0.5, S₂ = 0.75, S₃ = 0.875, … → 1.',
      'The **harmonic series** ∑ 1/k diverges. Oresme\'s grouping: 1/3 + 1/4 > 1/2, 1/5 + … + 1/8 > 1/2, and so on: infinitely many halves. Its partial sums grow like ln n, slowly but without limit.',
    ],
    notation: [{ tex: t`\sum_{k=1}^{\infty} a_k = \lim_{n\to\infty} S_n, \qquad S_n = \sum_{k=1}^{n} a_k`, say: 'An infinite sum is the limit of its partial sums.' }],
    predict: { question: 'Roughly how big is 1 + 1/2 + … + 1/1000?', answer: 'About ln 1000 + 0.577 ≈ 7.49.' },
    code: [{ append: `function partialSums(a, n) {
  const sums = []
  let total = 0
  for (let k = 1; k <= n; k = k + 1) {
    total = total + a(k)
    sums.push(total)
  }
  return sums
}` }],
    explain: [
      { code: 'function partialSums(a, n) {', meaning: 'The running totals S₁, …, Sₙ of the series with terms a(k).' },
      { code: '  const sums = []', meaning: 'The list of totals.' },
      { code: '  let total = 0', meaning: 'The running total.' },
      { code: '  for (let k = 1; k <= n; k = k + 1) {', meaning: 'Term by term…' },
      { code: '    total = total + a(k)', meaning: '…add the next term…' },
      { code: '    sums.push(total)', meaning: '…and record the total so far.' },
      { code: '  return sums', meaning: 'Sₖ is sums[k − 1].' },
    ],
    picture: `${SEQ_VIEW}
const geometric = partialSums(k => 1 / 2 ** k, 24)
const harmonic = partialSums(k => 1 / k, 24)
drawSequence(ctx, v, k => geometric[k - 1], 24, colors.curves[0])
drawSequence(ctx, v, k => harmonic[k - 1] / 2, 24, colors.curves[1])`,
    tryIt: ['partialSums(k => 1 / 2 ** k, 10)', 'partialSums(k => 1 / k, 1000)[999]', 'Math.log(1000) + 0.5772', 'partialSums(k => 1 / k ** 2, 10000)[9999]', 'Math.PI ** 2 / 6'],
    checks: [
      { call: 'partialSums(k => 1 / 2 ** k, 3).join(",")', expect: '0.5,0.75,0.875', message: '1/2, then 3/4, then 7/8.' },
      { call: 'partialSums(k => 1 / k, 1000)[999]', expect: 7.485470860550345, tolerance: 1e-9, message: 'The 1000th harmonic number is about 7.4855.' },
    ],
    quiz: [
      { q: 'The picture draws the harmonic sums divided by 2. What happens to them?', options: ['They keep climbing slowly, off the top eventually', 'They settle at 1', 'They oscillate', 'They decrease'], answer: 0, why: 'Hₙ ≈ ln n + 0.577, unbounded.' },
      { q: 'Euler found ∑ 1/k² in 1734 (the Basel problem). Its value?', options: ['π²/6 ≈ 1.6449', '2', 'e', 'Infinity'], answer: 0, why: 'Compare partialSums(k => 1 / k ** 2, 10000) with Math.PI ** 2 / 6.' },
    ],
  },
  {
    id: 'gr-geometric', module: M, title: 'Geometric series: the one we can sum exactly', minutes: 12,
    objective: 'Sum a + ar + ar² + … exactly, and know when it converges.',
    why: { title: 'The model for every other series', story: 'Each term is the last one times the same ratio r. It is the one infinite series with a simple closed form, and it is the ruler the comparison and ratio tests measure other series against. Repeating decimals are geometric series: 0.999… = 9/10 + 9/100 + … = 1.' },
    math: [
      '$S_n = a + ar + \\dots + ar^{n-1} = a\\dfrac{1 - r^n}{1 - r}$ for r ≠ 1 (proof below).',
      'If |r| < 1 then rⁿ → 0, and $\\sum_{k=0}^\\infty ar^k = \\dfrac{a}{1-r}$. If |r| ≥ 1 the terms do not shrink and the series has no sum.',
      'Zeno: a = 1/2, r = 1/2: (1/2)/(1 − 1/2) = 1. And 0.999… : a = 0.9, r = 0.1: 0.9/0.9 = 1.',
    ],
    notation: [{ tex: t`\sum_{k=0}^{\infty} a r^k = \frac{a}{1 - r} \quad (|r| < 1)`, say: 'A geometric series sums to its first term over one minus the ratio.' }],
    predict: { question: 'Sum 3 − 1 + 1/3 − 1/9 + …', answer: 'a = 3, r = −1/3: 3/(4/3) = 9/4.' },
    code: [{ append: `function geometricSum(a, r) {
  return Math.abs(r) < 1 ? a / (1 - r) : Infinity
}` }],
    explain: [
      { code: 'function geometricSum(a, r) {', meaning: 'The sum a + ar + ar² + … , forever.' },
      { code: '  return Math.abs(r) < 1 ? a / (1 - r) : Infinity', meaning: 'Converges to a/(1 − r) when |r| < 1. Otherwise we return Infinity to mean "no sum" (for r ≤ −1 the totals swing rather than grow, but there is still no limit).' },
    ],
    tryIt: ['geometricSum(0.5, 0.5)', 'geometricSum(0.9, 0.1)', 'geometricSum(3, -1 / 3)', 'partialSums(k => 3 * (-1 / 3) ** (k - 1), 20)[19]', 'geometricSum(1, 1.1)'],
    checks: [
      { call: 'geometricSum(3, -1 / 3)', expect: 2.25, tolerance: 1e-12, message: '3/(1 + 1/3) = 9/4.' },
      { call: 'geometricSum(1, 2)', expect: Infinity, message: 'Ratio 2: the terms grow, no sum.' },
    ],
    quiz: [
      { q: 'Write 0.272727… as a fraction.', options: ['27/99 = 3/11', '27/100', '27/90', '3/10'], answer: 0, why: 'a = 0.27, r = 0.01: 0.27/0.99.' },
      { q: 'A ball dropped from 1 m bounces to 60% of its height each time. Total distance travelled?', options: ['1 + 2 · 0.6/(1 − 0.6) = 4 m', '2.5 m', 'Infinite', '1.6 m'], answer: 0, why: 'Down 1, then up and down 0.6, 0.36, …: twice a geometric series.' },
    ],
    proof: { title: 'The geometric sum formula', claim: 'For r ≠ 1, a + ar + … + arⁿ⁻¹ = a(1 − rⁿ)/(1 − r).', steps: ['Call the sum S. Multiply by r: rS = ar + ar² + … + arⁿ.', 'Subtract: S − rS = a − arⁿ, because every middle term appears in both and cancels.', 'So S(1 − r) = a(1 − rⁿ), and divide by 1 − r. When |r| < 1, rⁿ → 0 and S → a/(1 − r).'] },
  },
  {
    id: 'gr-term-test', module: M, title: 'The term test, and why it can\'t prove convergence', minutes: 10,
    objective: 'Rule out a series whose terms don\'t shrink to zero, and see why shrinking terms are not enough.',
    why: { title: 'A necessary condition', story: 'If you add infinitely many numbers that stay around 1, the total obviously grows without bound. So a convergent series must have terms shrinking to 0. The trap, as Oresme\'s harmonic series shows, is believing the converse.' },
    math: [
      'If $\\sum a_k$ converges, then $a_k \\to 0$ (proof below). So if aₖ does NOT tend to 0, the series diverges: the **term test**.',
      'If aₖ → 0, the test says nothing. 1/k → 0 and ∑ 1/k diverges; 1/k² → 0 and ∑ 1/k² converges.',
      'Numerically we look far out, at k = 10⁶. If the term there is still bigger than 0.001 in size, we say "diverges". That is a judgement, not a proof: a term like 1000/k would fool it.',
    ],
    predict: { question: 'What does the term test say about ∑ k/(k + 1)? About ∑ 1/√k?', answer: 'k/(k + 1) → 1, not 0: diverges. 1/√k → 0: no decision (it diverges, by the integral test next).' },
    code: [{ append: `function termTest(a) {
  const far = a(1e6)
  return Math.abs(far) > 1e-3 ? 'diverges' : 'no decision'
}` }],
    explain: [
      { code: 'function termTest(a) {', meaning: 'Rule out series whose terms do not shrink to 0.' },
      { code: '  const far = a(1e6)', meaning: 'A term a million places along.' },
      { code: "  return Math.abs(far) > 1e-3 ? 'diverges' : 'no decision'", meaning: 'Still sizeable: the terms are not heading to 0, the series diverges. Small: the test cannot decide.' },
    ],
    tryIt: ['termTest(k => k / (k + 1))', 'termTest(k => 1 / k)', 'termTest(k => 1 / k ** 2)', 'termTest(k => Math.cos(k))'],
    checks: [
      { call: 'termTest(k => k / (k + 1))', expect: 'diverges', message: 'k/(k + 1) → 1: the series diverges.' },
      { call: 'termTest(k => 1 / k)', expect: 'no decision', message: 'The terms of the harmonic series do shrink to 0, so the test is silent.' },
    ],
    quiz: [
      { q: 'aₖ → 0. What can you conclude about ∑ aₖ?', options: ['Nothing yet', 'It converges', 'It diverges', 'Its sum is 0'], answer: 0, why: 'Harmonic (diverges) and 1/k² (converges) both have aₖ → 0.' },
      { q: 'termTest(k => Math.cos(k)) says "diverges" — correct?', options: ['Yes: cos k does not approach 0', 'No, it converges', 'No decision is right', 'It is undefined'], answer: 0, why: 'cos k keeps returning near ±1.' },
    ],
    proof: { title: 'Convergent series have terms tending to 0', claim: 'If Sₙ → S, then aₙ → 0.', steps: ['Each term is the difference of two partial sums: aₙ = Sₙ − Sₙ₋₁.', 'Both Sₙ and Sₙ₋₁ tend to the same S.', 'So aₙ → S − S = 0.'] },
  },
  {
    id: 'gr-integral-test', module: M, title: 'The integral test: series and areas', minutes: 12,
    objective: 'Decide convergence of ∑ f(k) by comparing it with ∫ f, and meet the p-series.',
    why: { title: 'Rectangles under and over a curve', story: 'Draw rectangles of width 1 and height f(k) against the curve y = f(x). For a positive decreasing f, they sit just above and just below the area under the curve. So the sum and the integral are finite together or infinite together. This is how we know ∑ 1/k² converges without knowing its value.' },
    math: [
      'If f is positive and decreasing for x ≥ N, then $\\sum_{k=N}^\\infty f(k)$ and $\\int_N^\\infty f(x)\\,dx$ both converge or both diverge.',
      'The **p-series** $\\sum 1/k^p$ converges exactly when p > 1, like ∫ x^(−p).',
      'Numerically we reuse toInfinity. A finite answer means converges. Infinity means "diverges, or converges too slowly to tell": for p = 1.1 the machine gives up, and the p-test gives the right answer.',
    ],
    notation: [{ tex: t`\int_{N}^{\infty} f(x)\,dx \le \sum_{k=N}^{\infty} f(k) \le f(N) + \int_{N}^{\infty} f(x)\,dx`, say: 'The sum is squeezed between the integral and the integral plus the first term.' }],
    predict: { question: 'Converge or diverge: ∑ 1/k³, ∑ 1/√k, ∑ 1/(k ln k) for k ≥ 2?', answer: 'Converges (p = 3); diverges (p = 1/2); diverges: ∫ 1/(x ln x) = ln(ln x), which grows without bound, very slowly.' },
    code: [{ append: `function integralTest(f, start) {
  const area = toInfinity(f, start)
  if (area !== Infinity) return 'converges'
  return 'diverges, or too slow to tell'
}` }],
    explain: [
      { code: 'function integralTest(f, start) {', meaning: 'Decide ∑ f(k) from k = start by the integral of f. f must be positive and decreasing.' },
      { code: '  const area = toInfinity(f, start)', meaning: 'The improper integral from the last module.' },
      { code: "  if (area !== Infinity) return 'converges'", meaning: 'A finite area: the series converges too.' },
      { code: "  return 'diverges, or too slow to tell'", meaning: 'An honest answer when the area did not settle.' },
    ],
    tryIt: ['integralTest(x => 1 / x ** 2, 1)', 'integralTest(x => 1 / x, 1)', 'integralTest(x => 1 / x ** 1.1, 1)', 'integralTest(x => Math.exp(-x), 1)', 'toInfinity(x => 1 / x ** 2, 1)'],
    checks: [
      { call: 'integralTest(x => 1 / x ** 2, 1)', expect: 'converges', message: '∫₁^∞ x⁻² = 1 is finite, so ∑ 1/k² converges.' },
      { call: 'integralTest(x => 1 / x, 1)', expect: 'diverges, or too slow to tell', message: 'The harmonic integral does not settle.' },
    ],
    quiz: [
      { q: 'integralTest says "diverges, or too slow to tell" for p = 1.1. What is the truth?', options: ['∑ 1/k^1.1 converges (p > 1), very slowly', 'It diverges', 'It is exactly 10', 'Undecidable'], answer: 0, why: 'Its tail after n terms is about 10/n^0.1: still 4 after a million terms.' },
      { q: 'Why must f be decreasing for the test?', options: ['So the rectangles stay above (or below) the curve on each interval', 'So the integral exists', 'So the sum is positive', 'It needn\'t be'], answer: 0, why: 'A wiggly f could have tiny values at the integers and a large area, or the reverse.' },
    ],
  },
  {
    id: 'gr-ratio-test', module: M, title: 'The ratio test: compare with a geometric series', minutes: 14,
    objective: 'Decide convergence from the limit of |aₖ₊₁/aₖ|, for series with factorials and powers.',
    why: { title: 'Eventually geometric', story: 'If each term is about L times the last one, the series behaves like a geometric series with ratio L: it converges if L < 1 and diverges if L > 1. D\'Alembert published this test in 1768. It is the test for power series, which come next. When L = 1 it can\'t decide, and every p-series lands exactly there.' },
    math: [
      '$L = \\lim_{k\\to\\infty} \\left|\\dfrac{a_{k+1}}{a_k}\\right|$. L < 1: converges. L > 1: diverges. L = 1: no decision.',
      'For 2ᵏ/k!: the ratio is 2/(k + 1) → 0, so it converges (its sum is e² − 1). Factorials beat powers.',
      'For 1/k²: the ratio is k²/(k + 1)² → 1: no decision.',
      'Numerically, the ratio at k behaves like L + c/k. Measuring it at 50 and 100 and taking 2·r(100) − r(50) cancels the c/k part (Richardson\'s trick). Within 0.01 of 1 we call it "no decision".',
    ],
    notation: [{ tex: t`L = \lim_{k\to\infty}\left|\frac{a_{k+1}}{a_k}\right|`, say: 'L is the limit of the size of each term over the one before.' }],
    predict: { question: 'Ratio test for ∑ k/3ᵏ and ∑ k!/10ᵏ?', answer: 'Ratio (k + 1)/(3k) → 1/3: converges. Ratio (k + 1)/10 → ∞: diverges.' },
    code: [{ append: `function factorial(n) {
  let product = 1
  for (let k = 2; k <= n; k = k + 1) product = product * k
  return product
}

function ratioTest(a) {
  const ratio = k => Math.abs(a(k + 1) / a(k))
  const L = 2 * ratio(100) - ratio(50)
  if (Math.abs(L - 1) < 0.01) return 'no decision'
  return L < 1 ? 'converges' : 'diverges'
}` }],
    explain: [
      { code: 'function factorial(n) {', meaning: 'n! = 1 · 2 · 3 · … · n. Needed for the series ahead.' },
      { code: '  let product = 1', meaning: '0! and 1! are both 1.' },
      { code: '  for (let k = 2; k <= n; k = k + 1) product = product * k', meaning: 'Multiply in 2, 3, …, n. Beyond 170! JavaScript numbers overflow to Infinity.' },
      { code: '  return product', meaning: 'The product.' },
      { code: 'function ratioTest(a) {', meaning: 'Decide ∑ a(k) from the ratio of neighbouring terms.' },
      { code: '  const ratio = k => Math.abs(a(k + 1) / a(k))', meaning: 'The size of term k + 1 over term k.' },
      { code: '  const L = 2 * ratio(100) - ratio(50)', meaning: 'Estimate the limit: ratios approach L like L + c/k, and this combination cancels the c/k error.' },
      { code: "  if (Math.abs(L - 1) < 0.01) return 'no decision'", meaning: 'Too close to 1 to call: the test is silent (exactly at 1 it is silent in theory too).' },
      { code: "  return L < 1 ? 'converges' : 'diverges'", meaning: 'Below 1: like a convergent geometric series. Above: like a divergent one.' },
    ],
    tryIt: ['ratioTest(k => 2 ** k / factorial(k))', 'ratioTest(k => k / 3 ** k)', 'ratioTest(k => 1 / k ** 2)', 'ratioTest(k => factorial(k) / 10 ** k)', 'partialSums(k => 2 ** k / factorial(k), 30)[29]', 'Math.E ** 2 - 1'],
    checks: [
      { call: 'ratioTest(k => 2 ** k / factorial(k))', expect: 'converges', message: 'Ratio 2/(k + 1) → 0.' },
      { call: 'ratioTest(k => 1 / k ** 2)', expect: 'no decision', message: 'Ratio → 1: the test cannot decide.' },
      { call: 'ratioTest(k => 1.5 ** k / k)', expect: 'diverges', message: 'Ratio → 1.5.' },
      { call: 'factorial(5)', expect: 120, message: '5! = 120.' },
    ],
    quiz: [
      { q: 'Why does the ratio test always fail on p-series?', options: ['(k/(k + 1))ᵖ → 1 for every p', 'p-series diverge', 'They have no ratio', 'It doesn\'t'], answer: 0, why: 'Polynomial-size terms change too slowly; use the integral test.' },
      { q: 'What is ratioTest(k => factorial(k) / 10 ** k)?', options: ['"diverges": factorials eventually beat any power', '"converges"', '"no decision"', 'NaN'], answer: 0, why: 'Ratio (k + 1)/10 → ∞.' },
    ],
  },
  {
    id: 'gr-alternating', module: M, title: 'Alternating series and their error', minutes: 12,
    objective: 'Sum an alternating series and bound the error by the first term left out.',
    why: { title: 'Signs that take turns', story: 'The harmonic series diverges, yet 1 − 1/2 + 1/3 − 1/4 + … converges, to ln 2. With alternating signs each step overshoots and undershoots, by less each time. Leibniz proved it, and gave a bonus: the error after stopping is smaller than the next term. Leibniz\'s own series 1 − 1/3 + 1/5 − … = π/4 is famous for being correct and hopelessly slow.' },
    math: [
      '**Alternating series test**: if bₖ decreases to 0, then $\\sum (-1)^{k+1} b_k$ converges.',
      '**Error bound**: $|S - S_n| \\le b_{n+1}$. The partial sums jump back and forth across S, each jump smaller, so S lies between any two neighbours.',
      'A series is **absolutely convergent** if ∑ |aₖ| converges, and **conditionally convergent** if only the signed sum does, like the alternating harmonic series. Riemann showed a conditionally convergent series can be rearranged to sum to any number at all.',
    ],
    notation: [{ tex: t`1 - \tfrac12 + \tfrac13 - \tfrac14 + \cdots = \ln 2, \qquad |S - S_n| \le b_{n+1}`, say: 'The alternating harmonic series sums to ln 2; the error is at most the first term left out.' }],
    predict: { question: 'How many terms of 1 − 1/3 + 1/5 − … are needed to get π/4 to within 0.001?', answer: 'bₙ₊₁ = 1/(2n + 1) < 0.001 needs n ≥ 500.' },
    code: [{ append: `function alternatingSum(b, n) {
  let total = 0
  for (let k = 1; k <= n; k = k + 1) total = total + (-1) ** (k + 1) * b(k)
  return { sum: total, error: Math.abs(b(n + 1)) }
}` }],
    explain: [
      { code: 'function alternatingSum(b, n) {', meaning: 'Sum b(1) − b(2) + b(3) − … for n terms, and report how far off that can be.' },
      { code: '  let total = 0', meaning: 'The running total.' },
      { code: '  for (let k = 1; k <= n; k = k + 1) total = total + (-1) ** (k + 1) * b(k)', meaning: '(−1)^(k+1) is +1 for odd k and −1 for even k: the signs take turns.' },
      { code: '  return { sum: total, error: Math.abs(b(n + 1)) }', meaning: 'The partial sum, and Leibniz\'s bound: the true sum is within the first left-out term.' },
    ],
    tryIt: ['alternatingSum(k => 1 / k, 1000)', 'Math.log(2)', 'alternatingSum(k => 1 / (2 * k - 1), 500).sum * 4', 'Math.PI', 'alternatingSum(k => 1 / factorial(k - 1), 15).sum', '1 / Math.E'],
    checks: [
      { call: 'Math.abs(alternatingSum(k => 1 / k, 1000).sum - Math.log(2)) <= alternatingSum(k => 1 / k, 1000).error', expect: true, message: 'The true sum ln 2 must lie within the error bound.' },
      { call: 'alternatingSum(k => 1 / k, 1000).error', expect: 1 / 1001, tolerance: 1e-15, message: 'The bound is the first term left out: 1/1001.' },
    ],
    quiz: [
      { q: 'Does ∑ (−1)ᵏ⁺¹/√k converge? Absolutely?', options: ['Converges, but only conditionally: ∑ 1/√k diverges', 'Absolutely', 'Diverges', 'Only for even k'], answer: 0, why: '1/√k decreases to 0, so the alternating test applies; p = 1/2 fails absolutely.' },
      { q: 'Why does 1 − 1/1! + 1/2! − 1/3! + … get close to 1/e so quickly?', options: ['The left-out term 1/n! shrinks extremely fast', 'Luck', 'It is geometric', 'It doesn\'t'], answer: 0, why: '15 terms leave an error below 1/15! ≈ 8 · 10⁻¹³. It is eˣ at x = −1, the subject of the next module.' },
    ],
    explainBack: { prompt: 'Explain, with the lab\'s functions, how you would decide whether ∑ 1/k², ∑ 1/k, ∑ 2ᵏ/k! and ∑ (−1)ᵏ⁺¹/k converge, and which test fails to decide which.', model: 'An infinite series means the limit of its partial sums (partialSums). The term test (termTest) looks far out: if terms don\'t shrink to 0 the series diverges, but all four have terms tending to 0, so it says "no decision" for each. The integral test compares ∑ f(k) with ∫ f using toInfinity: ∫ x⁻² is finite, so ∑ 1/k² converges; ∫ 1/x does not settle, so the harmonic series diverges (p-series converge exactly for p > 1). The ratio test compares with a geometric series: for 2ᵏ/k! the ratio 2/(k + 1) → 0 < 1, so it converges (to e² − 1); for 1/k² and 1/k the ratio tends to 1 and it can\'t decide. The alternating series 1 − 1/2 + 1/3 − … converges by Leibniz\'s test because 1/k decreases to 0, to ln 2, and alternatingSum reports an error at most the first term left out. It converges only conditionally, since ∑ 1/k diverges.' },
  },
]
