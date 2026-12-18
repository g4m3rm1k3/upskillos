const lesson = {
  id: "git-0-011",
  slug: "fetch-pull-push",
  chapter: "git-0",
  order: 11,
  title: "Fetch, Pull & Push",
  subtitle: "Syncing with the remote",
  tags: ["git", "fetch", "pull", "push", "sync"],
  aliases: ["git push", "git pull", "git fetch", "sync remote"],

  hook: "Three commands move commits between your computer and the server. `push` sends yours. `fetch` downloads other people's and leaves your work alone. `pull` downloads them and merges them into your branch as well.",

  mentalModel: [
    "`git fetch` downloads updates from the remote but doesn't touch your working files or branches — it's always safe.",
    "`git pull` fetches AND merges (or rebases) into your current branch — it changes your files.",
    "`git push` sends your local commits to the remote — it fails if the remote has commits you don't have locally.",
  ],

  intuition: {
    prose: [
      "**`git fetch`: download without changing your work.** `git fetch origin` downloads the new commits and moves your remote-tracking branches (`origin/main` and so on) to them. Your own branches and your files stay as they are, so you can run it at any time to see what is new.",
      "**`git pull`: fetch + merge.** `git pull` is shorthand for `git fetch` followed by `git merge origin/main` (or the tracked branch). It downloads updates AND integrates them into your current branch. If there are conflicts, they appear exactly as in a normal merge. `git pull --rebase` uses rebase instead of merge for a cleaner linear history.",
      "**`git push`: send your commits.** The server accepts them only if your branch contains every commit that its branch already has. If someone pushed first, it refuses (\"rejected\"), because accepting would lose their commit. Pull, then push again.",
    ],
    callouts: [
      {
        type: "tip",
        title: "Prefer fetch + merge over pull",
        body: "For clarity, many experienced developers run `git fetch` first, inspect with `git log origin/main`, then `git merge origin/main` deliberately. This separates 'seeing what changed' from 'applying it'. `git pull` is fine but hides the intermediate inspection step.",
      },
    ],
    visualizations: [
      {
        id: "GitTerminal",
        title: "A refused push",
        mathBridge:
          "**You committed, and so did a teammate, who pushed first.** Find out why the server refuses your push, and what to do about it.\n\n- `git fetch`: download, change nothing of yours\n- `git log origin/main`: look at what came in\n- `git merge origin/main`: add it to your branch\n- `git pull`: the last two steps after a fetch, in one command\n- `teammate`: someone else pushes another commit",
        props: { practice: "fetch-pull-push", label: "dungeon-explorer" },
      },
      {
        id: "GitWorkspace",
        title: "VS Code panel",
        mathBridge:
          "**Use the panel to make the change for the last goal, if you like.** It is the same repository as in the terminal, so a change made in one shows in the other. To send and download, use the terminal or the buttons above the graph.",
        props: { practice: "fetch-pull-push", label: "dungeon-explorer", showStaging: true, showBranching: true },
      },
      {
        id: "GitKrakenView",
        title: "Graph",
        mathBridge:
          "**Compare the two ways of joining work.** The buttons run the same commands as the terminal. The first time you get a merge commit. After `git pull --rebase` your commit sits directly on top of your teammate's, in one line.",
        props: { practice: "fetch-pull-push", label: "dungeon-explorer" },
      },
    ],
  },

  rigor: {
    prose: [
      "**Push rejection and force push.** If `git push` is rejected because the remote has new commits, you must fetch and integrate those commits first. `git push --force` (or `-f`) overwrites the remote history without merging. This is dangerous on shared branches — it erases teammates' commits. `git push --force-with-lease` is safer: it only force-pushes if no one else has pushed since your last fetch.",
      "**Tracking configuration.** `git push -u origin feature/nav` pushes and sets the upstream tracking. After that, `git push` on that branch knows where to go without specifying. `git branch -vv` shows each branch's tracking relationship and whether it's ahead, behind, or diverged from the remote.",
      "**`git pull --rebase`.** Instead of creating a merge commit, `git pull --rebase` rebases your local commits on top of the remote commits. This keeps history linear. Set it as default: `git config --global pull.rebase true`. If you've pushed the commits being rebased, don't rebase — you'd need to force push.",
    ],
    callouts: [
      {
        type: "warning",
        title: "Never force push to shared branches",
        body: "`git push --force` on `main` or any shared branch rewrites the remote history. Anyone who has fetched those commits will have a diverged repo and will need to manually reconcile. Reserve `--force` for your own feature branches that only you work on.",
      },
    ],
  },

  examples: [
    {
      title: "Safe sync workflow",
      body: "`git fetch origin` — download updates\n`git log origin/main --oneline` — see what's new on remote\n`git merge origin/main` — integrate if everything looks good\n`git push` — send your commits",
    },
    {
      title: "Handling a rejected push",
      body: "`git push` → rejected (remote has new commits)\n`git pull --rebase` — fetch and rebase your commits on top\n`git push` — now succeeds (clean linear history)",
    },
  ],

  assessment: {
    questions: [
      {
        id: "git0-011-q1",
        type: "choice",
        text: "What does `git fetch` do to your working files?",
        options: [
          "Updates them to match the remote",
          "Nothing — it only updates remote-tracking branches",
          "Stages all remote changes for commit",
          "Creates new local branches for each remote branch",
        ],
        answer: "Nothing — it only updates remote-tracking branches",
      },
      {
        id: "git0-011-q2",
        type: "choice",
        text: "Your `git push` is rejected with 'non-fast-forward'. This means:",
        options: [
          "Your local commits have a syntax error",
          "You don't have permission to push",
          "The remote has commits you don't have locally",
          "Your branch is behind by more than 100 commits",
        ],
        answer: "The remote has commits you don't have locally",
      },
      {
        id: "git0-011-q3",
        type: "choice",
        text: "`git pull --rebase` differs from `git pull` because it:",
        options: [
          "Downloads changes faster",
          "Rebases your commits on top of remote commits instead of creating a merge commit",
          "Pulls all branches, not just the current one",
          "Automatically resolves conflicts",
        ],
        answer:
          "Rebases your commits on top of remote commits instead of creating a merge commit",
      },
    ],
  },

  quiz: [
    {
      id: 'git-0-011-quiz-1',
      type: 'choice',
      text: 'You want to look at what teammates did before you take it into your branch. Which commands do that?',
      options: [
        'git fetch, then git log origin/main',
        'git pull, then git log',
        'git push, then git log origin/main',
        'git log origin/main alone',
      ],
      answer: 'git fetch, then git log origin/main',
      hints: ['You need the newest data, and you don\'t want a merge yet.'],
      explanation: 'git fetch downloads and updates origin/main without changing your branch. Without the fetch, origin/main shows what it was the last time you asked the server.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-011-quiz-2',
      type: 'choice',
      text: 'Your push was rejected. You run git fetch and push again. It is rejected again. Why?',
      options: [
        'Your branch still lacks the new commits; fetch does not merge them',
        'The server needs a few minutes',
        'Fetch deleted your commit',
        'You must fetch twice',
      ],
      answer: 'Your branch still lacks the new commits; fetch does not merge them',
      hints: ['Which branch did git fetch change?'],
      explanation: 'The server accepts a push only if your branch contains everything it has. git fetch puts the new commits into origin/main, not into your branch. Merge or rebase first.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-011-quiz-3',
      type: 'choice',
      text: 'You have one unpushed commit, and the server has one new commit. After git pull --rebase, what is the order?',
      options: [
        'The teammate\'s commit, then yours',
        'Yours, then the teammate\'s',
        'Both, then a merge commit',
        'Only yours',
      ],
      answer: 'The teammate\'s commit, then yours',
      hints: ['A rebase moves your commits on top of something. Of what?'],
      explanation: 'A rebase puts your commit on top of what came from the server, with a new hash. A plain git pull would join the two with a merge commit.',
      reviewSection: 'rigor',
    },
    {
      id: 'git-0-011-quiz-4',
      type: 'choice',
      text: 'Which of these may you run at any moment without changing your files or branches?',
      options: [
        'git fetch',
        'git pull',
        'git merge origin/main',
        'git reset --hard origin/main',
      ],
      answer: 'git fetch',
      hints: ['One of them only downloads.'],
      explanation: 'git fetch only updates the remote-tracking branches such as origin/main. The other three change your branch, and the last one also throws away uncommitted edits.',
      reviewSection: 'intuition',
    },
  ],
};

export default lesson;
