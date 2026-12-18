// The practice terminal's disk: folders, files, programs and links, each under its full path.
export class ShellError extends Error {
  /** The exit status that the command ends with. */
  constructor(message: string, readonly status = 1) { super(message) }
}

export type Entry = {
  type: 'dir' | 'file' | 'program' | 'link'
  /** A file's text, what a compiled program prints, or the path that a link points to. */
  text: string
  /** Three digits, as in chmod: the owner, the group, everyone else. */
  mode: string
  owner: 'user' | 'root'
  modified: Date
}

export const HOME = '/home/user'
const SYSTEM_FOLDERS = ['/', '/home', '/usr', '/usr/bin', '/etc', '/dev']
const READ = 4, WRITE = 2, EXECUTE = 1

export const baseName = (path: string) => path.slice(path.lastIndexOf('/') + 1) || '/'
export const parentOf = (path: string) => path.slice(0, path.lastIndexOf('/')) || '/'
export const join = (folder: string, name: string) => (folder === '/' ? `/${name}` : `${folder}/${name}`)

/** Makes a full path out of what was typed, taking out `.` and `..`. */
export function fullPath(cwd: string, typed: string): string {
  const parts: string[] = []
  for (const part of (typed.startsWith('/') ? typed : `${cwd}/${typed}`).split('/')) {
    if (part === '..') parts.pop()
    else if (part && part !== '.') parts.push(part)
  }
  return `/${parts.join('/')}`
}

export class Files {
  private entries = new Map<string, Entry>()

  constructor(files: Record<string, string | null> = {}, programs: string[] = []) {
    for (const path of SYSTEM_FOLDERS) this.put(path, 'dir', '', 'root')
    for (const name of programs) this.put(`/usr/bin/${name}`, 'program', '', 'root')
    this.put('/dev/null', 'file', '', 'root')
    this.entries.get('/dev/null')!.mode = '666'
    this.put('/tmp', 'dir')
    this.put(HOME, 'dir')
    for (const [path, text] of Object.entries(files)) {
      const isFolder = text === null || path.endsWith('/')
      const place = fullPath(HOME, path)
      this.makeFolders(isFolder ? place : parentOf(place))
      // Real text files end with a line break; lessons may leave it out.
      if (!isFolder) this.put(place, 'file', text && !text.endsWith('\n') ? `${text}\n` : text)
    }
  }

  private put(path: string, type: Entry['type'], text = '', owner: Entry['owner'] = 'user') {
    this.entries.set(path, { type, text, mode: type === 'file' ? '644' : '755', owner, modified: new Date() })
  }

  private makeFolders(path: string) {
    if (this.entries.has(path)) return
    this.makeFolders(parentOf(path))
    this.put(path, 'dir')
  }

  /** The path with every link on the way replaced by what it points to. */
  private real(path: string, depth = 0): string {
    if (path === '/') return path
    const own = join(this.real(parentOf(path), depth), baseName(path))
    const entry = this.entries.get(own)
    return entry?.type === 'link' && depth < 8 ? this.real(fullPath(parentOf(own), entry.text), depth + 1) : own
  }

  /** What is at a path. A link gives what it points to; `entryAt` gives the link itself. */
  at(path: string) { return this.entries.get(this.real(path)) }
  entryAt(path: string) { return this.entries.get(path === '/' ? path : join(this.real(parentOf(path)), baseName(path))) }
  has(path: string) { return this.at(path) !== undefined }
  isFolder(path: string) { return this.at(path)?.type === 'dir' }
  /** A file's text, or undefined if there is no such file. For checking a goal. */
  text(path: string) { const entry = this.at(path); return entry?.type === 'file' ? entry.text : undefined }

  /** The names in a folder, in order. */
  list(path: string): string[] {
    const folder = this.real(path)
    return [...this.entries.keys()].filter((key) => key !== '/' && parentOf(key) === folder).map(baseName).sort()
  }

  /** A path and everything under it. */
  tree(path: string): string[] {
    return [path, ...(this.entryAt(path)?.type === 'dir' ? this.list(path).flatMap((name) => this.tree(join(path, name))) : [])]
  }

  private allows(path: string, right: number) {
    const entry = this.at(path)
    return Boolean(entry && Number(entry.mode[entry.owner === 'user' ? 0 : 2]) & right)
  }
  canRead(path: string) { return this.allows(path, READ) }
  canWrite(path: string) { return this.allows(path, WRITE) }
  canRun(path: string) { return this.allows(path, EXECUTE) }

  /** Reads a file, or says why it can't. */
  read(path: string, typed = path): string {
    const entry = this.at(path)
    if (!entry) throw new ShellError(`${typed}: No such file or directory`)
    if (entry.type === 'dir') throw new ShellError(`${typed}: Is a directory`)
    if (!this.canRead(path)) throw new ShellError(`${typed}: Permission denied`)
    return entry.type === 'program' ? '(a program: not text that people can read)\n' : entry.text
  }

  write(path: string, text: string, typed = path) {
    const target = this.real(path), entry = this.entries.get(target)
    if (target === '/dev/null') return
    if (entry?.type === 'dir') throw new ShellError(`${typed}: Is a directory`)
    if (!entry) this.checkFolder(path, typed)
    else if (!this.canWrite(path)) throw new ShellError(`${typed}: Permission denied`)
    if (entry?.type === 'file') Object.assign(entry, { text, modified: new Date() })
    else this.put(target, 'file', text)
  }

  /** Throws unless something can be made, or removed, at this path. */
  checkFolder(path: string, typed = path) {
    const folder = parentOf(path)
    if (!this.has(folder)) throw new ShellError(`${typed}: No such file or directory`)
    if (!this.isFolder(folder)) throw new ShellError(`${typed}: Not a directory`)
    if (!this.canWrite(folder)) throw new ShellError(`${typed}: Permission denied`)
  }

  makeFolder(path: string, typed = path) { this.checkFolder(path, typed); this.put(this.placeFor(path), 'dir') }
  makeProgram(path: string, output: string) { this.checkFolder(path); this.put(this.placeFor(path), 'program', output) }
  makeLink(path: string, target: string) { this.checkFolder(path); this.put(this.placeFor(path), 'link', target) }
  private placeFor(path: string) { return join(this.real(parentOf(path)), baseName(path)) }

  remove(path: string, typed = path) {
    this.checkFolder(path, typed)
    const place = this.placeFor(path)
    for (const key of [...this.entries.keys()]) if (key === place || key.startsWith(`${place}/`)) this.entries.delete(key)
  }

  /** Copies a file, or a folder with everything in it. The target must not be a folder. */
  copy(from: string, to: string) {
    this.checkFolder(to)
    const source = this.real(from), target = this.placeFor(to)
    const copies = [...this.entries].filter(([key]) => key === source || key.startsWith(`${source}/`))
    for (const [key, entry] of copies) this.entries.set(target + key.slice(source.length), { ...entry, owner: 'user', modified: new Date() })
  }

  move(from: string, to: string) {
    this.checkFolder(from)
    this.checkFolder(to)
    const source = this.placeFor(from), target = this.placeFor(to)
    const moved = [...this.entries].filter(([key]) => key === source || key.startsWith(`${source}/`))
    for (const [key] of moved) this.entries.delete(key)
    for (const [key, entry] of moved) this.entries.set(target + key.slice(source.length), entry)
  }
}
