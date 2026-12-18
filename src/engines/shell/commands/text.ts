// Commands that print text, or count and search it. The ones that change it are in filters.ts.
import { ShellError } from '../files'
import { textPattern } from '../patterns'
import type { Context, ShellCommand } from '../shell'
import { shownPath } from './list'
import { byteCount, linesOf, need, readInputs, readOptions, wholeNumber } from './shared'

const ESCAPES: Record<string, string> = { n: '\n', t: '\t', '\\': '\\' }
/** Replaces `\n`, `\t` and `\\` by what they mean. */
export const withEscapes = (text: string) => text.replace(/\\([nt\\])/g, (_, letter: string) => ESCAPES[letter])

const echo: ShellCommand = {
  isBuiltin: true, help: 'print text', manual: 'echo [-n] [-e] text\n  -n  no line break at the end\n  -e  \\n and \\t mean a line break and a tab',
  run: ({ out }, args) => {
    const words = [...args]
    let options = ''
    while (/^-[ne]+$/.test(words[0] ?? '')) options += words.shift()
    const text = words.join(' ')
    out((options.includes('e') ? withEscapes(text) : text) + (options.includes('n') ? '' : '\n'))
  },
}

const printf: ShellCommand = {
  isBuiltin: true, help: 'print text in a fixed form', manual: "printf form [values]\n  %s text, %d whole number, %f decimal (%.2f: two places), \\n line break\nExample: printf '%s: %d\\n' apples 3",
  run: ({ out }, [form, ...values]) => {
    const text = withEscapes(need(form, 'it needs a form'))
    do {
      out(text.replace(/%(-?\d*)(?:\.(\d+))?([sdf%])/g, (_, width: string, places: string | undefined, kind: string) => {
        if (kind === '%') return '%'
        const value = values.shift() ?? '', number = Number(value) || 0
        const shown = kind === 's' ? value : kind === 'd' ? String(Math.trunc(number)) : number.toFixed(Number(places ?? 6))
        return width.startsWith('-') ? shown.padEnd(-Number(width)) : shown.padStart(Number(width))
      }))
    } while (values.length && /%[^%]/.test(text))
  },
}

const cat: ShellCommand = {
  help: 'print files', manual: 'cat [-n] [file...]\nPrints one file after the other.\n  -n  with line numbers',
  run: (context, args) => {
    const options = readOptions(args, { flags: 'n' }), { texts, status } = readInputs(context, options.rest)
    let number = 0
    for (const { text } of texts) {
      if (!options.has('n')) { context.out(text); continue }
      for (const line of linesOf(text)) { context.out(`${String(++number).padStart(6)}  `, 'gray'); context.out(`${line}\n`) }
    }
    return status
  },
}

/** head and tail: the same command, from the two ends. `-n -2` and `-n +5` count from the other end. */
const printEnd = (isHead: boolean): ShellCommand['run'] => (context, args) => {
  const options = readOptions(args, { flags: 'f', values: 'n', long: { lines: 'n', follow: 'f' } }), { texts, status } = readInputs(context, options.rest)
  const typed = options.value('n') ?? '10', count = Math.abs(wholeNumber(typed, 'number of lines'))
  const choose = (lines: string[]) => {
    if (isHead) return lines.slice(0, typed.startsWith('-') ? -count : count)
    return typed.startsWith('+') ? lines.slice(Math.max(0, count - 1)) : lines.slice(Math.max(0, lines.length - count))
  }
  texts.forEach(({ name, text }, i) => {
    if (texts.length > 1) context.out(`${i ? '\n' : ''}==> ${name} <==\n`, 'gray')
    for (const line of choose(linesOf(text))) context.out(`${line}\n`)
  })
  if (options.has('f')) context.out('(a real tail -f would stay open and print new lines as they are written, until Ctrl+C)\n', 'gray')
  return status
}

const head: ShellCommand = { help: 'print the first lines', manual: 'head [-n count] [file...]\nThe first 10 lines, or as many as you ask for.', run: printEnd(true) }
const tail: ShellCommand = { help: 'print the last lines', manual: 'tail [-n count] [file...]\nThe last 10 lines, or as many as you ask for.\n  -n +5  everything from line 5\n  -f     stay open and print new lines as they come', run: printEnd(false) }

const less: ShellCommand = {
  help: 'read a long file', manual: 'less [file]\nA real less shows one screen at a time: the arrows scroll, / searches, q leaves. Here it prints the whole file.',
  run: (context, args) => {
    const { texts, status } = readInputs(context, readOptions(args, { flags: 'N' }).rest)
    for (const { text } of texts) context.out(text)
    if (context.isScreen) context.out('(end of the file: in a real terminal, q brings you back to the prompt)\n', 'gray')
    return status
  },
}

const COUNTS: [letter: string, count: (text: string) => number][] = [
  ['l', (text) => text.split('\n').length - 1],
  ['w', (text) => text.split(/\s+/).filter(Boolean).length],
  ['m', (text) => [...text].length],
  ['c', byteCount],
]

