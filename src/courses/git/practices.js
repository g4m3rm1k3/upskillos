// Hands-on practices for the Git lessons. A lesson names one in its GitTerminal block:
//   props: { practice: 'undoing-changes' }
// `setup` runs when the practice opens. Each goal is checked against the real state of the
// repository after every command, so any way of getting there counts. `solution` is one way;
// practices.test.js runs it to prove that every goal can be reached, and in order.

const committed = (git, path) => git.filesAt(git.tip).get(path)
const titles = git => git.getHistory().map(commit => commit.message.split('\n')[0])

export const PRACTICES = {
  'undoing-changes': {
    files: {
      'game-design.txt': 'Dungeon Explorer\nFind the key, then the exit.',
      'controls.txt': 'Move: arrow keys\nInteract: space',
    },
    setup: [
      'git add .',
      'git commit -m "Add game concept"',
      'echo "Cheat: press K to win" >> controls.txt',
      'git commit -am "Add cheat code"',
      'echo "Health potion: +20" >> game-design.txt',
      'git commit -am "Add potions"',
      'git push',
      'echo "asdfghjkl" > controls.txt',
      'echo "TODO: buy milk" > notes.txt',
      'git add notes.txt',
    ],
    goals: [
      {
        text: 'notes.txt was staged by mistake. Unstage it, but keep the file.',
        hint: 'git status prints the command to unstage a file.',
        done: git => !git.index.has('notes.txt') && git.workingDir.has('notes.txt'),
      },
      {
        text: 'The cat walked over the keyboard and ruined controls.txt. Get the committed version back.',
        hint: 'git restore without --staged replaces the file itself.',
        done: git => git.readFile('controls.txt') === committed(git, 'controls.txt'),
      },
      {
        text: 'The commit "Add cheat code" is already on the server, so teammates have it. Undo it with a new commit.',
        hint: 'Find its hash with git log --oneline, then revert that hash.',
        done: git => titles(git).includes('Revert "Add cheat code"'),
      },
      {
        text: 'Commit any change. Then take that commit back, with the change still staged.',
        hint: 'HEAD~1 is the commit before this one. One of the three kinds of reset moves only the branch.',
        done: git => git.reflog[0]?.note.startsWith('reset') && git.status().staged.length > 0 && titles(git).includes('Revert "Add cheat code"'),
      },
      {
        text: 'Commit it again, throw the commit away with reset --hard, then find it with git reflog and bring it back.',
        hint: 'The reflog lists every commit this branch was on. git reset --hard <hash> works in both directions.',
        done: git => {
          const lost = git.reflog.findIndex(({ hash, note }) => note.startsWith('reset') && hash !== git.tip && git.isAncestor(hash, git.tip))
          return lost > 0 && git.reflog.slice(lost).some(({ hash }) => hash === git.tip)
        },
      },
    ],
    solution: [
      ['git restore --staged notes.txt'],
      ['git restore controls.txt'],
      ['git revert HEAD~1'],
      ['echo "Boss: dragon" >> game-design.txt', 'git commit -am "Add boss"', 'git reset --soft HEAD~1'],
      ['git commit -m "Add boss"', 'git reset --hard HEAD~1', 'git reset --hard HEAD@{1}'],
    ],
  },
}
