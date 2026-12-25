// Flow charts for stage 12 (learning), in the form described in flows.js.
import { loopChart } from './flows7.js'

const r4 = x => Math.round(x * 1e4) / 1e4
const PTS = [[0, 1], [1, 3], [2, 5], [3, 7]]
const err = (m, b) => PTS.reduce((s, [x, y]) => s + (m * x + b - y) ** 2, 0) / PTS.length
const sig = z => 1 / (1 + Math.exp(-z))

/** A straight chart of boxes; a diamond may branch right to an exit box. */
function chain(title, items) {
  const blocks = {}, edges = {}
  let y = 10, prev = null
  items.forEach((it, i) => {
    if (it.diamond) {
      blocks[it.id] = { kind: 'check', diamond: [220, y + 26, 120, 26], text: it.text }
      blocks[it.exit.id] = { kind: it.exit.kind ?? 'refuse', box: [356, y + 8, 120, 36], text: it.exit.text }
      edges[`x${i}`] = { points: [[340, y + 26], [356, y + 26]], label: 'yes', at: [338, y + 16] }
      if (prev) edges[`e${i}`] = { points: [[220, prev], [220, y]], ...(it.after ? { label: it.after, at: [228, prev + 14] } : {}) }
      prev = y + 52
      y += 80
    } else {
      blocks[it.id] = { kind: it.kind ?? 'data', box: [90, y, 260, 40], text: it.text }
      if (prev) edges[`e${i}`] = { points: [[220, prev], [220, y]], ...(it.after ? { label: it.after, at: [228, prev + 14] } : {}) }
      prev = y + 40
      y += 64
    }
  })
  return { title, width: 480, height: y, blocks, edges }
}

const nudge = {
  ...loopChart('nudge(m, b, pts, h)', 'best = m', 'another candidate\nm − h, m + h?', [
    { id: 'cmp', text: 'is its error below\nthe error of best?' },
    { id: 'keep', text: 'if so, best = candidate' },
  ], 'return best'),
  examples: [{ label: 'm = 0, h = 0.5', input: [0, 0.5] }, { label: 'm = 3, h = 0.25', input: [3, 0.25] }, { label: 'm = 2 (best)', input: [2, 0.5] }],
  trace([m, h]) {
    let best = m, via = 'a'
    const frames = [{ at: 'init', via: null, vars: { best: m, 'error(best)': r4(err(m, 1)) }, say: `Start with m = ${m}: error ${r4(err(m, 1))}.` }]
    for (const c of [m - h, m + h]) {
      frames.push({ at: 'cond', via, vars: { candidate: c }, say: `Try ${c}.` })
      const better = err(c, 1) < err(best, 1)
      frames.push({ at: 'cmp', via: 'y', vars: { 'error(candidate)': r4(err(c, 1)), 'error(best)': r4(err(best, 1)) }, say: better ? `${r4(err(c, 1))} is lower.` : `${r4(err(c, 1))} is not lower.` })
      if (better) best = c
      frames.push({ at: 'keep', via: 'e0', vars: { best }, say: better ? `best = ${c}.` : `best stays ${best}.` })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'Both candidates tried.' })
    frames.push({ at: 'done', via: 'n', vars: { result: best }, say: best === m ? 'Neither side was better: this slope is a bottom.' : `Moved to ${best}.` })
    return frames
  },
}

const descentStep = {
  ...chain('descentStep(m, b, pts, rate)', [
    { id: 'gm', text: 'gm = slope of error in m\n(b held still)' },
    { id: 'gb', text: 'gb = slope of error in b\n(m held still)' },
    { id: 'move', text: 'm − rate × gm\nb − rate × gb' },
    { id: 'out', kind: 'done', text: 'return [new m, new b]' },
  ]),
  examples: [{ label: 'from [0, 0], rate 0.05', input: [0, 0, 0.05] }, { label: 'from [1.5, 0.5], rate 0.05', input: [1.5, 0.5, 0.05] }, { label: 'from [0, 0], rate 0.3', input: [0, 0, 0.3] }],
  trace([m, b, rate]) {
    const h = 1e-5
    const gm = (err(m + h, b) - err(m - h, b)) / (2 * h), gb = (err(m, b + h) - err(m, b - h)) / (2 * h)
    return [
      { at: 'gm', via: null, vars: { 'error(m + h)': r4(err(m + h, b)), 'error(m − h)': r4(err(m - h, b)), gm: r4(gm) }, say: `The error rises ${r4(gm)} per unit of m${gm < 0 ? ': negative, so more m is downhill' : ''}.` },
      { at: 'gb', via: 'e1', vars: { gb: r4(gb) }, say: `And ${r4(gb)} per unit of b.` },
      { at: 'move', via: 'e2', vars: { m: r4(m - rate * gm), b: r4(b - rate * gb) }, say: `m moves by ${r4(-rate * gm)}, b by ${r4(-rate * gb)}.` },
      { at: 'out', via: 'e3', vars: { 'error before': r4(err(m, b)), 'error after': r4(err(m - rate * gm, b - rate * gb)) }, say: err(m - rate * gm, b - rate * gb) < err(m, b) ? 'The error fell.' : 'The error rose: the step overshot. The rate is too big.' },
    ]
  },
}

