// Commands that take lines in, change them and pass them on: the ones to join with pipes.
import { calculate } from '../arithmetic'
import { ShellError } from '../files'
import { textPattern } from '../patterns'
import type { Context, ShellCommand } from '../shell'
import { linesOf, need, readInputs, readOptions } from './shared'
import { withEscapes } from './text'

function readLines(context: Context, typed: string[]) {
  const { texts, status } = readInputs(context, typed)
  return { lines: texts.flatMap(({ text }) => linesOf(text)), status }
}

const compareText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)
const firstNumber = (text: string) => parseFloat(text) || 0

const sort: ShellCommand = {
  help: 'put lines in order', manual: 'sort [options] [file...]\n  -n  as numbers\n  -r  the other way round\n  -u  each line once\n  -f  capitals do not matter\n  -k 2   by the second word of the line\n  -t ,   words end at a comma',
  run: (context, args) => {
    const options = readOptions(args, { flags: 'nruf', values: 'kt' }), { lines, status } = readLines(context, options.rest)
    const column = parseInt(options.value('k') ?? '1', 10) - 1, separator = options.value('t') ?? /\s+/
    const keyOf = (line: string) => {
      const key = options.has('k') ? line.trim().split(separator).slice(column).join(' ') : line
      return options.has('f') ? key.toLowerCase() : key
    }
    const compare = (a: string, b: string) => (options.has('n') ? firstNumber(keyOf(a)) - firstNumber(keyOf(b)) : compareText(keyOf(a), keyOf(b))) || compareText(a, b)
    const sorted = lines.sort(compare)
    if (options.has('r')) sorted.reverse()
    for (const line of options.has('u') ? new Set(sorted) : sorted) context.out(`${line}\n`)
    return status
  },
}

const uniq: ShellCommand = {
  help: 'drop a line that repeats the one before', manual: 'uniq [options] [file]\n  -c  how often each came\n  -d  only lines that repeat\n  -u  only lines that do not\nIt only compares neighbours, so sort first.',
  run: (context, args) => {
    const options = readOptions(args, { flags: 'cdu' }), { lines, status } = readLines(context, options.rest)
    const groups: { line: string; count: number }[] = []
    for (const line of lines) {
      const last = groups[groups.length - 1]
      if (last?.line === line) last.count++
      else groups.push({ line, count: 1 })
    }
    for (const { line, count } of groups) {
      if ((options.has('d') && count === 1) || (options.has('u') && count > 1)) continue
      context.out(`${options.has('c') ? `${String(count).padStart(7)} ` : ''}${line}\n`)
    }
    return status
  },
}

/** Reads `2`, `1,3` or `2-4`: says whether a column, counted from 1, is wanted. */
function columnTest(list: string): (column: number) => boolean {
  const ranges = list.split(',').map((range) => {
    const match = /^(\d*)(-?)(\d*)$/.exec(range)
    if (!match || range === '' || range === '-') throw new ShellError(`invalid list: '${list}'`)
    const [, from, dash, to] = match
    return [Number(from || 1), dash ? Number(to || Infinity) : Number(from)]
  })
  return (column) => ranges.some(([from, to]) => column >= from && column <= to)
}

const cut: ShellCommand = {
  help: 'take a column out of each line', manual: 'cut -d , -f 2 [file]\n  -d  the character between the columns (a tab if you leave it out)\n  -f  which columns: 2, 1,3 or 2-4\n  -c  the same, but counts characters',
  run: (context, args) => {
    const options = readOptions(args, { values: 'dfc' }), isWanted = columnTest(need(options.value('f') ?? options.value('c'), 'you must say which columns, with -f or -c'))
    const { lines, status } = readLines(context, options.rest), delimiter = options.has('c') ? '' : options.value('d') ?? '\t'
    for (const line of lines) context.out(`${line.includes(delimiter) ? line.split(delimiter).filter((_, i) => isWanted(i + 1)).join(delimiter) : line}\n`)
    return status
  },
}

const NAMED_SETS: Record<string, string> = { upper: 'A-Z', lower: 'a-z', digit: '0-9', alpha: 'A-Za-z', space: ' \t\n' }

