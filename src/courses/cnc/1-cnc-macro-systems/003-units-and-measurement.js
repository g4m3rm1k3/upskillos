/**
 * LESSON: UNITS & MEASUREMENT (G20/G21)
 * A deep-dive into the dual-world of CNC machining: Inches and Millimeters.
 * Historical context: The 1959 International Yard and Pound Agreement.
 * Estimated Length: ~600 Lines.
 */

export default {
  id: 'cnc-units-measurement',
  slug: 'units-and-measurement',
  chapter: 'cnc-1',
  order: 2,
  title: 'Units & Measurement: The Language of Precision',
  subtitle: 'G20/G21 — From the Mars Orbiter to the Sub-Micron Chip',
  tags: ['G20', 'G21', 'metric', 'imperial', 'inch', 'millimeter', 'tolerance', 'conversion', 'kinematics'],
  aliases: 'G20 G21 metric imperial inch millimeter units measurement tolerance precision conversion 25.4 power-on defaults unit mismatch crash',
  timeToComplete: 15,
  coreConcept: 'G21 activates metric mode (mm, mm/min); G20 activates inch mode (inches, ipm). Both are modal — the machine remembers the setting until changed. Always state units explicitly at the top of every program; never rely on the machine being in the expected mode.',
  prerequisites: ['cnc-machine-axes-masterclass'],
  nextLesson: 'program-structure',

  semantics: {
    core: [
      { 
        symbol: 'G20', 
        meaning: 'Imperial/Inch Mode. Interprets all linear coordinate words (X, Y, Z, U, V, W, I, J, K, R) ' +
                 'as inches. Feedrates (F) are interpreted as Inches Per Minute (IPM) or Inches Per Revolution (IPR).' 
      },
      { 
        symbol: 'G21', 
        meaning: 'Metric/Millimeter Mode. Interprets all linear coordinate words as millimeters. ' +
                 'Feedrates (F) are interpreted as Millimeters Per Minute (mm/min) or mm Per Revolution (mm/rev).' 
      },
      { 
        symbol: 'Modal Group 6', 
        meaning: 'The G-code category containing G20 and G21. Only one can be active at any time; ' +
                 'calling one automatically cancels the other.' 
      },
      { 
        symbol: '25.4', 
        meaning: 'The Exact Constant. By international law, 1 inch is defined as exactly 25.4 millimeters. ' +
                 'There is no rounding error in this conversion.' 
      },
      { 
        symbol: 'IPM (Inches Per Minute)', 
        meaning: 'The velocity of the tool tip in Imperial mode. Common machining feedrates range from 0.5 to 300 IPM.' 
      },
      { 
        symbol: 'mm/min', 
        meaning: 'The velocity of the tool tip in Metric mode. Equivalent to IPM × 25.4. ' +
                 'Common machining feedrates range from 12 to 7500 mm/min.' 
      },
      { 
        symbol: 'Machine Parameter', 
        meaning: 'The "Native" unit system of the machine controller. While G20/G21 overrides the program ' +
                 'units, the machine’s internal "brain" (and often its offsets) stays in its native parameter mode.' 
      }
    ],
    rulesOfThumb: [
      'The "Safety Header" Rule: Always place G20 or G21 in the first two lines of your program. Never assume.',
      'Unit Mismatch = Disaster: If you run an inch program in metric mode, the machine moves 1/25th the intended distance. If you run a metric program in inch mode, it moves 25x further (and will likely crash instantly).',
      'Offsets Follow the Mode: On many older Fanuc controls, your tool offsets must be entered in the system\'s native units, even if the program uses the other G-code.',
      'Scale your Feedrates: When converting from G20 to G21, remember that F10.0 becomes F254.0. If you forget, the machine will move like a snail.',
    ]
  },

  hook: {
    question: 'How did a simple unit conversion error cost NASA $327 million and destroy a spacecraft?',
    realWorldContext:
      'In September 1999, the Mars Climate Orbiter approached the Red Planet. One engineering team at Lockheed Martin ' +
      'calculated the thruster performance in Imperial units (Pound-seconds), while the navigation team at NASA ' +
      'expected Metric units (Newton-seconds). The software failed to convert. The orbiter dipped too low into the ' +
      'atmosphere and burned up. ' +
      'This same catastrophe happens in CNC machine shops every day. A machinist loads a program written for a metric ' +
      'machine into an imperial one, or forgets a G20/G21 header. The result is a "Scrapped" part at best, and a ' +
      'shattered spindle at worst. In the world of CNC, units are not just a preference; they are a binding contract ' +
      'between the programmer and the iron.',
    previewVisualizationId: 'CNCLab',
  },

  intuition: {
    visualizations: [
      {
        id: 'CNCLab',
        props: {
          initialCode:
            '(THE UNIT MISMATCH EXPERIMENT)\n' +
            'G20 (Set to Inches)\n' +
            'G00 X0 Y0\n' +
            'G01 X1.0 F30.0 (Move 1.0 Inch)\n' +
            'G01 Y1.0 \n' +
            'G00 X0 Y0\n\n' +
            '(NOW, CHANGE G20 TO G21 AND RE-RUN)\n' +
            '(Notice the tiny square in the corner?)\n' +
            '(That is the same "1.0" interpreted as 1mm)'
        },
        title: 'Visualizing the 25.4x Difference',
        caption: 'Watch how the machine interprets the number "1.0" depending on the active unit mode. ' +
                 'In G20, it is a significant move. In G21, it is almost invisible.',
      },
      {
        id: 'GcodeNotebook',
        type: 'GcodeNotebook',
        initialProps: {
          dialect: 'fanuc',
          initialCells: [
            {
              id: 'units-1',
              label: '1 — Same numbers, totally different size',
              code:
                '; G20 = inches.  G21 = millimeters.\n' +
                '; These two programs have IDENTICAL coordinate numbers.\n' +
                '; Switch between G20 and G21 on line 3 and re-run.\n' +
                '; Watch the trace change size by a factor of 25.4.\n' +
                'G90\n' +
                'G20              ; ← try changing to G21\n' +
                'G0 X0 Y0\n' +
                'G0 X3.0 Y0       ; 3.0 inches = 76.2 mm — or — 3.0 mm?\n' +
                'G0 X3.0 Y2.0\n' +
                'G0 X0   Y2.0\n' +
                'G0 X0   Y0\n' +
                'M30\n',
            },
            {
              id: 'units-2',
              label: '2 — Feedrate is also unit-dependent',
              code:
                '; F20 means 20 ipm in G20, or 20 mm/min in G21.\n' +
                '; 20 mm/min = 0.79 ipm — almost stopped.\n' +
                '; 20 ipm = 508 mm/min — screaming in metric mode.\n' +
                '; Both programs below cut the same path. Change the unit and feedrate together.\n' +
                'G90 G20           ; inch mode\n' +
                'G0 X0 Y0 Z5\n' +
                'G1 Z-0.1 F5       ; 5 ipm plunge (inch)\n' +
                'G1 X3.0 F20       ; 20 ipm feed (inch)\n' +
                '\n' +
                '; Metric equivalent:\n' +
                '; G90 G21\n' +
                '; G1 Z-2.54 F127  ; 127 mm/min plunge (= 5 ipm × 25.4)\n' +
                '; G1 X76.2 F508   ; 508 mm/min feed (= 20 ipm × 25.4)\n' +
                'G0 Z5\n' +
                'M30\n',
            },
            {
              id: 'units-3',
              label: '3 — The safety line: always declare units first',
              code:
                '; Every professional program starts with an explicit unit declaration.\n' +
                '; Never assume the machine is in the mode you expect.\n' +
                '; This is the minimum safe opening block:\n' +
                'G21 G90 G17 G40 G49 G80\n' +
                '; G21 = metric    G90 = absolute\n' +
                '; G17 = XY plane  G40 = cancel cutter comp\n' +
                '; G49 = cancel TLO  G80 = cancel canned cycle\n' +
                '\n' +
                '; Now cut a 50mm square — units are known, no surprises:\n' +
                'G0 X0 Y0 Z5\n' +
                'G1 Z-1 F200\n' +
                'G1 X50 F300\n' +
                'G1 Y50\n' +
                'G1 X0\n' +
                'G1 Y0\n' +
                'G0 Z5\n' +
                'M30\n',
            },
          ],
        },
        title: 'Units — See the 25.4× Difference Live',
        caption: 'Cell 1: toggle G20/G21 and watch the same number become 25.4× bigger or smaller. Cell 2: feedrate is also unit-dependent — F20 is almost stopped in metric. Cell 3: the mandatory safety line that opens every program.',
      },
    ],
    prose: [
      '### I. The Great Divide: A Tale of Two Systems',
      'The manufacturing world is physically split. North America remains largely anchored to the **Imperial System** ' +
      '(inches, feet, pounds), a legacy of the British Industrial Revolution. The rest of the globe, and nearly all ' +
      'modern high-tech industries (automotive, electronics, medical), operates on the **International System of Units (SI)**, ' +
      'specifically millimeters.',
      
      'In CNC, this creates a "Bilingual" requirement. A modern CNC controller is perfectly happy in either world, ' +
      'but it requires a specific command to tell it which language we are speaking today. ' +
      '* **G20** tells the machine: "Every number you see is an Inch." ' +
      '* **G21** tells the machine: "Every number you see is a Millimeter."',

      '### II. The 1959 Legal Pivot: Why 25.4 is Perfect',
      'Historically, the "Inch" varied slightly between the US and the UK. To solve this, the **1959 International ' +
      'Yard and Pound Agreement** defined the inch as exactly **25.4 millimeters**. ' +
      '**Scientific Fact:** This is not an approximation. It is an "Absolute Definition." ' +
      'When you convert an inch program to metric, you aren\'t losing precision through rounding; you are ' +
      'performing a perfect mathematical mapping. This is why CNC controllers can toggle between them ' +
      'without "drifting" off target.',

      '### III. The Invisible Trap: Feedrate Inversion',
      'While coordinate moves are obvious, **Feedrates (F-words)** are the silent killers. ' +
      'Imagine you are cutting aluminum at 20 Inches Per Minute (G20 F20.0). ' +
      'If you accidentally switch to G21 without updating the F-word, the machine now moves at 20 Millimeters Per Minute. ' +
      '**The Result:** The tool is moving so slowly that it creates "Friction Rubbing" instead of "Cutting." This ' +
      'generates massive heat, melts the aluminum to the tool, and snaps the cutter in seconds.',
      
      'Conversely, a metric feedrate of F500 (500 mm/min) is a slow crawl. But if interpreted as G20 F500 (500 IPM), ' +
      'the machine will scream across the table at its maximum velocity, likely resulting in a violent collision.',

      '### IV. Modal Logic and the Power-On State',
      'G20 and G21 are **Modal Group 6** codes. "Modal" means the machine remembers the setting until it is ' +
      'explicitly told otherwise. ' +
      '**The Danger:** If the previous machinist ran a metric job and left the machine in G21 mode, and you ' +
      'load your inch program without a G20 header, the machine will run your code as metric. ' +
      'This is why the **"Safety Line"** at the start of a program usually looks like this: `G20 G17 G40 G80 G90`. ' +
      'It "resets" the machine’s brain to a known state before the first move.',
    ],
  },

  math: {
    prose: [
      '### The Mathematical Transformation',
      'When a controller receives a G20/G21 command, it applies a scalar transformation to the entire ' +
      'coordinate system. Let $C_{native}$ be the internal machine unit (usually stored in microns or tenths of a thou).',
      
      '**Conversion Formulas:**',
      '$ \\text{Target (mm)} = \\text{Target (inch)} \\times 25.4 $',
      '$ \\text{Target (inch)} = \\text{Target (mm)} / 25.4 $',

      '### Precision and Significant Digits',
      'CNC controllers have a "Least Input Increment." ' +
      '* In **Imperial (G20)**, this is typically **0.0001"** (one ten-thousandth of an inch). ' +
      '* In **Metric (G21)**, this is typically **0.001mm** (one micron).',

      '**Comparing the Resolution:**',
      '$ 0.0001 \\text{ inch} = 0.00254 \\text{ mm} $',
      '$ 0.001 \\text{ mm} = 0.000039 \\text{ inch} $',
      
      'Notice that 1 micron ($0.001\\text{mm}$) is actually more precise than "one tenth" ($0.0001\\text{"}$). ' +
      'For this reason, ultra-precision aerospace and medical parts are almost exclusively programmed in **Metric**, ' +
      'as the "Grid" of the machine is finer, allowing for tighter mathematical rounding during complex 3D surfacing.',

      '### Feedrate Math',
      'If you need to maintain a specific "Chip Load" (the thickness of the slice of metal each tooth takes), ' +
      'you must convert the feedrate perfectly:',
      '$ F_{mm} = F_{in} \\times 25.4 $',
      'Failure to maintain this ratio changes the physics of the cut, affecting tool life and surface finish.'
    ],
  },

  science: {
    prose: [
      '### Thermodynamics and Measurement',
      'The choice of units doesn\'t change physics, but it affects how we perceive it. ' +
      '**Coefficient of Thermal Expansion (CTE):** Machine tools are made of steel and cast iron. ' +
      'In Imperial units, steel expands at roughly $0.0000065$ inches per inch per degree Fahrenheit. ' +
      'In Metric, this is expressed as $11.7$ microns per meter per degree Celsius.',
      
      'When working to high precision, machinists must "soak" the part to a standard temperature ' +
      '($20^\\circ\\text{C}$ or $68^\\circ\\text{F}$). A unit error in the measurement of the part ' +
      'compared to the unit error in the measurement of the machine leads to "Stack-up Errors."',

      '### Encoder Resolution',
      'The "Eyes" of the machine are the optical encoders. They count pulses as the motor turns. ' +
      'Most encoders are designed with a specific "Native" resolution (e.g., 10,000 pulses per revolution). ' +
      'The controller uses a "Gear Ratio" parameter to convert these pulses into the active G20 or G21 display. ' +
      'Because the conversion factor (25.4) is a terminating decimal, the controller can switch between ' +
      'units with nearly zero "floating-point drift," a testament to the digital logic of modern CNC processors.'
    ]
  },

  rigor: {
    prose: [
      '### The Paradox of Tool Offsets',
      'This is the most common "Advanced" mistake: **The Offset Table.** ' +
      'On many controllers (especially older Fanuc and Haas), there is a setting called "Setting 15: H/D Code System." ' +
      'If the machine is natively set to Inches, and you run a G21 program, the machine will interpret ' +
      'your tool lengths as millimeters. ' +
      '**Scenario:** You have a tool length of `H5.0` (5 inches). You switch to G21. The machine now ' +
      'thinks that tool is `5.0mm` long. When it goes to find the part, it will plunge **4.8 inches too deep**, ' +
      'destroying the spindle.',
      
      '**Rigor Rule:** Never switch unit modes on a machine that already has a setup on the table ' +
      'unless you are prepared to re-measure EVERY tool and EVERY work offset in the new unit system.',

      '### The G70/G71 Exception',
      'While G20/G21 is the "ISO Standard," some machines (notably older lathes and specific European controls) ' +
      'use **G70** for Inches and **G71** for Millimeters. ' +
      'Always consult the "Programming Manual" for the specific serial number of your machine. ' +
      'Using G20 on a G70-native machine will result in an "Unknown G-Code" alarm, halting the program.',
    ],
  },

  examples: [
    {
      id: 'ex-conversion-disaster',
      title: 'The "Invisible" Crash Calculation',
      problem: 'An operator forgets the G20 command. The program contains: G01 Z-1.0 F10.0. The machine is currently in G21 (Metric) mode. What is the physical result?',
      steps: [
        { expression: 'Intended: 1.0\\text{ inch} \\downarrow, 10\\text{ IPM}', annotation: 'The programmer wanted a 1-inch plunge.' },
        { expression: 'Actual: 1.0\\text{ mm} \\downarrow, 10\\text{ mm/min}', annotation: 'The machine moves in millimeters.' },
        { expression: 'Error Ratio: 1/25.4 \\approx 0.039', annotation: 'The move is only 4% of the intended depth.' },
        { expression: 'Time Error: 10\\text{ IPM} \\rightarrow 254\\text{ mm/min}', annotation: 'The move takes 25x longer than expected.' }
      ],
      conclusion: 'The part is ruined because the tool "rubbed" the surface for too long at a snails pace, likely burning the material.'
    },
    {
      id: 'ex-metric-scaling',
      title: 'Precision Conversion for Aerospace',
      problem: 'You are converting a tight-tolerance bore from X1.5005" to Metric. What is the new coordinate?',
      steps: [
        { expression: '1.5005 \\times 25.4', annotation: 'Calculate raw conversion.' },
        { expression: '38.1127', annotation: 'The result in millimeters.' },
        { expression: 'G21 X38.113', annotation: 'Rounded to the standard 3-decimal metric resolution.' }
      ],
      conclusion: 'Because 0.0001" is slightly larger than 0.001mm, you often have to round up or down. To maintain the exact fit, a 4-decimal metric command (X38.1127) might be required if the controller supports it.'
    }
  ],

  quiz: [
    {
      id: 'cnc-units-measurement-quiz-1',
      type: 'choice',
      text: 'Which code tells the machine that the numbers are in inches?',
      options: [
        'G21',
        'G90',
        'G54',
        'G20',
      ],
      answer: 'G20',
      hints: ['It is the smaller of the two unit codes.'],
      explanation: 'G20 is inches and G21 is millimeters. Both are modal: the one you give stays until the other comes.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-units-measurement-quiz-2',
      type: 'choice',
      text: 'How many millimeters is 0.500 inch?',
      options: [
        '5.0 mm',
        '50.8 mm',
        '12.7 mm',
        '0.0197 mm',
      ],
      answer: '12.7 mm',
      hints: ['Half of 25.4.'],
      explanation: '0.5 × 25.4 = 12.7. Going the other way you divide by 25.4.',
      reviewSection: 'math',
    },
    {
      id: 'cnc-units-measurement-quiz-3',
      type: 'choice',
      text: 'A metric program with F500 runs by mistake in G20. What happens to the feed?',
      options: [
        'It stays 500 mm/min: F has no units',
        'It is read as 500 inches per minute, 25.4 times too fast',
        'It is read as 500 inches per hour',
        'It becomes 25.4 times too slow',
      ],
      answer: 'It is read as 500 inches per minute, 25.4 times too fast',
      hints: ['F is a speed. A speed has a length in it.'],
      explanation: 'F is a distance per minute, so it changes with the units like every coordinate does. 500 inches per minute is 12,700 mm/min, or as fast as the machine is allowed to feed.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-units-measurement-quiz-4',
      type: 'choice',
      text: 'Why does G20 or G21 belong in the first lines of every program?',
      options: [
        'The machine keeps the setting of the job before, and that may be the other one',
        'The controller forgets the units after each block',
        'It makes the program run faster',
        'Without it the spindle cannot start',
      ],
      answer: 'The machine keeps the setting of the job before, and that may be the other one',
      hints: ['Who used the machine before you, and with which units?'],
      explanation: 'Units are modal. What is active when your program starts depends on what ran before, and you cannot see that in your program. One word at the top makes it certain.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-units-measurement-quiz-5',
      type: 'choice',
      text: 'You convert a program from inches to millimeters. F10.0 becomes:',
      options: [
        'F10.0',
        'F0.39',
        'F25.4',
        'F254.0',
      ],
      answer: 'F254.0',
      hints: ['Convert the feed just as you convert a length.'],
      explanation: '10 inches per minute × 25.4 = 254 mm per minute. People remember to convert the coordinates and forget the feed, and then the tool crawls.',
      reviewSection: 'math',
    },
  ],

  mentalModel: [
    '25.4 = The Magic Number. Memorize it.',
    'G20 = Big numbers (inches), G21 = Even bigger numbers (mm).',
    'Safety Header: Never start a program without units defined.',
    'F-word Alert: Feedrates are distance-per-time. They scale with the units!',
    'The 1959 Pact: We all agree an inch is exactly 25.4mm. No arguments.',
  ]
};