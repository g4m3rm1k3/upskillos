// Commands that show folders and files without changing them.
import type { ColorName } from '../../terminalText'
import { baseName, join, parentOf, ShellError, type Entry } from '../files'
import { globPattern } from '../patterns'
import type { Context, ShellCommand } from '../shell'
import { byteCount, forEachPath, need, readOptions, wholeNumber } from './shared'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const twoDigits = (value: number) => String(value).padStart(2, '0')
const shortDate = (date: Date) => `${MONTHS[date.getMonth()]} ${String(date.getDate()).padStart(2)} ${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`

const TYPE_LETTERS = { dir: 'd', link: 'l', file: '-', program: '-' }
const COLORS: Partial<Record<Entry['type'], ColorName>> = { dir: 'blue', link: 'cyan', program: 'green' }
const rightsOf = (digit: string) => ['r', 'w', 'x'].map((letter, i) => (Number(digit) & (4 >> i) ? letter : '-')).join('')
const modeText = ({ type, mode }: Entry) => TYPE_LETTERS[type] + [...mode].map(rightsOf).join('')
const sizeOf = ({ type, text }: Entry) => (type === 'dir' ? 4096 : type === 'program' ? 16384 : byteCount(text))

/** A path as find and grep show it: what was typed, then the way down from there. */
export const shownPath = (typed: string, top: string, path: string) => (path === top ? typed : join(typed, path.slice(top === '/' ? 1 : top.length + 1)))

// ── ls ────────────────────────────────────────────────────────────────────────

type Item = { name: string; entry: Entry }

function showLong({ out }: Context, items: Item[]) {
  const width = Math.max(4, ...items.map(({ entry }) => String(sizeOf(entry)).length))
  for (const { name, entry } of items) {
    out(`${modeText(entry)} ${entry.owner} ${entry.owner} `, 'gray')
    out(`${String(sizeOf(entry)).padStart(width)} `, 'yellow')
    out(`${shortDate(entry.modified)} `, 'gray')
    out(name, COLORS[entry.type])
    out(entry.type === 'link' ? ` -> ${entry.text}\n` : '\n')
  }
}

function showNames({ out, isScreen }: Context, items: Item[], isOnePerLine: boolean) {
  // In a pipe or a file, real ls also writes one name on each line, so that wc -l counts them.
  if (!isScreen || isOnePerLine) { for (const { name } of items) out(`${name}\n`); return }
  items.forEach(({ name, entry }, i) => { if (i) out('  '); out(name, COLORS[entry.type]); if (entry.type === 'dir') out('/', 'gray') })
  if (items.length) out('\n')
}

const ls: ShellCommand = {
  help: 'list what is in a folder',
  manual: 'ls [options] [path...]\n  -a  also names that start with a dot\n  -l  long form: rights, owner, size in bytes, date\n  -t  newest first\n  -S  largest first\n  -r  the other way round\n  -R  also every folder inside\n  -d  the folder itself, not what is in it\n  -1  one name on each line',
  run: (context, args) => {
    const { files, out } = context
    const options = readOptions(args, { flags: 'alhtSrRd1F', long: { all: 'a', reverse: 'r', recursive: 'R', directory: 'd' } })
    const show = (items: Item[]) => {
      if (options.has('t')) items.sort((a, b) => b.entry.modified.getTime() - a.entry.modified.getTime())
      if (options.has('S')) items.sort((a, b) => sizeOf(b.entry) - sizeOf(a.entry))
      if (options.has('r')) items.reverse()
      if (options.has('l')) showLong(context, items)
      else showNames(context, items, options.has('1'))
    }

    const folders: { path: string; title: string }[] = [], single: Item[] = []
    const status = forEachPath(context, options.rest.length ? options.rest : ['.'], (path, typed) => {
      const entry = files.at(path)
      if (!entry) throw new ShellError(`cannot access '${typed}': No such file or directory`)
      if (entry.type === 'dir' && !options.has('d')) folders.push({ path, title: typed })
      else single.push({ name: typed, entry: files.entryAt(path) ?? entry })
    })
    show(single)

    const hasTitles = folders.length + single.length > 1 || options.has('R')
    const showFolder = (path: string, title: string, isFirst: boolean) => {
      if (!files.canRead(path)) { context.error(`ls: cannot open directory '${title}': Permission denied`); return }
      if (hasTitles) out(`${isFirst ? '' : '\n'}${title}:\n`)
      const items = files.list(path).filter((name) => options.has('a') || !name.startsWith('.')).map((name) => ({ name, entry: files.entryAt(join(path, name))! }))
      const inside = items.filter(({ entry }) => entry.type === 'dir').map(({ name }) => name)
      if (options.has('a')) items.unshift({ name: '.', entry: files.at(path)! }, { name: '..', entry: files.at(parentOf(path))! })
      show(items)
      if (options.has('R')) for (const name of inside) showFolder(join(path, name), join(title, name), false)
    }
    folders.forEach(({ path, title }, i) => showFolder(path, title, i === 0 && !single.length))
    return status ? 2 : 0
  },
}

