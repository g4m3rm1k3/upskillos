/** Reads a lesson file's source into the pieces the patcher needs. */

import { parse } from 'acorn'
import type { Comment, Expression, Identifier, ImportDeclaration, Node, ObjectExpression, Program, Property, SpreadElement } from 'acorn'

export interface ParsedLesson {
  source: string
  program: Program
  comments: Comment[]
  /** The lesson itself: what the file exports by default. */
  lesson: Expression
  /** Top-level constants the file uses exactly once, so changing one changes one place. */
  constants: Map<string, Expression>
  /** Files imported by URL (`import a from './b.svg?url'`): local name to path. */
  urlImports: Map<string, string>
}

function eachNode(node: Node, visit: (node: Node) => void) {
  visit(node)
  for (const child of Object.values(node)) {
    for (const item of Array.isArray(child) ? child : [child]) {
      if (item && typeof item.type === 'string') eachNode(item, visit)
    }
  }
}

function countNames(program: Program): Map<string, number> {
  const counts = new Map<string, number>()
  eachNode(program, node => {
    if (node.type !== 'Identifier') return
    const { name } = node as Identifier
    counts.set(name, (counts.get(name) ?? 0) + 1)
  })
  return counts
}

function readUrlImports(program: Program): Map<string, string> {
  const imports = new Map<string, string>()
  for (const statement of program.body) {
    if (statement.type !== 'ImportDeclaration') continue
    const { source, specifiers } = statement as ImportDeclaration
    const path = String(source.value)
    const first = specifiers[0]
    if (path.endsWith('?url') && first?.type === 'ImportDefaultSpecifier') imports.set(first.local.name, path.slice(0, -'?url'.length))
  }
  return imports
}

export function parseLesson(source: string): ParsedLesson {
  const comments: Comment[] = []
  const program = parse(source, { ecmaVersion: 'latest', sourceType: 'module', onComment: comments })

  const initialValues = new Map<string, Expression>()
  let exported: Expression | null = null
  for (const statement of program.body) {
    const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement
    if (declaration?.type === 'VariableDeclaration' && declaration.kind === 'const') {
      for (const { id, init } of declaration.declarations) {
        if (id.type === 'Identifier' && init) initialValues.set(id.name, init)
      }
    }
    if (statement.type === 'ExportDefaultDeclaration') exported = statement.declaration as Expression
  }
  if (!exported) throw new Error('This file has no default export, so it is not a lesson.')

  const lesson = exported.type === 'Identifier' ? initialValues.get(exported.name) ?? exported : exported

  // Each constant is named once where it is declared; a second mention is its only use.
  const counts = countNames(program)
  const constants = new Map([...initialValues].filter(([name]) => counts.get(name) === 2))

  return { source, program, comments, lesson, constants, urlImports: readUrlImports(program) }
}

/** The name of a property written out plainly, or null for a spread or a computed name. */
function propertyName(property: Property | SpreadElement): string | null {
  if (property.type !== 'Property' || property.computed) return null
  const { key } = property
  return key.type === 'Identifier' ? key.name : key.type === 'Literal' ? String(key.value) : null
}

/** The properties with a name. A name can be repeated, and then the last one counts. */
export function propertiesNamed(node: ObjectExpression, name: string): Property[] {
  return node.properties.filter((property): property is Property => propertyName(property) === name)
}

/** Calls `visit` with each object, list and function in `value`, and the expression that wrote it. */
export function eachWrittenValue(parsed: ParsedLesson, node: Expression, value: unknown, visit: (value: object, node: Expression) => void) {
  if (node.type === 'Identifier') {
    const constant = parsed.constants.get(node.name)
    if (constant) eachWrittenValue(parsed, constant, value, visit)
    return
  }
  if (typeof value !== 'function' && (typeof value !== 'object' || value === null)) return
  visit(value, node)
  if (node.type === 'ObjectExpression') {
    for (const property of node.properties) {
      const name = propertyName(property)
      // A method or getter has no expression of its own to reuse.
      if (name === null || property.type !== 'Property' || property.method || property.kind !== 'init') continue
      eachWrittenValue(parsed, property.value, (value as Record<string, unknown>)[name], visit)
    }
  } else if (node.type === 'ArrayExpression' && node.elements.every(item => item && item.type !== 'SpreadElement')) {
    node.elements.forEach((item, i) => eachWrittenValue(parsed, item as Expression, (value as unknown[])[i], visit))
  }
}

/** The path each imported picture came from, by the address the running lesson knows it by. */
export function importedPaths(parsed: ParsedLesson, lesson: unknown): Map<unknown, string> {
  const paths = new Map<unknown, string>()
  eachWrittenValue(parsed, parsed.lesson, lesson, (value, node) => {
    if (node.type !== 'ObjectExpression') return
    const src = propertiesNamed(node, 'src').pop()?.value
    const path = src?.type === 'Identifier' ? parsed.urlImports.get(src.name) : undefined
    if (path) paths.set((value as { src?: unknown }).src, path)
  })
  return paths
}
