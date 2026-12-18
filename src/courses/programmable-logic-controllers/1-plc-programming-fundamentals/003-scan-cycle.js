export default {
  id: 'plc0-003',
  slug: 'scan-cycle',
  chapter: 'plc0',
  order: 3,
  title: 'The Scan Cycle',
  subtitle: 'Input scan → program scan → output scan → housekeeping — the heartbeat of every PLC, and why it matters for your program.',
  tags: ['scan cycle', 'input scan', 'output scan', 'program scan', 'housekeeping', 'input image table', 'output image table', 'scan time', 'determinism', 'real-time'],
  aliases: 'scan cycle input scan output scan program scan determinism real time image table',
  timeToComplete: 20,
  coreConcept: "The PLC scan cycle is a continuous four-phase loop: (1) input scan — copy all physical inputs to input image table; (2) program scan — execute every rung from top to bottom using the image tables; (3) output scan — copy output image table to physical outputs; (4) housekeeping — communication, diagnostics. The cycle repeats immediately. Understanding this loop explains every timing behavior in PLC programs.",
  prerequisites: ['plc0-002'],
  nextLesson: 'first-rung',

  hook: {
    question: "Two rungs in a PLC program: Rung 1 turns on VALVE_A when SENSOR_1 is high. Rung 500 turns on VALVE_B when VALVE_A is high. In the same scan that SENSOR_1 first goes high, will VALVE_B turn on? If not, when?",
    realWorldContext: "The answer is: yes, VALVE_B will turn on in the same scan — because the program scan evaluates rungs sequentially, and by the time Rung 500 executes, the output image table already has VALVE_A=1 (set by Rung 1). This behavior — where one rung's output immediately affects another rung's input in the same scan — is called 'scan-order dependency,' and it's one of the most important concepts for writing correct PLC programs. If you had put Rung 500 BEFORE Rung 1, VALVE_B would lag one scan behind. Understanding the scan cycle is understanding why ladder logic behaves exactly as it does.",
  },

  mentalModel: [
    "**The scan is a snapshot.** At the start of each scan, the PLC takes a complete snapshot of all physical inputs and freezes them in the Input Image Table. The program sees only this snapshot — even if a physical input changes mid-scan, the program sees the value it had at scan start. This prevents the program from seeing inconsistent data where some rungs see the new value and earlier rungs saw the old value.",
    "**Top-to-bottom, left-to-right evaluation.** The program scan evaluates rungs sequentially from top to bottom. Within each rung, elements are evaluated left to right. An output written by Rung 1 is immediately visible to Rung 2 — outputs go into the Output Image Table, which is also read back during program scan for contacts. This 'immediate feedback' within a scan is deliberate and enables compact ladder logic.",
    "**The output update is deferred.** Physical outputs are NOT updated when a rung's OTE executes. They're written to the Output Image Table and only pushed to the physical output modules at the end of the program scan. This means all program logic runs to completion before any physical output changes — the machine never sees a half-updated output state.",
  ],

  intuition: {
    prose: [
      '**Phase 1: Input scan (image table update).** The CPU reads every input module on the backplane, one at a time, and copies the state of every input point into the Input Image Table in RAM. This takes a few microseconds for digital modules, longer for analog modules that need A/D conversion time. When this phase is done, the IIT is a frozen snapshot of all inputs. (ControlLogix and CompactLogix work differently: their I/O tags can change in the middle of a scan. There you make the snapshot yourself, by copying the inputs to tags of your own at the top of the program.)',
      "**Phase 2: Program scan.** The CPU executes the user program rung by rung, top to bottom. Each rung reads its conditions from the IIT (and from the OIT for tags that are internal bits), evaluates the logic, and writes the result to the OIT. The physical outputs are NOT changed yet — only the OIT is updated. Rung order matters: a tag written by an earlier rung is immediately available to later rungs in the same scan.",
      "**Phase 3: Output scan (image table push).** After the last rung has been evaluated, the CPU copies the OIT to all output modules simultaneously. Every output changes (or stays the same) atomically from the machine's perspective — no partial updates. This is when the physical world actually changes in response to the program.",
      "**Phase 4: Housekeeping.** The CPU handles communication requests (from an HMI reading tag values, from a SCADA system, from the programming terminal), updates its internal diagnostic registers, resets the watchdog timer (if the watchdog expires without being reset, the CPU goes into fault — this catches infinite loops), and starts the next scan.",
      "**Scan time is not constant.** Scan time depends on program length (number of rungs), instruction complexity (compare instructions take longer than simple contacts), and communication traffic (if the HMI is polling 1000 tags per second, that takes time in housekeeping). For a typical 500-rung program with moderate comms, expect 5–15ms. Long, complex programs with heavy comms can reach 50ms. If scan time exceeds the watchdog timeout (typically configurable from 10ms to 500ms), the CPU faults.",
      "**Immediate I/O instructions.** Some PLCs support 'immediate I/O' instructions (IIN, IOT in Allen-Bradley) that force an input module read or output module write mid-scan, bypassing the normal image table cycle. These are used when a sub-millisecond input response is critical. Use them sparingly — they increase scan time and can create re-entrancy problems if the immediate read catches a different value than the scan-start image.",
    ],
    callouts: [
      {
        type: 'procedure',
        title: 'Tracing a Signal Through the Scan Cycle',
        body: 'Scenario: sensor turns on → motor starts. Trace through one complete scan:\n\n1. **Input Scan:** Physical sensor terminal = 24VDC. IIT bit SENSOR_1 = 1.\n2. **Program Scan:**\n   - Rung 1: XIC(SENSOR_1) evaluates true. OTE(MOTOR_RUN) → OIT bit MOTOR_RUN = 1.\n   - Remaining rungs execute... (MOTOR_RUN is now 1 in OIT, visible to later rungs)\n3. **Output Scan:** OIT bit MOTOR_RUN = 1 pushed to output module → physical terminal switches to 24VDC → motor contactor coil energized.\n4. **Housekeeping:** HMI reads MOTOR_RUN = 1 for display.\n\nFrom the input scan to the output: one scan, typically 5–15ms.\n\nIf sensor goes high DURING the program scan (after the IIT was taken), the PLC sees it at the next input scan and the motor starts at the end of that scan. That is the worst case: almost two scans.',
      },
      {
        type: 'insight',
        title: 'Why Rung Order Matters (And When It Doesn\'t)',
        body: '**Order matters for same-scan feedback:**\nIf Rung 100 writes OUTPUT_A = 1, Rung 101 can immediately read OUTPUT_A = 1.\nIf Rung 101 is before Rung 100, it reads OUTPUT_A = 0 (the value from the previous scan).\n\n**Practical rule:** Place the rung that drives a condition BEFORE the rungs that read that condition. This is the "natural" order — like English, read left-to-right, top-to-bottom.\n\n**Order does NOT matter for physical inputs:**\nAll physical inputs were snapshotted at scan start. SENSOR_1 has the same value in Rung 1 as in Rung 500 — it cannot change mid-scan.\n\n**The "one scan late" bug:**\nFailing to account for rung order is the source of "it works, but there\'s always a one-scan delay" bugs. Usually harmless at 10ms, but can cause missed edge detections in high-speed applications.',
      },
      {
        type: 'definition',
        title: 'Watchdog Timer',
        body: 'The watchdog timer is a hardware timer in the CPU that must be reset by software at the end of every scan (housekeeping phase). If the scan takes longer than the watchdog timeout — because of an infinite loop, runaway program, or CPU overload — the watchdog times out and the CPU transitions to FAULT state:\n\n- All outputs de-energize (output image cleared to 0, then pushed)\n- CPU status light turns red\n- Fault code logged to fault history\n\nThis is a safety feature: a program that can\'t complete its scan is not executing predictably, so it\'s safer to stop all outputs than to continue in an unknown state.\n\nDefault watchdog timeout: typically 100–500ms. Adjustable in project properties. The watchdog is not an emergency stop. An E-stop has to cut the power in hardware, so that it works even when the program does not.',
      },
    ],
    visualizations: [
      {
        id: 'PLCScanCycleViz',
        title: 'The scan cycle in slow motion',
        mathBridge: 'The four phases of a scan, slowed down. Click an input terminal while the program scan is running: the input table keeps its old value until the next input scan. Pause it and press Next phase to follow one change from the terminal, through both tables, to an output.',
      },
      {
        id: 'PLCLadderPractice',
        title: 'Practice: rung order',
        mathBridge: 'The same three rungs give a lamp that is on time or two scans late, depending on their order.',
        initialProps: { practice: 'scan-order' },
      },
    ],
  },

  math: {
    prose: [
      "**Scan time estimation.** Rough estimate: 1ms per 1,000 Boolean instructions, 3–5ms per 1,000 math/compare instructions. For a 300-rung program with 3 elements per rung (900 instructions total, mostly Boolean): ~1ms program scan. Add communication overhead (HMI polling 500 tags at 100ms intervals = 5 tag reads per ms = ~0.5ms per scan in housekeeping). Total: ~2ms scan. This is the basis for sizing watchdog timers and understanding system responsiveness.",
      '**The fastest signal a scan can follow.** The PLC sees an input once per scan. To be sure that it sees a pulse, the signal must stay high for longer than one scan, and low for longer than one scan before the next pulse. So one full period has to be longer than two scans: f_max = 1 / (2 × t_scan). With t_scan = 10ms that is 50Hz: a 50Hz signal has a 20ms period, 10ms high and 10ms low. That leaves no margin, and real scan times vary, so plan for half of it: 25Hz. Above that, use a high-speed counter module, which counts in hardware.',
    ],
    callouts: [],
  },

  challenges: [
    {
      problem: 'A PLC program has 450 rungs. The CPU executes 1,200 Boolean instructions per millisecond. Each rung averages 2.5 Boolean instructions. The HMI polls 200 tags at 50ms intervals. Estimate the scan time.',
      hint: 'Calculate program execution time + communication overhead per scan.',
      walkthrough: [
        'Program execution time:',
        '450 rungs × 2.5 instructions/rung = 1,125 Boolean instructions total.',
        '1,125 ÷ 1,200 instructions/ms = 0.94ms program scan.',
        'Communication overhead:',
        'HMI polls 200 tags every 50ms.',
        '200 tags / 50ms = 4 tag reads per ms.',
        'Assume each tag read takes ~2μs: 4 reads × 2μs = 8μs = 0.008ms per ms.',
        'Per scan (0.94ms scan): 0.94ms × 0.008ms/ms ≈ 0.008ms communication overhead (negligible).',
        'If the HMI request arrives once per scan: 200 tags × 2μs = 0.4ms per scan.',
        'Total estimated scan time: 0.94 + 0.4 = ~1.34ms.',
        'Watchdog timer should be set to at least 5× the nominal scan time: 5 × 1.34ms ≈ 7ms minimum.',
      ],
      answer: 'Estimated scan time ≈ 1.3–1.5ms. Watchdog should be set to at least 7ms.',
      difficulty: 'medium',
    },
    {
      problem: 'In the following 4-rung program, what is the state of PILOT_LIGHT at the end of the scan when SENSOR is first detected high? Rung 1: XIC(SENSOR) → OTE(FLAG_A). Rung 2: XIC(FLAG_A) → OTE(FLAG_B). Rung 3: XIO(FLAG_B) → OTE(FLAG_C). Rung 4: XIC(FLAG_C) → OTE(PILOT_LIGHT).',
      hint: 'Trace the value of each flag after each rung executes. Rung N+1 sees the output of Rung N.',
      walkthrough: [
        'Before SENSOR turned on, FLAG_A=0 and FLAG_B=0. Rung 3 uses XIO(FLAG_B), so FLAG_C=1, and PILOT_LIGHT=1: the light was on.',
        'Rung 1: XIC(SENSOR)=1 → OTE(FLAG_A). FLAG_A becomes 1.',
        'Rung 2: XIC(FLAG_A)=1 (just set by Rung 1!) → OTE(FLAG_B). FLAG_B becomes 1.',
        'Rung 3: XIO(FLAG_B)=0 (FLAG_B is 1, so XIO is false) → OTE(FLAG_C). FLAG_C becomes 0.',
        'Rung 4: XIC(FLAG_C)=0 → OTE(PILOT_LIGHT). PILOT_LIGHT becomes 0.',
        'End of scan: PILOT_LIGHT = 0. The light went off in the same scan in which the PLC first saw SENSOR.',
        'The scan-order feedback propagates through 4 rungs in the same scan. The XIO(FLAG_B) is false because FLAG_B was already set in the same scan.',
        'PILOT_LIGHT stays off as long as SENSOR is high. If SENSOR goes back to 0: FLAG_A=0, FLAG_B=0, FLAG_C=1 (XIO passes), PILOT_LIGHT=1.',
        'Conclusion: PILOT_LIGHT is the opposite of SENSOR. Each rung reads what the rung above it has just written, so the change passes through all four in one scan.',
      ],
      answer: 'PILOT_LIGHT = 0. It was on until then, and goes off in the same scan: FLAG_A becomes 1, so FLAG_B becomes 1, so FLAG_C becomes 0.',
      difficulty: 'hard',
    },
    {
      problem: 'The output scan copies all outputs to the terminals after the last rung. What would the machine feel if each OTE changed its terminal at once? Think of a program that writes the same tag twice in one scan.',
      hint: 'During a scan, a tag can hold a value that a later rung replaces. Who can see that value: the other rungs, the machine, or both?',
      walkthrough: [
        'Say a program writes MOTOR twice in one scan. Rung 10 turns it on, and rung 40 turns it off again because a guard is open.',
        'With the output table: rung 10 writes 1 to the table, rung 40 writes 0. The output scan copies the 0. The motor never gets a signal.',
        'If each OTE changed its terminal at once: the terminal would be on from rung 10 to rung 40, in every scan. A fast transistor output would switch on and off hundreds of times a second.',
        'The other rungs do see values change during the scan. After XIC(FWD_CMD) XIO(REV_RUN) → OTE(FWD_RUN), the next rung, XIC(REV_CMD) XIO(FWD_RUN) → OTE(REV_RUN), already sees FWD_RUN = 1. So with both commands on, forward wins and reverse stays off.',
        'That keeps the two tags from being on together, but it is not enough for the motor. A contactor takes some 10–20ms to open. If FWD goes off and REV goes on in the same scan, both can be closed for a moment, and that is a short circuit.',
        'So a reversing motor also gets a mechanical interlock, electrical interlock contacts wired between the two contactors, and a short delay in the program between one direction and the other.',
      ],
      answer: 'The machine only gets the values that are there after the last rung. Values that a later rung replaces never reach a terminal, so an output cannot flicker in the middle of a scan. This does not replace hard-wired interlocks: contactors take time to open, whatever the program does.',
      difficulty: 'easy',
    },
  ],

  examples: [
    {
      title: 'Scan cycle timing for a press application',
      problem: 'A hydraulic press requires that two anti-tie-down buttons (LEFT_HAND and RIGHT_HAND) both be pressed within 0.5 seconds of each other to activate. The PLC scan time is 8ms. Describe how to implement this using the scan cycle timing.',
      solution: 'This is a "simultaneous button" safety requirement. Implementation:\n\n1. When either button first goes high, start a TON timer with 500ms preset.\n2. During the timer timing, check if both buttons are high.\n3. If both are high before timer.DN → activate press (transition allowed).\n4. If timer.DN before both are high → reject (operator released one hand, reset and require both again).\n\nScan-cycle consideration:\n- At 8ms scan, the PLC can detect both buttons going high to within one scan (8ms) of each other — well within the 500ms anti-tie-down window.\n- The timer accumulator increments each scan by deltaMs (8ms), so timing resolution is ±1 scan = ±8ms against a 500ms window — negligible error.\n- Use OSR (one-shot rising) on each button to detect the leading edge, then start the timer on the first edge. This avoids retriggering if a button bounces.\n\nThis shows the timing idea only. On a real press, two-hand control must run on a certified safety relay or safety PLC, which also checks that both buttons are released between strokes.',
    },
  ],

  quiz: [
    {
      id: 'plc0-003-quiz-1',
      type: 'choice',
      text: 'Rung 1: XIC(B) OTE(LAMP). Rung 2: XIC(SENSOR) OTE(B). SENSOR turns on. When does LAMP turn on?',
      options: [
        'One scan after B does',
        'In the same scan as B',
        'Never',
        'Before B does',
      ],
      answer: 'One scan after B does',
      hints: ['What value does B have at the moment when rung 1 runs?'],
      explanation: 'In the first scan, rung 1 runs while B is still 0. Then rung 2 sets B. Rung 1 sees it only when the next scan comes round. Swap the rungs and the delay is gone.',
      reviewSection: 'intuition',
    },
    {
      id: 'plc0-003-quiz-2',
      type: 'choice',
      text: 'Rung 5 turns VALVE on and rung 30 turns it off, in the same scan. What does the valve do?',
      options: [
        'It stays closed, because only the last value reaches the terminal',
        'It opens for a moment in every scan',
        'It stays open, because rung 5 came first',
        'The PLC stops with a fault',
      ],
      answer: 'It stays closed, because only the last value reaches the terminal',
      hints: ['When is the output table copied to the terminals?'],
      explanation: 'Rungs write to the output table. The output scan copies the table after the last rung has run, and by then VALVE is 0.',
      reviewSection: 'intuition',
    },
    {
      id: 'plc0-003-quiz-3',
      type: 'choice',
      text: 'What is the watchdog timer for?',
      options: [
        'It stops the CPU with a fault if a scan takes too long',
        'It restarts the machine after an E-stop',
        'It measures how long a motor has run',
        'It makes every scan take the same time',
      ],
      answer: 'It stops the CPU with a fault if a scan takes too long',
      hints: ['What would happen to the outputs if the program got stuck halfway?'],
      explanation: 'The CPU restarts the watchdog once per scan. If a loop in the program never ends, that does not happen, the timer runs out, and the outputs are turned off. An E-stop is a separate thing, and cuts power in hardware.',
      reviewSection: 'intuition',
    },
    {
      id: 'plc0-003-quiz-4',
      type: 'choice',
      text: 'The scan takes 8 ms. What is the fastest steady on/off signal (half on, half off) that an ordinary input can follow without missing pulses, with no margin?',
      options: [
        'About 62 Hz',
        'About 125 Hz',
        'About 8 Hz',
        'About 1000 Hz',
      ],
      answer: 'About 62 Hz',
      hints: ['How long must one full period be, if each half lasts 8 ms?'],
      explanation: 'Both the on part and the off part have to last for one scan, so a full period is at least 16 ms. 1 ÷ 0.016 s is 62.5 Hz. In practice you plan for about half of that.',
      reviewSection: 'math',
    },
  ],
};
