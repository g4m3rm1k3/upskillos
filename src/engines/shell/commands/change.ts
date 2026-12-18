// Commands that go to another folder, and that make, copy, move and remove things.
import { baseName, join, parentOf, ShellError, type Files } from '../files'
import type { Context, ShellCommand } from '../shell'
import { forEachPath, need, readOptions } from './shared'

const pwd: ShellCommand = {
  isBuiltin: true, help: 'print the folder you are in', manual: 'pwd\nPrints the full path of the current folder.',
  run: ({ shell, out }) => out(`${shell.cwd}\n`),
}

const cd: ShellCommand = {
  isBuiltin: true, help: 'go to another folder', manual: 'cd [path]\n  cd        home\n  cd ..     one folder up\n  cd -      back to the folder before this one\n  cd /etc   a full path',
  run: ({ shell, files, out }, args) => {
    if (args.length > 1) throw new ShellError('too many arguments')
    const typed = args[0] ?? shell.valueOf('HOME'), path = typed === '-' ? shell.previousCwd : shell.path(typed)
    if (!files.has(path)) throw new ShellError(`${typed}: No such file or directory`)
    if (!files.isFolder(path)) throw new ShellError(`${typed}: Not a directory`)
    if (!files.canRun(path)) throw new ShellError(`${typed}: Permission denied`)
    shell.previousCwd = shell.cwd
    shell.cwd = path
    if (typed === '-') out(`${path}\n`)
  },
}

// ── Making and removing ───────────────────────────────────────────────────────

function makeWithParents(files: Files, path: string, typed: string) {
  if (files.isFolder(path)) return
  if (files.has(path)) throw new ShellError(`cannot create directory '${typed}': File exists`)
  makeWithParents(files, parentOf(path), typed)
  files.makeFolder(path, typed)
}

const mkdir: ShellCommand = {
  help: 'make a folder', manual: 'mkdir [-p] name...\n  -p  also make the folders on the way, and do not mind if it exists',
  run: (context, args) => {
    const { files } = context, options = readOptions(args, { flags: 'p', long: { parents: 'p' } })
    need(options.rest[0], 'missing operand')
    return forEachPath(context, options.rest, (path, typed) => {
      if (options.has('p')) return makeWithParents(files, path, typed)
      if (files.has(path)) throw new ShellError(`cannot create directory '${typed}': File exists`)
      if (!files.has(parentOf(path))) throw new ShellError(`cannot create directory '${typed}': No such file or directory`)
      files.makeFolder(path, typed)
    })
  },
}

const rmdir: ShellCommand = {
  help: 'remove an empty folder', manual: 'rmdir name...\nOnly removes a folder that has nothing in it. For the others, see rm -r.',
  run: (context, args) => {
    const { files } = context, { rest } = readOptions(args, {})
    need(rest[0], 'missing operand')
    return forEachPath(context, rest, (path, typed) => {
      const reason = !files.has(path) ? 'No such file or directory' : !files.isFolder(path) ? 'Not a directory' : files.list(path).length ? 'Directory not empty' : ''
      if (reason) throw new ShellError(`failed to remove '${typed}': ${reason}`)
      files.remove(path, typed)
    })
  },
}

const touch: ShellCommand = {
  help: 'make an empty file', manual: 'touch name...\nMakes the file if it is not there. If it is, only its date changes.',
  run: (context, args) => {
    const { files } = context, { rest } = readOptions(args, {})
    need(rest[0], 'missing file operand')
    return forEachPath(context, rest, (path, typed) => {
      const entry = files.at(path)
      if (entry) entry.modified = new Date()
      else files.write(path, '', `cannot touch '${typed}'`)
    })
  },
}

const rm: ShellCommand = {
  help: 'remove files for good', manual: 'rm [options] path...\n  -r  a folder, with everything in it\n  -f  no question, and no error if it is not there\n  -i  ask before each one\nThere is no bin to get it back from.',
  run: (context, args) => {
    const { shell, files } = context
    const options = readOptions(args, { flags: 'rRfi', long: { recursive: 'r', force: 'f' } })
    const isForced = options.has('f'), isRecursive = options.has('r') || options.has('R')
    if (!isForced) need(options.rest[0], 'missing operand')
    return forEachPath(context, options.rest, (path, typed) => {
      const entry = files.entryAt(path)
      if (!entry && isForced) return
      if (!entry) throw new ShellError(`cannot remove '${typed}': No such file or directory`)
      if (entry.type === 'dir' && !isRecursive) throw new ShellError(`cannot remove '${typed}': Is a directory`)
      if (path === '/') throw new ShellError("it is dangerous to operate recursively on '/'")
      if (shell.cwd === path || shell.cwd.startsWith(`${path}/`)) throw new ShellError(`refusing to remove '${typed}': you are in it`)
      if (options.has('i')) shell.ask(`rm: remove ${entry.type === 'dir' ? 'directory' : 'file'} '${typed}'? (y/n)`, () => files.remove(path, typed))
      else files.remove(path, `cannot remove '${typed}'`)
    })
  },
}

// ── Copying and moving ────────────────────────────────────────────────────────

type Transfer = (from: string, to: string, typed: string) => void

