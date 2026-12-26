// React in the lesson page: a `jsx` example renders live, and a React challenge is graded by
// rendering the learner's components in a sandboxed frame and running the test's asserts
// against the DOM they produce. Both load the same pinned React development build, so the
// error messages a learner sees are React's readable ones.

export const REACT_VERSION = '18.3.1'
export const REACT_SCRIPTS = `<script src="https://unpkg.com/react@${REACT_VERSION}/umd/react.development.js"></script>
<script src="https://unpkg.com/react-dom@${REACT_VERSION}/umd/react-dom.development.js"></script>`

// Lesson code is written the way a real file is: `import { useState } from 'react'`,
// `export default function App()`. The frame loads React as globals, so imports from React
// become destructuring and other imports and `export` keywords are dropped.
export function prepareReactSource(code: string): string {
  const fromGlobal = (clause: string, global: string): string => {
    const named = clause.match(/\{([\s\S]*)\}/)?.[1]
    const def = clause.replace(/\{[\s\S]*\}/, '').replace(/\*\s+as\s+\w+/, '').replace(/,/g, ' ').trim()
    const out: string[] = []
    if (def && def !== global) out.push(`const ${def} = ${global};`)
    if (named && named.trim()) {
      const names = named.split(',').map(n => n.trim()).filter(Boolean).map(n => n.replace(/\s+as\s+/, ': '))
      out.push(`const { ${names.join(', ')} } = ${global};`)
    }
    return out.join(' ')
  }
  return code
    .replace(/^[ \t]*import\s+([^;'"]*?)\s+from\s+['"]([^'"]+)['"];?[ \t]*$/gm, (_m, clause: string, from: string) => {
      if (from === 'react') return fromGlobal(clause, 'React')
      if (from === 'react-dom' || from === 'react-dom/client') return fromGlobal(clause, 'ReactDOM')
      return `// (import from '${from}' left out)`
    })
    .replace(/^[ \t]*import\s+['"][^'"]+['"];?[ \t]*$/gm, '')
    .replace(/^([ \t]*)export\s+default\s+(?=(async\s+)?function\b|class\b)/gm, '$1')
    .replace(/^[ \t]*export\s+default\s+[A-Za-z_$][\w$]*;?[ \t]*$/gm, '')
    .replace(/^([ \t]*)export\s+(?=(async\s+)?function\b|const\b|let\b|class\b)/gm, '$1')
}

export async function transpileJSX(code: string): Promise<string> {
  const Babel = await import('@babel/standalone').then(m => (m as any).default ?? m) as any
  return Babel.transform(prepareReactSource(code), { presets: [['react', { runtime: 'classic' }]], filename: 'App.jsx' }).code ?? ''
}

function safeScript(code: string): string {
  return code.replace(/<\/script/gi, '<\\/script')
}