const perceptron = {
  ...chain('perceptronStep(w, bias, x, want)', [
    { id: 'total', text: 'total = w·x + bias' },
    { id: 'said', text: 'said = total > 0 ? 1 : 0' },
    { id: 'right', text: 'error = want − said\nis it 0?', diamond: true, exit: { id: 'same', kind: 'done', text: 'right: no\nchange' } },
    { id: 'move', text: 'w += error × x\nbias += error', after: 'no' },
    { id: 'out', kind: 'done', text: 'return { w, bias }' },
  ]),
  examples: [{ label: '[0,0], (1,1) wants 1', input: [[0, 0], 0, [1, 1], 1] }, { label: '[1,1] b1, (0,0) wants 0', input: [[1, 1], 1, [0, 0], 0] }, { label: '[2,1] b−2, (1,1) wants 1', input: [[2, 1], -2, [1, 1], 1] }],
  trace([w, bias, x, want]) {
    const total = w[0] * x[0] + w[1] * x[1] + bias, said = total > 0 ? 1 : 0, e = want - said
    const frames = [
      { at: 'total', via: null, vars: { total }, say: `${w[0]}×${x[0]} + ${w[1]}×${x[1]} + ${bias} = ${total}.` },
      { at: 'said', via: 'e1', vars: { said }, say: total > 0 ? 'Above 0: fires.' : 'Not above 0: quiet.' },
      { at: 'right', via: 'e2', vars: { error: e }, say: e === 0 ? 'It said what was wanted.' : `Wanted ${want}, said ${said}.` },
    ]
    if (e === 0) { frames.push({ at: 'same', via: 'x2', vars: {}, say: 'Nothing to correct.' }); return frames }
    const nw = [w[0] + e * x[0], w[1] + e * x[1]]
    frames.push({ at: 'move', via: 'e3', vars: { w: `[${nw}]`, bias: bias + e }, say: e > 0 ? 'Add the input: inputs like this now give a bigger total.' : 'Subtract the input: inputs like this now give a smaller total.' })
    frames.push({ at: 'out', via: 'e4', vars: { 'new total': nw[0] * x[0] + nw[1] * x[1] + bias + e }, say: 'One correction, possibly not enough yet.' })
    return frames
  },
}

const backprop = {
  ...chain('backprop(net, x, want, rate)', [
    { id: 'fwd', text: 'forward: h[0], h[1], out' },
    { id: 'dout', text: 'dOut = (out − want)\n× out × (1 − out)' },
    { id: 'dh', text: 'dH[j] = dOut × v[j]\n× h[j] × (1 − h[j])' },
    { id: 'outw', text: 'v[j] −= rate × dOut × h[j]\nvb −= rate × dOut' },
    { id: 'hidw', text: 'w[j][i] −= rate × dH[j] × x[i]\nwb[j] −= rate × dH[j]' },
    { id: 'out', kind: 'done', text: 'return net' },
  ]),
  examples: [{ label: 'seed 1, x = (1, 0), want 1', input: [[1, 0], 1] }, { label: 'seed 1, x = (1, 1), want 0', input: [[1, 1], 0] }],
  trace([x, want]) {
    const net = { w: [[-1, -0.74], [0.51, -0.08]], wb: [0.07, -0.56], v: [-0.91, 0.36], vb: 0.36 } // makeNet(1)
    const rate = 1
    const h = net.w.map((row, j) => sig(row[0] * x[0] + row[1] * x[1] + net.wb[j]))
    const out = sig(net.v[0] * h[0] + net.v[1] * h[1] + net.vb)
    const dOut = (out - want) * out * (1 - out)
    const dH = h.map((hj, j) => dOut * net.v[j] * hj * (1 - hj))
    return [
      { at: 'fwd', via: null, vars: { h0: r4(h[0]), h1: r4(h[1]), out: r4(out), error: r4((out - want) ** 2 / 2) }, say: `Forward: the network says ${r4(out)}; wanted ${want}.` },
      { at: 'dout', via: 'e1', vars: { dOut: r4(dOut) }, say: `(${r4(out)} − ${want}) × ${r4(out)} × ${r4(1 - out)} = ${r4(dOut)}: the output's blame.` },
      { at: 'dh', via: 'e2', vars: { dH0: r4(dH[0]), dH1: r4(dH[1]) }, say: `Each hidden neuron gets the blame through its output weight (${net.v.join(', ')}) and its own slope.` },
      { at: 'outw', via: 'e3', vars: { v: `[${net.v.map((vj, j) => r4(vj - rate * dOut * h[j]))}]`, vb: r4(net.vb - rate * dOut) }, say: 'Each output weight moves by the blame times the value it carried.' },
      { at: 'hidw', via: 'e4', vars: { 'w[0]': `[${net.w[0].map((q, i) => r4(q - rate * dH[0] * x[i]))}]`, 'w[1]': `[${net.w[1].map((q, i) => r4(q - rate * dH[1] * x[i]))}]` }, say: `A weight from an input of 0 doesn't move: it played no part.` },
      { at: 'out', via: 'e5', vars: {}, say: 'Every weight moved downhill on this example\'s error.' },
    ]
  },
}

