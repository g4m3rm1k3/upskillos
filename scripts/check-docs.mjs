#!/usr/bin/env node
// Checks that the contributor docs only point at things that exist:
//   - links to local files (and to headings in Markdown files)
//   - repository paths written in backticks, such as `src/courses/courseLoader.js`
//   - `npm run <script>` commands (must be in package.json) and `node <file>` commands
//
// Usage: node scripts/check-docs.mjs [file.md ...]   (default: the contributor docs below)
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const rel = p => relative(root, p).split('\\').join('/')
const DEFAULT_DOCS = ['README.md', 'AGENTS.md', 'ARCHITECTURE.md', 'CONTRIBUTING.md', 'NOTICE.md', 'SECURITY.md', 'CODE_OF_CONDUCT.md', 'CHANGELOG.md', 'desktop/README.md', 'docs/README.md', 'docs/contributor-experience-and-lms-roadmap.md', ...['docs/about', 'docs/contributing', 'docs/guides'].flatMap(dir => readdirSync(join(root, dir)).filter(f => f.endsWith('.md')).map(f => `${dir}/${f}`))]
const files = process.argv.slice(2).length ? process.argv.slice(2) : DEFAULT_DOCS

const scripts = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts ?? {}
// Folders and files a backticked path must start with to be treated as a repository path.
const REPO_PATH = /^(src|scripts|docs|public|desktop|backend|packages|\.github)\/|^(AGENTS|CONTRIBUTING|ARCHITECTURE|README|SECURITY|CODE_OF_CONDUCT)\.md$|^(package\.json|index\.html|vite\.config\.js|tsconfig\.json)$/
// Placeholders such as <course> or <N>, globs and elisions are descriptions, not paths.
const PLACEHOLDER = /[<>*…]|\.\.\.|\{/
// Paths the docs name on purpose to say they no longer exist.
const REMOVED = new Set(['src/content/', 'src/content'])
// Gitignored paths are generated (by npm run dev / build), so they are
// missing on a fresh checkout, which is where CI runs this check.
const isGenerated = path => {
  try { execFileSync('git', ['check-ignore', '-q', path], { cwd: root, stdio: 'ignore' }); return true } catch { return false }
}

// GitHub's heading anchors: lowercase, punctuation removed, spaces to hyphens.
const slug = heading => heading.trim().toLowerCase().replace(/[`*_]/g, '').replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-')
const anchorsOf = text => new Set([...text.matchAll(/^#{1,6}\s+(.+)$/gm)].map(m => slug(m[1])))

const problems = []
for (const file of files) {
  const abs = join(root, file)
  if (!existsSync(abs)) { problems.push(`${file}: file not found`); continue }
  const text = readFileSync(abs, 'utf8')
  const lineOf = index => text.slice(0, index).split('\n').length
  const report = (index, msg) => problems.push(`${file}:${lineOf(index)}: ${msg}`)

  // Links: [text](target)
  for (const m of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
    const target = m[1]
    if (/^(https?:|mailto:)/.test(target)) continue
    const [pathPart, anchor] = target.split('#')
    const targetFile = pathPart ? resolve(dirname(abs), decodeURIComponent(pathPart)) : abs
    if (!existsSync(targetFile)) { report(m.index, `link to missing file: ${target}`); continue }
    if (anchor && targetFile.endsWith('.md') && !anchorsOf(readFileSync(targetFile, 'utf8')).has(anchor)) report(m.index, `link to missing heading: ${target}`)
  }

  // Inline code: repository paths and commands
  for (const m of text.matchAll(/`([^`\n]+)`/g)) {
    const code = m[1].trim()
    const pathCandidate = code.replace(/\/$/, '')
    if (REPO_PATH.test(code) && !PLACEHOLDER.test(code) && !REMOVED.has(code) && !/\s/.test(code) && !existsSync(join(root, pathCandidate)) && !isGenerated(code)) report(m.index, `path does not exist: ${code}`)
  }

  // Commands anywhere (inline code or code blocks)
  for (const m of text.matchAll(/\bnpm run ([\w:.-]+)/g)) {
    if (!(m[1] in scripts)) report(m.index, `npm script not in package.json: npm run ${m[1]}`)
  }
  for (const m of text.matchAll(/\bnode ((?:scripts|src)\/[\w./-]+\.(?:m?js|cjs))/g)) {
    if (!existsSync(join(root, m[1]))) report(m.index, `script does not exist: node ${m[1]}`)
  }
}

// Entries at the top of docs/ that `git ls-files <args>` reports.
const topLevelDocs = (...args) => {
  const listed = execFileSync('git', ['ls-files', '-z', ...args, 'docs'], { cwd: root, encoding: 'utf8' })
  return new Set(listed.split('\0').filter(Boolean).map(path => path.split('/')[1]))
}

// The docs index must list every tracked entry at the top of docs/ (a folder may be
// listed through a file inside it, such as cleanup/README.md). A draft that isn't in
// Git yet is only a warning: it becomes an error once it is added. Ignored files
// (build output left in an old folder) are not reported.
const warnings = []
if (files.includes('docs/README.md')) {
  const index = readFileSync(join(root, 'docs/README.md'), 'utf8')
  const linked = new Set([...index.matchAll(/\]\(([^)#\s]+)/g)].map(m => decodeURIComponent(m[1]).split('/')[0]))
  const tracked = topLevelDocs('--cached')
  for (const entry of topLevelDocs('--cached', '--others', '--exclude-standard')) {
    if (entry === 'README.md' || linked.has(entry)) continue
    if (tracked.has(entry)) problems.push(`docs/README.md: not listed in the docs index: docs/${entry}`)
    else warnings.push(`docs/${entry} is not in Git yet; list it in docs/README.md when you add it`)
  }
}

// Documents directly inside a docs/ folder should be in the index too. Only a warning: plans and
// status pages are often written before they are worth listing. History and generated files are
// reached through their folder.
if (files.includes('docs/README.md')) {
  const index = readFileSync(join(root, 'docs/README.md'), 'utf8')
  const listed = execFileSync('git', ['ls-files', '-z', '--cached', 'docs'], { cwd: root, encoding: 'utf8' }).split('\0')
  for (const path of listed) {
    const inFolder = path.match(/^docs\/((about|audits|contributing|guides|plans|standards|status)\/[^/]+\.md)$/)?.[1]
    if (inFolder && existsSync(join(root, path)) && !index.includes(`](${inFolder})`)) warnings.push(`${path} is not listed in docs/README.md`)
  }
}

for (const warning of warnings) console.warn(`! ${warning}`)

if (problems.length) {
  console.error(`✗ ${problems.length} problem(s) in the contributor docs:`)
  for (const p of problems) console.error(`  ${p}`)
  process.exit(1)
}
console.log(`✓ Contributor docs checked: ${files.length} file(s), links, paths and commands all exist.`)
