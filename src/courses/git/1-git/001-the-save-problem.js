const lesson = {
  id: "git-0-001",
  slug: "the-save-problem",
  chapter: "git-0",
  order: 1,
  title: "What Is Git?",
  subtitle: "The tool every developer uses to track their work",
  tags: ["git", "version-control", "fundamentals"],
  aliases: ["why git", "version control", "what is git"],

  hook: "You spent three hours getting a feature to work. You tried one more change, broke everything, and pressed Ctrl+Z for ten minutes. Then you closed the editor, and the undo history went with it. The only version of your code that is left is the broken one. Git keeps the earlier ones.",

  mentalModel: [
    "Commit when something works, not when it is done. Every commit is a point you can return to, so ask how much work you are willing to lose.",
    "A commit is a labelled copy of your tracked files, linked to the commit before it. Together the commits are the project's history.",
    "Changing or deleting a file does not change the commits you have made. You can always get the committed version back.",
  ],

  intuition: {
    prose: [
      "Here's a scenario every developer lives through. You spend a morning building something that works. Then you try one more change — just a small one — and now nothing compiles. You hit Ctrl+Z over and over. You close the file, reopen it. The undo history only goes back to when you opened the editor. The working version simply doesn't exist anymore.",
      "Before Git, developers solved this by copying folders. You'd end up with `project/`, `project-backup/`, `project-old/`, `project-v2/`, `project-WORKING/`, `project-FINAL/`, `project-FINAL-real/`. Each folder was a manual snapshot of 'a moment when things worked.' It barely holds together for one person. For a team of two, it collapses instantly — two people save different versions of the same file and there's no way to combine them.",
      "Git replaces the folders with a timeline. Each time you reach a state worth keeping, you make a **commit**: a labelled snapshot of every tracked file, with the time, your name, and a link to the commit before it. That chain of commits is the history of your project. You can visit any commit, compare any two, or get one file back as it was. Later edits do not touch earlier commits.",
      "You can use Git in three places: the **terminal**, where you type commands such as `git add` and `git commit`; a **separate program** such as GitKraken or Fork, which draws the history; or your **editor**, which in VS Code has a Source Control sidebar. All three do the same things to the same repository. Below you have one of each. Start with the terminal and its goals, then look at what your commits did to the other two.",
    ],
    visualizations: [
      {
        id: "GitTerminal",
        title: "Your first two commits",
        mathBridge:
          "**This repository is empty: it has one file that Git does not know yet.** Work through the goals. These are the commands you need:\n\n```\ngit status              # what Git sees\ngit add game-design.txt # include this file in the next commit\ngit commit -m 'Add game concept'\ngit log --oneline       # one line per commit\n```\n\nThe commands run against a small copy of Git inside this page. It answers as Git does, and \"Start again\" puts everything back.",
        props: { practice: "first-commits", label: "dungeon-explorer" },
      },
      {
        id: "GitWorkspace",
        title: "VS Code panel",
        mathBridge:
          "**This panel works like VS Code's Source Control sidebar** (Ctrl+Shift+G on Windows, Cmd+Shift+G on a Mac). It is the same repository as in the terminal, so a change made in one shows in the other.\n\n- **Save** writes the file to disk. Git has recorded nothing yet.\n- A message and **✓ Commit** do what `git add` and `git commit -m 'message'` do.\n- Each dot in the graph is one line of `git log --oneline`.",
        props: { practice: "first-commits", label: "dungeon-explorer" },
      },
      {
        id: "GitKrakenView",
        title: "Graph",
        mathBridge:
          "**The same commits as a drawing.** Programs such as GitKraken, Fork and Sourcetree show history this way. Click a dot to see which files that commit changed. `HEAD` marks the commit you are on.",
        props: { practice: "first-commits", label: "dungeon-explorer" },
      },
    ],
  },

  rigor: {
    prose: [
      "**What a save actually does at the OS level.** When you save a file, the kernel overwrites the bytes at the file's inode on disk. No copy of the previous bytes is kept by the filesystem. Your editor's undo buffer lives in process memory — close the application and it disappears. There is no OS-level mechanism to recover a file after a write. The previous content is simply gone.",
      "**The three problems Git solves.** (1) **Loss**: you want to undo work that spans many saves. (2) **History**: you want to know when a bug came in and what the code was before it. (3) **Collaboration**: two people change the same files at the same time. Git answers all three with one structure: snapshots that each point to the one before.",
      "**Why a commit cannot be changed quietly.** The name of a commit is a SHA-1 hash, a 40-character number calculated from its content: the files, the message, the author, the time and the hash of its parent. Change any of these and the hash is different, so it is another commit. Commands that seem to edit a commit, such as `git commit --amend`, really make a new one and point your branch at it.",
    ],
    callouts: [
      {
        type: "tip",
        title: "First commit, then experiment",
        body: "Before trying anything risky — a refactor, a new approach, a library upgrade — commit the working state first. Then experiment freely. If it goes wrong, you have a restore point. This habit alone prevents most of the painful moments developers associate with Git.",
      },
    ],
  },

  examples: [
    {
      title: "The folder graveyard",
      body: "`project/` → `project-backup/` → `project-old/` → `project-v2/` → `project-WORKING/` → `project-FINAL/` → `project-FINAL-real/`\n\nNobody can say what differs between two of these folders, or why they were made. A Git history answers both: every commit has a message, and `git diff` compares any two.",
    },
    {
      title: "What you get when a project uses Git",
      body: "Something that worked two weeks ago is broken. With a Git history you can:\n- list every change to a file\n- find the commit in which the bug appeared\n- get any file back as it was in any commit\n- read why a change was made, if the commit message says so\n\nA plain folder of files can answer none of these, because it holds only the latest version.",
    },
  ],

  assessment: {
    questions: [
      {
        id: "git0-001-q1",
        type: "choice",
        text: "You edit a file, save it, and close your editor. Which is now impossible without Git?",
        options: [
          "Reading the current content",
          "Editing the file again",
          "Recovering the exact text from before you saved",
          "Moving the file to another folder",
        ],
        answer: "Recovering the exact text from before you saved",
      },
      {
        id: "git0-001-q2",
        type: "choice",
        text: "What is the main problem with the folder-copy approach to versioning (project-v1/, project-v2/, etc.)?",
        options: [
          "It uses too much disk space",
          "It only works for text files",
          "It breaks down when multiple people make different changes to different copies",
          "Computers cannot read folders with numbers in their names",
        ],
        answer:
          "It breaks down when multiple people make different changes to different copies",
      },
      {
        id: "git0-001-q3",
        type: "choice",
        text: "Git's core design guarantee is:",
        options: [
          "Every operation can overwrite previous history",
          "Only source code files can be tracked",
          "Later edits to the files do not change the commits you already made",
          "Files are automatically synced to a server on every save",
        ],
        answer: "Later edits to the files do not change the commits you already made",
      },
    ],
  },

  quiz: [
    {
      id: 'git-0-001-quiz-1',
      type: 'choice',
      text: 'You committed a file an hour ago. Since then you saved it ten times and did not commit. Which versions can Git give you?',
      options: [
        'Only the one you committed',
        'All eleven',
        'Only the latest save',
        'None, because the file was changed since',
      ],
      answer: 'Only the one you committed',
      hints: ['Which of the two actions, saving or committing, does Git take part in?'],
      explanation: 'Git records a file when you commit it. Saving replaces the content on disk and tells Git nothing, so the ten saves between are not in the history.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-001-quiz-2',
      type: 'choice',
      text: 'A folder has project-v2 and project-final side by side. What does a Git history tell you that these two folders do not?',
      options: [
        'When and why each change was made',
        'What the files contain now',
        'How large the files are',
        'Which editor was used',
      ],
      answer: 'When and why each change was made',
      hints: ['Think of what is attached to a commit besides the files.'],
      explanation: 'Each commit has a time, an author and a message. Folder copies hold only the content, so the reason for a difference is lost.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-001-quiz-3',
      type: 'choice',
      text: 'Two commits have the same files and the same message, but different parents. Do they have the same hash?',
      options: [
        'No, because the hash is calculated from the parent too',
        'Yes, because the files are the same',
        'Yes, because the message is the same',
        'Only if they were made by the same person',
      ],
      answer: 'No, because the hash is calculated from the parent too',
      hints: ['What goes into the calculation of the hash?'],
      explanation: 'The hash covers everything in the commit: files, message, author, time and parent. If one of them differs, the hash differs.',
      reviewSection: 'rigor',
    },
    {
      id: 'git-0-001-quiz-4',
      type: 'choice',
      text: 'You are about to replace a library, which may break everything. The project works now. What do you do first?',
      options: [
        'Commit the working state',
        'Copy the folder and rename it',
        'Replace the library, then commit if it works',
        'Close the editor to clear the undo history',
      ],
      answer: 'Commit the working state',
      hints: ['If the change fails, which state will you want back?'],
      explanation: 'A commit made now is a point you can return to. If you commit only after the change, there is no record of the version that worked, unless your last commit already was that version.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
