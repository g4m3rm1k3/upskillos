export default {
  id: 'cnc-dialects',
  slug: 'controller-dialects',
  chapter: 'cnc-1',
  order: 27,
  title: 'Controller Dialects',
  subtitle: 'Fanuc vs. Siemens vs. Okuma',
  tags: ['Macro B', 'R-Parameters', 'UserTask', 'THINC', 'SINUMERIK'],

  semantics: {
    core: [
      { symbol: '#100 = 1.0', meaning: 'Fanuc and Haas: the standard Macro B syntax.' },
      { symbol: 'R100 = 1.0', meaning: 'Siemens SINUMERIK: R-parameters.' },
      { symbol: 'VC1 = 1.0', meaning: 'Okuma User Task. Common variables: V on lathes, VC on machining centers. For local variables you choose a name.' },
    ],
    rulesOfThumb: [
      'Fanuc is the "C" of the CNC world—terse, powerful, and industry-standard.',
      'Siemens is like "Python"—readable commands like `POCKET2` and `REPEAT`.',
      'Okuma lets you name local variables yourself, and numbers the common ones: V1 on a lathe, VC1 on a mill.',
    ]
  },

  hook: {
    question: 'How do you take a macro developed for a Fanuc mill and run it on a Siemens or Okuma lathe?',
    realWorldContext:
      'In a modern factory, you will likely have a mix of machines. ' +
      'A shop might have 10 Fanucs, 2 Siemens, and 5 Okumas. ' +
      'A master macro programmer doesn\'t just learn one system; they learn the **Underlying Logic** so they can translate between them. ' +
      'While the symbols change (# vs R vs V), the motion planner and the math remain identical.',
    previewVisualizationId: 'CNCLab',
  },

  intuition: {
    visualizations: [
      {
        id: 'CNCLab',
        props: {
          initialCode: '(SIEMENS STYLE) \nR1 = 5.0 (WIDTH) \nR2 = 3.0 (HEIGHT) \n \nG01 X=R1 Y=0 F100 \nY=R2 \nX=0 \nY=0 \n \n(FANUC STYLE) \n#1 = 5.0 \n#2 = 3.0 \n \nG01 X#1 Y0 F100 \nY#2 \nX0 \nY0'
        },
        title: 'Multi-Style Lab',
        caption: 'Notice how the same logic (drawing a rectangle) is expressed differently. Siemens often uses the equal sign (X=R1), while Fanuc appends the variable directly (X#1).',
      },
      {
        id: 'GcodeNotebook',
        type: 'GcodeNotebook',
        initialProps: {
          dialect: 'fanuc',
          initialCells: [
            {
              id: 'dialect-1',
              label: '1 — Fanuc Macro B: the most common standard',
              code:
                '; Fanuc Macro B — the dominant dialect in North American shops.\n' +
                '; Variables: #1-#33 local, #100-#199 common, #500-#999 permanent.\n' +
                '; Arithmetic requires square brackets: #1 = [#2 + #3]\n' +
                '; Access in motion: G1 X#1 (no equals sign)\n' +
                '; Conditional: IF [#100 GT 10] GOTO 100\n' +
                '; Loop: WHILE [#100 LT 6] DO1 ... END1\n' +
                '#100 = 40.0               ; width\n' +
                '#101 = 25.0               ; height\n' +
                'G21 G90\n' +
                'G0 X0 Y0 Z5\n' +
                'G1 Z-2 F100\n' +
                'G1 X#100 F300             ; Fanuc: variable used directly in word\n' +
                'G1 Y#101\n' +
                'G1 X0\n' +
                'G1 Y0\n' +
                'G0 Z5\n' +
                'M30\n',
            },
            {
              id: 'dialect-2',
              label: '2 — Siemens comparison: R-parameters, GUD, CYCLE calls',
              code:
                '; SIEMENS SINUMERIK syntax (shown as comments for reference — runs as Fanuc):\n' +
                '; R-parameters: R1=40.0 R2=25.0  (no # prefix)\n' +
                '; Access in motion: G1 X=R1      (equals sign required)\n' +
                '; Arithmetic: R3=R1+R2           (no brackets needed)\n' +
                '; Conditional: IF R1>10 GOTOF LABEL1\n' +
                '; Loop:        WHILE R1<6 ... ENDWHILE\n' +
                '; Cycles: CYCLE83(...)           (built-in drilling cycle call)\n' +
                '; Long var names: DEF REAL PART_WIDTH = 40.0\n' +
                '\n' +
                '; Equivalent Fanuc code (this actually runs in the simulator):\n' +
                '#1 = 40.0                 ; same as Siemens R1=40.0\n' +
                '#2 = 25.0                 ; same as R2=25.0\n' +
                'G21 G90\n' +
                'G0 X0 Y0 Z5\n' +
                'G1 Z-2 F100\n' +
                'G1 X#1 F300\n' +
                'G1 Y#2\n' +
                'G1 X0\n' +
                'G1 Y0\n' +
                'G0 Z5\n' +
                'M30\n',
            },
            {
              id: 'dialect-3',
              label: '3 — Okuma OSP: VC variables, loops with IF and GOTO',
              code:
                '; OKUMA OSP UserTask syntax (shown as comments — runs as Fanuc):\n' +
                '; Local variables: names you choose, such as DIA=40.0\n' +
                '; Common variables: VC1, VC2, ... on a mill; V1, V2, ... on a lathe\n' +
                '; Access in motion: G1 X=VC1      (equals sign, like Siemens)\n' +
                '; Conditional: IF [VC1 GT 10] N100   (brackets, like Fanuc)\n' +
                '; Loop: N10 IF [VC1 GE 6] N20 ... GOTO N10 ... N20\n' +
                '; Arithmetic: VC3=VC1+VC2\n' +
                '\n' +
                '; Translation table (same rectangle, three dialects):\n' +
                '; FANUC:   #100 = 40.0 → G1 X#100\n' +
                '; SIEMENS: R100 = 40.0 → G1 X=R100\n' +
                '; OKUMA:   VC100 = 40.0 → G1 X=VC100\n' +
                '; Each is a numbered box in memory. Different spelling, same concept.\n' +
                '#100 = 40.0\n' +
                'G21 G90\n' +
                'G0 X0 Y0 Z5\n' +
                'G1 Z-2 F100\n' +
                'G1 X#100 F300\n' +
                'G0 Z5\n' +
                'M30\n',
            },
          ],
        },
        title: 'Controller Dialects — Fanuc, Siemens, Okuma',
        caption: 'Cell 1: Fanuc Macro B with square bracket syntax and # prefix. Cell 2: Siemens R-parameter style — X=R1 equals-sign access, no brackets needed. Cell 3: Okuma OSP VC variables, X=VC1 as in Siemens and [ ] conditions as in Fanuc. All three express the same geometry.',
      },
    ],
    callouts: [
      {
        type: 'sequencing',
        title: 'Lesson 27 of 31 — Controller Dialects',
        body: 'You have learned Fanuc Macro B throughout this course. This lesson shows you how to read a Siemens or Okuma program and translate it. The logic is identical — only the spelling changes.',
      },
      {
        type: 'definition',
        title: 'The three major CNC controller families',
        body: 'Fanuc (dominant in North America and Asia — uses # variables, brackets, Macro B syntax). Siemens SINUMERIK (dominant in Europe — uses R parameters, GUD named variables, CYCLE calls). Okuma OSP (known for stability — uses V or VC variables, conditions in brackets, and IF with GOTO for loops).',
      },
      {
        type: 'definition',
        title: 'Variable naming: the first difference you see',
        body: 'Fanuc: #100 = value, access as X#100. Siemens: R100 = value, access as X=R100. Okuma: VC100 = value, access as X=VC100. All three refer to the same concept — a numbered register that holds a floating-point value. The # vs R vs VC prefix is purely dialect.',
      },
      {
        type: 'insight',
        title: 'Brackets and equals signs',
        body: 'An assignment looks alike everywhere: #1 = #2 + #3, R1 = R2 + R3, VC1 = VC2 + VC3. The difference comes when an expression stands in a word. Fanuc puts it in brackets right after the letter: X[#2 + #3]. Siemens and Okuma put an equals sign there: X=R2+R3, X=VC2+VC3. Grouping uses [ ] in Fanuc and Okuma, and ( ) in Siemens. In Fanuc, round parentheses are a comment, so copying them over makes part of the formula disappear.',
      },
      {
        type: 'insight',
        title: 'Read the specific machine manual — options vary',
        body: 'Controller firmware versions, installed options, and machine builder customizations can change which macro features are available on a specific machine. "Fanuc" is not one controller — it is a family with dozens of models. Always check the Programming Manual for the exact machine you are programming.',
      },
    ],
    prose: [
      'Think of dialects as **Slang**. In one part of the world, a "fizzy drink" is "Soda". In another, it’s "Pop". But it’s the same drink. Similarly, #100 and R100 are just local names for a piece of memory.',

      '**Siemens (High-Level)**: Siemens controllers are designed to feel more like modern computer programming. They allow for long variable names (`PART_LENGTH = 100.0`) and have built-in "Cycles" for common operations like drilling or milling.',

      '**Okuma (Reliability)**: Okuma UserTask is known for its incredible stability and tight integration with the machine hardware. Common variables, shared by all programs, are called `VC1`, `VC2` on a machining center and `V1`, `V2` on a lathe. A local variable gets a name that you choose, such as `DIA = 10.5`.',
    ],
  },

  math: {
    prose: [
      '**Variable Mapping Matrix**: \n' +
      '| Feature | Fanuc | Siemens | Okuma | \n' +
      '| :--- | :--- | :--- | :--- | \n' +
      '| Local | #1 - #33 | LUD: your own name, with DEF | your own name | \n' +
      '| Shared | #100 - #199 | R0, R1, R2 ... | VC1 ... (mill), V1 ... (lathe) | \n' +
      '| Kept after power-off | #500 - #999 | R parameters, GUD | see the manual | \n' +
      '| Assignment | #100 = 10 | R1 = 10 | VC1 = 10 | \n' +
      '| Access | X#100 | X=R1 | X=VC1 |'
    ],
  },

  rigor: {
    prose: [
      '**Syntax nuances**: Fanuc compares with letters (`GT`, `EQ`), and so does Okuma. Siemens uses signs: `>`, `==`, `<>`. ' +
      'Always refer to the machine’s specific Programming Manual, as "Option Boards" on the machine can change which macro features are enabled.',
    ],
  },

  examples: [
    {
      id: 'ex-cnc-translation',
      title: 'Translating Incremental Logic',
      problem: 'Translate "Move X by variable width" to all three dialects.',
      code: 'Fanuc: G01 U#1 \nSiemens: G01 X=IC(R1) \nOkuma: G91 G01 X=VC1',
      steps: [
        { expression: 'U#1', annotation: 'On a Fanuc lathe, U is an incremental X. A mill has no U for this: use G91 G01 X#1.' },
        { expression: 'IC(R1)', annotation: 'Siemens IC() function is Incremental.' },
      ],
      conclusion: 'The implementation changes, but the goal (Incremental X move) is identical.',
    },
  ],

  quiz: [
    {
      id: 'cnc-dialects-quiz-1',
      type: 'choice',
      text: 'The Fanuc line is G1 X#100. How does it look in Siemens?',
      options: [
        'G1 XR100',
        'G1 X=R100',
        'G1 X#R100',
        'G1 X(100)',
      ],
      answer: 'G1 X=R100',
      hints: ['One sign goes, another one comes.'],
      explanation: 'Siemens has R-parameters, and wants an equals sign between the letter and a variable. Okuma does the same with X=VC100.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-dialects-quiz-2',
      type: 'choice',
      text: 'What does VC1 mean on an Okuma machining center?',
      options: [
        'Common variable number 1, shared by all programs',
        'Vertical cycle 1',
        'A variable that only this program sees',
        'Cutting speed 1',
      ],
      answer: 'Common variable number 1, shared by all programs',
      hints: ['C stands for common.'],
      explanation: 'VC is "common variable". Local variables get a name that you choose, such as DIA=40.0.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-dialects-quiz-3',
      type: 'choice',
      text: 'Somebody copies R3=(R1+R2)*2 from a Siemens to a Fanuc, changes the letters and leaves the parentheses. What goes wrong?',
      options: [
        'Nothing',
        'Fanuc adds the numbers twice',
        'The result is in inches',
        'Fanuc takes what is in ( ) as a comment, so the sum disappears',
      ],
      answer: 'Fanuc takes what is in ( ) as a comment, so the sum disappears',
      hints: ['What are ( ) used for in Fanuc G-code?'],
      explanation: 'On a Fanuc it must be #3=[#1+#2]*2. Depending on what is left of the line, you get an alarm or, worse, a wrong number.',
      reviewSection: 'rigor',
    },
    {
      id: 'cnc-dialects-quiz-4',
      type: 'choice',
      text: 'Okuma code says N10 IF [VC1 GE 6] N20, then some moves, then GOTO N10, then N20. What is the same in Fanuc?',
      options: [
        'WHILE [#100 GE 6] DO1 ... END1',
        'IF [#100 GE 6] GOTO 10',
        'WHILE [#100 LT 6] DO1 ... END1',
        'G65 P10 A6',
      ],
      answer: 'WHILE [#100 LT 6] DO1 ... END1',
      hints: ['Leave at 6 or more. So stay at ...?'],
      explanation: 'The IF says when to leave the loop, and WHILE says when to go on. So the test is turned round: GE becomes LT.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-dialects-quiz-5',
      type: 'choice',
      text: 'You have to bring a macro to a controller that you do not know. What do you do first?',
      options: [
        'Replace # by R everywhere and try it out',
        'Understand what it has to do, then look up how that controller writes variables, conditions and loops',
        'Run it in rapid to find the mistakes',
        'Give up: macros cannot be moved',
      ],
      answer: 'Understand what it has to do, then look up how that controller writes variables, conditions and loops',
      hints: ['What stays the same, and what changes?'],
      explanation: 'The logic is the same on all of them. The spelling, the options and the numbers of the system variables are not, and for those there is the manual of the machine.',
      reviewSection: 'intuition',
    },
  ],

  mentalModel: [
    '# = Fanuc ID/Tag',
    'R = Siemens Register',
    'V = Okuma Variable',
    'X=R1 = Siemens Target Assignment',
    'X#1 = Fanuc Target Access',
  ],
}
