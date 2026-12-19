// Commands that exchange commits with the server.
import { shortHash } from '../repository'
import { BRANCHES, showMerge } from './branches'
import { fail, line, readOptions, type GitCommand } from './shared'

export const SERVER: Record<string, GitCommand> = {
  remote: { help: 'Show where you push to and fetch from', run: (_git, args) => (args[0] === '-v'
    ? ['fetch', 'push'].map(use => line(`origin\thttps://github.com/you/dungeon-explorer.git (${use})`))
    : args.length ? fail('This practice repository has one remote, origin, which cannot be changed.') : [line('origin')]) },
  fetch: {
    help: 'Download new commits without changing your files',
    run: git => {
      const updates = git.fetch()
      return updates.length ? [line('From https://github.com/you/dungeon-explorer'), ...updates.map(({ name, from, to }) => line(from ? `   ${shortHash(from)}..${shortHash(to)}  ${name} -> origin/${name}` : ` * [new branch]      ${name} -> origin/${name}`))] : []
    },
  },
  pull: {
    help: 'Fetch, then merge into your branch',
    run: (git, args) => {
      const fetched = SERVER.fetch.run(git, []), remote = `origin/${git.head}`
      if (!git.remoteBranches[remote]) return [...fetched, line('There is nothing on the server for this branch yet.', 'gray')]
      return [...fetched, ...(args.includes('--rebase') ? BRANCHES.rebase.run(git, [remote]) : showMerge(git, remote))]
    },
  },
  push: {
    help: 'Upload your commits (-u origin <branch> the first time)',
    run: (git, args) => {
      const { rest, has } = readOptions(args), name = rest[1] ?? git.head
      if (has('--tags') || git.tags.has(name)) return [...(has('--tags') ? git.tags.keys() : [name])].map(tag => line(` * [new tag]         ${tag} -> ${tag}`))
      if (git.isDetached && !rest[1]) fail('fatal: You are not currently on a branch.')
      const setUpstream = has('-u', '--set-upstream'), { from, to } = git.push(name, { setUpstream: setUpstream || Boolean(rest[1]), force: has('-f', '--force', '--force-with-lease') })
      if (from === to) return [line('Everything up-to-date')]
      return [
        line('To https://github.com/you/dungeon-explorer.git'),
        line(from ? `   ${shortHash(from)}..${shortHash(to)}  ${name} -> ${name}` : ` * [new branch]      ${name} -> ${name}`),
        ...(setUpstream ? [line(`branch '${name}' set up to track 'origin/${name}'.`)] : []),
      ]
    },
  },
}
