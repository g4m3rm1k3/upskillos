// Commands that look inside the repository, and its settings.
import { shortHash, type GitRepository } from '../repository'
import { readable } from './files'
import { fail, isCommitName, line, lines, oneOf, readOptions, type GitCommand } from './shared'
import { treeListing } from './show'

function objectNamed(git: GitRepository, name: string): string {
  if (/^[0-9a-f]{4,40}$/.test(name)) { const found = [...git.objects.keys()].find(hash => hash.startsWith(name)); if (found) return found }
  const treeOf = name.match(/^(.+)\^\{tree\}$/)
  if (treeOf) return git.getCommit(git.resolve(treeOf[1]))!.tree
  const [revision, path] = name.split(':')
  if (path) return git.tree(git.resolve(revision || 'HEAD')).get(path) ?? fail(`fatal: path '${path}' does not exist in '${revision}'`)
  return isCommitName(git, name) ? git.resolve(name) : fail(`fatal: Not a valid object name ${name}`)
}

export const INSIDE: Record<string, GitCommand> = {
  init: { help: 'Create an empty repository', run: () => [line('Reinitialized existing Git repository in .git/', 'green')] },
  config: {
    help: 'Read and change settings (--list; user.name "You"; alias.st status)',
    run: (git, args) => {
      const { rest, has } = readOptions(args), [key, value] = rest
      if (has('--list', '-l')) return [...git.config].map(([name, setting]) => line(`${name}=${setting}`))
      if (has('--unset')) { git.config.delete(oneOf(rest, 'setting').toLowerCase()); return [] }
      const name = oneOf(rest, 'setting (such as user.name)').toLowerCase()
      if (!name.includes('.')) fail(`error: key does not contain a section: ${key}`)
      if (value === undefined) return git.config.has(name) ? [line(git.config.get(name)!)] : []
      git.config.set(name, value)
      return []
    },
  },
  'cat-file': {
    help: 'Look inside an object (-p: its content; -t: its type)',
    run: (git, args) => {
      const { rest, has } = readOptions(args), hash = objectNamed(git, oneOf(rest, 'object')), object = git.objects.get(hash)!
      if (has('-t')) return [line(object.type)]
      if (object.type === 'tree') return treeListing(object.data)
      if (object.type !== 'commit') return lines(object.data as string)
      const { tree, parent, mergeParent, author, timestamp, message } = object.data, time = Math.floor(timestamp / 1000)
      return [line(`tree ${tree}`), ...[parent, mergeParent].filter(Boolean).map(id => line(`parent ${id}`)), line(`author ${author} ${time}`), line(`committer ${author} ${time}`), [], ...lines(message)]
    },
  },
  'ls-tree': { help: 'List the files in a commit', run: (git, args) => treeListing(git.objects.get(git.getCommit(git.resolve(args[0] ?? 'HEAD'))!.tree)!.data as string) },
  'ls-files': { help: 'List the tracked files', run: git => [...git.index.keys()].sort().map(path => line(path)) },
  'rev-parse': { help: 'Show the full hash a name stands for', run: (git, args) => [line(args.includes('--abbrev-ref') ? (git.isDetached ? 'HEAD' : git.head) : args[0] === '--short' ? shortHash(git.resolve(args[1] ?? 'HEAD')) : git.resolve(oneOf(args, 'name')))] },
  'hash-object': { help: 'Show the hash Git would give a file', run: (git, args) => [line(git.hashFile(readable(git, 'hash-object', args.find(arg => !arg.startsWith('-')))))] },
}
