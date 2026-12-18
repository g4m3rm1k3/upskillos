// The page a JavaScript notebook cell runs in: the cell's HTML, CSS and JavaScript in one
// document for a sandboxed iframe. Whatever the cell prints, and any error it throws, is posted
// to the notebook as { type: 'jsnb_console', level, msg, cellIndex }. When the cell has `checks`,
// their results follow as { type: 'jsnb_checks', checks: [true, false, …], cellIndex }.
//
// scripts/run_js_cells.mjs uses the same function to run every lesson's cells in a browser.

import { inspect, makeLoopGuard, prepareCellCode, runPageChecks } from './cellCode.js'

// Long enough for a lesson that blocks the page on purpose to show why that is bad.
const LOOP_LIMIT_MS = 5000;

// The colour names that lesson CSS uses, as var(--color-*).
function iframeThemeVars(dark) {
  return dark ? `
    --color-background-primary:   #0f172a;
    --color-background-secondary: #1e293b;
    --color-background-tertiary:  #0f172a;
    --color-background-info:      #172554;
    --color-border-primary:       #334155;
    --color-border-secondary:     #475569;
    --color-border-tertiary:      #334155;
    --color-text-primary:         #e2e8f0;
    --color-text-secondary:       #94a3b8;
    --color-text-tertiary:        #64748b;
    --color-text-info:            #93c5fd;
  ` : `
    --color-background-primary:   #ffffff;
    --color-background-secondary: #f8fafc;
    --color-background-tertiary:  #f1f5f9;
    --color-background-info:      #eff6ff;
    --color-border-primary:       #e2e8f0;
    --color-border-secondary:     #cbd5e1;
    --color-border-tertiary:      #e2e8f0;
    --color-text-primary:         #1e293b;
    --color-text-secondary:       #475569;
    --color-text-tertiary:        #64748b;
    --color-text-info:            #1d4ed8;
  `;
}

function checksScript(checks, cellIndex) {
  const tests = checks.map(({ test }) => `(${test})`).join(',\n').replace(/<\/script>/gi, '<\\/script>')
  return `<script>
window.addEventListener('load', () => {
  const checks = (${runPageChecks})([${tests}]);
  window.parent.postMessage({ type: 'jsnb_checks', checks, cellIndex: ${cellIndex} }, '*');
});
</script>`
}

/**
 * `plainPage` leaves the page as a browser shows it without any CSS, for lessons about CSS itself:
 * otherwise it gets the app's colours and `box-sizing: border-box`.
 */
export function buildCellDocument({ html = "", css = "", js = "", cellIndex, dark, checks = [], plainPage = false }) {
  const uid = Math.random().toString(36).slice(2);
  const escapedJs = prepareCellCode(js).replace(/<\/script>/gi, "<\\/script>");
  const iframeBg   = dark ? "#0f1923" : "#ffffff";
  const iframeText = dark ? "#e2e8f0" : "#1e293b";

  // Feedback colors accessible to lesson JS as window.__theme
  const theme = dark ? {
    ok:    { bg:"#052e16", border:"#10b981", color:"#4ade80" },
    err:   { bg:"#450a0a", border:"#ef4444", color:"#f87171" },
    warn:  { bg:"#451a03", border:"#f59e0b", color:"#fbbf24" },
  } : {
    ok:    { bg:"#d1fae5", border:"#10b981", color:"#065f46" },
    err:   { bg:"#fee2e2", border:"#ef4444", color:"#991b1b" },
    warn:  { bg:"#fef3c7", border:"#f59e0b", color:"#92400e" },
  };

  return `<!DOCTYPE html>
<html class="${dark && !plainPage ? "dark" : ""}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${plainPage ? '<style>html { background: #ffffff; }</style>' : `<style>
:root {
  ${iframeThemeVars(dark)}
}
*, *::before, *::after { box-sizing: border-box; }
body {
  margin: 0; padding: 14px;
  font-family: 'Segoe UI', system-ui, sans-serif;
  font-size: 14px;
  background: ${iframeBg};
  color: ${iframeText};
}
/* ── Dark-mode overrides for common lesson CSS patterns ── */
html.dark .ch1 { background: #052e16 !important; border-color: #166534 !important; }
html.dark .ch1 .ch-label { color: #4ade80 !important; }
html.dark .ch2 { background: #172554 !important; border-color: #1e40af !important; }
html.dark .ch2 .ch-label { color: #93c5fd !important; }
html.dark .ch3 { background: #2e1065 !important; border-color: #7c3aed !important; }
html.dark .ch3 .ch-label { color: #c4b5fd !important; }
html.dark .ch4 { background: #431407 !important; border-color: #c2410c !important; }
html.dark .ch4 .ch-label { color: #fdba74 !important; }
html.dark .burns  { background: #451a03 !important; color: #fbbf24 !important; }
html.dark .stable { background: #052e16 !important; color: #4ade80 !important; }
html.dark .dissolves { background: #052e16 !important; color: #4ade80 !important; }
html.dark .separates { background: #450a0a !important; color: #f87171 !important; }
html.dark .atom-card { background: #1e293b !important; border-color: #334155 !important; }
html.dark .fact-card  { background: #1e293b !important; border-color: #334155 !important; }
html.dark .result-box { background: #1e293b !important; border-color: #334155 !important; }
html.dark .comp-item  { background: #1e293b !important; border-color: #334155 !important; }
html.dark .demo       { background: #1e293b !important; border-color: #334155 !important; }
</style>`}
<style id="cell-css">
${css}
</style>
</head>
<body>
${html}
<script>
window.__cellId = '${uid}';
window.__theme = ${JSON.stringify(theme)};
window.__loopGuard = (${makeLoopGuard})(${LOOP_LIMIT_MS});
// The sandbox has no storage of its own, so a cell gets one that lasts until the next run.
for (const name of ['localStorage', 'sessionStorage']) {
  try { window[name]; } catch(_) {
    const store = new Map();
    Object.defineProperty(window, name, { configurable: true, value: {
      getItem:    k => store.has(String(k)) ? store.get(String(k)) : null,
      setItem:    (k, v) => { store.set(String(k), String(v)); },
      removeItem: k => { store.delete(String(k)); },
      clear:      () => store.clear(),
      key:        i => [...store.keys()][i] ?? null,
      get length() { return store.size; },
    } });
  }
}
(function() {
  const show = ${inspect};
  const _log = console.log.bind(console);
  const _err = console.error.bind(console);
  const _warn = console.warn.bind(console);
  function post(level, args) {
    const msg = args.map(a => show(a)).join(' ');
    window.parent.postMessage({ type: 'jsnb_console', level, msg, id: window.__cellId, cellIndex: ${cellIndex} }, '*');
  }
  console.log   = (...a) => { _log(...a);  post('log',  a); };
  console.error = (...a) => { _err(...a);  post('error',a); };
  console.warn  = (...a) => { _warn(...a); post('warn', a); };
  window.addEventListener('error', e => {
    if (e.error) post('error', [e.message]);
    e.preventDefault();
  }, true);
  // A promise nobody caught, such as a fetch that failed.
  window.addEventListener('unhandledrejection', e => {
    post('error', ['Uncaught (in promise): ' + (e.reason && e.reason.message || e.reason)]);
  });
})();
try {
  (function() {
${escapedJs}
  })();
} catch(e) {
  console.error('Runtime error: ' + e.message);
}
<\/script>
${checks.length ? checksScript(checks, cellIndex) : ''}
</body>
</html>`;
}
