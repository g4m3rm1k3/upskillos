// Phase P, part 1: motion, woven into Modules 4–7. A body is a plain object { t, x, y, vx, vy };
// a stepper moves it forward by dt; simulate collects every state. Position becomes a function of
// time, so drawing motion is graphing, velocity is a slope, and the instantaneous velocity is a limit.
// These steps go in physics.js and sit just before each module's closing step (curriculum.js, weave).
const t = String.raw

const PLANE = 'The plane on a screen'
const FUNCTIONS = 'Drawing functions'
const SLOPES = 'Roots and slopes'
const LIMITS = 'Limits and continuity'

const FRAME = `drawGrid(ctx, view)
  drawAxes(ctx, view)`

export const planePhysics = [
  {
    id: 'gr-ph-body', module: PLANE, title: 'Physics: a body that moves', minutes: 14,
    objective: 'Describe a moving body with four numbers, and move it forward in time by one tick.',
    why: { title: 'The graph learns to move', story: 'A graph is a still picture. A simulation is a picture that changes with time, and it is built from the same two maps you just wrote. Everything in mechanics starts with one question: where is the body, and how fast is it moving? Four numbers answer it.' },
    math: [
      'A body in the plane has a **position** (x, y) and a **velocity** (vx, vy): how many units it moves across and up per second. We also keep the time t. Together these numbers are the body\'s **state**.',
      'If nothing pushes on it, the velocity stays the same (Newton\'s first law). Then in a short time dt the body moves vx·dt across and vy·dt up: $x_{\\text{new}} = x + v_x\\,dt$, $y_{\\text{new}} = y + v_y\\,dt$. That is **distance = speed × time**, one tick at a time.',
      'A function that turns one state into the next is a **stepper**. drift is the simplest stepper: constant velocity. Later steppers add gravity, springs and drag, and keep the same shape.',
    ],
    notation: [{ tex: t`x(t + dt) = x(t) + v_x\,dt`, say: 'The new position is the old one plus velocity times the time step.' }],
    predict: { question: 'A body starts at (−8, −4) with velocity (3, 2). Where is it after 1 second? After 5?', answer: 'After 1 s: (−5, −2). After 5 s: (7, 6). Each second adds 3 across and 2 up, so the dots are equally spaced along a straight line.' },
    project: { title: 'physics.js: motion in its own file', text: 'Bodies, forces and simulations go in **physics.js**. It uses the plot functions to draw, and later the calculus and matrix files to analyse what it records.' },
    code: [{ append: `function body(x, y, vx, vy) {
  return { t: 0, x: x, y: y, vx: vx, vy: vy }
}

function drift(s, dt) {
  return { t: s.t + dt, x: s.x + s.vx * dt, y: s.y + s.vy * dt, vx: s.vx, vy: s.vy }
}` }],
    explain: [
      { code: 'function body(x, y, vx, vy) {', meaning: 'Make a state: a position (x, y) and a velocity (vx, vy).' },
      { code: '  return { t: 0, x: x, y: y, vx: vx, vy: vy }', meaning: 'A plain object holding the five numbers. The clock t starts at 0.' },
      { code: 'function drift(s, dt) {', meaning: 'A stepper: given a state s and a time step dt, return the state dt seconds later.' },
      { code: '  return { t: s.t + dt, x: s.x + s.vx * dt, y: s.y + s.vy * dt, vx: s.vx, vy: s.vy }', meaning: 'The clock moves on by dt; each position moves by velocity × dt; the velocity is unchanged because nothing pushes. A new object is returned, so the old state is kept as it was.' },
    ],
    picture: `${FRAME.replace('\n  ', '\n')}
let s = body(-8, -4, 3, 2)
for (let i = 0; i <= 5; i = i + 1) {
  dot(ctx, toScreenX(s.x, view), toScreenY(s.y, view), colors.curves[0])
  s = drift(s, 1)
}`,
    tryIt: ['body(-8, -4, 3, 2)', 'drift(body(-8, -4, 3, 2), 1)', 'drift(drift(body(0, 0, 1, 0), 0.5), 0.5)'],
    checks: [
      { call: 'body(1, 2, 3, 4)', expect: { t: 0, x: 1, y: 2, vx: 3, vy: 4 }, message: 'body should return { t: 0, x, y, vx, vy }.' },
      { call: 'drift(body(0, 0, 3, 2), 1)', expect: { t: 1, x: 3, y: 2, vx: 3, vy: 2 }, message: 'After 1 second at velocity (3, 2) the body is at (3, 2), and the clock reads 1.' },
      { call: 'drift(body(5, 5, -2, 4), 0.5)', expect: { t: 0.5, x: 4, y: 7, vx: -2, vy: 4 }, message: 'Multiply the velocity by dt before adding it to the position.' },
    ],
    quiz: [
      { q: 'A body moves at velocity (4, −1). How far does it move in 0.25 s?', options: ['1 across and 0.25 down', '4 across and 1 down', '0.25 across and 4 down', 'It depends on where it starts'], answer: 0, why: 'Distance = velocity × time: 4 × 0.25 = 1 and −1 × 0.25 = −0.25.' },
      { q: 'Why does drift keep vx and vy unchanged?', options: ['Nothing pushes on the body, so its velocity does not change', 'To save memory', 'Because dt is small', 'Velocity can never change'], answer: 0, why: 'Newton\'s first law: without a force, velocity stays the same.' },
    ],
  },
  {
    id: 'gr-ph-simulate', module: PLANE, title: 'Physics: a simulation is a loop', minutes: 14,
    objective: 'Run a stepper many times, keep every state, and play the result as an animation.',
    why: { title: 'Many small steps', story: 'A film is a list of still pictures shown quickly. A simulation is the same: a list of states, each one tick after the last. Keeping every state, not only the last, is what lets us graph the motion and measure it later.' },
    math: [
      'Start from a state $s_0$ and apply the stepper again and again: $s_1 = \\text{step}(s_0, dt)$, $s_2 = \\text{step}(s_1, dt)$, and so on. After n ticks the clock reads $n\\,dt$.',
      'Our simulate takes the stepper as an input. The loop does not know or care what the physics is, so the same loop will run gravity, springs and orbits later.',
      'The picture uses `animate(count, draw)`: it calls draw once for each frame number i and plays the frames in order. Frame i shows state i.',
    ],
    predict: { question: 'simulate(body(0, 0, 1, 0), 0.5, 4, drift) returns how many states, and where is the last one?', answer: 'Five states (the start plus four steps). The clock ends at 4 × 0.5 = 2, so the last x is 2.' },
    code: [{ append: `function simulate(s, dt, n, step) {
  const states = [s]
  for (let i = 0; i < n; i = i + 1) {
    s = step(s, dt)
    states.push(s)
  }
  return states
}` }],
    explain: [
      { code: 'function simulate(s, dt, n, step) {', meaning: 'Start state s, time step dt, number of steps n, and the stepper to use.' },
      { code: '  const states = [s]', meaning: 'The list of states begins with the starting state.' },
      { code: '  for (let i = 0; i < n; i = i + 1) {', meaning: 'Repeat n times.' },
      { code: '    s = step(s, dt)', meaning: 'Move time forward by one tick using whatever physics the stepper does.' },
      { code: '    states.push(s)', meaning: 'Keep the new state, so the whole history can be drawn and measured.' },
      { code: '  return states', meaning: 'Every state from t = 0 to t = n·dt.' },
    ],
    picture: `const states = simulate(body(-9, -5, 3, 2), 0.1, 60, drift)
animate(states.length, (ctx, i) => {
  ${FRAME}
  const s = states[i]
  dot(ctx, toScreenX(s.x, view), toScreenY(s.y, view), colors.curves[0])
})`,
    tryIt: ['simulate(body(0, 0, 1, 0), 0.5, 4, drift)', 'simulate(body(0, 0, 3, 2), 1, 3, drift).map(s => s.x)', 'simulate(body(0, 0, 1, 1), 0.1, 10, drift).at(-1)'],
    checks: [
      { call: 'simulate(body(0, 0, 1, 0), 0.5, 4, drift).length', expect: 5, message: 'Keep the starting state and one state per step: n + 1 in all.' },
      { call: 'simulate(body(0, 0, 1, 0), 0.5, 4, drift).at(-1)', expect: { t: 2, x: 2, y: 0, vx: 1, vy: 0 }, message: 'After 4 steps of 0.5 s the clock reads 2 and x = 2.' },
      { call: 'simulate(body(0, 0, 3, 2), 1, 3, drift).map(s => s.y)', expect: [0, 2, 4, 6], message: 'Each step should use the state from the step before: s = step(s, dt).' },
    ],
    quiz: [
      { q: 'With dt = 0.02 s, how many steps simulate 3 seconds?', options: ['150', '60', '3', '0.06'], answer: 0, why: '3 ÷ 0.02 = 150.' },
      { q: 'Why does simulate take the stepper as an input?', options: ['So one loop can run any physics', 'Because JavaScript requires it', 'To make it faster', 'So it can draw'], answer: 0, why: 'The loop only repeats; the stepper decides what each tick does.' },
    ],
  },
]

