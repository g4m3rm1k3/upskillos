export default {
  id: 'cnc-logic-loops',
  slug: 'logic-and-loops',
  chapter: 'cnc-1',
  order: 22,
  title: 'Programmatic Control',
  subtitle: 'IF, GOTO, and WHILE Loops',
  tags: ['logic', 'WHILE', 'GOTO', 'IF', 'Roughing'],

  semantics: {
    core: [
      { symbol: 'WHILE [cond] DO n', meaning: 'The machine repeats the code between DO and END as long as the condition is true.' },
      { symbol: 'IF [cond] GOTO n', meaning: 'The machine jumps to a specific line number (N) if the condition is met.' },
      { symbol: 'GOTO n', meaning: 'An unconditional jump to line N.' },
      { symbol: 'EQ, NE, LT, GT, LE, GE', meaning: 'Comparison operators: Equal, Not Equal, Less Than, Greater Than, etc.' },
    ],
    rulesOfThumb: [
      'Infinite loops are dangerous! Always make sure your counter increments: #100 = #100 + 1.',
      'Control blocks should be clean and readable. Use comments to explain your jumps.',
      'Most machines limit you to 3 levels of nested loops.',
    ]
  },

  hook: {
    question: 'How do you make a program that automatically repeats itself until the part is finished?',
    realWorldContext:
      'Imagine you are roughing a block of steel. You need to take 10 passes, each 0.1 inches deep. ' +
      'Instead of typing the same toolpath 10 times, you write it once inside a **WHILE loop**. ' +
      'You tell the machine: "While the current depth is less than 1 inch, go 0.1 deeper and repeat." ' +
      'This is how complex adaptive machining is done.',
    previewVisualizationId: 'CNCLab',
  },

  intuition: {
    visualizations: [
      {
        id: 'CNCLab',
        props: {
          initialCode: '(LOOP ROUGHING) \n#100 = 0 (COUNT) \n \nWHILE [#100 LT 5] DO 1 \n  G01 X5.0 F50 \n  Y[#100 + 1] \n  X0 \n  #100 = #100 + 1 \nEND 1'
        },
        title: 'Logic & Loop Lab',
        caption: 'Hit "AUTO" and watch the tool. The machine repeats the rectangle path, but each time the counter (#100) increases, the Y-position changes. The WHILE loop automates the repetition.'
      },
      {
        id: 'GcodeNotebook',
        initialProps: {
          dialect: 'fanuc',
          initialCells: [
            {
              id: 'logic-1',
              label: '1 — IF-THEN branch',
              code: '; Conditional branch: only cut if #100 is big enough\nG21 G90 G54\n#100 = 35.0    (length — change to 10 to skip the cut)\n\nIF [#100 LT 20.0] GOTO 99   ; skip if too small\n\nG0 X0 Y0 Z5\nG1 Z-1 F300\nG1 X#100 F200               ; cut only runs if #100 >= 20\nG0 Z5\n\nN99 M30\n',
            },
            {
              id: 'logic-2',
              label: '2 — WHILE counter loop',
              code: '; WHILE loop: drill a row of 5 holes spaced 10 mm apart\nG21 G90 G54\n#100 = 0        (hole counter)\n#101 = 0.0      (current X position)\n\nG0 Z5\n\nWHILE [#100 LT 5] DO 1\n  G0 X#101 Y0\n  G1 Z-3 F200      (drill)\n  G0 Z5\n  #101 = #101 + 10  (advance X by 10 mm)\n  #100 = #100 + 1   (increment counter)\nEND 1\n\nM30\n',
            },
            {
              id: 'logic-3',
              label: '3 — Nested loops (grid of holes)',
              code: '; Nested loops: 4×3 grid of holes (4 columns, 3 rows)\nG21 G90 G54\n#100 = 0    (row counter)\n\nWHILE [#100 LT 3] DO 1\n  #101 = 0   (reset column counter each row)\n  WHILE [#101 LT 4] DO 2\n    G0 X[#101 * 15] Y[#100 * 15]\n    G1 Z-3 F200\n    G0 Z5\n    #101 = #101 + 1\n  END 2\n  #100 = #100 + 1\nEND 1\n\nM30\n',
            },
          ],
        },
        title: 'Logic & Loops — Interactive Notebook',
        caption: 'Run each cell in sequence. The Trace shows the toolpath that results from the logic. The Variables tab shows the counter values after each run. Try changing the loop limit in cell 2 from 5 to 8 — watch the trace extend.',
      },
    ],
    callouts: [
      {
        type: 'sequencing',
        title: 'Lesson 22 of 31 — Logic & Loops',
        body: 'Variables store data. Arithmetic computes from it. Logic and loops are what make the controller act on those results: branch when a condition is met, repeat until a counter reaches its limit. Together these four lessons (20–22) form the complete macro programming foundation.',
      },
      {
        type: 'definition',
        title: 'IF [condition] GOTO N_ — conditional branch',
        body: 'Tests a condition. If true, jumps execution to the block with that N-number. If false, continues to the next block. Condition operators: LT (<), LE (≤), GT (>), GE (≥), EQ (=), NE (≠). Example: IF [#100 GT 6] GOTO 900 — exit the section when counter exceeds 6.',
      },
      {
        type: 'definition',
        title: 'WHILE [condition] DO1 ... END1 — counted loop',
        body: 'Repeats the block between DO1 and END1 while the condition is true. The variable inside the condition MUST change inside the loop body or the loop runs forever. Nesting: DO1/END1, DO2/END2, DO3/END3 (up to 3 levels on Fanuc).',
      },
      {
        type: 'warning',
        title: 'Infinite loop: the counter must change inside the loop',
        body: 'WHILE [#100 LT 6] DO1 with no #100 = #100 + 1 inside the block runs until somebody presses RESET. The controller does not notice that anything is wrong. Always write the increment line immediately after the operation inside the loop.',
      },
      {
        type: 'insight',
        title: 'GOTO is a jump; loops are structured',
        body: 'GOTO can jump anywhere in the program — forward or backward. It is powerful but can create confusing spaghetti code. WHILE/DO/END is structured — it has a clear start and end. Prefer WHILE loops when you can; use GOTO for exit jumps and error handling.',
      },
    ],
    prose: [
      'A standard G-code program is a "Straight Line". It starts at the top and goes to the bottom. **Logic** turns it into a "Tree". It can branch (IF) or circle back (WHILE).',

      '**The "N" Number is a Signpost**: When you say `GOTO 100`, the interpreter stops what it\'s doing and scans the entire file until it finds a line starting with `N100`. Then it starts reading again from there.',

      '**Conditions are the Gatekeeper**: Macros use brackets `[ ]` for conditions. `[#100 EQ 5]` is a question: "Does the value in pocket #100 equal 5?". If Yes, the gate opens; if No, it stays shut. This allows the machine to make its own decisions based on sensor data (probing) or math.',
    ],
  },

  math: {
    prose: [
      'Logic uses boolean algebra (True/False).',
      
      'Comparisons: \n `LT` = < \n `LE` = ≤ \n `GT` = > \n `GE` = ≥ \n `EQ` = = \n `NE` = ≠',

      'Boolean Logic: \n You can combine questions using `AND`, `OR`, and `XOR`. \n `IF [[#1 EQ 5] AND [#2 LT 10]] GOTO 100` \n (Only jump if #1 is 5 AND #2 is less than 10).',
    ],
  },

  rigor: {
    prose: [
      '**Nested Loops**: You can put a loop inside a loop! This is perfect for 3D surfaces (one loop for X, one loop for Y). However, each `DO 1` must have a matching `END 1`. If you use `DO 2` inside `DO 1`, you must use `END 2` before you reach `END 1`.',
      
      '**Infinite Loop Protection**: On a real machine, an infinite loop would never stop until the user hits the RESET button. Always ensure your "Exit Condition" will eventually be met.',
    ],
  },

  examples: [
    {
      id: 'ex-cnc-while-loop',
      title: 'A Basic Loop Counter',
      problem: 'Write a loop that counts to 3 and stops.',
      code: '#1 = 1 \nWHILE [#1 LE 3] DO 1 \n  #1 = #1 + 1 \nEND 1',
      steps: [
        { expression: '#1 = 1', annotation: 'Start at 1.' },
        { expression: '#1 LE 3', annotation: 'Repeat as long as #1 is 3 or less.' },
        { expression: '#1 = #1 + 1', annotation: 'Increment so we eventually stop.' },
      ],
      conclusion: 'The code inside will execute exactly 3 times.',
    },
  ],

  quiz: [
    {
      id: 'cnc-logic-loops-quiz-1',
      type: 'choice',
      text: 'What does IF [#100 GE 10] GOTO 900 do when #100 is 10?',
      options: [
        'It jumps to the line N900',
        'It goes on with the next line',
        'It jumps 900 lines ahead',
        'It sets #100 to 900',
      ],
      answer: 'It jumps to the line N900',
      hints: ['Read GE as two words.'],
      explanation: 'GE means "greater than or equal to", and 10 is equal to 10, so the condition is true. GOTO looks for the label N900 and does not count lines.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-logic-loops-quiz-2',
      type: 'choice',
      text: 'In a WHILE loop, when is the condition checked?',
      options: [
        'After each round',
        'Only once, at the start',
        'All the time, also in the middle of a round',
        'Before each round, and before the first one too',
      ],
      answer: 'Before each round, and before the first one too',
      hints: ['What if it is false from the start?'],
      explanation: 'If it is false at the beginning, the body is never carried out. If it becomes false in the middle, the round is still finished.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-logic-loops-quiz-3',
      type: 'choice',
      text: 'Which line belongs to WHILE [#1 LT 5] DO2?',
      options: [
        'END1',
        'M99',
        'END2',
        'END5',
      ],
      answer: 'END2',
      hints: ['DO and END carry the same number.'],
      explanation: 'The number after DO and END must be the same, so that the controller knows which loop ends. It is a name, not a count.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-logic-loops-quiz-4',
      type: 'choice',
      text: 'Two loops, one inside the other: the outer runs 3 times, the inner 4 times each. How many holes are drilled?',
      options: [
        '7',
        '12',
        '4',
        '3',
      ],
      answer: '12',
      hints: ['Draw 3 rows with 4 holes.'],
      explanation: 'For each of the 3 rows the inner loop drills 4 holes. Remember to set the inner counter back to 0 at the start of each row, or only the first row is drilled.',
      reviewSection: 'math',
    },
    {
      id: 'cnc-logic-loops-quiz-5',
      type: 'choice',
      text: 'What is wrong with this nesting? DO1 ... DO2 ... END1 ... END2',
      options: [
        'The inner loop has to end before the outer one',
        'Nothing',
        'DO2 has to come before DO1',
        'Both loops need the same number',
      ],
      answer: 'The inner loop has to end before the outer one',
      hints: ['Close the box that you opened last.'],
      explanation: 'Loops have to lie one inside the other, like boxes. Crossed loops give an alarm. The right order is DO1, DO2, END2, END1.',
      reviewSection: 'rigor',
    },
  ],

  mentalModel: [
    'IF = The Fork in the road',
    'WHILE = The Roundabout',
    'N = The Signpost',
    'EQ/NE/LT = The Gatekeeper',
  ],
}
