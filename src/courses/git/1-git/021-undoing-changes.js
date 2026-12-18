const lesson = {
  id: "git-0-021",
  slug: "undoing-changes",
  chapter: "git-0",
  order: 21,
  title: "Undoing Changes",
  subtitle: "Which undo command to use, and why it depends on where the mistake is",
  tags: ["git", "restore", "reset", "revert", "reflog", "undo"],
  aliases: ["undo git", "git undo", "git restore", "git reset", "git revert", "git reflog", "discard changes"],

  hook: `You staged the wrong file. You ruined a file and want yesterday's version. You pushed a commit that breaks the game. All three are "undo", and each needs a different command, because the mistake is in a different place. Pick the wrong one and you can lose work, or break your teammates' copies.`,

  mentalModel: [
    "Ask first: where is the mistake? In a file, in the staging area, in a commit only you have, or in a commit others have.",
    "`git restore` fixes files and staging. It never touches commits.",
    "`git reset` moves your branch back to an older commit. Use it only for commits you have not pushed.",
    "`git revert` adds a new commit that does the opposite of an old one. Use it for commits you have pushed.",
    "A commit is hard to lose: `git reflog` lists every commit you were on. An edit you never committed is easy to lose.",
  ],

  intuition: {
    prose: [
      "**A change passes through three places.** You edit a file in your *working folder*. `git add` copies that version into the *staging area*. `git commit` saves the staging area as a *commit*, and your branch moves to it. An undo command copies in the other direction, so the question is always: which place is wrong, and which place still has the version you want?",
      "**`git restore <file>` copies from staging to your folder.** The staged version is the last one you added, or the committed one if you added nothing since. Your edits to that file are replaced. Git never saved them, so nothing can bring them back.",
      "**`git restore --staged <file>` copies from the last commit to staging.** Your folder is not touched. That is why it is safe: it only takes the file out of the next commit, and your edits stay in the file.",
      "**`git reset <commit>` moves the branch.** A branch is only a name that points at a commit. `git reset HEAD~1` points it at the commit before this one, so the last commit is no longer part of the branch. The three kinds differ in how much else they change. `--soft` moves only the branch, so the change from that commit is still staged, ready to commit again. `--mixed`, the default, also resets the staging area, so the change is an ordinary edit in your files. `--hard` also resets your files, so the change is gone from them, along with any edit you had not committed.",
      "**`git revert <commit>` adds instead of removing.** It works out the opposite of that commit (each added line is removed, each removed line comes back) and commits the result. The old commit stays in the history. That matters once you have pushed. Your teammates have the commit too. If you remove it from your branch, your history and theirs no longer match, and the next push is rejected. A revert is an ordinary new commit, so they simply pull it.",
      "**The reflog is your safety net.** After `git reset --hard`, the commit is off the branch, but Git has not deleted it. `git reflog` lists each commit your HEAD was on, newest first. Find the hash, and `git reset --hard <hash>` points the branch back at it. Git clears out commits that nothing points at only after some weeks (30 days by default). Edits you never committed are not in the reflog, so commit before you experiment.",
    ],
    callouts: [
      {
        type: "warning",
        title: "Don't reset a commit you have pushed",
        body: "After a reset, Git rejects your push, because the server has a commit your branch lacks. `git push --force` would make the server drop it too, and everyone who already pulled it is left with a history that no longer matches. Use `git revert`.",
      },
    ],
    visualizations: [
      {
        id: "GitTerminal",
        title: "Undo five mistakes",
        mathBridge:
          "**This repository has five problems. Fix them in order.** Each goal is ticked when the repository is in the right state, however you got there. `git status` and `git log --oneline` show you where you are.\n\nYou can't break anything that matters here: \"Start again\" puts everything back.",
        props: { practice: "undoing-changes", label: "dungeon-explorer" },
      },
      {
        id: "GitKrakenView",
        title: "Graph",
        mathBridge:
          "**Watch the branch name move.** After `git reset`, the name is on an older commit, and the newer commit disappears from the graph because no branch leads to it. After `git revert`, the graph gets one commit longer instead.",
        props: { practice: "undoing-changes", label: "dungeon-explorer" },
      },
    ],
  },

  rigor: {
    prose: [
      "**Why the order of the kinds is soft, mixed, hard.** Each does everything the one before it does, plus one more place: `--soft` sets the branch, `--mixed` sets the branch and the staging area, `--hard` sets the branch, the staging area and the files. Files Git has never tracked are left alone by all three.",
      "**A revert can conflict.** If later commits changed the same lines, Git cannot work out the opposite by itself. It marks the conflict as in a merge. Edit the file, `git add` it, then run `git revert --continue`, or go back with `git revert --abort`.",
      "**The older way to write it.** Before Git 2.23, `git checkout -- <file>` did what `git restore <file>` does, and you will still see it in answers online. It is the same copy from staging to your folder.",
      "**Untracked files need their own command.** `git restore` and `git reset` skip files that were never added. `git clean -n` lists the ones that would be deleted, and `git clean -f` deletes them. There is no undo for that, so always list first.",
    ],
    callouts: [
      {
        type: "definition",
        title: "Which undo?",
        body: "**Bad edit in a file:** `git restore <file>`\n**Wrong file staged:** `git restore --staged <file>`\n**Last commit needs redoing, not pushed:** `git reset --soft HEAD~1`\n**Last commit should not exist, not pushed:** `git reset --hard HEAD~1`\n**Bad commit, pushed:** `git revert <hash>`\n**Reset too far:** `git reflog`, then `git reset --hard <hash>`",
      },
    ],
  },

  examples: [
    {
      title: "Splitting one commit into two",
      body: "You committed two unrelated changes together and have not pushed.\n\n`git reset HEAD~1` — the commit is gone, and both changes are edits again\n`git add controls.txt`\n`git commit -m \"Add pause key\"`\n`git add game-design.txt`\n`git commit -m \"Add hard mode\"`\n\nMixed is the right kind here: with `--soft` both files would still be staged together.",
    },
    {
      title: "Undoing a commit that is already live",
      body: "`git log --oneline` — the bad commit is `abc1234`\n`git revert abc1234` — a new commit, `Revert \"Add cheat code\"`\n`git push`\n\nTeammates pull as usual. The history shows what was added, that it was removed, and when.",
    },
  ],

  assessment: {
    questions: [
      {
        id: "git-0-021-q1",
        type: "choice",
        text: "You edited a file, staged it, then edited it again. What does `git restore <file>` give you?",
        options: [
          "The version from the last commit",
          "The version you staged",
          "The second edit, now unstaged",
          "Nothing changes, because the file is staged",
        ],
        answer: "The version you staged",
      },
      {
        id: "git-0-021-q2",
        type: "choice",
        text: "A commit you pushed yesterday breaks the game, and two teammates have pulled it. What do you do?",
        options: [
          "`git reset --hard HEAD~1`, then `git push --force`",
          "`git revert` the commit, then `git push`",
          "`git restore` the files and tell your teammates to do the same",
          "`git reset --soft HEAD~1`, then commit again",
        ],
        answer: "`git revert` the commit, then `git push`",
      },
      {
        id: "git-0-021-q3",
        type: "choice",
        text: "After `git reset HEAD~1` (no option), where is the change from the commit you took back?",
        options: [
          "Staged, ready to commit",
          "In your files as an edit that is not staged",
          "Only in the reflog",
          "In a new commit that reverses it",
        ],
        answer: "In your files as an edit that is not staged",
      },
      {
        id: "git-0-021-q4",
        type: "choice",
        text: "You ran `git reset --hard HEAD~2`. Which work can `git reflog` help you get back?",
        options: [
          "Only the edits you had not committed",
          "The two commits, but not edits you had not committed",
          "Both the commits and the uncommitted edits",
          "Neither: --hard deletes everything",
        ],
        answer: "The two commits, but not edits you had not committed",
      },
    ],
  },

  quiz: [
    {
      id: 'git-0-021-quiz-1',
      type: 'choice',
      text: 'You want to take back your last commit and divide it into two. It was not pushed. Which command leaves the changes as ordinary, unstaged edits?',
      options: [
        'git reset HEAD~1',
        'git reset --hard HEAD~1',
        'git revert HEAD',
        'git restore .',
      ],
      answer: 'git reset HEAD~1',
      hints: ['You want to keep the edits, and stage them again yourself.'],
      explanation: 'Without an option, reset moves the branch and empties the staging area, and leaves your files alone. Then you stage and commit in two parts. --hard would delete the changes.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-021-quiz-2',
      type: 'choice',
      text: 'The history is A, B, C, and all are pushed. You run git revert on B. What is the history now?',
      options: [
        'A, B, C and a new commit that undoes B',
        'A, C',
        'A',
        'A, C and a new commit',
      ],
      answer: 'A, B, C and a new commit that undoes B',
      hints: ['Does revert remove anything from the history?'],
      explanation: 'revert adds a commit with the opposite change. Nothing is removed, so teammates who have A, B and C can simply pull.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-021-quiz-3',
      type: 'choice',
      text: 'You ran git restore game.txt and lost an hour of edits that you had never staged or committed. Can git reflog bring them back?',
      options: [
        'No, the reflog lists commits, and these edits were never in one',
        'Yes, with HEAD@{1}',
        'Yes, if you are quick',
        'Yes, but only from another branch',
      ],
      answer: 'No, the reflog lists commits, and these edits were never in one',
      hints: ['What does the reflog make a list of?'],
      explanation: 'The reflog records where HEAD has been. Edits that were never added or committed were never stored by Git, so it has nothing to return.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-021-quiz-4',
      type: 'choice',
      text: 'Which pair belongs together?',
      options: [
        'A pushed mistake: git revert. A local mistake: git reset',
        'A pushed mistake: git reset. A local mistake: git revert',
        'Both: git push --force',
        'Both: git restore',
      ],
      answer: 'A pushed mistake: git revert. A local mistake: git reset',
      hints: ['In which case would other people still have the commit you removed?'],
      explanation: 'reset removes commits from a branch, which is fine while only you have them. Once others have them, add a commit that undoes the change.',
      reviewSection: 'intuition',
    },
  ],
};

export default lesson;
