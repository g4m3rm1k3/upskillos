import rowPictureUrl from '../diagrams/la-row-picture-three-cases.svg?url'
import columnPictureUrl from '../diagrams/la-column-picture.svg?url'

export default {
  // ── Identity ───────────────────────────────────────────────────
  id: 'la1-004',
  slug: 'systems-of-linear-equations',
  chapter: 'la1',
  order: 4,
  title: 'Systems of Linear Equations',
  subtitle: 'The central question of linear algebra: given a target, can we reach it — and if so, how?',
  tags: ['systems', 'gaussian elimination', 'row reduction', 'augmented matrix', 'RREF', 'linear equations', 'Ax=b'],
  aliases: 'simultaneous equations row echelon reduced row echelon form back substitution pivot free variable consistent inconsistent',

  timeToComplete: 30,
  coreConcept: 'A system Ax=b has exactly one solution, no solution, or infinitely many solutions. Gaussian elimination reveals which case via row operations on the augmented matrix.',
  prerequisites: ['la1-002'],
  nextLesson: 'la1-005',

  // ── Hook ──────────────────────────────────────────────────────
  hook: {
    question: "You mix two chemical solutions to hit an exact target concentration. You have two unknowns, two constraints — how do you find the answer systematically, every time, without guessing?",
    realWorldContext: "Every time a computer solves a circuit (Kirchhoff's laws), balances a budget, or fits a curve to data, it is solving a system of linear equations. GPS works by solving a 4-equation system to find your position. Machine learning models update millions of parameters by solving enormous systems at every training step. This is not a niche skill — it is the engine that runs modern computing.",
    previewVisualizationId: 'GaussianEliminationStepper',
  },

  // ── Intuition ──────────────────────────────────────────────────
  intuition: {
    blocks: [
      { type: 'prose', paragraphs: [
      'Start with a concrete example: $2x + y = 5$ and $x - y = 1$. Check that $(x, y) = (2, 1)$ works: $4 + 1 = 5$ \u2713 and $2 - 1 = 1$ \u2713. But how do we find $(2, 1)$ without guessing, and what do we do with 10 equations in 10 unknowns? The answer is Gaussian elimination \u2014 a systematic algorithm that applies three simple operations to transform any system into a form you can read off directly.',
      'Let\'s start with two unknowns. Suppose you want to find numbers $x$ and $y$ that satisfy both of these at once: $2x + y = 5$ and $x - y = 1$. Geometrically, each equation is a LINE in the $xy$-plane. The solution is the point where those lines cross.',
      '**The Row Picture.** Each equation draws a line (in 2D) or a plane (in 3D). You are looking for the intersection point. If the lines cross, there is exactly one solution. If the lines are parallel, there is no solution — the system is inconsistent. If the lines are identical, every point on the line works — infinitely many solutions.',
      ] },
      { type: 'image', src: rowPictureUrl,
        alt: 'Three panels: lines crossing at one point labeled one unique solution, two parallel lines never meeting labeled no solution, and two identical overlapping lines labeled infinitely many solutions',
        caption: 'Every linear system, viewed by rows, is just lines or planes — and there are only ever three possible outcomes.' },
      { type: 'prose', paragraphs: [
      '**Predict before reading on:** Take the system $x + 2y = 4$ and $2x + 4y = 8$. Notice that equation 2 = $2\\times$ equation 1. Without any computation, predict: how many solutions does this system have? Hold your answer until Example 3.',
      '**The Column Picture.** Rewrite the same system as a single vector equation: $x \\begin{bmatrix}2\\\\1\\end{bmatrix} + y \\begin{bmatrix}1\\\\-1\\end{bmatrix} = \\begin{bmatrix}5\\\\1\\end{bmatrix}$. Now you are asking: what scalar combination of the two column vectors reaches the target vector $[5, 1]$? This is a span question — and you already know exactly what that means.',
      ] },
      { type: 'image', src: columnPictureUrl,
        alt: 'Column vector a1 scaled by x and column vector a2 scaled by y placed tip-to-tail, summing to the target vector b, illustrating that solving Ax=b asks what combination of the columns reaches b',
        caption: "The same system, viewed by columns: solving Ax=b is asking which combination of A's columns reaches b." },
      { type: 'prose', paragraphs: [
      'These two pictures (row and column) are the same system viewed from different angles. Learning to flip between them is one of the most powerful habits in linear algebra.',
      '**Gaussian Elimination: the algorithm.** The key insight is that you can do three things to a system of equations without changing the solution: (1) swap two equations, (2) multiply an equation by a non-zero number, (3) add a multiple of one equation to another. These are the three elementary row operations. Gaussian elimination uses them systematically to create zeros below each leading entry, turning the system into a staircase shape — called row echelon form — where back-substitution becomes trivial.',
      ] },
      { type: 'viz', id: 'GaussianEliminationStepper',
        title: 'Gaussian Elimination Step by Step',
        mathBridge: 'Step through Gaussian elimination on a live system. Each step applies one row operation and shows how the augmented matrix changes. Observe how a contradiction row $[0\\ 0\\ |\\ c]$ signals inconsistency, while a zero row $[0\\ 0\\ |\\ 0]$ signals a free variable.',
        caption: 'Watch the staircase form emerge one row operation at a time.' },
      { type: 'prose', paragraphs: [
      '**Where this is heading:** Once you master systems, the natural next move is to ask: can we represent this whole process as a single object that encodes the system AND the transformation we are performing? Yes — that object is a matrix. Phase 2 begins exactly there.',
      ] },
      { type: 'viz', id: 'LALinearSystemsModule',
        title: 'Linear Systems — Concept to CNC',
        mathBridge: 'A five-tab module: Concept reviews the three outcomes and EROs; Canonical walks through a full 3×3 solve step by step; Real World shows how CNC firmware solves a sensor system every millisecond; Interactive lets you perform swap/scale/replace on any system and auto-RREF it; Practice gives five applied problems to work by hand.',
        caption: 'From row operations to real machine positioning — one unified module.' },
    ],
    callouts: [
      {
        type: 'sequencing',
        title: 'Lesson 4 of 6 — Vectors & Spaces',
        body: '**Previous:** Dot and Cross Products — angles and projections between vectors.\n**This lesson:** Systems of Linear Equations — Gaussian elimination, pivot variables, solution structure.\n**Next:** Lines and Planes — the geometric picture behind every linear constraint.',
      },
      {
        type: 'insight',
        title: 'The Row Picture vs. The Column Picture',
        body: 'Row picture: each equation is a line or plane. Solution = intersection.\n\nColumn picture: can a linear combination of the column vectors reach $\\mathbf{b}$?\n\nSame system. Two completely different — and equally valid — ways to see it.',
      },
      {
        type: 'definition',
        title: 'Three Elementary Row Operations',
        body: '1. Swap two rows: $R_i \\leftrightarrow R_j$\n2. Scale a row: $R_i \\to c \\cdot R_i \\quad (c \\neq 0)$\n3. Row replacement: $R_i \\to R_i + c \\cdot R_j$\n\nNone of these change the solution set.',
      },
      {
        type: 'procedure',
        title: 'Procedure: Gaussian Elimination (Row Reduction)',
        body: 'Step 1. Write the augmented matrix $[A \\mid \\mathbf{b}]$.\nStep 2. Find the leftmost non-zero column \u2014 the pivot column.\nStep 3. Swap rows if needed to place a non-zero entry in the pivot position.\nStep 4. Scale the pivot row so the pivot entry = 1.\nStep 5. Add multiples of the pivot row to ALL other rows to create zeros in the pivot column.\nStep 6. Repeat from step 2 on the submatrix below and to the right.\nStep 7. Read off: pivot variables determined directly; assign parameter $t$ to each free variable.',
      },
      {
        type: 'warning',
        title: 'Common Mistake: Multiplying a Row by Zero',
        body: `The three valid row operations all require **nonzero** scalars. Multiplying a row by zero is **not** a legal row operation — it destroys information and changes the solution set.\n\n**Wrong:** $R_2 \\to 0 \\cdot R_2$ (turns an equation into $0 = 0$, loses a constraint)\n\n**Correct:** $R_2 \\to \\frac{1}{3} R_2$ scales the row but keeps all information.\n\nThe rule: the scalar $c$ in operations 2 and 3 must satisfy $c \\neq 0$.`,
      },
      {
        type: 'insight',
        title: 'When to Use This',
        body: `Use Gaussian elimination (row reduction) whenever you need to:\n\n- **Find the exact solution** of a system of equations — always the right tool\n- **Test consistency** before attempting a solution — check if a contradiction row appears\n- **Count free variables** — each non-pivot column gives one degree of freedom\n- **Find the null space** or column space of a matrix (covered in Chapter 2)\n\nFor 2×2 systems, substitution is faster. For 3×3 and up, row reduction is the only reliable method. In code, use \`np.linalg.solve\` for unique solutions and \`np.linalg.lstsq\` for overdetermined systems.`,
      },
      {
        type: 'warning',
        title: 'Three Possible Outcomes — No In-Between',
        body: 'A system of linear equations always has exactly:\n• **One solution** (lines/planes intersect at a single point)\n• **No solution** (lines/planes are parallel — inconsistent)\n• **Infinitely many solutions** (lines/planes overlap — free variables exist)\n\nThere is no such thing as "exactly two solutions" in a linear system.',
      },
    ],
  },

  // ── Math ───────────────────────────────────────────────────────
  math: {
    prose: [
      'A system of $m$ linear equations in $n$ unknowns can always be written in matrix form as $A\\mathbf{x} = \\mathbf{b}$, where $A$ is an $m \\times n$ matrix of coefficients, $\\mathbf{x}$ is the unknown column vector, and $\\mathbf{b}$ is the target column vector.',
      'To apply Gaussian elimination, we form the **augmented matrix** $[A \\mid \\mathbf{b}]$ by appending $\\mathbf{b}$ as an extra column. We then apply row operations to put the left side in row echelon form (REF): each leading entry (called a **pivot**) must be strictly to the right of the pivot in the row above.',
      'For a unique solution, we can go further to **Reduced Row Echelon Form (RREF)**: each pivot is 1, and every other entry in the pivot\'s column is 0. Reading off the solution from RREF requires no back-substitution — it is immediate.',
      'If a row of the form $[0\\ 0\\ \\cdots\\ 0\\ |\\ c]$ (with $c \\neq 0$) appears, the system is **inconsistent** — no solution exists. If a column has no pivot, its corresponding variable is a **free variable** — it can take any value, giving infinitely many solutions.',
      '**The connection to rank:** The number of pivot columns is the rank of $A$, written $\\text{rank}(A)$. The number of free variables is $n - \\text{rank}(A)$. This is the rank-nullity theorem in disguise, which you will formally meet in Lesson LA2-004.',
    ],
    callouts: [
      {
        type: 'definition',
        title: 'Augmented Matrix',
        body: '\\text{System: } \\begin{cases} 2x + y = 5 \\\\ x - y = 1 \\end{cases} \\quad \\longrightarrow \\quad \\left[\\begin{array}{cc|c} 2 & 1 & 5 \\\\ 1 & -1 & 1 \\end{array}\\right]',
      },
      {
        type: 'definition',
        title: 'Row Echelon Form (REF)',
        body: 'Each pivot is strictly right of the pivot above it. All entries below each pivot are zero.\n\n$\\begin{bmatrix} \\blacksquare & * & * \\\\ 0 & \\blacksquare & * \\\\ 0 & 0 & \\blacksquare \\end{bmatrix}$\n\nA staircase of leading entries descending left-to-right.',
      },
      {
        type: 'theorem',
        title: 'Consistency Condition',
        body: 'The system $A\\mathbf{x} = \\mathbf{b}$ is consistent (has at least one solution) if and only if $\\mathbf{b}$ is in the column space of $A$ — i.e., $\\text{rank}([A \\mid \\mathbf{b}]) = \\text{rank}(A)$.',
      },
      {
        type: 'insight',
        title: 'Free Variables = Dimension of the Solution Space',
        body: 'If a system has $k$ free variables, the solution set is a $k$-dimensional flat (a line for $k=1$, a plane for $k=2$, etc.). Each free variable is a direction you can move while staying on the solution set.',
      },
    ],
    visualizations: [
      {
        id: 'OpenMatNotebook',
        title: 'Systems of Equations in OpenMAT / MATLAB',
        mathBridge: 'MATLAB has two main tools for linear systems. The backslash operator A\\b solves Ax=b numerically — it is the fastest, most stable option for unique solutions. rref([A b]) performs the full Gauss-Jordan elimination symbolically and shows you the augmented matrix in RREF — better for understanding the structure (pivots, free variables, inconsistency). Learn both: use \\ in practice, use rref to see what is actually happening.',
        caption: 'The backslash operator is MATLAB\'s most important single character for linear algebra.',
        initialProps: {
          initialCells: [
            {
              id: 1,
              cellTitle: 'The backslash operator A\\b — MATLAB\'s workhorse',
              prose: [
                '`A \\ b` (the backslash operator) solves $A\\mathbf{x} = \\mathbf{b}$ for $\\mathbf{x}$. MATLAB internally uses LU factorization — it decomposes $A = LU$ where $L$ is lower-triangular and $U$ is upper-triangular, then solves $L\\mathbf{y} = \\mathbf{b}$ and $U\\mathbf{x} = \\mathbf{y}$ by back-substitution. This is the same algorithm as row reduction, but optimized for numerical stability.',
                'The line `inv(A) * b` produces the same numerical answer as `A \\ b`, but it is considered bad practice: computing the full inverse requires $O(n^3)$ additional work just to produce a matrix you immediately multiply by $\\mathbf{b}$. The backslash avoids that wasted work and also handles nearly-singular matrices more stably.',
                'The verification `A * x` should print `[8; 9]` exactly — or within floating-point tolerance. If it does, $A\\mathbf{x} = \\mathbf{b}$ is confirmed.',
              ],
              code: `% System: 2x + y = 8,  x + 3y = 9
A = [2 1; 1 3];
b = [8; 9];

% Solve with backslash — the standard MATLAB approach
x = A \\ b;
fprintf('Solution: x = %.4f,  y = %.4f\\n', x(1), x(2))

% Verify: A*x should equal b
check = A * x;
fprintf('Verify A*x = [%.2f; %.2f]  (should equal b = [8; 9])\\n', check(1), check(2))

% Avoid inv(A)*b — same answer, less stable
x2 = inv(A) * b;
fprintf('inv(A)*b = %.4f, %.4f  (same answer -- avoid inv, use backslash)\\n', x2(1), x2(2))`,
            },
            {
              id: 2,
              cellTitle: 'rref() — seeing Gauss-Jordan elimination',
              prose: [
                '`rref([A b])` applies the complete Gauss-Jordan elimination algorithm to the augmented matrix $[A \\mid \\mathbf{b}]$ and returns the RREF. Each column of the result is either a **pivot column** (has a leading 1 with all other entries zero) or a **free column** (no leading 1). The last column of the augmented matrix tells you the right-hand side values after elimination.',
                'For the **no-solution case** (`b2 = [3; 7]`): row 2 becomes `[0 0 | 1]`, which reads $0x + 0y = 1$, i.e., $0 = 1$ — a contradiction. A leading 1 appearing in the last column (the augmented part) is the definitive signature of inconsistency.',
                'For the **infinite-solutions case** (`b3 = [3; 6]`): row 2 becomes `[0 0 | 0]`, which reads $0 = 0$ — a true but empty statement. This row gives no constraint, so the system has fewer constraints than unknowns: one free variable, infinitely many solutions.',
              ],
              code: `% Unique solution: full rank
A1 = [2 1; 1 3];  b1 = [8; 9];
disp('=== Unique solution — RREF ===')
disp(rref([A1 b1]))
% Row 1: [1 0 | x_val],  Row 2: [0 1 | y_val]

% Inconsistent: row [0 0 | c≠0] appears
A2 = [1 2; 2 4];  b2 = [3; 7];
disp('=== No solution — RREF ===')
disp(rref([A2 b2]))
% Second row: [0 0 | 1] -> 0 = 1 -> contradiction

% Infinite solutions: row [0 0 | 0] appears, free variable
b3 = [3; 6];
disp('=== Infinite solutions — RREF ===')
disp(rref([A2 b3]))
% Second row: [0 0 | 0] -> one equation was redundant`,
            },
            {
              id: 3,
              cellTitle: 'rank() and the three-case detector',
              prose: [
                '`rank(A)` counts the number of pivot rows in $A$ — the number of independent constraints. Comparing it against `rank([A b])` (the augmented matrix) and against `n` (the number of unknowns) classifies the system completely.',
                'The three-way decision: `rank([A b]) > rank(A)` means $\\mathbf{b}$ adds a new independent row that the coefficient columns cannot satisfy — contradiction, no solution. `rank(A) == n` means every unknown has its own pivot — unique solution. `rank(A) < n` with `rank([A b]) == rank(A)` means some columns have no pivot — free variables, infinitely many solutions.',
                'The code uses `n = size(A, 2)` to get the column count (number of unknowns), since the number of unknowns determines how many pivots are needed for a unique solution. This check is universal: it works for any $m \\times n$ system, not just square ones.',
              ],
              code: `A_unique = [1 2; 3 1];
b_unique = [5; 7];
n = size(A_unique, 2);  % number of unknowns

r_A = rank(A_unique);
r_Ab = rank([A_unique b_unique]);
fprintf('rank(A) = %d,  rank([A|b]) = %d,  n = %d\\n', r_A, r_Ab, n)

if r_Ab > r_A
    disp('NO SOLUTION -- inconsistent')
elseif r_A == n
    disp('UNIQUE SOLUTION')
    x = A_unique \\ b_unique;
    fprintf('x = [%.4f; %.4f]\\n', x(1), x(2))
else
    disp('INFINITELY MANY SOLUTIONS')
    fprintf('Number of free variables: %d\\n', n - r_A)
end`,
            },
            {
              id: 4,
              cellTitle: 'Application: Kirchhoff\'s circuit equations',
              prose: [
                'Each circuit equation becomes one row of the system $A\\mathbf{I} = \\mathbf{b}$, where $\\mathbf{I} = [I_1, I_2, I_3]^\\top$ is the unknown current vector. KCL (node equation) gives $I_1 - I_2 - I_3 = 0$: the current entering equals the sum of currents leaving. KVL (loop equations) give $R \\cdot I = V$ for each loop, where the sign of each term depends on whether the current flows with or against the loop direction.',
                '`A \\ b` solves the system in one step. The `fprintf` lines convert the solution to readable output with physical units. `A * I` at the end confirms the full solution satisfies every row of the system simultaneously.',
                'The two verification prints at the bottom test KCL ($I_1 - I_2 - I_3 = 0$) and KVL ($10I_1 + 5I_2 = 12$) directly, showing that the mathematical solution corresponds to the physical laws it encodes.',
              ],
              code: `% Three-branch circuit: solve for currents I1, I2, I3 (in amps)
% Equations from KCL and KVL:
%   Node 1 (KCL):      I1 - I2 - I3 = 0
%   Loop 1 (KVL):   10*I1 + 5*I2    = 12   (12V source)
%   Loop 2 (KVL):      5*I2 - 8*I3  = 0
A = [1   -1  -1;
     10   5   0;
      0   5  -8];
b = [0; 12; 0];

I = A \\ b;
fprintf('I1 = %.4f A\\n', I(1));
fprintf('I2 = %.4f A\\n', I(2));
fprintf('I3 = %.4f A\\n', I(3));

% Verify KCL: I1 = I2 + I3
fprintf('\\nKCL check: I1 - I2 - I3 = %.6f (should be 0)\\n', I(1)-I(2)-I(3));

% Verify KVL loop 1: 10*I1 + 5*I2 = 12
fprintf('KVL check: 10*I1 + 5*I2 = %.4f (should be 12)\\n', 10*I(1)+5*I(2));

disp('Full verification A*I:')
disp(A * I)`,
            },
          ],
        },
      },
      {
        id: 'PythonNotebook',
        title: 'Code: Solving Linear Systems',
        mathBridge: 'np.linalg.solve(A, b) computes A⁻¹b efficiently via LU factorization. np.linalg.matrix_rank() counts pivots. Always verify with np.allclose(A @ x, b).',
        caption: 'Solve systems of equations in one line — and visualize the geometry of the solution.',
        initialProps: {
          initialCells: [
            {
              id: 1,
              cellTitle: 'Solve Ax = b — unique solution',
              prose: [
                '`np.linalg.solve(A, b)` solves the system $A\\mathbf{x} = \\mathbf{b}$ via LU factorization internally. It decomposes $A = PLU$ (with a permutation matrix $P$ for numerical stability), then forward-solves $L\\mathbf{y} = P\\mathbf{b}$ and back-solves $U\\mathbf{x} = \\mathbf{y}$. The result `x` is a NumPy array where `x[0]` is the first unknown and `x[1]` is the second.',
                '`A @ x` computes the matrix-vector product to verify: if the solution is correct, `A @ x` equals `b` (or matches within floating-point tolerance). This is the standard verification step — never skip it in applied work.',
                'The plot converts each equation into a line (`y_line1 = 8 - 2*t` rearranges $2x + y = 8$ to $y = 8 - 2x$) and plots both. The green dot at the intersection visually confirms the numerical solution is exactly where the two lines cross.',
              ],
              code: `import numpy as np
import matplotlib.pyplot as plt

# System: 2x + y = 8,  x + 3y = 9
A = np.array([[2.0, 1.0],
              [1.0, 3.0]])
b = np.array([8.0, 9.0])

x = np.linalg.solve(A, b)
print(f"Solution: x = {x[0]:.4f},  y = {x[1]:.4f}")
print(f"Verify A @ x = {A @ x}  (should equal b = {b})")

# Visualize: each equation is a line; solution is their intersection
t = np.linspace(-1, 6, 200)
y_line1 = 8 - 2*t          # 2x + y = 8 -> y = 8 - 2x
y_line2 = (9 - t) / 3      # x + 3y = 9 -> y = (9-x)/3

fig, ax = plt.subplots(figsize=(6, 5))
ax.set_title("System Ax=b: Each Equation is a Line", fontsize=13)
ax.plot(t, y_line1, color='steelblue', lw=2, label='2x + y = 8')
ax.plot(t, y_line2, color='darkorange', lw=2, label='x + 3y = 9')
ax.scatter([x[0]], [x[1]], color='green', s=100, zorder=5, label=f'Solution ({x[0]:.2f}, {x[1]:.2f})')
ax.axhline(0, color='k', lw=0.5); ax.axvline(0, color='k', lw=0.5)
ax.set_xlim(-1, 6); ax.set_ylim(-1, 6)
ax.grid(True, alpha=0.3)
ax.legend(fontsize=10)
plt.tight_layout()
plt.show()`,
            },
            {
              id: 2,
              cellTitle: 'Visualize the intersection of two lines',
              prose: [
                'Rearranging each equation to $y = f(x)$ form lets you plot them as functions. $2x + y = 8$ becomes $y = 8 - 2x$ (slope $-2$, intercept $8$); $x + 3y = 9$ becomes $y = (9-x)/3$ (slope $-1/3$, intercept $3$). These two lines have different slopes, so they must cross at exactly one point.',
                '`np.linalg.solve(A, b)` still finds the solution, and the scatter dot at `(x[0], x[1])` marks the intersection. If you change the coefficient matrix so the two lines become parallel (same slope), `solve` would raise a `LinAlgError` — use that as a signal to check the rank.',
                'The geometric picture confirms the algebra: $n$ equations in $n$ unknowns define $n$ hyperplanes (lines in 2D, planes in 3D). A unique solution is a single intersection point. Parallel lines (inconsistent) never meet. Coincident lines (infinite solutions) overlap entirely. The rank of $A$ counts how many of those hyperplanes are truly independent — i.e., how much independent information you actually have.',
              ],
              code: `import numpy as np
import matplotlib.pyplot as plt

A = np.array([[2.0, 1.0], [1.0, 3.0]])
b = np.array([8.0, 9.0])
x = np.linalg.solve(A, b)

t = np.linspace(-0.5, 5.5, 300)
y1 = 8 - 2*t          # 2x + y = 8
y2 = (9 - t) / 3      # x + 3y = 9

fig, ax = plt.subplots(figsize=(6, 5))
ax.set_title("Intersection of Two Lines", fontsize=13)
ax.plot(t, y1, color='steelblue',  lw=2.5, label='2x + y = 8')
ax.plot(t, y2, color='darkorange', lw=2.5, label='x + 3y = 9')
ax.scatter([x[0]], [x[1]], color='green', s=120, zorder=5,
           label=f'Solution ({x[0]:.1f}, {x[1]:.1f})')
ax.axhline(0, color='k', lw=0.5); ax.axvline(0, color='k', lw=0.5)
ax.set_xlim(-0.5, 5.5); ax.set_ylim(-0.5, 5.5)
ax.grid(True, alpha=0.3); ax.legend(fontsize=10)
plt.tight_layout()
plt.show()`,
            },
            {
              id: 3,
              cellTitle: 'No solution vs. infinitely many',
              prose: [
                '`np.linalg.matrix_rank(M)` counts the number of linearly independent rows (equivalently, columns) in $M$ by performing a rank-revealing decomposition internally. Comparing the rank of $A$ to the rank of the augmented matrix $[A \\mid \\mathbf{b}]$ and to $n$ (the number of unknowns) determines which of the three cases applies.',
                'For the **inconsistent case** (`b1 = [3, 7]`): `rank(A1) = 1` but `rank([A1|b1]) = 2`. The augmented matrix has more independent rows than $A$ alone — meaning $\\mathbf{b}$ is NOT in the column space of $A$. The system asks for something $A$ cannot produce.',
                'For the **infinite-solutions case** (`b2 = [3, 6]`): both ranks equal 1, but `rank(A) = 1 < n = 2`. There is one independent constraint on two unknowns — one degree of freedom remains, giving infinitely many solutions parameterized by a free variable.',
              ],
              code: `import numpy as np
import matplotlib.pyplot as plt

# Inconsistent: parallel lines (no solution)
A1 = np.array([[1.0, 2.0], [2.0, 4.0]])   # row 2 = 2 x row 1
b1 = np.array([3.0, 7.0])                  # but 7 != 2*3

# Infinitely many: same line
b2 = np.array([3.0, 6.0])                  # 6 = 2*3 -> consistent

print("=== Inconsistent system ===")
print(f"rank(A1) = {np.linalg.matrix_rank(A1)}")
Ab1 = np.column_stack([A1, b1])
print(f"rank([A1|b1]) = {np.linalg.matrix_rank(Ab1)}")
print("rank increased -> NO solution")
print()
print("=== Infinitely many ===")
Ab2 = np.column_stack([A1, b2])
print(f"rank([A1|b2]) = {np.linalg.matrix_rank(Ab2)}")
print("rank unchanged, but rank < n -> INFINITE solutions")

t = np.linspace(-2, 5, 200)
y1_inc = (3 - t) / 2
y2_inc = (7 - 2*t) / 4
y1_inf = (3 - t) / 2

fig, axes = plt.subplots(1, 2, figsize=(10, 4))

ax = axes[0]
ax.set_title("Inconsistent: Parallel Lines (No Solution)", fontsize=11)
ax.plot(t, y1_inc, color='steelblue', lw=2, label='x + 2y = 3')
ax.plot(t, y2_inc, color='darkorange', lw=2, linestyle='--', label='2x + 4y = 7 (parallel)')
ax.set_xlim(-1, 4); ax.set_ylim(-1, 3)
ax.axhline(0, color='k', lw=0.5); ax.axvline(0, color='k', lw=0.5)
ax.grid(True, alpha=0.3); ax.legend(fontsize=9)

ax2 = axes[1]
ax2.set_title("Infinite Solutions: Same Line (Overlap)", fontsize=11)
ax2.plot(t, y1_inf, color='steelblue', lw=3, label='x + 2y = 3')
ax2.plot(t + 0.05, y1_inf, color='darkorange', lw=1.5, linestyle='--', label='2x + 4y = 6 (same line)')
ax2.text(1, 0.8, 'Infinite points lie on both', fontsize=9, color='green',
         ha='center', bbox=dict(boxstyle='round', facecolor='lightyellow'))
ax2.set_xlim(-1, 4); ax2.set_ylim(-1, 3)
ax2.axhline(0, color='k', lw=0.5); ax2.axvline(0, color='k', lw=0.5)
ax2.grid(True, alpha=0.3); ax2.legend(fontsize=9)

plt.tight_layout()
plt.show()`,
            },
            {
              id: 4,
              cellTitle: 'Application: Kirchhoff circuit — solving for branch currents',
              prose: [
                '`A = np.array(...)` encodes Kirchhoff\'s Voltage Law and Current Law as a linear system. Each row is one equation: the top row says "sum of voltage drops around loop 1 equals the source voltage," which becomes $5I_1 - 2I_2 = 10$ after applying Ohm\'s Law ($V = IR$) to each resistor. The matrix entry $-2$ in the first row captures the shared resistor between loops.',
                '`np.linalg.solve(A, b)` finds the branch currents in one call. The result is exact (within floating-point precision) because the system is square and non-singular — Kirchhoff\'s laws always yield a well-determined system when the circuit topology is valid. `A @ x` recovering `b` exactly confirms no arithmetic error.',
                'Reading off `I1, I2 = x[0], x[1]` and computing `P = I1**2 * R1 + I2**2 * R2` gives the power dissipated in each resistor via $P = I^2 R$. This is the payoff of solving the linear system: every circuit quantity — voltage, current, power — follows by substitution from the solution vector $\\mathbf{x}$.',
              ],
              code: `import numpy as np

# Two-loop circuit: R1=3Ω shared, R2=2Ω in loop1, R3=4Ω in loop2
# Loop 1: (R2 + R1)*I1 - R1*I2 = V1   ->  5*I1 - 3*I2 = 10
# Loop 2: -R1*I1 + (R3 + R1)*I2 = V2  -> -3*I1 + 7*I2 = 5
A = np.array([[ 5.0, -3.0],
              [-3.0,  7.0]])
b = np.array([10.0, 5.0])

x = np.linalg.solve(A, b)
I1, I2 = x[0], x[1]

print(f"Branch currents:  I1 = {I1:.4f} A,  I2 = {I2:.4f} A")
print(f"Verify A @ x = {A @ x}  (should equal b = {b})")
print(f"Power in R2 (2Ω): P = I1^2 * 2 = {I1**2 * 2:.4f} W")
print(f"Power in R3 (4Ω): P = I2^2 * 4 = {I2**2 * 4:.4f} W")
`,
            },
            {
              id: 'c1',
              challengeType: 'write',
              challengeNumber: 1,
              challengeTitle: 'Solve a 3×3 system',
              difficulty: 'medium',
              prompt: 'Solve the 3×3 system: x + 2y + z = 9,  2x - y + z = 3,  x + y - z = 1. Use np.linalg.solve(). Then verify with np.allclose(A @ x, b) and print each unknown.',
              code: `import numpy as np

A = np.array([[1.0,  2.0,  1.0],
              [2.0, -1.0,  1.0],
              [1.0,  1.0, -1.0]])
b = np.array([9.0, 3.0, 1.0])

# Solve and verify
`,
              hint: 'x = np.linalg.solve(A, b). Print x[0], x[1], x[2] for the three unknowns. Verify: np.allclose(A @ x, b) should be True.',
            },
          ]
        }
      },
    ],
  },

  // ── Rigor ──────────────────────────────────────────────────────
  rigor: {
    prose: [
      'Every elementary row operation is invertible, which means it does not change the solution set. More precisely, row operations produce **row equivalent** matrices — matrices that represent different-looking systems with the exact same solution set.',
      'The RREF of a matrix is unique (this is a theorem, and the proof is non-trivial). This means the RREF is a canonical fingerprint of the row space of a matrix — two matrices have the same row space if and only if they have the same RREF.',
      'A system $A\\mathbf{x} = \\mathbf{b}$ has:\n- A **unique solution** iff $\\text{rank}(A) = n$ (all columns are pivots, no free variables) and the system is consistent.\n- **No solution** iff the augmented matrix $[A \\mid \\mathbf{b}]$ has a pivot in the last column.\n- **Infinitely many solutions** iff the system is consistent and $\\text{rank}(A) < n$ (at least one free variable).',
      'The complete solution to a consistent system can always be written as $\\mathbf{x} = \\mathbf{x}_p + \\mathbf{x}_h$, where $\\mathbf{x}_p$ is any particular solution and $\\mathbf{x}_h$ is any element of the null space of $A$ (i.e., any solution to $A\\mathbf{x} = \\mathbf{0}$). This decomposition will become central when you study the null space in Lesson LA2-004.',
    ],
    callouts: [
      {
        type: 'theorem',
        title: 'Uniqueness of RREF',
        body: 'Every matrix has exactly one reduced row echelon form. The RREF is a canonical representative of the row equivalence class of the matrix.',
      },
      {
        type: 'insight',
        title: 'General Solution = Particular + Homogeneous',
        body: '\\mathbf{x} = \\mathbf{x}_{\\text{particular}} + \\mathbf{x}_{\\text{null space}}\\\\\\\\\\text{This is identical in spirit to ODEs: general solution = particular + complementary.}',
      },
    ],
    visualizations: [],
  },

  // ── Examples ───────────────────────────────────────────────────
  examples: [
    {
      id: 'la1-004-ex1',
      title: 'Unique Solution: 2×2 System',
      problem: 'Solve the system: $2x + y = 5$ and $x - y = 1$.',
      steps: [
        {
          expression: '\\left[\\begin{array}{cc|c} 2 & 1 & 5 \\\\ 1 & -1 & 1 \\end{array}\\right]',
          annotation: 'Write as an augmented matrix $[A \\mid \\mathbf{b}]$, where $A$ holds the coefficients of $x$ and $y$, and $\\mathbf{b} = [5, 1]^\\top$ is the right-hand side. The vertical bar separates the two parts.',
          strategyTitle: 'Form augmented matrix',
          hints: ['The augmented matrix lets us apply row operations to both sides simultaneously, keeping the system balanced.'],
        },
        {
          expression: 'R_1 \\leftrightarrow R_2 \\quad \\longrightarrow \\quad \\left[\\begin{array}{cc|c} 1 & -1 & 1 \\\\ 2 & 1 & 5 \\end{array}\\right]',
          annotation: 'Swap rows to get a leading 1 in the top-left position — the first pivot. This makes the arithmetic cleaner. Row swaps are legal because they only reorder the equations.',
          strategyTitle: 'Create pivot = 1 via row swap',
        },
        {
          expression: 'R_2 \\to R_2 - 2R_1 \\quad \\longrightarrow \\quad \\left[\\begin{array}{cc|c} 1 & -1 & 1 \\\\ 0 & 3 & 3 \\end{array}\\right]',
          annotation: 'Eliminate: subtract 2 times row 1 from row 2. This creates a zero in position $(2,1)$, eliminating $x$ from the second equation. The multiplier is $2$ because the $(2,1)$ entry is $2$ and we are subtracting to get $2 - 2(1) = 0$.',
          strategyTitle: 'Eliminate below the first pivot',
        },
        {
          expression: 'R_2 \\to \\frac{1}{3}R_2 \\quad \\longrightarrow \\quad \\left[\\begin{array}{cc|c} 1 & -1 & 1 \\\\ 0 & 1 & 1 \\end{array}\\right]',
          annotation: 'Scale row 2 by $\\frac{1}{3}$ so the second pivot equals 1. The row now reads $0x + 1y = 1$, giving $y = 1$ immediately.',
          strategyTitle: 'Scale second pivot to 1',
        },
        {
          expression: 'R_1 \\to R_1 + R_2 \\quad \\longrightarrow \\quad \\left[\\begin{array}{cc|c} 1 & 0 & 2 \\\\ 0 & 1 & 1 \\end{array}\\right]',
          annotation: 'Back-substitute by adding row 2 to row 1, zeroing out the $-1$ above the second pivot. The matrix is now in RREF — identity on the left, solution on the right. Read: $x = 2$, $y = 1$.',
          strategyTitle: 'Back-eliminate to RREF — read solution',
          hints: ['Verify in the original equations: $2(2) + 1 = 5$ ✓ and $2 - 1 = 1$ ✓'],
        },
      ],
      conclusion: 'The system has a unique solution at the point $(2, 1)$. Geometrically, the two lines $2x + y = 5$ and $x - y = 1$ intersect at exactly this point.',
    },
    {
      id: 'la1-004-ex2',
      title: 'No Solution: Inconsistent System',
      problem: 'Solve the system: $x + 2y = 3$ and $2x + 4y = 9$.',
      steps: [
        {
          expression: '\\left[\\begin{array}{cc|c} 1 & 2 & 3 \\\\ 2 & 4 & 9 \\end{array}\\right]',
          annotation: 'Form the augmented matrix $[A \\mid \\mathbf{b}]$. Notice: row 2 of $A$ is exactly 2 times row 1 of $A$ — the coefficient rows are proportional. But the right-hand sides $3$ and $9$ are not in that same ratio ($9 \\neq 2 \\times 3 = 6$). This is the warning sign.',
          strategyTitle: 'Augmented matrix — spot the proportional coefficients',
          hints: ['Proportional coefficient rows with non-proportional right-hand sides always signal inconsistency.'],
        },
        {
          expression: 'R_2 \\to R_2 - 2R_1 \\quad \\longrightarrow \\quad \\left[\\begin{array}{cc|c} 1 & 2 & 3 \\\\ 0 & 0 & 3 \\end{array}\\right]',
          annotation: 'Subtract 2 times row 1 from row 2. The left side becomes all zeros — the entire equation collapses — but the right side becomes $9 - 6 = 3 \\neq 0$. This is the contradiction row.',
          strategyTitle: 'Eliminate — contradiction row appears',
        },
        {
          expression: '[0 \\ 0 \\ | \\ 3] \\quad \\text{reads as} \\quad 0x + 0y = 3 \\quad \\Rightarrow \\quad 0 = 3',
          annotation: 'The row translates to the equation $0 = 3$, which is false for any values of $x$ and $y$. A pivot in the augmented column (rightmost column) is the definitive signature of an inconsistent system.',
          strategyTitle: 'Identify the contradiction — no solution',
          hints: ['The pivot is in the last column, not in a coefficient column. This means the "equation" $0 = 3$ cannot be satisfied.'],
        },
      ],
      conclusion: 'The system is inconsistent — no solution exists. Geometrically, the two equations represent parallel lines (both have slope $-1/2$, different $y$-intercepts). Parallel lines never cross.',
    },
    {
      id: 'la1-004-ex3',
      title: 'Infinite Solutions: Free Variable',
      problem: 'Solve: $x + 2y + z = 4$, $2x + 4y + 2z = 8$, $3x + 6y + 4z = 14$.',
      steps: [
        {
          expression: '\\left[\\begin{array}{ccc|c} 1 & 2 & 1 & 4 \\\\ 2 & 4 & 2 & 8 \\\\ 3 & 6 & 4 & 14 \\end{array}\\right]',
          annotation: 'Form the $3 \\times 4$ augmented matrix $[A \\mid \\mathbf{b}]$ for the system with 3 equations in 3 unknowns $x$, $y$, $z$.',
          strategyTitle: 'Form augmented matrix',
        },
        {
          expression: '\\xrightarrow{R_2 - 2R_1,\\; R_3 - 3R_1} \\left[\\begin{array}{ccc|c} 1 & 2 & 1 & 4 \\\\ 0 & 0 & 0 & 0 \\\\ 0 & 0 & 1 & 2 \\end{array}\\right]',
          annotation: 'Eliminate column 1: subtract $2 \\times$ row 1 from row 2, and $3 \\times$ row 1 from row 3. Row 2 becomes all zeros — this means equation 2 was exactly $2 \\times$ equation 1, carrying no new information.',
          strategyTitle: 'Eliminate column 1 — redundant row appears',
          hints: ['An all-zero row signals that one equation was a multiple of another — it contained no independent constraint.'],
        },
        {
          expression: '\\xrightarrow{R_2 \\leftrightarrow R_3} \\left[\\begin{array}{ccc|c} 1 & 2 & 1 & 4 \\\\ 0 & 0 & 1 & 2 \\\\ 0 & 0 & 0 & 0 \\end{array}\\right]',
          annotation: 'Swap rows 2 and 3 to move the non-zero row up into the pivot position. Now the matrix is in echelon form. Pivot columns are 1 and 3. Column 2 has no pivot — so $y$ is a free variable.',
          strategyTitle: 'Swap to echelon form — count pivots',
        },
        {
          expression: '\\xrightarrow{R_1 - R_2} \\left[\\begin{array}{ccc|c} 1 & 2 & 0 & 2 \\\\ 0 & 0 & 1 & 2 \\\\ 0 & 0 & 0 & 0 \\end{array}\\right]',
          annotation: 'Back-eliminate: subtract row 2 from row 1 to zero out the $z$ coefficient above the second pivot. Now in RREF. Row 1 reads $x + 2y = 2$; row 2 reads $z = 2$.',
          strategyTitle: 'Reach RREF',
        },
        {
          expression: 'y = t \\in \\mathbb{R}, \\quad z = 2, \\quad x = 2 - 2t',
          annotation: 'Let the free variable $y = t$ (any real number). Pivot variable $z = 2$ from row 2. Pivot variable $x = 2 - 2t$ from row 1. The solution is a line parameterized by $t$.',
          strategyTitle: 'Assign parameter and write general solution',
          hints: ['Verify at $t = 0$: $(x,y,z) = (2,0,2)$. Check: $2 + 0 + 2 = 4$ ✓, $4 + 0 + 4 = 8$ ✓, $6 + 0 + 8 = 14$ ✓'],
        },
      ],
      conclusion: 'The system has infinitely many solutions, parameterized as $(2-2t,\\, t,\\, 2)$ for $t \\in \\mathbb{R}$. The solution set is a line in 3D space. One of the three original equations was redundant — it carried no new constraint.',
    },
  ],

  // ── Walkthroughs ───────────────────────────────────────────────────────────
  walkthroughs: [
    {
      id: 'wt-la1-004-gaussian',
      title: 'Gaussian Elimination — One Row Operation at a Time',
      prereqs: ['Augmented matrices', 'Elementary row operations'],
      problem: 'Solve the system: $3x + 2y = 7$ and $x + 4y = 9$.',
      steps: [
        {
          label: 'Write the augmented matrix',
          strategy: 'An augmented matrix compactly captures the coefficients and right-hand side — drop the variables and work with numbers.',
          explanation: 'The coefficients of $x$ go in column 1, coefficients of $y$ in column 2, and the right-hand sides after the vertical bar. The matrix is now our worksheet. Every row operation we do to the matrix is equivalent to a legal step we would do to the equation system.',
          math: '\\begin{bmatrix}3 & 2 & | & 7 \\\\ 1 & 4 & | & 9\\end{bmatrix}',
        },
        {
          label: 'Swap rows to put a simpler pivot in row 1',
          strategy: 'A leading 1 is easier to work with than a leading 3 — swap rows when it helps.',
          explanation: 'Row 2 has a leading coefficient of 1, which is cleaner to use as a pivot. Swap rows 1 and 2 (written $R_1 \\leftrightarrow R_2$). This does not change the solution.',
          math: '\\begin{bmatrix}1 & 4 & | & 9 \\\\ 3 & 2 & | & 7\\end{bmatrix}',
        },
        {
          label: 'Eliminate the $x$ term from row 2',
          strategy: 'Subtract a multiple of row 1 from row 2 to create a zero in the first column of row 2.',
          explanation: 'Row 1 has a leading 1 in column 1. To eliminate the 3 in row 2 column 1, compute: $R_2 \\leftarrow R_2 - 3 \\cdot R_1$. Row 2 becomes: $(3 - 3 \\cdot 1,\\; 2 - 3 \\cdot 4,\\; 7 - 3 \\cdot 9) = (0, -10, -20)$.',
          math: 'R_2 \\leftarrow R_2 - 3R_1: \\quad \\begin{bmatrix}1 & 4 & | & 9 \\\\ 0 & -10 & | & -20\\end{bmatrix}',
          gotcha: 'Apply the row operation to ALL three entries in the row, including the right-hand side. A common error is to forget the constant column.',
        },
        {
          label: 'Scale row 2 to get a leading 1',
          strategy: 'Divide a row by its leading coefficient to create a pivot of 1.',
          explanation: '$R_2 \\leftarrow R_2 / (-10)$ gives $(0, 1, 2)$. Now row 2 reads $y = 2$.',
          math: 'R_2 \\leftarrow \\tfrac{1}{-10}R_2: \\quad \\begin{bmatrix}1 & 4 & | & 9 \\\\ 0 & 1 & | & 2\\end{bmatrix}',
        },
        {
          label: 'Back-substitute to find $x$',
          strategy: 'Substitute the known value of $y$ into the first equation.',
          explanation: 'Row 1 says $x + 4y = 9$. Substituting $y = 2$: $x + 8 = 9$, so $x = 1$. The solution is $(x, y) = (1, 2)$.',
          math: 'x = 9 - 4(2) = 1 \\implies (x,y) = (1,2)',
        },
        {
          label: 'Check in both original equations',
          strategy: 'Substitute back into the ORIGINAL system, not the row-reduced version.',
          explanation: 'Eq. 1: $3(1) + 2(2) = 3 + 4 = 7$ ✓. Eq. 2: $1 + 4(2) = 1 + 8 = 9$ ✓. Both equations are satisfied.',
          math: '3(1)+2(2)=7 \\checkmark \\qquad 1+4(2)=9 \\checkmark',
        },
      ],
    },
    {
      id: 'wt-la1-004-no-solution',
      title: 'No Solution — Reading the Contradiction in the Matrix',
      prereqs: ['Augmented matrices', 'Row echelon form'],
      problem: 'Determine the solution set of: $x + 2y = 3$ and $2x + 4y = 7$.',
      steps: [
        {
          label: 'Notice a suspicious relationship before doing any row operations',
          strategy: 'Scan for proportional rows — if the left sides are multiples but right sides are not, expect no solution.',
          explanation: 'The left side of equation 2 is exactly $2 \\times$ the left side of equation 1: $2x + 4y = 2(x + 2y)$. But the right side is $7$, not $2 \\times 3 = 6$. This mismatch is a red flag. Two equations that describe parallel lines cannot intersect.',
          math: '2(x+2y) = 6 \\neq 7',
          gotcha: 'This pattern is easy to miss if you jump straight into row operations without glancing at the structure.',
        },
        {
          label: 'Write the augmented matrix and eliminate',
          strategy: 'Row reduce to confirm the intuition rigorously.',
          explanation: 'Set up the augmented matrix, then apply $R_2 \\leftarrow R_2 - 2R_1$.',
          math: '\\begin{bmatrix}1&2&|&3\\\\2&4&|&7\\end{bmatrix} \\xrightarrow{R_2-2R_1} \\begin{bmatrix}1&2&|&3\\\\0&0&|&1\\end{bmatrix}',
        },
        {
          label: 'Read the contradiction from the last row',
          strategy: 'A row of the form $[0 \\;\\cdots\\; 0 \\;|\\; c]$ with $c \\neq 0$ means: $0 = c$. Impossible.',
          explanation: 'Row 2 now says $0 \\cdot x + 0 \\cdot y = 1$, i.e., $0 = 1$. No real values of $x$ and $y$ can make this true. The system has no solution — it is called **inconsistent**.',
          math: '0x + 0y = 1 \\implies 0 = 1 \\; (\\text{contradiction})',
        },
        {
          label: 'Interpret geometrically: parallel lines never meet',
          strategy: 'Visualize both equations as lines to understand why there is no solution.',
          explanation: 'Equation 1, $x + 2y = 3$, is a line with slope $-1/2$ passing through $(3, 0)$. Equation 2, $2x + 4y = 7$, simplifies to $x + 2y = 3.5$ — the same slope, different intercept. Two parallel lines never intersect, so no point $(x, y)$ lies on both simultaneously.',
          math: 'x + 2y = 3 \\parallel x + 2y = 3.5',
        },
      ],
    },
  ],

  // ── Challenges ─────────────────────────────────────────────────
  challenges: [
    {
      id: 'la1-004-ch1',
      difficulty: 'easy',
      problem: 'Use Gaussian elimination to solve: $x + y = 6$ and $x - y = 2$.',
      walkthrough: [
        { expression: '\\left[\\begin{array}{cc|c}1&1&6\\\\1&-1&2\\end{array}\\right]', annotation: 'Form the augmented matrix [A | b]. The left block holds coefficients, the right column holds the right-hand side targets.' },
        { expression: 'R_2 \\to R_2 - R_1:\\quad\\left[\\begin{array}{cc|c}1&1&6\\\\0&-2&-4\\end{array}\\right]', annotation: 'Eliminate x from row 2 by subtracting row 1. The x-coefficient in row 2 becomes 0.' },
        { expression: 'R_2 \\to -\\tfrac{1}{2}R_2:\\quad\\left[\\begin{array}{cc|c}1&1&6\\\\0&1&2\\end{array}\\right]', annotation: 'Scale row 2 so the pivot = 1. Row 2 now reads y = 2 directly.' },
        { expression: 'R_1 \\to R_1-R_2:\\quad\\left[\\begin{array}{cc|c}1&0&4\\\\0&1&2\\end{array}\\right]', annotation: 'Back-eliminate: zero out the y-coefficient in row 1. RREF reached. Read: x = 4, y = 2. Verify: 4+2=6 \u2713 and 4-2=2 \u2713.' },
      ],
      answer: '$x = 4$, $y = 2$ \u2014 the unique intersection point of the two lines.',
    },
    {
      id: 'la1-004-ch2',
      difficulty: 'medium',
      problem: 'Determine whether the system is consistent, and if so find all solutions: $x + y - z = 2$, $2x + 3y + z = 7$, $3x + 4y = 9$.',
      walkthrough: [
        { expression: '\\left[\\begin{array}{ccc|c}1&1&-1&2\\\\2&3&1&7\\\\3&4&0&9\\end{array}\\right]', annotation: 'Form the 3\u00d74 augmented matrix. Three equations in three unknowns x, y, z.' },
        { expression: 'R_2-2R_1,\\;R_3-3R_1:\\quad\\left[\\begin{array}{ccc|c}1&1&-1&2\\\\0&1&3&3\\\\0&1&3&3\\end{array}\\right]', annotation: 'Eliminate column 1 from rows 2 and 3. Rows 2 and 3 are now identical \u2014 equation 3 was a linear combination of equations 1 and 2.' },
        { expression: 'R_3-R_2:\\quad\\left[\\begin{array}{ccc|c}1&1&-1&2\\\\0&1&3&3\\\\0&0&0&0\\end{array}\\right]', annotation: 'Subtract row 2 from row 3. The zero row confirms equation 3 was redundant. Column 3 has no pivot \u2014 z is a free variable.' },
        { expression: 'R_1-R_2:\\quad\\left[\\begin{array}{ccc|c}1&0&-4&-1\\\\0&1&3&3\\\\0&0&0&0\\end{array}\\right]', annotation: 'Back-eliminate to RREF. Let z = t. Row 2: y = 3 \u2212 3t. Row 1: x = \u22121 + 4t. Infinitely many solutions forming a line in 3D.' },
      ],
      answer: 'Infinitely many solutions: $x = -1+4t$, $y = 3-3t$, $z = t$ for any $t \\in \\mathbb{R}$.',
    },
    {
      id: 'la1-004-ch3',
      difficulty: 'hard',
      problem: 'For what value of $k$ does the system have infinitely many solutions: $x + 2y = 3$ and $3x + 6y = k$?',
      walkthrough: [
        { expression: '\\left[\\begin{array}{cc|c}1&2&3\\\\3&6&k\\end{array}\\right]', annotation: 'Form the augmented matrix. Notice: row 2 coefficients [3,6] = 3\u00d7[1,2] \u2014 proportional rows signal a critical case.' },
        { expression: 'R_2-3R_1:\\quad\\left[\\begin{array}{cc|c}1&2&3\\\\0&0&k-9\\end{array}\\right]', annotation: 'Eliminate below the first pivot. The coefficient part of row 2 becomes all zeros. The right side becomes k \u2212 9.' },
        { expression: 'k-9=0 \\Rightarrow k=9\\;(\\text{infinite solutions});\\quad k-9\\neq 0\\;(\\text{no solution})', annotation: 'Two cases: if k=9, row 2 reads 0=0 (redundant \u2014 free variable y \u2192 infinitely many solutions). If k\u22609, row 2 reads 0=k\u22129\u22600 (contradiction \u2192 no solution).' },
      ],
      answer: '$k = 9$ \u2014 the only value for which the system is consistent and has a free variable (infinitely many solutions).',
    },
  ],

  // ── Semantics ────────────────────────────────────────────────────
  semantics: {
    core: [
      { symbol: 'A\\mathbf{x} = \\mathbf{b}', meaning: 'Matrix form of a linear system: A is the coefficient matrix, x is the unknown vector, b is the target vector' },
      { symbol: '[A \\mid \\mathbf{b}]', meaning: 'Augmented matrix \u2014 coefficient matrix with the target vector appended as an extra column; row operations on it transform both sides simultaneously' },
      { symbol: '\\text{RREF}', meaning: 'Reduced Row Echelon Form \u2014 pivots are 1, all other entries in pivot columns are 0; canonical simplified form of any system' },
      { symbol: '\\text{rank}(A)', meaning: 'Number of pivot columns \u2014 measures how many independent constraints A provides; determines the solution structure' },
      { symbol: 'x = x_p + x_h', meaning: 'General solution = particular solution + homogeneous (null-space) solution; the complete solution structure for any consistent system' },
    ],
    rulesOfThumb: [
      'Pivot in the augmented column (last column) \u2192 no solution (inconsistent system).',
      'No free variables (rank(A) = n) \u2192 at most one solution.',
      'Every free variable adds one dimension to the solution set.',
      'The column picture reframes any system as a span question: is b in the column space of A?',
      'For code: use np.linalg.solve for unique solutions; np.linalg.lstsq for overdetermined systems; always verify with np.allclose(A @ x, b).',
    ],
  },

  // ── Spiral ────────────────────────────────────────────────────────
  spiral: {
    recoveryPoints: [
      {
        lessonId: 'la1-002',
        label: 'Span and Linear Independence',
        note: 'A system $A\\mathbf{x}=\\mathbf{b}$ is asking whether $\\mathbf{b}$ is in the span of the columns of $A$. If the columns are linearly dependent, there will be free variables.',
      },
    ],
    futureLinks: [
      {
        lessonId: 'la2-001',
        label: 'Matrices as Linear Transformations',
        note: 'The matrix $A$ you have been using to represent systems is the same object that, in Phase 2, you will see as a geometric transformation of space. The two views are inseparable.',
      },
      {
        lessonId: 'la2-004',
        label: 'Null Space and Column Space',
        note: 'The solution set of $A\\mathbf{x}=\\mathbf{0}$ is the null space of $A$. The set of all reachable $\\mathbf{b}$ is the column space. Both are precisely characterized by the RREF you learned here.',
      },
      {
        lessonId: 'la1-006',
        label: 'Gauss-Jordan and RREF',
        note: 'The next lesson formalizes the Gauss-Jordan variant of elimination and studies the RREF theorem in depth, including the rank-nullity theorem.',
      },
    ],
  },

  // ── Mental Model ─────────────────────────────────────────────────
  mentalModel: [
    'Row picture: each equation is a line/plane. Solution = intersection.',
    'Column picture: what linear combination of columns reaches b?',
    'Three operations (swap, scale, replace) never change the solution.',
    'Pivot in augmented column = no solution. Free column = infinite solutions.',
    'RREF is the canonical, fully-simplified form of any linear system.',
  ],

  // ── Checkpoints ──────────────────────────────────────────────────
  checkpoints: [
    { id: 'cp-la1-004-1', label: 'Read: Define augmented matrix and three row operations', type: 'read' },
    { id: 'cp-la1-004-2', label: 'Read: Identify the three solution cases from RREF', type: 'read' },
    { id: 'cp-la1-004-3', label: 'Read: Explain row vs column picture of Ax=b', type: 'read' },
    { id: 'cp-la1-004-4', label: 'Run: OpenMAT \u2014 solve with backslash and rref()', type: 'lab' },
    { id: 'cp-la1-004-5', label: 'Run: Python \u2014 detect solution case using rank', type: 'lab' },
    { id: 'cp-la1-004-6', label: 'Complete: Example 1 \u2014 unique solution via row reduction', type: 'example' },
    { id: 'cp-la1-004-7', label: 'Complete: Example 2 \u2014 identify inconsistent system', type: 'example' },
    { id: 'cp-la1-004-8', label: 'Attempt: Challenge 3 \u2014 find k for infinite solutions', type: 'challenge' },
  ],

  // ── Assessment ───────────────────────────────────────────────────
  assessment: {
    questions: [
      {
        id: 'la1-004-assess-1',
        type: 'choice',
        text: 'How many solutions does the system $x + y = 3$, $2x + 2y = 6$ have?',
        options: ['Exactly one', 'No solution', 'Infinitely many', 'Exactly two'],
        answer: 'Infinitely many',
        hints: ['The second equation is 2 times the first \u2014 it is redundant. Row-reduce to get a zero row, revealing a free variable.'],
      },
      {
        id: 'la1-004-assess-2',
        type: 'choice',
        text: 'During row reduction you get the row $[0 \\ 0 \\ 0 \\ | \\ 4]$. What does this mean?',
        options: [
          'The system is inconsistent \u2014 no solution exists',
          'There is a free variable, giving infinitely many solutions',
          'The system has a unique solution',
          'The row can be safely removed',
        ],
        answer: 'The system is inconsistent \u2014 no solution exists',
        hints: ['The row reads $0 = 4$ \u2014 a contradiction. A pivot in the augmented column means the system has no solution.'],
      },
      {
        id: 'la1-004-assess-3',
        type: 'choice',
        text: 'A $3 \\times 4$ system (3 equations, 4 unknowns) has $\\text{rank}(A) = 3$ and is consistent. How many free variables are there?',
        options: ['0', '1', '2', '3'],
        answer: '1',
        hints: ['Free variables = total unknowns \u2212 number of pivots = $4 - 3 = 1$.'],
      },
      {
        id: 'la1-004-assess-4',
        type: 'choice',
        text: 'Which of the following is a legal elementary row operation?',
        options: [
          '$R_2 \\to R_2 - 3R_1$ (subtract 3 times row 1 from row 2)',
          '$R_1 \\to 0 \\cdot R_1$ (multiply row 1 by zero)',
          '$R_2 \\to R_2 + R_1 - R_2$ (add and remove row 2)',
          '$R_3 \\to R_1 + R_2$ (replace row 3 with a different combination)',
        ],
        answer: '$R_2 \\to R_2 - 3R_1$ (subtract 3 times row 1 from row 2)',
        hints: ['Row replacement $R_i \\to R_i + c \\cdot R_j$ (with $c \\neq 0$) is valid. Multiplying by zero destroys information and is not allowed.'],
      },
    ],
  },

  // ── Quiz ─────────────────────────────────────────────────────────
  quiz: [
    {
      id: 'la1-004-quiz-1',
      type: 'choice',
      text: 'During Gaussian elimination, you reach a row that reads $[0\\ 0\\ |\\ 5]$. What does this tell you?',
      options: [
        'The system has infinitely many solutions',
        'The system has a unique solution',
        'The system is inconsistent — no solution exists',
        'There is a free variable',
      ],
      answer: 'The system is inconsistent — no solution exists',
      hints: ['This row translates to the equation $0x + 0y = 5$, or $0 = 5$ — a contradiction.'],
      reviewSection: 'Math tab — Consistency Condition',
    },
    {
      id: 'la1-004-quiz-2',
      type: 'choice',
      text: 'A 3×4 system (3 equations, 4 unknowns) has 2 pivot columns. How many free variables are there?',
      options: ['1', '2', '3', '4'],
      answer: '2',
      hints: ['Free variables = total unknowns − number of pivots = 4 − 2 = 2.'],
      reviewSection: 'Math tab — Free Variables',
    },
    {
      id: 'la1-004-quiz-3',
      type: 'choice',
      text: 'Which elementary row operation can change the solution set of a system?',
      options: [
        'Swapping two rows',
        'Multiplying a row by 3',
        'Multiplying a row by 0',
        'Adding 5 times one row to another',
      ],
      answer: 'Multiplying a row by 0',
      hints: ['Multiplying by 0 destroys an equation entirely — it loses information and changes the solution set. The three valid operations all require non-zero scalars.'],
      reviewSection: 'Intuition tab — Three Elementary Row Operations',
    },
    {
      id: 'la1-004-quiz-4',
      type: 'choice',
      text: 'The "column picture" of $A\\mathbf{x} = \\mathbf{b}$ asks which question?',
      options: [
        'Where do the hyperplanes defined by the rows of $A$ intersect?',
        'What linear combination of the columns of $A$ equals $\\mathbf{b}$?',
        'What is the determinant of $A$?',
        'What is the angle between the rows?',
      ],
      answer: 'What linear combination of the columns of $A$ equals $\\mathbf{b}$?',
      hints: ['The column picture rewrites $A\\mathbf{x} = \\mathbf{b}$ as $x_1\\mathbf{a}_1 + x_2\\mathbf{a}_2 + \\cdots = \\mathbf{b}$: can the columns span to reach $\\mathbf{b}$? This is a span question.'],
      reviewSection: 'Intuition tab — Row vs Column Picture',
    },
    {
      id: 'la1-004-quiz-5',
      type: 'choice',
      text: 'A system $A\\mathbf{x}=\\mathbf{b}$ with RREF $\\left[\\begin{smallmatrix}1&0&2\\\\0&1&-1\\\\0&0&0\\end{smallmatrix}\\middle|\\begin{smallmatrix}3\\\\1\\\\0\\end{smallmatrix}\\right]$ has how many solutions?',
      options: [
        'Exactly one',
        'Exactly two',
        'None — the system is inconsistent',
        'Infinitely many — one free variable',
      ],
      answer: 'Infinitely many — one free variable',
      hints: ['Column 3 has no pivot (no leading 1 in that column) — so $x_3$ is a free variable. The bottom row reads $0 = 0$, so there is no contradiction. Free variable → infinitely many solutions.'],
      reviewSection: 'Math tab — Free Variables',
    },
    {
      id: 'la1-004-quiz-6',
      type: 'choice',
      text: 'You apply $R_2 \\to 0 \\cdot R_2$ (multiply row 2 by zero) to an augmented matrix. Why is this NOT a valid row operation?',
      options: [
        'It doubles the size of the matrix',
        'It turns the row into all zeros, destroying the constraint — the solution set changes',
        'It is valid as long as you divide back later',
        'Row 2 is not allowed to be scaled',
      ],
      answer: 'It turns the row into all zeros, destroying the constraint — the solution set changes',
      hints: ['The three legal row operations all require a nonzero scalar. Multiplying by 0 replaces an equation with $0 = 0$ — an empty constraint — which allows solutions that the original system would reject.'],
      reviewSection: 'Intuition tab — warning callout',
    },
  ],

  // ── Misconceptions ────────────────────────────────────────────────
  misconceptions: [
    {
      falseBelief: 'If I get a row of all zeros, the system has no solution.',
      whyStudentsThinkIt: 'Students associate "something went wrong" with a zero row, confusing it with the contradiction row [0 0 | c≠0].',
      correctionExample: 'A zero row [0 0 0 | 0] means one equation was redundant — it adds no new constraint. The system may still be consistent (with a free variable). Only a pivot in the augmented column [0 0 | 5] means no solution.',
      contrastCase: 'Contradiction row [0 0 | 5] → no solution. Zero row [0 0 | 0] → free variable, infinitely many solutions.',
    },
    {
      falseBelief: 'A system of n equations in n unknowns always has exactly one solution.',
      whyStudentsThinkIt: 'Square systems look "balanced" — same number of equations and unknowns — so students expect a unique answer.',
      correctionExample: 'The system x + y = 3, 2x + 2y = 6 is 2×2 but has infinitely many solutions (the two equations are the same line). The system x + y = 3, 2x + 2y = 7 is also 2×2 but has no solution (parallel lines).',
      contrastCase: 'Only when rank(A) = n and the system is consistent is the solution unique.',
    },
    {
      falseBelief: 'Row operations change the solution, so I must undo them at the end.',
      whyStudentsThinkIt: 'Students see the matrix changing and worry the problem itself is being modified.',
      correctionExample: 'Row operations on the augmented matrix [A|b] transform both sides simultaneously, preserving the solution set. The RREF matrix represents a DIFFERENT but EQUIVALENT system — one with the same solutions but easier to read.',
      contrastCase: 'Compare: 2x+y=5 and the equivalent x+0y=2 (from RREF). Both have x=2 as part of the solution — the system changed form but not substance.',
    },
  ],

  // ── Transfer Prompts ──────────────────────────────────────────────
  transferPrompts: [
    {
      situation: 'You are given a 5×3 overdetermined system (more equations than unknowns) representing sensor measurements with noise. Which technique applies?',
      competingTechniques: 'Gaussian elimination (exact solution) vs. least squares (np.linalg.lstsq) vs. ignoring extra equations',
      whyThisTechniqueWins: 'Gaussian elimination finds exact solutions when they exist, but overdetermined systems usually have no exact solution. Least squares minimizes the residual ||Ax−b||² and is the right tool for noisy data. Gaussian elimination remains essential as a subroutine inside the least-squares solver.',
    },
    {
      situation: 'You need to check whether three vectors in ℝ³ are linearly independent — without computing a determinant.',
      competingTechniques: 'Row-reduce the matrix formed by the three column vectors vs. compute the determinant vs. check by inspection',
      whyThisTechniqueWins: 'Form the 3×3 matrix with the vectors as columns and row-reduce. If you get 3 pivot columns (rank 3), they are independent. If rank < 3, they are dependent. This generalizes to any size — determinants only work for square matrices and give less insight into which vectors are redundant.',
    },
  ],

  // ── Debugging ─────────────────────────────────────────────────────
  debugging: [
    {
      commonError: 'np.linalg.solve raises LinAlgError: Singular matrix.',
      symptom: 'Code crashes when trying to solve Ax = b.',
      whyItHappened: 'A is singular (det = 0), meaning the system either has no solution or infinitely many. np.linalg.solve only handles the unique-solution case.',
      repairStrategy: 'Check np.linalg.matrix_rank(A) vs np.linalg.matrix_rank(np.column_stack([A, b])). If ranks differ → no solution. If rank(A) < n → free variables. Use np.linalg.lstsq for a minimum-norm solution in the infinite-solutions case.',
    },
    {
      commonError: 'Arithmetic error during row reduction gives the wrong pivot.',
      symptom: 'The RREF looks wrong — pivot is not 1, or zeros are not where expected.',
      whyItHappened: 'A common slip is using the wrong row as the pivot row, or forgetting to update ALL rows (not just the one below the pivot).',
      repairStrategy: 'For RREF, eliminate ABOVE and BELOW the pivot. After each step, verify by checking the pivot column: it should have exactly one non-zero entry (the pivot = 1) and zeros everywhere else. Use rref([A b]) in OpenMAT or sympy.Matrix([A_b]).rref() in Python to verify.',
    },
  ],

  // ── Mastery ────────────────────────────────────────────────────────
  mastery: {
    targetLevel: 3,
    solveIndependently: 'Row-reduce a 3×3 augmented matrix to RREF by hand, identify pivot and free variables, and write the complete general solution with parameters.',
    explainVerbally: 'Explain why multiplying a row by zero is illegal, and why a pivot in the augmented column means no solution. Articulate the row picture vs the column picture using a specific 2×2 example.',
    detectIncorrectApplication: 'Spot when a classmate calls np.linalg.solve on a singular matrix, explains that "a zero row means no solution", or forgets to eliminate ABOVE the pivot (stopping at echelon form instead of RREF).',
    transferToUnfamiliar: 'Apply row reduction to test whether a vector b is in the column space of A (augment A with b and check if rank increases), and use the RREF to find a basis for the null space of a non-square matrix.',
  },
};