const tree: ShellCommand = {
  help: 'draw the folders below this one', manual: 'tree [path]\nDraws a folder and everything in it.',
  run: ({ shell, files, out }, args) => {
    const typed = readOptions(args, {}).rest[0] ?? '.', top = shell.path(typed)
    if (!files.isFolder(top)) throw new ShellError(`${typed}: not a folder`)
    const draw = (path: string, before: string) => {
      const names = files.list(path).filter((name) => !name.startsWith('.'))
      names.forEach((name, i) => {
        const isLast = i === names.length - 1, entry = files.entryAt(join(path, name))!
        out(`${before}${isLast ? '└── ' : '├── '}`, 'gray')
        out(`${name}\n`, COLORS[entry.type])
        if (entry.type === 'dir') draw(join(path, name), `${before}${isLast ? '    ' : '│   '}`)
      })
    }
    out(`${typed}\n`, 'blue')
    draw(top, '')
  },
}

// ── find ──────────────────────────────────────────────────────────────────────

type Found = { path: string; shown: string }
type Test = (found: Found) => boolean

/** Reads find's own small language: `-name '*.js' -not -path '*old*' -exec wc -l {} \;`. */
function readTests({ files }: Context, words: string[]) {
  const tests: Test[] = []
  let isDeleting = false, isNot = false, action: { words: string[]; isTogether: boolean } | undefined
  for (let i = 0; i < words.length; i++) {
    const word = words[i], value = () => need(words[++i], `missing argument to '${word}'`)
    let test: Test
    if (word === '-not' || word === '!') { isNot = !isNot; continue }
    else if (word === '-delete') { isDeleting = true; continue }
    else if (word === '-print') continue
    else if (word === '-exec') {
      const end = words.findIndex((each, at) => at > i && (each === ';' || each === '+'))
      if (end < 0) throw new ShellError("-exec needs an end: \\; runs the command for each file, + runs it once for all")
      action = { words: words.slice(i + 1, end), isTogether: words[end] === '+' }
      i = end
      continue
    } else if (word === '-name') { const pattern = globPattern(value()); test = ({ path }) => pattern.test(baseName(path)) }
    else if (word === '-iname') { const pattern = globPattern(value().toLowerCase()); test = ({ path }) => pattern.test(baseName(path).toLowerCase()) }
    else if (word === '-path') { const pattern = globPattern(value()); test = ({ shown }) => pattern.test(shown) }
    else if (word === '-type') {
      const letter = value()
      if (!['f', 'd', 'l'].includes(letter)) throw new ShellError(`unknown argument to -type: ${letter}`)
      test = ({ path }) => TYPE_LETTERS[files.entryAt(path)!.type].replace('-', 'f') === letter
    } else if (word === '-empty') test = ({ path }) => (files.isFolder(path) ? !files.list(path).length : files.text(path) === '')
    else if (word.startsWith('-')) throw new ShellError(`unknown test '${word}'. Here it knows -name, -iname, -path, -type, -empty, -not, -exec and -delete.`)
    else throw new ShellError(`paths must precede expression: '${word}'. Put quotes around a pattern such as '*.js'.`)
    const isWanted = !isNot
    tests.push((found) => test(found) === isWanted)
    isNot = false
  }
  return { tests, isDeleting, action }
}

const find: ShellCommand = {
  help: 'find files by name or type',
  manual: "find [path] [tests]\n  -name '*.js'   names that fit the pattern\n  -iname         the same, capitals do not matter\n  -path '*src*'  the whole path fits\n  -type f        files only (d: folders)\n  -empty         nothing in it\n  -not           turns the next test round\n  -exec wc -l {} \\;   runs a command for each, {} is its path\n  -delete        removes what it finds",
  run: (context, args) => {
    const { shell, files, out } = context, firstTest = args.findIndex((arg) => /^(-|!)/.test(arg))
    const places = firstTest < 0 ? args : args.slice(0, firstTest)
    const { tests, isDeleting, action } = readTests(context, firstTest < 0 ? [] : args.slice(firstTest))
    return forEachPath(context, places.length ? places : ['.'], (top, typed) => {
      if (!files.has(top)) throw new ShellError(`'${typed}': No such file or directory`)
      const found = files.tree(top).map((path) => ({ path, shown: shownPath(typed, top, path) })).filter((each) => tests.every((test) => test(each)))
      const names = found.map(({ shown }) => shown)
      if (isDeleting) for (const { path, shown } of found.reverse()) files.remove(path, shown)
      else if (action?.isTogether) { if (names.length) shell.call(action.words.flatMap((word) => (word === '{}' ? names : word)), context) }
      else if (action) for (const name of names) shell.call(action.words.map((word) => word.split('{}').join(name)), context)
      else for (const name of names) out(`${name}\n`)
    })
  },
}

// ── One file at a time ────────────────────────────────────────────────────────

