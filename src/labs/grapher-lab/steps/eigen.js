// Eigenvalues and eigenvectors, in matrix.js: the directions a matrix does not turn. Found by power
// iteration, by the characteristic polynomial and the root finder, then used to take powers and to see the SVD.
// Part 4 ends here. Each step adds 3–15 lines. Checks pass on the reference after the step and fail before it.
const t = String.raw
const M = 'Eigenvalues and eigenvectors'

const BOX = `const box = { xmin: -5, xmax: 5, ymin: -3.125, ymax: 3.125, width: view.width, height: view.height }
drawGraph(ctx, box, [])`

export const eigen = [
  {
    id: 'gr-eigen-check', module: M, title: 'Directions that don\'t turn', minutes: 12,
    objective: 'Test whether a vector is only stretched by a matrix, and by how much.',
    why: { title: 'The skeleton of a matrix', story: 'Most vectors are turned by a matrix. A few special directions are only stretched: Av = λv. Euler found them studying spinning bodies (their axes of rotation); Hilbert named them "eigen", German for "own". They describe vibrations, population growth, Google\'s PageRank and the energy levels of atoms.' },
    math: [
      'v ≠ 0 is an **eigenvector** of A with **eigenvalue** λ if $A\\mathbf v = \\lambda\\mathbf v$: A only stretches v (by λ, flipping it if λ < 0).',
      'For [[2, 1], [1, 2]]: A(1, 1) = (3, 3) = 3(1, 1), and A(1, −1) = (1, −1). Eigenvalues 3 and 1.',
      'Test: compute Av, take the best λ = (Av · v)/(v · v) (projection!), and see if Av − λv is zero.',
    ],
    notation: [{ tex: t`A\mathbf v = \lambda \mathbf v, \quad \mathbf v \neq \mathbf 0`, say: 'A v equals lambda v.' }],
    predict: { question: 'Is (1, 0) an eigenvector of shear(1)? Of rotation(0.5)?', answer: 'Shear: yes, λ = 1 (the x-axis slides along itself). Rotation: no; a turn by 0.5 rad moves every direction.' },
    code: [{ append: `function eigenvalueOf(A, v) {
  const Av = matVec(A, v)
  const lambda = dotProduct(Av, v) / dotProduct(v, v)
  return norm(add(Av, scale(-lambda, v))) < 1e-9 * (1 + norm(Av)) ? lambda : null
}` }],
    explain: [
      { code: 'function eigenvalueOf(A, v) {', meaning: 'If v is an eigenvector of A, its eigenvalue; otherwise null.' },
      { code: '  const Av = matVec(A, v)', meaning: 'Where A sends v.' },
      { code: '  const lambda = dotProduct(Av, v) / dotProduct(v, v)', meaning: 'The multiple of v closest to Av (the projection coefficient, called the Rayleigh quotient).' },
      { code: '  return norm(add(Av, scale(-lambda, v))) < 1e-9 * (1 + norm(Av)) ? lambda : null', meaning: 'If Av − λv is zero (to rounding), v was only stretched: return λ.' },
    ],
    tryIt: ['eigenvalueOf([[2, 1], [1, 2]], [1, 1])', 'eigenvalueOf([[2, 1], [1, 2]], [1, -1])', 'eigenvalueOf([[2, 1], [1, 2]], [1, 0])', 'eigenvalueOf(shear(1), [1, 0])', 'eigenvalueOf(rotation(0.5), [1, 0])'],
    checks: [
      { call: 'eigenvalueOf([[2, 1], [1, 2]], [1, 1])', expect: 3, tolerance: 1e-12, message: 'A(1, 1) = (3, 3): eigenvalue 3.' },
      { call: 'eigenvalueOf([[2, 1], [1, 2]], [1, 0])', expect: null, message: '(1, 0) is turned to (2, 1): not an eigenvector.' },
    ],
    quiz: [
      { q: 'Eigenvalues of stretch(2, 5)?', options: ['2 and 5, along the axes', '7', '10', '2.5'], answer: 0, why: 'A diagonal matrix stretches each axis by its diagonal entry.' },
      { q: 'If v is an eigenvector, is 3v one too?', options: ['Yes, with the same λ: the whole line is an "eigendirection"', 'Yes, with 3λ', 'No', 'Only if λ = 3'], answer: 0, why: 'A(3v) = 3Av = 3λv = λ(3v).' },
    ],
    recall: [
      { q: 'What does drawTransformed show?', a: 'The grid lines moved by A, and the two column arrows, where (1, 0) and (0, 1) land.' },
      { q: 'What does a determinant of 0 mean?', a: 'A squashes the plane flat: singular, a nonzero null space.' },
      { q: 'How does roots(f, view) find roots?', a: 'It looks for sign changes on a grid of view.width points across the view, then bisects each one.' },
      { q: 'What does nullSpace(A) return?', a: 'A basis of all x with Ax = 0, one vector per free column of rref.' },
    ],
  },
  {
    id: 'gr-power-iteration', module: M, title: 'Power iteration: let the matrix find its own direction', minutes: 14,
    objective: 'Multiply by A again and again: the vector swings round to the biggest eigenvector.',
    why: { title: 'How Google ranked the web', story: 'Apply a matrix to almost any vector, then again, and again. The part along the eigenvector with the largest |λ| grows fastest and takes over. Rescale each time to stop the numbers exploding, and the vector settles on that eigenvector. Google\'s original PageRank (1998) was power iteration on a matrix of links between billions of pages.' },
    math: [
      'Write v = c₁v₁ + c₂v₂ in eigenvectors. Then $A^k\\mathbf v = c_1\\lambda_1^k\\mathbf v_1 + c_2\\lambda_2^k\\mathbf v_2$. If |λ₁| > |λ₂|, the first term dominates.',
      'Rescaling to length 1 each time keeps the numbers small without changing the direction.',
      'The speed depends on |λ₂/λ₁|: each step shrinks the other component by that ratio.',
      'It fails when the start has no component along v₁ (c₁ = 0) or when two eigenvalues tie in size, such as a rotation.',
    ],
    predict: { question: 'Where will power iteration settle for [[2, 1], [1, 2]]?', answer: 'On (1, 1)/√2, with eigenvalue 3: the bigger of 3 and 1.' },
    code: [{ append: `function powerIteration(A, steps = 200) {
  let v = unit(A.map((_, i) => 1 + i))
  for (let k = 0; k < steps; k = k + 1) v = unit(matVec(A, v))
  return { value: dotProduct(matVec(A, v), v), vector: v }
}` }],
    explain: [
      { code: 'function powerIteration(A, steps = 200) {', meaning: 'The eigenvalue of largest size and its eigenvector, by repeated multiplication.' },
      { code: '  let v = unit(A.map((_, i) => 1 + i))', meaning: 'Start from (1, 2, 3, …), scaled to length 1: an arbitrary vector that is unlikely to miss the main direction completely.' },
      { code: '  for (let k = 0; k < steps; k = k + 1) v = unit(matVec(A, v))', meaning: 'Apply A and rescale, many times.' },
      { code: '  return { value: dotProduct(matVec(A, v), v), vector: v }', meaning: 'v now points along the dominant eigenvector; since ‖v‖ = 1, Av · v is its eigenvalue.' },
    ],
    picture: `${BOX}
const A = [[2, 1], [1, 2]]
drawTransformed(ctx, box, A, colors.curves[0])
let v = unit([1, -0.6])
for (let k = 0; k < 6; k = k + 1) {
  drawArrow(ctx, box, [0, 0], scale(2, v), k === 5 ? colors.ink : colors.curves[1])
  v = unit(matVec(A, v))
}`,
    tryIt: ['powerIteration([[2, 1], [1, 2]])', 'powerIteration([[4, 1], [2, 3]])', 'powerIteration([[1, 1], [1, 0]]).value', '(1 + Math.sqrt(5)) / 2', 'powerIteration(rotation(1))'],
    checks: [
      { call: 'powerIteration([[2, 1], [1, 2]]).value', expect: 3, tolerance: 1e-9, message: 'The dominant eigenvalue is 3.' },
      { call: 'powerIteration([[1, 1], [1, 0]]).value', expect: (1 + Math.sqrt(5)) / 2, tolerance: 1e-9, message: 'The Fibonacci matrix\'s top eigenvalue is the golden ratio.' },
    ],
    quiz: [
      { q: 'Why does powerIteration(rotation(1)) not settle?', options: ['A rotation has no real eigenvector: both eigenvalues are complex, with the same size', 'Too few steps', 'Rounding', 'It does settle'], answer: 0, why: 'The vector keeps turning by 1 radian each step.' },
      { q: 'Which matrix will converge faster: eigenvalues 3 and 1, or 3 and 2.9?', options: ['3 and 1: the other part shrinks by 1/3 each step, not by 2.9/3', '3 and 2.9', 'Same', 'Neither converges'], answer: 0, why: 'The ratio |λ₂/λ₁| controls the speed.' },
    ],
  },
  {
    id: 'gr-characteristic', module: M, title: 'The characteristic polynomial', minutes: 15,
    objective: 'Find all eigenvalues as the roots of det(A − λI), using the root finder from Part 2.',
    why: { title: 'Where A − λI goes flat', story: 'Av = λv means (A − λI)v = 0 with v ≠ 0: the matrix A − λI has a nonzero null space, so it is singular, so its determinant is 0. That determinant is a polynomial in λ. Its roots are exactly the eigenvalues. Every tool meets here: determinants (Part 4), and the sign-change root finder (Part 2).' },
    math: [
      '$p(\\lambda) = \\det(A - \\lambda I)$, the **characteristic polynomial**, of degree n. Eigenvalues are its roots.',
      'For 2 × 2: $p(\\lambda) = \\lambda^2 - (a + d)\\lambda + (ad - bc)$: trace and determinant. So λ₁ + λ₂ = trace and λ₁λ₂ = det.',
      'Where to look: if Av = λv, pick the entry of v largest in size, vᵢ. Row i says λvᵢ = ∑ aᵢⱼvⱼ, so |λ||vᵢ| ≤ ∑ |aᵢⱼ||vᵢ|: |λ| is at most that row\'s sum of |entries|. So every eigenvalue lies within the largest row sum.',
      'roots finds sign changes, so it misses a double eigenvalue where p only touches 0 (as for the identity), and complex ones, where p never reaches 0 at all (rotations).',
    ],
    notation: [{ tex: t`\det(A - \lambda I) = 0`, say: 'The eigenvalue equation.' }],
    predict: { question: 'Eigenvalues of [[4, 1], [2, 3]]?', answer: 'λ² − 7λ + 10 = (λ − 2)(λ − 5): 2 and 5.' },
    code: [{ append: `function characteristic(A) {
  return lambda => determinant(A.map((row, i) => row.map((x, j) => (i === j ? x - lambda : x))))
}

function eigenvalues(A) {
  const r = 1 + Math.max(...A.map(row => row.reduce((total, x) => total + Math.abs(x), 0)))
  return roots(characteristic(A), { xmin: -r - 0.001, xmax: r, width: 4000 })
}` }],
    explain: [
      { code: 'function characteristic(A) {', meaning: 'The function λ ↦ det(A − λI).' },
      { code: '  return lambda => determinant(A.map((row, i) => row.map((x, j) => (i === j ? x - lambda : x))))', meaning: 'Subtract λ on the diagonal (where i === j), then take the determinant by elimination.' },
      { code: 'function eigenvalues(A) {', meaning: 'The real eigenvalues of A (those where p changes sign).' },
      { code: '  const r = 1 + Math.max(...A.map(row => row.reduce((total, x) => total + Math.abs(x), 0)))', meaning: 'A search radius: no eigenvalue is bigger in size than the largest row sum of |entries| (see the maths), plus 1 for room.' },
      { code: '  return roots(characteristic(A), { xmin: -r - 0.001, xmax: r, width: 4000 })', meaning: 'The root finder from Module 6: 4000 sign checks across [−r, r], then bisection. The odd 0.001 keeps the grid off whole numbers, where eigenvalues often sit exactly.' },
    ],
    tryIt: ['eigenvalues([[4, 1], [2, 3]])', 'eigenvalues([[2, 1], [1, 2]])', 'eigenvalues([[1, 2, 3], [4, 5, 6], [7, 8, 10]])', 'characteristic([[4, 1], [2, 3]])(0)', 'eigenvalues(rotation(1))', 'eigenvalues(identity(2))'],
    checks: [
      { call: 'eigenvalues([[4, 1], [2, 3]]).map(x => Math.round(x * 1e9) / 1e9).join(",")', expect: '2,5', message: 'λ² − 7λ + 10 has roots 2 and 5.' },
      { call: 'characteristic([[4, 1], [2, 3]])(0)', expect: 10, tolerance: 1e-12, message: 'p(0) = det A = 10.' },
      { call: 'eigenvalues([[1, 2, 3], [4, 5, 6], [7, 8, 10]]).length', expect: 3, message: 'This 3 × 3 matrix has three real eigenvalues.' },
    ],
    quiz: [
      { q: 'Why does eigenvalues(rotation(1)) return [] ?', options: ['p(λ) = λ² − 2cos(1)λ + 1 never reaches 0 for real λ: the eigenvalues are complex', 'Rotations have no polynomial', 'The view is too small', 'A bug'], answer: 0, why: 'The discriminant 4cos²1 − 4 is negative. The capstone meets complex numbers.' },
      { q: 'What is the product of all eigenvalues?', options: ['det A', 'trace A', '1', 'n'], answer: 0, why: 'p(0) = det A = λ₁λ₂…λₙ.' },
    ],
  },
  {
    id: 'gr-eigenvectors', module: M, title: 'Eigenvectors from the null space', minutes: 12,
    objective: 'For each eigenvalue, find its eigenvectors as the null space of A − λI.',
    why: { title: 'The other half of the answer', story: 'Knowing λ, the eigenvectors are whatever A − λI sends to zero: its null space, which we can already compute. One snag: λ from bisection is accurate only to about 12 digits, so A − λI is almost, not exactly, singular, and elimination leaves a last row of rounding dust instead of zeros. Knowing it must be zero, we clear it when it is tiny.' },
    math: [
      'Eigenvectors for λ = N(A − λI) without the zero vector.',
      'For [[4, 1], [2, 3]] and λ = 5: A − 5I = [[−1, 1], [2, −2]], null space spanned by (1, 1). For λ = 2: [[2, 1], [2, 1]], spanned by (−0.5, 1).',
    ],
    predict: { question: 'Eigenvector of [[2, 1], [1, 2]] for λ = 1?', answer: 'A − I = [[1, 1], [1, 1]]: (−1, 1).' },
    code: [{ append: `function eigenvectorsFor(A, lambda) {
  const R = rowEchelon(A.map((row, i) => row.map((x, j) => (i === j ? x - lambda : x))))
  const last = R[R.length - 1]
  if (norm(last) < 1e-6) R[R.length - 1] = last.map(() => 0)
  return nullSpace(R)
}` }],
    explain: [
      { code: 'function eigenvectorsFor(A, lambda) {', meaning: 'A basis of the eigenvectors for the eigenvalue lambda.' },
      { code: '  const R = rowEchelon(A.map((row, i) => row.map((x, j) => (i === j ? x - lambda : x))))', meaning: 'Build A − λI as in characteristic, and eliminate.' },
      { code: '  const last = R[R.length - 1]', meaning: 'If λ is an eigenvalue, A − λI is singular and this last row should be all zeros…' },
      { code: '  if (norm(last) < 1e-6) R[R.length - 1] = last.map(() => 0)', meaning: '…but λ came from bisection, accurate to about 12 digits, so rounding dust such as 10⁻¹² is left. Clear it. A real non-eigenvalue leaves a row far bigger than 10⁻⁶ and is not touched.' },
      { code: '  return nullSpace(R)', meaning: 'What the cleaned matrix sends to zero. (Row operations do not change the null space.)' },
    ],
    tryIt: ['eigenvectorsFor([[4, 1], [2, 3]], 5)', 'eigenvectorsFor([[4, 1], [2, 3]], 2)', 'eigenvalues([[4, 1], [2, 3]]).map(l => eigenvectorsFor([[4, 1], [2, 3]], l))', 'eigenvectorsFor(identity(2), 1)', 'eigenvectorsFor([[4, 1], [2, 3]], 4)'],
    checks: [
      { call: 'eigenvectorsFor([[4, 1], [2, 3]], 5)[0].map(x => Math.round(x * 1e9) / 1e9).join(",")', expect: '1,1', message: 'For λ = 5 the eigenvector is (1, 1).' },
      { call: 'eigenvalueOf([[4, 1], [2, 3]], eigenvectorsFor([[4, 1], [2, 3]], eigenvalues([[4, 1], [2, 3]])[0])[0])', expect: 2, tolerance: 1e-6, message: 'The vector found for the computed λ = 2 must really be an eigenvector.' },
      { call: 'eigenvectorsFor(identity(2), 1).length', expect: 2, message: 'For I, every vector is an eigenvector with λ = 1: a 2-dimensional null space.' },
    ],
    quiz: [
      { q: 'What does eigenvectorsFor(A, 4) return for [[4, 1], [2, 3]], and why?', options: ['[]: 4 is not an eigenvalue, so A − 4I is invertible', 'A vector', 'An error', '[[0, 0]]'], answer: 0, why: 'Only eigenvalues make A − λI singular.' },
      { q: 'Can an eigenvalue have more than one independent eigenvector?', options: ['Yes, like λ = 1 for the identity', 'No, never', 'Only for complex λ', 'Only for 3 × 3'], answer: 0, why: 'The null space of A − λI can have any dimension up to the multiplicity of λ.' },
    ],
  },
  {
    id: 'gr-diagonalize', module: M, title: 'Diagonalizing: A in its own coordinates', minutes: 15,
    objective: 'Write A = PDP⁻¹, and use it to raise A to any power quickly: Fibonacci in closed form.',
    why: { title: 'Change basis, and the matrix becomes simple', story: 'In the basis of its eigenvectors, a matrix only stretches each axis: it is diagonal. P changes into that basis, D does the stretching, P⁻¹ changes back. Then A¹⁰⁰ = PD¹⁰⁰P⁻¹, and powers of a diagonal matrix are just powers of numbers. That is how Binet\'s formula gives the 100th Fibonacci number without the other 99.' },
    math: [
      'Put eigenvectors as the columns of P and the eigenvalues on the diagonal of D: AP = PD, so $A = PDP^{-1}$ (if P is invertible: n independent eigenvectors).',
      '$A^k = PD^kP^{-1}$, and Dᵏ just raises each diagonal entry to the power k.',
      'Fibonacci: (Fₙ₊₁, Fₙ) = [[1, 1], [1, 0]]ⁿ (1, 0). Eigenvalues φ = (1 + √5)/2 and −1/φ; so Fₙ = (φⁿ − (−1/φ)ⁿ)/√5.',
    ],
    notation: [{ tex: t`A = P D P^{-1}, \qquad A^k = P D^k P^{-1}`, say: 'A is P D P inverse, so A to the k is P D to the k P inverse.' }],
    predict: { question: 'What happens to Aᵏv for large k, if A\'s eigenvalues are 0.5 and 2?', answer: 'The 0.5 part dies away, the 2 part doubles each time: Aᵏv lines up with the λ = 2 eigenvector, as power iteration found.' },
    code: [{ append: `function diagonalize(A) {
  const values = eigenvalues(A)
  if (values.length < A.length) throw new Error('not diagonalizable over the reals: missing eigenvalues')
  const P = transpose(values.map(l => eigenvectorsFor(A, l)[0]))
  const D = values.map((l, i) => values.map((_, j) => (i === j ? l : 0)))
  return { P: P, D: D }
}

function matPower(A, k) {
  const { P, D } = diagonalize(A)
  const Dk = D.map((row, i) => row.map(x => (x === 0 && row[i] !== x ? 0 : x ** k)))
  return matMul(matMul(P, Dk), inverse(P))
}` }],
    explain: [
      { code: 'function diagonalize(A) {', meaning: 'P (eigenvectors as columns) and D (eigenvalues on the diagonal), with A = PDP⁻¹.' },
      { code: '  const values = eigenvalues(A)', meaning: 'The eigenvalues, from the characteristic polynomial.' },
      { code: "  if (values.length < A.length) throw new Error('not diagonalizable over the reals: missing eigenvalues')", meaning: 'An n × n matrix needs n eigenvalues to fill D. A rotation has none that are real, and a repeated eigenvalue is missed by the sign-change search, so stop with a clear message.' },
      { code: '  const P = transpose(values.map(l => eigenvectorsFor(A, l)[0]))', meaning: 'One eigenvector per eigenvalue; transposing turns the list of vectors into columns.' },
      { code: '  const D = values.map((l, i) => values.map((_, j) => (i === j ? l : 0)))', meaning: 'A diagonal matrix with the eigenvalues in the same order as P\'s columns.' },
      { code: '  return { P: P, D: D }', meaning: 'Both pieces.' },
      { code: 'function matPower(A, k) {', meaning: 'Aᵏ by diagonalizing: no repeated multiplication.' },
      { code: '  const { P, D } = diagonalize(A)', meaning: 'Take P and D out of the result by name (destructuring).' },
      { code: '  const Dk = D.map((row, i) => row.map(x => (x === 0 && row[i] !== x ? 0 : x ** k)))', meaning: 'Raise each diagonal entry to the power k; off-diagonal zeros stay 0 (even for k = 0, where 0⁰ would wrongly give 1).' },
      { code: '  return matMul(matMul(P, Dk), inverse(P))', meaning: 'PDᵏP⁻¹.' },
    ],
    tryIt: ['diagonalize([[4, 1], [2, 3]])', 'matMul(matMul(diagonalize([[4, 1], [2, 3]]).P, diagonalize([[4, 1], [2, 3]]).D), inverse(diagonalize([[4, 1], [2, 3]]).P))', 'matPower([[1, 1], [1, 0]], 10)', 'matPower([[1, 1], [1, 0]], 50)[0][1]', 'matPower(rotation(1), 2)'],
    checks: [
      { call: 'JSON.stringify(matMul(matMul(diagonalize([[4, 1], [2, 3]]).P, diagonalize([[4, 1], [2, 3]]).D), inverse(diagonalize([[4, 1], [2, 3]]).P)).map(r => r.map(x => Math.round(x * 1e6) / 1e6)))', expect: '[[4,1],[2,3]]', message: 'PDP⁻¹ must rebuild A.' },
      { call: 'Math.round(matPower([[1, 1], [1, 0]], 10)[0][1])', expect: 55, message: 'The (0, 1) entry of the 10th power is F₁₀ = 55.' },
      { call: 'Math.round(matPower([[1, 1], [1, 0]], 30)[0][1])', expect: 832040, message: 'F₃₀ = 832040, without computing F₁ … F₂₉.' },
    ],
    quiz: [
      { q: 'Why does matPower fail for rotation(1)?', options: ['It has no real eigenvalues, so no real P and D', 'Powers of rotations don\'t exist', 'Rounding', 'It works'], answer: 0, why: 'eigenvalues returns [], fewer than 2, so diagonalize stops with its message. (Over the complex numbers it works: the capstone.)' },
      { q: 'Is every matrix diagonalizable?', options: ['No: shear(1) has only one eigendirection, not two', 'Yes', 'Only square ones', 'Only symmetric ones'], answer: 0, why: 'A shear\'s λ = 1 has a 1-dimensional null space for A − I.' },
    ],
  },
  {
    id: 'gr-svd', module: M, title: 'The singular value decomposition, as a picture', minutes: 15,
    objective: 'See every matrix turn the unit circle into an ellipse, and find the ellipse\'s axes.',
    why: { title: 'Every matrix is rotate, stretch, rotate', story: 'Not every matrix has eigenvectors, but every one sends the unit circle to an ellipse (possibly flat). The ellipse\'s half-axes are the **singular values** σ₁ ≥ σ₂ ≥ 0. So any matrix is: turn, stretch the axes by σ₁ and σ₂, turn again: A = UΣVᵀ. Beltrami and Jordan found this in the 1870s; today it compresses images and powers recommendation systems.' },
    math: [
      '‖Av‖² = vᵀAᵀAv. Over unit vectors v this is largest along the top eigenvector of the symmetric matrix AᵀA, and the largest value is its top eigenvalue.',
      'So the singular values are $\\sigma_i = \\sqrt{\\lambda_i(A^TA)}$, and the ellipse\'s long axis has length σ₁.',
      'σ₁σ₂ = |det A| (the area of the ellipse is π|det A|), and a matrix is singular exactly when σ₂ = 0.',
      'For 2 × 2 we use the quadratic formula on AᵀA\'s trace and determinant rather than the root finder: AᵀA of a rotation is I, a double eigenvalue the sign-change search would miss.',
    ],
    notation: [{ tex: t`A = U\Sigma V^T, \qquad \sigma_i = \sqrt{\lambda_i(A^TA)}`, say: 'Rotate, stretch by the singular values, rotate.' }],
    predict: { question: 'Singular values of shear(1) = [[1, 1], [0, 1]]?', answer: 'AᵀA = [[1, 1], [1, 2]], eigenvalues (3 ± √5)/2, so σ = φ ≈ 1.618 and 1/φ ≈ 0.618. Their product is 1 = det.' },
    code: [{ append: `function singularValues(A) {
  const S = matMul(transpose(A), A)
  const T = S[0][0] + S[1][1]
  const gap = Math.sqrt(Math.max(0, T * T / 4 - det2(S)))
  return [Math.sqrt(T / 2 + gap), Math.sqrt(Math.max(0, T / 2 - gap))]
}` }],
    explain: [
      { code: 'function singularValues(A) {', meaning: 'The half-axes σ₁ ≥ σ₂ of the ellipse that a 2 × 2 matrix A makes from the unit circle.' },
      { code: '  const S = matMul(transpose(A), A)', meaning: 'The symmetric matrix AᵀA.' },
      { code: '  const T = S[0][0] + S[1][1]', meaning: 'Its trace: the sum of its two eigenvalues.' },
      { code: '  const gap = Math.sqrt(Math.max(0, T * T / 4 - det2(S)))', meaning: 'Its eigenvalues are T/2 ± √(T²/4 − det), from λ² − Tλ + det = 0. max(0, …) stops rounding from making the root of a tiny negative.' },
      { code: '  return [Math.sqrt(T / 2 + gap), Math.sqrt(Math.max(0, T / 2 - gap))]', meaning: 'Square roots of the two eigenvalues, the larger first.' },
    ],
    picture: `${BOX}
const A = shear(1)
plotParametric(ctx, box, Math.cos, Math.sin, 0, 2 * Math.PI, colors.grid || colors.ink)
plotParametric(ctx, box, t => matVec(A, [Math.cos(t), Math.sin(t)])[0], t => matVec(A, [Math.cos(t), Math.sin(t)])[1], 0, 2 * Math.PI, colors.curves[0])
const [s1] = singularValues(A)
const v1 = eigenvectorsFor(matMul(transpose(A), A), s1 * s1)[0]
drawArrow(ctx, box, [0, 0], matVec(A, unit(v1)), colors.curves[1])`,
    tryIt: ['singularValues(shear(1))', '(1 + Math.sqrt(5)) / 2', 'singularValues(rotation(0.8))', 'singularValues([[1, 2], [2, 4]])', 'singularValues([[3, 0], [4, 5]])', 'singularValues([[3, 0], [4, 5]]).reduce((a, b) => a * b)'],
    checks: [
      { call: 'singularValues(shear(1))[0]', expect: (1 + Math.sqrt(5)) / 2, tolerance: 1e-9, message: 'The shear stretches the circle most by the golden ratio.' },
      { call: 'singularValues([[3, 0], [4, 5]]).reduce((a, b) => a * b)', expect: 15, tolerance: 1e-6, message: 'σ₁σ₂ = |det A| = 15.' },
    ],
    quiz: [
      { q: 'What are the singular values of a rotation?', options: ['1 and 1: the circle stays a circle', 'cos θ and sin θ', 'Complex', '0 and 1'], answer: 0, why: 'Rotations keep lengths.' },
      { q: 'singularValues([[1, 2], [2, 4]]) contains a 0. What does that say?', options: ['The matrix squashes the circle to a segment: it is singular', 'An error', 'It is a rotation', 'Nothing'], answer: 0, why: 'σ₂ = 0 ⟺ det = 0.' },
    ],
    explainBack: { prompt: 'Explain three ways the lab finds eigenvalues of [[4, 1], [2, 3]], how it then computes the 30th power of the Fibonacci matrix quickly, and what singular values add for matrices like rotations that have no real eigenvectors.', model: 'An eigenvector is only stretched: Av = λv. eigenvalueOf tests a given v by projecting Av onto v. powerIteration multiplies by A and rescales again and again; the component along the largest |λ| dominates, so it finds λ = 5 and (1, 1). For all eigenvalues, (A − λI)v = 0 with v ≠ 0 means A − λI is singular, so characteristic builds λ ↦ det(A − λI) with determinant and eigenvalues hands it to the Part 2 root finder, giving 2 and 5 (sign changes miss double and complex roots). eigenvectorsFor takes the null space of A − λI. diagonalize puts eigenvectors in P and eigenvalues in D, A = PDP⁻¹, so matPower computes Aᵏ = PDᵏP⁻¹ by raising only the eigenvalues to the k; for [[1, 1], [1, 0]] that gives F₃₀ = 832040 (Binet). A rotation has no real eigenvalues, but every matrix turns the unit circle into an ellipse; its half-axes, the singular values, are square roots of the eigenvalues of the symmetric AᵀA (both 1 for a rotation), and σ₁σ₂ = |det A|.' },
  },
]
