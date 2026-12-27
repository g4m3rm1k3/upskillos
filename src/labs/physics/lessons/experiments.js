// The experiments: their controls, physics, drawing and questions.
import { arrowHead, drawDRO, drawGrid } from '../draw.js'

// ─────────────────────────────────────────────────────────────────
//  LAB DEFINITIONS
//  Each lab is a self-contained object — add new labs here only.
// ─────────────────────────────────────────────────────────────────
export const LABS = [

  // ══ 1. FREE FALL ══════════════════════════════════════════════
  {
    id: "freefall", name: "Free Fall", category: "Mechanics",
    subtitle: "Measuring g from Distance–Time Data",
    objective: "Drop an object from various heights. Plot d vs t². Slope = g/2. Extract g.",
    steps: [
      { title: "Read theory", desc: "Understand d = ½gt². See why plotting d vs t² gives a straight line.",
        question: "If you double the drop height, how much longer does it take to fall? (Hint: solve for t)" },
      { title: "Set height", desc: "Use the h slider to set drop height (0.2–3.0 m).",
        question: "Before recording: predict the fall time using t = √(2h/g) with g ≈ 9.81 m/s²." },
      { title: "Drop and record", desc: "Click Record to capture (h, t) with realistic timing noise.",
        question: "Why does a real stopwatch give slightly different times each trial?" },
      { title: "Vary height", desc: "Record 8–10 heights spread across the full range.",
        question: "What pattern do you notice in the t² column as h increases?" },
      { title: "Plot d vs t²", desc: "Analysis tab → Plot & Fit. The slope should equal g/2.",
        question: "Why do we plot d vs t² and not d vs t?" },
      { title: "Extract g", desc: "g = 2 × slope. Compare to 9.810 m/s². Calculate % error.",
        question: "What sources of error are present? Would air resistance matter for a steel ball?" },
    ],
    theory: () => `<div class="pl-theory-block">
  <div class="pl-theory-h1">Free Fall & Kinematics</div>
  <div class="pl-theory-sub">Mechanics · Kinematics · Gravitational Acceleration</div>
  <div class="pl-theory-section">
    <div class="pl-theory-h2">Background</div>
    <p class="pl-theory-p">Galileo (1589) showed that all objects fall with the same acceleration regardless of mass — a revolutionary result that contradicted 2,000 years of Aristotelian physics. He reportedly dropped cannonballs from the Leaning Tower of Pisa to demonstrate this.</p>
    <p class="pl-theory-p">In free fall (no air resistance), an object released from rest accelerates uniformly downward at g ≈ 9.81 m/s². This is a <em>kinematic</em> problem: we know the acceleration and want to relate distance and time.</p>
  </div>
  <div class="pl-theory-section">
    <div class="pl-theory-h2">Derivation</div>
    <p class="pl-theory-p">Starting from Newton's second law with constant acceleration a = g (downward):</p>
    <div class="pl-eq">
      <div class="pl-eq-tag">Kinematic equation (v₀ = 0, starts from rest)</div>
      <div class="pl-eq-formula">d = ½ g t²</div>
      <div class="pl-eq-vars">
        <span class="pl-eq-var"><b>d</b> distance fallen (m)</span>
        <span class="pl-eq-var"><b>g</b> gravitational acceleration (m/s²)</span>
        <span class="pl-eq-var"><b>t</b> fall time (s)</span>
      </div>
    </div>
    <p class="pl-theory-p">This is <em>not</em> linear in t. But if we substitute u = t²:</p>
    <div class="pl-eq">
      <div class="pl-eq-tag">Linearized — the key to our experiment</div>
      <div class="pl-eq-formula">d = (g/2) · t² &nbsp;→&nbsp; slope of d vs t² = g/2</div>
    </div>
    <p class="pl-theory-p">A plot of d (y-axis) against t² (x-axis) is a straight line through the origin. The slope equals g/2, so g = 2 × slope. This is how we extract g from the experiment.</p>
  </div>
  <div class="pl-theory-section">
    <div class="pl-theory-h2">Live Calculator</div>
    <div class="pl-live">
      <div class="pl-live-label">Predict the fall time for any height</div>
      <div class="pl-live-ctl">
        <span>h =</span>
        <input type="range" min="0.1" max="5" step="0.05" value="1" oninput="PLLIVE.freefall()" id="ffL-h">
        <span class="pv" id="ffL-hv">1.00 m</span>
      </div>
      <div class="pl-live-result">t = <span id="ffL-t">0.452 s</span></div>
      <div class="pl-live-worked" id="ffL-w">t = √(2×1.00/9.81) = 0.452 s · v_impact = g·t = 4.43 m/s</div>
    </div>
    <p class="pl-theory-p" style="font-size:12px;color:var(--text3)">Notice: quadrupling the height only doubles the time (square root relationship). A 4 m drop takes only twice as long as a 1 m drop.</p>
  </div>
  <div class="pl-theory-section">
    <div class="pl-theory-h2">Key Insights</div>
    <div class="pl-insight"><div class="pl-insight-head">Universality of free fall</div>
    In vacuum, a feather and a hammer fall identically. On the Moon (no atmosphere), Apollo 15 astronaut David Scott famously demonstrated this in 1971. On Earth, air resistance is negligible for dense, compact objects over short falls.</div>
    <div class="pl-insight"><div class="pl-insight-head">g varies with location</div>
    g = 9.832 m/s² at the poles, 9.780 m/s² at the equator. At the top of Everest: 9.764 m/s². The variation is due to Earth's shape (oblate spheroid) and rotation.</div>
    <div class="pl-hypothesis"><div class="pl-hypothesis-head">Your hypothesis</div>
    Before running the experiment: write down your prediction for g and your main source of expected error. After, compare to your measurement. This is the scientific method.</div>
  </div>
</div>`,
    initState: () => ({ h: 1.0, falling: false, tDrop: 0, pauseTimer: 0 }),
    drawApparatus: (ctx, W, H, state, running, dt) => {
      ctx.fillStyle = "#0b0e12"; ctx.fillRect(0, 0, W, H);
      drawGrid(ctx, W, H);

      const scale = Math.min(H * 0.75, W * 0.35);
      const groundY = H - 60, floorX = W * 0.45;
      const maxH = 3.0;
      const hPx = (h) => groundY - (h / maxH) * scale;
      const startY = hPx(state.h);

      // Ground platform
      ctx.fillStyle = "#252e42"; ctx.fillRect(floorX - 40, groundY, 80, 8);
      ctx.strokeStyle = "#4a5a72"; ctx.lineWidth = 1;
      for (let i = 0; i < 8; i++) {
        ctx.beginPath(); ctx.moveTo(floorX - 40 + i * 10, groundY);
        ctx.lineTo(floorX - 50 + i * 10, groundY + 8); ctx.stroke();
      }

      // Height ruler
      const rulerX = floorX + 30;
      ctx.strokeStyle = "#4a5a72"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(rulerX, groundY); ctx.lineTo(rulerX, hPx(maxH)); ctx.stroke();
      for (let hh = 0; hh <= maxH; hh += 0.5) {
        const y = hPx(hh); const tickW = hh % 1 === 0 ? 12 : 6;
        ctx.beginPath(); ctx.moveTo(rulerX, y); ctx.lineTo(rulerX + tickW, y); ctx.stroke();
        if (hh % 1 === 0) {
          ctx.fillStyle = "#4a5a72"; ctx.font = "10px JetBrains Mono,monospace";
          ctx.fillText(hh.toFixed(0) + "m", rulerX + 15, y + 3);
        }
      }

      // Drop height bracket
      ctx.strokeStyle = "rgba(245,166,35,0.5)"; ctx.lineWidth = 1; ctx.setLineDash([4,3]);
      ctx.beginPath(); ctx.moveTo(floorX - 20, startY); ctx.lineTo(floorX - 20, groundY); ctx.stroke();
      ctx.setLineDash([]);
      arrowHead(ctx, floorX - 20, startY + 10, floorX - 20, startY, "#f5a623");
      arrowHead(ctx, floorX - 20, groundY - 10, floorX - 20, groundY, "#f5a623");
      ctx.fillStyle = "#f5a623"; ctx.font = "11px JetBrains Mono,monospace"; ctx.textAlign = "right";
      ctx.fillText("h = " + state.h.toFixed(2) + "m", floorX - 25, (startY + groundY) / 2 + 4);
      ctx.textAlign = "left";

      // Animate ball — fall, pause 0.8 s at ground, repeat
      let ballY;
      if (running && state.falling) {
        state.tDrop = (state.tDrop || 0) + dt;
        const d = 0.5 * 9.81 * state.tDrop * state.tDrop;
        if (d >= state.h) {
          state.falling = false;
          state.tDrop = Math.sqrt(2 * state.h / 9.81);
          state.pauseTimer = 0.8;
          ballY = groundY;
        } else {
          ballY = startY + (d / state.h) * (groundY - startY);
        }
      } else if (running && !state.falling) {
        state.pauseTimer = (state.pauseTimer || 0) - dt;
        if (state.pauseTimer <= 0) {
          state.falling = true;
          state.tDrop = 0;
        }
        ballY = groundY;
      } else {
        state.falling = false;
        state.tDrop = 0;
        state.pauseTimer = 0;
        ballY = startY;
      }

      // Ball
      ctx.beginPath(); ctx.arc(floorX, ballY, 12, 0, Math.PI * 2);
      const g2 = ctx.createRadialGradient(floorX - 4, ballY - 4, 1, floorX, ballY, 12);
      g2.addColorStop(0, "#c0d8f0"); g2.addColorStop(1, "#1a3050");
      ctx.fillStyle = g2; ctx.fill();
      ctx.strokeStyle = "#4da6ff"; ctx.lineWidth = 1.5; ctx.stroke();

      // Velocity vector when falling
      if (state.falling && state.tDrop > 0) {
        const v = 9.81 * state.tDrop;
        const arrLen = Math.min(v * 6, 80);
        ctx.strokeStyle = "#e05050"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(floorX + 18, ballY); ctx.lineTo(floorX + 18, ballY + arrLen); ctx.stroke();
        arrowHead(ctx, floorX + 18, ballY, floorX + 18, ballY + arrLen, "#e05050");
        ctx.fillStyle = "#e05050"; ctx.font = "10px JetBrains Mono,monospace";
        ctx.fillText("v=" + v.toFixed(2) + "m/s", floorX + 22, ballY + arrLen / 2 + 4);
      }

      // Gravity arrow
      ctx.strokeStyle = "rgba(0,229,160,0.4)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(W * 0.12, H * 0.15); ctx.lineTo(W * 0.12, H * 0.15 + 50); ctx.stroke();
      arrowHead(ctx, W * 0.12, H * 0.15, W * 0.12, H * 0.15 + 50, "#00e5a0");
      ctx.fillStyle = "#00e5a0"; ctx.font = "10px JetBrains Mono,monospace";
      ctx.fillText("g = 9.81 m/s²", W * 0.12 + 8, H * 0.15 + 26);

      const t_theory = Math.sqrt(2 * state.h / 9.81);
      drawDRO(ctx, W, [
        ["h (m)",     state.h.toFixed(3)],
        ["t (s)",     t_theory.toFixed(4)],
        ["t² (s²)",   (t_theory * t_theory).toFixed(4)],
        ["v_impact",  (9.81 * t_theory).toFixed(3) + " m/s"],
        ["KE at hit", (0.5 * 9.81 * t_theory * t_theory * 9.81 / 2).toFixed(3) + " J/kg"],
      ]);
    },
    controls: () => [
      { id: "ff-h", label: "Drop Height h (m)", min: 0.2, max: 3.0, step: 0.05, init: 1.0, stateKey: "h", fmt: (v) => v.toFixed(2) },
    ],
    recordPoint: (state) => {
      const t_true = Math.sqrt(2 * state.h / 9.81);
      const noise = 1 + (Math.random() - 0.5) * 0.018;
      const t_meas = t_true * noise;
      const t2 = t_meas * t_meas;
      const g_point = 2 * state.h / t2;
      return [state.h.toFixed(3), t_meas.toFixed(4), t2.toFixed(4), g_point.toFixed(4)];
    },
    dataSchema: {
      cols: ["#", "h (m)", "t (s)", "t² (s²)", "g_point (m/s²)"],
      types: ["index", "measured", "measured", "derived", "derived"],
    },
    analyzeSetup: { xi: 3, yi: 1, xLabel: "t² (s²)", yLabel: "h (m)", title: "h vs t² — Free Fall" },
    analysisInsight: (slope, intercept, r2) => {
      const g_exp = 2 * slope;
      const err = Math.abs((g_exp - 9.81) / 9.81 * 100);
      return `<strong>g = 2 × slope = ${g_exp.toFixed(4)} m/s²</strong> — theory: 9.8100 m/s², error: ${err.toFixed(2)}%. h = (g/2)·t² so slope = g/2. R² = ${r2.toFixed(5)} confirms the parabolic free-fall law.`;
    },
    theoryResult: (slope) => ({
      label: "g (measured)", value: (2 * slope).toFixed(4),
      unit: "m/s²", theory: "9.8100",
      pctError: Math.abs((2 * slope - 9.81) / 9.81 * 100).toFixed(2),
    }),
  },

  // ══ 2. AIR TRACK — INCLINED PLANE ════════════════════════════
  {
    id: "airtrack", name: "Air Track", category: "Mechanics",
    subtitle: "Frictionless Inclined Plane & g",
    objective: "Vary track angle θ. Measure cart acceleration a. Plot a vs sin θ. Slope = g.",
    steps: [
      { title: "Read theory", desc: "Study a = g sin θ. Understand why friction is eliminated by the air cushion.",
        question: "What happens to the required force when θ → 90°? What familiar experiment is this?" },
      { title: "Level the track", desc: "Start at θ = 2°. Observe the slow acceleration.",
        question: "At θ = 0°, what is the predicted acceleration? Test this." },
      { title: "Record at one angle", desc: "Click Record to capture (θ, a) from the simulation.",
        question: "If you double the cart mass, what happens to acceleration? Why?" },
      { title: "Vary angle 2°–60°", desc: "Record 8–10 angles across the range.",
        question: "What is the maximum useful angle before the cart would slide off the end quickly?" },
      { title: "Plot a vs sin θ", desc: "Analysis → Plot & Fit. Slope = g.",
        question: "Why sin θ and not just θ? When is θ ≈ sin θ a reasonable approximation?" },
      { title: "Extract g", desc: "g = slope. Find % error. Note systematic vs random errors.",
        question: "In a real lab, what would cause a vs sin θ to curve rather than be linear?" },
    ],
    theory: () => `<div class="pl-theory-block">
  <div class="pl-theory-h1">Frictionless Inclined Plane</div>
  <div class="pl-theory-sub">Mechanics · Newton's Laws · Component Resolution</div>
  <div class="pl-theory-section">
    <div class="pl-theory-h2">The Air Track</div>
    <p class="pl-theory-p">An air track blows a cushion of air through thousands of tiny holes in a flat rail. The cart rides on this air film — friction is essentially zero. This isolates gravity as the only net force along the track direction, making it the ideal apparatus for measuring g.</p>
  </div>
  <div class="pl-theory-section">
    <div class="pl-theory-h2">Force Analysis</div>
    <p class="pl-theory-p">On a frictionless incline at angle θ, Newton's second law along the track gives:</p>
    <div class="pl-eq">
      <div class="pl-eq-tag">Acceleration on frictionless incline</div>
      <div class="pl-eq-formula">a = g · sin θ</div>
      <div class="pl-eq-vars">
        <span class="pl-eq-var"><b>a</b> cart acceleration (m/s²)</span>
        <span class="pl-eq-var"><b>g</b> 9.81 m/s²</span>
        <span class="pl-eq-var"><b>θ</b> angle of incline (°)</span>
      </div>
    </div>
    <p class="pl-theory-p">Note: mass m cancels (m·a = m·g·sinθ). The acceleration is <em>independent of mass</em> — the same principle as free fall, generalised to an incline.</p>
    <p class="pl-theory-p">A plot of a (y-axis) vs sin θ (x-axis) is a straight line through the origin with slope = g.</p>
  </div>
  <div class="pl-theory-section">
    <div class="pl-theory-h2">Live Calculator</div>
    <div class="pl-live">
      <div class="pl-live-label">Compute cart acceleration at any angle</div>
      <div class="pl-live-ctl">
        <span>θ =</span>
        <input type="range" min="1" max="89" step="1" value="30" oninput="PLLIVE.airtrack()" id="atL-t">
        <span class="pv" id="atL-tv">30°</span>
      </div>
      <div class="pl-live-result">a = <span id="atL-a">4.905 m/s²</span></div>
      <div class="pl-live-worked" id="atL-w">a = 9.81 × sin(30°) = 9.81 × 0.500 = 4.905 m/s²</div>
    </div>
  </div>
  <div class="pl-theory-section">
    <div class="pl-theory-h2">Key Insights</div>
    <div class="pl-insight"><div class="pl-insight-head">The incline as an "attenuator"</div>
    The incline reduces the effective gravitational force by a factor of sinθ. At θ = 5°, the cart only experiences sinθ ≈ 0.087 of g — an acceleration of 0.85 m/s². This slows motion enough to measure precisely with simple timing equipment.</div>
    <div class="pl-insight"><div class="pl-insight-head">Connection to free fall</div>
    At θ = 90°, sinθ = 1 and a = g — vertical free fall. The inclined plane experiment is essentially a "diluted free fall." Galileo used inclined planes for this exact reason: to slow the motion enough to time it with a water clock.</div>
    <div class="pl-hypothesis"><div class="pl-hypothesis-head">Before you start</div>
    Predict the angle at which the cart will accelerate at exactly 5.00 m/s². Then verify in the simulation.</div>
  </div>
</div>`,
    initState: () => ({ angle: 20, cartPos: 0.72, cartV: 0, pauseTimer: 0 }),
    drawApparatus: (ctx, W, H, state, running, dt) => {
      ctx.fillStyle = "#0b0e12"; ctx.fillRect(0, 0, W, H);
      drawGrid(ctx, W, H);

      const angleRad = state.angle * Math.PI / 180;
      const a = 9.81 * Math.sin(angleRad) * (1 + (Math.random() - 0.5) * 0.001);

      // Track geometry
      const pivX = W * 0.12, pivY = H * 0.78;
      const trackLen = W * 0.7;
      const endX = pivX + trackLen * Math.cos(angleRad);
      const endY = pivY - trackLen * Math.sin(angleRad);

      // Track surface
      ctx.strokeStyle = "#4da6ff"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(pivX, pivY); ctx.lineTo(endX, endY); ctx.stroke();
      ctx.strokeStyle = "#252e42"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pivX, pivY); ctx.lineTo(endX, endY + 6); ctx.stroke();

      // Angle arc
      ctx.beginPath();
      ctx.arc(pivX, pivY, 50, -angleRad, 0);
      ctx.strokeStyle = "rgba(245,166,35,0.5)"; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.fillStyle = "#f5a623"; ctx.font = "11px JetBrains Mono,monospace";
      ctx.fillText("θ = " + state.angle + "°", pivX + 54, pivY - 14);

      // Ground
      ctx.strokeStyle = "#252e42"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(pivX - 20, pivY); ctx.lineTo(pivX + 80, pivY); ctx.stroke();
      ctx.fillStyle = "#252e42";
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(pivX - 20 + i * 14, pivY);
        ctx.lineTo(pivX - 30 + i * 14, pivY + 10);
        ctx.stroke();
      }

      // Animate cart — slides downhill from top (cp≈0.72) to bottom (cp≈0)
      if (running) {
        if ((state.pauseTimer || 0) > 0) {
          state.pauseTimer -= dt;
        } else {
          state.cartV = (state.cartV || 0) - a * dt;   // accelerate downhill (decreasing cp)
          state.cartPos = (state.cartPos ?? 0.72) + state.cartV * dt;
          if (state.cartPos < 0.02) {                  // reached bottom — reset to top
            state.cartPos = 0.72; state.cartV = 0; state.pauseTimer = 0.6;
          }
        }
      }

      const cp = Math.min(Math.max(state.cartPos ?? 0.72, 0), 0.75);
      const cartX = pivX + cp * trackLen * Math.cos(angleRad) + 12;
      const cartY = pivY - cp * trackLen * Math.sin(angleRad);

      // Cart body
      ctx.save();
      ctx.translate(cartX, cartY);
      ctx.rotate(-angleRad);
      ctx.fillStyle = "#1c2435";
      ctx.fillRect(-20, -10, 40, 14);
      ctx.strokeStyle = "#4da6ff"; ctx.lineWidth = 1.5;
      ctx.strokeRect(-20, -10, 40, 14);
      // Wheels
      [-14, 10].forEach(wx => {
        ctx.beginPath(); ctx.arc(wx, 4, 5, 0, Math.PI * 2);
        ctx.fillStyle = "#252e42"; ctx.fill();
        ctx.strokeStyle = "#4a5a72"; ctx.lineWidth = 1; ctx.stroke();
      });
      // Air holes indicator
      for (let hx = -14; hx <= 14; hx += 7) {
        ctx.beginPath(); ctx.arc(hx, -4, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = "#00e5a0"; ctx.fill();
      }
      ctx.restore();

      // Acceleration arrow on cart
      const accLen = Math.min(a * 12, 70);
      const arrX1 = cartX, arrY1 = cartY - 20;
      const arrX2 = arrX1 - accLen * Math.cos(angleRad), arrY2 = arrY1 + accLen * Math.sin(angleRad);
      ctx.strokeStyle = "#e05050"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(arrX1, arrY1); ctx.lineTo(arrX2, arrY2); ctx.stroke();
      arrowHead(ctx, arrX1, arrY1, arrX2, arrY2, "#e05050");
      ctx.fillStyle = "#e05050"; ctx.font = "10px JetBrains Mono,monospace";
      ctx.fillText("a", arrX2 + 4, arrY2 + 4);

      // Component labels
      const gCompX = endX + 20, gCompY = endY - 30;
      ctx.fillStyle = "#4a5a72"; ctx.font = "10px JetBrains Mono,monospace";
      ctx.fillText("mg·sinθ (along track)", gCompX - 60, gCompY - 20);
      ctx.fillText("mg·cosθ (⊥ track)", gCompX - 60, gCompY - 6);

      drawDRO(ctx, W, [
        ["angle (°)",  state.angle.toFixed(1)],
        ["sin θ",      Math.sin(angleRad).toFixed(5)],
        ["a (m/s²)",   (9.81 * Math.sin(angleRad)).toFixed(4)],
        ["v (m/s)",    ((state.cartV || 0)).toFixed(3)],
        ["pos (m)",    ((state.cartPos || 0) * 2).toFixed(3)],
      ]);
    },
    controls: () => [
      { id: "at-a", label: "Angle θ (°)", min: 1, max: 60, step: 1, init: 20, stateKey: "angle", fmt: (v) => v.toFixed(0) },
    ],
    recordPoint: (state) => {
      const angleRad = state.angle * Math.PI / 180;
      const a_true = 9.81 * Math.sin(angleRad);
      const noise = 1 + (Math.random() - 0.5) * 0.015;
      const a_meas = a_true * noise;
      const sinTheta = Math.sin(angleRad);
      return [state.angle.toFixed(1), sinTheta.toFixed(5), a_meas.toFixed(4)];
    },
    dataSchema: {
      cols: ["#", "θ (°)", "sin θ", "a (m/s²)"],
      types: ["index", "measured", "derived", "measured"],
    },
    analyzeSetup: { xi: 2, yi: 3, xLabel: "sin θ", yLabel: "a (m/s²)", title: "a vs sin θ — Air Track" },
    analysisInsight: (slope, intercept, r2) => {
      const err = Math.abs((slope - 9.81) / 9.81 * 100);
      return `<strong>g = slope = ${slope.toFixed(4)} m/s²</strong> — theory: 9.8100 m/s², error: ${err.toFixed(2)}%. Since a = g·sinθ, the slope of a vs sinθ is g directly. R² = ${r2.toFixed(5)}.`;
    },
    theoryResult: (slope) => ({
      label: "g (measured)", value: slope.toFixed(4),
      unit: "m/s²", theory: "9.8100",
      pctError: Math.abs((slope - 9.81) / 9.81 * 100).toFixed(2),
    }),
  },

  // ══ 3. HOOKE'S LAW ════════════════════════════════════════════
  {
    id: "hooke", name: "Hooke's Law", category: "Mechanics",
    subtitle: "Spring Constant from F–x Data",
    objective: "Hang masses on a spring. Measure extension x. Plot F vs x. Slope = k.",
    steps: [
      { title: "Read theory", desc: "Understand F = kx and the concept of spring constant.",
        question: "If you need a spring that deflects 1 cm under a 10 N load, what k do you need?" },
      { title: "Zero the spring", desc: "Observe the spring at rest with no load.",
        question: "What does the equilibrium position represent physically?" },
      { title: "Add masses", desc: "Use the mass slider. Record (F, x) for each mass.",
        question: "At what point might a real spring stop obeying F = kx? What is this called?" },
      { title: "Record 8+ points", desc: "Cover the full mass range for a reliable fit.",
        question: "Why should you approach the maximum extension gradually?" },
      { title: "Plot F vs x", desc: "Slope = spring constant k in N/m.",
        question: "What is the elastic potential energy stored at your maximum extension?" },
      { title: "Find k", desc: "Compare measured k to the set value.",
        question: "How does k relate to the spring material and geometry?" },
    ],
    theory: () => `<div class="pl-theory-block">
  <div class="pl-theory-h1">Hooke's Law & Elasticity</div>
  <div class="pl-theory-sub">Mechanics · Elasticity · Simple Harmonic Motion</div>
  <div class="pl-theory-section">
    <div class="pl-theory-h2">Hooke's Law</div>
    <p class="pl-theory-p">Robert Hooke (1676) discovered that the extension of a spring is proportional to the applied force — provided the elastic limit is not exceeded. This is one of the oldest quantitative laws in mechanics.</p>
    <div class="pl-eq">
      <div class="pl-eq-tag">Hooke's Law</div>
      <div class="pl-eq-formula">F = k · x</div>
      <div class="pl-eq-vars">
        <span class="pl-eq-var"><b>F</b> restoring force (N)</span>
        <span class="pl-eq-var"><b>k</b> spring constant (N/m)</span>
        <span class="pl-eq-var"><b>x</b> extension from equilibrium (m)</span>
      </div>
    </div>
    <p class="pl-theory-p">The spring constant k measures stiffness: a larger k means a stiffer spring. Units of N/m. A car suspension spring has k ≈ 20,000 N/m; a mattress spring ≈ 1,000 N/m; a watch hairspring ≈ 0.001 N/m.</p>
  </div>
  <div class="pl-theory-section">
    <div class="pl-theory-h2">Elastic Potential Energy</div>
    <div class="pl-eq">
      <div class="pl-eq-tag">Elastic PE stored in the spring</div>
      <div class="pl-eq-formula">U = ½ k x²</div>
    </div>
    <p class="pl-theory-p">This energy is released when the spring returns to equilibrium — the basis of all spring-powered mechanisms, from clocks to catapults.</p>
  </div>
  <div class="pl-theory-section">
    <div class="pl-theory-h2">Live Calculator</div>
    <div class="pl-live">
      <div class="pl-live-label">Force and energy for a given spring and extension</div>
      <div class="pl-live-ctl">
        <span>k =</span>
        <input type="range" min="10" max="500" step="10" value="100" oninput="PLLIVE.hooke()" id="hkL-k">
        <span class="pv" id="hkL-kv">100 N/m</span>
      </div>
      <div class="pl-live-ctl">
        <span>x =</span>
        <input type="range" min="0" max="0.5" step="0.01" value="0.1" oninput="PLLIVE.hooke()" id="hkL-x">
        <span class="pv" id="hkL-xv">0.10 m</span>
      </div>
      <div class="pl-live-result">F = <span id="hkL-F">10.0 N</span></div>
      <div class="pl-live-worked" id="hkL-w">F = 100 × 0.10 = 10.0 N · U = ½×100×0.10² = 0.50 J</div>
    </div>
  </div>
  <div class="pl-insight"><div class="pl-insight-head">Connection to SHM</div>
  A mass on a spring oscillates in Simple Harmonic Motion with period T = 2π√(m/k). This is why Hooke's Law and the pendulum are closely related — both are SHM systems, just with different restoring mechanisms.</div>
</div>`,
    initState: () => ({ mass: 0.1, k: 80, naturalLen: 0.15 }),
    drawApparatus: (ctx, W, H, state, running, dt) => {
      ctx.fillStyle = "#0b0e12"; ctx.fillRect(0, 0, W, H);
      drawGrid(ctx, W, H);

      const cx = W / 2;
      const ceilY = 60;
      const F = state.mass * 9.81;
      const x = F / state.k;
      const naturalLen_px = 120;
      const scale = 500; // px per meter
      const x_px = x * scale;

      const springTopY = ceilY + 10;
      const springBotY = springTopY + naturalLen_px + x_px;

      // Ceiling
      ctx.fillStyle = "#252e42"; ctx.fillRect(cx - 50, ceilY - 10, 100, 10);
      ctx.strokeStyle = "#4a5a72"; ctx.lineWidth = 1;
      for (let i = 0; i < 8; i++) {
        ctx.beginPath(); ctx.moveTo(cx - 50 + i * 13, ceilY - 10);
        ctx.lineTo(cx - 56 + i * 13, ceilY - 18); ctx.stroke();
      }

      // Spring coil
      const coils = 10, totalH = springBotY - springTopY, coilH = totalH / coils;
      const coilW = 18;
      ctx.strokeStyle = "#4da6ff"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, springTopY);
      for (let i = 0; i <= coils * 4; i++) {
        const t = i / (coils * 4);
        const fy = springTopY + t * totalH;
        const fx = cx + coilW * Math.sin(i * Math.PI * 0.5);
        ctx.lineTo(fx, fy);
      }
      ctx.stroke();

      // Mass block
      const mw = 50, mh = 30;
      ctx.fillStyle = "#1c2435";
      ctx.fillRect(cx - mw / 2, springBotY, mw, mh);
      ctx.strokeStyle = "#4da6ff"; ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - mw / 2, springBotY, mw, mh);
      ctx.fillStyle = "#8a9ab5"; ctx.font = "10px JetBrains Mono,monospace"; ctx.textAlign = "center";
      ctx.fillText(state.mass.toFixed(2) + "kg", cx, springBotY + mh / 2 + 4);
      ctx.textAlign = "left";

      // Weight arrow
      ctx.strokeStyle = "#e05050"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, springBotY + mh);
      ctx.lineTo(cx, springBotY + mh + 45); ctx.stroke();
      arrowHead(ctx, cx, springBotY + mh, cx, springBotY + mh + 45, "#e05050");
      ctx.fillStyle = "#e05050"; ctx.textAlign = "center";
      ctx.fillText("W=" + F.toFixed(2) + "N", cx + 32, springBotY + mh + 28);

      // Spring force arrow
      ctx.strokeStyle = "#00e5a0"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - 6, springBotY);
      ctx.lineTo(cx - 6, springBotY - 40); ctx.stroke();
      arrowHead(ctx, cx - 6, springBotY, cx - 6, springBotY - 40, "#00e5a0");
      ctx.fillStyle = "#00e5a0"; ctx.textAlign = "right";
      ctx.fillText("F_spring=kx", cx - 10, springBotY - 18);

      // Extension label
      ctx.strokeStyle = "rgba(245,166,35,0.4)"; ctx.lineWidth = 1; ctx.setLineDash([3,3]);
      ctx.beginPath(); ctx.moveTo(cx + 45, springTopY + naturalLen_px);
      ctx.lineTo(cx + 45, springBotY); ctx.stroke();
      ctx.setLineDash([]);
      arrowHead(ctx, cx + 45, springTopY + naturalLen_px + 10, cx + 45, springTopY + naturalLen_px, "#f5a623");
      arrowHead(ctx, cx + 45, springBotY - 10, cx + 45, springBotY, "#f5a623");
      ctx.fillStyle = "#f5a623"; ctx.textAlign = "left";
      ctx.fillText("x=" + x.toFixed(3) + "m", cx + 50, (springTopY + naturalLen_px + springBotY) / 2 + 4);

      ctx.textAlign = "left";
      drawDRO(ctx, W, [
        ["mass (kg)",  state.mass.toFixed(3)],
        ["F = mg (N)", F.toFixed(4)],
        ["x (m)",      x.toFixed(4)],
        ["k (N/m)",    state.k.toFixed(1)],
        ["U (J)",      (0.5 * state.k * x * x).toFixed(4)],
      ]);
    },
    controls: () => [
      { id: "hk-m", label: "Mass (kg)", min: 0.02, max: 1.0, step: 0.02, init: 0.1, stateKey: "mass", fmt: (v) => v.toFixed(2) },
      { id: "hk-k", label: "Spring k (N/m)", min: 20, max: 300, step: 10, init: 80, stateKey: "k", fmt: (v) => v.toFixed(0) },
    ],
    recordPoint: (state) => {
      const F = state.mass * 9.81;
      const x_true = F / state.k;
      const x_meas = x_true * (1 + (Math.random() - 0.5) * 0.012);
      return [F.toFixed(4), x_meas.toFixed(4), (F / x_meas).toFixed(2)];
    },
    dataSchema: {
      cols: ["#", "F (N)", "x (m)", "k_point (N/m)"],
      types: ["index", "measured", "measured", "derived"],
    },
    analyzeSetup: { xi: 1, yi: 2, xLabel: "x (m)", yLabel: "F (N)", title: "F vs x — Hooke's Law" },
    analysisInsight: (slope, intercept, r2, state) => {
      const err = Math.abs((slope - state.k) / state.k * 100);
      return `<strong>k = slope = ${slope.toFixed(2)} N/m</strong> — set: ${state.k} N/m, error: ${err.toFixed(2)}%. The y-intercept ${intercept.toFixed(4)} N should be ~0 (spring passes through origin). R² = ${r2.toFixed(5)}.`;
    },
    theoryResult: (slope, state) => ({
      label: "k (measured)", value: slope.toFixed(2),
      unit: "N/m", theory: state.k.toFixed(2),
      pctError: Math.abs((slope - state.k) / state.k * 100).toFixed(2),
    }),
  },

  // ══ 4. SIMPLE PENDULUM ═══════════════════════════════════════
  {
    id: "pendulum", name: "Pendulum", category: "Mechanics",
    subtitle: "Measuring g via Period Analysis",
    objective: "Measure T for varying L. Plot T² vs L. Slope = 4π²/g.",
    steps: [
      { title: "Read theory", desc: "Understand SHM and T = 2π√(L/g).",
        question: "Predict: if you double L, by what factor does T change?" },
      { title: "Set length", desc: "Use the L slider. Keep θ₀ < 15° for small-angle validity.",
        question: "Why is the small-angle approximation sin θ ≈ θ important here?" },
      { title: "Record period", desc: "Record a (L, T) pair. Repeat for 6+ lengths.",
        question: "How many decimal places of precision do you need in T to get g within 1%?" },
      { title: "Vary length", desc: "Cover 0.1 m to 2.0 m for best dynamic range.",
        question: "What is the period of a 1 m pendulum on the Moon (g=1.62 m/s²)?" },
      { title: "Plot T² vs L", desc: "Analysis → Plot & Fit. Slope = 4π²/g.",
        question: "Why T² vs L and not T vs L?" },
      { title: "Extract g", desc: "g = 4π²/slope. Find % error.",
        question: "How would a systematic timing error (e.g., always 0.1s too long) affect the graph?" },
    ],
    theory: () => `<div class="pl-theory-block">
  <div class="pl-theory-h1">The Simple Pendulum</div>
  <div class="pl-theory-sub">Mechanics · Simple Harmonic Motion · Period Analysis</div>
  <div class="pl-theory-section">
    <div class="pl-theory-h2">Derivation</div>
    <div class="pl-eq">
      <div class="pl-eq-tag">Period equation</div>
      <div class="pl-eq-formula">T = 2π √(L/g)</div>
      <div class="pl-eq-vars">
        <span class="pl-eq-var"><b>T</b> period (s)</span>
        <span class="pl-eq-var"><b>L</b> length (m)</span>
        <span class="pl-eq-var"><b>g</b> 9.81 m/s²</span>
      </div>
    </div>
    <p class="pl-theory-p">Squaring: T² = (4π²/g)·L. A plot of T² vs L is linear with slope 4π²/g, giving g = 4π²/slope.</p>
  </div>
  <div class="pl-theory-section">
    <div class="pl-theory-h2">Live Calculator</div>
    <div class="pl-live">
      <div class="pl-live-label">Adjust L and g to see T</div>
      <div class="pl-live-ctl">
        <span>L =</span>
        <input type="range" min="0.1" max="2" step="0.01" value="1" oninput="PLLIVE.pendulum()" id="pLive-L">
        <span class="pv" id="pLive-Lv">1.00 m</span>
      </div>
      <div class="pl-live-ctl">
        <span>g =</span>
        <input type="range" min="1.62" max="24.8" step="0.01" value="9.81" oninput="PLLIVE.pendulum()" id="pLive-g">
        <span class="pv" id="pLive-gv">9.81 m/s²</span>
      </div>
      <div class="pl-live-result">T = <span id="pLive-T">2.006 s</span></div>
      <div class="pl-live-worked" id="pLive-w">T = 2π √(1.00/9.81) = 2.006 s</div>
    </div>
  </div>
  <div class="pl-insight"><div class="pl-insight-head">Independence of mass</div>
  m cancels in F=ma since restoring force ∝ m too. A 1g and 1kg pendulum of equal length have identical periods — Galileo reportedly verified this by observation.</div>
  <div class="pl-insight"><div class="pl-insight-head">g varies with location</div>
  Poles: g ≈ 9.832 m/s². Equator: g ≈ 9.780 m/s². Top of Everest: 9.764 m/s². Pendulum clocks drift when moved latitudinally.</div>
</div>`,
    initState: () => ({ L: 1.0, theta0: 10, phase: 0 }),
    drawApparatus: (ctx, W, H, state, running, dt) => {
      const g = 9.81, omega = Math.sqrt(g / state.L);
      if (running) state.phase = (state.phase || 0) + dt * omega;
      const theta = (state.theta0 * Math.PI / 180) * Math.cos(state.phase || 0);
      const pivX = W / 2, pivY = H * 0.1;
      const Lpx = state.L * Math.min(W, H) * 0.52;
      const bx = pivX + Lpx * Math.sin(theta), by = pivY + Lpx * Math.cos(theta);

      ctx.fillStyle = "#0b0e12"; ctx.fillRect(0, 0, W, H);
      drawGrid(ctx, W, H);

      ctx.fillStyle = "#252e42"; ctx.fillRect(pivX - 50, pivY - 18, 100, 18);
      ctx.fillStyle = "#4a5a72"; ctx.fillRect(pivX - 3, pivY - 18, 6, 18);

      if (!running) {
        ctx.beginPath();
        ctx.arc(pivX, pivY, 46, -Math.PI / 2, -Math.PI / 2 + state.theta0 * Math.PI / 180);
        ctx.strokeStyle = "rgba(245,166,35,0.5)"; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = "#f5a623"; ctx.font = "11px JetBrains Mono,monospace";
        ctx.fillText("θ₀=" + state.theta0 + "°", pivX + 50, pivY + 14);
      }

      ctx.beginPath(); ctx.moveTo(pivX, pivY); ctx.lineTo(pivX, pivY + Lpx + 28);
      ctx.strokeStyle = "rgba(255,255,255,0.07)"; ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]); ctx.stroke(); ctx.setLineDash([]);

      ctx.beginPath(); ctx.moveTo(pivX, pivY); ctx.lineTo(bx, by);
      ctx.strokeStyle = "#4a5a72"; ctx.lineWidth = 1.5; ctx.stroke();

      ctx.fillStyle = "#4a5a72"; ctx.font = "11px JetBrains Mono,monospace";
      ctx.fillText("L=" + state.L.toFixed(2) + "m", (pivX + bx) / 2 + 8, (pivY + by) / 2);

      ctx.beginPath(); ctx.arc(pivX, pivY, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#8a9ab5"; ctx.fill();

      ctx.beginPath(); ctx.arc(bx, by, 14, 0, Math.PI * 2);
      const gr = ctx.createRadialGradient(bx - 5, by - 5, 1, bx, by, 14);
      gr.addColorStop(0, "#a0c0e0"); gr.addColorStop(1, "#253550");
      ctx.fillStyle = gr; ctx.fill();
      ctx.strokeStyle = "#4da6ff"; ctx.lineWidth = 1.5; ctx.stroke();

      const T = 2 * Math.PI / omega;
      drawDRO(ctx, W, [
        ["L (m)",    state.L.toFixed(4)],
        ["θ₀ (°)",   state.theta0.toFixed(1)],
        ["T (s)",    T.toFixed(4)],
        ["T² (s²)",  (T * T).toFixed(4)],
        ["ω (rad/s)", omega.toFixed(4)],
      ]);
    },
    controls: () => [
      { id: "pd-L", label: "Length L (m)", min: 0.1, max: 2.0, step: 0.01, init: 1.0, stateKey: "L", fmt: (v) => v.toFixed(2) },
      { id: "pd-A", label: "Angle θ₀ (°)", min: 2, max: 14, step: 1, init: 10, stateKey: "theta0", fmt: (v) => v.toFixed(0) },
    ],
    recordPoint: (state) => {
      const T = 2 * Math.PI * Math.sqrt(state.L / 9.81) * (1 + (Math.random() - 0.5) * 0.002);
      return [state.L.toFixed(3), T.toFixed(4), (T * T).toFixed(4), (4 * Math.PI ** 2 * state.L / (T * T)).toFixed(4)];
    },
    dataSchema: {
      cols: ["#", "L (m)", "T (s)", "T² (s²)", "g_point"],
      types: ["index", "measured", "measured", "derived", "derived"],
    },
    analyzeSetup: { xi: 1, yi: 3, xLabel: "L (m)", yLabel: "T² (s²)", title: "T² vs L — Pendulum" },
    analysisInsight: (slope, intercept, r2) => {
      const g_exp = 4 * Math.PI ** 2 / slope;
      const err = Math.abs((g_exp - 9.81) / 9.81 * 100);
      return `<strong>g = 4π²/slope = ${g_exp.toFixed(4)} m/s²</strong> — theory: 9.8100, error: ${err.toFixed(2)}%. R² = ${r2.toFixed(5)}.`;
    },
    theoryResult: (slope) => ({
      label: "g (measured)", value: (4 * Math.PI ** 2 / slope).toFixed(4),
      unit: "m/s²", theory: "9.8100",
      pctError: Math.abs((4 * Math.PI ** 2 / slope - 9.81) / 9.81 * 100).toFixed(2),
    }),
  },

  // ══ 5. SNELL'S LAW ════════════════════════════════════════════
  {
    id: "snell", name: "Snell's Law", category: "Optics",
    subtitle: "Refraction and Refractive Index",
    objective: "Measure θ₂ for multiple θ₁. Plot sin θ₂ vs sin θ₁. Slope = 1/n₂.",
    steps: [
      { title: "Read theory", desc: "Understand n₁sinθ₁ = n₂sinθ₂.",
        question: "Why do all angles in Snell's Law get measured from the normal, not the surface?" },
      { title: "Set medium", desc: "Choose n₂ (glass ≈ 1.5, water ≈ 1.33, diamond ≈ 2.42).",
        question: "Which medium bends light more: glass (1.5) or diamond (2.42)? Why?" },
      { title: "Vary angle", desc: "Change θ₁ from 10° to 70° in steps.",
        question: "Notice how θ₂ increases more slowly than θ₁. What mathematical relationship describes this?" },
      { title: "Record 6+ points", desc: "Stop before total internal reflection.",
        question: "At what θ₁ does TIR occur for your chosen medium?" },
      { title: "Plot sin θ₂ vs sin θ₁", desc: "Linear — slope = 1/n₂.",
        question: "Why does the graph pass through the origin?" },
      { title: "Extract n₂", desc: "n₂ = 1/slope. Compare to set value.",
        question: "How would you use this experiment to identify an unknown transparent material?" },
    ],
    theory: () => `<div class="pl-theory-block">
  <div class="pl-theory-h1">Snell's Law & Refraction</div>
  <div class="pl-theory-sub">Optics · Wave Propagation · Refractive Index</div>
  <div class="pl-theory-section">
    <div class="pl-theory-h2">Snell's Law</div>
    <div class="pl-eq">
      <div class="pl-eq-tag">Snell's Law</div>
      <div class="pl-eq-formula">n₁ · sin θ₁ = n₂ · sin θ₂</div>
      <div class="pl-eq-vars">
        <span class="pl-eq-var"><b>n₁</b> incident medium index</span>
        <span class="pl-eq-var"><b>n₂</b> refractive medium index</span>
        <span class="pl-eq-var"><b>θ₁</b> angle of incidence</span>
        <span class="pl-eq-var"><b>θ₂</b> angle of refraction</span>
      </div>
    </div>
  </div>
  <div class="pl-theory-section">
    <div class="pl-theory-h2">Live Calculator</div>
    <div class="pl-live">
      <div class="pl-live-label">Adjust angle and medium</div>
      <div class="pl-live-ctl">
        <span>θ₁ =</span>
        <input type="range" min="1" max="85" step="1" value="30" oninput="PLLIVE.snell()" id="sLive-t1">
        <span class="pv" id="sLive-t1v">30°</span>
      </div>
      <div class="pl-live-ctl">
        <span>n₂ =</span>
        <input type="range" min="1.0" max="2.5" step="0.05" value="1.5" oninput="PLLIVE.snell()" id="sLive-n2">
        <span class="pv" id="sLive-n2v">1.50</span>
      </div>
      <div class="pl-live-result">θ₂ = <span id="sLive-t2">19.5°</span></div>
      <div class="pl-live-worked" id="sLive-w">sin(30°)/sin(θ₂) = 1.50</div>
    </div>
  </div>
  <div class="pl-eq">
    <div class="pl-eq-tag">Critical angle (TIR)</div>
    <div class="pl-eq-formula">sin θ_c = n₂ / n₁</div>
  </div>
  <div class="pl-insight"><div class="pl-insight-head">Optical fibres</div>
  TIR traps light inside glass fibres (n≈1.46) surrounded by cladding (n≈1.44). θ_c ≈ 80° — rays within 10° of the axis are totally reflected. Used for internet, medical endoscopes, decorative lighting.</div>
</div>`,
    initState: () => ({ theta1: 30, n2: 1.5 }),
    drawApparatus: (ctx, W, H, state) => {
      const cx = W / 2, cy = H / 2;
      const t1r = state.theta1 * Math.PI / 180;
      const sinT2 = Math.sin(t1r) / state.n2;
      const TIR = sinT2 >= 1;
      const t2r = TIR ? 0 : Math.asin(sinT2);
      const rayLen = Math.min(W, H) * 0.38;

      ctx.fillStyle = "#0b0e12"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "rgba(77,166,255,0.03)"; ctx.fillRect(0, 0, W, cy);
      ctx.fillStyle = TIR ? "rgba(224,80,80,0.06)" : "rgba(0,229,160,0.05)"; ctx.fillRect(0, cy, W, H - cy);

      ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(W, cy);
      ctx.strokeStyle = "rgba(255,255,255,0.14)"; ctx.lineWidth = 1.5; ctx.stroke();

      ctx.font = "11px JetBrains Mono,monospace";
      ctx.fillStyle = "rgba(77,166,255,0.6)"; ctx.fillText("n₁ = 1.00 (air)", 14, cy - 10);
      ctx.fillStyle = TIR ? "rgba(224,80,80,0.7)" : "rgba(0,229,160,0.5)";
      ctx.fillText("n₂ = " + state.n2.toFixed(2), 14, cy + 22);

      ctx.beginPath(); ctx.moveTo(cx, cy - H * 0.42); ctx.lineTo(cx, cy + H * 0.42);
      ctx.strokeStyle = "rgba(255,255,255,0.1)"; ctx.lineWidth = 1; ctx.setLineDash([6,5]); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "rgba(255,255,255,0.2)"; ctx.textAlign = "center";
      ctx.fillText("normal", cx, cy - H * 0.44); ctx.textAlign = "left";

      const ix = -Math.sin(t1r) * rayLen, iy = -Math.cos(t1r) * rayLen;
      ctx.beginPath(); ctx.moveTo(cx + ix, cy + iy); ctx.lineTo(cx, cy);
      ctx.strokeStyle = "#f5a623"; ctx.lineWidth = 2.5; ctx.stroke();
      arrowHead(ctx, cx + ix, cy + iy, cx, cy, "#f5a623");

      ctx.beginPath(); ctx.arc(cx, cy, 46, -Math.PI / 2, -Math.PI / 2 + t1r);
      ctx.strokeStyle = "rgba(245,166,35,0.5)"; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.fillStyle = "#f5a623"; ctx.font = "11px JetBrains Mono,monospace";
      ctx.fillText("θ₁=" + state.theta1 + "°", cx + 50 * Math.sin(t1r / 2) + 4, cy - 48 * Math.cos(t1r / 2) + 4);

      if (!TIR) {
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(t2r) * rayLen, cy + Math.cos(t2r) * rayLen);
        ctx.strokeStyle = "#00e5a0"; ctx.lineWidth = 2.5; ctx.stroke();
        arrowHead(ctx, cx, cy, cx + Math.sin(t2r) * rayLen, cy + Math.cos(t2r) * rayLen, "#00e5a0");
        ctx.beginPath(); ctx.arc(cx, cy, 46, Math.PI / 2, Math.PI / 2 + t2r);
        ctx.strokeStyle = "rgba(0,229,160,0.5)"; ctx.lineWidth = 1.3; ctx.stroke();
        ctx.fillStyle = "#00e5a0";
        ctx.fillText("θ₂=" + (t2r * 180 / Math.PI).toFixed(1) + "°", cx + 50 * Math.sin(t2r / 2) + 4, cy + 48 * Math.cos(t2r / 2) + 4);
      } else {
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - Math.sin(t1r) * rayLen, cy - Math.cos(t1r) * rayLen);
        ctx.strokeStyle = "#e05050"; ctx.lineWidth = 2.5; ctx.stroke();
        arrowHead(ctx, cx, cy, cx - Math.sin(t1r) * rayLen, cy - Math.cos(t1r) * rayLen, "#e05050");
        ctx.fillStyle = "#e05050"; ctx.textAlign = "center";
        ctx.fillText("Total Internal Reflection", cx, cy + 36);
        ctx.fillText("θ_c = " + (Math.asin(1 / state.n2) * 180 / Math.PI).toFixed(1) + "°", cx, cy + 52);
        ctx.textAlign = "left";
      }

      drawDRO(ctx, W, [
        ["θ₁ (°)",    state.theta1.toFixed(1)],
        ["n₂",        state.n2.toFixed(2)],
        ["θ₂ (°)",    TIR ? "TIR" : (t2r * 180 / Math.PI).toFixed(3)],
        ["sin θ₁",   Math.sin(t1r).toFixed(5)],
        ["sin θ₂",   TIR ? "—" : Math.sin(t2r).toFixed(5)],
      ]);
    },
    controls: () => [
      { id: "sn-t1", label: "Angle θ₁ (°)", min: 5, max: 85, step: 1, init: 30, stateKey: "theta1", fmt: (v) => v.toFixed(0) },
      { id: "sn-n2", label: "Index n₂", min: 1.05, max: 2.5, step: 0.05, init: 1.5, stateKey: "n2", fmt: (v) => v.toFixed(2) },
    ],
    recordPoint: (state) => {
      const t1r = state.theta1 * Math.PI / 180;
      const sinT2 = Math.sin(t1r) / state.n2;
      if (sinT2 >= 1) return null;
      const t2r = Math.asin(sinT2);
      const t2 = t2r * 180 / Math.PI + (Math.random() - 0.5) * 0.2;
      return [state.theta1.toFixed(1), t2.toFixed(2), Math.sin(t1r).toFixed(5), Math.sin(t2 * Math.PI / 180).toFixed(5)];
    },
    dataSchema: {
      cols: ["#", "θ₁ (°)", "θ₂ (°)", "sin θ₁", "sin θ₂"],
      types: ["index", "measured", "measured", "derived", "derived"],
    },
    analyzeSetup: { xi: 3, yi: 4, xLabel: "sin θ₁", yLabel: "sin θ₂", title: "sin θ₂ vs sin θ₁" },
    analysisInsight: (slope, intercept, r2, state) => {
      const n2_exp = 1 / slope;
      const err = Math.abs((n2_exp - state.n2) / state.n2 * 100);
      return `<strong>n₂ = 1/slope = ${n2_exp.toFixed(3)}</strong> (set: ${state.n2.toFixed(2)}, error: ${err.toFixed(2)}%). R² = ${r2.toFixed(5)}.`;
    },
    theoryResult: (slope, state) => ({
      label: "n₂ (measured)", value: (1 / slope).toFixed(4),
      unit: "", theory: state.n2.toFixed(4),
      pctError: Math.abs((1 / slope - state.n2) / state.n2 * 100).toFixed(2),
    }),
  },

  // ══ 6. OHM'S LAW ═════════════════════════════════════════════
  {
    id: "ohm", name: "Ohm's Law", category: "EM",
    subtitle: "I–V Characteristics & Resistance",
    objective: "Plot I vs V for a resistor. Slope = G = 1/R.",
    steps: [
      { title: "Read theory", desc: "Understand V = IR, conductance G, and ohmic behaviour.",
        question: "At V = 0, what current flows? What does this tell you about the y-intercept?" },
      { title: "Set resistance", desc: "Choose R. Component tolerance is ±5%.",
        question: "A 100Ω resistor at 12V: predict I and power P = VI." },
      { title: "Vary voltage", desc: "Step V from 0 to 12V. Record I.",
        question: "If R doubled, how would the slope of your I–V graph change?" },
      { title: "Record 8+ points", desc: "Cover the full voltage range.",
        question: "Why does the graph start at the origin (0, 0) for an ohmic conductor?" },
      { title: "Plot I vs V", desc: "Slope = G = 1/R. Y-intercept ≈ 0.",
        question: "A non-ohmic bulb would show what type of curve? Why?" },
      { title: "Extract R", desc: "R = 1/slope. Find % error vs set value.",
        question: "What is the significance of the measured % error vs the 5% component tolerance?" },
    ],
    theory: () => `<div class="pl-theory-block">
  <div class="pl-theory-h1">Ohm's Law</div>
  <div class="pl-theory-sub">Electromagnetism · DC Circuits · Resistance</div>
  <div class="pl-theory-section">
    <div class="pl-theory-h2">Statement</div>
    <div class="pl-eq">
      <div class="pl-eq-tag">Ohm's Law</div>
      <div class="pl-eq-formula">V = I · R</div>
      <div class="pl-eq-vars">
        <span class="pl-eq-var"><b>V</b> voltage (V)</span>
        <span class="pl-eq-var"><b>I</b> current (A)</span>
        <span class="pl-eq-var"><b>R</b> resistance (Ω)</span>
      </div>
    </div>
    <p class="pl-theory-p">G = 1/R is conductance (siemens). I = V·G. Slope of I vs V plot = G.</p>
  </div>
  <div class="pl-theory-section">
    <div class="pl-theory-h2">Live Calculator</div>
    <div class="pl-live">
      <div class="pl-live-label">Ohm's law in real time</div>
      <div class="pl-live-ctl">
        <span>V =</span>
        <input type="range" min="0" max="12" step="0.1" value="6" oninput="PLLIVE.ohm()" id="oLive-V">
        <span class="pv" id="oLive-Vv">6.0 V</span>
      </div>
      <div class="pl-live-ctl">
        <span>R =</span>
        <input type="range" min="10" max="1000" step="10" value="100" oninput="PLLIVE.ohm()" id="oLive-R">
        <span class="pv" id="oLive-Rv">100 Ω</span>
      </div>
      <div class="pl-live-result">I = <span id="oLive-I">60.0 mA</span></div>
      <div class="pl-live-worked" id="oLive-w">I = 6.0/100 = 0.0600 A · P = 0.360 W</div>
    </div>
  </div>
  <div class="pl-insight"><div class="pl-insight-head">Ohmic vs non-ohmic</div>
  A resistor: straight I–V line. A bulb filament: curves upward (R rises with T). A diode: near-zero current below ~0.6V, then exponential rise. The I–V curve is the fingerprint of a component.</div>
</div>`,
    initState: () => ({ V: 6, R: 100, sweepT: 0, ivTrace: [] }),
    drawApparatus: (ctx, W, H, state, running, dt) => {
      // Voltage sweep: V oscillates 0→12→0 over 4 s when running
      if (running) {
        state.sweepT = (state.sweepT || 0) + dt;
        const phase = (state.sweepT % 4) / 4; // 0–1 over 4 s
        state.sweepV = phase < 0.5 ? phase * 2 * 12 : (1 - phase) * 2 * 12;
        const traceI = state.sweepV / state.R;
        if (!state.ivTrace) state.ivTrace = [];
        state.ivTrace.push([state.sweepV, traceI * 1000]);
        if (state.ivTrace.length > 300) state.ivTrace.shift();
      } else {
        state.sweepV = state.V;
        state.sweepT = 0;
        state.ivTrace = [];
      }
      const displayV = state.sweepV ?? state.V;
      const I = displayV / state.R * (1 + (Math.random() - 0.5) * 0.008);
      ctx.fillStyle = "#0b0e12"; ctx.fillRect(0, 0, W, H);
      drawGrid(ctx, W, H);

      const cx = W / 2, cy = H / 2 - 10;
      const bw = Math.min(W * 0.58, 340), bh = Math.min(H * 0.52, 210);
      const lx = cx - bw/2, rx = cx + bw/2, ty = cy - bh/2, bot = cy + bh/2;

      const wire = (x1,y1,x2,y2) => {
        ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2);
        ctx.strokeStyle="#4da6ff"; ctx.lineWidth=2; ctx.stroke();
      };
      wire(lx,ty,rx,ty); wire(lx,bot,rx,bot);
      wire(lx,ty,lx,cy-28); wire(lx,cy+28,lx,bot);
      wire(rx,ty,rx,cy-34); wire(rx,cy+34,rx,bot);

      // Battery
      ctx.fillStyle="#1c2435"; ctx.fillRect(lx-12,cy-28,24,56);
      ctx.strokeStyle="#252e42"; ctx.lineWidth=1; ctx.strokeRect(lx-12,cy-28,24,56);
      ctx.strokeStyle="#f5a623"; ctx.lineWidth=2.5;
      ctx.beginPath(); ctx.moveTo(lx-7,cy-8); ctx.lineTo(lx+7,cy-8); ctx.stroke();
      ctx.lineWidth=4;
      ctx.beginPath(); ctx.moveTo(lx-4,cy+5); ctx.lineTo(lx+4,cy+5); ctx.stroke();
      ctx.fillStyle="#f5a623"; ctx.font="10px JetBrains Mono,monospace"; ctx.textAlign="center";
      ctx.fillText(displayV.toFixed(1)+"V", lx, cy-36);

      // Resistor
      const rh=54, rw=22;
      ctx.fillStyle="#1c2435"; ctx.fillRect(rx-rw/2,cy-rh/2,rw,rh);
      ctx.strokeStyle="#f5a623"; ctx.lineWidth=1.2; ctx.strokeRect(rx-rw/2,cy-rh/2,rw,rh);
      ctx.beginPath(); ctx.strokeStyle="#f5a623"; ctx.lineWidth=1.2;
      ctx.moveTo(rx, cy-rh/2+4);
      for (let i=0;i<7;i++) {
        const yy = cy-rh/2+8+i*(rh-14)/7;
        ctx.lineTo(rx+(i%2===0?rw/2-4:-rw/2+4), yy);
      }
      ctx.lineTo(rx, cy+rh/2-4); ctx.stroke();
      ctx.fillStyle="#f5a623"; ctx.textAlign="center";
      ctx.fillText(state.R+"Ω", rx, cy+rh/2+15);

      // Ammeter
      ctx.beginPath(); ctx.arc(cx,ty,15,0,Math.PI*2);
      ctx.fillStyle="#161c2a"; ctx.fill(); ctx.strokeStyle="#4da6ff"; ctx.lineWidth=1.5; ctx.stroke();
      ctx.fillStyle="#4da6ff"; ctx.font="10px JetBrains Mono,monospace";
      ctx.fillText("A", cx, ty+4);

      // I-V mini trace (shown when running)
      if (running && state.ivTrace && state.ivTrace.length > 1) {
        const trPad = { l: W*0.52, r: W*0.96, t: H*0.06, b: H*0.42 };
        const trW = trPad.r - trPad.l, trH = trPad.b - trPad.t;
        ctx.fillStyle = "rgba(17,21,32,0.88)"; ctx.fillRect(trPad.l-4, trPad.t-4, trW+8, trH+8);
        ctx.strokeStyle="#252e42"; ctx.lineWidth=1;
        ctx.strokeRect(trPad.l-4, trPad.t-4, trW+8, trH+8);
        const maxV=12, maxI=12000/state.R;
        const sx=v=>(trPad.l+v/maxV*trW), sy=im=>(trPad.b-im/maxI*trH);
        // Theory line
        ctx.beginPath(); ctx.moveTo(sx(0),sy(0)); ctx.lineTo(sx(maxV),sy(maxI));
        ctx.strokeStyle="rgba(245,166,35,0.25)"; ctx.lineWidth=1; ctx.stroke();
        // Traced data
        ctx.beginPath();
        state.ivTrace.forEach(([v,im],i) => i===0?ctx.moveTo(sx(v),sy(im)):ctx.lineTo(sx(v),sy(im)));
        ctx.strokeStyle="#00e5a0"; ctx.lineWidth=1.5; ctx.stroke();
        // Current point
        const cpI = displayV/state.R*1000;
        ctx.beginPath(); ctx.arc(sx(displayV),sy(cpI),4,0,Math.PI*2);
        ctx.fillStyle="#00e5a0"; ctx.fill();
        ctx.fillStyle="#4a5a72"; ctx.font="9px JetBrains Mono,monospace"; ctx.textAlign="center";
        ctx.fillText("I–V trace (sweeping)", trPad.l+trW/2, trPad.t-8);
        ctx.fillText("V →", trPad.l+trW/2, trPad.b+12);
      }

      ctx.textAlign="left";
      drawDRO(ctx, W, [
        ["V (V)",  displayV.toFixed(2)],
        ["R (Ω)",  state.R.toFixed(0)],
        ["I (mA)", (I*1000).toFixed(2)],
        ["P (mW)", (displayV*I*1000).toFixed(2)],
        ["G (mS)", displayV > 0 ? (I/displayV*1000).toFixed(4) : "—"],
      ]);
    },
    controls: () => [
      { id: "oh-V", label: "Voltage V (V)", min: 0, max: 12, step: 0.5, init: 6, stateKey: "V", fmt: (v) => v.toFixed(1) },
      { id: "oh-R", label: "Resistance R (Ω)", min: 10, max: 1000, step: 10, init: 100, stateKey: "R", fmt: (v) => v.toFixed(0) },
    ],
    recordPoint: (state) => {
      const I = state.V / state.R * (1 + (Math.random() - 0.5) * 0.018);
      return [state.V.toFixed(3), (I * 1000).toFixed(4), (state.V / I).toFixed(2), (state.V * I * 1000).toFixed(3)];
    },
    dataSchema: {
      cols: ["#", "V (V)", "I (mA)", "R_meas (Ω)", "P (mW)"],
      types: ["index", "measured", "measured", "derived", "derived"],
    },
    analyzeSetup: { xi: 1, yi: 2, xLabel: "V (V)", yLabel: "I (mA)", title: "I vs V — Ohm's Law" },
    analysisInsight: (slope, intercept, r2, state) => {
      const R_exp = 1000 / slope;
      const err = Math.abs((R_exp - state.R) / state.R * 100);
      return `<strong>R = 1/slope = ${R_exp.toFixed(1)} Ω</strong> (set: ${state.R} Ω, error: ${err.toFixed(2)}%). G = slope = ${slope.toFixed(4)} mA/V. R² = ${r2.toFixed(5)}.`;
    },
    theoryResult: (slope, state) => ({
      label: "R (measured)", value: (1000 / slope).toFixed(2),
      unit: "Ω", theory: state.R.toFixed(2),
      pctError: Math.abs((1000 / slope - state.R) / state.R * 100).toFixed(2),
    }),
  },

  // ══ 7. NEWTON'S COOLING ═══════════════════════════════════════
  {
    id: "cooling", name: "Newton's Cooling", category: "Thermo",
    subtitle: "Exponential Decay & Time Constant",
    objective: "Record T(t). Plot ln(T−Tₐ) vs t. Slope = −k. Find τ = 1/k.",
    steps: [
      { title: "Read theory", desc: "Understand dT/dt = −k(T−Tₐ) and its exponential solution.",
        question: "What does the negative sign in dT/dt = −k(T−Tₐ) physically represent?" },
      { title: "Set conditions", desc: "Set T₀ and ambient Tₐ. Note the starting ΔT.",
        question: "If you double ΔT₀, how does the cooling curve shape change? Does k change?" },
      { title: "Record cooling", desc: "Click Record Point every 15 s of simulated time.",
        question: "After one time constant τ, what fraction of the original ΔT remains?" },
      { title: "Record 8+ points", desc: "Span at least 3 time constants for reliable fit.",
        question: "What would the temperature do if k were negative? Is this physical?" },
      { title: "Plot ln(T−Tₐ) vs t", desc: "Slope = −k. This linearizes the exponential.",
        question: "Why does taking the natural log of (T−Tₐ) linearize the equation?" },
      { title: "Find k and τ", desc: "τ = 1/k. Compare to set value.",
        question: "A mug of coffee with τ = 15 min: how long until it's within 5% of room temperature?" },
    ],
    theory: () => `<div class="pl-theory-block">
  <div class="pl-theory-h1">Newton's Law of Cooling</div>
  <div class="pl-theory-sub">Thermodynamics · ODEs · Linearization</div>
  <div class="pl-theory-section">
    <div class="pl-theory-h2">The Law</div>
    <div class="pl-eq">
      <div class="pl-eq-tag">Newton's Law of Cooling</div>
      <div class="pl-eq-formula">dT/dt = −k · (T − Tₐ)</div>
      <div class="pl-eq-vars">
        <span class="pl-eq-var"><b>T</b> temperature (°C)</span>
        <span class="pl-eq-var"><b>Tₐ</b> ambient temperature</span>
        <span class="pl-eq-var"><b>k</b> cooling constant (s⁻¹)</span>
      </div>
    </div>
    <p class="pl-theory-p">Solution: T(t) = Tₐ + (T₀ − Tₐ)·e⁻ᵏᵗ. Linearization: ln(T−Tₐ) = ln(ΔT₀) − k·t. Slope = −k.</p>
  </div>
  <div class="pl-theory-section">
    <div class="pl-theory-h2">Live Calculator</div>
    <div class="pl-live">
      <div class="pl-live-label">See how k affects cooling</div>
      <div class="pl-live-ctl">
        <span>k =</span>
        <input type="range" min="0.001" max="0.05" step="0.001" value="0.015" oninput="PLLIVE.cooling()" id="cLive-k">
        <span class="pv" id="cLive-kv">0.015 s⁻¹</span>
      </div>
      <div class="pl-live-result">τ = <span id="cLive-tau">66.7 s</span></div>
      <div class="pl-live-worked" id="cLive-w">τ = 1/0.015 = 66.7 s · 5τ = 333 s to within 1%</div>
    </div>
  </div>
  <div class="pl-insight"><div class="pl-insight-head">Time constant τ = 1/k</div>
  At t = τ, excess temperature falls to ΔT₀/e ≈ 36.8%. After 5τ, it's within 0.7% of ambient. A coffee mug: τ ≈ 10–20 min. A red-hot iron bar: τ ≈ 2–3 min.</div>
</div>`,
    initState: () => ({ T0: 85, Ta: 20, k: 0.015, t: 0 }),
    drawApparatus: (ctx, W, H, state, running, dt) => {
      if (running) state.t = (state.t || 0) + dt * 6;
      const T = state.Ta + (state.T0 - state.Ta) * Math.exp(-state.k * (state.t || 0));
      const tMax = 6 / state.k, TMin = state.Ta - 3, TMax = state.T0 + 5;

      ctx.fillStyle = "#0b0e12"; ctx.fillRect(0, 0, W, H);
      const pad = { l:58, r:20, t:20, b:42 };
      const aw = W-pad.l-pad.r, ah = H-pad.t-pad.b;
      const sx = (t) => pad.l + (t/tMax)*aw;
      const sy = (T2) => pad.t + ah*(1-(T2-TMin)/(TMax-TMin));

      ctx.strokeStyle="rgba(0,229,160,0.05)"; ctx.lineWidth=0.8;
      for (let i=0;i<=6;i++) {
        const x=sx(i*tMax/6);
        ctx.beginPath(); ctx.moveTo(x,pad.t); ctx.lineTo(x,pad.t+ah); ctx.stroke();
        ctx.fillStyle="#4a5a72"; ctx.font="10px JetBrains Mono,monospace"; ctx.textAlign="center";
        ctx.fillText(Math.round(i*tMax/6)+"s", x, pad.t+ah+18);
      }
      for (let i=0;i<=5;i++) {
        const TT=TMin+i*(TMax-TMin)/5;
        ctx.beginPath(); ctx.moveTo(pad.l,sy(TT)); ctx.lineTo(pad.l+aw,sy(TT)); ctx.stroke();
        ctx.textAlign="right"; ctx.fillStyle="#4a5a72";
        ctx.fillText(TT.toFixed(0)+"°", pad.l-4, sy(TT)+4);
      }

      ctx.beginPath(); ctx.moveTo(pad.l,sy(state.Ta)); ctx.lineTo(pad.l+aw,sy(state.Ta));
      ctx.strokeStyle="rgba(77,166,255,0.4)"; ctx.lineWidth=1; ctx.setLineDash([6,5]); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle="#4da6ff"; ctx.textAlign="left"; ctx.font="10px JetBrains Mono,monospace";
      ctx.fillText("Tₐ="+state.Ta+"°C", pad.l+4, sy(state.Ta)-6);

      const tCur = Math.min(state.t||0, tMax);
      ctx.beginPath();
      for (let ti=0;ti<=tCur;ti+=tMax/300) {
        const Tt=state.Ta+(state.T0-state.Ta)*Math.exp(-state.k*ti);
        ti===0?ctx.moveTo(sx(ti),sy(Tt)):ctx.lineTo(sx(ti),sy(Tt));
      }
      ctx.strokeStyle="#f5a623"; ctx.lineWidth=2.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(sx(tCur),sy(T),5,0,Math.PI*2);
      ctx.fillStyle="#f5a623"; ctx.fill();

      ctx.strokeStyle="#252e42"; ctx.lineWidth=1.5;
      ctx.beginPath(); ctx.moveTo(pad.l,pad.t); ctx.lineTo(pad.l,pad.t+ah); ctx.lineTo(pad.l+aw,pad.t+ah); ctx.stroke();
      ctx.textAlign="left";

      drawDRO(ctx, W, [
        ["T(t) (°C)", T.toFixed(2)],
        ["t (s)",     tCur.toFixed(1)],
        ["ΔT (°C)",   (T-state.Ta).toFixed(2)],
        ["τ (s)",     (1/state.k).toFixed(1)],
        ["T₀ (°C)",   state.T0.toFixed(0)],
      ]);
    },
    controls: () => [
      { id: "cl-T0", label: "Initial T₀ (°C)", min: 40, max: 150, step: 5, init: 85, stateKey: "T0", fmt: (v) => v.toFixed(0) },
      { id: "cl-Ta", label: "Ambient Tₐ (°C)", min: 5, max: 30, step: 1, init: 20, stateKey: "Ta", fmt: (v) => v.toFixed(0) },
      { id: "cl-k",  label: "Cooling k (s⁻¹)", min: 0.002, max: 0.04, step: 0.001, init: 0.015, stateKey: "k", fmt: (v) => v.toFixed(3) },
    ],
    recordPoint: (state) => {
      const T = state.Ta + (state.T0-state.Ta)*Math.exp(-state.k*(state.t||0)) + (Math.random()-0.5)*0.4;
      const dT = Math.max(0.01, T-state.Ta);
      state.t = (state.t||0) + 15;
      return [(state.t||0).toFixed(0), T.toFixed(2), dT.toFixed(2), Math.log(dT).toFixed(4)];
    },
    dataSchema: {
      cols: ["#", "t (s)", "T (°C)", "T−Tₐ", "ln(T−Tₐ)"],
      types: ["index", "measured", "measured", "derived", "derived"],
    },
    analyzeSetup: { xi: 1, yi: 4, xLabel: "t (s)", yLabel: "ln(T−Tₐ)", title: "Linearized Cooling" },
    analysisInsight: (slope, intercept, r2, state) => {
      const k_exp = -slope, tau = 1/k_exp;
      return `<strong>k = ${k_exp.toFixed(4)} s⁻¹, τ = ${tau.toFixed(1)} s</strong> (set: k=${state.k.toFixed(3)}, τ=${(1/state.k).toFixed(1)}s). R² = ${r2.toFixed(5)}.`;
    },
    theoryResult: (slope, state) => ({
      label: "k (measured)", value: (-slope).toFixed(5),
      unit: "s⁻¹", theory: state.k.toFixed(5),
      pctError: Math.abs((-slope-state.k)/state.k*100).toFixed(2),
    }),
  },
];

