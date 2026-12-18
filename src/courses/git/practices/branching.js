// Practices for branches, merges, rebases and team workflows.
import { changedIn, committed, contains, CONTROLS, featureBranches, GAME, hasMarkers, isMerge, titles } from './helpers.js'

const START = ['git add .', 'git commit -m "Add game concept"']
const FILES = { 'game-design.txt': GAME, 'controls.txt': CONTROLS }

export default {
  'parallel-timelines': {
    files: FILES,
    setup: [...START, 'git branch old-idea'],
    goals: [
      {
        text: 'Make a branch called combat and switch to it.',
        hint: 'git switch -c <name> does both at once. git checkout -b <name> is the older way to write it.',
        done: git => git.head === 'combat',
      },
      {
        text: 'Add a line about combat to game-design.txt and commit it on this branch.',
        hint: 'echo "Combat: turn based" >> game-design.txt, then git commit -am "...".',
        done: git => git.head === 'combat' && git.tip !== git.branches.main && changedIn(git).includes('game-design.txt'),
      },
      {
        text: 'A bug report comes in. Go back to main, correct anything in controls.txt, and commit it there.',
        hint: 'git switch main, then change the file and commit. Run cat game-design.txt on main: the combat line is not there.',
        done: git => git.head === 'main' && changedIn(git).includes('controls.txt') && !contains(git, 'main', 'combat') && !contains(git, 'combat', 'main'),
      },
      {
        text: 'The branch old-idea has nothing that main lacks. Delete it.',
        hint: 'git branch -d <name> deletes a branch, and refuses if that would lose commits.',
        done: git => git.branches['old-idea'] === undefined && Boolean(git.branches.combat),
      },
    ],
    solution: [
      ['git switch -c combat'],
      ['echo "Combat: turn based" >> game-design.txt', 'git commit -am "Add combat"'],
      ['git switch main', 'echo "Menu: tab" >> controls.txt', 'git commit -am "Add the missing menu key"'],
      ['git branch -d old-idea', 'git log --oneline --graph --all'],
    ],
  },

  'merging': {
    files: FILES,
    setup: [
      ...START,
      'git switch -c treasure-room',
      'echo "Treasure room: one chest" >> game-design.txt',
      'git commit -am "Add treasure room"',
      'echo "Open chest: E" >> controls.txt',
      'git commit -am "Add a key for chests"',
      'git switch -c boss-room main',
      'echo "The dragon guards the last level." > boss.txt',
      'git add boss.txt',
      'git commit -m "Add boss room"',
      'git switch main',
    ],
    goals: [
      {
        text: 'Merge treasure-room into main. main has no commits of its own yet, so this is a fast-forward.',
        hint: 'Be on the branch that should receive the commits (main), then run git merge with the name of the other one.',
        done: git => git.branches.main === git.branches['treasure-room'],
      },
      {
        text: 'Merge boss-room into main. Now each side has a commit that the other lacks, so Git makes a merge commit.',
        hint: 'The command is the same as before. Look at git log --oneline --graph afterwards.',
        done: git => contains(git, 'main', 'boss-room') && contains(git, 'main', 'treasure-room') && isMerge(git, git.branches.main),
      },
      {
        text: 'Make a branch with one commit, and merge it into main so that the history keeps a merge commit even though a fast-forward is possible.',
        hint: 'git merge --no-ff <branch> means "no fast-forward".',
        done: git => {
          const top = git.getCommit(git.branches.main)
          return Boolean(top.mergeParent) && git.isAncestor(top.parent, top.mergeParent)
        },
      },
      {
        text: 'Delete the merged branches, so that only main is left.',
        hint: 'git branch lists them. git branch -d <name> deletes one; the commits stay, because main leads to them.',
        done: git => featureBranches(git).length === 0,
      },
    ],
    solution: [
      ['git merge treasure-room'],
      ['git merge boss-room', 'git log --oneline --graph'],
      ['git switch -c traps', 'echo "Traps: spikes" >> game-design.txt', 'git commit -am "Add traps"', 'git switch main', 'git merge --no-ff traps'],
      ['git branch -d treasure-room', 'git branch -d boss-room', 'git branch -d traps'],
    ],
  },

  'conflicts': {
    files: { 'game-design.txt': 'Dungeon Explorer\nWin: reach the exit room.', 'controls.txt': CONTROLS },
    setup: [
      ...START,
      'git switch -c boss-fight',
      'echo "Dungeon Explorer" > game-design.txt',
      'echo "Win: defeat the dragon." >> game-design.txt',
      'echo "Attack: A" >> controls.txt',
      'git commit -am "Win by defeating the dragon"',
      'git switch main',
      'echo "Dungeon Explorer" > game-design.txt',
      'echo "Win: collect all three keys." >> game-design.txt',
      'git commit -am "Win by collecting keys"',
    ],
    goals: [
      {
        text: 'Both branches changed the "Win" line. Merge boss-fight into main and see the conflict.',
        hint: 'git merge boss-fight. Then read git status: it says which file needs you and which one merged by itself.',
        done: git => git.operation?.kind === 'merge' && git.unmerged.has('game-design.txt'),
      },
      {
        text: 'You want to ask a teammate first. Give up on this merge, so that everything is as it was.',
        hint: 'git status and the merge itself both name the command: git merge --abort.',
        done: git => !git.operation && git.isClean && !hasMarkers(git.readFile('game-design.txt')),
      },
      {
        text: 'The answer is: the player needs both. Merge again, and edit the file so that the "Win" line asks for the keys and the dragon, with no markers left.',
        hint: 'Edit the file in the VS Code panel, or write it again with echo "..." > game-design.txt and echo "..." >> game-design.txt.',
        done: git => {
          const text = git.readFile('game-design.txt')
          return git.operation?.kind === 'merge' && !hasMarkers(text) && /^Win:.*key/im.test(text) && /^Win:.*dragon/im.test(text)
        },
      },
      {
        text: 'Finish the merge.',
        hint: 'git add tells Git that the file is settled. Then git commit makes the merge commit.',
        done: git => !git.operation && isMerge(git) && !hasMarkers(committed(git, 'game-design.txt')),
      },
    ],
    solution: [
      ['git merge boss-fight'],
      ['git merge --abort'],
      ['git merge boss-fight', 'echo "Dungeon Explorer" > game-design.txt', 'echo "Win: collect all three keys and defeat the dragon." >> game-design.txt'],
      ['git add game-design.txt', 'git commit -m "Merge boss-fight: keys and dragon"'],
    ],
  },

  'rebasing': {
    files: FILES,
    setup: [
      ...START,
      'git switch -c feature/rooms',
      'echo "Ice room: the floor is slippery" > rooms.txt',
      'git add rooms.txt',
      'git commit -m "Add ice room"',
      'echo "Fire room: do not stand still" >> rooms.txt',
      'git commit -am "Add fire room"',
      'git switch -c feature/levels main',
      'echo "Levels: 5" > levels.txt',
      'git add levels.txt',
      'git commit -m "Plan five levels"',
      'git switch main',
      'echo "Menu: tab" >> controls.txt',
      'git commit -am "Add menu key"',
      'echo "Levels: 3" > levels.txt',
      'git add levels.txt',
      'git commit -m "Plan three levels"',
    ],
    goals: [
      {
        text: 'main has moved on since feature/rooms was started. Put the two commits of feature/rooms on top of main.',
        hint: 'Switch to the branch you want to move first, then git rebase main. Compare the hashes in git log --oneline before and after.',
        done: git => contains(git, 'feature/rooms', 'main') && git.reachable([git.branches['feature/rooms']]).every(commit => !commit.mergeParent) && git.branches['feature/rooms'] !== git.branches.main,
      },
      {
        text: 'Merge feature/rooms into main. After the rebase this is a fast-forward, so the history stays one line.',
        hint: 'Switch to main, then merge. Git prints "Fast-forward".',
        done: git => git.branches.main === git.branches['feature/rooms'],
      },
      {
        text: 'Rebase feature/levels onto main. It conflicts, because both sides wrote levels.txt. Settle on 4 levels and finish the rebase.',
        hint: 'After the conflict: echo "Levels: 4" > levels.txt, then git add levels.txt, then git rebase --continue.',
        done: git => !git.operation && contains(git, 'feature/levels', 'main') && committed(git, 'levels.txt', git.branches['feature/levels'])?.trim() === 'Levels: 4' && !isMerge(git, git.branches['feature/levels']),
      },
    ],
    solution: [
      ['git switch feature/rooms', 'git rebase main', 'git log --oneline'],
      ['git switch main', 'git merge feature/rooms'],
      ['git switch feature/levels', { command: 'git rebase main', conflicts: true }, 'echo "Levels: 4" > levels.txt', 'git add levels.txt', 'git rebase --continue'],
    ],
  },

  'interactive-rebase': {
    files: FILES,
    setup: [
      ...START,
      'git switch -c feature/scoring',
      'echo "Gold: 10 points" > score.txt',
      'git add score.txt',
      'git commit -m "Add scoring"',
      'echo "Gem: 50 points" >> score.txt',
      'git commit -am wip',
      'echo "Crown: 500 points" >> score.txt',
      'git commit -am "more wip"',
      'echo "Press K to win" > cheats.txt',
      'git add cheats.txt',
      'git commit -m "Cheat for testing"',
      'echo "Coin: ding.wav" > sounds.txt',
      'git add sounds.txt',
      'git commit -m "Add sond effects"',
    ],
    goals: [
      {
        text: 'Join the two "wip" commits into "Add scoring". All three lines of score.txt have to survive.',
        hint: 'git rebase -i main lists the five commits, oldest first. fixup joins a commit to the one above it and drops its message. Finish with done.',
        done: git => titles(git).includes('Add scoring') && !titles(git).some(title => title.includes('wip')) && ['Gold', 'Gem', 'Crown'].every(word => committed(git, 'score.txt')?.includes(word)),
      },
      {
        text: 'Leave the commit "Cheat for testing" out of the history.',
        hint: 'Open the list again. drop and the number of the commit, then done.',
        done: git => !titles(git).includes('Cheat for testing') && committed(git, 'cheats.txt') === undefined && committed(git, 'sounds.txt') !== undefined,
      },
      {
        text: 'Correct the typo in the message of the last commit: "sond" should be "sound".',
        hint: 'reword, the number of the commit, and the new message in quotes. For the last commit, git commit --amend -m works as well.',
        done: git => /sound/.test(titles(git)[0]) && titles(git).length === 3,
      },
    ],
    solution: [
      ['git rebase -i main', 'fixup 2', 'fixup 3', 'done', 'git log --oneline'],
      ['git rebase -i main', 'drop 2', 'done'],
      ['git rebase -i main', 'reword 2 "Add sound effects"', 'done', 'git log --oneline'],
    ],
  },

  'hotfix': {
    files: { ...FILES, 'settings.txt': 'start health: 0\nstart gold: 10' },
    setup: [
      ...START,
      'git tag -a v2.0.0 -m "Second release"',
      'git switch -c develop',
      'echo "Multiplayer: two players" >> game-design.txt',
      'git commit -am "Start multiplayer"',
    ],
    goals: [
      {
        text: 'Release v2.0.0 starts the player with 0 health. Start a branch hotfix/health from main, not from develop.',
        hint: 'develop has unfinished multiplayer work that must not reach players. Switch to main first, or run git switch -c hotfix/health main.',
        done: git => git.branches['hotfix/health'] !== undefined && git.branches['hotfix/health'] === git.branches.main,
      },
      {
        text: 'On that branch, set the start health in settings.txt to 100 and commit it.',
        hint: 'Write the file again: echo "start health: 100" > settings.txt, then echo "start gold: 10" >> settings.txt.',
        done: git => /start health: 100/.test(committed(git, 'settings.txt', git.branches['hotfix/health'])),
      },
      {
        text: 'Merge the fix into main with a merge commit, and tag it v2.0.1 with a message.',
        hint: 'On main: git merge --no-ff hotfix/health, then git tag -a v2.0.1 -m "...".',
        done: git => isMerge(git, git.branches.main) && contains(git, 'main', 'hotfix/health') && Boolean(git.tags.get('v2.0.1')?.message) && git.tags.get('v2.0.1').target === git.branches.main,
      },
      {
        text: 'develop still has the bug. Merge the fix there too, then delete the hotfix branch.',
        hint: 'Switch to develop and merge hotfix/health. Delete the branch after that, not before.',
        done: git => /start health: 100/.test(committed(git, 'settings.txt', git.branches.develop)) && git.branches['hotfix/health'] === undefined,
      },
    ],
    solution: [
      ['git switch main', 'git switch -c hotfix/health'],
      ['echo "start health: 100" > settings.txt', 'echo "start gold: 10" >> settings.txt', 'git commit -am "Start with full health"'],
      ['git switch main', 'git merge --no-ff hotfix/health', 'git tag -a v2.0.1 -m "Hotfix: start health"'],
      ['git switch develop', 'git merge --no-ff hotfix/health', 'git branch -d hotfix/health', 'git log --oneline --graph --all'],
    ],
  },
}
