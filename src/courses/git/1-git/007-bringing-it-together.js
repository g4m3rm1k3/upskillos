const lesson = {
  id: "git-0-007",
  slug: "bringing-it-together",
  chapter: "git-0",
  order: 7,
  title: "Merging",
  subtitle: "Combining independent lines of work into one",
  tags: ["git", "merge", "fast-forward", "merge commit", "fundamentals"],
  aliases: ["git merge", "merge branches", "combine branches", "merge commit"],

  hook: "Your feature branch has four commits, and a teammate's fix reached `main` while you worked. Now the two have to come together. Git does that in one of two ways, and you can tell beforehand which one it will be.",

  mentalModel: [
    "Fast-forward: if main hasn't moved since you branched, Git slides main forward to your tip. No new commit, no branching in the graph.",
    "Merge commit: if both branches diverged, Git creates a new commit with two parents — one from each branch. The graph shows a V converging to a point.",
    "You always merge INTO the current branch. `git checkout main` then `git merge feature` brings feature into main — not the other way around.",
  ],

  intuition: {
    prose: [
      "When you merge two branches, Git finds their common ancestor — the last commit they both share. Then it asks: what changed from that ancestor to the tip of each branch? If the two sets of changes don't overlap, Git applies both automatically and succeeds. If they do overlap, you get a conflict (that's the next lesson).",
      "A fast-forward merge happens when one branch is directly ahead of the other — main has no commits your branch doesn't. Git doesn't need to 'combine' anything; it just moves main's pointer forward along the chain your branch already built. No merge commit appears. The history looks like you just kept committing on main the whole time.",
      "A merge commit happens when both branches have unique commits. Git creates a new commit that has two parents — one pointing backward to your branch's last commit, one pointing backward to main's last commit. In the graph, two lanes converge into a single point. A graph shows it as two lines that meet in one dot.",
      "In the practice below, two branches are waiting. Merging the first is a fast-forward, because `main` has not moved. After that, `main` has commits the second branch lacks, so the second merge makes a merge commit. Look at the graph after each.",
    ],
    visualizations: [
      {
        id: "GitTerminal",
        title: "Two kinds of merge",
        mathBridge:
          "**Two branches are ready to merge.** The first merge only moves main forward. The second one needs a merge commit. After each, look at `git log --oneline --graph`.\n\nYou always merge into the branch you are on. `git branch` shows which one that is.",
        props: { practice: "merging", label: "dungeon-explorer" },
      },
      {
        id: "GitWorkspace",
        title: "VS Code panel",
        mathBridge:
          "**The panel lists the other branches, each with a merge button.** It merges that branch into the one you are on, like `git merge <name>`. It is the same repository as in the terminal, so a change made in one shows in the other.",
        props: { practice: "merging", label: "dungeon-explorer", showBranching: true },
      },
      {
        id: "GitKrakenView",
        title: "Graph",
        mathBridge:
          "**A fast-forward adds no dot.** A merge commit is a new dot with two lines going down from it, one to each parent.",
        props: { practice: "merging", label: "dungeon-explorer" },
      },
    ],
  },

  rigor: {
    prose: [
      "**`git merge` always merges INTO the current branch.** You switch to the branch you want to update, then name the source. `git checkout main` then `git merge feature` brings feature's commits into main. The feature branch pointer stays where it is — main's pointer is what moves. People sometimes run the command backward and wonder why their branch didn't update.",
      "**Controlling whether you get a fast-forward.** `git merge --no-ff feature` forces a merge commit even when a fast-forward is possible. Many teams require this for every feature merge so the history shows a clear record of when each feature landed. `git merge --ff-only` does the opposite — fails if a fast-forward isn't possible, used to enforce linear history.",
      "**After a successful merge, the feature branch still exists.** Git doesn't automatically delete it. `git branch -d feature` deletes a fully merged branch. `git branch -D feature` force-deletes even if not merged. The safety check in `-d` is useful — you won't accidentally lose unmerged work. GitHub offers a 'Delete branch' button on the PR page after merging.",
    ],
    callouts: [
      {
        type: "tip",
        title: "Merge direction matters",
        body: "`git merge feature` while on `main` brings feature into main. `git merge main` while on `feature` brings main into feature — a common pattern when your branch falls behind: update your branch with main's latest before opening a PR.",
      },
    ],
  },

  examples: [
    {
      title: "Fast-forward merge",
      language: 'bash',
      code: "# main is at commit A; feature has A → B → C\ngit checkout main   # switch to the branch being merged INTO\ngit merge feature   # fast-forward: main pointer moves to C\n# Output: Fast-forward\n#  game-design.txt | 3 +++\n# 1 file changed",
    },
    {
      title: "Merge commit (diverged branches)",
      language: 'bash',
      code: "# main is at D, feature is at C (both branched from A)\ngit checkout main\ngit merge feature\n# Git opens editor for merge commit message\n# or auto-commits with: 'Merge branch feature'\n# Result: new commit E with parents D and C",
    },
    {
      title: "Update feature branch with latest main",
      language: 'bash',
      code: "# While on feature, bring in changes from main\ngit checkout feature\ngit merge main   # merge main INTO feature\n# Now feature has all of main's recent changes\n# Continue working on feature — no risk of falling behind",
    },
  ],

  assessment: {
    questions: [
      {
        id: "git0-007-q1",
        type: "choice",
        text: "What is a fast-forward merge?",
        options: [
          "A merge that completes in under one second",
          "A merge where main's pointer slides to the tip of the branch because main hasn't diverged",
          "A merge that skips the staging area",
          "A merge that creates a squashed single commit",
        ],
        answer:
          "A merge where main's pointer slides to the tip of the branch because main hasn't diverged",
      },
      {
        id: "git0-007-q2",
        type: "choice",
        text: "You are on `main` and run `git merge feature`. What happens to the `feature` branch pointer?",
        options: [
          "It is deleted automatically",
          "It moves to wherever main was before the merge",
          "Nothing — it stays pointing to the same commit it was on",
          "It moves to the same commit as main",
        ],
        answer: "Nothing — it stays pointing to the same commit it was on",
      },
      {
        id: "git0-007-q3",
        type: "choice",
        text: "How many parents does a merge commit have?",
        options: ["Zero", "One", "Two", "It varies"],
        answer: "Two",
      },
    ],
  },

  quiz: [
    {
      id: 'git-0-007-quiz-1',
      type: 'choice',
      text: 'main has not changed since you started feature. You run git merge feature on main. What does the history look like?',
      options: [
        'One straight line, with no extra commit',
        'Two lines that meet in a merge commit',
        'The commits of feature become one commit',
        'The commits of feature are listed twice',
      ],
      answer: 'One straight line, with no extra commit',
      hints: ['Is there anything on main that feature lacks?'],
      explanation: 'main is an ancestor of feature, so Git only moves the name main forward to the last commit of feature. That is a fast-forward.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-007-quiz-2',
      type: 'choice',
      text: 'You want the changes of main in your branch feature. Which commands do that?',
      options: [
        'git switch feature, then git merge main',
        'git switch main, then git merge feature',
        'git switch main, then git merge main',
        'git branch feature main',
      ],
      answer: 'git switch feature, then git merge main',
      hints: ['Which branch should receive the commits? Be on that one.'],
      explanation: 'A merge goes into the branch you are on. So you switch to the branch that should receive the changes, and name the other one.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-007-quiz-3',
      type: 'choice',
      text: 'Before a merge, main has 5 commits and feature has those 5 and 2 more, but main then gets 1 more commit. How many commits does main have after merging feature?',
      options: [
        '9',
        '8',
        '7',
        '13',
      ],
      answer: '9',
      hints: ['Count main, add what is new from feature, and ask whether a merge commit is made.'],
      explanation: 'main has 5 + 1 = 6, feature brings 2, and since both sides have commits the other lacks, Git adds a merge commit: 6 + 2 + 1 = 9.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-007-quiz-4',
      type: 'choice',
      text: 'Your team wants to see later when each feature was merged, even if a fast-forward was possible. Which option do you use?',
      options: [
        'git merge --no-ff feature',
        'git merge --ff-only feature',
        'git merge --abort',
        'git branch -d feature',
      ],
      answer: 'git merge --no-ff feature',
      hints: ['ff stands for fast-forward.'],
      explanation: '--no-ff makes a merge commit every time. --ff-only does the opposite: it refuses if a fast-forward is not possible.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
