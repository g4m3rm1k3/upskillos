import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Editor from "@monaco-editor/react";
import { create, all, format as mathFormat } from "mathjs";
import { useNavigate } from "react-router-dom";
import MarkdownProse from "../../components/math/MarkdownProse.jsx";
import TutorPanel from "../../components/tutor/TutorPanel.jsx";
import {
  Play,
  Pause,
  Plus,
  Pencil,
  RefreshCw,
  Cpu,
  LineChart,
  Sigma,
  Rows3,
  AlertCircle,
  Waves,
  Download,
  Upload,
  ZoomIn,
  ZoomOut,
  Scan,
  Grid3X3,
  Maximize2,
  Search,
  Copy,
  Check,
  BookOpen,
  X,
  CircleHelp,
  Square,
  FolderOpen,
} from "lucide-react";
import FigureRenderer from "../../components/notebooks/FigureRenderer.jsx";
import OpenMatGrapher3D from "./OpenMatGrapher3D.jsx";
import { useLocalStorage } from "../../hooks/useLocalStorage.js";
import { useGrapher } from "../../context/GrapherContext.jsx";
import { setupOpenCalcMonaco } from "../../utils/monacoThemes.js";
import openMatGuide from "../../../docs/guides/openmat.md?raw";
import { HELP_TEXT as OPENMAT_ENGINE_HELP, createExecutionEngine, executeScript, normalizeLine as normalizeOpenMatLine } from "../../engines/openmat/openmatEngine.js";
import { createBackgroundRunner } from "./backgroundRun.js";

import { useThemeColors } from '../../hooks/useThemeColors';
import { useGlobalTheme } from '../../context/ThemeContext.jsx';
import { DEFAULT_CODE, EXAMPLES, SIMULATION_WORKSPACES } from "./data/examples.js";
import { guessMain, isDataFile, projectFilesFor, readPickedFiles, upsertDocuments } from "./projectFiles.js";
const math = create(all);
math.config({ matrix: "Array", number: "number" });




const OPENMAT_INTERACTIVE_TOURS = {
  "spring-mass-basics": {
    id: "spring-mass-basics",
    simulationId: "spring-mass-lab",
    title: "Spring-Mass Getting Started",
    subtitle: "Learn the bench first, then modify the original model.",
    steps: [
      {
        id: "run-workbench",
        title: "Run the workbench",
        body: "Press Run once so OpenMAT loads the Spring-Mass script, viewport state, sliders, and workspace together.",
      },
      {
        id: "play-animation",
        title: "Play the motion",
        body: "Use Play in Parameters to start the animated time driver and connect the numbers to the moving scene.",
      },
      {
        id: "select-part",
        title: "Select a part",
        body: "Click the spring, mass, or wall in the viewport so the Properties rail becomes the assembly editor for that part.",
      },
      {
        id: "edit-part",
        title: "Modify the original model",
        body: "With a part selected, use the highlighted Selected Part Controls sliders on the right to change that original part and make your own variant.",
      },
      {
        id: "reload-lab",
        title: "Recover the default scene",
        body: "Press Reload Lab to restore the original guided assembly after your edits.",
      },
    ],
  },
};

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

const HELP_TEXT = [
  "Supported MATLAB-like syntax:",
  "",
  "── Language Model ──",
  "OpenMAT is a MATLAB-like dialect built on top of a local math engine.",
  "It is not raw JavaScript, Python, or full MATLAB compatibility.",
  "Docs source of truth: docs/guides/openmat.md",
  "",
  "── Interaction Model ──",
  "Editor tabs hold saved scripts and labs.",
  "Run executes the current script tab and refreshes Figure, Workspace, and Console.",
  "Console runs quick commands against the current workspace without editing the file.",
  "Promote to Script appends the last console command into the active tab.",
  "Workspace shows variables from the latest script run or console command.",
  "Simulation Mode adds a guided panel layer on top of the same session.",
  "",
  "── Matrices ──",
  "A = [1 2; 3 4]   A'   A \\ b   inv(A)   det(A)   trace(A)",
  "[V,D] = eig(A)   [Q,R] = qr(A)   [U,S,V] = svd(A)",
  "",
  "── Arrays ──",
  "x = 0:0.1:2*pi   linspace(a,b,n)   logspace(a,b,n)",
  "zeros(m,n)   ones(m,n)   eye(n)   rand(m,n)   randn(m,n)",
  "reshape(A,m,n)   repmat(A,m,n)   size   length   numel",
  "",
  "── Statistics ──",
  "mean  median  std  var  min  max  sum  prod",
  "sort  unique  find  any  all  hist(x,bins)",
  "interp1(x,y,xi)",
  "",
  "── Control Flow ──",
  "if cond ... elseif cond ... else ... end",
  "for i = 1:n ... end",
  "while cond ... end",
  "break   continue",
  "",
  "── Functions ──",
  "function [out1,out2] = myFunc(a, b)",
  "  out1 = a + b;",
  "  out2 = a * b;",
  "end",
  "f = @(x) x.^2 - 1",
  "",
  "── Plotting ──",
  "plot, scatter, bar, stem, area, hist, hold on/off, clf",
  "title, xlabel, ylabel, legend, grid on/off, xlim, ylim",
  "axis tight/equal/auto/[xmin xmax ymin ymax]",
  "surf(X,Y,Z)   mesh(X,Y,Z)   surfc(X,Y,Z)",
  "plot3(X,Y,Z)   scatter3(X,Y,Z) -> native OpenMAT 3D viewport",
  "slider('gain', min, max, step, default) -> interactive controls",
  "animate('t', min, max, step, default, speed, loop) -> play-ready control",
  "",
  "── Output ──",
  "disp(x)   sprintf('%g', x)   fprintf('val = %f\\n', x)",
  "num2str(x)   who   clear   clc",
  "",
  "── Extensions ──",
  "window.OpenMAT.registerExtension(name, { functions, onRun })",
].join("\n");

const OPENMAT_SHOWCASE_EXAMPLE_IDS = [
  "gcode-helix",
  "lorenz-attractor",
  "gradient-descent-lab",
  "clipped-wavefront",
  "torus-stress-test",
];

const OPENMAT_TUTORIAL_CARDS = [
  {
    id: "run-script",
    title: "Run a Script",
    body: "Write code in the editor, press Run, then read Figure, Workspace, and Console as one loop instead of separate tools.",
    action: "help",
    cta: "Open Help",
  },
  {
    id: "read-reference",
    title: "Learn the Workflow",
    body: "Use the Reference tab to see the 60-second workflow, supported syntax, and where OpenMAT differs from MATLAB.",
    action: "reference",
    cta: "See Workflow",
  },
  {
    id: "matlab-limits",
    title: "Know the Boundaries",
    body: "OpenMAT is strong for numeric labs, plotting, and interactive demos, but it is not full MATLAB desktop or toolbox parity yet.",
    action: "compatibility",
    cta: "See Limits",
  },
  {
    id: "optimization-lab",
    title: "Try Optimization Lab",
    body: "Load a bowl surface with a descent path driven by a learning-rate slider to see math, logic, 3D, and interactivity together.",
    action: "example",
    exampleId: "gradient-descent-lab",
    cta: "Load Demo",
  },
  {
    id: "native-3d",
    title: "Try Native 3D",
    body: "Use plot3, scatter3, surf, mesh, and animate(...) in the local OpenMAT viewport for quick engineering-style figures.",
    action: "example",
    exampleId: "torus-stress-test",
    cta: "Load 3D Stress Test",
  },
];

const MATLAB_COMPATIBILITY = {
  worksWell: [
    "Matrix and vector literals, transpose, and linear solves such as A \\ b",
    "Colon ranges and array generation such as linspace, logspace, zeros, ones, eye, rand, and randn",
    "Basic control flow: if / elseif / else, for, while, break, and continue",
    "User-defined functions, multi-output assignment, and anonymous functions with @(...)",
    "Common classroom numerics and plotting such as eig, qr, svd, roots, trapz, gradient, plot, bar, stem, area, hist, and subplot",
  ],
  different: [
    "OpenMAT runs on a browser-side math engine, so numeric edge cases can differ from MATLAB",
    "Figures render into Open Calc plots and 3D handoff views instead of MATLAB graphics handles",
    "Simulation workbenches and controls like slider(...) and animate(...) are OpenMAT features, not MATLAB features",
    "Workspace, console, and script tabs share one local session model instead of MATLAB's desktop workflow",
  ],
  notYet: [
    "No toolbox-level compatibility promise for Control System, Signal Processing, Optimization, PDE, Symbolic Math, or Simulink workflows",
    "No full .m project compatibility for multi-file production codebases, package folders, classdef, or app workflows",
    "No desktop file I/O environment or MATLAB GUI/handle ecosystem parity",
    "No guarantee that workplace scripts using specialized toolboxes or advanced language corners will run unchanged",
  ],
  rewriteTips: [
    "Start by testing a small numeric core, not the entire workplace script",
    "Replace toolbox calls with simpler matrix or plotting equivalents when possible",
    "Use the Reference tab and docs/guides/openmat.md to see what is MATLAB-like versus OpenMAT-only",
    "Treat OpenMAT as a lab and engineering intuition runtime first, not a drop-in MATLAB replacement yet",
  ],
};

const SERIES_COLORS = ["teal", "blue", "amber", "purple", "red", "green"];
const OPENMAT_EXTENSION_REGISTRY = new Map();

function makeDocumentId() {
  return `doc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createOpenMatDocument(name = "untitled.m", code = "") {
  return {
    id: makeDocumentId(),
    name,
    code,
  };
}

function getNextUntitledName(documents) {
  const untitledCount = documents.filter((doc) => /^untitled(?: \d+)?\.m$/i.test(doc.name)).length;
  return untitledCount === 0 ? "untitled.m" : `untitled ${untitledCount + 1}.m`;
}

function normalizeImportedDocuments(value) {
  if (!Array.isArray(value) || value.length === 0) return null;
  const docs = value
    .map((doc, index) => ({
      id: typeof doc?.id === "string" ? doc.id : makeDocumentId(),
      name: typeof doc?.name === "string" && doc.name.trim() ? doc.name.trim() : `script ${index + 1}.m`,
      code: typeof doc?.code === "string" ? doc.code : "",
    }));
  return docs.length ? docs : null;
}

function getInitialOpenMatDocuments() {
  if (typeof window === "undefined") {
    return [createOpenMatDocument("untitled.m", DEFAULT_CODE)];
  }
  try {
    const savedDocs = window.localStorage.getItem("openmat-documents");
    const parsedDocs = normalizeImportedDocuments(savedDocs ? JSON.parse(savedDocs) : null);
    if (parsedDocs) return parsedDocs;

    const legacyCode = window.localStorage.getItem("openmat-code");
    const parsedCode = legacyCode ? JSON.parse(legacyCode) : DEFAULT_CODE;
    return [createOpenMatDocument("untitled.m", typeof parsedCode === "string" ? parsedCode : DEFAULT_CODE)];
  } catch {
    return [createOpenMatDocument("untitled.m", DEFAULT_CODE)];
  }
}

function getInitialActiveDocumentId(documents) {
  if (typeof window === "undefined") return documents[0]?.id || null;
  try {
    const savedId = window.localStorage.getItem("openmat-active-document-id");
    const parsedId = savedId ? JSON.parse(savedId) : null;
    if (typeof parsedId === "string" && documents.some((doc) => doc.id === parsedId)) {
      return parsedId;
    }
  } catch {
    // fall through to first document
  }
  return documents[0]?.id || null;
}

function buildRecoverySnapshot({
  documents,
  activeDocumentId,
  browserTab,
  workspaceTab,
  controlValues,
  reason,
}) {
  return {
    documents,
    activeDocumentId,
    browserTab,
    workspaceTab,
    controlValues,
    reason,
    createdAt: new Date().toISOString(),
  };
}

function compactDocumentLabel(name, crowded = false) {
  const safeName = typeof name === "string" && name.trim() ? name.trim() : "untitled.m";
  // project files keep their folder in the name (lib/beam.m): the tab shows the file's own name
  const fileName = safeName.split("/").pop() || safeName;
  if (!crowded) return fileName;
  // crowded: drop ".m" (scripts are the usual case) and let the tab's CSS cut the rest with an ellipsis
  return fileName.toLowerCase().endsWith(".m") ? fileName.slice(0, -2) : fileName;
}

function registerOpenMatExtension(name, extension) {
  if (!name || typeof name !== "string") {
    throw new Error("OpenMAT extensions require a string name.");
  }
  OPENMAT_EXTENSION_REGISTRY.set(name, { name, ...extension });
  return name;
}

function unregisterOpenMatExtension(name) {
  OPENMAT_EXTENSION_REGISTRY.delete(name);
}

function listOpenMatExtensions() {
  return Array.from(OPENMAT_EXTENSION_REGISTRY.values());
}

function toPlain(value) {
  // Check re/im (complex) shape before valueOf(): mathjs's Complex.valueOf()
  // returns a display string like "2 + i", not the numeric value.
  if (value && typeof value === "object" && !Array.isArray(value) &&
      "re" in value && "im" in value && Object.keys(value).length <= 3) {
    return value;
  }
  if (value && typeof value.valueOf === "function") {
    const plain = value.valueOf();
    if (plain !== value) return toPlain(plain);
  }
  if (Array.isArray(value)) return value.map(toPlain);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toPlain(v)]));
  }
  return value;
}

function isComplexLike(value) {
  return value && typeof value === "object" && "re" in value && "im" in value;
}

function realValue(value) {
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  if (isComplexLike(value)) return Number(value.re ?? 0);
  return Number(value);
}

function flattenNumbers(value) {
  const plain = toPlain(value);
  if (!Array.isArray(plain)) return [realValue(plain)];
  return plain.flat(Infinity).map(realValue);
}

function normalizeVector(value) {
  const plain = toPlain(value);
  if (!Array.isArray(plain)) return [realValue(plain)];
  if (Array.isArray(plain[0]) && plain[0].length === 1) {
    return plain.map((row) => realValue(row[0]));
  }
  return plain.flat().map(realValue);
}

function makeDiagonal(values) {
  const vector = normalizeVector(values);
  return vector.map((value, index) =>
    vector.map((_, column) => (column === index ? value : 0)),
  );
}

function makeRandomArray(shape) {
  if (shape.length === 0) return Math.random();
  const [head, ...tail] = shape;
  return Array.from({ length: Number(head) }, () => makeRandomArray(tail));
}

function isMatrix(value) {
  return Array.isArray(value) && Array.isArray(value[0]);
}

function toColumnSeries(value) {
  const plain = toPlain(value);
  if (!Array.isArray(plain)) return [[realValue(plain)]];
  if (!isMatrix(plain)) return [normalizeVector(plain)];
  const columnCount = Math.max(...plain.map((row) => row.length), 0);
  return Array.from({ length: columnCount }, (_, column) =>
    plain.map((row) => realValue(row[column] ?? 0)),
  );
}

function buildLinspace(start, stop, count = 100) {
  const n = Math.max(1, Math.round(Number(count)));
  const a = Number(start);
  const b = Number(stop);
  if (n === 1) return [a];
  const step = (b - a) / (n - 1);
  return Array.from({ length: n }, (_, index) => a + step * index);
}

function buildLogspace(a, b, count = 50) {
  return buildLinspace(Number(a), Number(b), count).map((value) => 10 ** value);
}

function meshgrid(xValues, yValues = xValues) {
  const x = normalizeVector(xValues);
  const y = normalizeVector(yValues);
  return {
    __multi: [
      y.map(() => [...x]),
      y.map((value) => Array.from({ length: x.length }, () => value)),
    ],
  };
}

function clampValue(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function diffArray(value) {
  const vector = normalizeVector(value);
  return vector.slice(1).map((entry, index) => entry - vector[index]);
}

function cumulative(values, reducer, initial) {
  const vector = normalizeVector(values);
  const output = [];
  let acc = initial;
  vector.forEach((value, index) => {
    acc = index === 0 && initial == null ? value : reducer(acc, value);
    output.push(acc);
  });
  return output;
}

function dotProduct(a, b) {
  const left = normalizeVector(a);
  const right = normalizeVector(b);
  const length = Math.min(left.length, right.length);
  return Array.from({ length }, (_, index) => left[index] * right[index]).reduce(
    (sum, value) => sum + value,
    0,
  );
}

function crossProduct(a, b) {
  const [ax, ay, az] = normalizeVector(a);
  const [bx, by, bz] = normalizeVector(b);
  return [
    ay * bz - az * by,
    az * bx - ax * bz,
    ax * by - ay * bx,
  ];
}

function polyfit(xValues, yValues, degree) {
  const x = normalizeVector(xValues);
  const y = normalizeVector(yValues);
  const n = Math.max(0, Math.round(Number(degree)));
  const vandermonde = x.map((value) =>
    Array.from({ length: n + 1 }, (_, index) => value ** (n - index)),
  );
  const coeffs = toPlain(math.multiply(math.pinv(vandermonde), y));
  return normalizeVector(coeffs);
}

function polyval(coefficients, xValues) {
  const coeffs = normalizeVector(coefficients);
  return normalizeVector(xValues).map((value) =>
    coeffs.reduce((acc, coefficient) => acc * value + coefficient, 0),
  );
}

// ─── Statistics helpers ───────────────────────────────────────────────────────
function statMean(value) {
  const v = normalizeVector(value);
  return v.reduce((a, b) => a + b, 0) / v.length;
}
function statMedian(value) {
  const v = [...normalizeVector(value)].sort((a, b) => a - b);
  const m = Math.floor(v.length / 2);
  return v.length % 2 === 0 ? (v[m - 1] + v[m]) / 2 : v[m];
}
function statStd(value, flag = 0) {
  const v = normalizeVector(value);
  const mu = statMean(v);
  const denom = flag === 1 ? v.length : v.length - 1;
  return Math.sqrt(v.reduce((s, x) => s + (x - mu) ** 2, 0) / denom);
}
function statVar(value, flag = 0) { return statStd(value, flag) ** 2; }
function statMin(value) {
  const v = normalizeVector(value);
  return Array.isArray(toPlain(value)) ? Math.min(...v) : v[0];
}
function statMax(value) {
  const v = normalizeVector(value);
  return Array.isArray(toPlain(value)) ? Math.max(...v) : v[0];
}
function statSum(value) { return normalizeVector(value).reduce((a, b) => a + b, 0); }
function statProd(value) { return normalizeVector(value).reduce((a, b) => a * b, 1); }
function statSort(value, dir = 'ascend') {
  const v = [...normalizeVector(value)];
  v.sort((a, b) => a - b);
  return dir === 'descend' ? v.reverse() : v;
}
function statUnique(value) { return [...new Set(normalizeVector(value))].sort((a, b) => a - b); }
function statMod(a, b) { return ((Number(a) % Number(b)) + Number(b)) % Number(b); }
function statRem(a, b) { return Number(a) % Number(b); }
function statFix(value) {
  const fn = (x) => x >= 0 ? Math.floor(x) : Math.ceil(x);
  return isCollection(value) ? mapDeep(value, fn) : fn(Number(value));
}

function statAny(value) { return normalizeVector(value).some(Boolean) ? 1 : 0; }
function statAll(value) { return normalizeVector(value).every(Boolean) ? 1 : 0; }
function statFind(value) {
  const v = normalizeVector(value);
  return v.map((x, i) => (x ? i + 1 : null)).filter((x) => x !== null);
}
function reshapeArray(value, rows, cols) {
  const flat = normalizeVector(value);
  const r = Number(rows), c = Number(cols);
  const out = [];
  for (let i = 0; i < r; i++) {
    out.push(flat.slice(i * c, i * c + c));
  }
  return out;
}
function repmatArray(value, m, n) {
  const plain = toPlain(value);
  const isVec = !isMatrix(plain);
  const mat = isVec ? [normalizeVector(plain)] : plain;
  const rowRep = Array.from({ length: m }, () => mat).flat();
  return rowRep.map((row) => Array.from({ length: n }, () => row).flat());
}
function histArray(value, bins = 10) {
  const v = normalizeVector(value);
  const mn = Math.min(...v), mx = Math.max(...v);
  const w = (mx - mn) / Number(bins);
  const counts = Array(Number(bins)).fill(0);
  v.forEach((x) => {
    const i = Math.min(Math.floor((x - mn) / w), Number(bins) - 1);
    counts[i]++;
  });
  const centers = Array.from({ length: Number(bins) }, (_, i) => mn + w * (i + 0.5));
  return { __histData: { centers, counts } };
}
function interp1Array(x, y, xi) {
  const xv = normalizeVector(x), yv = normalizeVector(y), xiv = normalizeVector(xi);
  return xiv.map((xq) => {
    if (xq <= xv[0]) return yv[0];
    if (xq >= xv[xv.length - 1]) return yv[yv.length - 1];
    let lo = 0;
    for (let i = 0; i < xv.length - 1; i++) { if (xv[i] <= xq && xq <= xv[i + 1]) { lo = i; break; } }
    const t = (xq - xv[lo]) / (xv[lo + 1] - xv[lo]);
    return yv[lo] + t * (yv[lo + 1] - yv[lo]);
  });
}
function trapzArray(x, y = null) {
  const xv = y == null ? null : normalizeVector(x);
  const yv = normalizeVector(y == null ? x : y);
  if (yv.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < yv.length - 1; i += 1) {
    const dx = xv ? xv[i + 1] - xv[i] : 1;
    total += dx * (yv[i] + yv[i + 1]) / 2;
  }
  return total;
}
function gradientArray(value, spacing = 1) {
  const v = normalizeVector(value);
  if (v.length <= 1) return v.map(() => 0);
  const h = Number(spacing) || 1;
  return v.map((entry, index) => {
    if (index === 0) return (v[1] - v[0]) / h;
    if (index === v.length - 1) return (v[index] - v[index - 1]) / h;
    return (v[index + 1] - v[index - 1]) / (2 * h);
  });
}
function companionRoots(coefficients) {
  const coeffs = normalizeVector(coefficients).map(Number);
  while (coeffs.length > 1 && Math.abs(coeffs[0]) < 1e-12) coeffs.shift();
  const degree = coeffs.length - 1;
  if (degree <= 0) return [];
  if (degree === 1) return [-coeffs[1] / coeffs[0]];
  const lead = coeffs[0];
  const companion = Array.from({ length: degree }, (_, row) =>
    Array.from({ length: degree }, (_, col) => {
      if (row === 0) return -(coeffs[col + 1] ?? 0) / lead;
      return col === row - 1 ? 1 : 0;
    }),
  );
  const eigen = math.eigs(companion);
  return toPlain(eigen.values ?? []);
}
function computeSvdFallback(A) {
  const matrix = toNumericMatrix(A);
  if (!matrix?.length) {
    return { U: [], S: [], V: [] };
  }
  const m = matrix.length;
  const n = Math.max(...matrix.map((row) => row.length), 0);
  const padded = matrix.map((row) => [...row, ...Array(Math.max(0, n - row.length)).fill(0)]);
  const AT = toPlain(math.transpose(padded));
  const ATA = toPlain(math.multiply(AT, padded));
  const eig = math.eigs(ATA);
  const eigenPairs = (eig.eigenvectors || [])
    .map((entry, index) => {
      const value = Math.max(0, realValue(eig.values?.[index] ?? entry.value ?? 0));
      const vector = normalizeVector(entry.vector ?? []);
      return {
        value,
        sigma: Math.sqrt(value),
        vector,
      };
    })
    .sort((a, b) => b.sigma - a.sigma);

  const Vcols = eigenPairs.map((pair) => {
    const norm = Math.hypot(...pair.vector) || 1;
    return pair.vector.map((entry) => entry / norm);
  });
  const singular = eigenPairs.map((pair) => pair.sigma);
  const Ucols = Vcols.map((vCol, index) => {
    const sigma = singular[index];
    const Av = normalizeVector(toPlain(math.multiply(padded, vCol)));
    if (sigma <= 1e-12) {
      return Array.from({ length: m }, (_, row) => (row === index ? 1 : 0));
    }
    return Av.map((entry) => entry / sigma);
  });

  const U = Ucols.length ? toPlain(math.transpose(Ucols)) : Array.from({ length: m }, () => []);
  const V = Vcols.length ? toPlain(math.transpose(Vcols)) : Array.from({ length: n }, () => []);
  return {
    U,
    S: makeDiagonal(singular),
    V,
  };
}
function computeSvd(A) {
  if (typeof math.svd === "function") {
    const result = math.svd(A);
    return {
      U: toPlain(result.U),
      S: Array.isArray(result.S?.[0]) ? toPlain(result.S) : makeDiagonal(toPlain(result.S)),
      V: toPlain(result.V),
    };
  }
  return computeSvdFallback(A);
}
function singularValues(A) {
  const result = computeSvd(A);
  return normalizeVector(math.diag(result.S)).map((entry) => Math.abs(Number(entry)));
}
function matrixRank(A, tolerance = null) {
  const s = singularValues(A);
  const max = Math.max(...s, 0);
  const tol = tolerance == null ? max * Math.max(inferSize(A)[0], inferSize(A)[1]) * 1e-10 : Number(tolerance);
  return s.filter((entry) => entry > tol).length;
}
function conditionNumber(A) {
  const s = singularValues(A).filter((entry) => entry > 1e-12);
  if (!s.length) return Infinity;
  return Math.max(...s) / Math.min(...s);
}
function toNumericMatrix(value) {
  const plain = toPlain(value);
  if (!Array.isArray(plain) || !plain.length) return null;
  if (!Array.isArray(plain[0])) {
    return plain.map((entry) => [realValue(entry)]);
  }
  return plain.map((row) => row.map((entry) => realValue(entry)));
}
function isSquareMatrixValue(value) {
  const matrix = toNumericMatrix(value);
  return Boolean(matrix?.length && matrix.every((row) => row.length === matrix.length));
}
function isSymmetricMatrixValue(value, tolerance = 1e-9) {
  const matrix = toNumericMatrix(value);
  if (!matrix?.length || !matrix.every((row) => row.length === matrix.length)) return false;
  for (let row = 0; row < matrix.length; row += 1) {
    for (let col = row + 1; col < matrix.length; col += 1) {
      if (Math.abs(matrix[row][col] - matrix[col][row]) > tolerance) return false;
    }
  }
  return true;
}
function isOrthogonalMatrixValue(value, tolerance = 1e-8) {
  const matrix = toNumericMatrix(value);
  if (!matrix?.length || !matrix.every((row) => row.length === matrix.length)) return false;
  const product = toPlain(math.multiply(math.transpose(matrix), matrix));
  for (let row = 0; row < product.length; row += 1) {
    for (let col = 0; col < product[row].length; col += 1) {
      const expected = row === col ? 1 : 0;
      if (Math.abs(realValue(product[row][col]) - expected) > tolerance) return false;
    }
  }
  return true;
}
function determinantValue(value) {
  const matrix = toNumericMatrix(value);
  if (!matrix?.length || !matrix.every((row) => row.length === matrix.length)) return null;
  try {
    return realValue(toPlain(math.det(matrix)));
  } catch {
    return null;
  }
}
function luFactorization(value, tolerance = 1e-12) {
  const matrix = toNumericMatrix(value);
  if (!matrix?.length || !matrix.every((row) => row.length === matrix.length)) {
    throw new Error("lu(A) requires a square numeric matrix.");
  }
  const n = matrix.length;
  const U = matrix.map((row) => [...row]);
  const L = Array.from({ length: n }, (_, row) =>
    Array.from({ length: n }, (_, col) => (row === col ? 1 : 0)),
  );
  const P = Array.from({ length: n }, (_, row) =>
    Array.from({ length: n }, (_, col) => (row === col ? 1 : 0)),
  );

  for (let pivot = 0; pivot < n; pivot += 1) {
    let pivotRow = pivot;
    let maxEntry = Math.abs(U[pivot][pivot]);
    for (let row = pivot + 1; row < n; row += 1) {
      const entry = Math.abs(U[row][pivot]);
      if (entry > maxEntry) {
        maxEntry = entry;
        pivotRow = row;
      }
    }
    if (maxEntry <= tolerance) {
      throw new Error("lu(A) failed because the matrix is singular or nearly singular.");
    }
    if (pivotRow !== pivot) {
      [U[pivot], U[pivotRow]] = [U[pivotRow], U[pivot]];
      [P[pivot], P[pivotRow]] = [P[pivotRow], P[pivot]];
      for (let col = 0; col < pivot; col += 1) {
        [L[pivot][col], L[pivotRow][col]] = [L[pivotRow][col], L[pivot][col]];
      }
    }
    for (let row = pivot + 1; row < n; row += 1) {
      const factor = U[row][pivot] / U[pivot][pivot];
      L[row][pivot] = factor;
      for (let col = pivot; col < n; col += 1) {
        U[row][col] -= factor * U[pivot][col];
      }
    }
  }

  return {
    __multi: [L, U, P],
    L,
    U,
    P,
  };
}
function rrefMatrix(value, tolerance = 1e-10) {
  const matrix = toNumericMatrix(value);
  if (!matrix?.length) return { matrix: [], pivots: [], steps: [] };
  const out = matrix.map((row) => [...row]);
  const rowCount = out.length;
  const colCount = Math.max(...out.map((row) => row.length), 0);
  out.forEach((row) => {
    while (row.length < colCount) row.push(0);
  });
  const steps = [];
  const pivots = [];
  let lead = 0;

  for (let row = 0; row < rowCount && lead < colCount; row += 1) {
    let pivotRow = row;
    while (pivotRow < rowCount && Math.abs(out[pivotRow][lead]) <= tolerance) {
      pivotRow += 1;
    }
    while (pivotRow === rowCount) {
      lead += 1;
      if (lead >= colCount) {
        return { matrix: out, pivots, steps };
      }
      pivotRow = row;
      while (pivotRow < rowCount && Math.abs(out[pivotRow][lead]) <= tolerance) {
        pivotRow += 1;
      }
    }
    if (pivotRow !== row) {
      [out[row], out[pivotRow]] = [out[pivotRow], out[row]];
      steps.push({
        type: "swap",
        label: `Swap R${row + 1} and R${pivotRow + 1}`,
        matrix: out.map((entry) => [...entry]),
      });
    }
    const pivot = out[row][lead];
    if (Math.abs(pivot - 1) > tolerance) {
      for (let col = 0; col < colCount; col += 1) {
        out[row][col] /= pivot;
      }
      steps.push({
        type: "scale",
        label: `Scale R${row + 1} by 1/${Number(pivot.toFixed(6))}`,
        matrix: out.map((entry) => [...entry]),
      });
    }
    for (let other = 0; other < rowCount; other += 1) {
      if (other === row) continue;
      const factor = out[other][lead];
      if (Math.abs(factor) <= tolerance) continue;
      for (let col = 0; col < colCount; col += 1) {
        out[other][col] -= factor * out[row][col];
        if (Math.abs(out[other][col]) <= tolerance) out[other][col] = 0;
      }
      steps.push({
        type: "eliminate",
        label: `R${other + 1} = R${other + 1} - (${Number(factor.toFixed(6))}) R${row + 1}`,
        matrix: out.map((entry) => [...entry]),
      });
    }
    pivots.push({ row, col: lead });
    lead += 1;
  }

  return { matrix: out, pivots, steps };
}
function summarizeMatrix(value) {
  const matrix = toNumericMatrix(value);
  if (!matrix?.length) return null;
  const rows = matrix.length;
  const cols = Math.max(...matrix.map((row) => row.length), 0);
  const square = rows === cols;
  const determinant = square ? determinantValue(matrix) : null;
  const rank = matrixRank(matrix);
  const condition = square ? conditionNumber(matrix) : null;
  const rref = rrefMatrix(matrix);
  const nullBasis = (() => {
    try {
      return orthonormalBasis(matrix, "null");
    } catch {
      return [];
    }
  })();
  const orthBasis = (() => {
    try {
      return orthonormalBasis(matrix, "orth");
    } catch {
      return [];
    }
  })();
  return {
    rows,
    cols,
    square,
    rank,
    determinant,
    condition,
    symmetric: square ? isSymmetricMatrixValue(matrix) : false,
    orthogonal: square ? isOrthogonalMatrixValue(matrix) : false,
    invertible: square ? determinant != null && Math.abs(determinant) > 1e-9 : false,
    pivots: rref.pivots,
    rrefMatrix: rref.matrix,
    rrefSteps: rref.steps,
    nullity: Math.max(0, cols - rank),
    nullBasisColumns: Array.isArray(nullBasis?.[0]) ? Math.max(...nullBasis.map((row) => row.length), 0) : 0,
    orthBasisColumns: Array.isArray(orthBasis?.[0]) ? Math.max(...orthBasis.map((row) => row.length), 0) : 0,
  };
}
function orthonormalBasis(A, mode = "orth") {
  const { U, V, S } = computeSvd(A);
  const singular = normalizeVector(math.diag(S)).map((entry) => Math.abs(Number(entry)));
  const tol = Math.max(...singular, 0) * Math.max(inferSize(A)[0], inferSize(A)[1]) * 1e-10;
  const source = mode === "null" ? toPlain(V) : toPlain(U);
  const columns = math.transpose(source);
  const keep = columns.filter((_, index) =>
    mode === "null" ? singular[index] <= tol : singular[index] > tol,
  );
  return keep.length ? math.transpose(keep) : [];
}
function normalizeSurfaceMatrices(x, y, z) {
  const Z = toPlain(z);
  const rows = Array.isArray(Z) ? Z.length : 0;
  const cols = rows ? Math.max(...Z.map((row) => row.length), 0) : 0;
  const defaultX = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => c - (cols - 1) / 2),
  );
  const defaultY = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => r - (rows - 1) / 2),
  );
  const expandGrid = (value, fallback) => {
    const plain = toPlain(value);
    if (!Array.isArray(plain)) return fallback;
    if (Array.isArray(plain[0])) return plain;
    if (plain.length === cols) {
      return Array.from({ length: rows }, () => [...plain]);
    }
    if (plain.length === rows) {
      return plain.map((entry) => Array.from({ length: cols }, () => entry));
    }
    return fallback;
  };
  return {
    X: x == null ? defaultX : expandGrid(x, defaultX),
    Y: y == null ? defaultY : expandGrid(y, defaultY),
    Z,
  };
}
function convertSurfaceTo3DConfig(kind, args, plotState) {
  let X;
  let Y;
  let Z;
  if (args.length === 1) {
    Z = args[0];
  } else if (args.length >= 3) {
    [X, Y, Z] = args;
  } else {
    Z = args[args.length - 1];
  }
  const surfaceData = normalizeSurfaceMatrices(X, Y, Z);
  return {
    mode: "3d",
    title: plotState.title || `OpenMAT ${kind === "mesh" ? "Mesh" : "Surface"} Lab`,
    replace: true,
    functions: [
      {
        id: Date.now(),
        latex: kind === "mesh" ? "mesh data" : "surface data",
        color: "#6366f1",
        visible: true,
        wireframe: kind === "mesh",
        opacity: kind === "mesh" ? 1 : 0.82,
        surfaceData,
      },
    ],
    settings: {
      range: Math.max(surfaceData.Z.length, surfaceData.Z[0]?.length || 10),
      resolution: Math.min(128, Math.max(surfaceData.Z.length, surfaceData.Z[0]?.length || 32)),
    },
  };
}

function convertPointSeries3DConfig(kind, args, plotState) {
  const xs = normalizeVector(args[0]).map(Number);
  const ys = normalizeVector(args[1]).map(Number);
  const zs = normalizeVector(args[2]).map(Number);
  const count = Math.min(xs.length, ys.length, zs.length);
  const extent = [...xs.slice(0, count), ...ys.slice(0, count), ...zs.slice(0, count)].filter((value) => Number.isFinite(value));
  const maxAbs = extent.length ? Math.max(...extent.map((value) => Math.abs(value))) : 10;
  return {
    mode: "3d",
    title: plotState.title || `OpenMAT ${kind === "scatter3" ? "3D Scatter" : "3D Curve"}`,
    replace: true,
    functions: [
      {
        id: Date.now(),
        latex: kind === "scatter3" ? "scatter3 data" : "plot3 data",
        color: kind === "scatter3" ? "#f97316" : "#22c55e",
        visible: true,
        opacity: kind === "scatter3" ? 0.95 : 1,
        plotType: kind === "scatter3" ? "scatter3" : "line3",
        xs: xs.slice(0, count),
        ys: ys.slice(0, count),
        zs: zs.slice(0, count),
        pointSize: kind === "scatter3" ? 0.14 : 0.1,
      },
    ],
    settings: {
      range: Math.max(10, Math.ceil(maxAbs * 2.4)),
      resolution: 64,
    },
  };
}
function svdDecomp(A) {
  const { U, S, V } = computeSvd(A);
  return { __multi: [U, S, V], U, S, V };
}
function sprintfFormat(fmt, ...args) {
  let i = 0;
  return String(fmt).replace(/%[\d.]*[diouxXeEfgGs]/g, (m) => {
    const val = args[i++];
    if (val == null) return m;
    if (m.endsWith('d') || m.endsWith('i')) return Math.round(Number(val)).toString();
    if (m.endsWith('f') || m.endsWith('e') || m.endsWith('g')) {
      const prec = (m.match(/\.(\d+)/) || [, '6'])[1];
      return Number(val).toFixed(Number(prec));
    }
    return String(val);
  });
}

function detectMatlabCompatibilityWarnings(source) {
  const text = String(source || "");
  const checks = [
    {
      pattern: /\b(syms?|vpa|dsolve|simplify|factor|expand|collect|subs)\b/i,
      message: "This script looks symbolic. OpenMAT is numeric-first, so Symbolic Math Toolbox style commands may need CAS mode or a rewrite.",
    },
    {
      pattern: /\b(classdef|properties|methods|events)\b/i,
      message: "MATLAB class-based code is not supported yet in OpenMAT. Flatten the lesson code into plain scripts and functions first.",
    },
    {
      pattern: /\b(readtable|writetable|table|timetable|readmatrix|writematrix|xlsread|xlswrite)\b/i,
      message: "This script uses MATLAB table/file I/O helpers. OpenMAT currently works best with imported CSV data and plain matrices.",
    },
    {
      pattern: /\b(ode45|ode23|pdepe|fmincon|lsqnonlin|tf|ss|bode|lsim|fft2|imread|imshow)\b/i,
      message: "This script calls a MATLAB toolbox/helper that OpenMAT does not fully match yet. Keep the numeric core and replace toolbox-specific calls.",
    },
    {
      pattern: /\bspdiags|sparse|symamd|cholinc\b/i,
      message: "Sparse and advanced matrix-structure helpers are only partially supported right now.",
    },
  ];
  return checks.filter((check) => check.pattern.test(text)).map((check) => check.message);
}

function normalizeMatlabPaste(source) {
  return String(source || "")
    .replace(/\r\n/g, "\n")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[−–—]/g, "-")
    .replace(/\t/g, "  ")
    .replace(/\s+\.\^/g, ".^")
    .replace(/\s+\.\*/g, ".*")
    .replace(/\s+\.\//g, "./")
    .replace(/([A-Za-z0-9_\]\)])\s+\.\^/g, "$1.^")
    .replace(/([A-Za-z0-9_\]\)])\s+\.\*/g, "$1.*")
    .replace(/([A-Za-z0-9_\]\)])\s+\.\//g, "$1./")
    .replace(/\bend\s*;/g, "end")
    .replace(/\n{3,}/g, "\n\n");
}

// ─── Block-aware script parser ────────────────────────────────────────────────
// Parses MATLAB source into a tree of Statement nodes before execution.
// Handles: if/elseif/else/end, for/end, while/end, function/end

function parseBlocks(lines) {
  const stack = [{ type: 'root', body: [] }];
  const top = () => stack[stack.length - 1];

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const lineNo = i + 1;
    const stripped = raw.replace(/%.*$/, '').trim();
    if (!stripped) continue;

    const lower = stripped.toLowerCase();

    // function definition
    const fnMatch = stripped.match(/^function\s+(?:\[([^\]]*)\]\s*=\s*|([A-Za-z_]\w*)\s*=\s*)?([A-Za-z_]\w*)\s*\(([^)]*)\)/i);
    if (fnMatch) {
      const outMulti = fnMatch[1] ? fnMatch[1].split(',').map(s => s.trim()).filter(Boolean) : null;
      const outSingle = fnMatch[2] ? [fnMatch[2].trim()] : null;
      const outs = outMulti || outSingle || [];
      const name = fnMatch[3];
      const ins = fnMatch[4].split(',').map(s => s.trim()).filter(Boolean);
      const node = { type: 'function', name, ins, outs, body: [], lineNo };
      top().body.push(node);
      stack.push(node);
      continue;
    }

    // for loop
    const forMatch = stripped.match(/^for\s+([A-Za-z_]\w*)\s*=\s*(.+)$/i);
    if (forMatch) {
      const node = { type: 'for', varName: forMatch[1], iterExpr: forMatch[2], body: [], lineNo };
      top().body.push(node);
      stack.push(node);
      continue;
    }

    // while loop
    const whileMatch = stripped.match(/^while\s+(.+)$/i);
    if (whileMatch) {
      const node = { type: 'while', condExpr: whileMatch[1], body: [], lineNo };
      top().body.push(node);
      stack.push(node);
      continue;
    }

    // if
    const ifMatch = stripped.match(/^if\s+(.+)$/i);
    if (ifMatch) {
      const node = { type: 'if', branches: [{ cond: ifMatch[1], body: [], lineNo }], elseBody: null, lineNo };
      top().body.push(node);
      stack.push(node);
      continue;
    }

    // elseif — attach to current if node
    const elseifMatch = stripped.match(/^elseif\s+(.+)$/i);
    if (elseifMatch) {
      const ifNode = top();
      if (ifNode.type === 'if') ifNode.branches.push({ cond: elseifMatch[1], body: [], lineNo });
      continue;
    }

    // else
    if (lower === 'else') {
      const ifNode = top();
      if (ifNode.type === 'if') ifNode.elseBody = [];
      continue;
    }

    // end
    if (lower === 'end') {
      if (stack.length > 1) stack.pop();
      continue;
    }

    // Resolve the correct body array for the current top node
    // (if nodes have branches/elseBody instead of a direct body)
    const getTargetBody = (node) => {
      if (node.type === 'if') {
        return node.elseBody !== null
          ? node.elseBody
          : node.branches[node.branches.length - 1].body;
      }
      return node.body;
    };

    // break / continue / return
    if (lower === 'break') { getTargetBody(top()).push({ type: 'break', lineNo }); continue; }
    if (lower === 'continue') { getTargetBody(top()).push({ type: 'continue', lineNo }); continue; }
    if (lower === 'return') { getTargetBody(top()).push({ type: 'return', lineNo }); continue; }

    // plain statement
    getTargetBody(top()).push({ type: 'line', raw: stripped, lineNo });
  }

  return stack[0].body;
}

function isCollection(value) {
  return Array.isArray(toPlain(value));
}

function mapDeep(value, mapper) {
  const plain = toPlain(value);
  if (Array.isArray(plain)) {
    return plain.map((entry) => mapDeep(entry, mapper));
  }
  return mapper(plain);
}

function registerElementwiseUnary(parser, names) {
  names.forEach((name) => {
    const fn = math[name];
    if (typeof fn !== "function") return;
    parser.set(name, (value) => (isCollection(value) ? mapDeep(value, fn) : fn(value)));
  });
}

function splitTopLevel(text, separators) {
  const rows = [];
  let current = "";
  let depthParen = 0;
  let depthBracket = 0;
  let depthBrace = 0;
  let quote = null;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quote) {
      current += char;
      if (char === quote) quote = null;
      continue;
    }
    if (char === "'" || char === '"') {
      quote = char;
      current += char;
      continue;
    }
    if (char === "(") depthParen += 1;
    else if (char === ")") depthParen = Math.max(0, depthParen - 1);
    else if (char === "[") depthBracket += 1;
    else if (char === "]") depthBracket = Math.max(0, depthBracket - 1);
    else if (char === "{") depthBrace += 1;
    else if (char === "}") depthBrace = Math.max(0, depthBrace - 1);

    const topLevel =
      depthParen === 0 && depthBracket === 0 && depthBrace === 0;
    if (topLevel && separators.includes(char)) {
      rows.push(current.trim());
      current = "";
      continue;
    }
    current += char;
  }
  rows.push(current.trim());
  return rows.filter(Boolean);
}

function splitTopLevelCells(row) {
  const cells = [];
  let current = "";
  let depthParen = 0;
  let depthBracket = 0;
  let depthBrace = 0;
  let quote = null;

  const pushCell = () => {
    const trimmed = current.trim();
    if (trimmed) cells.push(trimmed);
    current = "";
  };

  for (let index = 0; index < row.length; index += 1) {
    const char = row[index];
    if (quote) {
      current += char;
      if (char === quote) quote = null;
      continue;
    }
    if (char === "'" || char === '"') {
      quote = char;
      current += char;
      continue;
    }
    if (char === "(") depthParen += 1;
    else if (char === ")") depthParen = Math.max(0, depthParen - 1);
    else if (char === "[") depthBracket += 1;
    else if (char === "]") depthBracket = Math.max(0, depthBracket - 1);
    else if (char === "{") depthBrace += 1;
    else if (char === "}") depthBrace = Math.max(0, depthBrace - 1);

    const topLevel =
      depthParen === 0 && depthBracket === 0 && depthBrace === 0;
    if (topLevel && char === ",") {
      pushCell();
      continue;
    }
    if (topLevel && /\s/.test(char)) {
      const next = row.slice(index).match(/^\s+/)?.[0] || "";
      const nextChar = row[index + next.length];
      if (current.trim() && nextChar && nextChar !== "," && nextChar !== ";") {
        pushCell();
      }
      index += next.length - 1;
      continue;
    }
    current += char;
  }

  pushCell();
  return cells;
}

function normalizeMatrixSyntax(line) {
  return line.replace(/\[([^[\]]+)\]/g, (_, inner) => {
    const rows = splitTopLevel(inner, ";").map((row) =>
      splitTopLevelCells(row).join(", "),
    );
    return `[${rows.join("; ")}]`;
  });
}

function normalizeElementwiseOperators(line) {
  return line
    .replace(/([A-Za-z0-9_\]\)])\s*\.\s*\^\s*/g, "$1.^")
    .replace(/([A-Za-z0-9_\]\)])\s*\.\s*\*\s*/g, "$1.*")
    .replace(/([A-Za-z0-9_\]\)])\s*\.\s*\/\s*/g, "$1./");
}

function replaceElementwiseBinaryOperators(line) {
  const operatorMap = {
    ".^": "dotPow",
    ".*": "dotMultiply",
    "./": "dotDivide",
  };

  const scanLeft = (text, from) => {
    let index = from;
    while (index >= 0 && /\s/.test(text[index])) index -= 1;
    if (index < 0) return null;

    const end = index + 1;
    if (text[index] === ")" || text[index] === "]") {
      const close = text[index];
      const open = close === ")" ? "(" : "[";
      let depth = 1;
      index -= 1;
      while (index >= 0 && depth > 0) {
        if (text[index] === close) depth += 1;
        else if (text[index] === open) depth -= 1;
        index -= 1;
      }
      let start = index + 1;
      while (start > 0 && /[\w.]/.test(text[start - 1])) start -= 1;
      return { start, end };
    }

    while (index >= 0 && /[\w.\]]/.test(text[index])) index -= 1;
    return { start: index + 1, end };
  };

  const scanRight = (text, from) => {
    let index = from;
    while (index < text.length && /\s/.test(text[index])) index += 1;
    if (index >= text.length) return null;

    const start = index;
    if (/[A-Za-z_]/.test(text[index])) {
      while (index < text.length && /[\w.]/.test(text[index])) index += 1;
      if (text[index] === "(") {
        let depth = 1;
        index += 1;
        while (index < text.length && depth > 0) {
          if (text[index] === "(") depth += 1;
          else if (text[index] === ")") depth -= 1;
          index += 1;
        }
      } else {
        while (index < text.length && text[index] === "[") {
          let depth = 1;
          index += 1;
          while (index < text.length && depth > 0) {
            if (text[index] === "[") depth += 1;
            else if (text[index] === "]") depth -= 1;
            index += 1;
          }
        }
      }
      return { start, end: index };
    }

    if (text[index] === "(" || text[index] === "[") {
      const open = text[index];
      const close = open === "(" ? ")" : "]";
      let depth = 1;
      index += 1;
      while (index < text.length && depth > 0) {
        if (text[index] === open) depth += 1;
        else if (text[index] === close) depth -= 1;
        index += 1;
      }
      return { start, end: index };
    }

    while (index < text.length && /[\w.]/.test(text[index])) index += 1;
    return { start, end: index };
  };

  let output = line;
  let changed = true;
  while (changed) {
    changed = false;
    let hitIndex = -1;
    let hitToken = null;
    for (const token of Object.keys(operatorMap)) {
      const idx = output.indexOf(token);
      if (idx !== -1 && (hitIndex === -1 || idx < hitIndex)) {
        hitIndex = idx;
        hitToken = token;
      }
    }
    if (hitIndex === -1 || !hitToken) break;

    const left = scanLeft(output, hitIndex - 1);
    const right = scanRight(output, hitIndex + hitToken.length);
    if (!left || !right || left.end <= left.start || right.end <= right.start) {
      break;
    }

    const leftExpr = output.slice(left.start, left.end).trim();
    const rightExpr = output.slice(right.start, right.end).trim();
    output =
      output.slice(0, left.start) +
      `${operatorMap[hitToken]}(${leftExpr}, ${rightExpr})` +
      output.slice(right.end);
    changed = true;
  }
  return output;
}

function joinContinuationLines(source) {
  return String(source || "").replace(/\.\.\.\s*\r?\n\s*/g, " ");
}

function replaceIndexing(line, variables, functionNames = new Set()) {
  if (variables.size === 0) return line;
  return line.replace(/\b([A-Za-z_]\w*)\s*\(([^()]+)\)/g, (match, name, inner) => {
    if (!variables.has(name) || functionNames.has(name)) return match;
    return `${name}[${inner}]`;
  });
}

function replaceBackslash(expr) {
  let depth = 0;
  for (let i = 0; i < expr.length; i += 1) {
    const char = expr[i];
    if (char === "[" || char === "(" || char === "{") depth += 1;
    if (char === "]" || char === ")" || char === "}") depth -= 1;
    if (char === "\\" && depth === 0) {
      const left = expr.slice(0, i).trim();
      const right = expr.slice(i + 1).trim();
      return `mldivide(${left}, ${right})`;
    }
  }
  return expr;
}

function preprocessLine(line, variables, functionNames = new Set()) {
  let output = line.replace(/%.*$/, "").trim();
  if (!output) return "";
  output = output.replace(/^hold\s+on$/i, "hold('on')");
  output = output.replace(/^hold\s+off$/i, "hold('off')");
  output = output.replace(/^grid\s+on$/i, "grid('on')");
  output = output.replace(/^grid\s+off$/i, "grid('off')");
  output = output.replace(/^axis\s+tight$/i, "axis('tight')");
  output = output.replace(/^axis\s+equal$/i, "axis('equal')");
  output = output.replace(/^axis\s+auto$/i, "axis('auto')");
  output = normalizeElementwiseOperators(output);
  output = replaceElementwiseBinaryOperators(output);
  output = normalizeMatrixSyntax(output);
  output = replaceIndexing(output, variables, functionNames);
  output = replaceBackslash(output);
  return output;
}

function formatValue(value) {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (value && value.__multi) {
    return value.__multi.map((item) => formatValue(item)).join("\n\n");
  }
  const plain = toPlain(value);
  try {
    return mathFormat(plain, { precision: 6, notation: "auto" });
  } catch {
    return JSON.stringify(plain, null, 2);
  }
}

function inferClass(value) {
  const plain = toPlain(value);
  if (plain == null) return "null";
  if (typeof plain === "number") return Number.isInteger(plain) ? "double" : "double";
  if (typeof plain === "string") return "char";
  if (typeof plain === "boolean") return "logical";
  if (isComplexLike(plain)) return "complex double";
  if (Array.isArray(plain)) return "double array";
  if (plain?.__multi) return "tuple";
  return typeof plain;
}

function inferSize(value) {
  const plain = toPlain(value);
  if (plain == null) return [0, 0];
  if (!Array.isArray(plain)) return [1, 1];
  if (!plain.length) return [0, 0];
  if (Array.isArray(plain[0])) {
    return [plain.length, Math.max(...plain.map((row) => row.length), 0)];
  }
  return [1, plain.length];
}

function estimateBytes(value) {
  const plain = toPlain(value);
  try {
    return new Blob([JSON.stringify(plain)]).size;
  } catch {
    return 0;
  }
}

function summarizeValue(value) {
  const text = formatValue(value).replace(/\s+/g, " ").trim();
  return text.length > 90 ? `${text.slice(0, 87)}...` : text || "(empty)";
}

function downloadTextFile(filename, content, type = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function normalizeTabularRows(value) {
  const plain = toPlain(value);
  if (plain == null) return [];
  if (!Array.isArray(plain)) return [[plain]];
  if (!plain.length) return [];
  if (Array.isArray(plain[0])) return plain.map((row) => (Array.isArray(row) ? row : [row]));
  return plain.map((entry) => [entry]);
}

function csvCell(value) {
  if (value == null) return "";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  const text = typeof value === "string" ? value : JSON.stringify(value);
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function valueToCsv(value) {
  const rows = normalizeTabularRows(value);
  if (!rows.length) return "";
  return rows.map((row) => row.map(csvCell).join(",")).join("\n");
}

function tableToMatlabLiteral(rows) {
  if (!rows.length) return "[]";
  return `[${rows.map((row) => row.join(" ")).join("; ")}]`;
}

function parseDelimitedRows(text) {
  const lines = String(text || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (!lines.length) return [];
  return lines.map((line) =>
    line
      .split(/[\t,;]+/)
      .map((entry) => Number(entry.trim()))
      .filter((value) => Number.isFinite(value)),
  ).filter((row) => row.length > 0);
}

function buildWorkspaceSnapshot(parser, variables) {
  return Array.from(variables)
    .sort((a, b) => a.localeCompare(b))
    .map((name) => {
      const value = toPlain(parser.get(name));
      const size = inferSize(value);
      return {
        name,
        className: inferClass(value),
        size,
        bytes: estimateBytes(value),
        preview: summarizeValue(value),
        value,
      };
    });
}

function makeWorkspaceItem(name, value) {
  const plain = toPlain(value);
  return {
    name,
    className: inferClass(plain),
    size: inferSize(plain),
    bytes: estimateBytes(plain),
    preview: summarizeValue(plain),
    value: plain,
  };
}

function parseFigureJson(figureJson) {
  if (!figureJson) return null;
  try {
    return typeof figureJson === "string" ? JSON.parse(figureJson) : figureJson;
  } catch {
    return null;
  }
}

function stringifyFigure(fig) {
  return JSON.stringify(fig);
}

function updateFigureBounds(figureJson, updater) {
  const fig = parseFigureJson(figureJson);
  if (!fig) return figureJson;
  const nextBounds = updater({
    xmin: fig.xmin,
    xmax: fig.xmax,
    ymin: fig.ymin,
    ymax: fig.ymax,
  });
  if (!nextBounds) return figureJson;
  return stringifyFigure({ ...fig, ...nextBounds });
}

function scaleFigureBounds(figureJson, factor) {
  return updateFigureBounds(figureJson, ({ xmin, xmax, ymin, ymax }) => {
    const xCenter = (xmin + xmax) / 2;
    const yCenter = (ymin + ymax) / 2;
    const xHalf = ((xmax - xmin) * factor) / 2;
    const yHalf = ((ymax - ymin) * factor) / 2;
    return {
      xmin: xCenter - xHalf,
      xmax: xCenter + xHalf,
      ymin: yCenter - yHalf,
      ymax: yCenter + yHalf,
    };
  });
}

function toggleFigureGrid(figureJson) {
  const fig = parseFigureJson(figureJson);
  if (!fig) return figureJson;
  const hasGrid = fig.elements?.some((element) => element.type === "grid");
  const elements = hasGrid
    ? fig.elements.filter((element) => element.type !== "grid")
    : [
        {
          type: "grid",
          step: Math.max((fig.xmax - fig.xmin) / 8, 1e-6),
          color: "border",
        },
        ...(fig.elements || []),
      ];
  return stringifyFigure({ ...fig, elements });
}

function extractFigureMeta(figureJson) {
  const fig = parseFigureJson(figureJson);
  if (!fig) return { axisMode: "auto", hasGrid: true };
  return {
    axisMode: fig.axisMode || "auto",
    hasGrid: fig.elements?.some((element) => element.type === "grid") ?? true,
  };
}

function renderOpenMatFigure(figureJson, C, emptyHeight = 180) {
  const parsed = parseFigureJson(figureJson);
  if (parsed?.type === "opencalc_subplots") {
    const { cols, panels } = parsed;
    return (
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gap: 8,
        }}
      >
        {panels.map((panel, idx) => (
          <div key={idx} style={{ minWidth: 0 }}>
            {panel ? (
              <FigureRenderer figureJson={panel} C={C} />
            ) : (
              <div
                style={{
                  height: emptyHeight,
                  borderRadius: 8,
                  background: C.surface2,
                  border: `1px solid ${C.border}`,
                }}
              />
            )}
          </div>
        ))}
      </div>
    );
  }
  return <FigureRenderer figureJson={figureJson} C={C} />;
}

function augmentSpringMassFigure(figureJson, model, C) {
  if (!model?.active) return figureJson;
  const parsed = parseFigureJson(figureJson);
  if (!parsed || parsed.type !== "opencalc_figure") return figureJson;
  const next = {
    ...parsed,
    elements: [
      ...(parsed.elements || []),
      {
        type: "curve",
        xs: model.tt,
        ys: model.xx,
        color: C.purple,
        width: 2,
      },
      {
        type: "scatter",
        xs: [model.t],
        ys: [model.displacement],
        color: C.red,
        radius: 4,
        labels: null,
      },
      {
        type: "text",
        pos: [parsed.xmin + (parsed.xmax - parsed.xmin) * 0.03, parsed.ymax - (parsed.ymax - parsed.ymin) * 0.08],
        content: "Assembly response",
        color: C.purple,
        size: 11,
      },
    ],
  };
  return stringifyFigure(next);
}

function getWorkspaceItemValue(workspaceItems, name, fallback = null) {
  return workspaceItems.find((item) => item.name === name)?.value ?? fallback;
}

function toFiniteNumber(value, fallback = 0) {
  if (Array.isArray(value)) return toFiniteNumber(value[0], fallback);
  const next = Number(value);
  return Number.isFinite(next) ? next : fallback;
}

function sanitizeName(value) {
  return String(value || "item")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "item";
}

function buildPolylinePath(xs, ys, width, height, padding = 28) {
  if (!Array.isArray(xs) || !Array.isArray(ys) || xs.length === 0 || ys.length === 0) return "";
  const points = xs
    .map((x, index) => [Number(x), Number(ys[index])])
    .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  if (!points.length) return "";

  const xMin = Math.min(...points.map(([x]) => x));
  const xMax = Math.max(...points.map(([x]) => x));
  const yMin = Math.min(...points.map(([, y]) => y));
  const yMax = Math.max(...points.map(([, y]) => y));
  const xSpan = Math.max(xMax - xMin, 1e-6);
  const ySpan = Math.max(yMax - yMin, 1e-6);

  return points
    .map(([x, y], index) => {
      const px = padding + ((x - xMin) / xSpan) * (width - padding * 2);
      const py = height - padding - ((y - yMin) / ySpan) * (height - padding * 2);
      return `${index === 0 ? "M" : "L"} ${px.toFixed(2)} ${py.toFixed(2)}`;
    })
    .join(" ");
}

// what a stopped run printed before Stop, then the note
function withStoppedNote(printed) {
  const text = String(printed || "").replace(/\n+$/, "");
  return text ? `${text}\nStopped.` : "Stopped.";
}

function finiteNumbers(value) {
  const list = Array.isArray(value) ? value.flat(Infinity) : [value];
  return list.map(Number).filter(Number.isFinite);
}

// Projectile drawing in the coordinates of the WHOLE flight, so the ball moves across a fixed
// picture instead of the trail being stretched to fill the box at every step.
function projectileSceneLayout(workspaceItems, width, height) {
  const num = (name, fallback) => toFiniteNumber(getWorkspaceItemValue(workspaceItems, name, fallback), fallback);
  const xs = finiteNumbers(getWorkspaceItemValue(workspaceItems, "x", []));
  const ys = finiteNumbers(getWorkspaceItemValue(workspaceItems, "y", []));
  const vx = num("vx", NaN);
  const vy = num("vy", NaN);
  const g = num("g", NaN);
  const hasModel = Number.isFinite(vx) && Number.isFinite(vy) && Number.isFinite(g) && g > 0;
  const flight = hasModel ? Math.max(num("flight", (2 * vy) / g), 0) : 0;
  const range = Math.max(hasModel ? vx * flight : 0, ...xs, 1e-6);
  const peak = Math.max(hasModel ? (vy * vy) / (2 * g) : 0, ...ys, 1e-6);
  const left = 34;
  const right = width - 24;
  const bottom = height - 34;
  const top = 90;
  const toX = (value) => left + (value / range) * (right - left);
  const toY = (value) => bottom - (Math.max(value, 0) / peak) * (bottom - top);
  const toPath = (points) => points
    .map(([px, py], index) => `${index === 0 ? "M" : "L"} ${toX(px).toFixed(2)} ${toY(py).toFixed(2)}`)
    .join(" ");
  const arc = hasModel && flight > 0
    ? toPath(Array.from({ length: 61 }, (_, index) => {
      const t = (flight * index) / 60;
      return [vx * t, vy * t - 0.5 * g * t * t];
    }))
    : "";
  const trailPoints = xs.map((value, index) => [value, ys[index]]).filter(([, value]) => Number.isFinite(value));
  const trail = trailPoints.length > 1 ? toPath(trailPoints) : "";
  return {
    arc,
    trail,
    markerX: toX(num("px", 0)),
    markerY: toY(num("py", 0)),
    ground: { x1: 28, y1: bottom, x2: right, y2: bottom },
    axis: { x1: left, y1: height - 28, x2: left, y2: top - 10 },
  };
}

// Split a caption into lines that fit the scene width (scenes are drawn at a fixed size).
function wrapSceneText(text, maxWidth, fontSize) {
  const maxChars = Math.max(8, Math.floor(maxWidth / (fontSize * 0.56)));
  const lines = [];
  let line = "";
  for (const word of String(text).split(/\s+/)) {
    if (line && (line + " " + word).length > maxChars) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function offsetPath(path, dx, dy) {
  if (!path) return "";
  return path.replace(/([ML])\s*([\d.-]+)\s*([\d.-]+)/g, (match, cmd, x, y) => (
    `${cmd} ${(Number(x) + dx).toFixed(2)} ${(Number(y) + dy).toFixed(2)}`
  ));
}

const SIM_SCENE_WIDTH = 520;
const SIM_SCENE_HEIGHT = 320;

function createSimElement(type) {
  const id = `sim-${type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  if (type === "line") {
    return {
      id,
      type: "line",
      role: "rod",
      name: "Rod",
      x1: 120,
      y1: 92,
      x2: 300,
      y2: 156,
      stroke: "#63b8ff",
      density: 1,
    };
  }
  if (type === "rect") {
    return {
      id,
      type: "rect",
      role: "mass",
      name: "Mass",
      x: 190,
      y: 132,
      width: 84,
      height: 56,
      fill: "#63b8ff",
      density: 1,
    };
  }
  if (type === "circle") {
    return {
      id,
      type: "circle",
      role: "mass",
      name: "Body",
      cx: 240,
      cy: 152,
      r: 28,
      fill: "#31d0c4",
      density: 1,
    };
  }
  if (type === "force") {
    return {
      id,
      type: "force",
      role: "force",
      name: "Force",
      x1: 180,
      y1: 140,
      x2: 300,
      y2: 96,
      stroke: "#ff8b8b",
      magnitude: 120,
      label: "F",
    };
  }
  if (type === "support") {
    return {
      id,
      type: "support",
      role: "support",
      name: "Support",
      x: 220,
      y: 210,
      size: 28,
      fill: "#f0b44c",
    };
  }
  if (type === "moment") {
    return {
      id,
      type: "moment",
      role: "moment",
      name: "Moment",
      x: 240,
      y: 140,
      radius: 34,
      magnitude: 45,
      label: "M",
      stroke: "#b89cff",
    };
  }
  if (type === "dimension") {
    return {
      id,
      type: "dimension",
      role: "dimension",
      name: "Dimension",
      x1: 120,
      y1: 250,
      x2: 320,
      y2: 250,
      offset: 18,
      label: "L",
      stroke: "#90a4c2",
    };
  }
  return {
    id,
    type: "point",
    role: "anchor",
    name: "Joint",
      x: 240,
      y: 152,
      fill: "#f0b44c",
    };
}

function convertScratchShapeToSimElement(shape, existing = null) {
  if (!shape?.type || !Array.isArray(shape.points)) return null;
  const id = existing?.id || `sim-import-${shape.id ?? Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const source = {
    kind: "scratch",
    shapeId: shape.id,
    linked: true,
  };

  if (shape.type === "segment") {
    const [x1, y1, x2, y2] = shape.points.map(Number);
    return {
      ...existing,
      id,
      type: "line",
      role: existing?.role || "rod",
      name: existing?.name || "Imported Segment",
      x1,
      y1,
      x2,
      y2,
      stroke: shape.color || existing?.stroke || "#63b8ff",
      density: existing?.density ?? 1,
      source,
    };
  }

  if (shape.type === "rect") {
    const [x1, y1, x2, y2] = shape.points.map(Number);
    return {
      ...existing,
      id,
      type: "rect",
      role: existing?.role || "mass",
      name: existing?.name || "Imported Rectangle",
      x: Math.min(x1, x2),
      y: Math.min(y1, y2),
      width: Math.abs(x2 - x1),
      height: Math.abs(y2 - y1),
      fill: shape.color || existing?.fill || "#63b8ff",
      density: existing?.density ?? 1,
      source,
    };
  }

  if (shape.type === "circle") {
    const [cx, cy, rx, ry] = shape.points.map(Number);
    return {
      ...existing,
      id,
      type: "circle",
      role: existing?.role || "mass",
      name: existing?.name || "Imported Circle",
      cx,
      cy,
      r: Math.hypot(rx - cx, ry - cy),
      fill: shape.color || existing?.fill || "#31d0c4",
      density: existing?.density ?? 1,
      source,
    };
  }

  if (shape.type === "triangle" || shape.type === "polygon") {
    return {
      ...existing,
      id,
      type: "polygon",
      role: existing?.role || "body",
      name: existing?.name || (shape.type === "triangle" ? "Imported Triangle" : "Imported Polygon"),
      points: shape.points.map(Number),
      fill: shape.color || existing?.fill || "#31d0c4",
      stroke: shape.color || existing?.stroke || "#31d0c4",
      density: existing?.density ?? 1,
      source,
    };
  }

  return null;
}

function convertSimElementToScratchShape(element) {
  if (!element) return null;
  const id = `oc-openmat-${element.id}-${Date.now()}`;
  const color = element.stroke || element.fill || "#63b8ff";
  const sw = element.role === "rod" ? 5 : 3;

  if (element.type === "line") {
    return {
      id,
      type: "segment",
      points: [Number(element.x1), Number(element.y1), Number(element.x2), Number(element.y2)],
      color,
      sw,
      sourceOpenMatElementId: element.id,
    };
  }
  if (element.type === "rect") {
    return {
      id,
      type: "rect",
      points: [
        Number(element.x),
        Number(element.y),
        Number(element.x) + Number(element.width),
        Number(element.y) + Number(element.height),
      ],
      color,
      sw,
      sourceOpenMatElementId: element.id,
    };
  }
  if (element.type === "circle") {
    return {
      id,
      type: "circle",
      points: [
        Number(element.cx),
        Number(element.cy),
        Number(element.cx) + Number(element.r),
        Number(element.cy),
      ],
      color,
      sw,
      sourceOpenMatElementId: element.id,
    };
  }
  if (element.type === "polygon") {
    const points = Array.isArray(element.points) ? element.points.map(Number) : [];
    const type = points.length === 6 ? "triangle" : "polygon";
    return {
      id,
      type,
      points,
      color,
      sw,
      sourceOpenMatElementId: element.id,
    };
  }
  if (element.type === "point") {
    return {
      id,
      type: "circle",
      points: [Number(element.x), Number(element.y), Number(element.x) + 10, Number(element.y)],
      color,
      sw,
      sourceOpenMatElementId: element.id,
    };
  }
  return null;
}

function createGuidedSource(simulationId) {
  return { kind: "guided", linked: true, simulationId };
}

function buildGuidedSceneElements(activeSimulation, workspaceItems, C) {
  if (!activeSimulation?.id) return [];
  const source = createGuidedSource(activeSimulation.id);

  if (activeSimulation.id === "pendulum-lab") {
    const L = Math.max(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "L", 1.2), 1.2), 0.2);
    const bobX = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "x", 0), 0);
    const bobY = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "y", -L), -L);
    const scale = 135 / Math.max(L, 1);
    const pivotX = 170;
    const pivotY = 92;
    const viewX = pivotX + bobX * scale;
    const viewY = pivotY + Math.abs(bobY) * scale;
    return [
      { id: "guided-pendulum-anchor", type: "point", role: "anchor", name: "Pivot", x: pivotX, y: pivotY, fill: C.text, source },
      { id: "guided-pendulum-rod", type: "line", role: "rod", name: "Rod", x1: pivotX, y1: pivotY, x2: viewX, y2: viewY, stroke: C.blue, source },
      { id: "guided-pendulum-bob", type: "circle", role: "mass", name: "Bob", cx: viewX, cy: viewY, r: 24, fill: C.blue, source },
    ];
  }

  if (activeSimulation.id === "spring-mass-lab") {
    const x = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "asm_x", getWorkspaceItemValue(workspaceItems, "x", 0)), 0);
    const massX = 290 + x * 72;
    return [
      { id: "guided-spring-wall", type: "rect", role: "anchor", name: "Wall", x: 45, y: 120, width: 18, height: 100, fill: C.border, source },
      { id: "guided-spring-link", type: "line", role: "spring", name: "Spring", x1: 63, y1: 170, x2: massX, y2: 170, stroke: C.teal, source },
      { id: "guided-spring-mass", type: "rect", role: "mass", name: "Mass", x: massX, y: 132, width: 86, height: 76, fill: C.blue, source },
    ];
  }

  if (activeSimulation.id === "projectile-lab") {
    const layout = projectileSceneLayout(workspaceItems, SIM_SCENE_WIDTH, SIM_SCENE_HEIGHT);
    return [
      { id: "guided-projectile-ground", type: "line", role: "anchor", name: "Ground", ...layout.ground, stroke: C.border, source },
      { id: "guided-projectile-axis", type: "line", role: "anchor", name: "Axis", ...layout.axis, stroke: C.border, source },
      { id: "guided-projectile-body", type: "circle", role: "mass", name: "Projectile", cx: layout.markerX, cy: layout.markerY, r: 10, fill: C.blue, source },
    ];
  }

  if (activeSimulation.id === "merchant-lab") {
    const Fc = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "Fc", 180), 180);
    const Ft = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "Ft", 90), 90);
    const R = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "R", Math.hypot(Fc, Ft)), Math.hypot(Fc, Ft));
    const scale = 0.65;
    const originX = 170;
    const originY = 190;
    return [
      { id: "guided-merchant-tool", type: "polygon", role: "body", name: "Tool", points: [90, 90, 158, 90, 122, 152], fill: C.border, stroke: C.blue, source },
      { id: "guided-merchant-chip", type: "polygon", role: "body", name: "Chip", points: [158, 88, 230, 66, 246, 96, 176, 116], fill: C.teal, stroke: C.teal, source },
      { id: "guided-merchant-cut", type: "force", role: "force", name: "Cutting Force", x1: originX, y1: originY, x2: originX + Fc * scale, y2: originY, magnitude: Fc, label: "Fc", stroke: C.red, source },
      { id: "guided-merchant-thrust", type: "force", role: "force", name: "Thrust Force", x1: originX, y1: originY, x2: originX, y2: originY - Ft * scale, magnitude: Ft, label: "Ft", stroke: C.amber, source },
      { id: "guided-merchant-resultant", type: "force", role: "force", name: "Resultant", x1: originX, y1: originY, x2: originX + Fc * scale, y2: originY - Ft * scale, magnitude: R, label: "R", stroke: C.blue, source },
      { id: "guided-merchant-support", type: "support", role: "support", name: "Reference", x: originX, y: originY + 16, size: 24, fill: C.hint, source },
    ];
  }

  if (activeSimulation.id === "beam-lab") {
    const L = Math.max(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "L", 1.6), 1.6), 0.2);
    const F = Math.max(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "F", 320), 320), 0);
    const delta = Math.abs(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "delta", 0.01), 0.01));
    const sigma = Math.abs(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "sigma", 0), 0));
    const beamStartX = 90;
    const beamY = 156;
    const beamEndX = 350;
    const beamEndY = beamY + Math.min(80, Math.max(6, delta * 3200));
    return [
      { id: "guided-beam-wall", type: "rect", role: "anchor", name: "Wall", x: 44, y: 110, width: 26, height: 112, fill: C.border, source },
      { id: "guided-beam-support", type: "support", role: "support", name: "Fixed Support", x: beamStartX, y: beamY, size: 20, fill: C.amber, source },
      { id: "guided-beam-member", type: "line", role: "rod", name: "Beam", x1: beamStartX, y1: beamY, x2: beamEndX, y2: beamEndY, stroke: C.blue, stiffness: 1, source },
      { id: "guided-beam-load", type: "force", role: "force", name: "End Load", x1: beamEndX, y1: beamEndY - 48, x2: beamEndX, y2: beamEndY + 20, magnitude: F, label: "F", stroke: C.red, source },
      { id: "guided-beam-span", type: "dimension", role: "dimension", name: "Span", x1: beamStartX, y1: 252, x2: beamEndX, y2: 252, offset: 16, label: `Span ${L.toFixed(2)} m`, stroke: C.hint, source },
    ];
  }

  if (activeSimulation.id === "chatter-lab") {
    const L = Math.max(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "L", 0.09), 0.09), 0.02);
    const d_mm = Math.max(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "d_mm", 12), 12), 1);
    const delta = Math.abs(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "delta", 0.0002), 0.0002));
    const beamStartX = 96;
    const beamY = 154;
    const beamEndX = 356;
    const beamEndY = beamY + Math.min(44, Math.max(2, delta * 18000));
    const toolRadius = Math.max(8, Math.min(22, d_mm * 0.9));
    return [
      { id: "guided-chatter-holder", type: "rect", role: "anchor", name: "Holder", x: 54, y: 102, width: 36, height: 104, fill: C.border, source },
      { id: "guided-chatter-tool", type: "line", role: "rod", name: "Tool", x1: beamStartX, y1: beamY, x2: beamEndX, y2: beamEndY, stroke: C.blue, stiffness: 1, source },
      { id: "guided-chatter-tip", type: "circle", role: "mass", name: "Tool Tip", cx: beamEndX, cy: beamEndY, r: toolRadius, fill: C.teal, density: 1, source },
      { id: "guided-chatter-stickout", type: "dimension", role: "dimension", name: "Stickout", x1: beamStartX, y1: 252, x2: beamEndX, y2: 252, offset: 14, label: `L ${Number(L).toFixed(3)} m`, stroke: C.hint, source },
    ];
  }

  return [];
}

function resolveLinkedSimulationElements(elements, activeSimulation, workspaceItems, C) {
  if (!Array.isArray(elements) || !elements.length) return [];
  const guided = buildGuidedSceneElements(activeSimulation, workspaceItems, C);
  if (!guided.length) return elements;
  const guidedById = new Map(guided.map((element) => [element.id, element]));
  return elements.map((element) => {
    if (element?.source?.kind !== "guided" || !element?.source?.linked) {
      return element;
    }
    const nextGuided = guidedById.get(element.id);
    if (!nextGuided) return element;
    return {
      ...nextGuided,
      name: element.name || nextGuided.name,
      role: element.role || nextGuided.role,
      source: element.source,
    };
  });
}

function makeConstraintId(type = "constraint") {
  return `sim-${type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function createMateConstraint(sourceElementId, sourceAttachmentId, targetElementId, targetAttachmentId) {
  return {
    id: makeConstraintId("mate"),
    type: "mate",
    sourceElementId,
    sourceAttachmentId,
    targetElementId,
    targetAttachmentId,
  };
}

function describeConstraint(constraint, elements) {
  if (!constraint) return "Constraint";
  const source = elements.find((element) => element.id === constraint.sourceElementId);
  const target = elements.find((element) => element.id === constraint.targetElementId);
  if (constraint.type === "mate") {
    return `${source?.name || "Part"} -> ${target?.name || "Part"} mate`;
  }
  return constraint.type || "Constraint";
}

function getSimElementAttachmentPoints(element) {
  if (!element) return [];
  if (element.type === "force" || element.type === "dimension") {
    const cx = (Number(element.x1) + Number(element.x2)) / 2;
    const cy = (Number(element.y1) + Number(element.y2)) / 2;
    return [
      { id: `${element.id}-start`, label: "Start", x: Number(element.x1), y: Number(element.y1) },
      { id: `${element.id}-center`, label: "Center", x: cx, y: cy },
      { id: `${element.id}-end`, label: "End", x: Number(element.x2), y: Number(element.y2) },
    ];
  }
  if (element.type === "support" || element.type === "moment") {
    return [{ id: `${element.id}-center`, label: "Center", x: Number(element.x), y: Number(element.y) }];
  }
  if (element.type === "line") {
    const cx = (Number(element.x1) + Number(element.x2)) / 2;
    const cy = (Number(element.y1) + Number(element.y2)) / 2;
    return [
      { id: `${element.id}-start`, label: "Start", x: Number(element.x1), y: Number(element.y1) },
      { id: `${element.id}-center`, label: "Center", x: cx, y: cy },
      { id: `${element.id}-end`, label: "End", x: Number(element.x2), y: Number(element.y2) },
    ];
  }
  if (element.type === "rect") {
    const x = Number(element.x);
    const y = Number(element.y);
    const width = Number(element.width);
    const height = Number(element.height);
    return [
      { id: `${element.id}-center`, label: "Center", x: x + width / 2, y: y + height / 2 },
      { id: `${element.id}-tl`, label: "Top Left", x, y },
      { id: `${element.id}-tr`, label: "Top Right", x: x + width, y },
      { id: `${element.id}-bl`, label: "Bottom Left", x, y: y + height },
      { id: `${element.id}-br`, label: "Bottom Right", x: x + width, y: y + height },
    ];
  }
  if (element.type === "circle") {
    const cx = Number(element.cx);
    const cy = Number(element.cy);
    const r = Number(element.r);
    return [
      { id: `${element.id}-center`, label: "Center", x: cx, y: cy },
      { id: `${element.id}-top`, label: "Top", x: cx, y: cy - r },
      { id: `${element.id}-right`, label: "Right", x: cx + r, y: cy },
      { id: `${element.id}-bottom`, label: "Bottom", x: cx, y: cy + r },
      { id: `${element.id}-left`, label: "Left", x: cx - r, y: cy },
    ];
  }
  if (element.type === "polygon") {
    const points = [];
    for (let index = 0; index < element.points.length; index += 2) {
      points.push({ x: Number(element.points[index]), y: Number(element.points[index + 1]) });
    }
    const centroid = points.reduce(
      (acc, point) => ({ x: acc.x + point.x / points.length, y: acc.y + point.y / points.length }),
      { x: 0, y: 0 },
    );
    return [
      ...points.map((point, index) => ({
        id: `${element.id}-v${index + 1}`,
        label: `Vertex ${index + 1}`,
        x: point.x,
        y: point.y,
      })),
      { id: `${element.id}-center`, label: "Center", x: centroid.x, y: centroid.y },
    ];
  }
  return [{ id: `${element.id}-point`, label: "Point", x: Number(element.x), y: Number(element.y) }];
}

function getAttachmentPointById(element, attachmentId) {
  return getSimElementAttachmentPoints(element).find((point) => point.id === attachmentId) || null;
}

function polygonMetrics(points) {
  if (!Array.isArray(points) || points.length < 6) return { area: 0, centroidX: 0, centroidY: 0 };
  let signedArea = 0;
  let cx = 0;
  let cy = 0;
  const vertexCount = points.length / 2;
  for (let index = 0; index < vertexCount; index += 1) {
    const next = (index + 1) % vertexCount;
    const x0 = Number(points[index * 2]);
    const y0 = Number(points[index * 2 + 1]);
    const x1 = Number(points[next * 2]);
    const y1 = Number(points[next * 2 + 1]);
    const cross = x0 * y1 - x1 * y0;
    signedArea += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  const area = Math.abs(signedArea) / 2;
  if (Math.abs(signedArea) < 1e-8) {
    const coords = Array.from({ length: vertexCount }, (_, index) => ({
      x: Number(points[index * 2]),
      y: Number(points[index * 2 + 1]),
    }));
    return {
      area,
      centroidX: coords.reduce((sum, point) => sum + point.x, 0) / Math.max(coords.length, 1),
      centroidY: coords.reduce((sum, point) => sum + point.y, 0) / Math.max(coords.length, 1),
    };
  }
  return {
    area,
    centroidX: cx / (3 * signedArea),
    centroidY: cy / (3 * signedArea),
  };
}

function deriveMechanicalModel(elements, constraints = []) {
  const entities = [];
  const workspace = [];
  let bodyCount = 0;
  let springCount = 0;
  let supportCount = 0;
  let constraintCount = Array.isArray(constraints) ? constraints.length : 0;
  let totalMass = 0;
  let totalForceMagnitude = 0;

  elements.forEach((element) => {
    if (!element) return;
    if (element.type === "line" && element.role !== "force" && element.role !== "dimension") {
      const length = Math.hypot(Number(element.x2) - Number(element.x1), Number(element.y2) - Number(element.y1));
      const model = {
        id: element.id,
        kind: element.role === "spring" ? "spring" : "member",
        name: element.name,
        length,
        stiffness: Number(element.stiffness ?? 1),
        damping: Number(element.damping ?? 0),
      };
      entities.push(model);
      workspace.push({ name: `${sanitizeName(element.name || element.id)}_length`, value: Number(length.toFixed(3)) });
      if (element.role === "spring") {
        springCount += 1;
        workspace.push({ name: `${sanitizeName(element.name || element.id)}_k`, value: model.stiffness });
      }
      return;
    }
    if (element.type === "rect" || element.type === "circle" || element.type === "polygon") {
      let area = 0;
      let centroidX = 0;
      let centroidY = 0;
      if (element.type === "rect") {
        area = Number(element.width) * Number(element.height);
        centroidX = Number(element.x) + Number(element.width) / 2;
        centroidY = Number(element.y) + Number(element.height) / 2;
      } else if (element.type === "circle") {
        area = Math.PI * Number(element.r) * Number(element.r);
        centroidX = Number(element.cx);
        centroidY = Number(element.cy);
      } else {
        const polygon = polygonMetrics(element.points);
        area = polygon.area;
        centroidX = polygon.centroidX;
        centroidY = polygon.centroidY;
      }
      const density = Number(element.density ?? 1);
      const mass = area * density;
      totalMass += mass;
      bodyCount += 1;
      entities.push({
        id: element.id,
        kind: element.role === "mass" ? "mass" : "body",
        name: element.name,
        area,
        density,
        mass,
        centroidX,
        centroidY,
      });
      const safeName = sanitizeName(element.name || element.id);
      workspace.push({ name: `${safeName}_area`, value: Number(area.toFixed(3)) });
      workspace.push({ name: `${safeName}_mass`, value: Number(mass.toFixed(3)) });
      return;
    }
    if (element.type === "point" || element.type === "support") {
      supportCount += 1;
      entities.push({
        id: element.id,
        kind: element.type === "support" ? "support" : "anchor",
        name: element.name,
        x: Number(element.x),
        y: Number(element.y),
      });
      return;
    }
    if (element.type === "force") {
      const magnitude = Number(element.magnitude) || Math.hypot(Number(element.x2) - Number(element.x1), Number(element.y2) - Number(element.y1));
      totalForceMagnitude += magnitude;
      entities.push({
        id: element.id,
        kind: "force",
        name: element.name,
        magnitude,
        fx: Number(element.x2) - Number(element.x1),
        fy: Number(element.y2) - Number(element.y1),
      });
      workspace.push({ name: `${sanitizeName(element.name || element.id)}_force`, value: Number(magnitude.toFixed(3)) });
    }
  });

  return {
    entities,
    summary: {
      bodyCount,
      springCount,
      supportCount,
      constraintCount,
      totalMass: Number(totalMass.toFixed(3)),
      totalForceMagnitude: Number(totalForceMagnitude.toFixed(3)),
    },
    workspace,
  };
}

function deriveConstraintSemantics(elements, constraints = []) {
  const byId = new Map((elements || []).map((element) => [element.id, element]));
  const semantics = {
    fixed: [],
    springConnections: [],
    massBodies: [],
    drivenInputs: [],
  };

  elements.forEach((element) => {
    if (!element) return;
    if (element.role === "mass" && ["rect", "circle", "polygon"].includes(element.type)) {
      semantics.massBodies.push({ id: element.id, name: element.name || element.id, element });
    }
    if (element.role === "anchor" || element.role === "support" || element.type === "support" || element.type === "point") {
      semantics.fixed.push({ id: element.id, name: element.name || element.id, element });
    }
  });

  constraints.forEach((constraint) => {
    if (!constraint || constraint.type !== "mate") return;
    const source = byId.get(constraint.sourceElementId);
    const target = byId.get(constraint.targetElementId);
    if (!source || !target) return;
    const sourcePoint = getAttachmentPointById(source, constraint.sourceAttachmentId);
    const targetPoint = getAttachmentPointById(target, constraint.targetAttachmentId);
    if (!sourcePoint || !targetPoint) return;

    const sourceFixed = source.role === "anchor" || source.role === "support" || source.type === "support" || source.type === "point";
    const targetFixed = target.role === "anchor" || target.role === "support" || target.type === "support" || target.type === "point";
    const sourceMass = source.role === "mass";
    const targetMass = target.role === "mass";
    const sourceSpring = source.role === "spring" && source.type === "line";
    const targetSpring = target.role === "spring" && target.type === "line";

    if (sourceSpring) {
      semantics.springConnections.push({
        springElementId: source.id,
        springAttachmentId: constraint.sourceAttachmentId,
        counterpartElementId: target.id,
        counterpartAttachmentId: constraint.targetAttachmentId,
        kind: targetFixed ? "fixed" : targetMass ? "mass" : "other",
        springPoint: sourcePoint,
        counterpartPoint: targetPoint,
      });
    }
    if (targetSpring) {
      semantics.springConnections.push({
        springElementId: target.id,
        springAttachmentId: constraint.targetAttachmentId,
        counterpartElementId: source.id,
        counterpartAttachmentId: constraint.sourceAttachmentId,
        kind: sourceFixed ? "fixed" : sourceMass ? "mass" : "other",
        springPoint: targetPoint,
        counterpartPoint: sourcePoint,
      });
    }
  });

  return semantics;
}

function deriveConstraintDrivenSpringMassModel(elements, constraints = [], workspaceItems = []) {
  const semantics = deriveConstraintSemantics(elements, constraints);
  const springs = elements.filter((element) => element?.role === "spring" && element?.type === "line");
  const masses = elements.filter((element) => element?.role === "mass" && ["rect", "circle", "polygon"].includes(element?.type));
  const fixedElements = elements.filter((element) => element && (element.role === "anchor" || element.role === "support" || element.type === "support" || element.type === "point"));

  const t = Math.max(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "t", 0), 0), 0);
  const amplitude = Math.abs(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "A", 0.35), 0.35));
  const fallbackSpring = springs[0] || null;
  const fallbackMass = masses[0] || null;
  const fallbackFixed = fixedElements[0] || null;

  let activeSpring = null;
  let activeMass = null;
  let fixedEndpoint = null;
  let springMassAttachment = null;

  springs.some((spring) => {
    const links = semantics.springConnections.filter((connection) => connection.springElementId === spring.id);
    const fixedLink = links.find((connection) => connection.kind === "fixed");
    const massLink = links.find((connection) => connection.kind === "mass");
    if (!fixedLink || !massLink) return false;
    activeSpring = spring;
    activeMass = elements.find((element) => element.id === massLink.counterpartElementId) || null;
    fixedEndpoint = fixedLink.counterpartPoint;
    springMassAttachment = {
      springAttachmentId: massLink.springAttachmentId,
      massAttachmentId: massLink.counterpartAttachmentId,
      massPoint: massLink.counterpartPoint,
    };
    return true;
  });

  if (!activeSpring || !activeMass || !fixedEndpoint || !springMassAttachment?.massPoint) {
    if (!fallbackSpring || !fallbackMass || !fallbackFixed) {
      return { active: false, semantics };
    }
    activeSpring = fallbackSpring;
    activeMass = fallbackMass;
    fixedEndpoint = getSimElementAttachmentPoints(fallbackFixed)[0] || null;
    springMassAttachment = {
      springAttachmentId: `${fallbackSpring.id}-end`,
      massAttachmentId: `${fallbackMass.id}-center`,
      massPoint: getAttachmentPointById(fallbackMass, `${fallbackMass.id}-center`) || getSimElementAttachmentPoints(fallbackMass)[0] || null,
    };
  }

  if (!fixedEndpoint || !springMassAttachment?.massPoint) {
    return { active: false, semantics };
  }

  const springLength = Math.hypot(Number(activeSpring.x2) - Number(activeSpring.x1), Number(activeSpring.y2) - Number(activeSpring.y1));
  const derivedMass = (() => {
    if (activeMass.type === "rect") return (Number(activeMass.width) * Number(activeMass.height) * Number(activeMass.density ?? 1)) / 9000;
    if (activeMass.type === "circle") return (Math.PI * Number(activeMass.r) * Number(activeMass.r) * Number(activeMass.density ?? 1)) / 9000;
    if (activeMass.type === "polygon") return (polygonMetrics(activeMass.points).area * Number(activeMass.density ?? 1)) / 9000;
    return 1;
  })();

  const k = Math.max(toFiniteNumber(activeSpring.stiffness, getWorkspaceItemValue(workspaceItems, "k", 3.2)), 0.05);
  const m = Math.max(toFiniteNumber(activeMass.massValue, getWorkspaceItemValue(workspaceItems, "m", derivedMass)), 0.05);
  const c = Math.max(toFiniteNumber(activeSpring.damping, getWorkspaceItemValue(workspaceItems, "c", 0.35)), 0);
  const alpha = c / (2 * m);
  const omegaN = Math.sqrt(Math.max(k / m, 1e-6));
  const omegaD = Math.sqrt(Math.max(omegaN * omegaN - alpha * alpha, 1e-6));
  const dampingRatio = Math.min(alpha / Math.max(omegaN, 1e-6), 5);
  const displacement = amplitude * Math.exp(-alpha * t) * Math.cos(omegaD * t);
  const startT = Math.max(0, t - 10);
  const tt = Array.from({ length: 220 }, (_, index) => startT + ((t - startT) * index) / 219);
  const xx = tt.map((time) => amplitude * Math.exp(-alpha * time) * Math.cos(omegaD * time));
  const unitDx = Number(springMassAttachment.massPoint.x) - Number(fixedEndpoint.x);
  const unitDy = Number(springMassAttachment.massPoint.y) - Number(fixedEndpoint.y);
  const axisLength = Math.hypot(unitDx, unitDy) || 1;
  const axis = { x: unitDx / axisLength, y: unitDy / axisLength };
  const viewportScale = 92 / Math.max(amplitude, 0.35);
  const offset = {
    dx: axis.x * displacement * viewportScale,
    dy: axis.y * displacement * viewportScale,
  };

  return {
    active: true,
    semantics,
    springElementId: activeSpring.id,
    massElementId: activeMass.id,
    displacement,
    omegaN,
    omegaD,
    dampingRatio,
    springLength,
    k,
    m,
    c,
    t,
    tt,
    xx,
    offset,
    massAttachmentId: springMassAttachment.massAttachmentId,
    springAttachmentId: springMassAttachment.springAttachmentId,
  };
}

function applyConstraintDrivenSpringMassPose(elements, model) {
  if (!model?.active || !Array.isArray(elements) || !elements.length) return elements;
  return elements.map((element) => {
    if (element.id === model.massElementId) {
      return translateSimElement(element, model.offset.dx, model.offset.dy);
    }
    if (element.id === model.springElementId && element.type === "line") {
      const movedMass = elements.find((entry) => entry.id === model.massElementId);
      const massPoint = movedMass ? getAttachmentPointById(movedMass, model.massAttachmentId) : null;
      const movedPoint = massPoint ? { x: massPoint.x + model.offset.dx, y: massPoint.y + model.offset.dy } : null;
      if (!movedPoint) return element;
      const suffix = model.springAttachmentId.replace(`${element.id}-`, "");
      if (suffix === "start") return { ...element, x1: movedPoint.x, y1: movedPoint.y };
      if (suffix === "end") return { ...element, x2: movedPoint.x, y2: movedPoint.y };
    }
    return element;
  });
}

function updateElementFromAttachmentDrag(element, attachmentId, x, y) {
  if (!element || !attachmentId) return element;
  const suffix = attachmentId.replace(`${element.id}-`, "");

  if (element.type === "line") {
    if (suffix === "start") return { ...element, x1: x, y1: y };
    if (suffix === "end") return { ...element, x2: x, y2: y };
    if (suffix === "center") {
      const cx = (Number(element.x1) + Number(element.x2)) / 2;
      const cy = (Number(element.y1) + Number(element.y2)) / 2;
      const dx = x - cx;
      const dy = y - cy;
      return { ...element, x1: Number(element.x1) + dx, y1: Number(element.y1) + dy, x2: Number(element.x2) + dx, y2: Number(element.y2) + dy };
    }
  }

  if (element.type === "force" || element.type === "dimension") {
    if (suffix === "start") return { ...element, x1: x, y1: y };
    if (suffix === "end") return { ...element, x2: x, y2: y };
    if (suffix === "center") {
      const cx = (Number(element.x1) + Number(element.x2)) / 2;
      const cy = (Number(element.y1) + Number(element.y2)) / 2;
      const dx = x - cx;
      const dy = y - cy;
      return { ...element, x1: Number(element.x1) + dx, y1: Number(element.y1) + dy, x2: Number(element.x2) + dx, y2: Number(element.y2) + dy };
    }
  }

  if (element.type === "support" || element.type === "moment") {
    if (suffix === "center") return { ...element, x, y };
  }

  if (element.type === "rect") {
    const left = Number(element.x);
    const top = Number(element.y);
    const right = left + Number(element.width);
    const bottom = top + Number(element.height);
    if (suffix === "center") {
      return { ...element, x: x - Number(element.width) / 2, y: y - Number(element.height) / 2 };
    }
    if (suffix === "tl") return { ...element, x, y, width: Math.max(8, right - x), height: Math.max(8, bottom - y) };
    if (suffix === "tr") return { ...element, y, width: Math.max(8, x - left), height: Math.max(8, bottom - y) };
    if (suffix === "bl") return { ...element, x, width: Math.max(8, right - x), height: Math.max(8, y - top) };
    if (suffix === "br") return { ...element, width: Math.max(8, x - left), height: Math.max(8, y - top) };
  }

  if (element.type === "circle") {
    const cx = Number(element.cx);
    const cy = Number(element.cy);
    if (suffix === "center") return { ...element, cx: x, cy: y };
    const r = Math.max(6, Math.hypot(x - cx, y - cy));
    return { ...element, r };
  }

  if (element.type === "polygon") {
    const points = [...element.points];
    if (suffix === "center") {
      const attachments = getSimElementAttachmentPoints(element);
      const center = attachments.find((point) => point.id.endsWith("-center"));
      const dx = x - (center?.x ?? 0);
      const dy = y - (center?.y ?? 0);
      for (let index = 0; index < points.length; index += 2) {
        points[index] += dx;
        points[index + 1] += dy;
      }
      return { ...element, points };
    }
    const match = suffix.match(/^v(\d+)$/);
    if (match) {
      const vertexIndex = (Number(match[1]) - 1) * 2;
      points[vertexIndex] = x;
      points[vertexIndex + 1] = y;
      return { ...element, points };
    }
  }

  if (element.type === "point") {
    return { ...element, x, y };
  }

  return element;
}

function buildSpringPolyline(x1, y1, x2, y2, turns = 7, amplitude = 12) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length;
  const ny = dx / length;
  const points = [];

  for (let index = 0; index <= turns + 1; index += 1) {
    const t = index / (turns + 1);
    const baseX = x1 + dx * t;
    const baseY = y1 + dy * t;
    let offset = 0;
    if (index !== 0 && index !== turns + 1) {
      offset = index % 2 === 0 ? amplitude : -amplitude;
    }
    points.push(`${(baseX + nx * offset).toFixed(2)},${(baseY + ny * offset).toFixed(2)}`);
  }

  return points.join(" ");
}

function getElementBounds(element) {
  if (!element) return null;
  if (element.type === "line" || element.type === "force" || element.type === "dimension") {
    return {
      minX: Math.min(Number(element.x1), Number(element.x2)),
      maxX: Math.max(Number(element.x1), Number(element.x2)),
      minY: Math.min(Number(element.y1), Number(element.y2)),
      maxY: Math.max(Number(element.y1), Number(element.y2)),
    };
  }
  if (element.type === "rect") {
    return {
      minX: Number(element.x),
      maxX: Number(element.x) + Number(element.width),
      minY: Number(element.y),
      maxY: Number(element.y) + Number(element.height),
    };
  }
  if (element.type === "circle") {
    return {
      minX: Number(element.cx) - Number(element.r),
      maxX: Number(element.cx) + Number(element.r),
      minY: Number(element.cy) - Number(element.r),
      maxY: Number(element.cy) + Number(element.r),
    };
  }
  if (element.type === "point" || element.type === "support" || element.type === "moment") {
    const size = Number(element.size || element.radius || 8);
    return {
      minX: Number(element.x) - size,
      maxX: Number(element.x) + size,
      minY: Number(element.y) - size,
      maxY: Number(element.y) + size,
    };
  }
  if (element.type === "polygon") {
    const xs = [];
    const ys = [];
    for (let index = 0; index < element.points.length; index += 2) {
      xs.push(Number(element.points[index]));
      ys.push(Number(element.points[index + 1]));
    }
    return {
      minX: Math.min(...xs),
      maxX: Math.max(...xs),
      minY: Math.min(...ys),
      maxY: Math.max(...ys),
    };
  }
  return null;
}

function translateSimElement(element, dx, dy) {
  if (!element) return element;
  if (element.type === "line" || element.type === "force" || element.type === "dimension") {
    return { ...element, x1: Number(element.x1) + dx, y1: Number(element.y1) + dy, x2: Number(element.x2) + dx, y2: Number(element.y2) + dy };
  }
  if (element.type === "rect") return { ...element, x: Number(element.x) + dx, y: Number(element.y) + dy };
  if (element.type === "circle") return { ...element, cx: Number(element.cx) + dx, cy: Number(element.cy) + dy };
  if (element.type === "polygon") {
    return {
      ...element,
      points: element.points.map((value, index) => Number(value) + (index % 2 === 0 ? dx : dy)),
    };
  }
  return { ...element, x: Number(element.x) + dx, y: Number(element.y) + dy };
}

function centerSimulationElements(elements, width = SIM_SCENE_WIDTH, height = SIM_SCENE_HEIGHT) {
  if (!Array.isArray(elements) || !elements.length) return [];
  const bounds = elements.map(getElementBounds).filter(Boolean);
  if (!bounds.length) return elements;
  const minX = Math.min(...bounds.map((bound) => bound.minX));
  const maxX = Math.max(...bounds.map((bound) => bound.maxX));
  const minY = Math.min(...bounds.map((bound) => bound.minY));
  const maxY = Math.max(...bounds.map((bound) => bound.maxY));
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const dx = width / 2 - centerX;
  const dy = height / 2 - centerY;
  return elements.map((element) => translateSimElement(element, dx, dy));
}

function alignSimulationElementToTarget(element, target) {
  const sourceBounds = getElementBounds(element);
  const targetBounds = getElementBounds(target);
  if (!sourceBounds || !targetBounds) return element;
  const sourceCenterX = (sourceBounds.minX + sourceBounds.maxX) / 2;
  const sourceCenterY = (sourceBounds.minY + sourceBounds.maxY) / 2;
  const targetCenterX = (targetBounds.minX + targetBounds.maxX) / 2;
  const targetCenterY = (targetBounds.minY + targetBounds.maxY) / 2;
  return translateSimElement(element, targetCenterX - sourceCenterX, targetCenterY - sourceCenterY);
}

function getSimulationRoleMeta(role) {
  if (role === "anchor") return { label: "Fixed", description: "Locked support or wall" };
  if (role === "spring") return { label: "Spring", description: "Flexible connector" };
  if (role === "mass") return { label: "Mass", description: "Body with area and mass" };
  if (role === "support") return { label: "Support", description: "Support symbol / reaction point" };
  if (role === "force") return { label: "Force", description: "Applied load" };
  if (role === "dimension") return { label: "Dimension", description: "Measurement marker" };
  if (role === "body") return { label: "Body", description: "General geometry body" };
  return { label: "Member", description: "Structural member / rod" };
}

const SIMULATION_TYPE_PROPERTY_SCHEMAS = {
  line: [
    { field: "x1", label: "x1", type: "number", min: -600, max: 1200, step: 1, unit: "scene px" },
    { field: "y1", label: "y1", type: "number", min: -600, max: 1200, step: 1, unit: "scene px" },
    { field: "x2", label: "x2", type: "number", min: -600, max: 1200, step: 1, unit: "scene px" },
    { field: "y2", label: "y2", type: "number", min: -600, max: 1200, step: 1, unit: "scene px" },
  ],
  rect: [
    { field: "x", label: "x", type: "number", min: -600, max: 1200, step: 1, unit: "scene px" },
    { field: "y", label: "y", type: "number", min: -600, max: 1200, step: 1, unit: "scene px" },
    { field: "width", label: "width", type: "number", min: 4, max: 800, step: 1, slider: true, unit: "scene px" },
    { field: "height", label: "height", type: "number", min: 4, max: 800, step: 1, slider: true, unit: "scene px" },
  ],
  circle: [
    { field: "cx", label: "cx", type: "number", min: -600, max: 1200, step: 1, unit: "scene px" },
    { field: "cy", label: "cy", type: "number", min: -600, max: 1200, step: 1, unit: "scene px" },
    { field: "r", label: "radius", type: "number", min: 2, max: 240, step: 1, slider: true, unit: "scene px" },
  ],
  point: [
    { field: "x", label: "x", type: "number", min: -600, max: 1200, step: 1, unit: "scene px" },
    { field: "y", label: "y", type: "number", min: -600, max: 1200, step: 1, unit: "scene px" },
  ],
  force: [
    { field: "x1", label: "x1", type: "number", min: -600, max: 1200, step: 1 },
    { field: "y1", label: "y1", type: "number", min: -600, max: 1200, step: 1 },
    { field: "x2", label: "x2", type: "number", min: -600, max: 1200, step: 1 },
    { field: "y2", label: "y2", type: "number", min: -600, max: 1200, step: 1 },
    { field: "magnitude", label: "magnitude", type: "number", min: -5000, max: 5000, step: 1, slider: true, unit: "N" },
    { field: "label", label: "label", type: "text" },
  ],
  dimension: [
    { field: "x1", label: "x1", type: "number", min: -600, max: 1200, step: 1 },
    { field: "y1", label: "y1", type: "number", min: -600, max: 1200, step: 1 },
    { field: "x2", label: "x2", type: "number", min: -600, max: 1200, step: 1 },
    { field: "y2", label: "y2", type: "number", min: -600, max: 1200, step: 1 },
    { field: "offset", label: "offset", type: "number", min: -200, max: 200, step: 1, slider: true, unit: "scene px" },
    { field: "label", label: "label", type: "text" },
  ],
  support: [
    { field: "x", label: "x", type: "number", min: -600, max: 1200, step: 1 },
    { field: "y", label: "y", type: "number", min: -600, max: 1200, step: 1 },
    { field: "size", label: "size", type: "number", min: 8, max: 240, step: 1, slider: true, unit: "scene px" },
  ],
  moment: [
    { field: "x", label: "x", type: "number", min: -600, max: 1200, step: 1 },
    { field: "y", label: "y", type: "number", min: -600, max: 1200, step: 1 },
    { field: "radius", label: "radius", type: "number", min: 8, max: 240, step: 1, slider: true, unit: "scene px" },
    { field: "magnitude", label: "magnitude", type: "number", min: -5000, max: 5000, step: 1, slider: true, unit: "N*m" },
  ],
};

const SIMULATION_ROLE_PROPERTY_SCHEMAS = {
  anchor: [
    { field: "stiffness", label: "support stiffness", type: "number", min: 0, max: 50000, step: 10, slider: true, unit: "N/m" },
    { field: "damping", label: "support damping", type: "number", min: 0, max: 2000, step: 1, slider: true, unit: "N*s/m" },
  ],
  rod: [
    { field: "density", label: "density", type: "number", min: 0, max: 20000, step: 10, slider: true, unit: "kg/m^3" },
    { field: "stiffness", label: "axial stiffness", type: "number", min: 0, max: 50000, step: 10, slider: true, unit: "N/m" },
    { field: "damping", label: "damping", type: "number", min: 0, max: 2000, step: 1, slider: true, unit: "N*s/m" },
    { field: "youngsModulus", label: "Young's modulus", type: "number", min: 0, max: 400000000000, step: 1000000000, unit: "Pa" },
    { field: "area", label: "area", type: "number", min: 0, max: 10000, step: 1, unit: "m^2" },
  ],
  spring: [
    { field: "stiffness", label: "spring constant", type: "number", min: 0, max: 50000, step: 10, slider: true, unit: "N/m" },
    { field: "damping", label: "damping", type: "number", min: 0, max: 5000, step: 1, slider: true, unit: "N*s/m" },
    { field: "restLength", label: "rest length", type: "number", min: 0, max: 800, step: 1, slider: true, unit: "scene px" },
  ],
  mass: [
    { field: "density", label: "density", type: "number", min: 0, max: 20000, step: 10, slider: true, unit: "kg/m^3" },
    { field: "massValue", label: "mass", type: "number", min: 0, max: 10000, step: 0.1, slider: true, unit: "kg" },
    { field: "damping", label: "damping", type: "number", min: 0, max: 2000, step: 1, slider: true, unit: "N*s/m" },
    { field: "centerOfMassOffset", label: "center of mass offset", type: "number", min: -200, max: 200, step: 1, unit: "scene px" },
  ],
  support: [
    { field: "size", label: "support size", type: "number", min: 8, max: 240, step: 1, slider: true, unit: "scene px" },
    { field: "stiffness", label: "reaction stiffness", type: "number", min: 0, max: 50000, step: 10, slider: true, unit: "N/m" },
  ],
  force: [
    { field: "magnitude", label: "load magnitude", type: "number", min: -5000, max: 5000, step: 1, slider: true, unit: "N" },
  ],
};

function getSimulationPropertySchema(element) {
  if (!element) return [];
  const baseFields = [
    { field: "name", label: "name", type: "text" },
  ];
  const typeFields = SIMULATION_TYPE_PROPERTY_SCHEMAS[element.type] || [];
  const roleFields = SIMULATION_ROLE_PROPERTY_SCHEMAS[element.role] || [];
  const schema = [...baseFields, ...typeFields, ...roleFields];
  const seen = new Set();
  return schema.filter((item) => {
    if (seen.has(item.field)) return false;
    seen.add(item.field);
    return true;
  });
}

function getSimulationPropertyValue(element, field) {
  if (!element) return "";
  const value = element[field];
  return value ?? "";
}

function getSimulationQuickStart(activeSimulation, hasAnimatedControls) {
  const title = activeSimulation?.title || "this workbench";
  return [
    `Press Run to load ${title}. ${hasAnimatedControls ? "Animated workbenches use Play inside Parameters after the first run." : "Static workbenches use Run plus the sliders in Parameters; there is no Play button."}`,
    "Click a part in the viewport to select it. The Properties rail is where you rename it, change its role, or replace it from ScratchPad.",
    "Pick one attachment point on the selected part, then use Start Mate and click a point on another part to snap them together.",
    "Double-click a part to open a ScratchPad copy for shape editing, then Send to OpenMAT to bring the edited shape back.",
    "Use Reload Lab to restore the default editable scene, and Refresh Model when you want to recalculate without losing your scene edits.",
  ];
}

function getWorkbenchEnrichment(simulationId) {
  return WORKBENCH_ENRICHMENTS[simulationId] || null;
}

function formatUnit(unit) {
  return unit ? ` (${unit})` : "";
}

function getControlUnit(enrichment, controlName) {
  return enrichment?.units?.controls?.[controlName] || "";
}

function getWorkspaceUnit(enrichment, name) {
  return enrichment?.units?.results?.[name] || "";
}

function getPropertyFieldUnit(field) {
  return field?.unit || "";
}

function extractNumericValue(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (Array.isArray(value) && value.length === 1) {
    return extractNumericValue(value[0]);
  }
  return null;
}

function findWorkspaceValue(items, name) {
  const item = (items || []).find((entry) => entry?.name === name);
  return item ? extractNumericValue(item.value) : null;
}

function simulationElementsEqual(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  for (const key of aKeys) {
    const av = a[key];
    const bv = b[key];
    if (Array.isArray(av) || Array.isArray(bv)) {
      if (JSON.stringify(av) !== JSON.stringify(bv)) return false;
      continue;
    }
    if (av && typeof av === "object" || bv && typeof bv === "object") {
      if (JSON.stringify(av) !== JSON.stringify(bv)) return false;
      continue;
    }
    if (av !== bv) return false;
  }
  return true;
}

function OpenMatTooltip({ content, children, delay = 700, fullWidth = false }) {
  const [open, setOpen] = useState(false);
  const timerRef = useRef(null);

  const show = () => {
    if (!content) return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setOpen(true);
    }, delay);
  };

  const hide = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setOpen(false);
  };

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  return (
    <div
      className={fullWidth ? "relative w-full" : "relative inline-flex"}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      {open && content && (
        <div
          className="pointer-events-none absolute bottom-full left-1/2 z-[120] mb-2 w-64 -translate-x-1/2 rounded-xl border px-3 py-2 text-[11px] leading-5 shadow-2xl"
          style={{
            borderColor: "rgba(125, 211, 252, 0.28)",
            background: "rgba(8, 15, 31, 0.96)",
            color: "#d8f0ff",
            backdropFilter: "blur(10px)",
          }}
        >
          {content}
        </div>
      )}
    </div>
  );
}

function renderAuthoredSimElement(element, C, isSelected, onSelect, onDoubleSelect) {
  const common = {
    onClick: (event) => {
      event.stopPropagation();
      onSelect?.(element.id);
    },
    onDoubleClick: (event) => {
      event.stopPropagation();
      onDoubleSelect?.(element.id);
    },
    style: { cursor: "pointer" },
  };
  const highlight = isSelected ? { stroke: C.amber, strokeWidth: 3 } : {};

  if (element.type === "line") {
    if (element.role === "spring") {
      return (
        <polyline
          key={element.id}
          points={buildSpringPolyline(Number(element.x1), Number(element.y1), Number(element.x2), Number(element.y2))}
          fill="none"
          stroke={isSelected ? C.amber : C.teal}
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
          {...common}
        />
      );
    }
    return (
      <line
        key={element.id}
        x1={element.x1}
        y1={element.y1}
        x2={element.x2}
        y2={element.y2}
        stroke={isSelected ? C.amber : element.stroke || C.blue}
        strokeWidth={element.role === "rod" ? 6 : 4}
        strokeLinecap="round"
        {...common}
      />
    );
  }

  if (element.type === "rect") {
    return (
      <rect
        key={element.id}
        x={element.x}
        y={element.y}
        width={element.width}
        height={element.height}
        rx={element.role === "mass" ? 14 : 8}
        fill={element.fill || C.blue}
        opacity={0.88}
        {...highlight}
        {...common}
      />
    );
  }

  if (element.type === "circle") {
    return (
      <circle
        key={element.id}
        cx={element.cx}
        cy={element.cy}
        r={element.r}
        fill={element.fill || C.teal}
        opacity={0.9}
        {...highlight}
        {...common}
      />
    );
  }

  if (element.type === "polygon") {
    const points = [];
    for (let index = 0; index < element.points.length; index += 2) {
      points.push(`${element.points[index]},${element.points[index + 1]}`);
    }
    return (
      <polygon
        key={element.id}
        points={points.join(" ")}
        fill={element.fill || C.teal}
        fillOpacity={0.2}
        stroke={isSelected ? C.amber : element.stroke || C.teal}
        strokeWidth={isSelected ? 3 : 2}
        {...common}
      />
    );
  }

  if (element.type === "force") {
    const dx = Number(element.x2) - Number(element.x1);
    const dy = Number(element.y2) - Number(element.y1);
    const length = Math.hypot(dx, dy) || 1;
    const ux = dx / length;
    const uy = dy / length;
    const arrow = 14;
    const px = -uy;
    const py = ux;
    const tipX = Number(element.x2);
    const tipY = Number(element.y2);
    const baseX = tipX - ux * arrow;
    const baseY = tipY - uy * arrow;
    const color = isSelected ? C.amber : element.stroke || C.red;
    return (
      <g key={element.id} {...common}>
        <line x1={element.x1} y1={element.y1} x2={tipX} y2={tipY} stroke={color} strokeWidth={4} strokeLinecap="round" />
        <polygon
          points={`${tipX},${tipY} ${baseX + px * 6},${baseY + py * 6} ${baseX - px * 6},${baseY - py * 6}`}
          fill={color}
        />
        <text x={baseX + px * 10} y={baseY + py * 10} fill={color} fontSize="12" fontWeight="700">
          {element.label || "F"} {Number(element.magnitude || length).toFixed(0)}
        </text>
      </g>
    );
  }

  if (element.type === "support") {
    const size = Number(element.size || 26);
    const x = Number(element.x);
    const y = Number(element.y);
    const color = isSelected ? C.amber : element.fill || C.amber;
    return (
      <g key={element.id} {...common}>
        <polygon points={`${x},${y} ${x - size / 2},${y + size} ${x + size / 2},${y + size}`} fill={color} fillOpacity="0.3" stroke={color} strokeWidth={2} />
        <line x1={x - size / 2 - 8} y1={y + size} x2={x + size / 2 + 8} y2={y + size} stroke={color} strokeWidth={3} />
      </g>
    );
  }

  if (element.type === "moment") {
    const radius = Number(element.radius || 32);
    const x = Number(element.x);
    const y = Number(element.y);
    const color = isSelected ? C.amber : element.stroke || C.purple;
    const d = `M ${x - radius} ${y} A ${radius} ${radius} 0 1 1 ${x + radius * 0.6} ${y - radius * 0.78}`;
    return (
      <g key={element.id} {...common}>
        <path d={d} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" />
        <polygon points={`${x + radius * 0.6},${y - radius * 0.78} ${x + radius * 0.2},${y - radius * 0.72} ${x + radius * 0.42},${y - radius * 0.38}`} fill={color} />
        <text x={x + radius + 4} y={y - radius + 4} fill={color} fontSize="12" fontWeight="700">
          {element.label || "M"} {Number(element.magnitude || 0).toFixed(0)}
        </text>
      </g>
    );
  }

  if (element.type === "dimension") {
    const x1 = Number(element.x1);
    const y1 = Number(element.y1);
    const x2 = Number(element.x2);
    const y2 = Number(element.y2);
    const offset = Number(element.offset || 16);
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length;
    const ny = dx / length;
    const sx1 = x1 + nx * offset;
    const sy1 = y1 + ny * offset;
    const sx2 = x2 + nx * offset;
    const sy2 = y2 + ny * offset;
    const color = isSelected ? C.amber : element.stroke || C.muted;
    return (
      <g key={element.id} {...common}>
        <line x1={x1} y1={y1} x2={sx1} y2={sy1} stroke={color} strokeWidth={2} />
        <line x1={x2} y1={y2} x2={sx2} y2={sy2} stroke={color} strokeWidth={2} />
        <line x1={sx1} y1={sy1} x2={sx2} y2={sy2} stroke={color} strokeWidth={2} />
        <text x={(sx1 + sx2) / 2 + nx * 14} y={(sy1 + sy2) / 2 + ny * 14} fill={color} fontSize="12" fontWeight="700" textAnchor="middle" dominantBaseline="middle">
          {element.label ? element.label : `L ${length.toFixed(1)}`}
        </text>
      </g>
    );
  }

  return (
    <circle
      key={element.id}
      cx={element.x}
      cy={element.y}
      r={isSelected ? 9 : 7}
      fill={element.fill || C.amber}
      stroke={isSelected ? C.text : C.surface}
      strokeWidth={2}
      {...common}
    />
  );
}

function buildSimulationScene(activeSimulation, workspaceItems, C, authoredElements = []) {
  if (!activeSimulation?.id) return null;
  const hasAuthoredScene = authoredElements.length > 0;

  if (activeSimulation.id === "pendulum-lab") {
    const L = Math.max(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "L", 1.2), 1.2), 0.2);
    const bobX = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "x", 0), 0);
    const bobY = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "y", -L), -L);
    const scale = 135 / Math.max(L, 1);
    const pivotX = 170;
    const pivotY = 92;
    const viewX = pivotX + bobX * scale;
    const viewY = pivotY + Math.abs(bobY) * scale;

    return {
      title: "Pendulum scene",
      note: "Figure output still available in the script workspace.",
      width: 520,
      height: 320,
      defs: [
        {
          type: "linearGradient",
          id: "pendulum-glow",
          x1: "0%",
          x2: "100%",
          stops: [
            { offset: "0%", color: C.blue, opacity: "0.25" },
            { offset: "100%", color: C.teal, opacity: "0.5" },
          ],
        },
      ],
      shapes: [
        { type: "rect", x: 0, y: 0, width: 520, height: 320, fill: C.surface3 },
        { type: "line", x1: 60, y1: 260, x2: 460, y2: 260, stroke: C.border, strokeWidth: 2 },
        ...(!hasAuthoredScene ? [
          { type: "line", x1: pivotX, y1: pivotY, x2: viewX, y2: viewY, stroke: "url(#pendulum-glow)", strokeWidth: 5 },
          { type: "circle", cx: pivotX, cy: pivotY, r: 8, fill: C.text },
          { type: "circle", cx: viewX, cy: viewY, r: 24, fill: C.blue, opacity: 0.9 },
          { type: "circle", cx: viewX, cy: viewY, r: 34, fill: C.blue, opacity: 0.12 },
        ] : []),
        {
          type: "path",
          // the swing: an arc of the rod's length around the pivot, out to the release angle
          d: (() => {
            const radius = Math.hypot(viewX - pivotX, viewY - pivotY) || L * scale;
            const theta0 = Math.min(Math.abs(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "theta0", 0.75), 0.75)), 1.5);
            const dx = radius * Math.sin(theta0);
            const dy = radius * Math.cos(theta0);
            return `M ${pivotX - dx} ${pivotY + dy} A ${radius} ${radius} 0 0 0 ${pivotX + dx} ${pivotY + dy}`;
          })(),
          fill: "none",
          stroke: C.border,
          strokeDasharray: "8 8",
        },
        { type: "text", x: 28, y: 34, fill: C.muted, fontSize: 14, text: "Pivot and bob geometry" },
        {
          type: "text",
          x: 28,
          y: 56,
          fill: C.hint,
          fontSize: 12,
          text: hasAuthoredScene
            ? "Editable pendulum scene active. Select a part, pick a point, then Mate or replace it."
            : "This panel is meant to feel like a scene viewport, not just a graph.",
        },
      ],
    };
  }

  if (activeSimulation.id === "spring-mass-lab") {
    const x = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "x", 0), 0);
    const amplitude = Math.max(Math.abs(x), 0.2);
    const massX = 290 + x * 72;
    const springPoints = Array.from({ length: 9 }, (_, index) => {
      const t = index / 8;
      const px = 70 + t * (massX - 100);
      const py = 170 + (index % 2 === 0 ? -22 : 22);
      return `${px},${index === 0 || index === 8 ? 170 : py}`;
    }).join(" ");

    return {
      title: "Spring-mass scene",
      width: 520,
      height: 320,
      shapes: [
        { type: "rect", x: 0, y: 0, width: 520, height: 320, fill: C.surface3 },
        ...(!hasAuthoredScene ? [
          { type: "rect", x: 45, y: 120, width: 18, height: 100, rx: 4, fill: C.border },
          { type: "line", x1: 63, y1: 170, x2: 100, y2: 170, stroke: C.border, strokeWidth: 4 },
          {
            type: "polyline",
            points: springPoints,
            fill: "none",
            stroke: C.teal,
            strokeWidth: 5,
            strokeLinejoin: "round",
            strokeLinecap: "round",
          },
          { type: "rect", x: massX, y: 132, width: 86, height: 76, rx: 18, fill: C.blue, opacity: 0.92 },
          { type: "rect", x: massX, y: 132, width: 86, height: 76, rx: 18, fill: "none", stroke: C.surface, strokeWidth: 2, opacity: 0.3 },
        ] : []),
        { type: "line", x1: 36, y1: 246, x2: 484, y2: 246, stroke: C.border, strokeWidth: 2 },
        { type: "text", x: 28, y: 34, fill: C.muted, fontSize: 14, text: `Mass displacement: ${amplitude.toFixed(3)}` },
        {
          type: "text",
          x: 28,
          y: 56,
          fill: C.hint,
          fontSize: 12,
          text: hasAuthoredScene
            ? "Editable spring-mass scene active. Select the wall, spring, or mass to modify or replace it."
            : "The center viewport is becoming a model scene instead of just a plot target.",
        },
      ],
    };
  }

  if (activeSimulation.id === "projectile-lab") {
    const width = 520;
    const height = 320;
    const layout = projectileSceneLayout(workspaceItems, width, height);
    const { markerX, markerY } = layout;

    return {
      title: "Projectile scene",
      width,
      height,
      shapes: [
        { type: "rect", x: 0, y: 0, width, height, fill: C.surface3 },
        ...(!hasAuthoredScene ? [
          { type: "line", ...layout.ground, stroke: C.border, strokeWidth: 2 },
          { type: "line", ...layout.axis, stroke: C.border, strokeWidth: 2 },
        ] : []),
        ...(layout.arc ? [{ type: "path", d: layout.arc, fill: "none", stroke: C.teal, strokeWidth: 2, strokeDasharray: "6 6", opacity: 0.55 }] : []),
        ...(layout.trail ? [{ type: "path", d: layout.trail, fill: "none", stroke: C.teal, strokeWidth: 5, strokeLinecap: "round" }] : []),
        ...(!hasAuthoredScene ? [
          { type: "circle", cx: markerX, cy: markerY, r: 10, fill: C.blue },
          { type: "circle", cx: markerX, cy: markerY, r: 18, fill: C.blue, opacity: 0.16 },
        ] : []),
        { type: "text", x: 28, y: 34, fill: C.muted, fontSize: 14, text: "Trajectory viewport with live projectile marker" },
        {
          type: "text",
          x: 28,
          y: 56,
          fill: C.hint,
          fontSize: 12,
          text: hasAuthoredScene
            ? "Editable projectile scene active. Select the projectile or ground, then modify, mate, or replace it."
            : "The graph still matters, but the center panel should read as a simulation scene first.",
        },
      ],
    };
  }

  if (activeSimulation.id === "merchant-lab") {
    const Fc = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "Fc", 180), 180);
    const Ft = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "Ft", 90), 90);
    const R = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "R", Math.hypot(Fc, Ft)), Math.hypot(Fc, Ft));
    const scale = 0.65;
    const originX = 170;
    const originY = 190;
    const radius = Math.max(R * scale, 12);

    return {
      title: "Merchant cutting-force scene",
      width: 520,
      height: 320,
      shapes: [
        { type: "rect", x: 0, y: 0, width: 520, height: 320, fill: C.surface3 },
        { type: "circle", cx: originX, cy: originY, r: radius, fill: "none", stroke: C.border, strokeWidth: 2, opacity: 0.8 },
        ...(!hasAuthoredScene ? [
          { type: "polygon", points: "90,90 158,90 122,152", fill: C.border, stroke: C.blue, strokeWidth: 2, fillOpacity: 0.2 },
          { type: "polygon", points: "158,88 230,66 246,96 176,116", fill: C.teal, stroke: C.teal, strokeWidth: 2, fillOpacity: 0.16 },
        ] : []),
        { type: "text", x: 28, y: 34, fill: C.muted, fontSize: 14, text: "Merchant circle and cutting-force decomposition" },
        {
          type: "text",
          x: 28,
          y: 56,
          fill: C.hint,
          fontSize: 12,
          text: hasAuthoredScene
            ? "Editable cutting-force scene active. Select tool, chip, or force vectors and modify them directly."
            : "Useful for cutting mechanics, tool loads, and the bridge toward machining simulations.",
        },
      ],
    };
  }

  if (activeSimulation.id === "beam-lab") {
    const xs = getWorkspaceItemValue(workspaceItems, "x", []);
    const ys = getWorkspaceItemValue(workspaceItems, "y", []);
    const F = Math.max(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "F", 320), 320), 0);
    const delta = Math.abs(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "delta", 0.01), 0.01));
    const sigma = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "sigma", 0), 0);
    const strain = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "strain", 0), 0);
    const width = 520;
    const height = 320;
    const path = buildPolylinePath(xs, ys, width - 120, 120, 0);
    const beamPath = path ? offsetPath(path, 94, 112) : null;
    const tipX = 430;
    const tipY = 156 + Math.min(80, Math.max(6, delta * 3200));

    return {
      title: "Beam / cantilever scene",
      width,
      height,
      shapes: [
        { type: "rect", x: 0, y: 0, width, height, fill: C.surface3 },
        ...(!authoredElements.length ? [
          { type: "rect", x: 48, y: 108, width: 28, height: 116, rx: 4, fill: C.border },
          { type: "support", x: 90, y: 156, size: 18, fill: C.amber },
          { type: "line", x1: 74, y1: 156, x2: 430, y2: 156, stroke: C.border, strokeWidth: 2, strokeDasharray: "8 8" },
          ...(beamPath ? [{ type: "path", d: beamPath, fill: "none", stroke: C.blue, strokeWidth: 6, strokeLinecap: "round" }] : []),
          { type: "line", x1: tipX, y1: tipY - 46, x2: tipX, y2: tipY + 18, stroke: C.red, strokeWidth: 4 },
          { type: "polygon", points: `${tipX - 8},${tipY + 4} ${tipX + 8},${tipY + 4} ${tipX},${tipY + 20}`, fill: C.red, stroke: C.red, strokeWidth: 2 },
          { type: "line", x1: 90, y1: 250, x2: 430, y2: 250, stroke: C.hint, strokeWidth: 2 },
        ] : []),
        { type: "text", x: 28, y: 30, fill: C.muted, fontSize: 14, text: `Tip deflection: ${delta.toExponential(2)} m` },
        { type: "text", x: 28, y: 52, fill: C.hint, fontSize: 12, text: `Stress ${sigma.toExponential(2)} Pa • Strain ${strain.toExponential(2)}` },
        {
          type: "text",
          x: 28,
          y: 74,
          fill: C.hint,
          fontSize: 12,
          text: authoredElements.length
            ? "Editable scene active. Select a part, then use Mate or ScratchPad replacement."
            : "A first engineering workbench: support, member, load, section, and response.",
        },
        ...(!authoredElements.length ? [{ type: "text", x: tipX - 18, y: tipY - 54, fill: C.red, fontSize: 12, text: `F ${F.toFixed(0)} N` }] : []),
      ],
    };
  }

  if (activeSimulation.id === "chatter-lab") {
    const f_n = Math.abs(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "f_n", 480), 480));
    const toothHz = Math.abs(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "tooth_hz", 800), 800));
    const delta = Math.abs(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "delta", 0.0002), 0.0002));
    const ratio = Math.abs(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "chatter_ratio", 1.2), 1.2));
    const tipX = 362;
    const baseY = 160;
    const tipY = baseY + Math.min(42, Math.max(2, delta * 18000));
    return {
      title: "Natural frequency / chatter scene",
      width: 520,
      height: 320,
      shapes: [
        { type: "rect", x: 0, y: 0, width: 520, height: 320, fill: C.surface3 },
        ...(!hasAuthoredScene ? [
          { type: "rect", x: 54, y: 102, width: 36, height: 104, rx: 8, fill: C.border },
          { type: "line", x1: 96, y1: baseY, x2: tipX, y2: tipY, stroke: C.blue, strokeWidth: 6, strokeLinecap: "round" },
          { type: "circle", cx: tipX, cy: tipY, r: 14, fill: C.teal, opacity: 0.92 },
          { type: "line", x1: 408, y1: 78, x2: 408, y2: 222, stroke: C.border, strokeWidth: 1.5, strokeDasharray: "6 6" },
          { type: "line", x1: 84, y1: 250, x2: 448, y2: 250, stroke: C.border, strokeWidth: 2 },
        ] : []),
        { type: "text", x: 28, y: 34, fill: C.muted, fontSize: 14, text: `Natural ${f_n.toFixed(0)} Hz • Tooth-pass ${toothHz.toFixed(0)} Hz` },
        { type: "text", x: 28, y: 56, fill: ratio > 0.85 && ratio < 1.15 ? C.red : C.hint, fontSize: 12, text: ratio > 0.85 && ratio < 1.15 ? "Warning: excitation is near the natural frequency band." : `Chatter ratio: ${ratio.toFixed(2)}` },
      ],
    };
  }

  return null;
}

function SimulationSceneRenderer({
  scene,
  C,
  showFigureNote = false,
  authoredElements = [],
  selectedElementId = "",
  selectedAttachmentId = "",
  mateSource = null,
  onSelectElement,
  onDoubleSelectElement,
  onSelectAttachment,
  onCompleteMate,
  onClearSelection,
  onDragAttachment,
}) {
  if (!scene) return null;
  const svgRef = useRef(null);
  const dragRef = useRef(null);
  const [camera, setCamera] = useState({ x: 0, y: 0, scale: 1 });
  const panRef = useRef(null);

  const screenToWorld = useCallback((clientX, clientY) => {
    if (!svgRef.current) return null;
    const svg = svgRef.current;
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const local = point.matrixTransform(ctm.inverse());
    return {
      x: (local.x - camera.x) / camera.scale,
      y: (local.y - camera.y) / camera.scale,
    };
  }, [camera]);

  useEffect(() => {
    const handleMove = (event) => {
      if (dragRef.current && typeof onDragAttachment === "function") {
        const world = screenToWorld(event.clientX, event.clientY);
        if (!world) return;
        onDragAttachment(dragRef.current, world.x, world.y);
        return;
      }
      if (panRef.current) {
        const dx = event.clientX - panRef.current.x;
        const dy = event.clientY - panRef.current.y;
        panRef.current = { x: event.clientX, y: event.clientY };
        setCamera((current) => ({ ...current, x: current.x + dx, y: current.y + dy }));
      }
    };

    const handleUp = () => {
      dragRef.current = null;
      panRef.current = null;
    };

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
    };
  }, [onDragAttachment, screenToWorld]);

  const renderShape = (shape, index) => {
    const { type, text, ...rest } = shape;
    if (type === "text") {
      const fontSize = Number(rest.fontSize) || 12;
      const x = Number(rest.x) || 0;
      const lines = wrapSceneText(text, scene.width - x - 12, fontSize);
      return (
        <text key={`${type}-${index}`} {...rest}>
          {lines.length <= 1 ? text : lines.map((line, lineIndex) => (
            <tspan key={lineIndex} x={x} dy={lineIndex === 0 ? 0 : fontSize * 1.25}>{line}</tspan>
          ))}
        </text>
      );
    }
    if (type === "line") return <line key={`${type}-${index}`} {...rest} />;
    if (type === "circle") return <circle key={`${type}-${index}`} {...rest} />;
    if (type === "rect") return <rect key={`${type}-${index}`} {...rest} />;
    if (type === "path") return <path key={`${type}-${index}`} {...rest} />;
    if (type === "polyline") return <polyline key={`${type}-${index}`} {...rest} />;
    if (type === "polygon") return <polygon key={`${type}-${index}`} {...rest} />;
    return null;
  };

  return (
    <div className="flex h-full min-h-[420px] flex-col rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
            Model viewport
          </div>
          <div className="mt-1 text-sm font-semibold">{scene.title}</div>
        </div>
        {showFigureNote && scene.note && (
          <div className="text-[11px]" style={{ color: C.muted }}>
            {scene.note}
          </div>
        )}
      </div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${scene.width} ${scene.height}`}
        className="min-h-0 flex-1 rounded-2xl"
        style={{ background: C.surface3 }}
        onClick={() => onClearSelection?.()}
        onWheel={(event) => {
          event.preventDefault();
          const factor = event.deltaY < 0 ? 1.08 : 0.92;
          setCamera((current) => ({
            ...current,
            scale: Math.min(4, Math.max(0.35, current.scale * factor)),
          }));
        }}
        onMouseDown={(event) => {
          if (event.target === svgRef.current) {
            panRef.current = { x: event.clientX, y: event.clientY };
          }
        }}
      >
        {Array.isArray(scene.defs) && scene.defs.length > 0 && (
          <defs>
            {scene.defs.map((def, index) => {
              if (def.type === "linearGradient") {
                return (
                  <linearGradient key={`def-${index}`} id={def.id} x1={def.x1} x2={def.x2} y1={def.y1} y2={def.y2}>
                    {def.stops?.map((stop, stopIndex) => (
                      <stop
                        key={`stop-${stopIndex}`}
                        offset={stop.offset}
                        stopColor={stop.color}
                        stopOpacity={stop.opacity}
                      />
                    ))}
                  </linearGradient>
                );
              }
              return null;
            })}
          </defs>
        )}
        <g transform={`translate(${camera.x} ${camera.y}) scale(${camera.scale})`}>
          {scene.shapes.map(renderShape)}
          {authoredElements.map((element) =>
            renderAuthoredSimElement(element, C, element.id === selectedElementId, onSelectElement, onDoubleSelectElement),
          )}
          {authoredElements.flatMap((element) => {
            const isSelectedElement = element.id === selectedElementId;
            const isMateTargetElement = Boolean(mateSource) && element.id !== mateSource.elementId;
            if (!isSelectedElement && !isMateTargetElement) return [];
            return getSimElementAttachmentPoints(element).map((point) => {
              const active = point.id === selectedAttachmentId;
              const isMateSourcePoint = mateSource?.elementId === element.id && mateSource?.attachmentId === point.id;
              const isMateTargetPoint = Boolean(mateSource) && element.id !== mateSource.elementId;
              return (
                <g
                  key={point.id}
                  onClick={(event) => {
                    event.stopPropagation();
                    if (isMateTargetPoint) {
                      onCompleteMate?.(element.id, point.id);
                      return;
                    }
                    onSelectAttachment?.(point.id);
                  }}
                  onMouseDown={(event) => {
                    if (isMateTargetPoint) return;
                    event.stopPropagation();
                    dragRef.current = point.id;
                    onSelectAttachment?.(point.id);
                  }}
                  style={{ cursor: isMateTargetPoint ? "copy" : "pointer" }}
                >
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={isMateSourcePoint ? 8 : active ? 7 : 5}
                    fill={isMateSourcePoint ? C.teal : active ? C.amber : isMateTargetPoint ? C.surface2 : C.surface}
                    stroke={isMateSourcePoint ? C.text : active ? C.text : isMateTargetPoint ? C.teal : C.blue}
                    strokeWidth={2}
                  />
                </g>
              );
            });
          })}
        </g>
      </svg>
      <div className="mt-3 flex items-center justify-between gap-3 text-[11px]" style={{ color: C.muted }}>
        <span>Drag empty space to pan. Mouse wheel to zoom.</span>
        <button
          type="button"
          onClick={() => setCamera({ x: 0, y: 0, scale: 1 })}
          className="rounded-lg border px-2.5 py-1 font-semibold"
          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
        >
          Reset View
        </button>
      </div>
    </div>
  );
}

function OpenMatSimulationViewport({
  activeSimulation,
  workspaceItems,
  figureJson,
  surfaceConfig,
  plotKind,
  setPlotKind,
  C,
  openGrapher,
  authoredElements = [],
  selectedElementId = "",
  selectedAttachmentId = "",
  mateSource = null,
  onSelectElement,
  onDoubleSelectElement,
  onSelectAttachment,
  onCompleteMate,
  onClearSelection,
  onDragAttachment,
}) {
  if (plotKind === "3d" && surfaceConfig) {
    return (
      <div className="flex h-full min-h-[420px] flex-col">
        <div className="mb-3 flex items-center justify-between gap-3 text-xs" style={{ color: C.muted }}>
          <div>Embedded 3D simulation viewport</div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlotKind("2d")}
              className="rounded-lg border px-2.5 py-1.5 font-semibold"
              style={{ borderColor: C.border, background: C.surface2, color: C.text }}
            >
              Show 2D
            </button>
            <button
              type="button"
              onClick={() => openGrapher(surfaceConfig)}
              className="rounded-lg border px-2.5 py-1.5 font-semibold"
              style={{ borderColor: C.border, background: C.surface2, color: C.text }}
            >
              Open Separate 3D
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden rounded-2xl border" style={{ borderColor: C.border }}>
          <OpenMatGrapher3D
            embedded
            isOpen
            launchConfig={surfaceConfig}
            onClose={() => setPlotKind("2d")}
            onSwitchTo2D={() => setPlotKind("2d")}
            onSwitchToJSX={() => openGrapher({ mode: "pro" })}
          />
        </div>
      </div>
    );
  }

  const scene = buildSimulationScene(activeSimulation, workspaceItems, C, authoredElements);
  if (scene) {
    return (
      <SimulationSceneRenderer
        scene={scene}
        C={C}
        showFigureNote={Boolean(figureJson)}
        authoredElements={authoredElements}
        selectedElementId={selectedElementId}
        selectedAttachmentId={selectedAttachmentId}
        mateSource={mateSource}
        onSelectElement={onSelectElement}
        onDoubleSelectElement={onDoubleSelectElement}
        onSelectAttachment={onSelectAttachment}
        onCompleteMate={onCompleteMate}
        onClearSelection={onClearSelection}
        onDragAttachment={onDragAttachment}
      />
    );
  }

  if (figureJson) {
    return (
      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
        {renderOpenMatFigure(figureJson, C, 280)}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-[420px] items-center justify-center rounded-2xl border p-8 text-center" style={{ borderColor: C.border, background: C.surface }}>
      <div>
        <div className="text-sm font-semibold">Simulation viewport ready</div>
        <div className="mt-2 text-xs leading-6" style={{ color: C.muted }}>
          Load a guided lab and run it to populate the model scene, controls, and result panels.
        </div>
      </div>
    </div>
  );
}

function parseOpenMatHelpSections(helpText) {
  const sections = [];
  let current = null;
  String(helpText || "").split(/\r?\n/).forEach((rawLine) => {
    const line = rawLine.trim();
    if (!line || /^=+$/.test(line) || line.startsWith("OpenMAT —")) return;
    if (/^[A-Z][A-Z &()/-]+$/.test(line)) {
      current = { title: line, lines: [] };
      sections.push(current);
      return;
    }
    if (current) current.lines.push(line);
  });
  return sections;
}

const OPENMAT_HELP_SECTIONS = parseOpenMatHelpSections(OPENMAT_ENGINE_HELP);

function getOpenMatExampleLearningMeta(example) {
  const code = String(example?.code || "");
  const lower = code.toLowerCase();
  let category = "MATLAB Foundations";
  if (/slider\(|animate\(/.test(lower)) category = "Interactive Models";
  else if (/surf\(|mesh\(|plot3\(|scatter3\(/.test(lower)) category = "3D & Surfaces";
  else if (/\\|eig\(|svd\(|qr\(|lu\(|rref\(|rank\(|null\(|orth\(|sym2poly\(|\bbasis\b/.test(code)) category = "Linear Algebra";
  else if (/\b(function|for|while|if)\b/.test(lower)) category = "Programming";
  else if (/mean\(|median\(|std\(|hist\(|randn\(|polyfit\(/.test(lower)) category = "Data & Statistics";
  else if (/plot\(|scatter\(|bar\(|stem\(|area\(|subplot\(/.test(lower)) category = "Plots & Figures";

  const conceptRules = [
    [/linspace|logspace|:\s*[-\d.]/i, "vectors and ranges"],
    [/\[[\s\S]*?;[\s\S]*?\]/, "matrices"],
    [/\.\*|\.\/|\.\^/, "element-wise operations"],
    [/\\/, "linear systems"],
    [/eig\(/i, "eigenvalues"],
    [/svd\(/i, "singular value decomposition"],
    [/qr\(|lu\(/i, "matrix factorization"],
    [/function\s|@\(/i, "custom functions"],
    [/\bfor\b|\bwhile\b/i, "loops"],
    [/\bif\b|\belse\b/i, "decisions"],
    [/plot\(|scatter\(|bar\(|stem\(|area\(/i, "2D plotting"],
    [/subplot\(/i, "subplot layouts"],
    [/surf\(|mesh\(/i, "3D surfaces"],
    [/plot3\(|scatter3\(/i, "3D paths and points"],
    [/slider\(/i, "interactive inputs"],
    [/animate\(/i, "animation"],
    [/fprintf\(|sprintf\(|disp\(/i, "formatted output"],
  ];
  const concepts = conceptRules.filter(([pattern]) => pattern.test(code)).map(([, label]) => label).slice(0, 6);
  const level = /slider\(|animate\(|surf\(|mesh\(|plot3\(|scatter3\(|function\s|\bfor\b|\bwhile\b|svd\(|eig\(/i.test(code)
    ? "Intermediate"
    : "Beginner";

  const lines = code.replace(/\s+$/, "").split("\n");
  const groups = [];
  let start = 0;
  for (let index = 0; index <= lines.length; index += 1) {
    if (index < lines.length && lines[index].trim()) continue;
    if (index > start) groups.push({ start: start + 1, end: index, lines: lines.slice(start, index) });
    start = index + 1;
  }
  const explainGroup = (group) => {
    const text = group.lines.join("\n");
    if (/slider\(|animate\(/i.test(text)) return { title: "Create learner-controlled inputs", detail: "These OpenMAT controls turn named values into sliders or animation parameters. Every change reruns the same script, so the math remains visible and editable." };
    if (/meshgrid\(/i.test(text)) return { title: "Build a coordinate grid", detail: "meshgrid turns two one-dimensional ranges into X and Y coordinate matrices. The formula can then calculate one height Z for every point on that grid." };
    if (/surf\(|mesh\(/i.test(text)) return { title: "Render the surface", detail: "The X, Y, and Z matrices become a three-dimensional surface. Titles, labels, color maps, and view commands describe how the result should be presented." };
    if (/plot3\(|scatter3\(/i.test(text)) return { title: "Send three coordinates to the viewport", detail: "Each position needs matching x, y, and z values. OpenMAT connects them as a path with plot3 or displays them as independent points with scatter3." };
    if (/subplot\(/i.test(text)) return { title: "Choose a subplot", detail: "subplot divides the figure into a row-by-column grid and makes one cell active. The following plot and label commands belong to that cell." };
    if (/plot\(|scatter\(|bar\(|stem\(|area\(|hist\(/i.test(text)) return { title: "Turn the values into a figure", detail: "The plotting command maps calculated values to visual marks. The surrounding title, label, legend, and grid commands make the result readable." };
    if (/\\/.test(text)) return { title: "Solve the linear system", detail: "MATLAB's backslash operator solves A·x = b directly. It is usually clearer and numerically safer than explicitly calculating inv(A) * b." };
    if (/eig\(|svd\(|qr\(|lu\(|rref\(/i.test(text)) return { title: "Inspect the matrix structure", detail: "This decomposition rewrites the matrix into parts that expose directions, scale, rank, or factors. Multiple outputs capture each part for inspection." };
    if (/^\s*function\b|@\(/im.test(text)) return { title: "Define reusable behavior", detail: "A function gives a calculation a name and separates its inputs from its outputs. Calls later in the script reuse the same logic with new values." };
    if (/\bfor\b|\bwhile\b/i.test(text)) return { title: "Repeat the calculation", detail: "The loop updates values one step at a time. Preallocated arrays store each step so the complete result can be plotted or analyzed afterward." };
    if (/\bif\b|\belse\b/i.test(text)) return { title: "Choose a path", detail: "The condition is evaluated as true or false, and only the matching branch runs. This is how a numeric script responds to different cases." };
    if (/fprintf\(|sprintf\(|disp\(/i.test(text)) return { title: "Explain the result in the Console", detail: "Display functions make intermediate values and conclusions visible. fprintf and sprintf also let the script control labels, decimal precision, and line breaks." };
    if (/title\(|xlabel\(|ylabel\(|legend\(|grid\s/i.test(text)) return { title: "Make the output readable", detail: "These commands add the context a learner needs to interpret the figure: what each axis measures, what each series means, and where values fall on the grid." };
    return { title: "Prepare and calculate the data", detail: "Assignments name the inputs and intermediate results. Read each expression from right to left: OpenMAT calculates the right side, then stores it under the name on the left." };
  };
  const walkthrough = groups.map((group) => ({ ...group, ...explainGroup(group) }));
  const coreIdea = category === "Linear Algebra"
    ? "Translate a matrix problem into named arrays, apply the matching matrix operation, and inspect the result instead of treating the calculation as a black box."
    : category === "3D & Surfaces"
      ? "Build coordinates from ordinary vectors and matrices, then let the 3D viewport reveal the geometry those numbers describe."
      : category === "Interactive Models"
        ? "Keep the model in one readable script and expose only the inputs a learner should experiment with."
        : category === "Programming"
          ? "Use control flow and functions to express a repeatable numerical method, while keeping its intermediate values available for inspection."
          : category === "Data & Statistics"
            ? "Turn raw observations into summaries and plots so patterns and uncertainty can be seen together."
            : "Calculate a small set of values, plot them, and label the result so the code and the figure tell the same story.";
  return { category, concepts, level, coreIdea, walkthrough };
}

function OpenMatExampleLibraryModal({ examples, initialExampleId, C, onClose, onLoadExample }) {
  const [selectedId, setSelectedId] = useState(initialExampleId || examples[0]?.id || "");
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const closeRef = useRef(null);
  const selected = examples.find((example) => example.id === selectedId) || examples[0];
  const learning = useMemo(() => getOpenMatExampleLearningMeta(selected), [selected]);
  const preview = useMemo(() => {
    if (!selected) return { error: "No example selected." };
    try {
      return executeScript(selected.code);
    } catch (error) {
      return { error: error.message };
    }
  }, [selected]);
  const categorized = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const groups = new Map();
    examples.forEach((example) => {
      const meta = getOpenMatExampleLearningMeta(example);
      if (needle && ![example.label, example.description, meta.category, meta.level, ...meta.concepts].join(" ").toLowerCase().includes(needle)) return;
      if (!groups.has(meta.category)) groups.set(meta.category, []);
      groups.get(meta.category).push({ ...example, learning: meta });
    });
    return [...groups.entries()].map(([category, items]) => ({ category, items }));
  }, [examples, query]);

  useEffect(() => {
    closeRef.current?.focus();
    const handleKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);
  useEffect(() => setCopied(false), [selectedId]);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(selected.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  if (!selected) return null;
  return (
    <div className="fixed inset-0 z-[140] flex items-center justify-center bg-slate-950/80 p-2 backdrop-blur-sm sm:p-4" role="dialog" aria-modal="true" aria-labelledby="openmat-example-library-title" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="flex h-full max-h-[95vh] w-full max-w-[1760px] flex-col overflow-hidden rounded-2xl border shadow-2xl" style={{ borderColor: C.border, background: C.surface3, color: C.text }}>
        <header className="flex shrink-0 items-center gap-3 border-b px-4 py-3 sm:px-5" style={{ borderColor: C.border }}>
          <BookOpen className="h-5 w-5 shrink-0" style={{ color: C.blue }} />
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: C.hint }}>OpenMAT example library</div>
            <h2 id="openmat-example-library-title" className="truncate text-base font-semibold sm:text-lg">Read the explanation, inspect the code, then see its real output</h2>
          </div>
          <div className="hidden rounded-full border px-3 py-1 text-xs sm:block" style={{ borderColor: C.border, color: C.muted }}>{examples.length} working examples</div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close example library" className="rounded-lg border p-2" style={{ borderColor: C.border, background: C.surface2 }}><X className="h-4 w-4" /></button>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[250px_minmax(400px,1.1fr)_minmax(360px,0.9fr)] lg:overflow-hidden">
          <aside className="max-h-72 overflow-y-auto border-b lg:max-h-none lg:border-b-0 lg:border-r" style={{ borderColor: C.border, background: C.surface2 }}>
            <div className="sticky top-0 z-10 border-b p-3" style={{ borderColor: C.border, background: C.surface2 }}>
              <label className="flex items-center gap-2 rounded-xl border px-3 py-2" style={{ borderColor: C.border, background: C.surface }}>
                <Search className="h-4 w-4" style={{ color: C.muted }} />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search examples…" aria-label="Search OpenMAT examples" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
              </label>
            </div>
            <nav className="p-2.5" aria-label="OpenMAT examples">
              {categorized.map((group) => (
                <section key={group.category} className="mb-4">
                  <div className="mb-1 flex items-center justify-between px-2 text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}><span>{group.category}</span><span>{group.items.length}</span></div>
                  <div className="grid gap-1">
                    {group.items.map((example) => (
                      <button key={example.id} type="button" onClick={() => setSelectedId(example.id)} className="rounded-lg border px-2.5 py-2 text-left" style={{ borderColor: selected.id === example.id ? C.blue : "transparent", background: selected.id === example.id ? C.surface : "transparent" }}>
                        <span className="block truncate text-xs font-semibold">{example.label}</span>
                        <span className="mt-0.5 block text-[10px]" style={{ color: C.muted }}>{example.learning.level}</span>
                      </button>
                    ))}
                  </div>
                </section>
              ))}
              {!categorized.length && <div className="p-4 text-center text-sm" style={{ color: C.muted }}>No examples match “{query}”.</div>}
            </nav>
          </aside>

          <main className="border-b p-4 lg:min-h-0 lg:overflow-y-auto lg:border-b-0 lg:border-r sm:p-5" style={{ borderColor: C.border }}>
            <div className="mx-auto max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ borderColor: C.border, background: C.surface2, color: C.blue }}>{learning.level}</span>
                <span className="text-xs" style={{ color: C.muted }}>{learning.category}</span>
              </div>
              <h3 className="mt-2 text-2xl font-semibold">{selected.label}</h3>
              <p className="mt-2 text-sm leading-6" style={{ color: C.muted }}>{selected.description}</p>
              <section className="mt-4 rounded-xl border p-4" style={{ borderColor: C.border, background: C.surface2 }}>
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: C.blue }}>What this teaches</div>
                <p className="mt-2 text-sm leading-6">{learning.coreIdea}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">{learning.concepts.map((concept) => <span key={concept} className="rounded-md border px-2 py-1 text-[10px]" style={{ borderColor: C.border, background: C.surface }}>{concept}</span>)}</div>
              </section>
              <section className="mt-5">
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: C.purple }}>Code walkthrough</div>
                <div className="mt-2 grid gap-3">
                  {learning.walkthrough.map((step) => (
                    <div key={`${step.start}-${step.end}`} className="overflow-hidden rounded-xl border" style={{ borderColor: C.border, background: C.surface2 }}>
                      <div className="p-3.5"><div className="text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.purple }}>Lines {step.start}{step.end > step.start ? `–${step.end}` : ""}</div><div className="mt-1 text-sm font-semibold">{step.title}</div><p className="mt-1 text-xs leading-5" style={{ color: C.muted }}>{step.detail}</p></div>
                      <pre className="overflow-x-auto border-t bg-slate-950 p-3 text-[11px] leading-5 text-slate-200" style={{ borderColor: C.border }}>{step.lines.map((line, index) => <div key={step.start + index} className="flex"><span className="mr-3 w-5 shrink-0 select-none text-right text-slate-600">{step.start + index}</span><code>{line || " "}</code></div>)}</pre>
                    </div>
                  ))}
                </div>
              </section>
              <section className="mt-5 overflow-hidden rounded-xl border" style={{ borderColor: C.border, background: "#020617" }}>
                <div className="flex items-center justify-between border-b px-3 py-2" style={{ borderColor: C.border }}><span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Complete script</span><button type="button" onClick={copyCode} className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-white" style={{ background: copied ? C.green : C.blue }}>{copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}{copied ? "Copied" : "Copy code"}</button></div>
                <pre className="max-h-80 overflow-auto p-4 text-[12px] leading-5 text-slate-200"><code>{selected.code}</code></pre>
              </section>
            </div>
          </main>

          <section className="flex min-h-[420px] flex-col p-4 lg:min-h-0 sm:p-5" style={{ background: C.surface2 }}>
            <div className="flex items-start justify-between gap-3"><div><div className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: C.green }}>Real OpenMAT output</div><p className="mt-1 text-xs" style={{ color: C.muted }}>This preview runs the selected script through the same engine as the editor.</p></div><button type="button" onClick={() => onLoadExample(selected.id)} className="shrink-0 rounded-lg px-3 py-2 text-xs font-semibold text-white" style={{ background: C.blue }}>Load into editor</button></div>
            <div className="mt-4 min-h-0 flex-1 overflow-auto rounded-xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
              {preview.error ? <div className="rounded-lg border p-3 text-sm" style={{ borderColor: C.red, color: C.red }}>Preview error: {preview.error}</div>
                : preview.plot3DRequest ? <div className="h-[520px] overflow-hidden rounded-lg border" style={{ borderColor: C.border }}><OpenMatGrapher3D embedded isOpen launchConfig={preview.plot3DRequest} /></div>
                  : preview.figureJson ? renderOpenMatFigure(preview.figureJson, C, 240)
                    : <div className="flex min-h-48 items-center justify-center text-center text-sm" style={{ color: C.muted }}>This example produces workspace or Console output instead of a figure.</div>}
              {preview.output && <div className="mt-3"><div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>Console</div><pre className="max-h-40 overflow-auto rounded-lg bg-slate-950 p-3 text-[11px] leading-5 text-slate-200">{preview.output}</pre></div>}
              {preview.workspace?.length > 0 && <div className="mt-3"><div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>Workspace</div><div className="grid gap-2 sm:grid-cols-2">{preview.workspace.slice(0, 8).map((item) => <div key={item.name} className="rounded-lg border px-3 py-2" style={{ borderColor: C.border, background: C.surface2 }}><div className="text-[10px]" style={{ color: C.hint }}>{item.name}</div><div className="mt-1 truncate font-mono text-xs">{item.preview}</div></div>)}</div></div>}
            </div>
            <p className="mt-3 text-[10px] leading-4" style={{ color: C.muted }}>Load into editor opens a new script tab, preserving the work already in your current tab.</p>
          </section>
        </div>
      </div>
    </div>
  );
}

function OpenMatGuidedSimulation({
  simulations,
  activeSimulation,
  onOpenSimulation,
  onRun,
  running,
  controlSpecs,
  controlValues,
  onUpdateControl,
  enrichment,
  workspaceItems,
  metricCards,
  figureJson,
  surfaceConfig,
  plotKind,
  setPlotKind,
  C,
  openGrapher,
  authoredElements,
  onOpenAdvanced,
}) {
  const hasRun = controlSpecs.length > 0 || workspaceItems.length > 0 || Boolean(figureJson || surfaceConfig);
  return (
    <div className="min-h-0 flex-1 overflow-auto p-3 md:p-5" style={{ background: C.surface2 }}>
      <div className="mx-auto max-w-[1500px] space-y-4">
        <div className="rounded-2xl border p-4 md:p-5" style={{ borderColor: C.heroBorder, background: C.heroBg, color: C.heroText }}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.heroMuted }}>Guided simulation</div>
              <div className="mt-1 text-xl font-semibold">Choose a model, run it, then change one input.</div>
              <div className="mt-2 text-sm leading-6" style={{ color: C.heroMuted }}>
                The picture, graph, inputs, and results all come from the same OpenMAT script. You can open the full workbench when you are ready to edit geometry or assembly details.
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenAdvanced}
              className="rounded-lg border px-3 py-2 text-xs font-semibold"
              style={{ borderColor: C.heroBadgeBorder, background: C.heroPillBg, color: C.heroPillText }}
            >
              Open full workbench
            </button>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {["1. Pick a model", "2. Press Load & Run", "3. Move one slider"].map((step) => (
              <div key={step} className="rounded-xl border px-3 py-2 text-xs font-semibold" style={{ borderColor: C.heroBadgeBorder, background: C.heroPillBg }}>
                {step}
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-4 xl:grid-cols-[260px_minmax(0,1fr)_320px]">
          <section className="rounded-2xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
            <div className="px-1 pb-2 text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: C.hint }}>Models</div>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
              {simulations.map((simulation) => {
                const active = simulation.id === activeSimulation?.id;
                return (
                  <button
                    key={simulation.id}
                    type="button"
                    onClick={() => onOpenSimulation(simulation.id)}
                    className="rounded-xl border px-3 py-3 text-left"
                    style={{ borderColor: active ? C.blue : C.border, background: active ? C.surface2 : C.surface }}
                  >
                    <div className="text-sm font-semibold">{simulation.title}</div>
                    <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>{simulation.summary}</div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="min-h-[520px] rounded-2xl border p-3 md:p-4" style={{ borderColor: C.border, background: C.surface }}>
            <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: C.hint }}>Current model</div>
                <div className="mt-1 text-lg font-semibold">{activeSimulation?.title || "Choose a model"}</div>
                <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>{activeSimulation?.summary}</div>
              </div>
              <button
                type="button"
                onClick={() => hasRun ? onRun() : onOpenSimulation(activeSimulation.id)}
                disabled={running || !activeSimulation}
                className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                style={{ background: "linear-gradient(135deg, #0f8d85, #1769d1)", borderColor: "transparent" }}
              >
                <Play className="h-3.5 w-3.5" />
                {running ? "Running..." : hasRun ? "Run again" : "Load & Run"}
              </button>
            </div>
            <OpenMatSimulationViewport
              activeSimulation={activeSimulation}
              workspaceItems={workspaceItems}
              figureJson={figureJson}
              surfaceConfig={surfaceConfig}
              plotKind={plotKind}
              setPlotKind={setPlotKind}
              C={C}
              openGrapher={openGrapher}
              authoredElements={authoredElements}
              onSelectElement={() => {}}
              onDoubleSelectElement={() => {}}
              onSelectAttachment={() => {}}
              onCompleteMate={() => {}}
              onClearSelection={() => {}}
              onDragAttachment={() => {}}
            />
          </section>

          <section className="space-y-3">
            <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
              <div className="text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: C.hint }}>Inputs</div>
              {!controlSpecs.length ? (
                <div className="mt-3 rounded-xl border px-3 py-3 text-sm leading-6" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                  Choose a model and press <strong style={{ color: C.text }}>Load & Run</strong>. Its adjustable inputs will appear here with real values and units.
                </div>
              ) : (
                <div className="mt-3 space-y-4">
                  {controlSpecs.map((control) => {
                    const value = Object.prototype.hasOwnProperty.call(controlValues, control.name) ? Number(controlValues[control.name]) : control.value;
                    const unit = getControlUnit(enrichment, control.name);
                    return (
                      <label key={control.name} className="block">
                        <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                          <span className="font-semibold">{control.name}{formatUnit(unit)}</span>
                          <span style={{ color: C.blue }}>{Number(value).toFixed(3).replace(/\.?0+$/, "")}</span>
                        </div>
                        <input
                          type="range"
                          min={control.min}
                          max={control.max}
                          step={control.step || 0.01}
                          value={value}
                          onChange={(event) => onUpdateControl(control.name, event.target.value)}
                          className="w-full accent-sky-500"
                        />
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
              <div className="text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: C.hint }}>Results</div>
              {!hasRun ? (
                <div className="mt-3 text-sm leading-6" style={{ color: C.muted }}>Results appear after the model runs.</div>
              ) : (
                <div className="mt-3 grid gap-2">
                  {metricCards.slice(0, 6).map((item) => (
                    <div key={item.name} className="rounded-xl border px-3 py-2" style={{ borderColor: C.border, background: C.surface2 }}>
                      <div className="text-[11px]" style={{ color: C.hint }}>{item.name}</div>
                      <div className="mt-1 text-sm font-semibold">{item.preview}{formatUnit(getWorkspaceUnit(enrichment, item.name))}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function OpenMatPlotWindow({
  isOpen,
  onClose,
  figureJson,
  figureMeta,
  surfaceConfig,
  plotKind,
  onOpenSeparate3D,
  C,
}) {
  const showing3D = plotKind === "3d" && surfaceConfig;
  if (!isOpen || (!figureJson && !showing3D)) return null;

  return (
    <div className="fixed inset-0 z-[1800] bg-slate-950/55 backdrop-blur-md">
      <div
        className="flex h-full w-full flex-col"
        style={{ background: C.isDark ? "#020817" : "#f8fafc" }}
      >
        <div
          className="flex items-center justify-between border-b px-4 py-3"
          style={{ borderColor: C.border, background: C.surface }}
        >
          <div>
            <div className="text-sm font-semibold" style={{ color: C.text }}>
              {showing3D ? "OpenMAT 3D Window" : "OpenMAT Plot Window"}
            </div>
            <div className="text-xs" style={{ color: C.muted }}>
              {showing3D
                ? "Full-size 3D scene with persistent controls and room to inspect animated motion."
                : "Larger figure view for dense plots and subplot layouts."}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {showing3D ? (
              <button
                type="button"
                onClick={onOpenSeparate3D}
                className="hidden rounded-xl border px-3 py-2 text-sm font-semibold md:inline-flex"
                style={{ borderColor: C.border, background: C.surface2, color: C.text }}
              >
                Open Separate 3D
              </button>
            ) : (
              <div className="hidden text-xs md:block" style={{ color: C.muted }}>
                Axis mode: {figureMeta.axisMode}
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold"
              style={{ borderColor: C.border, background: C.surface2, color: C.text }}
            >
              <X className="h-4 w-4" />
              Close
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-auto p-4 md:p-6">
          <div
            className={`rounded-3xl border ${showing3D ? "h-full min-h-[78vh] overflow-hidden p-0" : "min-h-full p-4 md:p-6"}`}
            style={{ borderColor: C.border, background: C.surface }}
          >
            {showing3D ? (
              <OpenMatGrapher3D
                embedded
                isOpen
                launchConfig={surfaceConfig}
              />
            ) : (
              renderOpenMatFigure(figureJson, C, 280)
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OpenMatStudio() {
  const navigate = useNavigate();
  const themeColors = useThemeColors();
  // the scenes paint their backdrop with surface3, which the shared theme does not define
  // (it fell back to black in both themes); use the page's backdrop colour
  const C = useMemo(() => ({ surface3: themeColors.bg, ...themeColors }), [themeColors]);
  const { themeStyles } = useGlobalTheme();
  const monacoTheme = themeStyles?.monaco || (C.isDark ? "openmat-dark" : "openmat-light");
  const { openGrapher } = useGrapher();
  const [documents, setDocuments] = useLocalStorage("openmat-documents", getInitialOpenMatDocuments());
  const [activeDocumentId, setActiveDocumentId] = useLocalStorage(
    "openmat-active-document-id",
    getInitialActiveDocumentId(getInitialOpenMatDocuments()),
  );
  const [rightPaneWidth, setRightPaneWidth] = useLocalStorage("openmat-right-pane-width", 390);
  const [browserPaneWidth, setBrowserPaneWidth] = useLocalStorage("openmat-browser-pane-width", 340);
  const [running, setRunning] = useState(false);
  // Scripts and console commands run in a Web Worker so a slow script cannot freeze the page;
  // while one runs, the Run button becomes Stop (backgroundRun.js).
  const backgroundRunner = useMemo(() => createBackgroundRunner({ onBusyChange: setRunning }), []);
  useEffect(() => () => backgroundRunner.dispose(), [backgroundRunner]);
  const [output, setOutput] = useState("");
  const [lastRunReport, setLastRunReport] = useState(null);
  const [figureJson, setFigureJson] = useState(null);
  const [baseFigureJson, setBaseFigureJson] = useState(null);
  const [isPlotWindowOpen, setIsPlotWindowOpen] = useState(false);
  const [plotPanelMode, setPlotPanelMode] = useLocalStorage("openmat-plot-panel-mode", "pane");
  const [surfaceConfig, setSurfaceConfig] = useState(null);
  const [plotKind, setPlotKind] = useState("2d");
  const [controlSpecs, setControlSpecs] = useState([]);
  const [controlValues, setControlValues] = useLocalStorage("openmat-control-values", {});
  const [controlPlayback, setControlPlayback] = useLocalStorage("openmat-control-playback", {});
  const [recoverySnapshot, setRecoverySnapshot] = useLocalStorage("openmat-recovery-snapshot", null);
  const [normalizedPreview, setNormalizedPreview] = useState("");
  const [workspaceItems, setWorkspaceItems] = useState([]);
  const [selectedVariable, setSelectedVariable] = useState(null);
  const [workspaceTab, setWorkspaceTab] = useLocalStorage("openmat-workspace-tab", "plot");
  const [browserTab, setBrowserTab] = useLocalStorage("openmat-browser-tab", "examples");
  const [workspaceMode, setWorkspaceMode] = useLocalStorage("openmat-workspace-mode", "script");
  const [interfaceLevel, setInterfaceLevel] = useLocalStorage("openmat-interface-level", "guided");
  const [functionQuery, setFunctionQuery] = useState("");
  const [activeSimulationId, setActiveSimulationId] = useLocalStorage("openmat-active-simulation", "pendulum-lab");
  const [simBridgeTab, setSimBridgeTab] = useLocalStorage("openmat-sim-bridge-tab", "script");
  const [simLeftTab, setSimLeftTab] = useLocalStorage("openmat-sim-left-tab", "models");
  const [simRightTab, setSimRightTab] = useLocalStorage("openmat-sim-right-tab", "params");
  const [simEditorWidth, setSimEditorWidth] = useLocalStorage("openmat-sim-editor-width", 40);
  const [simGeometryStore, setSimGeometryStore] = useLocalStorage("openmat-sim-geometry-store", {});
  const [simConstraintStore, setSimConstraintStore] = useLocalStorage("openmat-sim-constraint-store", {});
  const [workbenchLessonProgress, setWorkbenchLessonProgress] = useLocalStorage("openmat-workbench-lesson-progress", {});
  const [interactiveTour, setInteractiveTour] = useLocalStorage("openmat-interactive-tour", {
    active: false,
    id: "",
    stepIndex: 0,
    lastAction: "",
  });
  const [commandHistory, setCommandHistory] = useLocalStorage("openmat-command-history", []);
  const [workbenchPresetStore, setWorkbenchPresetStore] = useLocalStorage("openmat-workbench-presets", {});
  const [parameterStudyStore, setParameterStudyStore] = useLocalStorage("openmat-parameter-study-store", {});
  const [benchmarkResults, setBenchmarkResults] = useState([]);
  const [parameterStudyResults, setParameterStudyResults] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isResizingRightPane, setIsResizingRightPane] = useState(false);
  const [isResizingBrowserPane, setIsResizingBrowserPane] = useState(false);
  const [isResizingSimCenter, setIsResizingSimCenter] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [exampleLibraryOpen, setExampleLibraryOpen] = useState(false);
  const [exampleLibraryInitialId, setExampleLibraryInitialId] = useState("matlab-first-plot");
  const [commandInput, setCommandInput] = useState("");
  const [commandHistoryIndex, setCommandHistoryIndex] = useState(-1);
  const [lastConsoleCommand, setLastConsoleCommand] = useState("");
  const [selectedSimElementId, setSelectedSimElementId] = useState("");
  const [selectedAttachmentId, setSelectedAttachmentId] = useState("");
  const [pendingMateSource, setPendingMateSource] = useState(null);
  const outputRef = useRef(null);
  const consoleInputRef = useRef(null);
  const importRef = useRef(null);
  const dataImportRef = useRef(null);
  const folderImportRef = useRef(null);
  const shellRef = useRef(null);
  const stateRef = useRef({});
  const controlValuesRef = useRef(controlValues);
  const monacoRef = useRef(null);
  const pendingAutoRunDocumentIdRef = useRef(null);

  const activeDocument = useMemo(
    () => documents.find((doc) => doc.id === activeDocumentId) || documents[0] || null,
    [activeDocumentId, documents],
  );
  const code = activeDocument?.code ?? "";

  useEffect(() => {
    controlValuesRef.current = controlValues;
  }, [controlValues]);

  useEffect(() => {
    if (!monacoRef.current) return;
    monacoRef.current.editor.setTheme(monacoTheme);
  }, [monacoTheme]);

  useEffect(() => {
    if (!documents.length) {
      const fallback = createOpenMatDocument("untitled.m", DEFAULT_CODE);
      setDocuments([fallback]);
      setActiveDocumentId(fallback.id);
      return;
    }
    if (!documents.some((doc) => doc.id === activeDocumentId)) {
      setActiveDocumentId(documents[0].id);
    }
  }, [activeDocumentId, documents, setActiveDocumentId, setDocuments]);

  const exampleMap = useMemo(
    () => Object.fromEntries(EXAMPLES.map((example) => [example.id, example])),
    [],
  );
  const simulationMap = useMemo(
    () => Object.fromEntries(SIMULATION_WORKSPACES.map((workspace) => [workspace.id, workspace])),
    [],
  );
  const activeSimulation = simulationMap[activeSimulationId] || SIMULATION_WORKSPACES[0];
  const activeSimulationTour = useMemo(
    () => Object.values(OPENMAT_INTERACTIVE_TOURS).find((tour) => tour.simulationId === activeSimulationId) || null,
    [activeSimulationId],
  );
  const activeInteractiveTour = interactiveTour?.id ? OPENMAT_INTERACTIVE_TOURS[interactiveTour.id] || null : null;
  const activeInteractiveTourStep = activeInteractiveTour?.steps?.[interactiveTour.stepIndex] || null;
  const interactiveTourProgressLabel = activeInteractiveTour
    ? `${Math.min((interactiveTour.stepIndex || 0) + 1, activeInteractiveTour.steps.length)} / ${activeInteractiveTour.steps.length}`
    : "";
  const activeInteractiveTourTarget = useMemo(() => {
    if (!interactiveTour?.active || !activeInteractiveTourStep) return "";
    switch (activeInteractiveTourStep.id) {
      case "run-workbench":
        return "tour-run";
      case "play-animation":
        return "tour-play";
      case "select-part":
        return "tour-viewport";
      case "edit-part":
        return "tour-params";
      case "reload-lab":
        return "tour-reload";
      default:
        return "";
    }
  }, [activeInteractiveTourStep, interactiveTour?.active]);
  const getInteractiveTourHighlight = useCallback((targetId) => {
    if (activeInteractiveTourTarget !== targetId) {
      return { className: "", style: {} };
    }
    return {
      className: "animate-pulse",
      style: {
        borderColor: C.blue,
        boxShadow: `0 0 0 2px rgba(99, 184, 255, 0.45), 0 0 28px rgba(99, 184, 255, 0.2)`,
      },
    };
  }, [C.blue, activeInteractiveTourTarget]);
  const interactiveTourOverlayPosition = useMemo(() => {
    switch (activeInteractiveTourTarget) {
      case "tour-run":
      case "tour-reload":
        return { left: 16, bottom: 16 };
      case "tour-play":
      case "tour-params":
        return { left: 16, top: 16 };
      case "tour-viewport":
        return { left: 16, top: 16 };
      default:
        return { right: 16, top: 16 };
    }
  }, [activeInteractiveTourTarget]);
  const activeLesson = activeSimulation?.lesson || null;
  const activeWorkbenchEnrichment = useMemo(
    () => getWorkbenchEnrichment(activeSimulationId),
    [activeSimulationId],
  );
  const activeLessonStepIndex = Math.min(
    Math.max(Number(workbenchLessonProgress?.[activeSimulationId] ?? 0), 0),
    Math.max((activeLesson?.steps?.length || 1) - 1, 0),
  );
  const activeLessonStep = activeLesson?.steps?.[activeLessonStepIndex] || null;
  const authoredSimElements = useMemo(
    () => simGeometryStore[activeSimulationId] || [],
    [activeSimulationId, simGeometryStore],
  );
  const hasInitializedSimGeometry = useMemo(
    () => Object.prototype.hasOwnProperty.call(simGeometryStore || {}, activeSimulationId),
    [activeSimulationId, simGeometryStore],
  );
  const activeConstraints = useMemo(
    () => simConstraintStore[activeSimulationId] || [],
    [activeSimulationId, simConstraintStore],
  );
  const liveSimElements = useMemo(
    () => resolveLinkedSimulationElements(authoredSimElements, activeSimulation, workspaceItems, C),
    [C, activeSimulation, authoredSimElements, workspaceItems],
  );
  const hasCustomSpringMassAssembly = useMemo(
    () => activeSimulationId === "spring-mass-lab" && (
      activeConstraints.length > 0 ||
      liveSimElements.some((element) => element?.source?.kind !== "guided")
    ),
    [activeConstraints.length, activeSimulationId, liveSimElements],
  );
  const customSpringMassModel = useMemo(
    () => hasCustomSpringMassAssembly
      ? deriveConstraintDrivenSpringMassModel(liveSimElements, activeConstraints, workspaceItems)
      : { active: false, semantics: { fixed: [], springConnections: [], massBodies: [], drivenInputs: [] } },
    [activeConstraints, hasCustomSpringMassAssembly, liveSimElements, workspaceItems],
  );
  const displayedSimElements = useMemo(
    () => activeSimulationId === "spring-mass-lab"
      ? applyConstraintDrivenSpringMassPose(liveSimElements, customSpringMassModel)
      : liveSimElements,
    [activeSimulationId, customSpringMassModel, liveSimElements],
  );
  const generatedWorkspaceItems = useMemo(() => {
    if (!customSpringMassModel?.active) return [];
    return [
      makeWorkspaceItem("asm_k", Number(customSpringMassModel.k.toFixed(4))),
      makeWorkspaceItem("asm_m", Number(customSpringMassModel.m.toFixed(4))),
      makeWorkspaceItem("asm_c", Number(customSpringMassModel.c.toFixed(4))),
      makeWorkspaceItem("asm_omega_n", Number(customSpringMassModel.omegaN.toFixed(4))),
      makeWorkspaceItem("asm_zeta", Number(customSpringMassModel.dampingRatio.toFixed(4))),
      makeWorkspaceItem("asm_x", Number(customSpringMassModel.displacement.toFixed(6))),
    ];
  }, [customSpringMassModel]);
  const displayWorkspaceItems = useMemo(() => {
    if (!generatedWorkspaceItems.length) return workspaceItems;
    const reserved = new Set(generatedWorkspaceItems.map((item) => item.name));
    return [...workspaceItems.filter((item) => !reserved.has(item.name)), ...generatedWorkspaceItems];
  }, [generatedWorkspaceItems, workspaceItems]);
  const selectedSimElement = useMemo(
    () => displayedSimElements.find((element) => element.id === selectedSimElementId) || null,
    [displayedSimElements, selectedSimElementId],
  );
  const selectedSimElementPropertySchema = useMemo(
    () => getSimulationPropertySchema(selectedSimElement),
    [selectedSimElement],
  );
  const activeCustomPresets = useMemo(
    () => Array.isArray(workbenchPresetStore?.[activeSimulationId]) ? workbenchPresetStore[activeSimulationId] : [],
    [activeSimulationId, workbenchPresetStore],
  );
  const activeWorkbenchPresets = useMemo(
    () => [...(activeWorkbenchEnrichment?.materials || []), ...activeCustomPresets],
    [activeCustomPresets, activeWorkbenchEnrichment],
  );
  const selectedSimElementSliderControls = useMemo(
    () => selectedSimElementPropertySchema
      .filter((item) => item.slider && item.type === "number")
      .map((item) => ({
        ...item,
        name: `${selectedSimElement?.name || getSimulationRoleMeta(selectedSimElement?.role).label} · ${item.label}`,
        value: Number(getSimulationPropertyValue(selectedSimElement, item.field) || 0),
      })),
    [selectedSimElement, selectedSimElementPropertySchema],
  );
  const selectedAttachment = useMemo(
    () => getSimElementAttachmentPoints(selectedSimElement).find((point) => point.id === selectedAttachmentId) || null,
    [selectedAttachmentId, selectedSimElement],
  );
  const derivedMechanicalModel = useMemo(
    () => deriveMechanicalModel(liveSimElements, activeConstraints),
    [activeConstraints, liveSimElements],
  );
  const activeParameterStudy = useMemo(
    () => parameterStudyStore?.[activeSimulationId] || {},
    [activeSimulationId, parameterStudyStore],
  );
  const displayFigureJson = useMemo(
    () => activeSimulationId === "spring-mass-lab" ? augmentSpringMassFigure(figureJson, customSpringMassModel, C) : figureJson,
    [C, activeSimulationId, customSpringMassModel, figureJson],
  );
  const runButtonHighlight = getInteractiveTourHighlight("tour-run");
  const reloadLabHighlight = getInteractiveTourHighlight("tour-reload");
  const viewportHighlight = getInteractiveTourHighlight("tour-viewport");
  const selectedControlsHighlight = getInteractiveTourHighlight("tour-params");
  const markInteractiveTourAction = useCallback((action) => {
    if (!action) return;
    setInteractiveTour((current) => {
      if (!current?.active) return current;
      return { ...current, lastAction: action };
    });
  }, [setInteractiveTour]);

  const closeInteractiveTour = useCallback(() => {
    setInteractiveTour({
      active: false,
      id: "",
      stepIndex: 0,
      lastAction: "",
    });
  }, [setInteractiveTour]);

  useEffect(() => {
    if (!interactiveTour?.active || !activeInteractiveTour || activeInteractiveTour.simulationId !== activeSimulationId) return;
    if (interactiveTour.stepIndex >= activeInteractiveTour.steps.length) return;
    const stepId = activeInteractiveTourStep?.id;
    let completed = false;
    if (stepId === "run-workbench") {
      completed = controlSpecs.length > 0 && workspaceItems.length > 0;
    } else if (stepId === "play-animation") {
      completed = controlSpecs.some((control) => control.type === "animate" && controlPlayback[control.name]?.playing);
    } else if (stepId === "select-part") {
      completed = Boolean(selectedSimElementId);
    } else if (stepId === "edit-part") {
      completed = interactiveTour.lastAction === "edit-part";
    } else if (stepId === "reload-lab") {
      completed = interactiveTour.lastAction === "reload-lab";
    }
    if (!completed) return;
    setInteractiveTour((current) => {
      if (!current?.active || current.id !== interactiveTour.id) return current;
      return {
        ...current,
        stepIndex: Math.min((current.stepIndex || 0) + 1, activeInteractiveTour.steps.length),
        lastAction: "",
      };
    });
  }, [
    activeInteractiveTour,
    activeInteractiveTourStep,
    activeSimulationId,
    controlPlayback,
    controlSpecs,
    interactiveTour,
    selectedSimElementId,
    setInteractiveTour,
    workspaceItems.length,
  ]);
  useEffect(() => {
    if (!interactiveTour?.active) return;
    if (activeInteractiveTourStep?.id !== "edit-part") return;
    if (simRightTab === "params") return;
    setSimRightTab("params");
  }, [activeInteractiveTourStep?.id, interactiveTour?.active, setSimRightTab, simRightTab]);
  const setActiveLessonStep = useCallback((nextIndex) => {
    setWorkbenchLessonProgress((current) => ({
      ...(current && typeof current === "object" ? current : {}),
      [activeSimulationId]: Math.max(0, Number(nextIndex) || 0),
    }));
  }, [activeSimulationId, setWorkbenchLessonProgress]);
  const simulationTreeItems = useMemo(() => ([
    {
      id: "model",
      title: "Model",
      detail: activeSimulation?.title || "Simulation model",
      lines: [
        "Shared OpenMAT session",
        surfaceConfig ? "3D surface attached" : "Scene viewport active",
        `${liveSimElements.length} authored element${liveSimElements.length === 1 ? "" : "s"}`,
        `${activeConstraints.length} assembly constraint${activeConstraints.length === 1 ? "" : "s"}`,
        `${derivedMechanicalModel.summary.bodyCount} bodies • ${derivedMechanicalModel.summary.springCount} springs`,
      ],
    },
    {
      id: "inputs",
      title: "Inputs",
      detail: `${controlSpecs.length} interactive parameter${controlSpecs.length === 1 ? "" : "s"}`,
      lines: controlSpecs.length
        ? controlSpecs.slice(0, 4).map((control) => `${control.name}: ${control.type}`)
        : ["Run the lab to populate control inputs"],
    },
    {
      id: "solver",
      title: "Solver",
      detail: "Local browser engine",
      lines: [
        "MATLAB-like preprocessing",
        "Numerics + plotting on the same run cycle",
      ],
    },
    {
      id: "results",
      title: "Results",
      detail: `${displayWorkspaceItems.length} workspace variable${displayWorkspaceItems.length === 1 ? "" : "s"}`,
      lines: displayWorkspaceItems.length
        ? displayWorkspaceItems.slice(0, 4).map((item) => `${item.name}: ${item.preview}`)
        : derivedMechanicalModel.workspace.length
          ? derivedMechanicalModel.workspace.slice(0, 4).map((item) => `${item.name}: ${item.value}`)
          : ["No results yet"],
    },
    {
      id: "bridge",
      title: "Bridge",
      detail: "Script + console workflow",
      lines: [
        "Use the lower bridge to edit code",
        "Promote console experiments back into the script",
      ],
    },
  ]), [activeConstraints.length, activeSimulation?.title, controlSpecs, derivedMechanicalModel, displayWorkspaceItems, liveSimElements.length, surfaceConfig]);

  useEffect(() => {
    if (!displayedSimElements.some((element) => element.id === selectedSimElementId)) {
      setSelectedSimElementId("");
      setSelectedAttachmentId("");
      setPendingMateSource(null);
    }
  }, [displayedSimElements, selectedSimElementId]);

  useEffect(() => {
    if (!displayWorkspaceItems.length) {
      setSelectedVariable(null);
      return;
    }
    setSelectedVariable((current) =>
      displayWorkspaceItems.find((item) => item.name === current?.name) || current || displayWorkspaceItems[0] || null,
    );
  }, [displayWorkspaceItems]);

  const updateSimulationElements = useCallback((updater) => {
    setSimGeometryStore((current) => {
      const currentItems = current[activeSimulationId] || [];
      const nextItems = updater(currentItems);
      if (nextItems === currentItems) {
        return current;
      }
      return { ...current, [activeSimulationId]: nextItems };
    });
  }, [activeSimulationId, setSimGeometryStore]);

  useEffect(() => {
    if (typeof window === "undefined" || workspaceMode !== "sim") return undefined;
    let lastRaw = window.localStorage.getItem("oc-pad-shapes") || "";
    const sync = () => {
      const nextRaw = window.localStorage.getItem("oc-pad-shapes") || "";
      if (nextRaw === lastRaw) return;
      lastRaw = nextRaw;
      try {
        const parsed = nextRaw ? JSON.parse(nextRaw) : [];
        if (!Array.isArray(parsed)) return;
        updateSimulationElements((items) =>
          items.map((element) => {
            const shapeId = element?.source?.kind === "scratch" && element?.source?.linked ? element.source.shapeId : null;
            if (!shapeId) return element;
            const shape = parsed.find((entry) => entry?.id === shapeId);
            return shape ? convertScratchShapeToSimElement(shape, element) : element;
          }),
        );
      } catch {
        // Ignore malformed scratch storage and leave the current scene intact.
      }
    };
    const interval = window.setInterval(sync, 1200);
    window.addEventListener("storage", sync);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("storage", sync);
    };
  }, [updateSimulationElements, workspaceMode]);

  useEffect(() => {
    if (workspaceMode !== "sim") return;
    if (hasInitializedSimGeometry) return;
    if (!workspaceItems.length) return;
    const guided = buildGuidedSceneElements(activeSimulation, workspaceItems, C);
    if (!guided.length) return;
    updateSimulationElements(() => guided);
  }, [C, activeSimulation, hasInitializedSimGeometry, updateSimulationElements, workspaceItems, workspaceMode]);

  useEffect(() => {
    if (workspaceMode !== "sim") return;
    if (!workspaceItems.length) return;
    const guided = buildGuidedSceneElements(activeSimulation, workspaceItems, C);
    if (!guided.length) return;
    const guidedById = new Map(guided.map((element) => [element.id, element]));
    updateSimulationElements((items) => {
      let changed = false;
      const nextItems = items.map((element) => {
        if (element?.source?.kind !== "guided" || !element?.source?.linked) return element;
        const nextGuided = guidedById.get(element.id);
        if (!nextGuided) return element;
        const merged = {
          ...nextGuided,
          name: element.name || nextGuided.name,
          role: element.role || nextGuided.role,
          source: element.source,
        };
        if (!simulationElementsEqual(element, merged)) {
          changed = true;
          return merged;
        }
        return element;
      });
      return changed ? nextItems : items;
    });
  }, [C, activeSimulation, updateSimulationElements, workspaceItems, workspaceMode]);

  const addSimulationElement = useCallback((type) => {
    const next = createSimElement(type);
    updateSimulationElements((items) => [...items, next]);
    setSelectedSimElementId(next.id);
    setSelectedAttachmentId("");
  }, [updateSimulationElements]);

  const updateSelectedSimulationElement = useCallback((field, value) => {
    if (!selectedSimElementId) return;
    const schemaField = selectedSimElementPropertySchema.find((item) => item.field === field);
    updateSimulationElements((items) =>
      items.map((element) => {
        if (element.id !== selectedSimElementId) return element;
        return { ...element, [field]: schemaField?.type === "number" ? Number(value) : value };
      }),
    );
    markInteractiveTourAction("edit-part");
  }, [markInteractiveTourAction, selectedSimElementId, selectedSimElementPropertySchema, updateSimulationElements]);

  const updateSelectedSimulationSliderValue = useCallback((field, nextValue, config) => {
    const min = Number(config?.min ?? nextValue);
    const max = Number(config?.max ?? nextValue);
    const step = Number(config?.step ?? 0);
    const clamped = clampValue(Number(nextValue), min, max);
    const snapped = step > 0
      ? Number((Math.round((clamped - min) / step) * step + min).toFixed(6))
      : clamped;
    updateSelectedSimulationElement(field, snapped);
  }, [updateSelectedSimulationElement]);

  const convertSelectedSimulationElement = useCallback((role) => {
    if (!selectedSimElementId) return;
    updateSimulationElements((items) =>
      items.map((element) => element.id === selectedSimElementId ? {
        ...element,
        role,
        name:
          role === "mass" ? "Mass" :
          role === "spring" ? "Spring" :
          role === "anchor" ? "Anchor" :
          role === "support" ? "Support" :
          role === "force" ? "Force" :
          "Rod",
      } : element),
    );
  }, [selectedSimElementId, updateSimulationElements]);

  const deleteSelectedSimulationElement = useCallback(() => {
    if (!selectedSimElementId) return;
    updateSimulationElements((items) => items.filter((element) => element.id !== selectedSimElementId));
    setSimConstraintStore((current) => {
      const nextConstraints = (current?.[activeSimulationId] || []).filter((constraint) =>
        constraint.sourceElementId !== selectedSimElementId && constraint.targetElementId !== selectedSimElementId,
      );
      if (nextConstraints.length === (current?.[activeSimulationId] || []).length) return current;
      return { ...(current && typeof current === "object" ? current : {}), [activeSimulationId]: nextConstraints };
    });
    setSelectedSimElementId("");
    setSelectedAttachmentId("");
  }, [activeSimulationId, selectedSimElementId, setSimConstraintStore, updateSimulationElements]);

  const createJointFromAttachment = useCallback(() => {
    if (!selectedAttachment) return;
    const next = {
      id: `sim-point-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: "point",
      role: "anchor",
      name: `${selectedAttachment.label} Joint`,
      x: selectedAttachment.x,
      y: selectedAttachment.y,
      fill: C.amber,
    };
    updateSimulationElements((items) => [...items, next]);
    setSelectedSimElementId(next.id);
    setSelectedAttachmentId("");
  }, [C.amber, selectedAttachment, updateSimulationElements]);

  const beginMateFromSelectedAttachment = useCallback(() => {
    if (!selectedSimElementId || !selectedAttachmentId) return;
    setPendingMateSource({ elementId: selectedSimElementId, attachmentId: selectedAttachmentId });
  }, [selectedAttachmentId, selectedSimElementId]);

  const cancelPendingMate = useCallback(() => {
    setPendingMateSource(null);
  }, []);

  const completeMateToAttachment = useCallback((targetElementId, targetAttachmentId) => {
    if (!pendingMateSource || !targetElementId || !targetAttachmentId) return;
    if (pendingMateSource.elementId === targetElementId) return;
    updateSimulationElements((items) => {
      const sourceElement = items.find((element) => element.id === pendingMateSource.elementId);
      const targetElement = items.find((element) => element.id === targetElementId);
      if (!sourceElement || !targetElement) return items;
      const targetPoint = getSimElementAttachmentPoints(targetElement).find((point) => point.id === targetAttachmentId);
      if (!targetPoint) return items;
      return items.map((element) =>
        element.id === pendingMateSource.elementId
          ? updateElementFromAttachmentDrag(element, pendingMateSource.attachmentId, targetPoint.x, targetPoint.y)
          : element,
      );
    });
    setSelectedSimElementId(pendingMateSource.elementId);
    setSelectedAttachmentId("");
    setPendingMateSource(null);
    setSimRightTab("properties");
    const nextConstraint = createMateConstraint(
      pendingMateSource.elementId,
      pendingMateSource.attachmentId,
      targetElementId,
      targetAttachmentId,
    );
    setSimConstraintStore((current) => {
      const next = [...(current?.[activeSimulationId] || []).filter((constraint) =>
        !(
          constraint.type === "mate"
          && constraint.sourceElementId === nextConstraint.sourceElementId
          && constraint.sourceAttachmentId === nextConstraint.sourceAttachmentId
        )
      ), nextConstraint];
      return { ...(current && typeof current === "object" ? current : {}), [activeSimulationId]: next };
    });
  }, [activeSimulationId, pendingMateSource, setSimConstraintStore, updateSimulationElements]);

  const deleteConstraint = useCallback((constraintId) => {
    setSimConstraintStore((current) => {
      const nextConstraints = (current?.[activeSimulationId] || []).filter((constraint) => constraint.id !== constraintId);
      if (nextConstraints.length === (current?.[activeSimulationId] || []).length) return current;
      return { ...(current && typeof current === "object" ? current : {}), [activeSimulationId]: nextConstraints };
    });
  }, [activeSimulationId, setSimConstraintStore]);

  const openScratchGeometryTool = useCallback(() => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(new CustomEvent("oc-open-scratchpad", { detail: { mode: "geo", tool: "select" } }));
    setOutput("ScratchPad opened in Geo Select mode. Pick one shape, then click Send to OpenMAT.");
  }, []);

  const importScratchGeometry = useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem("oc-pad-shapes");
      const selectedShapeId = window.localStorage.getItem("oc-pad-selected-shape-id");
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed) || !parsed.length) {
        window.dispatchEvent(new CustomEvent("oc-open-scratchpad", { detail: { mode: "geo", tool: "select" } }));
        setOutput("No scratchpad geometry found yet. ScratchPad was opened so you can draw or select a shape.");
        return;
      }
      if (!selectedShapeId) {
        window.dispatchEvent(new CustomEvent("oc-open-scratchpad", { detail: { mode: "geo", tool: "select" } }));
        setOutput("No ScratchPad geometry is selected. ScratchPad was opened so you can select one shape in Geo mode, then import it here.");
        return;
      }
      const selectedShape = parsed.find((shape) => String(shape?.id) === String(selectedShapeId));
      if (!selectedShape) {
        window.dispatchEvent(new CustomEvent("oc-open-scratchpad", { detail: { mode: "geo", tool: "select" } }));
        setOutput("The selected ScratchPad shape was not found. ScratchPad was opened so you can re-select it and try again.");
        return;
      }
      let importedElement = convertScratchShapeToSimElement(selectedShape);
      if (!importedElement) {
        setOutput("The selected ScratchPad shape could not be converted into simulation geometry.");
        return;
      }
      const targetElement = selectedSimElementId
        ? authoredSimElements.find((element) => element.id === selectedSimElementId) || null
        : null;
      if (targetElement) {
        importedElement = alignSimulationElementToTarget(
          convertScratchShapeToSimElement(selectedShape, targetElement),
          targetElement,
        );
        updateSimulationElements((items) =>
          items.map((element) => (element.id === targetElement.id ? importedElement : element)),
        );
      } else {
        importedElement = centerSimulationElements([importedElement])[0];
        updateSimulationElements((items) => [...items, importedElement]);
      }
      setSelectedSimElementId(importedElement.id);
      setSelectedAttachmentId("");
      setSimLeftTab("geometry");
      setSimRightTab("properties");
      setOutput(
        targetElement
          ? `Replaced "${targetElement.name}" with the selected ScratchPad geometry.`
          : "Imported the selected ScratchPad shape into the center of the simulation scene.",
      );
    } catch (error) {
      setOutput(`Error: ${error.message}`);
    }
  }, [authoredSimElements, selectedSimElementId, updateSimulationElements]);

  const syncScratchGeometry = useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem("oc-pad-shapes");
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) {
        setOutput("Scratch geometry store is not available.");
        return;
      }
      let synced = 0;
      updateSimulationElements((items) =>
        items.map((element) => {
          const shapeId = element?.source?.kind === "scratch" && element?.source?.linked ? element.source.shapeId : null;
          if (!shapeId) return element;
          const shape = parsed.find((entry) => entry?.id === shapeId);
          if (!shape) return element;
          synced += 1;
          return convertScratchShapeToSimElement(shape, element);
        }),
      );
      setOutput(
        synced
          ? `Synced ${synced} linked scratch shape${synced === 1 ? "" : "s"} into the current simulation scene.`
          : "No linked scratch geometry was found in the current scene.",
      );
    } catch (error) {
      setOutput(`Error: ${error.message}`);
    }
  }, [updateSimulationElements]);

  useEffect(() => {
    const handleExport = () => {
      importScratchGeometry();
    };
    window.addEventListener("oc-export-scratch-geometry", handleExport);
    return () => window.removeEventListener("oc-export-scratch-geometry", handleExport);
  }, [importScratchGeometry]);

  const loadGuidedScenePrimitives = useCallback(() => {
    const guided = buildGuidedSceneElements(activeSimulation, workspaceItems, C);
    if (!guided.length) {
      setOutput("No guided scene primitives are available for this simulation yet.");
      return;
    }
    updateSimulationElements(() => guided);
    setSelectedSimElementId(guided[0].id);
    setSelectedAttachmentId("");
    setSimLeftTab("geometry");
    setSimRightTab("properties");
    setOutput(`Loaded ${guided.length} guided scene primitive${guided.length === 1 ? "" : "s"} for ${activeSimulation.title}.`);
  }, [C, activeSimulation, updateSimulationElements, workspaceItems]);

  const revertSimulationScene = useCallback(() => {
    const guided = buildGuidedSceneElements(activeSimulation, workspaceItems, C);
    if (!guided.length) {
      setOutput("No default guided scene is available to reload for this workbench.");
      return;
    }
    updateSimulationElements(() => guided);
    setSelectedSimElementId(guided[0]?.id || "");
    setSelectedAttachmentId("");
    setPendingMateSource(null);
    setSimLeftTab("geometry");
    setSimRightTab("properties");
    setOutput(`Reloaded the default ${activeSimulation.title} scene and cleared custom edits to this workbench geometry.`);
    markInteractiveTourAction("reload-lab");
  }, [C, activeSimulation, markInteractiveTourAction, updateSimulationElements, workspaceItems]);

  const openSelectedElementInScratchPad = useCallback((elementId) => {
    if (typeof window === "undefined") return;
    const element = authoredSimElements.find((entry) => entry.id === elementId);
    if (!element) return;
    const scratchShape = convertSimElementToScratchShape(element);
    if (!scratchShape) {
      setOutput("This scene object cannot be edited in ScratchPad yet. Try lines, rectangles, circles, polygons, or points.");
      return;
    }
    try {
      const raw = window.localStorage.getItem("oc-pad-shapes");
      const existing = raw ? JSON.parse(raw) : [];
      const nextShapes = Array.isArray(existing) ? [...existing, scratchShape] : [scratchShape];
      window.localStorage.setItem("oc-pad-shapes", JSON.stringify(nextShapes));
      window.localStorage.setItem("oc-pad-selected-shape-id", String(scratchShape.id));
      window.dispatchEvent(new CustomEvent("oc-open-scratchpad", { detail: { mode: "geo", tool: "select" } }));
      setOutput(`Opened ${element.name} in ScratchPad. Edit it there, then Send to OpenMAT to replace or import it back.`);
    } catch {
      setOutput("Could not open this scene object in ScratchPad.");
    }
  }, [authoredSimElements]);

  const dragSimulationAttachment = useCallback((attachmentId, x, y) => {
    const ownerId = authoredSimElements.find((element) => attachmentId.startsWith(`${element.id}-`))?.id;
    if (!ownerId) return;
    updateSimulationElements((items) =>
      items.map((element) => element.id === ownerId ? updateElementFromAttachmentDrag(element, attachmentId, x, y) : element),
    );
  }, [authoredSimElements, updateSimulationElements]);
  const simulationMetricCards = useMemo(() => {
    const workspaceCards = displayWorkspaceItems
      .filter((item) => typeof item.value === "number" || (Array.isArray(item.value) && item.value.length <= 4))
      .slice(0, 4);
    if (workspaceCards.length) return workspaceCards;
    return [
      {
        name: "Bodies",
        preview: String(derivedMechanicalModel.summary.bodyCount),
        className: "model",
        size: [1, 1],
        bytes: 0,
      },
      {
        name: "Springs",
        preview: String(derivedMechanicalModel.summary.springCount),
        className: "model",
        size: [1, 1],
        bytes: 0,
      },
      {
        name: "Total Mass",
        preview: String(derivedMechanicalModel.summary.totalMass),
        className: "model",
        size: [1, 1],
        bytes: 0,
      },
      {
        name: "Total Force",
        preview: String(derivedMechanicalModel.summary.totalForceMagnitude),
        className: "model",
        size: [1, 1],
        bytes: 0,
      },
    ];
  }, [derivedMechanicalModel, displayWorkspaceItems]);
  const parameterStudyControls = useMemo(
    () => controlSpecs.filter((control) => typeof control.min === "number" && typeof control.max === "number" && control.type !== "animate"),
    [controlSpecs],
  );
  const numericWorkspaceOutputs = useMemo(
    () => displayWorkspaceItems.filter((item) => typeof extractNumericValue(item.value) === "number"),
    [displayWorkspaceItems],
  );
  const parameterStudyReady = parameterStudyControls.length > 0 && numericWorkspaceOutputs.length > 0;

  const captureRecoverySnapshot = useCallback((reason) => {
    setRecoverySnapshot(
      buildRecoverySnapshot({
        documents,
        activeDocumentId,
        browserTab,
        workspaceTab,
        controlValues,
        reason,
      }),
    );
  }, [activeDocumentId, browserTab, controlValues, documents, setRecoverySnapshot, workspaceTab]);

  const setCode = useCallback((value) => {
    if (!activeDocument) return;
    setDocuments((current) =>
      current.map((doc) => {
        if (doc.id !== activeDocument.id) return doc;
        const nextCode = value instanceof Function ? value(doc.code) : value;
        return { ...doc, code: String(nextCode ?? "") };
      }),
    );
  }, [activeDocument, setDocuments]);


  const workspaceTabs = [
    { id: "plot", label: "Figure", icon: LineChart },
    { id: "console", label: "Console", icon: Rows3 },
    { id: "workspace", label: "Workspace", icon: Waves },
    ...(interfaceLevel === "advanced" ? [
      { id: "reference", label: "Reference", icon: Sigma },
      { id: "normalized", label: "Normalized", icon: Cpu },
    ] : []),
  ];
  const browserTabs = [
    { id: "examples", label: interfaceLevel === "guided" ? "Learn" : "Examples" },
    { id: "functions", label: "Functions" },
    ...(interfaceLevel === "advanced" ? [
      { id: "benchmarks", label: "Benchmarks" },
      { id: "notes", label: "Notes" },
    ] : []),
  ];
  const filteredHelpSections = useMemo(() => {
    const query = functionQuery.trim().toLowerCase();
    if (!query) return OPENMAT_HELP_SECTIONS;
    return OPENMAT_HELP_SECTIONS
      .map((section) => ({
        ...section,
        lines: section.lines.filter((line) => `${section.title} ${line}`.toLowerCase().includes(query)),
      }))
      .filter((section) => section.lines.length > 0);
  }, [functionQuery]);

  useEffect(() => {
    if (interfaceLevel !== "guided") return;
    if (browserTab === "benchmarks" || browserTab === "notes") setBrowserTab("examples");
    if (workspaceTab === "reference" || workspaceTab === "normalized") setWorkspaceTab("plot");
  }, [browserTab, interfaceLevel, setBrowserTab, setWorkspaceTab, workspaceTab]);
  const workspaceOverview = useMemo(() => {
    const bytes = displayWorkspaceItems.reduce((sum, item) => sum + Number(item.bytes || 0), 0);
    const matrixCount = displayWorkspaceItems.filter((item) => Array.isArray(item.value)).length;
    const scalarCount = displayWorkspaceItems.filter((item) => !Array.isArray(item.value)).length;
    return {
      variableCount: displayWorkspaceItems.length,
      matrixCount,
      scalarCount,
      bytes,
    };
  }, [displayWorkspaceItems]);
  const selectedVariableMatrixSummary = useMemo(() => {
    if (!selectedVariable || !Array.isArray(selectedVariable.value)) return null;
    try {
      return summarizeMatrix(selectedVariable.value);
    } catch {
      return null;
    }
  }, [selectedVariable]);
  const benchmarkShowcases = useMemo(
    () =>
      SIMULATION_WORKSPACES
        .filter((workspace) => getWorkbenchEnrichment(workspace.id)?.benchmarks?.length)
        .map((workspace) => ({
          id: workspace.id,
          title: workspace.title,
          summary: workspace.summary,
          benchmarkCount: getWorkbenchEnrichment(workspace.id)?.benchmarks?.length || 0,
          solverLabel: getWorkbenchEnrichment(workspace.id)?.solver?.label || "Guided workbench",
        })),
    [],
  );
  const featuredExampleShowcase = useMemo(
    () => OPENMAT_SHOWCASE_EXAMPLE_IDS.map((id) => exampleMap[id]).filter(Boolean),
    [exampleMap],
  );
  const featuredExampleIds = useMemo(
    () => new Set(OPENMAT_SHOWCASE_EXAMPLE_IDS),
    [],
  );
  const browserExampleList = useMemo(
    () => EXAMPLES.filter((example) => !featuredExampleIds.has(example.id)),
    [featuredExampleIds],
  );
  const crowdedTabs = documents.length >= 6;
  const interactionModelItems = [
    "Editor tabs store saved scripts, examples, and labs.",
    "Run executes the active script and refreshes Figure, Workspace, and Console together.",
    "Console is for one-line experiments against the current workspace, not for editing files.",
    "Promote to Script copies the last useful console command into the active script tab.",
    "Workspace shows the current live variables that simulation and plotting tools build on.",
    "Simulation Mode wraps the same session with guided models, prompts, and lab workflow.",
  ];
  const hasWorkspaceContext = displayWorkspaceItems.length > 0;
  const sessionSummary = [
    `${documents.length} script tab${documents.length === 1 ? "" : "s"}`,
    `${displayWorkspaceItems.length} workspace variable${displayWorkspaceItems.length === 1 ? "" : "s"}`,
    `${commandHistory.length} console command${commandHistory.length === 1 ? "" : "s"} saved`,
  ];
  const helpMarkdown = openMatGuide;

  const clearRunState = useCallback(() => {
    setOutput("");
    setLastRunReport(null);
    setFigureJson(null);
    setBaseFigureJson(null);
    setSurfaceConfig(null);
    setPlotKind("2d");
    setControlSpecs([]);
    setControlValues({});
    setControlPlayback({});
    setLastConsoleCommand("");
    setIsPlotWindowOpen(false);
    setNormalizedPreview("");
    setWorkspaceItems([]);
    setSelectedVariable(null);
  }, [setControlPlayback, setControlValues]);

  const restoreRecoverySnapshot = useCallback(() => {
    const importedDocuments = normalizeImportedDocuments(recoverySnapshot?.documents);
    if (!importedDocuments) return;
    setDocuments(importedDocuments);
    const importedActiveId =
      typeof recoverySnapshot?.activeDocumentId === "string"
      && importedDocuments.some((doc) => doc.id === recoverySnapshot.activeDocumentId)
        ? recoverySnapshot.activeDocumentId
        : importedDocuments[0].id;
    setActiveDocumentId(importedActiveId);
    if (typeof recoverySnapshot?.browserTab === "string") setBrowserTab(recoverySnapshot.browserTab);
    if (typeof recoverySnapshot?.workspaceTab === "string") setWorkspaceTab(recoverySnapshot.workspaceTab);
    clearRunState();
    setControlValues(
      recoverySnapshot?.controlValues && typeof recoverySnapshot.controlValues === "object"
        ? recoverySnapshot.controlValues
        : {},
    );
  }, [
    clearRunState,
    recoverySnapshot,
    setActiveDocumentId,
    setBrowserTab,
    setControlValues,
    setDocuments,
    setWorkspaceTab,
  ]);

  const applyExecutionResult = useCallback((result, source, nextControlValues, commandLabel = "") => {
      const normalized = source
        .split(/\r?\n/)
        .map((line) => normalizeOpenMatLine(line.replace(/;\s*$/, ""), new Set()))
        .filter(Boolean)
        .join("\n");
      setNormalizedPreview(normalized);
      const consoleOutput = commandLabel
        ? `>> ${commandLabel}\n${result.output || "No output."}`
        : result.output;
      setOutput(consoleOutput);
      setFigureJson(result.figureJson);
      setBaseFigureJson(result.figureJson);
      setSurfaceConfig(result.plot3DRequest || null);
      setControlSpecs((current) => {
        const incoming = result.controls || [];
        if (
          current.length === incoming.length &&
          current.every((c, i) => c.name === incoming[i].name && c.type === incoming[i].type)
        ) {
          return current;
        }
        return incoming;
      });
      setControlValues((current) => {
        const merged = { ...current };
        (result.controls || []).forEach((control) => {
          merged[control.name] = Object.prototype.hasOwnProperty.call(nextControlValues, control.name)
            ? nextControlValues[control.name]
            : control.value;
        });
        return merged;
      });
      setControlPlayback((current) => {
        const incoming = result.controls || [];
        const animateControls = incoming.filter((c) => c.type === "animate");
        const allMatch =
          Object.keys(current).length === animateControls.length &&
          animateControls.every((c) => c.name in current);
        if (allMatch) return current;
        const next = {};
        animateControls.forEach((control) => {
          next[control.name] = {
            playing: current[control.name]?.playing ?? false,
          };
        });
        return next;
      });
      if (result.plot3DRequest) {
        setPlotKind("3d");
      } else if (result.figureJson) {
        setPlotKind("2d");
      } else {
        setPlotKind("2d");
      }
      setWorkspaceItems(result.workspace || []);
      setSelectedVariable((current) =>
        result.workspace?.find((item) => item.name === current?.name) ||
        result.workspace?.[0] ||
        null,
      );
      setLastRunReport({
        status: "ok",
        source: commandLabel ? "console" : "script",
        executedAt: new Date().toISOString(),
        variableCount: result.workspace?.length || 0,
        controlCount: result.controls?.length || 0,
        figureKind: result.plot3DRequest ? "3d" : result.figureJson ? "2d" : "none",
        outputPreview: String(result.output || "No output.").slice(0, 240),
        compatibilityWarnings: result.compatibilityWarnings || [],
      });
      setWorkspaceTab((current) => {
        const hasFigureOutput = Boolean(result.figureJson || result.plot3DRequest);
        const desired = hasFigureOutput ? "plot" : result.workspace?.length ? "workspace" : "console";
        return current === desired ? current : desired;
      });
      setLastConsoleCommand(commandLabel);
      window.dispatchEvent(new CustomEvent("openmat:run", { detail: result }));
    }, [setControlPlayback, setControlValues, setWorkspaceTab]);

  // Files a script wrote (writematrix, save, fprintf to a file) become tabs, like files on disk:
  // the next run can read them, and Export downloads them.
  const keepWrittenFiles = useCallback((result) => {
    const written = result?.files && typeof result.files === "object" ? result.files : {};
    const names = Object.keys(written);
    if (!names.length) return;
    setDocuments((current) => upsertDocuments(current, written, createOpenMatDocument));
    setOutput((current) => `${current ? `${current}\n\n` : ""}Wrote ${names.join(", ")} (open as ${names.length === 1 ? "a tab" : "tabs"}).`);
  }, [setDocuments]);

  const runCode = useCallback((requestedControlValues) => {
    // a data tab (loads.csv) is read by scripts, not run
    if (isDataFile(activeDocument?.name || "")) {
      setOutput(`${activeDocument.name} is a data file: scripts read it (for example readmatrix('${activeDocument.name}')). Pick a .m tab to run.`);
      setWorkspaceTab("console");
      return;
    }
    // onClick={runCode} hands over a click event, not control values
    const nextControlValues =
      requestedControlValues && typeof requestedControlValues === "object" && !("nativeEvent" in requestedControlValues)
        ? requestedControlValues
        : controlValues;
    const options = {
      extensions: listOpenMatExtensions(),
      controlValues: nextControlValues,
      // the other tabs are the project: function files found by name, data files by path
      files: projectFilesFor(documents, activeDocument?.id),
      fileName: activeDocument?.name || "untitled.m",
    };
    const succeed = (result) => {
      applyExecutionResult(result, code, nextControlValues, "");
      keepWrittenFiles(result);
      markInteractiveTourAction("run-workbench");
    };
    const scrollToOutput = () => requestAnimationFrame(() => {
      outputRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    if (backgroundRunner.usesWorker(options)) {
      // "script" key: while a run is going, only the newest slider position waits for its turn
      backgroundRunner.run(code, options, "script")
        .then(succeed, (error) => {
          if (error.superseded) return;
          if (error.stopped) { setOutput(withStoppedNote(error.output)); setWorkspaceTab("console"); return; }
          fail(error);
        })
        .finally(scrollToOutput);
      return;
    }
    setRunning(true);
    try {
      succeed(executeScript(code, options));
    } catch (error) {
      fail(error);
    } finally {
      setRunning(false);
      scrollToOutput();
    }

    function fail(error) {
      setOutput(`Error: ${error.message}`);
      setLastRunReport({
        status: "error",
        source: "script",
        executedAt: new Date().toISOString(),
        variableCount: 0,
        controlCount: 0,
        figureKind: "none",
        outputPreview: String(error.message || "Unknown error"),
        compatibilityWarnings: detectMatlabCompatibilityWarnings(code),
      });
      setFigureJson(null);
      setBaseFigureJson(null);
      setIsPlotWindowOpen(false);
      setSurfaceConfig(null);
      setPlotKind("2d");
      setControlSpecs([]);
      setControlPlayback({});
      setLastConsoleCommand("");
      setWorkspaceItems([]);
      setSelectedVariable(null);
      setWorkspaceTab("console");
    }
  }, [activeDocument, applyExecutionResult, backgroundRunner, code, controlValues, documents, keepWrittenFiles, markInteractiveTourAction, setControlPlayback, setControlValues, setWorkspaceTab]);

  useEffect(() => {
    if (pendingAutoRunDocumentIdRef.current !== activeDocumentId) return;
    pendingAutoRunDocumentIdRef.current = null;
    runCode();
  }, [activeDocumentId, runCode]);

  useEffect(() => {
    setBenchmarkResults([]);
    setParameterStudyResults([]);
  }, [activeSimulationId]);

  const refreshSimulationModel = useCallback(() => {
    runCode();
    setOutput(`Refreshed ${activeSimulation.title} from the current script, sliders, and scene state.`);
  }, [activeSimulation.title, runCode]);

  const applyWorkbenchPreset = useCallback((preset) => {
    if (!preset?.controlOverrides) return;
    const nextValues = { ...controlValuesRef.current, ...preset.controlOverrides };
    setControlValues(nextValues);
    setSimRightTab("params");
    runCode(nextValues);
    setOutput(`Applied ${preset.label} to ${activeSimulation.title}.`);
  }, [activeSimulation.title, runCode, setControlValues, setSimRightTab]);

  const saveCurrentWorkbenchPreset = useCallback(() => {
    const snapshot = {};
    controlSpecs.forEach((control) => {
      snapshot[control.name] = Object.prototype.hasOwnProperty.call(controlValuesRef.current, control.name)
        ? Number(controlValuesRef.current[control.name])
        : control.value;
    });
    const nextPreset = {
      id: `custom-${Date.now()}`,
      label: `Custom ${activeCustomPresets.length + 1}`,
      description: `Saved from the current ${activeSimulation.title} control state.`,
      controlOverrides: snapshot,
    };
    setWorkbenchPresetStore((current) => ({
      ...(current && typeof current === "object" ? current : {}),
      [activeSimulationId]: [...activeCustomPresets, nextPreset],
    }));
    setOutput(`Saved a custom preset for ${activeSimulation.title}.`);
  }, [activeCustomPresets, activeSimulation.title, activeSimulationId, controlSpecs, setWorkbenchPresetStore]);

  const removeWorkbenchPreset = useCallback((presetId) => {
    setWorkbenchPresetStore((current) => ({
      ...(current && typeof current === "object" ? current : {}),
      [activeSimulationId]: activeCustomPresets.filter((preset) => preset.id !== presetId),
    }));
    setOutput("Removed the custom preset.");
  }, [activeCustomPresets, activeSimulationId, setWorkbenchPresetStore]);

  const runBenchmarkSuite = useCallback(() => {
    const benchmarks = activeWorkbenchEnrichment?.benchmarks || [];
    if (!benchmarks.length) {
      setBenchmarkResults([]);
      setOutput(`No benchmark checks are defined yet for ${activeSimulation.title}.`);
      return;
    }
    const results = benchmarks.map((benchmark) => {
      try {
        const result = executeScript(code, {
          extensions: listOpenMatExtensions(),
          controlValues: { ...controlValuesRef.current, ...(benchmark.controlOverrides || {}) },
        });
        const checks = (benchmark.workspaceExpectations || []).map((expectation) => {
          const actual = findWorkspaceValue(result.workspace, expectation.name);
          const error = actual == null ? null : Math.abs(actual - expectation.expected);
          const pass = actual != null && error <= expectation.tolerance;
          return {
            ...expectation,
            actual,
            error,
            pass,
          };
        });
        return {
          ...benchmark,
          pass: checks.every((item) => item.pass),
          checks,
        };
      } catch (error) {
        return {
          ...benchmark,
          pass: false,
          checks: [],
          error: error.message,
        };
      }
    });
    setBenchmarkResults(results);
    setSimRightTab("results");
    setOutput(`Ran ${results.length} benchmark check${results.length === 1 ? "" : "s"} for ${activeSimulation.title}.`);
  }, [activeSimulation.title, activeWorkbenchEnrichment, code, setSimRightTab]);

  const updateParameterStudyConfig = useCallback((field, value) => {
    setParameterStudyStore((current) => ({
      ...(current && typeof current === "object" ? current : {}),
      [activeSimulationId]: {
        ...(current?.[activeSimulationId] && typeof current[activeSimulationId] === "object" ? current[activeSimulationId] : {}),
        [field]: value,
      },
    }));
  }, [activeSimulationId, setParameterStudyStore]);

  const runParameterStudy = useCallback(() => {
    const studyControlName = activeParameterStudy?.controlName || controlSpecs.find((control) => control.type !== "animate")?.name;
    const studyOutputName = activeParameterStudy?.outputName || displayWorkspaceItems.find((item) => typeof item.value === "number")?.name;
    const sampleCount = Math.max(3, Math.min(9, Number(activeParameterStudy?.sampleCount) || 5));
    const control = controlSpecs.find((entry) => entry.name === studyControlName);
    if (!control || !studyOutputName) {
      setOutput("Choose one numeric control and one numeric output before running a parameter study.");
      return;
    }
    const results = [];
    for (let index = 0; index < sampleCount; index += 1) {
      const value = sampleCount === 1
        ? control.min
        : control.min + ((control.max - control.min) * index) / (sampleCount - 1);
      try {
        const runResult = executeScript(code, {
          extensions: listOpenMatExtensions(),
          controlValues: {
            ...controlValuesRef.current,
            [studyControlName]: Number(value.toFixed(6)),
          },
        });
        const outputValue = findWorkspaceValue(runResult.workspace, studyOutputName);
        results.push({
          controlName: studyControlName,
          controlValue: Number(value.toFixed(6)),
          outputName: studyOutputName,
          outputValue,
          unit: getWorkspaceUnit(activeWorkbenchEnrichment, studyOutputName),
        });
      } catch {
        results.push({
          controlName: studyControlName,
          controlValue: Number(value.toFixed(6)),
          outputName: studyOutputName,
          outputValue: null,
          unit: getWorkspaceUnit(activeWorkbenchEnrichment, studyOutputName),
        });
      }
    }
    setParameterStudyResults(results);
    setSimRightTab("results");
    setOutput(`Ran a ${sampleCount}-point parameter study on ${studyControlName} -> ${studyOutputName}.`);
  }, [activeParameterStudy, activeWorkbenchEnrichment, code, controlSpecs, displayWorkspaceItems, setSimRightTab]);

  const runConsoleCommand = useCallback(() => {
    const command = commandInput.trim();
    if (!command) return;
    const source = command;
    const options = {
      extensions: listOpenMatExtensions(),
      controlValues,
      initialWorkspace: workspaceItems,
      files: projectFilesFor(documents, null),
    };
    const succeed = (result) => {
      applyExecutionResult(result, source, controlValues, command);
      keepWrittenFiles(result);
      setCommandHistory((current) => {
        const trimmed = current.filter((entry) => entry !== command);
        return [...trimmed.slice(-99), command];
      });
      setCommandHistoryIndex(-1);
      setCommandInput("");
      setWorkspaceTab(result.figureJson || result.plot3DRequest ? "plot" : result.workspace?.length ? "workspace" : "console");
    };
    const afterRun = () => requestAnimationFrame(() => {
      outputRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      consoleInputRef.current?.focus();
    });
    if (backgroundRunner.usesWorker(options)) {
      backgroundRunner.run(source, options)
        .then(succeed, (error) => {
          if (error.stopped) { setOutput(`>> ${command}\n${withStoppedNote(error.output)}`); setWorkspaceTab("console"); return; }
          fail(error);
        })
        .finally(afterRun);
      return;
    }
    setRunning(true);
    try {
      succeed(executeScript(source, options));
    } catch (error) {
      fail(error);
    } finally {
      setRunning(false);
      afterRun();
    }

    function fail(error) {
      setOutput(`>> ${command}\nError: ${error.message}`);
      setLastConsoleCommand(command);
      setLastRunReport({
        status: "error",
        source: "console",
        executedAt: new Date().toISOString(),
        variableCount: workspaceItems.length,
        controlCount: controlSpecs.length,
        figureKind: surfaceConfig ? "3d" : displayFigureJson ? "2d" : "none",
        outputPreview: String(error.message || "Unknown error"),
        compatibilityWarnings: detectMatlabCompatibilityWarnings(command),
      });
      setWorkspaceTab("console");
    }
  }, [
    applyExecutionResult,
    backgroundRunner,
    commandInput,
    controlSpecs.length,
    controlValues,
    displayFigureJson,
    documents,
    keepWrittenFiles,
    surfaceConfig,
    setCommandHistory,
    setWorkspaceTab,
    workspaceItems,
  ]);

  const insertLastCommandIntoScript = useCallback(() => {
    if (!lastConsoleCommand) return;
    setCode((prev) => `${prev}${prev.endsWith("\n") || !prev ? "" : "\n"}${lastConsoleCommand}\n`);
  }, [lastConsoleCommand, setCode]);

  const resetWorkspace = useCallback(() => {
    captureRecoverySnapshot("Reset workspace");
    const resetDocument = createOpenMatDocument("untitled.m", DEFAULT_CODE);
    setDocuments([resetDocument]);
    setActiveDocumentId(resetDocument.id);
    clearRunState();
  }, [captureRecoverySnapshot, clearRunState, setActiveDocumentId, setDocuments]);

  const loadExample = useCallback(
    (exampleId) => {
      const example = exampleMap[exampleId];
      if (!example) return;
      captureRecoverySnapshot(`Load example: ${example.label}`);
      const document = createOpenMatDocument(`${example.label}.m`, example.code);
      setDocuments((current) => [...current, document]);
      setActiveDocumentId(document.id);
      clearRunState();
    },
    [captureRecoverySnapshot, clearRunState, exampleMap, setActiveDocumentId, setDocuments],
  );
  const openExampleLibrary = useCallback((exampleId = "matlab-first-plot") => {
    setExampleLibraryInitialId(exampleId);
    setExampleLibraryOpen(true);
  }, []);
  const loadExampleFromLibrary = useCallback((exampleId) => {
    loadExample(exampleId);
    setExampleLibraryOpen(false);
    setWorkspaceMode("script");
    setBrowserTab("examples");
  }, [loadExample, setBrowserTab, setWorkspaceMode]);

  const handleTutorialAction = useCallback((card) => {
    if (!card?.action) return;
    if (card.action === "example" && card.exampleId) {
      loadExample(card.exampleId);
      return;
    }
    if (card.action === "help") {
      setHelpOpen(true);
      return;
    }
    setWorkspaceTab("reference");
  }, [loadExample, setWorkspaceTab]);

  const openSimulationWorkspace = useCallback((simulationId) => {
    const simulation = simulationMap[simulationId];
    const example = exampleMap[simulationId];
    if (!simulation || !example) return;
    setWorkspaceMode("sim");
    setActiveSimulationId(simulationId);
    setWorkbenchLessonProgress((current) => ({
      ...(current && typeof current === "object" ? current : {}),
      [simulationId]: 0,
    }));
    const existing = documents.find((doc) => doc.name === `${example.label}.m`);
    if (existing) {
      setActiveDocumentId(existing.id);
      pendingAutoRunDocumentIdRef.current = existing.id;
      return;
    }
    const document = createOpenMatDocument(`${example.label}.m`, example.code);
    setDocuments((current) => [...current, document]);
    setActiveDocumentId(document.id);
    pendingAutoRunDocumentIdRef.current = document.id;
    clearRunState();
  }, [
    clearRunState,
    documents,
    exampleMap,
    setWorkbenchLessonProgress,
    setActiveDocumentId,
    setActiveSimulationId,
    setDocuments,
    setWorkspaceMode,
    simulationMap,
  ]);

  const startInteractiveTour = useCallback((tourId = "spring-mass-basics") => {
    const tour = OPENMAT_INTERACTIVE_TOURS[tourId];
    if (!tour) return;
    openSimulationWorkspace(tour.simulationId);
    setSimRightTab("params");
    setInteractiveTour({
      active: true,
      id: tourId,
      stepIndex: 0,
      lastAction: "",
    });
  }, [openSimulationWorkspace, setInteractiveTour, setSimRightTab]);

  const exportWorkspace = useCallback(() => {
    const payload = {
      documents,
      activeDocumentId,
      browserTab,
      workspaceTab,
      workspaceMode,
      activeSimulationId,
      simGeometryStore,
      simConstraintStore,
      simLeftTab,
      simRightTab,
      workbenchLessonProgress,
      controlValues,
      workbenchPresetStore,
      parameterStudyStore,
      exportedAt: new Date().toISOString(),
      app: "OpenMAT",
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "openmat-session.json";
    link.click();
    URL.revokeObjectURL(url);
  }, [activeDocumentId, activeSimulationId, browserTab, controlValues, documents, parameterStudyStore, simConstraintStore, simGeometryStore, simLeftTab, simRightTab, workbenchLessonProgress, workbenchPresetStore, workspaceMode, workspaceTab]);

  const importWorkspace = useCallback((event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      try {
        captureRecoverySnapshot(`Import session: ${file.name}`);
        const parsed = JSON.parse(String(loadEvent.target?.result || "{}"));
        const importedDocuments = normalizeImportedDocuments(parsed.documents)
          || (typeof parsed.code === "string"
            ? [createOpenMatDocument("untitled.m", parsed.code)]
            : null);
        if (!importedDocuments) {
          throw new Error("No valid OpenMAT documents were found in this file.");
        }
        setDocuments(importedDocuments);
        const importedActiveId =
          typeof parsed.activeDocumentId === "string"
          && importedDocuments.some((doc) => doc.id === parsed.activeDocumentId)
            ? parsed.activeDocumentId
            : importedDocuments[0].id;
        setActiveDocumentId(importedActiveId);
        if (typeof parsed.browserTab === "string") setBrowserTab(parsed.browserTab);
        if (typeof parsed.workspaceTab === "string") setWorkspaceTab(parsed.workspaceTab);
        if (typeof parsed.workspaceMode === "string") setWorkspaceMode(parsed.workspaceMode);
        if (typeof parsed.activeSimulationId === "string") setActiveSimulationId(parsed.activeSimulationId);
        if (parsed.simGeometryStore && typeof parsed.simGeometryStore === "object") setSimGeometryStore(parsed.simGeometryStore);
        if (parsed.simConstraintStore && typeof parsed.simConstraintStore === "object") setSimConstraintStore(parsed.simConstraintStore);
        if (typeof parsed.simLeftTab === "string") setSimLeftTab(parsed.simLeftTab);
        if (typeof parsed.simRightTab === "string") setSimRightTab(parsed.simRightTab);
        if (parsed.workbenchLessonProgress && typeof parsed.workbenchLessonProgress === "object") {
          setWorkbenchLessonProgress(parsed.workbenchLessonProgress);
        }
        if (parsed.workbenchPresetStore && typeof parsed.workbenchPresetStore === "object") {
          setWorkbenchPresetStore(parsed.workbenchPresetStore);
        }
        if (parsed.parameterStudyStore && typeof parsed.parameterStudyStore === "object") {
          setParameterStudyStore(parsed.parameterStudyStore);
        }
        clearRunState();
        setControlValues(
          parsed.controlValues && typeof parsed.controlValues === "object" ? parsed.controlValues : {},
        );
      } catch (error) {
        setOutput(`Error: Could not import workspace. ${error.message}`);
        setWorkspaceTab("console");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  }, [captureRecoverySnapshot, clearRunState, setActiveDocumentId, setActiveSimulationId, setBrowserTab, setControlPlayback, setControlValues, setDocuments, setParameterStudyStore, setSimConstraintStore, setSimGeometryStore, setSimLeftTab, setSimRightTab, setWorkbenchLessonProgress, setWorkbenchPresetStore, setWorkspaceMode, setWorkspaceTab]);

  const exportActiveDocument = useCallback(() => {
    if (!activeDocument) return;
    // download under the file's own name (lib/beam.m -> beam.m); data files keep their extension
    const name = String(activeDocument.name || "untitled.m").split("/").pop() || "untitled.m";
    const filename = name.endsWith(".m") || isDataFile(name) ? name : `${name}.m`;
    downloadTextFile(filename, activeDocument.code || "", isDataFile(name) ? "text/plain;charset=utf-8" : "text/x-matlab;charset=utf-8");
    setOutput(`Exported ${filename} from the active OpenMAT script tab.`);
  }, [activeDocument]);

  const exportSelectedVariableCsv = useCallback(() => {
    if (!selectedVariable) {
      setOutput("Select a workspace variable first, then export it as CSV.");
      setWorkspaceTab("workspace");
      return;
    }
    const csv = valueToCsv(selectedVariable.value);
    if (!csv) {
      setOutput(`Workspace variable ${selectedVariable.name} is empty or not tabular enough to export as CSV.`);
      setWorkspaceTab("workspace");
      return;
    }
    downloadTextFile(`${selectedVariable.name}.csv`, csv, "text/csv;charset=utf-8");
    setOutput(`Exported workspace variable ${selectedVariable.name} to CSV.`);
    setWorkspaceTab("workspace");
  }, [selectedVariable, setWorkspaceTab]);
  const applyMatlabClassroomFixes = useCallback(() => {
    const fixed = normalizeMatlabPaste(code);
    if (fixed === code) {
      setOutput("No MATLAB/ZyBooks cleanup was needed for the active script.");
      return;
    }
    setCode(fixed);
    setOutput("Applied OpenMAT classroom cleanup for pasted MATLAB syntax.");
    setWorkspaceTab("console");
  }, [code, setCode, setWorkspaceTab]);

  const importScriptOrData = useCallback((event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const ext = String(file.name || "").toLowerCase().split(".").pop();
    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      try {
        captureRecoverySnapshot(`Import data/script: ${file.name}`);
        const raw = String(loadEvent.target?.result || "");
        if (ext === "m") {
          const document = createOpenMatDocument(file.name, raw);
          setDocuments((current) => [...current, document]);
          setActiveDocumentId(document.id);
          clearRunState();
          setOutput(`Imported MATLAB-style script ${file.name} into a new tab.`);
          return;
        }
        if (["csv", "tsv", "txt"].includes(ext)) {
          const rows = parseDelimitedRows(raw);
          if (!rows.length) {
            throw new Error("No numeric table rows were found in this file.");
          }
          const varName = String(file.name || "data")
            .replace(/\.[^.]+$/, "")
            .replace(/[^A-Za-z0-9_]+/g, "_")
            .replace(/^([^A-Za-z_])/, "_$1");
          const literal = tableToMatlabLiteral(rows);
          const previewPlot =
            rows[0]?.length >= 2
              ? `\n% Quick look\nplot(${varName}(:,1), ${varName}(:,2))\nxlabel('${varName} col 1')\nylabel('${varName} col 2')`
              : "";
          const codeText = `% Imported from ${file.name}\n${varName} = ${literal};\nrows = size(${varName}, 1)\ncols = size(${varName}, 2)${previewPlot}\n`;
          const document = createOpenMatDocument(`${varName}.m`, codeText);
          setDocuments((current) => [...current, document]);
          setActiveDocumentId(document.id);
          clearRunState();
          setOutput(`Imported ${file.name} as numeric data and created script ${varName}.m.`);
          return;
        }
        throw new Error("Supported imports here are .m, .csv, .tsv, and .txt.");
      } catch (error) {
        setOutput(`Error: Could not import ${file.name}. ${error.message}`);
        setWorkspaceTab("console");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  }, [captureRecoverySnapshot, clearRunState, setActiveDocumentId, setDocuments, setWorkspaceTab]);

  // Open a project folder: its .m and data files become tabs (paths kept, e.g. lib/beam.m),
  // and the main script (main*.m, run*.m, else the shallowest script) becomes the active tab.
  const openProjectFolder = useCallback(async (event) => {
    // copy first: clearing the input (so the same folder can be picked again) empties its live file list
    const list = Array.from(event.target.files || []);
    event.target.value = "";
    if (!list?.length) return;
    try {
      const files = await readPickedFiles(list);
      const names = Object.keys(files);
      if (!names.length) {
        setOutput("That folder has no .m or data files (.csv, .txt, .dat, .tsv, .json, .mat).");
        setWorkspaceTab("console");
        return;
      }
      captureRecoverySnapshot(`Open folder (${names.length} files)`);
      const main = guessMain(files);
      let next = upsertDocuments(documents, files, createOpenMatDocument);
      setDocuments(next);
      const mainDoc = next.find((doc) => doc.name === (main ?? names[0]));
      if (mainDoc) setActiveDocumentId(mainDoc.id);
      clearRunState();
      setOutput(
        `Opened ${names.length} file${names.length === 1 ? "" : "s"} as tabs: ${names.sort().join(", ")}.\n` +
        (main ? `Main script: ${main}. Press Run.` : "No script found (only function or data files): open a script tab to run."),
      );
      setWorkspaceTab("console");
    } catch (error) {
      setOutput(`Error: Could not open the folder. ${error.message}`);
      setWorkspaceTab("console");
    }
  }, [captureRecoverySnapshot, clearRunState, documents, setActiveDocumentId, setDocuments, setWorkspaceTab]);

  const createNewDocument = useCallback(() => {
    const document = createOpenMatDocument(getNextUntitledName(documents), "");
    setDocuments((current) => [...current, document]);
    setActiveDocumentId(document.id);
    clearRunState();
  }, [clearRunState, documents, setActiveDocumentId, setDocuments]);

  const renameActiveDocument = useCallback(() => {
    if (!activeDocument) return;
    const nextName = window.prompt("Rename script", activeDocument.name);
    if (!nextName) return;
    const trimmed = nextName.trim();
    if (!trimmed) return;
    setDocuments((current) =>
      current.map((doc) => (doc.id === activeDocument.id ? { ...doc, name: trimmed } : doc)),
    );
  }, [activeDocument, setDocuments]);

  const switchDocument = useCallback((documentId) => {
    if (!documentId || documentId === activeDocumentId) return;
    setActiveDocumentId(documentId);
    clearRunState();
  }, [activeDocumentId, clearRunState, setActiveDocumentId]);

  const closeDocument = useCallback((documentId) => {
    if (!documentId) return;
    captureRecoverySnapshot("Close script tab");
    if (documents.length <= 1) {
      resetWorkspace();
      return;
    }
    const currentIndex = documents.findIndex((doc) => doc.id === documentId);
    const nextDocuments = documents.filter((doc) => doc.id !== documentId);
    const nextActive =
      activeDocumentId === documentId
        ? nextDocuments[Math.max(0, currentIndex - 1)]?.id || nextDocuments[0]?.id
        : activeDocumentId;
    setDocuments(nextDocuments);
    setActiveDocumentId(nextActive);
    if (activeDocumentId === documentId) {
      clearRunState();
    }
  }, [activeDocumentId, captureRecoverySnapshot, clearRunState, documents, resetWorkspace, setActiveDocumentId, setDocuments]);

  const figureMeta = useMemo(() => extractFigureMeta(displayFigureJson), [displayFigureJson]);
  const openMatTutorContext = useMemo(() => {
    const activeName = activeDocument?.name || "untitled.m";
    const docsExcerpt = [
      "OpenMAT is MATLAB-like for matrix and numeric labs, but it is not a full MATLAB runtime.",
      "Best fit: compact numeric scripts, plotting, interactive sliders, and browser-native 3D demos.",
      "Known gaps: toolbox parity, some desktop/file workflows, full figure styling, full colorbar/colormap/shading parity.",
      "When debugging, distinguish parser syntax issues from unsupported MATLAB features.",
    ].join(" ");
    return {
      id: `openmat-${activeDocument?.id || "workspace"}-${workspaceTab}-${lastRunReport?.source || "idle"}`,
      title: `OpenMAT Assistant · ${activeName}`,
      summary: "Help the user translate MATLAB ideas into working OpenMAT scripts using the current editor tab, output, and docs context.",
      docsExcerpt,
      activeCode: (code || "").slice(0, 6000),
      output: (output || "").slice(0, 4000),
      lastRunStatus: lastRunReport?.status || "idle",
      lastRunSource: lastRunReport?.source || "none",
      lastRunFigureKind: lastRunReport?.figureKind || (plotKind === "3d" ? "3d" : "none"),
      lastRunPreview: lastRunReport?.outputPreview || "No recent run preview captured yet.",
    };
  }, [activeDocument?.id, activeDocument?.name, workspaceTab, lastRunReport, code, output, plotKind]);

  useEffect(() => {
    stateRef.current = {
      documents,
      activeDocumentId,
      activeDocument,
      code,
      output,
      workspaceItems: displayWorkspaceItems,
      figureJson: displayFigureJson,
      recoverySnapshot,
      workspaceMode,
      activeSimulation,
    };
  }, [activeDocument, activeDocumentId, activeSimulation, code, displayFigureJson, displayWorkspaceItems, documents, output, recoverySnapshot, workspaceMode]);

  useEffect(() => {
    const api = {
      registerExtension: registerOpenMatExtension,
      unregisterExtension: unregisterOpenMatExtension,
      listExtensions: () => listOpenMatExtensions().map(({ name }) => name),
      run: (source) => executeScript(String(source ?? stateRef.current.code ?? ""), { extensions: listOpenMatExtensions() }),
      setCode: (nextCode) => setCode(String(nextCode ?? "")),
      appendCode: (snippet) => setCode((prev) => `${prev}${prev.endsWith("\n") ? "" : "\n"}${String(snippet ?? "")}`),
      createDocument: (name = null, nextCode = "") => {
        const document = createOpenMatDocument(name || getNextUntitledName(stateRef.current.documents || []), String(nextCode ?? ""));
        setDocuments((current) => [...current, document]);
        setActiveDocumentId(document.id);
        return document.id;
      },
      renameDocument: (id, name) => {
        if (!id || !name) return;
        setDocuments((current) =>
          current.map((doc) => (doc.id === id ? { ...doc, name: String(name).trim() || doc.name } : doc)),
        );
      },
      setActiveDocument: (id) => {
        if (typeof id === "string") setActiveDocumentId(id);
      },
      listWorkbenches: () => SIMULATION_WORKSPACES.map(({ id, title, summary, controls, lesson }) => ({
        id,
        title,
        summary,
        controls,
        lessonTitle: lesson?.title || "",
      })),
      getWorkbench: (id) => simulationMap[id] || null,
      openWorkbench: (id) => {
        if (typeof id === "string" && simulationMap[id]) openSimulationWorkspace(id);
      },
      restoreLastSnapshot: () => restoreRecoverySnapshot(),
      getState: () => ({ ...stateRef.current }),
      exportSession: exportWorkspace,
      open3D: (config) => openGrapher({ mode: "3d", ...config }),
    };
    window.OpenMAT = api;
    window.dispatchEvent(new CustomEvent("openmat:ready", { detail: { extensions: api.listExtensions() } }));
    return () => {
      if (window.OpenMAT === api) delete window.OpenMAT;
    };
  }, [exportWorkspace, openGrapher, openSimulationWorkspace, restoreRecoverySnapshot, setActiveDocumentId, setCode, setDocuments, simulationMap]);

  useEffect(() => {
    if (!isResizingBrowserPane) return undefined;

    const handleMove = (event) => {
      const shellRect = shellRef.current?.getBoundingClientRect();
      if (!shellRect) return;
      const nextWidth = event.clientX - shellRect.left;
      const clamped = Math.max(280, Math.min(520, nextWidth));
      setBrowserPaneWidth(Math.round(clamped));
    };

    const handleUp = () => {
      setIsResizingBrowserPane(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    document.body.style.cursor = "ew-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizingBrowserPane, setBrowserPaneWidth]);

  useEffect(() => {
    if (!isResizingRightPane) return undefined;

    const handleMove = (event) => {
      const shellRect = shellRef.current?.getBoundingClientRect();
      if (!shellRect) return;
      const nextWidth = shellRect.right - event.clientX;
      const clamped = Math.max(300, Math.min(820, nextWidth));
      setRightPaneWidth(Math.round(clamped));
    };

    const handleUp = () => {
      setIsResizingRightPane(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    document.body.style.cursor = "ew-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizingRightPane, setRightPaneWidth]);

  useEffect(() => {
    if (!isResizingSimCenter) return undefined;

    const handleMove = (event) => {
      const shellRect = shellRef.current?.getBoundingClientRect();
      if (!shellRect) return;
      const nextPercent = ((event.clientX - shellRect.left) / shellRect.width) * 100;
      const clamped = Math.max(28, Math.min(62, nextPercent));
      setSimEditorWidth(Math.round(clamped));
    };

    const handleUp = () => {
      setIsResizingSimCenter(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    document.body.style.cursor = "ew-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizingSimCenter, setSimEditorWidth]);

  const isPlotFocused = plotPanelMode === "focus";
  const togglePlotFocus = useCallback(() => {
    if (isPlotFocused) {
      setPlotPanelMode("pane");
      setSidebarOpen(true);
      return;
    }
    setPlotPanelMode("focus");
    setSidebarOpen(false);
  }, [isPlotFocused, setPlotPanelMode]);
  const rightPaneCssWidth = isPlotFocused
    ? "min(100%, max(56vw, 760px))"
    : `min(100%, ${rightPaneWidth}px)`;
  const browserPaneCssWidth = `clamp(280px, ${browserPaneWidth}px, 520px)`;
  const updateControlValue = useCallback((name, nextValue) => {
    const spec = controlSpecs.find((control) => control.name === name);
    if (!spec) return;
    const clamped = clampValue(Number(nextValue), spec.min, spec.max);
    const snapped = spec.step > 0
      ? Number((Math.round((clamped - spec.min) / spec.step) * spec.step + spec.min).toFixed(6))
      : clamped;
    const nextControls = { ...controlValues, [name]: snapped };
    setControlValues(nextControls);
    runCode(nextControls);
  }, [controlSpecs, controlValues, runCode, setControlValues]);

  const toggleAnimatedControl = useCallback((name) => {
    setControlPlayback((current) => ({
      ...current,
      [name]: {
        playing: !(current[name]?.playing ?? false),
      },
    }));
  }, [setControlPlayback]);

  const resetAnimatedControl = useCallback((name) => {
    const spec = controlSpecs.find((control) => control.name === name);
    if (!spec) return;
    const resetValue = spec.defaultValue ?? spec.min;
    const nextControls = { ...controlValuesRef.current, [name]: resetValue };
    setControlPlayback((current) => ({
      ...current,
      [name]: {
        playing: false,
      },
    }));
    setControlValues(nextControls);
    runCode(nextControls);
  }, [controlSpecs, runCode, setControlPlayback, setControlValues]);

  const stepAnimatedControls = useCallback(() => {
    const animatedControls = controlSpecs.filter(
      (control) => control.type === "animate" && controlPlayback[control.name]?.playing,
    );
    if (!animatedControls.length) return;

    const nextControls = { ...controlValuesRef.current };
    const stoppedNames = [];

    animatedControls.forEach((control) => {
      const currentValue = Object.prototype.hasOwnProperty.call(nextControls, control.name)
        ? Number(nextControls[control.name])
        : control.value;
      let nextValue = currentValue + control.step * (control.speed || 1);
      if (nextValue > control.max + 1e-9) {
        if (control.loop) {
          nextValue = control.min;
        } else {
          nextValue = control.max;
          stoppedNames.push(control.name);
        }
      }
      nextControls[control.name] = Number(nextValue.toFixed(6));
    });

    if (stoppedNames.length) {
      setControlPlayback((current) => {
        const next = { ...current };
        stoppedNames.forEach((name) => {
          next[name] = { playing: false };
        });
        return next;
      });
    }

    setControlValues(nextControls);
    runCode(nextControls);
  }, [controlPlayback, controlSpecs, runCode, setControlPlayback, setControlValues]);

  useEffect(() => {
    const hasActiveAnimation = controlSpecs.some(
      (control) => control.type === "animate" && controlPlayback[control.name]?.playing,
    );
    if (!hasActiveAnimation) return undefined;

    const timer = window.setInterval(() => {
      stepAnimatedControls();
    }, 80);

    return () => window.clearInterval(timer);
  }, [controlPlayback, controlSpecs, stepAnimatedControls]);

  return (
    <div
      ref={shellRef}
      className="flex h-full min-h-0 flex-col overflow-hidden rounded-[24px] border"
      style={{
        background: C.surface,
        borderColor: C.border,
        color: C.text,
        boxShadow: `0 24px 70px ${C.pageGlow}`,
      }}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2"
        style={{ background: C.surface3, borderColor: C.border }}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="rounded-md px-2 py-1 text-[11px] font-bold uppercase tracking-[0.22em]"
              style={{ background: C.surface2, color: C.blue }}
            >
              OpenMAT
            </div>
            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-2">
                <div className="truncate text-sm font-semibold">{activeDocument?.name || "untitled.m"}</div>
                <button
                  type="button"
                  onClick={renameActiveDocument}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold"
                  style={{ borderColor: C.border, background: C.surface, color: C.text }}
                  title="Rename current script"
                >
                  <Pencil className="h-3 w-3" />
                  Rename
                </button>
              </div>
              <div className="text-[11px]" style={{ color: C.muted }}>
                Write MATLAB-style code, inspect variables, and explore simulations.
              </div>
            </div>
            <div className="ml-2 inline-flex rounded-lg border p-1" style={{ borderColor: C.border, background: C.surface }}>
              {[
                { id: "script", label: interfaceLevel === "guided" ? "Code" : "Script Mode" },
                { id: "sim", label: interfaceLevel === "guided" ? "Simulations" : "Simulation Mode" },
              ].map((mode) => {
                const active = workspaceMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => {
                      setWorkspaceMode(mode.id);
                      if (mode.id === "sim" && activeSimulation?.id) {
                        setActiveSimulationId(activeSimulation.id);
                      }
                    }}
                    className="rounded-md px-2.5 py-1 text-[11px] font-semibold"
                    style={{
                      background: active ? C.surface2 : "transparent",
                      color: active ? C.text : C.muted,
                    }}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>
            <div className="inline-flex rounded-lg border p-1" style={{ borderColor: C.border, background: C.surface }} aria-label="Interface level">
              {[{ id: "guided", label: "Guided" }, { id: "advanced", label: "Advanced" }].map((level) => {
                const active = interfaceLevel === level.id;
                return (
                  <button
                    key={level.id}
                    type="button"
                    onClick={() => setInterfaceLevel(level.id)}
                    className="rounded-md px-2.5 py-1 text-[11px] font-semibold"
                    style={{ background: active ? C.surface2 : "transparent", color: active ? C.text : C.muted }}
                    aria-pressed={active}
                  >
                    {level.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {interfaceLevel === "advanced" && (
            <>
              <button
                type="button"
                onClick={() => startInteractiveTour()}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
                title="Launch the interactive OpenMAT getting-started tour"
              >
                <Play className="h-3.5 w-3.5" />
                Start Tour
              </button>
              <button
                type="button"
                onClick={() => setSidebarOpen((value) => !value)}
                className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
              >
                {sidebarOpen ? "Hide Browser" : "Show Browser"}
              </button>
              <button
                type="button"
                onClick={exportWorkspace}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
              >
                <Download className="h-3.5 w-3.5" />
                Export Session
              </button>
              <button
                type="button"
                onClick={() => importRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
              >
                <Upload className="h-3.5 w-3.5" />
                Import Session
              </button>
              <button
                type="button"
                onClick={exportActiveDocument}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
              >
                <Download className="h-3.5 w-3.5" />
                Export .m
              </button>
              <button
                type="button"
                onClick={() => dataImportRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
              >
                <Upload className="h-3.5 w-3.5" />
                Import .m / CSV
              </button>
              <button
                type="button"
                onClick={applyMatlabClassroomFixes}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
                title="Normalize common pasted MATLAB or ZyBooks syntax before running it in OpenMAT"
              >
                <Pencil className="h-3.5 w-3.5" />
                Fix MATLAB
              </button>
              {normalizeImportedDocuments(recoverySnapshot?.documents) && (
                <button
                  type="button"
                  onClick={restoreRecoverySnapshot}
                  className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                  style={{ borderColor: C.border, background: C.surface, color: C.text }}
                  title={recoverySnapshot?.reason ? `Restore: ${recoverySnapshot.reason}` : "Restore last snapshot"}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Restore
                </button>
              )}
              <button
                type="button"
                onClick={resetWorkspace}
                className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ background: C.surface, borderColor: C.border, color: C.text }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reset
              </button>
              {surfaceConfig && (
                <button
                  type="button"
                  onClick={() => openGrapher(surfaceConfig)}
                  className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                  style={{ borderColor: C.border, background: C.surface, color: C.text }}
                >
                  Separate 3D
                </button>
              )}
            </>
          )}
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
            style={{ borderColor: C.border, background: C.surface, color: C.text }}
            title="Open OpenMAT help"
          >
            <CircleHelp className="h-3.5 w-3.5" />
            Help
          </button>
          <OpenMatTooltip content={workspaceMode === "sim" ? "Run the current workbench model. Static workbenches use Run plus sliders instead of a Play button." : "Run the current OpenMAT script and refresh the figure, workspace, and console."}>
            <button
              type="button"
              onClick={running ? () => backgroundRunner.stop() : () => runCode()}
              title={running ? "Stop the script that is running" : undefined}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 ${runButtonHighlight.className}`}
              style={{ background: running ? "linear-gradient(135deg, #b4233a, #c2410c)" : "linear-gradient(135deg, #0f8d85, #1769d1)", borderColor: "transparent", ...runButtonHighlight.style }}
            >
              {running ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {running ? "Stop" : "Run"}
            </button>
          </OpenMatTooltip>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold"
            style={{ borderColor: C.border, background: C.surface, color: C.text }}
            title="Close OpenMAT"
          >
            <X className="h-3.5 w-3.5" />
            Close
          </button>
        </div>
      </div>
      <input
        ref={importRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={importWorkspace}
      />
      <input
        ref={dataImportRef}
        type="file"
        accept=".m,.csv,.tsv,.txt"
        className="hidden"
        onChange={importScriptOrData}
      />
      <input
        ref={folderImportRef}
        type="file"
        multiple
        webkitdirectory=""
        directory=""
        className="hidden"
        aria-label="Open project folder"
        onChange={openProjectFolder}
      />

      {workspaceMode === "sim" ? (
        interfaceLevel === "guided" ? (
          <OpenMatGuidedSimulation
            simulations={SIMULATION_WORKSPACES}
            activeSimulation={activeSimulation}
            onOpenSimulation={openSimulationWorkspace}
            onRun={runCode}
            running={running}
            controlSpecs={controlSpecs}
            controlValues={controlValues}
            onUpdateControl={updateControlValue}
            enrichment={activeWorkbenchEnrichment}
            workspaceItems={displayWorkspaceItems}
            metricCards={simulationMetricCards}
            figureJson={displayFigureJson}
            surfaceConfig={surfaceConfig}
            plotKind={plotKind}
            setPlotKind={setPlotKind}
            C={C}
            openGrapher={openGrapher}
            authoredElements={displayedSimElements}
            onOpenAdvanced={() => setInterfaceLevel("advanced")}
          />
        ) : (
        <div className="flex min-h-0 flex-1">
          <div className="flex w-14 shrink-0 flex-col border-r" style={{ borderColor: C.border, background: C.surface3 }}>
            {[
              { id: "models", label: "Models", icon: Waves },
              { id: "project", label: "Project", icon: Rows3 },
              { id: "geometry", label: "Geometry", icon: Pencil },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = simLeftTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSimLeftTab((current) => current === tab.id ? "" : tab.id)}
                  className="m-2 inline-flex h-10 items-center justify-center rounded-xl border"
                  style={{ borderColor: active ? C.blue : C.border, background: active ? C.surface2 : C.surface, color: active ? C.blue : C.muted }}
                  title={tab.label}
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}
          </div>

          {simLeftTab && (
            <div className="flex w-[280px] shrink-0 flex-col border-r" style={{ borderColor: C.border, background: C.surface3 }}>
              <div className="border-b px-4 py-3" style={{ borderColor: C.border }}>
                <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                  {simLeftTab === "models" ? "Simulation Browser" : simLeftTab === "project" ? "Project Tree" : "Geometry Authoring"}
                </div>
                <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                  {simLeftTab === "models"
                    ? "Choose guided labs and swap between simulation families."
                    : simLeftTab === "project"
                      ? "Toggle the support panels you need instead of showing everything at once."
                      : "Place simple scene geometry, then convert it into rods, springs, masses, and anchors."}
                </div>
              </div>
              <div className="min-h-0 flex-1 overflow-auto p-3">
                {simLeftTab === "models" ? (
                  <div className="space-y-3">
                    {SIMULATION_WORKSPACES.map((simulation) => {
                      const active = activeSimulation?.id === simulation.id;
                      const enrichment = getWorkbenchEnrichment(simulation.id);
                      const presetCount = (enrichment?.materials?.length || 0) + ((workbenchPresetStore?.[simulation.id] || []).length);
                      const benchmarkCount = enrichment?.benchmarks?.length || 0;
                      return (
                        <button
                          key={simulation.id}
                          type="button"
                          onClick={() => openSimulationWorkspace(simulation.id)}
                          className="block w-full rounded-2xl border px-3 py-3 text-left"
                          style={{ borderColor: active ? C.blue : C.border, background: active ? C.surface : C.surface2 }}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="text-sm font-semibold">{simulation.title}</div>
                            <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ background: active ? "rgba(23, 105, 209, 0.14)" : C.surface, color: active ? C.blue : C.muted }}>
                              {active ? "Loaded" : "Open"}
                            </span>
                          </div>
                          <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                            {simulation.summary}
                          </div>
                          {(enrichment?.units || enrichment?.startHere?.length || benchmarkCount || presetCount) && (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {enrichment?.units?.system && (
                                <span className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ background: C.surface, color: C.blue }}>
                                  {enrichment.units.system}
                                </span>
                              )}
                              {benchmarkCount > 0 && (
                                <span className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ background: C.surface, color: C.text }}>
                                  {benchmarkCount} benchmark{benchmarkCount === 1 ? "" : "s"}
                                </span>
                              )}
                              {presetCount > 0 && (
                                <span className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ background: C.surface, color: C.text }}>
                                  {presetCount} preset{presetCount === 1 ? "" : "s"}
                                </span>
                              )}
                            </div>
                          )}
                          {enrichment?.startHere?.[0] && (
                            <div className="mt-3 rounded-xl border px-3 py-2 text-[11px] leading-5" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
                              {enrichment.startHere[0]}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : simLeftTab === "project" ? (
                  <div className="space-y-3">
                    {simulationTreeItems.map((section) => (
                      <div key={section.id} className="rounded-2xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: C.hint }}>
                          {section.title}
                        </div>
                        <div className="mt-1 text-sm font-semibold">{section.detail}</div>
                        <div className="mt-2 grid gap-2">
                          {section.lines.map((line) => (
                            <div key={line} className="rounded-xl border px-3 py-2 text-xs" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                              {line}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="rounded-2xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: C.hint }}>
                        Add primitive
                      </div>
                      <div className="grid gap-2">
                        {[
                          { type: "line", label: "Add Rod Line", tip: "Create a straight member you can later treat as a beam, rod, or spring-like connector." },
                          { type: "rect", label: "Add Rect / Wall Block", tip: "Create a block or wall shape. This is useful for masses, housings, and fixed supports." },
                          { type: "circle", label: "Add Body Circle", tip: "Create a circular body or bob. Good for simple masses, rollers, or pulley-like placeholders." },
                          { type: "point", label: "Add Joint Point", tip: "Create a free point marker you can use as a joint, pivot, or reference point." },
                          { type: "force", label: "Add Force Arrow", tip: "Create an applied load arrow with a direction and magnitude." },
                          { type: "support", label: "Add Support", tip: "Create a support symbol to mark where the model is constrained or reacts." },
                          { type: "moment", label: "Add Moment", tip: "Create a rotational load marker for torques or moments." },
                          { type: "dimension", label: "Add Dimension", tip: "Create a measurement marker to show span, width, height, or spacing." },
                        ].map((item) => (
                          <OpenMatTooltip key={item.type} content={item.tip} fullWidth>
                            <button
                              type="button"
                              onClick={() => addSimulationElement(item.type)}
                              className="w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold"
                              style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                            >
                              {item.label}
                            </button>
                          </OpenMatTooltip>
                        ))}
                      </div>
                      <OpenMatTooltip content="Open ScratchPad directly in geometry-select mode so you can choose or edit one shape and send it back into this workbench." fullWidth>
                        <button
                          type="button"
                          onClick={openScratchGeometryTool}
                          className="mt-3 w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          Open ScratchPad
                        </button>
                      </OpenMatTooltip>
                      <div className="mt-2 text-[11px] leading-5" style={{ color: C.muted }}>
                        Opens ScratchPad directly in Geo Select mode so you can choose one shape and send it back here.
                      </div>
                      <OpenMatTooltip content="Bring the currently selected ScratchPad shape into the simulation. If a scene part is selected first, that part will be replaced." fullWidth>
                        <button
                          type="button"
                          onClick={importScratchGeometry}
                          className="mt-3 w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          Import Scratch Geometry
                        </button>
                      </OpenMatTooltip>
                      <div className="mt-2 text-[11px] leading-5" style={{ color: C.muted }}>
                        Imports the currently selected ScratchPad shape. If a scene part is selected first, the imported shape replaces that part.
                      </div>
                      <div className="mt-2 text-[11px] leading-5" style={{ color: C.muted }}>
                        Tip: use the Properties rail to rename parts, mark them as Fixed, Member, Spring, or Mass, and start a Mate from any attachment point.
                      </div>
                      <OpenMatTooltip content="Refresh any scene parts that are still linked to their original ScratchPad geometry." fullWidth>
                        <button
                          type="button"
                          onClick={syncScratchGeometry}
                          className="mt-3 w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          Sync Linked Scratch Geometry
                        </button>
                      </OpenMatTooltip>
                      <div className="mt-2 text-[11px] leading-5" style={{ color: C.muted }}>
                        Keeps imported scratch shapes live-linked so later edits update here too.
                      </div>
                      <OpenMatTooltip content="Convert the built-in workbench scene into editable parts so you can select, replace, delete, or mate them." fullWidth>
                        <button
                          type="button"
                          onClick={loadGuidedScenePrimitives}
                          className="mt-3 w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          Load Guided Scene Primitives
                        </button>
                      </OpenMatTooltip>
                      <div className="mt-2 text-[11px] leading-5" style={{ color: C.muted }}>
                        Converts the current guided lab into editable primitives so you can delete, replace, or annotate parts directly.
                      </div>
                    </div>
                    <div className="rounded-2xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: C.hint }}>
                        Scene objects
                      </div>
                      {liveSimElements.length ? (
                        <div className="grid gap-2">
                          {liveSimElements.map((element) => {
                            const active = element.id === selectedSimElementId;
                            const roleMeta = getSimulationRoleMeta(element.role);
                            return (
                              <OpenMatTooltip key={element.id} content={`Double-click to open this part in ScratchPad for geometry editing.`} fullWidth>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedSimElementId(element.id);
                                    setSelectedAttachmentId("");
                                    setSimRightTab("properties");
                                  }}
                                  onDoubleClick={() => openSelectedElementInScratchPad(element.id)}
                                  className="w-full rounded-xl border px-3 py-2 text-left"
                                  style={{ borderColor: active ? C.blue : C.border, background: active ? C.surface2 : C.surface, color: C.text }}
                                >
                                  <div className="text-sm font-semibold">{element.name}</div>
                                  <div className="mt-1 text-[11px]" style={{ color: C.muted }}>
                                    {roleMeta.label} • {element.type}
                                  </div>
                                </button>
                              </OpenMatTooltip>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="rounded-xl border px-3 py-4 text-sm" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                          No custom geometry yet. Add a primitive to start building your own scene.
                        </div>
                      )}
                    </div>
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Benchmark validation
                        </div>
                        <button
                          type="button"
                          onClick={runBenchmarkSuite}
                          className="rounded-lg border px-3 py-1.5 text-[11px] font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          Run Benchmarks
                        </button>
                      </div>
                      {activeWorkbenchEnrichment?.benchmarks?.length ? (
                        <div className="space-y-2">
                          {activeWorkbenchEnrichment.benchmarks.map((benchmark) => {
                            const result = benchmarkResults.find((item) => item.id === benchmark.id);
                            const pass = result?.pass;
                            return (
                              <div key={benchmark.id} className="rounded-xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface2 }}>
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <div className="text-sm font-semibold">{benchmark.label}</div>
                                    <div className="mt-1 text-[11px] leading-5" style={{ color: C.muted }}>
                                      {benchmark.description}
                                    </div>
                                  </div>
                                  <span
                                    className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]"
                                    style={{
                                      background: pass == null ? C.surface : pass ? "rgba(44, 182, 125, 0.16)" : "rgba(220, 38, 38, 0.16)",
                                      color: pass == null ? C.muted : pass ? C.green : C.red,
                                    }}
                                  >
                                    {pass == null ? "Ready" : pass ? "Pass" : "Check"}
                                  </span>
                                </div>
                                {result?.checks?.length > 0 && (
                                  <div className="mt-3 grid gap-2">
                                    {result.checks.map((check) => (
                                      <div key={`${benchmark.id}-${check.name}`} className="rounded-lg border px-3 py-2 text-[11px]" style={{ borderColor: C.border, background: C.surface }}>
                                        <div className="font-semibold" style={{ color: check.pass ? C.green : C.text }}>
                                          {check.name}
                                        </div>
                                        <div className="mt-1 leading-5" style={{ color: C.muted }}>
                                          expected {check.expected}{formatUnit(check.unit)} +/- {check.tolerance}{formatUnit(check.unit)}; actual {check.actual == null ? "n/a" : check.actual}{formatUnit(check.unit)}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                                {result?.error && (
                                  <div className="mt-3 rounded-lg border px-3 py-2 text-[11px]" style={{ borderColor: C.border, background: C.surface, color: C.red }}>
                                    {result.error}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-sm" style={{ color: C.muted }}>
                          No benchmark checks are defined for this workbench yet.
                        </div>
                      )}
                    </div>
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Parameter study
                        </div>
                        <button
                          type="button"
                          onClick={runParameterStudy}
                          disabled={!parameterStudyReady}
                          className="rounded-lg border px-3 py-1.5 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          Run Study
                        </button>
                      </div>
                      <div className="grid gap-3 md:grid-cols-2">
                        <label className="grid gap-1">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>
                            Sweep control
                          </span>
                          <select
                            value={activeParameterStudy?.controlName || parameterStudyControls[0]?.name || ""}
                            onChange={(event) => updateParameterStudyConfig("controlName", event.target.value)}
                            disabled={!parameterStudyControls.length}
                            className="rounded-xl border px-3 py-2 text-sm"
                            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                          >
                            {!parameterStudyControls.length && <option value="">Run the model to load controls</option>}
                            {parameterStudyControls.map((control) => (
                              <option key={control.name} value={control.name}>
                                {control.name}{formatUnit(getControlUnit(activeWorkbenchEnrichment, control.name))}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="grid gap-1">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>
                            Track output
                          </span>
                          <select
                            value={activeParameterStudy?.outputName || numericWorkspaceOutputs[0]?.name || ""}
                            onChange={(event) => updateParameterStudyConfig("outputName", event.target.value)}
                            disabled={!numericWorkspaceOutputs.length}
                            className="rounded-xl border px-3 py-2 text-sm"
                            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                          >
                            {!numericWorkspaceOutputs.length && <option value="">Run the model to load results</option>}
                            {numericWorkspaceOutputs.map((item) => (
                              <option key={item.name} value={item.name}>
                                {item.name}{formatUnit(getWorkspaceUnit(activeWorkbenchEnrichment, item.name))}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="grid gap-1 md:col-span-2">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>
                            Samples
                          </span>
                          <input
                            type="range"
                            min={3}
                            max={9}
                            step={1}
                            value={Math.max(3, Math.min(9, Number(activeParameterStudy?.sampleCount) || 5))}
                            onChange={(event) => updateParameterStudyConfig("sampleCount", Number(event.target.value))}
                            className="w-full accent-sky-500"
                          />
                        </label>
                      </div>
                      {parameterStudyResults.length > 0 && (
                        <div className="mt-3 grid gap-2">
                          {parameterStudyResults.map((row, index) => (
                            <div key={`${row.controlName}-${index}`} className="rounded-xl border px-3 py-2 text-[11px]" style={{ borderColor: C.border, background: C.surface2 }}>
                              <div className="font-semibold">
                                {row.controlName} = {row.controlValue}{formatUnit(getControlUnit(activeWorkbenchEnrichment, row.controlName))}
                              </div>
                              <div className="mt-1" style={{ color: C.muted }}>
                                {row.outputName}: {row.outputValue == null ? "n/a" : row.outputValue}{formatUnit(row.unit)}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex min-w-0 flex-1">
            <div className="flex min-w-0 flex-1 flex-col" style={{ width: `${simEditorWidth}%` }}>
              <div className="border-b px-4 py-3" style={{ borderColor: C.border, background: C.surface2 }}>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                      Script Editor
                    </div>
                    <div className="mt-1 text-sm font-semibold">{activeDocument?.name || "untitled.m"}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={createNewDocument}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border"
                      style={{ borderColor: C.border, background: C.surface, color: C.text }}
                      title="New script tab"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={renameActiveDocument}
                      className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold"
                      style={{ borderColor: C.border, background: C.surface, color: C.text }}
                    >
                      <Pencil className="h-3 w-3" />
                      Rename
                    </button>
                  </div>
                </div>
                <div className="mt-3 flex min-w-0 items-end gap-1 overflow-x-auto pb-1">
                  {documents.map((document) => {
                    const active = document.id === activeDocument?.id;
                    return (
                      <button
                        key={document.id}
                        type="button"
                        onClick={() => switchDocument(document.id)}
                        className="inline-flex items-center gap-2 rounded-t-lg border border-b-0 px-3 py-1.5 pr-2 text-xs font-semibold"
                        style={{ background: active ? C.surface : C.surface2, borderColor: C.border, color: active ? C.text : C.muted }}
                        title={document.name}
                      >
                        <span className={crowdedTabs ? "max-w-[74px] truncate" : "max-w-[116px] truncate"} title={document.name}>
                          {compactDocumentLabel(document.name, crowdedTabs)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="min-h-0 flex-1 p-2 md:p-3">
                <Editor
                  height="100%"
                  beforeMount={setupOpenCalcMonaco}
                  defaultLanguage="openmat"
                  language="openmat"
                  theme={monacoTheme}
                  value={code}
                  onChange={(value) => setCode(value || "")}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 13,
                    lineHeight: 21,
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    wordWrap: "on",
                    padding: { top: 14, bottom: 14 },
                  }}
                  onMount={(editor, monaco) => {
                    monacoRef.current = monaco;
                    monaco.editor.setTheme(monacoTheme);
                    editor.addCommand(1024 | 3, () => {
                      runCode();
                    });
                  }}
                />
              </div>
            </div>

            <div
              className="hidden w-2 shrink-0 cursor-ew-resize border-l border-r lg:flex lg:items-center lg:justify-center"
              style={{ borderColor: C.border, background: C.surface3 }}
              onMouseDown={(event) => {
                event.preventDefault();
                setIsResizingSimCenter(true);
              }}
              title="Drag to resize editor and viewport"
            >
              <div className="h-12 w-1 rounded-full" style={{ background: C.border }} />
            </div>

            <div className="flex min-w-0 flex-1 flex-col">
              <div className="border-b px-4 py-3" style={{ borderColor: C.border, background: C.surface2 }}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                      Viewport
                    </div>
                    <div className="mt-1 text-sm font-semibold">{activeSimulation?.title || "Simulation"}</div>
                    <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                      {activeSimulation?.summary || "A guided simulation scene built on the same plotting and workspace engine."}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {activeSimulationTour && (
                      <button
                        type="button"
                        onClick={() => startInteractiveTour(activeSimulationTour.id)}
                        className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                        style={{ borderColor: C.border, background: C.surface, color: C.text }}
                        title="Start an interactive tour for this workbench"
                      >
                        {interactiveTour?.active && activeInteractiveTour?.id === activeSimulationTour.id ? "Restart Tour" : "Start Tour"}
                      </button>
                    )}
                    {surfaceConfig && (
                      <button
                        type="button"
                        onClick={() => setPlotKind((current) => current === "3d" ? "2d" : "3d")}
                        className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                        style={{ borderColor: C.border, background: C.surface, color: C.text }}
                      >
                        {plotKind === "3d" ? "Show 2D" : "Show 3D"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={revertSimulationScene}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${reloadLabHighlight.className}`}
                      style={{ borderColor: C.border, background: C.surface, color: C.text, ...reloadLabHighlight.style }}
                      title="Restore the default editable scene for this workbench"
                    >
                      Reload Lab
                    </button>
                    <button
                      type="button"
                      onClick={refreshSimulationModel}
                      className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                      style={{ borderColor: C.blue, background: "rgba(23, 105, 209, 0.12)", color: C.blue }}
                      title="Rerun the current script and slider state without wiping your scene edits"
                    >
                      Refresh Model
                    </button>
                  </div>
                </div>
              </div>
              <div className="relative min-h-0 flex-1 p-3">
                {interactiveTour?.active && activeInteractiveTour && activeInteractiveTour.simulationId === activeSimulationId && (
                  <div
                    className="pointer-events-auto absolute z-20 w-[340px] rounded-2xl border p-4 shadow-2xl"
                    style={{
                      ...interactiveTourOverlayPosition,
                      borderColor: C.border,
                      background: "linear-gradient(180deg, rgba(23,105,209,0.18), rgba(8,15,31,0.92))",
                      backdropFilter: "blur(12px)",
                    }}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Interactive Tour
                        </div>
                        <div className="mt-1 text-sm font-semibold">
                          {activeInteractiveTour.title}
                        </div>
                        <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                          {activeInteractiveTour.subtitle}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: C.surface, color: C.blue }}>
                          {interactiveTour.stepIndex >= activeInteractiveTour.steps.length ? "Complete" : `Step ${interactiveTourProgressLabel}`}
                        </span>
                        <button
                          type="button"
                          onClick={closeInteractiveTour}
                          className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                          style={{ borderColor: C.border, background: C.surface, color: C.text }}
                        >
                          Close
                        </button>
                      </div>
                    </div>
                    {interactiveTour.stepIndex < activeInteractiveTour.steps.length ? (
                      <div className="mt-3 rounded-xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="text-sm font-semibold">{activeInteractiveTourStep?.title}</div>
                        <div className="mt-1 text-xs leading-6" style={{ color: C.muted }}>
                          {activeInteractiveTourStep?.body}
                        </div>
                        <div className="mt-3 text-[11px]" style={{ color: C.hint }}>
                          Look for the blinking highlighted control in the real UI. The tour advances automatically when you complete that step.
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 rounded-xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="text-sm font-semibold">Tour complete</div>
                        <div className="mt-1 text-xs leading-6" style={{ color: C.muted }}>
                          You have run the bench, played the motion, selected a part, changed the original model, and restored the default scene. Restart it any time from Start Tour.
                        </div>
                      </div>
                    )}
                  </div>
                )}
                <div
                  className={`rounded-[28px] ${viewportHighlight.className}`}
                  style={viewportHighlight.style}
                >
                  <OpenMatSimulationViewport
                    activeSimulation={activeSimulation}
                    workspaceItems={displayWorkspaceItems}
                    figureJson={displayFigureJson}
                    surfaceConfig={surfaceConfig}
                    plotKind={plotKind}
                    setPlotKind={setPlotKind}
                    C={C}
                    openGrapher={openGrapher}
                    authoredElements={displayedSimElements}
                    selectedElementId={selectedSimElementId}
                    selectedAttachmentId={selectedAttachmentId}
                    mateSource={pendingMateSource}
                    onSelectElement={(id) => {
                      setSelectedSimElementId(id);
                      setSelectedAttachmentId("");
                      setPendingMateSource(null);
                      setSimRightTab("properties");
                    }}
                    onDoubleSelectElement={openSelectedElementInScratchPad}
                    onSelectAttachment={(id) => {
                      setSelectedAttachmentId(id);
                      setSimRightTab("properties");
                    }}
                    onCompleteMate={completeMateToAttachment}
                    onDragAttachment={dragSimulationAttachment}
                    onClearSelection={() => {
                      setSelectedSimElementId("");
                      setSelectedAttachmentId("");
                      setPendingMateSource(null);
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {simRightTab && (
            <div className="flex w-[340px] shrink-0 flex-col border-l" style={{ borderColor: C.border, background: C.surface2 }}>
              <div className="border-b px-4 py-3" style={{ borderColor: C.border }}>
                <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                  {simRightTab === "params" ? "Parameters" : simRightTab === "results" ? "Results" : simRightTab === "assembly" ? "Assembly" : simRightTab === "console" ? "Console" : simRightTab === "workspace" ? "Workspace" : simRightTab === "properties" ? "Properties" : "Reference"}
                </div>
                <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                  Toggle only the panel you need while keeping the editor and viewport side by side.
                </div>
              </div>
              <div className="min-h-0 flex-1 overflow-auto p-3">
                {simRightTab === "params" && (
                  <div className="space-y-3">
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        Use this workbench
                      </div>
                      <div className="grid gap-2">
                        {getSimulationQuickStart(activeSimulation, controlSpecs.some((control) => control.type === "animate")).slice(0, 2).map((item) => (
                          <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                            {item}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="text-sm font-semibold">{activeSimulation.title}</div>
                      <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                        {activeSimulation.summary}
                      </div>
                    </div>
                    {activeWorkbenchEnrichment?.startHere?.length > 0 && (
                      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Start Here
                        </div>
                        <div className="grid gap-2">
                          {activeWorkbenchEnrichment.startHere.map((item) => (
                            <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                              {item}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {activeWorkbenchEnrichment?.units && (
                      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="mb-1 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Units
                        </div>
                        <div className="text-xs leading-5" style={{ color: C.muted }}>
                          {activeWorkbenchEnrichment.units.system}
                        </div>
                      </div>
                    )}
                    {activeWorkbenchPresets.length > 0 && (
                      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                            Materials & Presets
                          </div>
                          <button
                            type="button"
                            onClick={saveCurrentWorkbenchPreset}
                            className="rounded-lg border px-2.5 py-1 text-[11px] font-semibold"
                            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                          >
                            Save Current
                          </button>
                        </div>
                        <div className="grid gap-2">
                          {activeWorkbenchPresets.map((preset) => {
                            const isCustom = String(preset.id || "").startsWith("custom-");
                            return (
                              <div key={preset.id || preset.label} className="rounded-xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface2 }}>
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <div className="text-sm font-semibold">{preset.label}</div>
                                    <div className="mt-1 text-[11px] leading-5" style={{ color: C.muted }}>
                                      {preset.description}
                                    </div>
                                  </div>
                                  {isCustom && (
                                    <button
                                      type="button"
                                      onClick={() => removeWorkbenchPreset(preset.id)}
                                      className="rounded-lg border px-2 py-1 text-[11px] font-semibold"
                                      style={{ borderColor: C.border, background: C.surface, color: C.red }}
                                    >
                                      Delete
                                    </button>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => applyWorkbenchPreset(preset)}
                                  className="mt-3 w-full rounded-lg border px-3 py-2 text-xs font-semibold"
                                  style={{ borderColor: C.border, background: C.surface, color: C.text }}
                                >
                                  Apply Preset
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {!controlSpecs.some((control) => control.type === "animate") && (
                      <div className="rounded-2xl border p-4 text-xs leading-5" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
                        This workbench is a static analysis setup, so there is no Play button here. Use <span style={{ color: C.text, fontWeight: 700 }}>Run</span> once, then adjust the sliders to refresh the model.
                      </div>
                    )}
                    {selectedSimElementSliderControls.length > 0 && (
                      <div
                        className={`rounded-2xl border p-4 ${selectedControlsHighlight.className}`}
                        style={{ borderColor: C.border, background: C.surface, ...selectedControlsHighlight.style }}
                      >
                        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Selected Part Controls
                        </div>
                        <div className="text-[11px] leading-5" style={{ color: C.muted }}>
                          Slider-ready properties from the selected simulation object appear here automatically.
                        </div>
                      </div>
                    )}
                    {controlSpecs.map((control) => {
                      const currentValue = Object.prototype.hasOwnProperty.call(controlValues, control.name)
                        ? Number(controlValues[control.name])
                        : control.value;
                      const controlUnit = getControlUnit(activeWorkbenchEnrichment, control.name);
                      return (
                        <div key={control.name} className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                          <div className="mb-2 flex items-center justify-between gap-3">
                            <div>
                              <div className="font-mono text-sm font-semibold">{control.name}</div>
                              <div className="text-[11px]" style={{ color: C.muted }}>
                                {control.type === "animate" ? "Animated driver" : "Interactive input"}
                                {formatUnit(controlUnit)}
                              </div>
                            </div>
                            <div className="text-xs font-semibold" style={{ color: C.blue }}>
                              {Number(currentValue).toFixed(3).replace(/\.?0+$/, "")}
                              {formatUnit(controlUnit)}
                            </div>
                          </div>
                          <input
                            type="range"
                            min={control.min}
                            max={control.max}
                            step={control.step || 0.01}
                            value={currentValue}
                            onChange={(event) => updateControlValue(control.name, event.target.value)}
                            className="w-full accent-sky-500"
                          />
                          <div className="mt-2 flex items-center justify-between text-[11px]" style={{ color: C.muted }}>
                            <span>{control.min}{formatUnit(controlUnit)}</span>
                            <span>step {control.step}{formatUnit(controlUnit)}</span>
                            <span>{control.max}{formatUnit(controlUnit)}</span>
                          </div>
                          {control.type === "animate" && (
                            <div className="mt-2 flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => toggleAnimatedControl(control.name)}
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold ${activeInteractiveTourTarget === "tour-play" ? "animate-pulse" : ""}`}
                                style={{
                                  borderColor: controlPlayback[control.name]?.playing ? C.blue : C.border,
                                  background: C.surface2,
                                  color: controlPlayback[control.name]?.playing ? C.blue : C.text,
                                  ...(activeInteractiveTourTarget === "tour-play"
                                    ? {
                                        borderColor: C.blue,
                                        boxShadow: `0 0 0 2px rgba(99, 184, 255, 0.45), 0 0 28px rgba(99, 184, 255, 0.2)`,
                                      }
                                    : {}),
                                }}
                              >
                                {controlPlayback[control.name]?.playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                                {controlPlayback[control.name]?.playing ? "Pause" : "Play"}
                              </button>
                              <button
                                type="button"
                                onClick={() => resetAnimatedControl(control.name)}
                                className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold"
                                style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                              >
                                <RefreshCw className="h-3 w-3" />
                                Reset
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {selectedSimElementSliderControls.map((control) => {
                      const currentValue = Number(getSimulationPropertyValue(selectedSimElement, control.field) || 0);
                      const controlUnit = getPropertyFieldUnit(control);
                      return (
                        <div key={`${selectedSimElement?.id}-${control.field}`} className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                          <div className="mb-2 flex items-center justify-between gap-3">
                            <div>
                              <div className="font-mono text-sm font-semibold">{control.label}</div>
                              <div className="text-[11px]" style={{ color: C.muted }}>
                                {getSimulationRoleMeta(selectedSimElement?.role).label} property{formatUnit(controlUnit)}
                              </div>
                            </div>
                            <div className="text-xs font-semibold" style={{ color: C.blue }}>
                              {Number(currentValue).toFixed(3).replace(/\.?0+$/, "")}
                              {formatUnit(controlUnit)}
                            </div>
                          </div>
                          <input
                            type="range"
                            min={control.min}
                            max={control.max}
                            step={control.step || 0.01}
                            value={currentValue}
                            onChange={(event) => updateSelectedSimulationSliderValue(control.field, event.target.value, control)}
                            className="w-full accent-sky-500"
                          />
                          <div className="mt-2 flex items-center justify-between text-[11px]" style={{ color: C.muted }}>
                            <span>{control.min}{formatUnit(controlUnit)}</span>
                            <span>step {control.step}{formatUnit(controlUnit)}</span>
                            <span>{control.max}{formatUnit(controlUnit)}</span>
                          </div>
                        </div>
                      );
                    })}
                    {!controlSpecs.length && !selectedSimElementSliderControls.length && (
                      <div className="rounded-2xl border p-4 text-sm" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
                        Run the current model to populate interactive parameters.
                      </div>
                    )}
                  </div>
                )}

                {simRightTab === "results" && (
                  <div className="space-y-3">
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        Solver transparency
                      </div>
                      {activeWorkbenchEnrichment?.solver ? (
                        <div className="space-y-3">
                          <div>
                            <div className="text-sm font-semibold">{activeWorkbenchEnrichment.solver.label}</div>
                            <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                              {activeWorkbenchEnrichment.solver.summary}
                            </div>
                          </div>
                          {activeWorkbenchEnrichment.solver.assumptions?.length > 0 && (
                            <div className="grid gap-2">
                              {activeWorkbenchEnrichment.solver.assumptions.map((item) => (
                                <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                                  {item}
                                </div>
                              ))}
                            </div>
                          )}
                          {activeWorkbenchEnrichment.solver.outputs?.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {activeWorkbenchEnrichment.solver.outputs.map((item) => (
                                <span key={item} className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ background: C.surface2, color: C.text }}>
                                  {item}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-sm" style={{ color: C.muted }}>
                          Run the active workbench to inspect solver assumptions and outputs.
                        </div>
                      )}
                    </div>
                    <div className="grid gap-2">
                    {simulationMetricCards.length ? simulationMetricCards.map((item) => (
                      <div key={item.name} className="rounded-2xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: C.hint }}>
                          {item.name}
                        </div>
                        <div className="mt-1 text-sm font-semibold">{item.preview}</div>
                        <div className="mt-1 text-[11px]" style={{ color: C.muted }}>
                          {item.className} • {item.size[0]}×{item.size[1]}
                        </div>
                      </div>
                    )) : (
                      <div className="rounded-2xl border p-4 text-sm" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
                        Run the model to populate result cards.
                      </div>
                    )}
                    </div>
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Benchmark validation
                        </div>
                        <button
                          type="button"
                          onClick={runBenchmarkSuite}
                          className="rounded-lg border px-3 py-1.5 text-[11px] font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          Run Benchmarks
                        </button>
                      </div>
                      {activeWorkbenchEnrichment?.benchmarks?.length ? (
                        <div className="space-y-2">
                          {activeWorkbenchEnrichment.benchmarks.map((benchmark) => {
                            const result = benchmarkResults.find((item) => item.id === benchmark.id);
                            const pass = result?.pass;
                            return (
                              <div key={benchmark.id} className="rounded-xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface2 }}>
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <div className="text-sm font-semibold">{benchmark.label}</div>
                                    <div className="mt-1 text-[11px] leading-5" style={{ color: C.muted }}>
                                      {benchmark.description}
                                    </div>
                                  </div>
                                  <span
                                    className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]"
                                    style={{
                                      background: pass == null ? C.surface : pass ? "rgba(44, 182, 125, 0.16)" : "rgba(220, 38, 38, 0.16)",
                                      color: pass == null ? C.muted : pass ? C.green : C.red,
                                    }}
                                  >
                                    {pass == null ? "Ready" : pass ? "Pass" : "Check"}
                                  </span>
                                </div>
                                {result?.checks?.length > 0 && (
                                  <div className="mt-3 grid gap-2">
                                    {result.checks.map((check) => (
                                      <div key={`${benchmark.id}-${check.name}`} className="rounded-lg border px-3 py-2 text-[11px]" style={{ borderColor: C.border, background: C.surface }}>
                                        <div className="font-semibold" style={{ color: check.pass ? C.green : C.text }}>
                                          {check.name}
                                        </div>
                                        <div className="mt-1 leading-5" style={{ color: C.muted }}>
                                          expected {check.expected}{formatUnit(check.unit)} +/- {check.tolerance}{formatUnit(check.unit)}; actual {check.actual == null ? "n/a" : check.actual}{formatUnit(check.unit)}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                                {result?.error && (
                                  <div className="mt-3 rounded-lg border px-3 py-2 text-[11px]" style={{ borderColor: C.border, background: C.surface, color: C.red }}>
                                    {result.error}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-sm" style={{ color: C.muted }}>
                          No benchmark checks are defined for this workbench yet.
                        </div>
                      )}
                    </div>
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Parameter study
                        </div>
                        <button
                          type="button"
                          onClick={runParameterStudy}
                          disabled={!parameterStudyReady}
                          className="rounded-lg border px-3 py-1.5 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          Run Study
                        </button>
                      </div>
                      <div className="grid gap-3 md:grid-cols-2">
                        <label className="grid gap-1">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>
                            Sweep control
                          </span>
                          <select
                            value={activeParameterStudy?.controlName || parameterStudyControls[0]?.name || ""}
                            onChange={(event) => updateParameterStudyConfig("controlName", event.target.value)}
                            disabled={!parameterStudyControls.length}
                            className="rounded-xl border px-3 py-2 text-sm"
                            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                          >
                            {!parameterStudyControls.length && <option value="">Run the model to load controls</option>}
                            {parameterStudyControls.map((control) => (
                              <option key={control.name} value={control.name}>
                                {control.name}{formatUnit(getControlUnit(activeWorkbenchEnrichment, control.name))}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="grid gap-1">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>
                            Track output
                          </span>
                          <select
                            value={activeParameterStudy?.outputName || numericWorkspaceOutputs[0]?.name || ""}
                            onChange={(event) => updateParameterStudyConfig("outputName", event.target.value)}
                            disabled={!numericWorkspaceOutputs.length}
                            className="rounded-xl border px-3 py-2 text-sm"
                            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                          >
                            {!numericWorkspaceOutputs.length && <option value="">Run the model to load results</option>}
                            {numericWorkspaceOutputs.map((item) => (
                              <option key={item.name} value={item.name}>
                                {item.name}{formatUnit(getWorkspaceUnit(activeWorkbenchEnrichment, item.name))}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="grid gap-1 md:col-span-2">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>
                            Samples
                          </span>
                          <input
                            type="range"
                            min={3}
                            max={9}
                            step={1}
                            value={Math.max(3, Math.min(9, Number(activeParameterStudy?.sampleCount) || 5))}
                            onChange={(event) => updateParameterStudyConfig("sampleCount", Number(event.target.value))}
                            className="w-full accent-sky-500"
                          />
                        </label>
                      </div>
                      {parameterStudyResults.length > 0 && (
                        <div className="mt-3 grid gap-2">
                          {parameterStudyResults.map((row, index) => (
                            <div key={`${row.controlName}-${index}`} className="rounded-xl border px-3 py-2 text-[11px]" style={{ borderColor: C.border, background: C.surface2 }}>
                              <div className="font-semibold">
                                {row.controlName} = {row.controlValue}{formatUnit(getControlUnit(activeWorkbenchEnrichment, row.controlName))}
                              </div>
                              <div className="mt-1" style={{ color: C.muted }}>
                                {row.outputName}: {row.outputValue == null ? "n/a" : row.outputValue}{formatUnit(row.unit)}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {simRightTab === "assembly" && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        Constraint Summary
                      </div>
                      <div className="grid gap-2">
                        {[
                          `${activeConstraints.length} saved constraint${activeConstraints.length === 1 ? "" : "s"}`,
                          `${derivedMechanicalModel.summary.supportCount} supports / anchors`,
                          `${derivedMechanicalModel.summary.springCount} springs`,
                        ].map((item) => (
                          <div key={item} className="rounded-xl border px-3 py-2 text-xs" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                            {item}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        Constraints
                      </div>
                      <div className="mb-3 text-[11px] leading-5" style={{ color: C.muted }}>
                        Mates created from attachment points are stored here as assembly relationships for this workbench.
                      </div>
                      {activeConstraints.length ? (
                        <div className="grid gap-2">
                          {activeConstraints.map((constraint) => (
                            <div key={constraint.id} className="rounded-xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface2 }}>
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <div className="text-sm font-semibold" style={{ color: C.text }}>
                                    {describeConstraint(constraint, liveSimElements)}
                                  </div>
                                  <div className="mt-1 text-[11px] leading-5" style={{ color: C.muted }}>
                                    {`${constraint.sourceAttachmentId} -> ${constraint.targetAttachmentId}`}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => deleteConstraint(constraint.id)}
                                  className="rounded-lg border px-2.5 py-1 text-xs font-semibold"
                                  style={{ borderColor: C.border, background: C.surface, color: C.text }}
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-xl border px-3 py-3 text-sm leading-6" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                          Select a part, choose an attachment point, then use <span style={{ color: C.text, fontWeight: 700 }}>Start Mate</span> to create a saved assembly constraint.
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {simRightTab === "console" && (
                  <div className="flex h-full min-h-[420px] flex-col gap-3">
                    <div className="rounded-2xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Command bridge
                        </div>
                        <button
                          type="button"
                          onClick={insertLastCommandIntoScript}
                          disabled={!lastConsoleCommand}
                          className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: lastConsoleCommand ? C.text : C.hint, opacity: lastConsoleCommand ? 1 : 0.55 }}
                        >
                          Promote to Script
                        </button>
                      </div>
                      <pre className="max-h-[220px] overflow-auto whitespace-pre-wrap text-xs leading-6" style={{ color: C.text }}>
                        {output || "Run the lab or issue a console command to inspect the current workspace."}
                      </pre>
                    </div>
                    <div className="mt-auto flex items-center gap-2">
                      <input
                        ref={consoleInputRef}
                        value={commandInput}
                        onChange={(event) => {
                          setCommandInput(event.target.value);
                          setCommandHistoryIndex(-1);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" && !event.shiftKey) {
                            event.preventDefault();
                            runConsoleCommand();
                          }
                        }}
                        placeholder="Type a one-line command, for example: theta"
                        className="flex-1 rounded-xl border px-3 py-2 text-sm outline-none"
                        style={{ borderColor: C.border, background: C.surface, color: C.text }}
                      />
                      <button
                        type="button"
                        onClick={runConsoleCommand}
                        className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-white"
                        style={{ background: "linear-gradient(135deg, #0f8d85, #1769d1)" }}
                      >
                        <Play className="h-4 w-4" />
                        Run
                      </button>
                    </div>
                  </div>
                )}

                {simRightTab === "workspace" && (
                  <div className="grid gap-2">
                    {displayWorkspaceItems.length ? displayWorkspaceItems.map((item) => (
                      <div key={item.name} className="rounded-2xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>
                          {item.name}
                        </div>
                        <div className="mt-1 text-sm font-semibold">{item.preview}</div>
                        <div className="mt-2 text-[11px]" style={{ color: C.muted }}>
                          {item.className} • {item.size[0]}×{item.size[1]} • {item.bytes} bytes
                        </div>
                      </div>
                    )) : (
                      <div className="rounded-2xl border p-4 text-sm" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
                        Run the current model to populate the workspace.
                      </div>
                    )}
                  </div>
                )}

                {simRightTab === "properties" && (
                  <div className="grid gap-3">
                    {selectedSimElement ? (
                      <>
                        <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                          <div className="mb-2 flex items-center justify-between gap-3">
                            <div>
                              <div className="text-sm font-semibold">{selectedSimElement.name}</div>
                              <div className="mt-1 text-[11px]" style={{ color: C.muted }}>
                                {getSimulationRoleMeta(selectedSimElement.role).label} • {selectedSimElement.type}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={deleteSelectedSimulationElement}
                              className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                              style={{ borderColor: C.border, background: C.surface2, color: C.red }}
                            >
                              Delete
                            </button>
                          </div>

                          <div className="mb-3 grid gap-2">
                            {["rod", "spring", "mass", "anchor", "support", "force"].map((role) => {
                              const meta = getSimulationRoleMeta(role);
                              return (
                              <OpenMatTooltip key={role} content={`${meta.label}: ${meta.description}`} fullWidth>
                                <button
                                  type="button"
                                  onClick={() => convertSelectedSimulationElement(role)}
                                  className="w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold capitalize"
                                  style={{
                                    borderColor: selectedSimElement.role === role ? C.blue : C.border,
                                    background: selectedSimElement.role === role ? C.surface2 : C.surface,
                                    color: selectedSimElement.role === role ? C.blue : C.text,
                                  }}
                                >
                                  <div>{meta.label}</div>
                                  <div className="mt-1 text-[11px] font-normal normal-case" style={{ color: selectedSimElement.role === role ? C.blue : C.muted }}>
                                    {meta.description}
                                  </div>
                                </button>
                              </OpenMatTooltip>
                            )})}
                          </div>

                          {selectedSimElement.source?.kind === "scratch" && (
                            <div className="mb-3 rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                              Linked to ScratchPad geometry #{selectedSimElement.source.shapeId}. Shape edits there can sync back into this scene.
                            </div>
                          )}

                          <OpenMatTooltip content="Open ScratchPad, edit or select one shape, then send it back to replace the currently selected scene part." fullWidth>
                            <button
                              type="button"
                              onClick={openScratchGeometryTool}
                              className="mb-3 w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold"
                              style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                            >
                              Replace This Part From ScratchPad
                            </button>
                          </OpenMatTooltip>
                          <div className="mb-3 text-[11px] leading-5" style={{ color: C.muted }}>
                            Select a scene part first, open ScratchPad, choose one shape, then send it back to replace this part.
                          </div>

                          <div className="grid gap-2">
                            <div className="grid gap-2 md:grid-cols-2">
                              {selectedSimElementPropertySchema.map((field) => (
                                <div
                                  key={field.field}
                                  className={field.type === "text" ? "grid gap-1 md:col-span-2" : "grid gap-1"}
                                >
                                  <label className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>
                                    {field.label}{formatUnit(getPropertyFieldUnit(field))}
                                  </label>
                                  <input
                                    type={field.type === "text" ? "text" : "number"}
                                    min={field.type === "number" ? field.min : undefined}
                                    max={field.type === "number" ? field.max : undefined}
                                    step={field.type === "number" ? field.step : undefined}
                                    value={getSimulationPropertyValue(selectedSimElement, field.field)}
                                    onChange={(event) => updateSelectedSimulationElement(field.field, event.target.value)}
                                    className="rounded-xl border px-3 py-2 text-sm outline-none"
                                    style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                                  />
                                </div>
                              ))}
                            </div>

                            {selectedSimElement.type === "polygon" && (
                              <div className="rounded-xl border px-3 py-2 text-sm" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                                Polygon vertices are edited directly in the viewport by dragging attachment points.
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                          <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                            Attachment points
                          </div>
                          <div className="mb-3 text-[11px] leading-5" style={{ color: C.muted }}>
                            Pick a point on this part, then either create a free joint marker or start a Mate to snap that point onto another part.
                          </div>
                          <div className="grid gap-2">
                            {getSimElementAttachmentPoints(selectedSimElement).map((point) => {
                              const active = selectedAttachmentId === point.id;
                              return (
                                <button
                                  key={point.id}
                                  type="button"
                                  onClick={() => setSelectedAttachmentId(point.id)}
                                  className="rounded-xl border px-3 py-2 text-left"
                                  style={{ borderColor: active ? C.blue : C.border, background: active ? C.surface2 : C.surface, color: C.text }}
                                >
                                  <div className="text-sm font-semibold">{point.label}</div>
                                  <div className="mt-1 text-[11px]" style={{ color: C.muted }}>
                                    ({point.x.toFixed(1)}, {point.y.toFixed(1)})
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                          {pendingMateSource ? (
                            <div className="mt-3 rounded-xl border px-3 py-3 text-sm" style={{ borderColor: C.teal, background: C.surface2, color: C.text }}>
                              <div className="font-semibold">Mate mode active</div>
                              <div className="mt-1 text-[11px] leading-5" style={{ color: C.muted }}>
                                Click an attachment point on another part in the viewport to snap this point into place.
                              </div>
                              <button
                                type="button"
                                onClick={cancelPendingMate}
                                className="mt-3 w-full rounded-xl border px-3 py-2 text-sm font-semibold"
                                style={{ borderColor: C.border, background: C.surface, color: C.text }}
                              >
                                Cancel Mate
                              </button>
                            </div>
                          ) : (
                            <div className="mt-3 grid gap-2">
                              <OpenMatTooltip content="Start an assembly-style mate. After clicking this, pick an attachment point on another part to snap the selected point there." fullWidth>
                                <button
                                  type="button"
                                  onClick={beginMateFromSelectedAttachment}
                                  disabled={!selectedAttachment}
                                  className="w-full rounded-xl border px-3 py-2 text-sm font-semibold"
                                  style={{ borderColor: C.border, background: C.surface2, color: selectedAttachment ? C.text : C.hint, opacity: selectedAttachment ? 1 : 0.55 }}
                                >
                                  Start Mate From Selected Point
                                </button>
                              </OpenMatTooltip>
                              <OpenMatTooltip content="Drop a free joint marker at the selected point so you can use it as a visible pivot or reference point." fullWidth>
                                <button
                                  type="button"
                                  onClick={createJointFromAttachment}
                                  disabled={!selectedAttachment}
                                  className="w-full rounded-xl border px-3 py-2 text-sm font-semibold"
                                  style={{ borderColor: C.border, background: C.surface2, color: selectedAttachment ? C.text : C.hint, opacity: selectedAttachment ? 1 : 0.55 }}
                                >
                                  Create Joint Marker From Selected Point
                                </button>
                              </OpenMatTooltip>
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="rounded-2xl border p-4 text-sm" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
                        <div className="font-semibold" style={{ color: C.text }}>No part selected yet</div>
                        <div className="mt-2">
                          Select a scene part in the viewport or object list to rename it, change what it means physically, replace it from ScratchPad, or mate one of its points to another part.
                        </div>
                        <div className="mt-3 grid gap-2">
                          {getSimulationQuickStart(activeSimulation, controlSpecs.some((control) => control.type === "animate")).slice(1, 4).map((item) => (
                            <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                              {item}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {simRightTab === "reference" && (
                  <div className="grid gap-3">
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        Use this workbench
                      </div>
                      <div className="grid gap-2">
                        {getSimulationQuickStart(activeSimulation, controlSpecs.some((control) => control.type === "animate")).map((item) => (
                          <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                            {item}
                          </div>
                        ))}
                      </div>
                    </div>
                    {activeWorkbenchEnrichment?.units && (
                      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Units and properties
                        </div>
                        <div className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                          {activeWorkbenchEnrichment.units.system}
                        </div>
                        {Object.entries(activeWorkbenchEnrichment.units.controls || {}).length > 0 && (
                          <div className="mt-3 grid gap-2">
                            {Object.entries(activeWorkbenchEnrichment.units.controls).map(([name, unit]) => (
                              <div key={name} className="rounded-xl border px-3 py-2 text-[11px]" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                                <span style={{ color: C.text, fontWeight: 600 }}>{name}</span>
                                {formatUnit(unit)}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    {activeWorkbenchEnrichment?.materials?.length > 0 && (
                      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Material presets
                        </div>
                        <div className="grid gap-2">
                          {activeWorkbenchEnrichment.materials.map((preset) => (
                            <div key={preset.label} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                              <div className="font-semibold" style={{ color: C.text }}>{preset.label}</div>
                              <div className="mt-1">{preset.description}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {activeWorkbenchEnrichment?.solver && (
                      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Solver assumptions
                        </div>
                        <div className="text-sm font-semibold">{activeWorkbenchEnrichment.solver.label}</div>
                        <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                          {activeWorkbenchEnrichment.solver.summary}
                        </div>
                        {activeWorkbenchEnrichment.solver.assumptions?.length > 0 && (
                          <div className="mt-3 grid gap-2">
                            {activeWorkbenchEnrichment.solver.assumptions.map((item) => (
                              <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                                {item}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    {activeWorkbenchEnrichment?.benchmarks?.length > 0 && (
                      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Validation benches
                        </div>
                        <div className="grid gap-2">
                          {activeWorkbenchEnrichment.benchmarks.map((benchmark) => (
                            <div key={benchmark.id} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                              <div className="font-semibold" style={{ color: C.text }}>{benchmark.label}</div>
                              <div className="mt-1">{benchmark.description}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        MATLAB compatibility
                      </div>
                      <div className="text-xs leading-5" style={{ color: C.muted }}>
                        OpenMAT is intentionally MATLAB-like, but it is not a drop-in MATLAB runtime. Use this panel to see where current compatibility is strong and where scripts will likely need rewriting.
                      </div>
                      <div className="mt-3 grid gap-3">
                        {[
                          { title: "Works well", items: MATLAB_COMPATIBILITY.worksWell, color: C.green },
                          { title: "Works, but differently", items: MATLAB_COMPATIBILITY.different, color: C.blue },
                          { title: "Not supported yet", items: MATLAB_COMPATIBILITY.notYet, color: C.red },
                          { title: "Rewrite tips", items: MATLAB_COMPATIBILITY.rewriteTips, color: C.amber },
                        ].map((section) => (
                          <div key={section.title} className="rounded-xl border p-3" style={{ borderColor: C.border, background: C.surface2 }}>
                            <div className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: section.color }}>
                              {section.title}
                            </div>
                            <div className="mt-2 grid gap-2">
                              {section.items.map((item) => (
                                <div key={item} className="rounded-lg border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
                                  {item}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    {activeLesson && activeLessonStep && (
                      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Lesson
                        </div>
                        <div className="text-sm font-semibold">{activeLesson.title}</div>
                        <div className="mt-1 text-xs" style={{ color: C.muted }}>
                          Step {activeLessonStepIndex + 1} of {activeLesson.steps.length}
                        </div>
                        <div className="mt-3 rounded-xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface2 }}>
                          <div className="text-sm font-semibold">{activeLessonStep.title}</div>
                          <div className="mt-1 text-xs leading-6" style={{ color: C.muted }}>
                            {activeLessonStep.body}
                          </div>
                        </div>
                        <div className="mt-3 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveLessonStep(activeLessonStepIndex - 1)}
                            disabled={activeLessonStepIndex <= 0}
                            className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                            style={{ borderColor: C.border, background: C.surface2, color: activeLessonStepIndex <= 0 ? C.hint : C.text, opacity: activeLessonStepIndex <= 0 ? 0.55 : 1 }}
                          >
                            Back
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveLessonStep(activeLessonStepIndex + 1)}
                            disabled={activeLessonStepIndex >= activeLesson.steps.length - 1}
                            className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                            style={{ borderColor: activeLessonStepIndex >= activeLesson.steps.length - 1 ? C.border : C.blue, background: C.surface2, color: activeLessonStepIndex >= activeLesson.steps.length - 1 ? C.hint : C.blue, opacity: activeLessonStepIndex >= activeLesson.steps.length - 1 ? 0.55 : 1 }}
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    )}
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        Interaction model
                      </div>
                      <div className="grid gap-2">
                        {interactionModelItems.map((item) => (
                          <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                            {item}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        Learning prompts
                      </div>
                      <div className="grid gap-2">
                        {activeSimulation.prompts.map((item) => (
                          <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                            {item}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex w-14 shrink-0 flex-col border-l" style={{ borderColor: C.border, background: C.surface3 }}>
            {[
              { id: "params", label: "Params", icon: Cpu },
              { id: "properties", label: "Properties", icon: Pencil },
              { id: "assembly", label: "Assembly", icon: Rows3 },
              { id: "results", label: "Results", icon: LineChart },
              { id: "console", label: "Console", icon: Rows3 },
              { id: "workspace", label: "Workspace", icon: Sigma },
              { id: "reference", label: "Reference", icon: AlertCircle },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = simRightTab === tab.id;
              const isTourTarget = tab.id === "params" && activeInteractiveTourTarget === "tour-params";
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSimRightTab((current) => current === tab.id ? "" : tab.id)}
                  className={`m-2 inline-flex h-10 items-center justify-center rounded-xl border ${isTourTarget ? "animate-pulse" : ""}`}
                  style={{
                    borderColor: isTourTarget ? C.blue : active ? C.blue : C.border,
                    background: active ? C.surface2 : C.surface,
                    color: active || isTourTarget ? C.blue : C.muted,
                    ...(isTourTarget
                      ? {
                          boxShadow: `0 0 0 2px rgba(99, 184, 255, 0.45), 0 0 28px rgba(99, 184, 255, 0.2)`,
                        }
                      : {}),
                  }}
                  title={tab.label}
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}
          </div>
        </div>
        )
      ) : (
      <div className="flex min-h-0 flex-1 flex-col overflow-auto lg:flex-row lg:overflow-hidden">
        {sidebarOpen && (
          <div
            className="flex max-h-[42vh] w-full shrink-0 flex-col border-b lg:max-h-none lg:w-[var(--browser-pane-width)] lg:border-b-0 lg:border-r"
            style={{ borderColor: C.border, background: C.surface3, "--browser-pane-width": browserPaneCssWidth }}
          >
            {workspaceMode === "script" ? (
              <div className="flex items-center gap-1 border-b px-3 py-2" style={{ borderColor: C.border }}>
                {browserTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setBrowserTab(tab.id)}
                    className="rounded-md px-2.5 py-1 text-xs font-semibold"
                    style={{
                      background: browserTab === tab.id ? C.surface : "transparent",
                      color: browserTab === tab.id ? C.text : C.muted,
                      border:
                        browserTab === tab.id
                          ? `1px solid ${C.border}`
                          : "1px solid transparent",
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="border-b px-3 py-3" style={{ borderColor: C.border }}>
                <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                  OpenMAT Sim
                </div>
                <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                  Guided simulation workflow built on the same OpenMAT script, console, and workspace session.
                </div>
              </div>
            )}

            <div className="min-h-0 flex-1 overflow-auto p-3">
              {workspaceMode === "sim" && (
                <div className="space-y-3">
                  <div
                    className="rounded-2xl border px-3 py-2 text-xs leading-5"
                    style={{ borderColor: C.border, background: C.surface, color: C.muted }}
                  >
                    Choose a guided model to load its lab into the shared OpenMAT session. Then use the same controls,
                    figure pane, workspace, and console to explore it.
                  </div>
                  {SIMULATION_WORKSPACES.map((simulation) => {
                    const active = activeSimulation?.id === simulation.id;
                    return (
                      <button
                        key={simulation.id}
                        type="button"
                        onClick={() => openSimulationWorkspace(simulation.id)}
                        className="block w-full rounded-2xl border px-3 py-3 text-left"
                        style={{
                          borderColor: active ? C.blue : C.border,
                          background: active ? C.surface : C.surface2,
                        }}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="text-sm font-semibold">{simulation.title}</div>
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]"
                            style={{ background: active ? "rgba(23, 105, 209, 0.14)" : C.surface, color: active ? C.blue : C.muted }}
                          >
                            {active ? "Active" : "Load"}
                          </span>
                        </div>
                        <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                          {simulation.summary}
                        </div>
                        <div className="mt-2 text-[11px]" style={{ color: C.hint }}>
                          Controls: {simulation.controls.join(", ")}
                        </div>
                      </button>
                    );
                  })}
                  {activeSimulation && (
                    <div
                      className="rounded-2xl border p-4 text-sm leading-6"
                      style={{ borderColor: C.border, background: C.surface }}
                    >
                      <div className="mb-2 font-semibold">{activeSimulation.title} guide</div>
                      <div style={{ color: C.muted }}>{activeSimulation.summary}</div>
                      <div className="mt-3 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        What to look for
                      </div>
                      <div className="mt-2 grid gap-2">
                        {activeSimulation.outcomes.map((item) => (
                          <div key={item} className="rounded-xl border px-3 py-2 text-xs" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                            {item}
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        Prompts
                      </div>
                      <div className="mt-2 grid gap-2">
                        {activeSimulation.prompts.map((item) => (
                          <div key={item} className="rounded-xl border px-3 py-2 text-xs" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                            {item}
                          </div>
                        ))}
                      </div>
                      {activeLesson && activeLessonStep && (
                        <>
                          <div className="mt-3 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                            Lesson step
                          </div>
                          <div className="mt-2 rounded-xl border px-3 py-3 text-xs" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                            <div className="font-semibold" style={{ color: C.text }}>{activeLessonStep.title}</div>
                            <div className="mt-1">{activeLessonStep.body}</div>
                          </div>
                          <div className="mt-2 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setActiveLessonStep(activeLessonStepIndex - 1)}
                              disabled={activeLessonStepIndex <= 0}
                              className="rounded-lg border px-3 py-1 text-[11px] font-semibold"
                              style={{ borderColor: C.border, background: C.surface, color: activeLessonStepIndex <= 0 ? C.hint : C.text, opacity: activeLessonStepIndex <= 0 ? 0.55 : 1 }}
                            >
                              Back
                            </button>
                            <button
                              type="button"
                              onClick={() => setActiveLessonStep(activeLessonStepIndex + 1)}
                              disabled={activeLessonStepIndex >= activeLesson.steps.length - 1}
                              className="rounded-lg border px-3 py-1 text-[11px] font-semibold"
                              style={{ borderColor: activeLessonStepIndex >= activeLesson.steps.length - 1 ? C.border : C.blue, background: C.surface, color: activeLessonStepIndex >= activeLesson.steps.length - 1 ? C.hint : C.blue, opacity: activeLessonStepIndex >= activeLesson.steps.length - 1 ? 0.55 : 1 }}
                            >
                              Next
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {workspaceMode === "script" && browserTab === "examples" && (
                <div className="space-y-3">
                  <div
                    className="rounded-2xl border p-4"
                    style={{ borderColor: C.heroBorder, background: C.heroBg, color: C.heroText }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold">OpenMAT Quick Start</div>
                        <div className="mt-1 text-xs leading-5" style={{ color: C.heroMuted }}>
                          Start with a small script, run it, and use the Figure, Workspace, and Console panels to understand what happened.
                        </div>
                      </div>
                      <span
                        className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]"
                        style={{ background: C.heroBadgeBg, border: `1px solid ${C.heroBadgeBorder}`, color: C.heroBadgeText }}
                      >
                        Learn First
                      </span>
                    </div>
                    <div className="mt-3 grid gap-2">
                      {OPENMAT_TUTORIAL_CARDS.slice(0, interfaceLevel === "guided" ? 1 : OPENMAT_TUTORIAL_CARDS.length).map((card) => {
                        const example = card.exampleId ? exampleMap[card.exampleId] : null;
                        const Icon = example?.icon || CircleHelp;
                        return (
                          <button
                            key={card.id}
                            type="button"
                            onClick={() => handleTutorialAction(card)}
                            className="flex items-start gap-3 rounded-xl border px-3 py-3 text-left"
                            style={{ borderColor: C.heroBadgeBorder, background: C.heroPillBg, color: C.heroPillText }}
                          >
                            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg" style={{ background: "rgba(255,255,255,0.12)" }}>
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-3">
                                <div className="text-sm font-semibold">{card.title}</div>
                                <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ color: C.heroBadgeText }}>
                                  {card.cta}
                                </span>
                              </div>
                              <div className="mt-1 text-xs leading-5" style={{ color: C.heroMuted }}>
                                {card.body}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div
                    className="rounded-2xl border p-4"
                    style={{ borderColor: C.border, background: C.surface }}
                  >
                    <div className="text-sm font-semibold">Use OpenMAT in 60 Seconds</div>
                    <div className="mt-3 grid gap-2">
                      {[
                        "1. Load an example or write a short script in the editor.",
                        "2. Press Run and read Figure first, then Workspace, then Console.",
                        "3. Use slider(...) and animate(...) to rerun the same script with new inputs.",
                        interfaceLevel === "guided"
                          ? "4. Search Functions when you want to find a supported command or see its syntax."
                          : "4. If a script feels broken, check Reference for supported syntax and current limits before assuming MATLAB parity.",
                      ].map((item) => (
                        <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                  {interfaceLevel === "guided" && (
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: C.surface2, color: C.blue }}><BookOpen className="h-5 w-5" /></div>
                        <div>
                          <div className="text-sm font-semibold">Learn from working examples</div>
                          <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                            Browse plots, matrices, programming, statistics, interactive controls, and 3D models. Every example includes a line-by-line explanation and output from the real OpenMAT engine.
                          </div>
                        </div>
                      </div>
                      <button type="button" onClick={() => openExampleLibrary()} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold" style={{ borderColor: C.blue, background: C.surface2, color: C.blue }}>
                        <BookOpen className="h-4 w-4" />
                        Explore the example library
                      </button>
                      <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                        Loading an example opens it in a new tab, so your current script stays intact.
                      </div>
                    </div>
                  )}
                  {interfaceLevel === "advanced" && (
                    <>
                  <div
                    className="rounded-2xl border p-4"
                    style={{ borderColor: C.border, background: C.surface }}
                  >
                    <div className="text-sm font-semibold">Current OpenMAT Limits</div>
                    <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                      Strong for numeric scripting, classroom linear algebra, plotting, interactive sliders, and native 3D demos. Not yet a full MATLAB desktop or toolbox replacement.
                    </div>
                    <div className="mt-3 grid gap-2">
                      {[
                        "Good today: matrices, loops, local functions, anonymous functions, plot/hold, subplot, surf/mesh/plot3/scatter3, sliders, animate.",
                        "Missing or partial: toolbox workflows, broad file I/O patterns, classdef/packages, full figure styling, full MATLAB graphics-handle behavior.",
                        "Gradient descent is scriptable here. Color-mapped optimization surfaces and richer per-series styling still need more plotting controls.",
                      ].map((item) => (
                        <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div
                    className="rounded-2xl border px-3 py-2 text-xs leading-5"
                    style={{ borderColor: C.border, background: C.surface, color: C.muted }}
                  >
                    Examples open in a new script tab so your current work stays intact. `Restore`
                    brings back the last session snapshot after resets, imports, or accidental closes.
                  </div>
                  <div
                    className="rounded-2xl border p-4"
                    style={{ borderColor: C.border, background: C.surface }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold">Featured OpenMAT Demos</div>
                        <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                          These are the strongest “show, don’t tell” examples for challenge judges: interactivity, animation, and engineering-style behavior in one click.
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 grid gap-2">
                      {featuredExampleShowcase.map((example) => {
                        const Icon = example.icon;
                        return (
                          <button
                            key={example.id}
                            type="button"
                            onClick={() => openExampleLibrary(example.id)}
                            className="flex items-start gap-3 rounded-xl border px-3 py-3 text-left"
                            style={{ borderColor: C.border, background: C.surface2 }}
                          >
                            <div
                              className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                              style={{ background: "rgba(23, 105, 209, 0.12)" }}
                            >
                              <Icon className="h-4 w-4" style={{ color: C.blue }} />
                            </div>
                            <div>
                              <div className="text-sm font-semibold">{example.label}</div>
                              <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                                {example.description}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {browserExampleList.map((example) => {
                    const Icon = example.icon;
                    return (
                      <button
                        key={example.id}
                        type="button"
                        onClick={() => openExampleLibrary(example.id)}
                        className="flex w-full items-start gap-3 rounded-2xl border px-3 py-3 text-left"
                        style={{ borderColor: C.border, background: C.surface }}
                      >
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                          style={{ background: "rgba(23, 105, 209, 0.12)" }}
                        >
                          <Icon className="h-4 w-4" style={{ color: C.blue }} />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="text-sm font-semibold">{example.label}</div>
                            {example.matlabLike && (
                              <span
                                className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]"
                                style={{ background: C.surface2, color: C.blue }}
                              >
                                MATLAB-like
                              </span>
                            )}
                            {example.featured && (
                              <span
                                className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]"
                                style={{ background: C.surface2, color: C.amber }}
                              >
                                Featured
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                            {example.description}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                    </>
                  )}
                </div>
              )}

              {workspaceMode === "script" && browserTab === "functions" && (
                <div className="space-y-3">
                  <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                    <div className="text-sm font-semibold">Function reference</div>
                    <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                      Search the functions documented by the current OpenMAT engine.
                    </div>
                    <input
                      type="search"
                      value={functionQuery}
                      onChange={(event) => setFunctionQuery(event.target.value)}
                      placeholder="Search, for example: atan2d, svd, fprintf"
                      className="mt-3 w-full rounded-xl border px-3 py-2 text-sm outline-none"
                      style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                    />
                  </div>
                  {filteredHelpSections.map((section) => (
                    <section key={section.title} className="rounded-2xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
                      <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: C.hint }}>{section.title}</h3>
                      <div className="mt-2 grid gap-1.5">
                        {section.lines.map((line) => (
                          <code key={line} className="rounded-lg border px-2.5 py-2 text-[11px] leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.text }}>
                            {line}
                          </code>
                        ))}
                      </div>
                    </section>
                  ))}
                  {!filteredHelpSections.length && (
                    <div className="rounded-2xl border p-4 text-sm" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
                      No documented function matches “{functionQuery}”.
                    </div>
                  )}
                </div>
              )}

              {workspaceMode === "script" && browserTab === "benchmarks" && (
                <div className="space-y-3">
                  <div
                    className="rounded-2xl border p-4 text-sm leading-6"
                    style={{ borderColor: C.border, background: C.surface }}
                  >
                    <div className="mb-2 font-semibold">Benchmark-backed workbenches</div>
                    <div style={{ color: C.muted }}>
                      These benches have solver notes, benchmark checks, and guided presets. They are the fastest way to show that OpenMAT is not just a toy script editor.
                    </div>
                  </div>
                  <div className="grid gap-3">
                    {benchmarkShowcases.map((bench) => (
                      <div
                        key={bench.id}
                        className="rounded-2xl border p-4"
                        style={{ borderColor: C.border, background: C.surface }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-sm font-semibold">{bench.title}</div>
                            <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                              {bench.summary}
                            </div>
                          </div>
                          <span
                            className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]"
                            style={{ background: C.surface2, color: C.text }}
                          >
                            {bench.benchmarkCount} checks
                          </span>
                        </div>
                        <div className="mt-3 text-[11px]" style={{ color: C.muted }}>
                          {bench.solverLabel}
                        </div>
                        <button
                          type="button"
                          onClick={() => openSimulationWorkspace(bench.id)}
                          className="mt-3 w-full rounded-lg border px-3 py-2 text-xs font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          Open Workbench
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {workspaceMode === "script" && browserTab === "notes" && (
                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 font-semibold">Roadmap</div>
                  <div style={{ color: C.muted }}>
                    The next MATLAB-like upgrades should focus on workflow: multi-file tabs,
                    subplot layouts, surface commands backed by the app&apos;s 3D grapher, and
                    more numeric helpers such as interpolation and integration tools.
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {sidebarOpen && (
          <div
            className="hidden w-2 shrink-0 cursor-ew-resize border-r lg:flex lg:items-center lg:justify-center"
            style={{ borderColor: C.border, background: C.surface3 }}
            onMouseDown={(event) => {
              event.preventDefault();
              setIsResizingBrowserPane(true);
            }}
            title="Drag to resize example browser"
          >
            <div className="h-12 w-1 rounded-full" style={{ background: C.border }} />
          </div>
        )}

        <div className="flex min-h-[420px] min-w-0 flex-1 flex-col lg:min-h-0">
          <div className="flex items-center justify-between gap-3 border-b px-3 py-2" style={{ borderColor: C.border }}>
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex min-w-0 items-end gap-1 overflow-x-auto pb-1">
                {documents.map((document) => {
                  const active = document.id === activeDocument?.id;
                  return (
                    <div
                      key={document.id}
                      className="flex items-center"
                    >
                      <button
                        type="button"
                        onClick={() => switchDocument(document.id)}
                        onMouseDown={(event) => {
                          if (event.button === 1) {
                            event.preventDefault();
                            closeDocument(document.id);
                          }
                        }}
                        onDoubleClick={() => {
                          if (document.id === activeDocument?.id) renameActiveDocument();
                        }}
                        className="inline-flex items-center gap-2 rounded-t-lg border border-b-0 px-3 py-1.5 pr-2 text-xs font-semibold"
                        style={{
                          background: active ? C.surface : C.surface2,
                          borderColor: C.border,
                          color: active ? C.text : C.muted,
                          transition: "background-color 140ms ease, color 140ms ease, border-color 140ms ease",
                        }}
                        title={document.name}
                        onMouseEnter={(event) => {
                          if (document.id !== activeDocument?.id) {
                            event.currentTarget.style.background = C.surface;
                            event.currentTarget.style.color = C.text;
                          }
                        }}
                        onMouseLeave={(event) => {
                          event.currentTarget.style.background =
                            document.id === activeDocument?.id ? C.surface : C.surface2;
                          event.currentTarget.style.color =
                            document.id === activeDocument?.id ? C.text : C.muted;
                        }}
                      >
                        <span className={crowdedTabs ? "max-w-[74px] truncate" : "max-w-[116px] truncate"} title={document.name}>
                          {compactDocumentLabel(document.name, crowdedTabs)}
                        </span>
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(event) => {
                            event.stopPropagation();
                            closeDocument(document.id);
                          }}
                          onMouseDown={(event) => {
                            event.stopPropagation();
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              event.stopPropagation();
                              closeDocument(document.id);
                            }
                          }}
                          className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm text-[11px]"
                          style={{
                            color: C.muted,
                            transition: "background-color 140ms ease, color 140ms ease",
                          }}
                          title={`Close ${document.name}`}
                          aria-label={`Close ${document.name}`}
                          onMouseEnter={(event) => {
                            event.currentTarget.style.background = "rgba(220, 38, 38, 0.14)";
                            event.currentTarget.style.color = "#f87171";
                          }}
                          onMouseLeave={(event) => {
                            event.currentTarget.style.background = "transparent";
                            event.currentTarget.style.color = C.muted;
                          }}
                        >
                          <X className="h-3 w-3" />
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={createNewDocument}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                title="New script tab"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => folderImportRef.current?.click()}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                title="Open a project folder (scripts, function files and data become tabs)"
                aria-label="Open project folder"
              >
                <FolderOpen className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={exportActiveDocument}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                title={`Download ${activeDocument?.name || "this tab"}`}
                aria-label="Download this tab"
              >
                <Download className="h-4 w-4" />
              </button>
            </div>
            <div className="text-[11px]" style={{ color: C.muted }}>
              Cmd/Ctrl + Enter to run
            </div>
          </div>

          <div className="min-h-0 min-w-0 flex-1 p-2 md:p-3">
            <Editor
              height="100%"
              beforeMount={setupOpenCalcMonaco}
              defaultLanguage="openmat"
              language="openmat"
              theme={monacoTheme}
              value={code}
              onChange={(value) => setCode(value || "")}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                lineHeight: 22,
                scrollBeyondLastLine: false,
                automaticLayout: true,
                wordWrap: "on",
                padding: { top: 16, bottom: 16 },
              }}
              onMount={(editor, monaco) => {
                monacoRef.current = monaco;
                monaco.editor.setTheme(monacoTheme);
                editor.addCommand(1024 | 3, () => {
                  runCode();
                });
              }}
            />
          </div>
        </div>

        <div
          className="hidden w-2 shrink-0 cursor-ew-resize border-l border-r lg:flex lg:items-center lg:justify-center"
          style={{ borderColor: C.border, background: C.surface3 }}
          onMouseDown={(event) => {
            event.preventDefault();
            setIsResizingRightPane(true);
          }}
          title="Drag to resize workspace pane"
        >
          <div
            className="h-12 w-1 rounded-full"
            style={{ background: C.border }}
          />
        </div>

        <div
          className="flex min-h-[420px] w-full min-w-0 shrink-0 flex-col border-t lg:min-h-0 lg:w-[var(--right-pane-width)] lg:border-t-0"
          style={{
            borderColor: C.border,
            background: C.surface2,
            "--right-pane-width": rightPaneCssWidth,
          }}
        >
          <div
            className="flex items-center gap-1 border-b px-3 py-2"
            style={{ borderColor: C.border }}
          >
            {workspaceTabs.map((tab) => {
              const Icon = tab.icon;
              const active = workspaceTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setWorkspaceTab(tab.id)}
                  className="inline-flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-semibold"
                  style={{
                    background: active ? C.surface : "transparent",
                    color: active ? C.text : C.muted,
                    border: active ? `1px solid ${C.border}` : "1px solid transparent",
                  }}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="min-h-0 flex-1 overflow-auto p-3">
            {workspaceTab === "plot" && (
              <div className="space-y-3">
                {workspaceMode === "sim" && activeSimulation && (
                  <div
                    className="rounded-2xl border p-3"
                    style={{ borderColor: C.border, background: C.surface }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Simulation Workbench
                        </div>
                        <div className="mt-1 text-sm font-semibold">{activeSimulation.title}</div>
                        <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                          {activeSimulation.summary}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openSimulationWorkspace(activeSimulation.id)}
                        className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                        style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                      >
                        Load Guided Lab
                      </button>
                    </div>
                    <div className="mt-3 grid gap-2 md:grid-cols-3">
                      {activeSimulation.outcomes.map((item) => (
                        <div
                          key={item}
                          className="rounded-xl border px-3 py-2 text-xs"
                          style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
                        >
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div
                  className="rounded-2xl border p-3"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                    Figure
                  </div>
                  {displayFigureJson || surfaceConfig ? (
                    <>
                      <div className="mb-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={togglePlotFocus}
                          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                          style={{ borderColor: isPlotFocused ? C.blue : C.border, background: C.surface2, color: isPlotFocused ? C.blue : C.text }}
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                          {isPlotFocused ? "Exit Focus" : "Focus Plot"}
                        </button>
                        {surfaceConfig && (
                          <button
                            type="button"
                            onClick={() => setPlotKind((current) => current === "3d" ? "2d" : "3d")}
                            className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                          >
                            {plotKind === "3d" ? "Show 2D" : "Show 3D"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setFigureJson((current) => scaleFigureBounds(current, 0.8))}
                          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          <ZoomIn className="h-3.5 w-3.5" />
                          Zoom In
                        </button>
                        <button
                          type="button"
                          onClick={() => setFigureJson((current) => scaleFigureBounds(current, 1.25))}
                          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          <ZoomOut className="h-3.5 w-3.5" />
                          Zoom Out
                        </button>
                        <button
                          type="button"
                          onClick={() => setFigureJson(baseFigureJson)}
                          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          <Scan className="h-3.5 w-3.5" />
                          Reset View
                        </button>
                        <button
                          type="button"
                          onClick={() => setFigureJson((current) => toggleFigureGrid(current))}
                          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                          style={{
                            borderColor: figureMeta.hasGrid ? C.blue : C.border,
                            background: figureMeta.hasGrid ? C.surface : C.surface2,
                            color: figureMeta.hasGrid ? C.blue : C.text,
                          }}
                        >
                          <Grid3X3 className="h-3.5 w-3.5" />
                          Grid
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsPlotWindowOpen(true)}
                          disabled={!(displayFigureJson || surfaceConfig)}
                          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text, opacity: displayFigureJson || surfaceConfig ? 1 : 0.5 }}
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                          Full Screen
                        </button>
                      </div>
                      <div className="mb-2 flex items-center justify-between gap-3 text-[11px]" style={{ color: C.muted }}>
                        <span>{plotKind === "3d" ? "OpenMAT 3D viewport" : `Axis mode: ${figureMeta.axisMode}`}</span>
                        <span>{plotKind === "3d" ? "Use `surf`, `mesh`, `surfc`, `plot3`, `scatter3`, and `animate(...)` to drive the local 3D view." : "Use `axis equal`, `axis tight`, `xlim`, and `ylim` in scripts."}</span>
                      </div>
                      {plotKind === "3d" && surfaceConfig ? (
                        <div className="h-[72vh] min-h-[680px] overflow-hidden rounded-2xl border" style={{ borderColor: C.border }}>
                          <OpenMatGrapher3D
                            embedded
                            isOpen
                            launchConfig={surfaceConfig}
                            onClose={() => {
                              setSurfaceConfig(null);
                              setPlotKind("2d");
                            }}
                            onSwitchTo2D={() => setPlotKind("2d")}
                            onSwitchToJSX={() => openGrapher({ mode: "pro" })}
                          />
                        </div>
                      ) : renderOpenMatFigure(displayFigureJson, C)}
                      {controlSpecs.length > 0 && (
                        <div
                          className="mt-4 rounded-2xl border p-3"
                          style={{ borderColor: C.border, background: C.surface2 }}
                        >
                          <div className="mb-3 flex items-center justify-between gap-3">
                            <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                              Controls
                            </div>
                            <div className="text-[11px]" style={{ color: C.muted }}>
                              Slider changes rerun the script.
                            </div>
                          </div>
                          <div className="grid gap-3 md:grid-cols-2">
                            {controlSpecs.map((control) => {
                              const currentValue = Object.prototype.hasOwnProperty.call(controlValues, control.name)
                                ? Number(controlValues[control.name])
                                : control.value;
                              return (
                                <div
                                  key={control.name}
                                  className="rounded-xl border px-3 py-3"
                                  style={{ borderColor: C.border, background: C.surface }}
                                >
                                  <div className="mb-2 flex items-center justify-between gap-3">
                                    <div>
                                      <span className="font-mono text-sm font-semibold">{control.name}</span>
                                      <div className="text-[11px]" style={{ color: C.muted }}>
                                        {control.type === "animate" ? "Animated parameter" : "Interactive parameter"}
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      {control.type === "animate" && (
                                        <>
                                          <button
                                            type="button"
                                            onClick={() => toggleAnimatedControl(control.name)}
                                            className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold"
                                            style={{
                                              borderColor: controlPlayback[control.name]?.playing ? C.blue : C.border,
                                              background: C.surface2,
                                              color: controlPlayback[control.name]?.playing ? C.blue : C.text,
                                            }}
                                          >
                                            {controlPlayback[control.name]?.playing ? (
                                              <Pause className="h-3 w-3" />
                                            ) : (
                                              <Play className="h-3 w-3" />
                                            )}
                                            {controlPlayback[control.name]?.playing ? "Pause" : "Play"}
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => resetAnimatedControl(control.name)}
                                            className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold"
                                            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                                          >
                                            <RefreshCw className="h-3 w-3" />
                                            Reset
                                          </button>
                                        </>
                                      )}
                                      <input
                                        type="number"
                                        value={currentValue}
                                        min={control.min}
                                        max={control.max}
                                        step={control.step}
                                        onChange={(event) => updateControlValue(control.name, event.target.value)}
                                        className="w-24 rounded-md border px-2 py-1 text-xs"
                                        style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                                      />
                                    </div>
                                  </div>
                                  <input
                                    type="range"
                                    min={control.min}
                                    max={control.max}
                                    step={control.step}
                                    value={currentValue}
                                    onChange={(event) => updateControlValue(control.name, event.target.value)}
                                    className="w-full accent-cyan-500"
                                  />
                                  <div className="mt-2 flex items-center justify-between text-[11px]" style={{ color: C.muted }}>
                                    <span>{control.min}</span>
                                    <span>
                                      step {control.step}
                                      {control.type === "animate" ? ` • speed ${control.speed || 1}x` : ""}
                                    </span>
                                    <span>{control.max}</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div
                      className="rounded-xl border px-3 py-10 text-center text-sm"
                      style={{ borderColor: C.border, color: C.muted }}
                    >
                      Run a script with `plot`, `stem`, `area`, `scatter`, or `bar` to render a figure here.
                    </div>
                  )}
                </div>
                {surfaceConfig && (
                  <button
                    type="button"
                    onClick={() => openGrapher(surfaceConfig)}
                    className="w-full rounded-xl border px-3 py-2 text-sm font-semibold"
                    style={{ borderColor: C.border, background: C.surface, color: C.text }}
                  >
                    Open Separate 3D Window
                  </button>
                )}
              </div>
            )}

              {workspaceTab === "console" && (
                <div
                  ref={outputRef}
                  className="grid min-h-[220px] gap-3 rounded-2xl border p-4"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className="text-xs font-semibold uppercase tracking-[0.18em]"
                      style={{ color: C.hint }}
                    >
                      Command Window
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={insertLastCommandIntoScript}
                        disabled={!lastConsoleCommand}
                        className="rounded-md border px-2.5 py-1 text-[11px] font-semibold"
                        style={{
                          borderColor: C.border,
                          background: C.surface2,
                          color: lastConsoleCommand ? C.text : C.hint,
                          opacity: lastConsoleCommand ? 1 : 0.55,
                        }}
                        title="Append the last console command to the active script"
                      >
                        Promote to Script
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCommandInput("");
                          setCommandHistoryIndex(-1);
                          consoleInputRef.current?.focus();
                        }}
                        className="rounded-md border px-2.5 py-1 text-[11px] font-semibold"
                        style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                      >
                        Clear Input
                      </button>
                    </div>
                  </div>
                  <div
                    className="rounded-xl border px-3 py-3"
                    style={{ borderColor: C.border, background: C.surface3 }}
                  >
                    <label
                      htmlFor="openmat-command-input"
                      className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.18em]"
                      style={{ color: C.hint }}
                    >
                      Command
                    </label>
                    <div className="flex items-center gap-2">
                      <span
                        className="shrink-0 text-sm font-semibold"
                        style={{ color: C.blue }}
                      >
                        &gt;&gt;
                      </span>
                      <input
                        id="openmat-command-input"
                        ref={consoleInputRef}
                        type="text"
                        value={commandInput}
                        onChange={(event) => {
                          setCommandInput(event.target.value);
                          setCommandHistoryIndex(-1);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" && !event.shiftKey) {
                            event.preventDefault();
                            runConsoleCommand();
                            return;
                          }
                          if (event.key === "ArrowUp") {
                            if (!commandHistory.length) return;
                            event.preventDefault();
                            const nextIndex =
                              commandHistoryIndex < 0
                                ? commandHistory.length - 1
                                : Math.max(0, commandHistoryIndex - 1);
                            setCommandHistoryIndex(nextIndex);
                            setCommandInput(commandHistory[nextIndex] || "");
                            return;
                          }
                          if (event.key === "ArrowDown") {
                            if (!commandHistory.length) return;
                            event.preventDefault();
                            if (commandHistoryIndex < 0) return;
                            const nextIndex = commandHistoryIndex + 1;
                            if (nextIndex >= commandHistory.length) {
                              setCommandHistoryIndex(-1);
                              setCommandInput("");
                              return;
                            }
                            setCommandHistoryIndex(nextIndex);
                            setCommandInput(commandHistory[nextIndex] || "");
                          }
                        }}
                        placeholder="Try: x = 0:0.1:10"
                        className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                        style={{ color: C.text }}
                      />
                      <button
                        type="button"
                        onClick={runConsoleCommand}
                        disabled={running || !commandInput.trim()}
                        className="rounded-md px-3 py-1.5 text-xs font-semibold"
                        style={{
                          background: running || !commandInput.trim() ? C.surface2 : C.blue,
                          color: running || !commandInput.trim() ? C.hint : "#06121f",
                          opacity: running || !commandInput.trim() ? 0.7 : 1,
                        }}
                      >
                        Run
                      </button>
                    </div>
                    <div className="mt-2 text-[11px]" style={{ color: C.muted }}>
                      Up/Down recalls command history. Commands run against the current workspace without changing the file.
                    </div>
                  </div>
                  <div
                    className="rounded-xl border p-3"
                    style={{ borderColor: C.border, background: C.surface2 }}
                  >
                    <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                      Session State
                    </div>
                    <div className="grid gap-1 text-xs" style={{ color: C.muted }}>
                      {sessionSummary.map((item) => (
                        <div key={item}>{item}</div>
                      ))}
                      <div>
                        Workspace context: {hasWorkspaceContext ? "ready for console commands" : "run a script first"}
                      </div>
                    </div>
                  </div>
                  <div
                    className="rounded-xl border p-3"
                    style={{ borderColor: C.border, background: C.surface2 }}
                  >
                    <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                      Last Run
                    </div>
                    {lastRunReport ? (
                      <div className="grid gap-1 text-xs" style={{ color: C.muted }}>
                        <div>Status: <span style={{ color: lastRunReport.status === "ok" ? C.green : C.red, fontWeight: 700 }}>{lastRunReport.status === "ok" ? "ok" : "error"}</span></div>
                        <div>Source: {lastRunReport.source}</div>
                        <div>Figure: {lastRunReport.figureKind}</div>
                        <div>Workspace vars: {lastRunReport.variableCount}</div>
                        <div>Interactive controls: {lastRunReport.controlCount}</div>
                        {lastRunReport.compatibilityWarnings?.length > 0 && (
                          <div className="rounded-lg border px-3 py-2 leading-5" style={{ borderColor: C.amber, background: "rgba(245, 158, 11, 0.12)", color: C.text }}>
                            <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: C.amber }}>
                              MATLAB compatibility notes
                            </div>
                            <div className="grid gap-1">
                              {lastRunReport.compatibilityWarnings.map((warning) => (
                                <div key={warning}>{warning}</div>
                              ))}
                            </div>
                          </div>
                        )}
                        <div className="rounded-lg border px-3 py-2 leading-5" style={{ borderColor: C.border, background: C.surface, color: C.text }}>
                          {lastRunReport.outputPreview}
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs" style={{ color: C.muted }}>
                        Run a script or console command to capture diagnostics here.
                      </div>
                    )}
                  </div>
                  {commandHistory.length > 0 && (
                    <div
                      className="rounded-xl border p-3"
                      style={{ borderColor: C.border, background: C.surface2 }}
                    >
                      <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        Recent Commands
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {commandHistory.slice(-8).reverse().map((entry, index) => (
                          <button
                            key={`${entry}-${index}`}
                            type="button"
                            onClick={() => {
                              setCommandInput(entry);
                              setCommandHistoryIndex(-1);
                              consoleInputRef.current?.focus();
                            }}
                            className="rounded-md border px-2.5 py-1 text-left text-[11px] font-mono"
                            style={{ borderColor: C.border, background: C.surface, color: C.text }}
                            title={entry}
                          >
                            {entry.length > 36 ? `${entry.slice(0, 33)}...` : entry}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <pre
                    className="whitespace-pre-wrap break-words text-sm leading-6"
                    style={{ color: output.startsWith("Error:") ? C.red : C.text }}
                  >
                    {output || "Run a script to see matrix output, variables, or plots here."}
                  </pre>
                </div>
              )}

            {workspaceTab === "workspace" && (
              <div className="grid gap-3">
                <div
                  className="rounded-2xl border p-3"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                      Workspace Overview
                    </div>
                    <button
                      type="button"
                      onClick={exportSelectedVariableCsv}
                      className="rounded-md border px-2.5 py-1 text-[11px] font-semibold"
                      style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                    >
                      Export Selected CSV
                    </button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {[
                      `${workspaceOverview.variableCount} live variable${workspaceOverview.variableCount === 1 ? "" : "s"}`,
                      `${workspaceOverview.matrixCount} matrix/array item${workspaceOverview.matrixCount === 1 ? "" : "s"}`,
                      `${workspaceOverview.scalarCount} scalar/string item${workspaceOverview.scalarCount === 1 ? "" : "s"}`,
                      `${workspaceOverview.bytes} total bytes estimated`,
                    ].map((item) => (
                      <div
                        key={item}
                        className="rounded-xl border px-3 py-2 text-xs"
                        style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
                <div
                  className="rounded-2xl border p-3"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                    Workspace
                  </div>
                  {displayWorkspaceItems.length ? (
                    <div className="space-y-2">
                      {displayWorkspaceItems.map((item) => {
                        const active = selectedVariable?.name === item.name;
                        return (
                          <button
                            key={item.name}
                            type="button"
                            onClick={() => setSelectedVariable(item)}
                            className="block w-full rounded-xl border px-3 py-2 text-left"
                            style={{
                              borderColor: active ? C.blue : C.border,
                              background: active ? C.surface2 : C.surface,
                            }}
                          >
                            <div className="flex items-center justify-between gap-3">
                              <span className="font-mono text-sm font-semibold">{item.name}</span>
                              <span className="text-[11px]" style={{ color: C.muted }}>
                                {item.size.join("x")}
                              </span>
                            </div>
                            <div className="mt-1 text-[11px]" style={{ color: C.muted }}>
                              {item.className} • {item.bytes} bytes
                            </div>
                            <div className="mt-1 text-xs" style={{ color: C.text }}>
                              {item.preview}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-xl border px-3 py-6 text-center text-sm" style={{ borderColor: C.border, color: C.muted }}>
                      Run a script to populate the workspace browser.
                    </div>
                  )}
                </div>

                {selectedVariable && (
                  <div
                    className="rounded-2xl border p-3"
                    style={{ borderColor: C.border, background: C.surface }}
                  >
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <div className="font-mono text-sm font-semibold">{selectedVariable.name}</div>
                      <div className="text-[11px]" style={{ color: C.muted }}>
                        {selectedVariable.className}
                      </div>
                    </div>
                    <div className="mb-2 text-[11px]" style={{ color: C.muted }}>
                      Size {selectedVariable.size.join(" x ")} • {selectedVariable.bytes} bytes
                    </div>
                    {selectedVariableMatrixSummary && (
                      <div className="mb-3 grid gap-2 sm:grid-cols-2">
                        {[
                          `rank = ${selectedVariableMatrixSummary.rank}`,
                          selectedVariableMatrixSummary.square
                            ? `det = ${selectedVariableMatrixSummary.determinant == null ? "n/a" : Number(selectedVariableMatrixSummary.determinant.toFixed(6))}`
                            : "det = rectangular",
                          selectedVariableMatrixSummary.square
                            ? `invertible = ${selectedVariableMatrixSummary.invertible ? "yes" : "no"}`
                            : `nullity = ${selectedVariableMatrixSummary.nullity}`,
                          selectedVariableMatrixSummary.square
                            ? `symmetric = ${selectedVariableMatrixSummary.symmetric ? "yes" : "no"}`
                            : `orth cols = ${selectedVariableMatrixSummary.orthBasisColumns}`,
                          selectedVariableMatrixSummary.square
                            ? `orthogonal = ${selectedVariableMatrixSummary.orthogonal ? "yes" : "no"}`
                            : `pivot cols = ${selectedVariableMatrixSummary.pivots.map((pivot) => pivot.col + 1).join(", ") || "none"}`,
                          selectedVariableMatrixSummary.square
                            ? `cond = ${Number.isFinite(selectedVariableMatrixSummary.condition) ? Number(selectedVariableMatrixSummary.condition.toFixed(4)) : "inf"}`
                            : `null basis = ${selectedVariableMatrixSummary.nullBasisColumns}`,
                        ].map((item) => (
                          <div
                            key={item}
                            className="rounded-xl border px-3 py-2 text-xs"
                            style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
                          >
                            {item}
                          </div>
                        ))}
                      </div>
                    )}
                    <pre
                      className="max-h-[240px] overflow-auto rounded-xl border p-3 text-xs leading-6"
                      style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                    >
                      {formatValue(selectedVariable.value)}
                    </pre>
                    {selectedVariableMatrixSummary?.rrefMatrix?.length > 0 && (
                      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                        <div>
                          <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                            RREF
                          </div>
                          <pre
                            className="max-h-[220px] overflow-auto rounded-xl border p-3 text-xs leading-6"
                            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                          >
                            {formatValue(selectedVariableMatrixSummary.rrefMatrix)}
                          </pre>
                        </div>
                        <div>
                          <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                            Row reduction steps
                          </div>
                          <div className="max-h-[220px] space-y-2 overflow-auto">
                            {(selectedVariableMatrixSummary.rrefSteps.length ? selectedVariableMatrixSummary.rrefSteps : [{ label: "Matrix was already in reduced row echelon form." }])
                              .slice(0, 8)
                              .map((step, index) => (
                                <div
                                  key={`${step.label}-${index}`}
                                  className="rounded-xl border px-3 py-2 text-xs leading-5"
                                  style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
                                >
                                  <div className="font-semibold" style={{ color: C.text }}>
                                    Step {index + 1}
                                  </div>
                                  <div>{step.label}</div>
                                </div>
                              ))}
                            {selectedVariableMatrixSummary.rrefSteps.length > 8 && (
                              <div className="rounded-xl border px-3 py-2 text-xs" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                                {selectedVariableMatrixSummary.rrefSteps.length - 8} more elimination step(s) omitted for readability.
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {workspaceTab === "reference" && (
              <div className="space-y-3">
                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-3 font-semibold">Start Here</div>
                  <div className="grid gap-2">
                    {[
                      "1. Editor: load an example or write a short script.",
                      "2. Run: execute the active tab and let Figure, Workspace, and Console update together.",
                      "3. Figure: trust plots first when checking if a script worked.",
                      "4. Workspace: inspect arrays and scalars after the run, not during every loop iteration.",
                      "5. Console: test one-liners against the latest workspace state, then promote useful commands back into the script.",
                    ].map((item) => (
                      <div
                        key={item}
                        className="rounded-xl border px-3 py-2"
                        style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-3 font-semibold">Interaction Model</div>
                  <div className="grid gap-2">
                    {interactionModelItems.map((item) => (
                      <div
                        key={item}
                        className="rounded-xl border px-3 py-2"
                        style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-3 font-semibold">Supported features</div>
                  <div className="grid gap-2">
                    {[
                      "A = [1 2; 3 4]",
                      "x = A \\\\ b",
                      "rref(A) / rank(A) / det(A)",
                      "[L, U, P] = lu(A)",
                      "null(A) / orth(A) / cond(A)",
                      "A' transpose",
                      "x = 0:0.1:2*pi",
                      "x(1:5) indexing",
                      ".*  ./  .^",
                      "[V, D] = eig(A)",
                      "[Q, R] = qr(A)",
                      "plot / scatter / bar / stem / area",
                      "hold on / clf / legend / xlim / ylim",
                      "zeros / ones / eye / rand / meshgrid",
                      "polyfit / polyval / diff / cumsum",
                      "fft / ifft / norm / trace / diag",
                      "dot / cross / logspace",
                      "Fix MATLAB button for pasted ZyBooks syntax",
                    ].map((item) => (
                      <div
                        key={item}
                        className="rounded-xl border px-3 py-2 font-mono text-xs"
                        style={{ borderColor: C.border, background: C.surface2 }}
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 font-semibold">Classroom MATLAB workflow</div>
                  <div className="grid gap-2">
                    {[
                      "Use Fix MATLAB after pasting ZyBooks or lecture code. It normalizes smart quotes, odd dashes, and spaced elementwise operators like X .^ 2.",
                      "If OpenMAT sees symbolic-toolbox or toolbox-heavy commands, Last Run will flag them instead of pretending the script should work unchanged.",
                      "Select any matrix in Workspace to inspect rank, determinant, conditioning, invertibility, and a row-reduction summary.",
                    ].map((item) => (
                      <div
                        key={item}
                        className="rounded-xl border px-3 py-2 text-xs"
                        style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 font-semibold">Optimization and color limits</div>
                  <div className="grid gap-2">
                    {[
                      "Gradient descent and other iterative optimization demos are scriptable today with loops, sliders, surf(...), and plot3(...).",
                      "The current plotting layer is still lighter than MATLAB for colormap, colorbar, shading interp, and rich per-series styling.",
                      "If you want a challenge-ready optimization demo right now, use geometry, motion, and an overlaid path before relying on advanced color semantics.",
                    ].map((item) => (
                      <div
                        key={item}
                        className="rounded-xl border px-3 py-2 text-xs"
                        style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 font-semibold">Native plotting and data workflow</div>
                  <div className="grid gap-2">
                    {[
                      "2D figures render inside OpenMAT and keep axis/grid state local to the session.",
                      "surf(...) and mesh(...) populate the integrated 3D viewport and can open in the separate 3D grapher.",
                      "Session export/import preserves scripts, tabs, controls, and workbench state as OpenMAT JSON.",
                      "MATLAB-style .m files can be imported into new tabs, and active tabs can be exported back out as .m.",
                      "CSV/TSV data can be imported into a generated OpenMAT script, and selected workspace tables can be exported to CSV.",
                    ].map((item) => (
                      <div
                        key={item}
                        className="rounded-xl border px-3 py-2 text-xs"
                        style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 font-semibold">Benchmark credibility</div>
                  <div style={{ color: C.muted }}>
                    OpenMAT is strongest when it pairs a MATLAB-like script with a benchmark-backed workbench. Use the browser&apos;s <span style={{ color: C.text, fontWeight: 700 }}>Benchmarks</span> tab to open projectile, beam, machining, and vibration benches that expose solver assumptions and validation checks directly in the UI.
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 font-semibold">What OpenMAT Is</div>
                  <div style={{ color: C.muted }}>
                    OpenMAT is a MATLAB-like scripting layer implemented inside the browser on top of
                    a local math engine and Open Calc&apos;s figure system. It is not raw JavaScript,
                    not Python, and not full MATLAB compatibility. The user language is intentionally
                    hybrid so we can keep matrix-first syntax while staying browser-native.
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 font-semibold">Current modes</div>
                  <div style={{ color: C.muted }}>
                    Script Mode is the MATLAB-like workspace for editing, running, plotting, and using the console.
                    Simulation Mode adds a guided layer for focused labs without leaving the same session.
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 font-semibold">Foundation for OpenMAT Sim</div>
                  <div style={{ color: C.muted }}>
                    The next guided simulation workspace should sit on top of this same engine and
                    session model. Script Mode stays MATLAB-like, while Simulation Mode can become
                    more ANSYS-like with project trees, setup panels, solver controls, and results
                    views that still feed the same workspace, figures, and console.
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 font-semibold">Docs To Keep Updated</div>
                  <div style={{ color: C.muted }}>
                    Keep these in sync as features land: `docs/guides/openmat.md`, the in-app Reference tab,
                    built-in `help`, and the example scripts. If a feature only exists in code, OpenMAT
                    becomes harder to learn and harder to extend.
                  </div>
                </div>

                <div
                  className="rounded-2xl border px-4 py-3 text-sm leading-6"
                  style={{
                    borderColor: "rgba(178, 106, 0, 0.22)",
                    background: "rgba(178, 106, 0, 0.08)",
                    color: C.text,
                  }}
                >
                  <div className="mb-1 flex items-center gap-2 font-semibold" style={{ color: C.amber }}>
                    <AlertCircle className="h-4 w-4" />
                    Current limitation
                  </div>
                  This is already strong for matrix algebra, plotting, and classroom-style labs,
                  but it is still not full MATLAB yet. The next leap is desktop workflow polish:
                  multi-document tabs, richer subplot layouts, and deeper integration with the
                  app&apos;s 3D and symbolic tooling.
                </div>
              </div>
            )}

            {workspaceTab === "normalized" && (
              <pre
                className="max-h-full overflow-auto rounded-2xl border p-4 text-xs leading-6"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
              >
                {normalizedPreview || "Run a script to inspect the normalized form."}
              </pre>
            )}
          </div>
        </div>
      </div>
      )}

      <OpenMatPlotWindow
        isOpen={isPlotWindowOpen}
        onClose={() => setIsPlotWindowOpen(false)}
        figureJson={displayFigureJson}
        figureMeta={figureMeta}
        surfaceConfig={surfaceConfig}
        plotKind={plotKind}
        onOpenSeparate3D={() => surfaceConfig && openGrapher(surfaceConfig)}
        C={C}
      />

      {exampleLibraryOpen && (
        <OpenMatExampleLibraryModal
          key={exampleLibraryInitialId}
          examples={EXAMPLES}
          initialExampleId={exampleLibraryInitialId}
          C={C}
          onClose={() => setExampleLibraryOpen(false)}
          onLoadExample={loadExampleFromLibrary}
        />
      )}

      {helpOpen && (
        <div
          className="fixed inset-0 z-[130] flex items-stretch justify-end bg-slate-950/55 backdrop-blur-[2px]"
          onClick={() => setHelpOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-[900px] flex-col border-l shadow-2xl"
            style={{ borderColor: C.border, background: C.isDark ? "#07101d" : "#ffffff" }}
            onClick={(event) => event.stopPropagation()}
          >
            <div
              className="flex items-center justify-between gap-3 border-b px-5 py-4"
              style={{ borderColor: C.border }}
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                  OpenMAT Help
                </div>
                <div className="mt-1 text-sm" style={{ color: C.muted }}>
                  Rendered from <code>docs/guides/openmat.md</code> so the in-app help stays aligned with the docs.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                title="Close help"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-auto px-5 py-5" style={{ background: C.isDark ? "#07101d" : "#ffffff" }}>
              <MarkdownProse
                text={helpMarkdown}
                className="[&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 dark:[&_code]:bg-slate-800"
              />
            </div>
          </div>
        </div>
      )}
      <TutorPanel context={openMatTutorContext} onApplyCode={(nextCode) => setCode(String(nextCode ?? ""))} />
    </div>
  );
}
