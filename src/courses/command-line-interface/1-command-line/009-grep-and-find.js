const lesson = {
  id: "cli-0-009",
  slug: "grep-and-find",
  chapter: "cli-0",
  order: 9,
  title: "Searching with grep and find",
  subtitle: "Find text inside files. Find files by name.",
  tags: ["cli", "grep", "find", "search", "which", "regex"],
  aliases: [
    "search files terminal",
    "grep command",
    "find command",
    "find files by name",
    "search text in files",
  ],

  hook: `Two questions come up constantly in development: "Which file contains this text?" and "Where is this file?". grep answers the first. find answers the second.`,

  mentalModel: [
    "`grep 'pattern' file` searches inside a file for lines matching a pattern. `grep -r 'pattern' directory/` searches all files in the directory recursively. This is how you find which file contains a function, a config key, or an error message.",
    "`find . -name 'pattern'` finds files by name starting from the current directory. `find . -name '*.js'` finds all JavaScript files. `find . -type f` finds only files (not directories). `find . -type d` finds only directories.",
    "`which command` tells you where a command's executable lives. `which node` might return `/usr/local/bin/node`. Useful for confirming which version of a tool is active.",
  ],

  intuition: {
    prose: [
      "`grep` (Global Regular Expression Print) searches file contents for lines matching a pattern. `grep 'TODO' app.js` prints every line in `app.js` that contains the word TODO. `grep -r 'TODO' src/` searches all files under `src/` and prints matches with their filename. This is how you scan a codebase for all TODO comments, find all uses of a function, or locate where a config value is set.",
      "Useful `grep` flags: `-i` (case-insensitive: `grep -i 'error' app.log` matches ERROR, Error, error), `-n` (line numbers: shows which line each match is on), `-l` (list only filenames that match, not the matching lines), `-c` (count how many matching lines per file). Combine them: `grep -rn 'TODO' src/` shows every TODO with filename and line number.",
      "`find` searches for files and directories by name or type. `find . -name 'config.json'` finds every file named `config.json` starting from `.` (current directory). `find . -name '*.test.js'` finds all test files. Use `-type f` to restrict to files, `-type d` to directories: `find . -type d -name 'node_modules'` finds all `node_modules` directories (useful before deleting them all).",
      "`which` locates a command's executable. `which python3` tells you which Python you're running — important when multiple versions are installed. `which node` might return `/usr/local/bin/node` or a version manager path like `~/.nvm/versions/node/v20/bin/node`. If a command isn't found, `which` exits with an error. Used in scripts to verify a tool is installed.",
    ],
    visualizations: [
      {
        id: "ShellTerminal",
        mathBridge:
          "**Search a project you have never seen:**\n\n```bash\ngrep 'port' config.json          # lines of one file\ngrep 'require' app.js db.js      # two files: each line says which\ngrep -n 'function' src/utils.js  # with line numbers\ngrep -r 'exports' .              # every file from here down\ngrep -i 'ERROR' app.log          # error and ERROR\nfind . -name '*.json'            # by name\nfind . -type d                   # directories only\nwhich grep                       # where is the program itself?\n```\n\nThen reach the goals above the terminal. Each one needs a command from this lesson, and there is often more than one way.",
        props: { practice: "grep-and-find" },
      },
    ],
  },

  rigor: {
    prose: [
      "**grep uses regular expressions.** The pattern in `grep` is actually a regex, not a plain string. `grep 'function.*render' src/` finds lines with 'function' followed by anything followed by 'render'. `grep '^import' file.js` finds lines starting with 'import' (the `^` anchors to the start of the line). `grep 'error$' app.log` finds lines ending with 'error'. Use `grep -F` (fixed string) if your pattern contains regex special characters and you want literal matching.",
      "**find with multiple conditions.** `find` supports combining conditions: `find . -name '*.js' -not -path '*/node_modules/*'` finds JavaScript files but excludes anything in `node_modules`. `-not` negates a condition. `-path` matches against the full path (useful for excluding subdirectories). This pattern is essential when working in projects with `node_modules` — plain `find . -name '*.js'` returns thousands of results from dependencies.",
      "**grep vs. find — different searches.** `grep` searches file contents (what's inside). `find` searches the filesystem (names and paths). They're complementary: `find . -name '*.log' | xargs grep 'ERROR'` uses find to locate all log files, then pipes their names to grep to search inside them. (The `xargs` command converts the list of filenames into grep arguments.)",
    ],
    callouts: [
      {
        type: "tip",
        title: "grep -rn is your most-used combo",
        body: "`grep -rn 'searchterm' .` searches recursively across all files with line numbers. This is the workhorse command for navigating an unfamiliar codebase — 'where is this function defined?', 'which file uses this config key?', 'where is this string coming from?'",
      },
      {
        type: "tip",
        title: "Exclude node_modules from find",
        body: "Always add `-not -path '*/node_modules/*'` when using find in a JavaScript project: `find . -name '*.js' -not -path '*/node_modules/*'`. Without it, you get thousands of results from your dependencies.",
      },
    ],
  },

  examples: [
    {
      title: "Audit a codebase for TODOs",
      language: 'bash',
      code: "# Find all TODO comments with file and line\ngrep -rn 'TODO' src/\n# src/auth.js:2:  // TODO: verify the signature\n# src/utils.js:2:  // TODO: time zones\n\n# Each line is: file name, line number, text\n\n# Count the lines with TODO in each file\ngrep -c 'TODO' app.js db.js\n# app.js:2\n# db.js:1",
    },
    {
      title: "Find and clean node_modules",
      language: 'bash',
      code: "# Find all node_modules directories\nfind . -type d -name 'node_modules'\n# ./node_modules\n# ./packages/api/node_modules\n# ./packages/web/node_modules\n\n# Delete them all (use with care)\n# find . -type d -name 'node_modules' -exec rm -rf {} +",
    },
  ],

  assessment: {
    questions: [
      {
        id: "cli0-009-q1",
        type: "choice",
        text: "Which command finds all lines containing 'password' in any file under the current directory, and shows the filename and line number for each match?",
        options: [
          "`grep 'password' *`",
          "`grep -rn 'password' .`",
          "`find . -name 'password'`",
          "`grep -l 'password' .`",
        ],
        answer: 1,
        explanation:
          "`-r` makes grep recursive (searches subdirectories), `-n` adds line numbers. Combined: `grep -rn 'password' .` shows every match as `filename:linenum:line content`. Option A only searches files in the current directory (not subdirectories). `-l` lists only filenames, not matching lines.",
      },
      {
        id: "cli0-009-q2",
        type: "choice",
        text: "What does `find . -type f -name '*.test.js'` do?",
        options: [
          "Searches inside all .test.js files for the text 'type f'",
          "Finds directories named .test.js",
          "Finds all files (not directories) with names ending in .test.js",
          "Finds the first .test.js file and stops",
        ],
        answer: 2,
        explanation:
          "`-type f` restricts results to regular files (excluding directories, symlinks, etc.). `-name '*.test.js'` matches names ending in `.test.js`. Together they find all test files in the directory tree — a common pattern in JavaScript projects.",
      },
    ],
  },

  quiz: [
    {
      id: 'cli-0-009-quiz-1',
      type: 'choice',
      text: 'You remember a file called something like invoice-2024.pdf, but not where it is. What helps?',
      options: [
        'find . -name \'invoice*\'',
        'grep -r \'invoice\' .',
        'grep \'invoice*\'',
        'which invoice',
      ],
      answer: 'find . -name \'invoice*\'',
      hints: ['Do you know its name, or something that is written in it?'],
      explanation: 'You know part of the name, so ask for names: find. grep looks at the text inside files. which only finds programs.',
      reviewSection: 'intuition',
    },
    {
      id: 'cli-0-009-quiz-2',
      type: 'choice',
      text: 'Why are there quotes in `find . -name \'*.js\'`?',
      options: [
        'So that find gets the pattern, and not the names the shell puts in its place',
        'find only takes text in quotes',
        'They make the search ignore capitals',
        'The dot has a special meaning',
      ],
      answer: 'So that find gets the pattern, and not the names the shell puts in its place',
      hints: ['What does the shell do with a star that is not in quotes?'],
      explanation: 'Without quotes, the shell replaces *.js by the .js files of this directory. find would then look for these names only, or stop with an error if there are several.',
      reviewSection: 'intuition',
    },
    {
      id: 'cli-0-009-quiz-3',
      type: 'choice',
      text: 'What does `grep -rl \'apiKey\' .` print?',
      options: [
        'The names of the files that contain apiKey',
        'Every line with apiKey',
        'How many lines contain apiKey',
        'The files whose names contain apiKey',
      ],
      answer: 'The names of the files that contain apiKey',
      hints: ['What does the l stand for?'],
      explanation: '-r goes through all directories, and -l lists only the files. Without -l you would see each line.',
      reviewSection: 'intuition',
    },
    {
      id: 'cli-0-009-quiz-4',
      type: 'choice',
      text: '`grep \'a.c\' file` also prints a line with abc. Why?',
      options: [
        'In a pattern, the dot stands for any character',
        'grep ignores dots',
        'grep corrects small mistakes',
        'abc comes first in the alphabet',
      ],
      answer: 'In a pattern, the dot stands for any character',
      hints: ['The pattern is a regular expression, not plain text.'],
      explanation: 'The text after grep is a regular expression, in which . fits one character of any kind. grep -F \'a.c\' looks for exactly these three characters.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
