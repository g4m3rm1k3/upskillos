const lesson = {
  id: "git-0-006",
  slug: "parallel-timelines",
  chapter: "git-0",
  order: 6,
  title: "Branches",
  subtitle: "Build something new without breaking what works",
  tags: ["git", "branches", "fundamentals", "git branch", "git checkout"],
  aliases: [
    "git branch",
    "create branch",
    "switch branch",
    "parallel development",
  ],

  hook: "You are halfway through a new combat system when a bug report comes in: the game crashes at start. Your combat code does not run yet, so you cannot ship it. With a branch for the combat system, `main` is still the version that works. You fix the bug there and go back to your feature.",

  mentalModel: [
    "Make a branch before you experiment. If it goes wrong, delete the branch; `main` was never touched.",
    "A branch is a name for one commit. When you commit, the name of the branch you are on moves to the new commit. The other names stay.",
    "`main` is the branch everyone can rely on. Feature branches are where individual work happens. Merge when it's done and tested.",
  ],

  intuition: {
    prose: [
      "A branch is a label on a commit. When you commit on a branch, its label moves to the new commit, and other branches stay where they are. Creating a branch takes no time, because Git copies no files: it writes the hash of a commit into a small file in `.git/refs/heads/`.",
      "In VS Code, the bottom-left corner of the window shows your current branch name (something like `main` or `feature/combat`). Click it to open the branch picker — a dropdown that lists all branches and offers to create or switch. This is running `git checkout -b` or `git checkout` depending on whether you're creating or switching. In GitKraken, branches appear as labeled nodes in the visual graph, and parallel branches become parallel lanes — exactly like the multi-lane graph in this lesson's panel.",
      "The workflow that keeps `main` clean: you start every piece of work on its own branch. Stable code lives on `main`. Experimental code lives on feature branches. When the feature is done and tested, you merge it back. `main` never sees half-finished work.",
      "In the practice below you start a branch for a combat system, commit on it, and then repair something on `main`. Look at `game-design.txt` after each switch: the combat line is there on one branch and not on the other.",
    ],
    visualizations: [
      {
        id: "GitTerminal",
        title: "A feature and a fix, side by side",
        mathBridge:
          "**Start a feature, leave it, repair something on main.** After each `git switch`, run `cat game-design.txt`: the file has the content of the branch you are on.\n\n- `git branch`: list the branches; `*` marks yours\n- `git switch -c <name>`: create a branch and switch to it\n- `git switch <name>`: switch to a branch that exists\n- `git branch -d <name>`: delete a merged branch",
        props: { practice: "parallel-timelines", label: "dungeon-explorer" },
      },
      {
        id: "GitWorkspace",
        title: "VS Code panel",
        mathBridge:
          "**The branch name is above the files.** **+** beside it makes a branch, and the list switches to another. It is the same repository as in the terminal, so a change made in one shows in the other. In VS Code the branch name is at the bottom left of the window.",
        props: { practice: "parallel-timelines", label: "dungeon-explorer", showBranching: true },
      },
      {
        id: "GitKrakenView",
        title: "Graph",
        mathBridge:
          "**After the third goal the graph splits.** Both branches start at the same commit, and each has one commit that the other lacks.",
        props: { practice: "parallel-timelines", label: "dungeon-explorer" },
      },
    ],
  },

  rigor: {
    prose: [
      "**A branch is a file with one line.** In `.git/refs/heads/` there is a file with the name of the branch, containing the 40-character hash of its commit and a line break: 41 bytes. (Git may also collect many branches in one file, `packed-refs`.) Making a branch is writing that line, however large the project is.",
      "**`git checkout -b` is a shortcut.** `git branch feature` creates the branch at the current commit without switching to it. `git checkout feature` switches to an existing branch. `git checkout -b feature` does both in one step. In Git 2.23+ the semantics are clearer: `git switch -c feature` creates and switches, `git switch feature` switches only.",
      "**HEAD tracks your current position.** The `HEAD` pointer always points to what you're currently on — either a branch name (the normal case) or a specific commit hash (detached HEAD). When you switch branches, HEAD updates to the new branch name. When you commit, the branch HEAD points to moves forward. `cat .git/HEAD` in the terminal shows you its current value — usually `ref: refs/heads/main`.",
    ],
    callouts: [
      {
        type: "tip",
        title: "Branch early, branch often",
        body: "Professional teams create a new branch for every feature, bug fix, and experiment — no matter how small. This keeps `main` clean (always deployable) and makes it safe for multiple people to work simultaneously. A branch that lives for two hours before being merged is completely normal.",
      },
    ],
  },

  examples: [
    {
      title: "Full branch workflow",
      language: 'bash',
      code: "# Start a feature without touching main\ngit switch -c add-inventory-system\n\n# Commit on the branch\ngit add inventory.js\ngit commit -m 'Add inventory'\n# ... change inventory.js ...\ngit commit -am 'Pick up and drop items'\n\n# Which branches are there?\ngit branch\n# * add-inventory-system   <- the one you are on\n#   main\n\n# Back to main: inventory.js is not in the folder now\ngit switch main",
    },
    {
      title: "List and delete branches",
      language: 'bash',
      code: "git branch          # list local branches\ngit branch -v       # list with latest commit message\ngit branch -d done  # delete a fully merged branch\ngit branch -D risky # force-delete even if not merged",
    },
  ],

  assessment: {
    questions: [
      {
        id: "git0-006-q1",
        type: "choice",
        text: "You create a branch `experiment` from `main` and make 3 commits on it. What happens to `main`?",
        options: [
          "main also advances to include the 3 commits",
          "main is deleted to avoid conflicts",
          "main stays exactly where it was when `experiment` was created",
          "main is paused until you merge",
        ],
        answer: "main stays exactly where it was when `experiment` was created",
      },
      {
        id: "git0-006-q2",
        type: "choice",
        text: "What does `git checkout -b new-feature` do?",
        options: [
          "Deletes the branch called new-feature",
          "Creates a branch called new-feature and switches to it",
          "Merges new-feature into main",
          "Renames main to new-feature",
        ],
        answer: "Creates a branch called new-feature and switches to it",
      },
      {
        id: "git0-006-q3",
        type: "choice",
        text: "How much disk space does creating a new branch cost in Git?",
        options: [
          "A full copy of every file in the project",
          "One file per commit on the branch",
          "About 41 bytes — a file containing the commit hash",
          "It depends on the size of your project",
        ],
        answer: "About 41 bytes — a file containing the commit hash",
      },
    ],
  },

  quiz: [
    {
      id: 'git-0-006-quiz-1',
      type: 'choice',
      text: 'You are on combat and make two commits. Which branch names move?',
      options: [
        'Only combat',
        'combat and main',
        'Only main',
        'All branches',
      ],
      answer: 'Only combat',
      hints: ['Which branch does HEAD name?'],
      explanation: 'A commit moves the branch you are on. The other names stay on the commits they were on.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-006-quiz-2',
      type: 'choice',
      text: 'You ran git branch shop and then committed. Your commit is on main, not on shop. Why?',
      options: [
        'git branch made the branch but did not switch to it',
        'The name shop is not allowed',
        'A new branch accepts no commits',
        'You have to push the branch first',
      ],
      answer: 'git branch made the branch but did not switch to it',
      hints: ['After creating the branch, which one were you on?'],
      explanation: 'git branch <name> only creates the label. You were still on main, so the commit went there. git switch -c shop creates it and switches in one step.',
      reviewSection: 'rigor',
    },
    {
      id: 'git-0-006-quiz-3',
      type: 'choice',
      text: 'git branch -d experiment refuses: the branch is not fully merged. What is Git telling you?',
      options: [
        'The branch has commits that your current branch does not contain',
        'The branch is open in another program',
        'The branch was never pushed',
        'The branch has no commits',
      ],
      answer: 'The branch has commits that your current branch does not contain',
      hints: ['What would become hard to find if the name were gone?'],
      explanation: 'Deleting the name would leave those commits without a branch leading to them. If that is what you want, -D deletes it anyway.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-006-quiz-4',
      type: 'choice',
      text: 'A project has 2 GB of files. How long does it take to make a branch?',
      options: [
        'No noticeable time, because Git writes one line with a hash',
        'A few minutes, because the files are copied',
        'It depends on how many commits there are',
        'It depends on your internet connection',
      ],
      answer: 'No noticeable time, because Git writes one line with a hash',
      hints: ['What does Git write when you make a branch?'],
      explanation: 'A branch is a name for a commit, stored as a hash of 40 characters. No file of the project is copied.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
