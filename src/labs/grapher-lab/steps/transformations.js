// Matrices as transformations of the plane, in matrix.js. A matrix is shown as what it does to the grid:
// columns are where the basis arrows land, multiplying matrices is doing one move after another.
// Each step adds 3–15 lines. Checks pass on the reference after the step and fail before it.
const t = String.raw
const M = 'Matrices as transformations'

const GRID = `const box = { xmin: -5, xmax: 5, ymin: -3.125, ymax: 3.125, width: view.width, height: view.height }
drawGraph(ctx, box, [])`

export const transformations = [
  {
    id: 'gr-mat-vec', module: M, title: 'A matrix acting on a vector', minutes: 12,
    objective: 'Multiply a matrix by a vector, row by row, and read the answer as a combination of columns.',
    why: { title: 'A machine that moves every point', story: 'A 2 × 2 matrix is a rule that moves every point of the plane: stretch, turn, shear, flip. Cayley wrote matrices down as objects of their own in 1858. Every 3D game moves millions of vertices through matrices each frame; our 3D camera in Part 5 will do it too.' },
    math: [
      'A matrix is a grid of numbers. We store it as an array of rows: $A = \\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}$ is [[a, b], [c, d]].',
      '**Row view**: each entry of Av is a row of A dotted with v: $A\\mathbf{v} = (a v_1 + b v_2,\\; c v_1 + d v_2)$.',
      '**Column view**: the same numbers are $v_1 \\cdot \\text{column}_1 + v_2 \\cdot \\text{column}_2$. A matrix times a vector is a linear combination of its columns.',
    ],
    notation: [{ tex: t`\begin{pmatrix} a & b \\ c & d \end{pmatrix}\begin{pmatrix} x \\ y \end{pmatrix} = x\begin{pmatrix} a \\ c \end{pmatrix} + y\begin{pmatrix} b \\ d \end{pmatrix}`, say: 'A matrix times a vector combines the columns with the vector\'s entries as weights.' }],
    predict: { question: 'Compute [[2, 1], [0, 1]] times (3, 4), both ways.', answer: 'Rows: (6 + 4, 0 + 4) = (10, 4). Columns: 3·(2, 0) + 4·(1, 1) = (10, 4).' },
    code: [{ append: `function matVec(A, v) {
  return A.map(row => dotProduct(row, v))
}` }],
    explain: [
      { code: 'function matVec(A, v) {', meaning: 'The matrix A (an array of rows) applied to the vector v.' },
      { code: '  return A.map(row => dotProduct(row, v))', meaning: 'One entry per row: that row dotted with v.' },
    ],
    tryIt: ['matVec([[2, 1], [0, 1]], [3, 4])', 'matVec([[1, 0], [0, 1]], [3, 4])', 'matVec([[0, -1], [1, 0]], [1, 0])', 'matVec([[1, 2, 3], [4, 5, 6]], [1, 0, -1])'],
    checks: [
      { call: 'matVec([[2, 1], [0, 1]], [3, 4]).join(",")', expect: '10,4', message: '(2·3 + 1·4, 0·3 + 1·4) = (10, 4).' },
      { call: 'matVec([[1, 2, 3], [4, 5, 6]], [1, 0, -1]).join(",")', expect: '-2,-2', message: 'A 2 × 3 matrix takes 3D vectors to 2D ones.' },
    ],
    quiz: [
      { q: 'What does [[1, 0], [0, 1]] do?', options: ['Nothing: it is the identity, every v stays put', 'Rotates by 90°', 'Swaps x and y', 'Doubles everything'], answer: 0, why: 'x·(1, 0) + y·(0, 1) = (x, y).' },
      { q: 'A matrix with 2 rows and 3 columns takes vectors of which size?', options: ['3 in, 2 out', '2 in, 3 out', '6', '2 in, 2 out'], answer: 0, why: 'Each row dots with the input, so the input has 3 entries; one output per row.' },
    ],
    recall: [
      { q: 'What is a linear combination?', a: 'c₁v₁ + … + cₖvₖ: scale each vector and add (combine).' },
      { q: 'What does dotProduct(u, v) compute?', a: 'u₁v₁ + … + uₙvₙ.' },
      { q: 'What does cross2(u, v) measure?', a: 'The signed area of the parallelogram on u and v; zero when they are parallel.' },
      { q: 'How did the 3D module rotate a point around the z-axis?', a: 'rotateZ: x′ = x cos θ − y sin θ, y′ = x sin θ + y cos θ: a rotation matrix in disguise.' },
    ],
  },
  {
    id: 'gr-columns', module: M, title: 'Columns are where the axes land', minutes: 10,
    objective: 'Read a matrix\'s columns as the images of (1, 0) and (0, 1).',
    why: { title: 'Two arrows tell everything', story: 'Where does the matrix send (1, 0)? To its first column. And (0, 1)? To its second. Since every vector is a combination of those two, knowing where they land tells you where everything lands. This is the most useful way to read a matrix: look at its columns.' },
    math: [
      'A(1, 0) = column 1 and A(0, 1) = column 2.',
      'So to build the matrix of a move, ask where the two unit arrows go and write them as columns. A 90° anticlockwise turn sends (1, 0) to (0, 1) and (0, 1) to (−1, 0): $\\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix}$.',
      'Why everything else follows: A(x, y) = A(x(1, 0) + y(0, 1)) = x·A(1, 0) + y·A(0, 1). That is **linearity**: matrices respect combinations.',
    ],
    predict: { question: 'Which matrix reflects in the x-axis?', answer: '(1, 0) stays, (0, 1) goes to (0, −1): [[1, 0], [0, −1]].' },
    code: [{ append: `function column(A, j) {
  return A.map(row => row[j])
}` }],
    explain: [
      { code: 'function column(A, j) {', meaning: 'Column j of A (counting from 0).' },
      { code: '  return A.map(row => row[j])', meaning: 'Entry j of every row.' },
    ],
    tryIt: ['column([[2, 1], [0, 1]], 0)', 'matVec([[2, 1], [0, 1]], [1, 0])', 'column([[0, -1], [1, 0]], 1)', 'matVec([[0, -1], [1, 0]], [0, 1])'],
    checks: [
      { call: 'column([[2, 1], [0, 3]], 1).join(",")', expect: '1,3', message: 'The second column of [[2, 1], [0, 3]] is (1, 3).' },
      { call: 'matVec([[2, 1], [0, 3]], [0, 1]).join(",") === column([[2, 1], [0, 3]], 1).join(",")', expect: true, message: 'A(0, 1) must equal column 2.' },
    ],
    quiz: [
      { q: 'Which matrix swaps x and y (reflects in the line y = x)?', options: ['[[0, 1], [1, 0]]', '[[1, 0], [0, 1]]', '[[0, −1], [1, 0]]', '[[1, 1], [1, 1]]'], answer: 0, why: '(1, 0) → (0, 1) and (0, 1) → (1, 0).' },
      { q: 'What does linearity say about A(2u + 3v)?', options: ['2Au + 3Av', 'A(5u + 5v)', '6A(uv)', 'Nothing'], answer: 0, why: 'Matrices respect scaling and adding.' },
    ],
  },
  {
    id: 'gr-transform-grid', module: M, title: 'Seeing a matrix: the transformed grid', minutes: 14,
    objective: 'Draw the whole grid moved by a matrix: lines stay straight, parallel and evenly spaced.',
    why: { title: 'The picture that makes it click', story: 'Draw every grid line, then move each one through the matrix. The squares become a grid of equal parallelograms. That picture is what "linear" means: straight lines stay straight, the origin stays put, equal spacing stays equal. 3Blue1Brown made this view famous; it is the best way to see a matrix.' },
    math: [
      'A line through p and q goes to the line through Ap and Aq, because A(p + t(q − p)) = Ap + t(Aq − Ap). So moving each grid line\'s two endpoints is enough.',
      'The unit square goes to the parallelogram on the two columns. Its area is the scale factor for every area: the **determinant**, coming in a later module.',
      'The picture shows the shear [[1, 1], [0, 1]]: horizontal lines slide sideways, more the higher they are.',
    ],
    predict: { question: 'What will [[2, 0], [0, 0.5]] do to the grid?', answer: 'Stretch it 2× across and squash it to half height: squares become wide rectangles of the same area.' },
    code: [{ append: `function drawTransformed(ctx, view, A, color) {
  ctx.strokeStyle = color
  ctx.lineWidth = 1
  for (let k = -10; k <= 10; k = k + 1) {
    for (const [p, q] of [[[k, -10], [k, 10]], [[-10, k], [10, k]]]) {
      const a = matVec(A, p)
      const b = matVec(A, q)
      line(ctx, toScreenX(a[0], view), toScreenY(a[1], view), toScreenX(b[0], view), toScreenY(b[1], view))
    }
  }
  drawArrow(ctx, view, [0, 0], column(A, 0), color)
  drawArrow(ctx, view, [0, 0], column(A, 1), color)
}` }],
    explain: [
      { code: 'function drawTransformed(ctx, view, A, color) {', meaning: 'Draw the grid of lines x = k and y = k, each moved by the matrix A, plus the two column arrows.' },
      { code: '  ctx.strokeStyle = color', meaning: 'The grid colour.' },
      { code: '  ctx.lineWidth = 1', meaning: 'Thin lines, so the moved grid doesn\'t hide the curves.' },
      { code: '  for (let k = -10; k <= 10; k = k + 1) {', meaning: 'For each whole number k from −10 to 10…' },
      { code: '    for (const [p, q] of [[[k, -10], [k, 10]], [[-10, k], [10, k]]]) {', meaning: '…two segments: the vertical line x = k and the horizontal line y = k, each by its two ends.' },
      { code: '      const a = matVec(A, p)', meaning: 'Move one end…' },
      { code: '      const b = matVec(A, q)', meaning: '…and the other.' },
      { code: '      line(ctx, toScreenX(a[0], view), toScreenY(a[1], view), toScreenX(b[0], view), toScreenY(b[1], view))', meaning: 'Join them: a straight line goes to a straight line, so two points are enough.' },
      { code: '  drawArrow(ctx, view, [0, 0], column(A, 0), color)', meaning: 'Where (1, 0) went…' },
      { code: '  drawArrow(ctx, view, [0, 0], column(A, 1), color)', meaning: '…and where (0, 1) went.' },
    ],
    picture: `${GRID}
drawTransformed(ctx, box, [[1, 1], [0, 1]], colors.curves[0])`,
    tryIt: ['matVec([[1, 1], [0, 1]], [0, 2])', 'matVec([[1, 1], [0, 1]], [3, 0])', 'typeof drawTransformed'],
    checks: [
      { call: 'typeof drawTransformed', expect: 'function', message: 'Define drawTransformed.' },
      { call: 'matVec([[1, 1], [0, 1]], [0, 2]).join(",")', expect: '2,2', message: 'The shear slides the point at height 2 two units right.' },
    ],
    quiz: [
      { q: 'Under any matrix, where does the origin go?', options: ['Nowhere: A0 = 0', 'To the first column', 'Anywhere', 'To (1, 1)'], answer: 0, why: 'Every entry of A0 is a row dotted with 0.' },
      { q: 'Can a matrix bend a straight line into a curve?', options: ['No: lines go to lines (or squash to a point)', 'Yes, rotations do', 'Only shears', 'Only in 3D'], answer: 0, why: 'A(p + t d) = Ap + t Ad is a line again (a point if Ad = 0).' },
    ],
  },
  {
    id: 'gr-named-matrices', module: M, title: 'Rotations, stretches and shears', minutes: 12,
    objective: 'Build the matrices of the basic moves from where they send the two axes.',
    why: { title: 'A toolkit of moves', story: 'Rotate by θ, stretch by different amounts across and up, shear sideways: these three, combined, make every 2 × 2 matrix (that is the singular value decomposition, at the end of Part 4). Each is built by the column rule: where do (1, 0) and (0, 1) go?' },
    math: [
      'Rotation by θ: (1, 0) goes to (cos θ, sin θ) and (0, 1) to (−sin θ, cos θ): $R_\\theta = \\begin{pmatrix} \\cos\\theta & -\\sin\\theta \\\\ \\sin\\theta & \\cos\\theta \\end{pmatrix}$.',
      'Stretch: $\\begin{pmatrix} s_x & 0 \\\\ 0 & s_y \\end{pmatrix}$. Shear: $\\begin{pmatrix} 1 & k \\\\ 0 & 1 \\end{pmatrix}$, which slides each point sideways by k times its height.',
    ],
    notation: [{ tex: t`R_\theta = \begin{pmatrix} \cos\theta & -\sin\theta \\ \sin\theta & \cos\theta \end{pmatrix}`, say: 'The rotation matrix.' }],
    predict: { question: 'Rotate (2, 0) by 90°. Rotate (1, 1) by 45°.', answer: '(0, 2). (0, √2): a 45° turn lines (1, 1) up with the y-axis.' },
    code: [{ append: `function rotation(theta) {
  return [[Math.cos(theta), -Math.sin(theta)], [Math.sin(theta), Math.cos(theta)]]
}

function stretch(sx, sy) {
  return [[sx, 0], [0, sy]]
}

function shear(k) {
  return [[1, k], [0, 1]]
}` }],
    explain: [
      { code: 'function rotation(theta) {', meaning: 'The matrix that turns the plane anticlockwise by theta radians.' },
      { code: '  return [[Math.cos(theta), -Math.sin(theta)], [Math.sin(theta), Math.cos(theta)]]', meaning: 'Its columns are the turned axes, (cos θ, sin θ) and (−sin θ, cos θ), written here as rows.' },
      { code: 'function stretch(sx, sy) {', meaning: 'Stretch by sx across and sy up.' },
      { code: '  return [[sx, 0], [0, sy]]', meaning: 'A diagonal matrix: each axis is scaled on its own.' },
      { code: 'function shear(k) {', meaning: 'Slide each point sideways by k times its height.' },
      { code: '  return [[1, k], [0, 1]]', meaning: '(1, 0) stays; (0, 1) goes to (k, 1).' },
    ],
    picture: `${GRID}
drawTransformed(ctx, box, rotation(Math.PI / 6), colors.curves[1])`,
    tryIt: ['matVec(rotation(Math.PI / 2), [2, 0])', 'matVec(rotation(Math.PI / 4), [1, 1])', 'matVec(stretch(2, 0.5), [3, 4])', 'norm(matVec(rotation(1), [3, 4]))'],
    checks: [
      { call: 'matVec(rotation(Math.PI / 2), [2, 0]).map(x => Math.round(x * 1e12) / 1e12).join(",")', expect: '0,2', message: 'A quarter turn takes (2, 0) to (0, 2).' },
      { call: 'norm(matVec(rotation(1), [3, 4]))', expect: 5, tolerance: 1e-12, message: 'Rotations keep lengths.' },
      { call: 'matVec(shear(2), [1, 3]).join(",")', expect: '7,3', message: 'Shear by 2: (1 + 2·3, 3).' },
    ],
    quiz: [
      { q: 'What is rotation(θ) applied twice?', options: ['rotation(2θ)', 'rotation(θ²)', 'The identity', 'stretch(2, 2)'], answer: 0, why: 'Turning by θ and then θ again turns by 2θ; this gives the double-angle formulas.' },
      { q: 'Which move keeps areas but not angles?', options: ['A shear', 'A rotation', 'A stretch by 2 in both directions', 'None'], answer: 0, why: 'A shear\'s parallelograms have the same base and height as the squares.' },
    ],
  },
  {
    id: 'gr-mat-mul', module: M, title: 'Multiplying matrices is composing moves', minutes: 14,
    objective: 'Multiply two matrices, and see that AB means "do B, then A".',
    why: { title: 'Why the strange rule is right', story: 'The row-times-column rule for multiplying matrices looks arbitrary until you ask: what single matrix does "first B, then A"? Its columns are A applied to B\'s columns, and writing that out gives exactly the rule. Cayley defined it this way in 1858 for that reason.' },
    math: [
      '$(AB)\\mathbf{v} = A(B\\mathbf{v})$: AB is "do B first, then A". Read right to left, like f(g(x)).',
      'Entry (i, j) of AB is row i of A dotted with column j of B.',
      'Order matters: rotate-then-shear is a different move from shear-then-rotate. Matrix multiplication is **not commutative**. It is associative: (AB)C = A(BC).',
    ],
    notation: [{ tex: t`(AB)_{ij} = \sum_k A_{ik} B_{kj}`, say: 'Entry i j of A B is row i of A dotted with column j of B.' }],
    predict: { question: 'Compute AB and BA for A = [[0, 1], [1, 0]] (swap) and B = [[2, 0], [0, 1]] (stretch x).', answer: 'AB = [[0, 1], [2, 0]], BA = [[0, 2], [1, 0]]: different.' },
    code: [{ append: `function matMul(A, B) {
  return A.map(row => B[0].map((_, j) => dotProduct(row, column(B, j))))
}` }],
    explain: [
      { code: 'function matMul(A, B) {', meaning: 'The product AB: first B, then A.' },
      { code: '  return A.map(row => B[0].map((_, j) => dotProduct(row, column(B, j))))', meaning: 'For each row of A, and each column index j of B (B[0] has one entry per column; _ means "value not needed"), dot the row with column j.' },
    ],
    tryIt: ['matMul([[0, 1], [1, 0]], [[2, 0], [0, 1]])', 'matMul([[2, 0], [0, 1]], [[0, 1], [1, 0]])', 'matMul(rotation(0.3), rotation(0.4))', 'rotation(0.7)', 'matMul([[1, 2, 3]], [[1], [1], [1]])'],
    checks: [
      { call: 'JSON.stringify(matMul([[0, 1], [1, 0]], [[2, 0], [0, 1]]))', expect: '[[0,1],[2,0]]', message: 'Swap after stretch: [[0, 1], [2, 0]].' },
      { call: 'matVec(matMul([[1, 2], [3, 4]], [[0, 1], [5, -1]]), [2, 3]).join(",") === matVec([[1, 2], [3, 4]], matVec([[0, 1], [5, -1]], [2, 3])).join(",")', expect: true, message: '(AB)v must equal A(Bv).' },
      { call: 'JSON.stringify(matMul([[1, 2, 3]], [[1], [1], [1]]))', expect: '[[6]]', message: 'A 1 × 3 times a 3 × 1 is 1 × 1: a dot product.' },
    ],
    quiz: [
      { q: 'You want to rotate by 30°, then stretch x by 2. Which product?', options: ['stretch(2, 1) · rotation(π/6)', 'rotation(π/6) · stretch(2, 1)', 'Either', 'Their sum'], answer: 0, why: 'The move done first goes on the right.' },
      { q: 'For which sizes can AB be formed?', options: ['A\'s number of columns equals B\'s number of rows', 'Same size only', 'Square only', 'Any'], answer: 0, why: 'Each row of A is dotted with a column of B, so they need the same length.' },
    ],
    proof: { title: 'Why the product rule is "row times column"', claim: 'If AB is the matrix of "B then A", its entry (i, j) is (row i of A) · (column j of B).', steps: ['Column j of a matrix is where it sends the j-th unit vector eⱼ. So column j of AB is (AB)eⱼ = A(Beⱼ) = A · (column j of B).', 'A times a vector is computed row by row: entry i of A·(column j of B) is (row i of A) · (column j of B).', 'That is entry (i, j) of AB. Associativity, (AB)C = A(BC), follows because both mean "C, then B, then A".'] },
  },
  {
    id: 'gr-transpose', module: M, title: 'Transpose and identity', minutes: 10,
    objective: 'Flip a matrix across its diagonal, and build the do-nothing matrix of any size.',
    why: { title: 'Two matrices you will meet everywhere', story: 'The identity I is the 1 of matrices: AI = IA = A. The transpose Aᵀ swaps rows and columns; it turns up in least squares, in dot products (u · v = uᵀv), and in rotations, whose transpose is their inverse.' },
    math: [
      '$(A^T)_{ij} = A_{ji}$: row i of Aᵀ is column i of A.',
      'The identity $I_n$ has 1 on the diagonal and 0 elsewhere.',
      'Rules: $(AB)^T = B^T A^T$ (the order reverses) and, for a rotation, $R^T R = I$.',
    ],
    predict: { question: 'Transpose [[1, 2, 3], [4, 5, 6]].', answer: '[[1, 4], [2, 5], [3, 6]]: a 3 × 2 matrix.' },
    code: [{ append: `function transpose(A) {
  return A[0].map((_, j) => column(A, j))
}

function identity(n) {
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))
}` }],
    explain: [
      { code: 'function transpose(A) {', meaning: 'Aᵀ: rows become columns.' },
      { code: '  return A[0].map((_, j) => column(A, j))', meaning: 'Row j of the answer is column j of A, for each column index j.' },
      { code: 'function identity(n) {', meaning: 'The n × n identity matrix.' },
      { code: '  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))', meaning: 'Array.from builds an array of a given length from a function of the index: n rows, each with 1 where the column index equals the row index.' },
    ],
    tryIt: ['transpose([[1, 2, 3], [4, 5, 6]])', 'identity(3)', 'matMul(transpose(rotation(0.5)), rotation(0.5))', 'JSON.stringify(transpose(matMul([[1, 2], [3, 4]], [[0, 1], [1, 1]]))) === JSON.stringify(matMul(transpose([[0, 1], [1, 1]]), transpose([[1, 2], [3, 4]])))'],
    checks: [
      { call: 'JSON.stringify(transpose([[1, 2, 3], [4, 5, 6]]))', expect: '[[1,4],[2,5],[3,6]]', message: 'A 2 × 3 matrix transposes to 3 × 2.' },
      { call: 'JSON.stringify(identity(2))', expect: '[[1,0],[0,1]]', message: 'I₂ = [[1, 0], [0, 1]].' },
      { call: 'JSON.stringify(matMul([[2, 3], [4, 5]], identity(2)))', expect: '[[2,3],[4,5]]', message: 'AI = A.' },
    ],
    quiz: [
      { q: 'Why does RᵀR = I for a rotation?', options: ['Its columns are perpendicular unit vectors, so column · column is 1 or 0', 'All matrices satisfy it', 'Because cos² + sin² = 2', 'It doesn\'t'], answer: 0, why: 'Entry (i, j) of RᵀR is column i · column j.' },
      { q: 'What is (AB)ᵀ?', options: ['BᵀAᵀ', 'AᵀBᵀ', 'AB', 'BA'], answer: 0, why: 'Like taking off shoes and socks: the order reverses.' },
    ],
  },
  {
    id: 'gr-transform-curve', module: M, title: 'Moving a whole graph', minutes: 12,
    objective: 'Send every point of a graph through a matrix and draw the moved curve.',
    why: { title: 'The graph is redrawn through the matrix', story: 'Our calculator draws y = f(x). Through a matrix, the parabola turns into a tilted parabola, the sine wave into a slanted wave, the unit circle into an ellipse. A graph is a parametric curve (t, f(t)), so moving it is one line of code: transform the point, then draw it with plotParametric.' },
    math: [
      'The graph of f is the curve t ↦ (t, f(t)). Through A it becomes t ↦ A(t, f(t)).',
      'The unit circle (cos t, sin t) through a matrix becomes an ellipse (or a segment, if the matrix squashes the plane). The ellipse\'s axes reveal the matrix\'s stretches, which the singular value decomposition will make exact.',
    ],
    predict: { question: 'What happens to y = x² under rotation(π/2)?', answer: 'It becomes a parabola opening to the left: the point (t, t²) goes to (−t², t).' },
    code: [{ append: `function plotTransformed(ctx, view, A, f, color) {
  const point = t => matVec(A, [t, f(t)])
  plotParametric(ctx, view, t => point(t)[0], t => point(t)[1], view.xmin * 2, view.xmax * 2, color)
}` }],
    explain: [
      { code: 'function plotTransformed(ctx, view, A, f, color) {', meaning: 'Draw the graph of f after moving every point through A.' },
      { code: '  const point = t => matVec(A, [t, f(t)])', meaning: 'The graph point (t, f(t)), moved.' },
      { code: '  plotParametric(ctx, view, t => point(t)[0], t => point(t)[1], view.xmin * 2, view.xmax * 2, color)', meaning: 'Draw it as a parametric curve. t runs over twice the visible width, because a turned graph may reach the screen from further out.' },
    ],
    picture: `${GRID}
const parabola = x => x * x / 2 - 2
plotFunction(ctx, box, parabola, colors.ink)
plotTransformed(ctx, box, rotation(Math.PI / 4), parabola, colors.curves[0])
plotTransformed(ctx, box, shear(1), Math.sin, colors.curves[1])`,
    tryIt: ['matVec(rotation(Math.PI / 2), [2, 4])', 'matVec(stretch(2, 1), [Math.cos(1), Math.sin(1)])', 'typeof plotTransformed'],
    checks: [
      { call: 'typeof plotTransformed', expect: 'function', message: 'Define plotTransformed.' },
      { call: 'matVec(rotation(Math.PI / 2), [2, 4]).map(x => Math.round(x * 1e12) / 1e12).join(",")', expect: '-4,2', message: 'The parabola point (2, 4) turns to (−4, 2).' },
    ],
    quiz: [
      { q: 'Is the rotated parabola still the graph of a function y = g(x)?', options: ['Not always: a vertical line can cross it twice, which is why we draw it as a parametric curve', 'Yes, always', 'Only for small angles', 'It is a line'], answer: 0, why: 'Rotation by 90° makes it open sideways.' },
      { q: 'What does the circle become under stretch(2, 1)?', options: ['An ellipse twice as wide as tall', 'A bigger circle', 'A line', 'A parabola'], answer: 0, why: '(2cos t, sin t).' },
    ],
    explainBack: { prompt: 'Explain how the lab draws the grid moved by the shear [[1, 1], [0, 1]], what its columns mean, and how matMul gives the matrix for "rotate, then shear".', model: 'A matrix is stored as an array of rows. matVec dots each row with the vector, which equals combining the columns with the vector\'s entries as weights, so column 1 is where (1, 0) lands and column 2 is where (0, 1) lands; for the shear they are (1, 0) and (1, 1). Because matrices respect combinations (linearity), straight lines go to straight lines, so drawTransformed moves just the two ends of each grid line x = k and y = k with matVec and joins them with line, then draws the two column arrows with drawArrow: the squares become equal parallelograms leaning right. To do a rotation R first and then the shear S, the single matrix is SR (the first move on the right), and matMul builds it entry by entry as row i of S dotted with column j of R, because column j of SR must be S applied to column j of R. Order matters: RS is a different move.' },
  },
]