/** `a-f` as the letters it stands for. */
function lettersOf(set: string): string[] {
  const letters = [...withEscapes(set.replace(/\[:(\w+):\]/g, (all, name: string) => NAMED_SETS[name] ?? all))], result: string[] = []
  for (let i = 0; i < letters.length; i++) {
    const isRange = letters[i + 1] === '-' && i + 2 < letters.length
    if (!isRange) { result.push(letters[i]); continue }
    for (let code = letters[i].charCodeAt(0); code <= letters[i + 2].charCodeAt(0); code++) result.push(String.fromCharCode(code))
    i += 2
  }
  return result
}

const tr: ShellCommand = {
  help: 'change or remove characters', manual: "tr set1 set2\ntr -d set     remove them\ntr -s set     several in a row become one\nExample: cat a.txt | tr 'a-z' 'A-Z'\nIt only reads from a pipe or <.",
  run: ({ input, out }, args) => {
    const options = readOptions(args, { flags: 'ds' }), [first, second] = options.rest.map(lettersOf)
    if (input === null) throw new ShellError('it reads only from a pipe or <')
    if (!first || (!second && !options.has('d') && !options.has('s'))) throw new ShellError('it needs two sets of characters')
    let letters = [...input]
    if (options.has('d')) letters = letters.filter((letter) => !first.includes(letter))
    else if (second) letters = letters.map((letter) => (first.includes(letter) ? second[Math.min(first.indexOf(letter), second.length - 1)] : letter))
    if (options.has('s')) letters = letters.filter((letter, i) => letter !== letters[i - 1] || !(second ?? first).includes(letter))
    out(letters.join(''))
  },
}

/** Which lines (`3`, `2,4`, `$`), then `s/old/new/g`, `d` or `p`. Any character can stand for the `/`. */
const SED_SCRIPT = /^(?:(\d+|\$)(?:,(\d+|\$))?)?(?:s(.)((?:\\.|(?!\3).)*)\3((?:\\.|(?!\3).)*)\3([gi]*)|([dp]))$/si

const sed: ShellCommand = {
  help: 'replace text in each line',
  manual: "sed [options] 's/old/new/g' [file...]\n  g   every one on the line, not only the first\n  i   capitals do not matter\n  3d  leave out line 3;  2,4d  lines 2 to 4\n  -i  change the file itself instead of printing\n  -n  print nothing, except what p prints: sed -n '2,4p'\n  -E  + ? | ( ) have their special meaning",
  run: (context, args) => {
    const options = readOptions(args, { flags: 'inEr', values: 'e' }), [script, ...typed] = options.has('e') ? [options.value('e')!, ...options.rest] : options.rest
    const match = SED_SCRIPT.exec(need(script, 'it needs a script'))
    if (!match) throw new ShellError(`'${script}': here, sed knows s/old/new/, d and p`)
    const [, from, to = from, , old, replacement = '', marks, action] = match
    const pattern = old === undefined ? null : textPattern(old, { isExtended: options.has('E') || options.has('r'), flags: marks.toLowerCase() })
    // In sed, & is all that matched and \1 the first group; JavaScript writes $& and $1.
    const newText = replacement.replace(/\$/g, '$$$$').replace(/\\(\d)|\\(.)|&/gs, (all, group?: string, plain?: string) => (group ? `$${group}` : plain ? ESCAPED[plain] ?? plain : all === '&' ? '$&' : all))

    const { texts, status } = readInputs(context, typed)
    for (const { name, text } of texts) {
      const lines = linesOf(text), numberOf = (at: string) => (at === '$' ? lines.length : Number(at))
      const result = lines.flatMap((line, i) => {
        const isChosen = !from || (i + 1 >= numberOf(from) && i + 1 <= numberOf(to))
        if (isChosen && action === 'd') return []
        const changed = isChosen && pattern ? line.replace(pattern, newText) : line
        return [...(options.has('n') ? [] : [changed]), ...(isChosen && action === 'p' ? [changed] : [])]
      }).map((line) => `${line}\n`).join('')
      if (options.has('i') && name) context.files.write(context.shell.path(name), result, name)
      else context.out(result)
    }
    return status
  },
}
const ESCAPED: Record<string, string> = { n: '\n', t: '\t' }

