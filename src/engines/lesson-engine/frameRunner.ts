// Runs JavaScript that works on a page (`document`, `window`) in a hidden, sandboxed frame of its
// own, so a lesson or a test can rebuild the page freely: `document.body.innerHTML = '<div id="root">'`
// replaces the frame's body, never the app's. The page's own runner (runJSInline) runs code in the
// app's page, which suits plain JavaScript but would let DOM code wipe out the app.
//
// Same behaviour as runJSInline otherwise: console output printed like Node's (inspectValue), top-level
// `await` works, and the run waits for timers still pending (up to 3 s) before it reports.
import inspectSource from '../../utils/inspectValue.js?raw'

const ASYNC_WAIT_MS = 3000
const RUN_TIMEOUT_MS = 10000

// Code that needs a page to run on.
export const usesPage = (code: string) => /\b(document|window)\b/.test(code)

// The script inside the frame. ES5, because it is pasted into the frame's HTML as it is.
function frameScript(token: string, code: string) {
  const inspect = inspectSource.replace(/^export\s+/gm, '')
  return `(function () {
  var inspectValue = (function () { ${inspect}
    return inspectValue })();
  var lines = [];
  var fmt = function (args) { return Array.prototype.map.call(args, function (a) { return inspectValue(a) }).join(' ') };
  console.log = console.info = console.debug = console.table = console.dir = function () { lines.push(fmt(arguments)) };
  console.warn = function () { lines.push('\\u26a0 ' + fmt(arguments)) };
  console.error = function () { lines.push('\\u2717 ' + fmt(arguments)) };
  var realSet = window.setTimeout, realClear = window.clearTimeout, realEvery = window.setInterval, realStop = window.clearInterval;
  var timers = {}, pending = 0;
  window.setTimeout = function (fn, ms) {
    var rest = Array.prototype.slice.call(arguments, 2);
    var id = realSet(function () {
      if (timers[id]) { delete timers[id]; pending-- }
      try { typeof fn === 'function' && fn.apply(null, rest) } catch (e) { lines.push('\\u2717 ' + (e && e.message || e)) }
    }, ms);
    timers[id] = 1; pending++;
    return id;
  };
  window.clearTimeout = function (id) { if (timers[id]) { delete timers[id]; pending-- } realClear(id) };
  var intervals = [];
  window.setInterval = function (fn, ms) { var id = realEvery(fn, ms); intervals.push(id); return id };
  var sent = false;
  function send(error) {
    if (sent) return; sent = true;
    intervals.forEach(realStop);
    parent.postMessage({ ocFrameRun: ${JSON.stringify(token)}, output: lines.join('\\n'), error: error }, '*');
  }
  var started = Date.now();
  function settle() { if (pending > 0 && Date.now() - started < ${ASYNC_WAIT_MS}) realSet(settle, 10); else send(null) }
  try {
    var run = new Function('"use strict";\\nreturn (async () => {\\n' + ${JSON.stringify(code)} + '\\n})()');
    run().then(function (r) { if (r !== undefined) lines.push(inspectValue(r)); started = Date.now(); settle() },
               function (e) { send(String(e && e.message !== undefined ? e.message : e)) });
  } catch (e) { send(String(e && e.message !== undefined ? e.message : e)) }
})();`
}

export function runJSInFrame(code: string, html = ''): Promise<{ output: string; error: string | null }> {
  return new Promise(resolve => {
    const token = Math.random().toString(36).slice(2)
    const frame = document.createElement('iframe')
    frame.setAttribute('sandbox', 'allow-scripts')
    frame.setAttribute('aria-hidden', 'true')
    frame.tabIndex = -1
    frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:800px;height:600px;border:0;'
    let finished = false
    const finish = (result: { output: string; error: string | null }) => {
      if (finished) return
      finished = true
      window.removeEventListener('message', onMessage)
      clearTimeout(timer)
      frame.remove()
      resolve(result)
    }
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.contentWindow || event.data?.ocFrameRun !== token) return
      finish({ output: event.data.output || '(no output)', error: event.data.error ?? null })
    }
    const timer = setTimeout(() => finish({ output: '', error: `The code did not finish within ${RUN_TIMEOUT_MS / 1000} seconds.` }), RUN_TIMEOUT_MS)
    window.addEventListener('message', onMessage)
    const script = frameScript(token, code).replace(/<\/script/gi, '<\\/script')
    frame.srcdoc = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>${html}<script>${script}<\/script></body></html>`
    document.body.appendChild(frame)
  })
}
