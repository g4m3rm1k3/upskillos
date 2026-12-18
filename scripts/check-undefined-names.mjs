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
const program = ts.createProgram(fileNames, { ...options, checkJs: true, noEmit: true })
const checked = program.getSourceFiles().filter(({ fileName }) => /\.jsx?$/.test(fileName) && !NOT_APP_CODE.test(fileName))

const found = checked.flatMap(file => program.getSemanticDiagnostics(file)
  .filter(problem => CANNOT_FIND_NAME.has(problem.code))
  .map(problem => {
    const { line } = file.getLineAndCharacterOfPosition(problem.start)
    return `${relative('', file.fileName).replaceAll('\\', '/')}:${line + 1}  ${ts.flattenDiagnosticMessageText(problem.messageText, ' ')}`
  }))

for (const problem of found) console.error(problem)
console.log(`${checked.length} JavaScript files checked, ${found.length} undefined names`)
process.exitCode = found.length ? 1 : 0
