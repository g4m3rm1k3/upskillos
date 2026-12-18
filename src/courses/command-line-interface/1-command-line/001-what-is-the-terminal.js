const lesson = {
  id: "cli-0-001",
  slug: "what-is-the-terminal",
  chapter: "cli-0",
  order: 1,
  title: "What Is the Terminal?",
  subtitle: "The tool developers use to talk directly to their computer",
  tags: ["cli", "terminal", "shell", "fundamentals"],
  aliases: ["command line", "terminal intro", "what is shell", "bash", "zsh"],

  hook:
    "With the mouse, you choose from the buttons that somebody put on the screen. In the terminal, you type what you want done, and every program on the computer can answer. This lesson explains what the terminal is, and has you type your first commands.",

  mentalModel: [
    "The **terminal** is the window. The **shell** (bash, zsh, fish) is the program running inside it that reads your commands and talks to the OS. When developers say 'use the terminal', they mean both.",
    "Most commands are programs. `ls` is a small program that lists files, and `wc` is one that counts lines. When you type a line and press Enter, the shell cuts it into words, looks for a program with the name of the first word, and starts it with the other words.",
    "A mistyped command does no harm: the shell finds no program with that name and says so. Be careful with the commands that delete or overwrite, such as `rm`, because they don't ask first. The terminal on this page is a simulation, so nothing you type here touches your own files.",
  ],

  intuition: {
    prose: [
      "A file manager and the terminal are two ways to ask the operating system for the same work. When you click **New Folder**, the file manager asks it to make a directory. When you type `mkdir notes`, the program `mkdir` asks it for the same thing. What differs is how you say it: with the mouse you choose from what is on the screen, with the keyboard you write a line.",
      "Why write it? A line can say a lot. `mkdir -p src/components/ui` makes three directories, each inside the one before, and `grep -r 'todo' .` searches every file of a project. Many developer tools, such as npm, pip and ssh, are also made for the terminal first, and their graphical versions cover only part of what they do.",
      "A line can also be saved. Put it in a file, and you have a script that does the same work again tomorrow, or on a server that has no screen at all. This is how many websites are tested and published: a server runs the same lines that a developer would type.",
      "The shell prompt — the text before your cursor — tells you where you are. `user@upskill:~$` means: user named `user`, on machine `upskill`, in the directory `~` (which is your home directory). Everything after the `$` is where you type. Try it now: type `pwd` and press Enter to see your current location.",
    ],
    visualizations: [
      {
        id: "ShellTerminal",
        mathBridge:
          "**Type these one at a time, and read what each prints.** Leave out the `#` and the words after it: they are notes for you.\n\n```bash\npwd                # where am I?\nwhoami             # who am I?\necho hello there   # prints the words after echo\nls                 # what is in this directory?\nman ls             # what does ls do, and what can I add to it?\nhelp               # every command of this terminal\n```\n\nThen reach the goals above the terminal. Each one needs a command from this list, and Hint helps if you are stuck.",
        props: { practice: "what-is-the-terminal" },
      },
    ],
  },

  rigor: {
    prose: [
      "**Shell vs terminal vs console.** These are often used interchangeably but are technically different. The **terminal** (or terminal emulator) is the window — it draws characters on screen and handles keyboard input. The **shell** is the program running inside the terminal that interprets commands: bash (Bourne Again Shell) is the default on most Linux systems, zsh is the default on macOS since Catalina. The **console** was the physical text-display hardware before GUIs existed. Today 'terminal', 'shell', and 'console' all mean the same thing in casual developer conversation.",
      "**The Unix philosophy.** Unix (the ancestor of Linux and macOS) was built around a design principle: programs should do one thing and do it well. `ls` only lists files. `grep` only searches text. `wc` only counts. These small programs can be joined: in `ls | wc -l`, the list that `ls` makes goes to `wc`, which counts its lines, so you learn how many files there are. The `|` between them is called a pipe, and lesson 10 is about it.",
      "**stdout, stderr, and stdin.** Every terminal program has three channels: **stdin** (input, usually keyboard), **stdout** (normal output, usually printed to terminal), and **stderr** (error output, also usually printed to terminal but separately). These three streams are why redirection (`>`, `>>`) and piping (`|`) work — they connect one program's stdout to another's stdin.",
    ],
    callouts: [
      {
        type: "tip",
        title: "Tab completion is your best friend",
        body: "Press Tab to autocomplete file names, directory names, and commands. If several names fit, it lists them (in many shells, after a second Tab). A name that Tab wrote has no typing mistakes, and a name that Tab can't complete tells you that it isn't there. It works in the terminal above too.",
      },
      {
        type: "info",
        title: "Ctrl+C cancels a running command",
        body: "If a command is stuck or running longer than expected, press Ctrl+C to interrupt it. This sends a termination signal to the running program. It doesn't close the terminal — it just stops the current command and returns you to the prompt.",
      },
    ],
  },

  examples: [
    {
      title: "Reading the prompt",
      language: 'text',
      code: "user@upskill:~$\n│    │       │ └── you type here\n│    │       └──── current directory (~ = home)\n│    └────────────── hostname (machine name)\n└─────────────────── your username\n\nAfter cd /etc:\nuser@upskill:/etc$",
    },
    {
      title: "Three ways to do the same thing",
      language: 'bash',
      code: "# Create a folder named 'notes'\n# GUI: File > New Folder > type name > press Enter\n# Finder: Cmd+Shift+N > type name\n# Terminal:\nmkdir notes\n\n# The terminal version works the same on Mac, Linux,\n# and in a remote server over SSH.",
    },
  ],

  assessment: {
    questions: [
      {
        id: "cli0-001-q1",
        type: "choice",
        text: "What is the difference between a terminal and a shell?",
        options: [
          "They are the same program",
          "The terminal is the window; the shell is the program inside it that runs commands",
          "The shell is the window; the terminal interprets commands",
          "Terminal is for Mac; shell is for Linux",
        ],
        answer: 1,
        explanation:
          "The terminal emulator is the window that displays text and handles input. The shell (bash, zsh, etc.) is the program running inside it that reads your commands and tells the OS what to do.",
      },
      {
        id: "cli0-001-q2",
        type: "choice",
        text: "What does the `~` in the prompt `user@machine:~$` represent?",
        options: [
          "The root directory /",
          "Your home directory (/home/user)",
          "The current project folder",
          "A temporary directory",
        ],
        answer: 1,
        explanation:
          "`~` is a shorthand for your home directory — `/home/user` on Linux, `/Users/user` on macOS. It's the directory the terminal starts in and where your personal files live.",
      },
    ],
  },

  quiz: [
    {
      id: 'cli-0-001-quiz-1',
      type: 'choice',
      text: 'The prompt says `ada@mill:/etc$`. Where are you, and who are you?',
      options: [
        'In /etc, as ada',
        'In mill, as ada',
        'In your home directory, as ada',
        'In /etc, as mill',
      ],
      answer: 'In /etc, as ada',
      hints: ['Read it as user, then computer, then directory.'],
      explanation: 'The prompt is user@computer:directory. ada is the user, mill is the computer, and /etc is the directory. If it were the home directory, it would say ~.',
      reviewSection: 'intuition',
    },
    {
      id: 'cli-0-001-quiz-2',
      type: 'choice',
      text: 'You type `lss` by mistake and press Enter. What happens?',
      options: [
        'The shell finds no program with that name and says so',
        'It runs ls, the closest name',
        'The terminal closes',
        'It makes a file called lss',
      ],
      answer: 'The shell finds no program with that name and says so',
      hints: ['What does the shell do with the first word of a line?'],
      explanation: 'The shell takes the first word and looks for a program with exactly that name. There is none, so it prints "command not found" and waits for the next line. Nothing was changed.',
      reviewSection: 'intuition',
    },
    {
      id: 'cli-0-001-quiz-3',
      type: 'choice',
      text: 'Which part reads your line and starts the program you named?',
      options: [
        'The shell',
        'The terminal window',
        'The prompt',
        'The manual',
      ],
      answer: 'The shell',
      hints: ['One part is only a window. Another part runs inside it.'],
      explanation: 'The terminal shows letters and passes on what you type. The shell, for example bash or zsh, is the program in it that cuts the line into words and starts a program.',
      reviewSection: 'intuition',
    },
    {
      id: 'cli-0-001-quiz-4',
      type: 'choice',
      text: 'A command runs for minutes and you want to stop it. What do you press?',
      options: [
        'Ctrl+C',
        'Ctrl+Z',
        'Enter',
        'Tab',
      ],
      answer: 'Ctrl+C',
      hints: ['The lesson names one key combination for interrupting.'],
      explanation: 'Ctrl+C asks the running program to stop, and you get the prompt back. In a terminal, Ctrl+Z does not undo: in most shells it only pauses the program.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
