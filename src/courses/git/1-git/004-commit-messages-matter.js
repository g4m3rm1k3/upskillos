const lesson = {
  id: "git-0-004",
  slug: "commit-messages-matter",
  chapter: "git-0",
  order: 4,
  title: "Commit Messages Matter",
  subtitle: "Your history is only useful if you can read it",
  tags: ["git", "commits", "messages", "best-practices"],
  aliases: [
    "git commit message",
    "how to write commit messages",
    "git history",
  ],

  hook: `Six months from now you're looking at a bug in production. You run \`git log\` and see: "fix", "wip", "updates", "stuff", "changes2". No idea which commit introduced it. Now imagine those same commits read: "Fix auth timeout on slow connections", "Add inventory system", "Refactor combat to remove global state". The second history tells a story. The first is just noise.`,

  mentalModel: [
    "Write commit messages for the person who has to debug at 2am — they have no context. That person is often future you.",
    "The subject line is the headline: 50 characters, imperative mood ('Add', 'Fix', 'Remove'), no period at the end. Put detail in the body.",
    "A commit message answers WHY — the diff already shows WHAT changed. The message is the one place to explain the reasoning.",
  ],

  intuition: {
    prose: [
      "There are two kinds of commit history. The first is a graveyard of 'fix', 'wip', 'update stuff' — technically it's history, but it's useless. You can't search it, you can't read it, and when something breaks you're reading the full diff of every commit looking for the culprit. The second kind is a readable narrative: 'Add difficulty scaling to combat rooms', 'Fix divide-by-zero crash when player has no health potions', 'Remove deprecated map generation algorithm'. Each entry tells you what changed and why, without reading a single line of code.",
      "In VS Code, the Source Control sidebar has a message input field at the top of the panel — it's where you write the commit subject line before clicking ✓. If you're in the terminal, it's `git commit -m 'your message here'`. For multi-line messages with a subject and body, use `git commit` without the `-m` flag to open your editor, or `git commit -m 'Subject' -m 'Body paragraph here.'`",
      "The format professionals use: start with a verb in imperative mood. Not 'Fixed the thing' (past tense), not 'Fixing the thing' (present participle), but 'Fix the thing' (imperative, as if issuing an instruction). This matches how Git itself writes generated messages ('Merge branch feature', 'Revert commit abc1234') and makes every message read consistently.",
      "In the practice below, the last commit is called \"stuff\". You look up what it did, give it a subject line that says so, and then write a message with a body.",
    ],
    visualizations: [
      {
        id: "GitTerminal",
        title: "Write two messages worth reading",
        mathBridge:
          "**The last commit is called \"stuff\".** Find out what it changed, then say so in its message. Nobody else has this commit yet, so it may still be replaced.\n\nThe second goal needs a message with two parts: a subject line, and a body that gives the reason.",
        props: { practice: "commit-messages", label: "dungeon-explorer" },
      },
      {
        id: "GitWorkspace",
        title: "VS Code panel",
        mathBridge:
          "**The message field is above the ✓ Commit button.** It is the same repository as in the terminal, so a change made in one shows in the other. In VS Code the same field takes several lines: the first is the subject.",
        props: { practice: "commit-messages", label: "dungeon-explorer", showStaging: true },
      },
      {
        id: "GitKrakenView",
        title: "Graph",
        mathBridge:
          "**The graph shows only the subject line of each commit.** That line has to make sense without the rest.",
        props: { practice: "commit-messages", label: "dungeon-explorer" },
      },
    ],
  },

  rigor: {
    prose: [
      "**The 50/72 convention.** The subject line should be 50 characters or fewer — GitHub truncates at 72, and most git tools show only the subject in one-line views. If you need more detail, leave a blank line after the subject and write a body. The body can be as long as needed and should be wrapped at 72 characters per line. `git log --oneline` shows only the subject, so the subject must work standalone.",
      "**Imperative mood.** Write commit messages as commands: `Add`, `Fix`, `Remove`, `Refactor`, `Update`, `Implement`, `Revert`. Not `Added`, `Fixes`, `Removing`. The convention comes from the fact that a commit message describes what the commit *does* when applied to the codebase — not what you *did* while writing it. It also matches Git's own generated messages exactly.",
      "**The body answers why, not what.** The diff tells you what changed. The body of a commit message is for context that the diff can't show: why you chose this approach over another, what a non-obvious bug was, a link to the ticket or discussion, a note about what you explicitly didn't change and why. A body paragraph that says 'changed the loop variable from i to index' is redundant — any reader can see that in the diff. A body that says 'switched from O(n²) lookup to a hash map after profiling showed this running 400ms on large maps' is genuinely useful.",
    ],
    callouts: [
      {
        type: "tip",
        title: "The completion test",
        body: 'Apply this to every commit message: "If applied, this commit will ___"\n\n`"Fix race condition in auth timeout"` → If applied, this commit will fix race condition in auth timeout. ✓\n`"stuff"` → If applied, this commit will stuff. ✗\n\nIf the blank reads as a coherent sentence, the message is good.',
      },
    ],
  },

  examples: [
    {
      title: "Before and after",
      language: 'text',
      code: 'Bad:  git commit -m "fix"\nGood: git commit -m "Fix login crash when password contains special characters"\n\nBad:  git commit -m "changes to the game"\nGood: git commit -m "Add health potion pickup to treasure rooms"\n\nBad:  git commit -m "wip"\nGood: git commit -m "Implement basic combat: attack and dodge actions"',
    },
    {
      title: "Multi-line commit for complex changes",
      language: 'bash',
      code: 'git commit -m "Refactor dungeon generation algorithm\n\nPrevious algorithm was O(n²) and caused freezes on large maps.\nNew algorithm uses a union-find structure, reducing complexity to O(n log n).\nAll existing dungeon seeds produce identical output."',
    },
  ],

  assessment: {
    questions: [
      {
        id: "git0-004-q1",
        type: "choice",
        text: "What question should a commit message primarily answer?",
        options: [
          "What files were changed",
          "How many lines of code were added",
          "Why this change exists",
          "Who wrote the code",
        ],
        answer: "Why this change exists",
      },
      {
        id: "git0-004-q2",
        type: "choice",
        text: "Which commit message follows best practices?",
        options: [
          "fixed the thing",
          "Add win condition check to dungeon exit logic",
          "Added the win condition stuff and also fixed some other things while I was in there",
          "WIP",
        ],
        answer: "Add win condition check to dungeon exit logic",
      },
      {
        id: "git0-004-q3",
        type: "choice",
        text: "The 50-character limit applies to:",
        options: [
          "The total commit including all file changes",
          "The commit body paragraph",
          "The subject line of the commit message",
          "The author field",
        ],
        answer: "The subject line of the commit message",
      },
    ],
  },

  quiz: [
    {
      id: 'git-0-004-quiz-1',
      type: 'choice',
      text: 'Which subject line tells a reader the most?',
      options: [
        'Fix crash when the inventory is empty',
        'Fixed a bug',
        'Changes to inventory.js',
        'Fix crash (finally!!)',
      ],
      answer: 'Fix crash when the inventory is empty',
      hints: ['Which one would you recognise if you were looking for this bug?'],
      explanation: 'It names the action and the situation. "Fixed a bug" does not say which, and the name of the file can be seen in the commit anyway.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-004-quiz-2',
      type: 'choice',
      text: 'What belongs in the body of the message, below the subject?',
      options: [
        'Why the change was needed, and why this solution',
        'A list of the changed lines',
        'The names of the changed files',
        'The date and the author',
      ],
      answer: 'Why the change was needed, and why this solution',
      hints: ['Which of these is not recorded anywhere else?'],
      explanation: 'Git already stores the changed lines, the files, the author and the date. The reason is the one thing nobody can work out from them.',
      reviewSection: 'rigor',
    },
    {
      id: 'git-0-004-quiz-3',
      type: 'choice',
      text: 'You have just committed with a typo in the message, and have not pushed. What is the simplest way to correct it?',
      options: [
        'git commit --amend -m "the correct message"',
        'Make a second commit that explains the typo',
        'git revert HEAD',
        'Delete the repository and start again',
      ],
      answer: 'git commit --amend -m "the correct message"',
      hints: ['You want to replace the last commit, and nobody else has it yet.'],
      explanation: '--amend replaces the last commit with one that has the new message. Nobody else has the old one yet, so nothing can go wrong. After a push, you would leave it.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-004-quiz-4',
      type: 'choice',
      text: 'How does a message begin, if it follows the convention in this lesson?',
      options: [
        'Add sound to the boss fight',
        'Added sound to the boss fight',
        'Adding sound to the boss fight',
        'Sound was added to the boss fight',
      ],
      answer: 'Add sound to the boss fight',
      hints: ['Try each after "If applied, this commit will".'],
      explanation: 'The subject completes the sentence "If applied, this commit will …". Git writes its own messages the same way: Merge branch, Revert.',
      reviewSection: 'intuition',
    },
  ],
};

export default lesson;
