// The lessons of Matrix Lab: what each one teaches, and its starting code and answer in JavaScript, Python
// and MATLAB. The checks are in checks.js and the help beside the editor in guides.js.

export const LESSONS = [
  {
    id: 0, title: "Row Swap", shortTitle: "Swap", tag: "Elementary Op I", color: "var(--app-chart-blue)",
    concept: [
      { head:"What it is", body:`The first of three elementary row operations.\nExchanges two entire rows. Simple in effect,\npowerful in purpose — it is the only tool\nwe use for partial pivoting during elimination.` },
      { head:"Effect on det(A)", body:`Every row swap multiplies the determinant\nby −1. If you swap k times:\n   det(result) = (−1)^k × det(original)\n\nThis is why we count swaps when computing\nthe determinant — we need to undo that sign.` },
      { head:"When we use it", body:`Before eliminating a column, we swap the row\nwith the largest absolute value in that column\nto the pivot position. This is called partial\npivoting, and it keeps numbers from blowing up\nduring division (numerical stability).` },
      { head:"MATLAB", body:`A([i j], :) = A([j i], :)\n% or just:\ntmp = A(i,:); A(i,:) = A(j,:); A(j,:) = tmp;` },
    ],
    pseudo:`FUNCTION rowSwap(M, r1, r2):\n  N ← deep copy of M\n  temp ← N[r1]\n  N[r1] ← N[r2]\n  N[r2] ← temp\n  RETURN N`,
    starterCode:`function rowSwap(M, r1, r2) {
  const N = M.map(row => [...row]);

  // YOUR CODE ↓
  // Swap N[r1] and N[r2]
  ___

  return N;
}`,
    blanks: ["___"], solutions: ["[N[r1], N[r2]] = [N[r2], N[r1]];"],
    testMatrix: [[1,2,3],[4,5,6],[7,8,9]],
  },
  {
    id: 1, title: "Row Scale", shortTitle: "Scale", tag: "Elementary Op II", color: "var(--app-chart-green)",
    concept: [
      { head:"What it is", body:`Multiply every element of one row by a\nnonzero scalar k. This scales the row\nwithout changing its direction in row space.` },
      { head:"Effect on det(A)", body:`Scaling row i by k multiplies det by k:\n   det(scaled) = k × det(original)\n\nThis is why we do NOT scale during forward\nelimination — we would corrupt the determinant.\nScaling only happens in back-substitution\nwhere we divide each pivot row by its pivot\nvalue to make the pivot exactly 1.` },
      { head:"The key factor", body:`To make pivot A[r][pivotCol] equal 1:\n   k = 1 / A[r][pivotCol]\n   new row = k × old row\n   A[r][pivotCol] becomes 1  ✓` },
      { head:"MATLAB", body:`A(r,:) = k * A(r,:)\n% To normalize a pivot:\nA(r,:) = A(r,:) / A(r, pivotCol)` },
    ],
    pseudo:`FUNCTION rowScale(M, r, k):\n  N ← deep copy of M\n  FOR each column c in N[r]:\n    N[r][c] ← N[r][c] × k\n  RETURN N`,
    starterCode:`function rowScale(M, r, k) {
  const N = M.map(row => [...row]);

  // YOUR CODE ↓
  // Replace every element in N[r] with element × k
  ___

  return N;
}`,
    blanks: ["___"], solutions: ["N[r] = N[r].map(v => v * k);"],
    testMatrix: [[2,4,6],[1,3,5],[0,1,2]],
  },
  {
    id: 2, title: "Row Add", shortTitle: "Add", tag: "Elementary Op III", color: "var(--app-chart-orange)",
    concept: [
      { head:"What it is", body:`Add a scalar multiple of one row to another.\nThis is the core operation of Gaussian\nelimination — used in every single\nelimination step.` },
      { head:"Effect on det(A)", body:`None. Row addition does NOT change the\ndeterminant. This is the critical property:\n\n  det(after rowAdd) = det(before rowAdd)\n\nProof: det is multilinear and alternating.\nAdding a multiple of row j to row i is\nequivalent to expanding along a determinant\nwith two equal rows — which is always 0.` },
      { head:"The elimination factor", body:`To zero out entry A[target][col]:\n   factor = −A[target][col] / A[source][col]\n\nThen:  A[target][col] + factor × A[source][col]\n     = A[target][col] − A[target][col] = 0  ✓` },
      { head:"MATLAB", body:`A(target,:) = A(target,:) + k * A(source,:)` },
    ],
    pseudo:`FUNCTION rowAdd(M, target, source, k):\n  N ← deep copy of M\n  FOR each column c:\n    N[target][c] ← M[target][c] + k × M[source][c]\n  RETURN N`,
    starterCode:`function rowAdd(M, target, source, k) {
  const N = M.map(row => [...row]);

  // YOUR CODE ↓
  // Add k times the source row to the target row
  ___

  return N;
}`,
    blanks: ["___"], solutions: ["N[target] = N[target].map((v, c) => v + k * M[source][c]);"],
    testMatrix: [[1,2,3],[4,5,6],[7,8,9]],
  },
  {
    id: 3, title: "Forward Elimination", shortTitle: "Fwd Elim", tag: "Gaussian Elimination", color: "var(--app-chart-purple)",
    concept: [
      { head:"Goal", body:`Transform A into an upper triangular matrix U\n— zeros below every pivot. This is the first\nhalf of RREF, the form MATLAB's rref() gives.` },
      { head:"The algorithm", body:`Walk left to right across columns.\nFor each column, find the pivot row (partial\npivoting), swap it to the top, then use\nrowAdd to zero out every row below it.\n\nThe factor that zeros row r in column col:\n   factor = −A[r][col] / A[pivotRow][col]` },
      { head:"Partial pivoting — why", body:`Before eliminating column col, swap the row\nwith the largest |value| in that column to\nthe pivot position.\n\nIf we do not do this and the pivot is very\nsmall, dividing by it amplifies floating-point\nerror enormously. Partial pivoting is not\njust a convenience — it is numerically\nessential. MATLAB always uses it.` },
      { head:"After this step", body:`All entries below the diagonal are zero.\nThe diagonal entries are the pivots.\nNumber of nonzero pivots = rank(A).` },
    ],
    pseudo:`FUNCTION forwardElim(M):\n  A ← deep copy of M\n  pivotRow ← 0\n\n  FOR col FROM 0 TO cols−1:\n    maxRow ← row with largest |A[row][col]|\n    IF |A[maxRow][col]| < epsilon: CONTINUE\n\n    IF maxRow ≠ pivotRow:\n      A ← rowSwap(A, pivotRow, maxRow)\n\n    FOR r FROM pivotRow+1 TO rows−1:\n      factor ← −A[r][col] / A[pivotRow][col]\n      A ← rowAdd(A, r, pivotRow, factor)\n\n    pivotRow ← pivotRow + 1\n\n  RETURN A`,
    starterCode:`function forwardElim(M) {
  let A = M.map(row => [...row]);
  const rows = A.length, cols = A[0].length;
  let pivotRow = 0;

  for (let col = 0; col < cols && pivotRow < rows; col++) {
    let maxRow = pivotRow;
    for (let r = pivotRow + 1; r < rows; r++)
      if (Math.abs(A[r][col]) > Math.abs(A[maxRow][col])) maxRow = r;

    if (Math.abs(A[maxRow][col]) < 1e-10) continue;

    if (maxRow !== pivotRow) {
      // YOUR CODE A ↓  swap maxRow to pivotRow
      ___A___
    }

    for (let r = pivotRow + 1; r < rows; r++) {
      if (Math.abs(A[r][col]) < 1e-10) continue;
      // YOUR CODE B ↓  factor that makes A[r][col] → 0
      const factor = ___B___;
      A = rowAdd(A, r, pivotRow, factor);
    }
    pivotRow++;
  }
  return A;
}`,
    blanks: ["___A___", "___B___"],
    solutions: ["[A[pivotRow], A[maxRow]] = [A[maxRow], A[pivotRow]];", "-A[r][col] / A[pivotRow][col]"],
    testMatrix: [[2,1,-1],[4,3,1],[-2,1,5]],
    multi: true,
  },
  {
    id: 4, title: "Back Substitution", shortTitle: "Back Sub", tag: "RREF Completion", color: "var(--app-chart-red)",
    concept: [
      { head:"Goal", body:`Take the upper triangular matrix from forward\nelimination and complete it to RREF:\n — scale each pivot row so pivot = 1\n — zero out everything above each pivot\n\nResult: Reduced Row Echelon Form (RREF).` },
      { head:"Reading the solution", body:`After RREF on augmented matrix [A | b]:\n — pivot columns → basic variables\n — non-pivot columns → free variables\n — solution reads directly from last column\n\n[1 0 0 | 3]    x₁ = 3\n[0 1 0 | −1] → x₂ = −1\n[0 0 1 | 2]    x₃ = 2` },
      { head:"Why bottom-up", body:`Working from the last pivot row upward ensures\nthat when we zero out above row r, the pivot\nin row r is already scaled to 1. This keeps\nthe arithmetic clean and the logic simple.` },
      { head:"MATLAB", body:`% MATLAB's rref() does both halves together.\nrref([A, b])` },
    ],
    pseudo:`FUNCTION backSub(M):\n  A ← deep copy of M\n\n  FOR r FROM rows−1 DOWN TO 0:\n    pivotCol ← first nonzero entry in A[r]\n    IF none: CONTINUE\n\n    k ← 1 / A[r][pivotCol]\n    A ← rowScale(A, r, k)\n\n    FOR above FROM 0 TO r−1:\n      IF A[above][pivotCol] ≠ 0:\n        factor ← −A[above][pivotCol]\n        A ← rowAdd(A, above, r, factor)\n\n  RETURN A`,
    starterCode:`function backSub(M) {
  let A = M.map(row => [...row]);
  const rows = A.length;

  for (let r = rows - 1; r >= 0; r--) {
    const pivotCol = A[r].findIndex(v => Math.abs(v) > 1e-10);
    if (pivotCol < 0) continue;

    // YOUR CODE A ↓  compute k to scale pivot to 1
    const k = ___A___;
    A = rowScale(A, r, k);

    for (let above = 0; above < r; above++) {
      if (Math.abs(A[above][pivotCol]) < 1e-10) continue;
      // YOUR CODE B ↓  factor to zero out A[above][pivotCol]
      const factor = ___B___;
      A = rowAdd(A, above, r, factor);
    }
  }
  return A;
}`,
    blanks: ["___A___", "___B___"],
    solutions: ["1 / A[r][pivotCol]", "-A[above][pivotCol]"],
    testMatrix: [[2,1,-1],[4,3,1],[-2,1,5]],
    multi: true,
  },
  {
    id: 5, title: "Determinant", shortTitle: "det(A)", tag: "Scalar from Matrix", color: "var(--app-chart-blue)",
    concept: [
      { head:"The key insight", body:`You have almost already computed it.\nAfter forward elimination to upper triangular U:\n\n  det(A) = (−1)^swaps × U[0][0] × U[1][1] × … × U[n−1][n−1]\n\nProduct of the diagonal entries, adjusted for\nhow many row swaps we made.` },
      { head:"Why the diagonal product", body:`Upper triangular → det = product of diagonal.\nProof by induction on cofactor expansion along\nthe first column: each cofactor is itself upper\ntriangular, so the result follows recursively.` },
      { head:"Why track swaps", body:`rowAdd: no change to det.\nrowSwap: multiplies det by −1.\nrowScale by k: multiplies det by k.\n\nWe never scale during forward elimination, so\nthe only correction needed is (−1)^swapCount.` },
      { head:"MATLAB", body:`det(A)  % uses LU decomposition internally` },
    ],
    pseudo:`FUNCTION determinant(M):\n  swapCount ← 0\n  Run forward elim, counting swaps\n\n  det ← (−1)^swapCount\n  FOR i FROM 0 TO n−1:\n    det ← det × A[i][i]\n\n  RETURN det`,
    starterCode:`function determinant(M) {
  let A = M.map(row => [...row]);
  const n = A.length;
  let swapCount = 0;

  for (let col = 0; col < n; col++) {
    let maxRow = col;
    for (let r = col + 1; r < n; r++)
      if (Math.abs(A[r][col]) > Math.abs(A[maxRow][col])) maxRow = r;

    if (Math.abs(A[maxRow][col]) < 1e-10) return 0;

    if (maxRow !== col) {
      [A[col], A[maxRow]] = [A[maxRow], A[col]];
      swapCount++;
    }
    for (let r = col + 1; r < n; r++) {
      const f = -A[r][col] / A[col][col];
      A[r] = A[r].map((v, c) => v + f * A[col][c]);
    }
  }

  // YOUR CODE A ↓  start det as the sign from swaps
  let det = ___A___;

  // YOUR CODE B ↓  multiply det by each diagonal entry
  for (let i = 0; i < n; i++) {
    ___B___
  }
  return Math.abs(det) < 1e-10 ? 0 : det;
}`,
    blanks: ["___A___", "___B___"],
    solutions: ["Math.pow(-1, swapCount)", "det *= A[i][i];"],
    testMatrix: [[2,1,-1],[4,3,1],[-2,1,5]],
    multi: true,
  },
  {
    id: 6, title: "Matrix Inverse", shortTitle: "inv(A)", tag: "Gauss-Jordan", color: "var(--app-chart-green)",
    concept: [
      { head:"The method", body:`Augment A with the identity: [A | I]\nRun full RREF on the combined matrix.\nIf A is invertible, the result is [I | A⁻¹].\n\nThe inverse appears on the right side.` },
      { head:"Why it works", body:`Each row operation is multiplication by an\nelementary matrix E on the left. After all ops:\n\n  E_k ··· E_1 × [A | I] = [I | E_k ··· E_1]\n\nSince E_k ··· E_1 × A = I, we have:\n  E_k ··· E_1 = A⁻¹` },
      { head:"Singularity check", body:`If after RREF the left side is NOT the identity,\nthe matrix is singular — no inverse exists.\n   det(A) = 0 → A is not invertible\n\nReturn null.` },
      { head:"MATLAB", body:`inv(A)\nA \\ b   % solve Ax=b (preferred)` },
    ],
    pseudo:`FUNCTION matInverse(M):\n  aug[i] ← [ M[i][0..n−1]  |  identity row i ]\n  RUN forwardElim on aug\n  RUN backSub on aug\n  IF left half ≠ I: RETURN null\n  RETURN right half of aug`,
    starterCode:`function matInverse(M) {
  const n = M.length;

  // YOUR CODE A ↓
  // Return row i of M followed by row i of the identity matrix
  const aug = M.map((row, i) => {
    ___A___
  });

  let pivotRow = 0;
  for (let col = 0; col < n; col++) {
    let maxRow = pivotRow;
    for (let r = pivotRow + 1; r < n; r++)
      if (Math.abs(aug[r][col]) > Math.abs(aug[maxRow][col])) maxRow = r;
    if (Math.abs(aug[maxRow][col]) < 1e-10) return null;
    if (maxRow !== pivotRow)
      [aug[pivotRow], aug[maxRow]] = [aug[maxRow], aug[pivotRow]];
    for (let r = pivotRow + 1; r < n; r++) {
      const f = -aug[r][col] / aug[pivotRow][col];
      aug[r] = aug[r].map((v, c) => v + f * aug[pivotRow][c]);
    }
    pivotRow++;
  }

  for (let r = n - 1; r >= 0; r--) {
    const pivot = aug[r][r];
    if (Math.abs(pivot) < 1e-10) return null;
    aug[r] = aug[r].map(v => v / pivot);
    for (let above = 0; above < r; above++) {
      const f = -aug[above][r];
      aug[above] = aug[above].map((v, c) => v + f * aug[r][c]);
    }
  }

  // YOUR CODE B ↓  extract A⁻¹ — the right n columns
  return aug.map(row => {
    ___B___
  });
}`,
    blanks: ["___A___", "___B___"],
    solutions: ["return [...row, ...Array.from({length:n}, (_, j) => i === j ? 1 : 0)];", "return row.slice(n);"],
    testMatrix: [[2,1,-1],[4,3,1],[-2,1,5]],
    multi: true,
  },
  {
    id: 7, title: "Normalize", shortTitle: "Normalize", tag: "Unit Vectors", color: "var(--app-chart-orange)",
    concept: [
      { head:"What it is", body:`Scale a vector so its length (norm) is exactly 1.\nThe result points in the same direction\nbut has magnitude = 1. Called a unit vector.` },
      { head:"Euclidean norm", body:`||v|| = sqrt( v[0]² + v[1]² + ··· + v[n−1]² )\n\nThis is the straight-line distance from the\norigin to the point v. Also written as:\n||v|| = sqrt(v · v)` },
      { head:"The formula", body:`v̂ = v / ||v||\n\nEach component is divided by the norm.\nResult: ||v̂|| = 1 always.` },
      { head:"Where it appears", body:`— Rotation matrix columns must be unit vectors\n— Gram-Schmidt normalizes at every step\n— Robot joint axes are unit vectors\n— ML: cosine similarity\n— Graphics: surface normals for lighting` },
      { head:"MATLAB", body:`norm(v)       % computes Euclidean norm\nv / norm(v)   % normalize` },
    ],
    pseudo:`FUNCTION normalize(v):\n  norm ← sqrt(sum of v[i]²)\n  IF norm < epsilon: RETURN null\n  RETURN v / norm   (divide each element)`,
    starterCode:`function normalize(v) {
  // YOUR CODE A ↓
  // Compute the Euclidean norm: sqrt of sum of squares
  const norm = ___A___;

  if (norm < 1e-10) return null;

  // YOUR CODE B ↓
  // Divide each element by norm and return
  return ___B___;
}`,
    blanks: ["___A___", "___B___"],
    solutions: ["Math.sqrt(v.reduce((s, x) => s + x*x, 0))", "v.map(x => x / norm)"],
    isVector: true,
    multi: true,
  },
  {
    id: 8, title: "Gram-Schmidt", shortTitle: "QR", tag: "Orthogonalization", color: "var(--app-chart-purple)",
    concept: [
      { head:"Goal", body:`Given a set of linearly independent vectors,\nproduce an orthonormal set that spans the\nsame space. This is QR decomposition.\n\nOrthogonal: every pair has dot product = 0\nOrthonormal: orthogonal AND each has length 1` },
      { head:"The projection", body:`The projection of vector v onto unit vector e:\n   proj = (v · e) × e\n\nThis is the component of v in the direction of e.\nSubtracting it removes that direction from v.` },
      { head:"The algorithm", body:`u₁ = v₁,   e₁ = u₁/||u₁||\n\nu₂ = v₂ − (v₂·e₁)e₁\ne₂ = u₂/||u₂||\n\nEach step: remove all previously-covered\ndirections, then normalize the remainder.` },
      { head:"MATLAB", body:`[Q, R] = qr(A)\n% Q has orthonormal columns\n% A = Q * R  always` },
    ],
    pseudo:`FUNCTION gramSchmidt(M):\n  vecs ← columns of M\n  Q ← empty list\n\n  FOR j FROM 0 TO numCols−1:\n    u ← vecs[j]\n    FOR i FROM 0 TO j−1:\n      dot ← u · Q[i]\n      u ← u − dot × Q[i]\n    norm ← ||u||\n    IF norm < eps: CONTINUE\n    PUSH u/norm onto Q\n\n  RETURN Q as matrix`,
    starterCode:`function gramSchmidt(M) {
  const cols = M[0].length;
  const vecs = Array.from({length: cols}, (_, j) => M.map(r => r[j]));
  const Q = [];

  for (let j = 0; j < cols; j++) {
    let u = [...vecs[j]];

    for (let i = 0; i < j; i++) {
      // YOUR CODE A ↓  dot product: u · Q[i]
      const dot = ___A___;
      u = u.map((val, k) => val - dot * Q[i][k]);
    }

    const norm = Math.sqrt(u.reduce((s, x) => s + x*x, 0));
    if (norm < 1e-10) continue;

    // YOUR CODE B ↓  normalize u and push onto Q
    ___B___
  }

  return M.map((_, r) => Q.map(q => q[r]));
}`,
    blanks: ["___A___", "___B___"],
    solutions: ["u.reduce((s, val, k) => s + val * Q[i][k], 0)", "Q.push(u.map(x => x / norm));"],
    testMatrix: [[1,1,0],[1,0,1],[0,1,1]],
    multi: true,
  },
];

