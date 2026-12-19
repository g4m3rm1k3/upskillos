const lesson = {
  id: "cpp-0-003",
  slug: "input-with-cin",
  chapter: "cpp-0",
  order: 3,
  title: "Reading Input with cin",
  subtitle: "Accept user input at runtime — cin, getline, and the newline trap",
  tags: ["c++", "cpp", "cin", "input", "getline", "stdin", "iostream"],
  aliases: [
    "c++ user input",
    "cin c++",
    "read from keyboard c++",
    "getline c++",
    "c++ interactive program",
  ],

  hook: `Programs that can't read input are just glorified printouts. \`cin\` connects your program to the keyboard. Learn it and your programs stop being hard-coded demos — they become tools that respond to the user.`,

  mentalModel: [
    "**`cin >>` reads one whitespace-delimited token.** When the user types `Alice Smith`, `cin >> name` stores `Alice` and leaves ` Smith` waiting in the buffer. The `>>` operator is type-aware — it converts characters to `int`, `double`, or `string` depending on the variable type.",
    "**`getline` reads the whole line.** `cin >> name` stops at the first space. `getline(cin, name)` reads everything up to the newline, including spaces. Use it for names, sentences, or any multi-word input.",
    "**Watch for the newline trap.** After `cin >> x`, the `\\n` from pressing Enter is still in the buffer. If you then call `getline`, it reads that leftover `\\n` and gives you an empty string. Fix: call `cin.ignore()` between them to discard it.",
  ],

  intuition: {
    prose: [
      "**Start with `cin >>`.** It's the simplest read — one variable, one value. The `>>` operator skips leading whitespace and reads until the next whitespace. In a terminal the program stops at `cin >>` and waits for you to type. Here you type the answers in the box under the code before you run it, one a line.",
    ],
    visualizations: [
      {
        id: "CppLab",
        mathBridge: "**Run it. Then experiment:**\n\n- Change `int age` to `double age`. Type `25.5` in the box. What happens with `int age`, and what with `double age`?\n- Type `abc` instead of a number. The read fails, `age` becomes 0, and every later `cin >>` fails too.\n- Add a second variable `string city` and read it: `cin >> city`. Type both answers in the box.",
        props: {
          program: "input-with-cin/cin",
        },
      },
      {
        id: "CppLab",
        mathBridge: "**Chained extraction — run it then explore:**\n\n- Swap `double a, b` to `int a, b`. Does integer division trap you? Try `10 5` then `7 2`.\n- Add a third variable `double c` and chain it: `cin >> a >> b >> c`.\n- Change to read `a`, `b`, and a `char op` (`+`, `-`, `*`, `/`). Print a result based on `op`.",
        props: {
          program: "input-with-cin/multi",
        },
      },
    ],
  },

  rigor: {
    prose: [
      "**`getline` reads the whole line — including spaces.** `cin >> name` would give you `Alice` from `Alice Smith`. `getline` gives you `Alice Smith`. The tradeoff: `getline` always reads a string — you can't use it to directly read an int or double.",
      "**The newline trap.** When you type `25` and press Enter, the buffer contains `2`, `5`, `\\n`. `cin >> age` consumes `25` but leaves `\\n`. The next `getline` reads that `\\n` immediately and returns an empty string. `cin.ignore(1000, '\\n')` discards up to 1000 characters until it hits a newline — clearing the trap.",
    ],
    visualizations: [
      {
        id: "CppLab",
        mathBridge: "**getline — run it then explore:**\n\n- Type the name `Bob Jones Jr.` Does getline handle the space and the period?\n- Add `cout << fullName[0]` to print the first character. What does it print?\n- Use `fullName.substr(0, 5)` to print the first 5 characters.",
        props: {
          program: "input-with-cin/getline",
        },
      },
      {
        id: "CppLab",
        mathBridge: "**The newline trap and the fix — run it then experiment:**\n\n- Remove `cin.ignore(...)` and run again. What does the output show for the name?\n- Change `cin.ignore(1000, '\\n')` to just `cin.ignore()` — does it still work? What's the difference?\n- Add a second `cin >> ` read (e.g., `int score`) after the age, before the getline. Do you need two `cin.ignore()` calls or one?",
        props: {
          program: "input-with-cin/ignore",
        },
      },
      { id: 'CppPractice', props: { practice: 'input-with-cin' } },
    ],
    callouts: [
      {
        type: "warning",
        title: "The cin >> / getline mixing trap",
        body: "`cin >> x` leaves a `\\n` in the buffer. The next `getline` reads it and returns empty string. Always call `cin.ignore(1000, '\\n')` after your last `>>` before switching to `getline`.",
      },
      {
        type: "tip",
        title: "Check if input succeeded",
        body: "`if (cin >> x)` is true on success. For a validation loop: `while (!(cin >> value)) { cin.clear(); cin.ignore(1000, '\\n'); cout << \"Invalid, try again: \"; }` — reset the fail state, discard the bad input, prompt again.",
      },
    ],
  },

  examples: [
    {
      title: "Simple calculator with operator input",
      language: 'cpp',
      code: `double a, b;
char op;
cin >> a >> op >> b;   // reads: 10 + 5

if      (op == '+') cout << a + b;
else if (op == '-') cout << a - b;
else if (op == '*') cout << a * b;
else if (op == '/') {
    if (b == 0) cout << "Division by zero";
    else        cout << a / b;
}`,
    },
    {
      title: "Full name and age (correct pattern)",
      language: 'cpp',
      code: `int age;
cin >> age;
cin.ignore(1000, '\\n');   // clear the leftover newline

string name;
getline(cin, name);        // now reads "Alice Smith" correctly

cout << name << " is " << age << " years old.";`,
    },
  ],

  challenges: [
    {
      difficulty: "easy",
      problem:
        "Write a temperature converter. Read a Celsius value with `cin >>`, then print Fahrenheit (`F = C * 9.0/5.0 + 32`) and Kelvin (`K = C + 273.15`). Type a few temperatures in the box and compare: 100 gives 212 and 373.15.",
      hint: "Use `double celsius; cin >> celsius;` then apply the formulas.",
      walkthrough: [
        "double celsius; cout << \"Celsius: \"; cin >> celsius;",
        "double f = celsius * 9.0/5.0 + 32;",
        "double k = celsius + 273.15;",
        "Print both with labels",
      ],
    },
    {
      difficulty: "medium",
      problem:
        "Read a person's age (int) and full name (string with possible spaces). Use `cin.ignore()` between them. Print: `Hello, [name]! In 10 years you will be [age+10].` Then add an input validation loop so the program rejects non-positive ages.",
      hint: "Read age with `cin >>`, call `cin.ignore(1000, '\\n')`, then `getline` for the name.",
      walkthrough: [
        "int age; while (!(cin >> age) || age <= 0) { cin.clear(); cin.ignore(1000, '\\n'); }",
        "cin.ignore(1000, '\\n'); — clear the newline",
        "string name; getline(cin, name);",
        "cout << \"Hello, \" << name << \"! In 10 years you will be \" << age + 10 << \".\"",
      ],
    },
  ],

  quiz: [
    {
      id: 'cpp-0-003-quiz-1',
      type: 'choice',
      text: 'What does `cin >> name` store when the user types `Alice Smith`?',
      options: [
        'Alice Smith',
        'Alice',
        'Smith',
        'AliceSmith',
      ],
      answer: 'Alice',
      hints: ['`>>` stops at the first space.'],
      explanation: '`>>` reads one whitespace-delimited token. It stops at the first space, so `name` gets `Alice` and ` Smith\\n` remains in the buffer.',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-0-003-quiz-2',
      type: 'choice',
      text: 'After `cin >> age;`, why does `getline(cin, name)` often give an empty string?',
      options: [
        'getline doesn\'t work after >> on the same cin',
        'The \'\\n\' from pressing Enter is still in the buffer and getline reads it immediately',
        'You need to flush cin first with cin.flush()',
        'getline always returns empty on the first call',
      ],
      answer: 'The \'\\n\' from pressing Enter is still in the buffer and getline reads it immediately',
      hints: ['You typed a number and then pressed Enter. `>>` only took the number.'],
      explanation: '`cin >> age` consumes the number but leaves the `\\n` in the buffer. `getline` reads until a newline and finds it immediately, returning empty string. Fix: `cin.ignore()` between them.',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-0-003-quiz-3',
      type: 'choice',
      text: 'Which statement reads an entire line including spaces into a string?',
      options: [
        'cin >> line;',
        'getline(cin, line);',
        'cin.read(line);',
        'scanf("%s", line);',
      ],
      answer: 'getline(cin, line);',
      hints: ['Which of these knows about lines, and not only words?'],
      explanation: '`getline(cin, line)` reads all characters up to (but not including) the newline, including spaces. `cin >> line` stops at the first whitespace.',
      reviewSection: 'rigor',
    },
    {
      id: 'cpp-0-003-quiz-4',
      type: 'choice',
      text: 'What does `cin.ignore(1000, \'\\n\')` do?',
      options: [
        'Clears the cin fail state',
        'Discards up to 1000 characters from the buffer until a newline is found',
        'Reads and ignores the next 1000 integers',
        'Disables echo so typed characters aren\'t shown',
      ],
      answer: 'Discards up to 1000 characters from the buffer until a newline is found',
      hints: ['It is called between reading a number and reading a line. What is left over there?'],
      explanation: '`cin.ignore(n, delim)` discards up to `n` characters, stopping when it discards the delimiter. `cin.ignore(1000, \'\\n\')` is the standard way to consume the leftover newline (and any other junk) before calling `getline`.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
