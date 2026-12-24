// Multiple integrals, in multi.js: Simpson inside Simpson. Rectangles, general regions in both orders, polar
// coordinates, change of variables with the Jacobian's determinant, triple integrals and spherical coordinates.
// Each step adds 3–15 lines. Checks pass on the reference after the step and fail before it.
const t = String.raw
const M = 'Multiple integrals'

const BOX = `const box = { xmin: -0.6, xmax: 2.6, ymin: -0.4, ymax: 1.6, width: view.width, height: view.height }
drawGraph(ctx, box, [])`
const DISK = `const box = { xmin: -2.4, xmax: 2.4, ymin: -1.5, ymax: 1.5, width: view.width, height: view.height }
drawGraph(ctx, box, [])`

export const multipleIntegrals = [
  {
    id: 'gr-double-integral', module: M, title: 'Volume under a surface', minutes: 14,
    objective: 'Integrate f(x, y) over a rectangle by integrating in y, then integrating the result in x.',
    why: { title: 'Slices of bread again', story: 'The volume of a loaf is the sum of its slices. Under the surface z = f(x, y) over a rectangle, a slice at fixed x has area ∫ f(x, y) dy, an ordinary integral. Add the slices up with a second integral. Cavalieri sliced solids this way in the 1630s; Fubini proved in 1907 that it always works for reasonable f.' },
    math: [
      'The **double integral** $\\iint_R f\\,dA$ over $R = [a, b] \\times [c, d]$ is the signed volume between the surface and the floor.',
      '**Fubini**: it equals the **iterated integral** $\\int_a^b \\left(\\int_c^d f(x, y)\\,dy\\right) dx$, and also the one in the other order.',
      'Example: $\\int_0^2\\int_0^3 xy\\,dy\\,dx = \\int_0^2 x \\cdot \\tfrac92\\,dx = 9$.',
      'Numerically: Simpson in y for each x Simpson asks about, so $(n+1)^2$ values of f.',
    ],
    notation: [{ tex: t`\iint_R f\,dA = \int_a^b \int_c^d f(x, y)\,dy\,dx`, say: 'The double integral as an iterated integral: inner in y, outer in x.' }],
    predict: { question: 'Volume under z = 6 − x − y over [0, 1] × [0, 2]?', answer: 'Inner: ∫₀² (6 − x − y) dy = 12 − 2x − 2 = 10 − 2x. Outer: ∫₀¹ (10 − 2x) dx = 9.' },
    code: [{ append: `function doubleIntegral(f, a, b, c, d, n = 40) {
  const slice = x => simpson(y => f(x, y), c, d, n)
  return simpson(slice, a, b, n)
}` }],
    explain: [
      { code: 'function doubleIntegral(f, a, b, c, d, n = 40) {', meaning: 'The integral of f(x, y) over the rectangle a ≤ x ≤ b, c ≤ y ≤ d, with n Simpson strips each way.' },
      { code: '  const slice = x => simpson(y => f(x, y), c, d, n)', meaning: 'The area of the slice at a fixed x: an ordinary Simpson integral in y.' },
      { code: '  return simpson(slice, a, b, n)', meaning: 'Add up the slices: Simpson again, this time in x.' },
    ],
    picture: `const view3 = { width: canvas.width, height: canvas.height, scale: 34, distance: 14 }
const camera = { turn: -0.6, tilt: 0.55 }
const f = (x, y) => (x >= -2 && x <= 3 && y >= -2 && y <= 2 ? 3 + Math.sin(x) * Math.cos(y) : NaN)
drawGraph3D(ctx, view3, camera, f)
ctx.strokeStyle = colors.ink
for (const [x, y] of [[-2, -2], [3, -2], [3, 2], [-2, 2]]) line3(ctx, view3, camera, [x, y, 0], [x, y, f(x, y)])`,
    tryIt: ['doubleIntegral((x, y) => x * y, 0, 2, 0, 3)', 'doubleIntegral((x, y) => 6 - x - y, 0, 1, 0, 2)', 'doubleIntegral((x, y) => 1, 0, 4, 0, 5)', 'doubleIntegral((x, y) => Math.exp(-x * x - y * y), -5, 5, -5, 5)', 'Math.PI'],
    checks: [
      { call: 'doubleIntegral((x, y) => x * y, 0, 2, 0, 3)', expect: 9, tolerance: 1e-9, message: '∫₀² ∫₀³ xy dy dx = 9.' },
      { call: 'doubleIntegral((x, y) => 1, 0, 4, 0, 5)', expect: 20, tolerance: 1e-9, message: 'Integrating 1 gives the area of the rectangle.' },
    ],
    quiz: [
      { q: 'doubleIntegral of e^(−x²−y²) over [−5, 5]² is π. What famous fact follows?', options: ['∫ e^(−x²) dx over the line is √π, since the double integral is that integral squared', 'π is irrational', 'e^π > π^e', 'Nothing'], answer: 0, why: 'e^(−x²−y²) = e^(−x²)e^(−y²), so the double integral factors. Gauss used this to find the bell curve\'s constant.' },
      { q: 'How many values of f does n = 40 use?', options: ['41 × 41 = 1681', '40', '80', '1600'], answer: 0, why: '41 points in x, and for each, 41 in y.' },
    ],
    recall: [
      { q: 'What does simpson(f, a, b, n) do?', a: 'Fits parabolas through pairs of strips: weights 1, 4, 2, 4, …, 4, 1, times h/3. Exact for cubics.' },
      { q: 'How did volumeOfRevolution find a volume?', a: 'By adding disks: ∫ π f(x)² dx, one Simpson integral.' },
      { q: 'What does jacobian(F, p) return?', a: 'The matrix of partials of the map F at p, column j by a central difference in input j.' },
      { q: 'What does |det A| tell you about a linear map?', a: 'How it scales areas.' },
    ],
  },
  {
    id: 'gr-region-integral', module: M, title: 'Regions with curved edges', minutes: 14,
    objective: 'Integrate over a region whose y-limits depend on x, by moving the inner limits.',
    why: { title: 'Real shapes are not rectangles', story: 'A metal plate shaped like a leaf, a lake, a field between a road and a river: their edges are curves. Slice the region with vertical lines. Each slice runs from a bottom curve to a top curve, and only those limits change. Everything else is the double integral you just wrote.' },
    math: [
      'A **type I** region: $a \\le x \\le b$, $g_1(x) \\le y \\le g_2(x)$. Then $\\iint_D f\\,dA = \\int_a^b \\int_{g_1(x)}^{g_2(x)} f\\,dy\\,dx$.',
      'With f = 1 it is the area of D: $\\int_a^b (g_2 - g_1)\\,dx$, the area between curves from Module 9.',
      'Triangle $0 \\le y \\le x \\le 1$: $\\iint xy\\,dA = \\int_0^1 x\\cdot\\tfrac{x^2}{2}\\,dx = \\tfrac18$.',
    ],
    notation: [{ tex: t`\iint_D f\,dA = \int_a^b \int_{g_1(x)}^{g_2(x)} f(x, y)\,dy\,dx`, say: 'The inner limits are functions of x.' }],
    predict: { question: 'Area of the region between y = x² and y = x?', answer: '∫₀¹ (x − x²) dx = 1/2 − 1/3 = 1/6.' },
    code: [{ append: `function regionIntegral(f, a, b, bottom, top, n = 60) {
  const slice = x => simpson(y => f(x, y), bottom(x), top(x), n)
  return simpson(slice, a, b, n)
}` }],
    explain: [
      { code: 'function regionIntegral(f, a, b, bottom, top, n = 60) {', meaning: 'Integrate f over the region from x = a to b, between the curves y = bottom(x) and y = top(x).' },
      { code: '  const slice = x => simpson(y => f(x, y), bottom(x), top(x), n)', meaning: 'The same slice as before, but its ends now depend on x.' },
      { code: '  return simpson(slice, a, b, n)', meaning: 'Add the slices from a to b.' },
    ],
    picture: `${BOX}
const bottom = x => x * x / 2
const top = x => Math.sqrt(x)
plotFunction(ctx, box, bottom, colors.curves[0])
plotFunction(ctx, box, top, colors.curves[0])
ctx.strokeStyle = colors.curves[1]
for (let x = 0.1; x < 1.59; x = x + 0.1) line(ctx, toScreenX(x, box), toScreenY(bottom(x), box), toScreenX(x, box), toScreenY(top(x), box))`,
    tryIt: ['regionIntegral((x, y) => 1, 0, 1, x => x * x, x => x)', '1 / 6', 'regionIntegral((x, y) => x * y, 0, 1, x => 0, x => x)', 'regionIntegral((x, y) => 1, -1, 1, x => -Math.sqrt(1 - x * x), x => Math.sqrt(1 - x * x))'],
    checks: [
      { call: 'regionIntegral((x, y) => 1, 0, 1, x => x * x, x => x)', expect: 1 / 6, tolerance: 1e-9, message: 'The area between y = x² and y = x is 1/6.' },
      { call: 'regionIntegral((x, y) => x * y, 0, 1, x => 0, x => x)', expect: 0.125, tolerance: 1e-9, message: 'Over the triangle under y = x: 1/8.' },
    ],
    quiz: [
      { q: 'The disk (last try-it) gives 3.1388, not π. Why?', options: ['√(1 − x²) has an infinite slope at x = ±1, which Simpson handles badly', 'The disk is not a type I region', 'n is too big', 'π is wrong'], answer: 0, why: 'Simpson assumes the function is smooth to the edge. Polar coordinates (two steps on) fix it.' },
    ],
  },
  {
    id: 'gr-swap-order', module: M, title: 'Swapping the order', minutes: 12,
    objective: 'Slice the same region the other way, with horizontal strips, and get the same answer.',
    why: { title: 'Pick the easy way round', story: 'Some regions are simpler sliced across: a region bounded on the left and right by curves of y. And some integrals cannot be done by hand in one order but can in the other: ∫₀¹∫ₓ¹ e^(y²) dy dx has no formula, but swapped it becomes ∫₀¹ y e^(y²) dy = (e − 1)/2.' },
    math: [
      'A **type II** region: $c \\le y \\le d$, $h_1(y) \\le x \\le h_2(y)$. Then $\\iint_D f\\,dA = \\int_c^d \\int_{h_1(y)}^{h_2(y)} f\\,dx\\,dy$.',
      'To swap: sketch the region, then read off the new limits. The triangle $x \\le y \\le 1$, $0 \\le x \\le 1$ is also $0 \\le x \\le y$, $0 \\le y \\le 1$.',
      'Fubini guarantees both orders give the same number.',
    ],
    notation: [{ tex: t`\int_0^1\!\int_x^1 e^{y^2}\,dy\,dx = \int_0^1\!\int_0^y e^{y^2}\,dx\,dy = \int_0^1 y\,e^{y^2}\,dy = \frac{e-1}{2}`, say: 'Swapping turns an impossible inner integral into an easy one.' }],
    predict: { question: 'Swap ∫₀² ∫₀^(x/2) f dy dx.', answer: 'The triangle 0 ≤ y ≤ x/2, x ≤ 2 is 2y ≤ x ≤ 2, 0 ≤ y ≤ 1: ∫₀¹ ∫_{2y}^2 f dx dy.' },
    code: [{ append: `function regionIntegralY(f, c, d, left, right, n = 60) {
  const slice = y => simpson(x => f(x, y), left(y), right(y), n)
  return simpson(slice, c, d, n)
}` }],
    explain: [
      { code: 'function regionIntegralY(f, c, d, left, right, n = 60) {', meaning: 'Integrate over the region from y = c to d, between the curves x = left(y) and x = right(y).' },
      { code: '  const slice = y => simpson(x => f(x, y), left(y), right(y), n)', meaning: 'A horizontal slice at height y, from the left curve to the right curve.' },
      { code: '  return simpson(slice, c, d, n)', meaning: 'Stack the horizontal slices from c up to d.' },
    ],
    picture: `${BOX}
plotFunction(ctx, box, x => x * x / 2, colors.curves[0])
plotFunction(ctx, box, x => Math.sqrt(x), colors.curves[0])
ctx.strokeStyle = colors.curves[2]
for (let y = 0.1; y < 1.26; y = y + 0.08) line(ctx, toScreenX(y * y, box), toScreenY(y, box), toScreenX(Math.sqrt(2 * y), box), toScreenY(y, box))`,
    tryIt: ['regionIntegral((x, y) => Math.exp(y * y), 0, 1, x => x, x => 1)', 'regionIntegralY((x, y) => Math.exp(y * y), 0, 1, y => 0, y => y)', '(Math.E - 1) / 2', 'regionIntegralY((x, y) => 1, 0, 1, y => y * y, y => Math.sqrt(y))'],
    checks: [
      { call: 'regionIntegralY((x, y) => Math.exp(y * y), 0, 1, y => 0, y => y)', expect: (Math.E - 1) / 2, tolerance: 1e-6, message: '∫₀¹ ∫₀^y e^(y²) dx dy = (e − 1)/2.' },
      { call: 'regionIntegralY((x, y) => x, 0, 2, y => 0, y => 3)', expect: 9, tolerance: 1e-9, message: 'Over [0, 3] × [0, 2], ∫∫ x dA = 2 · 9/2.' },
    ],
    quiz: [
      { q: 'In the picture the region between y = x²/2 and y = √x is sliced across. What are the left and right edges as functions of y?', options: ['x = y² (from y = √x) and x = √(2y) (from y = x²/2)', 'x = y/2 and x = y', 'x = 0 and x = 2', 'x = √y and x = y²/2'], answer: 0, why: 'Solve each curve for x.' },
    ],
  },
  {
    id: 'gr-polar-integral', module: M, title: 'Polar coordinates: dA = r dr dθ', minutes: 14,
    objective: 'Integrate over disks and sectors in polar coordinates, with the extra factor r.',
    why: { title: 'Round things in round coordinates', story: 'A disk in x and y has square-root edges, which troubled Simpson in the last step. In polar coordinates it is the rectangle 0 ≤ r ≤ 1, 0 ≤ θ ≤ 2π. The price is one factor of r: a small polar box is a curved patch whose width grows with distance from the centre.' },
    math: [
      'With $x = r\\cos\\theta$, $y = r\\sin\\theta$, a small polar box of sides dr and dθ has area about $r\\,dr\\,d\\theta$: its curved side is the arc r dθ.',
      '$\\iint_D f\\,dA = \\int_{\\theta_1}^{\\theta_2}\\int_{r_1}^{r_2} f(r\\cos\\theta, r\\sin\\theta)\\,r\\,dr\\,d\\theta$.',
      'The bell curve: $\\iint_{\\mathbb R^2} e^{-(x^2+y^2)}\\,dA = \\int_0^{2\\pi}\\int_0^\\infty e^{-r^2} r\\,dr\\,d\\theta = 2\\pi \\cdot \\tfrac12 = \\pi$. This is how Poisson proved $\\int e^{-x^2}dx = \\sqrt\\pi$. (Numerically, a bump this narrow needs more strips than the default 40: compare the two try-its.)',
    ],
    notation: [{ tex: t`dA = r\,dr\,d\theta`, say: 'The area element in polar coordinates.' }],
    predict: { question: 'Area of the unit disk, in polar?', answer: '∫₀^{2π} ∫₀¹ r dr dθ = 2π · 1/2 = π.' },
    code: [{ append: `function polarIntegral(f, r1, r2, t1, t2, n = 40) {
  const g = (r, theta) => f(r * Math.cos(theta), r * Math.sin(theta)) * r
  return doubleIntegral(g, r1, r2, t1, t2, n)
}` }],
    explain: [
      { code: 'function polarIntegral(f, r1, r2, t1, t2, n = 40) {', meaning: 'Integrate f(x, y) over the polar rectangle r1 ≤ r ≤ r2, t1 ≤ θ ≤ t2.' },
      { code: '  const g = (r, theta) => f(r * Math.cos(theta), r * Math.sin(theta)) * r', meaning: 'f at the point (r, θ), times the area factor r.' },
      { code: '  return doubleIntegral(g, r1, r2, t1, t2, n)', meaning: 'Now it is an ordinary double integral over a rectangle in r and θ.' },
    ],
    picture: `${DISK}
ctx.strokeStyle = colors.curves[0]
for (let r = 0.25; r <= 1.26; r = r + 0.25) plotParametric(ctx, box, t => r * Math.cos(t), t => r * Math.sin(t), 0, 2 * Math.PI, colors.curves[0])
ctx.strokeStyle = colors.curves[1]
for (let k = 0; k < 16; k = k + 1) {
  const a = k * Math.PI / 8
  line(ctx, toScreenX(0, box), toScreenY(0, box), toScreenX(1.25 * Math.cos(a), box), toScreenY(1.25 * Math.sin(a), box))
}`,
    tryIt: ['polarIntegral((x, y) => 1, 0, 1, 0, 2 * Math.PI)', 'polarIntegral((x, y) => Math.exp(-x * x - y * y), 0, 6, 0, 2 * Math.PI)', 'polarIntegral((x, y) => Math.exp(-x * x - y * y), 0, 6, 0, 2 * Math.PI, 200)', 'polarIntegral((x, y) => x * x + y * y, 0, 2, 0, Math.PI / 2)', 'polarIntegral((x, y) => Math.sqrt(Math.max(0, 1 - x * x - y * y)), 0, 1, 0, 2 * Math.PI)', '2 * Math.PI / 3'],
    checks: [
      { call: 'polarIntegral((x, y) => 1, 0, 1, 0, 2 * Math.PI)', expect: Math.PI, tolerance: 1e-9, message: 'The unit disk has area π.' },
      { call: 'polarIntegral((x, y) => x * x + y * y, 0, 2, 0, Math.PI / 2)', expect: 2 * Math.PI, tolerance: 1e-8, message: '∫₀^{π/2} ∫₀² r³ dr dθ = (π/2) · 4.' },
    ],
    quiz: [
      { q: 'The hemisphere z = √(1 − x² − y²) has volume 2π/3. Why is polarIntegral close but not exact?', options: ['√(1 − r²) still has an infinite slope at r = 1', 'Polar is wrong for spheres', 'The factor r is missing', 'It is exact'], answer: 0, why: 'Better, but the edge is still steep. Spherical coordinates (last step) make it exact.' },
    ],
  },
  {
    id: 'gr-change-variables', module: M, title: 'Change of variables: |det J|', minutes: 15,
    objective: 'Integrate through any map (u, v) ↦ (x, y), scaling by the absolute determinant of its Jacobian.',
    why: { title: 'Where the r came from', story: 'Why r in polar coordinates? Part 4 said |det A| is how much a linear map scales areas. Close up, any smooth map is linear: its Jacobian. So a tiny box du dv lands as a tiny parallelogram of area |det J| du dv. For polar, det J = r. Jacobi wrote this rule down in 1841, and it is why his name is on the matrix.' },
    math: [
      'If $T(u, v) = (x, y)$ maps a region S onto D, then $\\iint_D f\\,dx\\,dy = \\iint_S f(T(u, v))\\,|\\det J_T(u, v)|\\,du\\,dv$.',
      'Polar: $T(r, \\theta) = (r\\cos\\theta, r\\sin\\theta)$, $J = \\begin{pmatrix}\\cos\\theta & -r\\sin\\theta\\\\ \\sin\\theta & r\\cos\\theta\\end{pmatrix}$, $\\det J = r$.',
      'An ellipse $x^2/9 + y^2/4 \\le 1$ is the unit disk under $T(u, v) = (3u, 2v)$, with det J = 6: area 6π.',
    ],
    notation: [{ tex: t`dx\,dy = |\det J_T|\,du\,dv`, say: 'The area element changes by the absolute Jacobian determinant.' }],
    predict: { question: 'T(u, v) = (u + v, u − v). What is |det J|, and what does it do to areas?', answer: 'J = [[1, 1], [1, −1]], det = −2: areas double (the minus sign is a flip).' },
    code: [{ append: `function changeOfVariables(f, T, a, b, c, d, n = 40) {
  const g = (u, v) => {
    const [x, y] = T([u, v])
    return f(x, y) * Math.abs(det2(jacobian(T, [u, v])))
  }
  return doubleIntegral(g, a, b, c, d, n)
}` }],
    explain: [
      { code: 'function changeOfVariables(f, T, a, b, c, d, n = 40) {', meaning: 'Integrate f over the image of the rectangle [a, b] × [c, d] under the map T(u, v) = (x, y).' },
      { code: '  const g = (u, v) => {', meaning: 'The new integrand, in u and v.' },
      { code: '    const [x, y] = T([u, v])', meaning: 'Where the point (u, v) lands.' },
      { code: '    return f(x, y) * Math.abs(det2(jacobian(T, [u, v])))', meaning: 'f there, times how much T stretches area near (u, v): the absolute determinant of its Jacobian (Part 4 meets this part).' },
      { code: '  return doubleIntegral(g, a, b, c, d, n)', meaning: 'An ordinary double integral over the rectangle in u and v.' },
    ],
    picture: `${DISK}
const T = ([u, v]) => [u * Math.cos(v) * 1.5, u * Math.sin(v)]
for (let u = 0.2; u <= 1.01; u = u + 0.2) plotParametric(ctx, box, v => T([u, v])[0], v => T([u, v])[1], 0, 2 * Math.PI, colors.curves[0])
for (let k = 0; k < 12; k = k + 1) {
  const v = k * Math.PI / 6
  plotParametric(ctx, box, u => T([u, v])[0], u => T([u, v])[1], 0, 1, colors.curves[1])
}`,
    tryIt: ['changeOfVariables((x, y) => 1, ([r, t]) => [r * Math.cos(t), r * Math.sin(t)], 0, 1, 0, 2 * Math.PI)', 'det2(jacobian(([r, t]) => [r * Math.cos(t), r * Math.sin(t)], [2, 0.7]))', 'changeOfVariables((x, y) => 1, ([r, t]) => [3 * r * Math.cos(t), 2 * r * Math.sin(t)], 0, 1, 0, 2 * Math.PI)', '6 * Math.PI', 'changeOfVariables((x, y) => x * x, ([u, v]) => [u + v, u - v], 0, 1, 0, 1)'],
    checks: [
      { call: 'changeOfVariables((x, y) => 1, ([r, t]) => [r * Math.cos(t), r * Math.sin(t)], 0, 1, 0, 2 * Math.PI)', expect: Math.PI, tolerance: 1e-7, message: 'Through polar coordinates, the unit disk has area π: |det J| = r.' },
      { call: 'changeOfVariables((x, y) => 1, ([u, v]) => [u + v, u - v], 0, 1, 0, 1)', expect: 2, tolerance: 1e-7, message: '|det J| = 2 doubles the unit square.' },
    ],
    quiz: [
      { q: 'Why the absolute value of det J?', options: ['Area is never negative; a negative det only means the map flips orientation', 'To make it bigger', 'det J is always positive', 'For rounding'], answer: 0, why: 'In one variable the same thing happens when a substitution runs the limits backwards.' },
      { q: 'In the picture, the patches near the centre are tiny and the outer ones much bigger, though every patch is the same size in u and v. What does that show?', options: ['|det J| grows with u: outer patches are bigger', 'The map is linear', 'det J = 0', 'Nothing'], answer: 0, why: 'For this stretched polar map det J = 1.5u.' },
    ],
  },
  {
    id: 'gr-triple-integral', module: M, title: 'Triple integrals', minutes: 12,
    objective: 'Integrate f(x, y, z) over a box: a double integral inside a single one.',
    why: { title: 'Mass from density', story: 'A block of material that is denser in some places than others has mass ∫∫∫ ρ dV. The same pattern gives centres of mass, moments of inertia and the total charge in a region. Three variables, three nested integrals; your doubleIntegral does the inner two.' },
    math: [
      'Over a box $[a, b] \\times [c, d] \\times [e, g]$: $\\iiint f\\,dV = \\int_a^b \\left(\\iint f(x, y, z)\\,dy\\,dz\\right) dx$.',
      'With f = 1 it is the volume; with a density ρ it is the mass.',
      'Cost: with n strips in each direction, $(n+1)^3$ values. n = 20 gives 9261, still fast; n = 100 would be a million.',
    ],
    notation: [{ tex: t`\iiint_B f\,dV = \int_a^b \int_c^d \int_e^g f(x, y, z)\,dz\,dy\,dx`, say: 'A triple integral as an iterated integral.' }],
    predict: { question: '∫∫∫ xyz over the unit cube?', answer: 'It factors: (1/2)³ = 1/8.' },
    code: [{ append: `function tripleIntegral(f, a, b, c, d, e, g, n = 20) {
  const slab = x => doubleIntegral((y, z) => f(x, y, z), c, d, e, g, n)
  return simpson(slab, a, b, n)
}` }],
    explain: [
      { code: 'function tripleIntegral(f, a, b, c, d, e, g, n = 20) {', meaning: 'The integral of f(x, y, z) over the box a ≤ x ≤ b, c ≤ y ≤ d, e ≤ z ≤ g.' },
      { code: '  const slab = x => doubleIntegral((y, z) => f(x, y, z), c, d, e, g, n)', meaning: 'The slab at a fixed x is a double integral in y and z.' },
      { code: '  return simpson(slab, a, b, n)', meaning: 'Add up the slabs in x. n = 20 keeps it to 21³ values of f.' },
    ],
    tryIt: ['tripleIntegral((x, y, z) => x * y * z, 0, 1, 0, 1, 0, 1)', 'tripleIntegral((x, y, z) => 1, 0, 2, 0, 3, 0, 4)', 'tripleIntegral((x, y, z) => 1 + z, 0, 1, 0, 1, 0, 2)', 'tripleIntegral((x, y, z) => x * x + y * y + z * z, -1, 1, -1, 1, -1, 1)'],
    checks: [
      { call: 'tripleIntegral((x, y, z) => x * y * z, 0, 1, 0, 1, 0, 1)', expect: 0.125, tolerance: 1e-9, message: '∫∫∫ xyz over the unit cube = 1/8.' },
      { call: 'tripleIntegral((x, y, z) => 1, 0, 2, 0, 3, 0, 4)', expect: 24, tolerance: 1e-9, message: 'Integrating 1 gives the volume 2 · 3 · 4.' },
    ],
    quiz: [
      { q: 'A cube of side 1 has density 1 + z. Its mass is 1.5. Why?', options: ['The average density is 1 + 1/2', 'It is the top density', '1 + 1', 'Rounding'], answer: 0, why: 'Mass = volume × average density.' },
    ],
  },
  {
    id: 'gr-spherical', module: M, title: 'Spherical coordinates: ρ² sin φ', minutes: 14,
    objective: 'Integrate over a ball using distance ρ and two angles, with the volume factor ρ² sin φ.',
    why: { title: 'Planets, atoms and antennas', story: 'Gravity, light and sound spread out in spheres. In spherical coordinates a ball is a box: 0 ≤ ρ ≤ R, 0 ≤ φ ≤ π, 0 ≤ θ ≤ 2π. The factor ρ² sin φ is |det J| of the map, the 3D version of polar\'s r. It is how Newton\'s shell theorem and the hydrogen atom\'s orbitals are computed.' },
    math: [
      '$x = \\rho\\sin\\varphi\\cos\\theta$, $y = \\rho\\sin\\varphi\\sin\\theta$, $z = \\rho\\cos\\varphi$: ρ is the distance from the origin, φ the angle down from the north pole, θ the compass angle.',
      'The 3 × 3 Jacobian has $\\det J = \\rho^2\\sin\\varphi$, so $dV = \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta$.',
      'Volume of a ball: $\\int_0^{2\\pi}\\int_0^\\pi\\int_0^R \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta = 2\\pi \\cdot 2 \\cdot \\tfrac{R^3}{3} = \\tfrac43\\pi R^3$. Archimedes\' result, now with no square roots.',
    ],
    notation: [{ tex: t`dV = \rho^2 \sin\varphi\,d\rho\,d\varphi\,d\theta`, say: 'The volume element in spherical coordinates.' }],
    predict: { question: 'Why sin φ? What happens to the small box near the north pole?', answer: 'Near φ = 0 the circles of latitude are tiny, so a step dθ moves almost nowhere: the box is thin, and sin φ → 0.' },
    code: [{ append: `function sphericalIntegral(f, R, n = 20) {
  const g = (rho, phi, theta) => {
    const s = Math.sin(phi)
    return f(rho * s * Math.cos(theta), rho * s * Math.sin(theta), rho * Math.cos(phi)) * rho * rho * s
  }
  return tripleIntegral(g, 0, R, 0, Math.PI, 0, 2 * Math.PI, n)
}` }],
    explain: [
      { code: 'function sphericalIntegral(f, R, n = 20) {', meaning: 'The integral of f(x, y, z) over the ball of radius R centred at the origin.' },
      { code: '  const g = (rho, phi, theta) => {', meaning: 'The integrand in spherical coordinates.' },
      { code: '    const s = Math.sin(phi)', meaning: 'sin φ is used three times, so compute it once.' },
      { code: '    return f(rho * s * Math.cos(theta), rho * s * Math.sin(theta), rho * Math.cos(phi)) * rho * rho * s', meaning: 'f at the point, times the volume factor ρ² sin φ.' },
      { code: '  return tripleIntegral(g, 0, R, 0, Math.PI, 0, 2 * Math.PI, n)', meaning: 'Over the box 0 ≤ ρ ≤ R, 0 ≤ φ ≤ π, 0 ≤ θ ≤ 2π: the ball.' },
    ],
    tryIt: ['sphericalIntegral((x, y, z) => 1, 1)', '4 * Math.PI / 3', 'sphericalIntegral((x, y, z) => 1, 2) / sphericalIntegral((x, y, z) => 1, 1)', 'sphericalIntegral((x, y, z) => x * x + y * y + z * z, 1)', 'sphericalIntegral((x, y, z) => z, 1)', 'determinant(jacobian(([r, p, t]) => [r * Math.sin(p) * Math.cos(t), r * Math.sin(p) * Math.sin(t), r * Math.cos(p)], [2, 1, 0.5]))', '4 * Math.sin(1)'],
    checks: [
      { call: 'sphericalIntegral((x, y, z) => 1, 1)', expect: 4 * Math.PI / 3, tolerance: 1e-5, message: 'The unit ball has volume 4π/3.' },
      { call: 'sphericalIntegral((x, y, z) => x * x + y * y + z * z, 1)', expect: 4 * Math.PI / 5, tolerance: 1e-4, message: '∫∫∫ ρ² dV = 4π ∫₀¹ ρ⁴ dρ = 4π/5.' },
    ],
    quiz: [
      { q: 'The ball of radius 2 has 8 times the volume of radius 1. Why?', options: ['Volume scales with the cube of length: 2³', 'Because 4π/3 · 2', 'It is 4 times', 'Rounding'], answer: 0, why: 'ρ² dρ integrates to R³/3.' },
      { q: 'The last try-it computes det J of the spherical map at ρ = 2, φ = 1. What should it equal?', options: ['ρ² sin φ = 4 sin 1 ≈ 3.37', '1', 'ρ = 2', '0'], answer: 0, why: 'The determinant of the 3 × 3 Jacobian is the volume factor.' },
    ],
    explainBack: { prompt: 'Explain how the module computes integrals over regions, and why polar and spherical coordinates need the factors r and ρ² sin φ.', model: 'A double integral is a volume: slice the solid at each x, find the slice\'s area with a one-variable integral in y, then add the slices with an integral in x (Fubini says the order does not matter). Curved regions just move the inner limits: from bottom(x) to top(x), or across from left(y) to right(y), whichever is easier. A triple integral is a double integral inside a single one. To change coordinates through a map T(u, v), note that close up T is linear, given by its Jacobian, and a linear map scales areas by |det|; so a tiny box du dv becomes a patch of area |det J| du dv, and the integrand gets that factor. For polar coordinates det J = r, for spherical ρ² sin φ. They turn disks and balls into rectangles and boxes, which removes the square-root edges that made Simpson inaccurate.' },
  },
]