const wc: ShellCommand = {
  help: 'count lines, words and bytes', manual: 'wc [-l] [-w] [-c] [-m] [file...]\n  -l  lines (it counts the line breaks)\n  -w  words\n  -c  bytes\n  -m  characters\nWithout an option: lines, words and bytes.',
  run: (context, args) => {
    const options = readOptions(args, { flags: 'lwcm' }), { texts, status } = readInputs(context, options.rest)
    const letters = ['l', 'w', 'm', 'c'].some(options.has) ? ['l', 'w', 'm', 'c'].filter(options.has) : ['l', 'w', 'c']
    const rows = texts.map(({ name, text }) => ({ name, numbers: COUNTS.filter(([letter]) => letters.includes(letter)).map(([, count]) => count(text)) }))
    if (rows.length > 1) rows.push({ name: 'total', numbers: letters.map((_, i) => rows.reduce((sum, { numbers }) => sum + numbers[i], 0)) })
    const width = rows.length * letters.length > 1 ? Math.max(...rows.flatMap(({ numbers }) => numbers.map((number) => String(number).length))) : 0
    for (const { name, numbers } of rows) context.out(`${numbers.map((number) => String(number).padStart(width)).join(' ')}${name && ` ${name}`}\n`)
    return status
  },
}

// ── grep ──────────────────────────────────────────────────────────────────────

/** The texts to search: the files named, or with -r every file in the folders named. */
function textsToSearch(context: Context, typed: string[], isRecursive: boolean) {
  if (!isRecursive) {
    const folder = typed.find((each) => context.files.isFolder(context.shell.path(each)))
    if (folder) throw new ShellError(`${folder}: Is a directory`)
    return readInputs(context, typed)
  }
  const names = (typed.length ? typed : ['.']).flatMap((place) => {
    const top = context.shell.path(place)
    if (!context.files.has(top)) return [place]
    return context.files.tree(top).filter((path) => context.files.at(path)?.type === 'file').map((path) => shownPath(place, top, path))
  })
  return names.length ? readInputs(context, names) : { texts: [], status: 0 }
}

const grep: ShellCommand = {
  help: 'find the lines that contain something',
  manual: "grep [options] pattern [file...]\n  -i  capitals do not matter\n  -n  with line numbers\n  -r  every file in a folder\n  -v  the lines that do not match\n  -c  count the lines\n  -l  only the names of the files\n  -o  only the part that matches\n  -w  whole words\n  -E  + ? | ( ) have their special meaning\n  -F  the pattern is plain text\nIts exit status is 1 if nothing matches.",
  run: (context, args) => {
    const { out, isScreen } = context
    const options = readOptions(args, { flags: 'inrRvcloqwEFh', values: 'e', long: { 'ignore-case': 'i', recursive: 'r', count: 'c' } })
    const [typedPattern, ...typed] = options.has('e') ? [options.value('e'), ...options.rest] : options.rest
    const pattern = textPattern(need(typedPattern, 'usage: grep [options] pattern [file...]'), {
      isExtended: options.has('E'), isPlainText: options.has('F'), isWholeWord: options.has('w'), flags: options.has('i') ? 'gi' : 'g',
    })
    const isRecursive = options.has('r') || options.has('R')
    const { texts, status } = textsToSearch(context, typed as string[], isRecursive)
    const hasLabel = (isRecursive || typed.length > 1) && !options.has('h')

    const start = (name: string, number?: number) => {
      if (hasLabel) { out(name, isScreen ? 'cyan' : undefined); out(':') }
      if (number !== undefined) { out(String(number), isScreen ? 'green' : undefined); out(':') }
    }
    let isFound = false
    for (const { name, text } of texts) {
      const matches = linesOf(text).map((line, i) => ({ line, number: options.has('n') ? i + 1 : undefined }))
        .filter(({ line }) => (line.search(pattern) >= 0) !== options.has('v'))
      isFound ||= matches.length > 0
      if (options.has('q')) continue
      if (options.has('l')) { if (matches.length) out(`${name || '(standard input)'}\n`); continue }
      if (options.has('c')) { start(name); out(`${matches.length}\n`); continue }
      for (const { line, number } of matches) {
        const parts = options.has('v') ? [] : [...line.matchAll(pattern)].filter(([part]) => part)
        if (options.has('o')) { for (const [part] of parts) { start(name, number); out(`${part}\n`, 'red') } continue }
        start(name, number)
        let at = 0
        for (const part of parts) { out(line.slice(at, part.index)); out(part[0], 'red'); at = part.index + part[0].length }
        out(`${line.slice(at)}\n`)
      }
    }
    return status ? 2 : isFound ? 0 : 1
  },
}

export const TEXT_COMMANDS: Record<string, ShellCommand> = { echo, printf, cat, head, tail, less, more: less, wc, grep }
