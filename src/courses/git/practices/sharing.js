// Practices that use the simulated server. `teammate` is a command of the practice terminal:
// someone else pushes a commit to main on the server.
import { contains, CONTROLS, featureBranches, GAME } from './helpers.js'

const FILES = { 'game-design.txt': GAME, 'controls.txt': CONTROLS }
const START = ['git add .', 'git commit -m "Add game concept"']

const isByTeammate = (git, hash) => git.getCommit(hash)?.author.startsWith('Teammate') ?? false
const hasServerMain = (git, hash) => Boolean(git.server.main) && git.isAncestor(git.server.main, hash)
const isShared = (git, branch) => git.server[branch] !== undefined && git.server[branch] === git.branches[branch]
const commitsAfterMain = (git, branch) => {
  const onMain = new Set(git.reachable([git.server.main]).map(commit => commit.hash))
  return git.reachable([git.server[branch]]).filter(commit => !onMain.has(commit.hash)).length
}

export default {
  'remotes': {
    files: FILES,
    setup: START,
    goals: [
      {
        text: 'Your commit is only on this computer. Send main to the server.',
        hint: 'git remote -v shows the server this repository knows, called origin. git push -u origin main sends the branch there.',
        done: git => isShared(git, 'main'),
      },
      {
        text: 'Type teammate, so that someone else pushes a commit. Then download it without changing your files.',
        hint: 'git fetch. Run git status afterwards: it says how far your branch is behind.',
        done: git => isByTeammate(git, git.remoteBranches['origin/main']) && !hasServerMain(git, git.branches.main),
      },
      {
        text: 'See what your teammate wrote, then bring it into your main.',
        hint: 'git log origin/main shows their commit. git merge origin/main, or git pull, adds it to your branch.',
        done: git => isByTeammate(git, git.server.main) && hasServerMain(git, git.branches.main),
      },
      {
        text: 'Make a branch with one commit and send the branch to the server.',
        hint: 'A plain git push refuses the first time, and prints the command that links the new branch to the server.',
        done: git => featureBranches(git).some(branch => isShared(git, branch) && !contains(git, 'main', branch)),
      },
    ],
    solution: [
      ['git remote -v', 'git push -u origin main'],
      ['teammate', 'git fetch', 'git status'],
      ['git log origin/main', 'git merge origin/main'],
      ['git switch -c sound', 'echo "Sound: wind" >> game-design.txt', 'git commit -am "Add sound"', 'git push -u origin sound'],
    ],
  },

  'teamwork': {
    files: FILES,
    setup: [...START, 'git push', 'git switch -c save-system', 'echo "Save: at every campfire" > saving.txt', 'git add saving.txt', 'git commit -m "Plan the save system"', 'teammate'],
    goals: [
      {
        text: 'You are on save-system, and the work is ready to show. Push the branch to the server.',
        hint: 'git push -u origin save-system. On GitHub you could now open a pull request from it.',
        done: git => isShared(git, 'save-system'),
      },
      {
        text: 'Meanwhile a teammate\'s work was merged into main on the server. Bring your own main up to date.',
        hint: 'git switch main, then git pull.',
        done: git => git.branches.main === git.server.main && isByTeammate(git, git.branches.main),
      },
      {
        text: 'Bring the new main into save-system, so that any conflict is solved on your branch and not on main.',
        hint: 'Switch back to save-system, then merge main into it.',
        done: git => contains(git, 'save-system', 'main') && git.branches['save-system'] !== git.branches.main,
      },
      {
        text: 'Push save-system again. The pull request now shows your work on top of the latest main.',
        hint: 'The branch is linked to the server already, so git push is enough.',
        done: git => isShared(git, 'save-system') && hasServerMain(git, git.server['save-system']),
      },
    ],
    solution: [
      ['git push -u origin save-system'],
      ['git switch main', 'git pull'],
      ['git switch save-system', 'git merge main'],
      ['git push', 'git log --oneline --graph --all'],
    ],
  },

  'fetch-pull-push': {
    files: FILES,
    setup: [...START, 'git push', 'teammate', 'echo "Menu: tab" >> controls.txt', 'git commit -am "Add menu key"'],
    goals: [
      {
        text: 'You have a commit to send, but a teammate pushed first. Try git push and read why it is refused. Then fetch, so that you can see what is new.',
        hint: 'git fetch updates origin/main. Your own main and your files stay as they are.',
        done: git => isByTeammate(git, git.remoteBranches['origin/main']) && !hasServerMain(git, git.branches.main),
      },
      {
        text: 'Join your teammate\'s commit with yours.',
        hint: 'git log origin/main shows what you are about to add. Then git merge origin/main.',
        done: git => hasServerMain(git, git.branches.main) && git.branches.main !== git.server.main,
      },
      {
        text: 'Push again. This time the server accepts it.',
        hint: 'The server only takes a push that contains every commit it already has. Yours now does.',
        done: git => isShared(git, 'main'),
      },
      {
        text: 'Type teammate, then commit a change of your own. Get both onto the server, this time without a merge commit: your commit directly after your teammate\'s.',
        hint: 'git pull --rebase puts your commit on top of what it downloads. Then push.',
        done: git => {
          const top = git.getCommit(git.server.main)
          return isShared(git, 'main') && !top.mergeParent && !isByTeammate(git, git.server.main) && isByTeammate(git, top.parent)
        },
      },
    ],
    solution: [
      [{ command: 'git push', fails: true }, 'git fetch'],
      ['git log --oneline origin/main', 'git merge origin/main'],
      ['git push'],
      ['teammate', 'echo "Map: M" >> controls.txt', 'git commit -am "Add map key"', 'git pull --rebase', 'git push', 'git log --oneline --graph'],
    ],
  },

  'pull-request': {
    files: FILES,
    setup: [...START, 'git push'],
    goals: [
      {
        text: 'Make a branch called feature/score-system, commit a scoring rule on it, and push the branch.',
        hint: 'git switch -c, then change a file and commit, then git push -u origin feature/score-system.',
        done: git => isShared(git, 'feature/score-system') && commitsAfterMain(git, 'feature/score-system') > 0,
      },
      {
        text: 'Your pull request is open, and a reviewer asks: "How many points does a key give?" Answer with a second commit on the same branch, and push it.',
        hint: 'A pull request shows a branch, not a commit. Commit on the branch and push: the request updates itself.',
        done: git => isShared(git, 'feature/score-system') && commitsAfterMain(git, 'feature/score-system') > 1,
      },
      {
        text: 'The request is approved. GitHub has a button for the next step; here you do it yourself: merge the branch into main and push main.',
        hint: 'Switch to main, merge feature/score-system, then git push.',
        done: git => isShared(git, 'main') && contains(git, 'main', 'feature/score-system'),
      },
      {
        text: 'Clean up: delete your local branch.',
        hint: 'git branch -d is safe here, because main now has the commits.',
        done: git => git.branches['feature/score-system'] === undefined && isShared(git, 'main'),
      },
    ],
    solution: [
      ['git switch -c feature/score-system', 'echo "Gold: 10 points" > score.txt', 'git add score.txt', 'git commit -m "Add score for gold"', 'git push -u origin feature/score-system'],
      ['echo "Key: 50 points" >> score.txt', 'git commit -am "Add score for keys"', 'git push'],
      ['git switch main', 'git merge feature/score-system', 'git push'],
      ['git branch -d feature/score-system'],
    ],
  },
}
