const lesson = {
  id: "git-0-005",
  slug: "time-travel",
  chapter: "git-0",
  order: 5,
  title: "Time Travel",
  subtitle: "Navigating the history you've built",
  tags: ["git", "checkout", "history", "fundamentals"],
  aliases: [
    "git checkout",
    "navigate history",
    "git log",
    "restore previous version",
  ],

  hook: "It worked on Monday and it is broken today. If you committed on the way, you don't have to read every change. You can visit the commits one by one, test each, and stop at the one where it breaks.",

  mentalModel: [
    "Every commit has a short hash (like `a4f3b12`) — the start of its name. You can visit it, inspect it, or restore files from it at any time.",
    "`git log --oneline` is your map. It prints one line per commit: hash + message. The top entry is the most recent. Read it like a timeline scrolling backward.",
    "Checking out a past commit doesn't delete anything that came after it. You're just visiting. `git checkout main` brings you back to the present.",
  ],

  intuition: {
    prose: [
      "Git history is a chain you can walk. Every commit knows its parent, which knows its parent, all the way back to the first commit ever made. In VS Code, the Timeline view in the Source Control sidebar shows this chain — click any entry to see what the file looked like at that moment. In GitKraken, the entire chain is the visual diagram in the center of the app. In the terminal, `git log --oneline` prints it as a scrollable list.",
      "The hash at the start of each entry (such as `a4f3b12`) is the beginning of that commit's name. Use it in `git show a4f3b12` to see what the commit changed, or in `git checkout a4f3b12` to make your folder look as it did then. `git checkout main` brings you back.",
      "The workflow for hunting a bug: run `git log --oneline` in your terminal (or open the git graph in VS Code or GitKraken). Find the last commit where you're sure the code worked. `git checkout <that hash>`. Test — does the bug exist? If not, the bug was introduced after this point. If yes, go further back. Narrow it down until you find the first commit where the bug appears. Then `git show <that hash>` to see exactly what changed. `git checkout main` to return.",
      "The project below has four commits, and one of them threw away most of the design. Visit the first commit, come back, then find the last commit that still had everything and start a branch there.",
    ],
    visualizations: [
      {
        id: "GitTerminal",
        title: "Visit two old commits",
        mathBridge:
          "**This project has four commits, and one of them threw something away.** Look around in the history, then go back to the present.\n\n- `git log --oneline`: the list, newest first\n- `git show <hash>`: what one commit changed\n- `git checkout <hash>`: visit a commit\n- `git checkout main`: return",
        props: { practice: "time-travel", label: "dungeon-explorer" },
      },
      {
        id: "GitWorkspace",
        title: "VS Code panel",
        mathBridge:
          "**Click a dot in the panel's graph to visit that commit.** The files change to what they were then. It is the same repository as in the terminal, so a change made in one shows in the other. ↩ Return to main brings you back.",
        props: { practice: "time-travel", label: "dungeon-explorer", showBranching: true },
      },
      {
        id: "GitKrakenView",
        title: "Graph",
        mathBridge:
          "**Watch the HEAD label while you move.** The commits stay where they are. Only HEAD moves from one to another.",
        props: { practice: "time-travel", label: "dungeon-explorer" },
      },
    ],
  },

  rigor: {
    prose: [
      "**Useful options of `git log`.** `--oneline` prints one line per commit. `--graph` draws the branches, and `--all` includes the branches you are not on. `git log -- <file>` lists only the commits that changed that file; `git log --follow <file>` also follows it back through renames. `--since='1 week ago'` and `--author='Name'` narrow the list.",
      "**Detached HEAD.** HEAD is Git's note of where you are. Normally it names a branch. When you check out a commit by its hash, HEAD names the commit itself, and Git calls that detached. You can look around and even commit, but no branch leads to such commits, so after you leave they are hard to find and are removed after some weeks. To keep them, make a branch before you leave: `git switch -c rescue-work`.",
      "**`git checkout` vs `git switch` vs `git restore`.** In Git 2.23+ (released 2019), the overloaded `git checkout` was split into two dedicated commands: `git switch` for changing branches and `git restore` for restoring files. `git checkout` still works for both but the newer commands are more explicit. Most tutorials still use `git checkout` — both work.",
    ],
    callouts: [
      {
        type: "warning",
        title: "Detached HEAD sounds scary, it isn't",
        body: "Git shows a long warning when you enter detached HEAD mode. It's not an error — it's an informational message. Your history is completely intact. Detached HEAD just means HEAD is pointing to a commit hash directly instead of a branch name. `git checkout main` ends detached HEAD immediately and nothing is lost.",
      },
    ],
  },

  examples: [
    {
      title: "Walk the history",
      body: "`git log --oneline`\na4f3b12 Add difficulty levels\n9c2a871 Add win and lose conditions\n3d8e014 Add initial game concept\n\n`git checkout 9c2a871` — project snaps to that state\n`git checkout main` — back to present",
    },
    {
      title: "Time travel to find a bug",
      body: "Your game crashed after commit five. You don't know which commit broke it.\n\n`git checkout <commit3>` — test. Works.\n`git checkout <commit4>` — test. Works.\n`git checkout <commit5>` — test. Broken.\n\nCommit 5 introduced the bug. Now you know exactly what changed:\n`git show <commit5>`",
    },
  ],

  assessment: {
    questions: [
      {
        id: "git0-005-q1",
        type: "choice",
        text: "You have commits 1, 2, 3, 4, 5. You check out commit 3. What happens to commits 4 and 5?",
        options: [
          "They are deleted permanently",
          "They are hidden until you run git restore",
          "They still exist — you are just visiting commit 3",
          "They are moved to a temporary branch",
        ],
        answer: "They still exist — you are just visiting commit 3",
      },
      {
        id: "git0-005-q2",
        type: "choice",
        text: "What does `git log --oneline` show?",
        options: [
          "The full diff of every commit",
          "A one-line-per-commit list with short hash and message",
          "Only the most recent commit",
          "All files currently in the working directory",
        ],
        answer: "A one-line-per-commit list with short hash and message",
      },
      {
        id: "git0-005-q3",
        type: "choice",
        text: "What is HEAD in Git?",
        options: [
          "The first commit ever made in the repository",
          "A pointer to wherever you currently are in history",
          "The name of the default branch",
          "The author of the most recent commit",
        ],
        answer: "A pointer to wherever you currently are in history",
      },
    ],
  },

  quiz: [
    {
      id: 'git-0-005-quiz-1',
      type: 'choice',
      text: 'You check out an old commit to look around, and now the new files are missing from your folder. What do you do to get them back?',
      options: [
        'git checkout main',
        'git add .',
        'Write them again',
        'git commit -m "bring files back"',
      ],
      answer: 'git checkout main',
      hints: ['Which name still points to the latest commit?'],
      explanation: 'Your folder shows the commit you are visiting. The later commits are still there, and main still points to the last one, so checking out main brings its files back.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-005-quiz-2',
      type: 'choice',
      text: 'Commit 4 works and commit 5 is broken. Which command shows what went wrong?',
      options: [
        'git show <hash of commit 5>',
        'git show <hash of commit 4>',
        'git checkout main',
        'git log --oneline',
      ],
      answer: 'git show <hash of commit 5>',
      hints: ['git show compares a commit with the one before it.'],
      explanation: 'git show prints what a commit changed compared with its parent. Commit 5 is the one that brought the fault in, so the fault is in its changes.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-005-quiz-3',
      type: 'choice',
      text: 'You checked out a hash, made a commit there, and then ran git checkout main. Why can you not find your commit with git log?',
      options: [
        'No branch leads to it',
        'Commits are not allowed there, so it was never made',
        'main has deleted it',
        'git log shows only commits you pushed',
      ],
      answer: 'No branch leads to it',
      hints: ['Where does git log start, and how does it get from one commit to the next?'],
      explanation: 'git log follows the parents from where you are. HEAD was detached, so no branch name moved to the new commit. A branch made before you left (git switch -c name) would have kept it in reach.',
      reviewSection: 'rigor',
    },
    {
      id: 'git-0-005-quiz-4',
      type: 'choice',
      text: 'You want to know which commits changed controls.txt. What do you run?',
      options: [
        'git log --oneline -- controls.txt',
        'git show controls.txt',
        'git status controls.txt',
        'git checkout controls.txt',
      ],
      answer: 'git log --oneline -- controls.txt',
      hints: ['You want a list of commits, so which command makes that list?'],
      explanation: 'A path after -- limits the log to commits that changed that file. The last option would replace your edits to the file instead.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
