// MATLAB tokenizer.
// Decides the things MATLAB decides from layout: ' as transpose or as a quote,
// whitespace as an element separator inside [ ] and { }, newlines as row
// separators inside brackets, %{ %} block comments, ... continuations, and
// command syntax (`hold on`, `close all`, `format long`).

export type TokType = 'num' | 'str' | 'dstr' | 'id' | 'kw' | 'op' | 'nl' | 'cmd' | 'eof'

export interface Token {
  t: TokType
  v: string
  /** numeric value for 'num' */
  n?: number
  /** imaginary literal like 3i */
  imag?: boolean
  /** whitespace directly before this token */
  sp: boolean
  line: number
  /** command syntax: the words after the command name */
  args?: string[]
}

export const KEYWORDS = new Set([
  'if', 'elseif', 'else', 'end', 'for', 'parfor', 'while', 'switch', 'case', 'otherwise',
  'function', 'return', 'break', 'continue', 'try', 'catch', 'global', 'persistent',
  'classdef', 'properties', 'methods', 'events', 'enumeration', 'do', 'until',
  'endif', 'endfor', 'endwhile', 'endfunction', 'endswitch', 'end_try_catch', 'unwind_protect',
])

/** Words that are always treated as commands when followed by a bare word. */
const OPERATORS = [
  '...', '.^\'', '==', '~=', '!=', '<=', '>=', '&&', '||', '.*', './', '.\\', '.^', ".'",
  '+', '-', '*', '/', '\\', '^', '<', '>', '&', '|', '~', '!', '=', ':', ',', ';',
  '(', ')', '[', ']', '{', '}', '.', '@', "'",
]

export class LexError extends Error {
  line: number
  constructor(message: string, line: number) { super(message); this.line = line }
}

