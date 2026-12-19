const lesson = {
  id: "cpp-0-001",
  slug: "hello-world",
  chapter: "cpp-0",
  order: 1,
  title: "Hello World",
  subtitle: "Write, compile, and run your first C++ program",
  tags: ["c++", "cpp", "hello-world", "compile", "g++", "fundamentals"],
  aliases: [
    "c++ hello world",
    "first c++ program",
    "compile c++",
    "g++ tutorial",
  ],

  hook: `Every programmer starts here: writing a program that proves the tools work. In C++, "Hello, World!" teaches you the four-step workflow of every systems program — write source code, compile it to machine code, get an executable, run it. This is the same workflow used to build browsers, game engines, and operating systems.`,

  mentalModel: [
    "C++ is a **compiled language**. You write human-readable source code (`.cpp`), then a compiler (`g++`) translates it into machine instructions your CPU executes directly — no interpreter running at runtime.",
    "**Compile ≠ Run.** `g++` reads your `.cpp`, checks for errors, and writes an executable binary. Only after compilation do you run the program with `./app`. Two distinct steps.",
    "The `main()` function is the entry point. Every C++ program begins executing there. `return 0` signals success to the shell — non-zero means failure.",
  ],

  intuition: {
    prose: [
      "Before C++ executes, it goes through a **build pipeline**: the preprocessor expands `#include` directives, the compiler translates your code to machine instructions, and the linker bundles everything into one executable. When you run `g++ main.cpp -o hello`, all three stages happen in one command.",
      '`cout << "Hello, World!" << endl;` is your first output statement. `cout` is the standard output stream connected to your terminal. The `<<` operator feeds data into it. `endl` terminates the line and flushes the buffer so the text appears immediately.',
      "The `#include <iostream>` line is an import statement — it tells the preprocessor to pull in the standard I/O library, giving you `cout`, `cin`, `cerr`, and related tools. Without it, the compiler doesn't know what `cout` means.",
      "**Run** below sends the program to a real compiler, and shows the command, the compiler's messages and what the program printed. On your own machine you would save it as `main.cpp` and type the same command in a terminal.",
    ],
    visualizations: [
      {
        id: "CppLab",
        mathBridge:
          "**Run it, then try:**\n\n1. Change the text between the quotes and run it again. The program is compiled anew each time.\n2. Take out the `;` after `endl` and run it. Read the first error: it names the line.\n3. Put it back, and misspell `cout` as `cot`. What does the compiler say now?\n4. Change `return 0` to `return 3`. The program prints the same, but tells the shell that something went wrong.\n5. With g++ on your own machine: `g++ main.cpp -o hello`, then `./hello`, then `echo $?` to see the number that `main` returned.",
        props: {
          program: "hello-world/hello-world",
        },
      },
      { id: 'CppPractice', props: { practice: 'hello-world' } },
    ],
  },

  rigor: {
    prose: [
      "**The four compilation stages.** Running `g++ main.cpp -o hello` triggers: **(1) Preprocessing** — the C preprocessor expands all `#include` directives and `#define` macros, producing a single translation unit. **(2) Compilation** — the compiler parses the C++ syntax, type-checks it, and emits assembly code. **(3) Assembly** — an assembler converts assembly instructions to binary object code (`.o` files). **(4) Linking** — the linker combines object files with runtime libraries (like the iostream runtime from `libstdc++`) into the final executable. Each stage can produce errors; knowing which stage failed tells you where to look.",
      "**Exit codes and `&&`.** `int main()` returns an integer — the **exit code**. By convention: `0` = success, non-zero = failure. The shell operator `&&` reads this: `g++ main.cpp -o app && ./app` only runs `./app` if compilation returned 0. This is why properly returning from `main()` matters even in tiny programs. Run `echo $?` after any command to inspect its exit code.",
      "**`std::` namespace.** Writing `using namespace std;` lets you type `cout` instead of the fully-qualified `std::cout`. The `std` namespace wraps all standard library names. In larger projects, developers often prefer explicit `std::` prefixes to prevent naming collisions, but `using namespace std` is idiomatic in educational and small programs.",
    ],
    callouts: [
      {
        type: "tip",
        title: "The first error is the one to read",
        body: "`main.cpp:5:5: error: ...` means line 5, character 5. One mistake can confuse the compiler so much that it reports ten more errors behind it. Fix the first, compile again, and often the others are gone.",
      },
      {
        type: "info",
        title: "C++ vs C: a quick distinction",
        body: '`cout` and `<iostream>` are C++ additions. In C, output is `printf("Hello, World!\\n")` with `#include <stdio.h>`. C++ grew out of C, and most C compiles as C++, though not all of it: `int* p = malloc(4);` is fine in C and an error in C++. C++ adds classes, templates, references, RAII, and its own standard library.',
      },
      {
        type: "warning",
        title: "Always compile before running",
        body: "Editing a .cpp file does NOT change the binary on disk. You must recompile (`g++ main.cpp -o hello`) before running again, or your changes won't be reflected. This is a very common mistake when starting with compiled languages.",
      },
    ],
  },

  examples: [
    {
      title: "Full build-and-run workflow",
      language: 'bash',
      code: `# 1. Source is already in main.cpp

# 2. Compile: translate .cpp → executable binary
g++ main.cpp -o hello

# 3. Run the executable (. = current directory)
./hello

# 4. Shortcut: compile AND run in one line
#    (./hello only runs if g++ returns exit code 0)
g++ main.cpp -o hello && ./hello

# 5. Inspect the binary type
file hello

# 6. Check exit code (0 = success)
echo $?`,
    },
    {
      title: "Anatomy of a minimal C++ program",
      language: 'cpp',
      code: `#include <iostream>    // Pull in the I/O library
using namespace std;   // No need to type std:: everywhere

int main() {           // Entry point — execution starts here
    cout << "Hi!";     // Write to stdout (your terminal)
    return 0;          // Exit code: 0 = success
}`,
    },
    {
      title: "Compiler flags you'll use often",
      language: 'bash',
      code: `# Enable all common warnings (recommended always)
g++ -Wall main.cpp -o hello

# Use C++17 standard (required for many modern features)
g++ -std=c++17 main.cpp -o hello

# Optimized release build
g++ -O2 main.cpp -o hello

# Debug build (symbols for debugger)
g++ -g main.cpp -o hello

# All together (typical dev build)
g++ -std=c++17 -Wall -g main.cpp -o hello`,
    },
  ],

  quiz: [
    {
      id: 'cpp-0-001-quiz-1',
      type: 'choice',
      text: 'What does `g++ main.cpp -o hello` do?',
      options: [
        'Runs the program named hello',
        'Compiles main.cpp and creates an executable named hello',
        'Creates a new source file called hello.cpp',
        'Installs the G++ compiler',
      ],
      answer: 'Compiles main.cpp and creates an executable named hello',
      hints: ['The word after `-o` is the name of something g++ writes.'],
      explanation: '`g++` is the compiler. It reads `main.cpp` (source), translates it to machine instructions, and writes the output binary to `hello` (the `-o` flag specifies the output name). The program is not run — only compiled.',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-0-001-quiz-2',
      type: 'choice',
      text: 'Why is `./` required when running `./hello`?',
      options: [
        'It tells the shell to run the file from the current directory',
        'It is the C++ namespace separator (like `std::`)',
        'It compiles the file before running it',
        '`./` is not required — you can just type `hello`',
      ],
      answer: 'It tells the shell to run the file from the current directory',
      hints: ['`.` is the folder you are in. The shell does not look there by itself.'],
      explanation: 'The shell only searches for executables in directories listed in `$PATH`. The current directory `.` is deliberately excluded for security. `./hello` explicitly means: look in `.` (here) for `hello`.',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-0-001-quiz-3',
      type: 'choice',
      text: 'What does `return 0` mean at the end of `int main()`?',
      options: [
        'The program returned nothing and printed 0',
        'The program ran 0 times',
        'The program exited successfully (exit code 0)',
        'The program will restart from the beginning',
      ],
      answer: 'The program exited successfully (exit code 0)',
      hints: ['The shell reads this number after the program ends.'],
      explanation: '`main()` returns an integer exit code. `0` means success by Unix convention. The shell reads this: `g++ file.cpp && ./app` only runs `./app` if `g++` returned 0 (success).',
      reviewSection: 'rigor',
    },
    {
      id: 'cpp-0-001-quiz-4',
      type: 'choice',
      text: 'You edit `main.cpp` and save it. What must you do before `./hello` reflects your changes?',
      options: [
        'Nothing — the binary updates automatically when you save',
        'Recompile: `g++ main.cpp -o hello`',
        'Restart the terminal',
        'Run `source main.cpp`',
      ],
      answer: 'Recompile: `g++ main.cpp -o hello`',
      hints: ['The running program is the file `hello`, not the file `main.cpp`.'],
      explanation: 'Editing the `.cpp` source file does NOT change the binary. You must recompile with `g++` to translate the new source into a new executable. This is the fundamental difference between compiled and interpreted languages.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
