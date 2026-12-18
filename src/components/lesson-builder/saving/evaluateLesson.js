// For the tests: runs a lesson's source without a bundler.

import { parseLesson } from './parseLesson'

export const IMPORTED = 'imported:'

// One lesson makes sample data with Math.random, and has to come out the same each time.
const STEADY_MATH = Object.create(Math, { random: { value: () => 0.5 } })

/**
 * A file imported by URL stands for its own path, so a wrong one shows in the result.
 * `modules` holds the JavaScript the lesson imports, by the path it is imported from.
 */
export function evaluateLesson(source, modules = {}) {
  const { program } = parseLesson(source)
  const imports = { Math: STEADY_MATH }
  let body = source
  for (const node of [...program.body].reverse()) {
    const replace = text => { body = body.slice(0, node.start) + text + body.slice(node.end) }
    if (node.type === 'ImportDeclaration') {
      const path = node.source.value
      for (const { type, local, imported } of node.specifiers) {
        const name = type === 'ImportDefaultSpecifier' ? 'default' : imported.name
        imports[local.name] = path in modules ? modules[path][name] : IMPORTED + path
      }
      replace('')
    } else if (node.type === 'ExportDefaultDeclaration') {
      // Read only once the statements after the export have run.
      replace(`var exported = () => (${source.slice(node.declaration.start, node.declaration.end)});`)
    } else if (node.type === 'ExportNamedDeclaration') {
      replace(node.declaration ? source.slice(node.declaration.start, node.declaration.end) : '')
    }
  }
  return new Function(...Object.keys(imports), `${body}\nreturn exported()`)(...Object.values(imports))
}

/** The relative paths a lesson imports JavaScript from. */
export function importedModules(source) {
  return parseLesson(source).program.body
    .filter(node => node.type === 'ImportDeclaration' && /\.js$/.test(node.source.value))
    .map(node => node.source.value)
}
