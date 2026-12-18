const lesson = {
  id: "cli-0-003",
  slug: "navigating-files",
  chapter: "cli-0",
  order: 3,
  title: "Navigating the Filesystem",
  subtitle: "ls, cd, and the difference between absolute and relative paths",
  tags: ["cli", "ls", "cd", "paths", "navigation"],
  aliases: [
    "cd command",
    "ls command",
    "file paths",
    "relative absolute",
    "navigate terminal",
  ],

  hook: `The filesystem is a tree. You are always standing at one node of that tree — your current working directory. Every command you run either reads from or writes to a path, and understanding paths means understanding everything else.`,

  mentalModel: [
    "**Absolute paths** start with `/`. They describe a location from the root of the entire filesystem: `/home/user/projects`. They work from anywhere.",
    "**Relative paths** describe a location relative to where you are right now. `projects/website` means 'projects/website inside my current directory'. `..` means 'one level up'. `../other` means 'up one level, then into other'.",
    "`~` is an alias for your home directory. `~/projects` is identical to `/home/user/projects`. It works in any command that takes a path.",
  ],

  intuition: {
    prose: [
      "The filesystem is a tree of directories. The root is `/`. Everything on the computer — files, programs, settings — lives somewhere in that tree. When you open a terminal, you start at your home directory: `/home/user` on Linux, `/Users/username` on macOS. This is called your **current working directory** (cwd).",
      "`pwd` (print working directory) tells you where you are right now. It's the first command to run when you're disoriented. `ls` shows what's in the current directory. `cd` moves you to a different directory. These three commands are enough to explore any filesystem.",
      "Absolute paths begin with `/` and describe the full route from root to destination. `/home/user/projects/website` means: start at `/`, go into `home`, into `user`, into `projects`, into `website`. This path works from anywhere — you don't need to know where you currently are.",
      "Relative paths are shortcuts based on your current location. If you're in `/home/user`, then `projects` means `/home/user/projects`, and `projects/website` means `/home/user/projects/website`. Two special relative paths: `.` means 'current directory' and `..` means 'parent directory'. So `../../etc` from `/home/user` means `/etc`.",
    ],
    visualizations: [
      {
        id: "ShellTerminal",
        mathBridge:
          "**These are the directories of the terminal below:**\n\n```\n/home/user/\n├── projects/\n│   ├── website/\n│   │   ├── index.html\n│   │   └── style.css\n│   └── api/\n│       └── server.js\n└── documents/\n    └── notes.txt\n```\n\nAfter each `cd`, look at the prompt: it shows where you are.\n\n```bash\npwd             # /home/user\nls              # documents and projects\ncd projects     # a relative path: from here\ncd ..           # one level up\ncd ~/documents  # ~ is your home directory\ncd /            # an absolute path: the root\nls\ncd              # home again\n```\n\nThen reach the goals above the terminal. Press Tab after the first letters of a name, and the terminal writes the rest.",
        props: { practice: "navigating-files" },
      },
    ],
  },

  rigor: {
    prose: [
      "**The filesystem tree.** On Unix systems, there is one single tree rooted at `/`. Disks, USB drives, and network shares are **mounted** at points in that tree — `/mnt/usb`, `/Volumes/ExternalDrive` on macOS. This is different from Windows, which uses drive letters (`C:\\`, `D:\\`) that each have their own separate tree. On Unix, there is always exactly one root.",
      "**Path separators.** Unix uses forward slash `/` as the path separator. Windows uses backslash `\\`. This is why Windows paths look like `C:\\Users\\user\\Desktop` and Unix paths look like `/home/user/Desktop`. In most modern Windows tooling (WSL, Git Bash, PowerShell), you can use forward slashes too, but native Windows APIs expect backslashes.",
      "**Hidden files.** Files and directories whose names start with `.` are hidden from normal `ls` output. These are typically configuration files: `.bashrc`, `.gitignore`, `.env`, `.vscode/`. To see them, use `ls -a` (all) or `ls -la` (all + long format). They're not hidden for security — they're hidden to reduce visual clutter, since config files aren't files you open directly.",
    ],
    callouts: [
      {
        type: "tip",
        title: "cd with no arguments goes home",
        body: "`cd` alone (no argument) takes you back to your home directory. Same as `cd ~` or `cd $HOME`. If you get lost deep in the filesystem, just type `cd` and press Enter.",
      },
      {
        type: "tip",
        title: "cd - goes to previous directory",
        body: "`cd -` takes you back to the last directory you were in — like the Back button in a file browser. If you cd'd from `/home/user` to `/etc/nginx/conf.d`, `cd -` brings you back to `/home/user`. Run it again and you're back in `/etc/nginx/conf.d`.",
      },
    ],
  },

  examples: [
    {
      title: "Absolute vs relative: same destination",
      language: 'bash',
      code: "# You are in /home/user\n\n# Absolute path — works from anywhere\ncd /home/user/projects/website\n\n# Relative path — works only from /home/user\ncd projects/website\n\n# Using tilde — works from anywhere\ncd ~/projects/website\n\n# All three end up at the same place.\n# Verify with: pwd",
    },
    {
      title: "Navigating with ..",
      language: 'bash',
      code: "# You are in /home/user/projects/website\npwd\n# /home/user/projects/website\n\ncd ..\npwd\n# /home/user/projects\n\ncd ../documents\npwd\n# /home/user/documents\n\n# Two levels up in one go:\ncd ../..\npwd\n# /home",
    },
  ],

  assessment: {
    questions: [
      {
        id: "cli0-003-q1",
        type: "choice",
        text: "You are in `/home/user/projects`. Which command takes you to `/home/user/documents`?",
        options: [
          "`cd documents`",
          "`cd /documents`",
          "`cd ../documents`",
          "`cd ../projects/documents`",
        ],
        answer: 2,
        explanation:
          "`..` goes up one level to `/home/user`, then `documents` goes into that directory. `cd documents` would look for `/home/user/projects/documents` (doesn't exist). `cd /documents` would look for a top-level `/documents` (wrong). `cd ../projects/documents` goes up and straight back into `projects`, so it looks in the same wrong place as the first.",
      },
      {
        id: "cli0-003-q2",
        type: "choice",
        text: "What does `ls -a` show that `ls` does not?",
        options: [
          "Files in all subdirectories",
          "Hidden files (names starting with .)",
          "File sizes in human-readable format",
          "Files sorted alphabetically",
        ],
        answer: 1,
        explanation:
          "`-a` (all) shows files whose names start with `.` — these are hidden by default to reduce clutter. Common hidden files include `.bashrc`, `.gitignore`, `.env`, and config directories like `.vscode/`.",
      },
    ],
  },

  quiz: [
    {
      id: 'cli-0-003-quiz-1',
      type: 'choice',
      text: 'You are in `/home/user/projects/api`. Where does `cd ../website` take you?',
      options: [
        '/home/user/projects/website',
        '/home/user/website',
        '/website',
        '/home/user/projects/api/website',
      ],
      answer: '/home/user/projects/website',
      hints: ['Take the path one step at a time: first .. and then website.'],
      explanation: 'The .. goes up from api to projects. From there, website is one level down.',
      reviewSection: 'intuition',
    },
    {
      id: 'cli-0-003-quiz-2',
      type: 'choice',
      text: 'Which of these paths means the same place, whatever directory you are in?',
      options: [
        '~/documents',
        'documents',
        './documents',
        '../documents',
      ],
      answer: '~/documents',
      hints: ['Which one does not depend on where you stand?'],
      explanation: 'The shell replaces ~ by the path of your home directory, which starts with /. The other three start from where you are, so they mean something else after each cd.',
      reviewSection: 'intuition',
    },
    {
      id: 'cli-0-003-quiz-3',
      type: 'choice',
      text: 'You run `cd /etc` and then `cd -`. What does the second one do?',
      options: [
        'Takes you back to where you were before /etc',
        'Takes you home',
        'Takes you one level up',
        'Prints where you are and stays there',
      ],
      answer: 'Takes you back to where you were before /etc',
      hints: ['It works like the Back button of a browser.'],
      explanation: 'The shell remembers the directory before this one, and - stands for it. Home would be cd alone, and one level up is cd ..',
      reviewSection: 'rigor',
    },
    {
      id: 'cli-0-003-quiz-4',
      type: 'choice',
      text: '`ls` shows nothing, but you are sure that `.gitignore` is in this directory. Why is it missing from the list?',
      options: [
        'ls leaves out names that start with a dot',
        'The file is empty',
        'You have no right to see it',
        'It has no file extension',
      ],
      answer: 'ls leaves out names that start with a dot',
      hints: ['Look at the first character of the name.'],
      explanation: 'A dot at the start means "leave me out of the normal list", which keeps configuration files out of your way. ls -a shows them. An empty file is listed like any other.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
