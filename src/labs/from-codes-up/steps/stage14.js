// Stage 12: Learning. How can a program get better from examples instead of being written step by step?
// Numbers and functions only: a line fitted by nudging, then by following the slope of its error; a
// neuron that learns AND and fails on XOR; two layers trained by the chain rule; a memoriser that
// fails on new data; and a classifier that must score on points it never saw.

const STAGE = 'Stage 12 · Learning'

const TRAIN = 'OVERLAP.slice(0, 100)'
const TEST = 'OVERLAP.slice(100)'
const r2 = 'Math.round(x * 100) / 100'

export const stage14 = [
  {
    id: 'fcu-12-1-fit', stage: STAGE, num: '12.1', minutes: 35,
    title: 'Fitting a line: an error you can measure',
    makes: 'A line through points, a single number that says how bad it is, and a step that makes it better',
    walk: [
      {"say": "**On your machine.** A prediction from a line is one multiply and one add. On your Stage 4 machine ADD is one instruction, but multiply is a function in your library (4.13): a loop of doubling and adding. Learning makes thousands of predictions, which is why machines built for it multiply in hardware, many at once (stage 11).", "ask": {"kind": "choice", "prompt": "On your machine, which part of y = m·x + b costs the most steps?", "options": ["The multiply m·x", "The add + b", "Storing y"], "answer": "The multiply m·x", "hint": "Which one is a library function?", "why": "Add and store are one instruction each; mul is dozens of steps of your library."}},
      {"say": "Until now a person wrote every rule. **Learning** turns that round: give the program examples (points: an input x and its answer y) and a shape of rule with open numbers, here a line y = m·x + b, and let it choose m and b.", "ask": {"kind": "number", "prompt": "The line y = 2x + 1. What does it predict at x = 3?", "answer": 7, "hint": "2 × 3 + 1.", "why": "6 + 1 = 7."}},
      {"say": "To choose, it needs to know how wrong a line is. At each point the **miss** is prediction minus answer.", "ask": {"kind": "number", "prompt": "The line predicts 5 and the answer is 7. What is the miss?", "answer": -2, "hint": "Prediction minus answer.", "why": "5 − 7 = −2: the line is 2 too low."}},
      {"say": "Square every miss, then take the mean: the **error**. One number for the whole line; a perfect line scores 0.", "ask": {"kind": "number", "prompt": "The misses are 2, −2, 0 and 4. What is the error?", "answer": 6, "hint": "Squares 4, 4, 0, 16; then the mean.", "why": "24 / 4 = 6."}},
      {"say": "Squaring did two jobs there.", "ask": {"kind": "choice", "prompt": "Why square the misses instead of just adding them?", "options": ["Misses below and above both count, and big ones count more", "It makes the numbers smaller"], "answer": "Misses below and above both count, and big ones count more", "hint": "What would 2 and −2 add to?", "why": "Added, 2 and −2 cancel to 0 and the line looks perfect. Squared, both count 4, and a miss of 4 counts 16."}},
      {"say": "Now improve the line without cleverness: try the slope a step smaller and a step bigger, and keep whichever of the three has the lowest error. Repeat.", "ask": {"kind": "choice", "prompt": "Can one of these steps make the error worse?", "options": ["Yes", "No"], "answer": "No", "hint": "Is the current slope one of the three choices?", "why": "If neither change helps, it keeps the slope it had, so the error only stays or falls. That is learning in its plainest form."}},
      {"say": "Below you write lineError and nudge, and watch the slope walk to the best line."},
    ],
    board: [
      `Until now a person wrote every rule. **Learning** turns that round: give the program examples (here points, each an input x and the answer y) and a shape of rule with numbers left open (here a line, y = m·x + b, with m and b open), and let it choose the numbers.

To choose, it needs to know how wrong a line is. For each point, the line's **miss** is its prediction minus the answer. Square each miss (so a miss below counts as much as one above, and big misses count much more), and take the mean: the **error**. One number for the whole line. A perfect line scores 0.`,
      `Now improve it without any cleverness: try the slope a little smaller and a little bigger, and keep whichever has the lowest error. Repeat. Every step can only keep or lower the error. That is the whole idea of learning; the rest of the stage is about doing the step better.`,
    ],
    play: { widget: 'fit', say: 'Drag the slope and the intercept and watch the squares: each miss drawn as a square, the error is their mean area. Then nudge and watch the three candidates compared.' },
    predict: { q: 'Points (0, 1), (1, 3), (2, 5), (3, 7). The line y = 0·x + 1 misses by 0, 2, 4, 6. What is its error?', a: 'Squares 0, 4, 16, 36; mean 56 / 4 = 14.' },
    pieces: [
      {
        note: 'LINE_PTS lie exactly on y = 2x + 1, so the best line has error 0. lineError works for any m and b.',
        code: `// lineAt(m, b, x): the line's prediction at x.
function lineAt(m, b, x) { return m * x + b }

// lineError(m, b, pts): the mean of the squared misses.
function lineError(m, b, pts) {
  let total = 0
  for (const [x, y] of pts) {
    const miss = lineAt(m, b, x) - y
    total = total + miss * miss
  }
  return total / pts.length
}

const LINE_PTS = [[0, 1], [1, 3], [2, 5], [3, 7]]`,
      },
    ],
    flow: { id: 'nudge', after: 0, say: 'Step through one nudge: three slopes, three errors, keep the best.' },
    turn: {
      know: 'Work out `lineError` for m, for m − h and for m + h (with the same b). Start with best = m; switch only if a candidate is strictly lower, so a tie keeps m.',
      task: 'Write one nudge.',
      needs: [
        'In **codes.js**, write `nudge(m, b, pts, h)`.',
        'Return whichever of m, m − h, m + h gives the smallest lineError (m if tied).',
      ],
      hint: '`let best = m; for (const c of [m - h, m + h]) if (lineError(c, b, pts) < lineError(best, b, pts)) best = c; return best`.',
      solution: `// nudge(m, b, pts, h): try the slope a little each way and
// keep whichever has the lowest error.
function nudge(m, b, pts, h) {
  let best = m
  for (const c of [m - h, m + h]) {
    if (lineError(c, b, pts) < lineError(best, b, pts)) best = c
  }
  return best
}`,
    },
    checks: [
      { call: 'lineError(0, 1, LINE_PTS)', expect: 14, message: 'The flat line: error 14.' },
      { call: 'nudge(0, 1, LINE_PTS, 0.5)', expect: 0.5, message: 'Steeper is better.' },
      { call: '[1, 2, 3, 4].reduce(m => nudge(m, 1, LINE_PTS, 0.5), 0)', expect: 2, message: 'Four nudges from 0 reach the slope 2.' },
      { call: 'nudge(2, 1, LINE_PTS, 0.5)', expect: 2, message: 'At the best slope, it stays.' },
    ],
    tryIt: ['lineError(2, 1, LINE_PTS)', 'nudge(3, 1, LINE_PTS, 0.25)'],
    quiz: [
      { q: 'Why square the misses?', options: ['So misses above and below both count, and big misses count much more', 'To make them smaller', 'Because lines are squares', 'It is a convention only'], answer: 0, why: 'A miss of −2 and one of +2 both add 4; a miss of 6 adds 36.' },
      { q: 'What does "learning" mean here?', options: ['Choosing the open numbers of a rule so its error on examples gets smaller', 'Remembering the examples', 'Writing new code', 'Asking a person'], answer: 0, why: 'The rule\'s shape is written; its numbers are found from the data.' },
      { q: 'Why can a nudge never make the error worse?', options: ['It keeps the current slope unless a candidate is strictly better', 'Errors only fall', 'h is small', 'It can'], answer: 0, why: 'm is one of the three candidates.' },
    ],
    limit: 'Nudging tries both sides and moves a fixed amount. The error itself can say which way is downhill, and how steep.',
  },

  {
    id: 'fcu-12-2-descent', stage: STAGE, num: '12.2', minutes: 40,
    title: 'Gradient descent: follow the slope downhill',
    makes: 'The slope of the error from a small difference, steps taken against it, and the step size too big and too small',
    walk: [
      {"say": "Fix b and draw the error against m: a valley. The **slope** of that curve says which way is uphill. Measure it with a small difference: (error at m + h − error at m − h) / 2h.", "ask": {"kind": "number", "prompt": "With h = 0.1, the error is 10.2 at m + h and 9.8 at m − h. What is the slope?", "answer": 2, "hint": "0.4 / 0.2.", "why": "(10.2 − 9.8) / 0.2 = 2: uphill to the right."}},
      {"say": "Step **against** the slope: m becomes m − rate × slope. Steep, far from the bottom, gives a big step; flat, near the bottom, a small one.", "ask": {"kind": "number", "prompt": "m = 1, rate 0.1, slope 2. What is the new m?", "answer": 0.8, "hint": "1 − 0.1 × 2.", "why": "1 − 0.2 = 0.8: downhill, to the left."}},
      {"say": "The minus sign does the steering.", "ask": {"kind": "choice", "prompt": "The slope is negative. Which way does m move?", "options": ["Up", "Down"], "answer": "Up", "hint": "m − rate × (a negative number).", "why": "Subtracting a negative adds: downhill is to the right. Do the same for b, and the two slopes together are the **gradient**: this is **gradient descent**."}},
      {"say": "The **rate** matters. Too small and it crawls. Too big and each step jumps over the valley to a higher point on the other side.", "ask": {"kind": "choice", "prompt": "The error grows every step. What is wrong?", "options": ["The rate is too big", "The rate is too small"], "answer": "The rate is too big", "hint": "A small rate only makes it slow.", "why": "Each overshoot lands higher than the last, so the numbers fly off."}},
      {"say": "Below you write descentStep and descend, and find the line from the points alone."},
    ],
    board: [
      `Fix b and draw the error against m: a valley. At any m, the **slope** of that curve says which way is uphill and how steeply. Measure it with a small difference: the error at m + h, minus the error at m − h, over 2h. With h tiny this is the curve's slope at m: its **derivative**.

Then step **against** the slope: m becomes m − rate × slope. Steep (far from the bottom) means a big step; flat (near the bottom) a small one. Do the same for b with its own slope. Together the two slopes are the **gradient**, and repeating the step is **gradient descent**, the method that trains nearly every learning program.`,
      `The **rate** (how far to step per unit of slope) matters. Too small and it crawls. Too big and each step jumps over the valley to a higher point on the other side; the error grows every step and the numbers fly off.`,
    ],
    play: { widget: 'descent', say: 'Gradient descent on the four points. Pick a rate, step, and watch the line swing into place while the error curve falls; try 0.3 and watch it explode.' },
    predict: { q: 'At some m the error\'s slope is +6 and the rate is 0.05. Which way does m move, and by how much?', a: 'Against the slope: down, by 0.05 × 6 = 0.3.' },
    pieces: [
      {
        note: 'slopeAt measures a slope by a small difference, for any function. descend runs your step from m = 0, b = 0 and records the error before every step.',
        code: `// slopeAt(f, x): the slope of f at x, by a small difference.
function slopeAt(f, x, h = 1e-5) {
  return (f(x + h) - f(x - h)) / (2 * h)
}

// descend(pts, rate, steps): repeat descentStep from [0, 0].
function descend(pts, rate, steps) {
  let [m, b] = [0, 0]
  const errors = []
  for (let i = 0; i < steps; i++) {
    errors.push(lineError(m, b, pts))
    ;[m, b] = descentStep(m, b, pts, rate)
  }
  return { m, b, errors }
}`,
      },
    ],
    flow: { id: 'descentStep', after: 0, say: 'Step through one descent step: two slopes, two moves.' },
    turn: {
      know: 'The slope for m holds b still: `slopeAt(q => lineError(q, b, pts), m)`. The slope for b holds m still. Each moves by −rate × its slope. Use the old m and b for both slopes.',
      task: 'Write one descent step.',
      needs: [
        'In **codes.js**, write `descentStep(m, b, pts, rate)`.',
        'Return `[newM, newB]`, each moved against its own slope.',
      ],
      hint: '`const gm = slopeAt(q => lineError(q, b, pts), m); const gb = slopeAt(q => lineError(m, q, pts), b); return [m - rate * gm, b - rate * gb]`.',
      solution: `// descentStep(m, b, pts, rate): measure the error's slope
// for m and for b, and step each one downhill.
function descentStep(m, b, pts, rate) {
  const gm = slopeAt(q => lineError(q, b, pts), m)
  const gb = slopeAt(q => lineError(m, q, pts), b)
  return [m - rate * gm, b - rate * gb]
}`,
    },
    checks: [
      { call: `descentStep(0, 0, LINE_PTS, 0.05).map(x => ${r2})`, expect: [0.85, 0.4], message: 'First step from [0, 0].' },
      { call: `(r => [r.m, r.b].map(x => ${r2}))(descend(LINE_PTS, 0.05, 500))`, expect: [2, 1], message: '500 steps find y = 2x + 1.' },
      { call: '(e => e.every((x, i) => i === 0 || x <= e[i - 1]))(descend(LINE_PTS, 0.05, 100).errors)', expect: true, message: 'Rate 0.05: the error falls every step.' },
      { call: '(e => e[19] > e[0])(descend(LINE_PTS, 0.3, 20).errors)', expect: true, message: 'Rate 0.3: the error grows. Too big.' },
    ],
    tryIt: ['descend(LINE_PTS, 0.05, 5).errors', 'slopeAt(x => x * x, 3)'],
    quiz: [
      { q: 'Why step against the slope?', options: ['The slope points uphill, so its opposite goes down the error', 'For speed', 'To be random', 'Slopes are negative'], answer: 0, why: 'A positive slope means more m gives more error: so reduce m.' },
      { q: 'What happens with too big a rate?', options: ['Each step overshoots the bottom to a higher point, and the error grows', 'It is faster', 'Nothing', 'It stops'], answer: 0, why: 'The last check: after 20 steps at 0.3 the error is bigger than at the start.' },
      { q: 'Why do the steps shrink near the bottom?', options: ['The slope flattens there, and the step is rate × slope', 'The rate changes', 'A timer', 'They don\'t'], answer: 0, why: 'At the very bottom the slope is 0, so the step is 0.' },
    ],
    limit: 'A line can only fit straight trends. To decide yes or no ("is this point in the group?") we need a different rule: a neuron.',
  },

  {
    id: 'fcu-12-3-neuron', stage: STAGE, num: '12.3', minutes: 35,
    title: 'A neuron: a weighted vote, and its limit',
    makes: 'A unit that fires above a threshold, a rule that corrects it on each mistake, AND learned and XOR not',
    walk: [
      {"say": "A **neuron** multiplies each input by a **weight**, adds a **bias**, and fires 1 if the total is above 0, else 0. Take weights 1 and 1, bias −1.5.", "ask": {"kind": "number", "prompt": "Inputs 1 and 1: does it fire (1) or not (0)?", "answer": 1, "hint": "1 + 1 − 1.5.", "why": "0.5 is above 0, so it fires."}},
      {"say": "Same neuron, other inputs.", "ask": {"kind": "number", "prompt": "Inputs 1 and 0?", "answer": 0, "hint": "1 + 0 − 1.5.", "why": "−0.5 is not above 0. It fires only when both are 1: this neuron is AND."}},
      {"say": "The **perceptron rule** learns weights from examples: error = wanted − said, and each weight += rate × error × its input (the bias += rate × error). Right answers change nothing.", "ask": {"kind": "number", "prompt": "Weights 0 and 0, input [1, 1], wanted 1 but it said 0, rate 1. What is the new first weight?", "answer": 1, "hint": "Error is 1 − 0.", "why": "0 + 1 × 1 × 1 = 1: the total for this input is pushed up."}},
      {"say": "With two inputs, \"total = 0\" is a line across the plane; the neuron says 1 on one side, 0 on the other. **XOR** is 1 for (0,1) and (1,0) and 0 for (0,0) and (1,1).", "ask": {"kind": "choice", "prompt": "Can one straight line put the two 1s on one side and the two 0s on the other?", "options": ["Yes", "No"], "answer": "No", "hint": "The 1s sit on opposite corners of a square.", "why": "No line does it, so the rule goes round for ever: one neuron can't do XOR."}},
      {"say": "Below you write fire, perceptronStep and the training loop, then watch it learn AND and fail on XOR."},
    ],
    board: [
      `A **neuron** takes inputs, multiplies each by a **weight**, adds a **bias**, and fires (1) if the total is above 0, else stays quiet (0). With two inputs, "total = 0" is a line across the plane: the neuron says 1 on one side and 0 on the other.

The **perceptron rule** learns the weights from examples. Show it an example. If it was right, change nothing. If it said 0 but should have said 1, add the input to the weights (and 1 to the bias), which pushes the total up for inputs like this one; if it said 1 but should have said 0, subtract. In one line: error = wanted − said; weight += rate × error × input.`,
      `For AND and OR the line exists, and the rule finds it in a few passes. For **XOR** (1 when exactly one input is 1) no single line separates the 1s from the 0s, and the rule goes round for ever. One neuron is not enough; that was a real dead end for AI in 1969.`,
    ],
    play: { widget: 'neuron', say: 'The four inputs on a square, and the neuron\'s line. Step through the rule example by example and watch each mistake swing the line. Try XOR.' },
    predict: { q: 'Weights [0, 0], bias 0. Example (1, 1) should give 1. What does the neuron say, and what are the new weights?', a: 'Total 0, not above 0: it says 0. Error 1: weights [1, 1], bias 1.' },
    pieces: [
      {
        note: 'trainPerceptron shows every example once per pass (an epoch), counting the mistakes before each correction.',
        code: `// fire(w, bias, x): 1 if the weighted total is above 0.
function fire(w, bias, x) {
  return w[0] * x[0] + w[1] * x[1] + bias > 0 ? 1 : 0
}

// Each row: [input, the answer wanted].
const AND_ROWS = [[[0, 0], 0], [[0, 1], 0], [[1, 0], 0], [[1, 1], 1]]
const OR_ROWS = [[[0, 0], 0], [[0, 1], 1], [[1, 0], 1], [[1, 1], 1]]
const XOR_ROWS = [[[0, 0], 0], [[0, 1], 1], [[1, 0], 1], [[1, 1], 0]]

// trainPerceptron(rows, epochs): weights from [0, 0], bias 0.
function trainPerceptron(rows, epochs) {
  let w = [0, 0]
  let bias = 0
  const mistakes = []
  for (let e = 0; e < epochs; e++) {
    let count = 0
    for (const [x, want] of rows) {
      if (fire(w, bias, x) !== want) count = count + 1
      ;({ w, bias } = perceptronStep(w, bias, x, want))
    }
    mistakes.push(count)
  }
  return { w, bias, mistakes }
}`,
      },
    ],
    flow: { id: 'perceptron', after: 0, say: 'Step through the rule on one example.' },
    turn: {
      know: 'error = want − fire(w, bias, x): 0 when right, +1 or −1 when wrong. Each weight gains rate × error × its input; the bias gains rate × error.',
      task: 'Write the perceptron rule.',
      needs: [
        'In **codes.js**, write `perceptronStep(w, bias, x, want, rate = 1)`.',
        'Return `{ w, bias }`: new weights and bias, without changing the old array.',
      ],
      hint: '`const err = want - fire(w, bias, x); return { w: [w[0] + rate * err * x[0], w[1] + rate * err * x[1]], bias: bias + rate * err }`.',
      solution: `// perceptronStep(w, bias, x, want, rate): if wrong, move the
// weights toward (or away from) this input.
function perceptronStep(w, bias, x, want, rate = 1) {
  const err = want - fire(w, bias, x)
  return {
    w: [w[0] + rate * err * x[0], w[1] + rate * err * x[1]],
    bias: bias + rate * err,
  }
}`,
    },
    checks: [
      { call: 'perceptronStep([0, 0], 0, [1, 1], 1)', expect: { w: [1, 1], bias: 1 }, message: 'Said 0, wanted 1: add.' },
      { call: 'perceptronStep([1, 1], 1, [0, 0], 0)', expect: { w: [1, 1], bias: 0 }, message: 'Said 1, wanted 0: subtract (the inputs are 0, so only the bias moves).' },
      { call: 'trainPerceptron(AND_ROWS, 10).mistakes', expect: [1, 3, 3, 2, 1, 0, 0, 0, 0, 0], message: 'AND: no mistakes from the sixth pass.' },
      { call: 'AND_ROWS.every(([x, y]) => (t => fire(t.w, t.bias, x))(trainPerceptron(AND_ROWS, 10)) === y)', expect: true, message: 'The trained neuron computes AND.' },
      { call: 'trainPerceptron(XOR_ROWS, 50).mistakes.includes(0)', expect: false, message: 'XOR: never a clean pass in 50.' },
    ],
    tryIt: ['trainPerceptron(OR_ROWS, 6)', 'trainPerceptron(XOR_ROWS, 6).mistakes'],
    quiz: [
      { q: 'What does a two-input neuron draw on the plane?', options: ['A line: 1 on one side, 0 on the other', 'A circle', 'Any shape', 'A point'], answer: 0, why: 'w0·x0 + w1·x1 + bias = 0 is the equation of a line.' },
      { q: 'Why can\'t one neuron learn XOR?', options: ['No straight line separates (0,1) and (1,0) from (0,0) and (1,1)', 'Too few passes', 'The rate is wrong', 'It can'], answer: 0, why: 'The 1s sit on one diagonal and the 0s on the other.' },
      { q: 'When does the rule change nothing?', options: ['When the neuron was already right: error 0', 'Every other time', 'On the last pass', 'Never'], answer: 0, why: 'Every change is multiplied by the error.' },
    ],
    limit: 'Two neurons each draw a line; a third combining them can cut out a strip, which is what XOR needs. But how do you correct neurons whose outputs nobody sees?',
  },

  {
    id: 'fcu-12-4-backprop', stage: STAGE, num: '12.4', minutes: 45,
    title: 'Two layers and backpropagation',
    makes: 'A 2-2-1 network, its blame passed backwards by the chain rule, and XOR learned',
    walk: [
      {"say": "Swap the hard threshold for a smooth one, the **sigmoid**, s(z) = 1 / (1 + e^−z), which slides from 0 to 1.", "ask": {"kind": "number", "prompt": "What is s(0)?", "answer": 0.5, "hint": "e^0 = 1.", "why": "1 / (1 + 1) = 0.5: halfway."}},
      {"say": "Smooth means every weight has a slope, so gradient descent works. The sigmoid's own slope is s · (1 − s).", "ask": {"kind": "number", "prompt": "What is its slope where s = 0.5?", "answer": 0.25, "hint": "0.5 × 0.5.", "why": "0.25, the steepest it ever gets."}},
      {"say": "The **chain rule**: if a changes b and b changes c, then a's effect on c is the two effects multiplied.", "ask": {"kind": "number", "prompt": "b grows 3 per unit of a, and c grows 2 per unit of b. How much does c grow per unit of a?", "answer": 6, "hint": "Multiply.", "why": "3 × 2 = 6."}},
      {"say": "Two hidden neurons feed one output. The output's blame is dOut = (out − want) × out(1 − out); each hidden neuron's blame is dOut × its weight to the output. Blame flows backwards: **backpropagation**.", "ask": {"kind": "number", "prompt": "out = 0.8, want = 1. What is dOut?", "answer": -0.032, "within": 0.0005, "hint": "(−0.2) × 0.8 × 0.2.", "why": "−0.2 × 0.16 = −0.032. Negative: the weights into the output should grow."}},
      {"say": "Backpropagation gives exactly the slopes 12.2 measured with small differences, but for every weight at once in one backward pass. Below you write it, and one check compares the two."},
    ],
    board: [
      `Swap the hard threshold for a smooth one, the **sigmoid**: s(z) = 1 / (1 + e^−z), which slides from 0 to 1. Smooth means every weight has a slope, so gradient descent (12.2) works. Its own slope is neat: s · (1 − s).

The network: two **hidden** neurons read the inputs; one **output** neuron reads the hidden ones. Error for one example: (out − want)² / 2. Now pass the blame backwards, multiplying slopes as you go (the **chain rule**: if a changes b and b changes c, then a's effect on c is the two effects multiplied):
- **output blame** dOut = (out − want) × out(1 − out)
- each output weight v[j] moves by −rate × dOut × h[j] (the hidden value it carried)
- **hidden blame** dH[j] = dOut × v[j] × h[j](1 − h[j]), using v[j] **before** it was changed
- each hidden weight w[j][i] moves by −rate × dH[j] × x[i]`,
      `This is **backpropagation**. It gives exactly the slopes 12.2 measured by small differences, but all at once, for every weight, in one backward pass. One check compares the two.`,
    ],
    play: { widget: 'backprop', say: 'The network drawn with every weight. Step a forward pass, then the backward pass, number by number; then train and watch the four XOR outputs separate. Try a seed that gets stuck.' },
    predict: { q: 'out = 0.6, want = 1. What is dOut? Will the output bias go up or down?', a: 'dOut = (0.6 − 1) × 0.6 × 0.4 = −0.096. The bias moves by −rate × dOut: up, pushing out toward 1.' },
    pieces: [
      {
        note: 'seededRandom gives repeatable numbers in [0, 1) from the 8.2 generator; makeNet uses it for starting weights between −1 and 1. lossAt is the error backprop reduces.',
        code: `// seededRandom(seed): a function giving numbers in [0, 1).
function seededRandom(seed) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function sigmoid(z) { return 1 / (1 + Math.exp(-z)) }

// makeNet(seed): w[j] = hidden neuron j's two weights, wb its
// bias; v = the output's weights, vb its bias.
function makeNet(seed) {
  const r = seededRandom(seed)
  const u = () => Math.round((r() * 2 - 1) * 100) / 100
  return {
    w: [[u(), u()], [u(), u()]], wb: [u(), u()],
    v: [u(), u()], vb: u(),
  }
}

// forward(net, x): the hidden values and the output.
function forward(net, x) {
  const h = net.w.map((row, j) =>
    sigmoid(row[0] * x[0] + row[1] * x[1] + net.wb[j]))
  const out = sigmoid(net.v[0] * h[0] + net.v[1] * h[1] + net.vb)
  return { h, out }
}

// lossAt(net, x, want): this example's error.
function lossAt(net, x, want) {
  const d = forward(net, x).out - want
  return d * d / 2
}

// trainNet(net, rows, rate, epochs): backprop on every row.
function trainNet(net, rows, rate, epochs) {
  for (let e = 0; e < epochs; e++) {
    for (const [x, want] of rows) backprop(net, x, want, rate)
  }
  return net
}`,
      },
    ],
    flow: { id: 'backprop', after: 0, say: 'Step through forward, then the blame flowing back.' },
    turn: {
      know: 'Run forward first. Work out dOut, then both dH[j] using the old v. Then change v, vb, w and wb on net itself (this function changes the network and returns it).',
      task: 'Write backpropagation.',
      needs: [
        'In **codes.js**, write `backprop(net, x, want, rate)`.',
        'Compute dOut and dH as on the board, update every weight and bias of net, and return net.',
      ],
      hint: '`const { h, out } = forward(net, x); const dOut = (out - want) * out * (1 - out); const dH = h.map((hj, j) => dOut * net.v[j] * hj * (1 - hj))`; then `net.v = net.v.map((vj, j) => vj - rate * dOut * h[j])`, and the same pattern for vb, w, wb.',
      solution: `// backprop(net, x, want, rate): one step of gradient descent
// on this example, the slopes found by the chain rule.
function backprop(net, x, want, rate) {
  const { h, out } = forward(net, x)
  const dOut = (out - want) * out * (1 - out)
  // hidden blame uses the output weights before they change
  const dH = h.map((hj, j) => dOut * net.v[j] * hj * (1 - hj))
  net.v = net.v.map((vj, j) => vj - rate * dOut * h[j])
  net.vb = net.vb - rate * dOut
  net.w = net.w.map((row, j) =>
    row.map((wji, i) => wji - rate * dH[j] * x[i]))
  net.wb = net.wb.map((bj, j) => bj - rate * dH[j])
  return net
}`,
    },
    checks: [
      { call: '(n => lossAt(backprop(structuredClone(n), [1, 0], 1, 1), [1, 0], 1) < lossAt(n, [1, 0], 1))(makeNet(1))', expect: true, message: 'One step lowers this example\'s error.' },
      { call: '(n => Math.abs(n.vb - backprop(structuredClone(n), [1, 0], 1, 1).vb - slopeAt(q => lossAt({ ...n, vb: q }, [1, 0], 1), n.vb)) < 1e-6)(makeNet(1))', expect: true, message: 'The output bias moves by exactly the measured slope.' },
      { call: '(n => Math.abs(n.w[0][0] - backprop(structuredClone(n), [1, 0], 1, 1).w[0][0] - slopeAt(q => lossAt({ ...n, w: [[q, n.w[0][1]], n.w[1]] }, [1, 0], 1), n.w[0][0])) < 1e-6)(makeNet(1))', expect: true, message: 'A hidden weight too: the chain rule agrees with the small difference.' },
      { call: '(n => XOR_ROWS.map(([x]) => Math.round(forward(n, x).out)))(trainNet(makeNet(1), XOR_ROWS, 2, 3000))', expect: [0, 1, 1, 0], message: 'Seed 1: XOR learned.' },
      { call: '(n => XOR_ROWS.map(([x]) => Math.round(forward(n, x).out)))(trainNet(makeNet(4), XOR_ROWS, 2, 3000))', expect: [0, 1, 0, 0], message: 'Seed 4: stuck in a dip that isn\'t the bottom.' },
    ],
    tryIt: ['makeNet(1)', 'forward(makeNet(1), [1, 0])'],
    quiz: [
      { q: 'Why replace the threshold with a sigmoid?', options: ['It is smooth, so every weight has a slope to descend', 'It is faster', 'It gives exact 0 and 1', 'Tradition'], answer: 0, why: 'A step function is flat almost everywhere: slope 0, nothing to follow.' },
      { q: 'What does the chain rule do here?', options: ['Multiplies slopes along the path from a weight to the error', 'Adds the weights', 'Chains networks', 'Sorts the neurons'], answer: 0, why: 'A hidden weight changes h, h changes out, out changes the error: multiply the three effects.' },
      { q: 'Why can seed 4 fail while seed 1 succeeds?', options: ['Descent goes downhill from where it starts, and can settle in a dip that isn\'t the lowest', 'Seed 4 is broken', 'Random numbers', 'XOR is impossible'], answer: 0, why: 'Same rule, different start, different valley.' },
    ],
    limit: 'Scoring well on the examples you trained on is not the goal: the goal is new examples. A program can score perfectly and still have learned nothing.',
  },

  {
    id: 'fcu-12-5-overfit', stage: STAGE, num: '12.5', minutes: 35,
    title: 'Overfitting: memorising is not learning',
    makes: 'Nearest-neighbour classifiers, a train/test split, and the memoriser caught out',
    walk: [
      {"say": "Take points from two overlapping clouds, labelled 0 or 1. Keep half to **train** on and hide half to **test** on: the test half stands for new data.", "ask": {"kind": "choice", "prompt": "Why hide the test half?", "options": ["It stands for data the model has never seen", "To make training faster"], "answer": "It stands for data the model has never seen", "hint": "What will the model meet once it's used?", "why": "A model is used on new points, so it must be measured on points it never saw."}},
      {"say": "A **k-nearest-neighbour** model keeps the training points; for a new point it finds the k closest and takes the majority label.", "ask": {"kind": "number", "prompt": "k = 3 and the nearest labels are 1, 1, 0. What does it answer?", "answer": 1, "hint": "Majority.", "why": "Two votes to one: 1."}},
      {"say": "With k = 1, asked about a training point, its nearest neighbour is that very point.", "ask": {"kind": "choice", "prompt": "What score does k = 1 get on its own training points?", "options": ["100%", "About 50%"], "answer": "100%", "hint": "It copies the point itself.", "why": "It copies itself, so it is always right there. But it also copies every stray point in the wrong cloud, and does worse on the test half: **overfitting**."}},
      {"say": "A larger k averages the noise away: lower on training, higher on test.", "ask": {"kind": "choice", "prompt": "Which score says how well it learned?", "options": ["The test score", "The training score"], "answer": "The test score", "hint": "Training says how well it remembers.", "why": "Only data it never saw shows whether it learned the pattern rather than the points."}},
      {"say": "Below you write knn and scoreOf and find the k that does best on unseen points."},
    ],
    board: [
      `Take points from two overlapping clouds, each labelled 0 or 1. Keep half to **train** on and hide half to **test** on later: the test half stands for the new data the model will meet.

A **k-nearest-neighbour** model keeps the training points and, for a new point, finds the k closest and takes the majority label. With k = 1 it copies its single nearest neighbour: on training points that neighbour is the point itself, so it scores 100% there. But it also copies every stray point that landed in the other cloud: on the test half it does worse. That is **overfitting**: fitting the noise. A larger k averages the noise away and does better on new data, while scoring lower on its own training data.`,
      `So **always measure on data the model never saw.** The training score says how well it remembers; only the test score says how well it learned.`,
    ],
    play: { widget: 'overfit', say: 'Training points filled, test points hollow; the background shows what knn would answer everywhere. Change k: at 1 the regions grow islands around stray points.' },
    predict: { q: 'With k = 1, why is the training score always 100%?', a: 'Each training point\'s nearest neighbour is itself (distance 0), so it always answers with its own label.' },
    pieces: [
      {
        note: 'makeClusters draws points around (−2, −1) for label 0 and (2, 1) for label 1, alternating; spread sets how much they overlap. scoreOf is the fraction answered right. OVERLAP is 200 points that overlap a lot.',
        code: `// makeClusters(seed, n, spread): n labelled points.
function makeClusters(seed, n, spread) {
  const r = seededRandom(seed)
  const wobble = () => (r() + r() + r() - 1.5) * spread
  const rows = []
  for (let i = 0; i < n; i++) {
    const label = i % 2
    const [cx, cy] = label ? [2, 1] : [-2, -1]
    const x = Math.round((cx + wobble()) * 100) / 100
    const y = Math.round((cy + wobble()) * 100) / 100
    rows.push([[x, y], label])
  }
  return rows
}

// scoreOf(model, rows): the fraction model gets right.
function scoreOf(model, rows) {
  let right = 0
  for (const [x, label] of rows) if (model(x) === label) right++
  return right / rows.length
}

const OVERLAP = makeClusters(7, 200, 5)`,
      },
    ],
    flow: { id: 'knn', after: 0, say: 'Step through one prediction: distances, the k nearest, the vote.' },
    turn: {
      know: 'Return a function of a point x. Inside: list `[distance, label]` for every training row (`Math.hypot(dx, dy)`), sort by distance, keep the first k, and answer 1 if more than half of them are 1, else 0.',
      task: 'Write k-nearest-neighbours.',
      needs: [
        'In **codes.js**, write `knn(train, k)`, returning a model: a function from a point to 0 or 1.',
        'The model answers the majority label of the k nearest training points (ties give 0).',
      ],
      hint: '`return x => { const near = train.map(([p, label]) => [Math.hypot(p[0] - x[0], p[1] - x[1]), label]).sort((a, b) => a[0] - b[0]).slice(0, k); const ones = near.filter(n => n[1] === 1).length; return ones * 2 > k ? 1 : 0 }`.',
      solution: `// knn(train, k): a model answering the majority label of the
// k training points nearest to x.
function knn(train, k) {
  return x => {
    const dist = p => Math.hypot(p[0] - x[0], p[1] - x[1])
    const near = train
      .map(([p, label]) => [dist(p), label])
      .sort((a, b) => a[0] - b[0])
      .slice(0, k)
    const ones = near.filter(n => n[1] === 1).length
    return ones * 2 > k ? 1 : 0
  }
}`,
    },
    checks: [
      { call: 'knn([[[0, 0], 0], [[5, 5], 1]], 1)([4, 4])', expect: 1, message: 'Nearest to (5, 5).' },
      { call: 'knn([[[0, 0], 0], [[1, 1], 1], [[5, 5], 1]], 3)([0, 0])', expect: 1, message: 'k = 3: two of three say 1.' },
      { call: `scoreOf(knn(${TRAIN}, 1), ${TRAIN})`, expect: 1, message: 'k = 1 on its own training points: perfect.' },
      { call: `scoreOf(knn(${TRAIN}, 1), ${TEST})`, expect: 0.74, message: 'k = 1 on new points: 74%.' },
      { call: `scoreOf(knn(${TRAIN}, 15), ${TEST})`, expect: 0.81, message: 'k = 15 on new points: 81%, better.' },
    ],
    tryIt: [`[1, 3, 7, 15, 31].map(k => scoreOf(knn(${TRAIN}, k), ${TEST}))`, 'OVERLAP.slice(0, 4)'],
    quiz: [
      { q: 'What is overfitting?', options: ['Fitting the noise in the training data, so new data does worse', 'Training too little', 'A model too simple', 'Using too much data'], answer: 0, why: 'k = 1: perfect on training, 74% on test.' },
      { q: 'Why hide a test half?', options: ['It stands for new data; only it shows whether the model learned', 'To save time', 'To train twice', 'It is not needed'], answer: 0, why: 'A model can always score perfectly on data it has memorised.' },
      { q: 'Why does a larger k help here?', options: ['A vote over many neighbours outweighs the odd stray point', 'Larger is always better', 'It is faster', 'It memorises more'], answer: 0, why: 'Too large and it blurs the real boundary too; k is chosen by the test score.' },
    ],
    limit: 'The last test: train a model on half the points and prove it on the half it never saw.',
  },

  {
    id: 'fcu-12-6-gate', stage: STAGE, num: '12.6', minutes: 40,
    title: 'Gate: a classifier proven on unseen points',
    makes: 'A sigmoid neuron trained by gradient descent, scoring above 95% on held-out data',
    walk: [
      {"say": "The gate model is one sigmoid neuron: p = s(w·x + b), the chance that point x has label 1; answer 1 when p > 0.5.", "ask": {"kind": "number", "prompt": "w = [1, 1], b = 0, x = [0, 0]. What is p?", "answer": 0.5, "hint": "The total is 0.", "why": "s(0) = 0.5: undecided."}},
      {"say": "Train by gradient descent one example at a time. With **log loss** as the error, each weight's slope is just (p − label) × its input, so w[i] = w[i] − rate × (p − label) × x[i], and b = b − rate × (p − label).", "ask": {"kind": "number", "prompt": "w[0] = 0, rate 0.1, p = 0.5, label 0, x[0] = 2. What is the new w[0]?", "answer": -0.1, "hint": "0 − 0.1 × 0.5 × 2.", "why": "0 − 0.1 = −0.1: it pushes p down for points like this."}},
      {"say": "The size of p − label sets how far it moves.", "ask": {"kind": "choice", "prompt": "Which example moves the weights most?", "options": ["Confident and wrong (p near 1, label 0)", "Already right (p near 0, label 0)"], "answer": "Confident and wrong (p near 1, label 0)", "hint": "Look at p − label.", "why": "p − label is near 1 for confident-and-wrong and near 0 for already right, which barely moves anything."}},
      {"say": "Below you write trainLogistic and classifier, train on 100 points, and score above 95% on the 100 it never saw."},
    ],
    board: [
      `Put the pieces together. The model is one sigmoid neuron (12.4's output unit, without a hidden layer): p = sigmoid(w·x + b), the chance that point x has label 1; answer 1 when p > 0.5. Train it by gradient descent, one example at a time. For this neuron the slope works out short: with the right error measure (**log loss**, which punishes confident wrong answers hard), each weight's slope is just (p − label) × its input. So:

w[i] = w[i] − rate × (p − label) × x[i], and b = b − rate × (p − label).

Too-confident-and-wrong examples (p near 1, label 0) move the weights most; ones already right barely move them. The gate: train on half of 200 points from two clouds and score above 95% on the other half.`,
    ],
    play: { widget: 'classify', say: 'Training points filled, test points hollow. Step pass by pass and watch the boundary line turn into place; the scores update for both halves.' },
    predict: { q: 'p = 0.9 for a point labelled 0, input x = [2, 1], rate 0.1. How do the weights move?', a: 'p − label = 0.9. w moves by −0.1 × 0.9 × [2, 1] = [−0.18, −0.09]; b by −0.09. The next p for this point is lower.' },
    pieces: [
      {
        note: 'probability and classifier turn trained numbers into answers. CLEAR is 200 points from two clouds that barely overlap; its first half trains, the second half tests.',
        code: `// probability(model, x): the neuron's chance that x is a 1.
function probability(model, x) {
  const [w0, w1] = model.w
  return sigmoid(w0 * x[0] + w1 * x[1] + model.b)
}

// classifier(model): answer 1 when the chance is over a half.
function classifier(model) {
  return x => (probability(model, x) > 0.5 ? 1 : 0)
}

const CLEAR = makeClusters(11, 200, 2)`,
      },
    ],
    flow: { id: 'logistic', after: 0, say: 'Step through one training example: predict, compare, move.' },
    turn: {
      know: 'Start with w = [0, 0] and b = 0. For each pass, for each [x, label]: p = probability({ w, b }, x), then move w and b by the rule on the board. Return `{ w, b }`.',
      task: 'Write the training loop.',
      needs: [
        'In **codes.js**, write `trainLogistic(rows, rate, epochs)`.',
        'Starting from zero, apply the update for every row, for every epoch, and return `{ w, b }`.',
      ],
      hint: '`let w = [0, 0], b = 0; for (let e = 0; e < epochs; e++) for (const [x, label] of rows) { const g = probability({ w, b }, x) - label; w = [w[0] - rate * g * x[0], w[1] - rate * g * x[1]]; b = b - rate * g }; return { w, b }`.',
      solution: `// trainLogistic(rows, rate, epochs): gradient descent on one
// sigmoid neuron; each weight's slope is (p - label) × input.
function trainLogistic(rows, rate, epochs) {
  let w = [0, 0]
  let b = 0
  for (let e = 0; e < epochs; e++) {
    for (const [x, label] of rows) {
      const g = probability({ w, b }, x) - label
      w = [w[0] - rate * g * x[0], w[1] - rate * g * x[1]]
      b = b - rate * g
    }
  }
  return { w, b }
}`,
    },
    checks: [
      { call: '(m => [m.w, m.b].flat().map(x => Math.round(x * 1000) / 1000))(trainLogistic([[[2, 1], 0]], 0.1, 1))', expect: [-0.1, -0.05, -0.05], message: 'One example labelled 0, from p = 0.5.' },
      { call: 'scoreOf(classifier(trainLogistic(CLEAR.slice(0, 100), 0.1, 50)), CLEAR.slice(100)) > 0.95', expect: true, message: 'Above 95% on the 100 points it never saw.' },
      { call: 'scoreOf(classifier(trainLogistic(CLEAR.slice(0, 100), 0.1, 50)), CLEAR.slice(100))', expect: 0.98, message: 'Trained with rate 0.1 for 50 passes, it gets 98 of the 100 unseen points right.' },
      { call: 'probability(trainLogistic(CLEAR.slice(0, 100), 0.1, 50), [2, 1]) > 0.9', expect: true, message: 'Confident at the centre of the 1s.' },
    ],
    tryIt: ['trainLogistic(CLEAR.slice(0, 100), 0.1, 50)', 'scoreOf(classifier(trainLogistic(OVERLAP.slice(0, 100), 0.1, 50)), OVERLAP.slice(100))'],
    quiz: [
      { q: 'Why test on the second half only?', options: ['The model never saw it, so the score measures learning, not memory', 'It is smaller', 'The first half is wrong', 'Habit'], answer: 0, why: '12.5: training scores can lie.' },
      { q: 'Which examples move the weights most?', options: ['Confident wrong ones: p far from the label', 'Correct ones', 'The first one', 'All equally'], answer: 0, why: 'The step is proportional to p − label.' },
      { q: 'What did this stage build?', options: ['Errors, gradient descent, neurons, backpropagation, and honest testing on unseen data', 'A database', 'A compiler', 'A network protocol'], answer: 0, why: 'The core of how machines learn from examples, in plain numbers.' },
    ],
    limit: 'Every program so far ran on its own. The next stage builds things people use: interfaces, files saved and loaded, and whole products.',
  },
]
