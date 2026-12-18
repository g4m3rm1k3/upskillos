const lesson = {
  id: "git-0-002",
  slug: "commits-are-checkpoints",
  chapter: "git-0",
  order: 2,
  title: "Commits Are Checkpoints",
  subtitle: "How Git turns history into something you can navigate",
  tags: ["git", "commits", "snapshots", "fundamentals"],
  aliases: ["what is a commit", "git snapshot", "git checkpoint"],

  hook: "You cut a long document down to two lines, saved it, and an hour later you need the long version. If you committed before you cut, one command brings it back. If you only saved, it is gone, because saving replaces the old content.",

  mentalModel: [
    "A commit is a snapshot of your tracked files with a message, a time, an author and a parent: the commit before it.",
    "You can get any file back from any commit: `git restore --source=<hash> filename`.",
    "A commit is on your own computer until you push it to a server. It protects you from your own mistakes, not from a broken disk.",
  ],

  intuition: {
    prose: [
      "When you save a file, your editor replaces the old content on disk. A commit does something else: it stores a copy of all your tracked files as they are now, adds your message, your name and the time, and links this copy to the previous commit. Saving again, or deleting the file, does not touch that copy.",
      "Every commit knows its parent, so Git can walk from the latest commit back to the first. To undo a week of failed experiments, you find the commit where things worked (`git log --oneline` lists them) and take the files from there.",
      "In VS Code you write the message at the top of the Source Control sidebar and click the checkmark. In a terminal you type `git commit -m 'your message'`. In GitKraken there is a commit button beside the list of files. All of them create the same kind of commit in the hidden `.git` folder.",
      "In the practice below, two things have gone wrong: a file was deleted, and the last commit cut too much out of another one. `git restore <file>` gets a file from the last commit. With `--source` you say which commit to take it from.",
    ],
    visualizations: [
      {
        id: "GitTerminal",
        title: "Get lost work back",
        mathBridge:
          "**Two things went wrong in this project.** A file was deleted, and the design was cut too far in the last commit. Both old versions are in the history. `git log --oneline` and `git status` show you where you are.",
        props: { practice: "restore-points", label: "dungeon-explorer" },
      },
      {
        id: "GitWorkspace",
        title: "VS Code panel",
        mathBridge:
          "**The deleted file is listed here with a red D.** It is the same repository as in the terminal, so a change made in one shows in the other. The ↩ button beside a file does what `git restore <file>` does: it copies the version from the last commit back into your folder.",
        props: { practice: "restore-points", label: "dungeon-explorer" },
      },
      {
        id: "GitKrakenView",
        title: "Graph",
        mathBridge:
          "**Three dots when you are done.** Getting an old version back does not remove the commits after it. It adds a new commit with the old content.",
        props: { practice: "restore-points", label: "dungeon-explorer" },
      },
    ],
  },

  rigor: {
    prose: [
      "**What a commit contains.** A **tree**, which is the list of all tracked files and their content at this moment; the hash of its **parent**, the commit before it (the first commit has none, a merge has two); the **author** and the **committer**, each with a time; and the **message**. Git calculates a SHA-1 hash of all this, and that hash is the commit's name.",
      "**You replace a commit, you do not edit it.** The hash is calculated from the content, so another message or another parent gives another hash. `git commit --amend` makes a new commit and moves the branch to it. The old one stays in `.git/objects` with no branch leading to it, and Git removes it after some weeks.",
      "**The chain is the history.** `git log` starts at the commit you are on and follows the parents. `git checkout <hash>` takes you to one commit. `git restore --source=<hash> filename` takes one file out of it.",
    ],
    callouts: [
      {
        type: "tip",
        title: "Commit early, commit often",
        body: "You can only go back to a state you committed. The code does not have to be perfect, only worth returning to. Small commits give you more points to choose from, and each is easier to understand.",
      },
    ],
  },

  examples: [
    {
      title: "The chain in action",
      body: "Commit C knows its parent is commit B.\nCommit B knows its parent is commit A.\nCommit A has no parent — it is the first.\n\nThis is your entire project history. Every checkout and every restore travels this chain.",
    },
    {
      title: "The checkpoint that saved a week of work",
      body: "You spend four days rewriting a module and then see that the new approach cannot work. Without commits, the old version is gone. With them, you check out the commit from before the rewrite, and the four days of work are still in the history in case a part of it is useful.",
    },
  ],

  assessment: {
    questions: [
      {
        id: "git0-002-q1",
        type: "choice",
        text: "What makes a commit fundamentally different from a regular file save?",
        options: [
          "Commits are stored in the cloud automatically",
          "Commits replace the previous version, just like a save",
          "A commit adds a snapshot to the history instead of replacing the old content",
          "Commits only store files that changed since the last save",
        ],
        answer:
          "A commit adds a snapshot to the history instead of replacing the old content",
      },
      {
        id: "git0-002-q2",
        type: "choice",
        text: "You have three commits: A, B, and C. Which statement is true?",
        options: [
          "Commit B no longer exists once you make commit C",
          "Commits A, B, and C all exist and any can be restored",
          "Only the most recent commit is accessible",
          "Commits B and C overwrite commit A's content",
        ],
        answer: "Commits A, B, and C all exist and any can be restored",
      },
      {
        id: "git0-002-q3",
        type: "choice",
        text: "What does every commit store besides the file snapshot?",
        options: [
          "A list of every keystroke made since the last commit",
          "A compressed diff of what changed",
          "A message, author, timestamp, and a pointer to the parent commit",
          "The next commit's content, predicted automatically",
        ],
        answer:
          "A message, author, timestamp, and a pointer to the parent commit",
      },
    ],
  },

  quiz: [
    {
      id: 'git-0-002-quiz-1',
      type: 'choice',
      text: 'The history is A, then B, then C. File notes.txt was correct in B and damaged in C. Which command brings the correct file back?',
      options: [
        'git restore --source=HEAD~1 notes.txt',
        'git restore notes.txt',
        'git commit notes.txt',
        'git log notes.txt',
      ],
      answer: 'git restore --source=HEAD~1 notes.txt',
      hints: ['Count back from HEAD, which is C.'],
      explanation: 'HEAD is C, so HEAD~1 is B. Without --source, git restore uses the version that was staged or last committed, which is the damaged one from C.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-002-quiz-2',
      type: 'choice',
      text: 'You bring back an old version of a file and commit it. How many commits does a history of three now have?',
      options: [
        'Four',
        'Three',
        'Two',
        'One',
      ],
      answer: 'Four',
      hints: ['Does getting a file out of an old commit remove any commit?'],
      explanation: 'Committing always adds. The old content comes back as a new commit at the end, and the three earlier commits stay.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-002-quiz-3',
      type: 'choice',
      text: 'You commit all day and never push. At night the disk of your laptop fails. What is left?',
      options: [
        'Nothing of that day, because the commits were on that disk',
        'Everything, because it was committed',
        'The commit messages only',
        'The last commit only',
      ],
      answer: 'Nothing of that day, because the commits were on that disk',
      hints: ['Where is the .git folder?'],
      explanation: 'A commit is stored in the .git folder on your own computer. It is on another machine only after you push it.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-002-quiz-4',
      type: 'choice',
      text: 'You run git commit --amend. What happens to the commit you amended?',
      options: [
        'A new commit takes its place on the branch; the old one stays in .git for some weeks',
        'It is edited in place and keeps its hash',
        'It is deleted at once',
        'It becomes the parent of the new commit',
      ],
      answer: 'A new commit takes its place on the branch; the old one stays in .git for some weeks',
      hints: ['Can a commit change and still have the same hash?'],
      explanation: 'A commit cannot be edited, because its hash is calculated from its content. Git makes a new one with the same parent and moves the branch to it. Nothing leads to the old one any more, so Git removes it later.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
