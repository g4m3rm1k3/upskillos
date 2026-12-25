// Module 43: discrete probability. Probability by listing equally likely outcomes (allChoices from
// Module 42), distributions of a random variable, expectation and variance, conditional
// probability and Bayes' theorem, the binomial distribution with nCr, the birthday problem, and
// Monte Carlo estimates from the seeded noise of Module 22, checked against the exact answers.
// New file: probability.js.
const t = String.raw
const M = 'Discrete probability'

const BARS = (code, label) => `${code}
const top = Math.max(...dist.map(d => d[1]))
const w = (view.width - 80) / dist.length
ctx.fillStyle = colors.bg
ctx.fillRect(0, 0, view.width, view.height)
ctx.strokeStyle = colors.axis
ctx.beginPath(); ctx.moveTo(40, 350); ctx.lineTo(view.width - 20, 350); ctx.stroke()
ctx.font = '13px sans-serif'
ctx.textAlign = 'center'
dist.forEach(([x, p], i) => {
  const h = 300 * p / top
  ctx.fillStyle = colors.curves[0]
  ctx.fillRect(48 + i * w, 350 - h, w - 8, h)
  ctx.fillStyle = colors.text
  ctx.fillText(String(x), 48 + i * w + (w - 8) / 2, 368)
  ctx.fillText(p.toFixed(3), 48 + i * w + (w - 8) / 2, 344 - h)
})
ctx.textAlign = 'left'
ctx.font = '15px sans-serif'
ctx.fillText(${JSON.stringify(label)}, 48, 30)`

const DICE = BARS(`const dice = allChoices([[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6]])
const dist = distribution(dice, ([a, b]) => a + b)`, 'The sum of two dice: 36 equally likely outcomes')
const BINOMIAL = BARS('const dist = binomialDist(12, 0.3)', 'Successes in 12 tries with p = 0.3: binomialDist(12, 0.3)')

