const lesson = {
  id: "cli-0-010",
  slug: "pipes-and-redirection",
  chapter: "cli-0",
  order: 10,
  title: "Pipes, Redirection, and the Shell Environment",
  subtitle: "Composing commands with |, >, >>, env vars, and aliases",
  tags: [
    "cli",
    "pipe",
    "redirect",
    "env",
    "export",
    "alias",
    "$PATH",
    "environment variables",
  ],
  aliases: [
    "pipe command",
    "redirect output",
    "environment variables",
    "export variable",
    "alias terminal",
  ],

  hook:
    "Each command you know does one small job. The pipe `|` joins them: what one prints, the next one reads. With a few of them in a row you can answer questions that no single command was made for. This lesson also shows the values that the shell passes on to every program.",

  mentalModel: [
    "`cmd1 | cmd2` connects the stdout of cmd1 to the stdin of cmd2. The output of the first command becomes the input of the second. Chains can be arbitrarily long: `cmd1 | cmd2 | cmd3 | cmd4`.",
    "Environment variables are named values your shell and programs read at runtime. `$PATH` tells the shell where to find executables. `export VARNAME=value` sets a variable that child processes inherit.",
    "`alias shortname='long command'` creates a shortcut. `alias ll='ls -la'` makes `ll` expand to `ls -la`. Aliases are temporary by default; add them to `~/.bashrc` or `~/.zshrc` to make them permanent.",
  ],

  intuition: {
    prose: [
      "Most commands write to stdout, and those that work on text also read from stdin if you name no file. `cat file.txt` writes the file to stdout. `grep 'ERROR'` reads lines from stdin and writes matching lines to stdout. Piping connects them: `cat app.log | grep 'ERROR'` feeds the log through grep, and only error lines appear. The two programs know nothing about each other. The shell starts both, and connects the output of the first to the input of the second. (`ls` and `echo` don't read stdin, so nothing useful can be piped *into* them.)",
      "A chain can have more steps. `cat app.log | grep 'ERROR' | wc -l` counts the error lines of a log. Three more commands are made for this. `cut -d , -f 2` keeps column 2 of each line, where `-d` says which character ends a column. `sort` puts the lines in order. `uniq -c` replaces equal lines by one, with a count in front, but it only compares neighbours, so it comes after `sort`. Build a chain one step at a time: run the first command, look at what it prints, then press ↑ and add the next.",
      "Environment variables are named values. Each program gets a copy of them from the program that started it, which is usually your shell. `$HOME` is your home directory. `$USER` is your username. `$PATH` is a colon-separated list of directories the shell searches for executables: `/usr/local/bin:/usr/bin:/bin`. When you type `node`, the shell looks for `node` in each directory listed in `$PATH` in order. `echo $PATH` shows the current value. `export PATH=$PATH:/new/dir` adds a new directory to the end.",
      "`export VARNAME=value` sets an environment variable and marks it for export to child processes. Without `export`, the variable exists only in the current shell and isn't visible to programs you launch. `export API_KEY=abc123` sets an API key that Node.js can read via `process.env.API_KEY`. This is the standard pattern for injecting config into applications without hardcoding it.",
    ],
    visualizations: [
      {
        id: "ShellTerminal",
        mathBridge:
          "**Build two chains, then look at the environment:**\n\n```bash\ncat data.csv\ncut -d , -f 2 data.csv                # the ages\ncut -d , -f 2 data.csv | sort -n      # in order, as numbers\ncat data.csv | grep 'on' | wc -l      # how many lines have on in them?\nls -l | grep 'csv'\necho $HOME\necho $PATH\nexport GREETING='good morning'\necho $GREETING\nalias ll='ls -la'\nll\n```\n\nThen reach the goals above the terminal. Each one needs a command from this lesson, and there is often more than one way.",
        props: { practice: "pipes-and-redirection" },
      },
    ],
  },

  rigor: {
    prose: [
      "**Pipelines and exit codes.** Each command in a pipeline has its own exit code (0 = success, non-zero = failure). By default, a pipeline's exit code is the exit code of the last command. In bash/zsh, set `set -o pipefail` to make the pipeline fail if any command in it fails. This matters in scripts: `cat missing-file.txt | wc -l` prints an error and then 0, and exits with 0, because `wc` had no trouble counting nothing.",
      "**stdin vs file arguments.** Many commands accept either a filename or stdin via pipe. `grep 'ERROR' app.log` reads from a file. `cat app.log | grep 'ERROR'` reads from stdin. For most commands, both work. Some only accept stdin, such as `tr`, which replaces characters. When a command accepts both, using a filename directly is slightly more efficient (no extra process for `cat`) but the pipe form is clearer in complex chains.",
      "**~/.bashrc vs ~/.zshrc vs ~/.profile.** Permanent aliases and environment variable exports go in shell config files. `.bashrc` is read by bash interactive shells. `.zshrc` by zsh (default on modern macOS). `.profile` is read by login shells of the sh family, such as bash; zsh reads `.zprofile` instead. If you are not sure, use `.zshrc` on a Mac and `.bashrc` on Linux.",
    ],
    callouts: [
      {
        type: "tip",
        title: "Pipes compose any two text-processing tools",
        body: "The power of pipes isn't that any specific combination is useful — it's that any command that reads/writes text can be combined with any other. `ps aux | grep node | awk '{print $2}'` prints PIDs of all node processes. Each component is simple; the chain is powerful.",
      },
      {
        type: "tip",
        title: "Persist exports in your shell config",
        body: "`export VAR=value` in a terminal session lasts until you close the window. To make it permanent, add the same line to `~/.zshrc` (or `~/.bashrc`). Then run `source ~/.zshrc` to apply immediately without restarting the terminal.",
      },
    ],
  },

  examples: [
    {
      title: "Log analysis with pipes",
      language: 'bash',
      code: "# Count error lines\ncat app.log | grep 'ERROR' | wc -l\n# 3\n\n# Show only the messages: column 3 and everything after it\ncat app.log | grep 'ERROR' | cut -d ' ' -f 3-\n# DB connection timeout\n# JWT validation failed\n# Unhandled promise rejection\n\n# Redirect filtered output to a file\ncat app.log | grep 'ERROR' > errors.txt\ncat errors.txt",
    },
    {
      title: "Configure the environment",
      language: 'bash',
      code: "# See current environment\nenv\n\n# Set a variable for this session\nexport DATABASE_URL=postgres://localhost/myapp\nexport PORT=4000\n\n# Verify\necho $DATABASE_URL\necho $PORT\n\n# Permanent: add to ~/.zshrc\n# export DATABASE_URL=postgres://localhost/myapp\n# Then: source ~/.zshrc",
    },
  ],

  assessment: {
    questions: [
      {
        id: "cli0-010-q1",
        type: "choice",
        text: "What does `cat app.log | grep 'ERROR' | wc -l` output?",
        options: [
          "The contents of app.log",
          "All lines matching 'ERROR'",
          "The number of lines matching 'ERROR' in app.log",
          "The total number of lines in app.log",
        ],
        answer: 2,
        explanation:
          "The pipeline works left to right: `cat app.log` outputs the file; `grep 'ERROR'` filters to matching lines; `wc -l` counts those lines. The final output is a single number — the count of error lines.",
      },
      {
        id: "cli0-010-q2",
        type: "choice",
        text: "You run `export API_KEY=secret123` in your terminal. Your Node.js app reads `process.env.API_KEY`. What does it get?",
        options: [
          "undefined — environment variables aren't visible to Node.js",
          "'secret123' — exported variables are passed to child processes",
          "An error — API_KEY is a reserved variable name",
          "'secret123' only if you restart the terminal first",
        ],
        answer: 1,
        explanation:
          "`export` marks a variable for inheritance by child processes. When you run `node app.js` from that terminal, Node receives a copy of the shell's environment including `API_KEY`. `process.env.API_KEY` returns 'secret123'. This is the standard way to inject secrets and config into applications without hardcoding them.",
      },
    ],
  },

  quiz: [
    {
      id: 'cli-0-010-quiz-1',
      type: 'choice',
      text: '`sort` comes before `uniq -c` in a chain that counts equal lines. What goes wrong without it?',
      options: [
        'Equal lines that are apart are counted separately',
        'uniq refuses lines that are not sorted',
        'The counts are all 1 too high',
        'The lines are printed backwards',
      ],
      answer: 'Equal lines that are apart are counted separately',
      hints: ['Which lines does uniq compare?'],
      explanation: 'uniq compares each line only with the one before. Lines b, a, b give three groups, each with a count of 1. After sort they are a, b, b.',
      reviewSection: 'intuition',
    },
    {
      id: 'cli-0-010-quiz-2',
      type: 'choice',
      text: 'What is the difference between `ls | wc` and `ls > wc`?',
      options: [
        'The first runs the program wc; the second writes a file called wc',
        'There is none',
        'The first writes a file; the second runs wc',
        'The second counts faster',
      ],
      answer: 'The first runs the program wc; the second writes a file called wc',
      hints: ['What has to stand after |, and what after >?'],
      explanation: 'After a pipe comes a program, which reads the output. After > comes the name of a file.',
      reviewSection: 'intuition',
    },
    {
      id: 'cli-0-010-quiz-3',
      type: 'choice',
      text: 'You type `PORT=4000` and then start a program. It does not see PORT. Why?',
      options: [
        'Without export, only the shell itself knows it',
        'Variables need a $ when you set them',
        'PORT is a reserved name',
        'The shell has to be restarted',
      ],
      answer: 'Without export, only the shell itself knows it',
      hints: ['Which variables does a program get a copy of?'],
      explanation: 'A program gets a copy of the exported variables only. export PORT=4000 puts it among them. The $ is for reading a variable, not for setting one.',
      reviewSection: 'intuition',
    },
    {
      id: 'cli-0-010-quiz-4',
      type: 'choice',
      text: 'You make an alias with `alias gs=\'git status\'`. The next day it is gone. How do you keep it?',
      options: [
        'Write the line in ~/.bashrc or ~/.zshrc',
        'Use export in front of it',
        'Write it in capitals',
        'Type it twice',
      ],
      answer: 'Write the line in ~/.bashrc or ~/.zshrc',
      hints: ['Which file does the shell read when it starts?'],
      explanation: 'An alias lives in the shell that is open. These files hold lines that the shell runs each time it starts, so the alias is made again every time.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
