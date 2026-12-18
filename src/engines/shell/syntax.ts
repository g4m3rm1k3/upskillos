// Reads a typed line: `cat a.txt | grep x > out.txt && ls` becomes steps, each a pipeline of
// commands with their words and redirections. Nothing is expanded or run here.
import { ShellError } from './files'

/** A run of characters inside a word. What `*` and `$` mean depends on the quotes around them. */
export type Piece = { text: string; quote: '' | "'" | '"' }
export type Word = Piece[]
export type Redirect = { to: 'out' | 'error' | 'both' | 'input'; isAppend: boolean; file: Word }
export type Command = { words: Word[]; redirects: Redirect[]; errorsToOutput: boolean }
/** `when` says whether the step runs: always, or only if the one before it worked or failed. */
export type Step = { when: 'always' | 'success' | 'failure'; pipeline: Command[] }

type Token = { operator: string } | { word: Word }

const OPERATORS = ['2>&1', '2>>', '&>>', '2>', '&>', '&&', '||', '>>', '<<', '>', '<', '|', ';', '&']
const unexpected = (text: string) => new ShellError(`bash: syntax error near unexpected token \`${text}'`)

/** Where the `$(...)` that starts at `from` ends. */
export function endOfSubstitution(line: string, from: number): number {
  let depth = 0
  for (let i = from + 1; i < line.length; i++) {
    if (line[i] === '(') depth++
    else if (line[i] === ')' && --depth === 0) return i + 1
  }
  throw new ShellError('bash: unexpected end of line: a $( has no )')
}

function tokensOf(line: string): Token[] {
  const tokens: Token[] = []
  let word: Word | null = null
  const add = (text: string, quote: Piece['quote']) => {
    word ??= []
    const last = word[word.length - 1]
    if (last && last.quote === quote) last.text += text
    else word.push({ text, quote })
  }
  const endWord = () => { if (word) tokens.push({ word }); word = null }

  for (let i = 0; i < line.length;) {
    const operator = OPERATORS.find((each) => line.startsWith(each, i) && !(each.startsWith('2') && word))
    if (/\s/.test(line[i])) { endWord(); i++ }
    else if (line[i] === '#' && !word) break
    else if (operator) { endWord(); tokens.push({ operator }); i += operator.length }
    else if (line[i] === '\\') { add(line[i + 1] ?? '', "'"); i += 2 }
    else if (line.startsWith('$(', i)) { const end = endOfSubstitution(line, i); add(line.slice(i, end), ''); i = end }
    else if (line[i] === "'") {
      const end = line.indexOf("'", i + 1)
      if (end < 0) throw new ShellError("bash: unexpected end of line: a ' has no partner")
      add(line.slice(i + 1, end), "'")
      i = end + 1
    } else if (line[i] === '"') i = readDoubleQuoted(line, i + 1, add)
    else { add(line[i], ''); i++ }
  }
  endWord()
  return tokens
}

// In double quotes `$` keeps its meaning, so a backslash before one makes a piece of its own.
function readDoubleQuoted(line: string, from: number, add: (text: string, quote: Piece['quote']) => void): number {
  add('', '"')
  for (let i = from; i < line.length;) {
    if (line[i] === '"') return i + 1
    if (line[i] === '\\' && '"$`\\'.includes(line[i + 1] ?? ' ')) { add(line[i + 1], "'"); i += 2 }
    else if (line.startsWith('$(', i)) { const end = endOfSubstitution(line, i); add(line.slice(i, end), '"'); i = end }
    else add(line[i++], '"')
  }
  throw new ShellError('bash: unexpected end of line: a " has no partner')
}

const REDIRECTS: Record<string, Omit<Redirect, 'file'>> = {
  '>': { to: 'out', isAppend: false }, '>>': { to: 'out', isAppend: true },
  '2>': { to: 'error', isAppend: false }, '2>>': { to: 'error', isAppend: true },
  '&>': { to: 'both', isAppend: false }, '&>>': { to: 'both', isAppend: true },
  '<': { to: 'input', isAppend: false },
}

export function parseLine(line: string): Step[] {
  const tokens = tokensOf(line)
  const newCommand = (): Command => ({ words: [], redirects: [], errorsToOutput: false })
  const steps: Step[] = [{ when: 'always', pipeline: [newCommand()] }]

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i], { pipeline } = steps[steps.length - 1], command = pipeline[pipeline.length - 1]
    if ('word' in token) { command.words.push(token.word); continue }
    const { operator } = token
    if (operator === '&') throw new ShellError('This terminal runs one command at a time, so it has no &.')
    if (operator === '<<') throw new ShellError('This terminal reads one line at a time, so it has no <<. Use several echo commands with >>.')
    if (operator === '2>&1') { command.errorsToOutput = true; continue }
    if (REDIRECTS[operator]) {
      const file = tokens[++i]
      if (!file || !('word' in file)) throw unexpected(file && 'operator' in file ? file.operator : 'newline')
      command.redirects.push({ ...REDIRECTS[operator], file: file.word })
      continue
    }
    if (!command.words.length && !command.redirects.length) throw unexpected(operator)
    if (operator === '|') pipeline.push(newCommand())
    else steps.push({ when: operator === '&&' ? 'success' : operator === '||' ? 'failure' : 'always', pipeline: [newCommand()] })
  }

  const isEmpty = (command: Command) => !command.words.length && !command.redirects.length
  const last = steps[steps.length - 1]
  if (last.pipeline.length > 1 && isEmpty(last.pipeline[last.pipeline.length - 1])) throw unexpected('newline')
  if (isEmpty(last.pipeline[0])) {
    if (last.when !== 'always') throw unexpected('newline')
    steps.pop()
  }
  return steps
}
