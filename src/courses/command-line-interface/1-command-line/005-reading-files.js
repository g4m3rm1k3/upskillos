const lesson = {
  id: "cli-0-005",
  slug: "reading-files",
  chapter: "cli-0",
  order: 5,
  title: "Reading Files",
  subtitle: "touch, cat, head, tail, and wc",
  tags: ["cli", "cat", "head", "tail", "wc", "touch", "files"],
  aliases: ["cat command", "read file terminal", "head tail", "word count wc"],

  hook:
    "Much of what you do in a terminal is reading: a config file, the end of a log, the start of somebody's code. These five commands show you a file, or the part of it you need, without opening an editor.",

  mentalModel: [
    "`touch filename` creates an empty file if it doesn't exist. If the file already exists, it updates its last-modified timestamp. Useful for creating placeholder files.",
    "`cat file` prints the entire file to the terminal. Good for short files. For long files, pipe it: `cat file | head -n 20`.",
    "`head -n N file` prints the first N lines. `tail -n N file` prints the last N lines. Default is 10 lines when `-n` is omitted. These are how you read the start or end of a log file without loading everything.",
  ],

  intuition: {
    prose: [
      "`touch` is the most minimal file-creation tool. `touch README.md` creates an empty file named `README.md`. If the file already exists, it just updates the modification time — it doesn't clear the contents. Developers use `touch` to create placeholder files for a project structure before filling them in.",
      "`cat` (concatenate) prints a file's contents to the terminal. It's named 'concatenate' because it can combine multiple files: `cat file1.txt file2.txt` prints them one after the other. But in practice, you use it alone to read a file: `cat notes.txt`. For files longer than a screenful, this scrolls past the top immediately — that's when you reach for `head` or `tail`.",
      "`head -n 20 logfile.txt` prints the first 20 lines. `tail -n 20 logfile.txt` prints the last 20 lines. This is how you read log files — logs grow from the bottom, so `tail -n 50 app.log` shows the 50 most recent entries. Without `-n`, both print 10 lines. To get lines from the middle, join them: `head -n 20 server.js | tail -n 5` takes the first 20 lines and passes them to `tail`, which keeps the last 5 of those, so you see lines 16 to 20. Lesson 10 is about the `|`.",
      "`wc` (word count) measures a file. `wc -l file` counts lines — essential for knowing how long a file is before reading it. `wc -w file` counts words. `wc -c file` counts bytes. `wc file` alone prints all three. Run `wc -l *.js` to count the lines in every JavaScript file in the current directory.",
    ],
    visualizations: [
      {
        id: "ShellTerminal",
        mathBridge:
          "**You are in a small project. Read it:**\n\n```bash\nls\nwc -l README.md              # how long is it?\ncat README.md                # short enough to read whole\nhead -n 5 server.js          # its first 5 lines\ntail -n 5 server.js          # its last 5\nhead -n 8 server.js | tail -n 2   # lines 7 and 8\nwc -l README.md server.js    # two files, and a total\n```\n\nThen reach the goals above the terminal. Each one needs a command from this lesson, and there is often more than one way.",
        props: { practice: "reading-files" },
      },
    ],
  },

  rigor: {
    prose: [
      "**cat for multiple files.** `cat file1 file2 file3` concatenates and prints all three files in order. This is the original purpose — combine file chunks into one output. `cat header.html content.html footer.html > page.html` assembles a web page. In modern usage, you'll mostly use `cat` on a single file, but the name explains why it exists.",
      "**tail -f for live log watching.** `tail -f logfile` follows a file as it grows, printing new lines as they're added. This is invaluable for watching a server log in real time while testing. Press Ctrl+C to stop. (In the terminal on this page nothing writes to the files, so `-f` has nothing to wait for and only prints the end.)",
      "**wc with glob patterns.** `wc -l *.js` counts lines in every `.js` file and prints a total. `wc -l **/*.js` (in bash/zsh with globbing enabled) counts recursively. This is a quick way to measure a codebase's size or compare files.",
    ],
    callouts: [
      {
        type: "tip",
        title: "Use head before cat on unknown files",
        body: "Before `cat`-ing a file you haven't seen before, run `wc -l filename` to check how long it is. A 50,000-line minified JavaScript file will flood your terminal. Then use `head -n 30 filename` to preview it safely.",
      },
      {
        type: "tip",
        title: "tail -n 1 filename gets the last line",
        body: "A common pattern in log analysis: `tail -n 1 app.log` gets the most recent log entry. `tail -n 100 app.log` shows the last 100 entries — usually all you need to diagnose a fresh error.",
      },
    ],
  },

  examples: [
    {
      title: "Reading a log file safely",
      language: 'bash',
      code: "# First, check how big it is\nwc -l app.log\n# 4823 app.log\n\n# Read the end (most recent events)\ntail -n 20 app.log\n\n# Look for errors\ngrep 'ERROR' app.log | tail -n 10\n\n# Never do this with a huge file:\n# cat app.log   # floods terminal with 4823 lines",
    },
    {
      title: "Create files for a new project",
      language: 'bash',
      code: "# Create placeholder files\ntouch README.md .gitignore package.json\n\n# Verify they exist (all empty)\nls -la\nwc -c README.md\n# 0 README.md\n\n# cat on empty file prints nothing (no error)\ncat README.md",
    },
  ],

  assessment: {
    questions: [
      {
        id: "cli0-005-q1",
        type: "choice",
        text: "You have a 10,000-line log file. Which command shows just the 20 most recent entries?",
        options: [
          "`cat app.log`",
          "`head -n 20 app.log`",
          "`tail -n 20 app.log`",
          "`wc -l app.log`",
        ],
        answer: 2,
        explanation:
          "Log files grow from the bottom, so the most recent entries are at the end. `tail -n 20` prints the last 20 lines. `head -n 20` would show the oldest 20 entries. `cat` dumps everything. `wc -l` just counts lines.",
      },
      {
        id: "cli0-005-q2",
        type: "choice",
        text: "What does `touch notes.txt` do if `notes.txt` already exists?",
        options: [
          "Overwrites it with an empty file",
          "Returns an error",
          "Updates its last-modified timestamp without changing contents",
          "Opens it in the default editor",
        ],
        answer: 2,
        explanation:
          "`touch` on an existing file updates its access and modification timestamps without changing its contents. This is useful in build systems where timestamps are used to determine what needs to be rebuilt.",
      },
    ],
  },

  quiz: [
    {
      id: 'cli-0-005-quiz-1',
      type: 'choice',
      text: 'A file has 30 lines. Which lines does `head -n 12 file | tail -n 3` print?',
      options: [
        '10, 11 and 12',
        '1, 2 and 3',
        '28, 29 and 30',
        '12, 13 and 14',
      ],
      answer: '10, 11 and 12',
      hints: ['What is the last line that tail ever sees?'],
      explanation: 'head passes on lines 1 to 12. tail sees only these twelve, and keeps the last three of them.',
      reviewSection: 'intuition',
    },
    {
      id: 'cli-0-005-quiz-2',
      type: 'choice',
      text: 'Someone sends you a file and you don\'t know how large it is. What do you run first?',
      options: [
        'wc -l file',
        'cat file',
        'touch file',
        'tail -f file',
      ],
      answer: 'wc -l file',
      hints: ['Which command has an output that is always short?'],
      explanation: 'wc -l prints one number, however long the file is. If it is small, cat is fine; if it has 50,000 lines, head shows you the start.',
      reviewSection: 'rigor',
    },
    {
      id: 'cli-0-005-quiz-3',
      type: 'choice',
      text: '`notes.txt` has ten lines. You run `touch notes.txt`. How many lines has it now?',
      options: [
        '10',
        '0',
        '11',
        '1',
      ],
      answer: '10',
      hints: ['touch does two different things. Which one applies here?'],
      explanation: 'If the file exists, touch changes only its date. It makes an empty file only if there is none.',
      reviewSection: 'intuition',
    },
    {
      id: 'cli-0-005-quiz-4',
      type: 'choice',
      text: 'Why does `tail` fit a log file better than `head`?',
      options: [
        'New lines are added at the end',
        'Logs are too long for head',
        'head cannot read .log files',
        'tail sorts the lines by date',
      ],
      answer: 'New lines are added at the end',
      hints: ['Where does a program write its next line?'],
      explanation: 'A program writes each event below the one before, so the newest are at the bottom. Nothing is sorted: the order is the order in which they were written.',
      reviewSection: 'intuition',
    },
  ],
};

export default lesson;