/** Works out where each source goes: into the target if that is a folder, else to the target itself. */
function transfer(context: Context, words: string[], isAsking: boolean, action: Transfer): number {
  const { shell, files, name } = context, target = words[words.length - 1], sources = words.slice(0, -1)
  if (!words.length) throw new ShellError('missing file operand')
  if (!sources.length) throw new ShellError(`missing destination file operand after '${target}'`)
  const targetPath = shell.path(target), isInto = files.isFolder(targetPath)
  if (!isInto && sources.length > 1) throw new ShellError(`target '${target}': No such file or directory`)
  if (!isInto && target.endsWith('/')) throw new ShellError(`cannot create '${target}': Not a directory`)
  return forEachPath(context, sources, (from, typed) => {
    if (!files.entryAt(from)) throw new ShellError(`cannot stat '${typed}': No such file or directory`)
    const to = isInto ? join(targetPath, baseName(from)) : targetPath, shownTo = isInto ? join(target.replace(/\/$/, ''), baseName(from)) : target
    if (to === from) throw new ShellError(`'${typed}' and '${shownTo}' are the same file`)
    if (to.startsWith(`${from}/`)) throw new ShellError(`cannot put '${typed}' into itself, '${shownTo}'`)
    const old = files.at(to)
    if (old && (old.type === 'dir') !== files.isFolder(from)) throw new ShellError(`cannot overwrite '${shownTo}' with '${typed}': one is a folder, the other is not`)
    if (old && isAsking) shell.ask(`${name}: overwrite '${shownTo}'? (y/n)`, () => action(from, to, typed))
    else action(from, to, typed)
  })
}

const cp: ShellCommand = {
  help: 'copy files', manual: 'cp [options] source... target\n  -r  a folder, with everything in it\n  -i  ask before it overwrites a file\nIf the target is a folder, the copy goes into it.',
  run: (context, args) => {
    const { files } = context, options = readOptions(args, { flags: 'rRaif', long: { recursive: 'r' } })
    return transfer(context, options.rest, options.has('i'), (from, to, typed) => {
      if (files.isFolder(from) && !['r', 'R', 'a'].some(options.has)) throw new ShellError(`-r not specified; omitting directory '${typed}'`)
      if (!files.canRead(from)) throw new ShellError(`cannot open '${typed}' for reading: Permission denied`)
      files.copy(from, to)
    })
  },
}

const mv: ShellCommand = {
  help: 'move or rename', manual: 'mv [-i] source... target\n  -i  ask before it overwrites a file\nIf the target is a folder, the source goes into it. If not, the source gets that name.',
  run: (context, args) => {
    const { files } = context, options = readOptions(args, { flags: 'if' })
    return transfer(context, options.rest, options.has('i'), (from, to, typed) => {
      if (files.isFolder(to) && files.list(to).length) throw new ShellError(`cannot move '${typed}': Directory not empty`)
      if (files.has(to)) files.remove(to)
      files.move(from, to)
    })
  },
}

const ln: ShellCommand = {
  help: 'make a link to a file', manual: 'ln -s target name\nThe new name leads to the target. Only -s, the symbolic link, works here.',
  run: ({ shell, files }, args) => {
    const options = readOptions(args, { flags: 's' }), [target, typed] = options.rest, name = need(typed, 'it needs a target and a name for the link')
    if (!options.has('s')) throw new ShellError('this terminal only makes symbolic links: ln -s target name')
    if (files.entryAt(shell.path(name))) throw new ShellError(`failed to create symbolic link '${name}': File exists`)
    files.makeLink(shell.path(name), target)
  },
}

// ── Rights ────────────────────────────────────────────────────────────────────

/** The rights after `755`, `+x` or `u=rw,g-w`. */
function changedMode(mode: string, typed: string): string {
  if (/^0?[0-7]{3}$/.test(typed)) return typed.slice(-3)
  const digits = [...mode].map(Number)
  for (const change of typed.split(',')) {
    const match = /^([ugoa]*)([-+=])([rwx]*)$/.exec(change)
    if (!match) throw new ShellError(`invalid mode: '${typed}'`)
    const [, who, how, letters] = match, isForAll = !who || who.includes('a')
    const value = (letters.includes('r') ? 4 : 0) + (letters.includes('w') ? 2 : 0) + (letters.includes('x') ? 1 : 0);
    ['u', 'g', 'o'].forEach((letter, i) => {
      if (isForAll || who.includes(letter)) digits[i] = how === '+' ? digits[i] | value : how === '-' ? digits[i] & ~value : value
    })
  }
  return digits.join('')
}

const chmod: ShellCommand = {
  help: 'change who may read, write or run a file', manual: 'chmod mode file...\n  chmod +x run.sh    everyone may run it\n  chmod u-w a.txt    the owner may no longer change it\n  chmod 644 a.txt    read 4, write 2, run 1, added up: owner, group, others',
  run: (context, [mode, ...paths]) => {
    need(paths[0], 'missing operand')
    return forEachPath(context, paths, (path, typed) => {
      const entry = context.files.at(path)
      if (!entry) throw new ShellError(`cannot access '${typed}': No such file or directory`)
      if (entry.owner === 'root') throw new ShellError(`changing permissions of '${typed}': Operation not permitted`)
      entry.mode = changedMode(entry.mode, mode)
    })
  },
}

export const CHANGE_COMMANDS: Record<string, ShellCommand> = { pwd, cd, mkdir, rmdir, touch, rm, cp, mv, ln, chmod }
