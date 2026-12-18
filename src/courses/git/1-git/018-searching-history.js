const lesson = {
  id: "git-0-018",
  slug: "searching-history",
  chapter: "git-0",
  order: 18,
  title: "Searching History",
  subtitle: "Tracking down when and where things changed",
  tags: ["git", "log", "blame", "bisect", "grep", "search", "debug"],
  aliases: [
    "git blame",
    "git bisect",
    "git log grep",
    "find bug",
    "search commits",
  ],

  hook: "A price is calculated wrongly, and it came in somewhere in the last 200 commits. Git has three tools for this: search the history, ask who changed a line, or find the first bad commit by halving.",

  mentalModel: [
    "`git log --grep` searches commit messages. `git log -S` (pickaxe) searches for commits that added or removed a specific string in file contents.",
    "`git blame` annotates every line of a file with the commit that last changed it — showing who, when, and with what commit hash.",
    "`git bisect` runs a binary search through commit history to find the exact commit that introduced a bug.",
  ],

  intuition: {
    prose: [
      '**Searching commit messages.** `git log --grep="auth"` shows all commits whose message contains \'auth\'. Case-insensitive: `git log -i --grep="auth"`. Combine with author filter: `git log --grep="fix" --author="Alice"`. Useful when commits are well-named — less useful when they\'re all \'WIP\'.',
      "**Searching for code.** `git log -S \"calculateTax\"` lists the commits that changed how many times `calculateTax` occurs, so you see where it was added or removed. `git log -G \"regex\"` lists the commits in which an added or removed line matches the pattern. The difference: if a line that contains the word is only moved within a file, `-G` lists the commit and `-S` does not.",
      "**`git blame`.** `git blame src/math/tax.js` shows each line of the file annotated with: commit hash, author, date, and line content. Every line — you can see exactly who last changed line 47 and when. Click the hash to see the full commit. `git blame -L 40,60 src/math/tax.js` limits to lines 40-60.",
    ],
    callouts: [
      {
        type: "definition",
        title: "git bisect — Binary Search for Bugs",
        body: "Checking 200 commits one by one can take 200 tests. Halving takes at most 8, because 2⁸ = 256. `git bisect start`, then `git bisect bad` for the commit you are on and `git bisect good <hash>` for an old one that worked. Git checks out the commit in the middle. You test it and answer `git bisect good` or `git bisect bad`, and Git goes to the middle of what is left. At the end it names the first bad commit, and `git bisect reset` takes you back to your branch.",
      },
    ],
    visualizations: [
      {
        id: "GitTerminal",
        title: "Three searches",
        mathBridge:
          "**Eight commits, and some of the messages hide what they did.** Each goal needs another tool. You mark what you find with a tag, so that the check can see it.\n\n- `git log -S \"text\"`: commits that added or removed a text\n- `git log --grep=\"word\"`: commits whose message has a word\n- `git blame <file>`: who last changed each line\n- `git bisect start`, then `bad` and `good`: find the first bad commit by halving",
        props: { practice: "searching", label: "dungeon-explorer" },
      },
      {
        id: "GitWorkspace",
        title: "VS Code panel",
        mathBridge:
          "**During the bisect, this panel shows the files of the commit you are testing.** Open map.txt and look for the exit. It is the same repository as in the terminal, so a change made in one shows in the other.",
        props: { practice: "searching", label: "dungeon-explorer", showStaging: true, showBranching: true },
      },
      {
        id: "GitKrakenView",
        title: "Graph",
        mathBridge:
          "**Follow HEAD during the bisect.** It jumps to the middle of the commits that are left, each time you answer.",
        props: { practice: "searching", label: "dungeon-explorer" },
      },
    ],
  },

  rigor: {
    prose: [
      "**`git bisect run`.** You can automate bisect with a test script: `git bisect run npm test`. Git will run `npm test` at each midpoint — if the test exits 0 (pass), Git marks it good; if it exits non-zero (fail), Git marks it bad. Fully automated binary search through history. This is extremely powerful for regression testing.",
      '**`git log` with path filter.** `git log -- src/utils/format.js` shows only commits that touched that specific file. Combine with pickaxe: `git log -S "parseDate" -- src/utils/` to search for a string added/removed in a specific directory.',
      "**Reading `git blame` output.** The format is: `hash (Author Date Line#) content`. A `^` prefix on the hash means the line was in the initial commit of the file. Lines with the same hash form a contiguous block changed by the same commit. The `-w` flag ignores whitespace changes so whitespace reformats don't pollute blame results.",
    ],
    callouts: [
      {
        type: "tip",
        title: "Combine tools for fast debugging",
        body: 'Typical forensic workflow: (1) `git log -S "buggyFunction"` to find when the function changed. (2) `git show <hash>` to read the diff. (3) `git blame file.js` to find who last touched the specific lines. (4) `git bisect` if you have a reproducible test but can\'t identify the commit from diffs alone.',
      },
    ],
  },

  examples: [
    {
      title: "Find when a function was deleted",
      body: '`git log -S "function calculateDiscount"` — shows all commits where this exact string was added or removed\n`git show <hash>` — read the full diff to see what changed\n`git checkout <hash>~1 -- src/pricing.js` — restore the file from before that commit if needed',
    },
    {
      title: "Run a bisect to find a regression",
      body: "`git bisect start`\n`git bisect bad` — current HEAD is broken\n`git bisect good v2.0.0` — v2.0.0 was working\n`# Git checks out midpoint commit`\n`# Test manually, then:`\n`git bisect good` — or `git bisect bad`\n`# Repeat until Git says: 'abc1234 is the first bad commit'`\n`git bisect reset` — return to your branch",
    },
  ],

  assessment: {
    questions: [
      {
        id: "git0-018-q1",
        type: "choice",
        text: '`git log -S "calculateTax"` does what?',
        options: [
          "Searches commit messages for the word 'calculateTax'",
          "Shows commits where the string 'calculateTax' was added or removed from file contents",
          "Runs `calculateTax` as a shell command",
          "Shows all commits by the author 'calculateTax'",
        ],
        answer:
          "Shows commits where the string 'calculateTax' was added or removed from file contents",
      },
      {
        id: "git0-018-q2",
        type: "choice",
        text: "`git blame` helps you:",
        options: [
          "Revert changes made by a specific author",
          "See which commit last changed each line of a file",
          "Find all commits by an author",
          "Assign code review responsibility",
        ],
        answer: "See which commit last changed each line of a file",
      },
      {
        id: "git0-018-q3",
        type: "choice",
        text: "How many commits does git bisect need to check to find a bug in 1000 commits?",
        options: [
          "Up to 1000 checks",
          "About 500 checks",
          "About 10 checks (log₂ 1000 ≈ 10)",
          "Exactly 50 checks",
        ],
        answer: "About 10 checks (log₂ 1000 ≈ 10)",
      },
    ],
  },

  quiz: [
    {
      id: 'git-0-018-quiz-1',
      type: 'choice',
      text: 'A function parseDate used to exist and is gone. Nobody mentioned it in a message. How do you find the commit that removed it?',
      options: [
        'git log -S "parseDate"',
        'git log --grep="parseDate"',
        'git blame parseDate',
        'git status',
      ],
      answer: 'git log -S "parseDate"',
      hints: ['Are you searching the messages or the code?'],
      explanation: '-S looks at the content: it lists commits in which the number of occurrences changed. --grep reads only the messages, and git blame shows only lines that still exist.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-018-quiz-2',
      type: 'choice',
      text: 'git blame shows that a commit called "Format all files" last changed a line. You want to know who wrote the logic. What helps?',
      options: [
        'git blame -w, or a look at the version before that commit',
        'Asking the person who formatted the files',
        'git bisect',
        'Nothing, the information is lost',
      ],
      answer: 'git blame -w, or a look at the version before that commit',
      hints: ['Blame tells you who changed the line last, not who had the idea.'],
      explanation: 'Blame names the last commit that touched the line, whatever the reason. -w skips changes in spacing. For others, blame the parent: git blame <hash>~1 -- <file>.',
      reviewSection: 'rigor',
    },
    {
      id: 'git-0-018-quiz-3',
      type: 'choice',
      text: '64 commits lie between the last good version and the broken one. How many tests does git bisect need?',
      options: [
        'About 6',
        'About 32',
        '64',
        '1',
      ],
      answer: 'About 6',
      hints: ['How often can you halve 64 until one is left?'],
      explanation: 'Each test halves what is left: 64, 32, 16, 8, 4, 2, 1. That is six halvings.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-018-quiz-4',
      type: 'choice',
      text: 'You are in a bisect, and the commit that Git picked does not even start, for a reason that has nothing to do with the bug. What do you answer?',
      options: [
        'git bisect skip',
        'git bisect bad',
        'git bisect good',
        'git bisect reset, and give up',
      ],
      answer: 'git bisect skip',
      hints: ['Do you know whether this commit has the bug?'],
      explanation: 'You cannot say whether the bug is there. good or bad would be a guess, and a wrong answer sends the search to the wrong half. With skip, Git picks a neighbour.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