export const functionsPhysics = [
  {
    id: 'gr-ph-gravity', module: FUNCTIONS, title: 'Physics: gravity changes velocity', minutes: 16,
    objective: 'Write a stepper where gravity lowers the vertical velocity every tick, and watch a throw curve.',
    why: { title: 'Why a thrown ball curves', story: 'Near the ground, gravity pulls every body down with the same acceleration, about 9.8 m/s² on Earth. Acceleration is the rate velocity changes. So each tick, gravity takes g·dt off the upward velocity, and the straight line of drift bends into an arc.' },
    math: [
      '**Acceleration** is how fast velocity changes: $a = \\Delta v / \\Delta t$. Gravity gives $a_y = -g$ and $a_x = 0$. So in a tick of dt, $v_y$ becomes $v_y - g\\,dt$, and $v_x$ does not change.',
      'The position still moves by velocity × dt. This "update position with the current velocity, then update the velocity" is called **Euler\'s method**. It is not exact, but it gets closer as dt shrinks; Module 30 measures how close.',
      'gravity(g) returns a stepper. It is a function that makes a function, so gravity(9.8) is Earth and gravity(1.6) is the Moon, with the same code.',
    ],
    notation: [{ tex: t`v_y(t + dt) = v_y(t) - g\,dt`, say: 'Each tick, gravity takes g times dt off the upward velocity.' }],
    predict: { question: 'From rest with g = 10, what is vy after 1 second, whatever dt is? Roughly where is y?', answer: 'vy = −10: ten ticks of 0.1 each take off 1. y is about −5 (exactly −5 when dt is tiny; Euler with dt = 0.1 gives −4.5).' },
    code: [{ append: `function gravity(g) {
  return function fall(s, dt) {
    return { t: s.t + dt, x: s.x + s.vx * dt, y: s.y + s.vy * dt, vx: s.vx, vy: s.vy - g * dt }
  }
}` }],
    explain: [
      { code: 'function gravity(g) {', meaning: 'g is the strength of gravity. gravity returns a stepper that uses it.' },
      { code: '  return function fall(s, dt) {', meaning: 'The stepper has the same shape as drift: a state and dt in, the next state out.' },
      { code: '    return { t: s.t + dt, x: s.x + s.vx * dt, y: s.y + s.vy * dt, vx: s.vx, vy: s.vy - g * dt }', meaning: 'Positions move with the current velocity, as in drift. vx stays the same (no sideways force); vy drops by g·dt each tick.' },
    ],
    picture: `const states = simulate(body(-9, -5, 4, 10), 0.05, 90, gravity(4.5))
animate(states.length, (ctx, i) => {
  ${FRAME}
  for (let j = 0; j <= i; j = j + 3) dot(ctx, toScreenX(states[j].x, view), toScreenY(states[j].y, view), colors.curves[2])
  dot(ctx, toScreenX(states[i].x, view), toScreenY(states[i].y, view), colors.curves[1])
})`,
    tryIt: ['gravity(10)(body(0, 0, 0, 0), 1)', 'simulate(body(0, 0, 0, 0), 0.1, 10, gravity(10)).at(-1)', 'simulate(body(0, 0, 0, 0), 0.001, 1000, gravity(10)).at(-1).y'],
    checks: [
      { call: 'gravity(10)(body(0, 0, 0, 0), 1)', expect: { t: 1, x: 0, y: 0, vx: 0, vy: -10 }, message: 'One tick of 1 s takes g·dt = 10 off vy. The position moves with the old velocity, 0.' },
      { call: 'gravity(9.8)(body(0, 0, 2, 5), 0.5)', expect: { t: 0.5, x: 1, y: 2.5, vx: 2, vy: 0.1 }, tolerance: 1e-9, message: 'vx should not change; vy becomes 5 − 9.8 × 0.5.' },
      { call: 'simulate(body(0, 0, 0, 0), 0.1, 10, gravity(10)).at(-1).y', expect: -4.5, tolerance: 1e-9, message: 'Ten ticks of 0.1 from rest with g = 10: Euler gives y = −4.5.' },
    ],
    quiz: [
      { q: 'A ball is thrown straight up at 15 m/s with g = 10. After 1 s, what is vy?', options: ['5 m/s', '−5 m/s', '25 m/s', '10 m/s'], answer: 0, why: 'Gravity takes 10 m/s off each second: 15 − 10 = 5, still going up.' },
      { q: 'Why does the throw curve instead of going straight?', options: ['vx stays the same while vy keeps changing', 'Air pushes it sideways', 'The canvas is curved', 'x and y both slow down'], answer: 0, why: 'Steady across, ever-changing up and down: together they trace a curve.' },
    ],
  },
  {
    id: 'gr-ph-motion-graphs', module: FUNCTIONS, title: 'Physics: graphs of motion', minutes: 14,
    objective: 'Turn a simulation into graphs of x, y and velocity against time, and read the motion from them.',
    why: { title: 'Two ways to see one throw', story: 'The animation shows where the ball is. A graph against time shows how each number changes: x(t) is a straight line, y(t) is an upside-down parabola, and vy(t) is a straight line sloping down. Reading motion from graphs is what physicists do all day.' },
    math: [
      'series(states, \'x\') makes the points (t, x) from a simulation. Plotted, they are the graph of **position against time**, the same idea as y = f(x) with t across.',
      'For the throw: x(t) is a line (constant velocity across), vy(t) is a line with slope −g (constant acceleration), and y(t) bends because its slope, vy, keeps falling.',
      'The **slope** of the position graph is the velocity, and the slope of the velocity graph is the acceleration. The next module measures slopes, so you will be able to read them off.',
    ],
    predict: { question: 'On the y(t) graph of a throw, where is the graph flat?', answer: 'At the top of the throw, where vy = 0: the ball is moving neither up nor down for an instant.' },
    code: [{ append: `function series(states, key) {
  return states.map(s => [s.t, s[key]])
}

function drawSeries(ctx, view, points, color) {
  ctx.strokeStyle = color
  ctx.lineWidth = 2.5
  ctx.beginPath()
  for (const [t, v] of points) ctx.lineTo(toScreenX(t, view), toScreenY(v, view))
  ctx.stroke()
}` }],
    explain: [
      { code: 'function series(states, key) {', meaning: 'key names one number of the state: \'x\', \'y\', \'vx\' or \'vy\'.' },
      { code: '  return states.map(s => [s.t, s[key]])', meaning: 'One point per state: time across, the chosen number up.' },
      { code: 'function drawSeries(ctx, view, points, color) {', meaning: 'Join the points with straight pieces, as plotFunction does for samples.' },
      { code: '  ctx.strokeStyle = color', meaning: 'The line colour.' },
      { code: '  ctx.lineWidth = 2.5', meaning: 'As thick as the function graphs.' },
      { code: '  ctx.beginPath()', meaning: 'A fresh path, not joined to anything drawn before.' },
      { code: '  for (const [t, v] of points) ctx.lineTo(toScreenX(t, view), toScreenY(v, view))', meaning: 'Go to each point in screen pixels. The first lineTo of a new path only moves the pen there, so no moveTo is needed.' },
      { code: '  ctx.stroke()', meaning: 'Draw the whole line.' },
    ],
    picture: `const states = simulate(body(0, 0, 2, 9), 0.02, 100, gravity(9.8))
const tv = { xmin: -0.3, xmax: 2.2, ymin: -12, ymax: 12, width: canvas.width, height: canvas.height }
drawGraph(ctx, tv, [])
drawSeries(ctx, tv, series(states, 'x'), colors.curves[0])
drawSeries(ctx, tv, series(states, 'y'), colors.curves[1])
drawSeries(ctx, tv, series(states, 'vy'), colors.curves[2])`,
    tryIt: ['series(simulate(body(0, 0, 2, 0), 1, 2, drift), "x")', 'series(simulate(body(0, 0, 0, 10), 0.5, 4, gravity(10)), "vy")', 'record(ctx => drawSeries(ctx, view, [[0, 0], [1, 1]], "red"))'],
    checks: [
      { call: 'series(simulate(body(0, 0, 2, 0), 1, 2, drift), "x")', expect: [[0, 0], [1, 2], [2, 4]], message: 'Each point is [time, value].' },
      { call: 'series(simulate(body(0, 0, 0, 10), 0.5, 2, gravity(10)), "vy")', expect: [[0, 10], [0.5, 5], [1, 0]], message: 'Use s[key] to pick the number named by key.' },
      { call: 'record(ctx => drawSeries(ctx, view, [[0, 0], [1, 1]], "red")).filter(op => op[0] === "lineTo")', expect: [['lineTo', 320, 200], ['lineTo', 352, 168]], message: 'Each point should become a lineTo at its screen position.' },
    ],
    quiz: [
      { q: 'On a graph of x against t, a steeper line means…', options: ['a bigger velocity', 'a bigger acceleration', 'a heavier body', 'a longer time'], answer: 0, why: 'The slope of position against time is the velocity.' },
      { q: 'What shape is vy(t) for a body under gravity alone?', options: ['A straight line sloping down', 'A parabola', 'A horizontal line', 'A circle'], answer: 0, why: 'vy drops by the same g·dt every tick: constant slope −g.' },
    ],
  },
]

