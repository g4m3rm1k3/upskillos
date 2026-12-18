const lesson = {
  id: "git-0-003",
  slug: "the-three-zones",
  chapter: "git-0",
  order: 3,
  title: "The Three Zones",
  subtitle: "Where your work lives before it becomes history",
  tags: ["git", "staging", "working-directory", "repository"],
  aliases: ["working directory", "staging area", "git add", "three areas"],

  hook: "It is the end of the day. You fixed a crash, added a treasure room and updated the README. As one commit called \"stuff\", nobody can undo the treasure room without losing the fix. As three commits, each can be read, undone or copied by itself. Staging is how you divide them.",

  mentalModel: [
    "`git add` copies a file into the staging area. `git commit` makes a commit from what is in the staging area, and from nothing else.",
    "Put one idea in each commit. If you fixed a bug and added a feature in the same hour, stage and commit them one after the other.",
    "`git status` shows which area each change is in. `git diff --staged` shows exactly what the next commit will contain.",
  ],

  intuition: {
    prose: [
      "Every change you make starts in the **working directory** — the actual files on your disk. Git watches those files but doesn't record anything yet. Changes in the working directory are unsaved as far as git history is concerned, even after you've clicked Save in your editor. They're just edits that exist on disk.",
      "The **staging area** (also called the index) is your preparation zone. You choose which changes to include in the next commit by staging them. In VS Code's Source Control sidebar, staged files appear under a separate **Staged Changes** section. In GitKraken, you drag files from the 'Unstaged Files' panel to 'Staged Files'. In the terminal, you run `git add filename`. All three UIs do the same thing: they tell Git 'include this in the next commit.'",
      "Once you click **✓ Commit** (or run `git commit -m 'message'` in the terminal), Git takes everything in the staging area and makes a commit from it. The working directory files you didn't stage stay right where they are — just not in this commit. You can stage and commit them separately, in a different commit with a different message.",
      "In the practice below, both files have changes already. Stage one, commit it, then do the same with the other. The last goal shows something that surprises many people: a file can be staged and changed at the same time.",
    ],
    visualizations: [
      {
        id: "GitTerminal",
        title: "Two changes, two commits",
        mathBridge:
          "**Both files have changes, and they are about different things.** Make two commits of them. Run `git status` after every step: it lists what is staged under \"Changes to be committed\" and the rest under \"Changes not staged for commit\".\n\n`git diff` shows what is not staged yet. `git diff --staged` shows what the next commit will contain.",
        props: { practice: "three-zones", label: "dungeon-explorer" },
      },
      {
        id: "GitWorkspace",
        title: "VS Code panel",
        mathBridge:
          "**The two lists in the panel are the two areas.** Changes is your folder, Staged is the staging area. **+** beside a file is `git add <file>`. It is the same repository as in the terminal, so a change made in one shows in the other.",
        props: { practice: "three-zones", label: "dungeon-explorer", showStaging: true },
      },
      {
        id: "GitKrakenView",
        title: "Graph",
        mathBridge:
          "**Click each commit and look at its list of files.** If every commit has one file, you separated the two changes.",
        props: { practice: "three-zones", label: "dungeon-explorer" },
      },
    ],
  },

  rigor: {
    prose: [
      "**The working directory is not the repo.** Files you edit live on disk until you `git add` them. Git watches them but doesn't record them. The `.git/` folder is completely separate — a hidden directory that stores the history objects. Your working files are just a checked-out view of those objects.",
      "**`git add` copies content, not files.** When you run `git add game-design.txt`, Git hashes the current bytes of that file and stores the hash in the staging area (called the index). If you keep editing the file after `git add`, the staged version stays as it was at the moment you ran `git add`. Running `git add .` again updates the staged version to match your latest edits. The working copy and the staged copy can differ.",
      "**`git commit` snapshots the index, not the working directory.** When you commit, Git creates a tree object from everything currently in the staging area and wraps it in a commit. Files you edited but didn't `git add` are not in the commit — they're only in the working directory. This is by design: the staging area is your explicit, deliberate selection of what this commit contains.",
    ],
    callouts: [
      {
        type: "tip",
        title: "git add . stages everything — use with intention",
        body: "`git add .` adds all modified and untracked files in the current directory at once. Fast when you want everything, but easy to accidentally include a debug file, a temporary config, or a secret. Reviewing what you're staging with `git diff --staged` before committing is a habit worth building.",
      },
    ],
  },

  examples: [
    {
      title: "Two changes, two commits",
      body: 'You fixed a typo in game-design.txt and added a new control to controls.txt.\n\n`git add game-design.txt`\n`git commit -m "Fix typo in game concept"`\n\n`git add controls.txt`\n`git commit -m "Add inventory control"`\n\nNow history is clean: one commit per logical change.',
    },
    {
      title: "What 'M' means in the file tree",
      body: "The letter beside a file says what is different about it:\n**M** (modified): the file was changed since the last commit\n**U** (untracked): Git has never recorded this file\n**A** (added): a new file that is staged\n**D** (deleted): the file is gone from your folder\n\nA file with no letter is the same as in the last commit.",
    },
  ],

  assessment: {
    questions: [
      {
        id: "git0-003-q1",
        type: "choice",
        text: "You edit controls.txt but do NOT run git add. Which zone is the change in?",
        options: [
          "The repository",
          "The staging area",
          "The working directory only",
          "It has been committed automatically",
        ],
        answer: "The working directory only",
      },
      {
        id: "git0-003-q2",
        type: "choice",
        text: "Why does the staging area exist?",
        options: [
          "Git requires it for security reasons",
          "So you can choose exactly which changes to include in a commit",
          "It compresses files before storing them",
          "It backs up your files to the cloud",
        ],
        answer:
          "So you can choose exactly which changes to include in a commit",
      },
      {
        id: "git0-003-q3",
        type: "choice",
        text: "You run git add game-design.txt and then keep editing the file. What does the commit include?",
        options: [
          "The version of the file at the time you ran git add",
          "The latest version you saved after git add",
          "Both versions as separate entries",
          "Neither — you must git add again after every edit",
        ],
        answer: "The version of the file at the time you ran git add",
      },
    ],
  },

  quiz: [
    {
      id: 'git-0-003-quiz-1',
      type: 'choice',
      text: 'You changed a.txt and b.txt, ran git add a.txt, then git commit -m "Fix a". Where is the change to b.txt?',
      options: [
        'Still in your folder, not committed',
        'In the commit "Fix a"',
        'In the staging area',
        'Lost',
      ],
      answer: 'Still in your folder, not committed',
      hints: ['What does git commit read: your folder, or the staging area?'],
      explanation: 'git commit takes what is staged, and only a.txt was. The change to b.txt stays in your folder, and git status lists it under "Changes not staged for commit".',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-003-quiz-2',
      type: 'choice',
      text: 'git status lists controls.txt both under "Changes to be committed" and under "Changes not staged for commit". How did that happen?',
      options: [
        'The file was staged and then changed again',
        'The file was committed twice',
        'There are two files with that name',
        'The file was staged twice',
      ],
      answer: 'The file was staged and then changed again',
      hints: ['What exactly does git add copy, and when?'],
      explanation: 'git add copies the content at that moment. An edit you make afterwards is only in your folder, so the two versions differ and both are listed.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-003-quiz-3',
      type: 'choice',
      text: 'Which command shows exactly what the next commit will change?',
      options: [
        'git diff --staged',
        'git diff',
        'git log',
        'git show',
      ],
      answer: 'git diff --staged',
      hints: ['The next commit is made from the staging area.'],
      explanation: 'git diff --staged compares the staging area with the last commit, and the next commit is made from the staging area. Plain git diff shows the opposite: what you have not staged.',
      reviewSection: 'rigor',
    },
    {
      id: 'git-0-003-quiz-4',
      type: 'choice',
      text: 'You staged debug.log by accident. You want to keep the file, but not commit it. What do you run?',
      options: [
        'git restore --staged debug.log',
        'rm debug.log',
        'git commit debug.log',
        'git restore debug.log',
      ],
      answer: 'git restore --staged debug.log',
      hints: ['Which of these leaves the file alone and changes only the staging area?'],
      explanation: 'With --staged, git restore changes only the staging area, so the file stays in your folder. rm would delete the file itself.',
      reviewSection: 'intuition',
    },
  ],
};

export default lesson;
