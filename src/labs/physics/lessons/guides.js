// The step-by-step guide for each experiment.

// ─────────────────────────────────────────────────────────────────
//  PER-LAB GUIDE CONTENT
// ─────────────────────────────────────────────────────────────────
export const GUIDES = {
  freefall: `
<div class="pl-guide">
  <div class="pl-guide-title">How to Run This Lab</div>
  <div class="pl-guide-intro">You are measuring <strong>g</strong> by timing a ball dropped from different heights. The key insight: h = ½g·t², so a plot of h vs t² is a straight line with slope = g/2.</div>

  <div class="pl-guide-steps">
    <div class="pl-gs"><span class="pl-gsn">1</span><div><strong>Go to Apparatus.</strong> Set the drop height h with the slider. The DRO shows the theoretical fall time t and t².</div></div>
    <div class="pl-gs"><span class="pl-gsn">2</span><div><strong>Click Run</strong> to see the ball fall in real time. It will pause briefly at the ground then repeat. This helps visualise the parabolic acceleration.</div></div>
    <div class="pl-gs"><span class="pl-gsn">3</span><div><strong>Click Record Point.</strong> This captures (h, t, t²) for your current height with small realistic timing noise added. You do <em>not</em> need Run active to record.</div></div>
    <div class="pl-gs"><span class="pl-gsn">4</span><div><strong>Change h</strong> using the slider and record again. Aim for 8–10 points spread from 0.2 m to 3 m.</div></div>
    <div class="pl-gs"><span class="pl-gsn">5</span><div><strong>Go to Analysis.</strong> Click "Plot & Fit". The x-axis is t² and the y-axis is h. The slope equals g/2 ≈ 4.90.</div></div>
    <div class="pl-gs"><span class="pl-gsn">6</span><div><strong>Read the result.</strong> g = 2 × slope. A good experiment gives g within 1–2% of 9.81 m/s². Check your R² — it should be &gt;0.999.</div></div>
  </div>

  <div class="pl-guide-callout tip"><div class="pl-gc-head">Why not plot h vs t?</div>h vs t is a parabola — hard to fit. Squaring t linearises it. This trick (substituting u = t²) converts a nonlinear relationship into one you can fit with a ruler.</div>
  <div class="pl-guide-callout warn"><div class="pl-gc-head">Air resistance</div>This simulation ignores air drag. In a real lab, use dense compact objects (steel balls) dropped over short distances (&lt;3 m) to keep drag negligible.</div>
</div>`,

  airtrack: `
<div class="pl-guide">
  <div class="pl-guide-title">How to Run This Lab</div>
  <div class="pl-guide-intro">You are measuring <strong>g</strong> via a frictionless inclined plane. The cart acceleration a = g·sin θ, so a plot of a vs sin θ gives a straight line with slope = g.</div>

  <div class="pl-guide-steps">
    <div class="pl-gs"><span class="pl-gsn">1</span><div><strong>Go to Apparatus.</strong> Set the angle θ with the slider.</div></div>
    <div class="pl-gs"><span class="pl-gsn">2</span><div><strong>Click Run</strong> to watch the cart accelerate down the track and reset. This helps you visualise how acceleration changes with angle.</div></div>
    <div class="pl-gs"><span class="pl-gsn">3</span><div><strong>Click Record Point.</strong> This captures (θ, sin θ, a) for your current angle.</div></div>
    <div class="pl-gs"><span class="pl-gsn">4</span><div><strong>Vary θ</strong> from 2° up to 60°. Record 8–10 points spread across the range.</div></div>
    <div class="pl-gs"><span class="pl-gsn">5</span><div><strong>Go to Analysis → Plot & Fit.</strong> x = sin θ, y = a. Slope = g ≈ 9.81 m/s².</div></div>
  </div>

  <div class="pl-guide-callout tip"><div class="pl-gc-head">Yes — the cart is supposed to speed up at larger angles</div>This is correct physics. a = g·sin θ means at 30° the cart accelerates at 4.9 m/s², at 60° it accelerates at 8.5 m/s². The experiment exploits this relationship to recover g from the slope of the a vs sin θ graph.</div>
  <div class="pl-guide-callout tip"><div class="pl-gc-head">Why sin θ, not θ?</div>Newton's law gives a = g·sin θ exactly. Plotting vs θ directly would give a curve (since sin θ ≠ θ for large angles). Plotting vs sin θ gives a perfect straight line through the origin.</div>
</div>`,

  hooke: `
<div class="pl-guide">
  <div class="pl-guide-title">How to Run This Lab</div>
  <div class="pl-guide-intro">You are measuring the spring constant <strong>k</strong> from the slope of an F vs x graph. Hooke's Law: F = k·x. No animation is needed — this is a static equilibrium lab.</div>

  <div class="pl-guide-steps">
    <div class="pl-gs"><span class="pl-gsn">1</span><div><strong>Go to Apparatus.</strong> The sliders control mass m and spring constant k. The spring stretches in real time to show the equilibrium position.</div></div>
    <div class="pl-gs"><span class="pl-gsn">2</span><div><strong>Do not click Run</strong> — this lab is static. The extension x = mg/k is computed from equilibrium, not from motion.</div></div>
    <div class="pl-gs"><span class="pl-gsn">3</span><div><strong>Record Point</strong> at your current mass. This captures (F = mg, x) with small realistic measurement noise.</div></div>
    <div class="pl-gs"><span class="pl-gsn">4</span><div><strong>Change the mass slider</strong> and record again. Aim for 8–10 points covering the full mass range 0.02–1.0 kg.</div></div>
    <div class="pl-gs"><span class="pl-gsn">5</span><div><strong>Analysis → Plot & Fit.</strong> x on x-axis, F on y-axis. Slope = k.</div></div>
    <div class="pl-gs"><span class="pl-gsn">6</span><div>Compare measured k to the slider value. Expect &lt;2% error. The y-intercept should be ~0 (spring passes through origin).</div></div>
  </div>

  <div class="pl-guide-callout tip"><div class="pl-gc-head">Elastic limit</div>Real springs stop obeying F = kx at high extensions (the elastic limit). In this simulation the spring is ideal, but in a real lab approach the maximum load gradually and watch for the curve departing from a straight line.</div>
</div>`,

  pendulum: `
<div class="pl-guide">
  <div class="pl-guide-title">How to Run This Lab</div>
  <div class="pl-guide-intro">You are measuring <strong>g</strong> from the slope of a T² vs L graph. T = 2π√(L/g), so T² = (4π²/g)·L and slope = 4π²/g.</div>

  <div class="pl-guide-steps">
    <div class="pl-gs"><span class="pl-gsn">1</span><div><strong>Go to Apparatus.</strong> Set length L and initial angle θ₀ (keep θ₀ &lt; 15° for small-angle validity).</div></div>
    <div class="pl-gs"><span class="pl-gsn">2</span><div><strong>Click Run</strong> to watch the pendulum swing. The DRO shows the live period T and T².</div></div>
    <div class="pl-gs"><span class="pl-gsn">3</span><div><strong>Click Record Point</strong> to capture (L, T, T²). You can record while running or stopped.</div></div>
    <div class="pl-gs"><span class="pl-gsn">4</span><div><strong>Change L</strong> from 0.1 m to 2.0 m and record 6–8 points. The wider the L range, the better the fit.</div></div>
    <div class="pl-gs"><span class="pl-gsn">5</span><div><strong>Analysis → Plot & Fit.</strong> x = L, y = T². Slope = 4π²/g. The panel calculates g = 4π²/slope automatically.</div></div>
  </div>

  <div class="pl-guide-callout tip"><div class="pl-gc-head">Why T² vs L and not T vs L?</div>T vs L is a square-root curve — hard to fit. T² vs L is perfectly linear. This is a standard linearisation technique: square both sides of T = 2π√(L/g) to get T² = (4π²/g)·L.</div>
  <div class="pl-guide-callout warn"><div class="pl-gc-head">Keep θ₀ small</div>The formula T = 2π√(L/g) assumes sin θ ≈ θ (small angle). At θ₀ = 30° the true period is ~2% longer. Keep θ₀ ≤ 14° (the slider maximum) for accurate results.</div>
</div>`,

  snell: `
<div class="pl-guide">
  <div class="pl-guide-title">How to Run This Lab</div>
  <div class="pl-guide-intro">You are measuring the refractive index <strong>n₂</strong> of a medium by plotting sin θ₂ vs sin θ₁. Snell's Law: sin θ₁ = n₂·sin θ₂, so slope = 1/n₂.</div>

  <div class="pl-guide-steps">
    <div class="pl-gs"><span class="pl-gsn">1</span><div><strong>Go to Apparatus.</strong> Set the angle of incidence θ₁ and choose the refractive index n₂ of your medium (glass ≈ 1.50, water ≈ 1.33, diamond ≈ 2.42).</div></div>
    <div class="pl-gs"><span class="pl-gsn">2</span><div><strong>Run is not needed</strong> — this lab is instantaneous. The refracted ray updates immediately.</div></div>
    <div class="pl-gs"><span class="pl-gsn">3</span><div><strong>Click Record Point.</strong> This captures (θ₁, θ₂, sin θ₁, sin θ₂). Stay below total internal reflection (the boundary turns red).</div></div>
    <div class="pl-gs"><span class="pl-gsn">4</span><div><strong>Vary θ₁</strong> from 10° to 70° in 10° steps. 6–8 points is enough for a reliable fit.</div></div>
    <div class="pl-gs"><span class="pl-gsn">5</span><div><strong>Analysis → Plot & Fit.</strong> x = sin θ₁, y = sin θ₂. Slope = 1/n₂. The panel calculates n₂ = 1/slope.</div></div>
  </div>

  <div class="pl-guide-callout warn"><div class="pl-gc-head">Total Internal Reflection</div>When θ₁ exceeds the critical angle θ_c = arcsin(1/n₂), no refracted ray exists. The Record button returns no point in TIR. Keep θ₁ below θ_c to stay in the valid data range.</div>
  <div class="pl-guide-callout tip"><div class="pl-gc-head">Why sin θ₁ vs sin θ₂?</div>Snell's Law is a ratio of sines. Plotting the sines (not the angles) gives a perfectly straight line through the origin, regardless of the medium. The slope directly gives n₁/n₂ = 1/n₂ (since n₁ = 1.00 for air).</div>
</div>`,

  ohm: `
<div class="pl-guide">
  <div class="pl-guide-title">How to Run This Lab</div>
  <div class="pl-guide-intro">You are plotting an <strong>I–V characteristic</strong> to measure resistance R. Ohm's Law: I = V/R, so a plot of I vs V is linear with slope = G = 1/R (conductance).</div>

  <div class="pl-guide-steps">
    <div class="pl-gs"><span class="pl-gsn">1</span><div><strong>Set the resistance R</strong> using the slider. This is the "component under test".</div></div>
    <div class="pl-gs"><span class="pl-gsn">2</span><div><strong>Click Run</strong> to see an animated voltage sweep. The voltage automatically ramps 0 → 12 V → 0 V while the I–V curve is traced on screen in real time.</div></div>
    <div class="pl-gs"><span class="pl-gsn">3</span><div><strong>To record data manually,</strong> stop the simulation, set V with the slider, and click Record Point. This captures (V, I, R_measured).</div></div>
    <div class="pl-gs"><span class="pl-gsn">4</span><div><strong>Step V from 0 to 12 V</strong> in 1–2 V increments. 8+ points gives a reliable fit.</div></div>
    <div class="pl-gs"><span class="pl-gsn">5</span><div><strong>Analysis → Plot & Fit.</strong> x = V, y = I (mA). Slope = G = 1/R (in mA/V). The panel calculates R = 1000/slope.</div></div>
  </div>

  <div class="pl-guide-callout tip"><div class="pl-gc-head">What you see when Run is active</div>The mini I–V trace in the top-right corner shows the characteristic being swept. The green dot is the current operating point. The amber dashed line is the theoretical prediction. A perfectly ohmic resistor traces a straight line through the origin.</div>
  <div class="pl-guide-callout tip"><div class="pl-gc-head">Slope = conductance G, not resistance</div>The slope of I vs V equals G = 1/R (in siemens or A/V). To get R: flip it. A steeper line means lower R (easier for current to flow). A flatter line means higher R.</div>
</div>`,

  cooling: `
<div class="pl-guide">
  <div class="pl-guide-title">How to Run This Lab</div>
  <div class="pl-guide-intro">You are measuring the cooling constant <strong>k</strong> by linearising an exponential decay. Newton's Cooling: T(t) = Tₐ + ΔT₀·e⁻ᵏᵗ. Taking ln(T−Tₐ) vs t gives a straight line with slope = −k.</div>

  <div class="pl-guide-steps">
    <div class="pl-gs"><span class="pl-gsn">1</span><div><strong>Set initial temperature T₀</strong> (e.g. 85°C) and ambient temperature Tₐ (e.g. 20°C). The bigger the difference, the more data range you have.</div></div>
    <div class="pl-gs"><span class="pl-gsn">2</span><div><strong>Click Run</strong> — the simulation advances time at 6× real speed. You will see the temperature curve traced on the graph in real time.</div></div>
    <div class="pl-gs"><span class="pl-gsn">3</span><div><strong>Click Record Point</strong> periodically as the temperature falls. Each click advances the simulated time by 15 s and records (t, T, T−Tₐ, ln(T−Tₐ)).</div></div>
    <div class="pl-gs"><span class="pl-gsn">4</span><div><strong>Aim for 8–10 points spanning at least 3 time constants</strong> (3/k seconds). If τ = 1/k = 67 s, record data up to ~200 s.</div></div>
    <div class="pl-gs"><span class="pl-gsn">5</span><div><strong>Analysis → Plot & Fit.</strong> x = t, y = ln(T−Tₐ). Slope = −k. The panel calculates k and τ = 1/k.</div></div>
  </div>

  <div class="pl-guide-callout tip"><div class="pl-gc-head">Why take the natural log?</div>ln(T−Tₐ) = ln(ΔT₀) − k·t. The −k·t term is linear in t. Taking the log of the temperature excess converts the exponential curve into a straight line you can fit with linear regression.</div>
  <div class="pl-guide-callout warn"><div class="pl-gc-head">Don't let T reach Tₐ</div>When T → Tₐ, ln(T−Tₐ) → −∞. Stop recording before the temperature excess (T−Tₐ) drops below ~1°C. The last few points will have large errors and will pull the fit off.</div>
</div>`,
};
