// A project folder opened in CodeLens (desktop app only): its Python files, which one to run,
// and lines typed into CodeLens to run instead. CodeLens never writes to the folder, and a run
// works on a copy of it (interpreter/python/codelens_project.py).

/** The name of the typed lines, in the trace and in the file list. Same as codelens_project.py. */
export const TRY_FILE = '(your code)'

const MAX_FILES = 300
const STORAGE_KEY = 'codelens-projects-v1'
const STARTER = '# Type a few lines that use this project, then press Run. For example:\n# from models.employee import find_by_username\n# print(find_by_username("someone"))\n'

export interface CodeLensProject {
  root: string
  /** Python files: path in the project -> text. */
  files: Record<string, string>
  /** What Run runs: a path in `files`, or TRY_FILE for `code`. */
  entry: string
  code: string
  showImports: boolean
}

interface TreeEntry { rel: string; type: 'dir' | 'file'; children?: TreeEntry[] }

function projectApi(): any {
  return typeof window !== 'undefined' ? (window as any).openCalcDesktop?.project : undefined
}

export function canOpenProjects(): boolean {
  return !!projectApi()?.pick
}

export function pythonFiles(entries: TreeEntry[]): string[] {
  return entries.flatMap(entry => entry.type === 'dir' ? pythonFiles(entry.children ?? []) : entry.rel.endsWith('.py') ? [entry.rel] : [])
}

/** The file a project is started with: main.py or app.py at the top, else the typed lines. */
export function defaultEntry(files: string[]): string {
  return ['main.py', 'app.py', '__main__.py'].find(name => files.includes(name)) ?? TRY_FILE
}

type Saved = Record<string, Pick<CodeLensProject, 'entry' | 'code' | 'showImports'>>

function savedProjects(): Saved {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') ?? {} } catch { return {} }
}

/** Keeps what to run and the typed lines for the next time this folder is opened. */
export function rememberProject({ root, entry, code, showImports }: CodeLensProject): void {
  const { [root]: _old, ...others } = savedProjects()
  const recent = Object.fromEntries(Object.entries(others).slice(-9))
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...recent, [root]: { entry, code, showImports } })) } catch { /* storage may be unavailable */ }
}

/** Asks for a folder and reads its Python files. Neither field is set if the learner cancels. */
export async function pickProject(): Promise<{ project?: CodeLensProject; error?: string }> {
  try {
    const picked = await projectApi().pick('codelens')
    if (!picked?.ok) return picked?.canceled ? {} : { error: picked?.reason ?? 'That folder could not be opened.' }
    const tree = await projectApi().tree('codelens')
    if (!tree?.ok) return { error: tree?.reason ?? 'That folder could not be read.' }
    const names = pythonFiles(tree.entries)
    if (!names.length) return { error: 'That folder has no Python files in it.' }
    if (names.length > MAX_FILES) return { error: `That folder has ${names.length} Python files. Open the folder of one program, not one above it.` }
    const texts = await Promise.all(names.map(name => projectApi().read(name, 'codelens')))
    const files = Object.fromEntries(names.map((name, i) => [name, texts[i]?.ok ? texts[i].content : '']))
    const saved = savedProjects()[picked.root]
    const entry = saved && (saved.entry === TRY_FILE || saved.entry in files) ? saved.entry : defaultEntry(names)
    return { project: { root: picked.root, files, entry, code: saved?.code ?? STARTER, showImports: saved?.showImports ?? false } }
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) }
  }
}
