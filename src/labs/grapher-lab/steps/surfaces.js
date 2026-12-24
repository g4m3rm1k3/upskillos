// Module 25: Surfaces. z = f(x, y) sampled on a grid, drawn as a wireframe, then as faces in
// painter's order, coloured by height and shaded with normals; then level curves and the gradient.
const t = String.raw
const M = 'Surfaces'

const SETUP = `const view3 = { width: canvas.width, height: canvas.height, scale: 30, distance: 14 }
const camera = { turn: -0.6, tilt: 0.55 }
const f = makeFunction2("4exp(-(x^2 + y^2)/8) - 2", "x", "y")
ctx.fillStyle = colors.bg
ctx.fillRect(0, 0, canvas.width, canvas.height)
drawAxes3(ctx, view3, camera)`
const V3 = '{ width: 640, height: 400, scale: 40 }'
const CAM0 = '{ turn: 0, tilt: 0 }'
const FLAT = '[[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0]]'

export const surfaces = [
  {
    id: 'gr-surface-grid', module: M, title: 'A surface is a grid of heights', minutes: 12,
    objective: 'Sample z = f(x, y) on a square grid, giving a 2D table of 3D points.',
    why: { title: 'From curves to landscapes', story: 'y = f(x) gives a height above each point of a line. z = f(x, y) gives a height above each point of a floor: a landscape, a temperature map, a profit that depends on two prices. To draw it, do what you did for curves: sample. Only now the samples form a grid instead of a row.' },
    math: [
      'A **function of two variables** z = f(x, y) defines a **surface**: above the floor point (x, y), at height f(x, y).',
      'Sample x and y each at n + 1 evenly spaced values from −R to R. That gives $(n + 1)^2$ points, stored as a table: row i for the i-th x, column j for the j-th y.',
      'A grid of 30 × 30 squares means 961 points: enough for smooth pictures, few enough to draw quickly.',
    ],
    notation: [{ tex: t`p_{ij} = \big(x_i,\; y_j,\; f(x_i, y_j)\big), \qquad x_i = -R + \tfrac{2R}{n}\,i`, say: 'The grid point in row i, column j.' }],
    widget: 'surface-view',
    predict: { question: 'How many points in a grid with n = 4 gaps each way?', answer: '5 × 5 = 25.' },
    recall: [{"q":"What does toCamera do to a point, in order?","a":"Turns it about z by the camera's turn, then tips it about x by the tilt."},{"q":"Why do far points look smaller with perspective, and how does project do it?","a":"It multiplies by d/(d + depth): farther points are divided by more."},{"q":"From module 11: what does makeFunction2 give back?","a":"A function of two numbers, (x, y) → value, from one parsed tree."},{"q":"From module 9: what is the area function's derivative?","a":"The original function: A′(x) = f(x), the fundamental theorem."}],
    project: {"title":"surfaces.js","text":"Surfaces z = f(x, y) get **surfaces.js**: grids, faces, shading and contours. The arrow arithmetic they need (cross and dot products) will go in a separate file, vectors.js, because Part 4 builds a lot more on it."},
    code: [{ append: `function surfaceGrid(f, R, n) {
  const grid = []
  for (let i = 0; i <= n; i = i + 1) {
    const x = -R + 2 * R * i / n
    const row = []
    for (let j = 0; j <= n; j = j + 1) {
      const y = -R + 2 * R * j / n
      row.push([x, y, f(x, y)])
    }
    grid.push(row)
  }
  return grid
}` }],
    explain: [
      { code: 'function surfaceGrid(f, R, n) {', meaning: 'Sample the surface z = f(x, y) on an n × n grid of squares covering −R to R in both x and y.' },
      { code: 'const grid = []', meaning: 'A list of rows; each row a list of [x, y, z] points.' },
      { code: 'for (let i = 0; i <= n; i = i + 1) {', meaning: 'n + 1 rows, including both edges.' },
      { code: '    const x = -R + 2 * R * i / n', meaning: 'The i-th x, from −R to R in n steps.' },
      { code: 'const row = []', meaning: 'The points of this row.' },
      { code: 'for (let j = 0; j <= n; j = j + 1) {', meaning: 'n + 1 points along the row.' },
      { code: 'const y = -R + 2 * R * j / n', meaning: 'Evenly spaced y values, the same way as x.' },
      { code: '      row.push([x, y, f(x, y)])', meaning: 'One 3D point: the floor position and the height above it.' },
      { code: '    grid.push(row)', meaning: 'A row for each x: grid[i][j] is the point at x_i, y_j.' },
      { code: 'return grid', meaning: '(n + 1)² points of the surface.' },
    ],
    picture: `${SETUP}
for (const row of surfaceGrid(f, 5, 16)) for (const p of row) {
  const [px, py] = project(toCamera(p, camera), view3)
  dot(ctx, px, py, colors.curves[0])
}`,
    tryIt: ['surfaceGrid((x, y) => x + y, 1, 2)', 'surfaceGrid((x, y) => 0, 5, 30).flat().length'],
    checks: [
      { call: 'surfaceGrid((x, y) => x + y, 1, 2)', expect: [[[-1, -1, -2], [-1, 0, -1], [-1, 1, 0]], [[0, -1, -1], [0, 0, 0], [0, 1, 1]], [[1, -1, 0], [1, 0, 1], [1, 1, 2]]], message: 'With R = 1 and n = 2: x and y each take −1, 0, 1; grid[i][j] is [x_i, y_j, f].' },
      { call: 'surfaceGrid((x, y) => 0, 5, 30).flat().length', expect: 961, message: 'n = 30 gives 31 × 31 points.' },
    ],
    quiz: [
      { q: 'Doubling n makes the number of points roughly…', options: ['4 times larger', '2 times larger', '8 times larger', 'the same'], answer: 0, why: 'Both directions double.' },
    ],
  },
  {
    id: 'gr-wireframe', module: M, title: 'Wireframe: join the grid', minutes: 12,
    objective: 'Draw the surface as a net: join each grid point to its neighbours along rows and columns.',
    why: { title: 'A fishing net over the hills', story: 'Throw a fishing net over a landscape and its threads follow the shape. Drawing the grid lines of a surface does the same, and early computer graphics, and the first 3D graphing calculators, drew surfaces exactly like this.' },
    math: [
      'Along a row (fixed x), join p[i][j] to p[i][j+1]: that thread is the curve where the surface meets the plane x = x_i. Along a column, join p[i][j] to p[i+1][j].',
      'Each of the n + 1 rows has n segments, and so does each column: $2n(n + 1)$ segments in all.',
      'The weakness: you see through the surface, so front and back mix. That is the next problem.',
    ],
    predict: { question: 'How many segments for n = 2?', answer: '2 × 2 × 3 = 12.' },
    code: [{ append: `function drawWireframe(ctx, view3, camera, grid, color) {
  ctx.strokeStyle = color
  ctx.lineWidth = 1
  for (let i = 0; i < grid.length; i = i + 1) {
    for (let j = 0; j < grid[i].length; j = j + 1) {
      if (j + 1 < grid[i].length) line3(ctx, view3, camera, grid[i][j], grid[i][j + 1])
      if (i + 1 < grid.length) line3(ctx, view3, camera, grid[i][j], grid[i + 1][j])
    }
  }
}` }],
    explain: [
      { code: 'function drawWireframe(ctx, view3, camera, grid, color) {', meaning: 'Join each grid point to its neighbours: a net draped over the surface.' },
      { code: 'ctx.strokeStyle = color', meaning: 'The net\'s colour.' },
      { code: 'ctx.lineWidth = 1', meaning: 'Thin lines, so the net does not hide itself.' },
      { code: 'for (let i = 0; i < grid.length; i = i + 1) {', meaning: 'Every row…' },
      { code: 'for (let j = 0; j < grid[i].length; j = j + 1) {', meaning: '…and every point in it.' },
      { code: '      if (j + 1 < grid[i].length) line3(ctx, view3, camera, grid[i][j], grid[i][j + 1])', meaning: 'Join to the next point along the row, if there is one.' },
      { code: '      if (i + 1 < grid.length) line3(ctx, view3, camera, grid[i][j], grid[i + 1][j])', meaning: 'Join to the next point down the column, if there is one.' },
    ],
    picture: `${SETUP}
drawWireframe(ctx, view3, camera, surfaceGrid(f, 5, 20), colors.curves[0])`,
    tryIt: ['drawWireframe(ctx, { width: 640, height: 400, scale: 30, distance: 14 }, { turn: 0.4, tilt: 0.3 }, surfaceGrid(makeFunction2("sin(x) cos(y)", "x", "y"), 5, 20), colors.curves[1])'],
    checks: [
      { call: `record(ctx => drawWireframe(ctx, ${V3}, ${CAM0}, surfaceGrid((x, y) => 0, 1, 2), "red")).filter(op => op[0] === "moveTo").length`, expect: 12, message: 'n = 2 needs 12 segments: 2 along each of 3 rows and 3 columns.' },
      { call: `record(ctx => drawWireframe(ctx, ${V3}, ${CAM0}, surfaceGrid((x, y) => x, 1, 1), "red")).filter(op => op[0] === "moveTo" || op[0] === "lineTo").map(op => op.slice(0, 3)).slice(0, 4)`, expect: [['moveTo', 280, 240], ['lineTo', 280, 240], ['moveTo', 280, 240], ['lineTo', 360, 160]], message: 'Start with the first point: its row neighbour, then its column neighbour.' },
    ],
    quiz: [
      { q: 'What is the thread along a row of the wireframe?', options: ['The curve where the surface meets a plane x = constant', 'A level curve', 'A straight line', 'The gradient'], answer: 0, why: 'Along a row, x is fixed and y varies.' },
    ],
  },
  {
    id: 'gr-faces', module: M, title: 'From a net to faces', minutes: 10,
    objective: 'Group the grid into little four-cornered faces that can be filled with colour.',
    why: { title: 'Solid, not see-through', story: 'To hide the back of the surface, it must be solid: made of little panels that can be filled. Each square of the grid gives one panel with four corners, like a tile on a curved roof.' },
    math: [
      'The square between rows i, i + 1 and columns j, j + 1 has corners p[i][j], p[i+1][j], p[i+1][j+1], p[i][j+1], listed in order round the square.',
      'An n × n grid of squares gives n² faces. In 3D the four corners need not lie in one plane, but on a fine grid they nearly do.',
    ],
    predict: { question: 'How many faces for n = 30?', answer: '900.' },
    code: [{ append: `function gridFaces(grid) {
  const faces = []
  for (let i = 0; i + 1 < grid.length; i = i + 1) {
    for (let j = 0; j + 1 < grid[i].length; j = j + 1) {
      faces.push([grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]])
    }
  }
  return faces
}` }],
    explain: [
      { code: 'function gridFaces(grid) {', meaning: 'Turn the grid into faces: each small square of four neighbouring points is one patch of surface.' },
      { code: 'const faces = []', meaning: 'The list of four-cornered faces.' },
      { code: '  for (let i = 0; i + 1 < grid.length; i = i + 1) {', meaning: 'Every row except the last starts a square.' },
      { code: 'for (let j = 0; j + 1 < grid[i].length; j = j + 1) {', meaning: 'Stop one short of the edge: a face needs a next row and a next column.' },
      { code: '      faces.push([grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]])', meaning: 'Its four corners in order round the square, so joining them in turn traces the edge.' },
      { code: 'return faces', meaning: 'n × n faces for an (n + 1) × (n + 1) grid.' },
    ],
    tryIt: ['gridFaces(surfaceGrid((x, y) => 0, 1, 1))', 'gridFaces(surfaceGrid((x, y) => 0, 5, 30)).length'],
    checks: [
      { call: 'gridFaces(surfaceGrid((x, y) => 0, 1, 1))', expect: [[[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0]]], message: 'One square: corners (−1, −1), (1, −1), (1, 1), (−1, 1), in order round.' },
      { call: 'gridFaces(surfaceGrid((x, y) => 0, 5, 30)).length', expect: 900, message: 'n = 30 gives 900 faces.' },
    ],
    quiz: [
      { q: 'Why list the corners in order round the square?', options: ['Joining them in turn then traces the edge, not a bow tie', 'For speed', 'Alphabetical order', 'It does not matter'], answer: 0, why: 'Out of order, the outline crosses itself.' },
    ],
  },
  {
    id: 'gr-painter', module: M, title: 'The painter\'s algorithm', minutes: 14,
    objective: 'Sort faces from far to near and paint them in that order, so near faces cover far ones.',
    why: { title: 'Paint the mountains before the trees', story: 'A painter does the sky first, then the distant hills, then the house in front. Whatever is painted last ends up on top. Sort the faces by how far away they are, paint the farthest first, and the hidden parts are simply painted over.' },
    math: [
      'In camera coordinates, the second number is **depth**: larger means further away. A face\'s depth is the average depth of its four corners.',
      'Sort faces by depth, **largest first**, then fill each one. Nearer faces are filled later and cover what is behind.',
      'This can go wrong when faces overlap in complicated ways, but for a smooth surface on a fine grid it works well, and it is how many early 3D programs worked.',
    ],
    notation: [{ tex: t`\text{depth}(F) = \tfrac14 \sum_{k=1}^{4} q_k^{(y)}`, say: 'A face\'s depth: the average camera depth of its corners.' }],
    widget: 'surface-view',
    predict: { question: 'Two faces have depths 3.2 and −1.5. Which is painted first?', answer: '3.2: it is further away.' },
    code: [
      { append: `function faceDepth(face, camera) {
  let total = 0
  for (const p of face) total = total + toCamera(p, camera)[1]
  return total / face.length
}` },
      { append: `function drawSurface(ctx, view3, camera, faces, paint) {
  const sorted = faces.slice().sort((a, b) => faceDepth(b, camera) - faceDepth(a, camera))
  ctx.lineWidth = 0.5
  ctx.strokeStyle = colors.bg
  for (const face of sorted) {
    ctx.beginPath()
    for (const p of face) {
      const [px, py] = project(toCamera(p, camera), view3)
      ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fillStyle = paint(face)
    ctx.fill()
    ctx.stroke()
  }
}` },
    ],
    explain: [
      { code: 'function faceDepth(face, camera) {', meaning: 'How far away a face is from the camera: the average depth of its four corners.' },
      { code: 'let total = 0', meaning: 'The sum of the corners\' depths.' },
      { code: '  for (const p of face) total = total + toCamera(p, camera)[1]', meaning: 'Add up the camera depth (the y in camera coordinates) of each corner.' },
      { code: 'return total / face.length', meaning: 'The average.' },
      { code: 'function drawSurface(ctx, view3, camera, faces, paint) {', meaning: 'Fill every face, farthest first, so near faces paint over far ones: the painter\'s algorithm.' },
      { code: '  const sorted = faces.slice().sort((a, b) => faceDepth(b, camera) - faceDepth(a, camera))', meaning: 'slice() copies the list so the original is not reordered. The comparison b − a sorts largest depth first: far to near.' },
      { code: 'ctx.lineWidth = 0.5', meaning: 'A hairline edge round each face…' },
      { code: 'ctx.strokeStyle = colors.bg', meaning: '…in the background colour, which shows the grid without drawing attention.' },
      { code: 'for (const face of sorted) {', meaning: 'Paint in order from back to front.' },
      { code: 'ctx.beginPath()', meaning: 'A fresh outline for this face.' },
      { code: 'for (const p of face) {', meaning: 'Visit the four corners.' },
      { code: 'const [px, py] = project(toCamera(p, camera), view3)', meaning: 'Where the corner appears on screen.' },
      { code: '      ctx.lineTo(px, py)', meaning: 'Trace the face\'s outline on the screen. (lineTo on a fresh path starts it, like a moveTo.)' },
      { code: 'ctx.closePath()', meaning: 'Join the last corner back to the first.' },
      { code: '    ctx.fillStyle = paint(face)', meaning: 'paint is a function that picks the colour for each face: one colour for now, height and light soon.' },
      { code: 'ctx.fill()', meaning: 'Fill the face with the colour paint chose.' },
      { code: '    ctx.stroke()', meaning: 'A thin outline in the background colour keeps the grid visible.' },
    ],
    picture: `${SETUP}
drawSurface(ctx, view3, camera, gridFaces(surfaceGrid(f, 5, 24)), face => colors.curves[0])`,
    tryIt: [`faceDepth(${FLAT}, ${CAM0})`, `faceDepth([[0, 1, 0], [0, 3, 0], [0, 3, 0], [0, 1, 0]], ${CAM0})`],
    checks: [
      { call: `faceDepth([[0, 1, 0], [0, 3, 0], [0, 3, 0], [0, 1, 0]], ${CAM0})`, expect: 2, message: 'With no rotation, depth is y: the average of 1, 3, 3, 1 is 2.' },
      { call: `record(ctx => drawSurface(ctx, ${V3}, ${CAM0}, [[[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[0, 5, 0], [1, 5, 0], [1, 5, 1], [0, 5, 1]]], face => face[0][1] > 0 ? "far" : "near")).filter(op => op[0] === "set" && op[1] === "fillStyle").map(op => op[2])`, expect: ['far', 'near'], message: 'Paint the far face (depth 5) first, then the near one.' },
      { call: `record(ctx => drawSurface(ctx, ${V3}, ${CAM0}, [${FLAT}], face => "red")).filter(op => op[0] === "fill").length`, expect: 1, message: 'Fill each face.' },
    ],
    quiz: [
      { q: 'Why copy the list with slice() before sorting?', options: ['sort reorders the list in place; the caller\'s list should not change', 'slice is faster', 'sort needs a copy', 'No reason'], answer: 0, why: 'A function should not quietly change what it was given.' },
    ],
  },
  {
    id: 'gr-height-colour', module: M, title: 'Colour by height', minutes: 10,
    objective: 'Colour each face from blue (low) to red (high), like a map\'s hypsometric tints.',
    why: { title: 'A map reader\'s trick', story: 'Atlases colour lowlands green and mountains brown so you can read height at a glance. With one flat colour our surface is hard to read; colouring by height shows the hills and valleys even before any shading.' },
    math: [
      'Turn the height into a fraction $t = \\frac{z - z_{min}}{z_{max} - z_{min}}$ between 0 and 1.',
      'CSS colours can be written as **hsl(hue, saturation, lightness)**: hue is an angle round the colour wheel, 240 blue, 120 green, 0 red. Map t = 0 to hue 240 and t = 1 to hue 0.',
      'A face\'s height is the average of its four corners\' z.',
    ],
    notation: [{ tex: t`t = \frac{z - z_{\min}}{z_{\max} - z_{\min}} \qquad \text{hue} = 240\,(1 - t)`, say: 'Height to a fraction, fraction to a hue.' }],
    predict: { question: 'With heights from −2 to 2, what hue does height 0 get?', answer: 't = 0.5, hue 120: green.' },
    code: [{ append: `function heightColor(z, zmin, zmax) {
  const t = Math.max(0, Math.min(1, (z - zmin) / (zmax - zmin)))
  return 'hsl(' + Math.round(240 * (1 - t)) + ', 70%, 55%)'
}` }],
    explain: [
      { code: 'function heightColor(z, zmin, zmax) {', meaning: 'Colour by height: low is blue, high is red, like a weather map.' },
      { code: '  const t = Math.max(0, Math.min(1, (z - zmin) / (zmax - zmin)))', meaning: 'The fraction of the way from zmin to zmax, clamped to [0, 1].' },
      { code: "  return 'hsl(' + Math.round(240 * (1 - t)) + ', 70%, 55%)'", meaning: 'Blue (240) at the bottom, red (0) at the top, green in the middle.' },
    ],
    picture: `${SETUP}
const average = face => (face[0][2] + face[1][2] + face[2][2] + face[3][2]) / 4
drawSurface(ctx, view3, camera, gridFaces(surfaceGrid(f, 5, 24)), face => heightColor(average(face), -2, 2))`,
    tryIt: ['heightColor(0, 0, 10)', 'heightColor(5, 0, 10)', 'heightColor(99, 0, 10)'],
    checks: [
      { call: 'heightColor(0, 0, 10)', expect: 'hsl(240, 70%, 55%)', message: 'The lowest height is blue: hsl(240, 70%, 55%).' },
      { call: 'heightColor(10, 0, 10)', expect: 'hsl(0, 70%, 55%)', message: 'The highest is red: hsl(0, 70%, 55%).' },
      { call: 'heightColor(-5, -2, 2)', expect: 'hsl(240, 70%, 55%)', message: 'Clamp heights outside the range.' },
    ],
    quiz: [
      { q: 'What hue is halfway between blue (240) and red (0)?', options: ['120, green', '180, cyan', '60, yellow', '300, magenta'], answer: 0, why: 'Hue 120 is green.' },
    ],
  },
  {
    id: 'gr-cross', module: M, title: 'Arrows in space: the cross product', minutes: 14,
    objective: 'Subtract points to get edge arrows, and cross two arrows to get one perpendicular to both.',
    why: { title: 'Which way does a face point?', story: 'To shade a face, we need to know which way it faces: up at the sky, or sideways. Two edges of the face are arrows lying in it. The cross product, invented by Gibbs and Heaviside in the 1880s for electromagnetism, turns two arrows into a third that sticks straight out of their plane.' },
    math: [
      'The arrow from point a to point b is $b - a$, subtracting coordinate by coordinate.',
      'The **cross product** of $u = (u_1, u_2, u_3)$ and $v$ is $u \\times v = (u_2v_3 - u_3v_2,\\; u_3v_1 - u_1v_3,\\; u_1v_2 - u_2v_1)$. It is perpendicular to both u and v.',
      'Its direction follows the right-hand rule: x × y = z. Swap the order and it points the other way: v × u = −(u × v).',
      'Its length is the area of the parallelogram the two arrows span; for now only its direction matters.',
    ],
    notation: [{ tex: t`u \times v = \begin{pmatrix} u_2v_3 - u_3v_2 \\ u_3v_1 - u_1v_3 \\ u_1v_2 - u_2v_1 \end{pmatrix}`, say: 'The cross product.' }],
    widget: 'cross-product',
    predict: { question: 'What is (1, 0, 0) × (0, 1, 0)? And (0, 1, 0) × (1, 0, 0)?', answer: '(0, 0, 1): x × y = z. Swapped: (0, 0, −1).' },
    project: {"title":"vectors.js","text":"**vectors.js** holds arithmetic on arrows: subtracting points, cross and dot products, lengths. Nothing in it draws. In Part 4 it grows into matrices."},
    proof: {"title":"The cross product is at right angles to both arrows","claim":"$u \\cdot (u \\times v) = 0$ and $v \\cdot (u \\times v) = 0$.","steps":["Write $w = u \\times v = (u_2v_3 - u_3v_2,\\; u_3v_1 - u_1v_3,\\; u_1v_2 - u_2v_1)$.","Then $u \\cdot w = u_1u_2v_3 - u_1u_3v_2 + u_2u_3v_1 - u_2u_1v_3 + u_3u_1v_2 - u_3u_2v_1$. Every term appears once with + and once with −: the total is 0.","The same happens for v. An arrow whose dot product with u is 0 is at right angles to u (see the next proof), so w is at right angles to both: it is the face's normal."]},
    code: [{ append: `function sub3(b, a) {
  return [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
}

function cross(u, v) {
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
}` }],
    explain: [
      { code: 'function sub3(b, a) {', meaning: 'The arrow from point a to point b: subtract coordinate by coordinate.' },
      { code: '  return [b[0] - a[0], b[1] - a[1], b[2] - a[2]]', meaning: 'The arrow from a to b: how far to go in x, in y and in z.' },
      { code: 'function cross(u, v) {', meaning: 'The cross product: a new arrow at right angles to both u and v, as long as the area of the parallelogram they span.' },
      { code: '  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]', meaning: 'Each part uses the other two coordinates, cycling x → y → z → x. (Indexes 0, 1, 2 are x, y, z.)' },
    ],
    tryIt: ['cross([1, 0, 0], [0, 1, 0])', 'cross([0, 1, 0], [1, 0, 0])', 'cross([1, 2, 3], [4, 5, 6])', 'sub3([4, 6, 8], [1, 2, 3])'],
    checks: [
      { call: 'cross([1, 0, 0], [0, 1, 0])', expect: [0, 0, 1], message: 'x × y = z.' },
      { call: 'cross([1, 2, 3], [4, 5, 6])', expect: [-3, 6, -3], message: '(1, 2, 3) × (4, 5, 6) = (−3, 6, −3).' },
      { call: 'sub3([4, 6, 8], [1, 2, 3])', expect: [3, 4, 5], message: 'The arrow from (1, 2, 3) to (4, 6, 8) is (3, 4, 5).' },
    ],
    quiz: [
      { q: 'What is u × u?', options: ['(0, 0, 0)', 'u', '|u|²', '(1, 1, 1)'], answer: 0, why: 'An arrow and itself span no parallelogram: area 0.' },
      { q: 'y × z = ?', options: ['x', '−x', 'z', 'y'], answer: 0, why: 'The cycle x → y → z → x: y × z = x.' },
    ],
  },
  {
    id: 'gr-normal', module: M, title: 'The normal of a face', minutes: 10,
    objective: 'Find a face\'s unit normal: the cross product of two edges, scaled to length 1.',
    why: { title: 'Straight out of the surface', story: 'The arrow sticking straight out of a surface is its normal. Light, reflections, even how a ball bounces off a wall all depend on it. Two edges from one corner and a cross product give it; dividing by its length makes it a tidy unit arrow.' },
    math: [
      'From the first corner p₀, the edges $p_1 - p_0$ and $p_3 - p_0$ lie along the face. Their cross product is perpendicular to the face: the **normal**.',
      'Divide by the length $|n| = \\sqrt{n_1^2 + n_2^2 + n_3^2}$ to get a **unit normal**, length 1. Only its direction matters for light.',
      'For a flat face on the floor, the normal is (0, 0, 1): straight up.',
    ],
    notation: [{ tex: t`n = \frac{(p_1 - p_0) \times (p_3 - p_0)}{\left|(p_1 - p_0) \times (p_3 - p_0)\right|}`, say: 'The unit normal of a face.' }],
    predict: { question: 'The floor face with corners (−1,−1,0), (1,−1,0), (1,1,0), (−1,1,0): what are its two edges from the first corner, and their cross product?', answer: '(2, 0, 0) and (0, 2, 0); cross product (0, 0, 4), which normalizes to (0, 0, 1).' },
    code: [{ append: `function normalize(v) {
  const length = Math.hypot(v[0], v[1], v[2])
  return [v[0] / length, v[1] / length, v[2] / length]
}

function faceNormal(face) {
  return normalize(cross(sub3(face[1], face[0]), sub3(face[3], face[0])))
}` }],
    explain: [
      { code: 'function normalize(v) {', meaning: 'Shrink or stretch an arrow to length 1, keeping its direction.' },
      { code: '  const length = Math.hypot(v[0], v[1], v[2])', meaning: 'Math.hypot is √(a² + b² + c²): Pythagoras in 3D.' },
      { code: 'return [v[0] / length, v[1] / length, v[2] / length]', meaning: 'Divide every coordinate by the length.' },
      { code: 'function faceNormal(face) {', meaning: 'The direction a face is facing: the cross product of two of its edges, made length 1.' },
      { code: '  return normalize(cross(sub3(face[1], face[0]), sub3(face[3], face[0])))', meaning: 'The two edges leaving corner 0, crossed, then scaled to length 1.' },
    ],
    tryIt: [`faceNormal(${FLAT})`, 'faceNormal([[0, 0, 0], [1, 0, 1], [1, 1, 1], [0, 1, 0]])', 'normalize([3, 0, 4])'],
    checks: [
      { call: `faceNormal(${FLAT})`, expect: [0, 0, 1], message: 'A flat face on the floor points straight up.' },
      { call: 'normalize([3, 0, 4])', expect: [0.6, 0, 0.8], message: '(3, 0, 4) has length 5: unit arrow (0.6, 0, 0.8).' },
      { call: 'faceNormal([[0, 0, 0], [1, 0, 1], [1, 1, 1], [0, 1, 0]])', expect: [-Math.SQRT1_2, 0, Math.SQRT1_2], tolerance: 1e-12, message: 'A ramp rising in x leans its normal back towards −x.' },
    ],
    quiz: [
      { q: 'A face is a vertical wall facing +x. What is its unit normal (or its opposite)?', options: ['(1, 0, 0)', '(0, 0, 1)', '(0, 1, 0)', '(1, 1, 0)'], answer: 0, why: 'Perpendicular to the wall, along x.' },
    ],
  },
  {
    id: 'gr-light', module: M, title: 'Light and the dot product', minutes: 14,
    objective: 'Brighten faces that face the light and darken those turned away, using the dot product.',
    why: { title: 'Why the sun is weaker in winter', story: 'Sunlight hitting the ground head-on heats it most; at a slant, the same light spreads over more ground. Lambert described this in 1760: brightness is proportional to the cosine of the angle between the surface normal and the light. The dot product computes that cosine with three multiplications.' },
    math: [
      'The **dot product** $u \\cdot v = u_1v_1 + u_2v_2 + u_3v_3$. For unit arrows it equals $\\cos\\theta$, where θ is the angle between them: 1 when they point the same way, 0 at right angles.',
      '**Lambert shading**: brightness = $|n \\cdot \\ell|$ for a unit normal n and a unit light direction ℓ. The absolute value lights both sides of the surface alike.',
      'Add a little light everywhere (ambient light) so faces turned away are dark but not black: lightness from 20% to 55%.',
    ],
    notation: [{ tex: t`u \cdot v = u_1v_1 + u_2v_2 + u_3v_3 = |u|\,|v|\cos\theta`, say: 'The dot product, and its meaning as an angle.' }],
    predict: { question: 'Light straight down from above, ℓ = (0, 0, 1). How bright is a flat floor face? A vertical wall?', answer: 'Floor: n = (0, 0, 1), dot product 1, full brightness. Wall: n ⊥ ℓ, dot product 0, only ambient light.' },
    proof: {"title":"Why the dot product measures the angle","claim":"$u \\cdot v = |u|\\,|v| \\cos\\theta$, where θ is the angle between the arrows.","steps":["The third side of the triangle formed by u and v is u − v. By the law of cosines, $|u - v|^2 = |u|^2 + |v|^2 - 2|u||v|\\cos\\theta$.","Multiply out the left with coordinates: $|u - v|^2 = (u - v) \\cdot (u - v) = |u|^2 + |v|^2 - 2\\, u \\cdot v$.","Compare: $u \\cdot v = |u||v|\\cos\\theta$. For length-1 arrows it is just cos θ: 1 when the face looks straight at the sun, 0 when side-on. So $u \\cdot v = 0$ means a right angle."]},
    code: [
      { append: `function dot3(u, v) {
  return u[0] * v[0] + u[1] * v[1] + u[2] * v[2]
}` },
      { replace: 'heightColor', code: `function heightColor(z, zmin, zmax, light = 1) {
  const t = Math.max(0, Math.min(1, (z - zmin) / (zmax - zmin)))
  return 'hsl(' + Math.round(240 * (1 - t)) + ', 70%, ' + Math.round(20 + 35 * light) + '%)'
}` },
    ],
    explain: [
      { code: 'function dot3(u, v) {', meaning: 'The dot product of two 3D arrows: multiply matching coordinates and add. For arrows of length 1 it is the cosine of the angle between them.' },
      { code: '  return u[0] * v[0] + u[1] * v[1] + u[2] * v[2]', meaning: 'Multiply matching coordinates and add. (Named dot3 because dot already draws a dot.)' },
      { code: 'function heightColor(z, zmin, zmax, light = 1) {', meaning: 'A new parameter for brightness, from 0 to 1; leaving it out keeps the old colours.' },
      { code: "  return 'hsl(' + Math.round(240 * (1 - t)) + ', 70%, ' + Math.round(20 + 35 * light) + '%)'", meaning: 'Lightness runs from 20% (in shadow, ambient only) to 55% (facing the light).' },
    ],
    picture: `${SETUP}
const sun = normalize([-1, -1, 2])
const average = face => (face[0][2] + face[1][2] + face[2][2] + face[3][2]) / 4
drawSurface(ctx, view3, camera, gridFaces(surfaceGrid(f, 5, 30)), face => heightColor(average(face), -2, 2, Math.abs(dot3(faceNormal(face), sun))))`,
    tryIt: ['dot3([1, 0, 0], [0, 1, 0])', 'dot3([1, 2, 3], [4, 5, 6])', 'Math.acos(dot3(normalize([1, 1, 0]), [1, 0, 0])) * 180 / Math.PI', 'heightColor(0, -2, 2, 0)'],
    checks: [
      { call: 'dot3([1, 2, 3], [4, 5, 6])', expect: 32, message: '1·4 + 2·5 + 3·6 = 32.' },
      { call: 'dot3([1, 0, 0], [0, 1, 0])', expect: 0, message: 'Perpendicular arrows have dot product 0.' },
      { call: 'heightColor(0, -2, 2, 0)', expect: 'hsl(120, 70%, 20%)', message: 'In shadow (light 0) the lightness is 20%.' },
      { call: 'heightColor(2, -2, 2)', expect: 'hsl(0, 70%, 55%)', message: 'Leaving light out gives full brightness, as before.' },
    ],
    quiz: [
      { q: 'Two unit arrows have dot product 0.5. What angle is between them?', options: ['60°', '30°', '45°', '90°'], answer: 0, why: 'cos 60° = 0.5.' },
      { q: 'Why take the absolute value of n · ℓ?', options: ['A surface seen from below should be lit too', 'To avoid NaN', 'Dot products are always negative', 'No reason'], answer: 0, why: 'The normal might point away from the light just because of the order of the corners.' },
    ],
  },
  {
    id: 'gr-contours', module: M, title: 'Level curves: a contour map', minutes: 12,
    objective: 'Draw the curves where the surface has a fixed height, using your implicit-curve plotter.',
    why: { title: 'Hikers\' maps', story: 'A walking map shows hills with contour lines: each line joins points at the same height. Lines bunched together mean steep ground. The level curve f(x, y) = c is an implicit curve, and you already have marching squares to draw it.' },
    math: [
      'The **level curve** at height c is the set of points where f(x, y) = c. It is the implicit curve F(x, y) = f(x, y) − c = 0.',
      'Drawing several levels, evenly spaced, gives a **contour map**: the surface seen from straight above.',
      'Where contours are close together, f changes fast; where they are far apart, the ground is nearly flat.',
    ],
    notation: [{ tex: t`\{(x, y) : f(x, y) = c\}`, say: 'The level curve at height c.' }],
    predict: { question: 'What do the level curves of f(x, y) = x² + y² look like?', answer: 'Circles round the origin: x² + y² = c has radius √c. Equal steps in c give circles that crowd closer together further out.' },
    code: [{ append: `function drawContours(ctx, view, f, levels, color) {
  for (const c of levels) {
    plotImplicit(ctx, view, (x, y) => f(x, y) - c, color)
  }
}` }],
    explain: [
      { code: 'function drawContours(ctx, view, f, levels, color) {', meaning: 'A contour map: the curve f(x, y) = c for each height c, drawn on the flat plane like the lines on a hiking map.' },
      { code: 'for (const c of levels) {', meaning: 'One curve per height.' },
      { code: '    plotImplicit(ctx, view, (x, y) => f(x, y) - c, color)', meaning: 'Each level is an implicit curve: f(x, y) − c = 0. This draws on the 2D view, from above.' },
    ],
    picture: `drawGraph(ctx, view, [])
const f = makeFunction2("4exp(-((x-2)^2 + y^2)/6) + 3exp(-((x+3)^2 + (y-1)^2)/3) - 1", "x", "y")
drawContours(ctx, view, f, [-0.5, 0, 0.5, 1, 1.5, 2, 2.5], colors.curves[0])`,
    tryIt: ['drawContours(ctx, view, (x, y) => x * x + y * y, [1, 4, 9, 16, 25], colors.curves[1])', 'drawContours(ctx, view, (x, y) => x * y, [-4, -1, 1, 4], colors.curves[2])'],
    checks: [
      { call: 'record(ctx => drawContours(ctx, view, (x, y) => x * x + y * y, [4], "red")).filter(op => op[0] === "moveTo").every(op => Math.abs(Math.hypot(op[1] - 320, op[2] - 200) - 64) < 1)', expect: true, message: 'The level x² + y² = 4 is the circle of radius 2: 64 pixels.' },
      { call: 'record(ctx => drawContours(ctx, view, (x, y) => x * x + y * y, [4, 16], "red")).filter(op => op[0] === "moveTo").length > 100', expect: true, message: 'Draw every level in the list.' },
    ],
    quiz: [
      { q: 'Contour lines are close together in one place. What does that mean?', options: ['The surface is steep there', 'The surface is flat there', 'A maximum', 'A mistake'], answer: 0, why: 'A small step across changes the height by a whole contour interval.' },
    ],
  },
  {
    id: 'gr-gradient', module: M, title: 'The gradient: the steepest way up', minutes: 14,
    objective: 'Estimate the partial derivatives of f, and draw the gradient arrow that points uphill.',
    why: { title: 'Which way is uphill?', story: 'Stand on a hillside: one direction climbs fastest. That direction, with the steepness as its length, is the gradient. It is how a ball knows which way to roll, and, run backwards, how machine learning finds the bottom of a valley: gradient descent.' },
    math: [
      'A **partial derivative** treats the other variable as a constant: $\\frac{\\partial f}{\\partial x}$ is the slope in the x-direction, $\\frac{\\partial f}{\\partial y}$ in the y-direction. Estimate each with the central difference from Module 6.',
      'The **gradient** $\\nabla f = \\left(\\frac{\\partial f}{\\partial x}, \\frac{\\partial f}{\\partial y}\\right)$ points in the direction of steepest climb, and its length is that steepest slope.',
      'The gradient is always **perpendicular to the level curve** through the point: walking along a contour keeps your height, so uphill must be straight across it.',
    ],
    notation: [{ tex: t`\nabla f = \left(\frac{\partial f}{\partial x},\ \frac{\partial f}{\partial y}\right) \approx \left(\frac{f(x+h, y) - f(x-h, y)}{2h},\ \frac{f(x, y+h) - f(x, y-h)}{2h}\right)`, say: 'The gradient and its central-difference estimate.' }],
    widget: 'gradient',
    predict: { question: 'Gradient of f = x² + y² at (1, 2)?', answer: '(2x, 2y) = (2, 4): pointing straight away from the origin, across the circular contours.' },
    proof: {"title":"Why the gradient points uphill","claim":"Of all directions, the slope of f is steepest along ∇f, and that slope is |∇f|.","steps":["Walking a small step in the direction of a length-1 arrow d, f changes by about $\\frac{\\partial f}{\\partial x} d_1 + \\frac{\\partial f}{\\partial y} d_2 = \\nabla f \\cdot d$ per unit step.","By the dot product proof, $\\nabla f \\cdot d = |\\nabla f| \\cos\\theta$, where θ is the angle between d and ∇f.","This is largest when θ = 0: walking along ∇f. Across it (θ = 90°) the slope is 0, so the gradient is at right angles to the contour lines, which is what the picture shows."]},
    code: [{ append: `function gradient(f, x, y) {
  const h = 1e-5
  return [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)]
}` }],
    explain: [
      { code: 'function gradient(f, x, y) {', meaning: 'The gradient: the slope in the x direction and the slope in the y direction, as one arrow. It points straight uphill.' },
      { code: 'const h = 1e-5', meaning: 'The same small step as the one-variable derivative.' },
      { code: '  return [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)]', meaning: 'Nudge x with y fixed, then y with x fixed: one central difference for each partial derivative.' },
    ],
    picture: `drawGraph(ctx, view, [])
const f = makeFunction2("4exp(-((x-2)^2 + y^2)/6) + 3exp(-((x+3)^2 + (y-1)^2)/3) - 1", "x", "y")
drawContours(ctx, view, f, [-0.5, 0, 0.5, 1, 1.5, 2, 2.5], colors.curves[0])
ctx.strokeStyle = colors.curves[1]
for (let x = -8; x <= 8; x = x + 2) for (let y = -4; y <= 4; y = y + 2) {
  const [gx, gy] = gradient(f, x, y)
  line(ctx, toScreenX(x, view), toScreenY(y, view), toScreenX(x + gx, view), toScreenY(y + gy, view))
  dot(ctx, toScreenX(x, view), toScreenY(y, view), colors.curves[1])
}`,
    tryIt: ['gradient((x, y) => x * x + y * y, 1, 2)', 'gradient((x, y) => x * y, 3, -1)', 'gradient(makeFunction2("sin(x) cos(y)", "x", "y"), 0, 0)'],
    checks: [
      { call: 'gradient((x, y) => x * x + y * y, 1, 2)', expect: [2, 4], tolerance: 1e-8, message: 'The gradient of x² + y² at (1, 2) is (2, 4).' },
      { call: 'gradient((x, y) => x * y, 3, -1)', expect: [-1, 3], tolerance: 1e-8, message: 'For xy: ∂/∂x = y, ∂/∂y = x.' },
    ],
    quiz: [
      { q: 'At the top of a hill, what is the gradient?', options: ['(0, 0)', 'Very large', 'Pointing up', 'Undefined'], answer: 0, why: 'No direction climbs: both partial derivatives are 0, like f′ = 0 at a maximum.' },
      { q: 'Gradient descent in machine learning steps…', options: ['Against the gradient, downhill', 'Along the gradient', 'Along a contour', 'At random'], answer: 0, why: 'To minimise error, walk downhill.' },
    ],
  },
  {
    id: 'gr-graph3d', module: M, title: 'drawGraph3D: the whole picture', minutes: 12,
    objective: 'Put it all together in one function the calculator\'s 3D Graphs page can call.',
    why: { title: 'One call, like drawGraph', story: 'In Module 5, drawGraph put the background, grid, axes and curves together so the Graphs page could draw with one call. drawGraph3D does the same for surfaces: background, axes, grid, faces in painter\'s order, height colour and light. The 3D Graphs page in the Calculator tab uses exactly this function, yours if you have built it.' },
    math: [
      'The heights for colouring come from the grid itself: the smallest and largest z over all points.',
      'If the surface has no finite heights at all (say √(−1 − x²)), there is nothing to draw. Faces with a missing corner are skipped.',
    ],
    predict: { question: 'With a 30 × 30 grid, how many faces will drawGraph3D fill?', answer: '900, fewer if some corners are not finite.' },
    explainBack: {"prompt":"Explain how drawGraph3D shades a surface so it looks solid, mentioning the painter's algorithm, normals and the light.","model":"The surface is sampled on a grid and cut into four-cornered faces. To hide the back, faces are sorted by their average depth from the camera and painted farthest first, so nearer faces cover farther ones: the painter's algorithm. Each face's colour comes from two things. Its height picks the hue, from blue (low) to red (high). Its brightness comes from the light: the cross product of two edges gives the face's normal, the direction it faces, made length 1, and the dot product of the normal with the direction of the sun is the cosine of the angle between them. Faces turned to the sun are bright and faces turned away are dark, which is what makes it look solid."},
    code: [{ append: `function drawGraph3D(ctx, view3, camera, f) {
  ctx.fillStyle = colors.bg
  ctx.fillRect(0, 0, view3.width, view3.height)
  drawAxes3(ctx, view3, camera)
  const grid = surfaceGrid(f, 5, 30)
  const heights = grid.flat().map(p => p[2]).filter(Number.isFinite)
  if (heights.length === 0) return
  const zmin = Math.min(...heights)
  const zmax = Math.max(...heights)
  const faces = gridFaces(grid).filter(face => face.every(p => Number.isFinite(p[2])))
  const sun = normalize([-1, -1, 2])
  drawSurface(ctx, view3, camera, faces, face => {
    const z = (face[0][2] + face[1][2] + face[2][2] + face[3][2]) / 4
    return heightColor(z, zmin, zmax, Math.abs(dot3(faceNormal(face), sun)))
  })
}` }],
    explain: [
      { code: 'function drawGraph3D(ctx, view3, camera, f) {', meaning: 'The whole 3D picture, for the 3D Graphs page: background, axes, then the shaded surface.' },
      { code: 'ctx.fillStyle = colors.bg', meaning: 'Background colour first…' },
      { code: 'ctx.fillRect(0, 0, view3.width, view3.height)', meaning: '…over the whole canvas, which wipes the last frame.' },
      { code: 'drawAxes3(ctx, view3, camera)', meaning: 'The axes go behind the surface.' },
      { code: 'const grid = surfaceGrid(f, 5, 30)', meaning: 'A 30 × 30 grid from −5 to 5: 900 faces, smooth enough and quick to sort.' },
      { code: '  const heights = grid.flat().map(p => p[2]).filter(Number.isFinite)', meaning: 'flat() turns the table into one list of points; keep each z that is a real number.' },
      { code: 'if (heights.length === 0) return', meaning: 'If the function is undefined everywhere, there is nothing to draw.' },
      { code: '  const zmin = Math.min(...heights)', meaning: '...heights spreads the list into separate arguments for Math.min.' },
      { code: 'const zmax = Math.max(...heights)', meaning: 'The highest point, for the colour scale.' },
      { code: '  const faces = gridFaces(grid).filter(face => face.every(p => Number.isFinite(p[2])))', meaning: 'Skip any face with a missing corner, the 3D version of lifting the pen.' },
      { code: 'const sun = normalize([-1, -1, 2])', meaning: 'The light comes from above and a little to the side, made length 1.' },
      { code: 'drawSurface(ctx, view3, camera, faces, face => {', meaning: 'Paint the faces, choosing each colour from its height and its light.' },
      { code: 'const z = (face[0][2] + face[1][2] + face[2][2] + face[3][2]) / 4', meaning: 'The face\'s height is the average of its corners\'.' },
      { code: '    return heightColor(z, zmin, zmax, Math.abs(dot3(faceNormal(face), sun)))', meaning: 'Colour from height, brightness from the light: the last four steps in one line.' },
    ],
    picture: `const view3 = { width: canvas.width, height: canvas.height, scale: 30, distance: 14 }
drawGraph3D(ctx, view3, { turn: -0.6, tilt: 0.55 }, makeFunction2("sin(x) cos(y)", "x", "y"))`,
    tryIt: ['drawGraph3D(ctx, { width: 640, height: 400, scale: 30, distance: 14 }, { turn: 0.5, tilt: 0.5 }, makeFunction2("(x^2 - y^2)/8", "x", "y"))', 'drawGraph3D(ctx, { width: 640, height: 400, scale: 30, distance: 14 }, { turn: -0.6, tilt: 0.55 }, makeFunction2("sqrt(16 - x^2 - y^2)", "x", "y"))'],
    checks: [
      { call: `record(ctx => drawGraph3D(ctx, ${V3}, { turn: -0.6, tilt: 0.55 }, (x, y) => x + y)).filter(op => op[0] === "fill").length`, expect: 900, message: 'Fill all 900 faces of a 30 × 30 grid.' },
      { call: `record(ctx => drawGraph3D(ctx, ${V3}, { turn: -0.6, tilt: 0.55 }, (x, y) => Math.sqrt(16 - x * x - y * y))).filter(op => op[0] === "fill").length < 900`, expect: true, message: 'Skip faces with a missing (NaN) corner.' },
      { call: `record(ctx => drawGraph3D(ctx, ${V3}, ${CAM0}, (x, y) => 0)).find(op => op[0] === "fillRect").slice(1)`, expect: [0, 0, 640, 400], message: 'Start by filling the whole background.' },
    ],
    quiz: [
      { q: 'What does z = (x² − y²)/8 look like?', options: ['A saddle: up along x, down along y', 'A bowl', 'A hill', 'A plane'], answer: 0, why: 'Try it: a Pringle.' },
    ],
  },
]