// ─────────────────────────────────────────────────────────────────────────────
//  PYTHON STARTERS
// ─────────────────────────────────────────────────────────────────────────────
export const PYTHON_STARTERS = [
// L0
`def row_swap(M, r1, r2):
    N = [row[:] for row in M]
    # YOUR CODE ↓  swap N[r1] and N[r2]
    ___
    return N`,

// L1
`def row_scale(M, r, k):
    N = [row[:] for row in M]
    # YOUR CODE ↓  multiply every element in N[r] by k
    ___
    return N`,

// L2
`def row_add(M, target, source, k):
    N = [row[:] for row in M]
    # YOUR CODE ↓  add k times the source row to the target row
    ___
    return N`,

// L3
`def forward_elim(M):
    A = [row[:] for row in M]
    rows, cols = len(A), len(A[0])
    pivot_row = 0
    for col in range(cols):
        if pivot_row >= rows: break
        max_row = pivot_row
        for r in range(pivot_row + 1, rows):
            if abs(A[r][col]) > abs(A[max_row][col]): max_row = r
        if abs(A[max_row][col]) < 1e-10: continue
        if max_row != pivot_row:
            # YOUR CODE A ↓  swap rows
            ___A___
        for r in range(pivot_row + 1, rows):
            if abs(A[r][col]) < 1e-10: continue
            # YOUR CODE B ↓  elimination factor
            factor = ___B___
            A[r] = [A[r][c] + factor * A[pivot_row][c] for c in range(cols)]
        pivot_row += 1
    return A`,

// L4
`def back_sub(M):
    A = [row[:] for row in M]
    rows = len(A)
    for r in range(rows - 1, -1, -1):
        pivot_col = next((c for c, v in enumerate(A[r]) if abs(v) > 1e-10), -1)
        if pivot_col < 0: continue
        # YOUR CODE A ↓  scale factor to make pivot = 1
        k = ___A___
        A[r] = [v * k for v in A[r]]
        for above in range(r):
            if abs(A[above][pivot_col]) < 1e-10: continue
            # YOUR CODE B ↓  factor to zero out A[above][pivot_col]
            factor = ___B___
            A[above] = [A[above][c] + factor * A[r][c] for c in range(len(A[0]))]
    return A`,

// L5
`def determinant(M):
    A = [row[:] for row in M]
    n = len(A)
    swap_count = 0
    for col in range(n):
        max_row = col
        for r in range(col + 1, n):
            if abs(A[r][col]) > abs(A[max_row][col]): max_row = r
        if abs(A[max_row][col]) < 1e-10: return 0
        if max_row != col:
            A[col], A[max_row] = A[max_row], A[col]
            swap_count += 1
        for r in range(col + 1, n):
            f = -A[r][col] / A[col][col]
            A[r] = [A[r][c] + f * A[col][c] for c in range(n)]
    # YOUR CODE A ↓  sign from swap count
    det = ___A___
    # YOUR CODE B ↓  multiply by each diagonal
    for i in range(n):
        ___B___
    return 0 if abs(det) < 1e-10 else det`,

// L6
`def mat_inverse(M):
    n = len(M)
    # YOUR CODE A ↓  row i of the identity matrix, to the right of row i of M
    aug = [M[i][:] + ___A___ for i in range(n)]
    pivot_row = 0
    for col in range(n):
        max_row = pivot_row
        for r in range(pivot_row + 1, n):
            if abs(aug[r][col]) > abs(aug[max_row][col]): max_row = r
        if abs(aug[max_row][col]) < 1e-10: return None
        if max_row != pivot_row: aug[pivot_row], aug[max_row] = aug[max_row], aug[pivot_row]
        for r in range(pivot_row + 1, n):
            f = -aug[r][col] / aug[pivot_row][col]
            aug[r] = [aug[r][c] + f * aug[pivot_row][c] for c in range(2*n)]
        pivot_row += 1
    for r in range(n - 1, -1, -1):
        pivot = aug[r][r]
        if abs(pivot) < 1e-10: return None
        aug[r] = [v / pivot for v in aug[r]]
        for above in range(r):
            f = -aug[above][r]
            aug[above] = [aug[above][c] + f * aug[r][c] for c in range(2*n)]
    # YOUR CODE B ↓  the right half of the row
    return [___B___ for row in aug]`,

// L7
`from math import sqrt

def normalize(v):
    # YOUR CODE A ↓  Euclidean norm: sqrt of sum of squares
    norm = ___A___
    if norm < 1e-10: return None
    # YOUR CODE B ↓  divide each element by norm
    return ___B___`,

// L8
`from math import sqrt

def gram_schmidt(M):
    rows, cols = len(M), len(M[0])
    vecs = [[M[r][j] for r in range(rows)] for j in range(cols)]
    Q = []
    for j in range(cols):
        u = vecs[j][:]
        for i in range(j):
            # YOUR CODE A ↓  dot product u · Q[i]
            dot = ___A___
            u = [u[k] - dot * Q[i][k] for k in range(rows)]
        norm = sqrt(sum(x*x for x in u))
        if norm < 1e-10: continue
        # YOUR CODE B ↓  normalize and append to Q
        ___B___
    return [[Q[j][r] for j in range(len(Q))] for r in range(rows)]`,
];

