// Finds names that a JavaScript cell uses but nobody defines. Running the cell misses the ones
// inside a click handler or a later callback, which fail only when the learner gets there.
import ts from 'typescript'

const CANNOT_FIND_NAME = new Set([2304, 2552, 18004])
const OPTIONS = { allowJs: true, checkJs: true, noEmit: true, types: [], target: ts.ScriptTarget.ESNext, lib: ['lib.esnext.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'] }
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/
// HTML attributes such as onclick="draw()". They run in the page, outside the cell's own function.
const HANDLER = /\son[a-z]+\s*=\s*(?:"([^"]*)"|'([^']*)')/gi

// The names that each library in these lessons puts on `window`.
const LIBRARIES = [[/three/, ['THREE']], [/chart/i, ['Chart']], [/lodash/, ['_']], [/axios/, ['axios']], [/anime/, ['anime']], [/dayjs/, ['dayjs', 'dayjs_plugin_relativeTime', 'dayjs_plugin_duration', 'dayjs_plugin_isBetween']]]

/** Names the page supplies: ids of elements, names put on `window`, and the libraries it loads. */
function pageNames({ html = '', code }) {
  const ids = [...html.matchAll(/\bid\s*=\s*["']?([\w$-]+)/g)].map((m) => m[1])
  const globals = [...`${html}\n${code}`.matchAll(/\b(?:window|globalThis|self)\.([\w$]+)\s*=(?!=)/g)].map((m) => m[1])
  const addresses = `${html}\n${code}`.match(/https?:\/\/[^\s"'`]+/g) ?? []
  const libraries = LIBRARIES.filter(([address]) => addresses.some((url) => address.test(url))).flatMap(([, names]) => names)
  return [...new Set([...ids, ...globals, ...libraries])].filter((name) => IDENTIFIER.test(name))
}

/** The code of the `on...` attributes. In HTML that the script builds, only the function called. */
function handlerCode({ html = '', code }) {
  const written = [...html.matchAll(HANDLER)].map((m) => m[1] ?? m[2])
  const built = [...code.matchAll(/\son[a-z]+=\\?["']([\w$]+)\(/g)].map((m) => m[1])
  return [...written, ...built]
}

function undefinedNames(files) {
  const host = ts.createCompilerHost(OPTIONS)
  const { getSourceFile, fileExists, readFile } = host
  host.fileExists = (name) => files.has(name) || fileExists(name)
  host.readFile = (name) => files.get(name) ?? readFile(name)
  host.getSourceFile = (name, target) => files.has(name)
    ? ts.createSourceFile(name, files.get(name), target, true)
    : getSourceFile(name, target)
  const program = ts.createProgram([...files.keys()], OPTIONS, host)
  return new Map([...files.keys()].map((name) => [name, new Set(
    program.getSemanticDiagnostics(program.getSourceFile(name))
      .filter(({ code }) => CANNOT_FIND_NAME.has(code))
      .map(({ start, length }) => files.get(name).slice(start, start + length)),
  )]))
}

/**
 * The undefined names in each of `snippets` ({ html, code }), in the same order. Names used by
 * an `on...` attribute count too: the cell's code runs inside a function, so a function it
 * declares is out of reach there. A name that the code tests with `typeof` first is allowed.
 */
export function findUndefinedNames(snippets) {
  const files = new Map()
  snippets.forEach((snippet, i) => {
    const given = pageNames(snippet).map((name) => `/** @type {any} */ var ${name};`).join(' ')
    files.set(`/cell-${i}.js`, `export {}; ${given}\n(async function () {\n${snippet.code}\n})()`)
    const handlers = handlerCode(snippet).map((code) => `(function (event) { ${code} })`)
    files.set(`/page-${i}.js`, `export {}; ${given}\n${handlers.join(';\n')}`)
  })
  const found = undefinedNames(files)
  return snippets.map(({ code }, i) => [...new Set([...found.get(`/cell-${i}.js`), ...found.get(`/page-${i}.js`)])]
    .filter((name) => !code.includes(`typeof ${name}`)))
}
