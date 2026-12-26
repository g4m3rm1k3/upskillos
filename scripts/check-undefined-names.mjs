// Finds names that are used but never defined or imported in the app's .js and .jsx files.
// `npm run typecheck` does not check plain JavaScript, so such a name only fails when a learner reaches that line.
// Usage: npm run names:check
import { relative } from 'node:path'
import ts from 'typescript'

const CANNOT_FIND_NAME = new Set([2304, 2552, 18004])
// Code that runs where something else supplies the names: the game engine, a lesson's own page.
const NOT_APP_CODE = /node_modules|game-studio\/(examples|runtime)\/|project-studio\/tracks\//

const { config } = ts.readConfigFile('tsconfig.json', ts.sys.readFile)
config.compilerOptions.lib = ['ESNext', 'DOM', 'DOM.Iterable']
const { fileNames, options } = ts.parseJsonConfigFileContent(config, ts.sys, process.cwd())
const isChecked = name => /\.jsx?$/.test(name) && !NOT_APP_CODE.test(name)
const checked = fileNames.filter(isChecked)
// Files that add names every other file can use.
const globals = fileNames.filter(name => name.endsWith('.d.ts') || (/\.tsx?$/.test(name) && /declare global/.test(ts.sys.readFile(name))))

// `noResolve`: an imported name counts as defined without loading what it comes from. Following every
// import also type-checked all the libraries, and one program for the whole app kept every file in
// memory: over 5 GB and many minutes. Batches let each group of files go once it is checked.
const batchOptions = { ...options, checkJs: true, noEmit: true, noResolve: true }
const host = ts.createCompilerHost(batchOptions)
const readSource = host.getSourceFile
const shared = new Map() // the language's and browser's own types, parsed once
host.getSourceFile = (name, ...rest) => {
  if (!name.endsWith('.d.ts')) return readSource(name, ...rest)
  if (!shared.has(name)) shared.set(name, readSource(name, ...rest))
  return shared.get(name)
}

const BATCH = 200
const TEST_FILE = /\.test\.jsx?$/ // Vitest supplies __dirname and __filename there
const found = []
for (let at = 0; at < checked.length; at += BATCH) {
  const batch = checked.slice(at, at + BATCH)
  const program = ts.createProgram([...globals, ...batch], batchOptions, host)
  for (const name of batch) {
    const file = program.getSourceFile(name)
    for (const problem of program.getSemanticDiagnostics(file)) {
      if (!CANNOT_FIND_NAME.has(problem.code)) continue
      const message = ts.flattenDiagnosticMessageText(problem.messageText, ' ')
      if (TEST_FILE.test(name) && /'__(dir|file)name'/.test(message)) continue
      const { line } = file.getLineAndCharacterOfPosition(problem.start)
      found.push(`${relative('', name).replaceAll('\\', '/')}:${line + 1}  ${message}`)
    }
  }
}

for (const problem of found) console.error(problem)
console.log(`${checked.length} JavaScript files checked, ${found.length} undefined names`)
process.exitCode = found.length ? 1 : 0
