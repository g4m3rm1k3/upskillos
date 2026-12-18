// Practices for lessons 1 to 5: making commits and looking at old ones.
import { changedIn, committed, commitTitled, CONTROLS, GAME, titles } from './helpers.js'

export default {
  'first-commits': {
    files: { 'game-design.txt': GAME },
    setup: [],
    goals: [
      {
        text: 'Tell Git to include game-design.txt in the next commit.',
        hint: 'git add takes the name of the file. Run git status before and after to see the difference.',
        done: git => git.index.has('game-design.txt'),
      },
      {
        text: 'Make your first commit, with a message that says what it contains.',
        hint: 'git commit -m "your message here". The quotes keep the words of the message together.',
        done: git => committed(git, 'game-design.txt') !== undefined,
      },
      {
        text: 'Add a line to game-design.txt and commit the new version.',
        hint: 'echo "Boss: dragon" >> game-design.txt adds a line. A changed file has to be added again before you commit.',
        done: git => git.getHistory().length > 1 && changedIn(git).includes('game-design.txt'),
      },
    ],
    solution: [
      ['git add game-design.txt'],
      ['git commit -m "Add game concept"'],
      ['echo "Boss: dragon" >> game-design.txt', 'git add game-design.txt', 'git commit -m "Add boss"'],
    ],
  },

  'restore-points': {
    files: { 'game-design.txt': `${GAME}\nPuzzle room: push blocks to open the door`, 'controls.txt': CONTROLS },
    setup: [
      'git add .',
      'git commit -m "Add game concept"',
      'echo "Dungeon Explorer" > game-design.txt',
      'echo "A short design, to be filled in again." >> game-design.txt',
      'git commit -am "Shorten the design"',
      'rm controls.txt',
    ],
    goals: [
      {
        text: 'controls.txt was deleted by accident. Get it back from the last commit.',
        hint: 'git status shows the deleted file and prints the command that discards the change.',
        done: git => git.readFile('controls.txt') === CONTROLS,
      },
      {
        text: 'The shorter design was a mistake. Get game-design.txt as it was in the commit before that.',
        hint: 'git restore --source=<commit> <file> copies a file out of any commit. HEAD~1 is the commit before the latest.',
        done: git => git.readFile('game-design.txt').includes('Puzzle room'),
      },
      {
        text: 'Commit the restored design. The history should now have three commits: nothing was erased.',
        hint: 'A restored file is an ordinary change: add it, then commit it.',
        done: git => git.getHistory().length === 3 && committed(git, 'game-design.txt').includes('Puzzle room'),
      },
    ],
    solution: [
      ['git restore controls.txt'],
      ['git restore --source=HEAD~1 game-design.txt'],
      ['git add game-design.txt', 'git commit -m "Bring back the full design"'],
    ],
  },

  'three-zones': {
    files: { 'game-design.txt': GAME, 'controls.txt': CONTROLS },
    setup: [
      'git add .',
      'git commit -m "Add game concept"',
      'echo "Treasure room: one chest, two traps" >> game-design.txt',
      'echo "Inventory: I" >> controls.txt',
    ],
    goals: [
      {
        text: 'Both files have changes. Stage only game-design.txt.',
        hint: 'git add . would stage both. Give git add the one file name instead.',
        done: git => git.status().staged.join() === 'game-design.txt',
      },
      {
        text: 'Commit it. controls.txt should still be a change that is waiting.',
        hint: 'git commit -m "..." takes only what is staged. With -am it would take every changed file.',
        done: git => changedIn(git).join() === 'game-design.txt' && git.status().modified.includes('controls.txt'),
      },
      {
        text: 'Commit the change to controls.txt on its own.',
        hint: 'The same two commands as before: git add, then git commit -m.',
        done: git => changedIn(git).join() === 'controls.txt' && git.isClean,
      },
      {
        text: 'Change controls.txt and stage it, then change it once more. git status lists the file twice: explain to yourself why.',
        hint: 'git add copies the file as it is at that moment. An edit you make afterwards is only in your folder.',
        done: git => { const { staged, modified } = git.status(); return staged.includes('controls.txt') && modified.includes('controls.txt') },
      },
    ],
    solution: [
      ['git add game-design.txt'],
      ['git commit -m "Add treasure room"'],
      ['git add controls.txt', 'git commit -m "Add inventory key"'],
      ['echo "Map: M" >> controls.txt', 'git add controls.txt', 'echo "Run: shift" >> controls.txt', 'git status'],
    ],
  },

  'commit-messages': {
    files: { 'game-design.txt': `${GAME}\nNormal difficulty: 5 traps`, 'controls.txt': CONTROLS },
    setup: [
      'git add .',
      'git commit -m "Add game concept"',
      'echo "Inventory: I" >> controls.txt',
      'git commit -am stuff',
      'echo "Hard difficulty: 8 traps, no potions" >> game-design.txt',
    ],
    goals: [
      {
        text: 'The last commit is called "stuff". See what it changed, then give it a proper subject line: a capital letter, no full stop, 50 characters at most.',
        hint: 'git show prints the change. git commit --amend -m "new message" replaces the last commit. Nobody has this commit yet, so that is safe.',
        done: git => titles(git).length === 2 && titles(git)[0] !== 'stuff' && /^[A-Z].{5,48}[^.]$/.test(titles(git)[0]),
      },
      {
        text: 'game-design.txt has a new line. Commit it with a subject and a body that says why hard mode has no potions.',
        hint: 'Use -m twice: git commit -am "Subject" -m "Body". Git puts an empty line between them.',
        done: git => titles(git).length === 3 && /^[A-Z].{5,48}[^.]\n\n.{10,}/.test(git.getCommit(git.tip).message),
      },
    ],
    solution: [
      ['git show', 'git commit --amend -m "Add inventory key"'],
      ['git commit -am "Add hard difficulty" -m "Play testers finished normal mode with potions to spare."', 'git log'],
    ],
  },

  'time-travel': {
    files: { 'game-design.txt': GAME },
    setup: [
      'git add .',
      'git commit -m "Add game concept"',
      'echo "Boss: dragon" >> game-design.txt',
      'git commit -am "Add boss"',
      'echo "The whole game takes place in one room." > game-design.txt',
      'git commit -am "Simplify the design"',
      'echo "Theme: ice" >> game-design.txt',
      'git commit -am "Add theme"',
    ],
    goals: [
      {
        text: 'Visit the first commit of the project and read game-design.txt there.',
        hint: 'git log --oneline lists the hashes, the first commit at the bottom. git checkout <hash> takes you there.',
        done: git => git.isDetached && git.getCommit(git.tip).parent === null,
      },
      {
        text: 'Go back to the present.',
        hint: 'You are not on a branch now. Check out the branch you came from: main.',
        done: git => git.head === 'main',
      },
      {
        text: 'One commit threw away the boss and the rooms. Visit the last commit that still had them.',
        hint: 'git show <hash> prints what a commit removed. The one you want is the parent of the commit that removed it.',
        done: git => git.isDetached && git.tip === commitTitled(git, 'Add boss')?.hash,
      },
      {
        text: 'Start a branch called full-design here, so that you can work on this version.',
        hint: 'git switch -c <name> makes a branch at the commit you are looking at.',
        done: git => git.head === 'full-design' && git.tip === commitTitled(git, 'Add boss')?.hash,
      },
    ],
    solution: [
      ['git log --oneline', 'git checkout HEAD~3', 'cat game-design.txt'],
      ['git checkout main'],
      ['git log --oneline', 'git checkout HEAD~2'],
      ['git switch -c full-design'],
    ],
  },
}
