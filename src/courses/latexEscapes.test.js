import { readdirSync, readFileSync } from 'node:fs'
import { parse } from '@babel/parser'
import { expect, it } from 'vitest'

// In a JavaScript string a LaTeX command needs two backslashes. With one, '\leq' is the word "leq",
// and '\text' is a tab and the word "ext". String.raw and other tagged templates keep the backslash, so they are fine.
const COMMAND = /\\(?!n[A-Z]|u[0-9a-fA-F{]|x[0-9a-fA-F])([ac-eg-mo-qsw-zA-Z][a-zA-Z]+|(text|times|theta|tfrac|tau|tilde|frac|forall|beta|begin|binom|boxed|neq|nabla|right|rho|rightarrow|vec)(?![a-z]))/

function* plainStrings(node, parent) {
  if (Array.isArray(node)) { for (const child of node) yield* plainStrings(child, parent); return }
  if (!node || typeof node !== 'object') return
  if (node.type === 'TaggedTemplateExpression') { yield* plainStrings(node.quasi.expressions, node); return }
  if (node.type === 'TemplateElement' || (node.type === 'StringLiteral' && parent?.type !== 'JSXAttribute')) yield node
  for (const [key, child] of Object.entries(node)) {
    if (key !== 'loc' && key !== 'extra' && !key.endsWith('Comments')) yield* plainStrings(child, node.type ? node : parent)
  }
}

const FILES = ['src/courses', 'src/labs'].flatMap(folder => readdirSync(folder, { recursive: true })
  .map(name => `${folder}/${name.replaceAll('\\', '/')}`)
  .filter(file => /\.jsx?$/.test(file) && !/\.test\.jsx?$/.test(file)))

it('has no LaTeX command that lost its backslash', { timeout: 120_000 }, () => {
  const faults = []
  for (const file of FILES) {
    const source = readFileSync(file, 'utf8')
    if (!COMMAND.test(source.replace(/\\\\/g, ''))) continue
    const { program } = parse(source, { sourceType: 'module', plugins: ['jsx'] })
    for (const node of plainStrings(program)) {
      const command = source.slice(node.start, node.end).replace(/\\\\/g, '').match(COMMAND)
      if (command) faults.push(`${file}:${node.loc.start.line} ${command[0]}`)
    }
  }
  expect(faults).toEqual([])
})