export const probability = [
  {
    id: 'gr-pr-chance', module: M, title: 'Probability by counting', minutes: 12,
    objective: 'Find a probability by listing equally likely outcomes and counting the ones in the event.',
    why: { title: 'Games of chance', story: 'Probability began with gamblers asking Pascal and Fermat how to split stakes fairly. When every outcome is equally likely, a probability is just counting: favourable outcomes over all outcomes. List the 36 ways two dice can land, and the chance of a 7 is the fraction of them that add to 7.' },
    recall: [
      { q: 'How many outcomes has a throw of two dice?', a: '6·6 = 36, by the product rule.' },
      { q: 'What does allChoices([[1, 2], [1, 2]]) give?', a: '[[1, 1], [1, 2], [2, 1], [2, 2]].' },
      { q: 'How many 5-card hands are there?', a: 'C(52, 5) = 2 598 960.' },
    ],
    math: [
      'A **sample space** S lists every outcome; an **event** E is a subset of it. If all outcomes are equally likely, P(E) = |E| / |S|.',
      'P(not E) = 1 − P(E). P(E or F) = P(E) + P(F) − P(E and F): inclusion–exclusion again.',
      'Ordered pairs matter: (1, 2) and (2, 1) are different outcomes, which is why 7 (six ways) is the most likely sum.',
    ],
    notation: [{ tex: t`P(E) = \frac{|E|}{|S|}`, say: 'Favourable outcomes over all outcomes.' }],
    predict: { question: 'What is the chance that two dice add to 7? To 12?', answer: '6/36 = 1/6, and 1/36.' },
    project: { title: 'probability.js: chance', text: 'Probability, distributions and simulation go in **probability.js**.' },
    code: [{ append: `function chance(outcomes, event) { return outcomes.filter(event).length / outcomes.length }` }],
    explain: [
      { code: 'function chance(outcomes, event) { return outcomes.filter(event).length / outcomes.length }', meaning: 'The fraction of equally likely outcomes for which the event is true.' },
    ],
    tryIt: ['chance(allChoices([[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6]]), ([a, b]) => a + b === 7)', 'chance(allChoices([[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6]]), ([a, b]) => a === b)', 'chance(allChoices([["H", "T"], ["H", "T"], ["H", "T"]]), c => c.includes("H"))'],
    checks: [
      { call: 'chance(allChoices([[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6]]), ([a, b]) => a + b === 7)', expect: 1 / 6, message: 'Six of the 36 outcomes add to 7.' },
      { call: 'chance(allChoices([["H", "T"], ["H", "T"], ["H", "T"]]), c => c.includes("H"))', expect: 7 / 8, message: 'At least one head in three tosses: everything except TTT.' },
    ],
    quiz: [
      { q: 'Two coins: P(one head and one tail)?', options: ['1/2', '1/3', '1/4', '2/3'], answer: 0, why: 'HT and TH: 2 of 4.' },
      { q: 'P(no six in four rolls of a die)?', options: ['(5/6)⁴ ≈ 0.482', '4/6', '1/6⁴', '2/3'], answer: 0, why: '5⁴ of the 6⁴ outcomes.' },
    ],
  },
  {
    id: 'gr-pr-dist', module: M, title: 'Random variables and their distribution', minutes: 14,
    objective: 'Turn a list of outcomes into the distribution of a number computed from each one.',
    why: { title: 'From outcomes to numbers', story: 'Often we care about a number from the outcome, such as the sum of the dice, not the outcome itself. That number is a random variable. Its distribution lists each value it can take with its probability, and a bar chart shows the shape: for two dice, a tent peaking at 7.' },
    math: [
      'A **random variable** X gives a number for each outcome. Its **distribution** pairs each value x with P(X = x).',
      'The probabilities add to 1, because every outcome gives exactly one value.',
    ],
    picture: DICE,
    predict: { question: 'Which sums of two dice are equally likely as 4?', answer: '10: both have 3 ways (1+3, 2+2, 3+1 and 4+6, 5+5, 6+4).' },
    code: [{ append: `function distribution(outcomes, X) {
  const counts = new Map()
  for (const o of outcomes) counts.set(X(o), (counts.get(X(o)) || 0) + 1)
  return [...counts].sort((a, b) => a[0] - b[0]).map(([x, c]) => [x, c / outcomes.length])
}` }],
    explain: [
      { code: 'function distribution(outcomes, X) {', meaning: 'Each value of X with its probability, smallest value first.' },
      { code: '  const counts = new Map()', meaning: 'How many outcomes give each value.' },
      { code: '  for (const o of outcomes) counts.set(X(o), (counts.get(X(o)) || 0) + 1)', meaning: 'Tally each outcome under its value (0 for a value not seen before).' },
      { code: '  return [...counts].sort((a, b) => a[0] - b[0]).map(([x, c]) => [x, c / outcomes.length])', meaning: 'As [value, probability] pairs, in order of value.' },
    ],
    tryIt: ['distribution(allChoices([[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6]]), ([a, b]) => a + b)', 'distribution(allChoices([["H", "T"], ["H", "T"], ["H", "T"]]), c => c.filter(x => x === "H").length)'],
    checks: [
      { call: 'distribution(allChoices([["H", "T"], ["H", "T"], ["H", "T"]]), c => c.filter(x => x === "H").length)', expect: [[0, 1 / 8], [1, 3 / 8], [2, 3 / 8], [3, 1 / 8]], message: 'Heads in three tosses: 1, 3, 3, 1 out of 8, a row of Pascal\'s triangle.' },
      { call: 'distribution(allChoices([[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6]]), ([a, b]) => a + b).map(d => Math.round(d[1] * 36))', expect: [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1], message: 'The tent shape of two dice.' },
    ],
    quiz: [
      { q: 'The probabilities in a distribution always add to…', options: ['1', '0', 'the number of values', 'the mean'], answer: 0, why: 'Every outcome is counted exactly once.' },
      { q: 'Heads in 4 tosses: what is P(2 heads)?', options: ['6/16', '1/2', '4/16', '2/4'], answer: 0, why: 'C(4, 2) = 6 of 16.' },
    ],
  },
  {
    id: 'gr-pr-mean', module: M, title: 'Expectation and variance', minutes: 14,
    objective: 'Compute the long-run average of a random variable and how widely it spreads.',
    why: { title: 'The fair price of a bet', story: 'If a game pays the sum of two dice in pounds, what should it cost to play? Over many games the average payout settles at the expectation: each value weighted by its probability. The variance measures how far results typically stray from it, which is the difference between a safe bet and a wild one.' },
    math: [
      'E[X] = Σ x·P(X = x). For one die: (1 + … + 6)/6 = 3.5. For two dice: 7 (expectations add).',
      'Var(X) = E[(X − μ)²] = Σ P(X = x)(x − μ)². The standard deviation σ = √Var. One die: 35/12; two dice: 35/6 (variances of independent variables add).',
    ],
    notation: [{ tex: t`E[X] = \sum_x x\,P(X=x),\quad \operatorname{Var}(X) = \sum_x P(X=x)\,(x-\mu)^2`, say: 'The mean, and the mean squared distance from it.' }],
    predict: { question: 'A bet pays £10 with probability 1/4 and nothing otherwise. What is it worth?', answer: '£2.50.' },
    code: [{ append: `function expectation(dist) { return dist.reduce((s, [x, p]) => s + x * p, 0) }
function variance(dist) {
  const mu = expectation(dist)
  return dist.reduce((s, [x, p]) => s + p * (x - mu) ** 2, 0)
}` }],
    explain: [
      { code: 'function expectation(dist) { return dist.reduce((s, [x, p]) => s + x * p, 0) }', meaning: 'Each value times its probability, added up.' },
      { code: 'function variance(dist) {', meaning: 'The average squared distance from the mean.' },
      { code: '  const mu = expectation(dist)', meaning: 'The mean μ.' },
      { code: '  return dist.reduce((s, [x, p]) => s + p * (x - mu) ** 2, 0)', meaning: 'Each squared distance from μ, weighted by its probability.' },
    ],
    tryIt: ['expectation(distribution([1, 2, 3, 4, 5, 6], x => x))', 'variance(distribution(allChoices([[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6]]), ([a, b]) => a + b))', 'expectation([[10, 0.25], [0, 0.75]])'],
    checks: [
      { call: 'expectation(distribution([1, 2, 3, 4, 5, 6], x => x))', expect: 3.5, message: 'One die averages 3.5, a value it never shows.' },
      { call: '(d => [expectation(d), variance(d)])(distribution(allChoices([[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6]]), ([a, b]) => a + b))', expect: [7, 35 / 6], message: 'Two dice: mean 7, variance 35/6.' },
    ],
    quiz: [
      { q: 'A raffle sells 1000 tickets at £2 for one £500 prize. Expected gain per ticket?', options: ['−£1.50', '£0.50', '−£2', '£0'], answer: 0, why: '500/1000 − 2.' },
      { q: 'Variance can be negative?', options: ['Never: it is an average of squares', 'Yes', 'Only for losses', 'When the mean is negative'], answer: 0, why: 'Squares are never negative.' },
    ],
  },
  {
    id: 'gr-pr-given', module: M, title: 'Conditional probability and independence', minutes: 14,
    objective: 'Find a probability given that something else is known, by shrinking the sample space.',
    why: { title: 'New information changes the odds', story: 'Two dice add to 8. What is the chance they are a double now? Knowing the sum removes most outcomes: only (2, 6), (3, 5), (4, 4), (5, 3), (6, 2) remain, and one of those five is a double. Conditional probability is just counting inside the smaller list.' },
    math: [
      'P(A | B) = P(A and B) / P(B): among the outcomes where B happens, the fraction where A also happens.',
      'A and B are **independent** when P(A | B) = P(A): knowing B tells you nothing about A. Equivalently P(A and B) = P(A)·P(B).',
      'The first die showing 3 is independent of the sum being 7, but not of the sum being 8.',
    ],
    notation: [{ tex: t`P(A\mid B) = \frac{P(A\cap B)}{P(B)}`, say: 'The probability of A given B.' }],
    predict: { question: 'P(double | sum 8)?', answer: '1/5.' },
    code: [{ append: `function given(outcomes, A, B) {
  const inB = outcomes.filter(B)
  return inB.filter(A).length / inB.length
}` }],
    explain: [
      { code: 'function given(outcomes, A, B) {', meaning: 'P(A | B) for equally likely outcomes.' },
      { code: '  const inB = outcomes.filter(B)', meaning: 'Shrink the sample space to the outcomes where B happened.' },
      { code: '  return inB.filter(A).length / inB.length', meaning: 'The fraction of those where A also happens.' },
    ],
    tryIt: ['given(allChoices([[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6]]), ([a, b]) => a === b, ([a, b]) => a + b === 8)', 'given(allChoices([[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6]]), ([a, b]) => a + b === 7, ([a]) => a === 3)'],
    checks: [
      { call: 'given(allChoices([[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6]]), ([a, b]) => a === b, ([a, b]) => a + b === 8)', expect: 1 / 5, message: 'One double among the five ways to make 8.' },
      { call: '(S => [given(S, ([a, b]) => a + b === 7, ([a]) => a === 3), chance(S, ([a, b]) => a + b === 7), given(S, ([a, b]) => a + b === 8, ([a]) => a === 1)])(allChoices([[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6]]))', expect: [1 / 6, 1 / 6, 0], message: 'Sum 7 is independent of the first die; sum 8 is not (a first 1 makes 8 impossible).' },
    ],
    quiz: [
      { q: 'A family has two children, at least one a girl. P(both girls)?', options: ['1/3', '1/2', '1/4', '2/3'], answer: 0, why: 'GG, GB, BG remain: one of three.' },
      { q: 'If A and B are independent with P(A) = 0.3, P(B) = 0.5, then P(A and B) = …', options: ['0.15', '0.8', '0.3', '0.2'], answer: 0, why: 'Multiply.' },
    ],
  },
  {
    id: 'gr-pr-bayes', module: M, title: 'Bayes\' theorem', minutes: 16,
    objective: 'Turn "how likely is a positive test if ill" into "how likely is illness after a positive test".',
    why: { title: 'Why a good test can mislead', story: 'A disease affects 1 in 100 people. A test catches 99% of cases, but also flags 5% of healthy people. You test positive. Most people guess you are 99% likely to be ill. Count 10 000 people: 100 ill, 99 test positive; 9 900 healthy, 495 test positive. Only 99 of 594 positives are ill: about 17%. Bayes\' theorem does that counting in one line.' },
    math: [
      'Bayes: P(ill | +) = P(+ | ill)·P(ill) / P(+), where P(+) = P(+ | ill)P(ill) + P(+ | healthy)P(healthy).',
      'The **prior** P(ill) matters as much as the test. Rare conditions produce mostly false alarms.',
      'Test again: the 17% becomes the new prior, and a second positive raises it to about 80%.',
    ],
    notation: [{ tex: t`P(A\mid B) = \frac{P(B\mid A)\,P(A)}{P(B)}`, say: 'Bayes\' theorem.' }],
    predict: { question: 'Prior 1%, sensitivity 99%, false positives 5%. P(ill | +)?', answer: 'About 0.167.' },
    code: [{ append: `function bayes(prior, sensitivity, falsePositive) {
  const positive = sensitivity * prior + falsePositive * (1 - prior)
  return sensitivity * prior / positive
}` }],
    explain: [
      { code: 'function bayes(prior, sensitivity, falsePositive) {', meaning: 'P(condition | positive test).' },
      { code: '  const positive = sensitivity * prior + falsePositive * (1 - prior)', meaning: 'P(+): true positives from the ill, plus false alarms from the healthy.' },
      { code: '  return sensitivity * prior / positive', meaning: 'The share of positives that are true positives.' },
    ],
    tryIt: ['bayes(0.01, 0.99, 0.05)', 'bayes(bayes(0.01, 0.99, 0.05), 0.99, 0.05)', 'bayes(0.3, 0.99, 0.05)'],
    checks: [
      { call: 'bayes(0.01, 0.99, 0.05)', expect: 99 / 594, message: '99 true positives among 594 positives.' },
      { call: 'bayes(bayes(0.01, 0.99, 0.05), 0.99, 0.05)', expect: 0.7984, tolerance: 1e-3, message: 'A second positive: the first result is the new prior.' },
    ],
    quiz: [
      { q: 'Why is P(ill | +) so much lower than the test\'s 99%?', options: ['The condition is rare, so false alarms outnumber true cases', 'The test is broken', 'Bayes is approximate', 'Because 99% < 100%'], answer: 0, why: '495 false positives against 99 true ones.' },
      { q: 'P(A | B) and P(B | A) are…', options: ['different in general, linked by Bayes', 'always equal', 'always complementary', 'unrelated'], answer: 0, why: 'Confusing them is the "prosecutor\'s fallacy".' },
    ],
  },
  {
    id: 'gr-pr-binomial', module: M, title: 'The binomial distribution', minutes: 14,
    objective: 'Find the probability of k successes in n independent tries, each with probability p.',
    why: { title: 'Repeated tries', story: 'A free-throw shooter scores 30% of the time and takes 12 shots. How many will go in? Each particular pattern of k hits and n − k misses has probability pᵏ(1 − p)ⁿ⁻ᵏ, and there are C(n, k) patterns. That is the binomial distribution, built from nCr.' },
    math: [
      'P(X = k) = C(n, k) pᵏ (1 − p)ⁿ⁻ᵏ, for k = 0, …, n.',
      'E[X] = np and Var(X) = np(1 − p): one try contributes p and p(1 − p), and independent tries add.',
      'Summing over k gives (p + (1 − p))ⁿ = 1: the binomial theorem again.',
    ],
    notation: [{ tex: t`P(X=k)=\binom{n}{k}p^k(1-p)^{n-k}`, say: 'The binomial distribution.' }],
    picture: BINOMIAL,
    predict: { question: '12 tries, p = 0.3: what is the expected number of successes?', answer: '3.6.' },
    code: [{ append: `function binomialDist(n, p) {
  return Array.from({ length: n + 1 }, (_, k) => [k, nCr(n, k) * p ** k * (1 - p) ** (n - k)])
}` }],
    explain: [
      { code: 'function binomialDist(n, p) {', meaning: 'The distribution of the number of successes in n tries.' },
      { code: '  return Array.from({ length: n + 1 }, (_, k) => [k, nCr(n, k) * p ** k * (1 - p) ** (n - k)])', meaning: 'For each k: the number of patterns times the probability of one pattern.' },
    ],
    tryIt: ['binomialDist(3, 0.5)', '(d => [expectation(d), variance(d)])(binomialDist(12, 0.3))', 'binomialDist(10, 0.5).filter(([k]) => k >= 8).reduce((s, [, p]) => s + p, 0)'],
    checks: [
      { call: 'binomialDist(3, 0.5)', expect: [[0, 0.125], [1, 0.375], [2, 0.375], [3, 0.125]], message: 'Three fair tosses: 1, 3, 3, 1 eighths.' },
      { call: '(d => [d.reduce((s, [, p]) => s + p, 0), expectation(d), variance(d)])(binomialDist(12, 0.3))', expect: [1, 3.6, 2.52], tolerance: 1e-9, message: 'Total 1, mean np, variance np(1 − p).' },
    ],
    quiz: [
      { q: 'P(exactly 2 sixes in 5 rolls)?', options: ['C(5, 2)(1/6)²(5/6)³ ≈ 0.161', '2/5', '(1/6)²', '1/3'], answer: 0, why: 'Ten patterns, each (1/6)²(5/6)³.' },
      { q: 'What is the variance of the number of heads in 100 fair tosses?', options: ['25', '50', '10', '100'], answer: 0, why: '100 · ½ · ½.' },
    ],
  },
  {
    id: 'gr-pr-birthday', module: M, title: 'The birthday problem', minutes: 12,
    objective: 'Find how many people make a shared birthday more likely than not.',
    why: { title: 'Surprising coincidences', story: 'In a room of 23 people, two probably share a birthday. It sounds wrong, because 23 is far fewer than 365. But there are C(23, 2) = 253 pairs, and each pair is a chance. It is easiest to count the opposite: everyone different.' },
    math: [
      'P(all different) = (365/365)(364/365)(363/365)…((365 − n + 1)/365): each new person avoids the earlier birthdays.',
      'P(some shared) = 1 − P(all different). At n = 23 it passes ½; at n = 57 it is 99%.',
      'This is why a hash of n bits starts to collide after about 2^(n/2) items, not 2ⁿ.',
    ],
    predict: { question: 'Roughly, how likely is a shared birthday among 30 people?', answer: 'About 70%.' },
    code: [{ append: `function birthday(n) {
  let allDifferent = 1
  for (let i = 0; i < n; i = i + 1) allDifferent = allDifferent * (365 - i) / 365
  return 1 - allDifferent
}` }],
    explain: [
      { code: 'function birthday(n) {', meaning: 'P(at least two of n people share a birthday), ignoring 29 February.' },
      { code: '  let allDifferent = 1', meaning: 'P(all different) so far.' },
      { code: '  for (let i = 0; i < n; i = i + 1) allDifferent = allDifferent * (365 - i) / 365', meaning: 'Person i must avoid the i birthdays already taken.' },
      { code: '  return 1 - allDifferent', meaning: 'The opposite event.' },
    ],
    tryIt: ['birthday(23)', '[10, 30, 50, 70].map(birthday)', 'firstFailure(n => birthday(n) < 0.5, 1, 100)'],
    checks: [
      { call: 'birthday(23)', expect: 0.5072972343239854, tolerance: 1e-9, message: 'Just over a half.' },
      { call: 'firstFailure(n => birthday(n) < 0.5, 1, 100)', expect: 23, message: '23 is the first n where a shared birthday is more likely than not.' },
    ],
    quiz: [
      { q: 'Why count "all different" instead of "some shared"?', options: ['"Some shared" has many overlapping cases; "all different" is one product', 'It is more accurate', 'Tradition', 'It gives a bigger answer'], answer: 0, why: 'The complement is simpler.' },
      { q: 'How many pairs among 23 people?', options: ['253', '23', '46', '529'], answer: 0, why: 'C(23, 2).' },
    ],
  },
  {
    id: 'gr-pr-monte', module: M, title: 'Monte Carlo: estimating by simulation', minutes: 16,
    objective: 'Estimate a probability by running a random experiment many times, and compare with the exact answer.',
    why: { title: 'When counting is too hard', story: 'Some probabilities are too tangled to count. Then simulate: run the experiment thousands of times and count how often the event happens. The error shrinks like 1/√runs, so 10 000 runs give about two correct decimal places. Your noise generator from Module 22 provides the randomness, seeded so every run can be repeated.' },
    math: [
      'Estimate = hits / runs. By the law of large numbers it settles on the true probability; the typical error is about √(p(1 − p)/runs).',
      'Throw random points in the unit square: the fraction inside the quarter circle x² + y² < 1 is π/4. That estimates π.',
      'Always compare a simulation with an exact answer when one exists: it is how you catch a bug in either.',
    ],
    predict: { question: 'About how far off is an estimate of p = 0.5 from 10 000 runs?', answer: 'About √(0.25/10 000) = 0.005.' },
    code: [{ append: `function estimate(trial, runs, seed) {
  const random = noise(seed)
  const uniform = () => (random() + 1) / 2
  let hits = 0
  for (let i = 0; i < runs; i = i + 1) if (trial(uniform)) hits = hits + 1
  return hits / runs
}` }],
    explain: [
      { code: 'function estimate(trial, runs, seed) {', meaning: 'The fraction of runs in which a random trial succeeds.' },
      { code: '  const random = noise(seed)', meaning: 'The seeded generator from Module 22: numbers between −1 and 1.' },
      { code: '  const uniform = () => (random() + 1) / 2', meaning: 'Rescaled to between 0 and 1, which is what trials expect.' },
      { code: '  let hits = 0', meaning: 'Successes so far.' },
      { code: '  for (let i = 0; i < runs; i = i + 1) if (trial(uniform)) hits = hits + 1', meaning: 'Run the trial, handing it the random source, and count successes.' },
      { code: '  return hits / runs', meaning: 'The estimated probability.' },
    ],
    tryIt: ['estimate(u => Math.floor(6 * u()) + Math.floor(6 * u()) + 2 === 7, 20000, 12345)', '4 * estimate(u => u() ** 2 + u() ** 2 < 1, 20000, 777)', 'estimate(u => { const days = Array.from({ length: 23 }, () => Math.floor(365 * u())); return new Set(days).size < 23 }, 5000, 99)'],
    checks: [
      { call: 'estimate(u => Math.floor(6 * u()) + Math.floor(6 * u()) + 2 === 7, 20000, 12345)', expect: 1 / 6, tolerance: 0.012, message: 'Close to the exact 1/6.' },
      { call: '4 * estimate(u => u() ** 2 + u() ** 2 < 1, 20000, 777)', expect: Math.PI, tolerance: 0.012, message: 'Darts in a square estimate π.' },
      { call: 'estimate(u => new Set(Array.from({ length: 23 }, () => Math.floor(365 * u()))).size < 23, 5000, 99)', expect: 0.5073, tolerance: 0.03, message: 'Simulated birthdays agree with birthday(23).' },
    ],
    quiz: [
      { q: 'To halve a Monte Carlo error you need…', options: ['4 times as many runs', 'twice as many runs', 'a better seed', 'half as many runs'], answer: 0, why: 'Error ~ 1/√runs.' },
      { q: 'Why seed the generator?', options: ['So a run can be repeated exactly, for checking', 'It makes it more random', 'Seeds are faster', 'To make it exact'], answer: 0, why: 'Same seed, same sequence.' },
    ],
    explainBack: { prompt: 'Explain three ways your code gets the probability that two dice add to 7, and why they agree.', model: 'First, by counting: allChoices lists the 36 ordered outcomes, and chance filters the six that add to 7, giving 6/36 = 1/6. Second, through the distribution: distribution tallies each sum into a Map and divides by 36, and the [7, 1/6] entry is the peak of the tent; expectation and variance of that distribution give 7 and 35/6. Third, by simulation: estimate uses the seeded noise generator, rescales it to uniform numbers between 0 and 1, turns each into a die with Math.floor(6u) + 1, and counts the runs that make 7; 20 000 runs land within about 0.003 of 1/6, the typical 1/√runs error. They agree because equally likely outcomes make probability a ratio of counts, and the law of large numbers makes the simulated frequency settle on that ratio. Conditional probability is the same counting on a filtered list (given), and Bayes turns P(+ | ill) into P(ill | +) by counting true and false positives.' },
  },
]
