// The page a web, HTML or React lesson makes, for an iframe. The iframe is on the app's own origin, so the
// app reaches in instead of the page posting messages: before any lesson code runs, the page calls the
// `installPage` function its iframe element carries (see installPage below).
import { addLoopGuards, inspect, makeLoopGuard } from '../../notebooks/cellCode.js'
import reactUrl from '../../../../node_modules/react/umd/react.development.js?url'
import reactDomUrl from '../../../../node_modules/react-dom/umd/react-dom.development.js?url'

/** How long one loop may hold the page before it is stopped. */
const LOOP_LIMIT_MS = 3000

const INSTALL = '<script>window.frameElement?.installPage?.(window)</script>'
const asScript = code => code.replace(/<\/script/gi, '<\\/script')

/** JSX to plain JavaScript. Throws with the line and column when the code has a syntax error. */
export async function compileReact(code) {
  const babel = await import('@babel/standalone')
  const { transform } = babel.default ?? babel
  try {
    return transform(code, { presets: [['react', { runtime: 'classic' }]], sourceType: 'module', filename: 'script.jsx' }).code
  } catch (error) {
    throw new Error(error.message.replace(/^.*?script\.jsx: /, 'Syntax error: '), { cause: error })
  }
}

/** True when a lesson's output is a page, not the console. */
export const makesPage = language => ['html', 'react', 'web'].includes(language)

/** The page's HTML. Throws when a React lesson's code has a syntax error. */
export async function buildPage(files, language) {
  if (language === 'html') return INSTALL + files.main
  const isReact = language === 'react'
  const script = asScript(addLoopGuards(isReact ? await compileReact(files.main) : files.js))
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
${INSTALL}
<style>${isReact ? 'body{margin:0;font-family:sans-serif;}' : files.css}</style>
${isReact ? `<script src="${reactUrl}"></script>\n<script src="${reactDomUrl}"></script>` : ''}
</head>
<body>
${isReact ? '<div id="root"></div>' : files.html}
<script type="module">
${script}
</script>
</body>
</html>`
}

/** What console.log and its relatives print. React's warnings fill in %s and end with a list of components. */
function printed(args) {
  const [first, ...rest] = args
  if (typeof first !== 'string' || !/%[sdo]/.test(first)) return args.map(value => inspect(value)).join(' ')
  let used = 0
  const text = first.replace(/%[sdo]/g, () => inspect(rest[used++]))
  return text.split('\n').filter(line => !/^\s+at /.test(line)).join('\n').trim()
}

/** Sets a page up before its own code runs: a limit on endless loops, and its console and errors sent to `onLog`. */
export function installPage(win, onLog) {
  win.__loopGuard = makeLoopGuard(LOOP_LIMIT_MS)
  for (const level of ['log', 'warn', 'error']) {
    const original = win.console[level].bind(win.console)
    win.console[level] = (...args) => { original(...args); onLog(level, printed(args)) }
  }
  win.addEventListener('error', event => { if (event.message) onLog('error', event.message) })
  win.addEventListener('unhandledrejection', event => onLog('error', `Uncaught in a promise: ${event.reason?.message ?? event.reason}`))
}