const knn = {
  ...chain('knn(train, k)(x)', [
    { id: 'dist', text: 'distance from x to every\ntraining point' },
    { id: 'sort', text: 'sort nearest first,\nkeep the first k' },
    { id: 'vote', text: 'count the 1s among them' },
    { id: 'maj', text: 'more than half?', diamond: true, exit: { id: 'one', kind: 'done', text: 'answer 1' } },
    { id: 'zero', kind: 'done', text: 'answer 0', after: 'no' },
  ]),
  examples: [{ label: 'x = (0.5, 0.5), k = 1', input: [[0.5, 0.5], 1] }, { label: 'x = (0.5, 0.5), k = 3', input: [[0.5, 0.5], 3] }, { label: 'x = (0.5, 0.5), k = 5', input: [[0.5, 0.5], 5] }],
  trace([x, k]) {
    const train = [[[0, 0], 0], [[1, 1], 1], [[0.6, 0.4], 1], [[-1, 0], 0], [[2, 2], 1], [[0, 1], 0]]
    const d = train.map(([p, l]) => [Math.round(Math.hypot(p[0] - x[0], p[1] - x[1]) * 100) / 100, l, p])
    const near = [...d].sort((a, b) => a[0] - b[0]).slice(0, k)
    const ones = near.filter(n => n[1] === 1).length
    const frames = [
      { at: 'dist', via: null, vars: Object.fromEntries(d.map(([dd, l, p]) => [`(${p}) label ${l}`, dd])), say: 'Six training points; the distance to each.' },
      { at: 'sort', via: 'e1', vars: { nearest: near.map(n => `(${n[2]})`).join(' ') }, say: `The ${k} nearest.` },
      { at: 'vote', via: 'e2', vars: { ones, of: k }, say: `${ones} of them say 1.` },
      { at: 'maj', via: 'e3', vars: {}, say: ones * 2 > k ? 'A majority.' : 'Not a majority.' },
    ]
    frames.push(ones * 2 > k ? { at: 'one', via: 'x3', vars: { answer: 1 }, say: k === 1 ? 'k = 1 copies the single nearest point, stray or not.' : 'The vote says 1.' } : { at: 'zero', via: 'e4', vars: { answer: 0 }, say: 'The vote says 0: more neighbours outvoted the nearest.' })
    return frames
  },
}

const logistic = {
  ...loopChart('trainLogistic(rows, rate, epochs)', 'w = [0, 0], b = 0', 'another row\n(this pass)?', [
    { id: 'p', text: 'p = sigmoid(w·x + b)' },
    { id: 'g', text: 'g = p − label' },
    { id: 'move', text: 'w −= rate × g × x\nb −= rate × g' },
  ], 'next pass, or\nreturn { w, b }'),
  examples: [{ label: 'three rows, rate 0.5', input: 0.5 }, { label: 'rate 2', input: 2 }],
  trace(rate) {
    const rows = [[[2, 1], 1], [[-2, -1], 0], [[1, -1], 1]]
    let w = [0, 0], b = 0, via = 'a'
    const frames = [{ at: 'init', via: null, vars: { w: '[0, 0]', b: 0 }, say: 'Every point starts at p = 0.5: no idea yet.' }]
    for (const [x, label] of rows) {
      frames.push({ at: 'cond', via, vars: { x: `(${x})`, label }, say: `Row (${x}), label ${label}.` })
      const p = sig(w[0] * x[0] + w[1] * x[1] + b)
      frames.push({ at: 'p', via: 'y', vars: { p: r4(p) }, say: `The neuron gives ${r4(p)}.` })
      const g = p - label
      frames.push({ at: 'g', via: 'e0', vars: { g: r4(g) }, say: g > 0 ? 'Too high: push down.' : 'Too low: push up.' })
      w = [w[0] - rate * g * x[0], w[1] - rate * g * x[1]]; b -= rate * g
      frames.push({ at: 'move', via: 'e1', vars: { w: `[${w.map(r4)}]`, b: r4(b), 'p now': r4(sig(w[0] * x[0] + w[1] * x[1] + b)) }, say: `Moved against the slope; this point's p is now ${r4(sig(w[0] * x[0] + w[1] * x[1] + b))}.` })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'Pass done.' })
    frames.push({ at: 'done', via: 'n', vars: { w: `[${w.map(r4)}]`, b: r4(b) }, say: 'More passes keep refining the boundary w·x + b = 0.' })
    return frames
  },
}

export const FLOWS14 = { nudge, descentStep, perceptron, backprop, knn, logistic }
