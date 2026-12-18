const lesson = {
  id: "git-0-013",
  slug: "rebasing",
  chapter: "git-0",
  order: 13,
  title: "Rebasing",
  subtitle: "Rewriting history for a cleaner line",
  tags: ["git", "rebase", "linear-history", "base"],
  aliases: ["git rebase", "rebase branch", "linear history"],

  hook: "Two branches have gone different ways. A merge joins them with an extra commit. A rebase instead takes your commits and makes them again on top of the other branch, as if you had started there. The files come out the same, and the history is one straight line.",

  mentalModel: [
    "`git rebase main` moves your branch's commits to start from the current tip of main — as if you'd branched off today instead of a week ago.",
    "Rebase rewrites commit history: every rebased commit gets a new SHA. This is why you must never rebase public/shared branches.",
    "After you rebase a feature branch onto `main`, merging it is a fast-forward: no merge commit.",
  ],

  intuition: {
    prose: [
      "**What rebase does.** You branched off `main` a week ago. Since then, main has had 5 new commits. Your feature branch has 3 commits. `git rebase main` starts at the latest commit of main and makes your 3 commits again on top of it, one by one. Each is a new commit with a new hash, because its parent is another one.",
      "**Rebase or merge.** Both bring the same changes together. They differ in the history they leave. A merge shows that two lines of work ran side by side and where they met. A rebase shows one line, which is easier to read but not how the work happened. Teams choose one and keep to it.",
      "**The golden rule of rebasing.** Never rebase commits that have been pushed to a public/shared branch. If you rebase and force-push, anyone who pulled those original commits now has a diverged history and must do complicated reconciliation. Rebase only commits that are local-only or on a feature branch only you use.",
    ],
    callouts: [
      {
        type: "warning",
        title: "Rebase rewrites hashes",
        body: "A commit's hash is calculated from its content, and the parent's hash is part of that. A commit with a new parent is therefore a new commit, with the same change, message, author and author date. The server still has the old ones, so it refuses a normal push after a rebase. `git push --force-with-lease` replaces them.",
      },
    ],
    visualizations: [
      {
        id: "GitTerminal",
        title: "Move a branch onto main",
        mathBridge:
          "**Two branches were started from an old main.** Move the first one on top of the new main. The second one conflicts on the way.\n\nWhen a rebase stops: edit the file, `git add <file>`, then `git rebase --continue`. `git rebase --abort` puts the branch back.",
        props: { practice: "rebasing", label: "dungeon-explorer" },
      },
      {
        id: "GitWorkspace",
        title: "VS Code panel",
        mathBridge:
          "**Switch branches here to compare their files.** It is the same repository as in the terminal, so a change made in one shows in the other.",
        props: { practice: "rebasing", label: "dungeon-explorer", showStaging: true, showBranching: true },
      },
      {
        id: "GitKrakenView",
        title: "Graph",
        mathBridge:
          "**Look at the graph before and after the first rebase.** Before: feature/rooms leaves main at an old commit. After: it starts where main ends. The moved commits have new hashes, because their parent is different.",
        props: { practice: "rebasing", label: "dungeon-explorer" },
      },
    ],
  },

  rigor: {
    prose: [
      "**Rebase conflicts.** Like merge, rebase can encounter conflicts. But instead of one conflict resolution for the whole merge, rebase may pause at each individual commit that conflicts. Resolve the conflict, `git add` the files, then `git rebase --continue`. If you get stuck: `git rebase --abort` puts everything back.",
      "**`git rebase --onto`.** The advanced form: `git rebase --onto newbase oldbase branch` — replays commits from `oldbase..branch` onto `newbase`. Useful for surgically moving a subset of commits. Example: you accidentally started a feature off an old branch instead of main — `--onto` can fix the base without touching commits on the old branch.",
      "**Rebase and force-with-lease.** After rebasing a branch you've previously pushed, push with `git push --force-with-lease`. This force-pushes but refuses if someone else has pushed since your last fetch (unlike `--force` which blindly overwrites). Only safe if you're the sole author of the branch.",
    ],
    callouts: [
      {
        type: "definition",
        title: "Rebase vs Merge Visually",
        body: "**Before (both):** `main: A - B - C` and `feature: A - B - D - E`\n\n**After merge:** `main: A - B - C - M` (M has parents C and E, D and E still exist)\n\n**After rebase + fast-forward merge:** `main: A - B - C - D' - E'` (D' and E' are new hashes replaying D and E's changes on top of C, perfectly linear)",
      },
    ],
  },

  examples: [
    {
      title: "Rebase feature branch before PR",
      body: "`git switch feature/auth`\n`git fetch origin`\n`git rebase origin/main` — replay commits on top of latest main\n`# resolve any conflicts at each step`\n`git push --force-with-lease` — update the remote branch\nNow when the PR is merged, it's a clean fast-forward.",
    },
    {
      title: "Rebase conflict recovery",
      body: "`git rebase main` → conflict on commit 2 of 4\n`# edit conflicted file`\n`git add conflicted-file.js`\n`git rebase --continue` → moves to next commit\n`# repeat until done or run git rebase --abort to cancel`",
    },
  ],

  assessment: {
    questions: [
      {
        id: "git0-013-q1",
        type: "choice",
        text: "After `git rebase main`, what happens to the rebased commits?",
        options: [
          "They get merged into main immediately",
          "They are deleted and replaced by main's commits",
          "They get new SHA hashes, replayed on top of main's current tip",
          "They stay unchanged but main's pointer moves",
        ],
        answer:
          "They get new SHA hashes, replayed on top of main's current tip",
      },
      {
        id: "git0-013-q2",
        type: "choice",
        text: "The golden rule of rebasing is:",
        options: [
          "Always rebase instead of merge",
          "Never rebase commits that have been pushed to shared/public branches",
          "Only rebase if there are more than 5 commits",
          "Rebase before every `git push`",
        ],
        answer:
          "Never rebase commits that have been pushed to shared/public branches",
      },
      {
        id: "git0-013-q3",
        type: "choice",
        text: "You hit a conflict during rebase. After resolving the conflict files, what's next?",
        options: [
          "`git merge --continue`",
          "`git rebase --resolved`",
          "`git add <files>` then `git rebase --continue`",
          "`git commit` then `git rebase --continue`",
        ],
        answer: "`git add <files>` then `git rebase --continue`",
      },
    ],
  },

  quiz: [
    {
      id: 'git-0-013-quiz-1',
      type: 'choice',
      text: 'Your branch has commits D and E on top of an old main. You rebase onto a main that ends in C. What does the branch contain now?',
      options: [
        'C, then new versions of D and E',
        'D and E, then C',
        'C, D, E and a merge commit',
        'Only C',
      ],
      answer: 'C, then new versions of D and E',
      hints: ['Where do the repeated commits start from?'],
      explanation: 'Git starts at C and makes D and E again, one by one. They are new commits with new hashes, because their parents are others.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-013-quiz-2',
      type: 'choice',
      text: 'Which of these branches may you rebase without asking anyone?',
      options: [
        'A branch that exists only on your computer',
        'main',
        'A branch two teammates have pulled',
        'The develop branch of the team',
      ],
      answer: 'A branch that exists only on your computer',
      hints: ['Who else has the commits that will be replaced?'],
      explanation: 'A rebase replaces commits. Whoever has the old ones ends up with two versions of the same work. If nobody has them, nobody is affected.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-013-quiz-3',
      type: 'choice',
      text: 'You rebased a branch that you had pushed earlier. Now git push is refused. Why?',
      options: [
        'The server has the old commits, which your branch no longer contains',
        'A rebase locks the branch',
        'You forgot to commit',
        'The server does not allow rebased commits',
      ],
      answer: 'The server has the old commits, which your branch no longer contains',
      hints: ['Compare the commits on the server with those on your branch.'],
      explanation: 'The server takes a push only if nothing would be lost. Your branch has new commits in place of the old ones. On a branch of your own, git push --force-with-lease replaces them.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-013-quiz-4',
      type: 'choice',
      text: 'A rebase of four commits stops at the second with a conflict. You fix the file and stage it. What is next?',
      options: [
        'git rebase --continue',
        'git commit, then git merge',
        'git rebase main again',
        'git push',
      ],
      answer: 'git rebase --continue',
      hints: ['Git is waiting in the middle of its list.'],
      explanation: 'Git finishes the second commit and goes on with the third, which may stop again. git rebase --abort would put the branch back as it was.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