export const slopesPhysics = [
  {
    id: 'gr-ph-velocity-data', module: SLOPES, title: 'Physics: velocity from recorded positions', minutes: 14,
    objective: 'Estimate velocity from a list of positions, the way a speed camera does, with a secant slope.',
    why: { title: 'A speed camera does calculus', story: 'An average-speed camera photographs a car twice and divides distance by time. That is the slope of a secant line through two points of the position graph. With positions recorded every tick, we can do the same at every moment of a simulation.' },
    math: [
      'Average velocity between two moments is change in position ÷ change in time: $\\bar v = \\dfrac{x_2 - x_1}{t_2 - t_1}$. It is the slope of the secant through two points of x(t).',
      'To estimate the velocity at state i, use the states either side of it: $v_i \\approx \\dfrac{x_{i+1} - x_{i-1}}{t_{i+1} - t_{i-1}}$. This **central difference** is centred on the moment we want, so it is usually more accurate than a one-sided one (derivative uses the same idea).',
      'For a body drifting at constant velocity, every secant gives exactly the velocity: the position graph is a straight line.',
    ],
    predict: { question: 'Recorded positions x = 0, 3, 8, 15 at t = 0, 1, 2, 3. Estimate the velocity at t = 1 and at t = 2.', answer: 'At t = 1: (8 − 0)/2 = 4. At t = 2: (15 − 3)/2 = 6. The velocity is growing: the body is accelerating.' },
    code: [{ append: `function velocityAt(states, key, i) {
  const before = states[i - 1]
  const after = states[i + 1]
  return (after[key] - before[key]) / (after.t - before.t)
}` }],
    explain: [
      { code: 'function velocityAt(states, key, i) {', meaning: 'The velocity of position key (\'x\' or \'y\') at state number i, from the recorded positions only.' },
      { code: '  const before = states[i - 1]', meaning: 'The state one tick earlier.' },
      { code: '  const after = states[i + 1]', meaning: 'The state one tick later.' },
      { code: '  return (after[key] - before[key]) / (after.t - before.t)', meaning: 'Change in position over change in time: the slope of the secant through the two neighbours.' },
    ],
    tryIt: ['velocityAt(simulate(body(0, 0, 3, 0), 0.5, 4, drift), "x", 2)', 'velocityAt([{ t: 0, x: 0 }, { t: 1, x: 3 }, { t: 2, x: 8 }], "x", 1)', 'velocityAt(simulate(body(0, 0, 0, 20), 0.1, 20, gravity(10)), "y", 10)'],
    checks: [
      { call: 'velocityAt(simulate(body(0, 0, 3, 0), 0.5, 4, drift), "x", 2)', expect: 3, tolerance: 1e-9, message: 'At constant velocity 3 the secant slope is exactly 3.' },
      { call: 'velocityAt([{ t: 0, x: 0 }, { t: 1, x: 3 }, { t: 2, x: 8 }, { t: 3, x: 15 }], "x", 2)', expect: 6, message: 'Use the states at i − 1 and i + 1: (15 − 3)/(3 − 1).' },
      { call: 'velocityAt([{ t: 0, y: 4 }, { t: 0.5, y: 2 }, { t: 1, y: 1 }], "y", 1)', expect: -3, message: 'Divide by the time between the two neighbours, not by 1.' },
    ],
    quiz: [
      { q: 'Why use the states either side of i instead of i and i + 1?', options: ['The central difference is centred on moment i, so it is more accurate', 'It is faster', 'Because i + 1 might not exist', 'There is no difference'], answer: 0, why: 'A one-sided secant measures the velocity half a tick later; the central one is balanced.' },
      { q: 'Positions are recorded every 0.1 s: 2.0, 2.4, 3.0. The velocity at the middle one is about…', options: ['5', '4', '6', '0.5'], answer: 0, why: '(3.0 − 2.0)/0.2 = 5.' },
    ],
  },
  {
    id: 'gr-ph-landing', module: SLOPES, title: 'Physics: when does it land? A root', minutes: 16,
    objective: 'Find when and where a thrown body comes back to the ground, by a sign change in recorded data.',
    why: { title: 'Landing is a root', story: 'The ground is y = 0. A ball lands at the moment its height changes from positive to negative: a root of y(t). The simulation does not land exactly on a tick, so we find the two ticks either side and draw a straight line between them, as bisection narrows a sign change.' },
    math: [
      'Look through the states for the first pair where $y_a \\ge 0$ and $y_b < 0$: the height changed sign, so it was 0 somewhere between.',
      'Between two close ticks the path is nearly straight. Along the straight line, height falls from $y_a$ to $y_b$; the fraction of the way to $y = 0$ is $k = \\dfrac{y_a}{y_a - y_b}$. The landing time is $t_a + k(t_b - t_a)$, and x is found the same way. This is **linear interpolation**.',
      'Thrown up at speed u with gravity g, the exact landing time is $2u/g$. With a small dt the simulation agrees to several decimal places.',
    ],
    notation: [{ tex: t`k = \frac{y_a}{y_a - y_b}`, say: 'How far along the last tick the height reaches zero.' }],
    predict: { question: 'Heights are 1 at t = 0 and −1 at t = 1, moving x from 0 to 2. Where does it land?', answer: 'Halfway: k = 1/2, so t = 0.5 and x = 1.' },
    code: [{ append: `function landing(states) {
  for (let i = 1; i < states.length; i = i + 1) {
    const a = states[i - 1]
    const b = states[i]
    if (a.y >= 0 && b.y < 0) {
      const k = a.y / (a.y - b.y)
      return { t: a.t + k * (b.t - a.t), x: a.x + k * (b.x - a.x) }
    }
  }
  return null
}` }],
    explain: [
      { code: 'function landing(states) {', meaning: 'Where and when the body first goes below y = 0.' },
      { code: '  for (let i = 1; i < states.length; i = i + 1) {', meaning: 'Look at each pair of neighbouring states.' },
      { code: '    const a = states[i - 1]', meaning: 'The earlier state of the pair.' },
      { code: '    const b = states[i]', meaning: 'The later one.' },
      { code: '    if (a.y >= 0 && b.y < 0) {', meaning: 'A sign change from above the ground to below it: the landing is between a and b.' },
      { code: '      const k = a.y / (a.y - b.y)', meaning: 'The fraction of this tick at which the straight line between them reaches height 0.' },
      { code: '      return { t: a.t + k * (b.t - a.t), x: a.x + k * (b.x - a.x) }', meaning: 'Go that fraction of the way in time and in x.' },
      { code: '  return null', meaning: 'It never came down in the time simulated.' },
    ],
    picture: `const states = simulate(body(-9, 0, 4, 6), 0.02, 220, gravity(3))
const hit = landing(states)
drawGrid(ctx, view)
drawAxes(ctx, view)
for (const s of states) if (s.y >= -1) dot(ctx, toScreenX(s.x, view), toScreenY(s.y, view), colors.curves[0])
dot(ctx, toScreenX(hit.x, view), toScreenY(0, view), colors.curves[1])`,
    tryIt: ['landing([{ t: 0, x: 0, y: 1 }, { t: 1, x: 2, y: -1 }])', 'landing(simulate(body(0, 0, 3, 20), 0.001, 5000, gravity(9.8)))', '2 * 20 / 9.8'],
    checks: [
      { call: 'landing([{ t: 0, x: 0, y: 1 }, { t: 1, x: 2, y: -1 }])', expect: { t: 0.5, x: 1 }, message: 'Halfway down the tick, halfway along it.' },
      { call: 'landing([{ t: 0, x: 0, y: 3 }, { t: 1, x: 1, y: 2 }, { t: 2, x: 2, y: -2 }])', expect: { t: 1.5, x: 1.5 }, message: 'Use the first pair whose heights change sign, and interpolate: k = 2/(2 − (−2)).' },
      { call: 'landing(simulate(body(0, 0, 1, 0), 1, 3, drift))', expect: null, message: 'A body that never goes below the ground has no landing: return null.' },
      { call: 'landing(simulate(body(0, 0, 3, 20), 0.001, 5000, gravity(9.8))).t', expect: 2 * 20 / 9.8, tolerance: 1e-3, message: 'Thrown up at 20 m/s it should land after 2u/g ≈ 4.08 s.' },
    ],
    quiz: [
      { q: 'A ball is thrown up at 15 m/s with g = 10. When does it land (exactly)?', options: ['3 s', '1.5 s', '15 s', '0.67 s'], answer: 0, why: '2u/g = 30/10 = 3 s: 1.5 s up and 1.5 s down.' },
      { q: 'Why interpolate instead of returning the first state below 0?', options: ['The true landing is between ticks; the state below 0 is a little late', 'To save time', 'Because y is never exactly 0 on a computer', 'It makes no difference'], answer: 0, why: 'Interpolating finds the moment within the tick, so the answer barely depends on dt.' },
    ],
  },
]

