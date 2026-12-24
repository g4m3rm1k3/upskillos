// Help ladders for the physics, workshop and extras problems (problems-physics.js): a nudge, the
// method, then the whole working by hand ending in the bold answer. solutions.js merges these in.
const t = String.raw

export const PHYSICS_SOLUTIONS = {
  'p-ph-drift': {
    hints: [t`Drifting means no force: the velocity never changes.`, t`Each step adds vx·dt to x. Four steps of 0.5 is 2 seconds.`],
    solution: t`x gains $3 \times 0.5 = 1.5$ per step. After four steps: $1 + 4 \times 1.5 = 7$. **7.**`,
  },
  'p-ph-fall': {
    hints: [t`Dropped means it starts at rest, so y = 45 − ½gt².`, t`Set y = 0: $45 = 5t^2$.`],
    solution: t`$5t^2 = 45$, so $t^2 = 9$ and $t = 3$ (time cannot be negative). **3** s.`,
  },
  'p-ph-land-x': {
    hints: [t`Up and across are separate. Find when y comes back to 0, then use x = vx·t.`, t`$y = 8t - 5t^2 = t(8 - 5t)$ is zero again at t = 8/5.`],
    solution: t`Flight time $t = 8/5 = 1.6$ s. Across: $x = 6 \times 1.6 = 9.6$. **9.6** m.`,
  },
  'p-ph-instant': {
    hints: [t`Velocity at an instant is the limit of the average velocity as the interval shrinks.`, t`As h → 0, the 5h term disappears.`],
    solution: t`$\lim_{h\to0}(20 + 5h) = 20$. The same as the derivative $x'(t) = 10t$ at t = 2. **20** m/s.`,
  },
  'p-ph-peak': {
    hints: [t`At the top the ball stops rising: v = 0.`, t`$v^2 = u^2 - 2gh$ with v = 0.`],
    solution: t`$0 = 14^2 - 2 \times 9.8 \times h$, so $h = 196 / 19.6 = 10$. **10** m.`,
  },
  'p-ph-range': {
    hints: [t`45° gives the largest range.`, t`$\sin 90° = 1$, so the range is $v^2/g$.`],
    solution: t`$R = 20^2 \sin 90° / 10 = 400/10 = 40$. **40** m.`,
  },
  'p-ph-disp': {
    hints: [t`Displacement is the signed area under v(t).`, t`An antiderivative of $3t^2 - 12$ is $t^3 - 12t$.`],
    solution: t`$[t^3 - 12t]_0^3 = 27 - 36 = -9$. It ends up 9 m behind where it started. **−9** m.`,
  },
  'p-ph-dist': {
    hints: [t`Distance counts every metre, backwards or forwards: integrate |v|.`, t`v changes sign at $t = 2$. Split the integral there.`],
    solution: t`From 0 to 2: $\int (12 - 3t^2)\,dt = 24 - 8 = 16$. From 2 to 3: $[t^3 - 12t]_2^3 = (27 - 36) - (8 - 24) = 7$. Total $16 + 7 = 23$. **23** m.`,
  },
  'p-ph-accel': {
    hints: [t`Velocity is x′, acceleration is v′ = x″.`, t`$x' = 3t^2 - 12t$.`],
    solution: t`$x'' = 6t - 12$. At t = 3: $18 - 12 = 6$. **6** m/s².`,
  },
  'p-ph-launch-y': {
    hints: [t`Only the upward part of the velocity matters for height.`, t`Upward speed $20 \sin 30° = 10$.`],
    solution: t`$y = 10 \times 1 - 5 \times 1^2 = 5$. **5** m.`,
  },
  'p-ph-ladder': {
    hints: [t`Differentiate $x^2 + y^2 = 25$ with respect to time.`, t`$2x\,x' + 2y\,y' = 0$, and y = 4 when x = 3.`],
    solution: t`$y' = -\dfrac{x}{y}x' = -\dfrac{3}{4} \times 1 = -0.75$. The top slides down at 0.75 m/s. **−0.75** m/s.`,
  },
  'p-ph-suvat': {
    hints: [t`No time is given, so use the equation without t.`, t`$v^2 = 4^2 + 2 \times 3 \times 10$.`],
    solution: t`$v^2 = 16 + 60 = 76$, so $v = \sqrt{76} \approx 8.7178$. **8.7178** m/s.`,
  },
  'p-ph-spring-work': {
    hints: [t`Work is the area under force against distance.`, t`$\int_0^{0.2} 50x\,dx$.`],
    solution: t`$[25x^2]_0^{0.2} = 25 \times 0.04 = 1$. **1** J.`,
  },
  'p-ph-escape-earth': {
    hints: [t`Escape when kinetic energy pays for the whole climb to infinity, $GM/R$ per kilogram.`, t`$\tfrac12 v^2 = GM/R$.`],
    solution: t`$v = \sqrt{2 \times 3.986\times10^{14} / 6.371\times10^{6}} = \sqrt{1.2513\times10^8} \approx 11186$. **11186** m/s, about 11.2 km/s.`,
  },
  'p-ph-centripetal': {
    hints: [t`Circular motion at a steady rate still accelerates: towards the centre.`, t`Differentiate $(r\cos\omega t, r\sin\omega t)$ twice; the size is $r\omega^2$.`],
    solution: t`$2 \times 3^2 = 18$. **18** m/s², at any time.`,
  },
  'p-ph-bounce': {
    hints: [t`Each bounce leaves at e times the speed, so each flight takes e times as long.`, t`The first up-and-down flight takes 2 × 1 × 0.5 = 1 s; then 0.5, 0.25, …`],
    solution: t`Fall: 1 s. Flights: $1 + 0.5 + 0.25 + \cdots = \dfrac{1}{1 - 0.5} = 2$ s. Total **3** s.`,
  },
  'p-ph-pendulum': {
    hints: [t`For small angles, sin θ ≈ θ, which makes it simple harmonic motion.`, t`$\omega = \sqrt{g/L}$ and $T = 2\pi/\omega$.`],
    solution: t`$T = 2\pi\sqrt{1/9.8} = 2\pi \times 0.3194 \approx 2.007$. **2.007** s.`,
  },
  'p-ph-net': {
    hints: [t`Add the forces component by component.`, t`Across: 3 + 0 − 1; up: 0 + 4 − 1.`],
    solution: t`Net force (2, 3). Size $\sqrt{4 + 9} = \sqrt{13} \approx 3.6056$. **3.6056** N.`,
  },
  'p-ph-incline': {
    hints: [t`Split gravity into along the slope ($mg\sin\theta$) and into it ($mg\cos\theta$).`, t`Friction is μ times the normal force, $\mu mg\cos\theta$; the mass cancels.`],
    solution: t`$a = 9.8(\sin 30° - 0.2\cos 30°) = 9.8(0.5 - 0.1732) \approx 3.2026$. **3.2026** m/s².`,
  },
  'p-ph-place': {
    hints: [t`Rotate first about the shape's own origin, then move it.`, t`A quarter turn sends (1, 0) to (0, 1).`],
    solution: t`$(0, 1) + (3, 3) = (3, 4)$. y = **4**.`,
  },
  'p-ph-tension': {
    hints: [t`The sideways pulls cancel by symmetry, so both tensions are equal.`, t`Vertically: $T\sin30° + T\sin30° = 100$.`],
    solution: t`$2T \times 0.5 = 100$, so $T = 100$. Shallow cables pull hard: each carries the whole weight. **100** N.`,
  },
  'p-ph-collide': {
    hints: [t`Two unknowns, two equations: momentum, and restitution (separation speed = e × approach speed).`, t`$2v_1 + v_2 = 6$ and $v_2 - v_1 = 3$.`],
    solution: t`Subtract: $3v_1 = 3$, so $v_1 = 1$ and $v_2 = 4$. **4** m/s.`,
  },
  'p-ph-measure-g': {
    hints: [t`Plot h against t²: the line's slope is g/2.`, t`t² is 0.04, 0.16, 0.36; h/t² is the same each time.`],
    solution: t`$0.2/0.04 = 0.8/0.16 = 1.8/0.36 = 5$. The slope is 5 = g/2, so g = **10** m/s².`,
  },
  'p-ph-cooling': {
    hints: [t`Newton's law: $T - 20 = 60e^{-kt}$. Take logarithms.`, t`$\ln 60$ at t = 0 and $\ln 30$ at t = 10.`],
    solution: t`Slope $(\ln 30 - \ln 60)/10 = -\ln 2/10$, so $k = \ln 2 / 10 \approx 0.0693$ per minute. **0.0693.**`,
  },
  'p-ph-modes': {
    hints: [t`Eigenvalues of [[a, b], [b, a]] are a + b and a − b.`, t`8 − 4 = 4 and 8 + 4 = 12; ω is the square root.`],
    solution: t`$\omega = \sqrt{4} = 2$ (both move together) and $\sqrt{12} \approx 3.4641$ (opposite). **3.4641** rad/s.`,
  },
  'p-ph-throw3': {
    hints: [t`Only z feels gravity; across the floor the ball drifts in a straight line.`, t`$z = 10t - 5t^2 = 0$ again at t = 2.`],
    solution: t`Floor speed $\sqrt{3^2 + 4^2} = 5$ m/s for 2 s: **10** m.`,
  },
  'p-ph-potential': {
    hints: [t`$\nabla U = (\partial U/\partial x, \partial U/\partial y)$.`, t`$\partial U/\partial y = 4y$.`],
    solution: t`At (1, 1), $\partial U/\partial y = 4$, so the force's y-part is $-4$: downhill. **−4.**`,
  },
  'p-ph-equilibrium': {
    hints: [t`An equilibrium is a critical point: both partial derivatives zero.`, t`$U_x = 2x - 2$, $U_y = 2y - 4$.`],
    solution: t`$x = 1$, $y = 2$. $U_{xx}U_{yy} - U_{xy}^2 = 4 > 0$ with $U_{xx} > 0$: a minimum, so stable. y = **2**.`,
  },
  'p-ph-inertia': {
    hints: [t`In polar coordinates $dA = r\,dr\,d\theta$, so the integrand becomes $r^3$.`, t`$\int_0^2 r^3\,dr = 4$.`],
    solution: t`$4 \times 2\pi = 8\pi \approx 25.1327$. Check: $\tfrac12 MR^2$ with $M = 4\pi$ gives the same. **25.1327.**`,
  },
  'p-ph-rolling': {
    hints: [t`Some of the energy goes into spinning, so it accelerates less than a sliding block.`, t`$\sin 30° = 0.5$ and $1 + k = 1.5$.`],
    solution: t`$9.8 \times 0.5 / 1.5 \approx 3.2667$. **3.2667** m/s², two thirds of the frictionless slide.`,
  },
  'p-ph-pull': {
    hints: [t`The size of $k(x, y)/r^2$ is $k r / r^2 = k/r$.`, t`r = 5 at (3, 4).`],
    solution: t`$8/5 = 1.6$. **1.6.**`,
  },
  'p-ph-euler-energy': {
    hints: [t`Euler uses the old velocity to move and the old position to accelerate.`, t`x stays 1 (v was 0); v becomes $0 - 1 \times 0.1$.`],
    solution: t`New state x = 1, v = −0.1. Energy $\tfrac12(0.1)^2 + \tfrac12(1)^2 = 0.005 + 0.5 = 0.505$. Euler gains energy every step. **0.505.**`,
  },
  'p-ph-terminal': {
    hints: [t`At terminal speed the drag balances the weight.`, t`$0.5v = 2 \times 9.8$.`],
    solution: t`$v = 19.6 / 0.5 = 39.2$. **39.2** m/s.`,
  },
  'p-ph-half-orbit': {
    hints: [t`On a circle the planet goes halfway round in half a period.`, t`$v = \sqrt{4/1} = 2$, period $2\pi/2 = \pi$.`],
    solution: t`After π/2 seconds it is opposite its start: (−1, 0). x = **−1**.`,
  },
  'p-ph-pluck': {
    hints: [t`Put k = 1 into the formula.`, t`$\sin(\pi/2) = 1$.`],
    solution: t`$b_1 = 8/\pi^2 \approx 0.8106$. **0.8106.**`,
  },
  'p-ws-lines': {
    hints: [t`Write each line as an equation.`, t`The first is y = x, the second x + y = 4.`],
    solution: t`Substitute: $2x = 4$, so x = **2** (and y = 2).`,
  },
  'p-ws-circumradius': {
    hints: [t`An angle in a semicircle is a right angle, so the long side is a diameter.`, t`The long side runs from (4, 0) to (0, 2).`],
    solution: t`Its length is $\sqrt{16 + 4} = \sqrt{20}$, so the radius is $\sqrt{20}/2 = \sqrt5 \approx 2.2361$. **2.2361.**`,
  },
  'p-ws-circles': {
    hints: [t`By symmetry the meeting points are on x = 4, halfway.`, t`$4^2 + y^2 = 25$.`],
    solution: t`$y^2 = 9$, so y = ±3. **3.**`,
  },
  'p-ws-reduce': {
    hints: [t`Divide R1 by 2, then clear the 1 below it.`, t`R1 ÷ 2 gives [1, 2, 5]; R2 − R1 gives [0, 1, 2].`],
    solution: t`R2 is now y = 2. Back up: R1 − 2·R2 gives [1, 0, 1], so x = 1 and y = **2**.`,
  },
  'p-x-cubes': {
    hints: [t`Use the formula with n = 10.`, t`$10 \times 11 / 2 = 55$.`],
    solution: t`$55^2 = 3025$. The sum of cubes is the square of the sum of the numbers. **3025.**`,
  },
  'p-x-frac': {
    hints: [t`0.3125 is 3125 ten-thousandths.`, t`Both 3125 and 10000 divide by 5 four times.`],
    solution: t`$3125/10000 = 625/2000 = 125/400 = 25/80 = 5/16$. Denominator **16**.`,
  },
  'p-x-bits': {
    hints: [t`n binary digits cover numbers from $2^{n-1}$ to $2^n - 1$.`, t`$2^9 = 512$ and $2^{10} = 1024$.`],
    solution: t`$512 \le 1000 < 1024$, so 1000 needs **10** binary digits (it is 1111101000).`,
  },
  'p-x-croots': {
    hints: [t`The discriminant $b^2 - 4ac$ is negative, so the roots are complex.`, t`$16 - 52 = -36$, and $\sqrt{-36} = 6i$.`],
    solution: t`$x = \dfrac{-4 \pm 6i}{2} = -2 \pm 3i$. The imaginary part above the axis is **3**.`,
  },
}
