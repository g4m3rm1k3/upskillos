// Shared "structural" color tokens for notebook-style and circuit/PLC-style viz
// components — previously the common fields here were copy-pasted independently
// across ~30 files (as `function makeT(dark) {...}`), which is why a past pass
// to make them theme-aware only ever touched a field or two per file.
//
// Each consumer keeps its own bespoke extras (e.g. plateFill, wireOn, canvasBg)
// by spreading this core and adding its own fields:
//   const t = { ...makeCircuitTokens(dark), plateFill: dark ? '#1e3a5f' : '#dbeafe' };

// Used by ScienceNotebook.jsx (one per course) and JSNotebook.jsx.
// bg < panel2 < panel is a deliberate depth ladder (darkest backdrop -> raised
// header bar -> raised card) so adjacent blocks stay visually distinguishable
// regardless of theme — bg and panel2 used to collide on the same slate shade.
export function makeNotebookTokens(dark) {
  return {
    bg: dark ? "rgb(var(--tw-custom-slate-950))" : "rgb(var(--tw-custom-slate-50))",
    panel: dark ? "rgb(var(--tw-custom-slate-800))" : "#ffffff",
    panel2: dark ? "rgb(var(--tw-custom-slate-900))" : "rgb(var(--tw-custom-slate-100))",
    border: dark ? "rgb(var(--tw-custom-slate-700))" : "rgb(var(--tw-custom-slate-200))",
    text: dark ? "rgb(var(--tw-custom-slate-200))" : "rgb(var(--tw-custom-slate-800))",
    muted: dark ? "rgb(var(--tw-custom-slate-400))" : "rgb(var(--tw-custom-slate-500))",
    accent: dark ? "rgb(var(--tw-custom-brand-400))" : "rgb(var(--tw-custom-brand-600))",
  };
}

// The colours of the circuit and PLC diagrams. They are theme names, so they follow light and dark by themselves.
export const CIRCUIT_COLORS = {
  bg: "var(--app-bg)",
  panel: "var(--app-panel)",
  card: "var(--app-sunk)",
  inset: "var(--app-bg)", // a recessed display readout
  border: "var(--app-line)",
  fence: "var(--app-line-strong)",
  text: "var(--app-text)",
  sub: "var(--app-muted)",
  dim: "var(--app-muted)",
  svgBg: "var(--app-panel)",
  grid: "var(--app-line)",
};

/** For the electronics diagrams, which add colours of their own that still differ between light and dark. */
export const makeCircuitTokens = () => CIRCUIT_COLORS;

/** A colour from the theme's chart set, by hue: teal, orange, purple, red, blue or green. */
export const chartColor = hue => `var(--app-chart-${hue})`

/** A see-through version of a colour. Works with a theme name, where adding an alpha to the hex does not. */
export const tint = (color, percent) => `color-mix(in srgb, ${color} ${percent}%, transparent)`

const hue = name => ({ [name]: chartColor(name), [`${name}Soft`]: tint(chartColor(name), 10) })
/** Every colour a visualization needs in SVG or HTML, such as DRAWING.text, DRAWING.red and the faint DRAWING.redSoft. */
export const DRAWING = {
  bg: 'var(--app-panel)',
  surface: 'var(--app-sunk)',
  border: 'var(--app-line)',
  text: 'var(--app-text)',
  muted: 'var(--app-muted)',
  ...hue('teal'), ...hue('orange'), ...hue('purple'), ...hue('red'), ...hue('blue'), ...hue('green'),
}

/** The same hues for a scene that stays dark in every theme, such as a flight map or a 3D view. */
export const SCENE_COLORS = { teal: '#22d3ee', orange: '#ffab40', purple: '#c084fc', red: '#ff6b8f', blue: '#4dd0ff', green: '#4ade80' }

/** What a practice terminal prints in, by the names terminals use for their colours. */
export const TERMINAL_COLORS = {
  white: 'var(--app-text)',
  gray: 'var(--app-muted)',
  dim: 'var(--app-muted)',
  green: 'var(--app-ok)',
  yellow: 'var(--app-warn)',
  red: 'var(--app-error)',
  blue: 'var(--app-accent)',
  cyan: chartColor('teal'),
  magenta: chartColor('purple'),
}
