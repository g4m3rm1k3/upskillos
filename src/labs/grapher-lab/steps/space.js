// Module 24: Points in space. 3D coordinates, rotation from the unit circle, a camera made of two
// rotations, lines and axes in 3D, perspective by similar triangles, and orbiting with the mouse.
const t = String.raw
const M = 'Points in space'

// The standard 3D setup used by pictures in this module.
const SETUP = `const view3 = { width: canvas.width, height: canvas.height, scale: 32 }
const camera = { turn: -0.6, tilt: 0.45 }
const cube = []
for (const x of [-2, 2]) for (const y of [-2, 2]) for (const z of [-2, 2]) cube.push([x, y, z])
const edges = []
for (let i = 0; i < 8; i = i + 1) for (let j = i + 1; j < 8; j = j + 1) {
  if ([0, 1, 2].filter(k => cube[i][k] !== cube[j][k]).length === 1) edges.push([cube[i], cube[j]])
}`
const V3 = '{ width: 640, height: 400, scale: 40 }'
const ops = draw => `record(ctx => ${draw}).filter(op => op[0] === "moveTo" || op[0] === "lineTo").map(op => op.slice(0, 3))`

export const space = [
  {
    id: 'gr-space', module: M, title: 'Three numbers for a point in space', minutes: 12,
    objective: 'Locate points in 3D with (x, y, z), and see what a screen does with them: it drops one.',
    why: { title: 'A flat screen, a 3D world', story: 'Every 3D game and every surface plot faces the same problem: the world has three directions and the screen has two. The simplest answer is to look straight along one axis and ignore it, like a shadow on a wall. It works, but you will see what it loses.' },
    math: [
      'A point in space needs three numbers: **(x, y, z)**. We use the mathematician\'s choice: x to the right, y going away from you, **z up**. Then z = f(x, y) is a height over a floor.',
      'That arrangement is **right-handed**: point your right hand\'s fingers along x, curl them towards y, and your thumb points along z. Almost all maths and physics uses right-handed axes.',
      'Looking straight along the y-axis, a point shows up at its (x, z): its depth y is simply lost. This is an **orthographic projection**. The screen still needs its own scale and centre: pixel = centre + coordinate × scale, with z flipped because screen rows count downwards.',
    ],
    notation: [{ tex: t`(x, y, z) \;\mapsto\; \left(\tfrac{w}{2} + s\,x,\;\; \tfrac{h}{2} - s\,z\right)`, say: 'Orthographic projection along the y-axis, onto a screen w by h with s pixels per unit.' }],
    widget: 'space-view',
    predict: { question: 'Looking along y, where do the 8 corners of a cube from −2 to 2 land on the screen?', answer: 'Only 4 places: each front corner hides exactly the corner behind it. The cube looks like a square.' },
    recall: [{"q":"How does a polar curve r = f(θ) become a parametric curve?","a":"x(θ) = f(θ) cos θ, y(θ) = f(θ) sin θ."},{"q":"Why does marching squares count 0 as not negative?","a":"So a grid corner lying exactly on the curve still makes a sign change with a negative neighbour: no gaps where the curve passes through corners."},{"q":"From module 10: what is the derivative of x³ · sin(x)?","a":"Product rule: 3x² sin(x) + x³ cos(x)."},{"q":"From module 6: why does bisection need a sign change to start?","a":"It keeps the half where the sign changes; with no change there may be no root to trap."}],
    project: {"title":"space.js","text":"3D gets its own file, **space.js**: points in space, rotations and the camera. It only needs line from plot.js to draw."},
    code: [{ append: `function project(q, view3) {
  return [view3.width / 2 + q[0] * view3.scale, view3.height / 2 - q[2] * view3.scale]
}` }],
    explain: [
      { code: 'function project(q, view3) {', meaning: 'Put a 3D point on the flat screen: keep its x (across) and z (up), and drop y (depth). The centre of the canvas is the origin.' },
      { code: '  return [view3.width / 2 + q[0] * view3.scale, view3.height / 2 - q[2] * view3.scale]', meaning: 'The middle of the screen is the origin. x goes right; z goes up, so it is subtracted from the row. q[1], the depth, is not used at all.' },
    ],
    picture: `${SETUP}
for (const p of cube) {
  const [px, py] = project(p, view3)
  dot(ctx, px, py, colors.curves[0])
}`,
    tryIt: [`project([1, 5, 2], ${V3})`, `project([1, -3, 2], ${V3})`, `project([0, 0, 0], ${V3})`],
    checks: [
      { call: `project([1, 5, 2], ${V3})`, expect: [360, 120], message: '(1, 5, 2) lands 40 pixels right of the centre and 80 up: (360, 120).' },
      { call: `project([1, -3, 2], ${V3})`, expect: [360, 120], message: 'Depth y is ignored: (1, −3, 2) lands in the same place.' },
      { call: `project([-2, 0, -1], { width: 200, height: 100, scale: 10 })`, expect: [80, 60], message: 'Use the view3 you are given: its width, height and scale.' },
    ],
    quiz: [
      { q: 'In a right-handed system with x right and z up, which way does y point?', options: ['Away from you, into the screen', 'Towards you', 'Down', 'Left'], answer: 0, why: 'Fingers along x, curl to y, thumb up along z: y must point away.' },
      { q: 'What does orthographic projection lose?', options: ['Depth: points one behind the other land together', 'Colour', 'Height', 'Nothing'], answer: 0, why: 'It drops one coordinate entirely.' },
    ],
  },
  {
    id: 'gr-rotate-plane', module: M, title: 'Turning a point in the plane', minutes: 14,
    objective: 'Rotate a point about the origin by an angle, using the unit circle.',
    why: { title: 'To see the hidden side, turn the object', story: 'The cube looked like a flat square because we stared straight at one face. Turn it a little and the other faces swing into view. Everything about 3D rotation comes from one 2D formula, and that formula comes from the unit circle you met in Module 3.' },
    math: [
      'Turning (1, 0) by angle a lands on (cos a, sin a): that is the definition of cos and sin. Turning (0, 1) by a lands on (−sin a, cos a), a quarter turn further round.',
      'Any point is x lots of (1, 0) plus y lots of (0, 1), and turning keeps that recipe, so (x, y) turns to $x(\\cos a, \\sin a) + y(-\\sin a, \\cos a)$:',
      '$$x\' = x\\cos a - y\\sin a, \\qquad y\' = x\\sin a + y\\cos a$$',
      'A positive angle turns anticlockwise. Turning never changes the distance from the origin.',
    ],
    notation: [{ tex: t`\begin{pmatrix} x' \\ y' \end{pmatrix} = \begin{pmatrix} \cos a & -\sin a \\ \sin a & \cos a \end{pmatrix}\begin{pmatrix} x \\ y \end{pmatrix}`, say: 'The rotation matrix: each column is where a unit arrow lands.' }],
    widget: 'rotate-plane',
    predict: { question: 'Turn (2, 1) by a half turn, a = π. Where does it go?', answer: 'cos π = −1, sin π = 0: (−2, −1), straight through the origin to the other side.' },
    proof: {"title":"Where the rotation formula comes from","claim":"Turning (x, y) by angle a gives $(x\\cos a - y\\sin a,\\; x\\sin a + y\\cos a)$.","steps":["Write the point as $x \\cdot (1, 0) + y \\cdot (0, 1)$: x steps east and y steps north.","Turning by a sends (1, 0) to (cos a, sin a), and sends (0, 1), which is a quarter turn ahead, to (−sin a, cos a).","A rotation keeps sums and stretches: turning the sum of two arrows is the same as turning each and adding. So the point goes to $x(\\cos a, \\sin a) + y(-\\sin a, \\cos a)$, which is the formula.","Maps that keep sums and stretches are called **linear**. They are what Part 4, linear algebra, is about, and a rotation is the first example: it is decided entirely by where it sends (1, 0) and (0, 1)."]},
    code: [{ append: `function rotate2(x, y, a) {
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]
}` }],
    explain: [
      { code: 'function rotate2(x, y, a) {', meaning: 'Turn the point (x, y) about the origin by angle a, anticlockwise. Every 3D rotation in this module is built from this one.' },
      { code: '  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]', meaning: 'x lots of (cos a, sin a) plus y lots of (−sin a, cos a): where the two unit arrows land, mixed in the point\'s own amounts.' },
    ],
    tryIt: ['rotate2(1, 0, Math.PI / 2)', 'rotate2(2, 1, Math.PI)', 'rotate2(3, 4, 0.7)', 'Math.hypot(...rotate2(3, 4, 0.7))'],
    checks: [
      { call: 'rotate2(1, 0, Math.PI / 2)', expect: [0, 1], tolerance: 1e-12, message: 'A quarter turn takes (1, 0) to (0, 1).' },
      { call: 'rotate2(2, 1, Math.PI)', expect: [-2, -1], tolerance: 1e-12, message: 'A half turn takes (2, 1) to (−2, −1).' },
      { call: 'rotate2(0, 1, Math.PI / 2)', expect: [-1, 0], tolerance: 1e-12, message: 'A quarter turn takes (0, 1) to (−1, 0).' },
    ],
    quiz: [
      { q: 'After rotating (3, 4) by any angle, how far is it from the origin?', options: ['5', '7', 'It depends on the angle', '12'], answer: 0, why: 'Rotation keeps lengths: √(3² + 4²) = 5.' },
    ],
  },
  {
    id: 'gr-rotate-z', module: M, title: 'Spinning about the vertical axis', minutes: 10,
    objective: 'Turn a 3D point about the z-axis by rotating its (x, y) and leaving its height alone.',
    why: { title: 'A turntable', story: 'Put the cube on a turntable and spin it. Every point goes round in a horizontal circle; nothing moves up or down. So a turn about the z-axis is the 2D rotation you just wrote, applied to x and y, with z left alone.' },
    math: [
      'A rotation about the z-axis by angle a: $(x, y, z) \\mapsto (x\\cos a - y\\sin a,\\; x\\sin a + y\\cos a,\\; z)$.',
      'That is rotate2 on the pair (x, y). In 3D, a rotation always has an axis that stays still.',
    ],
    notation: [{ tex: t`R_z(a) = \begin{pmatrix} \cos a & -\sin a & 0 \\ \sin a & \cos a & 0 \\ 0 & 0 & 1 \end{pmatrix}`, say: 'Rotation about the z-axis: the z row and column are untouched.' }],
    widget: 'space-view',
    predict: { question: 'Spin (1, 0, 5) a quarter turn about z. Where is it?', answer: '(0, 1, 5): x goes to y, and the height 5 stays.' },
    code: [{ append: `function rotateZ(p, a) {
  const [x, y] = rotate2(p[0], p[1], a)
  return [x, y, p[2]]
}` }],
    explain: [
      { code: 'function rotateZ(p, a) {', meaning: 'Spin a 3D point about the vertical z-axis: x and y turn, the height z stays. This is the camera\'s turn.' },
      { code: '  const [x, y] = rotate2(p[0], p[1], a)', meaning: 'Turn the floor position (x, y). The const [x, y] = … unpacks the two numbers rotate2 returns.' },
      { code: '  return [x, y, p[2]]', meaning: 'The height p[2] is kept as it was.' },
    ],
    picture: `${SETUP}
for (const p of cube) {
  const [px, py] = project(rotateZ(p, camera.turn), view3)
  dot(ctx, px, py, colors.curves[0])
}`,
    tryIt: ['rotateZ([1, 0, 5], Math.PI / 2)', 'rotateZ([2, 2, 2], Math.PI / 4)'],
    checks: [
      { call: 'rotateZ([1, 0, 5], Math.PI / 2)', expect: [0, 1, 5], tolerance: 1e-12, message: 'A quarter turn about z takes (1, 0, 5) to (0, 1, 5).' },
      { call: 'rotateZ([2, 2, -3], Math.PI)', expect: [-2, -2, -3], tolerance: 1e-12, message: 'A half turn flips x and y; z stays.' },
    ],
    quiz: [
      { q: 'Which coordinate never changes under a rotation about z?', options: ['z', 'x', 'y', 'None'], answer: 0, why: 'The axis of a rotation stays still.' },
    ],
  },
  {
    id: 'gr-rotate-x', module: M, title: 'Tilting about the x-axis', minutes: 10,
    objective: 'Tilt a 3D point about the x-axis, so the camera can look down on the floor.',
    why: { title: 'Looking from above', story: 'Spinning shows the sides, but we are still looking at the floor edge-on, so a surface over it would be hard to read. Tip the whole world towards you about the left-right axis, and you look down on it from above, the way surface plots are always shown.' },
    math: [
      'A rotation about the x-axis keeps x and turns the pair (y, z): $(x, y, z) \\mapsto (x,\\; y\\cos a - z\\sin a,\\; y\\sin a + z\\cos a)$.',
      'With a positive tilt, the top of the z-axis comes towards you (y gets smaller) and the far side of the floor rises on the screen. You are looking down.',
    ],
    notation: [{ tex: t`R_x(a) = \begin{pmatrix} 1 & 0 & 0 \\ 0 & \cos a & -\sin a \\ 0 & \sin a & \cos a \end{pmatrix}`, say: 'Rotation about the x-axis.' }],
    widget: 'space-view',
    predict: { question: 'Tilt (0, 0, 1) a quarter turn about x. Where does the top of the z-axis go?', answer: '(0, −1, 0): it now points straight at you.' },
    code: [{ append: `function rotateX(p, a) {
  const [y, z] = rotate2(p[1], p[2], a)
  return [p[0], y, z]
}` }],
    explain: [
      { code: 'function rotateX(p, a) {', meaning: 'Tip a 3D point about the x-axis: y and z turn, x stays. This is the camera\'s tilt.' },
      { code: '  const [y, z] = rotate2(p[1], p[2], a)', meaning: 'The same 2D turn, applied to the pair (y, z).' },
      { code: '  return [p[0], y, z]', meaning: 'x is the axis, so it stays.' },
    ],
    picture: `${SETUP}
for (const p of cube) {
  const [px, py] = project(rotateX(rotateZ(p, camera.turn), camera.tilt), view3)
  dot(ctx, px, py, colors.curves[0])
}`,
    tryIt: ['rotateX([0, 0, 1], Math.PI / 2)', 'rotateX([0, 1, 0], 0.5)'],
    checks: [
      { call: 'rotateX([0, 0, 1], Math.PI / 2)', expect: [0, -1, 0], tolerance: 1e-12, message: 'A quarter tilt takes (0, 0, 1) to (0, −1, 0).' },
      { call: 'rotateX([7, 0, 2], Math.PI)', expect: [7, 0, -2], tolerance: 1e-12, message: 'x stays; (y, z) = (0, 2) turns to (0, −2).' },
    ],
    quiz: [
      { q: 'After a small positive tilt, where does the far edge of the floor appear?', options: ['Higher on the screen', 'Lower', 'Unchanged', 'Off the screen'], answer: 0, why: '(0, 1, 0) goes to (0, cos a, sin a): its height on screen becomes sin a > 0.' },
    ],
  },
  {
    id: 'gr-camera', module: M, title: 'A camera is two rotations', minutes: 12,
    objective: 'Combine the spin and the tilt into one camera, and find that the order matters.',
    why: { title: 'Where am I looking from?', story: 'A camera on a tripod pans left and right (a spin about the vertical) and tips up and down (a tilt). Two numbers, turn and tilt, describe every viewpoint we need. But spin-then-tilt and tilt-then-spin give different pictures: rotations in 3D, unlike numbers, do not commute.' },
    math: [
      'To show a point, first spin the world by camera.turn about z, then tilt it by camera.tilt about x. The result is in **camera coordinates**: x across the screen, z up the screen, y into it.',
      'The order matters. Spin (1, 0, 0) a quarter turn to (0, 1, 0), then tilt a quarter turn: (0, 0, 1). The other way round: the tilt leaves (1, 0, 0) alone, then the spin gives (0, 1, 0). Different answers.',
      'Spinning first, about the world\'s own vertical, keeps the floor level on the screen, which is what you want for graphs.',
    ],
    notation: [{ tex: t`q = R_x(\text{tilt})\,R_z(\text{turn})\;p`, say: 'Camera coordinates: spin first (the right-hand matrix acts first), then tilt.' }],
    widget: 'space-view',
    predict: { question: 'Is a quarter spin followed by a quarter tilt the same as the tilt followed by the spin?', answer: 'No: for (1, 0, 0) one order gives (0, 0, 1), the other (0, 1, 0).' },
    code: [{ append: `function toCamera(p, camera) {
  return rotateX(rotateZ(p, camera.turn), camera.tilt)
}` }],
    explain: [
      { code: 'function toCamera(p, camera) {', meaning: 'Where a point appears from the camera: first turn the world about z, then tilt it about x.' },
      { code: '  return rotateX(rotateZ(p, camera.turn), camera.tilt)', meaning: 'Read inside out: rotateZ happens first, then rotateX tilts the result.' },
    ],
    picture: `${SETUP}
for (const p of cube) {
  const [px, py] = project(toCamera(p, camera), view3)
  dot(ctx, px, py, colors.curves[0])
}`,
    tryIt: ['toCamera([1, 0, 0], { turn: Math.PI / 2, tilt: Math.PI / 2 })', 'rotateZ(rotateX([1, 0, 0], Math.PI / 2), Math.PI / 2)', 'toCamera([0, 0, 3], { turn: 1, tilt: 0 })'],
    checks: [
      { call: 'toCamera([1, 0, 0], { turn: Math.PI / 2, tilt: 0 })', expect: [0, 1, 0], tolerance: 1e-12, message: 'With no tilt, the camera just spins.' },
      { call: 'toCamera([1, 0, 0], { turn: Math.PI / 2, tilt: Math.PI / 2 })', expect: [0, 0, 1], tolerance: 1e-12, message: 'Spin first, then tilt: (1, 0, 0) ends at (0, 0, 1).' },
    ],
    quiz: [
      { q: 'Why spin about z before tilting?', options: ['The floor then stays level on the screen', 'It is faster', 'Tilting first is impossible', 'No reason'], answer: 0, why: 'A tilt first would tip the spin axis, and the floor would roll sideways.' },
    ],
  },
  {
    id: 'gr-line3', module: M, title: 'Lines in space', minutes: 10,
    objective: 'Draw a 3D line by sending both ends through the camera and the projection, and draw a cube from its edges.',
    why: { title: 'Dots become shapes', story: 'Eight dots hint at a cube; twelve edges make it obvious. A straight line in space stays straight under rotation and projection, so to draw one you only need to transform its two ends and join them on the screen.' },
    math: [
      'Rotations and orthographic projection are **linear**: they send straight lines to straight lines. So a 3D segment from a to b appears as the 2D segment between the two projected ends.',
      'A cube\'s corners differ in one coordinate along each edge. Two corners are joined by an edge exactly when they differ in one coordinate only.',
    ],
    predict: { question: 'How many edges does a cube have, and how many meet at each corner?', answer: '12 edges; 3 at each corner (8 corners × 3 ÷ 2 = 12).' },
    code: [{ append: `function line3(ctx, view3, camera, a, b) {
  const [x1, y1] = project(toCamera(a, camera), view3)
  const [x2, y2] = project(toCamera(b, camera), view3)
  line(ctx, x1, y1, x2, y2)
}` }],
    explain: [
      { code: 'function line3(ctx, view3, camera, a, b) {', meaning: 'Draw a straight line between two 3D points. A straight line stays straight after rotating and projecting, so two ends are enough.' },
      { code: '  const [x1, y1] = project(toCamera(a, camera), view3)', meaning: 'One end: world → camera coordinates → pixel.' },
      { code: 'const [x2, y2] = project(toCamera(b, camera), view3)', meaning: 'The other end, the same way.' },
      { code: '  line(ctx, x1, y1, x2, y2)', meaning: 'Join the two pixels with the line function from Module 4.' },
    ],
    picture: `${SETUP}
ctx.strokeStyle = colors.curves[0]
ctx.lineWidth = 2
for (const [a, b] of edges) line3(ctx, view3, camera, a, b)`,
    tryIt: [`line3(ctx, ${V3}, { turn: 0.3, tilt: 0.3 }, [0, 0, 0], [0, 0, 4])`],
    checks: [
      { call: ops(`line3(ctx, ${V3}, { turn: 0, tilt: 0 }, [0, 0, 0], [1, 0, 1])`), expect: [['moveTo', 320, 200], ['lineTo', 360, 160]], message: 'With no rotation, (0, 0, 0) to (1, 0, 1) runs from the centre to (360, 160).' },
      { call: `${ops(`line3(ctx, ${V3}, { turn: Math.PI / 2, tilt: 0 }, [0, 0, 0], [0, -1, 0])`)}.map(op => [op[0], Math.round(op[1]), Math.round(op[2])])`, expect: [['moveTo', 320, 200], ['lineTo', 360, 200]], message: 'Send both ends through toCamera: a quarter spin swings (0, −1, 0) round to the right.' },
    ],
    quiz: [
      { q: 'Why is it enough to project the two ends of a segment?', options: ['Rotation and orthographic projection keep straight lines straight', 'Screens can only draw ends', 'It is an approximation', 'Because of the painter\'s algorithm'], answer: 0, why: 'They are linear maps.' },
    ],
  },
  {
    id: 'gr-axes3', module: M, title: 'Axes in 3D', minutes: 10,
    objective: 'Draw the x, y and z axes with labels, so every 3D picture shows which way is which.',
    why: { title: 'Which way is up?', story: 'A rotated cube looks the same from many angles. Labelled axes tell you exactly how you are looking: which way x points, which way is up. Every 3D grapher draws them first.' },
    math: [
      'Each axis is a 3D segment from −L to L along one direction: (−L, 0, 0) to (L, 0, 0), and so on.',
      'Put the label just past the positive end, at 1.15 L, so it never sits on the line.',
    ],
    predict: { question: 'With turn = 0 and tilt = 0, where does the y-axis appear on the screen?', answer: 'As a single point at the centre: you are looking straight along it.' },
    code: [{ append: `function drawAxes3(ctx, view3, camera) {
  const L = 4
  const ends = { x: [L, 0, 0], y: [0, L, 0], z: [0, 0, L] }
  ctx.strokeStyle = colors.axis
  ctx.fillStyle = colors.text
  ctx.lineWidth = 1.5
  for (const name of ['x', 'y', 'z']) {
    const end = ends[name]
    line3(ctx, view3, camera, end.map(v => -v), end)
    const [px, py] = project(toCamera(end.map(v => v * 1.15), camera), view3)
    ctx.fillText(name, px, py)
  }
}` }],
    explain: [
      { code: 'function drawAxes3(ctx, view3, camera) {', meaning: 'Draw the x, y and z axes from −4 to 4, each with its letter, as the camera sees them.' },
      { code: 'const L = 4', meaning: 'How far each axis reaches, in world units.' },
      { code: '  const ends = { x: [L, 0, 0], y: [0, L, 0], z: [0, 0, L] }', meaning: 'The positive end of each axis, looked up by its name.' },
      { code: 'ctx.strokeStyle = colors.axis', meaning: 'Axes in the theme\'s axis colour.' },
      { code: 'ctx.fillStyle = colors.text', meaning: 'Letters in the text colour.' },
      { code: 'ctx.lineWidth = 1.5', meaning: 'As thick as the 2D axes.' },
      { code: 'for (const name of [\'x\', \'y\', \'z\']) {', meaning: 'The same steps for each axis.' },
      { code: 'const end = ends[name]', meaning: 'The positive end of this axis.' },
      { code: '    line3(ctx, view3, camera, end.map(v => -v), end)', meaning: 'From the negative end (every coordinate negated) to the positive end.' },
      { code: '    const [px, py] = project(toCamera(end.map(v => v * 1.15), camera), view3)', meaning: 'A little beyond the end, for the label.' },
      { code: 'ctx.fillText(name, px, py)', meaning: 'Write the axis letter just past its end.' },
    ],
    picture: `${SETUP}
drawAxes3(ctx, view3, camera)
ctx.strokeStyle = colors.curves[0]
ctx.lineWidth = 2
for (const [a, b] of edges) line3(ctx, view3, camera, a, b)`,
    tryIt: [`drawAxes3(ctx, ${V3}, { turn: 0, tilt: 0 })`],
    checks: [
      { call: `record(ctx => drawAxes3(ctx, ${V3}, { turn: -0.6, tilt: 0.45 })).filter(op => op[0] === "fillText").map(op => op[1])`, expect: ['x', 'y', 'z'], message: 'Label the three axes x, y, z.' },
      { call: `${ops(`drawAxes3(ctx, ${V3}, { turn: 0, tilt: 0 })`)}.slice(0, 2)`, expect: [['moveTo', 160, 200], ['lineTo', 480, 200]], message: 'The x-axis runs from −4 to 4: pixels 160 to 480 on the middle row.' },
    ],
    quiz: [
      { q: 'Tilt = π/2 (looking straight down). Which axis is a single point?', options: ['z', 'x', 'y', 'None'], answer: 0, why: 'You look straight along z.' },
    ],
  },
  {
    id: 'gr-perspective', module: M, title: 'Perspective: far things look smaller', minutes: 14,
    objective: 'Shrink distant points by similar triangles, so depth shows on the screen.',
    why: { title: 'Renaissance painters\' trick', story: 'In the 1400s Brunelleschi and Alberti worked out why railway lines (as we would say) seem to meet at the horizon: the eye sees each point along a straight ray, and a window placed in front catches the rays. A point twice as far away appears half as big. That is perspective, and it is one division.' },
    math: [
      'Put the eye a distance d in front of the origin, and the screen through the origin. A point at depth y (further away when y is larger) is d + y from the eye.',
      'By **similar triangles**, its picture on the screen is scaled by $\\frac{d}{d + y}$: at depth 0 nothing changes, at depth d everything is half size.',
      'If view3 has no distance, keep the old orthographic picture: a factor of 1. That gives the 2D/3D-looking switch for free.',
    ],
    notation: [{ tex: t`\text{factor} = \frac{d}{d + y} \qquad \left(\tfrac{w}{2} + s\,x\,\text{factor},\;\; \tfrac{h}{2} - s\,z\,\text{factor}\right)`, say: 'Perspective scaling by similar triangles.' }],
    widget: 'space-view',
    predict: { question: 'With d = 10, how much smaller does a point at depth 10 look than one at depth 0?', answer: 'Half the size: 10 / (10 + 10).' },
    code: [{ replace: 'project', code: `function project(q, view3) {
  const factor = view3.distance ? view3.distance / (view3.distance + q[1]) : 1
  return [view3.width / 2 + q[0] * view3.scale * factor, view3.height / 2 - q[2] * view3.scale * factor]
}` }],
    explain: [
      { code: '  const factor = view3.distance ? view3.distance / (view3.distance + q[1]) : 1', meaning: 'd/(d + depth) when there is a distance; otherwise 1, the plain orthographic view.' },
      { code: '  return [view3.width / 2 + q[0] * view3.scale * factor, view3.height / 2 - q[2] * view3.scale * factor]', meaning: 'The same projection as before, with every offset from the centre scaled by the factor.' },
    ],
    picture: `${SETUP}
view3.distance = 9
drawAxes3(ctx, view3, camera)
ctx.strokeStyle = colors.curves[0]
ctx.lineWidth = 2
for (const [a, b] of edges) line3(ctx, view3, camera, a, b)`,
    tryIt: ['project([0, 0, 1], { width: 640, height: 400, scale: 40, distance: 10 })', 'project([1, 10, 1], { width: 640, height: 400, scale: 40, distance: 10 })', `project([1, 10, 1], ${V3})`],
    checks: [
      { call: 'project([1, 10, 1], { width: 640, height: 400, scale: 40, distance: 10 })', expect: [340, 180], message: 'At depth 10 with d = 10 everything is half size: (340, 180).' },
      { call: 'project([1, 0, 1], { width: 640, height: 400, scale: 40, distance: 10 })', expect: [360, 160], message: 'At depth 0 nothing changes.' },
      { call: `project([1, 10, 1], ${V3})`, expect: [360, 160], message: 'Without a distance, keep the orthographic view.' },
    ],
    quiz: [
      { q: 'Under perspective, do parallel lines going away from you stay parallel on screen?', options: ['No, they meet at a vanishing point', 'Yes', 'Only vertical ones', 'Only in orthographic'], answer: 0, why: 'Their spacing shrinks with depth towards zero.' },
      { q: 'Is perspective projection linear like orthographic?', options: ['No, it divides by depth', 'Yes', 'Only for cubes', 'Only at d = 1'], answer: 0, why: 'Dividing by d + y is not linear. Straight lines still stay straight, though.' },
    ],
  },
  {
    id: 'gr-orbit', module: M, title: 'Orbit with the mouse', minutes: 10,
    objective: 'Turn a mouse drag into a new camera, so the learner can fly round any 3D picture.',
    why: { title: 'Grab the world', story: 'Every 3D grapher lets you drag to spin the view. Dragging sideways should spin; dragging up and down should tilt. But tilting past straight down would flip the world upside-down, so the tilt has to be held between −90° and 90°.' },
    math: [
      'Map pixels to angles: 100 pixels of drag = 1 radian (about 57°) feels natural.',
      'Spin has no limit: turning round and round is fine. Tilt is **clamped** to $[-\\frac{\\pi}{2}, \\frac{\\pi}{2}]$: straight down to straight up.',
      'Like dragView in Module 5, it returns a new camera rather than changing the old one.',
    ],
    widget: 'space-view',
    predict: { question: 'Starting from turn 0, tilt 0, the mouse moves 50 pixels right and 20 up (dy = −20). What camera results?', answer: 'turn 0.5, tilt −0.2.' },
    explainBack: {"prompt":"Explain how a point in 3D space ends up as a pixel, from the camera angles to the screen.","model":"First the point is turned about the vertical z-axis by the camera's turn (rotateZ), which spins the world like a turntable. Then it is tipped about the x-axis by the camera's tilt (rotateX). Both rotations are the 2D rotation formula applied to two of the three coordinates, leaving the third alone. Now the camera looks along the y direction. project then drops the depth y, keeps x as across and z as up, scales to pixels and puts the origin at the centre; with perspective it also shrinks far points by d/(d + depth). Dragging the mouse changes turn and tilt, and redrawing moves every point."},
    code: [{ append: `function dragCamera(camera, dx, dy) {
  const tilt = camera.tilt + dy / 100
  return { turn: camera.turn + dx / 100, tilt: Math.max(-Math.PI / 2, Math.min(Math.PI / 2, tilt)) }
}` }],
    explain: [
      { code: 'function dragCamera(camera, dx, dy) {', meaning: 'Turn a mouse drag into a new camera: across turns, up and down tilts. 100 pixels of drag is one radian.' },
      { code: '  const tilt = camera.tilt + dy / 100', meaning: 'Up and down drags tilt: 100 pixels per radian.' },
      { code: '  return { turn: camera.turn + dx / 100, tilt: Math.max(-Math.PI / 2, Math.min(Math.PI / 2, tilt)) }', meaning: 'Sideways drags spin. Math.min then Math.max clamp the tilt between −π/2 and π/2, like clamp in drawLabels.' },
    ],
    picture: `${SETUP}
view3.distance = 9
let cam = camera
for (let i = 0; i < 3; i = i + 1) cam = dragCamera(cam, 40, 10)
drawAxes3(ctx, view3, cam)
ctx.strokeStyle = colors.curves[1]
ctx.lineWidth = 2
for (const [a, b] of edges) line3(ctx, view3, cam, a, b)`,
    tryIt: ['dragCamera({ turn: 0, tilt: 0 }, 50, -20)', 'dragCamera({ turn: 0, tilt: 1.5 }, 0, 100)'],
    checks: [
      { call: 'dragCamera({ turn: 0, tilt: 0 }, 50, -20)', expect: { turn: 0.5, tilt: -0.2 }, message: '50 pixels right and 20 up: turn 0.5, tilt −0.2.' },
      { call: 'dragCamera({ turn: 2, tilt: 1.5 }, 0, 100).tilt', expect: Math.PI / 2, message: 'Clamp the tilt at π/2.' },
      { call: 'dragCamera({ turn: 2, tilt: -1.5 }, 0, -100).tilt', expect: -Math.PI / 2, message: 'And at −π/2.' },
    ],
    quiz: [
      { q: 'Why clamp the tilt but not the turn?', options: ['Tilting past vertical turns the world upside-down; spinning never does', 'Turn is smaller', 'To save memory', 'No reason'], answer: 0, why: 'Spinning round is natural; flipping over is disorienting.' },
    ],
  },
]