export function tokenize(src: string): Token[] {
  const s = src.replace(/\r\n/g, '\n')
  const toks: Token[] = []
  const brackets: string[] = []
  // names that were assigned to: such a name followed by a space is an expression, not a command
  const assigned = new Set<string>()
  let i = 0
  let line = 1
  let sp = false
  let lineStart = true

  const push = (t: Token) => { toks.push(t); sp = false; lineStart = false }
  const prev = () => toks[toks.length - 1]
  const inMatrix = () => brackets.length > 0 && (brackets[brackets.length - 1] === '[' || brackets[brackets.length - 1] === '{')
  const atStatementStart = () => {
    if (brackets.length) return false
    const p = prev()
    return !p || p.t === 'nl' || (p.t === 'op' && (p.v === ';' || p.v === ','))
  }
  const valueEnd = (p: Token | undefined) =>
    !!p && (p.t === 'num' || p.t === 'id' || p.t === 'str' || p.t === 'dstr' ||
      (p.t === 'op' && (p.v === ')' || p.v === ']' || p.v === '}' || p.v === "'" || p.v === ".'")) ||
      (p.t === 'kw' && p.v === 'end' && brackets.length > 0))

  while (i < s.length) {
    const c = s[i]

    // block comment: %{ on a line of its own, until %} on a line of its own
    if (lineStart && /^[ \t]*%\{[ \t]*(\n|$)/.test(s.slice(i, s.indexOf('\n', i) === -1 ? undefined : s.indexOf('\n', i) + 1))) {
      let depth = 0
      while (i < s.length) {
        const end = s.indexOf('\n', i)
        const text = s.slice(i, end === -1 ? s.length : end).trim()
        if (text === '%{') depth++
        else if (text === '%}') depth--
        i = end === -1 ? s.length : end + 1
        line++
        if (depth === 0) break
      }
      if (!prev() || prev()!.t !== 'nl') push({ t: 'nl', v: '\n', sp: false, line: line - 1 })
      lineStart = true
      continue
    }

    if (c === ' ' || c === '\t' || c === '\r') { sp = true; i++; continue }

    // comments
    if (c === '%' || (c === '#' && !inMatrix())) {
      while (i < s.length && s[i] !== '\n') i++
      continue
    }

    // continuation: ... to end of line
    if (s.startsWith('...', i)) {
      // Notebook cells sometimes arrive with their line breaks collapsed: `[1; ... 2; ... 3]`.
      // Inside brackets that close later on the same line, such a ... is only a space.
      const eol = s.indexOf('\n', i) === -1 ? s.length : s.indexOf('\n', i)
      if (brackets.length && closesOnLine(s.slice(i + 3, eol), brackets.length)) { i += 3; sp = true; continue }
      while (i < s.length && s[i] !== '\n') i++
      if (i < s.length) { i++; line++ }
      sp = true
      continue
    }

    if (c === '\n') {
      if (brackets.length && (brackets[brackets.length - 1] === '(')) { sp = true; i++; line++; continue }
      if (inMatrix()) push({ t: 'op', v: ';', sp, line })
      else push({ t: 'nl', v: '\n', sp, line })
      i++; line++
      lineStart = true
      continue
    }

    // command syntax: `word arg arg` at the start of a statement
    if (/[A-Za-z]/.test(c) && atStatementStart()) {
      const m = /^([A-Za-z]\w*)([ \t]+)([^\n]*)/.exec(s.slice(i, s.indexOf('\n', i) === -1 ? undefined : s.indexOf('\n', i)))
      if (m && !KEYWORDS.has(m[1]) && !assigned.has(m[1]) && looksLikeCommandArgs(m[3])) {
        const { args, consumed } = splitCommandArgs(m[3])
        push({ t: 'cmd', v: m[1], sp, line, args })
        i += m[1].length + m[2].length + consumed
        continue
      }
    }

    // numbers
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(s[i + 1] ?? ''))) {
      // `2.^x` and `2.*x`: the dot belongs to the operator, not the number
      const m = /^(0[xX][0-9A-Fa-f]+|(\d+(?:\.(?![*/\\^'])\d*)?|\.\d+)([eEdD][+-]?\d+)?)/.exec(s.slice(i))!
      let text = m[0]
      const n = text.startsWith('0x') || text.startsWith('0X') ? parseInt(text, 16) : Number(text.replace(/[dD]/, 'e'))
      i += text.length
      let imag = false
      if ((s[i] === 'i' || s[i] === 'j') && !/\w/.test(s[i + 1] ?? '')) { imag = true; i++; text += 'i' }
      push({ t: 'num', v: text, n, imag, sp, line })
      continue
    }

    // identifiers and keywords
    if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_]\w*/.exec(s.slice(i))!
      const word = m[0]
      i += word.length
      const p = prev()
      // `x.end`-style field names are never keywords
      const isField = p && p.t === 'op' && p.v === '.' && !p.sp
      if (KEYWORDS.has(word) && !isField) {
        push({ t: 'kw', v: word, sp, line })
      } else {
        push({ t: 'id', v: word, sp, line })
        // remember plain assignments `name =` and `[a, b] =` targets for command-syntax decisions
        const rest = s.slice(i)
        if (/^\s*=(?!=)/.test(rest) || (/^\s*[,\]]/.test(rest) && brackets[0] === '[' && /\]\s*=(?!=)/.test(s.slice(i, s.indexOf('\n', i) === -1 ? undefined : s.indexOf('\n', i))))) assigned.add(word)
        if (p && p.t === 'kw' && (p.v === 'for' || p.v === 'parfor')) assigned.add(word)
        if (p && p.t === 'kw' && (p.v === 'global' || p.v === 'persistent')) assigned.add(word)
      }
      continue
    }

    // strings and transpose
    if (c === "'") {
      const p = prev()
      const transpose = valueEnd(p) && !(sp && inMatrix())
      if (transpose) { push({ t: 'op', v: "'", sp, line }); i++; continue }
      let j = i + 1, out = ''
      while (true) {
        if (j >= s.length || s[j] === '\n') throw new LexError('A quoted text is not closed: add the missing \' at the end.', line)
        if (s[j] === "'") { if (s[j + 1] === "'") { out += "'"; j += 2; continue } break }
        out += s[j++]
      }
      push({ t: 'str', v: out, sp, line })
      i = j + 1
      continue
    }
    if (c === '"') {
      let j = i + 1, out = ''
      while (true) {
        if (j >= s.length || s[j] === '\n') throw new LexError('A quoted text is not closed: add the missing " at the end.', line)
        if (s[j] === '"') { if (s[j + 1] === '"') { out += '"'; j += 2; continue } break }
        out += s[j++]
      }
      push({ t: 'dstr', v: out, sp, line })
      i = j + 1
      continue
    }

    // operators
    const op = OPERATORS.find(o => s.startsWith(o, i))
    if (!op) throw new LexError(`Unexpected character '${c}'.`, line)
    if (op === '(' || op === '[' || op === '{') brackets.push(op)
    if (op === ')' || op === ']' || op === '}') brackets.pop()
    push({ t: 'op', v: op === '!=' ? '~=' : op === '!' ? '~' : op, sp, line })
    i += op.length
  }
  push({ t: 'nl', v: '\n', sp: false, line })
  push({ t: 'eof', v: '', sp: false, line })
  return toks
}

