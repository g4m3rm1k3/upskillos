const lesson = {
  id: "git-0-015",
  slug: "stashing",
  chapter: "git-0",
  order: 15,
  title: "Stashing Work",
  subtitle: "Set it aside and come back later",
  tags: ["git", "stash", "wip", "context-switch"],
  aliases: ["git stash", "save work", "stash changes", "set aside"],

  hook: "You are in the middle of a feature when an urgent bug comes in. Your changes are not ready to commit, and Git refuses to switch branches if that would overwrite them. `git stash` puts them away until you come back.",

  mentalModel: [
    "`git stash` saves your current dirty working directory and staging area onto a stack, then gives you a clean working tree.",
    "`git stash pop` restores the most recently stashed changes and removes the stash entry.",
    "Stash is a temporary holding area — not a substitute for commits. Don't leave important work stashed for long.",
  ],

  intuition: {
    prose: [
      "**What stash does.** `git stash` (or `git stash push`) takes all modified tracked files and staged changes, stores them in a hidden location, and restores your working directory to match HEAD. You're left with a clean working tree — free to switch branches, pull updates, or work on the urgent bug.",
      "**Getting your work back.** `git stash pop` restores the most recent stash to your working directory and removes it from the stash stack. `git stash apply` restores it but keeps the stash entry (useful if you want to apply it to multiple branches). If there are conflicts when applying, Git pauses just like a merge conflict.",
      "**Multiple stashes.** You can have multiple stashes. `git stash list` shows them all, numbered: `stash@{0}` (most recent), `stash@{1}`, etc. `git stash pop stash@{2}` applies a specific one. `git stash drop stash@{1}` deletes a specific stash without applying it. `git stash clear` deletes all stashes.",
    ],
    callouts: [
      {
        type: "tip",
        title: "Name your stashes",
        body: '`git stash push -m "WIP: search feature UI"` saves the stash with a descriptive name, making `git stash list` readable when you have multiple stashes. Without a name they just show the branch name and last commit message, which is often not enough context.',
      },
    ],
    visualizations: [
      {
        id: "GitTerminal",
        title: "Interrupted in the middle",
        mathBridge:
          "**You were typing a sentence when an urgent fix came in.** Put the half-finished change away, make the fix on main, and pick up where you left off.\n\n- `git stash push -m \"message\"`: put changes away\n- `git stash list`: what you have put away\n- `git stash pop`: take the newest out again",
        props: { practice: "stashing", label: "dungeon-explorer" },
      },
      {
        id: "GitWorkspace",
        title: "VS Code panel",
        mathBridge:
          "**Watch the Changes list.** It is empty after a stash, and the change is back after a pop. It is the same repository as in the terminal, so a change made in one shows in the other.",
        props: { practice: "stashing", label: "dungeon-explorer", showStaging: true, showBranching: true },
      },
      {
        id: "GitKrakenView",
        title: "Graph",
        mathBridge:
          "**A stash is not drawn here.** The graph shows what branches lead to, and no branch leads to a stash.",
        props: { practice: "stashing", label: "dungeon-explorer" },
      },
    ],
  },

  rigor: {
    prose: [
      "**What stash doesn't include by default.** By default, `git stash` saves modified tracked files and staged changes, but NOT untracked files and NOT ignored files. Add `-u` (or `--include-untracked`) to also stash untracked files. Add `-a` (or `--all`) to include ignored files too.",
      "**A stash is made of commits.** `git stash push` makes a commit of your folder, with a second one for the staging area as one of its parents (and a third for untracked files, with `-u`). `refs/stash` points to the newest. That is why `git show stash@{0}` can print what you put away.",
      "**Stash apply on a different branch.** You can stash on one branch and `git stash apply` on a different branch. Git tries to apply the changes — conflicts may arise if the branches have diverged significantly. This is a lightweight way to move work-in-progress to a new branch.",
    ],
    callouts: [
      {
        type: "definition",
        title: "Stash Commands",
        body: '`git stash` or `git stash push` — save current dirty state\n`git stash push -m "name"` — save with description\n`git stash push -u` — also include untracked files\n`git stash list` — see all stash entries\n`git stash pop` — apply most recent and remove from stack\n`git stash apply stash@{N}` — apply specific stash, keep in stack\n`git stash drop stash@{N}` — delete without applying\n`git stash clear` — delete all stashes',
      },
    ],
  },

  examples: [
    {
      title: "Classic interrupt workflow",
      body: '`# Mid-feature, urgent bug reported`\n`git stash push -m "WIP: user settings page"`\n`git switch main && git switch -c hotfix/payment-null`\n`# Fix bug, commit, merge, push`\n`git switch feature/user-settings`\n`git stash pop` — pick up exactly where you left off',
    },
    {
      title: "Save untracked files too",
      body: '`git stash push -u -m "WIP: new onboarding files"`\nWithout `-u`, brand new files you haven\'t committed yet would be left in the working directory when stashing.',
    },
  ],

  assessment: {
    questions: [
      {
        id: "git0-015-q1",
        type: "choice",
        text: "You run `git stash`. What happens to your working directory?",
        options: [
          "Changes are committed to a temp branch",
          "Changes are backed up to the cloud",
          "Modified tracked files and staged changes are saved, and the working tree is cleaned to HEAD",
          "All files including untracked ones are deleted",
        ],
        answer:
          "Modified tracked files and staged changes are saved, and the working tree is cleaned to HEAD",
      },
      {
        id: "git0-015-q2",
        type: "choice",
        text: "`git stash pop` vs `git stash apply` — the difference is:",
        options: [
          "Pop works on the most recent; apply requires a specific stash number",
          "Pop applies and removes the stash entry; apply applies but keeps the entry",
          "Apply applies to the current branch; pop applies to main",
          "They are identical",
        ],
        answer:
          "Pop applies and removes the stash entry; apply applies but keeps the entry",
      },
      {
        id: "git0-015-q3",
        type: "choice",
        text: "You have new files (untracked) that you want to include in the stash. What flag do you use?",
        options: [
          "`git stash --tracked`",
          "`git stash -n`",
          "`git stash -u`",
          "`git stash --new`",
        ],
        answer: "`git stash -u`",
      },
    ],
  },

  quiz: [
    {
      id: 'git-0-015-quiz-1',
      type: 'choice',
      text: 'You stash on feature, switch to main, and run git stash pop there by mistake. What happens?',
      options: [
        'Git applies the changes to your files on main',
        'Git refuses, because the stash belongs to feature',
        'Git switches back to feature',
        'The stash is deleted without being applied',
      ],
      answer: 'Git applies the changes to your files on main',
      hints: ['Does a stash remember a branch as anything more than a label?'],
      explanation: 'A stash is not tied to a branch. It is a set of changes that can be applied anywhere, with a conflict if the lines differ. If it goes in cleanly, stash again and switch.',
      reviewSection: 'rigor',
    },
    {
      id: 'git-0-015-quiz-2',
      type: 'choice',
      text: 'git stash list shows stash@{0}, stash@{1} and stash@{2}. Which did you make first?',
      options: [
        'stash@{2}',
        'stash@{0}',
        'stash@{1}',
        'The list does not say',
      ],
      answer: 'stash@{2}',
      hints: ['Where does a new stash go in the list?'],
      explanation: 'A new stash goes on top and gets number 0, and the others move down by one. So the highest number is the oldest.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-015-quiz-3',
      type: 'choice',
      text: 'You made a new file shop.js, never added it, and run git stash. Where is shop.js?',
      options: [
        'Still in your folder',
        'In the stash',
        'Deleted',
        'In the last commit',
      ],
      answer: 'Still in your folder',
      hints: ['Does Git track a file that was never added?'],
      explanation: 'By default a stash takes changes to tracked files only. With git stash -u it takes untracked files too.',
      reviewSection: 'rigor',
    },
    {
      id: 'git-0-015-quiz-4',
      type: 'choice',
      text: 'You will not get back to this work for two weeks. What is better than a stash?',
      options: [
        'A commit on a branch',
        'Two stashes',
        'Leaving the files as they are',
        'git restore .',
      ],
      answer: 'A commit on a branch',
      hints: ['Which one can be pushed and found again in the history?'],
      explanation: 'A commit has a message, can be pushed as a backup, and shows up in the log. A stash is on your computer only and easily forgotten.',
      reviewSection: 'intuition',
    },
  ],
};

export default lesson;
