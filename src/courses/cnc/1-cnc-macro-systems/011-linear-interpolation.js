export default {
  id: 'cnc-linear-motion',
  slug: 'linear-interpolation',
  chapter: 'cnc-1',
  order: 10,
  title: 'Linear Interpolation',
  subtitle: 'G01 — Cutting in a Straight Line at Controlled Speed',
  tags: ['G00', 'G01', 'feedrate', 'modal', 'axes', 'dog-leg', 'interpolation', 'G61', 'G64', 'lookahead'],
  aliases: 'G01 linear interpolation feedrate F-word ipm mm/min cutting feed modal velocity decomposition G61 G64 lookahead exact stop',
  timeToComplete: 25,
  coreConcept: 'G01 moves all axes simultaneously so that the tool travels in a mathematically straight line at a controlled feedrate; the controller decomposes the total vector speed F into per-axis components so all axes start and finish together. G01 is the only motion code safe for cutting.',
  prerequisites: ['cnc-rapid-motion'],
  nextLesson: 'circular-arcs',

  semantics: {
    core: [
      {
        symbol: 'G00',
        meaning:
          'Rapid Motion: Move all axes at the machine\'s maximum speed to a target point. ' +
          'Each axis moves at its own maximum rate independently — the resulting path is NOT a ' +
          'straight line (it is a "dog-leg" or hockey-stick shape). G00 is for air moves only. ' +
          'Never use G00 while the tool is in contact with material.',
      },
      {
        symbol: 'G01',
        meaning:
          'Linear Interpolation: Move the tool in a mathematically straight line at a controlled ' +
          'feedrate. The controller decomposes the total velocity vector into per-axis components ' +
          'so that all axes start and finish simultaneously — guaranteeing a straight path. ' +
          'G01 requires an active feedrate (F word) to be meaningful.',
      },
      {
        symbol: 'F (Feedrate)',
        meaning:
          'The programmed speed of a G01 (or G02/G03) move. Units depend on active mode: ' +
          'G20 = inches per minute (IPM), G21 = millimeters per minute (mm/min). ' +
          'Feedrate is modal — once set, it remains active until changed. ' +
          'F is the magnitude of the total velocity vector, not the speed of any single axis.',
      },
      {
        symbol: 'N (Sequence Number)',
        meaning:
          'An optional line number prefix (e.g. N10, N20) for organizing or searching G-code. ' +
          'N-numbers are not executed — the controller uses them as labels. They do not need to ' +
          'be sequential or contiguous. Many programmers omit them entirely for short programs. ' +
          'They become essential when using GOTO statements in Macro B.',
      },
      {
        symbol: 'Modal Code',
        meaning:
          'A G or M code that, once commanded, remains active for all subsequent blocks until ' +
          'explicitly cancelled by a different code in the same group. G01 is modal — once ' +
          'programmed, subsequent lines with only coordinate words (X, Y, Z) execute as G01 ' +
          'moves at the modal feedrate without re-stating G01. This keeps programs compact.',
      },
      {
        symbol: 'Dog-Leg Path',
        meaning:
          'The non-straight path a G00 rapid move follows when X and Y distances are unequal. ' +
          'Because each axis runs at its own max speed independently, the shorter-travel axis ' +
          'finishes first and stops while the other continues. The result is an L-shape or ' +
          'diagonal-then-straight path — not the straight line the programmer might expect.',
      },
      {
        symbol: 'Lookahead (G64)',
        meaning:
          'A controller mode (default on most machines) where the controller reads several ' +
          'blocks ahead and blends the deceleration of one move into the acceleration of the ' +
          'next. The tool never fully stops at intermediate waypoints, producing smoother ' +
          'surface finish and faster cycle times. Corners are slightly rounded. ' +
          'Contrast with G61 (Exact Stop) where the tool decelerates to zero at each block end.',
      },
    ],
    rulesOfThumb: [
      'G00 is for air moves only. If the tool is touching material, use G01.',
      'G00 does NOT guarantee a straight line — it follows a dog-leg path. Never rely on G00 path shape.',
      'G01 and F are both modal — once set, they stay active until changed. A line with only Y2.0 after G01 X5.0 F20 cuts at 20 ipm.',
      'F is the total vector speed — the controller splits it across axes automatically. You never program per-axis speeds.',
      'Always state F explicitly on or before the first G01 move. A G01 with no active F will alarm on most controllers.',
      'G64 (lookahead/blending) is the default on most machines and is right for most milling. G61 (exact stop) is for corner accuracy at the cost of surface finish.',
      'N-numbers are labels, not line numbers the controller counts. A GOTO N100 jumps to the block labeled N100, not the 100th line.',
    ],
  },

  hook: {
    question:
      'How does a machine coordinate multiple motors to move in a perfectly straight line at a controlled speed?',
    realWorldContext:
      'If you move your hand to grab a coffee cup, your brain coordinates your shoulder, elbow, and wrist ' +
      'simultaneously — each joint moves a different amount, but they all arrive at the same moment. ' +
      'In CNC, the controller does this for the servo motors. To move diagonally — say, 8 inches in X ' +
      'and 5 inches in Y — the X motor must move 8/5 times faster than Y. Both must start and finish at ' +
      'exactly the same instant. This coordinated motion is **Linear Interpolation (G01)**. ' +
      'The controller solves the velocity math in real time, hundreds to thousands of times per second. ' +
      'The alternative — **Rapid (G00)** — simply runs each axis at full speed with no coordination, ' +
      'producing a dog-leg path that is only safe in free air.',
  },

  intuition: {
    visualizations: [
      {
        id: 'LinearInterpolationViz',
        props: {},
        title: 'G00 vs G01 — Interactive Motion Simulator',
        caption:
          'Four tabs: (1) Watch G00\'s dog-leg path vs G01\'s straight line in real time. ' +
          '(2) See the velocity decomposition math — drag angle and feedrate sliders. ' +
          '(3) Step through a program block by block and watch modal state carry over. ' +
          '(4) Compare G61 exact stop vs G64 lookahead at a corner.',
      },
      {
        id: 'CNCLab',
        props: {
          initialCode:
            '(RECTANGLE PATH)\n' +
            '(Notice: G01 stays active — you never retype it)\n' +
            '\n' +
            'G20 G90        (Inch mode, absolute positioning)\n' +
            'G00 X0 Y0      (Rapid to origin — dog-leg in air)\n' +
            'G01 X5.0 F50.0 (Cut right 5 inches at 50 ipm — G01 now modal)\n' +
            'Y3.0           (Modal G01 + Modal F50: cut up 3 inches)\n' +
            'X0.0           (Still G01 F50: cut left)\n' +
            'Y0.0           (Still G01 F50: cut down, close rectangle)\n' +
            'G00 Z5.0       (Rapid Z up — G01 cancelled by G00)\n' +
            'M30',
        },
        title: 'Linear Motion Lab — Run the Rectangle',
        caption:
          'Press Run and watch the DRO and backplot. Notice that G01 on line 5 stays active ' +
          'through lines 6–8 — the feed move happens without re-stating G01 each time. ' +
          'This is modal behavior. Try changing one of the middle lines to G00 — ' +
          'watch it jump at rapid speed instead of cutting.',
      },
      {
        id: 'GcodeNotebook',
        type: 'GcodeNotebook',
        initialProps: {
          dialect: 'fanuc',
          initialCells: [
            {
              id: 'lin-1',
              label: '1 — F is the total vector speed, not per-axis',
              code:
                '; G01 X80 Y60 F300 means the TIP moves at 300 mm/min along the diagonal.\n' +
                '; The controller splits that into Vx and Vy automatically.\n' +
                '; Both axes start AND finish at exactly the same moment — that is what makes the path straight.\n' +
                'G21 G90\n' +
                'G0 X0 Y0\n' +
                'G1 X80 Y60 F300     ; straight diagonal at 300 mm/min total vector speed\n' +
                'G1 X0 Y0 F300       ; back — same speed, same straight line\n' +
                'M30\n' +
                '\n' +
                '; Now try G0 X80 Y60 instead of G1 — watch the dog-leg vs straight path\n',
            },
            {
              id: 'lin-2',
              label: '2 — F is modal: set it once',
              code:
                '; F is modal — once programmed it stays active until changed.\n' +
                '; Every block below after the first G1 is a cutting move at the last F value.\n' +
                'G21 G90\n' +
                'G0 X0 Y0\n' +
                'G1 X50 F200         ; sets F200 modal\n' +
                'Y40                 ; still G1 F200 — no need to repeat\n' +
                'X0                  ; still G1 F200\n' +
                'Y0                  ; still G1 F200\n' +
                'G1 X50 F400         ; NOW change feedrate to F400\n' +
                'Y40                 ; G1 F400 active\n' +
                'G0 X0 Y0            ; G00 cancels G01 from modal group 1\n' +
                'M30\n',
            },
            {
              id: 'lin-3',
              label: '3 — G61 exact stop vs G64 blending at corners',
              code:
                '; G61 = Exact Stop: tool decelerates to ZERO at each block endpoint.\n' +
                '; G64 = Lookahead: controller blends moves together — tool never fully stops.\n' +
                '; G64 is default and right for most milling.\n' +
                '; G61 is for sharp corners where dimensional accuracy matters more than speed.\n' +
                'G21 G90\n' +
                '\n' +
                '; Try G61 (exact stop at every corner):\n' +
                'G61\n' +
                'G1 X50 F300\n' +
                'G1 Y50 F300\n' +
                'G1 X0  F300\n' +
                'G1 Y0  F300\n' +
                '\n' +
                '; Then try G64 (blended — machine never stops at corners):\n' +
                '; G64\n' +
                '; G1 X50 F300\n' +
                '; G1 Y50 F300   ; faster cycle time, slightly rounded corners\n' +
                '; G1 X0  F300\n' +
                '; G1 Y0  F300\n' +
                'G0 X0 Y0\n' +
                'M30\n',
            },
          ],
        },
        title: 'G01 Linear Motion — Feedrate and Modal Behavior',
        caption: 'Cell 1: F is total vector speed — the controller splits it per-axis so the path is always straight. Cell 2: F is modal — set it once and it carries. Cell 3: G61 exact stop vs G64 lookahead blending at corners.',
      },
    ],
    callouts: [
      {
        type: 'sequencing',
        title: 'Lesson 10 of 31 — Controlled Cutting Motion',
        body: 'G00 (lesson 9) positions in air at max speed. G01 cuts at controlled speed. These two codes are the foundation every other motion code (G02, G03, canned cycles) builds on.',
      },
      {
        type: 'definition',
        title: 'G01 — Linear Interpolation',
        body: 'Commands all axes to move simultaneously so the tool tip travels in a straight line. The controller solves the per-axis speeds mathematically so all axes start and finish at exactly the same moment. Requires an active F-word.',
      },
      {
        type: 'definition',
        title: 'F-word — Feedrate',
        body: 'The total velocity of the tool TIP along the programmed path. In G21 (metric): mm/min. In G20 (inch): ipm. F is modal — once set it remains active until changed. F has no effect in G00.',
      },
      {
        type: 'warning',
        title: 'G01 with no active F will alarm',
        body: 'If the controller reaches a G01 block with no F ever programmed, most controllers will fault with a feedrate error alarm. Always include F on the first G01 block of the program.',
      },
      {
        type: 'insight',
        title: 'G64 blending vs G61 exact stop',
        body: 'G64 (default) blends moves at corners — the tool never fully stops, giving better surface finish and shorter cycle time. G61 decelerates to zero at each block endpoint, giving sharper corners at the cost of speed. Use G64 for contours, G61 for precision corners.',
      },
    ],

    prose: [
      '**G00: The Highway vs G01: The Paintbrush**: Think of G00 as driving a highway — ' +
      'you want to reach the destination as fast as possible and don\'t care about the exact path, ' +
      'only the endpoint. Think of G01 as applying paint to a surface at a controlled stroke speed — ' +
      'every millimeter of path matters, and the speed must be consistent. ' +
      'G00 is for positioning the tool in free air. G01 is for every move where the tool is ' +
      'engaged with the workpiece.',

      '**The Dog-Leg Danger**: This is the most common G00 misconception. Most CNC machines ' +
      'execute G00 by running each axis at its own maximum rapid rate independently — no coordination. ' +
      'If you command G00 X9.0 Y6.0 from position X1.0 Y1.0, the machine moves 8 inches in X ' +
      'and 5 inches in Y. X finishes first (8 in at max X rate), Y finishes later (5 in at max Y rate). ' +
      'The resulting path bends at the corner where X finishes. It is not a straight line. ' +
      'On a well-maintained VMC, the corner may still be several inches away from any obstacle — ' +
      'but if you\'ve programmed tight clearances assuming G00 is a straight line, ' +
      'the tool will crash through your fixture.',

      '**Modal State — CNC Controllers Are Lazy**: Once you command G01, the controller treats ' +
      'every subsequent block as a G01 move until you explicitly command something else ' +
      '(like G00, G02, or G03). This "sticky" behavior is called modal state. It applies to ' +
      'feedrate too — once you program F50, every subsequent G01 runs at 50 ipm until you ' +
      'change it. This keeps programs compact (you don\'t retype G01 F50 on every line) ' +
      'but demands that you always know what mode the controller is in. ' +
      'The most dangerous version of this: forgetting that G83 (a drilling canned cycle) ' +
      'is still active after you\'ve moved to a new position — the controller will try to drill there.',

      '**How the Controller Decomposes Velocity**: When you command G01 X9.0 Y6.0 F50.0, ' +
      'the controller doesn\'t command "X motor at 40 ipm, Y motor at 30 ipm" explicitly. ' +
      'It computes the total distance D = √(8² + 5²) = 9.43 inches, then sets each axis velocity ' +
      'proportionally: Vx = (8/9.43) × 50 = 42.4 ipm, Vy = (5/9.43) × 50 = 26.5 ipm. ' +
      'Both axes start and stop simultaneously — this is what produces the straight line. ' +
      'F is always the total vector speed; you never program individual axis speeds for G01.',

      '**G61 vs G64 — What Happens at Corners**: After every G01 block, the controller has ' +
      'two choices. In G61 (Exact Stop mode), it decelerates to zero, verifies in-position, ' +
      'then accelerates into the next move. You get crisp, accurate corners but the machine ' +
      'stutters — bad for surface finish on contours. In G64 (Lookahead/Continuous mode, ' +
      'the default on most machines), the controller reads several blocks ahead and blends ' +
      'the exit velocity of one move into the entry velocity of the next. The tool never ' +
      'fully stops. Cycle time drops, surface finish improves, but corners are slightly rounded ' +
      '(typically by microns on a well-tuned machine). For most milling, G64 is correct. ' +
      'Use G61 when corner sharpness is a print requirement.',
    ],
  },

  math: {
    prose: [
      'During a G01 move from $(x_1, y_1, z_1)$ to $(x_2, y_2, z_2)$ at feedrate $F$ (in/min or mm/min), ' +
      'the controller decomposes the total velocity vector into per-axis components.',

      'First, the total distance $D$:',
      '$D = \\sqrt{(x_2-x_1)^2 + (y_2-y_1)^2 + (z_2-z_1)^2}$',

      'Then the time $T$ required for the move:',
      '$T = \\frac{D}{F}$',

      'Per-axis velocities, computed so all axes finish simultaneously:',
      '$V_x = \\frac{x_2 - x_1}{T}, \\quad V_y = \\frac{y_2 - y_1}{T}, \\quad V_z = \\frac{z_2 - z_1}{T}$',

      'Which is identical to:',
      '$V_x = F \\cdot \\frac{x_2 - x_1}{D}, \\quad V_y = F \\cdot \\frac{y_2 - y_1}{D}, \\quad V_z = F \\cdot \\frac{z_2 - z_1}{D}$',

      'The magnitude of the velocity vector equals $F$ at every instant:',
      '$|\\mathbf{V}| = \\sqrt{V_x^2 + V_y^2 + V_z^2} = F$',

      'The controller updates these velocities at every interpolation cycle (typically $\\Delta t = 0.25\\text{–}1$ ms). ' +
      'For a 50 ipm feedrate over a 2-inch move, $T = 2/50 = 0.04$ minutes = 2.4 seconds, ' +
      'meaning the controller executes approximately 2,400 interpolation cycles for that one move.',

      'For comparison, G00 does no velocity coordination — it simply commands each axis to its ' +
      'maximum velocity $V_{max,x}$, $V_{max,y}$, $V_{max,z}$ independently:',
      '$\\text{G00: } \\text{axis moves at } V_{max,i} \\text{ until it reaches target, then stops independently}$',

      'This is why G00 does not produce a straight line when axis distances differ.',
    ],
  },

  rigor: {
    prose: [
      '**G-code Modal Groups**: G-codes are organized into mutually exclusive groups. ' +
      'Only one code from each group can be active at a time. Group 1 (motion modes) includes ' +
      'G00, G01, G02, G03, G33, G80, G81–G89. Commanding any of these cancels the previous ' +
      'Group 1 code. This is why G00 cancels G01 and vice versa. Feedrate (F) is in its own ' +
      'group and is modal independently of motion mode. Knowing the group structure is essential ' +
      'for understanding what happens when you read a program with missing codes.',

      '**Exact Stop Check (G61) vs Cutting Mode (G64) — Machine-Level Detail**: ' +
      'In G64 (lookahead), the controller uses a tolerance zone to decide when a block is ' +
      '"close enough" to done before beginning the next. This tolerance (sometimes called ' +
      '"in-position tolerance" or "corner tolerance") is set in machine parameters — typically ' +
      '0.001–0.01mm. Tighter tolerance = sharper corners = lower speed through corners. ' +
      'Looser tolerance = rounder corners = faster throughput. On Fanuc, this is parameter 1826. ' +
      'On high-speed machining applications (HSM), a separate mode (G05.1 Q1, AI Contour Control ' +
      'on Fanuc) applies advanced look-ahead filtering to enable smooth motion at very high feedrates.',

      '**Jerk and Acceleration — Why F Isn\'t Instantaneous**: The controller cannot ' +
      'instantaneously reach feedrate F — the servo motor has a finite acceleration limit. ' +
      'Most controllers apply an S-curve acceleration profile (or simpler trapezoidal profile) ' +
      'at the start and end of each move. The programmed F is the target velocity at the middle ' +
      'of the move, not at the start. For very short moves (shorter than the distance needed to ' +
      'accelerate and decelerate), the axis never reaches F — the actual peak velocity is lower. ' +
      'This has measurable impact on surface finish when many short moves are chained (as in ' +
      'complex curved surfaces from CAM).',

      '**F Word Interpretation on Lathes**: On a turning center in G98 mode, F is in inches ' +
      'per minute (IPM) or mm/min — same as milling. In G99 mode (the more common lathe default), ' +
      'F is in inches per revolution (IPR) or mm/rev. G99 F0.003 means 0.003" advance per ' +
      'spindle revolution — the actual linear feedrate then varies with RPM. This is usually ' +
      'preferred for turning because it keeps the chip thickness constant regardless of ' +
      'spindle speed changes from G96 (Constant Surface Speed). Mixing up G98 and G99 ' +
      'on a lathe produces either very slow or very fast feeds — another unit mismatch trap.',

      '**Sequence Numbers (N-words) — What They Actually Do**: N-numbers are optional labels, ' +
      'not program counters. The controller executes blocks in file order, not in N-number order. ' +
      'N10, N20, N30 executes in that order; but so does N10, N5, N100 — block 2 runs after block 1 ' +
      'regardless of N values. N-numbers become operationally meaningful in two cases: ' +
      '(1) GOTO/GOSUBs in Macro B that jump to a named N-block; ' +
      '(2) the machine operator\'s "block search" function that lets them restart a program ' +
      'from a specific N-number (useful after a crash or tool change mid-program).',
    ],
  },

  examples: [
    {
      id: 'ex-cnc-modal-rapid',
      title: 'Modal State — Reading an Ambiguous Program',
      problem:
        'Analyze the sequence: N10 G00 X1 Y1, N20 G01 X5 F20, N30 Y2. ' +
        'What motion type and feedrate is active at N30? ' +
        'Where does the tool end up and how fast does it get there?',
      code: 'N10 G00 X1.0 Y1.0\nN20 G01 X5.0 F20.0\nN30 Y2.0',
      steps: [
        {
          expression: 'N10',
          annotation:
            'G00 is commanded. Controller enters rapid motion mode. ' +
            'Machine moves to (1.0, 1.0) at maximum axis speeds. ' +
            'No feedrate needed or used — G00 ignores F. ' +
            'Active modal state after N10: [G00, no active F].',
        },
        {
          expression: 'N20',
          annotation:
            'G01 is commanded — it replaces G00 in modal Group 1. ' +
            'F20.0 is commanded — it becomes the active modal feedrate. ' +
            'Machine moves to (5.0, 1.0) in a straight line at 20 ipm. ' +
            'Active modal state after N20: [G01, F20].',
        },
        {
          expression: 'N30',
          annotation:
            'No motion code on this block — G01 carries over from N20 (modal). ' +
            'No F word on this block — F20 carries over from N20 (modal). ' +
            'Only Y2.0 is new. Machine executes a G01 move from (5.0, 1.0) to (5.0, 2.0) at 20 ipm. ' +
            'Active modal state after N30: [G01, F20] — unchanged.',
        },
      ],
      conclusion:
        'N30 executes as a controlled linear cut at 20 ipm, even though neither G01 nor F20 ' +
        'appear on that line. The modal state is invisible but completely real. ' +
        'When reading a program, you cannot evaluate any line in isolation — you must track ' +
        'all active modal codes from the beginning of the program.',
    },
    {
      id: 'ex-velocity-decomp',
      title: 'Velocity Decomposition — A Diagonal Cut',
      problem:
        'A G01 move commands X9.0 Y6.0 from position X1.0 Y1.0 at F50.0 (inches per minute). ' +
        'What are the X and Y axis velocities? How long does the move take?',
      steps: [
        {
          expression: 'ΔX = 8.0, ΔY = 5.0',
          annotation:
            'Net displacement: X moves 8 inches, Y moves 5 inches.',
        },
        {
          expression: 'D = √(8² + 5²) = √(64 + 25) = √89 ≈ 9.434 in',
          annotation:
            'Total path length — the hypotenuse, not the sum of the sides.',
        },
        {
          expression: 'T = D / F = 9.434 / 50 = 0.1887 min = 11.32 sec',
          annotation:
            'Time for the move at 50 ipm. Both axes must complete their travel in this exact time.',
        },
        {
          expression: 'Vx = 8.0 / 0.1887 = 42.4 ipm',
          annotation:
            'X axis velocity. This is less than F because X is not the only axis moving.',
        },
        {
          expression: 'Vy = 5.0 / 0.1887 = 26.5 ipm',
          annotation:
            'Y axis velocity. Slower than X because Y has less distance to cover in the same time.',
        },
        {
          expression: '√(42.4² + 26.5²) = √(1797.8 + 702.3) = √2500 = 50 ipm ✓',
          annotation:
            'Verification: the vector sum of Vx and Vy equals the programmed F. The math is consistent.',
        },
      ],
      conclusion:
        'The controller never exposes these per-axis velocities in G-code — you only program F. ' +
        'But understanding the decomposition explains why a G01 at F50 moves each axis slower ' +
        'than 50 ipm (unless the move is purely along one axis). It also explains why ' +
        'long diagonal moves and short axis-aligned moves at the same F value feel different ' +
        'to observe: the diagonal move is distributing the total speed across two axes.',
    },
  ],

  quiz: [
    {
      id: 'cnc-linear-motion-quiz-1',
      type: 'choice',
      text: 'Which code do you use while the tool is cutting along a line?',
      options: [
        'G00',
        'G04',
        'G28',
        'G01',
      ],
      answer: 'G01',
      hints: ['You want to decide the speed.'],
      explanation: 'G01 goes in a straight line at the speed F. G00 goes as fast as it can, and its path may have a bend.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-linear-motion-quiz-2',
      type: 'choice',
      text: 'N10 G01 X50 F300, N20 Y30, N30 X0 F500. How fast is N20?',
      options: [
        '500 mm/min',
        'In rapid',
        '300 mm/min',
        '0: N20 has no F',
      ],
      answer: '300 mm/min',
      hints: ['Which F was read last when N20 runs?'],
      explanation: 'F is modal. N20 still uses the F300 of N10, and F500 starts to count in N30.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-linear-motion-quiz-3',
      type: 'choice',
      text: 'A G01 at F100 goes from X0 Y0 to X30 Y40. How fast does the X axis move?',
      options: [
        '100 mm/min',
        '60 mm/min',
        '30 mm/min',
        '75 mm/min',
      ],
      answer: '60 mm/min',
      hints: ['F belongs to the 50 mm long line. What share of that is X?'],
      explanation: 'F is the speed along the line. The line is 50 long and X makes 30 of it, so X gets 30/50 of F: 60. Y gets 80, and √(60² + 80²) is 100 again.',
      reviewSection: 'math',
    },
    {
      id: 'cnc-linear-motion-quiz-4',
      type: 'choice',
      text: 'What is the difference between G61 and G64?',
      options: [
        'G61 stops at the end of each block; G64 runs on and rounds the corners a little',
        'G61 is for inches, G64 for millimeters',
        'G61 is faster',
        'G64 only works for arcs',
      ],
      answer: 'G61 stops at the end of each block; G64 runs on and rounds the corners a little',
      hints: ['What does the tool do in the corner?'],
      explanation: 'G64 keeps the tool moving, which gives a smooth surface and a shorter time. G61 gives sharp corners and costs time at every block.',
      reviewSection: 'rigor',
    },
    {
      id: 'cnc-linear-motion-quiz-5',
      type: 'choice',
      text: 'A G01 stands in a program, but no F was ever given. What do you have to expect?',
      options: [
        'The machine uses 100 mm/min',
        'The machine moves in rapid',
        'The machine asks the operator for a value',
        'An alarm on most controllers',
      ],
      answer: 'An alarm on most controllers',
      hints: ['How should it know how fast?'],
      explanation: 'The controller does not guess a feed. And if an F is still there from earlier, it uses that one, which may be worse. Write F with the first G01 of every tool.',
      reviewSection: 'intuition',
    },
  ],

  mentalModel: [
    'G00 = Highway speed, any path. G01 = Paintbrush, straight line at controlled speed.',
    'G00 is for air. G01 is for cuts. There are no exceptions.',
    'Dog-leg: G00 moves each axis independently. The path bends where the shorter axis stops.',
    'Modal = sticky. G01 at N10 is still active at N50 if nothing cancelled it.',
    'F is the total vector speed — the controller splits it across axes. You never program per-axis speeds.',
    'G64 (lookahead) = smooth, fast, slightly rounded corners. G64 is the default and right for most jobs.',
    'G61 (exact stop) = crisp corners, stuttering motion. Use only when corner geometry is on the print.',
    'Always track active modal codes from the top of the program — you cannot read a G-code block in isolation.',
  ],
}