// Practices for the tools around commits: stash, tags, .gitignore, searching and Git's objects.
import { committed, commitTitled, CONTROLS, GAME, titles } from './helpers.js'

const FILES = { 'game-design.txt': GAME, 'controls.txt': CONTROLS }
const START = ['git add .', 'git commit -m "Add game concept"']

export default {
  'stashing': {
    files: { ...FILES, 'controls.txt': CONTROLS.replace('Move', 'Mvoe') },
    setup: [
      ...START,
      'git switch -c feature/shop',
      'echo "Shop: sells potions" >> game-design.txt',
      'git commit -am "Plan the shop"',
      'echo "Shopkeeper: a grumpy" >> game-design.txt',
      'echo "ask the team about prices" > notes.txt',
    ],
    goals: [
      {
        text: 'You are in the middle of a sentence in game-design.txt, and an urgent fix comes in. Set the change aside, with a message that says what it is.',
        hint: 'git stash push -m "your message". Run git status before and after.',
        done: git => git.isClean && git.stashes.some(stash => !stash.message.startsWith('WIP on')),
      },
      {
        text: 'On main, controls.txt says "Mvoe". Correct it there and commit.',
        hint: 'git switch main works now that nothing is in the way. Change the file in the VS Code panel, or write it again with echo.',
        done: git => /^Move/m.test(committed(git, 'controls.txt', git.branches.main)),
      },
      {
        text: 'Go back to feature/shop and take your unfinished sentence out of the stash.',
        hint: 'git stash pop puts the change back and removes it from the list.',
        done: git => git.head === 'feature/shop' && !git.stashes.length && git.readFile('game-design.txt').includes('grumpy'),
      },
      {
        text: 'notes.txt was left behind the first time, because Git does not track it. Stash everything, including notes.txt.',
        hint: 'git stash has an option for untracked files: -u.',
        done: git => git.isClean && !git.workingDir.has('notes.txt') && git.stashes.length > 0,
      },
    ],
    solution: [
      ['git stash push -m "Shopkeeper text"', 'git stash list'],
      ['git switch main', 'echo "Move: arrow keys" > controls.txt', 'git commit -am "Fix typo in controls"'],
      ['git switch feature/shop', 'git stash pop'],
      ['git stash -u'],
    ],
  },

  'tags': {
    files: FILES,
    setup: [
      ...START,
      'echo "Combat: turn based" >> game-design.txt',
      'git commit -am "Add combat"',
      'echo "Menu: tab" >> controls.txt',
      'git commit -am "Fix: menu key was missing"',
      'echo "Multiplayer: maybe" >> game-design.txt',
      'git commit -am "Start on multiplayer"',
      'git tag v1.O.0 HEAD~2',
    ],
    goals: [
      {
        text: 'Someone typed the letter O in a tag: v1.O.0. Delete that tag.',
        hint: 'git tag lists the tags. git tag -d <name> deletes one; the commit stays.',
        done: git => !git.tags.has('v1.O.0') && Boolean(commitTitled(git, 'Add combat')),
      },
      {
        text: 'The first release was the commit "Add combat". Give it an annotated tag, v1.0.0.',
        hint: 'git tag -a v1.0.0 <commit> -m "message". Without a commit, the tag would go on the latest one.',
        done: git => Boolean(git.tags.get('v1.0.0')?.message) && git.tags.get('v1.0.0').target === commitTitled(git, 'Add combat').hash,
      },
      {
        text: 'The next commit only fixed a bug, and was released too. Tag it with the version number that says so.',
        hint: 'MAJOR.MINOR.PATCH: a release with nothing but bug fixes raises the last number.',
        done: git => Boolean(git.tags.get('v1.0.1')?.message) && git.tags.get('v1.0.1').target === commitTitled(git, 'Fix: menu key was missing').hash,
      },
      {
        text: 'A player still has v1.0.0 and reports a problem. Start a branch at that release, so that you can work on exactly that code.',
        hint: 'A tag works wherever a commit does: git switch -c <branch> <tag>.',
        done: git => !git.isDetached && git.head !== 'main' && git.tip === git.tags.get('v1.0.0').target,
      },
    ],
    solution: [
      ['git tag', 'git tag -d v1.O.0'],
      ['git log --oneline', 'git tag -a v1.0.0 HEAD~2 -m "First release"'],
      ['git tag -a v1.0.1 HEAD~1 -m "Menu key fixed"'],
      ['git switch -c support/v1.0 v1.0.0'],
    ],
  },

  'gitignore': {
    files: {
      ...FILES,
      '.env': 'API_KEY=abc123',
    },
    setup: [
      ...START,
      'echo "game started" > debug.log',
      'echo "1.0: first release" > changes.log',
      'echo "compiled code" > build/game.js',
    ],
    goals: [
      {
        text: 'git status lists debug.log, changes.log and build/game.js. Write a .gitignore that hides every .log file and the whole build folder.',
        hint: 'One pattern on each line. echo "*.log" > .gitignore starts the file; >> adds the next line. A pattern that ends with / stands for a folder.',
        done: git => git.isIgnored('debug.log') && git.isIgnored('other.log') && git.isIgnored('build/game.js') && !git.isIgnored('game-design.txt'),
      },
      {
        text: 'changes.log is written by hand and belongs in the project. Make an exception for it.',
        hint: 'A line that starts with ! turns an earlier pattern off again. The order matters: the last match decides.',
        done: git => git.isIgnored('debug.log') && !git.isIgnored('changes.log'),
      },
      {
        text: '.env holds a secret key, and it was committed. Make Git stop tracking it and ignore it from now on, but keep the file.',
        hint: 'Adding .env to .gitignore is not enough for a tracked file. git rm --cached .env takes it out of the next commit and leaves it in your folder.',
        done: git => git.isIgnored('.env') && !git.index.has('.env') && git.workingDir.has('.env'),
      },
      {
        text: 'Commit all of this. git status should have nothing left to report.',
        hint: 'git add . now skips what you ignore. Afterwards, git show HEAD~1:.env still prints the key: that is why a key that was ever pushed has to be replaced.',
        done: git => committed(git, '.gitignore') !== undefined && committed(git, '.env') === undefined && committed(git, 'changes.log') !== undefined && git.isClean && !git.status().untracked.length,
      },
    ],
    solution: [
      ['git status', 'echo "*.log" > .gitignore', 'echo "build/" >> .gitignore', 'git status'],
      ['echo "!changes.log" >> .gitignore'],
      ['echo ".env" >> .gitignore', 'git rm --cached .env'],
      ['git add .', 'git commit -m "Ignore logs, builds and secrets"', 'git show HEAD~1:.env'],
    ],
  },

  'searching': {
    files: { ...FILES, 'rules.txt': 'Lives: 3\nArmor halves the damage.', 'map.txt': 'start - hall - library - exit' },
    setup: [
      ...START,
      'echo "Press K to win" >> controls.txt',
      'git commit -am "Update controls"',
      'echo "Lives: 5" > rules.txt',
      'echo "Armor halves the damage." >> rules.txt',
      'git commit -am "Balance the rules"',
      'echo "Music: harp" >> game-design.txt',
      'git commit -am "Add music"',
      'echo "start - hall - library" > map.txt',
      'git commit -am "Tidy the map"',
      'echo "Theme: ice" >> game-design.txt',
      'git commit -am "Add theme"',
      'echo "Traps: spikes" >> game-design.txt',
      'git commit -am "Add traps"',
      'echo "Shield: blocks one hit" >> rules.txt',
      'git commit -am "Add shield"',
    ],
    goals: [
      {
        text: 'A cheat is in the game: "Press K to win". Find the commit that added it, and mark it: git tag cheat <hash>.',
        hint: 'The messages do not say it, so --grep is no use. git log -S "Press K" --oneline finds the commits that added or removed the text.',
        done: git => git.tags.get('cheat')?.target === commitTitled(git, 'Update controls').hash,
      },
      {
        text: 'Who decided on 5 lives? Find the commit that last changed the line "Lives: 5" and tag it lives.',
        hint: 'git blame rules.txt prints, before every line, the hash of the commit that wrote it.',
        done: git => git.tags.get('lives')?.target === commitTitled(git, 'Balance the rules').hash,
      },
      {
        text: 'The map has lost its exit. The first commit still had it. Find the commit that broke it by halving: git bisect. Tag that commit broken.',
        hint: 'git bisect start, git bisect bad, then git bisect good HEAD~7. At each stop, look with cat map.txt and answer good or bad.',
        done: git => git.tags.get('broken')?.target === commitTitled(git, 'Tidy the map').hash,
      },
      {
        text: 'End the search, so that you are back on main.',
        hint: 'git bisect reset takes you to where you were before you started.',
        done: git => !git.bisect && git.head === 'main',
      },
    ],
    solution: [
      ['git log -S "Press K" --oneline', 'git tag cheat HEAD~6'],
      ['git blame rules.txt', 'git tag lives HEAD~5'],
      [
        'git bisect start', 'git bisect bad', 'git bisect good HEAD~7',
        ...Array(3).fill(git => `git bisect ${git.readFile('map.txt').includes('exit') ? 'good' : 'bad'}`),
        'git tag broken main~3',
      ],
      ['git bisect reset'],
    ],
  },

  'internals': {
    files: FILES,
    setup: [
      ...START,
      'echo "Boss: dragon" >> game-design.txt',
      'git commit -am "Add boss"',
      'echo "The final fight, in three rounds" > boss.txt',
      'git add boss.txt',
      'git commit -m "Write the final fight"',
      'git reset --hard HEAD~1',
    ],
    goals: [
      {
        text: 'Read the latest commit as Git stores it. Write the hash of its tree into a file: echo <hash> > tree.txt',
        hint: 'git cat-file -p HEAD prints the commit object. Its first line is the tree.',
        done: git => { const typed = git.readFile('tree.txt').trim(); return typed.length >= 7 && git.getCommit(git.tip).tree.startsWith(typed) },
      },
      {
        text: 'Git names content, not files. Make a second file with exactly the content of controls.txt, stage it, and see that both have the same hash.',
        hint: 'cat controls.txt > copy.txt, then git add copy.txt. git hash-object prints the hash of a file.',
        done: git => [...git.index].some(([path, hash]) => path !== 'controls.txt' && hash === git.index.get('controls.txt')),
      },
      {
        text: 'A reset threw away the commit "Write the final fight". No branch leads to it, but the object is still there. Find its hash, and make a branch called recovered on it.',
        hint: 'git reflog lists every commit HEAD was on. Then git branch recovered <hash>.',
        done: git => Boolean(git.branches.recovered) && committed(git, 'boss.txt', git.branches.recovered) !== undefined && !titles(git).includes('Write the final fight'),
      },
    ],
    solution: [
      ['git cat-file -p HEAD', git => `echo ${git.getCommit(git.tip).tree} > tree.txt`],
      ['cat controls.txt > copy.txt', 'git add copy.txt', 'git hash-object controls.txt', 'git hash-object copy.txt'],
      ['git reflog', 'git branch recovered HEAD@{1}'],
    ],
  },
}
