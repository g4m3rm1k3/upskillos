const lesson = {
  id: "git-0-010",
  slug: "working-as-a-team",
  chapter: "git-0",
  order: 10,
  title: "The Collaboration Workflow",
  subtitle: "How real teams use Git together",
  tags: [
    "git",
    "collaboration",
    "pull request",
    "feature branch",
    "workflow",
    "open source",
  ],
  aliases: [
    "pull request",
    "PR",
    "feature branch workflow",
    "code review",
    "fork",
    "contribute",
  ],

  hook: "A teammate opens a pull request: three changed files, two commits, and a description of what they built and why. You read it and ask about one case they missed. They push a fix, you approve, and the branch is merged into `main`. Most teams work in this way, and this lesson shows the Git behind it.",

  mentalModel: [
    "`main` is always deployable. Nobody pushes directly to it. All work happens on branches; finished, reviewed work merges in via pull request.",
    "A pull request is not a Git command — it's a GitHub/GitLab feature. It's a proposal to merge a branch, shown as a web page with the diff, comments, and CI results visible to the whole team.",
    "Keep branches short-lived and PRs small. A PR touching 5 files ships today. A PR touching 50 files ships when everyone finally gets around to reading it.",
  ],

  intuition: {
    prose: [
      "The feature branch workflow has one rule everything else depends on: `main` is always in a working state. If broken code lands on `main`, every teammate's next `git pull` brings the problem home. The pull request gate — review, CI tests, approval before merge — is what makes this rule actually hold up under real team conditions.",
      "The lifecycle of a feature in practice: branch from main (`git checkout -b add-save-system`), work and commit freely, push the branch to share it (`git push -u origin add-save-system`), open a pull request on GitHub pointing that branch at main. Teammates read the diff, leave code review comments. You push new commits to address feedback — the PR updates automatically. Once approved, merge on GitHub. Delete the feature branch. Pull main locally to get the merged result. Start the next branch.",
      "While your feature branch is open, main keeps moving — other PRs merge, other fixes land. After a few days your branch can be a dozen commits behind. The fix before opening your PR: `git checkout main && git pull && git checkout add-save-system && git merge main`. You bring main's latest into your branch, resolve any conflicts there, and push. Now your PR merges cleanly.",
      "In the practice below you have a finished branch, and a teammate's work has reached `main` since you started. You push your branch, update your `main`, bring it into your branch, and push again.",
    ],
    visualizations: [
      {
        id: "GitTerminal",
        title: "Keep your branch up to date",
        mathBridge:
          "**You have a finished branch, and main has moved on without you.** Share your branch, then bring the new main into it, as you would before a teammate reviews it.\n\nReviewing and approving happen on a website such as GitHub, so those steps are not in the terminal.",
        props: { practice: "teamwork", label: "dungeon-explorer" },
      },
      {
        id: "GitWorkspace",
        title: "VS Code panel",
        mathBridge:
          "**Your branches, and the files on the one you are in.** It is the same repository as in the terminal, so a change made in one shows in the other.",
        props: { practice: "teamwork", label: "dungeon-explorer", showStaging: true, showBranching: true },
      },
      {
        id: "GitKrakenView",
        title: "Graph",
        mathBridge:
          "**The last merge shows as a dot with two parents.** One line goes to your own work, the other to the work that reached main in the meantime.",
        props: { practice: "teamwork", label: "dungeon-explorer" },
      },
    ],
  },

  rigor: {
    prose: [
      "**Forking for open source.** When contributing to a project you don't own, you can't push branches to their repository. Instead, fork it — GitHub creates a full copy in your account. Clone your fork, make a branch, push to your fork, open a PR from your fork's branch into the original project's `main`. When the original project gets updates you want, add it as a second remote: `git remote add upstream https://github.com/ORIGINAL/project.git`. Then `git fetch upstream && git merge upstream/main` to update your fork.",
      "**`git rebase` as an alternative to merge for branch updates.** Some teams use `git rebase main` instead of `git merge main` when updating a feature branch. Rebase replays your commits on top of the latest main, one by one, producing a linear history with no merge commits. The result reads like you wrote your feature after all of main's recent changes, even though you did it in parallel. Trade-off: rebase rewrites commit hashes, so it's only safe on branches nobody else is pushing to.",
      "**Branch protection rules enforce the workflow.** On GitHub, teams configure protection for `main`: require at least one review approval before merging, require all CI checks to pass, prevent direct pushes even from admins. These rules are platform features, not Git features — but they're what makes the 'main is always deployable' rule actually hold under team conditions. Setting them up takes five minutes in the repository Settings → Branches page.",
    ],
    callouts: [
      {
        type: "tip",
        title: "Small PRs ship faster and get better reviews",
        body: "A PR touching 5 files gets a real, thoughtful review. A PR touching 50 files gets 'LGTM' after a 30-second skim. If your feature is large, break it into multiple PRs that each do one coherent thing — build the data model, then the API, then the UI. Each merges independently and ships sooner.",
      },
    ],
  },

  examples: [
    {
      title: "Complete feature branch workflow",
      language: 'bash',
      code: "# Start from the latest main\ngit switch main\ngit pull\n\n# Make a branch\ngit switch -c add-inventory-system\n\n# Work and commit\ngit add inventory.js\ngit commit -m 'Add inventory'\n# ... change inventory.js ...\ngit commit -am 'Pick up items'\n\n# Push the branch, as a backup and for the pull request\ngit push -u origin add-inventory-system\n\n# (Open the pull request on GitHub; it is reviewed and approved)\n\n# After it was merged on GitHub:\ngit switch main\ngit pull                             # download the merged commits\ngit branch -d add-inventory-system   # delete the local branch",
    },
    {
      title: "Keep your branch up to date with main",
      language: 'bash',
      code: "# While working on your branch, main moved forward\ngit checkout main\ngit pull                    # get latest main\ngit checkout add-inventory-system\ngit merge main              # bring main's changes into your branch\n# Resolve any conflicts, then push\ngit push",
    },
    {
      title: "Contributing to open source (fork workflow)",
      language: 'bash',
      code: "# 1. Fork the repo on GitHub (click Fork button)\n\n# 2. Clone your fork\ngit clone https://github.com/YOU/project.git\ncd project\n\n# 3. Add original as 'upstream' remote\ngit remote add upstream https://github.com/ORIGINAL/project.git\n\n# 4. Create a feature branch from upstream main\ngit fetch upstream\ngit checkout -b fix-typo upstream/main\n\n# 5. Make changes, commit, push to YOUR fork\ngit push -u origin fix-typo\n\n# 6. Open PR from your fork's branch → original/main on GitHub",
    },
  ],

  assessment: {
    questions: [
      {
        id: "git0-010-q1",
        type: "choice",
        text: "In the feature branch workflow, why does nobody commit directly to `main`?",
        options: [
          "Git technically prevents it with a lock",
          "main is reserved for the team lead only",
          "main should always be deployable, and direct commits skip review and testing",
          "Committing to main is slower than committing to a branch",
        ],
        answer:
          "main should always be deployable, and direct commits skip review and testing",
      },
      {
        id: "git0-010-q2",
        type: "choice",
        text: "What is the difference between `git fetch` and `git pull`?",
        options: [
          "fetch downloads commits but doesn't merge them; pull downloads and merges",
          "fetch is for remotes; pull is for local branches",
          "fetch merges immediately; pull asks for confirmation first",
          "There is no difference — they are aliases for each other",
        ],
        answer:
          "fetch downloads commits but doesn't merge them; pull downloads and merges",
      },
      {
        id: "git0-010-q3",
        type: "choice",
        text: "What is a fork?",
        options: [
          "A branch that has been deleted on the remote",
          "A copy of the entire repository in your own GitHub account",
          "A merge commit with three or more parents",
          "A Git command for splitting history",
        ],
        answer: "A copy of the entire repository in your own GitHub account",
      },
    ],
  },

  quiz: [
    {
      id: 'git-0-010-quiz-1',
      type: 'choice',
      text: 'Your pull request is open, and a reviewer asks for a change. What do you do in Git?',
      options: [
        'Commit the change on the same branch and push',
        'Open a second pull request',
        'Commit the change on main',
        'Close the request and start again',
      ],
      answer: 'Commit the change on the same branch and push',
      hints: ['What does a pull request point at: a commit or a branch?'],
      explanation: 'A pull request compares two branches, not two fixed commits. New commits that you push to the branch appear in it.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-010-quiz-2',
      type: 'choice',
      text: 'Your branch is ten commits behind main. Why merge main into your branch before asking for review?',
      options: [
        'So that conflicts are solved and tested on your branch, not on main',
        'Because a branch may not be older than a week',
        'So that your commits get new hashes',
        'Because Git refuses to push an older branch',
      ],
      answer: 'So that conflicts are solved and tested on your branch, not on main',
      hints: ['Where would you rather find out that the two do not fit together?'],
      explanation: 'If both changed the same lines, somebody has to settle it. On your branch you can do that and run the tests before anyone else is affected.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-010-quiz-3',
      type: 'choice',
      text: 'You want to fix a typo in an open-source project where you have no write access. What is the usual way?',
      options: [
        'Fork it, push a branch to your fork, open a pull request from there',
        'Clone it and push to its main',
        'Send the maintainers a zip file',
        'Ask for the maintainer\'s password',
      ],
      answer: 'Fork it, push a branch to your fork, open a pull request from there',
      hints: ['You need a copy on the server to which you are allowed to push.'],
      explanation: 'A fork is a copy under your own account, where you may push. The pull request then asks the original project to take the branch over.',
      reviewSection: 'rigor',
    },
    {
      id: 'git-0-010-quiz-4',
      type: 'choice',
      text: 'Your pull request was merged on GitHub. You switch to main on your computer, and the change is not there. Why?',
      options: [
        'Your local main has not been updated; run git pull',
        'The merge failed',
        'You have to merge your branch again',
        'GitHub keeps merged changes to itself',
      ],
      answer: 'Your local main has not been updated; run git pull',
      hints: ['On which computer did the merge take place?'],
      explanation: 'The merge happened on the server. Your own main is a separate branch that moves only when you pull.',
      reviewSection: 'intuition',
    },
  ],
};

export default lesson;
