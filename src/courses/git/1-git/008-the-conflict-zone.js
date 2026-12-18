const lesson = {
  id: "git-0-008",
  slug: "the-conflict-zone",
  chapter: "git-0",
  order: 8,
  title: "Merge Conflicts",
  subtitle: "When two branches change the same thing",
  tags: ["git", "merge conflict", "conflict resolution", "fundamentals"],
  aliases: ["conflict markers", "resolve conflict", "merge conflict", "<<<<<<"],

  hook: "You run `git merge`, and Git stops with the word CONFLICT. Two branches changed the same line, and Git cannot know which version you want. Nothing is broken. Git has written both versions into the file and waits for you to choose.",

  mentalModel: [
    "A conflict means two branches both changed the same lines relative to their common ancestor. Git stops and leaves both versions in the file for you to choose between.",
    "VS Code opens a dedicated merge editor — Accept Current Change / Accept Incoming Change / Accept Both / Compare Changes. It's the same job as editing the markers by hand, just with a GUI.",
    "Resolution is always: edit the file to the correct final state, remove all conflict markers, stage the file, commit.",
  ],

  intuition: {
    prose: [
      "When you trigger a merge that conflicts, Git pauses before finishing. It writes both versions of every conflicting section into the file, separated by three markers. Everything between `<<<<<<< HEAD` and `=======` is your current branch's version. Everything between `=======` and `>>>>>>> feature` is the incoming branch's version. Your job is to edit the file until it contains exactly what you want — whether that's one version, the other, or a combination — and then delete all three marker lines.",
      "In VS Code, files with a conflict are listed under **Merge Changes** with an **!**. In the file, the markers are coloured, with links above them: Accept Current Change (your branch), Accept Incoming Change (the other branch), Accept Both Changes. **Resolve in Merge Editor** opens a view with both versions at the top and the result below, which you can also edit by hand.",
      "In the terminal: `git status` shows `both modified: game-design.txt`. Open the file in your editor, find the markers, resolve them, save. Then `git add game-design.txt` to stage the resolution. Then `git commit` — Git pre-fills the message as `Merge branch 'feature'`. Done.",
      "In the practice below, `main` and `boss-fight` give the game two different ways to win. You start the merge, cancel it, start it again and write the line that you want. You can edit the file in the panel or from the terminal.",
    ],
    visualizations: [
      {
        id: "GitTerminal",
        title: "Settle a conflict",
        mathBridge:
          "**main and boss-fight both changed how the player wins.** Git cannot know which one is right. You meet the conflict, step back from it, then settle it.\n\n- `git status`: which files need you\n- `cat game-design.txt`: both versions, between the markers\n- `git merge --abort`: cancel the merge\n- `git add <file>`, then `git commit`: the file is settled, finish the merge",
        props: { practice: "conflicts", label: "dungeon-explorer" },
      },
      {
        id: "GitWorkspace",
        title: "VS Code panel",
        mathBridge:
          "**You can edit the file with the conflict here.** The file is marked with **!**. Delete the three marker lines, leave the text you want, save, stage it with **+** and commit. It is the same repository as in the terminal, so a change made in one shows in the other.",
        props: { practice: "conflicts", label: "dungeon-explorer", showStaging: true, showBranching: true },
      },
      {
        id: "GitKrakenView",
        title: "Graph",
        mathBridge:
          "**Nothing is drawn while the merge is stopped.** The merge commit appears when you finish it, with a line to each of its two parents.",
        props: { practice: "conflicts", label: "dungeon-explorer" },
      },
    ],
  },

  rigor: {
    prose: [
      "**The three-way merge algorithm.** Git doesn't compare your two branch tips directly. It finds the most recent common ancestor first, then computes what changed from the ancestor to each tip. If neither branch touched a section of code, it keeps it as-is. If only one branch changed a section, it applies that change. A conflict only triggers when both branches changed the same lines relative to the base. This is why most merges succeed automatically — only genuinely overlapping changes produce conflicts.",
      "**A conflict doesn't stop other files.** Only the conflicting file(s) are blocked. Files that merged cleanly are already staged and ready. `git status` during a conflict shows both: `Changes to be committed: controls.txt` (clean merge, already staged) and `Unmerged paths: game-design.txt` (needs resolution). You only need to resolve the unmerged paths.",
      "**`git merge --abort` goes back.** It returns your files and the staging area to what they were before `git merge`. Start a merge with everything committed: Git can only promise to restore what it has recorded.",
    ],
    callouts: [
      {
        type: "warning",
        title: "Never commit conflict markers",
        body: "Committing a file that still contains `<<<<<<<` markers will break your code or your tests. Before committing a resolution, search the file for `<<<<<<<` to confirm all markers are gone. VS Code highlights unresolved markers in red. Most CI pipelines will catch this too — but catching it yourself is faster.",
      },
      {
        type: "tip",
        title: "Conflicts get easier fast",
        body: "Git merges everything that it can by itself, and stops only where two people changed the same lines. Those are the places where somebody has to know what the program should do. Read both versions, and if you did not write one of them, ask the person who did.",
      },
    ],
  },

  examples: [
    {
      title: "A conflict in full",
      language: 'text',
      code: "# Two branches both edited line 3 of game-design.txt\n\n# The file after git merge feature:\n<<<<<<< HEAD\nWin condition: collect all three keys\n=======\nWin condition: defeat the final boss\n>>>>>>> feature\n\n# You decide: edit the file to:\nWin condition: collect all three keys and defeat the final boss\n\n# Then:\ngit add game-design.txt\ngit commit -m 'Merge feature: combine win conditions'",
    },
    {
      title: "Checking conflict status",
      language: 'bash',
      code: "git status\n# On branch main\n# You have unmerged paths.\n#   (fix conflicts and run 'git commit')\n#   (use 'git merge --abort' to abort the merge)\n#\n# Unmerged paths:\n#   both modified:   game-design.txt\n#\n# Changes to be committed:\n#   modified:   controls.txt  ← this merged cleanly, already staged",
    },
  ],

  assessment: {
    questions: [
      {
        id: "git0-008-q1",
        type: "choice",
        text: "After a merge conflict, what must you do before you can complete the merge?",
        options: [
          "Run `git merge --force` to override the conflict",
          "Delete both branches and start over",
          "Edit the conflicting file(s) to remove markers, stage them, and commit",
          "Run `git pull` to fetch the correct version",
        ],
        answer:
          "Edit the conflicting file(s) to remove markers, stage them, and commit",
      },
      {
        id: "git0-008-q2",
        type: "choice",
        text: "In a conflict marker block, what does the section between `=======` and `>>>>>>>` contain?",
        options: [
          "The version from your current branch (HEAD)",
          "The version from the branch you are merging in",
          "The version from the common ancestor commit",
          "The combined version Git recommends",
        ],
        answer: "The version from the branch you are merging in",
      },
      {
        id: "git0-008-q3",
        type: "choice",
        text: "What does `git merge --abort` do?",
        options: [
          "Commits the conflict markers as-is",
          "Deletes all uncommitted changes",
          "Returns everything to the state before `git merge` was run",
          "Forces a merge ignoring all conflicts",
        ],
        answer: "Returns everything to the state before `git merge` was run",
      },
    ],
  },

  quiz: [
    {
      id: 'git-0-008-quiz-1',
      type: 'choice',
      text: 'Two branches changed the same file: one changed line 2, the other line 40. What happens when you merge?',
      options: [
        'Git merges both changes by itself',
        'A conflict on the whole file',
        'The newer change wins',
        'Git asks which branch is more important',
      ],
      answer: 'Git merges both changes by itself',
      hints: ['Do the two changes get in each other\'s way?'],
      explanation: 'A conflict needs changes to the same lines, or lines that touch. Changes in separate places of a file can both be kept.',
      reviewSection: 'rigor',
    },
    {
      id: 'git-0-008-quiz-2',
      type: 'choice',
      text: 'You are on main and merge boss-fight. The file has text between <<<<<<< HEAD and =======. Whose text is it?',
      options: [
        'The text from main',
        'The text from boss-fight',
        'The text both had before',
        'The text Git suggests',
      ],
      answer: 'The text from main',
      hints: ['Which branch does HEAD stand for during this merge?'],
      explanation: 'HEAD is where you are, so the first part is your own branch, main. The part after ======= comes from the branch you are merging.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-008-quiz-3',
      type: 'choice',
      text: 'You removed the markers and saved the file. git commit still refuses. What is missing?',
      options: [
        'git add for that file',
        'git push',
        'git merge --continue, before anything else',
        'A new branch',
      ],
      answer: 'git add for that file',
      hints: ['How does Git learn that you are finished with the file?'],
      explanation: 'git add is how you tell Git that the conflict in a file is settled. Until then the file counts as unmerged, and Git does not commit.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-008-quiz-4',
      type: 'choice',
      text: 'You delete the marker lines, but keep both versions of a line that sets the number of lives. What is the result?',
      options: [
        'Git accepts it, and the program may be wrong',
        'Git finds the mistake and stops',
        'Git removes the second version',
        'The merge is cancelled',
      ],
      answer: 'Git accepts it, and the program may be wrong',
      hints: ['Does Git know what the line means?'],
      explanation: 'Git does not understand the content. It takes whatever you stage, so read the result and run the program or its tests before you commit.',
      reviewSection: 'intuition',
    },
  ],
};

export default lesson;
