const lesson = {
  id: "git-0-019",
  slug: "git-internals",
  chapter: "git-0",
  order: 19,
  title: "Git Internals",
  subtitle: "What's actually happening inside .git/",
  tags: [
    "git",
    "internals",
    "objects",
    "SHA",
    "blob",
    "tree",
    "commit",
    "reflog",
  ],
  aliases: [
    "git objects",
    "SHA hash",
    "git internals",
    "how git works",
    "reflog",
  ],

  hook: "Git stores a project as four kinds of small objects, each named by a hash of its content. Once you have seen them, it makes sense that branches cost nothing, that a commit cannot be edited, and that a \"lost\" commit can usually be found again.",

  mentalModel: [
    "Git stores four object types: blob (file content), tree (directory), commit (snapshot + metadata), tag (annotated tag). Every object is identified by its SHA-1 hash.",
    "The name of an object is the hash of its content. The same content always gets the same name, so two equal files are stored once.",
    "The reflog is a local-only log of every position HEAD has been — your safety net for recovering 'lost' commits.",
  ],

  intuition: {
    prose: [
      "**The four object types.** A **blob** is the raw content of a file — no filename, no permissions. A **tree** is a directory: it lists filenames, permissions, and the hash of each file's blob (or subtree). A **commit** points to a tree (the project snapshot), has a parent commit hash, and stores author, committer, timestamp, and message. An **annotated tag** object stores a reference to a commit plus tagger info and a message.",
      "**Named by content.** Git calculates the SHA-1 hash of an object's type, size and content, and that is the object's name. Store the same file twice and there is one blob, listed twice. Change one byte and the hash is a different one. For the same reason Git notices a damaged object: its content no longer gives its name.",
      "**What `git commit` does.** `git add` already made a blob for each file you staged. `git commit` makes a tree object for each folder that changed, up to the top one, then a commit object with the top tree, the parent, your name, the time and the message. Last, it writes the hash of the new commit into the file of your branch.",
    ],
    callouts: [
      {
        type: "tip",
        title: "Inspect objects with git cat-file",
        body: "`git cat-file -t <hash>` — shows the type of a Git object (blob, tree, commit, tag)\n`git cat-file -p <hash>` — pretty-prints the content\nTry: `git cat-file -p HEAD` — shows your last commit object\nThen copy the tree hash from the output and: `git cat-file -p <tree-hash>` — shows the directory listing",
      },
    ],
    visualizations: [
      {
        id: "GitTerminal",
        title: "Look inside",
        mathBridge:
          "**Read the objects that Git stores.** Every command below takes the first seven characters of a hash as well as the whole of it.\n\n- `git cat-file -t <hash>`: the type of an object\n- `git cat-file -p <hash>`: its content\n- `git ls-tree HEAD`: the tree of the latest commit\n- `git hash-object <file>`: the hash Git gives this content",
        props: { practice: "internals", label: "dungeon-explorer" },
      },
      {
        id: "GitWorkspace",
        title: "VS Code panel",
        mathBridge:
          "**One commit here makes new objects.** A blob for each file that changed, a tree for the folder, and the commit itself. It is the same repository as in the terminal, so a change made in one shows in the other.",
        props: { practice: "internals", label: "dungeon-explorer", showStaging: true, showBranching: true },
      },
      {
        id: "GitKrakenView",
        title: "Graph",
        mathBridge:
          "**Each dot is a commit object, and each line is the `parent` written inside it.** After the last goal, the lost commit is drawn again, because a branch leads to it.",
        props: { practice: "internals", label: "dungeon-explorer" },
      },
    ],
  },

  rigor: {
    prose: [
      "**Pack files.** Git's object store starts as loose objects (one file per object in `.git/objects/`). Over time Git packs them into a `.pack` file with delta compression — storing only the differences between similar objects. This is why `.git/` is much smaller than the full history would suggest. `git gc` triggers packing manually, but Git does it automatically.",
      "**The reflog.** `git reflog` shows a local-only history of every position HEAD has pointed to: commits, merges, rebases, branch switches, resets. Each entry has a short notation: `HEAD@{0}` (current), `HEAD@{1}` (previous), `HEAD@{5}` (five moves ago). If you reset or rebased and 'lost' commits, they're still in the object store (until GC). Find them with `git reflog`, then `git checkout <hash>` or `git branch recovery <hash>` to bring them back.",
      "**Branches are text files.** `.git/refs/heads/main` contains the hash of the latest commit on main. `.git/refs/tags/v1.0.0` contains the hash of a commit, or of a tag object. `.git/HEAD` contains the name of your branch (`ref: refs/heads/main`), or a hash when HEAD is detached. Making a branch is writing 41 bytes.",
    ],
    callouts: [
      {
        type: "definition",
        title: "The Four Git Object Types",
        body: "**blob** — raw file content (no filename)\n**tree** — directory listing: filenames, permissions, child hashes\n**commit** — tree hash + parent commit hash + author + message\n**tag** — annotated tag: points to commit + tagger info + message\n\nAll objects are immutable. Changing anything creates a new object with a new hash.",
      },
    ],
  },

  examples: [
    {
      title: "Inspect your last commit's object chain",
      body: "`git cat-file -p HEAD` — view the commit object (shows tree hash, parent, author)\n`git cat-file -p <tree-hash>` — view the tree (directory listing)\n`git cat-file -p <blob-hash>` — view a file's raw content\nThis is reading the exact data Git stores on disk.",
    },
    {
      title: "Recover a 'lost' commit with reflog",
      body: "`git reset --hard HEAD~3` — you just threw away 3 commits\n`git reflog` — find the hash before the reset (e.g. `abc1234 HEAD@{1}: commit: your lost commit`)\n`git branch recovery abc1234` — create a branch pointing to the lost commit\nThe commits were not deleted. No branch led to them, and Git keeps such commits for some weeks.",
    },
  ],

  assessment: {
    questions: [
      {
        id: "git0-019-q1",
        type: "choice",
        text: "A Git blob stores:",
        options: [
          "A filename and its contents",
          "Raw file content only",
          "A directory listing",
          "A commit message and timestamp",
        ],
        explanation: "No filename or permissions.",
        answer: "Raw file content only",
      },
      {
        id: "git0-019-q2",
        type: "choice",
        text: "You ran `git reset --hard` and lost some commits. How do you recover them?",
        options: [
          "They are gone forever — hard reset is permanent",
          "Use `git revert` on the reset commit",
          "Use `git reflog` to find the commit hash, then create a branch pointing to it",
          "Use `git stash pop` to restore them",
        ],
        answer:
          "Use `git reflog` to find the commit hash, then create a branch pointing to it",
      },
      {
        id: "git0-019-q3",
        type: "choice",
        text: "Two different files with identical content will have:",
        options: [
          "Two different blob objects",
          "One shared blob object (same hash, same content)",
          "One tree object containing both",
          "Two commits pointing to different trees",
        ],
        answer: "One shared blob object (same hash, same content)",
      },
    ],
  },

  quiz: [
    {
      id: 'git-0-019-quiz-1',
      type: 'choice',
      text: 'Your project has 500 files. You change one and commit. How many new blobs does Git store?',
      options: [
        '1',
        '500',
        '501',
        '0',
      ],
      answer: '1',
      hints: ['The same content gives the same hash.'],
      explanation: 'The other 499 files have the same content as before, so they have the same hash, and the new tree refers to the blobs that exist already. A new tree and a new commit are stored as well.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-019-quiz-2',
      type: 'choice',
      text: 'You rename a file without changing it. Which object has to be new?',
      options: [
        'The tree, because it holds the file names',
        'The blob, because the name is part of it',
        'None',
        'All blobs in the folder',
      ],
      answer: 'The tree, because it holds the file names',
      hints: ['Which kind of object knows the names of files?'],
      explanation: 'A blob is only content. Names are in the tree, so the new tree lists the same blob under another name, and the commit points to that tree.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-019-quiz-3',
      type: 'choice',
      text: 'Why can nobody change an old commit without it being noticed?',
      options: [
        'Its hash would change, and so would the hash of every commit after it',
        'Git encrypts old commits',
        'The files in .git are read-only',
        'GitHub checks every commit',
      ],
      answer: 'Its hash would change, and so would the hash of every commit after it',
      hints: ['What does each commit say about the one before it?'],
      explanation: 'A commit contains the hash of its parent. Change one, and its child no longer names it correctly, so the child would need a new hash too, and so on to the latest.',
      reviewSection: 'rigor',
    },
    {
      id: 'git-0-019-quiz-4',
      type: 'choice',
      text: 'git cat-file -p HEAD prints a line that begins with tree. What does the hash after it stand for?',
      options: [
        'The list of files and folders in this commit',
        'The content of the first file',
        'The branch',
        'The previous commit',
      ],
      answer: 'The list of files and folders in this commit',
      hints: ['A commit points to a snapshot of the folder. Which object describes a folder?'],
      explanation: 'The tree lists names, each with the hash of a blob or of another tree. git cat-file -p with that hash prints the list. The previous commit is on the line that begins with parent.',
      reviewSection: 'intuition',
    },
  ],
};

export default lesson;
