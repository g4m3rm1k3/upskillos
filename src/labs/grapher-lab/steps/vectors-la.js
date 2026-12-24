// Part 4 opens: Linear algebra, in a new file matrix.js. First vectors: lists of numbers that are also
// arrows, how to combine them, measure them and compare their directions.
// Each step adds 3–15 lines. Checks pass on the reference after the step and fail before it.
const t = String.raw
const M = 'Vectors and linear combinations'

const ARROWS = `const box = { xmin: -2, xmax: 8, ymin: -1.5, ymax: 4.75, width: view.width, height: view.height }
drawGraph(ctx, box, [])
const u = [4, 1]
const w = [1, 3]`

export const vectorsLA = [
  {
    id: 'gr-vectors', module: M, title: 'Vectors: lists that add', minutes: 10,
    objective: 'Add vectors and multiply them by numbers, entry by entry, in any number of dimensions.',
    why: { title: 'One idea, many disguises', story: 'A displacement on a map, a force, a colour (r, g, b), a list of prices, the coefficients of a polynomial: all are vectors, because all can be added and scaled. Linear algebra is the mathematics of exactly those two operations, and it runs graphics, machine learning, search engines and quantum physics.' },
    math: [
      'A **vector** in ℝⁿ is a list of n numbers, v = (v₁, …, vₙ). We store it as a JavaScript array.',
      '**Addition**: (u + v)ᵢ = uᵢ + vᵢ. **Scaling** by a number c: (c v)ᵢ = c vᵢ. Both work entry by entry.',
      'The rules you expect hold: u + v = v + u, c(u + v) = cu + cv, and so on, because they hold for each entry.',
    ],
    notation: [{ tex: t`\mathbf{u} + \mathbf{v} = (u_1 + v_1, \dots, u_n + v_n), \qquad c\,\mathbf{v} = (c v_1, \dots, c v_n)`, say: 'Add entry by entry; scale every entry.' }],
    predict: { question: 'What is (1, 2, 3) + 2·(0, 1, −1)?', answer: '(1, 4, 1).' },
    code: [{ append: `function add(u, v) {
  return u.map((ui, i) => ui + v[i])
}

function scale(c, v) {
  return v.map(vi => c * vi)
}` }],
    explain: [
      { code: 'function add(u, v) {', meaning: 'The sum of two vectors of the same length. This opens the new file matrix.js.' },
      { code: '  return u.map((ui, i) => ui + v[i])', meaning: 'map visits each entry ui of u with its position i, and adds the matching entry of v.' },
      { code: 'function scale(c, v) {', meaning: 'The vector v stretched by the number c.' },
      { code: '  return v.map(vi => c * vi)', meaning: 'Multiply every entry by c. A negative c also flips the direction.' },
    ],
    tryIt: ['add([1, 2], [3, -1])', 'scale(3, [1, -2, 0.5])', 'add([1, 2, 3], scale(2, [0, 1, -1]))', 'scale(-1, [4, 1])'],
    checks: [
      { call: 'add([1, 2, 3], scale(2, [0, 1, -1])).join(",")', expect: '1,4,1', message: '(1, 2, 3) + (0, 2, −2) = (1, 4, 1).' },
      { call: 'scale(-0.5, [4, -2]).join(",")', expect: '-2,1', message: 'Scaling by −½ halves and flips.' },
    ],
    quiz: [
      { q: 'What is the zero vector good for?', options: ['Adding it changes nothing: v + 0 = v', 'Nothing', 'It has no direction, so it is not a vector', 'It is 1 in every entry'], answer: 0, why: 'It plays the role 0 plays for numbers.' },
      { q: 'Can you add (1, 2) and (1, 2, 3)?', options: ['No: vectors must have the same length to be added', 'Yes: (2, 4, 3)', 'Yes: (2, 4)', 'Only in 3D'], answer: 0, why: 'They live in different spaces, ℝ² and ℝ³.' },
    ],
    recall: [
      { q: 'What does map do to an array?', a: 'Builds a new array by applying a function to each entry (it also passes the index).' },
      { q: 'What does a 3D point look like in the space module?', a: 'An array [x, y, z]; sub3 and cross work on such arrays.' },
      { q: 'How do toScreenX and toScreenY place a world point?', a: 'They scale and shift it by the view: x from [xmin, xmax] to [0, width], y flipped so up is up.' },
      { q: 'How was the gradient drawn in the surfaces module?', a: 'As the uphill direction (∂f/∂x, ∂f/∂y): a vector.' },
    ],
  },
  {
    id: 'gr-combine', module: M, title: 'Linear combinations', minutes: 10,
    objective: 'Combine several vectors with weights: c₁v₁ + c₂v₂ + … .',
    why: { title: 'The only thing linear algebra does', story: 'Every question in linear algebra comes back to linear combinations: which vectors can you reach by stretching and adding a given set? A paint mixer, a recipe and a sound synthesiser all build outputs as weighted sums of a few ingredients.' },
    math: [
      'A **linear combination** of v₁, …, vₖ is $c_1\\mathbf{v}_1 + \\dots + c_k\\mathbf{v}_k$ for numbers c₁, …, cₖ.',
      'With u = (4, 1) and w = (1, 3): 1u + 1w = (5, 4), 2u − w = (7, −1).',
      'All the combinations of a set of vectors form their **span**.',
    ],
    notation: [{ tex: t`c_1\mathbf{v}_1 + c_2\mathbf{v}_2 + \cdots + c_k\mathbf{v}_k`, say: 'A linear combination: scale each, then add.' }],
    predict: { question: 'Which combination of (1, 0) and (0, 1) gives (3, −2)?', answer: '3·(1, 0) − 2·(0, 1): the coefficients are the entries themselves.' },
    code: [{ append: `function combine(coefficients, vectors) {
  let total = scale(0, vectors[0])
  coefficients.forEach((c, i) => { total = add(total, scale(c, vectors[i])) })
  return total
}` }],
    explain: [
      { code: 'function combine(coefficients, vectors) {', meaning: 'c₁v₁ + … + cₖvₖ for a list of weights and a list of vectors.' },
      { code: '  let total = scale(0, vectors[0])', meaning: 'Start from the zero vector, of the right length.' },
      { code: '  coefficients.forEach((c, i) => { total = add(total, scale(c, vectors[i])) })', meaning: 'For each weight, scale its vector and add it on.' },
      { code: '  return total', meaning: 'The combination.' },
    ],
    tryIt: ['combine([1, 1], [[4, 1], [1, 3]])', 'combine([2, -1], [[4, 1], [1, 3]])', 'combine([3, -2], [[1, 0], [0, 1]])', 'combine([1, 1, 1], [[1, 0, 0], [0, 1, 0], [0, 0, 1]])'],
    checks: [
      { call: 'combine([2, -1], [[4, 1], [1, 3]]).join(",")', expect: '7,-1', message: '2(4, 1) − (1, 3) = (7, −1).' },
      { call: 'combine([0.5, 0.5], [[2, 4, 6], [0, 0, 2]]).join(",")', expect: '1,2,4', message: 'The midpoint of two vectors is the combination ½, ½.' },
    ],
    quiz: [
      { q: 'What is the span of the single vector (1, 2) in the plane?', options: ['The line through the origin in its direction', 'The whole plane', 'Just the point (1, 2)', 'Nothing'], answer: 0, why: 'All multiples c·(1, 2).' },
      { q: 'The midpoint of u and v is which combination?', options: ['½u + ½v', 'u + v', 'u − v', '2u + 2v'], answer: 0, why: 'And tu + (1 − t)v traces the segment between them as t goes from 0 to 1.' },
    ],
  },
  {
    id: 'gr-draw-arrow', module: M, title: 'Drawing vectors as arrows', minutes: 14,
    objective: 'Draw a vector as an arrow from any starting point, and see addition as nose-to-tail.',
    why: { title: 'Arrows make it visible', story: 'In 2D a vector is an arrow: how far across, how far up. Where it starts doesn\'t matter, which is why u + v can be drawn by starting v at the tip of u. Stevin used this parallelogram of forces around 1586; Gibbs and Heaviside made vectors the language of physics in the 1880s.' },
    math: [
      'The arrow for v starting at point p ends at p + v.',
      'u + v: draw u, then v starting from u\'s tip. Or v first, then u. Both reach the same corner: the parallelogram rule, which is why u + v = v + u.',
      'The arrowhead: two short lines from the tip, turned ±0.4 radians from the arrow\'s backward direction.',
    ],
    predict: { question: 'In the picture, u = (4, 1) and w = (1, 3). Where is the far corner of the parallelogram?', answer: 'At u + w = (5, 4).' },
    code: [{ append: `function drawArrow(ctx, view, from, v, color) {
  const x0 = toScreenX(from[0], view)
  const y0 = toScreenY(from[1], view)
  const x1 = toScreenX(from[0] + v[0], view)
  const y1 = toScreenY(from[1] + v[1], view)
  const back = Math.atan2(y0 - y1, x0 - x1)
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.lineTo(x1, y1)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x1 + 12 * Math.cos(back - 0.4), y1 + 12 * Math.sin(back - 0.4))
  ctx.lineTo(x1 + 12 * Math.cos(back + 0.4), y1 + 12 * Math.sin(back + 0.4))
  ctx.fill()
}` }],
    explain: [
      { code: 'function drawArrow(ctx, view, from, v, color) {', meaning: 'Draw the vector v as an arrow starting at the point from.' },
      { code: '  const x0 = toScreenX(from[0], view)', meaning: 'The tail, in pixels…' },
      { code: '  const y0 = toScreenY(from[1], view)', meaning: '…' },
      { code: '  const x1 = toScreenX(from[0] + v[0], view)', meaning: 'The tip is at from + v…' },
      { code: '  const y1 = toScreenY(from[1] + v[1], view)', meaning: '…also in pixels.' },
      { code: '  const back = Math.atan2(y0 - y1, x0 - x1)', meaning: 'The direction from the tip back to the tail, as an angle on the screen. atan2 gets the quadrant right.' },
      { code: '  ctx.strokeStyle = color', meaning: 'Line colour…' },
      { code: '  ctx.fillStyle = color', meaning: '…and fill colour for the head.' },
      { code: '  ctx.lineWidth = 2.5', meaning: 'The same thickness as plotted curves.' },
      { code: '  ctx.beginPath()', meaning: 'The shaft:' },
      { code: '  ctx.moveTo(x0, y0)', meaning: 'from the tail…' },
      { code: '  ctx.lineTo(x1, y1)', meaning: '…to the tip.' },
      { code: '  ctx.stroke()', meaning: 'Draw it.' },
      { code: '  ctx.moveTo(x1, y1)', meaning: 'The head is a small triangle with a corner at the tip…' },
      { code: '  ctx.lineTo(x1 + 12 * Math.cos(back - 0.4), y1 + 12 * Math.sin(back - 0.4))', meaning: '…a corner 12 pixels back, turned 0.4 radians one way…' },
      { code: '  ctx.lineTo(x1 + 12 * Math.cos(back + 0.4), y1 + 12 * Math.sin(back + 0.4))', meaning: '…and one turned the other way.' },
      { code: '  ctx.fill()', meaning: 'Fill the triangle; fill closes the path back to the tip by itself.' },
    ],
    picture: `${ARROWS}
drawArrow(ctx, box, [0, 0], u, colors.curves[0])
drawArrow(ctx, box, u, w, colors.curves[1])
drawArrow(ctx, box, [0, 0], w, colors.curves[1])
drawArrow(ctx, box, w, u, colors.curves[0])
drawArrow(ctx, box, [0, 0], add(u, w), colors.ink)`,
    tryIt: ['add([4, 1], [1, 3])', 'typeof drawArrow'],
    checks: [
      { call: 'typeof drawArrow', expect: 'function', message: 'Define drawArrow.' },
    ],
    quiz: [
      { q: 'Why can v be drawn starting anywhere?', options: ['A vector records only a displacement (across and up), not a position', 'Because it is 2D', 'It can\'t', 'Because of atan2'], answer: 0, why: 'Same length and direction means the same vector.' },
      { q: 'Why atan2(dy, dx) rather than atan(dy/dx)?', options: ['atan2 knows which quadrant from the two signs, and copes with dx = 0', 'It is faster', 'atan does not exist', 'No difference'], answer: 0, why: 'atan(dy/dx) cannot tell an arrow pointing left from one pointing right.' },
    ],
  },
  {
    id: 'gr-dot-product', module: M, title: 'The dot product and length', minutes: 12,
    objective: 'Multiply two vectors into a number, and measure a vector\'s length with it.',
    why: { title: 'How much two vectors agree', story: 'The dot product multiplies matching entries and adds. It answers "how much of u points along v?" It measures work done by a force along a path, similarity between documents in a search engine, and the lighting in the Surfaces module, where a face facing the light was brighter.' },
    math: [
      '$\\mathbf{u} \\cdot \\mathbf{v} = u_1 v_1 + \\dots + u_n v_n$.',
      'Length (norm): $\\|\\mathbf{v}\\| = \\sqrt{\\mathbf{v} \\cdot \\mathbf{v}}$, Pythagoras in any number of dimensions. ‖(3, 4)‖ = 5.',
      'u · v = 0 means u and v are **perpendicular** (orthogonal): (1, 2) · (−2, 1) = −2 + 2 = 0.',
    ],
    notation: [{ tex: t`\mathbf{u}\cdot\mathbf{v} = \sum_i u_i v_i, \qquad \|\mathbf{v}\| = \sqrt{\mathbf{v}\cdot\mathbf{v}}`, say: 'The dot product sums the products of entries; the length is the square root of v dot v.' }],
    predict: { question: '‖(1, 2, 2)‖? And (1, 2, 2) · (2, −1, 0)?', answer: '√9 = 3. And 2 − 2 + 0 = 0: perpendicular.' },
    code: [{ append: `function dotProduct(u, v) {
  return u.reduce((total, ui, i) => total + ui * v[i], 0)
}

function norm(v) {
  return Math.sqrt(dotProduct(v, v))
}` }],
    explain: [
      { code: 'function dotProduct(u, v) {', meaning: 'u · v. (The name dot is already the function that draws a dot.)' },
      { code: '  return u.reduce((total, ui, i) => total + ui * v[i], 0)', meaning: 'reduce walks the array carrying a running total, starting at 0; each step adds uᵢvᵢ.' },
      { code: 'function norm(v) {', meaning: 'The length of v.' },
      { code: '  return Math.sqrt(dotProduct(v, v))', meaning: 'v · v = v₁² + … + vₙ², so its square root is Pythagoras.' },
    ],
    tryIt: ['dotProduct([1, 2, 3], [4, 5, 6])', 'norm([3, 4])', 'norm([1, 2, 2])', 'dotProduct([1, 2], [-2, 1])'],
    checks: [
      { call: 'dotProduct([1, 2, 3], [4, 5, 6])', expect: 32, message: '4 + 10 + 18 = 32.' },
      { call: 'norm([1, 2, 2])', expect: 3, tolerance: 1e-12, message: '√(1 + 4 + 4) = 3.' },
    ],
    quiz: [
      { q: 'What is v · v for a unit vector (length 1)?', options: ['1', '0', '‖v‖', 'It depends'], answer: 0, why: 'v · v = ‖v‖² = 1.' },
      { q: 'If u · v < 0, the angle between them is…', options: ['more than 90°', 'less than 90°', 'exactly 90°', '0'], answer: 0, why: 'Next step: u · v = ‖u‖‖v‖ cos θ.' },
    ],
  },
  {
    id: 'gr-angle', module: M, title: 'The angle between two vectors', minutes: 12,
    objective: 'Find the angle between vectors in any dimension from the dot product.',
    why: { title: 'Angles beyond the plane', story: 'Two vectors always lie in a flat plane through the origin, so they have an angle between them even in 1000 dimensions. That is how a recommendation system says two users have "similar taste": a small angle between their rating vectors.' },
    math: [
      '$\\mathbf{u}\\cdot\\mathbf{v} = \\|\\mathbf{u}\\|\\,\\|\\mathbf{v}\\|\\cos\\theta$, so $\\theta = \\arccos\\dfrac{\\mathbf{u}\\cdot\\mathbf{v}}{\\|\\mathbf{u}\\|\\|\\mathbf{v}\\|}$ (proof below).',
      'The fraction is the **cosine similarity**: 1 for the same direction, 0 for perpendicular, −1 for opposite.',
      'Rounding can push the fraction a hair past ±1, where arccos gives NaN, so we clamp it.',
    ],
    predict: { question: 'Angle between (1, 0) and (1, 1)? Between (1, 1, 0) and (0, 1, 1)?', answer: '45°. And cos θ = 1/(√2 · √2) = 1/2: 60°.' },
    code: [{ append: `function angleBetween(u, v) {
  const cosine = dotProduct(u, v) / (norm(u) * norm(v))
  return Math.acos(Math.max(-1, Math.min(1, cosine)))
}` }],
    explain: [
      { code: 'function angleBetween(u, v) {', meaning: 'The angle between two nonzero vectors, in radians.' },
      { code: '  const cosine = dotProduct(u, v) / (norm(u) * norm(v))', meaning: 'cos θ, the dot product of the two directions.' },
      { code: '  return Math.acos(Math.max(-1, Math.min(1, cosine)))', meaning: 'Clamp to [−1, 1] in case rounding overshoots, then take arccos.' },
    ],
    tryIt: ['angleBetween([1, 0], [1, 1]) * 180 / Math.PI', 'angleBetween([1, 1, 0], [0, 1, 1]) * 180 / Math.PI', 'angleBetween([1, 2], [-2, 1]) * 180 / Math.PI', 'angleBetween([1, 2, 3], [2, 4, 6])'],
    checks: [
      { call: 'angleBetween([1, 1, 0], [0, 1, 1])', expect: Math.PI / 3, tolerance: 1e-12, message: 'cos θ = 1/2: 60°.' },
      { call: 'angleBetween([1, 2, 3], [2, 4, 6])', expect: 0, tolerance: 1e-7, message: 'Parallel vectors: angle 0 (the clamp keeps rounding from giving NaN).' },
    ],
    quiz: [
      { q: 'What is the angle between (1, 0, 0, 0) and (1, 1, 1, 1)?', options: ['60°: cos θ = 1/(1 · 2)', '45°', '90°', '30°'], answer: 0, why: '‖(1, 1, 1, 1)‖ = 2.' },
      { q: 'Why clamp the cosine?', options: ['1.0000000000000002 is possible after rounding, and acos of it is NaN', 'To make it positive', 'For speed', 'It is never needed'], answer: 0, why: 'Parallel vectors are the usual victims.' },
    ],
    proof: { title: 'Why u · v = ‖u‖‖v‖ cos θ', claim: 'For nonzero u, v with angle θ between them, u · v = ‖u‖‖v‖ cos θ.', steps: ['The triangle with sides u, v and u − v has, by the law of cosines, ‖u − v‖² = ‖u‖² + ‖v‖² − 2‖u‖‖v‖ cos θ.', 'Expand the left with dot products: (u − v)·(u − v) = u·u − 2u·v + v·v = ‖u‖² + ‖v‖² − 2 u·v.', 'Compare the two: u · v = ‖u‖‖v‖ cos θ.'] },
  },
  {
    id: 'gr-projection', module: M, title: 'Projection: the shadow of one vector on another', minutes: 12,
    objective: 'Split u into a part along v and a part perpendicular to v.',
    why: { title: 'Shadows at noon', story: 'Shine a light straight down onto the line of v and u casts a shadow on it: the projection. It is the closest point on that line to u\'s tip, and it is the seed of least squares, the method Gauss used in 1801 to find the lost asteroid Ceres, which we build in a later module.' },
    math: [
      '$\\text{proj}_{\\mathbf{v}}\\mathbf{u} = \\dfrac{\\mathbf{u}\\cdot\\mathbf{v}}{\\mathbf{v}\\cdot\\mathbf{v}}\\,\\mathbf{v}$: a multiple of v.',
      'The rest, u − proj, is perpendicular to v: (u − proj) · v = u·v − (u·v/v·v)(v·v) = 0.',
      'u = (4, 1) onto w = (1, 3): (4 + 3)/10 · (1, 3) = (0.7, 2.1).',
    ],
    notation: [{ tex: t`\operatorname{proj}_{\mathbf{v}}\mathbf{u} = \frac{\mathbf{u}\cdot\mathbf{v}}{\mathbf{v}\cdot\mathbf{v}}\,\mathbf{v}`, say: 'The projection of u onto v is u dot v over v dot v, times v.' }],
    predict: { question: 'Project (3, 4) onto (1, 0). Then onto (0, 2).', answer: '(3, 0); (0, 4). Projections onto the axes pick out the coordinates.' },
    code: [{ append: `function projectOnto(u, v) {
  return scale(dotProduct(u, v) / dotProduct(v, v), v)
}` }],
    explain: [
      { code: 'function projectOnto(u, v) {', meaning: 'The shadow of u on the line through v. (project is taken: it is the 3D camera\'s.)' },
      { code: '  return scale(dotProduct(u, v) / dotProduct(v, v), v)', meaning: 'v, scaled by (u·v)/(v·v). Dividing by v·v makes the answer the same for v and any multiple of v.' },
    ],
    picture: `${ARROWS}
const p = projectOnto(u, w)
drawArrow(ctx, box, [0, 0], w, colors.curves[1])
drawArrow(ctx, box, [0, 0], u, colors.curves[0])
drawArrow(ctx, box, [0, 0], p, colors.ink)
drawArrow(ctx, box, p, add(u, scale(-1, p)), colors.curves[2])`,
    tryIt: ['projectOnto([4, 1], [1, 3])', 'projectOnto([3, 4], [0, 2])', 'dotProduct(add([4, 1], scale(-1, projectOnto([4, 1], [1, 3]))), [1, 3])', 'projectOnto([1, 2, 3], [1, 1, 1])'],
    checks: [
      { call: 'projectOnto([4, 1], [1, 3]).map(x => Math.round(x * 1e9) / 1e9).join(",")', expect: '0.7,2.1', message: '(7/10)(1, 3) = (0.7, 2.1).' },
      { call: 'dotProduct(add([4, 1], scale(-1, projectOnto([4, 1], [1, 3]))), [1, 3])', expect: 0, tolerance: 1e-12, message: 'What is left over must be perpendicular to v.' },
    ],
    quiz: [
      { q: 'projectOnto(u, v) and projectOnto(u, 5v): same or different?', options: ['Same: the line is the same, and v·v in the bottom cancels the scaling', 'Five times bigger', 'A fifth', 'Opposite'], answer: 0, why: '(u·5v)/(5v·5v) · 5v = (u·v)/(v·v) · v.' },
      { q: 'Why is the projection the closest point on the line to u?', options: ['The leftover is perpendicular, and by Pythagoras any other point is further', 'By definition', 'It isn\'t', 'Because it is shorter than u'], answer: 0, why: 'Moving along the line adds a perpendicular leg to the distance.' },
    ],
  },
  {
    id: 'gr-cross2', module: M, title: 'Parallelogram area: the 2D cross product', minutes: 12,
    objective: 'Measure the signed area of the parallelogram on u and v, and use it to test for independence.',
    why: { title: 'Zero area means one direction', story: 'Two arrows in the plane span a parallelogram. Its area tells you whether they point in genuinely different directions: zero area means they lie on one line, and together they reach only that line. This number is the 2 × 2 determinant, the subject of a whole later module.' },
    math: [
      'For u = (u₁, u₂) and v = (v₁, v₂): $u_1 v_2 - u_2 v_1$ is the parallelogram\'s area, with a sign: positive if v is anticlockwise from u.',
      '(4, 1) and (1, 3): 12 − 1 = 11. (1, 2) and (2, 4): 4 − 4 = 0: parallel.',
      'Two vectors are **linearly independent** when neither is a multiple of the other; in 2D exactly when this area is nonzero. Then their span is the whole plane.',
    ],
    notation: [{ tex: t`\mathbf{u} \times \mathbf{v} = u_1 v_2 - u_2 v_1`, say: 'The 2D cross product: signed parallelogram area.' }],
    predict: { question: 'What is the area for (2, 0) and (0, 3)? For (0, 3) and (2, 0)?', answer: '6, and −6: swapping the order flips the sign.' },
    code: [{ append: `function cross2(u, v) {
  return u[0] * v[1] - u[1] * v[0]
}` }],
    explain: [
      { code: 'function cross2(u, v) {', meaning: 'The signed area of the parallelogram on u and v.' },
      { code: '  return u[0] * v[1] - u[1] * v[0]', meaning: 'u₁v₂ − u₂v₁. It is the z part of the 3D cross product of (u₁, u₂, 0) and (v₁, v₂, 0).' },
    ],
    tryIt: ['cross2([4, 1], [1, 3])', 'cross2([1, 3], [4, 1])', 'cross2([1, 2], [2, 4])'],
    checks: [
      { call: 'cross2([4, 1], [1, 3])', expect: 11, message: '4 · 3 − 1 · 1 = 11.' },
      { call: 'cross2([1, 2], [2, 4])', expect: 0, message: 'Parallel vectors span no area.' },
    ],
    quiz: [
      { q: 'What is the area of the triangle with corners 0, (4, 1), (1, 3)?', options: ['11/2: half the parallelogram', '11', '22', '5.5²'], answer: 0, why: 'A diagonal cuts the parallelogram in half.' },
      { q: 'What does cross2(u, v) = 0 tell you?', options: ['u and v lie on one line through the origin: dependent', 'They are perpendicular', 'They are equal', 'One has length 1'], answer: 0, why: 'Perpendicularity is dotProduct = 0; parallel is cross2 = 0.' },
    ],
  },
  {
    id: 'gr-coordinates', module: M, title: 'Coordinates in another basis', minutes: 14,
    objective: 'Write any vector as a combination of two independent vectors, solving for the weights.',
    why: { title: 'Every pair of directions is a grid', story: 'The usual coordinates measure along (1, 0) and (0, 1). Any two independent vectors make a slanted grid instead, and every point has coordinates on it. Crystals, computer graphics and quantum states are all described in the basis that suits them. Finding those coordinates is our first system of equations.' },
    math: [
      'Find a, b with a·u + b·v = w. Two equations: a u₁ + b v₁ = w₁ and a u₂ + b v₂ = w₂.',
      '**Cramer\'s rule** (1750): $a = \\dfrac{\\mathbf{w}\\times\\mathbf{v}}{\\mathbf{u}\\times\\mathbf{v}}$, $b = \\dfrac{\\mathbf{u}\\times\\mathbf{w}}{\\mathbf{u}\\times\\mathbf{v}}$. Areas again: replace one vector by w and compare.',
      'This needs u × v ≠ 0: the two vectors must be independent. Then (u, v) is a **basis** of the plane and (a, b) are w\'s coordinates in it.',
    ],
    notation: [{ tex: t`a = \frac{\mathbf{w}\times\mathbf{v}}{\mathbf{u}\times\mathbf{v}}, \quad b = \frac{\mathbf{u}\times\mathbf{w}}{\mathbf{u}\times\mathbf{v}}`, say: 'Cramer\'s rule: each coordinate is a ratio of areas.' }],
    predict: { question: 'Coordinates of (5, 4) in the basis u = (4, 1), v = (1, 3)?', answer: '(1, 1), since u + v = (5, 4).' },
    code: [{ append: `function coordinates(u, v, w) {
  const area = cross2(u, v)
  if (area === 0) throw new Error('These two vectors are parallel, so they are not a basis')
  return [cross2(w, v) / area, cross2(u, w) / area]
}` }],
    explain: [
      { code: 'function coordinates(u, v, w) {', meaning: 'The weights a, b with a·u + b·v = w.' },
      { code: '  const area = cross2(u, v)', meaning: 'The parallelogram on the basis vectors.' },
      { code: "  if (area === 0) throw new Error('These two vectors are parallel, so they are not a basis')", meaning: 'Parallel vectors reach only a line, so most w have no coordinates at all.' },
      { code: '  return [cross2(w, v) / area, cross2(u, w) / area]', meaning: 'Cramer\'s rule: replace u by w for a, v by w for b, and compare areas.' },
    ],
    tryIt: ['coordinates([4, 1], [1, 3], [5, 4])', 'coordinates([4, 1], [1, 3], [7, -1])', 'combine(coordinates([4, 1], [1, 3], [2, 9]), [[4, 1], [1, 3]])', 'coordinates([1, 2], [2, 4], [1, 1])'],
    checks: [
      { call: 'coordinates([4, 1], [1, 3], [7, -1]).join(",")', expect: '2,-1', message: '(7, −1) = 2u − v.' },
      { call: 'combine(coordinates([4, 1], [1, 3], [2, 9]), [[4, 1], [1, 3]]).map(x => Math.round(x * 1e9) / 1e9).join(",")', expect: '2,9', message: 'Combining with the found coordinates must give w back.' },
    ],
    quiz: [
      { q: 'Why does Cramer\'s rule work? Look at a.', options: ['w × v = (a u + b v) × v = a (u × v), since v × v = 0', 'By luck', 'It is a definition', 'Only for unit vectors'], answer: 0, why: 'The area is linear in each vector, and a vector with itself spans no area.' },
      { q: 'What is the error for u = (1, 2), v = (2, 4)?', options: ['They are parallel, not a basis', 'Division by zero shows Infinity', 'No error', 'w is too big'], answer: 0, why: 'cross2 is 0.' },
    ],
    explainBack: { prompt: 'Explain how the lab finds the coordinates of w = (7, −1) in the basis u = (4, 1), v = (1, 3), why the method needs u and v to be independent, and how you would check the answer with the other functions of this module.', model: 'We want weights a, b with a·u + b·v = w, a linear combination. cross2 gives the signed area of the parallelogram on two vectors, u₁v₂ − u₂v₁; for u and v it is 11. Because area is linear in each vector and a vector with itself spans no area, w × v = a(u × v) and u × w = b(u × v), so a = (w × v)/(u × v) = 22/11 = 2 and b = (u × w)/(u × v) = −11/11 = −1: Cramer\'s rule. If u × v = 0 the vectors are parallel (dependent), they reach only a line, and coordinates throws an error. To check, combine([2, −1], [u, v]) uses scale and add to rebuild 2u − v = (7, −1). dotProduct, norm and angleBetween measure lengths and angles, and projectOnto would split w along u and perpendicular to u.' },
  },
]
