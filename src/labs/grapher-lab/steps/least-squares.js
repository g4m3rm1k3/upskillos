// Orthogonality and least squares, in matrix.js: perpendicular bases, Gram–Schmidt, QR, and the best fit
// when a system has no exact solution, which is how a calculator's regression works.
// Each step adds 3–15 lines. Checks pass on the reference after the step and fail before it.
const t = String.raw
const M = 'Orthogonality and least squares'

const SCATTER = `const points = [[-6, -3.1], [-4, -2.2], [-2, -0.4], [0, 0.3], [2, 1.6], [4, 2.2], [6, 3.5], [8, 3.9]]
drawGraph(ctx, view, [])
points.forEach(([x, y]) => dot(ctx, toScreenX(x, view), toScreenY(y, view), colors.ink))`

export const leastSquaresSteps = [
  {
    id: 'gr-orthonormal', module: M, title: 'Unit vectors and orthonormal sets', minutes: 12,
    objective: 'Shrink a vector to length 1, and test whether a set of vectors is orthonormal.',
    why: { title: 'The best kind of basis', story: 'Coordinates in a slanted basis needed Cramer\'s rule. In a basis of perpendicular unit vectors they need only dot products: the coordinate along q is just v · q. That is why graphics, signal processing and quantum mechanics all prefer orthonormal bases.' },
    math: [
      'The **unit vector** in v\'s direction is v/‖v‖.',
      'Vectors q₁, …, qₖ are **orthonormal** when each has length 1 and each pair is perpendicular: qᵢ · qⱼ = 1 if i = j, else 0.',
      'Put them as the columns of Q: orthonormal means QᵀQ = I, since entry (i, j) of QᵀQ is qᵢ · qⱼ.',
      'In an orthonormal basis, v = (v · q₁)q₁ + … + (v · qₖ)qₖ: each coordinate is one dot product.',
    ],
    notation: [{ tex: t`Q^TQ = I \iff \mathbf q_i\cdot\mathbf q_j = \begin{cases}1 & i = j\\ 0 & i\neq j\end{cases}`, say: 'Orthonormal columns: Q transpose Q is the identity.' }],
    predict: { question: 'Are (0.6, 0.8) and (−0.8, 0.6) orthonormal? What are the coordinates of (1, 0) in that basis?', answer: 'Yes: lengths 1, dot product 0. Coordinates (0.6, −0.8).' },
    code: [{ append: `function unit(v) {
  return scale(1 / norm(v), v)
}

function isOrthonormal(vectors) {
  return vectors.every((u, i) => vectors.every((v, j) => Math.abs(dotProduct(u, v) - (i === j ? 1 : 0)) < 1e-9))
}` }],
    explain: [
      { code: 'function unit(v) {', meaning: 'The vector of length 1 pointing the same way as v. (normalize is taken: the 3D module uses it later.)' },
      { code: '  return scale(1 / norm(v), v)', meaning: 'Divide by the length.' },
      { code: 'function isOrthonormal(vectors) {', meaning: 'Are these unit vectors, all perpendicular to each other?' },
      { code: '  return vectors.every((u, i) => vectors.every((v, j) => Math.abs(dotProduct(u, v) - (i === j ? 1 : 0)) < 1e-9))', meaning: 'Every pair\'s dot product must be 1 for a vector with itself and 0 for two different ones: QᵀQ = I, checked entry by entry.' },
    ],
    tryIt: ['unit([3, 4])', 'isOrthonormal([[0.6, 0.8], [-0.8, 0.6]])', 'isOrthonormal([[1, 0], [1, 1]])', 'isOrthonormal(transpose(rotation(1)))', '[[0.6, 0.8], [-0.8, 0.6]].map(q => dotProduct([1, 0], q))'],
    checks: [
      { call: 'unit([3, 4]).map(x => Math.round(x * 1e12) / 1e12).join(",")', expect: '0.6,0.8', message: '(3, 4)/5 = (0.6, 0.8).' },
      { call: 'isOrthonormal([[0.6, 0.8], [-0.8, 0.6]])', expect: true, message: 'Unit length and perpendicular.' },
      { call: 'isOrthonormal([[1, 0], [1, 1]])', expect: false, message: '(1, 1) has length √2 and is not perpendicular to (1, 0).' },
    ],
    quiz: [
      { q: 'The columns of a rotation matrix are…', options: ['orthonormal', 'parallel', 'zero', 'of length 2'], answer: 0, why: '(cos θ, sin θ) and (−sin θ, cos θ).' },
      { q: 'If Q has orthonormal columns and is square, what is Q⁻¹?', options: ['Qᵀ', 'Q', '−Q', 'It has none'], answer: 0, why: 'QᵀQ = I.' },
    ],
    recall: [
      { q: 'What does projectOnto(u, v) return?', a: '(u·v)/(v·v) · v: the shadow of u on the line of v. u minus it is perpendicular to v.' },
      { q: 'What is the transpose of a product?', a: '(AB)ᵀ = BᵀAᵀ.' },
      { q: 'When does Ax = b have no solution?', a: 'When b is not a combination of A\'s columns: rank(A) < rank([A | b]).' },
      { q: 'What does solveSystem do?', a: 'augment, rowEchelon with partial pivoting, then backSubstitute.' },
    ],
  },
  {
    id: 'gr-gram-schmidt', module: M, title: 'Gram–Schmidt: straightening a basis', minutes: 15,
    objective: 'Turn any independent vectors into orthonormal ones spanning the same space.',
    why: { title: 'Subtract the shadows', story: 'Take the vectors one at a time. From each, subtract its shadows on the ones already done; what is left is perpendicular to all of them. Scale it to length 1. Jørgen Gram (1883) and Erhard Schmidt (1907) gave this recipe; Laplace had used it a century earlier.' },
    math: [
      'q₁ = v₁/‖v₁‖. Then w₂ = v₂ − (v₂ · q₁)q₁ and q₂ = w₂/‖w₂‖. Then w₃ = v₃ − (v₃·q₁)q₁ − (v₃·q₂)q₂, and so on.',
      'Each subtraction removes the part along a direction already covered (the projection onto a unit vector q is (v · q)q).',
      'If some wₖ is 0, vₖ was a combination of the earlier vectors; skip it. The number of vectors kept is the dimension of the span.',
    ],
    notation: [{ tex: t`\mathbf w_k = \mathbf v_k - \sum_{i<k} (\mathbf v_k\cdot\mathbf q_i)\,\mathbf q_i, \qquad \mathbf q_k = \frac{\mathbf w_k}{\|\mathbf w_k\|}`, say: 'Subtract the shadows on the earlier directions, then make it unit length.' }],
    predict: { question: 'Gram–Schmidt on (3, 4), (1, 0)?', answer: 'q₁ = (0.6, 0.8). w₂ = (1, 0) − 0.6(0.6, 0.8) = (0.64, −0.48), so q₂ = (0.8, −0.6).' },
    code: [{ append: `function gramSchmidt(vectors) {
  const basis = []
  for (const v of vectors) {
    let w = v
    for (const q of basis) w = add(w, scale(-dotProduct(w, q), q))
    if (norm(w) > 1e-10) basis.push(unit(w))
  }
  return basis
}` }],
    explain: [
      { code: 'function gramSchmidt(vectors) {', meaning: 'An orthonormal basis for the span of the given vectors.' },
      { code: '  const basis = []', meaning: 'The orthonormal vectors found so far.' },
      { code: '  for (const v of vectors) {', meaning: 'Take the vectors in order.' },
      { code: '    let w = v', meaning: 'Start from v…' },
      { code: '    for (const q of basis) w = add(w, scale(-dotProduct(w, q), q))', meaning: '…and remove its shadow on each direction already in the basis. (Using the updated w rather than v is the "modified" Gram–Schmidt, which rounds better.)' },
      { code: '    if (norm(w) > 1e-10) basis.push(unit(w))', meaning: 'If something is left, it is a new direction: make it length 1 and keep it. If nothing is left, v added no new direction.' },
      { code: '  return basis', meaning: 'The orthonormal vectors.' },
    ],
    tryIt: ['gramSchmidt([[3, 4], [1, 0]])', 'isOrthonormal(gramSchmidt([[1, 1, 0], [1, 0, 1], [0, 1, 1]]))', 'gramSchmidt([[1, 2], [2, 4]])', 'gramSchmidt([[1, 1, 1], [1, 2, 3], [2, 3, 4]]).length'],
    checks: [
      { call: 'gramSchmidt([[3, 4], [1, 0]])[1].map(x => Math.round(x * 1e9) / 1e9).join(",")', expect: '0.8,-0.6', message: 'The second direction is (0.8, −0.6).' },
      { call: 'isOrthonormal(gramSchmidt([[1, 1, 0], [1, 0, 1], [0, 1, 1]]))', expect: true, message: 'The result must be orthonormal.' },
      { call: 'gramSchmidt([[1, 1, 1], [1, 2, 3], [2, 3, 4]]).length', expect: 2, message: 'The third vector is the sum of the first two, so it adds nothing.' },
    ],
    quiz: [
      { q: 'Does the order of the input vectors matter?', options: ['Yes: the first direction is kept as it is, later ones are adjusted', 'No', 'Only in 3D', 'Only for length'], answer: 0, why: 'q₁ always points along v₁.' },
      { q: 'What does gramSchmidt return for dependent vectors?', options: ['Fewer vectors: only the independent directions', 'An error', 'NaN', 'The same number of vectors'], answer: 0, why: 'A zero leftover is skipped.' },
    ],
  },
  {
    id: 'gr-qr', module: M, title: 'QR: elimination\'s perpendicular cousin', minutes: 12,
    objective: 'Factor A = QR with orthonormal Q and upper triangular R.',
    why: { title: 'Gram–Schmidt as a factorisation', story: 'Gram–Schmidt writes each original column as a combination of the new orthonormal ones: the first column uses only q₁, the second q₁ and q₂, and so on. Recording those weights gives A = QR. It is the stable way to solve least squares and the start of the QR algorithm that finds eigenvalues in every numerical library.' },
    math: [
      'Q has the orthonormal columns from Gram–Schmidt. Since QᵀQ = I, multiplying A = QR by Qᵀ gives R = QᵀA.',
      'R is upper triangular: column k of A lies in the span of q₁ … qₖ, so its dot products with later q\'s are 0.',
    ],
    notation: [{ tex: t`A = QR, \qquad R = Q^T A`, say: 'A is Q times R, and R is Q transpose times A.' }],
    predict: { question: 'Why is R triangular?', answer: 'Column k of A is a combination of q₁ … qₖ only, so qⱼ · (column k) = 0 for j > k.' },
    code: [{ append: `function qr(A) {
  const Q = transpose(gramSchmidt(transpose(A)))
  return { Q: Q, R: matMul(transpose(Q), A) }
}` }],
    explain: [
      { code: 'function qr(A) {', meaning: 'Factor A (with independent columns) as Q times R.' },
      { code: '  const Q = transpose(gramSchmidt(transpose(A)))', meaning: 'Gram–Schmidt works on a list of vectors, and the rows of Aᵀ are A\'s columns. The orthonormal vectors come back as a list; transposing makes them Q\'s columns.' },
      { code: '  return { Q: Q, R: matMul(transpose(Q), A) }', meaning: 'R = QᵀA.' },
    ],
    tryIt: ['qr([[3, 1], [4, 0]])', 'matMul(qr([[3, 1], [4, 0]]).Q, qr([[3, 1], [4, 0]]).R)', 'qr([[1, 1], [1, 0], [0, 1]]).R'],
    checks: [
      { call: 'Math.abs(qr([[1, 2], [3, 4], [5, 6]]).R[1][0]) < 1e-9', expect: true, message: 'R must be upper triangular: the entry below the diagonal is 0.' },
      { call: 'JSON.stringify(matMul(qr([[3, 1], [4, 0]]).Q, qr([[3, 1], [4, 0]]).R).map(r => r.map(x => Math.round(x * 1e9) / 1e9)))', expect: '[[3,1],[4,0]]', message: 'Q times R must give A back.' },
    ],
    quiz: [
      { q: 'What are the diagonal entries of R?', options: ['The lengths ‖wₖ‖ found in Gram–Schmidt (positive)', 'Always 1', 'The eigenvalues', 'Zero'], answer: 0, why: 'Column k = (stuff)q₁ + … + ‖wₖ‖qₖ.' },
      { q: 'What shape is Q for a 3 × 2 matrix A?', options: ['3 × 2', '2 × 2', '3 × 3', '2 × 3'], answer: 0, why: 'Two orthonormal columns in ℝ³.' },
    ],
  },
  {
    id: 'gr-least-squares', module: M, title: 'Least squares: the best wrong answer', minutes: 15,
    objective: 'When Ax = b has no solution, find the x that makes Ax as close to b as possible.',
    why: { title: 'Gauss finds Ceres', story: 'On New Year\'s Day 1801 Piazzi spotted a new object, Ceres, tracked it for 41 days, then lost it behind the Sun. Astronomers had more observations than unknowns, and no orbit fitted all of them exactly. Gauss, aged 24, chose the orbit that made the sum of squared errors smallest, predicted where Ceres would reappear, and was right.' },
    math: [
      'Ax ranges over the column space of A. If b is not in it, the closest point is the projection of b onto that space, and its error e = b − Ax is perpendicular to every column.',
      'Perpendicular to every column: Aᵀ(b − Ax) = 0, so the **normal equations** $A^TA\\,\\hat{\\mathbf x} = A^T\\mathbf b$.',
      'AᵀA is square and, when A\'s columns are independent, invertible. So x̂ is found with solveSystem.',
    ],
    notation: [{ tex: t`A^TA\,\hat{\mathbf x} = A^T\mathbf b`, say: 'The normal equations.' }],
    predict: { question: 'x = 1, y = 1, x + y = 0 has no solution. What is the least squares (x, y)?', answer: 'AᵀA = [[2, 1], [1, 2]], Aᵀb = (1, 1): x = y = 1/3.' },
    code: [{ append: `function leastSquares(A, b) {
  const At = transpose(A)
  return solveSystem(matMul(At, A), matVec(At, b))
}` }],
    explain: [
      { code: 'function leastSquares(A, b) {', meaning: 'The x that makes ‖Ax − b‖ as small as possible.' },
      { code: '  const At = transpose(A)', meaning: 'Aᵀ, used twice.' },
      { code: '  return solveSystem(matMul(At, A), matVec(At, b))', meaning: 'Solve the normal equations AᵀAx = Aᵀb with elimination.' },
    ],
    tryIt: ['leastSquares([[1, 0], [0, 1], [1, 1]], [1, 1, 0])', 'matVec([[1, 0], [0, 1], [1, 1]], [1 / 3, 1 / 3])', 'leastSquares([[1, 1], [1, 2]], [3, 5])', 'solveSystem([[1, 1], [1, 2]], [3, 5])'],
    checks: [
      { call: 'leastSquares([[1, 0], [0, 1], [1, 1]], [1, 1, 0]).map(x => Math.round(x * 1e9) / 1e9).join(",")', expect: '0.333333333,0.333333333', message: 'x = y = 1/3.' },
      { call: 'leastSquares([[1, 1], [1, 2]], [3, 5]).map(x => Math.round(x * 1e9) / 1e9).join(",")', expect: '1,2', message: 'If an exact solution exists, least squares finds it.' },
    ],
    quiz: [
      { q: 'Why "squares"?', options: ['It minimises the sum of squared errors, which is ‖Ax − b‖²', 'It uses square matrices', 'The answer is squared', 'Tradition only'], answer: 0, why: 'Squares make the minimum a clean projection, and smooth to find.' },
      { q: 'At the best x̂, the error b − Ax̂ is…', options: ['perpendicular to every column of A', 'zero', 'parallel to b', 'the smallest entry'], answer: 0, why: 'That is exactly Aᵀ(b − Ax̂) = 0.' },
    ],
    proof: { title: 'Why the perpendicular error is the smallest', claim: 'If Aᵀ(b − Ax̂) = 0, then ‖Ax − b‖ ≥ ‖Ax̂ − b‖ for every x.', steps: ['Write Ax − b = A(x − x̂) + (Ax̂ − b). The first part is in the column space; call it p.', 'The second part is −e, with e perpendicular to every column, hence to p: p · e = (x − x̂)ᵀAᵀe = 0.', 'Pythagoras: ‖Ax − b‖² = ‖p‖² + ‖e‖² ≥ ‖e‖², with equality when p = 0.'] },
  },
  {
    id: 'gr-fit-line', module: M, title: 'Fitting a line to data', minutes: 12,
    objective: 'Find the line y = mx + c that best fits a cloud of points: linear regression.',
    why: { title: 'The LinReg button', story: 'A TI calculator\'s LinReg takes a list of points and returns the best slope and intercept. Behind it is exactly the last step: each point gives an equation m·xᵢ + c = yᵢ, too many equations for two unknowns, so take the least squares answer. Galton and Pearson made this "regression" the core of statistics.' },
    math: [
      'Each point gives one row: $\\begin{pmatrix} x_i & 1 \\end{pmatrix}\\begin{pmatrix} m \\\\ c \\end{pmatrix} = y_i$. So A has rows [xᵢ, 1] and b = (y₁, …, yₙ).',
      'The least squares (m, c) minimises the sum of squared vertical distances from the points to the line.',
      'The normal equations work out to the familiar formulas: m = Sxy/Sxx and c = ȳ − m x̄.',
    ],
    predict: { question: 'Fit a line to (0, 0), (1, 1), (2, 1), (3, 2).', answer: 'x̄ = 1.5, ȳ = 1, Sxy = 3, Sxx = 5: m = 0.6, c = 0.1.' },
    code: [{ append: `function fitLine(points) {
  const A = points.map(([x]) => [x, 1])
  const b = points.map(([, y]) => y)
  const [m, c] = leastSquares(A, b)
  return { m: m, c: c }
}` }],
    explain: [
      { code: 'function fitLine(points) {', meaning: 'The least squares line through a list of [x, y] points.' },
      { code: '  const A = points.map(([x]) => [x, 1])', meaning: 'One row [x, 1] per point: the coefficients of m and c in m·x + c.' },
      { code: '  const b = points.map(([, y]) => y)', meaning: 'The y values. [, y] skips the first entry and takes the second.' },
      { code: '  const [m, c] = leastSquares(A, b)', meaning: 'Solve in the least squares sense, and name the two numbers.' },
      { code: '  return { m: m, c: c }', meaning: 'Slope and intercept.' },
    ],
    picture: `${SCATTER}
const fit = fitLine(points)
plotFunction(ctx, view, x => fit.m * x + fit.c, colors.curves[0])`,
    tryIt: ['fitLine([[0, 0], [1, 1], [2, 1], [3, 2]])', 'fitLine([[1, 3], [2, 5], [3, 7]])', 'fitLine([[-6, -3.1], [-4, -2.2], [-2, -0.4], [0, 0.3], [2, 1.6], [4, 2.2], [6, 3.5], [8, 3.9]])'],
    checks: [
      { call: 'Math.round(fitLine([[0, 0], [1, 1], [2, 1], [3, 2]]).m * 1e9) / 1e9', expect: 0.6, message: 'Slope 0.6.' },
      { call: 'Math.round(fitLine([[0, 0], [1, 1], [2, 1], [3, 2]]).c * 1e9) / 1e9', expect: 0.1, message: 'Intercept 0.1.' },
      { call: 'Math.round(fitLine([[1, 3], [2, 5], [3, 7]]).m * 1e9) / 1e9', expect: 2, message: 'Points exactly on y = 2x + 1 give that line.' },
    ],
    quiz: [
      { q: 'Which distances does the fit minimise?', options: ['Vertical ones (in y), squared and added', 'Perpendicular ones', 'Horizontal ones', 'The largest one'], answer: 0, why: 'The equations are in y; errors are yᵢ − (mxᵢ + c).' },
      { q: 'Does the least squares line always pass through (x̄, ȳ)?', options: ['Yes: c = ȳ − m x̄', 'No', 'Only for 2 points', 'Only if m > 0'], answer: 0, why: 'The second normal equation says the errors add to 0.' },
    ],
  },
  {
    id: 'gr-fit-polynomial', module: M, title: 'Fitting curves: polynomial regression', minutes: 12,
    objective: 'Fit a polynomial of any degree by the same method: only the columns change.',
    why: { title: 'Linear algebra fits curves', story: 'A parabola y = a + bx + cx² is not a line, yet fitting it is still a linear problem: the unknowns a, b, c appear linearly. Each point gives a row [1, x, x²]. The same leastSquares does the work, which is why "linear" regression can fit curves.' },
    math: [
      'Degree d: rows $[1, x_i, x_i^2, \\dots, x_i^d]$, unknowns the coefficients. This A is a **Vandermonde matrix**.',
      'With as many points as unknowns (d + 1 points), the fit passes through every point: the interpolating polynomial. Simpson\'s rule (Module 9) uses the d = 2 case: a parabola through three points.',
      'Too high a degree chases the noise (overfitting): a lesson that carries straight into machine learning.',
    ],
    predict: { question: 'Fit a parabola to (−2, 3), (−1, 0), (0, −1), (1, 0), (2, 3).', answer: 'They lie exactly on x² − 1: coefficients (−1, 0, 1).' },
    code: [{ append: `function fitPolynomial(points, degree) {
  const A = points.map(([x]) => Array.from({ length: degree + 1 }, (_, k) => x ** k))
  const b = points.map(([, y]) => y)
  return leastSquares(A, b)
}` }],
    explain: [
      { code: 'function fitPolynomial(points, degree) {', meaning: 'Coefficients a₀, a₁, …, a_d of the best fitting polynomial of the given degree.' },
      { code: '  const A = points.map(([x]) => Array.from({ length: degree + 1 }, (_, k) => x ** k))', meaning: 'One row per point: 1, x, x², …, x^degree.' },
      { code: '  const b = points.map(([, y]) => y)', meaning: 'The y values.' },
      { code: '  return leastSquares(A, b)', meaning: 'The same least squares as for a line.' },
    ],
    picture: `${SCATTER}
const line = fitPolynomial(points, 1)
const cubic = fitPolynomial(points, 3)
plotFunction(ctx, view, x => line[0] + line[1] * x, colors.curves[0])
plotFunction(ctx, view, x => cubic.reduce((total, a, k) => total + a * x ** k, 0), colors.curves[1])`,
    tryIt: ['fitPolynomial([[-2, 3], [-1, 0], [0, -1], [1, 0], [2, 3]], 2)', 'fitPolynomial([[0, 0], [1, 1], [2, 1], [3, 2]], 1)', 'fitPolynomial([[-6, -3.1], [-4, -2.2], [-2, -0.4], [0, 0.3], [2, 1.6], [4, 2.2], [6, 3.5], [8, 3.9]], 3)'],
    checks: [
      { call: 'fitPolynomial([[-2, 3], [-1, 0], [0, -1], [1, 0], [2, 3]], 2).map(x => Math.round(x * 1e9) / 1e9).join(",")', expect: '-1,0,1', message: 'The points lie on x² − 1.' },
      { call: 'fitPolynomial([[0, 0], [1, 1], [2, 1], [3, 2]], 1).map(x => Math.round(x * 1e9) / 1e9).join(",")', expect: '0.1,0.6', message: 'Degree 1 matches fitLine: c = 0.1, m = 0.6.' },
    ],
    quiz: [
      { q: 'Why is fitting a parabola still linear algebra?', options: ['The unknown coefficients appear linearly, even though x appears squared', 'Parabolas are lines', 'It isn\'t', 'Because of the transpose'], answer: 0, why: 'Linear in the unknowns is what matters.' },
      { q: 'You fit degree 7 through 8 noisy points. What happens?', options: ['It passes through all 8 exactly and wiggles wildly between them: overfitting', 'It gives a line', 'It fails', 'It is the best possible fit for new data'], answer: 0, why: '8 unknowns, 8 equations: an exact fit to the noise.' },
    ],
    explainBack: { prompt: 'Explain how the lab fits the best line to a cloud of points, why the normal equations give the best fit, and how the same code fits a parabola.', model: 'Each point (xᵢ, yᵢ) gives one equation m·xᵢ + c = yᵢ; fitLine builds A with rows [xᵢ, 1] and b the y values. With more points than unknowns there is usually no exact solution: b is not in the column space of A. Least squares picks x̂ so that the error b − Ax̂ is perpendicular to every column, Aᵀ(b − Ax̂) = 0, which are the normal equations AᵀAx̂ = Aᵀb. By Pythagoras, any other x adds a column-space part to the error, so x̂ has the smallest sum of squared vertical distances. leastSquares builds AᵀA and Aᵀb with transpose, matMul and matVec, and solves with solveSystem. fitPolynomial only changes the rows to [1, x, x², …] (a Vandermonde matrix): the unknowns still appear linearly. Orthonormal bases (unit, gramSchmidt, qr) give a more stable route to the same answer, since with A = QR the normal equations become Rx = Qᵀb.' },
  },
]
