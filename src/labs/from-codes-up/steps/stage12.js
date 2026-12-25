// Stage 10: Geometry and physics. How does a computer compute with space and motion? Points and arrows as
// pairs of numbers; the dot product; transforms as 2 × 2 matrices; where a ray hits a segment; motion
// stepped in time and the error that stepping makes; collisions that keep momentum; and the gate, a
// bouncing scene whose energy stays within 1% for ten seconds because of the order of two lines.

const STAGE = 'Stage 10 · Geometry and physics'

const SQUARE = '[[0, 0], [4, 0], [4, 4], [0, 4]]'
const THROW = '{ p: [0, 0], v: [10, 10] }'

export const stage12 = [
  {
    id: 'fcu-10-1-vectors', stage: STAGE, num: '10.1', minutes: 35,
    title: 'Vectors: arrows as pairs of numbers',
    makes: 'Vector arithmetic and the dot product, which measures how much two arrows agree',
    walk: [
      {"say": "**On your machine.** Your Stage 4 machine only has whole numbers: in 4.18 the graph of x / 2 + 3 came out as a staircase because division drops the remainder. Lengths, angles and speeds are rarely whole, so this stage uses the floating-point numbers of 10.7, and draws with pixels the way plot did in 4.16.", "ask": {"kind": "number", "prompt": "On your Stage 4 machine, what does 7 / 2 give?", "answer": 3, "hint": "Division drops the remainder.", "why": "3, not 3.5. A vector of length 2.5 cannot be held as one whole number, which is why this stage needs floats."}},
      {"say": "A point on a flat surface is two numbers, [x, y]: how far right, how far up. An arrow, such as \"3 right and 4 up\", is also two numbers, called a **vector**. Its length comes from Pythagoras: √(x² + y²).", "ask": {"kind": "number", "prompt": "How long is the vector [3, 4]?", "answer": 5, "hint": "√(9 + 16).", "why": "√25 = 5."}},
      {"say": "Adding vectors is following one arrow and then the other: add the x's, add the y's. The **dot product** multiplies matching parts and adds them: a · b = ax × bx + ay × by.", "ask": {"kind": "number", "prompt": "What is [3, 4] · [4, −3]?", "answer": 0, "hint": "3 × 4 + 4 × (−3).", "why": "12 − 12 = 0."}},
      {"say": "The dot product measures agreement: positive when two arrows point roughly the same way, 0 when they are at right angles, negative when they point apart.", "ask": {"kind": "choice", "prompt": "[3, 4] · [4, −3] = 0. How do those two arrows meet?", "options": ["At a right angle", "Pointing the same way", "Pointing opposite ways"], "answer": "At a right angle", "hint": "0 means neither agreement nor disagreement.", "why": "A dot product of 0 means a right angle. In general a · b = |a| × |b| × cos(angle), so it measures angles."}},
      {"say": "Now you've worked it out by hand. Below you write length, dot and angle."},
    ],
    board: [
      `A point on a flat surface is two numbers, \`[x, y]\`: how far right, how far up. An **arrow** (a displacement: "3 right and 4 up") is also two numbers, and is called a **vector**. Adding vectors is following one arrow and then the other: add the x's, add the y's. Scaling multiplies both by a number. The **length** comes from Pythagoras: √(x² + y²), so [3, 4] is 5 long.

The **dot product** multiplies matching parts and adds: \`a · b = ax × bx + ay × by\`. It measures agreement: positive if the arrows point roughly the same way, 0 if they are at right angles, negative if they point apart. In fact a · b = |a| × |b| × cos(angle), which turns it into an angle measurer.`,
      `Every program that draws, moves or aims something (games, CAD, robots, maps) is built from these few operations.`,
    ],
    play: { widget: 'vectors', say: 'Two arrows on a grid. Drag their tips; the sum, the lengths, the dot product and the angle update. Step through the dot product part by part.' },
    predict: { q: 'a = [3, 4], b = [4, -3]. What is a · b, and what does it say about the angle?', a: '3 × 4 + 4 × (−3) = 12 − 12 = 0: they are at right angles.' },
    pieces: [
      {
        note: 'Each function makes a new array; nothing is changed in place. angleOf uses your dot (written below) and Math.acos, the inverse of cosine, then turns radians into degrees.',
        code: `// plus, minus, scale: arrows added, subtracted, stretched.
function plus(a, b) { return [a[0] + b[0], a[1] + b[1]] }
function minus(a, b) { return [a[0] - b[0], a[1] - b[1]] }
function scale(a, k) { return [a[0] * k, a[1] * k] }

// norm(a): the arrow's length, by Pythagoras.
function norm(a) { return Math.hypot(a[0], a[1]) }

// r6(x): rounded to 6 decimals, to hide float dust.
function r6(x) { return Math.round(x * 1e6) / 1e6 }

// angleOf(a, b): the angle between two arrows, in degrees.
function angleOf(a, b) {
  const c = dot(a, b) / (norm(a) * norm(b))
  return r6((Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI)
}`,
      },
    ],
    flow: { id: 'dot', after: 0, say: 'Step through a dot product: multiply matching parts, add.' },
    turn: {
      know: 'a[0] is x, a[1] is y.',
      task: 'Write the dot product.',
      needs: ['In **codes.js**, write `dot(a, b)`: `a[0] × b[0] + a[1] × b[1]`.'],
      hint: '`return a[0] * b[0] + a[1] * b[1]`.',
      solution: `// dot(a, b): how much two arrows agree. Positive: same way;
// 0: at right angles; negative: apart.
function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1]
}`,
    },
    checks: [
      { call: 'dot([3, 4], [4, -3])', expect: 0, message: 'At right angles: 0.' },
      { call: 'dot([3, 4], [3, 4])', expect: 25, message: 'With itself: the length squared.' },
      { call: 'angleOf([1, 0], [1, 1])', expect: 45, message: '[1, 0] and [1, 1] are 45 degrees apart.' },
      { call: 'angleOf([1, 0], [-1, 0])', expect: 180, message: 'Opposite: 180.' },
      { call: 'dot([2, 1], [-1, -3])', expect: -5, message: 'Pointing apart: negative.' },
    ],
    tryIt: ['plus([1, 2], [3, 4])', 'norm([3, 4])', 'angleOf([1, 0], [0, 1])'],
    quiz: [
      { q: 'What does a dot product of 0 mean?', options: ['The arrows are at right angles', 'One arrow is zero length, always', 'They are equal', 'They point apart'], answer: 0, why: 'cos(90°) = 0, so |a| |b| cos(angle) is 0.' },
      { q: 'What is a · a?', options: ['The length of a, squared', 'Twice a', 'Zero', 'One'], answer: 0, why: 'x² + y², Pythagoras without the square root.' },
      { q: 'How does angleOf get an angle from dot?', options: ['dot / (|a| |b|) is the cosine of the angle; acos turns it back into an angle', 'It measures with a protractor', 'It counts steps', 'dot is the angle'], answer: 0, why: 'a · b = |a| |b| cos(angle), rearranged.' },
    ],
    limit: 'Arrows can be added and measured. Turning or stretching a whole shape needs one rule applied to every point.',
  },

  {
    id: 'fcu-10-2-transforms', stage: STAGE, num: '10.2', minutes: 35,
    title: 'Transforms: matrices that turn and stretch',
    makes: '2 × 2 matrices applied to points, and composed into one',
    walk: [
      {"say": "To rotate a shape, rotate every corner. A quarter turn (90°) anticlockwise sends [x, y] to [−y, x].", "ask": {"kind": "choice", "prompt": "Where does [1, 0] go after a quarter turn?", "options": ["[0, 1]", "[0, −1]", "[−1, 0]"], "answer": "[0, 1]", "hint": "[−y, x] with x = 1, y = 0.", "why": "[−0, 1] = [0, 1]: pointing right becomes pointing up."}},
      {"say": "A transform can be written as four numbers in a grid, a **matrix**, where each row dotted with the point gives one coordinate of the result. Stretching x by 2 is [[2, 0], [0, 1]]. Doing one transform and then another is a single matrix too, but **order matters**.", "ask": {"kind": "choice", "prompt": "Start with [1, 0]. Turn a quarter, then stretch x by 2. Where does it end?", "options": ["[0, 1]", "[0, 2]", "[2, 0]"], "answer": "[0, 1]", "hint": "After turning it is [0, 1]. Stretching x by 2 doubles its x.", "why": "[0, 1] has x = 0, so stretching x changes nothing: [0, 1]."}},
      {"say": "Now the same two transforms in the other order, starting from the same point.", "ask": {"kind": "choice", "prompt": "Start with [1, 0]. Stretch x by 2, then turn a quarter. Where does it end?", "options": ["[0, 2]", "[0, 1]", "[2, 0]"], "answer": "[0, 2]", "hint": "Stretching makes [2, 0]. Then turn.", "why": "[2, 0] turns to [0, 2]. Different from the other order, so combining transforms must keep their order. Graphics cards do this for millions of points a frame."}},
      {"say": "Now you've worked it out by hand. Below you write rotation, scaling, apply and compose."},
    ],
    board: [
      `To rotate a shape, rotate every corner. A rotation by angle θ sends [x, y] to [x cos θ − y sin θ, x sin θ + y cos θ]. Written as four numbers in a grid, a **matrix** \`[[cos θ, −sin θ], [sin θ, cos θ]]\`: each row, dotted with the point, gives one coordinate of the result. Scaling by sx and sy is \`[[sx, 0], [0, sy]]\`.

Doing one transform and then another is a single matrix too: the **composition**. Entry (row i, column j) of \`m1 × m2\` is row i of m1 dotted with column j of m2. Order matters: "rotate, then stretch sideways" is not "stretch sideways, then rotate". \`compose(m1, m2)\` means m2 first, then m1, the way you'd write m1(m2(p)).`,
      `Graphics cards do exactly this, for millions of points a frame, with 4 × 4 matrices so they can move and turn in three dimensions.`,
    ],
    play: { widget: 'transforms', say: 'A shape and its image under a matrix. Choose a rotation and a stretch, and swap their order: the result changes. Step through one corner\'s multiplication.' },
    predict: { q: 'Start at [1, 0]. Rotate 90°, then stretch x by 2. Where does it end? And stretch first, then rotate?', a: 'Rotate: [0, 1]; stretch x: still [0, 1]. Stretch first: [2, 0]; rotate: [0, 2]. Different.' },
    pieces: [
      {
        note: 'apply dots each row with the point. rotation rounds its sines and cosines so that 90° gives exactly 0 and 1, not 6e-17.',
        code: `// apply(m, p): the matrix applied to a point.
function apply(m, p) {
  return [dot(m[0], p), dot(m[1], p)]
}

// rotation(deg): turn anticlockwise by deg degrees.
function rotation(deg) {
  const t = (deg * Math.PI) / 180
  const c = r6(Math.cos(t))
  const s = r6(Math.sin(t))
  return [[c, -s], [s, c]]
}

// scaling(sx, sy): stretch x by sx and y by sy.
function scaling(sx, sy) {
  return [[sx, 0], [0, sy]]
}`,
      },
    ],
    flow: { id: 'compose', after: 0, say: 'Step through composing two matrices: each entry is a row dotted with a column.' },
    turn: {
      know: 'Column j of m2 is `[m2[0][j], m2[1][j]]`. Entry [i][j] of the result is `dot(m1[i], column j of m2)`. Make a fresh 2 × 2 array.',
      task: 'Write composition.',
      needs: [
        'In **codes.js**, write `compose(m1, m2)`: the matrix that does m2, then m1.',
        'Entry [i][j] is row i of m1 dotted with column j of m2.',
      ],
      hint: '`const col = j => [m2[0][j], m2[1][j]]` then `return [[dot(m1[0], col(0)), dot(m1[0], col(1))], [dot(m1[1], col(0)), dot(m1[1], col(1))]]`.',
      solution: `// compose(m1, m2): one matrix doing m2 first, then m1.
// Entry [i][j] is row i of m1 dotted with column j of m2.
function compose(m1, m2) {
  const col = j => [m2[0][j], m2[1][j]]
  return [
    [dot(m1[0], col(0)), dot(m1[0], col(1))],
    [dot(m1[1], col(0)), dot(m1[1], col(1))],
  ]
}`,
    },
    checks: [
      { call: 'apply(compose(rotation(90), rotation(90)), [1, 0])', expect: [-1, 0], message: 'Two quarter turns: a half turn.' },
      { call: 'apply(compose(scaling(2, 1), rotation(90)), [1, 0])', expect: [0, 1], message: 'Rotate, then stretch x.' },
      { call: 'apply(compose(rotation(90), scaling(2, 1)), [1, 0])', expect: [0, 2], message: 'Stretch, then rotate: different.' },
      { call: 'compose(scaling(2, 3), scaling(4, 5))', expect: [[8, 0], [0, 15]], message: 'Stretches multiply.' },
    ],
    tryIt: ['rotation(30)', `${SQUARE}.map(p => apply(rotation(45), p))`],
    quiz: [
      { q: 'Why does order matter when composing?', options: ['Stretching after a turn acts on the turned directions, which is a different result', 'It doesn\'t', 'Matrices are random', 'Only for rotations'], answer: 0, why: 'The checks give [0, 1] one way and [0, 2] the other.' },
      { q: 'What is each coordinate of apply(m, p)?', options: ['A row of m dotted with p', 'A column times p', 'The sum of m', 'p squared'], answer: 0, why: 'Row 0 gives x, row 1 gives y.' },
      { q: 'Why compose instead of applying matrices one after another?', options: ['One matrix applied to a million points is half the work of two', 'It is more exact', 'It is required', 'It isn\'t useful'], answer: 0, why: 'Graphics composes once per object, then applies once per point.' },
    ],
    limit: 'Shapes can be moved and turned. To click on one, or to see whether light reaches it, you need to know where a straight line meets its edges.',
  },

  {
    id: 'fcu-10-3-hits', stage: STAGE, num: '10.3', minutes: 40,
    title: 'Where a ray hits a segment',
    makes: 'Ray–segment intersection by solving two equations, and an inside test built on it',
    walk: [
      {"say": "A **ray** starts at a point and goes in one direction for ever. A **segment** joins two points. Games aim with rays, and mice click with them.", "ask": {"kind": "number", "prompt": "A ray starts at (0, 1) and goes right. The segment runs from (3, 0) to (3, 4). How far along the ray do they meet?", "answer": 3, "hint": "The segment is the line x = 3, from y = 0 to y = 4.", "why": "Going right from (0, 1), it reaches x = 3 after 3 units, at (3, 1), which is on the segment."}},
      {"say": "The ray must hit the segment **ahead** of it, and within the segment's ends.", "ask": {"kind": "choice", "prompt": "The same ray goes left instead. Does it hit?", "options": ["No: the segment is behind it", "Yes, at distance 3"], "answer": "No: the segment is behind it", "hint": "Can a ray go backwards?", "why": "The meeting point is behind the start, at a negative distance, so it doesn't count. In code, the **cross product** solves for both distances at once, and a hit needs t ≥ 0 and the segment's u between 0 and 1."}},
      {"say": "Clicking a shape uses this: send a ray from the click to the right and count the edges it crosses.", "ask": {"kind": "choice", "prompt": "The ray crosses 3 edges. Is the click inside the shape?", "options": ["Yes", "No"], "answer": "Yes", "hint": "Each crossing goes in or out.", "why": "Odd means inside: in, out, in."}},
      {"say": "Now you've worked it out by hand. Below you write the ray hit and the inside test."},
    ],
    board: [
      `A **ray** starts at a point o and goes in direction d: its points are o + t d for t ≥ 0. A **segment** from a to b has points a + u (b − a) for u from 0 to 1. They meet where both expressions are the same point: two equations (x and y) in two unknowns, t and u.

The **cross product** of two flat vectors, \`ax × by − ay × bx\`, solves them. With e = b − a and w = a − o: \`t = cross(w, e) / cross(d, e)\` and \`u = cross(w, d) / cross(d, e)\`. If cross(d, e) is 0 the lines are parallel: no single meeting point. Otherwise it is a hit if t ≥ 0 (ahead of the ray, not behind) and 0 ≤ u ≤ 1 (within the segment).`,
      `Clicking a shape uses this: send a ray from the click point to the right and count the edges it crosses. Odd means inside, even means outside: each crossing goes in or out.`,
    ],
    play: { widget: 'rayHit', say: 'A ray and a polygon. Drag the start and turn the ray; every hit is marked with its t. Move the point in and out of the shape and watch the crossing count.' },
    predict: { q: 'A ray from [0, 1] going right, [1, 0]. A segment from [3, 0] to [3, 4]. Where does it hit, and what are t and u?', a: 'At [3, 1]: t = 3 (three steps of d), u = 0.25 (a quarter of the way up the segment).' },
    pieces: [
      {
        note: 'inside sends a ray very slightly tilted, so it never passes exactly through a corner, which would count one crossing twice.',
        code: `// cross(a, b): the flat cross product; 0 when parallel.
function cross(a, b) {
  return a[0] * b[1] - a[1] * b[0]
}

// inside(poly, p): a ray to the right crosses an odd number of
// edges when p is inside.
function inside(poly, p) {
  let hits = 0
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length]
    if (hitSegment(p, [1, 0.000123], a, b) !== null) hits = hits + 1
  })
  return hits % 2 === 1
}`,
      },
    ],
    flow: { id: 'hitSegment', after: 0, say: 'Step through one intersection: the two cross products, then the two range tests.' },
    turn: {
      know: 'e = minus(b, a); w = minus(a, origin); den = cross(dir, e). If den is 0, return null. t = cross(w, e) / den; u = cross(w, dir) / den.',
      task: 'Write the intersection.',
      needs: [
        'In **codes.js**, write `hitSegment(origin, dir, a, b)`.',
        'Return t (rounded with r6) if t ≥ 0 and 0 ≤ u ≤ 1; otherwise null. Parallel: null.',
      ],
      hint: 'Compute e, w, den as above; `if (den === 0) return null`; then t and u; `return t >= 0 && u >= 0 && u <= 1 ? r6(t) : null`.',
      solution: `// hitSegment(origin, dir, a, b): how far along the ray it
// meets the segment a-b, or null if it misses.
function hitSegment(origin, dir, a, b) {
  const e = minus(b, a)
  const w = minus(a, origin)
  const den = cross(dir, e)
  if (den === 0) return null // parallel
  const t = cross(w, e) / den // along the ray
  const u = cross(w, dir) / den // along the segment
  if (t >= 0 && u >= 0 && u <= 1) return r6(t)
  return null
}`,
    },
    checks: [
      { call: 'hitSegment([0, 1], [1, 0], [3, 0], [3, 4])', expect: 3, message: 'Three steps along.' },
      { call: 'hitSegment([0, 1], [-1, 0], [3, 0], [3, 4])', expect: null, message: 'Behind the ray: t would be negative.' },
      { call: 'hitSegment([0, 5], [1, 0], [3, 0], [3, 4])', expect: null, message: 'Above the segment: u would be past 1.' },
      { call: 'hitSegment([0, 0], [1, 1], [0, 1], [2, 3])', expect: null, message: 'The ray and the segment are parallel (cross product 0): return null.' },
      { call: `[inside(${SQUARE}, [2, 2]), inside(${SQUARE}, [5, 2]), inside(${SQUARE}, [2, -1])]`, expect: [true, false, false], message: 'Inside by counting crossings.' },
    ],
    tryIt: ['hitSegment([0, 0], [2, 1], [4, -5], [4, 5])', 'inside([[0, 0], [6, 0], [3, 5]], [3, 2])'],
    quiz: [
      { q: 'What does t ≥ 0 rule out?', options: ['Hits behind the ray\'s start', 'Hits past the segment\'s end', 'Parallel lines', 'Nothing'], answer: 0, why: 't counts steps along d from the origin.' },
      { q: 'Why does an odd number of crossings mean inside?', options: ['Each crossing goes in or out, and far to the right is outside', 'Odd numbers are inside', 'By luck', 'It doesn\'t'], answer: 0, why: 'Count back from outside: out, in, out, in…' },
      { q: 'What does cross(d, e) = 0 mean?', options: ['The ray and the segment are parallel', 'They cross at the origin', 'The segment is a point, always', 'A hit at t = 0'], answer: 0, why: 'The cross product is the area they span: none if parallel.' },
    ],
    limit: 'Shapes stand still so far. Moving them means changing their positions a little at a time, and every little step makes a little error.',
  },

  {
    id: 'fcu-10-4-motion', stage: STAGE, num: '10.4', minutes: 40,
    title: 'Motion: stepping time forward',
    makes: 'A time step (Euler), and its error against the exact answer, measured',
    walk: [
      {"say": "A moving thing has a **position** p and a **velocity** v: how much p changes per second. **Acceleration** a, gravity [0, −10] say, changes v per second. Over a short time dt, p grows by about v × dt and v grows by a × dt.", "ask": {"kind": "choice", "prompt": "p = [0, 0], v = [10, 10], gravity [0, −10], dt = 0.1. After one step, what is p?", "options": ["[1, 1]", "[10, 10]", "[1, 0.9]"], "answer": "[1, 1]", "hint": "p + v × dt.", "why": "[0, 0] + [10, 10] × 0.1 = [1, 1]. And v becomes [10, 9]."}},
      {"say": "Doing that again and again is **Euler's method**, how games and simulations move everything. But \"about\" is a catch.", "ask": {"kind": "choice", "prompt": "Where does each step's small error come from?", "options": ["The step uses the velocity from its start, but the velocity was changing during the step", "Rounding", "Gravity being wrong"], "answer": "The step uses the velocity from its start, but the velocity was changing during the step", "hint": "During the step, gravity kept changing v.", "why": "The step pretends v stayed fixed for the whole dt."}},
      {"say": "For a thrown ball the exact answer is known, so the error can be measured.", "ask": {"kind": "choice", "prompt": "Halve dt. What happens to the error?", "options": ["It about halves", "It quarters", "It stays the same"], "answer": "It about halves", "hint": "This is called first-order accuracy.", "why": "Twice the steps, each with a quarter of the error: half overall."}},
      {"say": "Now you've worked it out by hand. Below you write the step and measure the error against the exact path."},
    ],
    board: [
      `A moving thing has a **position** p and a **velocity** v (how much p changes per second). **Acceleration** a (gravity, say [0, −10]) changes v per second. Over a short time dt, p grows by about v × dt and v grows by a × dt. Doing that again and again is **Euler's method**: the way games and simulations move everything.

"About" is the catch: during the step the velocity was changing, but the step used the velocity from its start. Each step makes a small error. For a thrown ball the exact answer is known (p = p₀ + v₀ t + ½ a t²), so the error can be measured: halve dt, and the error halves. That is called **first-order** accuracy.`,
    ],
    play: { widget: 'motion', say: 'A thrown ball: the exact parabola and the stepped path. Change the time step and watch the gap. Step through the updates one at a time.' },
    predict: { q: 'Thrown up at 10 m/s against gravity 10 m/s², stepped with dt = 0.1. After one step, what are the height and the vertical speed?', a: 'Height 0 + 10 × 0.1 = 1; speed 10 − 10 × 0.1 = 9. The exact height after 0.1 s is 0.95: Euler is already 0.05 too high.' },
    pieces: [
      {
        note: 'A state is `{ p, v }`. simulate repeats your step; exactAt is the parabola from algebra, for comparison.',
        code: `// simulate(s, acc, dt, steps): many steps of stepper.
function simulate(s, acc, dt, steps) {
  for (let i = 0; i < steps; i++) s = eulerStep(s, acc, dt)
  return s
}

// exactAt(s, acc, t): where it really is after t seconds.
function exactAt(s, acc, t) {
  return plus(plus(s.p, scale(s.v, t)), scale(acc, (t * t) / 2))
}`,
      },
    ],
    flow: { id: 'euler', after: 0, say: 'Step through Euler steps: position moves by the old velocity, velocity by the acceleration.' },
    turn: {
      know: 'Use the velocity from the start of the step for the position: `p + v dt`, then `v + a dt`. Return a new state.',
      task: 'Write the Euler step.',
      needs: [
        'In **codes.js**, write `eulerStep(s, acc, dt)`.',
        'Return `{ p: s.p + s.v × dt, v: s.v + acc × dt }`, with the vector functions.',
      ],
      hint: '`return { p: plus(s.p, scale(s.v, dt)), v: plus(s.v, scale(acc, dt)) }`.',
      solution: `// eulerStep(s, acc, dt): one step of time. Position moves by
// the velocity at the start of the step; velocity by acc.
function eulerStep(s, acc, dt) {
  return {
    p: plus(s.p, scale(s.v, dt)),
    v: plus(s.v, scale(acc, dt)),
  }
}`,
    },
    checks: [
      { call: `eulerStep(${THROW}, [0, -10], 0.1)`, expect: { p: [1, 1], v: [10, 9] }, message: 'One step of 0.1 s: p moves by v × 0.1 to [1, 1], then v by a × 0.1 to [10, 9].' },
      { call: `r6(simulate(${THROW}, [0, -10], 0.1, 10).p[1])`, expect: 5.5, message: 'After 1 s: 5.5, against exactly 5.' },
      { call: `r6(simulate(${THROW}, [0, -10], 0.05, 20).p[1] - exactAt(${THROW}, [0, -10], 1)[1])`, expect: 0.25, message: 'Half the step: half the error.' },
      { call: `r6(simulate(${THROW}, [0, -10], 0.1, 10).p[0])`, expect: 10, message: 'No sideways force: x is exact.' },
    ],
    tryIt: [`simulate(${THROW}, [0, -10], 0.5, 2)`, `exactAt(${THROW}, [0, -10], 2)`],
    quiz: [
      { q: 'Where does Euler\'s error come from?', options: ['Each step uses the velocity from its start, though it changes during the step', 'Rounding only', 'Gravity is wrong', 'There is none'], answer: 0, why: 'For the rising ball the old velocity is too fast, so it goes too high.' },
      { q: 'What happens to the error when dt is halved?', options: ['It roughly halves: first-order accuracy', 'It quarters', 'Nothing', 'It doubles'], answer: 0, why: '0.5 with dt = 0.1, 0.25 with dt = 0.05.' },
      { q: 'Why is x exact here?', options: ['Nothing accelerates sideways, so the velocity used is the true one', 'By luck', 'x is not stepped', 'It isn\'t'], answer: 0, why: 'The error comes only from velocity changing during a step.' },
    ],
    limit: 'Things move, but pass through each other. When two balls meet, they must bounce in a way that keeps what physics keeps.',
  },

  {
    id: 'fcu-10-5-collisions', stage: STAGE, num: '10.5', minutes: 40,
    title: 'Collisions: bouncing and keeping momentum',
    makes: 'Walls that reflect, and two equal balls that exchange the part of their velocity along the line between them',
    walk: [
      {"say": "At a wall, a ball's velocity across the wall flips sign; its velocity along the wall is unchanged.", "ask": {"kind": "choice", "prompt": "A ball moving [3, −2] hits the floor. What is its velocity after?", "options": ["[3, 2]", "[−3, 2]", "[−3, −2]"], "answer": "[3, 2]", "hint": "The floor flips the up-down part only.", "why": "Across the floor is y: it flips to 2. Along it, x, stays 3."}},
      {"say": "Two equal balls that meet push only along the line joining their centres, the **normal**. For an elastic collision of equal masses, they simply **swap** their parts along the normal.", "ask": {"kind": "choice", "prompt": "Head on: ball A moves [1, 0] into ball B, which is still. What happens?", "options": ["A stops and B moves off at [1, 0]", "Both move at [0.5, 0]", "A bounces back"], "answer": "A stops and B moves off at [1, 0]", "hint": "They swap their normal parts.", "why": "All of A's velocity is along the normal, so it all goes to B, like a pool ball hitting another squarely."}},
      {"say": "Two things must stay the same in a collision: **momentum** (the sum of velocities, for equal masses) and **kinetic energy** (the sum of ½ v²). Measuring both is how you know the code is right. And only collide balls moving towards each other, or two touching balls bounce back and forth for ever. Below you write the collision and check both."},
    ],
    board: [
      `At a wall, a ball's velocity across the wall flips sign; along the wall it is unchanged. Two equal balls that meet push only along the line joining their centres, the **normal**. So split each velocity into a part along the normal (dot with the unit normal, 10.1) and the rest. For an elastic collision between equal masses, the balls simply **swap** their normal parts; the rest is untouched.

Two things are kept: **momentum** (the sum of velocities, for equal masses), and **kinetic energy** (the sum of ½ v²). Measuring both before and after is how you know the collision code is right. One more check: only collide balls that are moving towards each other, or two touching balls would bounce back and forth for ever.`,
    ],
    play: { widget: 'collide', say: 'Two balls meeting at an angle. Drag their arrows; step through the split into normal and sideways parts, the swap, and the totals before and after.' },
    predict: { q: 'Ball a at [0, 0] moving [1, 0] meets ball b at [1, 0], standing still. What are their velocities after?', a: 'The normal is along x; a\'s normal part is 1, b\'s is 0. They swap: a stops, b moves at [1, 0]. Like a snooker shot.' },
    pieces: [
      {
        note: 'A ball is `{ p, v }`. bounceWalls keeps a ball of radius r inside a box from 0 to w and 0 to h. The totals are for checking.',
        code: `// bounceWalls(b, r, w, h): flip the velocity across any wall
// the ball is through and still moving into.
function bounceWalls(b, r, w, h) {
  const v = [...b.v]
  const [x, y] = b.p
  if ((x < r && v[0] < 0) || (x > w - r && v[0] > 0)) v[0] = -v[0]
  if ((y < r && v[1] < 0) || (y > h - r && v[1] > 0)) v[1] = -v[1]
  return { ...b, v }
}

// momentum(balls), kinetic(balls): totals for equal masses.
function momentum(balls) {
  return balls.reduce((s, b) => plus(s, b.v), [0, 0]).map(r6)
}
function kinetic(balls) {
  return r6(balls.reduce((s, b) => s + dot(b.v, b.v) / 2, 0))
}`,
      },
    ],
    flow: { id: 'collide', after: 0, say: 'Step through one collision: the normal, the two normal parts, the swap.' },
    turn: {
      know: 'n = scale(minus(b.p, a.p), 1 / norm(...)): the unit normal from a to b. va = dot(a.v, n), vb = dot(b.v, n). If va − vb ≤ 0 they are not approaching: return them unchanged. Otherwise a\'s new velocity is a.v + (vb − va) n, and b\'s is b.v + (va − vb) n.',
      task: 'Write the collision.',
      needs: [
        'In **codes.js**, write `collide(a, b)`, returning `[newA, newB]`.',
        'Swap the normal parts of the velocities when the balls are approaching; otherwise return them as they are.',
        'Round each velocity component with r6.',
      ],
      hint: '`const d = minus(b.p, a.p); const n = scale(d, 1 / norm(d))`; then va, vb; `if (va - vb <= 0) return [a, b]`; build the new velocities with plus and scale, and `.map(r6)`.',
      solution: `// collide(a, b): equal elastic balls swap the parts of their
// velocities along the line between their centres.
function collide(a, b) {
  const d = minus(b.p, a.p)
  const n = scale(d, 1 / norm(d)) // unit normal, a to b
  const va = dot(a.v, n)
  const vb = dot(b.v, n)
  if (va - vb <= 0) return [a, b] // moving apart: no push
  const av = plus(a.v, scale(n, vb - va)).map(r6)
  const bv = plus(b.v, scale(n, va - vb)).map(r6)
  return [{ ...a, v: av }, { ...b, v: bv }]
}`,
    },
    checks: [
      { call: 'collide({ p: [0, 0], v: [1, 0] }, { p: [1, 0], v: [0, 0] }).map(b => b.v)', expect: [[0, 0], [1, 0]], message: 'Head on: a stops, b goes.' },
      { call: 'collide({ p: [0, 0], v: [1, 0] }, { p: [1, 1], v: [0, 0] }).map(b => b.v)', expect: [[0.5, -0.5], [0.5, 0.5]], message: 'At 45 degrees: half each.' },
      { call: '(s => [momentum(s), kinetic(s)])(collide({ p: [0, 0], v: [3, 1] }, { p: [2, 1], v: [-1, 2] }))', expect: [[2, 3], 7.5], message: 'Momentum and energy kept.' },
      { call: 'collide({ p: [0, 0], v: [-1, 0] }, { p: [1, 0], v: [1, 0] }).map(b => b.v)', expect: [[-1, 0], [1, 0]], message: 'Moving apart: no bounce.' },
    ],
    tryIt: ['bounceWalls({ p: [0.5, 5], v: [-2, 1] }, 1, 10, 10)', '[momentum([{ v: [3, 1] }, { v: [-1, 2] }]), kinetic([{ v: [3, 1] }, { v: [-1, 2] }])]'],
    quiz: [
      { q: 'Why split the velocity along the normal?', options: ['Smooth balls only push along the line between their centres', 'To make it shorter', 'For the walls', 'It isn\'t needed'], answer: 0, why: 'The sideways part has nothing to push it, so it stays.' },
      { q: 'How do you know the collision code is right?', options: ['Momentum and kinetic energy are the same before and after', 'It looks right', 'The balls stop', 'It runs'], answer: 0, why: 'The third check measures both.' },
      { q: 'Why skip balls that are moving apart?', options: ['Touching balls would otherwise bounce back and forth every step', 'To save time', 'Physics says so', 'They can\'t touch'], answer: 0, why: 'After a bounce they still overlap for a step or two while separating.' },
    ],
    limit: 'Every piece is here. Put them in a scene and run it for ten seconds: the energy should stay put, and with the Euler step it doesn\'t.',
  },

  {
    id: 'fcu-10-6-gate', stage: STAGE, num: '10.6', minutes: 35,
    title: 'Gate: a scene that keeps its energy',
    makes: 'The semi-implicit Euler step, and a ten-second bouncing scene whose energy stays within 1%',
    walk: [
      {"say": "A ball bouncing on a floor should bounce for ever at the same height: its energy, ½ v² + g × height, should stay constant. Run the 10.4 step for ten seconds at dt = 0.01: the energy drifts by nearly 19%, and the ball bounces higher and higher.", "ask": {"kind": "choice", "prompt": "Why does the error build up instead of cancelling?", "options": ["Each step's error pushes the same way", "dt is too small", "Gravity is wrong"], "answer": "Each step's error pushes the same way", "hint": "Remember where the error comes from.", "why": "Every step uses the old velocity in the same way, so the errors add up, step after step."}},
      {"say": "Swap the two lines: update the velocity first, then move the position with the **new** velocity.", "ask": {"kind": "choice", "prompt": "p = [0, 0], v = [10, 10], gravity [0, −10], dt = 0.1, velocity first. What is p after one step?", "options": ["[1, 0.9]", "[1, 1]"], "answer": "[1, 0.9]", "hint": "v becomes [10, 9] first; then p + v × dt.", "why": "[10, 9] × 0.1 = [1, 0.9]. This **semi-implicit** step costs the same, but its errors alternate, and the energy stays within 1%."}},
      {"say": "Now you've worked it out by hand. Below you write it and measure the drift of both."},
    ],
    board: [
      `A ball bouncing on a floor under gravity should bounce for ever, at the same height. Its **energy**, ½ v² + g × height (motion plus height), should stay constant. Run the 10.4 Euler step for ten seconds at dt = 0.01 and measure: the energy drifts by nearly 19%; the ball bounces higher and higher. Each step's error always pushes the same way.

Swap the two lines: update the velocity first, then move the position with the **new** velocity. This **semi-implicit** (or symplectic) Euler step costs exactly the same, but its errors alternate instead of adding up, and the energy stays within 1%. Games and physics engines use it for this reason.`,
    ],
    play: { widget: 'scene', say: 'Two copies of the same bouncing ball, one per step function, with their energy plotted. Change dt and watch the drift. Step through one step of each to see the order of the two lines.' },
    predict: { q: 'With dt = 0.01 for 10 seconds, which step keeps the energy within 1%: Euler, or the velocity-first step?', a: 'The velocity-first step (about 0.9%). Euler drifts by nearly 19%.' },
    pieces: [
      {
        note: 'energy and the floor bounce for the scene. drift runs a ball with a given step function and returns the worst relative energy error, as a percentage.',
        code: `// energy(s, g): motion energy plus height energy, per unit mass.
function energy(s, g) {
  return dot(s.v, s.v) / 2 + g * s.p[1]
}

// floor(s): bounce off the floor at height 0 and walls at 0 and 10.
function floor(s) {
  const p = [...s.p]
  const v = [...s.v]
  if (p[1] < 0 && v[1] < 0) { p[1] = -p[1]; v[1] = -v[1] }
  if (p[0] < 0 && v[0] < 0) { p[0] = -p[0]; v[0] = -v[0] }
  if (p[0] > 10 && v[0] > 0) { p[0] = 20 - p[0]; v[0] = -v[0] }
  return { p, v }
}

// drift(stepper, dt, seconds): worst energy error, percent.
function drift(stepper, dt, seconds) {
  let s = { p: [1, 5], v: [3, 0] }
  const e0 = energy(s, 10)
  let worst = 0
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    s = floor(stepper(s, [0, -10], dt))
    worst = Math.max(worst, Math.abs(energy(s, 10) - e0) / e0)
  }
  return Math.round(worst * 1000) / 10
}`,
      },
    ],
    flow: { id: 'symplectic', after: 0, say: 'Step through both orders side by side for a few steps and compare the energy.' },
    turn: {
      know: 'The same two lines as eulerStep, in the other order, and the position uses the new velocity.',
      task: 'Write the velocity-first step.',
      needs: [
        'In **codes.js**, write `symplecticStep(s, acc, dt)`.',
        'First `v = s.v + acc × dt`, then `p = s.p + v × dt` with that new v. Return `{ p, v }`.',
      ],
      hint: '`const v = plus(s.v, scale(acc, dt)); return { p: plus(s.p, scale(v, dt)), v }`.',
      solution: `// symplecticStep(s, acc, dt): velocity first, then position
// with the new velocity. Same cost; errors no longer pile up.
function symplecticStep(s, acc, dt) {
  const v = plus(s.v, scale(acc, dt))
  return { p: plus(s.p, scale(v, dt)), v }
}`,
    },
    checks: [
      { call: `symplecticStep(${THROW}, [0, -10], 0.1)`, expect: { p: [1, 0.9], v: [10, 9] }, message: 'One step: the new speed moves it.' },
      { call: 'drift(symplecticStep, 0.01, 10) < 1', expect: true, message: 'Within 1% for ten seconds.' },
      { call: 'drift(eulerStep, 0.01, 10) > 15', expect: true, message: 'Euler drifts more than 15%.' },
      { call: 'drift(symplecticStep, 0.001, 10) <= 0.1', expect: true, message: 'Ten times smaller dt: ten times smaller drift.' },
    ],
    tryIt: ['[drift(eulerStep, 0.01, 10), drift(symplecticStep, 0.01, 10)]', 'energy({ p: [0, 5], v: [3, 0] }, 10)'],
    quiz: [
      { q: 'What is the only difference between the two steps?', options: ['Whether the position moves with the old velocity or the new one', 'The time step', 'The gravity', 'The floor'], answer: 0, why: 'Two lines in the other order.' },
      { q: 'Why does Euler\'s energy grow?', options: ['Its error pushes the same way every step, so it adds up', 'Gravity changes', 'The floor adds energy', 'Rounding'], answer: 0, why: 'On the way down it is always slightly too slow to count the fall, on the way up too fast.' },
      { q: 'What did this stage compute with?', options: ['Pairs of numbers and the few operations on them: add, scale, dot, cross, matrices, steps', 'Special geometry hardware', 'Pictures', 'Calculus libraries'], answer: 0, why: 'Everything above is ordinary arithmetic on the machine built in stages 1 to 5.' },
    ],
    limit: 'One processor does one thing at a time. A scene of a million particles needs many processors at once, and they must not trip over each other.',
  },
]