const tee: ShellCommand = {
  help: 'write to a file and pass on', manual: 'command | tee [-a] file\nThe text goes to the file and to the screen, or the next pipe.\n  -a  at the end of the file',
  run: ({ shell, files, input, out }, args) => {
    const options = readOptions(args, { flags: 'a' }), text = input ?? ''
    for (const typed of options.rest) {
      const path = shell.path(typed), before = options.has('a') && files.has(path) ? files.read(path, typed) : ''
      files.write(path, before + text, typed)
    }
    out(text)
  },
}

type Change = { from: number; to: number; old: string[]; new: string[] }

/** The longest list of lines that both have, in order, decides which lines are old, new or the same. */
function compareLines(a: string[], b: string[]): Change[] {
  const common = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) common[i][j] = a[i] === b[j] ? common[i + 1][j + 1] + 1 : Math.max(common[i + 1][j], common[i][j + 1])
  }
  const changes: Change[] = []
  let change: Change | undefined, i = 0, j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { change = undefined; i++; j++; continue }
    if (!change) changes.push(change = { from: i, to: j, old: [], new: [] })
    if (j >= b.length || (i < a.length && common[i + 1][j] >= common[i][j + 1])) change.old.push(a[i++])
    else change.new.push(b[j++])
  }
  return changes
}

const diff: ShellCommand = {
  help: 'show how two files differ', manual: 'diff first second\n  <  a line that only the first has\n  >  a line that only the second has\n2c2 means: line 2 changed. a: added, d: deleted.\nIt prints nothing if they are the same.',
  run: ({ shell, files, out }, args) => {
    const [first, second] = args, read = (typed: string) => linesOf(files.read(shell.path(typed), typed))
    const changes = compareLines(read(need(first, 'it needs two files')), read(need(second, 'it needs two files')))
    const span = (start: number, count: number) => (count > 1 ? `${start + 1},${start + count}` : String(count ? start + 1 : start))
    for (const { from, to, old, new: added } of changes) {
      const letter = !old.length ? 'a' : !added.length ? 'd' : 'c'
      out(`${span(from, old.length)}${letter}${span(to, added.length)}\n`, 'cyan')
      for (const line of old) out(`< ${line}\n`, 'red')
      if (letter === 'c') out('---\n', 'gray')
      for (const line of added) out(`> ${line}\n`, 'green')
    }
    return changes.length ? 1 : 0
  },
}

const xargs: ShellCommand = {
  help: 'use the piped text as arguments', manual: "command | xargs [-n count] other\nRuns the other command with the piped words as its arguments.\n  -n 1  once for each word\nExample: find . -name '*.log' | xargs grep ERROR",
  run: (context, args) => {
    // The options end where the other command starts, so that its own options stay with it.
    const isCounted = args[0] === '-n', command = isCounted ? args.slice(2) : args, words = (context.input ?? '').split(/\s+/).filter(Boolean)
    const size = isCounted ? Math.max(1, Number(args[1]) || 1) : Math.max(1, words.length)
    let status = 0
    for (let at = 0; at < words.length; at += size) status = context.shell.call([...(command.length ? command : ['echo']), ...words.slice(at, at + size)], { ...context, input: '' }) || status
    return status
  },
}

const bc: ShellCommand = {
  help: 'work out sums', manual: "echo '(3 + 4) * 2' | bc\nKnows + - * / % ^ and brackets. Add -l for places after the point.",
  run: ({ input, out }, args) => {
    const options = readOptions(args, { flags: 'l' })
    if (input === null) throw new ShellError("give it a sum through a pipe: echo '2 + 3' | bc")
    for (const line of linesOf(input)) if (line.trim()) out(`${Number(calculate(line, { isWhole: !options.has('l') }).toFixed(10))}\n`)
  },
}

export const FILTER_COMMANDS: Record<string, ShellCommand> = { sort, uniq, cut, tr, sed, tee, diff, xargs, bc }
