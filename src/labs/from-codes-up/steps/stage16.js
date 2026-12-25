// Stage 14: Invention. What can nobody do yet, and how would you know you had done it? A claim written
// so it can be checked, benchmarks that treat every contender alike, a permutation test that tells a
// real gain from luck, an old result re-measured, a search that finds programs nobody wrote, and a new
// sort that must prove itself.

const STAGE = 'Stage 14 · Invention'

const S30 = 'Array.from({ length: 30 }, (_, i) => i + 1)'
const S100 = 'Array.from({ length: 100 }, (_, i) => i + 1)'
const RAND64 = 's => randomList(s, 64)'
const NEAR64 = 's => nearlySorted(s, 64, 5)'
const r2 = 'x => Math.round(x * 100) / 100'

export const stage16 = [
  {
    id: 'fcu-14-1-claim', stage: STAGE, num: '14.1', minutes: 30,
    title: 'A claim you can test',
    makes: 'An idea written as a measurable claim, and the fraction of trials where it holds',
    walk: [
      {"say": "**On your machine.** When you measured your library's mul in 4.13 you counted **steps**, not seconds. A count of steps is the same every time the same program runs; a clock reading changes with whatever else the computer is doing. This stage measures ideas, and starts from that same choice: count something that doesn't wobble, or measure the wobble too.", "ask": {"kind": "choice", "prompt": "Why did the checks of 4.13 count steps instead of timing with a clock?", "options": ["Steps are the same on every run; time changes with what else the computer is doing", "Clocks can't measure short things", "Steps are faster to count"], "answer": "Steps are the same on every run; time changes with what else the computer is doing", "hint": "Run it twice: which number could change?", "why": "Steps repeat exactly. Time varies from run to run, so measuring it needs many runs and a spread: 14.2."}},
      {"say": "Inventing starts with an idea, but an idea that can't be wrong can't be checked either. Write a **claim** with a measurement in it.", "ask": {"kind": "choice", "prompt": "Which can be tested?", "options": ["On nearly sorted lists of 64, insertion sort makes fewer comparisons than merge sort", "Insertion sort is good sometimes"], "answer": "On nearly sorted lists of 64, insertion sort makes fewer comparisons than merge sort", "hint": "Which could a measurement prove false?", "why": "It names the lists, the measure and the winner, so a count can show it wrong. \"Good sometimes\" can't fail."}},
      {"say": "Don't try one list: make many, each from a seed so anyone can rebuild them, and count how often the claim holds. A tie is not a win.", "ask": {"kind": "number", "prompt": "30 lists: the claim wins on 27, ties on 1, loses on 2. What is the win rate?", "answer": 0.9, "within": 0.001, "hint": "27 / 30.", "why": "Only real wins count: 27 / 30 = 0.9."}},
      {"say": "Then test it where you expect it to fail: on random lists, insertion sort should lose.", "ask": {"kind": "choice", "prompt": "It wins on random lists too. What should you suspect?", "options": ["The test is broken", "Insertion sort is best"], "answer": "The test is broken", "hint": "Stage 5 measured random lists.", "why": "A claim that holds everywhere usually means the measure counts the wrong thing."}},
      {"say": "Below you write winRate and test the claim on both kinds of list."},
    ],
    board: [
      `Inventing starts with an idea, but "insertion sort is good sometimes" can't be wrong, so it can't be checked either. Write it as a **claim** with a measurement in it: *on lists that are nearly sorted (64 numbers, 5 neighbouring pairs swapped), insertion sort makes fewer comparisons than merge sort.* Now it can fail.

To test it, don't try one list: make many, each from a seed (so anyone can make exactly the same lists again), and count how often the claim holds. A tie is not a win. Then test the claim where you expect it to **fail** too (random lists): a claim that "holds" everywhere usually means the test is broken.`,
    ],
    play: { widget: 'claim', say: 'Lists drawn as bars, nearly sorted or random. Step through the seeds and watch both sorts count their comparisons; the tally says how often insertion sort wins.' },
    predict: { q: 'On a nearly sorted list, why does insertion sort compare so little?', a: 'Each item is already almost in place: it is compared once with its left neighbour, found bigger, and left alone. Only the few swapped items slide one step. Merge sort merges every half regardless.' },
    pieces: [
      {
        note: 'Both use seededRandom (12.4), so a seed always gives the same list. insertionSort, mergeSort and comparesFor are from 5.3.',
        code: `// randomList(seed, n): n random whole numbers below 1000.
function randomList(seed, n) {
  const r = seededRandom(seed)
  return Array.from({ length: n }, () => Math.floor(r() * 1000))
}

// nearlySorted(seed, n, swaps): 1..n with a few neighbours
// swapped.
function nearlySorted(seed, n, swaps) {
  const r = seededRandom(seed)
  const a = Array.from({ length: n }, (_, i) => i + 1)
  for (let k = 0; k < swaps; k++) {
    const i = Math.floor(r() * (n - 1))
    const t = a[i]
    a[i] = a[i + 1]
    a[i + 1] = t
  }
  return a
}`,
      },
    ],
    flow: { id: 'winRate', after: 0, say: 'Step through the tally, seed by seed.' },
    turn: {
      know: 'For each seed: `const list = make(seed)`, then compare `comparesFor(sortA, list)` with `comparesFor(sortB, list)` on the same list. Count the seeds where A is strictly lower and divide by the number of seeds.',
      task: 'Write the claim test.',
      needs: [
        'In **codes.js**, write `winRate(sortA, sortB, make, seeds)`.',
        'Return the fraction of seeds where sortA makes strictly fewer comparisons than sortB on the list `make(seed)`.',
      ],
      hint: '`let wins = 0; for (const s of seeds) { const list = make(s); if (comparesFor(sortA, list) < comparesFor(sortB, list)) wins++ } return wins / seeds.length`.',
      solution: `// winRate(sortA, sortB, make, seeds): how often A makes
// fewer comparisons than B on the same list. Ties don't win.
function winRate(sortA, sortB, make, seeds) {
  let wins = 0
  for (const s of seeds) {
    const list = make(s)
    if (comparesFor(sortA, list) < comparesFor(sortB, list)) wins++
  }
  return wins / seeds.length
}`,
    },
    checks: [
      { call: `winRate(insertionSort, mergeSort, ${NEAR64}, ${S30})`, expect: 1, message: 'Nearly sorted: insertion wins all 30.' },
      { call: `winRate(insertionSort, mergeSort, ${RAND64}, ${S30})`, expect: 0, message: 'Random: it wins none. The claim is about nearly sorted lists only.' },
      { call: `winRate(mergeSort, mergeSort, ${RAND64}, ${S30})`, expect: 0, message: 'Against itself: all ties, no wins.' },
      { call: 'nearlySorted(3, 8, 2)', expect: [2, 1, 4, 3, 5, 6, 7, 8], message: 'Seed 3: two neighbouring pairs swapped.' },
    ],
    tryIt: ['nearlySorted(1, 10, 2)', `comparesFor(insertionSort, nearlySorted(1, 64, 5))`],
    quiz: [
      { q: 'What makes a claim testable?', options: ['It says what would be measured and what result would prove it wrong', 'It sounds confident', 'It is short', 'It is about speed'], answer: 0, why: '"Fewer comparisons on these lists" can fail; "good sometimes" can\'t.' },
      { q: 'Why test the claim where you expect it to fail?', options: ['If it "holds" there too, the test itself is probably broken', 'For fun', 'To make it fail', 'You shouldn\'t'], answer: 0, why: 'On random lists insertion sort should lose, and does: 0 of 30.' },
      { q: 'Why generate the lists from seeds?', options: ['Anyone can make exactly the same lists and check the result', 'Seeds are faster', 'Random is unfair', 'It is required'], answer: 0, why: 'A result nobody can repeat isn\'t evidence.' },
    ],
    limit: 'A win rate says who wins, not by how much, or how much the result jumps around from list to list.',
  },

  {
    id: 'fcu-14-2-bench', stage: STAGE, num: '14.2', minutes: 30,
    title: 'Fair benchmarks: the mean and the spread',
    makes: 'Every contender measured on the same lists, summarised by its mean and how far results spread from it',
    walk: [
      {"say": "A **benchmark** measures each contender on a set of inputs. It is fair only if every contender gets the same inputs, which seeds make easy. Report the **mean**: the total over the count.", "ask": {"kind": "number", "prompt": "Results 2, 4, 4, 4, 5, 5, 7, 9. What is the mean?", "answer": 5, "hint": "Total 40, count 8.", "why": "40 / 8 = 5."}},
      {"say": "And the **spread**. The **standard deviation** is the square root of the mean of squared distances from the mean. The distances from 5 are −3, −1, −1, −1, 0, 0, 2, 4.", "ask": {"kind": "number", "prompt": "What is the mean of their squares?", "answer": 4, "hint": "9 + 1 + 1 + 1 + 0 + 0 + 4 + 16, over 8.", "why": "32 / 8 = 4."}},
      {"say": "Take the square root.", "ask": {"kind": "number", "prompt": "What is the standard deviation?", "answer": 2, "hint": "√4.", "why": "2: single results typically wander about 2 from the mean."}},
      {"say": "Merge sort's comparisons barely move between random lists of 64 (spread about 4); insertion sort's swing by hundreds.", "ask": {"kind": "choice", "prompt": "Whose single run tells you more?", "options": ["Merge sort's", "Insertion sort's"], "answer": "Merge sort's", "hint": "Small spread.", "why": "With a small spread one run sits near the mean; with a big one a single run can mislead."}},
      {"say": "Below you write stdDev, benchmark and report."},
    ],
    board: [
      `A **benchmark** measures each contender on a set of inputs. It is fair only if every contender gets **the same** inputs: a sort tested on easier lists would look better for no reason. Seeds make that easy: the same seeds give the same lists.

Report two numbers. The **mean** (the total over the count) is the typical cost. The **spread** says how much single results wander: the **standard deviation** is the square root of the mean of squared distances from the mean. Small spread: one run tells you a lot. Big spread: one run can mislead, and differences need checking (14.3). Merge sort's comparisons barely move between random lists; insertion sort's swing by hundreds.`,
    ],
    play: { widget: 'bench', say: 'Each dot is one list\'s comparison count. Switch sorts and workloads: the bar is the mean, the band one standard deviation either side.' },
    predict: { q: 'Values 2, 4, 4, 4, 5, 5, 7, 9. Mean? Standard deviation?', a: 'Mean 40 / 8 = 5. Squared distances 9, 1, 1, 1, 0, 0, 4, 16: mean 32 / 8 = 4. Square root: 2.' },
    pieces: [
      {
        note: 'benchmark gives one number per seed; report summarises it with your stdDev.',
        code: `// mean(xs): the total over the count.
function mean(xs) {
  return xs.reduce((s, x) => s + x, 0) / xs.length
}

// benchmark(sort, make, seeds): comparisons on each list.
function benchmark(sort, make, seeds) {
  return seeds.map(s => comparesFor(sort, make(s)))
}

// report(xs): the summary a fair benchmark gives.
function report(xs) {
  const r = x => Math.round(x * 100) / 100
  return {
    mean: r(mean(xs)), sd: r(stdDev(xs)),
    min: Math.min(...xs), max: Math.max(...xs),
  }
}`,
      },
    ],
    flow: { id: 'stdDev', after: 0, say: 'Step through the standard deviation of a few values.' },
    turn: {
      know: 'm = mean(xs). For each x, its squared distance (x − m)². Take the mean of those, then `Math.sqrt`.',
      task: 'Write the standard deviation.',
      needs: ['In **codes.js**, write `stdDev(xs)`: the square root of the mean squared distance from the mean.'],
      hint: '`const m = mean(xs); return Math.sqrt(mean(xs.map(x => (x - m) ** 2)))`.',
      solution: `// stdDev(xs): how far values typically sit from their mean.
function stdDev(xs) {
  const m = mean(xs)
  return Math.sqrt(mean(xs.map(x => (x - m) * (x - m))))
}`,
    },
    checks: [
      { call: 'stdDev([2, 4, 4, 4, 5, 5, 7, 9])', expect: 2, message: 'The worked example.' },
      { call: 'stdDev([7, 7, 7])', expect: 0, message: 'All values equal the mean: the standard deviation is 0.' },
      { call: `report(benchmark(mergeSort, ${RAND64}, ${S30}))`, expect: { mean: 304.67, sd: 4.28, min: 297, max: 314 }, message: 'Merge sort on random lists: steady.' },
      { call: `report(benchmark(insertionSort, ${RAND64}, ${S30}))`, expect: { mean: 1008.13, sd: 110.04, min: 828, max: 1215 }, message: 'Insertion sort: three times the cost, and it swings.' },
    ],
    tryIt: [`report(benchmark(insertionSort, ${NEAR64}, ${S30}))`, `benchmark(mergeSort, ${RAND64}, [1, 2, 3])`],
    quiz: [
      { q: 'What makes a benchmark fair?', options: ['Every contender is measured on exactly the same inputs', 'Running it once', 'Using big inputs', 'Averaging the best runs'], answer: 0, why: 'Different inputs would measure the inputs, not the contenders.' },
      { q: 'What does a large standard deviation warn you about?', options: ['Single runs vary a lot, so one run can mislead', 'The code is slow', 'A bug', 'Nothing'], answer: 0, why: 'Insertion sort: 828 to 1215 on lists of the same size.' },
      { q: 'Why square the distances before averaging?', options: ['So distances above and below don\'t cancel out', 'To make them bigger', 'Tradition only', 'They aren\'t'], answer: 0, why: 'Plain distances from the mean always add up to 0.' },
    ],
    limit: 'Two means differ. But means of random samples always differ a little. How big must a gap be before it is real?',
  },

  {
    id: 'fcu-14-3-permutation', stage: STAGE, num: '14.3', minutes: 40,
    title: 'Is the difference real? A permutation test',
    makes: 'How often shuffling the labels alone produces a gap as big as the one measured',
    walk: [
      {"say": "Two contenders' means differ. Is it real, or luck? Suppose they were really the same: then the labels A and B on the numbers mean nothing. So pool the numbers, **shuffle**, split them into groups of the original sizes, and measure the gap between the means. Do it thousands of times.", "ask": {"kind": "number", "prompt": "1000 shuffles; 3 give a gap at least as big as the real one. What fraction is that?", "answer": 0.003, "within": 0.0001, "hint": "3 / 1000.", "why": "0.003: that fraction is the **p-value**."}},
      {"say": "A small p, say below 0.01, means chance rarely makes a gap that big.", "ask": {"kind": "choice", "prompt": "p = 0.003. Is the difference real?", "options": ["Yes, very likely", "No, it's luck"], "answer": "Yes, very likely", "hint": "Compare with 0.01.", "why": "Shuffling only matched it 3 times in 1000, so luck is a poor explanation. A p of 0.88 would mean the gap is ordinary."}},
      {"say": "Shuffling uses **Fisher–Yates**: from the end backwards, swap each position with a random position at or before it. For a list of 4, the last position has 4 choices, the next 3, then 2, then 1.", "ask": {"kind": "number", "prompt": "How many different runs of choices are there?", "answer": 24, "hint": "4 × 3 × 2 × 1.", "why": "24, and there are exactly 24 orders of 4 items, one run each: every order equally likely."}},
      {"say": "Below you write the shuffle and permutationTest, seeded so anyone can rerun them."},
    ],
    board: [
      `Suppose the two contenders were really the same. Then the labels "A" and "B" on the measurements are arbitrary, and any relabelling is as likely as the real one. So: pool all the numbers, **shuffle** them, split them into two groups of the original sizes, and measure the gap between the group means. Do that thousands of times. If shuffled gaps as big as the real one are common, the real gap could easily be luck. If they almost never happen, the difference is real.

The fraction of shuffles with a gap at least as big is the **p-value**. Small p (below 0.01, say) means chance rarely does this. This is a **permutation test**: no formulas, just the data and a seeded shuffle, so anyone can rerun it.`,
      `Shuffling uses Fisher–Yates: from the end of the list backwards, swap each position with a random position at or before it. Every order is equally likely.`,
    ],
    play: { widget: 'permutation', say: 'Two groups of measurements, the real gap marked. Each shuffle deals the pooled numbers into two new groups; the histogram fills with shuffled gaps, and the p-value is the share at or beyond the real one.' },
    predict: { q: 'Merge sort measured on two different sets of 30 random lists. Will the p-value be small or large?', a: 'Large: it is the same sort on the same kind of list, so the gap is just luck and shuffles match it often (about 0.88 in the check).' },
    pieces: [
      {
        note: 'shuffled returns a new list in a random order from the given random-number function.',
        code: `// shuffled(list, rand): Fisher–Yates on a copy.
function shuffled(list, rand) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    const t = a[i]
    a[i] = a[j]
    a[j] = t
  }
  return a
}`,
      },
    ],
    flow: { id: 'permutation', after: 0, say: 'Step through a few shuffles of a small example.' },
    turn: {
      know: 'observed = |mean(a) − mean(b)|. pool = [...a, ...b]. `const rand = seededRandom(seed)`. Each round: s = shuffled(pool, rand); gap = |mean of the first a.length − mean of the rest|; count it if gap ≥ observed. Return count / rounds.',
      task: 'Write the permutation test.',
      needs: [
        'In **codes.js**, write `permutationTest(a, b, seed, rounds)`.',
        'Return the fraction of rounds whose shuffled gap is at least the observed gap.',
      ],
      hint: '`for (let k = 0; k < rounds; k++) { const s = shuffled(pool, rand); const gap = Math.abs(mean(s.slice(0, a.length)) - mean(s.slice(a.length))); if (gap >= observed) hits++ }`.',
      solution: `// permutationTest(a, b, seed, rounds): how often shuffled
// labels give a gap at least as big as the real one.
function permutationTest(a, b, seed, rounds) {
  const observed = Math.abs(mean(a) - mean(b))
  const pool = [...a, ...b]
  const rand = seededRandom(seed)
  let hits = 0
  for (let k = 0; k < rounds; k++) {
    const s = shuffled(pool, rand)
    const first = s.slice(0, a.length)
    const rest = s.slice(a.length)
    if (Math.abs(mean(first) - mean(rest)) >= observed) hits++
  }
  return hits / rounds
}`,
    },
    checks: [
      { call: 'permutationTest([1, 2, 3], [1, 2, 3], 1, 100)', expect: 1, message: 'No real gap: every shuffle matches it.' },
      { call: `permutationTest(benchmark(mergeSort, ${RAND64}, ${S30}), benchmark(mergeSort, s => randomList(s + 100, 64), ${S30}), 1, 1000)`, expect: 0.884, message: 'Same sort, different lists: p = 0.884, just luck.' },
      { call: `permutationTest(benchmark(insertionSort, ${RAND64}, ${S30}), benchmark(mergeSort, ${RAND64}, ${S30}), 1, 1000)`, expect: 0, message: 'Insertion against merge on random lists: never by chance.' },
    ],
    tryIt: ['shuffled([1, 2, 3, 4, 5], seededRandom(9))', 'permutationTest([1, 2, 3, 4], [5, 6, 7, 8], 1, 200)'],
    quiz: [
      { q: 'What does the shuffle stand for?', options: ['A world where the two contenders are the same, so labels are arbitrary', 'Sorting', 'More data', 'Bias'], answer: 0, why: 'If the labels don\'t matter, any relabelling is as likely as the real one.' },
      { q: 'p = 0.884 means…', options: ['Chance alone gives a gap this big most of the time: no evidence of a difference', 'An 88% improvement', 'The test failed', 'A real difference'], answer: 0, why: 'Same sort, two batches of lists: of course there is no real difference.' },
      { q: 'Why seed the shuffle?', options: ['So the p-value can be rerun and checked exactly', 'For speed', 'To make p smaller', 'It isn\'t needed'], answer: 0, why: 'Same seed, same shuffles, same answer.' },
    ],
    limit: 'Now the tools can check someone else\'s claim: re-measure a result from scratch and see exactly where it holds.',
  },

  {
    id: 'fcu-14-4-reproduce', stage: STAGE, num: '14.4', minutes: 30,
    title: 'Reproducing a claim, and finding its edge',
    makes: 'A textbook result re-measured: the list size from which merge sort stays ahead of insertion sort',
    walk: [
      {"say": "Textbooks say merge sort beats insertion sort \"for large lists\". A researcher **reproduces** a claim: measure it again from scratch, and find where it starts to hold.", "ask": {"kind": "choice", "prompt": "Why do real sorting libraries care where that edge is?", "options": ["They switch to insertion sort for small pieces", "To print a warning"], "answer": "They switch to insertion sort for small pieces", "hint": "Below the edge, which sort wins?", "why": "Below the edge insertion sort is cheaper, so a library hands small pieces to it."}},
      {"say": "The **crossover** is the smallest size from which merge sort is lower at that size **and every larger size** measured. Suppose merge wins at size 4, loses at 5, and wins at 6, 7 and 8.", "ask": {"kind": "number", "prompt": "What is the crossover?", "answer": 6, "hint": "From where does it stay ahead?", "why": "At 4 it won once, then lost at 5, so 4 doesn't count. From 6 it wins at every size after."}},
      {"say": "Then rerun with more seeds. With 30 seeds the crossover is 6; with 100 it is 5.", "ask": {"kind": "choice", "prompt": "What does that tell you?", "options": ["The edge isn't pinned down to one size yet", "The code is wrong"], "answer": "The edge isn't pinned down to one size yet", "hint": "A result that moves with more data…", "why": "The two sorts are close there, so the measured edge wobbles. Report it as about 5 to 6, not one exact size."}},
      {"say": "Below you write meanCompares and crossover."},
    ],
    board: [
      `Textbooks say merge sort beats insertion sort "for large lists". Stage 5 showed it at 256. A researcher **reproduces** a claim rather than trusting it: re-measure from scratch, and find where it starts to hold. That edge matters: real libraries switch to insertion sort for small pieces precisely because of it.

Measure mean comparisons on random lists for each size. The **crossover** is the smallest size from which merge sort's mean is lower at that size and every larger size measured. (Merge sort may win at one small size and lose at the next: noise, or a real wobble. Asking for "and stays ahead" avoids being fooled by one lucky size.) Then change the number of seeds and see whether the answer moves: a result that changes with more data was never pinned down.`,
    ],
    play: { widget: 'crossover', say: 'Mean comparisons for both sorts at each size, from your measurements. The crossover is marked; switch between 30 and 100 seeds and watch whether it moves.' },
    predict: { q: 'For lists of 2, how many comparisons does each sort make?', a: 'One each: insertion compares the pair once; merge sort merges two single items with one comparison. A tie.' },
    pieces: [
      {
        note: 'meanCompares averages over seeds of random lists of size n.',
        code: `// meanCompares(sort, n, seeds): mean comparisons on random
// lists of size n.
function meanCompares(sort, n, seeds) {
  return mean(seeds.map(s => comparesFor(sort, randomList(s, n))))
}

const SIZES = [2, 3, 4, 5, 6, 8, 10, 12, 16]`,
      },
    ],
    flow: { id: 'crossover', after: 0, say: 'Step through the search for the crossover, from the largest size down.' },
    turn: {
      know: 'Walk the sizes from the largest down. While merge sort\'s mean is lower than insertion sort\'s, remember that size as the answer. At the first size where it isn\'t lower, stop. Return the remembered size (null if merge never led at the largest).',
      task: 'Find the crossover.',
      needs: [
        'In **codes.js**, write `crossover(sizes, seeds)`.',
        'Return the smallest size from which mergeSort\'s mean comparisons are lower at it and at every larger size.',
      ],
      hint: '`let ans = null; for (let k = sizes.length - 1; k >= 0; k--) { const n = sizes[k]; if (meanCompares(mergeSort, n, seeds) < meanCompares(insertionSort, n, seeds)) ans = n; else break } return ans`.',
      solution: `// crossover(sizes, seeds): from which size merge sort stays
// ahead, walking down from the largest size.
function crossover(sizes, seeds) {
  let ans = null
  for (let k = sizes.length - 1; k >= 0; k--) {
    const n = sizes[k]
    const m = meanCompares(mergeSort, n, seeds)
    if (m < meanCompares(insertionSort, n, seeds)) ans = n
    else break
  }
  return ans
}`,
    },
    checks: [
      { call: `meanCompares(insertionSort, 2, ${S30})`, expect: 1, message: 'Two items: one comparison.' },
      { call: `crossover(SIZES, ${S30})`, expect: 6, message: '30 seeds: merge sort stays ahead from 6.' },
      { call: `crossover(SIZES, ${S100})`, expect: 5, message: '100 seeds: from 5. More data moved the edge.' },
      { call: `crossover([2, 3, 4], ${S30})`, expect: null, message: 'At 4 insertion is still ahead: no crossover in these sizes.' },
    ],
    tryIt: [`SIZES.map(n => [n, meanCompares(insertionSort, n, ${S30}), meanCompares(mergeSort, n, ${S30})])`, `meanCompares(mergeSort, 16, ${S30})`],
    quiz: [
      { q: 'Why reproduce a published claim?', options: ['To check it yourself, and to find where it holds and where it doesn\'t', 'To copy it', 'To disprove everything', 'It is a waste'], answer: 0, why: '"For large lists" turned into "from about 5 or 6".' },
      { q: 'Why require merge to stay ahead at every larger size?', options: ['One lucky small size shouldn\'t be taken for the edge', 'It is faster', 'Sizes are sorted', 'No reason'], answer: 0, why: 'At 3 merge led, at 4 and 5 it didn\'t.' },
      { q: 'The crossover moved from 6 to 5 with more seeds. What does that say?', options: ['Near the edge the sorts are close, so the answer depends on noise; report it with that caveat', 'The code is wrong', 'Seeds are biased', 'Nothing'], answer: 0, why: 'At 5 the means differ by less than 0.1 comparison.' },
    ],
    limit: 'So far every idea was a person\'s. A computer can also search for ideas: try programs systematically until one does what is asked.',
  },

  {
    id: 'fcu-14-5-synth', stage: STAGE, num: '14.5', minutes: 40,
    title: 'Searching for programs nobody wrote',
    makes: 'A program synthesiser: expressions built from small pieces, duplicates removed by testing, until one fits the examples',
    walk: [
      {"say": "Give examples instead of code: x = 1 gives 2, x = 2 gives 5, x = 3 gives 10. A **synthesiser** searches for a formula, smallest expressions first: x, 1, 2; then pairs of them joined with +, − or ×.", "ask": {"kind": "number", "prompt": "The formula 1 + x × x fits those. What does it give at x = 4?", "answer": 17, "hint": "1 + 16.", "why": "17. It was found by search, not written by anyone."}},
      {"say": "The search explodes. From 3 expressions, joining any two (order matters) with 3 operations gives 3 × 3 × 3 new ones.", "ask": {"kind": "number", "prompt": "How many?", "answer": 27, "hint": "3 × 3 × 3.", "why": "27, and the next round joins all of those with each other: far more."}},
      {"say": "**Pruning by behaviour**: run each expression on the example inputs; if its outputs match an expression already kept, drop it.", "ask": {"kind": "choice", "prompt": "On inputs 1, 2, 3, x + x gives 2, 4, 6 and 2 × x gives 2, 4, 6. Keep both?", "options": ["No, drop the later one", "Yes, keep both"], "answer": "No, drop the later one", "hint": "Can they build anything different?", "why": "They behave the same on every example, so whatever one builds, the other builds too: keeping both only doubles the work."}},
      {"say": "Below you write synthesize, which returns the first expression that fits every example."},
    ],
    board: [
      `Give examples instead of code: x = 1 gives 2, x = 2 gives 5, x = 3 gives 10. Find a formula. A **synthesiser** searches: start with the smallest expressions (x, 1, 2), then build bigger ones by joining two existing ones with +, − or ×, and test each against the examples. The first that matches is the answer, and because small ones are tried first it is one of the simplest.

The search explodes: every round squares the number of expressions. The trick that keeps it small is **pruning by behaviour**: evaluate each expression on the example inputs; if its outputs equal those of an expression already kept (x + x and 2 × x both give 2, 4, 6), it can only build the same things, so drop it.`,
    ],
    play: { widget: 'synth', say: 'Type input/output pairs. Step the search round by round: how many expressions were built, how many survived pruning, and the first that fits.' },
    predict: { q: 'Examples (1 → 2), (2 → 5), (3 → 10). Which formula, and how many joins does it need?', a: '1 + x × x: two joins. First x × x, then 1 + that (the search happens to try 1 on the left first).' },
    pieces: [
      {
        note: 'An expression is "x", a number, or [op, left, right]. evalExpr computes it; showExpr writes it; grow joins every pair with every operation.',
        code: `const LEAVES = ['x', 1, 2]
const SYN_OPS = ['+', '-', '*']

// evalExpr(e, x): the value of expression e at x.
function evalExpr(e, x) {
  if (e === 'x') return x
  if (typeof e === 'number') return e
  const [op, a, b] = e
  const l = evalExpr(a, x)
  const r = evalExpr(b, x)
  return op === '+' ? l + r : op === '-' ? l - r : l * r
}

// showExpr(e): the expression as text.
function showExpr(e) {
  if (!Array.isArray(e)) return String(e)
  return \`(\${showExpr(e[1])} \${e[0]} \${showExpr(e[2])})\`
}

// grow(kept): every kept expression joined with every other.
function grow(kept) {
  const out = []
  for (const op of SYN_OPS) {
    for (const a of kept) for (const b of kept) out.push([op, a, b])
  }
  return out
}`,
      },
    ],
    flow: { id: 'synthesize', after: 0, say: 'Step through two rounds of the search on a small spec.' },
    turn: {
      know: 'pool starts as LEAVES. Each round: for each expression, its signature is `JSON.stringify(examples.map(([x]) => evalExpr(e, x)))`. Skip it if the signature was seen; otherwise keep it, and if its outputs equal the wanted outputs, return it. After the last round return null; otherwise pool = [...kept, ...grow(kept)].',
      task: 'Write the synthesiser.',
      needs: [
        'In **codes.js**, write `synthesize(examples, rounds)`, where examples are `[input, output]` pairs.',
        'Return the first expression whose outputs match every example, searching rounds growth steps past the leaves; null if none.',
      ],
      hint: 'Keep `const want = JSON.stringify(examples.map(([, y]) => y))`. Loop `for (let round = 0; ; round++) { const seen = new Set(); const kept = []; for (const e of pool) { ... if (sig === want) return e } if (round === rounds) return null; pool = [...kept, ...grow(kept)] }`.',
      solution: `// synthesize(examples, rounds): grow expressions from the
// leaves, drop any that behave like one already kept, and
// return the first that fits every example.
function synthesize(examples, rounds) {
  const want = JSON.stringify(examples.map(([, y]) => y))
  let pool = LEAVES
  for (let round = 0; ; round++) {
    const seen = new Set()
    const kept = []
    for (const e of pool) {
      const sig = JSON.stringify(examples.map(([x]) => evalExpr(e, x)))
      if (seen.has(sig)) continue // behaves like one already kept
      seen.add(sig)
      kept.push(e)
      if (sig === want) return e
    }
    if (round === rounds) return null
    pool = [...kept, ...grow(kept)]
  }
}`,
    },
    checks: [
      { call: 'showExpr(synthesize([[1, 2], [2, 5], [3, 10]], 2))', expect: '(1 + (x * x))', message: '1 + x × x, found.' },
      { call: 'showExpr(synthesize([[0, 1], [1, 3], [2, 5]], 2))', expect: '(x + (x + 1))', message: 'x + (x + 1): 2x + 1, built another way.' },
      { call: 'synthesize([[1, 2], [2, 4]], 0)', expect: null, message: 'Leaves only: nothing gives 2 then 4.' },
      { call: 'showExpr(synthesize([[1, 1], [2, 8], [3, 27]], 2))', expect: '(x * (x * x))', message: 'The cubes 1, 8, 27 are x × x × x: "(x * (x * x))".' },
    ],
    tryIt: ['grow(LEAVES).length', 'showExpr(synthesize([[1, 0], [2, 3], [3, 8]], 2))'],
    quiz: [
      { q: 'Why can expressions with the same outputs be dropped?', options: ['On these inputs they behave identically, so they can only build the same things', 'They are wrong', 'To save typing', 'They can\'t'], answer: 0, why: 'x + x and 2 × x give 2, 4, 6: keep one.' },
      { q: 'Why is the first match one of the simplest?', options: ['Smaller expressions are built and tested before bigger ones', 'Luck', 'Sorting', 'It isn\'t'], answer: 0, why: 'Round by round, size grows.' },
      { q: 'What is the risk of matching only the examples?', options: ['A formula can fit the examples and be wrong elsewhere: more examples, or held-out ones, guard against it', 'None', 'Slowness', 'Too many answers'], answer: 0, why: 'The overfitting of 12.5, in programs.' },
    ],
    limit: 'The last test is an invention of your own: a sort that neither parent is, measured fairly, its gain proved real.',
  },

  {
    id: 'fcu-14-6-gate', stage: STAGE, num: '14.6', minutes: 40,
    title: 'Gate: invent a sort and prove it',
    makes: 'A merge sort that skips merges already in order, beating both parents on a mixed workload, with p < 0.01',
    walk: [
      {"say": "Real data is often partly sorted. The invention: **merge sort that checks first**. After sorting the two halves, compare the left half's last item with the right half's first. If left's last ≤ right's first, they are already in order: join them with that one comparison.", "ask": {"kind": "number", "prompt": "Halves [1, 2, 3, 4] and [5, 6, 7, 8]. How many comparisons to join them?", "answer": 1, "hint": "Just the check.", "why": "4 ≤ 5, so one comparison and no merge."}},
      {"say": "The same trick works inside each half too, so a sorted half of 4 costs 3 comparisons.", "ask": {"kind": "number", "prompt": "So how many for the whole sorted list of 8?", "answer": 7, "hint": "3 + 3 + 1.", "why": "7, one per gap between neighbours. Plain merge sort spends more."}},
      {"say": "On purely random lists the halves are almost never in order, so the check is wasted every time.", "ask": {"kind": "choice", "prompt": "On random lists, how does it compare with plain merge sort?", "options": ["Slightly worse", "Better"], "answer": "Slightly worse", "hint": "One extra comparison, usually for nothing.", "why": "It pays the check and then merges anyway. A fair report states that cost next to the gain."}},
      {"say": "Below you write skipMergeSort and prove the claim on a mixed workload: fewer comparisons than both sorts, p below 0.01 over 100 seeds."},
    ],
    board: [
      `Real data is often partly sorted. Merge sort ignores that; insertion sort exploits it but is terrible on random data. An invention: **merge sort that checks first**. After sorting the two halves, compare the last item of the left half with the first of the right. If left's last ≤ right's first, the halves are already in order: join them with that one comparison instead of merging.

The claim: on a **mixed** workload (half random lists of 256, half nearly sorted), it makes fewer comparisons on average than merge sort and than insertion sort, and the gain over merge sort is not chance (permutation test, p < 0.01, 100 seeds). And an honest cost: on purely random lists the extra check makes it slightly **worse** than plain merge sort. Inventions have trade-offs; a fair report states them.`,
    ],
    play: { widget: 'invent', say: 'The three sorts on the mixed workload: means, spreads and the permutation test, all from your functions. Switch the workload to random only and see the cost of the extra check.' },
    predict: { q: 'Sorting [1, 2, 3, 4]: halves [1, 2] and [3, 4] are already sorted. How many comparisons does the final step take, in plain merge sort and in the checking version?', a: 'Plain: 2 (1 vs 3, 2 vs 3; then 3, 4 are copied). Checking: 1 (2 ≤ 3, so join).' },
    pieces: [
      {
        note: 'mixedList alternates random and nearly sorted lists by seed.',
        code: `// mixedList(seed): odd seeds random, even seeds nearly
// sorted; 256 numbers either way.
function mixedList(seed) {
  if (seed % 2 === 1) return randomList(seed, 256)
  return nearlySorted(seed, 256, 8)
}`,
      },
    ],
    flow: { id: 'skipMerge', after: 0, say: 'Step through the checking merge sort on a small list.' },
    turn: {
      know: 'Like mergeSort (5.3): a list of 0 or 1 items is sorted; otherwise sort both halves with skipMergeSort. Then count one comparison for the check; if `left[left.length - 1] <= right[0]`, return `[...left, ...right]`; else return `merge(left, right, count)`.',
      task: 'Write the invention.',
      needs: [
        'In **codes.js**, write `skipMergeSort(list, count)`.',
        'Sort the halves recursively; check (and count) whether they are already in order; join if so, merge if not.',
      ],
      hint: '`const mid = Math.floor(list.length / 2); const left = skipMergeSort(list.slice(0, mid), count); const right = skipMergeSort(list.slice(mid), count); count.compares = count.compares + 1; if (left[left.length - 1] <= right[0]) return [...left, ...right]; return merge(left, right, count)`.',
      solution: `// skipMergeSort(list, count): merge sort that first checks
// whether the sorted halves are already in order.
function skipMergeSort(list, count) {
  if (list.length <= 1) return list
  const mid = Math.floor(list.length / 2)
  const left = skipMergeSort(list.slice(0, mid), count)
  const right = skipMergeSort(list.slice(mid), count)
  count.compares = count.compares + 1 // the check
  if (left[left.length - 1] <= right[0]) return [...left, ...right]
  return merge(left, right, count)
}`,
    },
    checks: [
      { call: 'skipMergeSort([5, 3, 9, 1, 1, 7], { compares: 0 })', expect: [1, 1, 3, 5, 7, 9], message: 'It must still sort: the same numbers in increasing order.' },
      { call: 'comparesFor(skipMergeSort, [1, 2, 3, 4, 5, 6, 7, 8])', expect: 7, message: 'Already sorted: one check per join, 7 in all.' },
      { call: `(m => m(skipMergeSort) < m(mergeSort) && m(skipMergeSort) < m(insertionSort))(s => mean(benchmark(s, mixedList, ${S100})))`, expect: true, message: 'Mixed workload: fewer than both parents on average.' },
      { call: `permutationTest(benchmark(skipMergeSort, mixedList, ${S100}), benchmark(mergeSort, mixedList, ${S100}), 1, 1000) < 0.01`, expect: true, message: 'The gain over merge sort is not chance: p < 0.01.' },
      { call: `meanCompares(skipMergeSort, 256, ${S30}) > meanCompares(mergeSort, 256, ${S30})`, expect: true, message: 'The honest cost: on random lists it is worse.' },
    ],
    tryIt: [`report(benchmark(skipMergeSort, mixedList, ${S30}))`, `comparesFor(skipMergeSort, nearlySorted(2, 64, 5))`],
    quiz: [
      { q: 'Why test on a mixed workload?', options: ['Real data is a mix; a sort tuned for one kind can lose on the other', 'It is easier', 'To hide the cost', 'It is random'], answer: 0, why: 'Each parent wins on one half and loses badly on the other.' },
      { q: 'Why report that the invention is worse on random lists?', options: ['A fair report states the trade-off so others can choose', 'To be modest', 'It is required', 'It isn\'t worse'], answer: 0, why: 'The extra check costs about one comparison per join when it fails.' },
      { q: 'What did the whole lab build?', options: ['From a lamp and codes, through logic, processors, languages and systems, to learning, products and testing new ideas', 'A calculator', 'A game', 'A website'], answer: 0, why: 'Every layer was built, run and checked by you.' },
    ],
    limit: 'That is the last stage. Everything from here is yours: pick a claim nobody has tested, measure it fairly, and find out.',
  },
]
