// What each simulation adds to its script: units, presets, benchmark checks and solver notes.
const WORKBENCH_ENRICHMENTS = {
  "pendulum-lab": {
    startHere: [
      "Run the default pendulum once before changing anything.",
      "Change only length or gravity first so period changes are easy to read.",
      "Use the workspace to connect theta, x, and y back to the motion.",
    ],
    units: {
      system: "SI-like teaching units",
      controls: { L: "m", g: "m/s^2", theta0: "rad", t: "s" },
      results: { theta: "rad", x: "m", y: "m" },
    },
    materials: [
      { id: "earth-lab", label: "Earth baseline", description: "Classroom pendulum under Earth gravity.", controlOverrides: { L: 1.2, g: 9.8, theta0: 0.75 } },
      { id: "moon-lab", label: "Moon gravity", description: "Same pendulum with slower motion under lunar gravity.", controlOverrides: { L: 1.2, g: 1.62, theta0: 0.75 } },
    ],
    solver: {
      title: "Closed-form small-angle model",
      detail: "Browser-side symbolic/numeric run using a small-angle pendulum approximation.",
      assumptions: [
        "Massless rod and point mass bob.",
        "Small-angle behavior is the intended regime.",
        "No air drag, bearing friction, or large-angle nonlinear correction.",
      ],
      outputs: ["theta(t)", "bob x/y position", "linked viewport + plot response"],
    },
    benchmarks: [
      {
        id: "small-angle-earth",
        title: "Small-angle Earth check",
        description: "Verify the default Earth pendulum stays in a realistic teaching range.",
        controlOverrides: { L: 1.0, g: 9.8, theta0: 0.2, t: 0 },
        workspaceExpectations: [
          { name: "g", expected: 9.8, tolerance: 0.01, label: "gravity" },
          { name: "L", expected: 1.0, tolerance: 0.001, label: "length" },
        ],
      },
    ],
  },
  "spring-mass-lab": {
    startHere: [
      "Run once, then press Play so you can compare the motion and the plot.",
      "Change damping before stiffness so the envelope change is obvious.",
      "Select the mass or spring only after you understand the stock lab.",
    ],
    units: {
      system: "Normalized teaching units",
      controls: { A: "m", k: "N/m", m: "kg", c: "N*s/m", t: "s" },
      results: { alpha: "1/s", omega: "rad/s", x: "m", asm_k: "N/m", asm_m: "kg", asm_c: "N*s/m", asm_omega_n: "rad/s", asm_zeta: "-", asm_x: "m" },
    },
    materials: [
      { id: "light-damped", label: "Light damping", description: "Oscillatory lab with a long visible envelope.", controlOverrides: { A: 1.1, k: 3.2, m: 1.4, c: 0.35 } },
      { id: "heavy-damped", label: "Heavy damping", description: "Faster settling with suppressed oscillation.", controlOverrides: { A: 1.1, k: 3.2, m: 1.4, c: 1.4 } },
    ],
    solver: {
      title: "Single-DOF damped oscillator",
      detail: "Closed-form underdamped response built from the current slider values or assembled scene values.",
      assumptions: [
        "Single dominant mass and linear spring/damper behavior.",
        "No geometric nonlinearity or multi-body contact.",
        "Assembly-derived spring-mass uses equivalent lumped parameters.",
      ],
      outputs: ["alpha", "omega", "x(t)", "assembly-derived omega_n and zeta when custom geometry is active"],
    },
    benchmarks: [
      {
        id: "baseline-oscillator",
        title: "Baseline oscillator check",
        description: "Compare the default oscillator against its expected natural frequency.",
        controlOverrides: { A: 1.1, k: 3.2, m: 1.4, c: 0.35, t: 0 },
        workspaceExpectations: [
          { name: "omega", expected: Math.sqrt(Math.max(3.2 / 1.4 - (0.35 / (2 * 1.4)) ** 2, 0.001)), tolerance: 0.01, label: "damped natural frequency" },
        ],
      },
    ],
  },
  "projectile-lab": {
    startHere: [
      "Run the default launch and read the arc before changing controls.",
      "Change angle before speed if you want intuition, speed before angle if you want reach.",
      "Use the workspace to compare range and peak with what the arc looks like.",
    ],
    units: {
      system: "SI-like kinematics units",
      controls: { v0: "m/s", angle: "rad", g: "m/s^2", t: "s" },
      results: { vx: "m/s", vy: "m/s", px: "m", py: "m", range: "m", peak: "m", flight: "s" },
    },
    materials: [
      { id: "classroom-throw", label: "Classroom throw", description: "Moderate launch under Earth gravity.", controlOverrides: { v0: 22, angle: 0.85, g: 9.8 } },
      { id: "lunar-throw", label: "Low gravity throw", description: "Longer range under Moon gravity.", controlOverrides: { v0: 22, angle: 0.85, g: 1.62 } },
    ],
    solver: {
      title: "Ballistic closed-form solver",
      detail: "Analytical projectile kinematics with no drag, spin, or lift.",
      assumptions: [
        "Point mass projectile.",
        "Uniform downward gravity only.",
        "No air resistance, Magnus force, or terrain interaction.",
      ],
      outputs: ["range", "peak", "flight time", "current point on arc"],
    },
    benchmarks: [
      {
        id: "fortyfive-degree",
        title: "45 degree range check",
        description: "Classical drag-free benchmark under Earth gravity.",
        controlOverrides: { v0: 20, angle: Math.PI / 4, g: 9.8, t: 0 },
        workspaceExpectations: [
          { name: "range", expected: (20 ** 2 * Math.sin(Math.PI / 2)) / 9.8, tolerance: 0.01, label: "range" },
          { name: "peak", expected: ((20 * Math.sin(Math.PI / 4)) ** 2) / (2 * 9.8), tolerance: 0.01, label: "peak height" },
        ],
      },
    ],
  },
  "merchant-lab": {
    startHere: [
      "Run the default circle and learn which force is Fc, Ft, and R.",
      "Change friction angle before feed force so the geometry shift is easy to see.",
      "Use the workspace to connect mu and R to the drawn circle.",
    ],
    units: {
      system: "Machining force study units",
      controls: { rake: "deg", friction: "deg", shear: "deg", cut: "N", feed: "N" },
      results: { Fc: "N", Ft: "N", R: "N", Fs: "N", Fn: "N", mu: "-" },
    },
    materials: [
      { id: "aluminum-cut", label: "Aluminum-like cut", description: "Lower force, lower friction reference case.", controlOverrides: { rake: 12, friction: 20, shear: 24, cut: 120, feed: 60 } },
      { id: "steel-cut", label: "Steel-like cut", description: "Higher force and friction reference case.", controlOverrides: { rake: 8, friction: 32, shear: 20, cut: 220, feed: 110 } },
    ],
    solver: {
      title: "Merchant circle force decomposition",
      detail: "Direct closed-form force geometry from user-entered rake, friction, and shear angles.",
      assumptions: [
        "Orthogonal cutting abstraction.",
        "Steady-state force decomposition, not transient chip segmentation.",
        "No tool wear or thermal softening model.",
      ],
      outputs: ["Fc", "Ft", "R", "Fs", "Fn", "mu"],
    },
    benchmarks: [
      {
        id: "merchant-default",
        title: "Default force-circle check",
        description: "Validate resultant force magnitude against the input force components.",
        controlOverrides: { rake: 10, friction: 28, shear: 22, cut: 180, feed: 90 },
        workspaceExpectations: [
          { name: "R", expected: Math.sqrt(180 ** 2 + 90 ** 2), tolerance: 0.01, label: "resultant force" },
          { name: "mu", expected: Math.tan(28 * Math.PI / 180), tolerance: 0.001, label: "friction coefficient" },
        ],
      },
    ],
  },
  "beam-lab": {
    startHere: [
      "Run the stock cantilever before changing geometry.",
      "Change beam height before force so stiffness sensitivity is obvious.",
      "Use the workspace for I, delta, sigma, and strain before editing parts.",
    ],
    units: {
      system: "SI structural units",
      controls: { L: "m", F: "N", b: "m", h: "m", E_GPa: "GPa" },
      results: { E: "Pa", I: "m^4", delta: "m", sigma: "Pa", strain: "-", x: "m", y: "m" },
    },
    materials: [
      { id: "al6061", label: "Al 6061-T6", description: "Light, lower stiffness benchmark material.", controlOverrides: { E_GPa: 69 } },
      { id: "steel", label: "Structural steel", description: "Higher stiffness reference material.", controlOverrides: { E_GPa: 200 } },
    ],
    solver: {
      title: "Euler-Bernoulli cantilever beam",
      detail: "Closed-form end-loaded cantilever response using section stiffness and elastic modulus.",
      assumptions: [
        "Small deflection elastic behavior.",
        "Prismatic rectangular cross-section.",
        "Single end load with no shear deformation correction.",
      ],
      outputs: ["section inertia I", "tip deflection delta", "max stress sigma", "strain"],
    },
    benchmarks: [
      {
        id: "beam-default",
        title: "Cantilever closed-form check",
        description: "Compare the stock beam against the closed-form cantilever equations.",
        controlOverrides: { L: 1.6, F: 320, b: 0.06, h: 0.12, E_GPa: 69 },
        workspaceExpectations: [
          { name: "delta", expected: (320 * 1.6 ** 3) / (3 * (69e9) * ((0.06 * 0.12 ** 3) / 12)), tolerance: 1e-9, label: "tip deflection" },
          { name: "sigma", expected: (320 * 1.6 * (0.12 / 2)) / ((0.06 * 0.12 ** 3) / 12), tolerance: 1, label: "max bending stress" },
        ],
      },
    ],
  },
  "chatter-lab": {
    startHere: [
      "Run the default tool first and read natural frequency before touching RPM.",
      "Change stickout before spindle speed so the stiffness tradeoff is obvious.",
      "Use the workspace for k_tip, f_n, tooth_hz, and chatter_ratio.",
    ],
    units: {
      system: "SI machining vibration units",
      controls: { L: "m", d_mm: "mm", E_GPa: "GPa", rho: "kg/m^3", F: "N", rpm: "rev/min", teeth: "count" },
      results: { d: "m", I: "m^4", A: "m^2", m_eff: "kg", k_tip: "N/m", delta: "m", f_n: "Hz", tooth_hz: "Hz", chatter_ratio: "-" },
    },
    materials: [
      { id: "steel-tool", label: "Steel tool", description: "Dense high-stiffness reference tool.", controlOverrides: { E_GPa: 210, rho: 7850 } },
      { id: "carbide-tool", label: "Carbide-like tool", description: "Stiffer tool with higher natural frequency.", controlOverrides: { E_GPa: 600, rho: 15000 } },
    ],
    solver: {
      title: "Lumped beam + tooth-pass estimate",
      detail: "Static cantilever stiffness plus lumped effective mass and tooth-pass excitation comparison.",
      assumptions: [
        "Uniform cylindrical shank approximation.",
        "Single dominant bending mode.",
        "Chatter risk shown as a screening ratio, not a full stability lobe solution.",
      ],
      outputs: ["k_tip", "delta", "f_n", "tooth_hz", "chatter_ratio"],
    },
    benchmarks: [
      {
        id: "tool-default",
        title: "Tool dynamics check",
        description: "Validate the default tool's tooth-pass frequency and static deflection calculations.",
        controlOverrides: { L: 0.09, d_mm: 12, E_GPa: 210, rho: 7850, F: 180, rpm: 12000, teeth: 4 },
        workspaceExpectations: [
          { name: "tooth_hz", expected: 12000 * 4 / 60, tolerance: 0.001, label: "tooth-pass frequency" },
        ],
      },
    ],
  },
};

export function getWorkbenchEnrichment(simulationId) {
  return WORKBENCH_ENRICHMENTS[simulationId] || null;
}

export function formatUnit(unit) {
  return unit ? ` (${unit})` : "";
}

export function getControlUnit(enrichment, controlName) {
  return enrichment?.units?.controls?.[controlName] || "";
}

export function getWorkspaceUnit(enrichment, name) {
  return enrichment?.units?.results?.[name] || "";
}

export function getPropertyFieldUnit(field) {
  return field?.unit || "";
}
