const lesson = {
  id: "cli-0-008",
  slug: "deleting",
  chapter: "cli-0",
  order: 8,
  title: "Deleting Files",
  subtitle: "rm, rm -r, and why rm -rf demands respect",
  tags: ["cli", "rm", "delete", "remove", "rm -rf"],
  aliases: [
    "delete file terminal",
    "rm command",
    "remove file",
    "rm -rf explained",
  ],

  hook:
    "The terminal has no trash can. What you delete with `rm` is gone at once, and Ctrl+Z does not bring it back. This lesson shows how to delete what you mean to, and only that.",

  mentalModel: [
    "`rm filename` deletes a file permanently and immediately. There is no undo, no Trash, no confirmation by default.",
    "`rm -r directory/` deletes a directory and everything inside it recursively. The `-r` flag makes the destructive intent explicit.",
    "`rm -rf path` combines recursive (`-r`) and force (`-f`, suppress errors on missing files). Scripts use it to clear what can be made again, such as `rm -rf node_modules/`. With a wrong path it deletes your own work just as quietly.",
  ],

  intuition: {
    prose: [
      "In a GUI, deleting a file moves it to Trash. You can undo it. The file sits there until you 'Empty Trash'. The terminal does not work this way. `rm file.txt` removes the file from the filesystem immediately. The data isn't really gone from the disk until that space is reused — but from the perspective of your user account and any file manager, it is unrecoverable.",
      "So **look before you delete**. Run `ls` with the same path or pattern first: what it lists is what `rm` will take. With `rm -i` (interactive), `rm` asks before each file. Keep version control (git) for code. Keep backups for critical data.",
      "`rm -r directory/` is for directories. Without `-r`, `rm` refuses to delete directories: 'is a directory'. You must explicitly opt in with `-r`. The force flag `-f` suppresses errors — `rm -f nonexistent.txt` exits silently instead of printing an error. Combined: `rm -rf path` deletes everything under path with no error messages and no confirmation.",
      "`rm -rf` has a legitimate use: clearing build artifacts. `rm -rf dist/` before a rebuild, or `rm -rf node_modules/` before a fresh `npm install`. These are safe because a command makes the same files again. (`rm -rf .git/` is not one of these: it deletes the whole history of the project.) The danger is: `rm -rf ~/` (home directory), `rm -rf /` (entire system), or a typo that hits the wrong path.",
    ],
    visualizations: [
      {
        id: "ShellTerminal",
        mathBridge:
          "**Look, delete, look again:**\n\n```bash\nls\nls *.txt             # what would rm *.txt take?\nls old-build         # what is in the directory?\nrm old-build         # fails: it is a directory\nrm nothing.txt       # fails: there is no such file\nrm -f nothing.txt    # -f: no file, no complaint\n```\n\nThen reach the goals above the terminal. If you delete something you needed, **Start again** brings the files back. A real terminal has no such button.",
        props: { practice: "deleting" },
      },
    ],
  },

  rigor: {
    prose: [
      "**Why rm is fast.** When you delete a file, the OS removes the directory entry and marks the disk blocks as free. The data isn't erased — it's just no longer addressable through the filesystem. This is why: (1) `rm` is nearly instantaneous even for large files; (2) data recovery tools can sometimes recover recently deleted files by scanning disk blocks directly; (3) truly secure deletion requires overwriting the blocks, which `shred` or `srm` do.",
      "**rm -rf / — the legendary disaster.** Running `rm -rf /` attempts to delete the entire filesystem — the OS, your files, everything. Modern systems protect against this with a `--no-preserve-root` flag that must be explicitly added. That check only knows `/` itself. A typing mistake such as `rm -rf ~ /projects` (with a space after `~`) is two arguments, `~` and `/projects`, and the first one is your whole home directory.",
      "**Safer ways.** When you type the command yourself: (1) `rm -i` asks before each file; (2) move the files to a temporary directory first, and delete that one later; (3) a tool such as `trash` moves files to the trash instead. A script has nobody to answer questions, so there the path itself must be right. For build scripts, `rm -rf dist/` is standard and safe — it's reproducible output that `npm run build` will recreate.",
    ],
    callouts: [
      {
        type: "warning",
        title: "Always ls before rm -r",
        body: "Before `rm -r path/`, run `ls path/` to see what's inside. Before `rm *.txt`, run `ls *.txt` to see which files match. One extra second of verification prevents a lot of grief.",
      },
      {
        type: "tip",
        title: "Use git as your safety net for code",
        body: "If all your code is in git commits, `rm -rf src/` is recoverable: `git checkout src/` restores it. This is why version control matters — it makes even destructive operations reversible for code.",
      },
    ],
  },

  examples: [
    {
      title: "Clean up build artifacts safely",
      language: 'bash',
      code: "# These are all safe — generated output, not source code\nrm -rf dist/\nrm -rf build/\nrm -rf node_modules/\nrm -rf .cache/\nrm -rf coverage/\n\n# After cleanup, regenerate:\nnpm install   # restores node_modules\nnpm run build # restores dist/",
    },
    {
      title: "Verify before deleting",
      language: 'bash',
      code: "# Step 1: see what matches\nls *.log\n# access.log  error.log  debug.log\n\n# Step 2: delete only if correct\nrm *.log\n\n# For directories:\nls -la temp/\n# (review the contents)\nrm -r temp/",
    },
  ],

  assessment: {
    questions: [
      {
        id: "cli0-008-q1",
        type: "choice",
        text: "What happens to a file deleted with `rm` on a Unix system?",
        options: [
          "It goes to the Trash/Recycle Bin",
          "It's hidden until you empty the trash",
          "It's removed from the filesystem immediately with no built-in recovery",
          "It stays on disk until the system is rebooted",
        ],
        answer: 2,
        explanation:
          "`rm` removes the filesystem entry immediately. There is no Trash, no undo, no built-in recovery. The disk blocks may be recoverable with forensic tools until overwritten, but from a normal user perspective the file is gone.",
      },
      {
        id: "cli0-008-q2",
        type: "choice",
        text: "What does the `-f` flag add to `rm -r`?",
        options: [
          "Deletes the files of other users too",
          "Suppresses error messages for missing files",
          "Makes the deletion permanent (without -f it's reversible)",
          "Deletes files immediately without moving to any buffer",
        ],
        answer: 1,
        explanation:
          "`-f` (force) asks nothing, and suppresses error messages when files don't exist. It gives you no extra rights, so the files of other users stay protected. Without `-f`, `rm nonexistent.txt` prints an error. With `-f`, it exits silently. Combined with `-r`, `rm -rf` deletes recursively and silently ignores missing files — commonly used in build scripts where some targets may not exist.",
      },
    ],
  },

  quiz: [
    {
      id: 'cli-0-008-quiz-1',
      type: 'choice',
      text: 'You want to delete all .tmp files. What do you run first?',
      options: [
        'ls *.tmp',
        'rm -f *.tmp',
        'rm -r .',
        'touch *.tmp',
      ],
      answer: 'ls *.tmp',
      hints: ['Which command shows what the pattern fits, without changing anything?'],
      explanation: 'ls shows exactly the names that the pattern stands for, and changes nothing. If the list is right, run rm with the same pattern.',
      reviewSection: 'rigor',
    },
    {
      id: 'cli-0-008-quiz-2',
      type: 'choice',
      text: 'You mean to type `rm *.log`, but a space slips in: `rm * .log`. What does it delete?',
      options: [
        'Every file in the directory',
        'Only the .log files',
        'Nothing: it is an error',
        'Only a file called .log',
      ],
      answer: 'Every file in the directory',
      hints: ['Read the arguments one by one. What does * fit?'],
      explanation: 'The space makes two arguments. The first is *, which fits every name. Only then does rm complain that there is no .log.',
      reviewSection: 'intuition',
    },
    {
      id: 'cli-0-008-quiz-3',
      type: 'choice',
      text: '`rm build` answers "Is a directory". What does this tell you?',
      options: [
        'You need -r, after you have looked at what is in it',
        'build is empty',
        'You need -f',
        'rm cannot delete directories',
      ],
      answer: 'You need -r, after you have looked at what is in it',
      hints: ['Which flag goes into a directory?'],
      explanation: 'rm makes you say that you want everything in it gone too, and -r says so. -f only stops questions and some error messages.',
      reviewSection: 'intuition',
    },
    {
      id: 'cli-0-008-quiz-4',
      type: 'choice',
      text: 'Which of these can you safely remove with `rm -rf`, because a command makes it again?',
      options: [
        'node_modules/',
        '.git/',
        'src/',
        '~/',
      ],
      answer: 'node_modules/',
      hints: ['Which of these did you not write yourself?'],
      explanation: 'npm install downloads node_modules again. .git/ is the history of the project, src/ is your own work and ~/ is your home directory: nothing makes these again.',
      reviewSection: 'intuition',
    },
  ],
};

export default lesson;
