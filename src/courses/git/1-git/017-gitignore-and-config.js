const lesson = {
  id: "git-0-017",
  slug: "gitignore-and-config",
  chapter: "git-0",
  order: 17,
  title: ".gitignore & Config",
  subtitle: "Keeping secrets, noise, and build artifacts out",
  tags: ["git", "gitignore", "config", "ignore", "security"],
  aliases: ["gitignore", ".gitignore", "ignore files", "git config"],

  hook: "Installed packages, build folders, passwords, settings of your editor. They are too large, or made again by every build, or private. A file called `.gitignore` lists what Git should leave alone.",

  mentalModel: [
    "Git does not list a file that matches a pattern in `.gitignore`, and `git add .` skips it. (`git add -f <file>` still adds it.)",
    "Files already tracked by Git are NOT affected by `.gitignore` — you must untrack them first with `git rm --cached`.",
    "Don't commit passwords or keys, not even once. Deleting the file in a later commit leaves it in the earlier one.",
  ],

  intuition: {
    prose: [
      "**`.gitignore` pattern syntax.** Each line is a pattern. `node_modules/` — ignores the entire directory. `*.log` — ignores all `.log` files anywhere. `build/` — ignores the build directory. `!important.log` — un-ignores something a previous rule would ignore (negation). `**/.env` — ignores `.env` in any subdirectory. `#` starts a comment line.",
      "**What to ignore.** Almost every project needs these in `.gitignore`: `node_modules/` (JS), `.env` (environment variables/secrets), `build/` or `dist/` (generated output), `*.log` (log files), `.DS_Store` (macOS metadata), `.idea/` or `.vscode/` (editor config, optional). GitHub provides ready-made templates at github.com/github/gitignore.",
      "**Already tracked files.** `.gitignore` only affects files that Git does not track. If you already committed `node_modules/` and now add it to `.gitignore`, Git still tracks it. To fix: `git rm -r --cached node_modules/` removes it from tracking without deleting the files, then commit the deletion. Now `.gitignore` kicks in.",
    ],
    callouts: [
      {
        type: "warning",
        title: "A committed secret stays in the history",
        body: "A later commit that deletes the file does not help: the key is still in the earlier commit, and everyone who has a copy of the repository can read it. If you pushed a key, treat it as known to others. Make a new key and switch the old one off first. Removing it from the history afterwards is possible, but copies that others made keep it. GitHub's secret scanning can warn you before it happens.",
      },
    ],
    visualizations: [
      {
        id: "GitTerminal",
        title: "Keep files out of the repository",
        mathBridge:
          "**This folder has files that do not belong in Git, and one of them is already in it.** Write the patterns, then check with `git status` after each one.\n\n`git config` is worth a try here too: `git config alias.st status` makes `git st` a command.",
        props: { practice: "gitignore", label: "dungeon-explorer" },
      },
      {
        id: "GitWorkspace",
        title: "VS Code panel",
        mathBridge:
          "**Ignored files disappear from the Changes list.** They are still in your folder, on the left. It is the same repository as in the terminal, so a change made in one shows in the other.",
        props: { practice: "gitignore", label: "dungeon-explorer", showStaging: true },
      },
      {
        id: "GitKrakenView",
        title: "Graph",
        mathBridge:
          "**Click the last commit.** It contains .gitignore and changes.log, and it removes .env. The commit before it still has .env, with the key in it.",
        props: { practice: "gitignore", label: "dungeon-explorer" },
      },
    ],
  },

  rigor: {
    prose: [
      "**Three levels of gitignore.** `.gitignore` in the repo root affects that repo. `.gitignore` in subdirectories affects only that directory tree. `~/.gitignore_global` (set with `git config --global core.excludesfile ~/.gitignore_global`) applies to all repos on your machine — good for `.DS_Store`, `.idea/`, `*.swp`.",
      "**`.gitkeep` convention.** Git doesn't track empty directories (only files). If you need to commit an empty directory (e.g., `logs/` that gets created at runtime), add an empty `.gitkeep` file inside it. This is a convention, not a Git feature — the file is just a placeholder.",
      "**Environment-specific config.** Never commit `.env` files with real values. Instead, commit `.env.example` with placeholder values showing what variables are needed but not their actual values. Developers copy `.env.example` to `.env` and fill in their own values. Add `.env` to `.gitignore`.",
    ],
    callouts: [
      {
        type: "tip",
        title: "Check if a file is ignored",
        body: "`git check-ignore -v path/to/file` tells you exactly which `.gitignore` rule is causing the file to be ignored (or shows nothing if it's not ignored). Invaluable for debugging unexpected ignore behavior.",
      },
    ],
  },

  examples: [
    {
      title: "Typical Node.js .gitignore",
      body: "`node_modules/`\n`dist/`\n`build/`\n`.env`\n`.env.local`\n`*.log`\n`.DS_Store`\n`coverage/`\n`.nyc_output/`",
    },
    {
      title: "Remove a tracked file from Git without deleting it",
      body: "`git rm --cached .env` — removes `.env` from git tracking, keeps the file on disk\n`echo '.env' >> .gitignore` — ensure it stays ignored\n`git add .gitignore`\n`git commit -m \"Remove .env from tracking, add to gitignore\"`",
    },
  ],

  assessment: {
    questions: [
      {
        id: "git0-017-q1",
        type: "choice",
        text: "You add `*.log` to `.gitignore` but Git still shows `debug.log` as modified. Why?",
        options: [
          ".gitignore doesn't work for log files",
          "The `*.log` pattern is wrong — it needs to be `**/*.log`",
          "`debug.log` is already tracked by Git — .gitignore only affects untracked files",
          "You need to restart Git for .gitignore changes to take effect",
        ],
        answer:
          "`debug.log` is already tracked by Git — .gitignore only affects untracked files",
      },
      {
        id: "git0-017-q2",
        type: "choice",
        text: "You accidentally committed an API key. What should you do first?",
        options: [
          "Add the file to .gitignore",
          "Delete the commit with `git reset --hard`",
          "Revoke and rotate the API key immediately",
          "Push a new commit that removes the key from the file",
        ],
        explanation: "Assume it's compromised.",
        answer:
          "Revoke and rotate the API key immediately",
      },
      {
        id: "git0-017-q3",
        type: "choice",
        text: "A `~/.gitignore_global` file is useful because:",
        options: [
          "It overrides all per-repo .gitignore files",
          "It applies OS/editor-specific ignores (like .DS_Store) to all repos on your machine",
          "It syncs your ignore patterns to GitHub",
          "It prevents `git push` of ignored files",
        ],
        answer:
          "It applies OS/editor-specific ignores (like .DS_Store) to all repos on your machine",
      },
    ],
  },

  quiz: [
    {
      id: 'git-0-017-quiz-1',
      type: 'choice',
      text: 'config.json is tracked. You add it to .gitignore and change the file. Does git status list it?',
      options: [
        'Yes, because .gitignore has no effect on tracked files',
        'No, it is ignored from now on',
        'Only until the next commit',
        'Only if the file is empty',
      ],
      answer: 'Yes, because .gitignore has no effect on tracked files',
      hints: ['Which files do the patterns apply to?'],
      explanation: 'Patterns decide which untracked files Git leaves alone. To stop tracking a file and keep it on disk: git rm --cached config.json, then commit.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-017-quiz-2',
      type: 'choice',
      text: '.gitignore has the lines *.log and !release.log, in this order. What happens to release.log?',
      options: [
        'Git lists it like any other file',
        'It is ignored',
        'It is deleted',
        'Git reports an error in .gitignore',
      ],
      answer: 'Git lists it like any other file',
      hints: ['Two lines match. Which one counts?'],
      explanation: 'The last matching pattern decides. *.log ignores it, and the line with ! takes that back.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-017-quiz-3',
      type: 'choice',
      text: 'You pushed a file with a database password, noticed it, and pushed a commit that deletes the file. Is the password safe?',
      options: [
        'No, it is still in the earlier commit, so change it',
        'Yes, the file is gone',
        'Yes, if nobody has opened the file',
        'Yes, as soon as you add it to .gitignore',
      ],
      answer: 'No, it is still in the earlier commit, so change it',
      hints: ['What does the commit before the deletion contain?'],
      explanation: 'Every commit keeps its own snapshot, so git show on the earlier one prints the password. Only a new password makes the old one useless.',
      reviewSection: 'intuition',
    },
    {
      id: 'git-0-017-quiz-4',
      type: 'choice',
      text: 'Your program needs an API key, and new team members must know that. What do you commit?',
      options: [
        'A file .env.example with the name of the variable and a made-up value',
        'The real .env',
        'Nothing, and you hope somebody asks',
        'A .gitignore that contains the key',
      ],
      answer: 'A file .env.example with the name of the variable and a made-up value',
      hints: ['They need the name of the setting, not your value.'],
      explanation: 'The example shows what is needed without giving the value away. Each person copies it to .env, which is ignored, and fills in their own key.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
