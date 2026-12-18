import invertibleEquivalenceUrl from '../diagrams/la-invertible-equivalence.svg?url'

export default {
  id: 'la2-010',
  slug: 'invertible-matrix-theorem',
  chapter: 'la2',
  order: 10,
  title: 'The Invertible Matrix Theorem',
  subtitle: 'Twelve seemingly different conditions — det ≠ 0, rank = n, trivial null space, RREF is identity — are actually all the same condition. A matrix is either completely healthy in all ways at once, or sick in all of them.',
  tags: ['invertible matrix theorem', 'IMT', 'invertibility', 'determinant', 'rank', 'null space', 'column space', 'pivot', 'RREF', 'eigenvalues'],
  aliases: 'invertible matrix theorem IMT singular nonsingular invertibility det rank null space column space RREF pivot',
  timeToComplete: 25,
  coreConcept: 'The Invertible Matrix Theorem (IMT) unifies everything in Chapters 1—3: twelve seemingly different conditions (det ≠ 0, rank = n, trivial null space, RREF = I, no zero eigenvalue, …) are all equivalent for an $n \\times n$ matrix. A matrix is either fully invertible in all twelve ways, or singular in all twelve ways — there is no middle ground.',
  prerequisites: ['la2-004', 'la2-005'],
  nextLesson: 'eigenvalues-and-eigenvectors',

  hook: {
    question: "Why does having a non-zero determinant guarantee a unique solution? And why does it also guarantee full column rank, a trivial null space, and non-zero eigenvalues — all at the same time?",
    realWorldContext: "The Invertible Matrix Theorem is one of the most important theorems in linear algebra because it unifies everything you have learned into a single if-and-only-if statement. In applications: a system of $n$ equations in $n$ unknowns has a unique solution exactly when the coefficient matrix is invertible. An image compression algorithm is reversible exactly when its transformation matrix is invertible. A quantum gate is a valid unitary operation exactly when it is invertible (and orthogonal). When you check ANY one of the equivalent conditions, you automatically know all the others are satisfied too.",
  },

  intuition: {
    blocks: [
      { type: 'prose', paragraphs: [
      'Take $A = \\begin{bmatrix}2&1\\\\5&3\\end{bmatrix}$: $\\det(A) = 1 \\neq 0$, rank $= 2$, RREF $= I$, null space $= \\{\\mathbf{0}\\}$, eigenvalues $\\approx 0.27$ and $4.73$ (both nonzero). All conditions pass. Now take $B = \\begin{bmatrix}1&2\\\\2&4\\end{bmatrix}$: $\\det(B) = 0$, rank $= 1 < 2$, RREF $\\neq I$, eigenvalue $0$ exists, $B\\mathbf{x} = \\mathbf{b}$ has no unique solution. Every condition fails. This is the Invertible Matrix Theorem: twelve seemingly different conditions are all the same condition. A matrix passes all twelve at once or fails all twelve at once — there is no middle ground.',
      ] },
      { type: 'image', src: invertibleEquivalenceUrl,
        alt: 'Two panels: left lists seven invertibility conditions all checked green under the heading Invertible all 12 hold, right lists the same seven conditions all marked red X under the heading Singular all 12 fail',
        caption: 'Checking one condition proves all twelve; failing one proves all twelve fail.' },
      { type: 'prose', paragraphs: [
      '**The theorem says: you either have it all or you have nothing.** For an $n \\times n$ matrix $A$, there is no middle ground. Either $A$ is a fully functional, information-preserving transformation — and then every one of the twelve conditions holds — or $A$ is a broken, information-losing transformation — and then every single condition fails simultaneously.',
      '**Think geometrically.** An invertible matrix maps $\\mathbb{R}^n$ to $\\mathbb{R}^n$ in a one-to-one, onto way. Every output has exactly one input. No two different inputs land on the same output. No output is unreachable. This geometric "bijectivity" is what all twelve conditions are secretly saying, in twelve different algebraic languages.',
      '**The null space test.** If $A\\mathbf{x} = \\mathbf{0}$ has a non-trivial solution $\\mathbf{x} \\neq \\mathbf{0}$, then $A$ maps two vectors ($\\mathbf{0}$ and $\\mathbf{x}$) to the same output ($\\mathbf{0}$). A function that maps two inputs to the same output can never be inverted — which one would the inverse pick? Non-trivial null space → not invertible.',
      '**The determinant test.** The determinant measures how much $A$ scales $n$-dimensional volume. If det$(A) = 0$, the transformation collapses space — it smashes a full $n$-dimensional solid flat into a lower-dimensional shadow. That squishing can never be undone, so $A$ is not invertible. If det$(A) \\neq 0$, volume is preserved (up to a constant factor), and the transformation is reversible.',
      '**The rank test.** Rank is the number of independent directions the columns span. An $n \\times n$ matrix is invertible iff all $n$ columns are independent — meaning the columns together span all of $\\mathbb{R}^n$ with no redundancy. Full rank means full coverage with no waste.',
      '**Predict before reading on.** You are told that $A$ is a $3 \\times 3$ matrix with $\\text{rank}(A) = 2$. Without computing det or eigenvalues, how many of the 12 IMT conditions fail? What is the dimension of the null space? Write your answers before continuing.',
      ] },
      { type: 'viz', id: 'OpenMatNotebook',
        title: 'Testing All Conditions Simultaneously',
        mathBridge: 'Check every condition of the IMT on both an invertible and a singular matrix.',
        caption: 'Either all conditions hold at once, or all fail at once.',
        initialProps: {
          initialCells: [
            {
              id: 1,
              cellTitle: 'Invertible matrix: all conditions pass',
              prose: [
                'Each line is a different IMT condition: det_A ≠ 0 is Condition 2, rank_A = 2 is Condition 3, rref(A) = I is Condition 4, null_dim = 0 is Condition 7, and eigenvalues all nonzero is Condition 12. For A = [2 1; 5 3] the determinant is 6 − 5 = 1 ≠ 0, so all conditions must hold — the IMT guarantees it.',
                'The block [V,D] = eig(A) returns eigenvectors (columns of V) and eigenvalues (diagonal of D). Both eigenvalues nonzero confirms Condition 12. Verify: null_dim should print 0, and rref(A) should print the 2×2 identity. All five conditions pass at once.',
                'These five code lines run five different IMT conditions simultaneously — and they all agree. This is the theorem in action: once you see det_A = 1 ≠ 0, the IMT guarantees rank = 2 (Cond. 3), rref = I (Cond. 4), null_dim = 0 (Cond. 7), and eigenvalues ≠ 0 (Cond. 12) without needing to verify them separately. As a check: det(A) = product of eigenvalues. Add `prod(eigenvalues)` to verify it equals det_A numerically, confirming the characteristic polynomial relationship $\\det(A) = \\prod_i \\lambda_i$.',
              ],
              code: `A = [2 1; 5 3]
det_A = det(A)
rank_A = rank(A)
R = rref(A)
[V,D] = eig(A)
eigenvalues = diag(D)
null_dim = 2 - rank(A)
disp('null(A) dimension (should be 0):')
null_dim
`,
            },
            {
              id: 2,
              cellTitle: 'Singular matrix: all conditions fail',
              prose: [
                'Every single IMT condition fails for B = [1 2; 2 4]. det_B = 4 − 4 = 0 (Condition 2 fails), rank_B = 1 < 2 (Condition 3 fails), RREF ≠ I (Condition 4 fails), one eigenvalue is 0 (Condition 12 fails), and null_dim = 1 (Condition 7 fails). This is the IMT: one condition failing drags all the others down.',
                'The call null(B) returns a unit vector in the null space of B. Verify: B * null(B) should give [0; 0]. Row 2 of B is exactly 2 × row 1 — the matrix collapses the plane onto a single line, destroying all information in the perpendicular direction.',
                'The geometric picture: B collapses $\\mathbb{R}^2$ onto the single line spanned by $[1,2]^\\top$. Any vector perpendicular to $[1,2]^\\top$ — such as `null(B)` — maps to $\\mathbf{0}$ and is irreversibly destroyed. The IMT says this single geometric fact (the map is not injective) simultaneously drags down all other conditions: det = 0, rank = 1, RREF ≠ I, zero eigenvalue, dependent columns, columns do not span $\\mathbb{R}^2$, and $B\\mathbf{x} = \\mathbf{b}$ has no unique solution. One domino falls, all fall.',
              ],
              code: `B = [1 2; 2 4]
det_B = det(B)
rank_B = rank(B)
R = rref(B)
[V,D] = eig(B)
eigenvalues = diag(D)
null_dim = 2 - rank(B)
disp('null(B) dimension (should be 1 — one whole direction destroyed):')
null_dim
disp('A vector in the null space:')
null(B)
`,
            },
            {
              id: 3,
              cellTitle: 'Near-singular: how condition number explodes as det → 0',
              prose: [
                'The IMT is binary — invertible or singular — but numerically, a matrix can be "almost singular" with a tiny but non-zero determinant. The condition number κ = σ_max / σ_min (ratio of largest to smallest singular value) measures how close to singular a matrix really is.',
                'This cell fixes row 1 of A as [1, 2] and slides row 2 from [2, 4+k] toward [2, 4] (singular at k = 0). Watch det shrink to zero while κ explodes toward infinity. At k = 0 the IMT says singular; for any k > 0 the IMT says invertible — but with κ = 10^6 any numerical solve would be catastrophically inaccurate.',
                'The condition number $\\kappa = \\sigma_{\\max}/\\sigma_{\\min}$ measures how many decimal digits of precision you lose when solving $A\\mathbf{x} = \\mathbf{b}$: with $\\kappa = 10^6$ in double precision (15 digits), only 9 digits are reliable in the solution. The table shows det $\\to 0$ and cond $\\to \\infty$ arriving together as $k \\to 0$ — these are two views of the same event ($\\sigma_{\\min} \\to 0$): one from the multiplicative side ($\\det = \\prod \\sigma_i$) and one from the ratio side ($\\kappa = \\sigma_{\\max}/\\sigma_{\\min}$).',
              ],
              code: `disp('k          det(A)      rank    cond(A)')
for k = [1.0, 0.1, 0.01, 0.001, 0.0001]
    A = [1 2; 2 4+k];
    fprintf('k=%6.4f   det=%10.4e   rank=%d   cond=%10.2e\\n', ...
            k, det(A), rank(A), cond(A))
end
A_sing = [1 2; 2 4];
fprintf('k=0.0000   det=%10.4e   rank=%d   (singular by IMT)\\n', ...
        det(A_sing), rank(A_sing))
`,
            },
            {
              id: 4,
              cellTitle: 'Challenge: minimum perturbation to make a matrix singular',
              prose: [
                'The closest singular matrix to A (in Frobenius norm) is obtained by zeroing the smallest singular value. The distance equals σ_min(A) — the smallest singular value. This connects the IMT to the SVD: A is invertible iff all singular values are nonzero.',
                'The code decomposes A = U*S*V\' via svd, zeroes the smallest diagonal of S to get S2, then forms A_perturbed = U*S2*V\'. Verify det(A_perturbed) ≈ 0 and rank(A_perturbed) = 1. The perturbation norm is σ_min — the exact IMT boundary.',
                'The SVD reveals the structure of invertibility: $A = U\\Sigma V^\\top$ writes $A$ as a rotation ($V^\\top$), a coordinate-wise scaling ($\\Sigma$), then another rotation ($U$). Each singular value $\\sigma_i = S(i,i)$ is the length of one stretched direction. Zeroing $\\sigma_{\\min}$ collapses one direction to zero — making the map non-injective. The distance from $A$ to the nearest singular matrix in Frobenius norm is exactly $\\sigma_{\\min}(A)$, and the direction of the nearest singular matrix is $\\mathbf{u}_{\\min}\\mathbf{v}_{\\min}^\\top$ (the outer product of the last columns of $U$ and $V$).',
              ],
              code: `A = [4 2; 1 3];
[U, S, V] = svd(A);
sigma_min = S(end, end);
fprintf('sigma_min(A) = %.4f  — minimum norm perturbation to reach singularity\\n', sigma_min)

% Zero the smallest singular value to get the nearest singular matrix
S2 = S;
S2(end, end) = 0;
A_perturbed = U * S2 * V';

fprintf('det(A)           = %.4f\\n', det(A))
fprintf('det(A_perturbed) = %.2e  (should be ~0)\\n', det(A_perturbed))
fprintf('rank(A_perturbed) = %d  (should be 1)\\n', rank(A_perturbed))
fprintf('norm of perturbation: %.4f  (equals sigma_min)\\n', norm(A - A_perturbed, 'fro'))
`,
            },
          ],
        },
      },
    ],
    callouts: [
      {
        type: 'insight',
        title: 'The Twelve Equivalent Conditions',
        body: 'For an $n \\times n$ matrix $A$, these are all equivalent:\n1. $A$ is invertible (has an inverse $A^{-1}$)\n2. $\\det(A) \\neq 0$\n3. $\\text{rank}(A) = n$ (full rank)\n4. $\\text{RREF}(A) = I_n$ (reduces to identity)\n5. $A$ has $n$ pivot positions\n6. $A\\mathbf{x} = \\mathbf{0}$ has only the trivial solution $\\mathbf{x} = \\mathbf{0}$\n7. $\\text{Nul}(A) = \\{\\mathbf{0}\\}$ (trivial null space)\n8. Columns of $A$ are linearly independent\n9. Columns of $A$ span $\\mathbb{R}^n$\n10. $A\\mathbf{x} = \\mathbf{b}$ has a unique solution for every $\\mathbf{b}$\n11. $A^\\top$ is invertible\n12. $0$ is not an eigenvalue of $A$',
      },
      {
        type: 'warning',
        title: 'The IMT Applies Only to Square Matrices',
        body: 'The Invertible Matrix Theorem requires $A$ to be $n \\times n$. For non-square matrices, you can still have full column rank or full row rank, but you cannot have a two-sided inverse.',
      },
      {
        type: 'procedure',
        title: 'Procedure: Apply the IMT to Determine Invertibility',
        body: 'Step 1. Choose the cheapest condition: det(A) for 2×2 or 3×3 matrices; rank via row reduction for larger ones.\nStep 2. Compute it. If det(A) ≠ 0, rank(A) = n, or RREF(A) = I — stop: A is invertible.\nStep 3. If the condition fails, A is singular — all 12 IMT conditions fail simultaneously.\nStep 4. For an invertible A, immediately state all equivalents: trivial null space, columns linearly independent, columns span ℝⁿ, unique solution for every b, no zero eigenvalue.\nStep 5. For a singular A, immediately state all failures: nullity = n − rank, det = 0, 0 is an eigenvalue, A·x = b has no unique solution for every b.',
      },
      {
        type: 'sequencing',
        title: 'Lesson 10 of 12 — Matrices & Transformations',
        body: '**Previous:** Cramer\'s Rule — using determinants to solve systems one variable at a time.\n**This lesson:** The Invertible Matrix Theorem — twelve equivalent conditions that all say the same thing: this matrix is invertible.\n**Next:** Four Fundamental Subspaces — column space, null space, row space, and left null space.',
      },
    ],
  },

  math: {
    prose: [
      '**Proof outline: (1) ↔ (6).** Suppose $A$ is invertible. If $A\\mathbf{x} = \\mathbf{0}$, multiply both sides by $A^{-1}$: $\\mathbf{x} = A^{-1}\\mathbf{0} = \\mathbf{0}$. Conversely, if the null space is trivial, then $A$ has $n$ pivot positions (no free variables), so row reduction produces $I_n$, so we can read off the inverse from the augmented matrix $[A | I]$.',
      '**Why det$(A) = 0$ ↔ singular.** Row reduction never changes whether a matrix is singular. Each elementary row operation multiplies the determinant by a non-zero constant. Since RREF of $A$ is $I_n$ iff $A$ is invertible, and det$(I_n) = 1 \\neq 0$, we get: $A$ invertible $\\Leftrightarrow$ RREF($A$) $= I_n$ $\\Leftrightarrow$ det$(A) \\neq 0$.',
      '**Eigenvalue connection.** If $A\\mathbf{v} = 0\\mathbf{v}$ for some non-zero $\\mathbf{v}$, then $A\\mathbf{v} = \\mathbf{0}$, so Nul$(A)$ is non-trivial. Therefore $0$ being an eigenvalue $\\Rightarrow$ $A$ singular. Conversely, det$(A) = \\prod_i \\lambda_i$ (product of all eigenvalues). If $A$ is singular (det = 0), at least one $\\lambda_i = 0$.',
    ],
    callouts: [
      {
        type: 'theorem',
        title: 'The Rank-Nullity Bridge',
        body: 'Rank-Nullity theorem: rank$(A)$ + nullity$(A)$ = $n$.\nFor an $n \\times n$ matrix: $A$ is invertible $\\Leftrightarrow$ rank$(A) = n$ $\\Leftrightarrow$ nullity$(A) = 0$.\nFull rank and trivial null space are two sides of the same coin.',
      },
      {
        type: 'insight',
        title: 'The Matrix Equation $AB = I$ Is Not Enough — Unless $A$ Is Square',
        body: 'For square $A$: $AB = I$ implies $BA = I$ automatically. But for non-square matrices, a left inverse and a right inverse can exist independently and may not equal each other. The IMT\'s full invertibility (two-sided inverse) is a square-matrix phenomenon.',
      },
    ],
    visualizations: [
      {
        id: 'PythonNotebook',
        title: 'Code: Checking All 12 IMT Conditions',
        mathBridge: 'All 12 IMT conditions should agree: det ≠ 0, rank = n, null space trivial, etc. This cell checks every condition and demonstrates that they are all equivalent — if one is true, all are true; if one fails, all fail.',
        caption: 'Either all 12 conditions pass simultaneously or all 12 fail simultaneously.',
        initialProps: {
          initialCells: [
            {
              id: 1,
              cellTitle: 'Checking all IMT conditions at once',
              prose: [
                'Pass an n×n matrix to the function below and it reports all 12 IMT conditions.',
                'Try both an invertible matrix and a singular one — notice how all conditions agree.',
                'The visualization proves the geometric IMT: the invertible matrix (det = 5) has two column vectors that span a non-degenerate parallelogram with area = |det| = 5. The singular matrix (det = 0) has c2 = 2×c1, so the "parallelogram" collapses to a line segment — zero area. Area zero means the map collapses 2D space to 1D, which is exactly why det = 0, rank < n, and null space is non-trivial. All three conditions describe the same collapse, in three different algebraic languages.',
              ],
              code: `import numpy as np
import matplotlib.pyplot as plt

# Show all IMT conditions on one invertible and one singular matrix
A_inv = np.array([[2., 1.], [1., 3.]])    # invertible
A_sing = np.array([[2., 4.], [1., 2.]])   # singular (row2 = 0.5*row1)

def imt_report(A, label):
    rank = np.linalg.matrix_rank(A)
    n = A.shape[0]
    det = np.linalg.det(A)
    null_dim = n - rank
    print(f"--- {label} ---")
    print(f"  rank = {rank}  (need {n} for invertible)")
    print(f"  det  = {det:.4f}  (need != 0)")
    print(f"  nullity = {null_dim}  (need 0)")
    print(f"  invertible: {rank == n}")

imt_report(A_inv, "Invertible A")
imt_report(A_sing, "Singular A")

# Visualize: column vectors of each matrix
fig, axes = plt.subplots(1, 2, figsize=(9, 4))
origin = np.zeros(2)
for ax, M, label in [(axes[0], A_inv, "Invertible"), (axes[1], A_sing, "Singular")]:
    c1, c2 = M[:,0], M[:,1]
    para = plt.Polygon([origin, c1, c1+c2, c2], alpha=0.2, color='steelblue')
    ax.add_patch(para)
    ax.annotate('', xy=c1, xytext=origin, arrowprops=dict(arrowstyle='->', color='steelblue', lw=2.5))
    ax.annotate('', xy=c2, xytext=origin, arrowprops=dict(arrowstyle='->', color='darkorange', lw=2.5))
    ax.text(c1[0]*0.5+0.1, c1[1]*0.5+0.1, 'c1', color='steelblue', fontsize=11)
    ax.text(c2[0]*0.5+0.1, c2[1]*0.5+0.1, 'c2', color='darkorange', fontsize=11)
    det = np.linalg.det(M)
    ax.set_title(f"{label}: det={det:.2f}, rank={np.linalg.matrix_rank(M)}", fontsize=11)
    ax.set_xlim(-1, 6); ax.set_ylim(-1, 4)
    ax.set_aspect('equal'); ax.grid(True, alpha=0.3)
    ax.axhline(0, color='k', lw=0.5); ax.axvline(0, color='k', lw=0.5)
plt.suptitle("IMT: all conditions true/false simultaneously", fontsize=11)
plt.tight_layout()
plt.show()`,
            },
            {
              id: 2,
              cellTitle: 'The borderline case — near-singular matrices',
              prose: [
                'The IMT is binary (invertible or not), but numerically matrices can be "almost singular" — technically invertible but with huge condition numbers.',
                'A large condition number means small perturbations to b produce huge changes in the solution x.',
                'The table shows det and cond moving in opposite directions as the matrix approaches singularity: det → 0 while cond → ∞. Both trace back to the smallest singular value σ_min → 0: det is the product of all singular values, so one small σ_min makes det tiny; cond = σ_max/σ_min, so one small σ_min makes cond huge. At the exact boundary σ_min = 0, the IMT declares singular; for any σ_min > 0, the IMT declares invertible — but practical reliability has already collapsed.',
              ],
              code: `import numpy as np

# Vary one entry to slide between invertible and singular
print("Sliding toward singularity:")
print(f"{'k':>6}   {'det':>12}   {'cond':>12}   {'rank':>6}")

for k in [10.0, 1.0, 0.1, 0.01, 0.001]:
    A = np.array([[k, 2.], [3., 6./k]])  # det = k*(6/k) - 2*3 = 6 - 6 = 0... adjusted
    A = np.array([[1., 2.], [3., 6.+k]])
    d = np.linalg.det(A)
    c = np.linalg.cond(A)
    r = np.linalg.matrix_rank(A)
    print(f"{k:>6.3f}   {d:>12.4e}   {c:>12.2e}   {r:>6d}")`,
            },
            {
              id: 3,
              cellTitle: 'How singularity collapses space: transforming the unit circle',
              prose: [
                'An invertible matrix maps the unit circle to an ellipse — every direction survives, just stretched and rotated. A singular matrix collapses the circle onto a line segment, destroying an entire dimension. This is why det = 0: the 2D area of the ellipse is |det(A)| times the area of the circle, so det = 0 means the ellipse has zero area.',
                'Run this cell and compare the two plots. The invertible case (det = 5) produces a proper ellipse. The singular case (det = 0) collapses to a line — every point on the circle maps to a point on that single line, confirming the null space is non-trivial (infinitely many inputs land on the same output).',
                'The null space vector of the singular matrix is [2, -1] (verify: A_sing @ [2,-1] = [4×2 + 4×(-1), 1×2 + 2×(-1)] = [4, 0]... actually [2,4] @ [2,-1] = [2×2 + 4×(-1), 1×2 + 2×(-1)] = [0, 0] ✓). Every point on the circle that differs by a multiple of [2,-1] maps to the same output point. The line in the right plot is the image of the entire circle collapsed — the column space of A_sing, which is just span([2,1]).',
              ],
              code: `import numpy as np
import matplotlib.pyplot as plt

theta = np.linspace(0, 2*np.pi, 300)
circle = np.stack([np.cos(theta), np.sin(theta)])  # 2×300 input

A_inv  = np.array([[2., 1.], [1., 3.]])   # invertible: det = 5
A_sing = np.array([[2., 4.], [1., 2.]])   # singular:   det = 0

fig, axes = plt.subplots(1, 2, figsize=(10, 4.5))
for ax, A, label in [(axes[0], A_inv, 'Invertible'), (axes[1], A_sing, 'Singular')]:
    mapped = A @ circle
    ax.plot(circle[0], circle[1], 'b--', lw=1.2, alpha=0.5, label='unit circle')
    ax.plot(mapped[0], mapped[1], 'r-', lw=2.5, label='A · circle')
    ax.axhline(0, color='k', lw=0.5); ax.axvline(0, color='k', lw=0.5)
    ax.set_aspect('equal')
    ax.set_title(f'{label}: det={np.linalg.det(A):.1f}, rank={np.linalg.matrix_rank(A)}',
                 fontsize=11)
    ax.legend(fontsize=9); ax.grid(True, alpha=0.3)
plt.suptitle("IMT: invertible → ellipse (full 2D output); singular → line (collapsed)", fontsize=10)
plt.tight_layout()
plt.show()`,
            },
            {
              id: 4,
              cellTitle: 'Challenge: condition number and solution sensitivity',
              prose: [
                'The IMT is binary (invertible or not), but condition number κ = σ_max/σ_min measures how "barely invertible" a matrix is. The sensitivity bound guarantees: relative error in x ≤ κ × (relative error in b). For κ = 10^10, a 1-digit error in b produces a 10-digit error in x.',
                'This challenge constructs a well-conditioned and a near-singular matrix, adds small noise to b, and measures how much the solution changes. Compare the actual error amplification to the theoretical bound κ × noise_level. The near-singular matrix should wildly amplify errors while the well-conditioned one barely changes.',
                'The bound ||δx||/||x|| ≤ κ(A) × ||δb||/||b|| comes directly from the IMT: since $A$ is invertible, $\\mathbf{x} = A^{-1}\\mathbf{b}$ and $\\delta\\mathbf{x} = A^{-1}\\delta\\mathbf{b}$, so $\\|\\delta\\mathbf{x}\\| \\leq \\|A^{-1}\\|\\|\\delta\\mathbf{b}\\|$. Dividing both sides by $\\|\\mathbf{x}\\| \\geq \\|\\mathbf{b}\\|/\\|A\\|$ gives the bound. The IMT guarantees invertibility; condition number tells you whether that inverse is numerically trustworthy.',
              ],
              code: `import numpy as np

def solution_sensitivity(A, b, noise=1e-4, n_trials=500):
    x_exact = np.linalg.solve(A, b)
    kappa = np.linalg.cond(A)
    errors = []
    for _ in range(n_trials):
        db = np.random.randn(len(b)) * noise * np.linalg.norm(b)
        x_perturbed = np.linalg.solve(A, b + db)
        rel = np.linalg.norm(x_perturbed - x_exact) / np.linalg.norm(x_exact)
        errors.append(rel)
    return kappa, max(errors)

A_good = np.array([[2., 1.], [1., 3.]])       # well-conditioned
A_bad  = np.array([[1., 2.], [2., 4.0001]])   # near-singular

b = np.array([1., 2.])
noise = 1e-4

for A, name in [(A_good, 'Well-conditioned'), (A_bad, 'Near-singular')]:
    kappa, max_err = solution_sensitivity(A, b, noise)
    print(f"{name}:")
    print(f"  kappa = {kappa:.2e}")
    print(f"  theoretical bound = {kappa * noise:.2e}")
    print(f"  observed max error = {max_err:.2e}")
    print()`,
            },
            {
              id: 5,
              cellTitle: 'Application: SVD reveals the nearest singular matrix',
              prose: [
                'The IMT is a binary threshold — invertible or not — but the SVD tells you how far you are from that threshold. The smallest singular value $\\sigma_{\\min}$ is the exact distance (in Frobenius norm) from $A$ to the nearest singular matrix. This cell computes $\\sigma_{\\min}$ for a family of matrices and visualizes the IMT boundary.',
                'The code sweeps a parameter $t$ and computes $\\sigma_{\\min}(A(t))$. Where $\\sigma_{\\min} = 0$, the IMT says singular. The plot shows the "distance to singularity" — it touches zero exactly at the critical $t$ values where the matrix transitions from invertible to singular. This is how numerical analysts decide whether a matrix is "too close to singular" for a given application.',
                'The nearest singular matrix is $A - \\sigma_{\\min}\\mathbf{u}_{\\min}\\mathbf{v}_{\\min}^\\top$, where $\\mathbf{u}_{\\min}$ and $\\mathbf{v}_{\\min}$ are the last columns of $U$ and $V$ from the SVD. This formula shows WHICH perturbation pushes $A$ over the IMT boundary — it is the rank-one update that zeroes out the smallest singular direction.',
              ],
              code: `import numpy as np
import matplotlib.pyplot as plt

# A(t) = [[t, 1], [2, t]]  — singular when det = t^2 - 2 = 0, i.e. t = +/-sqrt(2)
t_vals = np.linspace(-3, 3, 500)
sigma_min_vals = []
det_vals = []

for t in t_vals:
    A = np.array([[t, 1.], [2., t]])
    sigma_min_vals.append(np.linalg.svd(A, compute_uv=False).min())
    det_vals.append(np.linalg.det(A))

sigma_min_vals = np.array(sigma_min_vals)
det_vals = np.array(det_vals)

fig, axes = plt.subplots(1, 2, figsize=(12, 4))
axes[0].plot(t_vals, sigma_min_vals, 'steelblue', lw=2, label='sigma_min')
axes[0].axhline(0, color='k', lw=0.5, linestyle='--')
axes[0].axvline(np.sqrt(2), color='red', lw=1, linestyle=':', label=f't=sqrt(2)={np.sqrt(2):.3f}')
axes[0].axvline(-np.sqrt(2), color='red', lw=1, linestyle=':')
axes[0].set_xlabel('t'); axes[0].set_ylabel('sigma_min  (distance to singularity)')
axes[0].set_title('IMT boundary: sigma_min = 0 at t = ±sqrt(2)')
axes[0].legend(); axes[0].grid(True, alpha=0.3)

axes[1].plot(t_vals, det_vals, 'darkorange', lw=2, label='det(A(t))')
axes[1].axhline(0, color='k', lw=1.5, linestyle='--', label='IMT boundary')
axes[1].axvline(np.sqrt(2), color='red', lw=1, linestyle=':')
axes[1].axvline(-np.sqrt(2), color='red', lw=1, linestyle=':')
axes[1].set_xlabel('t'); axes[1].set_ylabel('det(A(t))')
axes[1].set_title('det = 0 at the same t values (IMT: all conditions agree)')
axes[1].legend(); axes[1].grid(True, alpha=0.3)
plt.tight_layout()
plt.show()

# Show the nearest singular matrix at t = 2 (invertible)
t0 = 2.0
A0 = np.array([[t0, 1.], [2., t0]])
U, s, Vt = np.linalg.svd(A0)
print(f"A at t=2: sigma_min = {s.min():.4f}")
A_nearest_sing = A0 - s[-1] * np.outer(U[:, -1], Vt[-1, :])
print(f"det(nearest singular matrix) = {np.linalg.det(A_nearest_sing):.2e}  (should be ~0)")
print(f"Perturbation Frobenius norm = {np.linalg.norm(A0 - A_nearest_sing):.4f}  (= sigma_min)")`,
            },
          ]
        }
      },
    ],
  },

  rigor: {
    prose: [
      '**Formal equivalence chain.** The proof of the IMT proceeds by a cyclic chain: $(1) \\Rightarrow (2) \\Rightarrow (3) \\Rightarrow (4) \\Rightarrow \\cdots \\Rightarrow (1)$. Once the cycle closes, all conditions are equivalent. The key bridge is row reduction: elementary row operations multiply det by a non-zero scalar and do not change rank, so invertibility, rank, and determinant are linked through the row echelon form.',
      '**Left and right inverses are equal for square matrices.** Suppose $BA = I$ (left inverse). Is $AB = I$? Since $BA = I$, $B$ is invertible (its own null space is trivial — if $B\\mathbf{v} = \\mathbf{0}$ then $\\mathbf{v} = (BA)\\mathbf{v} = B(A\\mathbf{v}) = \\mathbf{0}$). So $B^{-1}$ exists. From $BA = I$ multiply on the left by $B^{-1}$: $A = B^{-1}$. Therefore $AB = BB^{-1} = I$. For non-square matrices, this fails — a non-square matrix can have a left inverse but no right inverse.',
      '**IMT and linear maps.** For a linear map $T: V \\to V$ on an $n$-dimensional space, the following are equivalent: (a) $T$ is injective (kernel is trivial); (b) $T$ is surjective (image is all of $V$); (c) $T$ is bijective (both). This equivalence is a purely finite-dimensional phenomenon — in infinite dimensions, injective does not imply surjective. For $T = T_A$ on $\\mathbb{R}^n$, this is exactly the IMT.',
      '**The determinant and eigenvalue connection.** The characteristic polynomial is $p(\\lambda) = \\det(A - \\lambda I)$. Evaluating at $\\lambda = 0$: $p(0) = \\det(A) = \\prod_{i=1}^n (-\\lambda_i) \\cdot (-1)^n = \\prod_{i=1}^n \\lambda_i$ (product of all eigenvalues). So $\\det(A) = 0 \\Leftrightarrow$ some $\\lambda_i = 0 \\Leftrightarrow 0$ is an eigenvalue $\\Leftrightarrow$ there exists $\\mathbf{v} \\neq \\mathbf{0}$ with $A\\mathbf{v} = \\mathbf{0} \\Leftrightarrow$ null space is non-trivial. This is condition 12 of the IMT.',
    ],
    callouts: [
      {
        type: 'theorem',
        title: 'IMT for Linear Maps (Finite Dimension)',
        body: 'Let $T: V \\to V$ be a linear map on a finite-dimensional vector space $V$. The following are equivalent:\n(a) $T$ is injective — $\\ker(T) = \\{\\mathbf{0}\\}$\n(b) $T$ is surjective — $\\text{im}(T) = V$\n(c) $T$ is bijective (invertible)\n\n**Key point:** In finite dimensions, injective ↔ surjective. You only need to verify one.',
      },
      {
        type: 'theorem',
        title: 'Product of Invertibles is Invertible',
        body: 'If $A$ and $B$ are $n \\times n$ invertible matrices, then $AB$ is invertible and $(AB)^{-1} = B^{-1}A^{-1}$.\n\n**Proof:** $(AB)(B^{-1}A^{-1}) = A(BB^{-1})A^{-1} = AIA^{-1} = I$. ✓\n\nNote the reversal of order. The invertible matrices form a **group** under multiplication (closed, associative, identity $I$, every element has an inverse).',
      },
      {
        type: 'insight',
        title: 'Why "Near-Singular" Matrices Are Dangerous',
        body: 'The IMT is binary — invertible or not. But numerically, a matrix can be "almost singular" with $\\det(A) \\approx 0$ (technically invertible but with huge condition number $\\kappa = \\|A\\| \\cdot \\|A^{-1}\\|$). When $\\kappa \\gg 1$:\n\n• $A\\mathbf{x} = \\mathbf{b}$ has a unique solution (IMT says so), but\n• Small errors in $\\mathbf{b}$ cause huge errors in $\\hat{\\mathbf{x}}$: relative error $\\leq \\kappa \\cdot$ (relative error in $\\mathbf{b}$)\n\nThe condition number is the gap between mathematical existence and numerical reliability.',
      },
    ],
    visualizations: [],
  },

  examples: [
    {
      id: 'la2-010-ex1',
      title: 'Applying the IMT: Using One Condition to Know Them All',
      problem: 'For $A = \\begin{bmatrix}1&2&3\\\\4&5&6\\\\7&8&9\\end{bmatrix}$, determine whether $A$ is invertible. Use at least two different IMT conditions and confirm they agree.',
      steps: [
        {
          expression: 'R_2 \\leftarrow R_2 - 4R_1, \\quad R_3 \\leftarrow R_3 - 7R_1',
          annotation: 'Eliminate the first column below the pivot. After these operations: $\\begin{bmatrix}1&2&3\\\\0&-3&-6\\\\0&-6&-12\\end{bmatrix}$.',
          strategyTitle: 'Row reduce to find rank (Condition 3)',
          checkpoint: '',
          hints: [],
        },
        {
          expression: 'R_3 \\leftarrow R_3 - 2R_2',
          annotation: 'After this step: $\\begin{bmatrix}1&2&3\\\\0&-3&-6\\\\0&0&0\\end{bmatrix}$. Only 2 pivot positions — the third row is all zeros.',
          strategyTitle: 'Continue row reduction',
          checkpoint: 'Why is R₁ƒ all zeros?',
          hints: ['Because column 3 = column 2 + (column 2 − column 1). The columns are linearly dependent: $\\mathbf{c}_3 = 2\\mathbf{c}_2 - \\mathbf{c}_1$.'],
        },
        {
          expression: '\\text{rank}(A) = 2 < 3 = n',
          annotation: 'Only 2 pivots means rank 2. By IMT condition 3 (rank = n for invertibility), $A$ is NOT invertible.',
          strategyTitle: 'Conclude via rank condition',
          checkpoint: '',
          hints: [],
        },
        {
          expression: '\\det(A) = 0',
          annotation: 'The row echelon form has a zero row, so the product of pivots is 0. Alternatively: row 3 = row 1 + row 2 + (row 2 — row 1)... verify: $[1+4+2(4-1), 2+5+2(5-2), 3+6+2(6-3)] = [1+4+6, 2+5+6, 3+6+6] \\neq [7,8,9]$. Use a direct calculation: row 1 arithmetic progression, row 2 arithmetic progression, row 3 arithmetic progression — all three rows have equal spacing. det = 0 for any matrix of evenly-spaced rows.',
          strategyTitle: 'Verify with det condition (Condition 2)',
          checkpoint: 'The two conditions (rank < n and det = 0) agree. What do the IMT\'s other conditions say?',
          hints: ['All 12 IMT conditions fail simultaneously: null space is non-trivial (dimension 1), RREF ≠ I (only 2 pivots), $A\\mathbf{x}=\\mathbf{b}$ has either no solution or infinitely many (never unique), 0 is an eigenvalue.'],
        },
      ],
      conclusion: '$A$ is singular. The IMT tells us this single fact implies all others: non-trivial null space, rank deficiency, det = 0, 0 is an eigenvalue, no unique solution for $A\\mathbf{x} = \\mathbf{b}$. You never need to check more than one condition.',
    },
    {
      id: 'la2-010-ex2',
      title: 'Finding the Value That Makes a Matrix Singular',
      problem: 'For what value of $k$ is $A = \\begin{bmatrix}k&2\\\\3&k\\end{bmatrix}$ singular? For values $k > \\sqrt{6}$, confirm $A$ is invertible using the IMT eigenvalue condition.',
      steps: [
        {
          expression: '\\det(A) = k^2 - 6 = 0 \\implies k = \\pm\\sqrt{6}',
          annotation: 'By IMT condition 2, $A$ is singular iff det$(A) = 0$. Compute: det $= k \\cdot k - 2 \\cdot 3 = k^2 - 6$.',
          strategyTitle: 'Use det = 0 to find the singular values',
          checkpoint: '',
          hints: [],
        },
        {
          expression: 'p(\\lambda) = \\det(A - \\lambda I) = (k-\\lambda)^2 - 6 = 0 \\implies \\lambda = k \\pm \\sqrt{6}',
          annotation: 'The eigenvalues of $A = \\begin{bmatrix}k&2\\\\3&k\\end{bmatrix}$ are $k + \\sqrt{6}$ and $k - \\sqrt{6}$.',
          strategyTitle: 'Compute eigenvalues to use IMT condition 12',
          checkpoint: '',
          hints: [],
        },
        {
          expression: 'k > \\sqrt{6} \\implies \\lambda_1 = k+\\sqrt{6} > 2\\sqrt{6} > 0, \\quad \\lambda_2 = k-\\sqrt{6} > 0',
          annotation: 'Both eigenvalues are positive. By IMT condition 12 (no zero eigenvalue), $A$ is invertible. The det confirms this: det$(A) = \\lambda_1\\lambda_2 = (k+\\sqrt{6})(k-\\sqrt{6}) = k^2 - 6 > 0$.',
          strategyTitle: 'Verify IMT condition 12 agrees with condition 2',
          checkpoint: 'What happens at k = √6? Both conditions say A is singular. What is the null space?',
          hints: ['At $k = \\sqrt{6}$: eigenvalue $\\lambda_2 = 0$, and the null space is spanned by the corresponding eigenvector. Solve $A\\mathbf{v} = \\mathbf{0}$: $[\\sqrt{6}, 2; 3, \\sqrt{6}]\\mathbf{v} = \\mathbf{0}$ gives $\\mathbf{v} = [-2/\\sqrt{6}, 1]^\\top$ (up to scaling).'],
        },
      ],
      conclusion: '$A$ is singular precisely when $k = \\pm\\sqrt{6}$. The IMT conditions are consistent: det = 0, zero eigenvalue, non-trivial null space — all at the same threshold. For all other $k$, $A$ is invertible and all 12 conditions hold.',
    },
    {
      id: 'la2-010-ex3',
      title: 'IMT in Practice: Deciding Whether a System Has a Unique Solution',
      problem: 'A $3 \\times 3$ system $A\\mathbf{x} = \\mathbf{b}$ arises in a circuit analysis problem. You are told the columns of $A$ are $\\mathbf{c}_1 = [1,2,3]^\\top$, $\\mathbf{c}_2 = [0,1,0]^\\top$, $\\mathbf{c}_3 = [1,3,3]^\\top$. Does the system have a unique solution for every $\\mathbf{b}$?',
      steps: [
        {
          expression: '\\mathbf{c}_3 = \\mathbf{c}_1 + \\mathbf{c}_2 ?',
          annotation: 'Check: $[1,2,3]^\\top + [0,1,0]^\\top = [1,3,3]^\\top$. Yes — column 3 is the sum of columns 1 and 2.',
          strategyTitle: 'Check linear dependence of columns (IMT Condition 8)',
          checkpoint: '',
          hints: [],
        },
        {
          expression: '\\text{Columns are linearly dependent} \\implies A \\text{ is singular (IMT condition 8 fails)}',
          annotation: 'IMT condition 8 says: $A$ invertible $\\Leftrightarrow$ columns are linearly independent. We found a dependency, so $A$ is singular.',
          strategyTitle: 'Apply IMT condition 8',
          checkpoint: '',
          hints: [],
        },
        {
          expression: '\\det(A) = 0 \\text{ (confirming)}',
          annotation: 'A matrix with linearly dependent columns has det = 0 (IMT condition 2). There is no unique solution for every $\\mathbf{b}$ — for some $\\mathbf{b}$ there is no solution, for others infinitely many.',
          strategyTitle: 'Conclude: system does NOT have a unique solution',
          checkpoint: 'Which b vectors will the system be solvable for?',
          hints: ['Only $\\mathbf{b}$ in the column space of $A$ — the span of $\\mathbf{c}_1$ and $\\mathbf{c}_2$ (since $\\mathbf{c}_3 = \\mathbf{c}_1 + \\mathbf{c}_2$ adds nothing new). The column space is a 2D subspace of $\\mathbb{R}^3$.'],
        },
      ],
      conclusion: 'The system does NOT have a unique solution for every $\\mathbf{b}$. Detecting linear dependence among columns (the cheapest check) immediately tells you all 12 IMT conditions fail. No need to compute det or row-reduce completely.',
    },
  ],

  // ── Walkthroughs ───────────────────────────────────────────────────────────
  walkthroughs: [
    {
      id: 'wt-la2-010-imt-chain',
      title: 'Using One IMT Condition to Chain to All Others',
      prereqs: ['Invertible Matrix Theorem', 'Determinant', 'Rank'],
      problem: 'You know $\\det(A) = 7$ for a $3\\times 3$ matrix $A$. List every additional conclusion the IMT guarantees.',
      steps: [
        {
          label: 'The starting fact: $\\det(A) \\neq 0$',
          strategy: 'The IMT says all 12 conditions are EQUIVALENT — knowing one means knowing all.',
          explanation: '$\\det(A) = 7 \\neq 0$ is one IMT condition. Because all conditions are equivalent for square matrices, every other condition must also hold. There is no additional computation needed.',
          math: '\\det(A)=7\\neq 0 \\implies \\text{all IMT conditions hold}',
        },
        {
          label: 'Conclude: $A$ is invertible',
          strategy: 'Invertibility is the central IMT condition — everything flows from it.',
          explanation: 'A non-zero determinant means $A$ has an inverse $A^{-1}$ with $AA^{-1}=I$.',
          math: '\\exists A^{-1}: AA^{-1}=I',
        },
        {
          label: 'Conclude: columns are linearly independent; columns span $\\mathbb{R}^3$; rank = 3',
          strategy: 'Rank tells you about linear independence and span simultaneously.',
          explanation: 'For an $n\\times n$ matrix, $\\det \\neq 0 \\iff$ rank $= n \\iff$ columns are independent $\\iff$ columns span $\\mathbb{R}^n$. All three at once.',
          math: '\\text{rank}(A)=3,\\; \\text{cols independent},\\; \\text{cols span } \\mathbb{R}^3',
        },
        {
          label: 'Conclude: null space is $\\{\\mathbf{0}\\}$; $A\\mathbf{x}=\\mathbf{b}$ has a unique solution for every $\\mathbf{b}$',
          strategy: 'A full-rank matrix never crushes a non-zero vector to zero.',
          explanation: 'If rank = 3 and the matrix is $3\\times 3$, nullity = $3-3=0$. The null space contains only the zero vector. For every $\\mathbf{b}\\in\\mathbb{R}^3$, $A\\mathbf{x}=\\mathbf{b}$ has exactly one solution: $\\mathbf{x}=A^{-1}\\mathbf{b}$.',
          math: 'N(A)=\\{\\mathbf{0}\\},\\; \\forall\\mathbf{b}: \\text{unique solution}',
        },
        {
          label: 'Conclude: 0 is NOT an eigenvalue of $A$',
          strategy: 'Eigenvalues of zero are equivalent to singularity.',
          explanation: 'If $\\lambda=0$ were an eigenvalue, $A\\mathbf{x}=\\mathbf{0}$ would have a non-zero solution — contradicting that the null space is trivial. Since $A$ is invertible, all its eigenvalues are non-zero.',
          math: '\\lambda_i \\neq 0 \\text{ for all eigenvalues}',
        },
      ],
    },
    {
      id: 'wt-la2-010-find-k-singular',
      title: 'Find the Parameter That Makes a Matrix Singular',
      prereqs: ['Determinant', 'Setting determinant to zero'],
      problem: 'Find all values of $k$ for which $A = \\begin{bmatrix}k&3\\\\2&k\\end{bmatrix}$ is singular.',
      steps: [
        {
          label: 'Recognize: singular means $\\det(A) = 0$',
          strategy: 'The IMT says $A$ is singular exactly when its determinant is zero.',
          explanation: 'We want to find $k$ such that $A$ fails to be invertible. By the IMT, this happens iff $\\det(A) = 0$. Write an equation for $\\det(A)$ in terms of $k$ and solve.',
          math: '\\det(A) = 0 \\iff A \\text{ is singular}',
        },
        {
          label: 'Compute $\\det(A)$ in terms of $k$',
          strategy: 'Apply the $2\\times 2$ formula: $ad - bc$.',
          explanation: '$\\det(A) = k\\cdot k - 3\\cdot 2 = k^2 - 6$.',
          math: '\\det(A) = k^2 - 6',
        },
        {
          label: 'Set $\\det(A) = 0$ and solve for $k$',
          strategy: 'The resulting equation is a polynomial in $k$.',
          explanation: '$k^2-6=0 \\Rightarrow k^2=6 \\Rightarrow k = \\pm\\sqrt{6}$.',
          math: 'k = \\pm\\sqrt{6}',
        },
        {
          label: 'Verify geometrically',
          strategy: 'When $k=\\sqrt{6}$, the columns of $A$ are linearly dependent — one is a scalar multiple of the other.',
          explanation: 'At $k=\\sqrt{6}$: $A = \\begin{bmatrix}\\sqrt{6}&3\\\\2&\\sqrt{6}\\end{bmatrix}$. Column ratio check: $3/\\sqrt{6} = \\sqrt{6}/2 = \\sqrt{6}/2$ ✓ — both equal $\\sqrt{6}/2$. Column 2 is $\\sqrt{6}/2$ times column 1.',
          math: 'k=\\sqrt{6}: \\text{col}_2 = \\tfrac{\\sqrt{6}}{2}\\cdot\\text{col}_1',
        },
        {
          label: 'Interpret: for all other $k$, the matrix is invertible',
          strategy: 'Singular values of a parameter are isolated points — the generic matrix is invertible.',
          explanation: 'For every $k \\neq \\pm\\sqrt{6}$, $\\det(A)\\neq 0$ and $A$ is invertible. The "dangerous" values are $k = \\pm\\sqrt{6}$. This technique — setting $\\det=0$ to find parameter values that kill invertibility — appears in stability analysis, eigenvalue equations, and design optimization.',
          math: 'k \\neq \\pm\\sqrt{6} \\implies A \\text{ invertible}',
        },
      ],
    },
  ],

  challenges: [
    {
      id: 'la2-010-ch1',
      difficulty: 'easy',
      problem: 'Find a $2 \\times 2$ matrix $A$ with $\\det(A) = 7$ and $\\text{tr}(A) = 5$. Then verify it is invertible using two different IMT conditions.',
      hint: 'The trace and determinant constrain but do not uniquely determine $A$. One simple choice: a diagonal matrix. Then check det ≠ 0 and that RREF = I.',
      walkthrough: [
        { expression: 'A = \\begin{bmatrix}7&0\\\\0&1\\end{bmatrix}: \\quad \\det(A) = 7, \\quad \\text{tr}(A) = 8 \\neq 5', annotation: 'Diagonal choice misses the trace. Try another.' },
        { expression: 'A = \\begin{bmatrix}4&1\\\\1&3\\end{bmatrix}: \\quad \\det(A) = 12-1 = 11 \\neq 7', annotation: 'Keep adjusting. We want det = 7, tr = 5.' },
        { expression: 'A = \\begin{bmatrix}3&1\\\\1&2\\end{bmatrix}: \\quad \\det = 6-1 = 5 \\neq 7', annotation: '' },
        { expression: 'A = \\begin{bmatrix}4&3\\\\1&1\\end{bmatrix}: \\quad \\det = 4-3 = 1, \\; \\text{tr} = 5', annotation: 'Trace is right but det = 1.' },
        { expression: 'A = \\begin{bmatrix}4&-3\\\\1&4\\end{bmatrix}: \\quad \\det = 16+3 = 19, \\; \\text{tr} = 8', annotation: '' },
        { expression: 'A = \\begin{bmatrix}3&2\\\\-2&2\\end{bmatrix}: \\quad \\det = 6+4 = 10, \\; \\text{tr} = 5', annotation: 'Close. Adjust.' },
        { expression: 'A = \\begin{bmatrix}4&1\\\\-3&1\\end{bmatrix}: \\quad \\det = 4+3 = 7, \\; \\text{tr} = 5 \\checkmark', annotation: 'One valid answer. Many others exist.' },
        { expression: '\\det(A) = 7 \\neq 0 \\Rightarrow \\text{invertible (IMT cond. 2)}; \\quad \\text{RREF}(A) = I_2 \\Rightarrow \\text{invertible (IMT cond. 4)}', annotation: 'Both conditions agree.' },
      ],
      answer: 'One answer: $A = \\begin{bmatrix}4&1\\\\-3&1\\end{bmatrix}$. Verified: det $= 7 \\neq 0$ (Cond. 2) and RREF $= I$ (Cond. 4).',
    },
    {
      id: 'la2-010-ch2',
      difficulty: 'medium',
      problem: 'Prove: if $A$ and $B$ are $n \\times n$ invertible matrices, then $AB$ is invertible and $(AB)^{-1} = B^{-1}A^{-1}$. Then give a counterexample showing the order matters: in general $(AB)^{-1} \\neq A^{-1}B^{-1}$.',
      hint: 'To prove $XY = I$, verify the product. For the counterexample, try 2×2 non-commuting matrices.',
      walkthrough: [
        { expression: '(AB)(B^{-1}A^{-1}) = A(BB^{-1})A^{-1} = A \\cdot I \\cdot A^{-1} = AA^{-1} = I', annotation: 'Right-multiply $AB$ by $B^{-1}A^{-1}$, using associativity.' },
        { expression: '(B^{-1}A^{-1})(AB) = B^{-1}(A^{-1}A)B = B^{-1} \\cdot I \\cdot B = I', annotation: 'Also check the left side. Both products give $I$, so $B^{-1}A^{-1}$ is the two-sided inverse of $AB$. ✓' },
        { expression: 'A = \\begin{bmatrix}1&1\\\\0&1\\end{bmatrix}, \\; B = \\begin{bmatrix}2&0\\\\0&1\\end{bmatrix}, \\quad A^{-1}B^{-1} = \\begin{bmatrix}1&-1\\\\0&1\\end{bmatrix}\\begin{bmatrix}1/2&0\\\\0&1\\end{bmatrix} = \\begin{bmatrix}1/2&-1\\\\0&1\\end{bmatrix}', annotation: 'Compute $A^{-1}B^{-1}$ for specific matrices.' },
        { expression: '(AB)^{-1} = B^{-1}A^{-1} = \\begin{bmatrix}1/2&0\\\\0&1\\end{bmatrix}\\begin{bmatrix}1&-1\\\\0&1\\end{bmatrix} = \\begin{bmatrix}1/2&-1/2\\\\0&1\\end{bmatrix}', annotation: '$B^{-1}A^{-1} \\neq A^{-1}B^{-1}$: $[-1/2$ vs $-1]$ in position $(1,2)$.' },
      ],
      answer: 'Proved: $(AB)^{-1} = B^{-1}A^{-1}$. Counterexample confirms $(AB)^{-1} \\neq A^{-1}B^{-1}$ in general. The reversal of order is required because matrix multiplication is not commutative.',
    },
    {
      id: 'la2-010-ch3',
      difficulty: 'hard',
      problem: 'The matrix $A(t) = \\begin{bmatrix}t&1&0\\\\0&t&1\\\\0&0&t\\end{bmatrix}$ is upper triangular. (a) For which values of $t$ is $A(t)$ invertible? (b) Find a non-zero vector in Nul$(A(0))$. (c) Use the IMT to explain what else must be true when $t = 0$.',
      hint: 'The determinant of an upper triangular matrix is the product of its diagonal entries.',
      walkthrough: [
        { expression: '\\det(A(t)) = t \\cdot t \\cdot t = t^3', annotation: 'For upper triangular matrices, det = product of diagonal entries. Here all diagonal entries equal $t$.' },
        { expression: '\\det(A(t)) \\neq 0 \\iff t \\neq 0', annotation: 'By IMT condition 2, $A(t)$ is invertible for all $t \\neq 0$. At $t = 0$, $A(0)$ is singular.' },
        { expression: 'A(0) = \\begin{bmatrix}0&1&0\\\\0&0&1\\\\0&0&0\\end{bmatrix}, \\quad A(0)\\mathbf{e}_1 = \\mathbf{0}', annotation: 'At $t=0$: $A(0)\\mathbf{e}_1 = [0,0,0]^\\top$. So $\\mathbf{e}_1 = [1,0,0]^\\top \\in \\text{Nul}(A(0))$.' },
        { expression: '\\text{IMT: all 12 conditions fail at } t=0', annotation: 'Since $A(0)$ is singular: rank$(A(0)) < 3$ (rank = 2); RREF$(A(0)) \\neq I$; 0 is an eigenvalue; $A(0)\\mathbf{x} = \\mathbf{b}$ does not have a unique solution for every $\\mathbf{b}$; columns are linearly dependent ($\\mathbf{c}_1 = \\mathbf{0}$).' },
      ],
      answer: 'Invertible for all $t \\neq 0$. At $t = 0$: $\\mathbf{e}_1 = [1,0,0]^\\top \\in \\text{Nul}(A(0))$. IMT says all 12 conditions simultaneously fail: rank = 2, det = 0, zero eigenvalue, non-trivial null space, no unique solution.',
    },
  ],

  semantics: {
    core: [
      { symbol: 'A^{-1}', meaning: 'The two-sided inverse of $A$: $AA^{-1} = A^{-1}A = I$. Exists iff all 12 IMT conditions hold. For square matrices, left inverse = right inverse.' },
      { symbol: '\\det(A) \\neq 0', meaning: 'Condition 2 of IMT. Equivalent to all 12 other conditions. Fastest check for small matrices.' },
      { symbol: '\\text{rank}(A) = n', meaning: 'Condition 3 of IMT. All $n$ columns are independent, all $n$ rows span $\\mathbb{R}^n$, there are $n$ pivots.' },
      { symbol: '\\text{Nul}(A) = \\{\\mathbf{0}\\}', meaning: 'Condition 7 of IMT. Only the zero vector maps to zero — A is injective.' },
      { symbol: '\\lambda_i \\neq 0 \\text{ for all } i', meaning: 'Condition 12 of IMT. Since $\\det(A) = \\prod \\lambda_i$, any zero eigenvalue makes $\\det = 0$, making $A$ singular.' },
    ],
    rulesOfThumb: [
      'To check invertibility, use the cheapest condition first: for small matrices use det; for large systems use rank (row reduction).',
      'All 12 IMT conditions are equivalent. Knowing one, you know them all.',
      'The IMT applies ONLY to square ($n \\times n$) matrices. Non-square matrices can have full column rank or full row rank but not both.',
      '$AB$ invertible does not require knowing $A$ and $B$ are invertible individually, but it implies both are.',
      'Condition 12 (no zero eigenvalue) is the last to check — it requires solving the characteristic polynomial.',
    ],
  },

  spiral: {
    recoveryPoints: [
      { lessonId: 'la2-001', label: 'Matrix Multiplication', note: 'The proof that $(AB)^{-1} = B^{-1}A^{-1}$ requires careful use of associativity of matrix multiplication and the definition $A^{-1}A = I$.' },
      { lessonId: 'la2-004', label: 'Null Space and Column Space', note: 'IMT conditions 7—10 are all about null space and column space. A trivial null space ↔ full column rank ↔ columns span $\\mathbb{R}^n$ ↔ unique solution for every $\\mathbf{b}$.' },
      { lessonId: 'la2-005', label: 'Determinants', note: 'IMT condition 2 (det ≠ 0) is proved using the fact that row operations multiply det by non-zero scalars, and RREF = I has det = 1.' },
    ],
    futureLinks: [
      { lessonId: 'la3-001', label: 'Eigenvalues and Eigenvectors', note: 'IMT condition 12 (no zero eigenvalue) will be extended: the eigenvalues of $A$ are exactly where $A - \\lambda I$ fails to be invertible. Knowing when a matrix is invertible vs. singular is the core of eigenvalue theory.' },
      { lessonId: 'la4-003', label: 'Least Squares', note: 'When $A$ is not square (and hence the IMT does not apply), least squares replaces exact solution. The normal equations use $A^\\top A$, which IS square — and $A^\\top A$ is invertible iff $A$ has full column rank.' },
    ],
  },

  mentalModel: [
    'The IMT is all-or-nothing: a matrix is either invertible in all twelve ways, or singular in all twelve ways.',
    'The cheapest test: is det ≠ 0? The most geometric: are columns independent (span all of $\\mathbb{R}^n$)?',
    'Singular matrices destroy information — they collapse a dimension, making the map irreversible.',
    'In finite dimensions, injective ↔ surjective for linear maps. Either you hit everything or you miss something.',
    'The product of invertibles is invertible. The inverse reverses the order: $(AB)^{-1} = B^{-1}A^{-1}$.',
  ],

  checkpoints: [
    { id: 'cp-la2-010-1', label: 'Read intuition — understand why all twelve conditions are equivalent geometrically', type: 'read' },
    { id: 'cp-la2-010-2', label: 'Read math — trace the proof chain connecting det, rank, and null space', type: 'read' },
    { id: 'cp-la2-010-3', label: 'Read rigor — understand why left inverse = right inverse for square matrices', type: 'read' },
    { id: 'cp-la2-010-4', label: 'Run OpenMAT cell 1 — verify all IMT conditions pass on an invertible matrix', type: 'lab' },
    { id: 'cp-la2-010-5', label: 'Run OpenMAT cell 2 — verify all IMT conditions fail simultaneously on a singular matrix', type: 'lab' },
    { id: 'cp-la2-010-6', label: 'Complete example 1: determine invertibility of the arithmetic-progression matrix using two conditions', type: 'example' },
    { id: 'cp-la2-010-7', label: 'Complete example 2: find the value of k that makes A singular', type: 'example' },
    { id: 'cp-la2-010-8', label: 'Attempt challenge 2: prove $(AB)^{-1} = B^{-1}A^{-1}$ and show why order matters', type: 'challenge' },
  ],

  assessment: {
    questions: [
      {
        id: 'la2-010-assess-1',
        type: 'choice',
        text: 'A $4 \\times 4$ matrix $A$ has $\\text{rank}(A) = 3$. According to the Invertible Matrix Theorem, which of the following MUST be true?',
        options: [
          '$\\det(A) = 3$',
          '$A$ has exactly one zero eigenvalue',
          '$A$ is not invertible and its null space has dimension 1',
          '$A^\\top$ has rank 4',
        ],
        answer: '$A$ is not invertible and its null space has dimension 1',
        hints: ['Rank-nullity: rank + nullity = $n = 4$. With rank $= 3$, nullity $= 1$. By IMT, since rank $< n$, $A$ is NOT invertible. $A^\\top$ has the same rank as $A$.'],
      },
      {
        id: 'la2-010-assess-2',
        type: 'choice',
        text: 'If $\\det(A) \\neq 0$, by the Invertible Matrix Theorem, the null space of $A$ is:',
        options: [
          'Trivial — only the zero vector $\\{\\mathbf{0}\\}$',
          'A 1D line through the origin',
          'All of $\\mathbb{R}^n$',
          'Cannot be determined from the determinant alone',
        ],
        answer: 'Trivial — only the zero vector $\\{\\mathbf{0}\\}$',
        hints: ['By IMT: $\\det(A) \\neq 0 \\Leftrightarrow A$ is invertible $\\Leftrightarrow$ null space is $\\{\\mathbf{0}\\}$ (nullity = 0). These are all equivalent conditions.'],
      },
      {
        id: 'la2-010-assess-3',
        type: 'choice',
        text: 'If the columns of $A$ are linearly dependent, by the IMT, which of the following is also true?',
        options: [
          '$\\det(A) = 0$ and $A$ is not invertible',
          '$\\det(A) \\neq 0$ still holds',
          '$A$ can still be invertible if the rows are independent',
          'The column space has dimension $n$',
        ],
        explanation: 'All IMT conditions fail simultaneously.',
        answer: '$\\det(A) = 0$ and $A$ is not invertible',
        hints: ['IMT says all conditions are equivalent. Linearly dependent columns = column space dimension $< n$ = rank $< n$ = not invertible = $\\det = 0$. One condition failing means all fail.'],
      },
      {
        id: 'la2-010-assess-4',
        type: 'choice',
        text: 'For invertible $A$, the system $A\\mathbf{x} = \\mathbf{b}$ has how many solutions for any $\\mathbf{b}$?',
        options: [
          'Exactly one — invertibility guarantees a unique solution',
          'Zero — invertible matrices are overdetermined',
          'Infinitely many — the null space contributes free parameters',
          'Depends on $\\mathbf{b}$',
        ],
        answer: 'Exactly one — invertibility guarantees a unique solution',
        hints: ['By IMT: $A$ invertible $\\Leftrightarrow$ $A\\mathbf{x} = \\mathbf{b}$ has a unique solution for every $\\mathbf{b}$. The solution is $\\mathbf{x} = A^{-1}\\mathbf{b}$.'],
      },
    ],
  },

  quiz: [
    {
      id: 'la2-010-quiz-1',
      type: 'choice',
      text: 'Which condition is NOT equivalent to "$A$ is invertible" (for an $n \\times n$ matrix $A$)?',
      options: [
        '$\\det(A) \\neq 0$',
        '$\\text{rank}(A) = n$',
        '$\\text{tr}(A) \\neq 0$',
        'RREF$(A) = I_n$',
      ],
      answer: '$\\text{tr}(A) \\neq 0$',
      hints: ['The trace (sum of diagonal entries) has nothing to do with invertibility. A diagonal matrix $\\text{diag}(0, 1, 1, 1)$ has trace $= 3 \\neq 0$ but is singular. A matrix with trace $= 0$ can be invertible.'],
      reviewSection: 'Intuition tab — The Twelve Equivalent Conditions',
    },
    {
      id: 'la2-010-quiz-2',
      type: 'choice',
      text: 'Matrix $A$ has eigenvalues $3, -1, 0, 5$. Is $A$ invertible?',
      options: [
        'Yes, because most eigenvalues are non-zero.',
        'No, because $0$ is an eigenvalue (IMT condition 12 fails).',
        'Yes, because $\\text{tr}(A) = 3 + (-1) + 0 + 5 = 7 \\neq 0$.',
        'Cannot determine from eigenvalues alone.',
      ],
      answer: 'No, because $0$ is an eigenvalue (IMT condition 12 fails).',
      hints: ['IMT condition 12: $A$ is invertible ↔ $0$ is NOT an eigenvalue. Even one zero eigenvalue makes $A$ singular: $A\\mathbf{v} = 0\\mathbf{v} = \\mathbf{0}$ for the corresponding eigenvector $\\mathbf{v} \\neq \\mathbf{0}$, so null space is non-trivial.'],
      reviewSection: 'Math tab — Eigenvalue connection',
    },
    {
      id: 'la2-010-quiz-3',
      type: 'choice',
      text: 'If $A$ is a $5 \\times 5$ matrix and $A\\mathbf{x} = \\mathbf{b}$ has a unique solution for every $\\mathbf{b} \\in \\mathbb{R}^5$, what else must be true?',
      options: [
        'Only that the system has a unique solution — no other conclusions.',
        'det$(A) \\neq 0$, rank$(A) = 5$, null space is trivial, and $A$ has no zero eigenvalue.',
        'det$(A) = 1$, and all eigenvalues are positive.',
        '$A$ must be symmetric.',
      ],
      answer: 'det$(A) \\neq 0$, rank$(A) = 5$, null space is trivial, and $A$ has no zero eigenvalue.',
      hints: ['Unique solution for every $\\mathbf{b}$ is IMT condition 10. The IMT says this is equivalent to ALL other conditions simultaneously. So det ≠ 0, rank = 5, trivial null space, no zero eigenvalue — everything follows.'],
      reviewSection: 'Intuition tab — The Twelve Equivalent Conditions',
    },
    {
      id: 'la2-010-quiz-4',
      type: 'choice',
      text: 'If $A^2 = I$ (A is its own inverse), what does the IMT say about $A$?',
      options: [
        '$A$ is singular since squaring often loses information.',
        '$A$ is invertible (in fact $A^{-1} = A$).',
        '$A$ must be the identity matrix.',
        '$A$ must be symmetric.',
      ],
      answer: '$A$ is invertible (in fact $A^{-1} = A$).',
      hints: ['$A^2 = I$ means $AA = I$. By definition, $A$ has an inverse and $A^{-1} = A$. Matrices satisfying $A^2 = I$ are called **involutions** — the reflection matrix $\\begin{bmatrix}1&0\\\\0&-1\\end{bmatrix}$ is one example.'],
      reviewSection: 'Intuition tab — definition of invertibility',
    },
    {
      id: 'la2-010-quiz-5',
      type: 'choice',
      text: 'The IMT applies only to square matrices. For an $m \\times n$ matrix $A$ with $m \\neq n$, which statement is true?',
      options: [
        'A non-square matrix can never have an inverse of any kind.',
        'A non-square matrix can have a left inverse OR a right inverse, but not both.',
        'Full column rank for a non-square $A$ means $A$ is invertible in the usual sense.',
        'The IMT applies to non-square matrices if we use the pseudoinverse instead.',
      ],
      answer: 'A non-square matrix can have a left inverse OR a right inverse, but not both.',
      hints: ['For $m > n$ (tall matrix): can have a left inverse $B$ with $BA = I_n$ (full column rank needed) but no right inverse. For $m < n$ (wide matrix): can have a right inverse $C$ with $AC = I_m$ (full row rank needed) but no left inverse. A two-sided inverse requires $m = n$.'],
      reviewSection: 'Intuition tab — IMT requires square matrices callout',
    },
    {
      id: 'la2-010-quiz-6',
      type: 'choice',
      text: 'Numerically, a matrix has $\\det(A) = 10^{-15}$ and condition number $\\kappa = 10^{14}$. What should you conclude?',
      options: [
        'The matrix is singular by the IMT — det ≈ 0.',
        'The matrix is technically invertible (det ≠ 0) but numerically near-singular — solutions to $A\\mathbf{x} = \\mathbf{b}$ will be extremely sensitive to errors in $\\mathbf{b}$.',
        'The matrix is invertible and numerically stable.',
        'The IMT does not apply because the determinant is very small.',
      ],
      answer: 'The matrix is technically invertible (det ≠ 0) but numerically near-singular — solutions to $A\\mathbf{x} = \\mathbf{b}$ will be extremely sensitive to errors in $\\mathbf{b}$.',
      hints: ['The IMT is binary and exact. Mathematically, det $= 10^{-15} \\neq 0$ means invertible. But numerically, the condition number $\\kappa = 10^{14}$ means relative error in $\\hat{\\mathbf{x}}$ can be $10^{14}$ times the relative error in $\\mathbf{b}$. The matrix is invertible in theory but unreliable in practice.'],
      reviewSection: 'Rigor tab — Near-Singular Matrices callout',
    },
    {
      id: 'la2-010-quiz-7',
      type: 'choice',
      text: '$A$ and $B$ are both $n \\times n$ invertible matrices. Which of the following is also guaranteed to be invertible?',
      options: [
        '$A + B$',
        '$A - B$',
        '$AB$',
        'None of the above are guaranteed.',
      ],
      answer: '$AB$',
      hints: ['$AB$ is invertible with $(AB)^{-1} = B^{-1}A^{-1}$ — proved in the math section. Neither $A + B$ nor $A - B$ is guaranteed invertible: $A + (-A) = 0$ (singular), and $A - A = 0$ even when $A$ is invertible.'],
      reviewSection: 'Rigor tab — Product of Invertibles theorem',
    },
    {
      id: 'la2-010-quiz-8',
      type: 'choice',
      text: 'For a $4 \\times 4$ matrix with rank $3$, what does the IMT say about the null space?',
      options: [
        'Null space is trivial (just the zero vector).',
        'Null space has dimension $1$ (rank-nullity: $4 - 3 = 1$).',
        'Null space has dimension $3$.',
        'The null space dimension cannot be determined from rank alone.',
      ],
      answer: 'Null space has dimension $1$ (rank-nullity: $4 - 3 = 1$).',
      hints: ['Rank-Nullity: rank + nullity = n. With rank = 3 and n = 4: nullity = 1. Since nullity > 0, the matrix is singular (IMT condition 7 fails). There exists a non-zero vector $\\mathbf{x}$ with $A\\mathbf{x} = \\mathbf{0}$.'],
      reviewSection: 'Math tab — Rank-Nullity Bridge theorem',
    },
    {
      id: 'la2-010-quiz-9',
      type: 'choice',
      text: 'If $AB$ is invertible (both $A$ and $B$ are $n \\times n$), what can you conclude about $A$ and $B$ individually?',
      options: [
        'Nothing — $AB$ being invertible says nothing about $A$ or $B$ alone.',
        'Both $A$ and $B$ must be invertible.',
        '$A$ must be invertible, but $B$ may not be.',
        '$B$ must be invertible, but $A$ may not be.',
      ],
      answer: 'Both $A$ and $B$ must be invertible.',
      hints: ['If $AB$ is invertible, $\\det(AB) = \\det(A)\\det(B) \\neq 0$, so $\\det(A) \\neq 0$ AND $\\det(B) \\neq 0$ — both are invertible. You cannot have $AB$ invertible if either factor is singular.'],
      reviewSection: 'Rigor tab — Product of Invertibles',
    },
    {
      id: 'la2-010-quiz-10',
      type: 'choice',
      text: 'The IMT says: for a square matrix, injective (one-to-one) implies surjective (onto), and vice versa. Why does this fail for linear maps on infinite-dimensional spaces?',
      options: [
        'Because infinite-dimensional spaces have no basis.',
        'Because rank-nullity does not hold in infinite dimensions',
        'Because determinants are not defined for infinite matrices.',
        'Because all linear maps on infinite-dimensional spaces are invertible.',
      ],
      explanation: 'A map can inject without filling the range space.',
      answer: 'Because rank-nullity does not hold in infinite dimensions',
      hints: ['The shift operator $T(x_1, x_2, x_3, \\ldots) = (0, x_1, x_2, \\ldots)$ on $\\ell^2$ is injective (no non-zero input maps to zero) but NOT surjective (nothing maps to $(1,0,0,\\ldots)$). The IMT is a finite-dimensional theorem; the rank-nullity identity rank + nullity = n has no infinite-dimensional analogue.'],
      reviewSection: 'Rigor tab — IMT for Linear Maps',
    },
  ],

  misconceptions: [
    {
      falseBelief: 'A matrix with small determinant is "almost singular" and the IMT says it is effectively non-invertible.',
      whyStudentsThinkIt: 'Students confuse the mathematical condition $\\det \\neq 0$ with numerical stability. A matrix with $\\det = 0.0001$ looks "almost zero" and students assume the IMT puts it in the singular category.',
      correctionExample: 'The matrix $0.001 I_{1000}$ has $\\det = (0.001)^{1000} \\approx 10^{-3000}$ — astronomically small — but it is perfectly invertible: $(0.001 I)^{-1} = 1000 I$. The IMT says $\\det \\neq 0$ ↔ invertible, period. Scale has nothing to do with it.',
      contrastCase: 'The condition number $\\kappa = \\|A\\|\\|A^{-1}\\|$ is the correct measure of near-singularity for numerical work. A matrix can have $\\kappa = 10^{14}$ (dangerously ill-conditioned) while being perfectly invertible per the IMT.',
    },
    {
      falseBelief: 'If $A^2 = 0$ (nilpotent) then all eigenvalues are zero, so $A$ must be the zero matrix.',
      whyStudentsThinkIt: 'Students know the eigenvalues of $A^2$ are squares of eigenvalues of $A$. If all eigenvalues of $A^2$ are zero, all eigenvalues of $A$ must be zero. They then incorrectly conclude a matrix with all-zero eigenvalues must itself be zero.',
      correctionExample: 'The matrix $N = \\begin{bmatrix}0&1\\\\0&0\\end{bmatrix}$ satisfies $N^2 = \\begin{bmatrix}0&0\\\\0&0\\end{bmatrix}$ and has eigenvalues $0, 0$, yet $N \\neq 0$. Eigenvalues tell you determinant and trace, not the full structure of the matrix.',
      contrastCase: 'By the IMT: $N$ has a zero eigenvalue → $N$ is singular. This is correct. But singular ≠ zero. There are many singular matrices; the zero matrix is just one of them.',
    },
  ],

  transferPrompts: [
    {
      situation: 'A structural engineer models a truss with $n$ joints as a system $K\\mathbf{u} = \\mathbf{f}$, where $K$ is the stiffness matrix, $\\mathbf{u}$ is the displacement vector, and $\\mathbf{f}$ is the load vector. Before solving, you need to check whether the structure is properly constrained (not free to move as a rigid body).',
      competingTechniques: 'Compute $\\det(K)$ (expensive for large $n$), compute rank via RREF (moderate cost), check for zero eigenvalues (most expensive), use physical analysis to count degrees of freedom.',
      whyThisTechniqueWins: 'The IMT says all methods are equivalent. In practice, check rank via sparse factorization — it is the cheapest for large stiffness matrices. If $K$ is singular, the structure has a rigid-body mode (it can move without deforming), and boundary conditions are missing. The IMT tells you that fixing any one of the equivalent conditions (e.g., adding a support to remove the zero eigenvalue) automatically fixes all of them.',
    },
    {
      situation: 'In a Markov chain model of page-rank, the transition matrix $P$ (rows sum to 1) is used to solve for the steady-state distribution $\\boldsymbol{\\pi}^\\top P = \\boldsymbol{\\pi}^\\top$. This is equivalent to $(P - I)^\\top\\boldsymbol{\\pi} = \\mathbf{0}$.',
      competingTechniques: 'Directly compute eigenvalues of $P$ looking for eigenvalue 1 (Perron-Frobenius), apply IMT to $P - I$ to check singularity, use power iteration.',
      whyThisTechniqueWins: 'The steady-state exists iff $1$ is an eigenvalue of $P$ ↔ $P - I$ is singular ↔ $\\det(P - I) = 0$ ↔ the null space of $(P - I)^\\top$ is nontrivial. This is the IMT applied to $P - I$: every equivalent condition tells you the same thing. Power iteration exploits the eigenvalue structure to converge to $\\boldsymbol{\\pi}$ without needing to invert anything.',
    },
  ],

  debugging: [
    {
      commonError: 'Concluding that if $A\\mathbf{x} = \\mathbf{b}$ has a solution for ONE specific $\\mathbf{b}$, then $A$ is invertible.',
      symptom: 'A student solves $A\\mathbf{x} = \\mathbf{b}$ for a particular $\\mathbf{b}$ (which happens to be in the column space), finds a solution, and incorrectly concludes $A$ must be invertible. Later, they try a different $\\mathbf{b}$ and find no solution.',
      whyItHappened: 'IMT condition 10 says: "$A\\mathbf{x} = \\mathbf{b}$ has a unique solution for EVERY $\\mathbf{b}$." The word "every" is crucial. A singular matrix can still have solutions for $\\mathbf{b}$ values that happen to lie in the column space — it just cannot solve for all $\\mathbf{b}$.',
      repairStrategy: 'Test with a $\\mathbf{b}$ outside the column space — if no solution exists, $A$ is singular. Better yet, check a cheaper condition: compute $\\det(A)$ or row-reduce $A$ to check if RREF $= I$.',
    },
    {
      commonError: 'Applying the IMT to a non-square matrix — e.g., checking if a $3 \\times 4$ matrix is "invertible" because its columns are independent.',
      symptom: 'A student finds that a $3 \\times 4$ matrix has rank 3 (full row rank) and concludes "it is invertible with $(A^\\top A)^{-1}A^\\top$ as its inverse." This confuses the pseudoinverse with a two-sided inverse.',
      whyItHappened: 'The IMT requires $A$ to be $n \\times n$. For a $3 \\times 4$ matrix, rank $= 3$ means full row rank — it has a right inverse ($A$ can achieve any output) but NOT a left inverse ($A$ loses information since there are 4 inputs for 3 outputs).',
      repairStrategy: 'Check the dimensions first. A two-sided inverse $A^{-1}$ with $AA^{-1} = A^{-1}A = I$ requires $A$ to be square. For non-square matrices, use the pseudoinverse $A^+ = (A^\\top A)^{-1}A^\\top$ (left inverse, for full column rank) or $A^+ = A^\\top(AA^\\top)^{-1}$ (right inverse, for full row rank) — but be explicit that these are one-sided.',
    },
  ],

  mastery: {
    targetLevel: 2,
    solveIndependently: 'Given an $n \\times n$ matrix, choose the most efficient IMT condition to check, determine whether it is invertible, and use the IMT to immediately state all other equivalent conditions that follow.',
    explainVerbally: 'Explain why the twelve IMT conditions are all equivalent — what geometric property of a linear map makes them all describe the same phenomenon (bijectivity).',
    detectIncorrectApplication: 'Spot when someone applies the IMT to a non-square matrix, or concludes invertibility from a solution to $A\\mathbf{x} = \\mathbf{b}$ for a single specific $\\mathbf{b}$, or confuses small determinant with singularity.',
    transferToUnfamiliar: 'Use the IMT to analyze a new matrix (e.g., the stiffness matrix of a physical system or a Jacobian in optimization) by identifying one checkable condition and inferring all twelve.',
  },
};
