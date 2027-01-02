// What the Learn tab shows: featured examples, tutorial cards, what each example teaches, and how OpenMAT differs from MATLAB.
export const OPENMAT_SHOWCASE_EXAMPLE_IDS = [
  "gcode-helix",
  "lorenz-attractor",
  "gradient-descent-lab",
  "clipped-wavefront",
  "torus-stress-test",
];

export const OPENMAT_TUTORIAL_CARDS = [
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

export const MATLAB_COMPATIBILITY = {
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

export function getOpenMatExampleLearningMeta(example) {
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

// How the editor, console and workspace fit together.
export const INTERACTION_MODEL_ITEMS = [
  "Editor tabs store saved scripts, examples, and labs.",
  "Run executes the active script and refreshes Figure, Workspace, and Console together.",
  "Console is for one-line experiments against the current workspace, not for editing files.",
  "Promote to Script copies the last useful console command into the active script tab.",
  "Workspace shows the current live variables that simulation and plotting tools build on.",
  "Simulation Mode wraps the same session with guided models, prompts, and lab workflow.",
];