const stat: ShellCommand = {
  help: 'show everything about a file', manual: 'stat file...\nShows the size, the rights, the owner and the date.',
  run: (context, args) => {
    need(args[0], 'missing operand')
    return forEachPath(context, args, (path, typed) => {
      const entry = context.files.entryAt(path)
      if (!entry) throw new ShellError(`cannot stat '${typed}': No such file or directory`)
      const type = { dir: 'folder', file: 'file', program: 'program', link: `link to ${entry.text}` }[entry.type]
      const facts = { File: typed, Type: type, Size: `${sizeOf(entry)} bytes`, Rights: `${modeText(entry)} (${entry.mode})`, Owner: entry.owner, Changed: entry.modified.toLocaleString() }
      for (const [label, value] of Object.entries(facts)) {
        context.out(`${label.padStart(8)}: `, 'gray')
        context.out(`${value}\n`)
      }
    })
  },
}

function kindOf({ type, text }: Entry): string {
  if (type === 'dir') return 'directory'
  if (type === 'link') return `symbolic link to ${text}`
  if (type === 'program') return 'ELF 64-bit executable'
  if (!text) return 'empty'
  if (text.startsWith('#!')) return 'shell script, ASCII text executable'
  if (/#include|int main\(/.test(text)) return 'C++ source, ASCII text'
  if (/^\s*[{[]/.test(text)) return 'JSON text data'
  return byteCount(text) === text.length ? 'ASCII text' : 'Unicode text, UTF-8 text'
}

const file: ShellCommand = {
  help: 'say what kind of file it is', manual: 'file name...\nLooks at what is in the file, not at its name.',
  run: (context, args) => {
    need(args[0], 'missing operand')
    return forEachPath(context, args, (path, typed) => {
      const entry = context.files.entryAt(path)
      if (!entry) throw new ShellError(`cannot open '${typed}': No such file or directory`)
      context.out(`${typed}: ${kindOf(entry)}\n`)
    })
  },
}

const which: ShellCommand = {
  help: 'show where a program is', manual: 'which name...\nLooks through the folders of $PATH and prints the program it would run.',
  run: ({ shell, out }, args) => {
    const paths = args.map((name) => shell.programPath(name))
    for (const path of paths) if (path) out(`${path}\n`)
    return paths.every(Boolean) ? 0 : 1
  },
}

const du: ShellCommand = {
  help: 'add up the sizes in a folder', manual: 'du [-s] [path]\nThe bytes of the files in each folder.\n  -s  only the total',
  run: ({ shell, files, out }, args) => {
    const options = readOptions(args, { flags: 'shb' }), typed = options.rest[0] ?? '.', top = shell.path(typed)
    if (!files.has(top)) throw new ShellError(`cannot access '${typed}': No such file or directory`)
    const totalOf = (path: string) => files.tree(path).map((each) => files.entryAt(each)!).filter(({ type }) => type !== 'dir').reduce((sum, entry) => sum + sizeOf(entry), 0)
    const places = files.tree(top).filter((path) => path === top || (files.isFolder(path) && !options.has('s')))
    for (const path of places.reverse()) out(`${totalOf(path)}\t${shownPath(typed, top, path)}\n`)
  },
}

const COMPARISONS: Record<string, (a: string, b: string) => boolean> = {
  '=': (a, b) => a === b, '==': (a, b) => a === b, '!=': (a, b) => a !== b,
  '-eq': (a, b) => wholeNumber(a, 'number') === wholeNumber(b, 'number'), '-ne': (a, b) => wholeNumber(a, 'number') !== wholeNumber(b, 'number'),
  '-lt': (a, b) => wholeNumber(a, 'number') < wholeNumber(b, 'number'), '-gt': (a, b) => wholeNumber(a, 'number') > wholeNumber(b, 'number'),
}

/** `test -f notes.txt`, also written `[ -f notes.txt ]`. */
const test: ShellCommand = {
  isBuiltin: true, help: 'check something, for && and ||',
  manual: 'test check\n  -e path, -f file, -d folder   it exists\n  -z text, -n text              it is empty, or not\n  a = b, a != b                 texts\n  a -eq b, -ne, -lt, -gt        numbers\n  ! check                       the opposite\nExample: test -f notes.txt && cat notes.txt',
  run: ({ shell, files, name }, words) => {
    if (name === '[' && words.pop() !== ']') throw new ShellError("missing ']'")
    const isNot = words[0] === '!', [a = '', b, c] = isNot ? words.slice(1) : words
    const entry = files.at(shell.path(b ?? ''))
    const checks: Record<string, boolean> = {
      '-e': Boolean(entry), '-f': entry !== undefined && entry.type !== 'dir', '-d': entry?.type === 'dir', '-z': !b, '-n': Boolean(b),
    }
    const isTrue = c !== undefined ? (COMPARISONS[b] ?? (() => { throw new ShellError(`${b}: binary operator expected`) }))(a, c) : b !== undefined ? checks[a] : Boolean(a)
    if (isTrue === undefined) throw new ShellError(`${a}: unary operator expected`)
    return isTrue !== isNot ? 0 : 1
  },
}

export const LIST_COMMANDS: Record<string, ShellCommand> = { ls, tree, find, stat, file, which, du, test, '[': test }