export const limitsPhysics = [
  {
    id: 'gr-ph-instant-velocity', module: LIMITS, title: 'Physics: instantaneous velocity is a limit', minutes: 16,
    objective: 'Shrink the time interval in an average velocity and watch it settle to one number: the velocity at an instant.',
    why: { title: 'What does a speedometer read?', story: 'A speedometer shows 50 km/h at this very instant. But speed is distance ÷ time, and in an instant no time passes and no distance is covered: 0/0. The way out, found by Newton and Leibniz, is to take shorter and shorter intervals and see what the average velocity approaches. That number is the instantaneous velocity.' },
    math: [
      'The average velocity from t to t + h is $\\dfrac{x(t + h) - x(t)}{h}$: a secant slope.',
      'A ball dropped from rest falls $x(t) = 5t^2$ metres (g = 10). From t = 2: with h = 1 the average is 25, with h = 0.1 it is 20.5, with h = 0.01 it is 20.05. The numbers approach **20**. That limit is the velocity at t = 2 exactly: $v(2) = \\lim_{h \\to 0} \\dfrac{x(2 + h) - x(2)}{h} = 20$.',
      'This is the definition of the derivative, met here as a physics question. In this module\'s language: the average velocity is a function of h with a hole at h = 0, and the limit fills the hole.',
    ],
    notation: [{ tex: t`v(t) = \lim_{h \to 0} \frac{x(t + h) - x(t)}{h}`, say: 'Velocity is the limit of average velocity as the interval shrinks to nothing.' }],
    predict: { question: 'For x(t) = 5t², what is the average velocity from t = 2 to t = 2.001? What does it approach?', answer: '20.005. It approaches 20, the velocity at t = 2 (which is g·t = 10 × 2).' },
    code: [{ append: `function averageVelocity(x, t, h) {
  return (x(t + h) - x(t)) / h
}` }],
    explain: [
      { code: 'function averageVelocity(x, t, h) {', meaning: 'x is position as a function of time; the interval runs from t to t + h.' },
      { code: '  return (x(t + h) - x(t)) / h', meaning: 'Distance covered in the interval, divided by its length h.' },
    ],
    picture: `const x = s => 5 * s * s
const hv = { xmin: -0.05, xmax: 1.05, ymin: 18, ymax: 31, width: canvas.width, height: canvas.height }
drawGraph(ctx, hv, [h => averageVelocity(x, 2, h)])
drawHole(ctx, hv, 0, limit(h => averageVelocity(x, 2, h), 0), colors.curves[1])`,
    tryIt: ['averageVelocity(s => 5 * s * s, 2, 1)', '[1, 0.1, 0.01, 0.001].map(h => averageVelocity(s => 5 * s * s, 2, h))', 'limit(h => averageVelocity(s => 5 * s * s, 2, h), 0)'],
    checks: [
      { call: 'averageVelocity(s => 5 * s * s, 2, 1)', expect: 25, message: 'From t = 2 to 3: (45 − 20)/1 = 25.' },
      { call: 'averageVelocity(s => 5 * s * s, 2, 0.1)', expect: 20.5, tolerance: 1e-9, message: 'Divide the change in position by h.' },
      { call: 'limit(h => averageVelocity(s => 5 * s * s, 2, h), 0)', expect: 20, tolerance: 1e-6, message: 'As h shrinks, the average velocity should approach 20.' },
    ],
    quiz: [
      { q: 'Why can we not just put h = 0 into the average velocity?', options: ['It gives 0/0, which has no value', 'It gives infinity', 'h must be negative', 'The answer would be 0'], answer: 0, why: 'No time, no distance: 0/0. The limit asks what the values approach instead.' },
      { q: 'x(t) = 5t². The velocity at t = 3 is…', options: ['30', '45', '15', '10'], answer: 0, why: 'The averages approach 10t = 30 (the derivative of 5t²).' },
    ],
  },
]