export const LAB_META = {
  freefall: {
    learn: "Gravity gives the same downward acceleration to every freely falling object when air resistance is negligible.",
    variables: [
      "d = distance fallen",
      "t = fall time",
      "g = gravitational acceleration"
    ],
    graphWhy: "Plot d against t² because free fall is quadratic in time. That linearizes the experiment and makes the slope equal to g/2.",
    commonMistake: "Students often plot d vs t and wonder why the graph curves. The curve is expected. Squaring time is the trick that turns the relationship into a line."
  },
  incline: {
    learn: "Only the component of gravity parallel to the ramp changes the cart's speed, so acceleration scales with sin(theta).",
    variables: [
      "a = cart acceleration",
      "g = gravitational acceleration",
      "theta = ramp angle"
    ],
    graphWhy: "Plot a against sin(theta), not theta itself, because Newton's law gives a = g sin(theta) exactly.",
    commonMistake: "Using degrees directly on the x-axis hides the relationship. The physics is linear in sin(theta), not in the angle number."
  },
  hooke: {
    learn: "A spring stretches in proportion to force only while it stays in its elastic region.",
    variables: [
      "F = applied force",
      "x = extension",
      "k = spring constant"
    ],
    graphWhy: "Plot F against x so the slope gives k directly.",
    commonMistake: "Mixing up total length and extension breaks the analysis. Hooke's law uses extension from the natural length."
  },
  pendulum: {
    learn: "A pendulum's period depends mostly on length, not bob mass, when the swing angle stays small.",
    variables: [
      "T = period",
      "L = pendulum length",
      "g = gravitational acceleration"
    ],
    graphWhy: "Plot T² against L because squaring removes the square root and makes the slope equal to 4pi²/g.",
    commonMistake: "Large starting angles make the simple formula less accurate. Small-angle motion is part of the model."
  },
  snell: {
    learn: "Light bends because its speed changes when it enters a new medium, and Snell's law tracks that change with sines.",
    variables: [
      "theta1 = incident angle",
      "theta2 = refracted angle",
      "n2 = refractive index of the second medium"
    ],
    graphWhy: "Plot sin(theta2) against sin(theta1) because Snell's law is linear in the sines of the angles.",
    commonMistake: "Plotting raw angles makes the trend look curved. The law does not say angle is proportional to angle."
  },
  ohm: {
    learn: "Voltage is the push, current is the response, and resistance controls how hard it is for charge to flow.",
    variables: [
      "V = voltage",
      "I = current",
      "R = resistance"
    ],
    graphWhy: "Plot I against V so the slope is conductance G = 1/R. Then invert the slope to recover resistance.",
    commonMistake: "Reading the slope itself as resistance is backward. A steeper I-V line means a lower resistance."
  },
  cooling: {
    learn: "Cooling slows down as an object approaches ambient temperature because the temperature difference driving heat loss shrinks.",
    variables: [
      "T = object temperature",
      "Ta = ambient temperature",
      "k = cooling constant"
    ],
    graphWhy: "Plot ln(T - Ta) against time because the logarithm turns the exponential decay into a line with slope -k.",
    commonMistake: "Using raw temperature instead of temperature excess hides the exponential structure and ruins the linear fit."
  }
};
