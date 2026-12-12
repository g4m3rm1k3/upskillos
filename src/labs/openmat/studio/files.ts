// Turning files picked from disk into project files, and choosing the main script.

/** Extensions read as project files. Anything else (images, .slx, .fig) is skipped. */
export const PROJECT_EXTENSIONS = ['.m', '.csv', '.txt', '.dat', '.mat', '.json', '.tsv']

export function isProjectFile(path: string): boolean {
  const p = path.toLowerCase()
  return PROJECT_EXTENSIONS.some(ext => p.endsWith(ext))
}

/** A folder picked in the browser gives paths like 'bracket/lib/f.m': drop the shared top folder. */
export function stripCommonRoot(paths: string[]): Map<string, string> {
  const parts = paths.map(p => p.replace(/\\/g, '/').split('/'))
  const first = parts[0]?.[0]
  const shared = parts.length > 0 && parts.every(ps => ps.length > 1 && ps[0] === first)
  return new Map(paths.map((p, k) => [p, shared ? parts[k].slice(1).join('/') : parts[k].join('/')]))
}

/** A function file starts (after comments and blank lines) with `function`. */
export function isFunctionFile(text: string): boolean {
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (line === '' || line.startsWith('%')) continue
    return /^function\b/.test(line)
  }
  return false
}

/** The script F5 should run: a top-level script (not a function file), preferring main*.m, then run*.m. */
export function guessMain(files: Record<string, string>): string | null {
  const scripts = Object.keys(files).filter(p => p.toLowerCase().endsWith('.m') && !isFunctionFile(files[p]))
  if (scripts.length === 0) return null
  const name = (p: string) => p.split('/').pop()!.toLowerCase()
  const depth = (p: string) => p.split('/').length
  const score = (p: string) => (/^main/.test(name(p)) ? 0 : /^run/.test(name(p)) ? 1 : 2) * 100 + depth(p)
  return [...scripts].sort((a, b) => score(a) - score(b) || a.localeCompare(b))[0]
}

/** Read picked files (from <input type="file" webkitdirectory> or a plain multi-select) into project files. */
export async function readPickedFiles(list: ArrayLike<File>): Promise<Record<string, string>> {
  const picked = Array.from(list).filter(f => isProjectFile(f.name))
  const paths = picked.map(f => (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name)
  const renamed = stripCommonRoot(paths)
  const out: Record<string, string> = {}
  await Promise.all(picked.map(async (f, k) => { out[renamed.get(paths[k])!] = await f.text() }))
  return out
}
