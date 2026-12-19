export default {
  id: 'cnc-program-structure',
  slug: 'program-structure',
  chapter: 'cnc-1',
  order: 3,
  title: 'Program Structure',
  subtitle: 'Blocks, Words, and the Anatomy of G-Code',
  tags: ['block', 'word', 'address', 'O-number', 'N-number', 'comment', 'EOB', 'program format'],
  aliases: 'G-code program structure block word address O number N number comment EOB end of block anatomy of G-code line format',
  timeToComplete: 15,
  coreConcept: 'A G-code program is a sequence of blocks (lines); each block contains words (letter + number pairs) that tell the controller the motion type, coordinates, feedrate, spindle state, and miscellaneous functions. Every professional program begins with a safety block that sets known modal state.',
  prerequisites: ['cnc-units-measurement'],
  nextLesson: 'modal-groups',

  semantics: {
    core: [
      { symbol: 'Program (O-number)', meaning: 'A complete G-code file, identified by an O-number (e.g. O1234). This is the file name inside the controller.' },
      { symbol: 'Block', meaning: 'One line of G-code. The controller reads and executes one block at a time. Also called a "record" or "line".' },
      { symbol: 'Word', meaning: 'A single address letter + number pair within a block. E.g. X1.5, G01, F20. Each block can contain multiple words.' },
      { symbol: 'Address', meaning: 'The letter part of a word (G, M, X, Y, Z, F, S, T, H, D, R, P, Q, L, N). Tells the controller what type of data follows.' },
      { symbol: 'N-Number', meaning: 'An optional sequence number at the start of a block (e.g. N100). Used for organization, searching, and error reporting. Not required.' },
      { symbol: 'Comment', meaning: 'Text inside parentheses ( ) that the controller ignores. Used for documentation and readability.' },
      { symbol: 'EOB', meaning: 'End Of Block — the invisible line terminator character (LF on modern systems). Signals the end of one block and the start of the next.' },
      { symbol: '%', meaning: 'Program delimiter — appears at the very beginning and end of some G-code files. Used by DNC (drip-feed) systems to mark file boundaries.' },
    ],
    rulesOfThumb: [
      'Each line of G-code is a block. Each block is read and executed completely before the next one starts (except during look-ahead).',
      'Order of words within a block generally does not matter to the controller — G01 X1.0 F20 is the same as F20 X1.0 G01.',
      'Comments cost nothing. Use them generously. The machine ignores them, but the next programmer (or future you) will thank you.',
      'N-numbers are optional but strongly recommended. Use them in increments of 10 (N10, N20...) to leave room for insertions.',
    ]
  },

  hook: {
    question: 'What exactly is a "line" of G-code, and what rules does the controller use to decode it?',
    realWorldContext:
      'A G-code file is a plain text file. Open one in Notepad and you will see rows of letters and numbers. ' +
      'The controller reads this file like reading a recipe: one instruction at a time, top to bottom. ' +
      'Each line (called a **block**) is a collection of **words** (address-number pairs). ' +
      'The controller parses each word — "this is a G-code", "this is an X-coordinate", "this is a feedrate" — ' +
      'and builds a complete motion command from the whole block. ' +
      'Understanding this grammar is what separates someone who can read G-code from someone who can only copy it.',
    previewVisualizationId: 'CNCLab',
  },

  intuition: {
    visualizations: [
      {
        id: 'CNCLab',
        props: {
          initialCode:
            'O0100                      (PROGRAM NAME / NUMBER)\n' +
            '(=== ANNOTATED EXAMPLE PROGRAM ===)\n' +
            '(Demonstrates all word types in one short program)\n' +
            '\n' +
            'N10  G21 G90 G17           (Units: metric, Absolute, XY plane)\n' +
            'N20  G00 X0 Y0 Z5.0        (Rapid to safe height above work zero)\n' +
            'N30  T1 M06                (Tool 1, execute tool change)\n' +
            'N40  S1500 M03             (Spindle: 1500 RPM, clockwise)\n' +
            'N50  G43 H1 Z5.0           (Activate tool length offset H1)\n' +
            'N60  G00 X10.0 Y10.0       (Rapid to cut start)\n' +
            'N70  G01 Z-3.0 F50.0       (Plunge to depth at 50 mm/min)\n' +
            'N80  X50.0 F200.0          (Cut right at 200 mm/min)\n' +
            'N90  Y40.0                 (Cut up - G01 is modal)\n' +
            'N100 X10.0                 (Cut left - G01 is modal)\n' +
            'N110 Y10.0                 (Cut down - close the square)\n' +
            'N120 G00 Z5.0              (Rapid retract)\n' +
            'N130 M05                   (Spindle stop)\n' +
            'N140 G28 G91 Z0            (Return Z to machine home)\n' +
            'N150 M30                   (End of program, rewind)'
        },
        title: 'Fully Annotated G-Code Program',
        caption: 'Read each line. Every word has a purpose. The N-numbers help you find lines. The comments explain intent. Run the program and watch the toolpath — then look back at the code and trace which lines drew which moves.',
      },
      {
        id: 'GcodeNotebook',
        type: 'GcodeNotebook',
        initialProps: {
          dialect: 'fanuc',
          initialCells: [
            {
              id: 'struct-1',
              label: '1 — Strip a program to its absolute minimum',
              code:
                '; What is the LEAST a working program needs?\n' +
                '; Answer: one motion command and an end.\n' +
                '; Remove words one at a time and see what still runs.\n' +
                'G0 X50 Y50          ; G-word + axis words = one valid block\n' +
                'M30                 ; end — required\n' +
                '\n' +
                '; Now add back the safety line:\n' +
                '; G21 G90 G17 G40 G49 G80\n' +
                '; G0 X50 Y50\n' +
                '; M30\n',
            },
            {
              id: 'struct-2',
              label: '2 — N-numbers are labels, not line numbers',
              code:
                '; N-numbers let you jump to a block with GOTO.\n' +
                '; They are OPTIONAL. The controller does not care about the order.\n' +
                '; Delete any N-word below — the program still runs identically.\n' +
                'G21 G90\n' +
                'N10  G0 X0 Y0       ; N10 is a label, not required\n' +
                'N20  G1 X30 F200\n' +
                'N30  G1 Y30\n' +
                'N40  G1 X0\n' +
                'N50  G1 Y0\n' +
                'N60  M30\n' +
                '\n' +
                '; Try running without any N-words — same result:\n' +
                '; G21 G90\n' +
                '; G1 X30 F200   Y30   X0   Y0\n' +
                '; M30\n',
            },
            {
              id: 'struct-3',
              label: '3 — Every word in a block fires together',
              code:
                '; Multiple words in one block = simultaneous effect.\n' +
                '; This block: switch to G01, set feedrate, AND move — all at once:\n' +
                'G21 G90\n' +
                'G0 X0 Y0\n' +
                '; --- ONE block that does three things ---\n' +
                'G1 X50 F300         ; G1 (motion mode) + X50 (target) + F300 (feedrate)\n' +
                '; Compare: splitting into three blocks does the SAME thing:\n' +
                '; G1\n' +
                '; X50\n' +
                '; F300\n' +
                '; (but splitting is bad practice — keep related words together)\n' +
                'G0 X0\n' +
                'M30\n',
            },
          ],
        },
        title: 'Program Structure — Build It Word by Word',
        caption: 'Cell 1: find the absolute minimum program. Cell 2: N-numbers are labels, not required. Cell 3: multiple words in one block act simultaneously. Each cell removes the mystery of what G-code "grammar" actually means.',
      },
    ],
    prose: [
      '**The Block = The Sentence**: A block is a single complete instruction. The controller reads the entire block, processes all the words in it, then acts. N10 G21 G90 G17 is one block containing three words (G21, G90, G17). They all take effect simultaneously when that block is executed.',

      '**Word Types and What They Do**:\n' +
      '- **G-words** (Preparatory): Define the mode or action type. G00 = rapid, G01 = linear feed, G90 = absolute mode. Can have multiple G-words per block if they are from different modal groups.\n' +
      '- **M-words** (Miscellaneous): Machine functions. M03 = spindle on CW, M06 = tool change, M30 = program end. Usually only one M-word per block.\n' +
      '- **Axis words** (X, Y, Z, A, B, C): The target coordinates for the move.\n' +
      '- **F-word**: Feedrate. The cutting speed in ipm or mm/min.\n' +
      '- **S-word**: Spindle speed in RPM (or surface feet/meters per minute in CSS mode).\n' +
      '- **T-word**: Tool number. Selects which tool from the carousel (e.g., T5).\n' +
      '- **H-word**: Tool length offset register number, used with G43.\n' +
      '- **D-word**: Cutter diameter offset register number, used with G41/G42.\n' +
      '- **R-word**: Radius value for arcs (G02/G03) or the R-plane in canned cycles.\n' +
      '- **P, Q, L-words**: Parameters for canned cycles, subprogram calls (L = repeat count), dwell time.',

      '**The O-Number — Program Identity**: Every Fanuc program starts with an O-number: O0100, O2001, etc. The O-number is the file name inside the controller\'s memory. It can be 1 to 4 digits (1–9999 on Fanuc 0i; up to 8 digits on 30i). When the operator selects a program to run, they search by O-number.',

      '**Comments — Free Documentation**: Anything between parentheses () is a comment. The controller skips it entirely. Use comments to label program sections, explain tool choices, state operation names, or warn about danger zones. There is no penalty for comments — use them freely. Some controllers also use a semicolon (;) as a comment start for the rest of the line.',

      '**Block Order in a Typical Program**:\n' +
      '1. O-number (program name)\n' +
      '2. Setup block: G20/G21, G90, G17 (units, absolute/incremental, plane)\n' +
      '3. Tool call: T-word, M06\n' +
      '4. Spindle start: S-word, M03\n' +
      '5. Tool length offset: G43 H-word\n' +
      '6. Rapid to start: G00 to safe position\n' +
      '7. Cutting moves: G01, G02, G03\n' +
      '8. Retract: G00 Z to safe height\n' +
      '9. Spindle stop: M05\n' +
      '10. Return to home: G28\n' +
      '11. End: M30',
    ],
  },

  math: {
    prose: [
      'A G-code block is parsed left-to-right. The controller uses a formal grammar to decode each word. Conceptually, each block maps to a command tuple:',
      '$\\text{Block} = \\{G_{\\text{motion}},\\; G_{\\text{mode}},\\; X,\\; Y,\\; Z,\\; F,\\; S,\\; T,\\; \\ldots\\}$',
      'Words that are missing in a block are inherited from the **modal state** — the previous active value. This is why N80 can say just X50.0 without repeating G01 F200.0 from N70. The modal state keeps G01 and F50 active.',
      'The controller\'s internal state machine can be written as a transition function:',
      '$\\text{State}_{n+1} = \\text{Update}(\\text{State}_n,\\; \\text{Block}_n)$',
      'Each block potentially changes some subset of the modal state. Words not present in the block leave their modal values unchanged.',
    ],
  },

  rigor: {
    prose: [
      '**Multiple G-Codes per Block**: A block can contain multiple G-codes, but only if they come from different modal groups. You cannot have G00 and G01 in the same block (both are Group 1 — motion). But you can have G00 G90 G21 (motion, distance mode, units — all different groups). The controller executes them all for that block.',

      '**Only One M-Code per Block (Fanuc rule)**: Unlike G-codes, most Fanuc controllers only allow one M-code per block. Some newer Fanuc variants allow two. Check your specific controller manual. Always putting one M-code per block is the safe practice.',

      '**Block Skip — The Slash (/)**: A block starting with a forward slash (/) is a "block skip" or "optional stop" block. If the operator has the Block Skip switch ON, the controller ignores that entire block. This is used for optional moves or debugging: /N100 G01 X5.0 will be skipped when Block Skip is enabled.',

      '**Sequence Numbers Are Not Line Numbers**: N-numbers do not have to be sequential or in order. N10 can come after N500. The controller does not execute blocks in N-number order — it reads them top-to-bottom in the file. N-numbers are only reference labels for GOTO, searching, and error messages.',
    ],
  },

  examples: [
    {
      id: 'ex-cnc-parse-block',
      title: 'Parsing a Block',
      problem: 'Parse every word in this block: N80 G01 X25.4 Y12.7 F200.0',
      steps: [
        { expression: 'N80', annotation: 'Sequence number 80. Optional reference label. Does not affect motion.' },
        { expression: 'G01', annotation: 'G-word, Group 1: Activate Linear Interpolation (feed) mode.' },
        { expression: 'X25.4', annotation: 'Axis word: target X = 25.4 (mm in G21 mode = exactly 1.000 inch).' },
        { expression: 'Y12.7', annotation: 'Axis word: target Y = 12.7 mm (= 0.500 inch).' },
        { expression: 'F200.0', annotation: 'F-word: feedrate = 200 mm/min (≈ 7.87 ipm).' },
      ],
      conclusion: 'The controller reads this block as: "Perform a linear interpolation move to X=25.4, Y=12.7 at 200 mm/min." All five words work together to form one complete command.',
    },
    {
      id: 'ex-cnc-program-anatomy',
      title: 'Identifying the Sections of a Program',
      problem: 'Label the function of each line in this short program fragment.',
      code: 'O0200\nG21 G90\nT2 M06\nS2000 M03\nG43 H2\nG00 X0 Y0\nG01 Z-5.0 F50\nM30',
      steps: [
        { expression: 'O0200', annotation: 'Program identification number. This program is stored as "O0200" in the controller.' },
        { expression: 'G21 G90', annotation: 'Setup block. G21 = metric mode. G90 = absolute coordinates. Both take effect immediately.' },
        { expression: 'T2 M06', annotation: 'Tool selection and tool change. T2 = prepare tool #2 in carousel. M06 = execute the physical swap.' },
        { expression: 'S2000 M03', annotation: 'Spindle: 2000 RPM, clockwise (M03). Spindle starts spinning.' },
        { expression: 'G43 H2', annotation: 'Activate tool length offset register H2 for tool #2.' },
        { expression: 'G00 X0 Y0', annotation: 'Rapid position to work zero XY. Z unchanged.' },
        { expression: 'G01 Z-5.0 F50', annotation: 'Plunge to 5mm depth at 50 mm/min feedrate.' },
        { expression: 'M30', annotation: 'Program end. Stop spindle, coolant. Rewind program pointer to the start.' },
      ],
      conclusion: 'Every real program follows this basic pattern: setup → tool → spindle → offsets → position → cut → end.',
    },
  ],

  quiz: [
    {
      id: 'cnc-program-structure-quiz-1',
      type: 'choice',
      text: 'What is one line of a G-code program called?',
      options: [
        'A block',
        'A word',
        'A cycle',
        'A register',
      ],
      answer: 'A block',
      hints: ['A word is only a part of it.'],
      explanation: 'A block is one line, and a block is made of words such as G01, X5.0 or F200. The controller carries out block after block.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-program-structure-quiz-2',
      type: 'choice',
      text: 'What does N100 at the start of a line do?',
      options: [
        'It makes the line run as number 100',
        'It repeats the line 100 times',
        'It waits for 100 ms',
        'It gives the line a label, which a jump or a person can refer to',
      ],
      answer: 'It gives the line a label, which a jump or a person can refer to',
      hints: ['Would the program run differently if you swapped two N-numbers?'],
      explanation: 'The controller runs lines in the order in which they stand, whatever their N-numbers are. The number is a name: a GOTO can aim at it, and you can find the line on the screen.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-program-structure-quiz-3',
      type: 'choice',
      text: 'N70 G01 Z-3.0 F50.0, and then N80 X50.0. What does N80 do?',
      options: [
        'It goes to X50.0 in rapid',
        'Nothing: it has no G-code',
        'It feeds to X50.0 at F50.0, at the same depth',
        'It feeds to X50.0 and back to Z0',
      ],
      answer: 'It feeds to X50.0 at F50.0, at the same depth',
      hints: ['What is not written is taken over from before.'],
      explanation: 'G01 and F50.0 are modal, so they still hold in N80. Z is not mentioned, so it stays at -3.0.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-program-structure-quiz-4',
      type: 'choice',
      text: 'What does the controller do with (FINISH PASS, 6MM END MILL)?',
      options: [
        'It picks the 6 mm tool',
        'Nothing: text in parentheses is a comment',
        'It stops and waits for the operator',
        'It gives an alarm: M06 is missing',
      ],
      answer: 'Nothing: text in parentheses is a comment',
      hints: ['Who is this text written for?'],
      explanation: 'Comments are for people. That is also why you cannot use round parentheses for math in a Fanuc macro: the controller would skip it.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-program-structure-quiz-5',
      type: 'choice',
      text: 'Why do many programmers number N10, N20, N30 and not 1, 2, 3?',
      options: [
        'So that a line can be put in between without numbering everything again',
        'The controller only accepts multiples of 10',
        'Each number is the time in milliseconds',
        'It makes the program shorter',
      ],
      answer: 'So that a line can be put in between without numbering everything again',
      hints: ['What do you do when you have forgotten a line?'],
      explanation: 'Between N20 and N30 there is room for N25. The controller does not care about the gaps.',
      reviewSection: 'intuition',
    },
  ],

  mentalModel: [
    'Block = one line = one instruction.',
    'Word = address letter + number (G01, X1.5, F20).',
    'O-number = program filename inside the controller.',
    'N-numbers = optional labels, not execution order.',
    'Comments () = free documentation; machine ignores them.',
    'Missing words = inherited from modal state.',
  ],
}
