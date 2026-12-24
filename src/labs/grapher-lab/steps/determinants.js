// Determinants and inverses, in matrix.js: the area (volume) scale factor of a matrix, computed three ways,
// and the matrix that undoes a move.
// Each step adds 3–15 lines. Checks pass on the reference after the step and fail before it.
const t = String.raw
const M = 'Determinants and inverses'

export const determinants = [
  {
    id: 'gr-det2', module: M, title: 'The determinant is an area scale', minutes: 12,
    objective: 'Compute the 2 × 2 determinant and see it as the area of the moved unit square.',
    why: { title: 'One number that says how much space stretches', story: 'Seki Takakazu in Japan (1683) and Leibniz in Germany (1693) found determinants independently, while solving equations. The picture came later: a matrix turns the unit square into a parallelogram, and the determinant is its signed area. Every area in the plane is scaled by that same factor.' },
    math: [
      '$\\det\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix} = ad - bc$: the 2D cross product of the two columns.',
      'It is the signed area of the image of the unit square. Negative means the matrix flips orientation, like a mirror.',
      'Every shape\'s area is multiplied by |det A|, because every shape can be filled with tiny squares, and each one is scaled the same way.',
    ],
    notation: [{ tex: t`\det A = ad - bc`, say: 'The determinant of a b c d is a d minus b c.' }],
    predict: { question: 'Determinants of rotation(θ), stretch(2, 3), shear(5), and [[0, 1], [1, 0]]?', answer: '1 (cos² + sin²), 6, 1, and −1 (a reflection).' },
    code: [{ append: `function det2(A) {
  return cross2(column(A, 0), column(A, 1))
}` }],
    explain: [
      { code: 'function det2(A) {', meaning: 'The determinant of a 2 × 2 matrix.' },
      { code: '  return cross2(column(A, 0), column(A, 1))', meaning: 'The signed area of the parallelogram on the two columns, which is where the unit square\'s sides land: ad − bc.' },
    ],
    picture: `const box = { xmin: -5, xmax: 5, ymin: -3.125, ymax: 3.125, width: view.width, height: view.height }
drawGraph(ctx, box, [])
const A = [[2, 1], [0.5, 1.5]]
drawTransformed(ctx, box, A, colors.curves[0])
const corners = [[0, 0], column(A, 0), add(column(A, 0), column(A, 1)), column(A, 1)]
ctx.fillStyle = colors.curves[1]
ctx.globalAlpha = 0.35
ctx.beginPath()
corners.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(toScreenX(x, box), toScreenY(y, box)) : ctx.lineTo(toScreenX(x, box), toScreenY(y, box))))
ctx.fill()
ctx.globalAlpha = 1`,
    tryIt: ['det2([[2, 1], [0.5, 1.5]])', 'det2(rotation(0.7))', 'det2(stretch(2, 3))', 'det2(shear(5))', 'det2([[0, 1], [1, 0]])', 'det2([[1, 2], [2, 4]])'],
    checks: [
      { call: 'det2([[2, 1], [0.5, 1.5]])', expect: 2.5, tolerance: 1e-12, message: '2 · 1.5 − 1 · 0.5 = 2.5: the shaded parallelogram\'s area.' },
      { call: 'det2([[0, 1], [1, 0]])', expect: -1, message: 'Swapping the axes is a mirror: −1.' },
    ],
    quiz: [
      { q: 'What does det A = 0 mean for the picture?', options: ['The unit square is squashed flat onto a line (or a point)', 'Nothing moves', 'The square is turned', 'The area doubles'], answer: 0, why: 'Zero area: the columns are parallel, and A is singular.' },
      { q: 'A matrix has det = −3. A triangle of area 2 becomes a triangle of area…', options: ['6, mirrored', '−6', '2/3', '5'], answer: 0, why: 'Areas scale by |det|; the sign says the orientation flips.' },
    ],
    recall: [
      { q: 'What does cross2(u, v) compute?', a: 'u₁v₂ − u₂v₁: the signed area of the parallelogram on u and v.' },
      { q: 'What are a matrix\'s columns, as a transformation?', a: 'Where the unit vectors (1, 0) and (0, 1) land.' },
      { q: 'What does rowEchelon do with a column whose candidates are all zero?', a: 'Skips it: no pivot in that column, same row tries the next column.' },
      { q: 'When does Ax = b have exactly one solution for square A?', a: 'When A has full rank n (no free variables).' },
    ],
  },
  {
    id: 'gr-determinant', module: M, title: 'Determinants by elimination', minutes: 15,
    objective: 'Compute the determinant of any square matrix as the product of the pivots.',
    why: { title: 'The fast way', story: 'Row operations change the determinant in simple ways: adding a multiple of one row to another changes nothing (a shear), and a swap flips the sign (a mirror). So eliminate to a triangle, whose determinant is just the product of its diagonal. This is how every computer does it.' },
    math: [
      'Adding a multiple of a row to another leaves det unchanged. Swapping two rows multiplies det by −1.',
      'A triangular matrix has det = product of its diagonal: it scales each new direction by its pivot.',
      'So det A = (±1) × (product of the pivots), with − for an odd number of swaps. And det A = 0 exactly when some column has no pivot: singular.',
      'det(AB) = det A · det B: area scales multiply when moves are done in turn.',
    ],
    notation: [{ tex: t`\det A = (-1)^{\text{swaps}} \prod_i p_i`, say: 'The determinant is plus or minus the product of the pivots.' }],
    predict: { question: 'det of [[2, 0, 0], [5, 3, 0], [1, 7, 4]]?', answer: '2 · 3 · 4 = 24: it is already triangular.' },
    code: [{ append: `function determinant(A) {
  let R = A.map(row => row.slice())
  let sign = 1
  const n = R.length
  for (let col = 0; col < n; col = col + 1) {
    let best = col
    for (let i = col + 1; i < n; i = i + 1) if (Math.abs(R[i][col]) > Math.abs(R[best][col])) best = i
    if (Math.abs(R[best][col]) < 1e-12) return 0
    if (best !== col) {
      R = swapRows(R, col, best)
      sign = -sign
    }
    for (let i = col + 1; i < n; i = i + 1) R = addRowMultiple(R, i, col, -R[i][col] / R[col][col])
  }
  return sign * R.reduce((product, row, i) => product * row[i], 1)
}` }],
    explain: [
      { code: 'function determinant(A) {', meaning: 'det A for any square matrix, by elimination.' },
      { code: '  let R = A.map(row => row.slice())', meaning: 'Work on a copy.' },
      { code: '  let sign = 1', meaning: 'Each swap will flip this.' },
      { code: '  const n = R.length', meaning: 'The size.' },
      { code: '  for (let col = 0; col < n; col = col + 1) {', meaning: 'For each column, the same pivot search as rowEchelon…' },
      { code: '    let best = col', meaning: '…' },
      { code: '    for (let i = col + 1; i < n; i = i + 1) if (Math.abs(R[i][col]) > Math.abs(R[best][col])) best = i', meaning: '…the largest entry at or below the diagonal.' },
      { code: '    if (Math.abs(R[best][col]) < 1e-12) return 0', meaning: 'No pivot in this column: the matrix is singular, det = 0.' },
      { code: '    if (best !== col) {', meaning: 'If the pivot needs moving…' },
      { code: '      R = swapRows(R, col, best)', meaning: '…swap it up…' },
      { code: '      sign = -sign', meaning: '…and remember that the swap flipped the sign.' },
      { code: '    for (let i = col + 1; i < n; i = i + 1) R = addRowMultiple(R, i, col, -R[i][col] / R[col][col])', meaning: 'Clear below the pivot: these shears do not change det.' },
      { code: '  return sign * R.reduce((product, row, i) => product * row[i], 1)', meaning: 'Multiply the diagonal entries (the pivots), with the sign.' },
    ],
    tryIt: ['determinant([[2, 0, 0], [5, 3, 0], [1, 7, 4]])', 'determinant([[1, 2, 3], [4, 5, 6], [7, 8, 10]])', 'determinant([[1, 2, 3], [4, 5, 6], [7, 8, 9]])', 'determinant(matMul([[1, 2], [3, 4]], [[0, 1], [5, 2]]))', 'det2([[1, 2], [3, 4]]) * det2([[0, 1], [5, 2]])'],
    checks: [
      { call: 'determinant([[2, 0, 0], [5, 3, 0], [1, 7, 4]])', expect: 24, tolerance: 1e-9, message: 'Triangular: 2 · 3 · 4.' },
      { call: 'determinant([[1, 2, 3], [4, 5, 6], [7, 8, 10]])', expect: -3, tolerance: 1e-9, message: 'det = −3.' },
      { call: 'determinant([[0, 1], [1, 0]])', expect: -1, tolerance: 1e-12, message: 'One swap: −1.' },
      { call: 'determinant([[1, 2, 3], [4, 5, 6], [7, 8, 9]])', expect: 0, message: 'Rank 2: singular, det 0.' },
    ],
    quiz: [
      { q: 'What does scaling one row by 3 do to det?', options: ['Multiplies it by 3', 'Nothing', 'Multiplies by 9', 'Flips the sign'], answer: 0, why: 'One side of the box is 3 times longer.' },
      { q: 'det(2A) for a 3 × 3 A?', options: ['8 det A', '2 det A', '6 det A', 'det A'], answer: 0, why: 'Every one of the three rows is doubled: 2³.' },
    ],
  },
  {
    id: 'gr-cofactors', module: M, title: 'Cofactor expansion, and why nobody uses it', minutes: 14,
    objective: 'Compute a determinant by expanding along the first row, and count its cost.',
    why: { title: 'The textbook formula', story: 'Laplace (1772) expanded a determinant along a row: each entry times the determinant of what is left when its row and column are crossed out, with alternating signs. It is beautiful and recursive, and hopeless for big matrices: a 20 × 20 would take 20! ≈ 2.4 × 10¹⁸ products. Elimination needs about 20³ = 8000.' },
    math: [
      'The **minor** M₀ⱼ is A with row 0 and column j deleted.',
      '$\\det A = \\sum_j (-1)^j a_{0j} \\det M_{0j}$. For 2 × 2 it gives ad − bc; for 3 × 3 the familiar "diagonals" pattern.',
      'Cost: an n × n determinant calls n determinants of size n − 1: about n! operations.',
    ],
    notation: [{ tex: t`\det A = \sum_{j} (-1)^{j} a_{0j}\,\det M_{0j}`, say: 'Expand along the first row with alternating signs.' }],
    predict: { question: 'Expand det [[1, 2, 3], [4, 5, 6], [7, 8, 10]] along the first row.', answer: '1·(50 − 48) − 2·(40 − 42) + 3·(32 − 35) = 2 + 4 − 9 = −3.' },
    code: [{ append: `function minor(A, i, j) {
  return A.filter((_, r) => r !== i).map(row => row.filter((_, c) => c !== j))
}

function detByCofactors(A) {
  if (A.length === 1) return A[0][0]
  return A[0].reduce((total, a, j) => total + (-1) ** j * a * detByCofactors(minor(A, 0, j)), 0)
}` }],
    explain: [
      { code: 'function minor(A, i, j) {', meaning: 'A with row i and column j crossed out.' },
      { code: '  return A.filter((_, r) => r !== i).map(row => row.filter((_, c) => c !== j))', meaning: 'Keep every row but i, and in each, every entry but column j.' },
      { code: 'function detByCofactors(A) {', meaning: 'det A by Laplace expansion along the first row.' },
      { code: '  if (A.length === 1) return A[0][0]', meaning: 'A 1 × 1 matrix is its own determinant: where the recursion stops.' },
      { code: '  return A[0].reduce((total, a, j) => total + (-1) ** j * a * detByCofactors(minor(A, 0, j)), 0)', meaning: 'Add up each first-row entry times its minor\'s determinant, signs alternating +, −, +, …' },
    ],
    tryIt: ['detByCofactors([[1, 2, 3], [4, 5, 6], [7, 8, 10]])', 'minor([[1, 2, 3], [4, 5, 6], [7, 8, 10]], 0, 1)', 'detByCofactors([[1, 2], [3, 4]])', 'detByCofactors(identity(6))'],
    checks: [
      { call: 'detByCofactors([[1, 2, 3], [4, 5, 6], [7, 8, 10]])', expect: -3, message: 'Laplace and elimination must agree: −3.' },
      { call: 'JSON.stringify(minor([[1, 2, 3], [4, 5, 6], [7, 8, 10]], 0, 1))', expect: '[[4,6],[7,10]]', message: 'Cross out row 0 and column 1.' },
    ],
    quiz: [
      { q: 'Roughly how many times faster is elimination than cofactors for 10 × 10?', options: ['10! / 10³ ≈ 3600 times', '10 times', 'Same', '2 times'], answer: 0, why: 'n! grows far faster than n³.' },
      { q: 'Where should you expand to save work?', options: ['Along a row (or column) with many zeros', 'Always the first row', 'The longest row', 'It doesn\'t matter'], answer: 0, why: 'A zero entry kills its whole term.' },
    ],
  },
  {
    id: 'gr-inverse', module: M, title: 'The inverse: the move that undoes', minutes: 15,
    objective: 'Compute A⁻¹ by reducing [A | I] to [I | A⁻¹].',
    why: { title: 'Undo', story: 'If A turns the plane by 30°, A⁻¹ turns it back. If A squashes the plane flat, nothing can undo it: information is lost. The inverse exists exactly when det A ≠ 0. To compute it, solve Ax = eⱼ for every unit vector at once, which is one rref of a wide matrix.' },
    math: [
      'A⁻¹ is the matrix with A⁻¹A = AA⁻¹ = I.',
      'Column j of A⁻¹ solves Ax = eⱼ. Solve all n systems together: rref [A | I] = [I | A⁻¹].',
      '2 × 2: $A^{-1} = \\dfrac{1}{ad - bc}\\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix}$. You can see the division by det A.',
      '$(AB)^{-1} = B^{-1}A^{-1}$: to undo "B then A", undo A first.',
    ],
    notation: [{ tex: t`[\,A \mid I\,] \;\xrightarrow{\text{rref}}\; [\,I \mid A^{-1}\,]`, say: 'Row-reduce A next to the identity; the identity turns into the inverse.' }],
    predict: { question: 'Inverse of [[2, 1], [1, 1]]?', answer: 'det = 1, so [[1, −1], [−1, 2]].' },
    code: [{ append: `function inverse(A) {
  const n = A.length
  const R = rref(A.map((row, i) => [...row, ...identity(n)[i]]))
  if (R.some((row, i) => Math.abs(row[i] - 1) > 1e-9)) throw new Error('The matrix is singular, so it has no inverse')
  return R.map(row => row.slice(n))
}` }],
    explain: [
      { code: 'function inverse(A) {', meaning: 'A⁻¹, by Gauss–Jordan elimination.' },
      { code: '  const n = A.length', meaning: 'The size.' },
      { code: '  const R = rref(A.map((row, i) => [...row, ...identity(n)[i]]))', meaning: 'Put the identity to the right of A (each row of A followed by the matching row of I) and reduce.' },
      { code: "  if (R.some((row, i) => Math.abs(row[i] - 1) > 1e-9)) throw new Error('The matrix is singular, so it has no inverse')", meaning: 'If the left half did not become I, some column had no pivot: no inverse.' },
      { code: '  return R.map(row => row.slice(n))', meaning: 'The right half is A⁻¹.' },
    ],
    tryIt: ['inverse([[2, 1], [1, 1]])', 'matMul([[2, 1], [1, 1]], inverse([[2, 1], [1, 1]]))', 'inverse(rotation(0.5))', 'rotation(-0.5)', 'inverse([[1, 2, 3], [0, 1, 4], [5, 6, 0]])', 'inverse([[1, 2], [2, 4]])'],
    checks: [
      { call: 'JSON.stringify(inverse([[2, 1], [1, 1]]).map(r => r.map(x => Math.round(x * 1e9) / 1e9)))', expect: '[[1,-1],[-1,2]]', message: 'The inverse of [[2, 1], [1, 1]] is [[1, −1], [−1, 2]].' },
      { call: 'JSON.stringify(matMul([[1, 2, 3], [0, 1, 4], [5, 6, 0]], inverse([[1, 2, 3], [0, 1, 4], [5, 6, 0]])).map(r => r.map(x => Math.round(x * 1e9) / 1e9)))', expect: '[[1,0,0],[0,1,0],[0,0,1]]', message: 'A times A⁻¹ must be I.' },
      { call: 'inverse([[1, 2], [2, 4]])', throws: 'singular', message: 'A singular matrix has no inverse.' },
    ],
    quiz: [
      { q: 'What is the inverse of rotation(θ)?', options: ['rotation(−θ), which is also its transpose', 'rotation(θ)', 'rotation(1/θ)', 'It has none'], answer: 0, why: 'Turning back undoes turning.' },
      { q: 'To solve Ax = b, should you compute A⁻¹ and multiply?', options: ['Usually not: elimination on [A | b] is about 3 times cheaper and more accurate', 'Always', 'Only for 2 × 2', 'It is the only way'], answer: 0, why: 'The inverse is useful as an idea and for many right-hand sides; for one system, eliminate.' },
    ],
  },
  {
    id: 'gr-cramer', module: M, title: 'Cramer\'s rule in any dimension', minutes: 12,
    objective: 'Solve Ax = b as ratios of determinants, the n-dimensional version of coordinates().',
    why: { title: 'Areas become volumes', story: 'In the vectors module you found coordinates as ratios of parallelogram areas. The same holds in any dimension with volumes: replace column j of A by b, and the volume ratio is xⱼ. Gabriel Cramer published it in 1750. It is slow for big systems but gives exact formulas, useful in proofs.' },
    math: [
      '$x_j = \\dfrac{\\det A_j}{\\det A}$, where Aⱼ is A with column j replaced by b.',
      'Why: b = ∑ xₖ colₖ. Put that into column j; by linearity in that column, det Aⱼ = ∑ xₖ det(A with colₖ in place j). Every term with k ≠ j has a repeated column, so det 0. Only xⱼ det A survives.',
    ],
    notation: [{ tex: t`x_j = \frac{\det A_j(\mathbf{b})}{\det A}`, say: 'Each unknown is a ratio of determinants.' }],
    predict: { question: 'Cramer for 2x + y = 5, x − y = 1: x = ?', answer: 'det [[5, 1], [1, −1]] / det [[2, 1], [1, −1]] = (−6)/(−3) = 2.' },
    code: [{ append: `function cramer(A, b) {
  const d = determinant(A)
  if (Math.abs(d) < 1e-12) throw new Error('The matrix is singular: Cramer\\'s rule needs det ≠ 0')
  return A[0].map((_, j) => determinant(A.map((row, i) => row.map((x, k) => (k === j ? b[i] : x)))) / d)
}` }],
    explain: [
      { code: 'function cramer(A, b) {', meaning: 'Solve Ax = b by Cramer\'s rule.' },
      { code: '  const d = determinant(A)', meaning: 'det A, the volume of the box on A\'s columns.' },
      { code: "  if (Math.abs(d) < 1e-12) throw new Error('The matrix is singular: Cramer\\'s rule needs det ≠ 0')", meaning: 'Flat box: no single answer.' },
      { code: '  return A[0].map((_, j) => determinant(A.map((row, i) => row.map((x, k) => (k === j ? b[i] : x)))) / d)', meaning: 'For each unknown j: replace column j by b (entry k === j takes b[i]), take the determinant, divide by det A.' },
    ],
    tryIt: ['cramer([[2, 1], [1, -1]], [5, 1])', 'cramer([[1, 1, 1], [0, 2, 5], [2, 5, -1]], [6, -4, 27])', 'solveSystem([[1, 1, 1], [0, 2, 5], [2, 5, -1]], [6, -4, 27])', 'cramer([[1, 2], [2, 4]], [3, 6])'],
    checks: [
      { call: 'cramer([[1, 1, 1], [0, 2, 5], [2, 5, -1]], [6, -4, 27]).map(x => Math.round(x * 1e9) / 1e9).join(",")', expect: '5,3,-2', message: 'Cramer and elimination must agree: (5, 3, −2).' },
      { call: 'cramer([[1, 2], [2, 4]], [3, 6])', throws: 'singular', message: 'det 0: Cramer\'s rule does not apply.' },
    ],
    quiz: [
      { q: 'How many determinants does Cramer need for n unknowns?', options: ['n + 1', '1', 'n', 'n!'], answer: 0, why: 'det A and one det Aⱼ per unknown.' },
      { q: 'Why do the k ≠ j terms vanish in the proof?', options: ['They have two equal columns, and a flat box has zero volume', 'They are small', 'b is zero', 'They cancel in pairs'], answer: 0, why: 'Two equal columns means the columns are dependent.' },
    ],
  },
  {
    id: 'gr-invertible', module: M, title: 'The invertible matrix theorem', minutes: 12,
    objective: 'Tie together every test you have built: determinant, rank, null space, solutions, inverse.',
    why: { title: 'One fact, many faces', story: 'For a square matrix, a dozen statements are all true together or all false together: det ≠ 0, full rank, only the zero vector in the null space, every system Ax = b solvable exactly once, an inverse exists, the columns are a basis. Each is a different way of saying "the matrix does not squash space flat".' },
    math: [
      'For n × n A, these are equivalent: det A ≠ 0; rank A = n; N(A) = {0}; Ax = b has exactly one solution for every b; A⁻¹ exists; the columns are independent and span ℝⁿ.',
      'A quick test in code: square, and rank n.',
    ],
    notation: [{ tex: t`\det A \neq 0 \iff \operatorname{rank} A = n \iff N(A) = \{\mathbf 0\} \iff A^{-1} \text{ exists}`, say: 'All the same statement.' }],
    predict: { question: 'Is [[1, 2, 3], [4, 5, 6], [7, 8, 9]] invertible? Name three reasons.', answer: 'No: det = 0, rank 2, and (1, −2, 1) is in its null space.' },
    code: [{ append: `function isInvertible(A) {
  return A.length === A[0].length && rank(A) === A.length
}` }],
    explain: [
      { code: 'function isInvertible(A) {', meaning: 'Does A have an inverse?' },
      { code: '  return A.length === A[0].length && rank(A) === A.length', meaning: 'It must be square, with a pivot in every column (full rank).' },
    ],
    tryIt: ['isInvertible([[1, 2, 3], [4, 5, 6], [7, 8, 9]])', 'determinant([[1, 2, 3], [4, 5, 6], [7, 8, 9]])', 'nullSpace([[1, 2, 3], [4, 5, 6], [7, 8, 9]])', 'isInvertible([[1, 2, 3], [4, 5, 6], [7, 8, 10]])', 'isInvertible([[1, 2, 3], [4, 5, 6]])'],
    checks: [
      { call: 'isInvertible([[1, 2, 3], [4, 5, 6], [7, 8, 9]])', expect: false, message: 'Rank 2: not invertible.' },
      { call: 'isInvertible([[1, 2, 3], [4, 5, 6], [7, 8, 10]])', expect: true, message: 'det = −3 ≠ 0: invertible.' },
      { call: 'isInvertible([[1, 2, 3], [4, 5, 6]])', expect: false, message: 'Not square: no two-sided inverse.' },
    ],
    quiz: [
      { q: 'A 3 × 3 matrix has a nonzero vector n with An = 0. What is det A?', options: ['0', '1', 'Could be anything', 'Negative'], answer: 0, why: 'A nonzero null space means not invertible.' },
      { q: 'Why can\'t a 2 × 3 matrix have a two-sided inverse?', options: ['It takes ℝ³ to ℝ²; it must crush some direction, which can\'t be undone', 'Too few entries', 'It can', 'Only if rank 2'], answer: 0, why: 'Rank ≤ 2 < 3, so its null space is not {0}.' },
    ],
    explainBack: { prompt: 'Explain three different ways the lab can tell that [[1, 2, 3], [4, 5, 6], [7, 8, 9]] has no inverse, and what that means for the picture of the matrix as a transformation.', model: 'A matrix scales volumes by its determinant: det2 is the parallelogram area cross2 of the columns, and determinant does elimination, where shears keep det and each swap flips its sign, so det is ± the product of the pivots. Here a column has no pivot, so determinant returns 0. rank counts pivots in rowEchelon and gets 2, less than 3. nullSpace reads the free column from rref and finds (1, −2, 1), which the matrix sends to 0. All say the same thing (the invertible matrix theorem): the matrix squashes 3D space onto a plane, so many points land on the same image and nothing can undo it. inverse would try to rref [A | I] into [I | A⁻¹] and throw, and solveSystem and cramer would report it singular. For an invertible matrix such as [[1, 2, 3], [4, 5, 6], [7, 8, 10]] (det −3), inverse returns A⁻¹ and matMul(A, A⁻¹) is the identity.' },
  },
]
