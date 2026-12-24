// Capstone: complex numbers and Fourier series, in complex.js. Complex numbers as points of the plane,
// multiplication as rotate-and-scale, Euler's formula checked with Taylor series, complex eigenvalues, Fourier
// coefficients as integrals, partial sums and the Gibbs overshoot, and a spring driven by a square wave.
// Each step adds 3–15 lines.
const t = String.raw
const M = 'Capstone: complex numbers and Fourier series'

const BOX = `const box = { xmin: -3.2, xmax: 3.2, ymin: -2, ymax: 2, width: view.width, height: view.height }
drawGraph(ctx, box, [])`

export const capstone = [
  {
    id: 'gr-complex', module: M, title: 'Complex numbers are points of the plane', minutes: 14,
    objective: 'Represent a + bi as the pair [a, b], add like vectors, and multiply with i² = −1.',
    why: { title: 'The number that "does not exist"', story: 'Cardano met square roots of negative numbers in 1545 while solving cubics, and called them useless. Two centuries later Wessel, Argand and Gauss saw the truth: a + bi is just the point (a, b), and multiplying by i turns the plane a quarter turn. Complex numbers then became the language of waves, electrical engineering and quantum physics.' },
    math: [
      'A **complex number** z = a + bi is the point (a, b). Adding is adding vectors: $(a + bi) + (c + di) = (a + c) + (b + d)i$.',
      'Multiplying uses $i^2 = -1$: $(a + bi)(c + di) = (ac - bd) + (ad + bc)i$.',
      'Multiplying by i sends (a, b) to (−b, a): a quarter turn anticlockwise. Twice is a half turn: $i^2 = -1$.',
    ],
    notation: [{ tex: t`(a + bi)(c + di) = (ac - bd) + (ad + bc)\,i`, say: 'Complex multiplication.' }],
    predict: { question: '(1 + 2i)(3 − i)?', answer: '3 − i + 6i − 2i² = 3 + 5i + 2 = 5 + 5i.' },
    code: [{ append: `function cmul(z, w) {
  return [z[0] * w[0] - z[1] * w[1], z[0] * w[1] + z[1] * w[0]]
}

function ctext(z) {
  return z[0] + (z[1] < 0 ? ' - ' : ' + ') + Math.abs(z[1]) + 'i'
}` }],
    explain: [
      { code: 'function cmul(z, w) {', meaning: 'Multiply two complex numbers, each stored as [real part, imaginary part].' },
      { code: '  return [z[0] * w[0] - z[1] * w[1], z[0] * w[1] + z[1] * w[0]]', meaning: 'Expand (a + bi)(c + di) and use i² = −1: real part ac − bd, imaginary part ad + bc.' },
      { code: 'function ctext(z) {', meaning: 'Write a complex number the usual way, as "a + bi".' },
      { code: "  return z[0] + (z[1] < 0 ? ' - ' : ' + ') + Math.abs(z[1]) + 'i'", meaning: 'Real part, then a minus or plus sign, then the size of the imaginary part with an i.' },
    ],
    picture: `${BOX}
const z = [1, 0.8]
drawArrow(ctx, box, [0, 0], z, colors.curves[0])
drawArrow(ctx, box, [0, 0], cmul(z, [0, 1]), colors.curves[1])
drawArrow(ctx, box, [0, 0], cmul(z, cmul([0, 1], [0, 1])), colors.curves[2])
drawArrow(ctx, box, [0, 0], cmul(z, [1.2, 0.9]), colors.curves[3])`,
    tryIt: ['ctext(cmul([1, 2], [3, -1]))', 'cmul([0, 1], [0, 1])', 'add([1, 2], [3, -1])', 'cmul([2, 3], [0, 1])', 'ctext(cmul([1, 1], [1, 1]))'],
    checks: [
      { call: 'cmul([1, 2], [3, -1])', expect: [5, 5], tolerance: 1e-12, message: '(1 + 2i)(3 − i) = 5 + 5i.' },
      { call: 'cmul([0, 1], [0, 1])', expect: [-1, 0], tolerance: 1e-12, message: 'i² = −1.' },
      { call: 'ctext([2, -3])', expect: '2 - 3i', message: 'Write 2 − 3i with a minus sign.' },
    ],
    quiz: [
      { q: 'In the picture, the arrows are z, iz, i²z and (1.2 + 0.9i)z. What does multiplying by i do?', options: ['Turns z a quarter turn anticlockwise, same length', 'Doubles it', 'Reflects it', 'Nothing'], answer: 0, why: 'i(a + bi) = −b + ai, which is (a, b) turned by 90°.' },
      { q: '(1 + i)² = ?', options: ['2i', '2', '0', '1 + i'], answer: 0, why: '1 + 2i + i² = 2i.' },
    ],
    recall: [
      { q: 'What does rotation(θ) do to a vector?', a: 'Turns it anticlockwise by θ about the origin, keeping its length.' },
      { q: 'What does charRoots return when c² < 4mk?', a: 'Complex roots α ± iω: the decay rate and the frequency of an underdamped spring.' },
      { q: 'What is the Taylor series of eˣ?', a: '1 + x + x²/2! + x³/3! + …, convergent for every x.' },
      { q: 'Why did eigenvalues(rotation(1)) return [] ?', a: 'The characteristic polynomial has no real roots: the eigenvalues are complex.' },
    ],
  },
  {
    id: 'gr-complex-polar', module: M, title: 'Length and angle: multiplying is rotating and scaling', minutes: 14,
    objective: 'Write a complex number by its length and angle, and see that multiplying multiplies lengths and adds angles.',
    why: { title: 'The secret of the multiplication', story: 'In rectangular form, complex multiplication looks like an arbitrary rule. In polar form it is beautiful: lengths multiply and angles add. De Moivre used this in 1722 to find powers and roots; it is why a single complex multiplication can rotate an image, and why the electrical grid is analysed with complex numbers.' },
    math: [
      'Every z ≠ 0 is $r(\\cos\\theta + i\\sin\\theta)$ with **modulus** $r = |z| = \\sqrt{a^2 + b^2}$ and **argument** $\\theta = \\arg z$ (atan2(b, a)).',
      'Multiply two and use the angle-sum formulas: $r_1r_2(\\cos(\\theta_1 + \\theta_2) + i\\sin(\\theta_1 + \\theta_2))$. **Lengths multiply, angles add.**',
      'So $z^n$ has length $r^n$ and angle nθ: **De Moivre\'s formula**. And multiplying by z is the matrix $\\begin{pmatrix}a & -b\\\\ b & a\\end{pmatrix}$, a rotation times a stretch.',
    ],
    notation: [{ tex: t`|zw| = |z|\,|w|, \qquad \arg(zw) = \arg z + \arg w`, say: 'Multiplication in polar form.' }],
    predict: { question: '(1 + i)⁸ without expanding?', answer: '|1 + i| = √2, angle 45°. Eighth power: length 16, angle 360°: 16.' },
    code: [{ append: `function cabs(z) {
  return Math.hypot(z[0], z[1])
}

function carg(z) {
  return Math.atan2(z[1], z[0])
}

function fromPolar(r, theta) {
  return [r * Math.cos(theta), r * Math.sin(theta)]
}` }],
    explain: [
      { code: 'function cabs(z) {', meaning: 'The modulus |z|: the distance from 0.' },
      { code: '  return Math.hypot(z[0], z[1])', meaning: '√(a² + b²), by Pythagoras.' },
      { code: 'function carg(z) {', meaning: 'The argument: the angle from the positive real axis, between −π and π.' },
      { code: '  return Math.atan2(z[1], z[0])', meaning: 'atan2 looks at both signs, so it knows which quarter the point is in (plain atan(b/a) cannot).' },
      { code: 'function fromPolar(r, theta) {', meaning: 'The complex number with length r and angle θ.' },
      { code: '  return [r * Math.cos(theta), r * Math.sin(theta)]', meaning: 'Go r along the direction θ.' },
    ],
    tryIt: ['cabs(cmul([3, 4], [1, 1]))', 'cabs([3, 4]) * cabs([1, 1])', 'carg(cmul([0, 2], [1, 1]))', 'carg([0, 2]) + carg([1, 1])', 'fromPolar(16, 8 * Math.PI / 4)', 'cmul(cmul(cmul([1, 1], [1, 1]), cmul([1, 1], [1, 1])), cmul(cmul([1, 1], [1, 1]), cmul([1, 1], [1, 1])))'],
    checks: [
      { call: 'cabs([3, 4])', expect: 5, tolerance: 1e-12, message: '|3 + 4i| = 5.' },
      { call: 'carg([-1, 0])', expect: Math.PI, tolerance: 1e-12, message: '−1 is at angle π.' },
      { call: 'fromPolar(2, Math.PI / 2)', expect: [0, 2], tolerance: 1e-12, message: 'Length 2, angle 90°: 2i.' },
    ],
    quiz: [
      { q: 'Why does carg use atan2(b, a) rather than atan(b / a)?', options: ['atan(b/a) cannot tell 1 + i from −1 − i: the ratio is the same', 'atan2 is faster', 'atan does not exist', 'No reason'], answer: 0, why: 'atan2 sees both signs and returns the full angle.' },
    ],
  },
  {
    id: 'gr-euler-formula', module: M, title: 'Euler\'s formula', minutes: 15,
    objective: 'Define e^z by its Taylor series using cmul, and check that e^(iθ) = cos θ + i sin θ.',
    why: { title: 'The most remarkable formula', story: 'Euler put iθ into the series for eˣ in 1748. The even powers gave the series for cos θ, the odd ones i times sin θ. So e^(iθ) is the point at angle θ on the unit circle, and at θ = π, e^(iπ) + 1 = 0 links the five most important numbers in mathematics. Feynman called it "our jewel".' },
    math: [
      '$e^z = \\sum_{n \\ge 0} \\frac{z^n}{n!}$ makes sense for complex z: just multiply with cmul.',
      'For z = iθ the powers of i cycle 1, i, −1, −i. Real terms: $1 - \\frac{\\theta^2}{2!} + \\frac{\\theta^4}{4!} - \\dots = \\cos\\theta$. Imaginary terms: $\\theta - \\frac{\\theta^3}{3!} + \\dots = \\sin\\theta$.',
      'So $e^{i\\theta} = \\cos\\theta + i\\sin\\theta$, and $e^{a + ib} = e^a(\\cos b + i\\sin b)$. Lengths multiply and angles add because exponents add.',
    ],
    notation: [{ tex: t`e^{i\theta} = \cos\theta + i\sin\theta, \qquad e^{i\pi} + 1 = 0`, say: 'Euler\'s formula and Euler\'s identity.' }],
    predict: { question: 'What is e^(iπ/2)?', answer: 'cos 90° + i sin 90° = i.' },
    code: [{ append: `function expSeries(z, terms = 30) {
  let total = [0, 0]
  let term = [1, 0]
  for (let n = 0; n < terms; n = n + 1) {
    total = add(total, term)
    term = scale(1 / (n + 1), cmul(term, z))
  }
  return total
}

function cexp(z) {
  return fromPolar(Math.exp(z[0]), z[1])
}` }],
    explain: [
      { code: 'function expSeries(z, terms = 30) {', meaning: 'e^z from its Taylor series, adding 30 terms, with complex arithmetic.' },
      { code: '  let total = [0, 0]', meaning: 'The running sum, starting at 0.' },
      { code: '  let term = [1, 0]', meaning: 'The current term zⁿ/n!, starting with z⁰/0! = 1.' },
      { code: '  for (let n = 0; n < terms; n = n + 1) {', meaning: 'Term by term.' },
      { code: '    total = add(total, term)', meaning: 'Add it in (complex addition is vector addition).' },
      { code: '    term = scale(1 / (n + 1), cmul(term, z))', meaning: 'The next term from this one: zⁿ⁺¹/(n + 1)! = zⁿ/n! × z/(n + 1). No factorials or powers computed from scratch.' },
      { code: '  return total', meaning: 'The sum.' },
      { code: 'function cexp(z) {', meaning: 'e^z by Euler\'s formula: length e^a, angle b.' },
      { code: '  return fromPolar(Math.exp(z[0]), z[1])', meaning: 'e^(a + ib) = eᵃ(cos b + i sin b).' },
    ],
    picture: `${BOX}
plotParametric(ctx, box, s => expSeries([0, s])[0], s => expSeries([0, s])[1], 0, 2 * Math.PI, colors.curves[0])
for (let k = 0; k < 12; k = k + 1) {
  const p = expSeries([0, k * Math.PI / 6], k + 2)
  dot(ctx, toScreenX(p[0], box), toScreenY(p[1], box), colors.curves[3])
}`,
    tryIt: ['expSeries([0, Math.PI])', 'cexp([0, Math.PI])', 'expSeries([0, Math.PI / 2])', 'expSeries([1, 0])', 'expSeries([1, 2])', 'cexp([1, 2])', 'expSeries([0, Math.PI], 5)'],
    checks: [
      { call: 'expSeries([0, Math.PI])', expect: [-1, 0], tolerance: 1e-12, message: 'e^(iπ) = −1.' },
      { call: 'expSeries([1, 2])', expect: [Math.E * Math.cos(2), Math.E * Math.sin(2)], tolerance: 1e-12, message: 'The series and Euler\'s formula agree.' },
      { call: 'cexp([0, Math.PI / 2])', expect: [0, 1], tolerance: 1e-12, message: 'e^(iπ/2) = i.' },
    ],
    quiz: [
      { q: 'In the picture, the dots use only k + 2 terms for angle kπ/6. Why do the far ones drift off the circle?', options: ['Too few terms for larger angles: the truncated series has not converged', 'Euler\'s formula fails there', 'Rounding', 'The circle is wrong'], answer: 0, why: 'Bigger |z| needs more terms; 30 is plenty up to about |z| = 10.' },
      { q: 'Why does e^(iθ) always have length 1?', options: ['cos²θ + sin²θ = 1', 'Because e > 1', 'By definition', 'It does not'], answer: 0, why: 'A pure turn: no stretching.' },
    ],
  },
  {
    id: 'gr-complex-eigen', module: M, title: 'Complex eigenvalues: the hidden turn', minutes: 14,
    objective: 'Find the complex eigenvalues of a 2 × 2 matrix, and read a rotation\'s angle from them.',
    why: { title: 'What rotations were hiding', story: 'In Part 4 a rotation had no real eigenvalues: no direction stays put. With complex numbers it has two, e^(iθ) and e^(−iθ), and their angle is the rotation angle. The spirals of Part 6 were the same thing: complex eigenvalues α ± iω, where α is the growth and ω the turning.' },
    math: [
      'From the trace T and determinant D, $\\lambda = \\frac T2 \\pm \\sqrt{\\frac{T^2}{4} - D}$. If $\\frac{T^2}{4} < D$, the root is imaginary: $\\lambda = \\frac T2 \\pm i\\sqrt{D - \\frac{T^2}{4}}$.',
      'rotation(θ) has T = 2cos θ, D = 1: $\\lambda = \\cos\\theta \\pm i\\sin\\theta = e^{\\pm i\\theta}$. Length 1 (no stretch), angle θ (the turn).',
      'For $\\mathbf Y\' = A\\mathbf Y$ with eigenvalues α ± iω, solutions are $e^{\\alpha t}$ times turning at rate ω: the spiral, now explained.',
    ],
    notation: [{ tex: t`\lambda = \frac{T}{2} \pm i\sqrt{D - \frac{T^2}{4}}`, say: 'Complex eigenvalues from the trace and determinant.' }],
    predict: { question: 'Eigenvalues of [[0, −1], [1, 0]] (a quarter turn)?', answer: 'T = 0, D = 1: ±i. Multiplying by i is a quarter turn, as in the first step.' },
    code: [{ append: `function complexEigen2(A) {
  const T = A[0][0] + A[1][1]
  const gap = T * T / 4 - det2(A)
  if (gap >= 0) return [[T / 2 + Math.sqrt(gap), 0], [T / 2 - Math.sqrt(gap), 0]]
  return [[T / 2, Math.sqrt(-gap)], [T / 2, -Math.sqrt(-gap)]]
}` }],
    explain: [
      { code: 'function complexEigen2(A) {', meaning: 'Both eigenvalues of a 2 × 2 matrix, as complex numbers, even when they are not real.' },
      { code: '  const T = A[0][0] + A[1][1]', meaning: 'The trace: their sum.' },
      { code: '  const gap = T * T / 4 - det2(A)', meaning: 'What sits under the square root in the quadratic formula.' },
      { code: '  if (gap >= 0) return [[T / 2 + Math.sqrt(gap), 0], [T / 2 - Math.sqrt(gap), 0]]', meaning: 'Real eigenvalues: imaginary parts 0.' },
      { code: '  return [[T / 2, Math.sqrt(-gap)], [T / 2, -Math.sqrt(-gap)]]', meaning: 'A negative gap: √gap = i√(−gap), giving the pair T/2 ± i√(−gap).' },
    ],
    tryIt: ['complexEigen2([[0, -1], [1, 0]])', 'complexEigen2(rotation(1))', 'carg(complexEigen2(rotation(1))[0])', 'cabs(complexEigen2(rotation(1))[0])', 'complexEigen2([[0, 1], [-2, -0.4]])', 'charRoots(1, 0.4, 2)', 'complexEigen2([[2, 1], [1, 2]])'],
    checks: [
      { call: 'complexEigen2([[0, -1], [1, 0]])', expect: [[0, 1], [0, -1]], tolerance: 1e-12, message: 'A quarter turn has eigenvalues ±i.' },
      { call: 'carg(complexEigen2(rotation(1))[0])', expect: 1, tolerance: 1e-12, message: 'The angle of rotation(1)\'s eigenvalue is the rotation angle 1.' },
      { call: 'complexEigen2([[2, 1], [1, 2]])', expect: [[3, 0], [1, 0]], tolerance: 1e-12, message: 'Real eigenvalues have imaginary part 0.' },
    ],
    quiz: [
      { q: 'The spring matrix [[0, 1], [−2, −0.4]] has eigenvalues −0.2 ± 1.4i, and charRoots(1, 0.4, 2) gives re −0.2, im 1.4. Coincidence?', options: ['No: the system\'s matrix has the characteristic equation r² + 0.4r + 2 = 0', 'Yes', 'Only approximately', 'Rounding'], answer: 0, why: 'det(A − λI) = λ² + 0.4λ + 2 for that matrix: the same polynomial.' },
    ],
  },
  {
    id: 'gr-fourier-coefficients', module: M, title: 'Fourier coefficients: how much of each wave', minutes: 15,
    objective: 'Find how much of cos kx and sin kx a function on [−π, π] contains, by integrating.',
    why: { title: 'Heat, sound and every signal', story: 'Joseph Fourier claimed in 1807, to great scepticism, that any function, even one with jumps, is a sum of sines and cosines. He needed it to solve the heat equation. Today it is how your phone compresses music (MP3), images (JPEG) and how MRI scanners build pictures. The amounts of each wave come from an integral, a projection like the dot products of Part 4.' },
    math: [
      'On [−π, π], the waves 1, cos x, sin x, cos 2x, sin 2x, … are **orthogonal**: the integral of the product of two different ones is 0. Integrals act like dot products.',
      'So, as in projection, $a_k = \\frac1\\pi\\int_{-\\pi}^{\\pi} f(x)\\cos kx\\,dx$ and $b_k = \\frac1\\pi\\int_{-\\pi}^{\\pi} f(x)\\sin kx\\,dx$.',
      'Square wave (−1 on (−π, 0), +1 on (0, π)): it is odd, so every $a_k = 0$, and $b_k = \\frac{4}{k\\pi}$ for odd k, 0 for even k.',
    ],
    notation: [{ tex: t`b_k = \frac{1}{\pi}\int_{-\pi}^{\pi} f(x)\sin(kx)\,dx`, say: 'The sine coefficients.' }],
    predict: { question: 'Fourier coefficients of f(x) = sin 3x?', answer: 'b₃ = 1, everything else 0: it is already one wave.' },
    code: [{ append: `function fourierCoefficients(f, n) {
  const coeffs = []
  for (let k = 0; k <= n; k = k + 1) {
    const a = simpson(x => f(x) * Math.cos(k * x), -Math.PI, Math.PI, 2000) / Math.PI
    const b = simpson(x => f(x) * Math.sin(k * x), -Math.PI, Math.PI, 2000) / Math.PI
    coeffs.push([a, b])
  }
  return coeffs
}` }],
    explain: [
      { code: 'function fourierCoefficients(f, n) {', meaning: 'The amounts [aₖ, bₖ] of cos kx and sin kx in f, for k = 0 to n.' },
      { code: '  const coeffs = []', meaning: 'One pair per k.' },
      { code: '  for (let k = 0; k <= n; k = k + 1) {', meaning: 'k = 0 is the constant wave.' },
      { code: '    const a = simpson(x => f(x) * Math.cos(k * x), -Math.PI, Math.PI, 2000) / Math.PI', meaning: 'Project f onto cos kx: integrate the product over one period. 2000 strips, because f may jump.' },
      { code: '    const b = simpson(x => f(x) * Math.sin(k * x), -Math.PI, Math.PI, 2000) / Math.PI', meaning: 'The same for sin kx.' },
      { code: '    coeffs.push([a, b])', meaning: 'Store the pair.' },
      { code: '  return coeffs', meaning: 'coeffs[k] is [aₖ, bₖ].' },
    ],
    tryIt: ['fourierCoefficients(x => Math.sin(3 * x), 4)', 'fourierCoefficients(x => Math.sign(Math.sin(x)), 5)', '4 / Math.PI', '4 / (3 * Math.PI)', 'fourierCoefficients(x => x * x, 3)'],
    checks: [
      { call: 'fourierCoefficients(x => Math.sin(3 * x), 4)[3][1]', expect: 1, tolerance: 1e-9, message: 'sin 3x contains exactly one of sin 3x.' },
      { call: 'fourierCoefficients(x => Math.sign(Math.sin(x)), 3)[1][1]', expect: 4 / Math.PI, tolerance: 1e-3, message: 'The square wave\'s b₁ is 4/π.' },
      { call: 'fourierCoefficients(x => 1, 2)[0][0]', expect: 2, tolerance: 1e-9, message: 'For f = 1, a₀ = (1/π)·2π = 2 (the constant term is a₀/2).' },
    ],
    quiz: [
      { q: 'Why are all the aₖ of the square wave 0?', options: ['It is odd, and odd × cos (even) is odd: its integral over [−π, π] is 0', 'It has no cosines by definition', 'Rounding', 'They are not'], answer: 0, why: 'Symmetry does the work.' },
      { q: 'For x², which coefficients vanish?', options: ['All bₖ: x² is even', 'All aₖ', 'None', 'All'], answer: 0, why: 'Even × sin is odd.' },
    ],
  },
  {
    id: 'gr-fourier-sum', module: M, title: 'Building a square wave from sines', minutes: 14,
    objective: 'Add up the first terms of a Fourier series, draw them, and see the overshoot at the jump.',
    why: { title: 'Corners from smooth waves', story: 'How can smooth sines make a sharp corner? Add more and more of them and the sum hugs the square wave ever more closely, except right by the jump, where it overshoots by about 9% however many terms you take. Josiah Gibbs explained this in 1899 after a physicist\'s machine for adding waves showed the stubborn spike.' },
    math: [
      'The partial sum $S_N(x) = \\frac{a_0}{2} + \\sum_{k=1}^N (a_k\\cos kx + b_k\\sin kx)$.',
      'For the square wave: $S_N = \\frac4\\pi\\left(\\sin x + \\frac{\\sin 3x}{3} + \\frac{\\sin 5x}{5} + \\dots\\right)$.',
      'Away from the jumps $S_N \\to f$. At a jump it converges to the midpoint, and just beside it the peak stays about 1.18 (the **Gibbs phenomenon**), only getting narrower.',
    ],
    notation: [{ tex: t`S_N(x) = \frac{a_0}{2} + \sum_{k=1}^{N}\big(a_k\cos kx + b_k\sin kx\big)`, say: 'The N-th partial sum of the Fourier series.' }],
    predict: { question: 'S_N(π/2) for the square wave, as N grows?', answer: '(4/π)(1 − 1/3 + 1/5 − …) = (4/π)(π/4) = 1. Leibniz\'s series!' },
    code: [{ append: `function fourierSum(coeffs) {
  return x => coeffs.reduce((total, [a, b], k) => total + (k === 0 ? a / 2 : a * Math.cos(k * x) + b * Math.sin(k * x)), 0)
}` }],
    explain: [
      { code: 'function fourierSum(coeffs) {', meaning: 'The partial sum S_N as a function of x, from a list of coefficient pairs.' },
      { code: '  return x => coeffs.reduce((total, [a, b], k) => total + (k === 0 ? a / 2 : a * Math.cos(k * x) + b * Math.sin(k * x)), 0)', meaning: 'Add a₀/2, then aₖ cos kx + bₖ sin kx for each k. reduce walks the list, carrying the running total; its third argument k is the position.' },
    ],
    picture: `${BOX}
const square = x => Math.sign(Math.sin(x))
plotFunction(ctx, box, square, colors.grid || colors.ink)
const coeffs = fourierCoefficients(square, 25)
for (const [N, i] of [[1, 0], [3, 1], [9, 2], [25, 3]]) plotFunction(ctx, box, fourierSum(coeffs.slice(0, N + 1)), colors.curves[i])`,
    tryIt: ['fourierSum(fourierCoefficients(x => Math.sign(Math.sin(x)), 25))(Math.PI / 2)', 'fourierSum(fourierCoefficients(x => Math.sign(Math.sin(x)), 25))(0)', '(S => Math.max(...[...Array(200)].map((_, i) => S(i * 0.003))))(fourierSum(fourierCoefficients(x => Math.sign(Math.sin(x)), 25)))', 'fourierSum(fourierCoefficients(x => x * x, 10))(1)'],
    checks: [
      { call: 'fourierSum([[2, 0], [0, 1]])(Math.PI / 2)', expect: 2, tolerance: 1e-12, message: 'a₀/2 + b₁ sin(π/2) = 1 + 1.' },
      { call: 'fourierSum(fourierCoefficients(x => Math.sin(3 * x) + Math.cos(x), 4))(0.7)', expect: Math.sin(2.1) + Math.cos(0.7), tolerance: 1e-8, message: 'A sum of a few waves is rebuilt exactly.' },
    ],
    quiz: [
      { q: 'At the jump x = 0 the partial sums all give 0. Why?', options: ['Every sin kx is 0 there: the series picks the midpoint of the jump', 'The square wave is 0 there', 'Rounding', 'They give 1'], answer: 0, why: 'Fourier series converge to the average of the two sides at a jump.' },
      { q: 'The third try-it measures the peak beside the jump with 25 terms: about 1.18. With 1000 terms it would be…', options: ['Still about 1.18, just narrower', 'Exactly 1', '2', '0'], answer: 0, why: 'The Gibbs overshoot never goes away; it only squeezes closer to the jump.' },
    ],
  },
  {
    id: 'gr-fourier-spring', module: M, title: 'Everything together: a spring pushed by a square wave', minutes: 15,
    objective: 'Predict which harmonic of a square-wave push a spring responds to, by combining Fourier series with resonance.',
    why: { title: 'Why a guitar string sings one note', story: 'Push a spring with a square wave and it does not simply follow. Fourier splits the push into sines of frequency 1, 3, 5, …; each one is answered with the amplitude formula from the resonance step. If the spring\'s natural frequency is 3, the third harmonic, though only a third as strong, wins. Your ear does the same split when you hear an instrument\'s overtones.' },
    math: [
      'A linear equation answers a sum of pushes with the sum of the answers (**superposition**). So push with $\\sum b_k\\sin kt$ and get $\\sum b_k A(k)\\sin(kt - \\varphi_k)$.',
      'The response to harmonic k has size $|b_k| \\cdot A(k)$, with $A(\\omega) = 1/\\sqrt{(k_s - m\\omega^2)^2 + (c\\omega)^2}$ from the resonance step.',
      'Natural frequency $\\sqrt{k_s/m} = 3$ and light friction: harmonic 3 has $b_3 = \\frac{4}{3\\pi}$, but $A(3)$ is huge, so it dominates.',
      'Every part of this course is in this one step: integrals (Simpson) for the coefficients, the spring equation and its resonance, complex numbers behind the phases, and RK4 to check.',
    ],
    notation: [{ tex: t`\text{response}_k = |b_k|\,A(k)`, say: 'The size of the spring\'s answer to the k-th harmonic.' }],
    predict: { question: 'A spring with natural frequency 3 is pushed by the square wave. Which harmonic dominates its motion?', answer: 'The third: it is in resonance, even though b₃ is only a third of b₁.' },
    code: [{ append: `function harmonicResponse(coeffs, m, c, k) {
  return coeffs.map(([a, b], n) => cabs([a, b]) * amplitude(m, c, k, n))
}` }],
    explain: [
      { code: 'function harmonicResponse(coeffs, m, c, k) {', meaning: 'For each harmonic n of the push, how big the spring\'s answer is.' },
      { code: '  return coeffs.map(([a, b], n) => cabs([a, b]) * amplitude(m, c, k, n))', meaning: 'The size of the push at frequency n, √(aₙ² + bₙ²) (cabs, from this module), times the spring\'s amplitude factor at that frequency (from the resonance step).' },
    ],
    picture: `const box = { xmin: -1, xmax: 20, ymin: -2, ymax: 2, width: view.width, height: view.height }
drawGraph(ctx, box, [])
const push = s => Math.sign(Math.sin(s))
const motion = solveODE(rk4System, (s, [y, v]) => [v, push(s) - 0.1 * v - 9 * y], 0, [0, 0], 20, 2000)
plotFunction(ctx, box, s => push(s) / 2, colors.grid || colors.ink)
drawPath(ctx, box, motion.map(([s, [y]]) => [s, y]), colors.curves[1])`,
    tryIt: ['harmonicResponse(fourierCoefficients(x => Math.sign(Math.sin(x)), 7), 1, 0.1, 9)', 'harmonicResponse(fourierCoefficients(x => Math.sign(Math.sin(x)), 7), 1, 0.1, 25)', 'harmonicResponse(fourierCoefficients(x => Math.sign(Math.sin(x)), 7), 1, 0.1, 2)'],
    checks: [
      { call: 'harmonicResponse([[0, 0], [0, 1], [0, 0.5]], 1, 0, 9)', expect: [0, 0.125, 0.1], tolerance: 1e-12, message: 'Each harmonic\'s size times A(n): 1 × 1/8 and 0.5 × 1/5.' },
    ],
    quiz: [
      { q: 'In the picture (the push drawn at half height), the spring wiggles about three times per swing of the push. Why?', options: ['Its natural frequency is 3, so it resonates with the third harmonic of the square wave', 'The push has frequency 3', 'RK4 error', 'Friction'], answer: 0, why: 'The first try-it shows harmonic 3\'s response is far bigger than harmonic 1\'s.' },
      { q: 'Retune the spring to natural frequency 5 (k = 25). Which harmonic wins now?', options: ['The fifth', 'The first', 'The third', 'None'], answer: 0, why: 'Try-it 2. This is how a radio tunes in one station from all the waves in the air.' },
    ],
    explainBack: { prompt: 'Explain, in your own words, how this capstone ties complex numbers, Fourier series and differential equations together.', model: 'Complex numbers are points of the plane; adding is vector addition and multiplying multiplies lengths and adds angles, so multiplying by e^(iθ) is a rotation. Putting iθ into the Taylor series of e^x gives Euler\'s formula e^(iθ) = cos θ + i sin θ, so waves are complex exponentials. A rotation matrix, which has no real eigenvalues, has the complex eigenvalues e^(±iθ); a spiral\'s eigenvalues α ± iω give its growth and its turning. Fourier series write a periodic function as a sum of sines and cosines; because those waves are orthogonal, each coefficient is a projection, an integral of f times the wave, computed with Simpson. The partial sums approach f, with the Gibbs overshoot at jumps. Finally, a linear spring answers each harmonic of a push separately with the resonance amplitude, so a square-wave push excites most the harmonic nearest the spring\'s natural frequency; RK4 on the full equation shows exactly that.' },
  },
]
