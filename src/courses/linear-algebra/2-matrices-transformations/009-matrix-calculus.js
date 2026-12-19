import gradientContourUrl from '../diagrams/la-gradient-contour.svg?url'

export default {
  id: 'la2-009',
  slug: 'matrix-calculus',
  chapter: 'la2',
  order: 9,
  title: 'Matrix Calculus: Gradients, Jacobians, and Hessians',
  subtitle: 'When calculus meets linear algebra — every gradient is a row vector, every Jacobian is a matrix, and every Hessian is symmetric.',
  tags: ['gradient', 'Jacobian', 'Hessian', 'matrix calculus', 'chain rule', 'partial derivatives', 'optimization'],
  aliases: 'gradient Jacobian Hessian matrix calculus partial derivatives chain rule optimization vector calculus',
  timeToComplete: 30,
  coreConcept: 'Matrix calculus extends single-variable derivatives to vector and matrix inputs. The gradient ($n$-vector) generalizes the derivative for scalar functions; the Jacobian ($m \\times n$ matrix) generalizes it for vector functions; the Hessian ($n \\times n$ symmetric matrix) captures curvature. Two formulas are essential: $\\nabla(\\mathbf{a}^\\top\\mathbf{x}) = \\mathbf{a}$ and $\\nabla(\\mathbf{x}^\\top A\\mathbf{x}) = 2A\\mathbf{x}$.',
  prerequisites: ['la2-007'],
  nextLesson: 'invertible-matrix-theorem',

  hook: {
    question: "Neural networks adjust millions of weights using calculus on vectors. How do you take the derivative of a function whose input is an entire matrix?",
    realWorldContext: "Every machine learning algorithm ultimately does calculus on vectors and matrices. The gradient of a loss function tells you which direction to step to reduce error. The Jacobian tells you how a transformation stretches space locally — GPS systems use it to map sensor noise through nonlinear coordinate transforms. The Hessian tells you the curvature of a surface — Newton\'s method for optimization uses it to jump straight to a minimum instead of crawling with gradient descent. Understanding matrix calculus is the difference between being able to derive these algorithms from scratch and just copying formulas from a textbook.",
  },

  intuition: {
    blocks: [
      { type: 'prose', paragraphs: [
      'Take $\\mathbf{x}_0 = [1, 2]^\\top$ and $A = \\begin{bmatrix}3&1\\\\1&2\\end{bmatrix}$. The function $f(\\mathbf{x}) = \\mathbf{x}^\\top A \\mathbf{x}$ evaluates to $15$ at $\\mathbf{x}_0$. One formula gives the gradient instantly: $\\nabla f = 2A\\mathbf{x}_0 = 2\\begin{bmatrix}3&1\\\\1&2\\end{bmatrix}\\begin{bmatrix}1\\\\2\\end{bmatrix} = \\begin{bmatrix}10\\\\10\\end{bmatrix}$. This tells you: from $\\mathbf{x}_0$, moving in direction $[10,10]^\\top$ increases $f$ fastest; gradient descent steps the opposite way. That single formula — $\\nabla(\\mathbf{x}^\\top A\\mathbf{x}) = 2A\\mathbf{x}$ — drives least squares, ridge regression, and neural network training.',
      '**Derivatives of scalars with respect to vectors — the gradient.** If $f(\\mathbf{x})$ maps a vector $\\mathbf{x} \\in \\mathbb{R}^n$ to a scalar, the gradient $\\nabla f$ is a column vector of partial derivatives: $\\nabla f = \\bigl[\\partial f/\\partial x_1, \\ldots, \\partial f/\\partial x_n\\bigr]^\\top$. The gradient points in the direction of steepest ascent. Gradient descent moves opposite to it.',
      ] },
      { type: 'image', src: gradientContourUrl,
        alt: 'Concentric ellipse contour lines around a minimum point, with the gradient vector drawn pointing outward (uphill) perpendicular to the contour at a point P, and a shorter vector pointing inward labeled negative gradient',
        caption: 'The gradient points perpendicular to the level curve, uphill; gradient descent steps the opposite way.' },
      { type: 'prose', paragraphs: [
      '**Derivatives of vectors with respect to vectors — the Jacobian.** If $\\mathbf{f}(\\mathbf{x})$ maps $\\mathbf{x} \\in \\mathbb{R}^n$ to $\\mathbf{f} \\in \\mathbb{R}^m$, the Jacobian $J$ is an $m \\times n$ matrix where $J_{ij} = \\partial f_i / \\partial x_j$. The Jacobian is the best linear approximation to $\\mathbf{f}$ at a point — the multivariable analogue of the single-variable derivative.',
      '**The Hessian — second-order information.** For a scalar function $f: \\mathbb{R}^n \\to \\mathbb{R}$, the Hessian $H$ is the $n \\times n$ matrix of second partial derivatives: $H_{ij} = \\partial^2 f / \\partial x_i \\partial x_j$. By Schwarz\'s theorem, the Hessian is always symmetric ($H = H^\\top$). Its eigenvalues tell you the curvature in each principal direction. Positive definite Hessian → local minimum. Indefinite Hessian → saddle point.',
      '**Two critical formulas to memorize.** For $f(\\mathbf{x}) = \\mathbf{a}^\\top \\mathbf{x}$ (linear), the gradient is $\\nabla f = \\mathbf{a}$. For $f(\\mathbf{x}) = \\mathbf{x}^\\top A \\mathbf{x}$ (quadratic form with symmetric $A$), the gradient is $\\nabla f = 2A\\mathbf{x}$, and the Hessian is $H = 2A$. These two formulas appear everywhere in statistics (least squares), physics (energy), and ML (loss functions).',
      '**Predict before reading on.** A neural network has two layers: $\\mathbf{z} = W_1\\mathbf{x}$ then $\\mathbf{y} = W_2\\mathbf{z}$, so $\\mathbf{y} = W_2 W_1 \\mathbf{x}$. If the loss is $L = \\frac{1}{2}\\|\\mathbf{y} - \\mathbf{t}\\|^2$, what is $\\partial L/\\partial \\mathbf{x}$? Write your answer in terms of $W_1$, $W_2$, $\\mathbf{y}$, and $\\mathbf{t}$ before continuing.',
      '**Where this is heading.** The formula $\\nabla(\\|A\\mathbf{x} - \\mathbf{b}\\|^2) = 2A^\\top(A\\mathbf{x} - \\mathbf{b})$ is why we study least squares (Chapter 4) — setting the gradient to zero gives the normal equations $A^\\top A \\mathbf{x} = A^\\top \\mathbf{b}$. The Hessian $H = 2A$ being positive definite is precisely the condition (from Chapter 4\'s spectral theorem) that guarantees the normal equations have a unique solution. And backpropagation in neural networks — the algorithm that trains every language model and image classifier — is pure Jacobian chain rule, layer by layer. Every formula in this lesson is used daily in production ML systems.',
      ] },
      { type: 'viz', id: 'OpenMatNotebook',
        title: 'Gradients and Jacobians in OpenMAT',
        mathBridge: 'Compute gradients numerically using finite differences, then verify against analytic formulas.',
        caption: 'Matrix calculus: from formula to computation.',
        initialProps: {
          initialCells: [
            {
              id: 1,
              cellTitle: 'Gradient of a quadratic form',
              prose: [
                'The formula ∇(x^T Ax) = 2Ax is applied directly: grad_analytic = 2*A*x multiplies the symmetric matrix A by x and scales by 2. The anonymous function f = @(v) v\'*A*v evaluates the scalar at any vector v, enabling the central-difference verification [f(x+h*eᵢ) − f(x−h*eᵢ)]/(2h) for each coordinate direction eᵢ — the standard numerical approximation to ∂f/∂xᵢ.',
                'The Hessian H = 2*A is constant for any quadratic. Calling [V,D] = eig(H) reveals the principal curvature directions (columns of V) and their magnitudes (diagonal of D). Both eigenvalues positive confirms A is positive definite — the quadratic form curves upward in every direction, so setting ∇f = 0 finds the unique global minimum.',
                'The constant Hessian is what makes Newton\'s method exact in one step for a quadratic: Newton solves $H \\cdot \\Delta\\mathbf{x} = -\\nabla f$, and because $H$ is the EXACT curvature (no approximation), the step lands precisely at $\\mathbf{x}^*$. In gradient descent, the step size $\\alpha < 1/\\lambda_{\\max}(H)$ bounds how far each step can go — the condition number $\\kappa(H) = \\lambda_{\\max}/\\lambda_{\\min}$ determines how many iterations converge: high $\\kappa$ → slow. For $H = 2A$, $\\kappa(A)$ controls convergence.',
              ],
              code: `A = [3 1; 1 2]
x = [1; 2]
% Analytic gradient: 2*A*x
grad_analytic = 2*A*x

% Numerical gradient via finite differences
h = 1e-6;
f = @(v) v'*A*v;
grad_numerical = [(f(x + h*[1;0]) - f(x - h*[1;0])) / (2*h);
                  (f(x + h*[0;1]) - f(x - h*[0;1])) / (2*h)]

% Hessian = 2*A
H = 2*A
disp('Eigenvalues of Hessian (all positive = minimum):')
[V,D] = eig(H)
`,
            },
            {
              id: 2,
              cellTitle: 'Jacobian of a vector function',
              prose: [
                'The analytic Jacobian J_analytic = [2*x(1), 1; x(2), x(1)] is built by differentiating each output. Row 1 comes from f₁ = x₁² + x₂: ∂f₁/∂x₁ = 2x₁, ∂f₁/∂x₂ = 1. Row 2 comes from f₂ = x₁x₂: ∂f₂/∂x₁ = x₂, ∂f₂/∂x₂ = x₁. Each row is the gradient (transposed) of one output function — the Jacobian stacks all of them into a single matrix.',
                'The numerical loop builds J column by column: column j is [f(x+h*eⱼ) − f(x−h*eⱼ)]/(2h), measuring how every output fᵢ responds to a small step in input xⱼ. Compare J_numerical to J_analytic — they match to machine precision, confirming the analytic formula and the Jacobian-as-linear-approximation interpretation.',
                'The Jacobian is a local linear-sensitivity map: column $j$ is how every output responds to nudging input $x_j$. In robotics, a robot arm maps joint angles $\\boldsymbol{\\theta}$ to end-effector position $\\mathbf{p}$; its Jacobian $J(\\boldsymbol{\\theta})$ is the velocity map $\\dot{\\mathbf{p}} = J\\dot{\\boldsymbol{\\theta}}$. Near a singularity where $\\det J = 0$, the arm cannot move in some Cartesian directions. Change x to [1; 1] and verify det(J_analytic) = 2*1*1 - 1*1 = 1 (no singularity here). The closer $\\det J$ is to zero, the more ill-conditioned the velocity inversion $\\dot{\\boldsymbol{\\theta}} = J^{-1}\\dot{\\mathbf{p}}$.',
              ],
              code: `% f(x) = [x1^2 + x2; x1*x2] — Jacobian is 2x2
x = [2; 3];
h = 1e-6;

% Analytic Jacobian: [2*x1, 1; x2, x1]
J_analytic = [2*x(1), 1; x(2), x(1)]

% Numerical Jacobian (finite differences, column by column)
f = @(v) [v(1)^2 + v(2); v(1)*v(2)];
J_num = zeros(2,2);
for i = 1:2
  e = zeros(2,1); e(i) = 1;
  J_num(:,i) = (f(x + h*e) - f(x - h*e)) / (2*h);
end
J_numerical = J_num
`,
            },
            {
              id: 3,
              cellTitle: 'Newton\'s method converges in one step on a quadratic',
              prose: [
                'For f(x) = x^T Ax − b^T x, the gradient is ∇f = 2Ax − b and the Hessian is H = 2A (constant — it does not depend on x). Newton\'s method solves H·Δx = −∇f for the step, computed as x_star = x0 - H \\ grad_f(x0) (MATLAB backslash solves the linear system). For a quadratic, this single step lands exactly at the minimum because minimizing the quadratic Taylor approximation IS minimizing f itself.',
                'Try changing x0 to [100; -50] or [-3; 7]: the result is always the same x*. The printed gradient at x_star shows ~1e-14 (machine zero), and the analytic check confirms: setting ∇f = 0 gives 2Ax = b, so x* = A \\ b / 2.',
                'Newton\'s method is immune to the condition number: it solves $H\\Delta\\mathbf{x} = -\\nabla f$ exactly, landing at $\\mathbf{x}^*$ in one step regardless of how elongated the quadratic bowl is. Add `disp(cond(A))` to see $\\kappa(A) \\approx 5$ here — gradient descent would need $O(\\kappa)$ iterations to converge. Replace A with `diag([100, 1])` ($\\kappa = 100$) and observe Newton still converges in one step while gradient descent would need hundreds of iterations with the safe step size $\\alpha < 1/\\lambda_{\\max}(H)$.',
              ],
              code: `A = [4 1; 1 3];
b = [2; 1];
f = @(x) x'*A*x - b'*x;
grad_f = @(x) 2*A*x - b;
H = 2*A;          % Hessian is constant for a quadratic

x0 = [5; 5];
x_star = x0 - H \\ grad_f(x0);  % one Newton step solves quadratic exactly

disp('f at start:'); disp(f(x0))
disp('x* after 1 Newton step:'); disp(x_star)
g = grad_f(x_star);
disp('Gradient at x* (should be zero vector):'); disp(g)
disp('f(x*):'); disp(f(x_star))

% Confirm: setting 2Ax = b gives x* = A\\b/2
x_analytic = A \\ b / 2;
disp('Analytic x*:'); disp(x_analytic)
disp('Difference (should be ~0):'); disp(norm(x_star - x_analytic))
`,
            },
            {
              id: 4,
              cellTitle: 'Challenge: gradient descent on the least-squares objective',
              prose: [
                'This challenge implements gradient descent on f(x) = ||Ax − b||^2 for a 3×2 overdetermined system. The step size alpha = 0.9/λ_max(A^T A) is the largest safe value — use max(eig(AtA)) to find λ_max. Any larger and the iterations diverge. Each update applies x = x − alpha * ∇f where ∇f = 2A^T(Ax − b).',
                'After 150 steps, compare the GD result to the exact normal-equations solution. The difference f(GD) − f(x*) should be near zero. Try halving alpha and doubling the iterations — you\'ll see convergence is exponentially slower when the step size drops, confirming that rate ∝ (1 − 2α·λ_min) per iteration.',
                'The convergence rate per step is $(\\kappa-1)/(\\kappa+1)$, where $\\kappa = \\lambda_{\\max}/\\lambda_{\\min}$ of $A^\\top A$. Add `cond_AtA = cond(AtA)` after the loop: that $\\kappa$ value determines the theoretical slope of the loss curve on a semilog plot. Try changing alpha to `1.1/lambda_max` — the iterations diverge because the largest-eigenvalue mode grows rather than shrinks. The boundary $\\alpha = 1/\\lambda_{\\max}$ is the exact stability threshold; any larger step causes exponential growth rather than decay.',
              ],
              code: `A = [4 1; 2 3; 1 2];   % overdetermined 3x2 system
b = [1; 2; 3];
f = @(x) norm(A*x - b)^2;
grad_f = @(x) 2 * (A' * (A*x - b));

% Safe step size: alpha < 1 / lambda_max(A'*A)
AtA = A' * A;
lambda_max = max(eig(AtA));
alpha = 0.9 / lambda_max;

x = [0; 0];   % start at origin
n_iter = 150;
losses = zeros(1, n_iter + 1);
losses(1) = f(x);

for k = 1:n_iter
    x = x - alpha * grad_f(x);
    losses(k+1) = f(x);
end

x_ls = AtA \\ (A' * b);   % exact solution via normal equations
disp('GD solution:'); disp(x)
disp('Exact least-squares x*:'); disp(x_ls)
disp('f(GD) - f(x*):'); disp(f(x) - f(x_ls))
disp('Step size alpha used:'); disp(alpha)
`,
            },
          ],
        },
      },
    ],
    callouts: [
      {
        type: 'procedure',
        title: 'Procedure: Compute the Gradient of a Scalar Function of a Vector',
        body: 'Step 1. Identify the function type: linear ($\\mathbf{a}^\\top\\mathbf{x}$), quadratic ($\\mathbf{x}^\\top A\\mathbf{x}$), or composite (chain rule needed).\nStep 2. Apply the matching formula: $\\nabla(\\mathbf{a}^\\top\\mathbf{x}) = \\mathbf{a}$; $\\nabla(\\mathbf{x}^\\top A\\mathbf{x}) = 2A\\mathbf{x}$ (symmetric $A$); $\\nabla\\|A\\mathbf{x}-\\mathbf{b}\\|^2 = 2A^\\top(A\\mathbf{x}-\\mathbf{b})$.\nStep 3. Verify the shape: $\\nabla f$ must be a column vector of the same dimension as $\\mathbf{x}$.\nStep 4. Verify numerically: compute $[f(\\mathbf{x}+\\epsilon\\mathbf{e}_i) - f(\\mathbf{x}-\\epsilon\\mathbf{e}_i)]/(2\\epsilon)$ for each $i$ and compare to the analytic formula.\nStep 5. To find the minimizer: set $\\nabla f = \\mathbf{0}$ and solve the resulting linear system. Check the Hessian is positive definite to confirm a minimum.',
      },
      {
        type: 'sequencing',
        title: 'Lesson 9 of 12 — Matrices & Transformations',
        body: '**Previous:** Cramer\'s Rule — determinant-based formulas for solutions and inverses.\n**This lesson:** Matrix Calculus — gradients, Jacobians, and Hessians; how to differentiate functions of vectors and matrices.\n**Next:** The Invertible Matrix Theorem — twelve equivalent conditions that unify all of Chapters 1 and 2.',
      },
      {
        type: 'insight',
        title: 'The Matrix Calculus Cheat Sheet',
        body: '| Expression | Derivative | Shape |\n|---|---|---|\n| $\\mathbf{a}^\\top \\mathbf{x}$ | $\\mathbf{a}$ | $n \\times 1$ |\n| $\\mathbf{x}^\\top A \\mathbf{x}$ | $2A\\mathbf{x}$ (if $A$ symmetric) | $n \\times 1$ |\n| $A\\mathbf{x}$ w.r.t. $\\mathbf{x}$ | $A$ (Jacobian) | $m \\times n$ |\n| $\\|\\mathbf{x}\\|^2$ | $2\\mathbf{x}$ | $n \\times 1$ |\n| $\\|A\\mathbf{x} - \\mathbf{b}\\|^2$ | $2A^\\top(A\\mathbf{x}-\\mathbf{b})$ | $n \\times 1$ |',
      },
      {
        type: 'insight',
        title: 'The Chain Rule in Matrix Form',
        body: 'If $\\mathbf{h}(\\mathbf{x}) = \\mathbf{f}(\\mathbf{g}(\\mathbf{x}))$, the Jacobian of the composition is the product of Jacobians:\n$J_h = J_f \\cdot J_g$\nThis is why backpropagation in neural networks is just repeated matrix multiplication of Jacobians — the chain rule applied layer by layer.',
      },
      {
        type: 'warning',
        title: 'Numerator vs Denominator Layout',
        body: 'There are two conventions: numerator layout (gradient is a row vector) and denominator layout (gradient is a column vector). This course uses denominator layout — the gradient $\\nabla f$ is a column vector of the same shape as the input $\\mathbf{x}$. Be careful when reading ML papers which often switch conventions.',
      },
    ],
  },

  math: {
    prose: [
      '**Deriving the gradient of the quadratic form.** Let $f(\\mathbf{x}) = \\mathbf{x}^\\top A \\mathbf{x}$ where $A$ is $n \\times n$ symmetric. Writing $f = \\sum_{i,j} a_{ij} x_i x_j$, the partial derivative with respect to $x_k$ is $\\partial f / \\partial x_k = \\sum_j a_{kj} x_j + \\sum_i a_{ik} x_i = 2\\sum_j a_{kj} x_j$ (using $a_{kj} = a_{jk}$ for symmetry). In vector form: $\\nabla f = 2A\\mathbf{x}$.',
      '**The least squares normal equation from calculus.** The sum of squared residuals is $\\|A\\mathbf{x} - \\mathbf{b}\\|^2 = (A\\mathbf{x} - \\mathbf{b})^\\top(A\\mathbf{x} - \\mathbf{b})$. Expanding and differentiating: $\\nabla = 2A^\\top(A\\mathbf{x} - \\mathbf{b})$. Setting this to zero gives $A^\\top A \\mathbf{x} = A^\\top \\mathbf{b}$ — the normal equations you derived geometrically in Chapter 4.',
      '**The Jacobian as best linear approximation.** For $\\mathbf{f}: \\mathbb{R}^n \\to \\mathbb{R}^m$, the Jacobian $J$ satisfies $\\mathbf{f}(\\mathbf{x} + \\mathbf{h}) \\approx \\mathbf{f}(\\mathbf{x}) + J\\mathbf{h}$ for small $\\mathbf{h}$. The "derivative" of a vector function at a point is a matrix — the linear map that best approximates the local behavior of $\\mathbf{f}$.',
    ],
    callouts: [
      {
        type: 'theorem',
        title: 'Key Identities (Symmetric A)',
        body: '$\\nabla_\\mathbf{x}(\\mathbf{a}^\\top\\mathbf{x}) = \\mathbf{a}$\n$\\nabla_\\mathbf{x}(\\mathbf{x}^\\top A\\mathbf{x}) = 2A\\mathbf{x}$\n$\\nabla_\\mathbf{x}\\|A\\mathbf{x}-\\mathbf{b}\\|^2 = 2A^\\top(A\\mathbf{x}-\\mathbf{b})$',
      },
      {
        type: 'insight',
        title: 'Gradient Descent in One Line',
        body: 'Update rule: $\\mathbf{x}_{k+1} = \\mathbf{x}_k - \\alpha \\nabla f(\\mathbf{x}_k)$\nFor $f = \\|A\\mathbf{x} - \\mathbf{b}\\|^2$: $\\mathbf{x}_{k+1} = \\mathbf{x}_k - 2\\alpha A^\\top(A\\mathbf{x}_k - \\mathbf{b})$\nThis is exactly what neural networks do — backprop computes $\\nabla f$, then the optimizer steps against it.',
      },
    ],
    visualizations: [
      {
        id: 'PythonNotebook',
        title: 'Code: Gradients, Jacobians, and Hessians',
        mathBridge: 'Compute gradients via finite differences and verify against analytic formulas. For f(x) = x^T A x, the gradient is 2Ax. The Jacobian of a vector-valued function is a matrix of partial derivatives. NumPy does not have a built-in automatic differentiation — use finite differences or JAX/PyTorch for production.',
        caption: 'Numerical gradient verification and the quadratic form gradient formula.',
        initialProps: {
          initialCells: [
            {
              id: 1,
              cellTitle: 'Gradient via finite differences — verify analytic formula',
              prose: [
                'The finite difference approximation: ∂f/∂xᵢ ≈ [f(x + εeᵢ) - f(x)] / ε for small ε.',
                'Compare numerical gradient with the analytic result ∇f = 2Ax for f(x) = x^T A x.',
                'The contour plot shows WHY the gradient points uphill: the arrows are perpendicular to the level curves (contours of constant $f$) and point toward higher $f$ values. At the minimum (red dot), $\\nabla f = \\mathbf{0}$ — the arrows vanish there. Setting $2A\\mathbf{x} + \\mathbf{b} = \\mathbf{0}$ gives $\\mathbf{x}^* = -A^{-1}\\mathbf{b}/2$, which is exactly what `np.linalg.solve(2*A, -b)` computes. Gradient descent from any starting point follows $-\\nabla f$ and spirals into $\\mathbf{x}^*$ — the arrows in the plot point AWAY from $\\mathbf{x}^*$, so stepping against them navigates toward it.',
              ],
              code: `import numpy as np
import matplotlib.pyplot as plt

# Gradient of f(x) = x^T A x + b^T x
A = np.array([[3., 1.], [1., 2.]])  # symmetric positive definite
b = np.array([1., 2.])

# Gradient: nabla f = (A + A^T)x + b = 2Ax + b (since A symmetric)
def f(x): return x @ A @ x + b @ x
def grad_f(x): return 2 * A @ x + b

x0 = np.array([1.0, 0.5])
print(f"f(x0) = {f(x0):.4f}")
print(f"grad_f(x0) = {grad_f(x0)}")
print(f"grad_f at minimum (should be ~0): {grad_f(np.linalg.solve(2*A, -b))}")

# Plot contours and gradient field
fig, ax = plt.subplots(figsize=(6, 5))
xx, yy = np.meshgrid(np.linspace(-2, 2, 80), np.linspace(-2, 2, 80))
Z = np.array([f(np.array([x, y])) for x, y in zip(xx.ravel(), yy.ravel())]).reshape(xx.shape)
ax.contourf(xx, yy, Z, levels=20, cmap='RdYlGn_r', alpha=0.6)
ax.contour(xx, yy, Z, levels=10, colors='k', linewidths=0.5, alpha=0.5)

# Gradient arrows (downsampled grid)
xs = np.linspace(-1.5, 1.5, 8); ys = np.linspace(-1.5, 1.5, 8)
for xi in xs:
    for yi in ys:
        g = grad_f(np.array([xi, yi]))
        g = g / (np.linalg.norm(g) + 1e-6) * 0.25
        ax.annotate('', xy=[xi+g[0], yi+g[1]], xytext=[xi, yi],
                    arrowprops=dict(arrowstyle='->', color='steelblue', lw=0.8, alpha=0.7))

xmin = np.linalg.solve(2*A, -b)
ax.scatter(*xmin, color='red', s=80, zorder=5, label=f'minimum {xmin.round(2)}')
ax.set_title("f(x) = x^T A x + b^T x with gradient field", fontsize=11)
ax.set_xlabel('x1'); ax.set_ylabel('x2')
ax.legend(fontsize=9); ax.grid(True, alpha=0.3)
plt.tight_layout()
plt.show()`,
            },
            {
              id: 2,
              cellTitle: 'Jacobian of a vector-valued function',
              prose: [
                'The Jacobian J is an m×n matrix where J[i,j] = ∂f_i/∂x_j.',
                'For f(x) = Ax (linear), the Jacobian is just A itself — the "derivative" of a linear map is the map.',
                'The `numerical_jacobian` function above works for ANY differentiable function $f: \\mathbb{R}^n \\to \\mathbb{R}^m$ — it probes each input direction with $\\pm\\epsilon$ perturbations and measures how every output responds. This is how automatic differentiation libraries verify their analytical gradients. In engineering, this formula is used for error propagation: if inputs have covariance $\\Sigma$, the output covariance is approximately $J\\Sigma J^\\top$ — the Jacobian propagates uncertainty through any nonlinear function, which is the core operation in the Extended Kalman Filter.',
              ],
              code: `import numpy as np

def numerical_jacobian(f, x, eps=1e-6):
    """Numerical Jacobian of f: R^n -> R^m at x."""
    fx = f(x)
    m, n = len(fx), len(x)
    J = np.zeros((m, n))
    for j in range(n):
        e = np.zeros(n)
        e[j] = eps
        J[:, j] = (f(x + e) - f(x - e)) / (2 * eps)
    return J

# f(x) = A @ x: Jacobian should be A
A = np.array([[1., 2., 0.],
              [0., 3., 1.]])
f_linear = lambda x: A @ x

x0 = np.array([1., 0., -1.])
J_num = numerical_jacobian(f_linear, x0)
print("Numerical Jacobian of Ax:")
print(J_num.round(8))
print("\\nAnalytic Jacobian = A:")
print(A)
print("Match:", np.allclose(J_num, A))`,
            },
            {
              id: 3,
              cellTitle: 'Hessian and Newton\'s method for optimization',
              prose: [
                'Newton\'s method: x_new = x - H^{-1} @ grad. For quadratic f(x) = x^T A x - b^T x, H = 2A and the method converges in ONE step.',
                'For non-quadratic f, Newton\'s method converges quadratically (extremely fast near the minimum).',
                'The one-step convergence works because `H = 2*A` is constant — it does not depend on `x`. For any `x0`, `x0 - np.linalg.solve(H, grad_f(x0))` jumps directly to $\\mathbf{x}^*$ in a single linear solve. For a non-quadratic $f$, the Hessian changes at each step so Newton iterates, but near the minimum where $f \\approx$ quadratic, convergence is quadratic: the error squares each step ($10^{-2} \\to 10^{-4} \\to 10^{-8} \\to \\ldots$). The `np.linalg.solve(H, ...)` step costs $O(n^3)$ for an $n\\times n$ Hessian — that is why large-scale ML uses diagonal or low-rank Hessian approximations (e.g., Adam optimizer).',
              ],
              code: `import numpy as np

# Minimize f(x) = x^T A x - b^T x (quadratic)
# Analytic minimum: x* = (2A)^{-1} b = A^{-1} b / 2... wait
# Actually grad f = 2Ax - b = 0 → x* = A^{-1} b / 2
A = np.array([[4., 1.], [1., 3.]])
b = np.array([2., 1.])
f = lambda x: x @ A @ x - b @ x
grad_f = lambda x: 2 * A @ x - b
H = 2 * A   # Hessian of quadratic form (constant)

# Newton's method: one step because f is quadratic
x0 = np.array([5.0, 5.0])
x_star = x0 - np.linalg.solve(H, grad_f(x0))

print(f"Starting point: {x0}")
print(f"After 1 Newton step: {x_star.round(6)}")
print(f"Gradient at x*: {grad_f(x_star).round(10)}  (should be ≈ 0)")
print(f"f(x*) = {f(x_star):.6f}  (minimum value)")`,
            },
            {
              id: 4,
              cellTitle: 'Challenge: gradient descent on the least-squares objective',
              prose: [
                'Implement gradient descent on f(x) = ||Ax - b||^2 from scratch. The step size must satisfy alpha < 1/lambda_max(A^T A) for convergence — use np.linalg.eigvalsh to compute lambda_max and set alpha = 0.9/lambda_max. Each step is x = x - alpha * grad_f(x) where grad_f(x) = 2 * A.T @ (A @ x - b).',
                'Plot the loss on a semilog scale: the straight line confirms exponential convergence — a characteristic signature of gradient descent on a quadratic objective. Compare the final x to the exact least-squares solution from numpy\'s normal equations.',
                'The semilogy plot gives the convergence rate directly: if the loss decreases by factor $r$ each step, the log-loss decreases linearly by $\\log(r)$ per iteration. The theoretical rate is $r = (\\kappa-1)/(\\kappa+1)$ where $\\kappa$ = `np.linalg.cond(AtA)`. Compute it after the loop and compare to the actual plot slope. Also try `alpha = 1.05/lam_max` — the iterations diverge because the largest-eigenvalue mode amplifies rather than decays. The safe boundary $\\alpha < 1/\\lambda_{\\max}$ ensures every eigenvalue mode contracts each step — like a system of independent damped springs, each with its own decay rate.',
              ],
              code: `import numpy as np
import matplotlib.pyplot as plt

A = np.array([[4., 1.], [2., 3.], [1., 2.]])  # overdetermined 3x2
b = np.array([1., 2., 3.])

def f(x): return np.linalg.norm(A @ x - b) ** 2
def grad_f(x): return 2 * A.T @ (A @ x - b)

# Step size: must be < 1 / lambda_max(A^T A) for convergence
AtA = A.T @ A
lam_max = np.linalg.eigvalsh(AtA).max()
alpha = 0.9 / lam_max

x = np.zeros(2)
x_star = np.linalg.solve(AtA, A.T @ b)  # exact: normal equations

losses = [f(x)]
for _ in range(200):
    x = x - alpha * grad_f(x)
    losses.append(f(x))

print(f"GD solution:  {x.round(4)}")
print(f"Exact x*:     {x_star.round(4)}")
print(f"f(GD) = {f(x):.6f},  f(x*) = {f(x_star):.6f}")
print(f"alpha = {alpha:.4f}  (lambda_max = {lam_max:.2f})")

fig, ax = plt.subplots(figsize=(7, 4))
ax.semilogy(losses, color='steelblue', linewidth=2, label='GD loss')
ax.axhline(f(x_star), color='red', linestyle='--',
           label=f'optimal f(x*) = {f(x_star):.4f}')
ax.set_xlabel('Iteration')
ax.set_ylabel('||Ax - b||²  (log scale)')
ax.set_title('Gradient Descent on Least-Squares: Exponential Convergence')
ax.legend(); ax.grid(True, alpha=0.3)
plt.tight_layout()
plt.show()`,
            },
            {
              id: 5,
              cellTitle: 'Application: Ridge regression regularization path',
              prose: [
                'Ridge regression minimizes $f(\\mathbf{x}) = \\|A\\mathbf{x} - \\mathbf{b}\\|^2 + \\lambda\\|\\mathbf{x}\\|^2$. Setting the gradient $2(A^\\top A + \\lambda I)\\mathbf{x} - 2A^\\top\\mathbf{b} = \\mathbf{0}$ gives the closed-form solution $\\hat{\\mathbf{x}}_\\lambda = (A^\\top A + \\lambda I)^{-1}A^\\top\\mathbf{b}$. The $\\lambda I$ term adds $\\lambda$ to every eigenvalue of $A^\\top A$, making the solve `np.linalg.solve(A.T @ A + lam * np.eye(n), A.T @ b)` always numerically stable for any $\\lambda > 0$ — even when $A^\\top A$ is singular.',
                'The regularization path sweeps $\\lambda$ from $10^{-3}$ to $10^3$ and tracks two quantities. The left plot shows coefficient shrinkage: as $\\lambda$ grows, $\\hat{\\mathbf{x}}_\\lambda$ shrinks toward $\\mathbf{0}$ because the penalty term dominates the gradient and pulls every coordinate to zero. The right plot shows the bias-variance trade-off: larger $\\lambda$ reduces $\\|\\hat{\\mathbf{x}}\\|$ (variance) but increases $\\|A\\hat{\\mathbf{x}} - \\mathbf{b}\\|$ (bias). At $\\lambda = 0$, ridge equals OLS; at $\\lambda \\to \\infty$, $\\hat{\\mathbf{x}} \\to \\mathbf{0}$.',
                'The condition number of $(A^\\top A + \\lambda I)$ is $\\kappa = (\\lambda_{\\max}(A^\\top A) + \\lambda)/(\\lambda_{\\min}(A^\\top A) + \\lambda)$. When $A^\\top A$ is nearly singular ($\\lambda_{\\min} \\approx 0$), adding even a small $\\lambda$ stabilizes the condition dramatically. Compare `np.linalg.cond(A.T @ A)` to `np.linalg.cond(A.T @ A + 0.1 * np.eye(n))` at the bottom of the cell to see this regularization effect quantitatively.',
              ],
              code: `import numpy as np
import matplotlib.pyplot as plt

# Ridge regression: minimize ||Ax - b||^2 + lambda * ||x||^2
# Gradient = 2*(A.T @ A + lam*I) @ x - 2*A.T @ b  → solution below
np.random.seed(42)
m, n = 20, 15
A = np.random.randn(m, n)
x_true = np.random.randn(n)
b = A @ x_true + 0.5 * np.random.randn(m)

x_ols = np.linalg.lstsq(A, b, rcond=None)[0]

lambdas = np.logspace(-3, 3, 60)
norms, residuals = [], []
for lam in lambdas:
    x_r = np.linalg.solve(A.T @ A + lam * np.eye(n), A.T @ b)
    norms.append(np.linalg.norm(x_r))
    residuals.append(np.linalg.norm(A @ x_r - b))

fig, axes = plt.subplots(1, 2, figsize=(12, 4))
axes[0].semilogx(lambdas, norms, 'steelblue', linewidth=2)
axes[0].axhline(np.linalg.norm(x_ols), color='red', linestyle='--', label='OLS norm')
axes[0].set_xlabel('lambda'); axes[0].set_ylabel('||x_ridge||')
axes[0].set_title('Coefficient norm shrinks as lambda grows')
axes[0].legend(); axes[0].grid(True, alpha=0.3)

axes[1].semilogx(lambdas, residuals, 'orange', linewidth=2)
axes[1].axhline(np.linalg.norm(A @ x_ols - b), color='red', linestyle='--', label='OLS residual')
axes[1].set_xlabel('lambda'); axes[1].set_ylabel('||Ax - b||')
axes[1].set_title('Residual grows as regularization increases')
axes[1].legend(); axes[1].grid(True, alpha=0.3)
plt.tight_layout()
plt.show()

AtA = A.T @ A
print(f"cond(A.T @ A)         = {np.linalg.cond(AtA):.1f}")
print(f"cond(A.T @ A + 0.1*I) = {np.linalg.cond(AtA + 0.1*np.eye(n)):.1f}")`,
            },
          ]
        }
      },
    ],
  },

  rigor: {
    prose: [
      '**Fréchet derivative — the general framework.** The gradient is a special case of the Fréchet derivative. A function $f: V \\to W$ between normed spaces is Fréchet differentiable at $\\mathbf{x}_0$ if there exists a bounded linear map $Df_{\\mathbf{x}_0}: V \\to W$ such that $\\lim_{\\|\\mathbf{h}\\| \\to 0} \\frac{\\|f(\\mathbf{x}_0 + \\mathbf{h}) - f(\\mathbf{x}_0) - Df_{\\mathbf{x}_0}(\\mathbf{h})\\|}{\\|\\mathbf{h}\\|} = 0$. For $f: \\mathbb{R}^n \\to \\mathbb{R}$, $Df_{\\mathbf{x}_0}$ is represented by $\\nabla f(\\mathbf{x}_0)^\\top$ — a row vector acting on the displacement $\\mathbf{h}$.',
      '**Symmetry of the Hessian — Schwarz\'s theorem.** If the second partial derivatives of $f$ are continuous in a neighborhood of $\\mathbf{x}_0$, then $\\partial^2 f / \\partial x_i \\partial x_j = \\partial^2 f / \\partial x_j \\partial x_i$ for all $i, j$. This makes $H$ symmetric. By the Spectral Theorem, symmetric matrices have real eigenvalues and orthogonal eigenvectors — so the principal curvatures of a smooth function are always real, and the directions of maximum/minimum curvature are orthogonal.',
      '**Taylor expansion and Newton\'s method.** The second-order Taylor expansion of $f: \\mathbb{R}^n \\to \\mathbb{R}$ at $\\mathbf{x}_0$ is $f(\\mathbf{x}_0 + \\mathbf{h}) \\approx f(\\mathbf{x}_0) + \\nabla f(\\mathbf{x}_0)^\\top \\mathbf{h} + \\frac{1}{2}\\mathbf{h}^\\top H(\\mathbf{x}_0) \\mathbf{h}$. Newton\'s method minimizes this quadratic approximation exactly at each step: differentiating and setting to zero gives $H(\\mathbf{x}_0)\\mathbf{h} = -\\nabla f(\\mathbf{x}_0)$, so the Newton step is $\\mathbf{x}_1 = \\mathbf{x}_0 - H^{-1}\\nabla f$. For exactly quadratic $f$, Newton\'s method converges in one step.',
      '**The chain rule as matrix multiplication.** If $\\mathbf{h}(\\mathbf{x}) = \\mathbf{f}(\\mathbf{g}(\\mathbf{x}))$ where $\\mathbf{g}: \\mathbb{R}^p \\to \\mathbb{R}^n$ and $\\mathbf{f}: \\mathbb{R}^n \\to \\mathbb{R}^m$, then the Jacobian of the composition is $J_h = J_f \\cdot J_g$ — a product of matrices. The dimensions work out: $J_f$ is $m \\times n$, $J_g$ is $n \\times p$, and $J_h$ is $m \\times p$. Neural network backpropagation is literally this: the loss gradient propagates backwards through layers via repeated Jacobian matrix multiplication.',
    ],
    callouts: [
      {
        type: 'theorem',
        title: 'Second Derivative Test (Multivariable)',
        body: 'At a critical point $\\nabla f(\\mathbf{x}_0) = \\mathbf{0}$, examine eigenvalues of $H(\\mathbf{x}_0)$:\n• All eigenvalues $> 0$ ($H$ positive definite) → strict local **minimum**\n• All eigenvalues $< 0$ ($H$ negative definite) → strict local **maximum**\n• Mixed signs ($H$ indefinite) → **saddle point**\n• Any eigenvalue $= 0$ ($H$ singular) → test **inconclusive**',
      },
      {
        type: 'theorem',
        title: 'Gradient of a Quadratic Form — Proof',
        body: 'Let $f(\\mathbf{x}) = \\mathbf{x}^\\top A \\mathbf{x}$ with $A$ symmetric. Writing $f = \\sum_{i,j} a_{ij}x_ix_j$ and differentiating with respect to $x_k$:\n\n$\\frac{\\partial f}{\\partial x_k} = \\sum_j a_{kj}x_j + \\sum_i a_{ik}x_i = 2\\sum_j a_{kj}x_j$ (since $a_{kj} = a_{jk}$)\n\nIn vector form: $\\nabla f = 2A\\mathbf{x}$. Therefore the Hessian is $H = 2A$ (constant).',
      },
      {
        type: 'insight',
        title: 'Convergence Rate of Gradient Descent',
        body: 'For $f(\\mathbf{x}) = \\mathbf{x}^\\top A \\mathbf{x} - \\mathbf{b}^\\top\\mathbf{x}$ with $A$ symmetric positive definite:\n• Gradient descent step size $\\alpha < 1/\\lambda_{\\max}(A)$ guarantees convergence\n• Optimal step: $\\alpha^* = 2/(\\lambda_{\\min} + \\lambda_{\\max})$\n• Convergence rate: $r = (\\kappa - 1)/(\\kappa + 1)$ where $\\kappa = \\lambda_{\\max}/\\lambda_{\\min}$ is the **condition number**\n• Ill-conditioned matrices ($\\kappa \\gg 1$) make gradient descent crawl; Newton\'s method is immune to conditioning.',
      },
    ],
    visualizations: [],
  },

  examples: [
    {
      id: 'la2-009-ex1',
      title: 'Gradient of a Quadratic Form at a Point',
      problem: 'Let $f(\\mathbf{x}) = \\mathbf{x}^\\top A \\mathbf{x}$ where $A = \\begin{bmatrix}2&1\\\\1&3\\end{bmatrix}$. Compute $\\nabla f$ symbolically and evaluate at $\\mathbf{x}_0 = \\begin{bmatrix}1\\\\0\\end{bmatrix}$.',
      steps: [
        {
          expression: 'f(\\mathbf{x}) = 2x_1^2 + 2x_1x_2 + 3x_2^2',
          annotation: 'Expand $\\mathbf{x}^\\top A \\mathbf{x} = a_{11}x_1^2 + (a_{12}+a_{21})x_1x_2 + a_{22}x_2^2$. Since $a_{12} = a_{21} = 1$, the cross term is $2x_1x_2$.',
          strategyTitle: 'Expand the quadratic form as a polynomial',
          checkpoint: 'Can you expand x^T A x by hand for this 2×2 case?',
          hints: ['$\\mathbf{x}^\\top A \\mathbf{x} = [x_1,x_2]\\begin{bmatrix}2&1\\\\1&3\\end{bmatrix}\\begin{bmatrix}x_1\\\\x_2\\end{bmatrix} = [x_1,x_2]\\begin{bmatrix}2x_1+x_2\\\\x_1+3x_2\\end{bmatrix} = 2x_1^2 + x_1x_2 + x_1x_2 + 3x_2^2$.'],
        },
        {
          expression: '\\frac{\\partial f}{\\partial x_1} = 4x_1 + 2x_2 \\qquad \\frac{\\partial f}{\\partial x_2} = 2x_1 + 6x_2',
          annotation: 'Differentiate term by term. The cross term $2x_1x_2$ contributes $2x_2$ to $\\partial/\\partial x_1$ and $2x_1$ to $\\partial/\\partial x_2$.',
          strategyTitle: 'Compute each partial derivative',
          checkpoint: '',
          hints: [],
        },
        {
          expression: '\\nabla f = \\begin{bmatrix}4x_1 + 2x_2\\\\2x_1 + 6x_2\\end{bmatrix} = 2\\begin{bmatrix}2&1\\\\1&3\\end{bmatrix}\\begin{bmatrix}x_1\\\\x_2\\end{bmatrix} = 2A\\mathbf{x}',
          annotation: 'Recognize the pattern: the partial derivatives exactly form $2A\\mathbf{x}$. This confirms the formula $\\nabla(\\mathbf{x}^\\top A \\mathbf{x}) = 2A\\mathbf{x}$ for symmetric $A$.',
          strategyTitle: 'Assemble the gradient and recognize the formula',
          checkpoint: '',
          hints: [],
        },
        {
          expression: '\\nabla f\\big|_{\\mathbf{x}_0} = 2A\\mathbf{x}_0 = 2\\begin{bmatrix}2&1\\\\1&3\\end{bmatrix}\\begin{bmatrix}1\\\\0\\end{bmatrix} = 2\\begin{bmatrix}2\\\\1\\end{bmatrix} = \\begin{bmatrix}4\\\\2\\end{bmatrix}',
          annotation: 'Evaluate at $\\mathbf{x}_0 = [1,0]^\\top$. Gradient descent from $\\mathbf{x}_0$ would step in the direction $-[4,2]^\\top$.',
          strategyTitle: 'Evaluate numerically',
          checkpoint: 'Does the Hessian of f equal 2A = [[4,2],[2,6]]?',
          hints: ['Yes. For $f = \\mathbf{x}^\\top A \\mathbf{x}$ with symmetric $A$, the Hessian is always $2A$ (a constant matrix, independent of $\\mathbf{x}$).'],
        },
      ],
      conclusion: 'The formula $\\nabla(\\mathbf{x}^\\top A \\mathbf{x}) = 2A\\mathbf{x}$ is confirmed by direct calculation. The Hessian $H = 2A$ is constant — the quadratic form curves the same way everywhere. This appears in least squares, ridge regression, and PCA.',
    },
    {
      id: 'la2-009-ex2',
      title: 'Gradient of the Least-Squares Objective',
      problem: 'Show that $\\nabla_\\mathbf{x} \\|A\\mathbf{x} - \\mathbf{b}\\|^2 = 2A^\\top(A\\mathbf{x} - \\mathbf{b})$. Use this to derive the normal equations.',
      steps: [
        {
          expression: '\\|A\\mathbf{x} - \\mathbf{b}\\|^2 = (A\\mathbf{x} - \\mathbf{b})^\\top(A\\mathbf{x} - \\mathbf{b})',
          annotation: 'The squared norm of a vector $\\mathbf{v}$ is $\\mathbf{v}^\\top\\mathbf{v}$. Let $\\mathbf{v} = A\\mathbf{x} - \\mathbf{b}$.',
          strategyTitle: 'Write the squared norm as a dot product',
          checkpoint: '',
          hints: [],
        },
        {
          expression: '= \\mathbf{x}^\\top A^\\top A\\mathbf{x} - 2\\mathbf{b}^\\top A\\mathbf{x} + \\mathbf{b}^\\top\\mathbf{b}',
          annotation: 'Expand: $(A\\mathbf{x})^\\top(A\\mathbf{x}) - 2\\mathbf{b}^\\top(A\\mathbf{x}) + \\mathbf{b}^\\top\\mathbf{b}$. Note $(A\\mathbf{x})^\\top = \\mathbf{x}^\\top A^\\top$ and $\\mathbf{b}^\\top\\mathbf{b}$ is constant.',
          strategyTitle: 'Expand the product',
          checkpoint: 'Why is the cross term −2b^T Ax (not −b^T Ax − (Ax)^T b)?',
          hints: ['$(\\mathbf{b}^\\top A\\mathbf{x})$ is a scalar, so $(\\mathbf{b}^\\top A\\mathbf{x})^\\top = \\mathbf{b}^\\top A\\mathbf{x}$ — the two cross terms are equal, giving factor 2.'],
        },
        {
          expression: '\\nabla_\\mathbf{x}[\\mathbf{x}^\\top A^\\top A\\mathbf{x}] = 2A^\\top A\\mathbf{x}, \\quad \\nabla_\\mathbf{x}[-2\\mathbf{b}^\\top A\\mathbf{x}] = -2A^\\top\\mathbf{b}',
          annotation: 'Differentiate each term: $\\mathbf{x}^\\top(A^\\top A)\\mathbf{x}$ is a quadratic form with symmetric matrix $A^\\top A$, giving gradient $2A^\\top A\\mathbf{x}$. The term $-2\\mathbf{b}^\\top A\\mathbf{x} = -2(A^\\top\\mathbf{b})^\\top\\mathbf{x}$ is linear with gradient $-2A^\\top\\mathbf{b}$.',
          strategyTitle: 'Apply the gradient rules term by term',
          checkpoint: '',
          hints: [],
        },
        {
          expression: '\\nabla f = 2A^\\top A\\mathbf{x} - 2A^\\top\\mathbf{b} = 2A^\\top(A\\mathbf{x} - \\mathbf{b})',
          annotation: 'Combine terms and factor out $2A^\\top$.',
          strategyTitle: 'Combine and factor',
          checkpoint: '',
          hints: [],
        },
        {
          expression: '\\nabla f = \\mathbf{0} \\implies A^\\top A\\mathbf{x} = A^\\top\\mathbf{b} \\quad \\text{(Normal equations)}',
          annotation: 'Setting the gradient to zero gives the normal equations. Any minimizer of the least-squares objective satisfies this linear system. If $A$ has full column rank, $A^\\top A$ is invertible and the unique solution is $\\hat{\\mathbf{x}} = (A^\\top A)^{-1}A^\\top\\mathbf{b}$.',
          strategyTitle: 'Set gradient to zero → normal equations',
          checkpoint: 'Why is A^T A always symmetric? (Hint: transpose rules)',
          hints: ['$(A^\\top A)^\\top = A^\\top(A^\\top)^\\top = A^\\top A$. It equals its own transpose — always symmetric, always positive semidefinite.'],
        },
      ],
      conclusion: 'The gradient of $\\|A\\mathbf{x} - \\mathbf{b}\\|^2$ is $2A^\\top(A\\mathbf{x} - \\mathbf{b})$. Setting this to zero is the calculus condition for a minimum, and it recovers the same normal equations you derive geometrically (orthogonality of the residual). Calculus and geometry agree.',
    },
    {
      id: 'la2-009-ex3',
      title: 'Jacobian of a Nonlinear Vector Function',
      problem: 'Find the Jacobian of $\\mathbf{f}(x_1, x_2) = \\begin{bmatrix}x_1^2 + x_2 \\\\ x_1 x_2\\end{bmatrix}$ and evaluate it at $\\mathbf{x}_0 = \\begin{bmatrix}2\\\\3\\end{bmatrix}$. Use the Jacobian to linearly approximate $\\mathbf{f}(2.1, 3)$.',
      steps: [
        {
          expression: 'J = \\begin{bmatrix}\\partial f_1/\\partial x_1 & \\partial f_1/\\partial x_2 \\\\ \\partial f_2/\\partial x_1 & \\partial f_2/\\partial x_2\\end{bmatrix} = \\begin{bmatrix}2x_1 & 1 \\\\ x_2 & x_1\\end{bmatrix}',
          annotation: 'Row $i$ of the Jacobian contains the partial derivatives of output $f_i$ with respect to each input. $J_{ij} = \\partial f_i / \\partial x_j$.',
          strategyTitle: 'Compute all four partial derivatives',
          checkpoint: 'What is ∂f₁/∂x₁? (f₁ = x₁² + x₂)',
          hints: ['$\\partial(x_1 x_2)/\\partial x_1 = x_2$ (treat $x_2$ as a constant).'],
        },
        {
          expression: 'J(\\mathbf{x}_0) = \\begin{bmatrix}2(2) & 1 \\\\ 3 & 2\\end{bmatrix} = \\begin{bmatrix}4 & 1 \\\\ 3 & 2\\end{bmatrix}',
          annotation: 'Substitute $\\mathbf{x}_0 = [2,3]^\\top$. The Jacobian is the matrix of the best linear approximation to $\\mathbf{f}$ at this specific point.',
          strategyTitle: 'Evaluate the Jacobian at x₀',
          checkpoint: '',
          hints: [],
        },
        {
          expression: '\\mathbf{f}(\\mathbf{x}_0) = \\begin{bmatrix}2^2+3\\\\2 \\cdot 3\\end{bmatrix} = \\begin{bmatrix}7\\\\6\\end{bmatrix}',
          annotation: 'Compute the exact function value at the base point.',
          strategyTitle: 'Evaluate f at x₀',
          checkpoint: '',
          hints: [],
        },
        {
          expression: '\\mathbf{f}(2.1, 3) \\approx \\mathbf{f}(\\mathbf{x}_0) + J(\\mathbf{x}_0)\\Delta\\mathbf{x} = \\begin{bmatrix}7\\\\6\\end{bmatrix} + \\begin{bmatrix}4&1\\\\3&2\\end{bmatrix}\\begin{bmatrix}0.1\\\\0\\end{bmatrix} = \\begin{bmatrix}7.4\\\\6.3\\end{bmatrix}',
          annotation: '$\\Delta\\mathbf{x} = [0.1, 0]^\\top$. The linear approximation predicts $f_1 \\approx 7.4$ and $f_2 \\approx 6.3$.',
          strategyTitle: 'Apply linear approximation f(x₀ + Δx) ≈ f(x₀) + J·Δx',
          checkpoint: 'Verify: exact value of f(2.1, 3) is [(2.1)²+3, 2.1·3] = [7.41, 6.3]. How accurate is the approximation?',
          hints: ['Exact: $[7.41, 6.3]$. Predicted: $[7.4, 6.3]$. Error in $f_1$: $0.01$ — the $0.1^2$ quadratic term we dropped. The Jacobian captures the first-order (linear) change perfectly.'],
        },
      ],
      conclusion: 'The Jacobian is the matrix of the best local linear approximation to a vector function. It is evaluated at a point — different points give different Jacobians (unlike for linear maps, where $J = A$ everywhere). In robot kinematics, the Jacobian maps joint velocities to end-effector velocities and is re-evaluated at every time step.',
    },
  ],

  // ── Walkthroughs ───────────────────────────────────────────────────────────
  walkthroughs: [
    {
      id: 'wt-la2-009-quadratic-gradient',
      title: 'Gradient of a Quadratic Form $\\mathbf{x}^\\top A \\mathbf{x}$',
      prereqs: ['Partial derivatives', 'Matrix-vector multiplication', 'Symmetric matrices'],
      problem: 'Find the gradient of $f(\\mathbf{x}) = \\mathbf{x}^\\top A \\mathbf{x}$ where $A = \\begin{bmatrix}2&1\\\\1&3\\end{bmatrix}$ and $\\mathbf{x} = [x_1, x_2]^\\top$.',
      steps: [
        {
          label: 'Expand the quadratic form into a scalar polynomial',
          strategy: 'Write out the sum explicitly before differentiating — it reveals the structure.',
          explanation: '$\\mathbf{x}^\\top A \\mathbf{x} = [x_1,x_2]\\begin{bmatrix}2&1\\\\1&3\\end{bmatrix}\\begin{bmatrix}x_1\\\\x_2\\end{bmatrix} = [x_1,x_2]\\begin{bmatrix}2x_1+x_2\\\\x_1+3x_2\\end{bmatrix} = 2x_1^2 + x_1x_2 + x_1x_2 + 3x_2^2 = 2x_1^2+2x_1x_2+3x_2^2$.',
          math: 'f = 2x_1^2 + 2x_1x_2 + 3x_2^2',
        },
        {
          label: 'Compute $\\partial f/\\partial x_1$',
          strategy: 'Differentiate with respect to one variable, treating the other as a constant.',
          explanation: '$\\partial f/\\partial x_1 = 4x_1 + 2x_2$.',
          math: '\\frac{\\partial f}{\\partial x_1} = 4x_1 + 2x_2',
        },
        {
          label: 'Compute $\\partial f/\\partial x_2$',
          strategy: 'Now differentiate with respect to $x_2$.',
          explanation: '$\\partial f/\\partial x_2 = 2x_1 + 6x_2$.',
          math: '\\frac{\\partial f}{\\partial x_2} = 2x_1 + 6x_2',
        },
        {
          label: 'Assemble the gradient vector and recognize the pattern',
          strategy: 'The gradient is the vector of partial derivatives.',
          explanation: '$\\nabla f = [4x_1+2x_2,\\; 2x_1+6x_2]^\\top = \\begin{bmatrix}4&2\\\\2&6\\end{bmatrix}\\mathbf{x} = 2A\\mathbf{x}$ (since $A$ is symmetric, $A=A^\\top$, and $\\nabla_\\mathbf{x}(\\mathbf{x}^\\top A\\mathbf{x}) = 2A\\mathbf{x}$).',
          math: '\\nabla f = 2A\\mathbf{x} = 2\\begin{bmatrix}2&1\\\\1&3\\end{bmatrix}\\mathbf{x}',
          gotcha: 'The formula $\\nabla(\\mathbf{x}^\\top A\\mathbf{x}) = 2A\\mathbf{x}$ requires $A$ to be symmetric. For non-symmetric $A$, the formula is $(A+A^\\top)\\mathbf{x}$.',
        },
        {
          label: 'Connect to optimization: gradient = 0 finds the minimum',
          strategy: 'When $A$ is positive definite, $\\nabla f = 0$ has a unique solution at the global minimum.',
          explanation: '$2A\\mathbf{x} = \\mathbf{0}$ has the unique solution $\\mathbf{x} = \\mathbf{0}$ when $A$ is invertible. Since $A$ is positive definite (eigenvalues $>0$, $\\det=5>0$), the quadratic form has a global minimum at the origin.',
          math: '\\nabla f = \\mathbf{0} \\implies \\mathbf{x} = \\mathbf{0} \\text{ (global min, since $A$ is PD)}',
        },
      ],
    },
    {
      id: 'wt-la2-009-jacobian',
      title: 'The Jacobian — Linearizing a Vector Function',
      prereqs: ['Partial derivatives', 'Matrix-vector multiplication'],
      problem: 'Find the Jacobian of $\\mathbf{f}(x, y) = \\begin{bmatrix}x^2 + y \\\\ xy + 2y^2\\end{bmatrix}$ at the point $(1, 1)$.',
      steps: [
        {
          label: 'Set up the Jacobian matrix structure',
          strategy: 'The Jacobian is an $m\\times n$ matrix where entry $(i,j)$ is $\\partial f_i/\\partial x_j$.',
          explanation: '$\\mathbf{f}$ maps $\\mathbb{R}^2 \\to \\mathbb{R}^2$, so the Jacobian is $2\\times 2$. Row $i$ contains all partial derivatives of component $f_i$.',
          math: 'J = \\begin{bmatrix}\\partial f_1/\\partial x & \\partial f_1/\\partial y\\\\ \\partial f_2/\\partial x & \\partial f_2/\\partial y\\end{bmatrix}',
        },
        {
          label: 'Compute partial derivatives of $f_1 = x^2 + y$',
          strategy: 'Differentiate each component function with respect to each input variable.',
          explanation: '$\\partial f_1/\\partial x = 2x$. $\\partial f_1/\\partial y = 1$.',
          math: '\\nabla f_1 = [2x,\\; 1]',
        },
        {
          label: 'Compute partial derivatives of $f_2 = xy + 2y^2$',
          strategy: 'Same process for the second output component.',
          explanation: '$\\partial f_2/\\partial x = y$. $\\partial f_2/\\partial y = x + 4y$.',
          math: '\\nabla f_2 = [y,\\; x+4y]',
        },
        {
          label: 'Assemble the Jacobian and evaluate at $(1,1)$',
          strategy: 'Stack the gradient rows, then substitute the specific point.',
          explanation: 'General Jacobian: $J(x,y) = \\begin{bmatrix}2x&1\\\\y&x+4y\\end{bmatrix}$. At $(1,1)$: $J(1,1) = \\begin{bmatrix}2&1\\\\1&5\\end{bmatrix}$.',
          math: 'J(1,1) = \\begin{bmatrix}2&1\\\\1&5\\end{bmatrix}',
        },
        {
          label: 'Interpret: the Jacobian IS the best linear approximation at the point',
          strategy: 'Near $(1,1)$, the nonlinear function $\\mathbf{f}$ behaves like the linear function $J(1,1)\\Delta\\mathbf{x}$.',
          explanation: 'A small perturbation $[\\Delta x, \\Delta y]^\\top$ near $(1,1)$ produces the approximate output change $J(1,1)[\\Delta x, \\Delta y]^\\top = [2\\Delta x + \\Delta y, \\Delta x + 5\\Delta y]^\\top$. In robotics: the Jacobian at a joint configuration tells you how joint velocity maps to end-effector velocity.',
          math: '\\mathbf{f}(\\mathbf{x}_0 + \\Delta\\mathbf{x}) \\approx \\mathbf{f}(\\mathbf{x}_0) + J(\\mathbf{x}_0)\\Delta\\mathbf{x}',
        },
      ],
    },
  ],

  challenges: [
    {
      id: 'la2-009-ch1',
      difficulty: 'easy',
      problem: 'Compute $\\nabla_\\mathbf{x} f$ for $f(\\mathbf{x}) = \\mathbf{c}^\\top\\mathbf{x} + 5$ where $\\mathbf{c} = [1, -2, 4]^\\top$. What is the gradient at $\\mathbf{x} = [0, 0, 0]^\\top$?',
      hint: 'A linear function $\\mathbf{c}^\\top\\mathbf{x} = c_1x_1 + c_2x_2 + c_3x_3$. The constant $+5$ vanishes under differentiation.',
      walkthrough: [
        { expression: 'f(\\mathbf{x}) = c_1x_1 + c_2x_2 + c_3x_3 + 5', annotation: 'Write the linear function component-wise.' },
        { expression: '\\nabla f = \\begin{bmatrix}\\partial f/\\partial x_1\\\\\\partial f/\\partial x_2\\\\\\partial f/\\partial x_3\\end{bmatrix} = \\begin{bmatrix}c_1\\\\c_2\\\\c_3\\end{bmatrix} = \\mathbf{c}', annotation: 'Each partial derivative picks out one component of $\\mathbf{c}$. The constant disappears.' },
        { expression: '\\nabla f\\big|_{\\mathbf{x}=\\mathbf{0}} = \\mathbf{c} = [1,-2,4]^\\top', annotation: 'The gradient of a linear function is constant everywhere — it does not depend on $\\mathbf{x}$.' },
      ],
      answer: '$\\nabla f = \\mathbf{c} = [1,-2,4]^\\top$ everywhere, including at the origin.',
    },
    {
      id: 'la2-009-ch2',
      difficulty: 'medium',
      problem: 'The ridge regression loss is $f(\\mathbf{x}) = \\|A\\mathbf{x} - \\mathbf{b}\\|^2 + \\lambda\\|\\mathbf{x}\\|^2$. (a) Find $\\nabla f$. (b) Find the minimizer $\\hat{\\mathbf{x}}$. (c) What does $\\lambda \\to 0$ and $\\lambda \\to \\infty$ give?',
      hint: 'Use linearity of the gradient: differentiate $\\|A\\mathbf{x} - \\mathbf{b}\\|^2$ (which you computed in Example 2) and $\\lambda\\|\\mathbf{x}\\|^2 = \\lambda\\mathbf{x}^\\top I\\mathbf{x}$ separately, then add.',
      walkthrough: [
        { expression: '\\nabla\\|A\\mathbf{x}-\\mathbf{b}\\|^2 = 2A^\\top(A\\mathbf{x}-\\mathbf{b})', annotation: 'From Example 2.' },
        { expression: '\\nabla(\\lambda\\|\\mathbf{x}\\|^2) = 2\\lambda I\\mathbf{x} = 2\\lambda\\mathbf{x}', annotation: 'Quadratic form with $A = \\lambda I$; gradient is $2\\lambda\\mathbf{x}$.' },
        { expression: '\\nabla f = 2A^\\top(A\\mathbf{x}-\\mathbf{b}) + 2\\lambda\\mathbf{x} = 2(A^\\top A + \\lambda I)\\mathbf{x} - 2A^\\top\\mathbf{b}', annotation: 'Combine and factor.' },
        { expression: '\\hat{\\mathbf{x}} = (A^\\top A + \\lambda I)^{-1}A^\\top\\mathbf{b}', annotation: 'Set $\\nabla f = \\mathbf{0}$ and solve. $A^\\top A + \\lambda I$ is always invertible for $\\lambda > 0$ since all eigenvalues are $\\geq \\lambda > 0$.' },
        { expression: '\\lambda \\to 0: \\hat{\\mathbf{x}} \\to (A^\\top A)^{-1}A^\\top\\mathbf{b} \\text{ (OLS)}; \\quad \\lambda \\to \\infty: \\hat{\\mathbf{x}} \\to \\mathbf{0}', annotation: 'As $\\lambda$ grows, the penalty dominates and shrinks all coefficients toward zero.' },
      ],
      answer: '$\\nabla f = 2(A^\\top A + \\lambda I)\\mathbf{x} - 2A^\\top\\mathbf{b}$; minimizer $\\hat{\\mathbf{x}} = (A^\\top A + \\lambda I)^{-1}A^\\top\\mathbf{b}$.',
    },
    {
      id: 'la2-009-ch3',
      difficulty: 'hard',
      problem: 'A neural network applies $\\mathbf{f}(\\mathbf{x}) = \\sigma(W\\mathbf{x} + \\mathbf{b})$ where $\\sigma$ is applied elementwise. The loss is $L = \\frac{1}{2}\\|\\mathbf{f}(\\mathbf{x}) - \\mathbf{y}\\|^2$. (a) Write the Jacobian $J_f = \\partial\\mathbf{f}/\\partial\\mathbf{x}$. (b) Apply the chain rule to find $\\partial L/\\partial \\mathbf{x}$.',
      hint: 'Let $\\mathbf{z} = W\\mathbf{x} + \\mathbf{b}$. Then $\\mathbf{f} = \\sigma(\\mathbf{z})$. The Jacobian of elementwise $\\sigma$ with respect to $\\mathbf{z}$ is $\\text{diag}(\\sigma\'(z_1), \\ldots, \\sigma\'(z_n))$. The Jacobian of $\\mathbf{z} = W\\mathbf{x}+\\mathbf{b}$ with respect to $\\mathbf{x}$ is $W$.',
      walkthrough: [
        { expression: 'J_{\\mathbf{z}/\\mathbf{x}} = W, \\qquad J_{\\mathbf{f}/\\mathbf{z}} = \\text{diag}(\\sigma\'(z_1), \\ldots, \\sigma\'(z_n)) \\equiv D_\\sigma', annotation: 'The Jacobian of $W\\mathbf{x}+\\mathbf{b}$ w.r.t. $\\mathbf{x}$ is $W$. The Jacobian of elementwise $\\sigma(\\mathbf{z})$ is a diagonal matrix of derivatives.' },
        { expression: 'J_f = J_{\\mathbf{f}/\\mathbf{x}} = J_{\\mathbf{f}/\\mathbf{z}} \\cdot J_{\\mathbf{z}/\\mathbf{x}} = D_\\sigma W', annotation: 'Chain rule: Jacobian of composition = product of Jacobians.' },
        { expression: '\\frac{\\partial L}{\\partial \\mathbf{x}} = J_f^\\top \\nabla_{\\mathbf{f}} L = W^\\top D_\\sigma (\\mathbf{f} - \\mathbf{y})', annotation: 'The gradient of a scalar $L$ with respect to input $\\mathbf{x}$ via vector $\\mathbf{f}$ is $J_f^\\top \\nabla_{\\mathbf{f}} L$. Here $\\nabla_{\\mathbf{f}} L = \\mathbf{f} - \\mathbf{y}$. This is the **backpropagation** formula for one layer.' },
      ],
      answer: '$J_f = D_\\sigma W$ (Jacobian); $\\partial L/\\partial \\mathbf{x} = W^\\top D_\\sigma (\\mathbf{f}(\\mathbf{x}) - \\mathbf{y})$ (gradient). The transpose $W^\\top$ sends the error signal backwards through the weight matrix.',
    },
  ],

  semantics: {
    core: [
      { symbol: '\\nabla f(\\mathbf{x}) \\in \\mathbb{R}^n', meaning: 'Gradient: column vector of all partial derivatives of a scalar function $f: \\mathbb{R}^n \\to \\mathbb{R}$. Points in the direction of steepest ascent. Same shape as $\\mathbf{x}$.' },
      { symbol: 'J_f = [\\partial f_i/\\partial x_j] \\in \\mathbb{R}^{m \\times n}', meaning: 'Jacobian: $m \\times n$ matrix of all partial derivatives of a vector function $\\mathbf{f}: \\mathbb{R}^n \\to \\mathbb{R}^m$. Row $i$ is the gradient of $f_i$. The best linear approximation to $\\mathbf{f}$ at a point.' },
      { symbol: 'H_{ij} = \\partial^2 f/\\partial x_i \\partial x_j \\in \\mathbb{R}^{n \\times n}', meaning: 'Hessian: $n \\times n$ matrix of second partial derivatives of a scalar $f: \\mathbb{R}^n \\to \\mathbb{R}$. Always symmetric (by Schwarz). Eigenvalues are principal curvatures.' },
      { symbol: '\\nabla(\\mathbf{x}^\\top A\\mathbf{x}) = 2A\\mathbf{x}', meaning: 'Gradient of a quadratic form with symmetric $A$. The Hessian is $2A$ (constant). This is the single most important identity in applied matrix calculus.' },
      { symbol: '\\nabla\\|A\\mathbf{x}-\\mathbf{b}\\|^2 = 2A^\\top(A\\mathbf{x}-\\mathbf{b})', meaning: 'Gradient of the least-squares objective. Setting this to zero gives the normal equations $A^\\top A\\mathbf{x} = A^\\top\\mathbf{b}$.' },
    ],
    rulesOfThumb: [
      'Gradient shape = input shape. Jacobian shape = (output dim) × (input dim).',
      'The gradient of a constant is zero; of a linear function $\\mathbf{a}^\\top\\mathbf{x}$ is $\\mathbf{a}$; of $\\mathbf{x}^\\top A\\mathbf{x}$ is $2A\\mathbf{x}$.',
      'Hessian = 2A for quadratic forms. If $H$ is positive definite at a critical point → minimum.',
      'Chain rule for vector functions: $J_{h} = J_f \\cdot J_g$. This is backpropagation.',
      'To find a minimum, set $\\nabla f = \\mathbf{0}$ and check $H$ is positive definite.',
    ],
  },

  spiral: {
    recoveryPoints: [
      { lessonId: 'la2-007', label: 'Special Matrices', note: 'The Hessian is always symmetric. Review why symmetric matrices have real eigenvalues and an orthonormal eigenbasis (Spectral Theorem) — this underlies the second derivative test.' },
      { lessonId: 'la2-005', label: 'Determinants', note: 'The Jacobian determinant (det of the Jacobian) measures local volume scaling. It appears in change-of-variables for multivariable integrals and in the Inverse Function Theorem.' },
    ],
    futureLinks: [
      { lessonId: 'la4-003', label: 'Least Squares via Projection', note: 'The normal equations $A^\\top A\\mathbf{x} = A^\\top\\mathbf{b}$ arise here from the gradient condition. In Chapter 4 you will derive the same equations geometrically via orthogonal projection.' },
      { lessonId: 'la3-001', label: 'Eigenvalues', note: 'The second derivative test for multivariable functions checks whether all eigenvalues of $H$ have the same sign. Eigenvalues are defined and computed in Chapter 3.' },
      { lessonId: 'la9-001', label: 'Singular Value Decomposition', note: 'The SVD of $A$ diagonalizes $A^\\top A$, revealing its eigenvalues (squared singular values). These eigenvalues determine how fast gradient descent converges on $\\|A\\mathbf{x}-\\mathbf{b}\\|^2$.' },
    ],
  },

  mentalModel: [
    'Gradient = the derivative of a scalar function; it is a column vector the same size as the input.',
    'Jacobian = the derivative of a vector function; it is a matrix (output rows × input columns).',
    'Hessian = the second derivative of a scalar function; it is always symmetric.',
    '$\\nabla(\\mathbf{x}^\\top A\\mathbf{x}) = 2A\\mathbf{x}$, $H = 2A$ — memorize this for quadratic forms.',
    'Chain rule for matrices = matrix product of Jacobians. Backpropagation is exactly this.',
    'To minimize $f$: set $\\nabla f = 0$, then check $H$ is positive definite at the solution.',
  ],

  checkpoints: [
    { id: 'cp-la2-009-1', label: 'Read intuition — understand gradient vs Jacobian vs Hessian and their shapes', type: 'read' },
    { id: 'cp-la2-009-2', label: 'Read math — derive $\\nabla(\\mathbf{x}^\\top A\\mathbf{x}) = 2A\\mathbf{x}$ and the normal equations step by step', type: 'read' },
    { id: 'cp-la2-009-3', label: 'Read rigor — understand Fréchet derivative, Schwarz theorem, and Newton\'s method', type: 'read' },
    { id: 'cp-la2-009-4', label: 'Run OpenMAT cell 1 — verify gradient numerically via finite differences', type: 'lab' },
    { id: 'cp-la2-009-5', label: 'Run Python cell 2 — verify Jacobian of a linear map numerically', type: 'lab' },
    { id: 'cp-la2-009-6', label: 'Complete example 1: compute gradient of a quadratic form step by step', type: 'example' },
    { id: 'cp-la2-009-7', label: 'Complete example 2: derive the normal equations via the gradient condition', type: 'example' },
    { id: 'cp-la2-009-8', label: 'Attempt challenge 2: ridge regression gradient and minimizer', type: 'challenge' },
  ],

  assessment: {
    questions: [
      {
        id: 'la2-009-assess-1',
        type: 'choice',
        text: 'The loss function $f(\\mathbf{w}) = \\|X\\mathbf{w} - \\mathbf{y}\\|^2$ has gradient $\\nabla f = ?$. Setting this to zero gives the ridge regression normal equations when which regularization term is added?',
        options: [
          '$\\nabla f = 2X\\mathbf{w} - 2\\mathbf{y}$; add $\\lambda\\|\\mathbf{w}\\|^2$',
          '$\\nabla f = 2X^\\top(X\\mathbf{w} - \\mathbf{y})$; add $\\lambda\\|\\mathbf{w}\\|^2$',
          '$\\nabla f = X^\\top X\\mathbf{w}$; add $\\lambda X^\\top\\mathbf{y}$',
          '$\\nabla f = 2(X\\mathbf{w} - \\mathbf{y})$; no regularization needed',
        ],
        answer: '$\\nabla f = 2X^\\top(X\\mathbf{w} - \\mathbf{y})$; add $\\lambda\\|\\mathbf{w}\\|^2$',
        hints: ['Apply $\\nabla\\|A\\mathbf{x}-\\mathbf{b}\\|^2 = 2A^\\top(A\\mathbf{x}-\\mathbf{b})$ with $A = X$, $\\mathbf{x} = \\mathbf{w}$, $\\mathbf{b} = \\mathbf{y}$. Ridge adds $\\lambda\\|\\mathbf{w}\\|^2$.'],
      },
      {
        id: 'la2-009-assess-2',
        type: 'choice',
        text: 'For a symmetric matrix $A$, what is $\\nabla_{\\mathbf{w}}(\\mathbf{w}^\\top A \\mathbf{w})$?',
        options: [
          '$2A\\mathbf{w}$',
          '$A^2 \\mathbf{w}$',
          '$\\mathbf{w}^\\top A$',
          '$A + A^\\top$',
        ],
        explanation: 'The matrix-quadratic gradient formula for symmetric $A$.',
        answer: '$2A\\mathbf{w}$',
        hints: ['For symmetric $A$: $\\nabla(\\mathbf{x}^\\top A \\mathbf{x}) = 2A\\mathbf{x}$. This follows from expanding and differentiating, or from the chain rule applied to the scalar form.'],
      },
      {
        id: 'la2-009-assess-3',
        type: 'choice',
        text: 'What are the dimensions of the Jacobian matrix $J$ for a function $f: \\mathbb{R}^n \\to \\mathbb{R}^m$?',
        options: [
          '$m \\times n$ — one row per output component, one column per input component',
          '$n \\times m$ — one row per input, one column per output',
          '$n \\times n$ — always square',
          '$m \\times m$ — always square in the output space',
        ],
        answer: '$m \\times n$ — one row per output component, one column per input component',
        hints: ['$J_{ij} = \\partial f_i / \\partial x_j$. Rows index the output components ($i = 1,\\ldots,m$), columns index the inputs ($j = 1,\\ldots,n$).'],
      },
      {
        id: 'la2-009-assess-4',
        type: 'choice',
        text: 'Setting $\\nabla_{\\mathbf{w}} \\|X\\mathbf{w} - \\mathbf{y}\\|^2 = \\mathbf{0}$ gives which normal equation?',
        options: [
          '$X^\\top X \\mathbf{w} = X^\\top \\mathbf{y}$',
          '$X X^\\top \\mathbf{w} = \\mathbf{y}$',
          '$X\\mathbf{w} = \\mathbf{y}$ directly',
          '$\\mathbf{w} = (X^\\top)^{-1} \\mathbf{y}$',
        ],
        explanation: 'The least squares normal equation.',
        answer: '$X^\\top X \\mathbf{w} = X^\\top \\mathbf{y}$',
        hints: ['$\\nabla = 2X^\\top(X\\mathbf{w} - \\mathbf{y}) = \\mathbf{0}$ gives $X^\\top X \\mathbf{w} = X^\\top \\mathbf{y}$. This is solved by $\\mathbf{w} = (X^\\top X)^{-1} X^\\top \\mathbf{y}$ when $X^\\top X$ is invertible.'],
      },
    ],
  },

  quiz: [
    {
      id: 'la2-009-quiz-1',
      type: 'choice',
      text: 'The gradient $\\nabla f(\\mathbf{x})$ of a scalar function $f: \\mathbb{R}^n \\to \\mathbb{R}$ is:',
      options: [
        'A scalar.',
        'An $n$-dimensional column vector.',
        'An $n \\times n$ matrix.',
        'A row vector of shape $1 \\times n$.',
      ],
      answer: 'An $n$-dimensional column vector.',
      hints: ['The gradient has the same shape as the input $\\mathbf{x}$. For $f: \\mathbb{R}^n \\to \\mathbb{R}$, input is $n$-dimensional, so gradient is an $n \\times 1$ column vector. (Some sources write it as a row vector — numerator layout — but we use denominator layout.)'],
      reviewSection: 'Intuition tab — gradient definition',
    },
    {
      id: 'la2-009-quiz-2',
      type: 'choice',
      text: 'The Jacobian of $\\mathbf{f}: \\mathbb{R}^5 \\to \\mathbb{R}^3$ is a matrix of shape:',
      options: ['$5 \\times 3$', '$3 \\times 5$', '$5 \\times 5$', '$3 \\times 3$'],
      answer: '$3 \\times 5$',
      hints: ['Row $i$ of the Jacobian is $\\nabla f_i^\\top$ — one row per output. Column $j$ corresponds to derivative w.r.t. input $x_j$ — one column per input. So shape = (# outputs) × (# inputs) = $m \\times n = 3 \\times 5$.'],
      reviewSection: 'Intuition tab — Jacobian definition',
    },
    {
      id: 'la2-009-quiz-3',
      type: 'choice',
      text: 'For $f(\\mathbf{x}) = \\mathbf{x}^\\top A \\mathbf{x}$ with $A$ symmetric, the gradient $\\nabla f$ is:',
      options: ['$A\\mathbf{x}$', '$2A\\mathbf{x}$', '$A^\\top\\mathbf{x} + A\\mathbf{x}$', '$\\mathbf{x}^\\top A$'],
      answer: '$2A\\mathbf{x}$',
      hints: ['For symmetric $A$ (so $a_{ij} = a_{ji}$), differentiating $\\sum_{i,j} a_{ij}x_ix_j$ with respect to $x_k$ gives $2\\sum_j a_{kj}x_j = 2(A\\mathbf{x})_k$. The formula $(A+A^\\top)\\mathbf{x} = 2A\\mathbf{x}$ also works for the non-symmetric case.'],
      reviewSection: 'Rigor tab — Gradient of a Quadratic Form theorem',
    },
    {
      id: 'la2-009-quiz-4',
      type: 'choice',
      text: 'Why is the Hessian matrix always symmetric?',
      options: [
        'Because $A^\\top A$ is always symmetric.',
        'By Schwarz\'s theorem: mixed partial derivatives commute ($\\partial^2 f/\\partial x_i \\partial x_j = \\partial^2 f/\\partial x_j \\partial x_i$) when they are continuous.',
        'Because all matrices of second derivatives are symmetric by definition.',
        'Because the gradient is a vector, and vectors have symmetric outer products.',
      ],
      answer: 'By Schwarz\'s theorem: mixed partial derivatives commute ($\\partial^2 f/\\partial x_i \\partial x_j = \\partial^2 f/\\partial x_j \\partial x_i$) when they are continuous.',
      hints: ['$H_{ij} = \\partial^2 f/\\partial x_i \\partial x_j$ and $H_{ji} = \\partial^2 f/\\partial x_j \\partial x_i$. Schwarz\'s theorem says these are equal when second partials are continuous. So $H_{ij} = H_{ji}$, meaning $H = H^\\top$.'],
      reviewSection: 'Rigor tab — Symmetry of the Hessian',
    },
    {
      id: 'la2-009-quiz-5',
      type: 'choice',
      text: 'At a critical point $\\nabla f = \\mathbf{0}$, the Hessian has eigenvalues $[5, -2, 3]$. What type of critical point is this?',
      options: ['Local minimum', 'Local maximum', 'Saddle point', 'Cannot determine without more information'],
      answer: 'Saddle point',
      hints: ['Eigenvalues $[5, -2, 3]$ have mixed signs (positive 5, negative -2, positive 3). The Hessian is indefinite. An indefinite Hessian at a critical point means the function increases in some directions and decreases in others — a saddle point.'],
      reviewSection: 'Rigor tab — Second Derivative Test theorem',
    },
    {
      id: 'la2-009-quiz-6',
      type: 'choice',
      text: 'Backpropagation in neural networks is mathematically equivalent to:',
      options: [
        'Solving a linear system $A\\mathbf{x} = \\mathbf{b}$ for each layer.',
        'Computing the matrix inverse of each weight matrix.',
        'Applying the chain rule',
        'Running LU decomposition on the weight matrices.',
      ],
      explanation: 'Multiplying Jacobians in reverse order through the network layers.',
      answer: 'Applying the chain rule',
      hints: ['Each layer is a function. The loss gradient w.r.t. the first layer\'s input is $J_1^\\top J_2^\\top \\cdots J_L^\\top \\nabla_{\\text{output}} L$ — the chain rule applied in reverse (backpropagation). Each $J_k^\\top$ is a transposed weight matrix times a diagonal activation derivative matrix.'],
      reviewSection: 'Rigor tab — Chain Rule as Matrix Multiplication',
    },
    {
      id: 'la2-009-quiz-7',
      type: 'choice',
      text: 'For $f(\\mathbf{x}) = \\mathbf{a}^\\top\\mathbf{x}$ with constant $\\mathbf{a} \\in \\mathbb{R}^n$, the gradient $\\nabla f$ and Hessian $H$ are:',
      options: [
        '$\\nabla f = \\mathbf{a}$, $H = \\mathbf{a}\\mathbf{a}^\\top$',
        '$\\nabla f = \\mathbf{a}$, $H = 0$ (zero matrix)',
        '$\\nabla f = \\mathbf{a}^\\top$, $H = I$',
        '$\\nabla f = \\|\\mathbf{a}\\|$, $H = 0$',
      ],
      answer: '$\\nabla f = \\mathbf{a}$, $H = 0$ (zero matrix)',
      hints: ['$\\mathbf{a}^\\top\\mathbf{x} = a_1x_1 + \\cdots + a_nx_n$. Each partial $\\partial f/\\partial x_k = a_k$, so $\\nabla f = \\mathbf{a}$. The gradient is constant, so all second partials are zero: $H = 0$.'],
      reviewSection: 'Intuition tab — critical formulas',
    },
    {
      id: 'la2-009-quiz-8',
      type: 'choice',
      text: 'The Jacobian of $\\mathbf{f}(\\mathbf{x}) = A\\mathbf{x}$ (a linear map) is:',
      options: [
        'The matrix $A^\\top$',
        'The matrix $A$ itself',
        'The identity matrix $I$',
        'The matrix $A^\\top A$',
      ],
      answer: 'The matrix $A$ itself',
      hints: ['$f_i(\\mathbf{x}) = \\sum_j a_{ij} x_j$, so $\\partial f_i/\\partial x_j = a_{ij}$. The Jacobian entry $(i,j)$ is exactly $a_{ij}$. The Jacobian of a linear map is the map itself — $J = A$.'],
      reviewSection: 'Examples tab — Example 3 (Jacobian of a vector function)',
    },
    {
      id: 'la2-009-quiz-9',
      type: 'choice',
      text: 'You minimize $f(\\mathbf{x}) = \\|A\\mathbf{x} - \\mathbf{b}\\|^2$ by setting $\\nabla f = \\mathbf{0}$. The resulting system is:',
      options: [
        '$A\\mathbf{x} = \\mathbf{b}$',
        '$A^\\top A\\mathbf{x} = A^\\top\\mathbf{b}$',
        '$AA^\\top\\mathbf{x} = A\\mathbf{b}$',
        '$A^\\top\\mathbf{x} = \\mathbf{b}$',
      ],
      answer: '$A^\\top A\\mathbf{x} = A^\\top\\mathbf{b}$',
      hints: ['$\\nabla f = 2A^\\top(A\\mathbf{x} - \\mathbf{b}) = \\mathbf{0}$ gives $A^\\top A\\mathbf{x} = A^\\top\\mathbf{b}$. These are the normal equations of least squares. The factor of 2 cancels when you divide both sides.'],
      reviewSection: 'Math tab — least squares normal equation',
    },
    {
      id: 'la2-009-quiz-10',
      type: 'choice',
      text: 'For gradient descent on $f(\\mathbf{x}) = \\mathbf{x}^\\top A\\mathbf{x}$ (symmetric positive definite $A$), convergence slows when:',
      options: [
        'The matrix $A$ is large (high dimension).',
        'The condition number $\\kappa = \\lambda_{\\max}/\\lambda_{\\min}$ is much larger than 1.',
        'The gradient at the starting point is small.',
        'The learning rate $\\alpha$ is exactly $1/\\lambda_{\\max}$.',
      ],
      answer: 'The condition number $\\kappa = \\lambda_{\\max}/\\lambda_{\\min}$ is much larger than 1.',
      hints: ['Convergence rate per step is $(\\kappa-1)/(\\kappa+1)$. When $\\kappa \\gg 1$ (ill-conditioned), this is close to 1, meaning each step barely reduces the error. The function is elongated like an ellipse: gradient descent zigzags along the long axis instead of heading straight to the minimum.'],
      reviewSection: 'Rigor tab — Convergence Rate callout',
    },
  ],

  misconceptions: [
    {
      falseBelief: 'The gradient of $f(\\mathbf{x})$ is a row vector (same as $\\mathbf{x}^\\top$).',
      whyStudentsThinkIt: 'Many ML papers and textbooks use numerator layout, where $\\nabla f$ is written as a row vector so that $df = \\nabla f \\, d\\mathbf{x}$ is a scalar product of two row/column vectors. This convention switch causes confusion when switching resources.',
      correctionExample: 'In denominator layout (used here), $\\nabla f \\in \\mathbb{R}^n$ is a column vector — same shape as $\\mathbf{x}$. At $\\mathbf{x} = [1,2]^\\top$ with $f(\\mathbf{x}) = 3x_1 + x_2$, $\\nabla f = [3, 1]^\\top$ (column). The gradient update $\\mathbf{x} \\leftarrow \\mathbf{x} - \\alpha\\nabla f$ must be column minus column.',
      contrastCase: 'The Fréchet derivative $Df_{\\mathbf{x}_0}$ acts as a linear functional on displacement vectors $\\mathbf{h}$, so it is naturally a row vector $\\nabla f^\\top$. The gradient itself is the column vector obtained by transposing this row.',
    },
    {
      falseBelief: 'The Hessian $H = \\nabla^2 f$ is the derivative of the gradient vector — so it should be a vector, not a matrix.',
      whyStudentsThinkIt: 'Students apply 1D intuition: the second derivative of $f(x)$ is a scalar. In multiple dimensions the "derivative of the gradient" is the Jacobian of the gradient map $\\nabla f: \\mathbb{R}^n \\to \\mathbb{R}^n$, which is an $n \\times n$ matrix.',
      correctionExample: 'For $f(\\mathbf{x}) = x_1^2 + 3x_1x_2 + x_2^2$, $\\nabla f = [2x_1 + 3x_2, 3x_1 + 2x_2]^\\top$. The Hessian is $H = \\begin{bmatrix}2&3\\\\3&2\\end{bmatrix}$ — the Jacobian of $\\nabla f$. Entry $H_{ij} = \\partial^2 f/\\partial x_i\\partial x_j$.',
      contrastCase: 'For a truly linear function $f(\\mathbf{x}) = \\mathbf{c}^\\top\\mathbf{x}$, the gradient is constant $\\nabla f = \\mathbf{c}$, so its Jacobian (the Hessian) is the zero matrix — analogous to how the second derivative of a linear 1D function is zero.',
    },
  ],

  transferPrompts: [
    {
      situation: 'You are calibrating a camera. The reprojection error $E(\\boldsymbol{\\theta}) = \\sum_i \\|\\mathbf{p}_i - \\hat{\\mathbf{p}}_i(\\boldsymbol{\\theta})\\|^2$ is a nonlinear function of camera parameters $\\boldsymbol{\\theta}$. You want to minimize $E$ using Gauss-Newton.',
      competingTechniques: 'Gradient descent (first-order, slow near minimum), Gauss-Newton (approximate Hessian using Jacobian $J^\\top J$), full Newton\'s method (exact Hessian, expensive to compute).',
      whyThisTechniqueWins: 'Gauss-Newton approximates the Hessian as $J^\\top J$ where $J = \\partial\\hat{\\mathbf{p}}/\\partial\\boldsymbol{\\theta}$ is the Jacobian of the prediction function. This avoids second-derivative computation while achieving near-quadratic convergence near the optimum — exploiting matrix calculus knowledge about Jacobians and normal equations.',
    },
    {
      situation: 'A physical simulation tracks how a particle\'s position $\\mathbf{p}(t)$ evolves. You need to propagate uncertainty: if initial position has covariance $\\Sigma_0$, what is the covariance $\\Sigma_t$ at time $t$?',
      competingTechniques: 'Monte Carlo sampling (simulate many particles, expensive), linearization via Jacobian (first-order approximation, cheap), unscented transform (sigma-point approximation, moderate cost).',
      whyThisTechniqueWins: 'The extended Kalman filter uses the Jacobian $J = \\partial\\mathbf{p}_t/\\partial\\mathbf{p}_0$ to propagate uncertainty: $\\Sigma_t \\approx J\\Sigma_0 J^\\top$. This covariance propagation formula is exactly the Jacobian-as-linear-approximation idea — the local linearization of the dynamics maps the uncertainty ellipsoid forward in time.',
    },
  ],

  debugging: [
    {
      commonError: 'Forgetting the transpose in the least-squares gradient: writing $\\nabla\\|A\\mathbf{x}-\\mathbf{b}\\|^2 = 2A(A\\mathbf{x}-\\mathbf{b})$ instead of $2A^\\top(A\\mathbf{x}-\\mathbf{b})$.',
      symptom: 'The resulting normal equations $AA\\mathbf{x} = A\\mathbf{b}$ have dimension mismatch if $A$ is not square: $A$ is $m\\times n$, $A(A\\mathbf{x}-\\mathbf{b})$ would require multiplying an $m\\times n$ matrix by an $m$-vector — dimension error.',
      whyItHappened: 'The chain rule for $\\|\\mathbf{v}\\|^2 = \\mathbf{v}^\\top\\mathbf{v}$ gives gradient $2\\mathbf{v}$ with respect to $\\mathbf{v}$, but then the chain rule through $\\mathbf{v} = A\\mathbf{x}$ introduces $A^\\top$ (the Jacobian of $A\\mathbf{x}$ w.r.t. $\\mathbf{x}$ transposed): $\\partial/\\partial\\mathbf{x}[\\mathbf{v}(\\mathbf{x})^\\top\\mathbf{v}(\\mathbf{x})] = 2(\\partial\\mathbf{v}/\\partial\\mathbf{x})^\\top\\mathbf{v} = 2A^\\top\\mathbf{v}$.',
      repairStrategy: 'Always check dimension consistency. The gradient must be in $\\mathbb{R}^n$ (same as $\\mathbf{x}$). $A^\\top(A\\mathbf{x}-\\mathbf{b})$: $A^\\top$ is $n\\times m$, $(A\\mathbf{x}-\\mathbf{b})$ is $m\\times 1$, product is $n\\times 1$. Dimensions match.',
    },
    {
      commonError: 'Applying the formula $\\nabla(\\mathbf{x}^\\top A\\mathbf{x}) = 2A\\mathbf{x}$ when $A$ is not symmetric, getting a wrong gradient.',
      symptom: 'The gradient computed symbolically disagrees with numerical finite differences. For non-symmetric $A$, the formula gives $2A\\mathbf{x}$ but the correct answer is $(A + A^\\top)\\mathbf{x}$.',
      whyItHappened: 'The derivation $\\partial f/\\partial x_k = \\sum_j a_{kj}x_j + \\sum_i a_{ik}x_i = 2\\sum_j a_{kj}x_j$ uses $a_{kj} = a_{jk}$ (symmetry) to combine the two sums. Without symmetry, the two sums give different terms: $(A\\mathbf{x})_k$ and $(A^\\top\\mathbf{x})_k$.',
      repairStrategy: 'Either symmetrize first: $\\mathbf{x}^\\top A\\mathbf{x} = \\mathbf{x}^\\top\\frac{A+A^\\top}{2}\\mathbf{x}$ (the antisymmetric part cancels), then apply the formula. Or use the general identity $\\nabla(\\mathbf{x}^\\top A\\mathbf{x}) = (A + A^\\top)\\mathbf{x}$, which reduces to $2A\\mathbf{x}$ when $A = A^\\top$.',
    },
  ],

  mastery: {
    targetLevel: 2,
    solveIndependently: 'Compute the gradient and Hessian of a quadratic form $\\mathbf{x}^\\top A\\mathbf{x} + \\mathbf{b}^\\top\\mathbf{x} + c$ using the memorized formulas, and minimize it by setting $\\nabla f = 0$.',
    explainVerbally: 'Explain the difference between gradient (scalar→vector derivative), Jacobian (vector→vector derivative), and Hessian (second-order scalar derivative), including their shapes and what they represent geometrically.',
    detectIncorrectApplication: 'Spot when someone writes the gradient as a row vector instead of a column vector, or forgets the transpose $A^\\top$ in the least-squares gradient, or applies the symmetric formula to a non-symmetric $A$.',
    transferToUnfamiliar: 'Derive the gradient of a new loss function (e.g., logistic loss, Frobenius norm) by expanding it into known forms and applying the chain rule and standard identities.',
  },
};
