export default {
  id: 'cnc-absolute-incremental',
  slug: 'absolute-vs-incremental',
  chapter: 'cnc-1',
  order: 5,
  title: 'Absolute vs Incremental',
  subtitle: 'G90 / G91 — Where Am I Going vs How Far Do I Go?',
  tags: ['G90', 'G91', 'absolute', 'incremental', 'distance mode', 'coordinate mode', 'modal', 'RS-274', 'error propagation'],
  aliases: 'G90 G91 absolute incremental distance mode coordinate mode error propagation cumulative error modal group 3',
  timeToComplete: 15,
  coreConcept: 'G90 (absolute) measures every coordinate from Work Zero; G91 (incremental) measures every coordinate from the current tool position. Absolute mode is standard for most programs; incremental mode is used for patterns but introduces cumulative error risk — a single wrong number in G91 shifts every subsequent move.',
  prerequisites: ['cnc-modal-groups'],
  nextLesson: 'machine-home',

  semantics: {
    core: [
      { symbol: 'G90', meaning: 'Absolute Mode: All coordinates are measured from the active Work Zero (the origin). X1.0 always means "go to position 1.0 from zero".' },
      { symbol: 'G91', meaning: 'Incremental Mode: All coordinates are measured from the CURRENT tool position. X1.0 means "move 1.0 from wherever you are now".' },
      { symbol: 'Work Zero', meaning: 'The origin (0,0,0) of the active work coordinate system (G54). Absolute coordinates are measured from here.' },
      { symbol: 'Current Position', meaning: 'Where the tool tip is right now. Incremental moves add to this.' },
      { symbol: 'Modal Group 03', meaning: 'G90 and G91 are modal and belong to the same group (per Fanuc/RS-274). Only one can be active at a time; the last one issued wins.' },
      { symbol: 'Default Mode', meaning: 'Most modern controls (Fanuc, Haas, Siemens) power up or reset to G90 absolute mode, but NEVER assume this — always declare explicitly.' },
    ],
    rulesOfThumb: [
      'G90 (absolute) is the default and safest mode for most CNC work. Use it for all cutting moves.',
      'G91 (incremental) is useful for: G28 home returns, drilling patterns, bolt circles, and situations where relative distance is the natural way to think.',
      'Never leave G91 active at the end of a program. If the controller does not reset itself, the next program starts in incremental mode, and its first move goes to the wrong place.',
      'In G90: repeating the same coordinate command does nothing (tool is already there). In G91: it moves again each time.',
      'Always declare G90 (and G17/G40/G49/G80) at the very start of every program and after every tool change. This establishes a known safe state.',
      'Power-on, M30, or RESET usually defaults to G90 — but explicit declaration prevents inherited-mode disasters from previous programs.',
    ]
  },

  hook: {
    question: 'If I say "move to position 5.0", does that mean 5.0 inches from zero, or 5.0 inches from where you are now?',
    realWorldContext:
      'Imagine giving directions to a new city. You could say: "Drive to 123 Main Street" (absolute — a fixed address). ' +
      'Or you could say: "Drive 3 blocks north from here" (incremental — relative to current position). ' +
      'Both work, but they fail differently. If you\'re already on Main Street, the first direction gets you there reliably. ' +
      'But if you miscount blocks with the second method, every subsequent turn is wrong. ' +
      'G90 (absolute) and G91 (incremental) are the CNC equivalents of these two navigation strategies. ' +
      'Choosing the right one for each situation — and understanding why errors compound in incremental mode — is essential for safe programming. ' +
      'This distinction has saved (and crashed) more parts than any other modal command in CNC history.',
    previewVisualizationId: 'CNCLab',
  },

  intuition: {
    visualizations: [
      {
        id: 'CNCLab',
        props: {
          initialCode:
            '(ABSOLUTE vs INCREMENTAL COMPARISON)\n' +
            '(Both programs draw the same L-shape)\n' +
            '\n' +
            '(--- ABSOLUTE MODE (G90) ---)\n' +
            '(Every coordinate is from work zero)\n' +
            'G21 G90\n' +
            'G00 X0 Y0\n' +
            'G01 X30.0 F100  (Go TO position 30 from zero)\n' +
            'G01 Y20.0       (Go TO position 20 from zero)\n' +
            'G01 X0          (Go TO position 0 from zero)\n' +
            '\n' +
            'G00 X0 Y0\n' +
            '\n' +
            '(--- INCREMENTAL MODE (G91) ---)\n' +
            '(Every coordinate is added to current position)\n' +
            'G91\n' +
            'G01 X30.0 F100  (Move 30 FROM HERE)\n' +
            'G01 Y20.0       (Move 20 FROM HERE)\n' +
            'G01 X-30.0      (Move -30 FROM HERE - note negative!)\n' +
            '\n' +
            'G90             (ALWAYS switch back to absolute!)\n' +
            'G00 X0 Y0\n' +
            'M30'
        },
        title: 'G90 vs G91 Comparison Lab',
        caption: 'Both sections draw the same L-shape. Notice how G91 uses relative distances (30, 20, -30) while G90 uses absolute positions (30, 20, 0). Also notice: G91 needs a NEGATIVE number to go back left; G90 just says X0. Absolute mode is more readable and less error-prone.',
      },
      {
        id: 'ErrorAccumulationLab',
        title: 'One Typing Mistake, Two Programs',
        caption: 'The same mistake moves one hole in G90 and every hole after it in G91. Predict how many before you run it.',
      },
      {
        id: 'GcodeNotebook',
        type: 'GcodeNotebook',
        initialProps: {
          dialect: 'fanuc',
          initialCells: [
            {
              id: 'abs-1',
              label: '1 — Same shape: G90 (absolute) vs G91 (incremental)',
              code:
                '; Both sections cut the same staircase.\n' +
                '; G90: coordinates are POSITIONS from work zero.\n' +
                '; G91: coordinates are DISTANCES from current position.\n' +
                'G21\n' +
                '\n' +
                '; ── G90 ABSOLUTE ──\n' +
                'G90\n' +
                'G0 X0 Y0\n' +
                'G1 X20 F200          ; go TO X=20\n' +
                'G1 X20 Y20           ; go TO X=20, Y=20 (X did not move!)\n' +
                'G1 X40 Y20           ; go TO X=40\n' +
                'G1 X40 Y40           ; go TO Y=40\n' +
                'G0 X0 Y0\n' +
                '\n' +
                '; ── G91 INCREMENTAL ──\n' +
                'G91\n' +
                'G0 X0 Y0\n' +
                'G1 X20 F200          ; move +20 from current\n' +
                'G1 Y20               ; move +20 in Y from current\n' +
                'G1 X20               ; move +20 in X from current\n' +
                'G1 Y20               ; move +20 in Y from current\n' +
                'G90                  ; ALWAYS restore G90 at the end\n' +
                'G0 X0 Y0\n' +
                'M30\n',
            },
            {
              id: 'abs-2',
              label: '2 — Error propagation: why G91 is risky',
              code:
                '; A single 0.5mm typo in G91 corrupts EVERY move after it.\n' +
                '; In G90, the same typo only affects ONE move — then self-corrects.\n' +
                'G21\n' +
                '\n' +
                '; ── G90: typo on step 2 (X19.5 instead of X20) ──\n' +
                'G90\n' +
                'G0 X0 Y0\n' +
                'G1 X20 F200          ; correct — lands at X=20\n' +
                'G1 X19.5 Y20         ; TYPO — lands at X=19.5 (0.5 off)\n' +
                'G1 X40 Y40           ; SELF-CORRECTS — G90 goes to X=40 regardless\n' +
                'G0 X0 Y0\n' +
                '\n' +
                '; ── G91: same typo propagates ──\n' +
                'G91\n' +
                'G0 X0 Y0\n' +
                'G1 X20 F200          ; correct\n' +
                'G1 X-0.5 Y20         ; TYPO — now 0.5mm off\n' +
                'G1 X20 Y20           ; ALSO 0.5mm off — error compounds\n' +
                'G90\n' +
                'G0 X0 Y0\n' +
                'M30\n',
            },
            {
              id: 'abs-3',
              label: '3 — G91 proper use: home return and repeating patterns',
              code:
                '; G91 IS correct for two specific patterns:\n' +
                '; 1. The standard Z home return (G28 G91 Z0)\n' +
                '; 2. Repeating patterns where distance is more natural than position\n' +
                'G21 G90\n' +
                'G0 X0 Y0\n' +
                '\n' +
                '; ── REPEATING PATTERN in G91 ──\n' +
                '; Drill 5 holes 15mm apart — incremental spacing is natural here:\n' +
                'G91\n' +
                'G1 X0 F200           ; start at current position\n' +
                'G1 X15               ; +15mm to next hole\n' +
                'G1 X15               ; +15mm\n' +
                'G1 X15               ; +15mm\n' +
                'G1 X15               ; +15mm\n' +
                '\n' +
                '; ── RETURN HOME in G91 (the right way) ──\n' +
                'G91 G28 Z0           ; from WHEREVER Z is, go home in Z\n' +
                'G90                  ; restore absolute — mandatory\n' +
                'M30\n',
            },
          ],
        },
        title: 'Absolute vs Incremental — Feel the Difference',
        caption: 'Cell 1: same shape in both modes — see how G90 uses positions, G91 uses distances. Cell 2: introduce a typo — G90 self-corrects on the next block, G91 propagates the error forever. Cell 3: the two cases where G91 is actually correct.',
      },
    ],
    callouts: [
      {
        type: 'sequencing',
        title: 'Lesson 5 of 31 — Coordinate Interpretation',
        body: 'You know axes (L1), units (L2), blocks (L3), modal state (L4). Now you learn how the controller interprets the numbers inside each block — as absolute positions or relative distances.',
      },
      {
        type: 'definition',
        title: 'G90 — Absolute Mode',
        body: 'Every coordinate is measured from Work Zero. X50 always means "the point 50 mm from origin," regardless of where the tool is. Writing X50 twice in a row: the second command does nothing — tool is already there.',
      },
      {
        type: 'definition',
        title: 'G91 — Incremental Mode',
        body: 'Every coordinate is a distance added to the current position. X50 means "move 50 mm from here." Writing X50 twice moves the tool 100 mm total. Each value is a delta (Δ), not a destination.',
      },
      {
        type: 'warning',
        title: 'G91 errors compound — G90 errors self-correct',
        body: 'A single typo in G91 shifts every subsequent move by the same amount. The error never goes away. In G90, a typo only affects one block; the next absolute coordinate lands in the right place regardless.',
      },
      {
        type: 'procedure',
        title: 'When to use G91',
        body: '1. Standard Z home return: G91 G28 Z0 (from wherever Z is, go home). 2. Repeating patterns where step distance is natural (bolt circle spacing, equal slots). Always switch back to G90 immediately after.',
      },
      {
        type: 'warning',
        title: 'Always end G91 blocks with G90',
        body: 'Leaving G91 active after a home return is the #1 cause of absolute-mode crashes. The next programmer reads X50 and expects it means 50 mm from origin — but the controller is still adding it to current position.',
      },
    ],
    prose: [
      '**Absolute (G90) — "Where is it?"**: In absolute mode, every coordinate in your program refers to a fixed location in space — measured from Work Zero. X25.4 always means "the point that is 25.4 mm to the right of work zero," no matter where the tool currently is. If you write X25.4 twice in a row, the second command does nothing — the tool is already there.',

      '**Incremental (G91) — "How far?"**: In incremental mode, every coordinate is added to the current tool position. X25.4 means "move 25.4 mm from wherever you are right now." If you write X25.4 twice in a row, the tool moves 25.4 mm, then another 25.4 mm — ending up 50.8 mm from the start. Each command is a *delta* (a change), not a destination.',

      '**When To Use Each**:\n' +
      '- **Use G90 for almost everything**: Tool paths, profiling, pocketing, drilling — whenever you are programming to specific part geometry. Absolute mode prevents error accumulation and is easier to debug.\n' +
      '- **Use G91 for**: Machine home returns (`G28 G91 Z0` — the standard home return idiom), repeating patterns (bolt circles, slot arrays), canned-cycle repeats (`L` or `K` with incremental X/Y), and relative movements where distance is more natural than destination.\n' +
      '- **The classic home return**: `G91 G28 Z0` means "from wherever Z is right now, go to machine home." This is safer than `G90 G28 Z0` because it does not require knowing the current position. `G91 Z0` is a zero-distance incremental move — the starting point for G28.',

      '**Mixing Modes Within a Program**: You can switch between G90 and G91 freely within a program. Many professional programs use G90 for all cutting moves and switch to G91 specifically for the home return or pattern repeats, then switch back. As long as you are deliberate about when each is active (and always reset to G90), mixing is fine and common in production code.',

      '**The Error Accumulation Danger of G91**: In G91, an error in one move shifts all subsequent moves. If you accidentally write X-29.9 instead of X-30.0 (a 0.1 mm typo), the next line starts from the wrong position and is also wrong by 0.1 mm — and this compounds through the entire program. In G90, any single error only affects that one move; the next move returns to the correct absolute position.',

      '**Historical Context**: G90 and G91 trace their roots to the birth of Numerical Control (NC) at MIT in the 1950s, when machinists programmed early machines via punched paper tape. The EIA RS-274 standard (later RS-274-D and the NIST RS274NGC interpreter) formalized these commands in the 1960s–1970s. Incremental mode (G91) was prized in the tape era because shorter coordinate values reduced tape length and punch time for repetitive features like bolt circles. With modern CAD/CAM, memory-rich controls, and simulation software, absolute mode (G90) became the industry standard for readability, debuggability, and safety. Every major control (Fanuc, Haas, Siemens, Heidenhain) still honors this exact behavior today — understanding both lets you read legacy programs and optimize modern ones.',
    ],
  },

  math: {
    prose: [
      'Let $P_n = (x_n, y_n, z_n)$ be the position after block $n$.',
      '**Absolute mode (G90)**: The commanded coordinates ARE the target position.',
      '$P_{n+1} = (X_{\\text{cmd}},\\; Y_{\\text{cmd}},\\; Z_{\\text{cmd}})$',
      '**Incremental mode (G91)**: The commanded coordinates are ADDED to current position.',
      '$P_{n+1} = P_n + (\\Delta X_{\\text{cmd}},\\; \\Delta Y_{\\text{cmd}},\\; \\Delta Z_{\\text{cmd}})$',
      'The same sequence of blocks can produce different toolpaths depending on which mode is active.',
      'In G91, the total displacement after $k$ moves is:',
      '$\\Delta P_{\\text{total}} = \\sum_{i=1}^{k} \\Delta P_i$',
      'An error $\\epsilon$ in any $\\Delta P_i$ shifts all subsequent positions. In G90, errors in one block do not affect subsequent ones.',

      '**Vector Representation** (modern CNC controllers internally track this):',
      'Let $\\vec{P} = \\begin{pmatrix} x \\\\ y \\\\ z \\end{pmatrix}$ be the current position vector.',
      '**G90**: $\\vec{P}_{n+1} \\leftarrow \\begin{pmatrix} X \\\\ Y \\\\ Z \\end{pmatrix}_{\\text{cmd}}$',
      '**G91**: $\\vec{P}_{n+1} \\leftarrow \\vec{P}_n + \\begin{pmatrix} X \\\\ Y \\\\ Z \\end{pmatrix}_{\\text{cmd}}$',

      '**Error Propagation Example** (0.1 mm typo in the *second* move of three intended +10 mm X steps, starting at X=0):',
      '**G90 sequence**: X10 → X19.9 (one block off) → X30 (self-corrects). Final error = 0 mm.',
      '**G91 sequence**: X10 → X19.9 → X29.9 (error compounds). Final error = −0.1 mm (and every later move stays shifted).',
      'Mathematically in G91: final error $= \\sum_{i=\\text{error block}}^{k} \\epsilon_i$. This is why absolute mode is preferred for complex contours.',
    ],
  },

  rigor: {
    prose: [
      '**G91 and Canned Cycles**: Incremental mode has special behavior inside canned cycle definitions (G81, G83, etc.). The Q (peck increment) and R (return plane) values are always interpreted relative to the current Z — effectively always incremental, even in G90 mode. This is a common source of confusion. Study your controller\'s canned cycle documentation carefully.',

      '**The G90.1 / G91.1 Arc Mode**: On some Fanuc variants, `G90.1` and `G91.1` separately control whether arc center offsets (I, J, K) are absolute or incremental, independent of the main G90/G91 setting. By default, I/J/K are always incremental from the arc start point. This is covered in the Circular Interpolation lesson.',

      '**G91 in Macro Programming**: Inside Fanuc Macro B programs (the advanced programming layer), some macro calls use G91 implicitly. The G65 call (macro call) passes parameters in a context that can affect how the called macro interprets position arguments. Always verify the active mode before executing macro calls.',

      '**Spindle and Feed Behavior**: G90/G91 only affect axis coordinate interpretation. Feedrates, spindle speeds, dwell times, and all other non-axis words are unaffected by this modal switch.',

      '**Controller Defaults & Legacy Programs**: Power-on or M30 usually resets to G90, but older machines or custom macros may not. When loading legacy punched-tape programs, always add an explicit G90 at the top. Subprograms (M98) inherit the calling program\'s mode unless you reset it inside the sub.',

      '**Best Practice in Production**: Every professional shop standard includes a "safety block" at program start: `G90 G17 G40 G49 G80 G21` (or G20). This eliminates 90% of mode-related crashes before they happen.',
    ],
  },

  examples: [
    {
      id: 'ex-cnc-abs-vs-inc',
      title: 'Same Shape, Two Modes',
      problem: 'Write the moves to cut from X0 to X50, then up to Y30, then back to X0, in both G90 and G91.',
      steps: [
        { expression: 'G90 version:', annotation: 'Absolute coordinates — destination from zero.' },
        { expression: 'G01 X50.0 F100', annotation: 'Absolute: go to X=50 from zero. Distance = 50 mm.' },
        { expression: 'G01 Y30.0', annotation: 'Absolute: go to Y=30 from zero. Distance = 30 mm.' },
        { expression: 'G01 X0', annotation: 'Absolute: go to X=0 (return to zero). Distance = 50 mm.' },
        { expression: 'G91 version:', annotation: 'Incremental coordinates — distance from current position.' },
        { expression: 'G01 X50.0 F100', annotation: 'Incremental: move +50 from current X=0. Same result.' },
        { expression: 'G01 Y30.0', annotation: 'Incremental: move +30 from current Y=0. Same result.' },
        { expression: 'G01 X-50.0', annotation: 'Incremental: move -50 from current X=50. Note NEGATIVE sign required. G90 just wrote X0.' },
      ],
      conclusion: 'The G91 version requires a negative X value to return. G90 just says X0 — much more readable and less prone to sign errors.',
    },
    {
      id: 'ex-cnc-home-return',
      title: 'The Standard Home Return Sequence',
      problem: 'Write the correct blocks to safely return Z and then XY to machine home after cutting.',
      steps: [
        { expression: 'G91 G28 Z0', annotation: 'Switch to incremental mode and return Z to machine home. G91 ensures we move from current Z position, not from work zero. Safe — always retracts regardless of Z depth.' },
        { expression: 'G90', annotation: 'Immediately switch back to absolute mode.' },
        { expression: 'G28 X0 Y0', annotation: 'Now in G90, return XY to machine home. Z is already home.' },
      ],
      conclusion: 'This G91 G28 Z0 → G90 sequence is the standard safe home return used in virtually every professional program. The G91 prevents Z from moving down if work zero Z is below machine home.',
    },
    {
      id: 'ex-error-accumulation',
      title: 'Error Accumulation Demo (The 0.1 mm Typo That Ruins Everything)',
      problem: 'Start at X=0. Issue three +10 mm X moves. Introduce a 0.1 mm typo in the *second* command only. Compare final position in each mode.',
      steps: [
        { expression: 'G90 (typo: second block X19.9 instead of X20):', annotation: 'Positions: X10 → X19.9 (one isolated error) → X30 (self-corrects). Final error = 0 mm.' },
        { expression: 'G91 (same typo: second block X9.9 instead of X10):', annotation: 'Positions: X10 → X19.9 → X29.9. Final error = −0.1 mm (propagates forever).' },
      ],
      conclusion: 'One tiny typo in incremental mode shifts the entire remaining toolpath. This is why absolute mode is mandatory for production contours and why simulation + verification is non-negotiable.',
    },
    {
      id: 'ex-drill-array',
      title: 'Efficient Drilling Pattern with G91 + Canned Cycle',
      problem: 'Drill 3 holes spaced 20 mm apart along X, starting at absolute X10 Y10 (depth Z−10, R2).',
      steps: [
        { expression: 'G90 G81 X10 Y10 Z-10 R2 F100', annotation: 'Absolute first hole — sets the cycle.' },
        { expression: 'G91 X20 L2', annotation: 'Incremental repeats: move +20 mm in X and drill two more holes (L=loop count).' },
        { expression: 'G80', annotation: 'Cancel canned cycle.' },
        { expression: 'G90', annotation: 'Return to absolute mode (good habit).' },
      ],
      conclusion: 'G91 + L (or K) inside canned cycles is the professional way to program linear arrays or grids. The X/Y values in the repeat line are *always* incremental, even if the overall mode is G90. Clean, compact, and error-resistant.',
    },
  ],

  quiz: [
    {
      id: 'cnc-absolute-incremental-quiz-1',
      type: 'choice',
      text: 'The tool is at X10. In G91 you command X5. Where does it end up?',
      options: [
        'X5',
        'X10',
        'X15',
        'X-5',
      ],
      answer: 'X15',
      hints: ['G91 asks "how far?", not "where?".'],
      explanation: 'In G91 the number is a distance from where the tool is: 10 + 5 = 15.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-absolute-incremental-quiz-2',
      type: 'choice',
      text: 'The tool is at X10. In G90 you command X5. Where does it end up?',
      options: [
        'X15',
        'X5',
        'X50',
        'It does not move',
      ],
      answer: 'X5',
      hints: ['G90 asks "where?".'],
      explanation: 'In G90 the number is a place, measured from work zero. Where the tool was before makes no difference.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-absolute-incremental-quiz-3',
      type: 'choice',
      text: 'In G91 you run the line X10 three times, starting at X0. Where is the tool?',
      options: [
        'X30',
        'X10',
        'X0',
        'X20',
      ],
      answer: 'X30',
      hints: ['Does the line name a place or a distance?'],
      explanation: 'Each line adds 10. In G90 the second and third line would do nothing, because the tool would already be there.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-absolute-incremental-quiz-4',
      type: 'choice',
      text: 'Why is G91 G28 Z0 safer than G90 G28 Z0?',
      options: [
        'G91 moves more slowly',
        'G90 cannot be used with G28',
        'G91 homes X and Y as well',
        'In G91 the point on the way is where the tool already is; in G90 it is work zero, down at the part',
      ],
      answer: 'In G91 the point on the way is where the tool already is; in G90 it is work zero, down at the part',
      hints: ['What does Z0 mean in each of the two modes?'],
      explanation: 'G28 always goes to the point you write first, and then home. Z0 in G91 means "move 0", so Z goes straight up. Z0 in G90 means the top of the part, so the tool first goes down there.',
      reviewSection: 'rigor',
    },
    {
      id: 'cnc-absolute-incremental-quiz-5',
      type: 'choice',
      text: 'One hole position in a long program is wrong by 1 mm. What is the difference between G90 and G91?',
      options: [
        'There is no difference',
        'In G91 the machine corrects it by itself',
        'In G90 one hole is wrong; in G91 that hole and all after it are shifted',
        'In G90 all the holes are shifted',
      ],
      answer: 'In G90 one hole is wrong; in G91 that hole and all after it are shifted',
      hints: ['From where is the next hole measured?'],
      explanation: 'In G91 each position starts from the one before, so a mistake is carried on. In G90 each position is measured from zero again.',
      reviewSection: 'intuition',
    },
  ],

  mentalModel: [
    'G90 = Where? (destination from work zero)',
    'G91 = How far? (distance from current position)',
    'G90 is safer: errors do not compound across blocks.',
    'G91 errors accumulate — each wrong move shifts all following moves.',
    'G91 G28 Z0 = the standard safe home return. Memorize it.',
    'Always return to G90 after any G91 usage.',
    'G90 = GPS fixed address. G91 = turn-by-turn directions (wrong early turn = lost forever).',
    'One typo in G91 is a career-ending crash risk. One typo in G90 is a single scrap feature.',
  ],
}