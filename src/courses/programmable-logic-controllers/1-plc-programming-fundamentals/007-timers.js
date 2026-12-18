export default {
  id: 'plc0-007',
  slug: 'timers',
  chapter: 'plc0',
  order: 7,
  title: 'Timers — TON, TOF, RTO',
  subtitle: 'On-delay, off-delay, and retentive timers: controlling time in industrial sequences.',
  tags: ['TON', 'TOF', 'RTO', 'timer', 'on-delay', 'off-delay', 'retentive timer', 'timer done', 'timer preset', 'timer accumulator', 'EN', 'DN', 'TT'],
  aliases: 'TON TOF RTO timer on-delay off-delay retentive timer done preset accumulator',
  timeToComplete: 24,
  coreConcept: "TON (Timer On-Delay) starts counting when its rung goes true and sets DN when accumulator reaches preset. TOF (Timer Off-Delay) starts counting when its rung goes false. RTO (Retentive Timer On-Delay) accumulates time across multiple rung-true intervals without resetting when the rung goes false. All timers have .ACC (accumulated time), .PRE (preset), .DN (done), .EN (enabled), and .TT (timing) bits.",
  prerequisites: ['plc0-006'],
  nextLesson: 'counters',

  hook: {
    question: 'A hydraulic cylinder needs 2 seconds to extend fully after the solenoid is energized. You can\'t use a limit switch at the end of travel (it\'s inaccessible). You need the PLC to wait 2 seconds after energizing the solenoid before commanding the clamp. On another cylinder, which does have an end switch, you need an alarm if the switch has not closed after 5 seconds. How do you implement both with timers?',
    realWorldContext: "Timers are in every PLC program. Dwell times, minimum on-times, delay-before-action, watchdog timeouts, pump run-time totals — all need timers. The three timer types cover every industrial timing application: TON for 'wait before acting,' TOF for 'keep output on after trigger,' and RTO for 'accumulate machine run hours.' Understanding timer structure — especially the .DN, .EN, .TT, and .ACC members — is required for writing timer-dependent sequences and for troubleshooting timing faults on actual equipment.",
  },

  mentalModel: [
    "**The timer is a tag with five members.** A timer tag (type TIMER) has: .PRE (preset value in ms), .ACC (accumulated ms), .EN (enabled — rung is true), .DN (done — ACC ≥ PRE), .TT (timing — EN is true but DN is not yet). The instruction itself controls all five based on the rung state. You read the .DN bit in downstream rungs to trigger the next action.",
    "**TON: delay before action.** The output .DN goes true only AFTER the rung has been continuously true for PRE milliseconds. If the rung goes false before PRE, the accumulator resets to 0. TON is used for 'wait this long after condition is met, then act.'",
    "**TOF: delay after action.** The output .DN is true immediately when the rung goes true. When the rung goes false, the timer starts — .DN stays true for PRE milliseconds after the rung drops, then clears. TOF is used for 'keep output on for a defined time after the trigger goes away' — like a cooling fan that must run 30 seconds after the heater turns off.",
  ],

  intuition: {
    prose: [
      "**TON in detail.** When the rung goes true: .EN=1, .TT=1, .ACC starts incrementing each scan (by scan-delta ms). When .ACC reaches .PRE: .DN=1, .TT=0 (timing stops, but .EN stays 1 while rung is true). When the rung goes false: .EN=0, .DN=0, .ACC resets to 0 immediately. Non-retentive: the accumulator always resets when the rung goes false, regardless of how close to PRE it was.",
      "**TOF in detail.** When the rung goes true: .EN=1, .DN=1 immediately, .TT=0, .ACC=0. When the rung goes false: .EN=0, .TT=1, .ACC starts counting. When .ACC reaches .PRE: .DN=0, .TT=0. TOF output (.DN) is high while rung is true AND for PRE ms after rung goes false. The rung going true again resets .ACC. TOF is used for 'extended de-energize time' — the output stays on even after the triggering condition clears.",
      "**RTO in detail.** Retentive on-delay: .ACC increments while rung is true, holds its value when rung goes false (does not reset). .DN sets when .ACC cumulative total reaches .PRE. Only a RES (Reset Timer) instruction on a separate rung will reset .ACC to 0. RTO is used for total run-time accumulation: how long has this motor run since the last reset? When .ACC reaches PRE (e.g., 480 hours = 1,728,000,000 ms), trigger a maintenance alarm.",
      "**Using .TT for 'timer is in progress.'** The .TT bit is true while the timer is counting and hasn't yet reached PRE. Use XIC(TIMER1.TT) to detect 'timer is running but not done' — useful for timeout detection or for blanking a status light during a transition delay. Don't confuse .TT and .DN: .TT=1 means 'counting, not done yet'; .DN=1 means 'counting complete, PRE reached.'",
      "**Cascaded timers.** A common sequence: TON1 delays 2 seconds, then TON2 starts its 5-second timeout. Connect TON1.DN to the rung for TON2. When TON1.DN goes true, TON2 starts counting. If TON2.DN goes true before something else happens, it's a timeout fault. This cascaded pattern implements 'after delay N, action must complete within timeout T.'",
      '**Resolution and range.** A Logix timer counts in milliseconds, but it only updates when its rung runs, once per scan. So a timer can finish up to one scan late, and a preset shorter than the scan time means \'by the next scan.\' .ACC and .PRE are 32-bit numbers, so the longest time is 2,147,483,647 ms, about 24.8 days. To add up thousands of running hours, let an RTO measure one hour, count the hours with a counter and reset the RTO each time (see the last challenge).',
    ],
    callouts: [
      {
        type: 'definition',
        title: 'Timer Bit Summary',
        body: '**TIMER tag members:**\n- **.PRE** — Preset. Time in ms (or time base × preset count for older PLCs). Set in the instruction box.\n- **.ACC** — Accumulated. Current count in ms. Increments each scan while timing.\n- **.EN** — Enable. 1 while the rung is true, for all three timers.\n- **.DN** — Done. TON and RTO: 1 once ACC has reached PRE. TOF: 1 from the moment the rung goes true until PRE ms after it goes false.\n- **.TT** — Timing. 1 while timer is counting but DN has not yet been set.\n\n**Relationships:**\n- TON: TT = EN AND NOT DN\n- TOF: TT = NOT EN AND DN\n- A TON clears when its rung goes false. An RTO needs a RES.\n\n**Reading in rungs:**\n- `XIC(TIMER1.DN)` — passes when timer has completed\n- `XIC(TIMER1.TT)` — passes while timer is running\n- `XIC(TIMER1.EN)` — passes while timer rung is energized',
      },
      {
        type: 'procedure',
        title: 'Timer Rung Pattern — Sequence Step with Timeout',
        body: '// Step 2: extend the cylinder. It normally takes 2s. After 5s something is wrong.\n\nRung A: [XIC(STEP_EQ_2)] ─── OTE(EXTEND_SOL)\n  The solenoid is on during step 2.\n\nRung B: [XIC(STEP_EQ_2)] ─── TON(WATCHDOG_TMR, PRE=5000)\n  The watchdog times how long the step has taken.\n\nRung C: [XIC(STEP_EQ_2)] [XIC(CYL_PRESSURE_OK)] ─── (advance to step 3)\n  The step ends when the machine reports that it is done: here a pressure switch, which closes when the cylinder has reached the end and pressure builds up.\n\nRung D: [XIC(WATCHDOG_TMR.DN)] ─── OTL(FAULT_BIT)\n  The report did not come within 5s: fault.\n\nWhy the step does not end on a 2s timer: then the step would always be over after 2s, whether the cylinder moved or not, and a 5s watchdog could never run out. A watchdog only tells you something if the step waits for a signal from the machine. With no signal at all, a timer is a guess. Make it longer than the slowest normal movement, and check the result in a later step.',
      },
      {
        type: 'insight',
        title: 'TON vs. TOF — The Timing Diagram',
        body: 'TON timing:\n  Rung:  ____████████████__________\n  EN:    ____████████████__________\n  TT:    ____████___________________\n  DN:    _________███████__________\n         (TT high while counting, DN after PRE reached)\n\nTOF timing:\n  Rung:  ____████████_______________\n  EN:    ____████████_______________\n  TT:    ____________████____________\n  DN:    ____████████████____________\n         (DN goes high immediately with rung, stays high during TOF countdown)\n\nKey difference: with a TON, .DN turns ON late. With a TOF, .DN turns OFF late.',
      },
    ],
    visualizations: [
      {
        id: 'PLCLadderSim',
        title: 'TON Timer Demonstration',
        mathBridge: 'Turn TIMER_ENABLE on and watch .ACC climb in the timer’s box. While it counts, .TT is 1 and the Timing light is on. At 3000 ms .DN becomes 1 and rung 2 turns the output on. Turn TIMER_ENABLE off before that, and .ACC goes back to 0.',
        initialProps: {
          program: [
            [
              { type: 'XIC', tag: 'TIMER_ENABLE', label: 'Timer Enable' },
              { type: 'TON', tag: 'TIMER1', label: 'On-Delay 3s', preset: 3000 },
            ],
            [
              { type: 'XIC', tag: 'TIMER1.DN', label: 'Timer1 Done' },
              { type: 'OTE', tag: 'OUTPUT_COIL', label: 'Output (after 3s)' },
            ],
            [
              { type: 'XIC', tag: 'TIMER1.TT', label: 'Timer1 Timing' },
              { type: 'OTE', tag: 'TIMING_LIGHT', label: 'Timing in Progress' },
            ],
          ],
          tags: {
            TIMER_ENABLE: { type: 'BOOL', value: false },
            TIMER1: { type: 'TIMER', PRE: 3000 },
            OUTPUT_COIL: { type: 'BOOL', value: false },
            TIMING_LIGHT: { type: 'BOOL', value: false },
          },
          inputs: [
            { tag: 'TIMER_ENABLE', label: 'Timer Enable' },
          ],
          outputs: [
            { tag: 'OUTPUT_COIL', label: 'Output (after 3s)' },
            { tag: 'TIMING_LIGHT', label: 'Timing in Progress' },
          ],
        },
      },
      {
        id: 'PLCLadderPractice',
        title: 'Practice: TON and TOF',
        mathBridge: 'One timer delays a start, the other delays a stop.',
        initialProps: { practice: 'timed-fan' },
      },
    ],
  },

  math: {
    prose: [
      "**Timer accumulator update.** Each scan, the timer's accumulated value is incremented by the scan delta time (ms). For a 10ms scan: each scan adds 10ms to ACC. After 200 scans (2 seconds), ACC = 2000ms = PRE if PRE was set to 2000. The actual elapsed time is 200 × 10ms = 2.000 seconds, but since the scan is 10ms, the timer can only resolve to the nearest scan: actual timing error = ±1 scan = ±10ms. For a 2-second delay, this is 0.5% error — acceptable for pneumatic cylinder timing, not acceptable for high-precision motion control (which uses motion modules with μs-resolution timing).",
      '**Very short presets.** With PRE=0 the timer is done in the first scan in which its rung is true. A preset shorter than the scan is done one scan later, because .ACC jumps past it. So a 10ms scan cannot time 3ms: choose presets of at least several scans.',
    ],
    callouts: [],
  },

  challenges: [
    {
      problem: 'A pump is controlled by a float switch (FLOAT_HIGH). When FLOAT_HIGH goes true, start a 30-second TON timer. After 30 seconds, stop the pump (PUMP_RUN=0) and set a FLOOD_ALARM. Write the rungs.',
      hint: 'Two rungs: one for the timer, one for the action when timer completes. Use TON with PRE=30000ms.',
      walkthrough: [
        'The condition: float switch high AND pump is running for > 30 seconds = flood alarm.',
        'Rung 1 — Timer: [XIC(FLOAT_HIGH)] [XIC(PUMP_RUN)] → TON(FLOOD_TMR, PRE=30000)',
        '  Timer runs while float is high AND pump is running. Resets if float drops or pump stops.',
        'Rung 2 — Pump run (normal): [XIC(PUMP_START)] [XIO(FLOAT_HIGH)] [XIO(FLOOD_ALARM)] → OTL(PUMP_RUN)',
        '  Pump can start when start commanded and no flood condition.',
        'Rung 3 — Flood alarm and pump stop: [XIC(FLOOD_TMR.DN)] → OTU(PUMP_RUN)',
        '  When timer completes: stop pump.',
        'Rung 4: [XIC(FLOOD_TMR.DN)] → OTL(FLOOD_ALARM)',
        '  Set alarm latch.',
        'Rung 5 — Alarm clear: [XIC(ALARM_ACK)] → OTU(FLOOD_ALARM)',
        '  Operator clears alarm.',
      ],
      answer: 'Rung 1: XIC(FLOAT_HIGH) XIC(PUMP_RUN) → TON(FLOOD_TMR, 30000). Rung 3: XIC(FLOOD_TMR.DN) → OTU(PUMP_RUN). Rung 4: XIC(FLOOD_TMR.DN) → OTL(FLOOD_ALARM).',
      difficulty: 'easy',
    },
    {
      problem: 'A motor has a star-delta starter: on start command, run in STAR configuration for 5 seconds, then switch to DELTA. Write the ladder logic using TON. Include the output rungs for STAR_CONTACTOR and DELTA_CONTACTOR, with mechanical interlock (STAR and DELTA must never be simultaneously energized).',
      hint: 'Star is on during the first 5 seconds. A contactor needs time to open, so delta must not follow in the same scan.',
      walkthrough: [
        'Rung 1 — Time in star: [XIC(START_CMD)] → TON(STAR_TMR, PRE=5000)',
        'Rung 2 — Star: [XIC(START_CMD)] [XIO(STAR_TMR.DN)] [XIO(DELTA_CONTACTOR)] → OTE(STAR_CONTACTOR)',
        '  Star is on while the timer runs and delta is off.',
        'Rung 3 — Pause between the two: [XIC(STAR_TMR.DN)] [XIO(STAR_CONTACTOR)] → TON(CHANGE_TMR, PRE=50)',
        '  This starts when star has been switched off.',
        'Rung 4 — Delta: [XIC(CHANGE_TMR.DN)] [XIO(STAR_CONTACTOR)] → OTE(DELTA_CONTACTOR)',
        'Sequence: START_CMD → star on → 5 seconds → star off → 50ms → delta on.',
        'Why the pause: without it, star would go off and delta on in the same scan, so both terminals change at the same moment. A contactor takes some 10–20ms to open. With delta closing before star has opened, the supply is short-circuited.',
        'The XIO contacts keep the two tags apart. They cannot know whether a contactor is stuck. So the real interlock is in the hardware as well: a mechanical one between the contactors, and an auxiliary contact of each wired in series with the other’s coil.',
      ],
      answer: 'Star: XIC(START_CMD) XIO(STAR_TMR.DN) XIO(DELTA_CONTACTOR) → OTE(STAR_CONTACTOR). Then a 50ms TON after star goes off, and delta: XIC(CHANGE_TMR.DN) XIO(STAR_CONTACTOR) → OTE(DELTA_CONTACTOR). Plus a mechanical and an electrical interlock.',
      difficulty: 'medium',
    },
    {
      problem: 'A machine needs to track total run time for maintenance scheduling. The maintenance interval is 2000 hours. The machine runs when MACHINE_RUNNING=1. Design an RTO-based run-hour timer system that triggers a MAINTENANCE_DUE alarm when 2000 hours are reached. Explain why RTO is necessary instead of TON.',
      hint: 'RTO retains its accumulator across power cycles and across machine stops. 2000 hours = how many milliseconds?',
      walkthrough: [
        '2000 hours × 60 min/hr × 60 sec/min × 1000 ms/sec = 7,200,000,000 ms.',
        'This exceeds a 32-bit signed integer max (2,147,483,647). Need a different approach.',
        'Practical solution: use RTO with PRE = 3,600,000 ms (1 hour). Count completions.',
        'Rung 1: [XIC(MACHINE_RUNNING)] → RTO(HOUR_TMR, PRE=3,600,000)',
        'Rung 2: [XIC(HOUR_TMR.DN)] → CTU(HOUR_COUNTER, PRE=2000)',
        '  Count hours. When HOUR_COUNTER.DN=1, 2000 hours have elapsed.',
        'Rung 3: [XIC(HOUR_TMR.DN)] → RES(HOUR_TMR)',
        '  Reset the hour timer after each hour completion.',
        'Rung 4: [XIC(HOUR_COUNTER.DN)] → OTL(MAINTENANCE_DUE)',
        'Rung 5: [XIC(MAINTENANCE_RESET)] → RES(HOUR_COUNTER)',
        'Rung 6: [XIC(MAINTENANCE_RESET)] → OTU(MAINTENANCE_DUE)',
        '  Technician resets counter after performing maintenance.',
        'Why RTO not TON: TON resets to 0 every time MACHINE_RUNNING goes false (machine stops for a break). 30 minutes of accumulated run time would be lost every time the machine pauses. RTO holds the accumulator through pauses, only counting while running, accumulating correctly over days/weeks.',
      ],
      answer: 'Use RTO with PRE=3,600,000ms (1 hour). A CTU counts the hours and latches MAINTENANCE_DUE at 2000. Reset the RTO with RES after each hour. A TON would lose its time at every machine stop.',
      difficulty: 'hard',
    },
  ],

  examples: [
    {
      title: 'Conveyor speed-up delay',
      problem: 'When a jam sensor clears (JAM_SENSOR goes false), wait 3 seconds before accelerating the conveyor back to full speed (to allow in-progress parts to clear). After the 3-second delay, if the jam returns within 10 seconds, go directly to fault state (REPEAT_JAM_FAULT). Write the timer rungs.',
      solution: 'Rung 1 — Repeat jam detection (this rung must come first):\n  [XIC(REPEAT_JAM_TMR.TT)] [XIC(JAM_SENSOR)] → OTL(REPEAT_JAM_FAULT)\n  The jam is back while the 10-second timer is still running: latch the fault.\n\nRung 2 — Jam-clear delay timer:\n  [XIO(JAM_SENSOR)] → TON(JAM_CLEAR_TMR, PRE=3000)\n  Starts when the jam sensor clears. Resets if the jam returns.\n\nRung 3 — Full speed enable:\n  [XIC(JAM_CLEAR_TMR.DN)] → OTE(FULL_SPEED_CMD)\n  Full speed again 3 seconds after the jam clears.\n\nRung 4 — Repeat jam window:\n  [XIC(JAM_CLEAR_TMR.DN)] → TON(REPEAT_JAM_TMR, PRE=10000)\n  .TT is 1 for the 10 seconds after full speed starts.\n\nWhy the order matters: when the jam returns, rung 2 goes false and clears JAM_CLEAR_TMR.DN. That makes rung 4 false, which clears REPEAT_JAM_TMR.TT, all in the same scan. A detection rung below them would never see .TT and the jam together. At the top, it still sees the .TT bit from the scan before.\n\nRung 5 — Fault reset:\n  [XIC(FAULT_RESET)] [XIO(JAM_SENSOR)] → OTU(REPEAT_JAM_FAULT)\n  A latched fault needs a way to be cleared.',
    },
  ],

  quiz: [
    {
      id: 'plc0-007-quiz-1',
      type: 'choice',
      text: 'A fan has to run for 30 seconds after the heater turns off. Which timer, and which bit runs the fan?',
      options: [
        'A TOF, and its .DN bit',
        'A TON, and its .DN bit',
        'A TOF, and its .TT bit',
        'An RTO, and its .EN bit',
      ],
      answer: 'A TOF, and its .DN bit',
      hints: ['The fan must run with the heater, and after it.'],
      explanation: 'The .DN bit of a TOF is on while the rung is true and stays on for the preset after that. .TT would be on only during the 30 seconds, so the fan would stand still while the heater is on.',
      reviewSection: 'intuition',
    },
    {
      id: 'plc0-007-quiz-2',
      type: 'choice',
      text: 'A TON with a preset of 5000 ms has counted to 4900 when its rung goes false for one scan. Then the rung is true again. How long until .DN?',
      options: [
        'Another 5 seconds',
        'Another 0.1 seconds',
        'It is done at once',
        'It never finishes',
      ],
      answer: 'Another 5 seconds',
      hints: ['What happens to .ACC of a TON when the rung goes false?'],
      explanation: 'A TON sets .ACC back to 0 as soon as its rung is false. An RTO would have kept the 4900.',
      reviewSection: 'intuition',
    },
    {
      id: 'plc0-007-quiz-3',
      type: 'choice',
      text: 'A machine step ends when a sensor reports "done." How do you find out that the sensor never reported?',
      options: [
        'A TON that runs during the step, with a preset longer than the step normally takes, and its .DN latches a fault',
        'A TOF on the sensor',
        'End the step with a timer instead',
        'A counter on the sensor',
      ],
      answer: 'A TON that runs during the step, with a preset longer than the step normally takes, and its .DN latches a fault',
      hints: ['What is different about a step that hangs?'],
      explanation: 'Normally the step ends first and resets the timer, so .DN never comes. If the step is still active when the time is up, something is wrong. If a timer ended the step, nobody would notice.',
      reviewSection: 'intuition',
    },
    {
      id: 'plc0-007-quiz-4',
      type: 'choice',
      text: 'The scan takes 10 ms. How far off can a 1-second TON be?',
      options: [
        'Up to about one scan late',
        'Exactly right, because it counts milliseconds',
        'Up to one second late',
        'Up to 10 ms early',
      ],
      answer: 'Up to about one scan late',
      hints: ['How often does the timer instruction run?'],
      explanation: 'The timer adds the time that has passed whenever its rung runs, once per scan. So it can only notice at the next scan that 1000 ms have gone by. It never finishes early.',
      reviewSection: 'math',
    },
  ],
};