// A runnable example: the code, then `<App />` rendered into #root unless the code renders
// something itself. console output shows under the page, as in other web examples.
export async function buildReactPreview(code: string): Promise<string> {
  let js: string
  try {
    js = await transpileJSX(code)
  } catch (e) {
    js = `console.error(${JSON.stringify('JSX error: ' + (e as Error).message)})`
  }
  const rendersItself = /createRoot\s*\(|ReactDOM\.render\s*\(/.test(code)
  const hasApp = /\bfunction\s+App\b|\b(?:const|let)\s+App\s*=/.test(code)
  const mount = !rendersItself && hasApp ? '\nReactDOM.createRoot(document.getElementById("root")).render(React.createElement(App));' : ''
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  ${REACT_SCRIPTS}
  <style>
    body { margin: 0; padding: 16px; font-family: system-ui, sans-serif; color: #0f172a; background: #f8fafc; }
    button { font: inherit; padding: 4px 10px; margin: 2px; }
    input, select, textarea { font: inherit; padding: 3px 6px; }
    #__oc_console { margin-top: 16px; padding: 10px; border-radius: 8px; background: #0f172a; color: #e2e8f0; font: 12px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; white-space: pre-wrap; }
    #__oc_console:empty { display: none; }
  </style>
</head>
<body>
<div id="root"></div>
<pre id="__oc_console"></pre>
<script>
(() => {
  const out = document.getElementById('__oc_console');
  const show = v => typeof v === 'string' ? v : (v instanceof Error ? v.message : JSON.stringify(v));
  ['log', 'warn', 'error'].forEach(kind => {
    const original = console[kind];
    console[kind] = (...values) => { out.textContent += values.map(show).join(' ') + "\\n"; original.apply(console, values); };
  });
  window.addEventListener('error', e => { out.textContent += (e.message || String(e.error)) + "\\n"; });
})();
try {
${safeScript(js + mount)}
} catch (error) {
  console.error(error?.message || String(error));
}
</script>
</body>
</html>`
}

// Helpers a React test can call. Each runs React's work to completion (inside act) before
// returning, so the next assert sees the updated DOM:
//   render(<App />)          renders into a fresh container and returns it
//   rerender(container, <App x={2} />)  renders again in the same place with new props (state is kept)
//   unmount(container)       removes it, running effect clean-ups
//   act(() => api.undo())    runs code that changes state outside an event (calling a hook's functions directly), then flushes
//   click(node)              clicks, then flushes React's updates
//   typeInto(input, 'text')  sets the value the way a user's typing does and fires the event React listens for
//   submit(form)             submits a form
//   textOf(node)             its text, with a space between block elements and runs of spaces collapsed; null for no node
//   byText(container, 'Save', 'button')  the first element (of that tag) whose own text is exactly that
//   await settle(ms)         lets promises, timers and effects run (default 30 ms)
//   const clock = useFakeTimers()  from then on setTimeout, setInterval and Date.now are fake:
//                            clock.advance(ms) runs what falls due (flushing React after each), clock.pending() counts timers left
export const REACT_TEST_HELPERS = String.raw`
// React's act() (in its development build) finishes everything a change sets off: the render,
// the effects, and renders caused by state set inside those effects.
window.IS_REACT_ACT_ENVIRONMENT = true;
var __actFn = React.act || React.unstable_act;
function __act(fn) {
  var r;
  if (__actFn) __actFn(function () { r = fn(); });
  else ReactDOM.flushSync(function () { r = fn(); });
  return r;
}
function render(element) {
  var container = document.createElement('div');
  document.body.appendChild(container);
  var root = ReactDOM.createRoot(container);
  __act(function () { root.render(element); });
  container.__root = root;
  return container;
}
function act(fn) { return __act(fn); }
function rerender(container, element) { __act(function () { container.__root.render(element); }); }
function unmount(container) { __act(function () { container.__root.unmount(); }); }
function click(node) {
  if (!node) throw new Error('click(): no element was given (the selector found nothing)');
  __act(function () { node.click(); });
}
function typeInto(input, value) {
  if (!input) throw new Error('typeInto(): no element was given (the selector found nothing)');
  var proto = input.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : input.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  var setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
  __act(function () {
    setter.call(input, value);
    input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  });
}
function submit(form) {
  if (!form) throw new Error('submit(): no form was given');
  __act(function () { form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
}
var __inline = { SPAN: 1, STRONG: 1, EM: 1, B: 1, I: 1, CODE: 1, A: 1, SMALL: 1, MARK: 1, SUB: 1, SUP: 1, ABBR: 1, TIME: 1 };
function __text(node) {
  if (node.nodeType === 3) return node.textContent;
  if (node.nodeType !== 1) return '';
  var inner = '';
  for (var c = node.firstChild; c; c = c.nextSibling) inner += __text(c);
  return __inline[node.tagName] ? inner : ' ' + inner + ' ';
}
function textOf(node) { return node ? __text(node).replace(/\s+/g, ' ').trim() : null; }
function byText(container, text, tag) {
  var all = container.querySelectorAll(tag || '*');
  for (var i = 0; i < all.length; i++) {
    var own = '';
    for (var c = all[i].firstChild; c; c = c.nextSibling) if (c.nodeType === 3) own += c.textContent;
    var t = tag ? textOf(all[i]) : own.replace(/\s+/g, ' ').trim();
    if (t === text) return all[i];
  }
  return null;
}
var __realSetTimeout = window.setTimeout.bind(window);
var __realDateNow = Date.now;
function settle(ms) {
  var wait = function () { return new Promise(function (resolve) { __realSetTimeout(resolve, ms == null ? 30 : ms); }); };
  if (__actFn) return Promise.resolve(__actFn(wait));
  return wait().then(function () { __act(function () {}); });
}
function useFakeTimers() {
  var now = 0, seq = 0, timers = [], base = __realDateNow();
  function add(fn, ms, every, args) {
    var id = ++seq;
    timers.push({ id: id, fn: fn, at: now + Math.max(0, ms || 0), every: every ? Math.max(1, ms || 0) : 0, args: args });
    return id;
  }
  function clear(id) { timers = timers.filter(function (t) { return t.id !== id; }); }
  window.setTimeout = function (fn, ms) { return add(fn, ms, false, [].slice.call(arguments, 2)); };
  window.setInterval = function (fn, ms) { return add(fn, ms, true, [].slice.call(arguments, 2)); };
  window.clearTimeout = clear;
  window.clearInterval = clear;
  Date.now = function () { return base + now; };
  return {
    advance: function (ms) {
      var end = now + ms;
      for (;;) {
        var due = timers.filter(function (t) { return t.at <= end; }).sort(function (a, b) { return a.at - b.at || a.id - b.id; })[0];
        if (!due) break;
        now = due.at;
        if (due.every) due.at += due.every; else clear(due.id);
        __act(function () { due.fn.apply(null, due.args); });
      }
      now = end;
    },
    pending: function () { return timers.length; },
  };
}
`

// The graded document: helpers, then the learner's code followed by the test's lines (already
// transpiled together, since tests write JSX such as render(<Counter />)), run inside one async
// function so a test may `await settle()`. Results go to the parent page by postMessage and
// are also left on window.__ocResults for a headless check.
export function buildJSXTestDocument(transpiledCode: string, framework: 'react' | 'vue'): string {
  const scripts = framework === 'vue' ? '<script src="https://unpkg.com/vue@3/dist/vue.global.prod.js"></script>' : REACT_SCRIPTS
  return `<!DOCTYPE html>
<html>
<head>${scripts}</head>
<body><div id="root"></div>
<script>
${framework === 'react' ? REACT_TEST_HELPERS : ''}
var results = [];
(async function () {
  try {
${safeScript(transpiledCode)}
  } catch (e) {
    results.push({ label: 'Runtime error', passed: false, detail: e && e.message ? e.message : String(e) });
  }
  window.__ocResults = results;
  window.parent.postMessage({ type: '__OC_JSX__', results: results }, '*');
})();
</script>
</body>
</html>`
}
