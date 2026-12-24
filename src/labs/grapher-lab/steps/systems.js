// Systems of linear equations, in matrix.js: Gaussian elimination by row operations, back substitution,
// reduced row echelon form, rank and the null space.
// Each step adds 3–15 lines. Checks pass on the reference after the step and fail before it.
const t = String.raw
const M = 'Solving systems: elimination'

export const systems = [
  {
    id: 'gr-augment', module: M, title: 'A system as one matrix', minutes: 10,
    objective: 'Write the equations Ax = b as one augmented matrix [A | b].',
    why: { title: 'Equations as rows', story: 'A Chinese text, the Nine Chapters on the Mathematical Art (around 200 BC), solved three equations in three unknowns by arranging the numbers in a grid and combining columns of counting rods: the method we now call Gaussian elimination. Writing each equation as a row of numbers is the first step.' },
    math: [
      'The system 2x + y = 5, x − y = 1 is $A\\mathbf{x} = \\mathbf{b}$ with $A = \\begin{pmatrix} 2 & 1 \\\\ 1 & -1 \\end{pmatrix}$, $\\mathbf{b} = (5, 1)$.',
      'Column view: find weights x, y so that x·(2, 1) + y·(1, −1) = (5, 1). Solving a system is asking whether b is a combination of A\'s columns.',
      'The **augmented matrix** [A | b] keeps each equation as one row: [[2, 1, 5], [1, −1, 1]].',
    ],
    notation: [{ tex: t`\left[\begin{array}{cc|c} 2 & 1 & 5 \\ 1 & -1 & 1 \end{array}\right]`, say: 'The augmented matrix: coefficients, a bar, then the right-hand sides.' }],
    predict: { question: 'Write x + 2y + 3z = 4, 5y − z = 0 as an augmented matrix.', answer: '[[1, 2, 3, 4], [0, 5, −1, 0]].' },
    code: [{ append: `function augment(A, b) {
  return A.map((row, i) => [...row, b[i]])
}` }],
    explain: [
      { code: 'function augment(A, b) {', meaning: 'The augmented matrix [A | b]: each row of A with its right-hand side added at the end.' },
      { code: '  return A.map((row, i) => [...row, b[i]])', meaning: '[...row, b[i]] spreads the row\'s entries into a new array and adds b[i] after them.' },
    ],
    tryIt: ['augment([[2, 1], [1, -1]], [5, 1])', 'augment([[1, 2, 3], [0, 5, -1]], [4, 0])'],
    checks: [
      { call: 'JSON.stringify(augment([[2, 1], [1, -1]], [5, 1]))', expect: '[[2,1,5],[1,-1,1]]', message: 'Each row gets its right-hand side.' },
    ],
    quiz: [
      { q: 'In the column view, what does "Ax = b has no solution" mean?', options: ['b is not a combination of A\'s columns', 'A has a zero', 'b is zero', 'A is too big'], answer: 0, why: 'Ax is always a combination of the columns.' },
      { q: 'How many equations and unknowns does a 3 × 4 augmented matrix have?', options: ['3 equations, 3 unknowns', '4 equations, 3 unknowns', '3 equations, 4 unknowns', '12'], answer: 0, why: 'The last column is b.' },
    ],
    recall: [
      { q: 'What does matVec(A, v) compute?', a: 'Each row of A dotted with v; equivalently, v\'s entries times A\'s columns, added.' },
      { q: 'How did coordinates(u, v, w) solve a 2 × 2 system?', a: 'Cramer\'s rule: ratios of parallelogram areas cross2(w, v)/cross2(u, v) and cross2(u, w)/cross2(u, v).' },
      { q: 'What does scale(c, v) return?', a: 'A new vector with every entry multiplied by c.' },
      { q: 'What does a matrix do to straight lines?', a: 'Sends them to straight lines (or squashes them to a point).' },
    ],
  },
  {
    id: 'gr-row-ops', module: M, title: 'Row operations', minutes: 12,
    objective: 'Swap two rows, scale a row, and add a multiple of one row to another, without changing the solutions.',
    why: { title: 'Moves that keep the answer', story: 'You learned at school to solve two equations by adding a multiple of one to the other to remove a variable. That and two other moves, swapping equations and multiplying one by a nonzero number, are all elimination needs. None of them changes which (x, y) satisfy the system, because each can be undone.' },
    math: [
      'The three **row operations**: swap rows i and j; multiply row i by c ≠ 0; add c times row j to row i.',
      'Each is reversible (swap back, divide by c, subtract c times row j), so the old and new systems have exactly the same solutions.',
      'Our functions return a new matrix and leave the old one unchanged. That makes each step easy to inspect in the console.',
    ],
    predict: { question: 'In [[2, 1, 5], [1, −1, 1]], add −½ row 1 to row 2. What is the new row 2?', answer: '[0, −1.5, −1.5]: x is gone, and y = 1.' },
    code: [{ append: `function swapRows(M, i, j) {
  const R = M.map(row => row.slice())
  const keep = R[i]
  R[i] = R[j]
  R[j] = keep
  return R
}

function scaleRow(M, i, c) {
  return M.map((row, k) => (k === i ? scale(c, row) : row.slice()))
}

function addRowMultiple(M, target, source, c) {
  return M.map((row, k) => (k === target ? add(row, scale(c, M[source])) : row.slice()))
}` }],
    explain: [
      { code: 'function swapRows(M, i, j) {', meaning: 'A copy of M with rows i and j exchanged.' },
      { code: '  const R = M.map(row => row.slice())', meaning: 'Copy every row (slice with no arguments copies an array), so M itself is untouched.' },
      { code: '  const keep = R[i]', meaning: 'Hold row i…' },
      { code: '  R[i] = R[j]', meaning: '…put row j in its place…' },
      { code: '  R[j] = keep', meaning: '…and row i where j was.' },
      { code: '  return R', meaning: 'The new matrix.' },
      { code: 'function scaleRow(M, i, c) {', meaning: 'A copy of M with row i multiplied by c.' },
      { code: '  return M.map((row, k) => (k === i ? scale(c, row) : row.slice()))', meaning: 'Row i is scaled; every other row is copied as it is.' },
      { code: 'function addRowMultiple(M, target, source, c) {', meaning: 'A copy of M with c times row source added to row target: the elimination move.' },
      { code: '  return M.map((row, k) => (k === target ? add(row, scale(c, M[source])) : row.slice()))', meaning: 'Only the target row changes.' },
    ],
    tryIt: ['addRowMultiple([[2, 1, 5], [1, -1, 1]], 1, 0, -0.5)', 'swapRows([[0, 1, 2], [3, 4, 5]], 0, 1)', 'scaleRow([[2, 4, 6]], 0, 0.5)'],
    checks: [
      { call: 'JSON.stringify(addRowMultiple([[2, 1, 5], [1, -1, 1]], 1, 0, -0.5))', expect: '[[2,1,5],[0,-1.5,-1.5]]', message: 'Row 2 minus half of row 1 removes x.' },
      { call: 'JSON.stringify(swapRows([[0, 1, 2], [3, 4, 5]], 0, 1))', expect: '[[3,4,5],[0,1,2]]', message: 'Swap the two rows.' },
      { call: 'JSON.stringify(scaleRow([[2, 4, 6]], 0, 0.5))', expect: '[[1,2,3]]', message: 'Halve the row.' },
    ],
    quiz: [
      { q: 'Why is multiplying a row by 0 not allowed?', options: ['It can\'t be undone: it throws an equation away', 'It is allowed', 'It changes the order', 'It makes a pivot'], answer: 0, why: 'The new system would have more solutions than the old.' },
      { q: 'Which operation removes a variable from an equation?', options: ['Adding a multiple of another row', 'Swapping', 'Scaling', 'Transposing'], answer: 0, why: 'Choose c so the entry becomes 0.' },
    ],
  },
  {
    id: 'gr-row-echelon', module: M, title: 'Gaussian elimination', minutes: 15,
    objective: 'Clear the entries below each pivot, column by column, to reach a staircase shape.',
    why: { title: 'Gauss\'s systematic recipe', story: 'Gauss used elimination around 1810 to fit the orbit of the asteroid Pallas, and it still solves most of the linear systems in the world. The recipe: in each column, pick a pivot row, and subtract multiples of it to make every entry below it 0. Choosing the biggest available pivot ("partial pivoting") keeps rounding errors small.' },
    math: [
      'Column by column: find the row (at or below the current one) with the largest entry in this column, swap it up, and add multiples of it to the rows below to clear them.',
      'If every candidate is 0, the column has no pivot; move on to the next column without moving down.',
      'The result is **row echelon form**: a staircase, with each row\'s first nonzero entry to the right of the one above.',
    ],
    notation: [{ tex: t`\begin{pmatrix} \ast & \ast & \ast \\ 0 & \ast & \ast \\ 0 & 0 & \ast \end{pmatrix}`, say: 'Row echelon form: zeros below the staircase.' }],
    predict: { question: 'Eliminate [[1, 1, 1, 6], [0, 2, 5, −4], [2, 5, −1, 27]] (try it by hand, without pivoting).', answer: 'Row 3 − 2·row 1 = [0, 3, −3, 15]; then row 3 − 1.5·row 2 = [0, 0, −10.5, 21], so z = −2.' },
    code: [{ append: `function rowEchelon(M) {
  let R = M.map(row => row.slice())
  let pivotRow = 0
  for (let col = 0; col < R[0].length && pivotRow < R.length; col = col + 1) {
    let best = pivotRow
    for (let i = pivotRow + 1; i < R.length; i = i + 1) if (Math.abs(R[i][col]) > Math.abs(R[best][col])) best = i
    if (Math.abs(R[best][col]) < 1e-12) continue
    R = swapRows(R, pivotRow, best)
    for (let i = pivotRow + 1; i < R.length; i = i + 1) R = addRowMultiple(R, i, pivotRow, -R[i][col] / R[pivotRow][col])
    pivotRow = pivotRow + 1
  }
  return R
}` }],
    explain: [
      { code: 'function rowEchelon(M) {', meaning: 'Gaussian elimination with partial pivoting: the staircase form of M.' },
      { code: '  let R = M.map(row => row.slice())', meaning: 'Work on a copy.' },
      { code: '  let pivotRow = 0', meaning: 'The row where the next pivot will go.' },
      { code: '  for (let col = 0; col < R[0].length && pivotRow < R.length; col = col + 1) {', meaning: 'Go along the columns, until we run out of columns or rows.' },
      { code: '    let best = pivotRow', meaning: 'Look for the best pivot in this column…' },
      { code: '    for (let i = pivotRow + 1; i < R.length; i = i + 1) if (Math.abs(R[i][col]) > Math.abs(R[best][col])) best = i', meaning: '…the largest entry in size, at or below pivotRow. Dividing by a big number keeps rounding errors small.' },
      { code: '    if (Math.abs(R[best][col]) < 1e-12) continue', meaning: 'All zero (to rounding): this column has no pivot. Try the next column, same row.' },
      { code: '    R = swapRows(R, pivotRow, best)', meaning: 'Bring the pivot up.' },
      { code: '    for (let i = pivotRow + 1; i < R.length; i = i + 1) R = addRowMultiple(R, i, pivotRow, -R[i][col] / R[pivotRow][col])', meaning: 'Clear every entry below the pivot: subtract the right multiple of the pivot row.' },
      { code: '    pivotRow = pivotRow + 1', meaning: 'The next pivot goes one row down.' },
      { code: '  return R', meaning: 'The staircase.' },
    ],
    tryIt: ['rowEchelon([[2, 1, 5], [1, -1, 1]])', 'rowEchelon([[1, 1, 1, 6], [0, 2, 5, -4], [2, 5, -1, 27]])', 'rowEchelon([[1, 2], [2, 4]])', 'rowEchelon([[0, 1], [1, 0]])'],
    checks: [
      { call: 'rowEchelon([[2, 1, 5], [1, -1, 1]])[1].join(",")', expect: '0,-1.5,-1.5', message: 'The second row becomes [0, −1.5, −1.5].' },
      { call: 'rowEchelon([[0, 1], [1, 0]])[0].join(",")', expect: '1,0', message: 'A zero in the pivot place needs a swap first.' },
      { call: 'rowEchelon([[1, 2], [2, 4]])[1].every(x => Math.abs(x) < 1e-12)', expect: true, message: 'Dependent rows leave a row of zeros.' },
    ],
    quiz: [
      { q: 'Why swap in the largest entry, not just any nonzero one?', options: ['Dividing by a tiny pivot magnifies rounding errors', 'It is faster', 'The answer would be different', 'Tradition'], answer: 0, why: 'Partial pivoting is what real libraries do.' },
      { q: 'A row of zeros at the bottom of [A | b] in echelon form means…', options: ['One equation was a combination of others: it adds no information', 'No solution', 'A unique solution', 'An error'], answer: 0, why: 'If instead the row is [0 … 0 | c] with c ≠ 0, the system says 0 = c: no solution.' },
    ],
  },
  {
    id: 'gr-solve-system', module: M, title: 'Back substitution: reading off the answer', minutes: 14,
    objective: 'Solve a square system from its echelon form, starting with the last unknown.',
    why: { title: 'Bottom to top', story: 'After elimination the last equation has one unknown; solve it, substitute upwards, and each row above gives one more. Two equations in two unknowns are two lines in the plane, and the answer is where they cross. When the lines are parallel there is no crossing, and the matrix is called singular.' },
    math: [
      'Echelon form of a square system: row i reads $r_{ii}x_i + r_{i,i+1}x_{i+1} + \\dots = c_i$. So $x_i = (c_i - \\sum_{j > i} r_{ij}x_j)/r_{ii}$, from the bottom row up.',
      'If some pivot r_ii is 0 the matrix is **singular**: no single solution (none, or infinitely many).',
      'The picture: 2x + y = 5 and x − y = 1 cross at (2, 1).',
    ],
    predict: { question: 'From [[2, 1, 5], [0, −1.5, −1.5]], read off y, then x.', answer: 'y = 1, then 2x + 1 = 5, x = 2.' },
    code: [{ append: `function backSubstitute(R) {
  const n = R.length
  const x = Array(n).fill(0)
  for (let i = n - 1; i >= 0; i = i - 1) {
    if (Math.abs(R[i][i]) < 1e-12) throw new Error('The matrix is singular: no single solution')
    let rest = R[i][n]
    for (let j = i + 1; j < n; j = j + 1) rest = rest - R[i][j] * x[j]
    x[i] = rest / R[i][i]
  }
  return x
}

function solveSystem(A, b) {
  return backSubstitute(rowEchelon(augment(A, b)))
}` }],
    explain: [
      { code: 'function backSubstitute(R) {', meaning: 'Solve a square system already in echelon form, [R | c].' },
      { code: '  const n = R.length', meaning: 'n equations, n unknowns; column n holds the right-hand sides.' },
      { code: '  const x = Array(n).fill(0)', meaning: 'A place for the unknowns.' },
      { code: '  for (let i = n - 1; i >= 0; i = i - 1) {', meaning: 'From the last row up.' },
      { code: "    if (Math.abs(R[i][i]) < 1e-12) throw new Error('The matrix is singular: no single solution')", meaning: 'A zero pivot: we can\'t divide, and there is no single answer.' },
      { code: '    let rest = R[i][n]', meaning: 'Start with the right-hand side…' },
      { code: '    for (let j = i + 1; j < n; j = j + 1) rest = rest - R[i][j] * x[j]', meaning: '…and move the already-known unknowns over to it.' },
      { code: '    x[i] = rest / R[i][i]', meaning: 'Divide by the pivot.' },
      { code: '  return x', meaning: 'The solution vector.' },
      { code: 'function solveSystem(A, b) {', meaning: 'Solve Ax = b for a square A: augment, eliminate, substitute back.' },
      { code: '  return backSubstitute(rowEchelon(augment(A, b)))', meaning: 'The three steps of this module in one line.' },
    ],
    picture: `drawGraph(ctx, view, [])
plotImplicit(ctx, view, makeEquation('2x + y = 5'), colors.curves[0])
plotImplicit(ctx, view, makeEquation('x - y = 1'), colors.curves[1])
const p = solveSystem([[2, 1], [1, -1]], [5, 1])
dot(ctx, toScreenX(p[0], view), toScreenY(p[1], view), colors.ink)`,
    tryIt: ['solveSystem([[2, 1], [1, -1]], [5, 1])', 'solveSystem([[1, 1, 1], [0, 2, 5], [2, 5, -1]], [6, -4, 27])', 'matVec([[1, 1, 1], [0, 2, 5], [2, 5, -1]], [5, 3, -2])', 'solveSystem([[1, 2], [2, 4]], [3, 6])'],
    checks: [
      { call: 'solveSystem([[2, 1], [1, -1]], [5, 1]).map(x => Math.round(x * 1e12) / 1e12).join(",")', expect: '2,1', message: 'The lines cross at (2, 1).' },
      { call: 'solveSystem([[1, 1, 1], [0, 2, 5], [2, 5, -1]], [6, -4, 27]).map(x => Math.round(x * 1e12) / 1e12).join(",")', expect: '5,3,-2', message: 'The 3 × 3 system has x = 5, y = 3, z = −2.' },
      { call: 'solveSystem([[1, 2], [2, 4]], [3, 6])', throws: 'singular', message: 'Parallel (here identical) lines: the matrix is singular.' },
    ],
    quiz: [
      { q: 'How do you check a solution?', options: ['Multiply: matVec(A, x) should give b', 'Solve it twice', 'Check that x is positive', 'You can\'t'], answer: 0, why: 'Checking is much cheaper than solving.' },
      { q: 'In the plane, what does a singular 2 × 2 system look like?', options: ['Two parallel lines (no solution) or the same line twice (infinitely many)', 'Two crossing lines', 'A circle', 'A single point'], answer: 0, why: 'Its columns are parallel, so it squashes the plane onto a line.' },
    ],
  },
  {
    id: 'gr-rref', module: M, title: 'Reduced row echelon form', minutes: 14,
    objective: 'Go further: make every pivot 1 and clear the entries above it too.',
    why: { title: 'The answer written out', story: 'Wilhelm Jordan, a geodesist, added a second sweep to Gauss\'s method in 1888: also clear above each pivot, and scale it to 1. The result, the reduced row echelon form (rref), is unique for each matrix, and you can read solutions, rank and null space straight off it. Every TI calculator has an rref button.' },
    math: [
      'In **rref**: each pivot is 1, it is the only nonzero entry in its column, and the pivots form a staircase.',
      'For a square system with a single solution, rref of [A | b] is [I | x]: the answer appears in the last column.',
      'Columns without a pivot belong to **free variables**: you can choose them, and the pivot variables follow.',
    ],
    predict: { question: 'rref of [[1, 2, 3], [4, 5, 6]]?', answer: '[[1, 0, −1], [0, 1, 2]].' },
    code: [{ append: `function rref(M) {
  let R = rowEchelon(M)
  for (let i = R.length - 1; i >= 0; i = i - 1) {
    const col = R[i].findIndex(x => Math.abs(x) > 1e-12)
    if (col < 0) continue
    R = scaleRow(R, i, 1 / R[i][col])
    for (let k = 0; k < i; k = k + 1) R = addRowMultiple(R, k, i, -R[k][col])
  }
  return R.map(row => row.map(x => (Math.abs(x) < 1e-12 ? 0 : x)))
}` }],
    explain: [
      { code: 'function rref(M) {', meaning: 'The reduced row echelon form of M.' },
      { code: '  let R = rowEchelon(M)', meaning: 'Gauss first: the staircase.' },
      { code: '  for (let i = R.length - 1; i >= 0; i = i - 1) {', meaning: 'Then Jordan, from the bottom row up:' },
      { code: '    const col = R[i].findIndex(x => Math.abs(x) > 1e-12)', meaning: 'the column of this row\'s pivot, its first nonzero entry…' },
      { code: '    if (col < 0) continue', meaning: '…(a row of zeros has none)…' },
      { code: '    R = scaleRow(R, i, 1 / R[i][col])', meaning: '…scale the row so the pivot is 1…' },
      { code: '    for (let k = 0; k < i; k = k + 1) R = addRowMultiple(R, k, i, -R[k][col])', meaning: '…and clear that column in every row above.' },
      { code: '  return R.map(row => row.map(x => (Math.abs(x) < 1e-12 ? 0 : x)))', meaning: 'Tidy rounding dust such as 1e-17 to a clean 0.' },
    ],
    tryIt: ['rref([[1, 2, 3], [4, 5, 6]])', 'rref(augment([[2, 1], [1, -1]], [5, 1]))', 'rref([[1, 2, 1], [2, 4, 0], [3, 6, 1]])', 'rref(identity(3))'],
    checks: [
      { call: 'JSON.stringify(rref([[1, 2, 3], [4, 5, 6]]).map(r => r.map(x => Math.round(x * 1e9) / 1e9)))', expect: '[[1,0,-1],[0,1,2]]', message: 'rref([[1, 2, 3], [4, 5, 6]]) = [[1, 0, −1], [0, 1, 2]].' },
      { call: 'rref(augment([[2, 1], [1, -1]], [5, 1])).map(r => Math.round(r[2] * 1e9) / 1e9).join(",")', expect: '2,1', message: 'For a unique solution the last column of rref is the answer.' },
    ],
    quiz: [
      { q: 'In rref([[1, 2, 1], [2, 4, 0], [3, 6, 1]]), which column has no pivot?', options: ['The second: y is free', 'The first', 'The third', 'None'], answer: 0, why: 'Column 2 is twice column 1, so it adds nothing new.' },
      { q: 'Is the rref of a matrix unique?', options: ['Yes: every matrix has exactly one rref', 'No, it depends on the pivots chosen', 'Only for square matrices', 'Only if invertible'], answer: 0, why: 'The echelon form depends on choices; the reduced form does not.' },
    ],
  },
  {
    id: 'gr-rank', module: M, title: 'Rank: how many equations really count', minutes: 12,
    objective: 'Count the pivots, and use the count to decide whether a system has solutions.',
    why: { title: 'Independent information', story: 'Three equations may contain only two independent facts: the third could be the sum of the others. The rank counts the truly independent rows (and, it turns out, the independent columns too). Sylvester named it in 1879. It decides everything about a system: none, one, or infinitely many solutions.' },
    math: [
      '**rank(A)** = the number of pivots in its echelon form = the number of independent columns = the dimension of the column space (all combinations of the columns).',
      'Ax = b has a solution exactly when rank(A) = rank([A | b]): adding b as a column brings no new direction.',
      'If it is solvable and rank = number of unknowns, the solution is unique. If rank is smaller, there are infinitely many (free variables).',
    ],
    predict: { question: 'Rank of [[1, 2], [2, 4]]? Of [[1, 2], [3, 4]]? Of the 3 × 3 identity?', answer: '1 (the rows are parallel), 2, 3.' },
    code: [{ append: `function rank(A) {
  return rowEchelon(A).filter(row => row.some(x => Math.abs(x) > 1e-9)).length
}` }],
    explain: [
      { code: 'function rank(A) {', meaning: 'The number of independent rows (pivots) of A.' },
      { code: '  return rowEchelon(A).filter(row => row.some(x => Math.abs(x) > 1e-9)).length', meaning: 'Eliminate, then count the rows that are not all zero (to rounding).' },
    ],
    tryIt: ['rank([[1, 2], [2, 4]])', 'rank([[1, 2], [3, 4]])', 'rank(identity(3))', 'rank([[1, 2], [2, 4]]) === rank(augment([[1, 2], [2, 4]], [3, 7]))', 'rank([[1, 2, 3], [4, 5, 6], [7, 8, 9]])'],
    checks: [
      { call: 'rank([[1, 2], [2, 4]])', expect: 1, message: 'Parallel rows: rank 1.' },
      { call: 'rank([[1, 2, 3], [4, 5, 6], [7, 8, 9]])', expect: 2, message: 'Row 3 = 2·row 2 − row 1: rank 2.' },
      { call: 'rank(augment([[1, 2], [2, 4]], [3, 7]))', expect: 2, message: 'With b = (3, 7) the augmented rank jumps to 2: no solution.' },
    ],
    quiz: [
      { q: 'A is 3 × 5. What is the largest possible rank?', options: ['3', '5', '15', '8'], answer: 0, why: 'At most one pivot per row, and per column.' },
      { q: 'rank(A) = 2 but rank([A | b]) = 3. So…', options: ['Ax = b has no solution', 'Infinitely many solutions', 'Exactly one', 'b = 0'], answer: 0, why: 'b points in a direction the columns can\'t reach.' },
    ],
  },
  {
    id: 'gr-null-space', module: M, title: 'The null space: everything A sends to zero', minutes: 15,
    objective: 'Find all solutions of Ax = 0 from the free variables of rref.',
    why: { title: 'The directions that get crushed', story: 'A singular matrix squashes some directions flat. The vectors it sends to 0 form the null space. They are the reason solutions are not unique: if Ax = b and An = 0, then A(x + n) = b too. Every solution is one particular answer plus anything from the null space, like + C in integration.' },
    math: [
      'Null space N(A) = {x : Ax = 0}. It always contains 0, and any combination of its vectors.',
      'From rref: set one free variable to 1 and the others to 0; each pivot variable is then minus the entry in that free column. One such vector per free column gives a **basis** of the null space.',
      '**Rank–nullity**: rank + (number of free columns) = number of columns. What the matrix keeps plus what it crushes adds up to what came in.',
    ],
    notation: [{ tex: t`\operatorname{rank}(A) + \dim N(A) = n`, say: 'Rank plus nullity equals the number of columns.' }],
    predict: { question: 'Null space of [[1, 2], [2, 4]]?', answer: 'x + 2y = 0: all multiples of (−2, 1).' },
    code: [{ append: `function nullSpace(A) {
  const R = rref(A)
  const n = A[0].length
  const pivots = R.map(row => row.findIndex(x => x !== 0)).filter(c => c >= 0)
  const free = [...Array(n).keys()].filter(j => !pivots.includes(j))
  return free.map(f => {
    const v = Array(n).fill(0)
    v[f] = 1
    pivots.forEach((p, i) => { v[p] = -R[i][f] })
    return v
  })
}` }],
    explain: [
      { code: 'function nullSpace(A) {', meaning: 'A basis of the null space: one vector per free variable.' },
      { code: '  const R = rref(A)', meaning: 'Reduce A.' },
      { code: '  const n = A[0].length', meaning: 'The number of unknowns.' },
      { code: '  const pivots = R.map(row => row.findIndex(x => x !== 0)).filter(c => c >= 0)', meaning: 'The pivot column of each nonzero row, in order.' },
      { code: '  const free = [...Array(n).keys()].filter(j => !pivots.includes(j))', meaning: 'The columns 0 … n − 1 that have no pivot: the free variables. [...Array(n).keys()] is the list 0, 1, …, n − 1.' },
      { code: '  return free.map(f => {', meaning: 'For each free variable…' },
      { code: '    const v = Array(n).fill(0)', meaning: '…start from all zeros…' },
      { code: '    v[f] = 1', meaning: '…set that free variable to 1 (the other free ones stay 0)…' },
      { code: '    pivots.forEach((p, i) => { v[p] = -R[i][f] })', meaning: '…and each pivot variable to minus its row\'s entry in column f, which makes row i of Rv equal to 0.' },
      { code: '    return v', meaning: 'One basis vector.' },
    ],
    tryIt: ['nullSpace([[1, 2], [2, 4]])', 'nullSpace([[1, 2, 3], [4, 5, 6], [7, 8, 9]])', 'matVec([[1, 2, 3], [4, 5, 6], [7, 8, 9]], nullSpace([[1, 2, 3], [4, 5, 6], [7, 8, 9]])[0])', 'nullSpace(identity(3))', 'nullSpace([[1, 1, 1]])'],
    checks: [
      { call: 'JSON.stringify(nullSpace([[1, 2], [2, 4]]))', expect: '[[-2,1]]', message: 'x + 2y = 0: the multiples of (−2, 1).' },
      { call: 'nullSpace([[1, 2, 3], [4, 5, 6], [7, 8, 9]])[0].map(x => Math.round(x * 1e9) / 1e9).join(",")', expect: '1,-2,1', message: 'The 3 × 3 matrix of rank 2 crushes the direction (1, −2, 1).' },
      { call: 'nullSpace([[1, 1, 1]]).length', expect: 2, message: 'One equation in three unknowns: rank 1, so 2 free variables (a plane through 0).' },
    ],
    quiz: [
      { q: 'What is the null space of an invertible matrix?', options: ['Only the zero vector', 'Everything', 'A line', 'Undefined'], answer: 0, why: 'Rank n leaves no free variables.' },
      { q: 'If Ax = b has a solution p, what are all its solutions?', options: ['p + n for every n in the null space', 'Only p', 'p times the null space', 'None'], answer: 0, why: 'A(p + n) = Ap + An = b + 0.' },
    ],
    explainBack: { prompt: 'Explain how the lab solves the 3 × 3 system with rows (1, 1, 1 | 6), (0, 2, 5 | −4), (2, 5, −1 | 27), and how rank and the null space tell you, for any system, whether it has none, one, or infinitely many solutions.', model: 'augment joins A and b into one matrix, one equation per row. rowEchelon does Gaussian elimination: column by column it swaps up the row with the largest entry (partial pivoting), then uses addRowMultiple to clear everything below the pivot; row operations are reversible so the solutions don\'t change. backSubstitute then solves from the bottom row up: z first, then y, then x, each by moving known terms to the right and dividing by the pivot, giving (5, 3, −2); matVec checks it. rref goes further, scaling pivots to 1 and clearing above them. rank counts the pivots: if rank(A) < rank([A | b]) the system is inconsistent (no solution). If they are equal and the rank equals the number of unknowns, the solution is unique. Otherwise there are free variables; nullSpace builds one basis vector per free column, and every solution is a particular one plus any combination of them, as rank + nullity = number of columns.' },
  },
]