export const PYTHON_BLANKS = [
  ["___"], ["___"], ["___"],
  ["___A___", "___B___"], ["___A___", "___B___"],
  ["___A___", "___B___"], ["___A___", "___B___"],
  ["___A___", "___B___"], ["___A___", "___B___"],
];

export const PYTHON_SOLUTIONS = [
  ["N[r1], N[r2] = N[r2], N[r1]"],
  ["N[r] = [v * k for v in N[r]]"],
  ["N[target] = [M[target][c] + k * M[source][c] for c in range(len(M[0]))]"],
  ["A[pivot_row], A[max_row] = A[max_row], A[pivot_row]", "-A[r][col] / A[pivot_row][col]"],
  ["1.0 / A[r][pivot_col]", "-A[above][pivot_col]"],
  ["(-1) ** swap_count", "det *= A[i][i]"],
  ["[1 if j == i else 0 for j in range(n)]", "row[n:]"],
  ["sqrt(sum(x*x for x in v))", "[x / norm for x in v]"],
  ["sum(u[k] * Q[i][k] for k in range(rows))", "Q.append([x / norm for x in u])"],
];

// ─────────────────────────────────────────────────────────────────────────────
//  MATLAB STARTERS
// ─────────────────────────────────────────────────────────────────────────────
export const MATLAB_STARTERS = [
// L0
`function N = rowSwap(M, r1, r2)
  N = M;
  % YOUR CODE ↓  swap rows r1 and r2 (1-indexed)
  ___
end`,

// L1
`function N = rowScale(M, r, k)
  N = M;
  % YOUR CODE ↓  scale row r by k
  ___
end`,

// L2
`function N = rowAdd(M, target, source, k)
  N = M;
  % YOUR CODE ↓  add k times the source row to the target row
  ___
end`,

// L3
`function A = forwardElim(M)
  A = M;
  [rows, cols] = size(A);
  pivot_row = 1;
  for col = 1:cols
    if pivot_row > rows, break; end
    max_row = pivot_row;
    for r = pivot_row+1:rows
      if abs(A(r,col)) > abs(A(max_row,col)), max_row = r; end
    end
    if abs(A(max_row,col)) < 1e-10, continue; end
    if max_row ~= pivot_row
      % YOUR CODE A ↓  swap rows
      ___A___
    end
    for r = pivot_row+1:rows
      if abs(A(r,col)) < 1e-10, continue; end
      % YOUR CODE B ↓  elimination factor
      factor = ___B___;
      A(r,:) = A(r,:) + factor * A(pivot_row,:);
    end
    pivot_row = pivot_row + 1;
  end
end`,

// L4
`function A = backSub(M)
  A = M;
  rows = size(A, 1);
  for r = rows:-1:1
    pivot_col = 0;
    for c = 1:size(A,2)
      if abs(A(r,c)) > 1e-10, pivot_col = c; break; end
    end
    if pivot_col == 0, continue; end
    % YOUR CODE A ↓  scale factor to make the pivot 1
    k = ___A___;
    A(r,:) = A(r,:) * k;
    for above = 1:r-1
      if abs(A(above,pivot_col)) < 1e-10, continue; end
      % YOUR CODE B ↓  factor to zero A(above,pivot_col)
      factor = ___B___;
      A(above,:) = A(above,:) + factor * A(r,:);
    end
  end
end`,

// L5
`function d = determinant(M)
  A = M;
  n = size(A,1);
  swap_count = 0;
  for col = 1:n
    max_row = col;
    for r = col+1:n
      if abs(A(r,col)) > abs(A(max_row,col)), max_row = r; end
    end
    if abs(A(max_row,col)) < 1e-10, d = 0; return; end
    if max_row ~= col
      A([col max_row],:) = A([max_row col],:);
      swap_count = swap_count + 1;
    end
    for r = col+1:n
      f = -A(r,col) / A(col,col);
      A(r,:) = A(r,:) + f * A(col,:);
    end
  end
  % YOUR CODE A ↓  start with the sign from the swaps
  d = ___A___;
  % YOUR CODE B ↓  multiply by each diagonal entry
  for i = 1:n
    ___B___
  end
  if abs(d) < 1e-10, d = 0; end
end`,

// L6
`function inv_M = matInverse(M)
  n = size(M,1);
  % YOUR CODE A ↓  the identity matrix, to the right of M
  aug = [M, ___A___];
  pr = 1;
  for col = 1:n
    mx = pr;
    for r = pr+1:n
      if abs(aug(r,col)) > abs(aug(mx,col)), mx = r; end
    end
    if abs(aug(mx,col)) < 1e-10, inv_M = []; return; end
    if mx ~= pr, aug([pr mx],:) = aug([mx pr],:); end
    for r = pr+1:n
      f = -aug(r,col) / aug(pr,col);
      aug(r,:) = aug(r,:) + f * aug(pr,:);
    end
    pr = pr + 1;
  end
  for r = n:-1:1
    pivot = aug(r,r);
    if abs(pivot) < 1e-10, inv_M = []; return; end
    aug(r,:) = aug(r,:) / pivot;
    for above = 1:r-1
      f = -aug(above,r);
      aug(above,:) = aug(above,:) + f * aug(r,:);
    end
  end
  % YOUR CODE B ↓  the right half of aug: every row, columns n+1 on
  inv_M = ___B___;
end`,

// L7
`function v_hat = normalize(v)
  % YOUR CODE A ↓  the length of v
  n = ___A___;
  if n < 1e-10
    v_hat = [];
    return;
  end
  % YOUR CODE B ↓  v scaled to length 1
  v_hat = ___B___;
end`,

// L8
`function Q = gramSchmidt(M)
  [rows, cols] = size(M);
  Q_mat = zeros(rows, cols);
  q_count = 0;
  for j = 1:cols
    u = M(:,j);
    for i = 1:q_count
      dt = dot(u, Q_mat(:,i));
      u = u - dt * Q_mat(:,i);
    end
    n = norm(u);
    if n < 1e-10, continue; end
    q_count = q_count + 1;
    % YOUR CODE ↓  store normalized u in Q_mat(:, q_count)
    ___
  end
  Q = Q_mat(:, 1:q_count);
end`,
];

export const MATLAB_BLANKS = [
  ["___"], ["___"], ["___"],
  ["___A___", "___B___"], ["___A___", "___B___"],
  ["___A___", "___B___"], ["___A___", "___B___"],
  ["___A___", "___B___"], ["___"],
];

export const MATLAB_SOLUTIONS = [
  ["N([r1 r2], :) = N([r2 r1], :);"],
  ["N(r, :) = N(r, :) * k;"],
  ["N(target, :) = N(target, :) + k * M(source, :);"],
  ["A([pivot_row max_row],:) = A([max_row pivot_row],:);", "-A(r,col) / A(pivot_row,col)"],
  ["1 / A(r, pivot_col)", "-A(above, pivot_col)"],
  ["(-1)^swap_count", "d = d * A(i,i);"],
  ["eye(n)", "aug(:, n+1:end)"],
  ["norm(v)", "v / n"],
  ["Q_mat(:, q_count) = u / n;"],
];