/** Does this text close `depth` open brackets (ignoring quoted text)? */
function closesOnLine(text: string, depth: number): boolean {
  let d = depth
  let quote: string | null = null
  for (const c of text) {
    if (quote) { if (c === quote) quote = null; continue }
    if (c === '"') { quote = c; continue }
    if (c === '%') return false
    if (c === '[' || c === '{' || c === '(') d++
    if (c === ']' || c === '}' || c === ')') { d--; if (d === 0) return true }
  }
  return false
}

/** The part of a command line before the first unquoted ; , or %. */
function commandPart(rest: string): string {
  let quoted = false
  for (let k = 0; k < rest.length; k++) {
    const c = rest[k]
    if (c === "'") quoted = !quoted
    else if (!quoted && (c === ';' || c === ',' || c === '%')) return rest.slice(0, k)
  }
  return rest
}

/** Is the text after `word ` command arguments rather than the rest of an expression? */
function looksLikeCommandArgs(rest: string): boolean {
  if (/^\s*=/.test(rest)) return false
  const r = commandPart(rest).trim()
  if (!r) return false
  const c = r[0]
  if (c === '=' || c === '(') return false
  // `a b` / `hold on` / `format long g` / `disp hello` / `syms x y` / `close all` / `warning off all`
  if (/[A-Za-z]/.test(c)) {
    // `x y = ...` is never a command; `a b(1)` is unusual enough to treat as an expression
    if (/^[A-Za-z]\w*\s*(=(?!=)|\()/.test(r)) return false
    // an operator straight after the first word means an expression: `a b+1` is rare; `s .^2` is not a word
    return /^[A-Za-z][\w.:-]*(\s+[^\s=]+)*\s*[;,]?\s*$/.test(r) && !/^(and|or|not|xor)$/.test(r)
  }
  // `addpath ../lib`, `cd ..`, `load data.mat`
  if (c === '.' && /^\.\.?[/\\]/.test(r)) return true
  // `figure 2` is a command; `x 1` too, but `x -1` is ambiguous: treat as expression
  if (/[0-9]/.test(c)) return /^[0-9][\w.]*\s*[;,]?\s*$/.test(r)
  if (c === "'") return /^'[^']*'(\s+'[^']*')*\s*[;,]?\s*$/.test(r)
  return false
}

function splitCommandArgs(rest: string): { args: string[]; consumed: number } {
  const args: string[] = []
  let i = 0
  let cur = ''
  let quoted = false
  for (; i < rest.length; i++) {
    const c = rest[i]
    if (quoted) {
      if (c === "'" && rest[i + 1] === "'") { cur += "'"; i++; continue }
      if (c === "'") { quoted = false; continue }
      cur += c
      continue
    }
    if (c === "'") { quoted = true; continue }
    if (c === ';' || c === ',' || c === '%') break
    if (c === ' ' || c === '\t') { if (cur) { args.push(cur); cur = '' } continue }
    cur += c
  }
  if (cur) args.push(cur)
  return { args, consumed: i }
}
