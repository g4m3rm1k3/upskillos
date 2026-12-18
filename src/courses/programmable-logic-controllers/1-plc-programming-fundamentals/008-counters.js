export default {
  id: 'plc0-008',
  slug: 'counters',
  chapter: 'plc0',
  order: 8,
  title: 'Counters — CTU and CTD',
  subtitle: 'Count up, count down, track production totals and position steps with the fundamental event-counting instructions.',
  tags: ['CTU', 'CTD', 'counter', 'count up', 'count down', 'counter done', 'accumulator', 'preset', 'RES', 'production counter', 'event counting'],
  aliases: 'CTU CTD counter count up count down done accumulator preset production event',
  timeToComplete: 20,
  coreConcept: "CTU (Count Up) increments its accumulator on each rising edge of the rung. CTD (Count Down) decrements its accumulator. Both set .DN when the accumulator equals the preset. Counters require a separate RES (Reset) rung to clear the accumulator. The .ACC value persists between scans and power cycles (retentive by default).",
  prerequisites: ['plc0-007'],
  nextLesson: 'comparison-instructions',

  hook: {
    question: "A filling machine fills 500ml bottles. A flow sensor pulses once per 10ml of liquid. The bottle is filled when the count reaches 50 pulses. The machine runs 16 hours per day and you need to track total bottles produced per shift. You also need to count down remaining bottles in a batch of 1000. What three different counter applications are these, and which instruction handles each?",
    realWorldContext: "Counters are in virtually every production machine: part counts, stroke counts, reject counts, batch totals, and position step tracking. The CTU instruction is simpler than timers (no timing logic, just edge-counting), but the edge detection behavior — counter increments ONLY on the rising edge (0→1 transition) of the rung — is easy to misunderstand and causes programming errors. A rung that's continuously true causes exactly ONE count increment, not continuous incrementing. Understanding this edge-triggered behavior, and how to use RES correctly, is the key to mastering PLC counters.",
  },

  mentalModel: [
    "**CTU counts rising edges, not high levels.** CTU increments .ACC when the rung transitions from FALSE to TRUE (the 0→1 edge). If the rung is continuously true for 100 scans, .ACC increments ONCE. The counter needs to see the rung go false and then true again for another count. This is why counters work naturally with sensor pulses (which naturally rise and fall) and with one-shot (ONS) instructions.",
    '**The .DN bit means \'the count has reached the preset.\'** It is 1 whenever .ACC ≥ .PRE. The counter does not stop at .PRE: it keeps counting, and .DN stays 1. It goes back to 0 when RES clears the count, or when a CTD brings .ACC below .PRE again. To stop counting at .PRE, add XIO(COUNTER1.DN) in series with the CTU rung.',
    "**RES resets the counter.** A RES (Reset) instruction on a separate rung clears .ACC to 0 and .DN to 0 when its rung goes true. The counter does NOT auto-reset — you must explicitly reset it. This is the most common counter mistake: forgetting to add a RES rung, leaving the counter at a high value indefinitely.",
  ],

  intuition: {
    prose: [
      "**CTU instruction detail.** The CTU rung is a coil-type instruction. Each time the rung transitions from false to true (rising edge): .ACC increments by 1, .DN sets if .ACC ≥ .PRE. The instruction uses an internal one-shot: it stores the previous rung state (the CU bit in the counter tag) and only increments when the current state is true AND the previous state was false. So the CU bit is effectively the previous-scan rung state — it's stored in the counter tag structure.",
      '**CTD instruction detail.** CTD subtracts 1 from .ACC each time its rung goes from false to true, and its .CD bit remembers the rung of the last scan. .ACC can go below 0. The .DN bit means the same as for CTU: 1 while .ACC ≥ .PRE. So .DN does not say \'empty.\' To count a batch down, load .ACC with MOV, count with CTD, and use LEQ(COUNTER.ACC, 0) to see that it has reached 0. (Other makes differ: a Siemens CTD has an output that turns on at 0.)',
      "**RES (Reset) instruction.** The RES instruction clears .ACC to 0 and .DN to 0. RES is a coil-type instruction — it fires when the rung is true. Important: if the RES rung is continuously true, the counter is continuously reset to 0 every scan — it can never count. Make sure the reset condition is momentary (push a button, or use one-shot). Common pattern: reset counter at the start of each shift (triggered by a time-of-day comparison) or at the end of each batch (triggered by a completion bit).",
      '**Counting beyond the preset.** CTU doesn\'t stop at the preset. After .DN is set, the count goes on. In a Logix controller .ACC is a DINT, which holds up to 2,147,483,647. In an SLC 500 or PLC-5 it is an INT: after 32,767 comes −32,768, and the .OV bit is set. On a machine that runs for months without a reset, check which one you have.',
      "**Cascaded counters.** For very large counts: use the .DN bit of Counter1 as the rung for Counter2. When Counter1 reaches 1000 and .DN goes true, Counter2 increments by 1 (and Counter1 is reset). Counter2 then counts thousands. This creates a multi-digit counter: Counter1 = units, Counter2 = thousands. The same technique is used in hardware as a ripple counter.",
    ],
    callouts: [
      {
        type: 'definition',
        title: 'Counter Tag Members',
        body: '**COUNTER tag members:**\n- **.PRE** — Preset. The count at which .DN turns on.\n- **.ACC** — Accumulated. The count now. It survives a power cut.\n- **.CU** — The state of the CTU rung in the last scan, for finding the rising edge.\n- **.CD** — The same for the CTD rung.\n- **.DN** — Done. 1 while ACC ≥ PRE, for CTU and CTD alike.\n- **.OV** — Overflow. Set when the count goes past the largest number .ACC can hold.\n- **.UN** — Underflow. Set when it goes past the smallest.\n\n**Reset:** RES(COUNTER_TAG) sets ACC to 0 and clears the status bits.\n\n**Reading in rungs:**\n- `XIC(COUNTER1.DN)` — passes when the target count is reached\n- A comparison with COUNTER1.ACC for any other threshold',
      },
      {
        type: 'insight',
        title: 'Why CTU Needs a Pulse, Not a Level',
        body: 'Common mistake: "I want to count 100 scans the motor has been running, so I\'ll connect MOTOR_RUN directly to CTU."\n\nResult: CTU increments once when MOTOR_RUN first goes true. Then MOTOR_RUN is continuously true → no more rising edges → CTU stays at 1. The engineer expected 100 counts but got 1.\n\nCorrect approach for scan-counting:\n- Count a bit that turns on and off by itself at a known rate, such as a 1-second clock bit\n- OR use a TON timer (which correctly measures time)\n\nCorrect CTU usage is for events that naturally pulse:\n- Proximity sensor that fires once per part (part passes → sensor rises and falls → 1 count per part)\n- Pushbutton press (pressed → 1 count, released → contact opens, next press → another count)\n- Encoder pulses (high-speed module handles this)\n\nIf your "event" is a continuous state, use a TON timer instead of CTU.',
      },
      {
        type: 'procedure',
        title: 'Production Counter Pattern',
        body: 'Standard production counter for a bottling line:\n\nRung 1 — Part count:\n[XIC(PART_SENSOR)] → CTU(PART_CTR, PRE=1000)\n  Count parts. PRE=1000 is one batch.\n\nRung 2 — Batch complete:\n[XIC(PART_CTR.DN)] → OTL(BATCH_COMPLETE)\n  Latch batch-complete when 1000 parts counted.\n\nRung 3 — Reset counter at batch start:\n[XIC(BATCH_START)] → RES(PART_CTR)\n  Reset when new batch begins.\n\nRung 4 — Clear batch flag:\n[XIC(BATCH_START)] → OTU(BATCH_COMPLETE)\n\nShift total counter:\nRung 5: [XIC(PART_SENSOR)] → CTU(SHIFT_CTR, PRE=99999)\n  Never resets during shift (high PRE).\nRung 6: [XIC(SHIFT_END)] → RES(SHIFT_CTR)\n  Shift end trigger resets at shift change.',
      },
    ],
    visualizations: [
      {
        id: 'PLCLadderSim',
        title: 'CTU Counter Demo',
        mathBridge: 'Turn PART_SENSOR on and off. .ACC goes up once each time it turns on, and not while it stays on. At 5, .DN turns on and so does BATCH_DONE. Then press RESET: rung 3 runs RES, which sets the count back to 0.',
        initialProps: {
          program: [
            [
              { type: 'XIC', tag: 'PART_SENSOR', label: 'Part Sensor' },
              { type: 'CTU', tag: 'PART_CTR', label: 'Part Counter', preset: 5 },
            ],
            [
              { type: 'XIC', tag: 'PART_CTR.DN', label: 'Counter Done' },
              { type: 'OTE', tag: 'BATCH_DONE', label: 'Batch Complete' },
            ],
            [
              { type: 'XIC', tag: 'RESET_BTN', label: 'Reset' },
              { type: 'RES', tag: 'PART_CTR' },
            ],
          ],
          tags: {
            PART_SENSOR: { type: 'BOOL', value: false },
            PART_CTR: { type: 'COUNTER', PRE: 5 },
            RESET_BTN: { type: 'BOOL', value: false },
            BATCH_DONE: { type: 'BOOL', value: false },
          },
          inputs: [
            { tag: 'PART_SENSOR', label: 'Part Sensor' },
            { tag: 'RESET_BTN', label: 'Reset' },
          ],
          outputs: [
            { tag: 'BATCH_DONE', label: 'Batch Complete' },
          ],
        },
      },
      {
        id: 'PLCLadderPractice',
        title: 'Practice: count a box',
        mathBridge: 'Count to five, stop, and start again for the next box.',
        initialProps: { practice: 'batch-counter' },
      },
    ],
  },

  math: {
    prose: [
      '**Counter overflow.** An INT counter (SLC 500, PLC-5) holds values from −32,768 to 32,767. At one more count it wraps to −32,768 and .OV is set. A line that makes 300 parts/minute for 16 hours makes 300 × 60 × 16 = 288,000 parts a day, so an INT counter would overflow in under two hours (32,767 ÷ 300 ≈ 109 minutes). A DINT counter, as in Logix, holds 2,147,483,647: at that rate it lasts about 20 years. With an INT counter, use the cascade pattern: one counter for units and one for thousands.',
      "**Parts-per-minute rate calculation.** Given PART_CTR.ACC and a 1-second clock that pulses a second counter: PARTS_PER_MIN = PART_CTR.ACC × 60 ÷ ELAPSED_SECONDS. For a moving average: use a TON timer to trigger a MOV of the current ACC into a register, then calculate the rate, then reset the partial counter. This rate calculation is the basis for machine OEE (Overall Equipment Effectiveness) calculations in production monitoring systems.",
    ],
    callouts: [],
  },

  challenges: [
    {
      problem: 'A punch press cycles when the FOOT_PEDAL input goes high. Write a CTU rung to count cycles. The operator wants an alarm after 500 cycles for die inspection. Add the alarm rung and a reset rung triggered by MAINT_RESET button.',
      hint: 'FOOT_PEDAL going high = one cycle. CTU accumulates on rising edge. .DN at 500.',
      walkthrough: [
        'Rung 1 — Cycle counter: [XIC(FOOT_PEDAL)] → CTU(CYCLE_CTR, PRE=500)',
        '  Each press of the foot pedal (rising edge of FOOT_PEDAL) increments the counter.',
        'Rung 2 — Alarm at 500: [XIC(CYCLE_CTR.DN)] → OTL(INSPECT_ALARM)',
        '  Latch alarm when 500 cycles reached.',
        'Rung 3 — Reset counter: [XIC(MAINT_RESET)] → RES(CYCLE_CTR)',
        '  Technician presses MAINT_RESET after die inspection — counter clears to 0.',
        'Rung 4 — Clear alarm: [XIC(MAINT_RESET)] → OTU(INSPECT_ALARM)',
        '  Same button clears the alarm.',
        'Note: FOOT_PEDAL naturally pulses (pressed → released) so each physical pedal press generates exactly one rising edge = one count. No one-shot needed.',
        'If the machine could be in a state where FOOT_PEDAL stays high: add XIO(CYCLE_CTR.DN) in series with Rung 1 to stop counting at 500.',
      ],
      answer: 'Rung 1: XIC(FOOT_PEDAL) → CTU(CYCLE_CTR, PRE=500). Rung 2: XIC(CYCLE_CTR.DN) → OTL(INSPECT_ALARM). Rung 3: XIC(MAINT_RESET) → RES(CYCLE_CTR). Rung 4: XIC(MAINT_RESET) → OTU(INSPECT_ALARM).',
      difficulty: 'easy',
    },
    {
      problem: 'A filling machine needs to fill exactly 12 bottles before stopping for a label check. A bottle sensor (BOTTLE_PRESENT) pulses once per bottle filled. After 12 counts, stop the filler (FILLER_RUN=0) and set LABEL_CHECK. The operator presses CONTINUE to reset and fill the next 12. Write all rungs.',
      hint: 'CTU to 12, .DN stops the filler and triggers label check. CONTINUE resets counter and clears flag.',
      walkthrough: [
        'Rung 1 — Bottle counter: [XIC(BOTTLE_PRESENT)] [XIO(LABEL_CHECK)] → CTU(BOTTLE_CTR, PRE=12)',
        '  Count bottles only when not in label check mode (prevents overcounting while stopped).',
        'Rung 2 — Filler run: [XIC(FILLER_START)] [XIO(BOTTLE_CTR.DN)] [XIO(LABEL_CHECK)] → OTE(FILLER_RUN)',
        '  Filler runs when started and not at count and no label check pending.',
        'Rung 3 — Label check trigger: [XIC(BOTTLE_CTR.DN)] → OTL(LABEL_CHECK)',
        '  When 12 bottles counted, set label check flag.',
        'Rung 4 — Continue: [XIC(CONTINUE_BTN)] → RES(BOTTLE_CTR)',
        'Rung 5 — Clear label check: [XIC(CONTINUE_BTN)] → OTU(LABEL_CHECK)',
        '  Operator presses CONTINUE: counter resets, label check clears, filler can restart.',
        'With Rung 2\'s XIO(BOTTLE_CTR.DN): when counter hits 12, filler automatically stops (OTE goes false because XIO(BOTTLE_CTR.DN) blocks).',
      ],
      answer: '5 rungs. CTU counts to 12. .DN blocks filler run and triggers OTL(LABEL_CHECK). CONTINUE button runs RES(BOTTLE_CTR) and OTU(LABEL_CHECK) to restart the sequence.',
      difficulty: 'medium',
    },
    {
      problem: 'A machining cell produces parts in batches of 250. You need to track: (1) current batch count (reset each batch), (2) shift total (reset at shift change), (3) day total (reset at end of day). One PART_MADE pulse fires per part. Write the counter and reset rungs. Why should the shift counter not count the batch counter’s .DN bit instead?',
      hint: 'Each total has its own reset, so each needs its own counter. For the last question: what happens to a batch that is half finished at shift change?',
      walkthrough: [
        'Approach: three counters, all counting PART_MADE, each with its own reset.',
        'Rung 1 — Batch counter: [XIC(PART_MADE)] [XIO(BATCH_CTR.DN)] → CTU(BATCH_CTR, PRE=250)',
        '  Count parts in current batch. XIO stops counting at 250.',
        'Rung 2 — Batch complete: [XIC(BATCH_CTR.DN)] → OTL(BATCH_COMPLETE)',
        'Rung 3 — Reset batch on NEXT_BATCH: [XIC(NEXT_BATCH)] → RES(BATCH_CTR)',
        'Rung 4 — OTU: [XIC(NEXT_BATCH)] → OTU(BATCH_COMPLETE)',
        'The shift counter counts parts, not batches. Counting BATCH_CTR.DN would give only full batches, and lose the parts of a batch that is half finished at shift change.',
        'Rung 5 — Shift counter: [XIC(PART_MADE)] → CTU(SHIFT_CTR, PRE=9999)',
        '  The PRE only sets when .DN turns on. A CTU never stops by itself, whatever the PRE.',
        'Rung 6 — Day counter: [XIC(PART_MADE)] → CTU(DAY_CTR, PRE=99999)',
        'Rung 7 — Shift reset: [XIC(SHIFT_END)] → RES(SHIFT_CTR)',
        'Rung 8 — Day reset: [XIC(DAY_END)] → RES(DAY_CTR)',
        'Note: All three CTU rungs use the same PART_MADE source. This is fine — three CTU instructions on the same source tag each increment their own counters independently on each rising edge.',
        'Alternative: one master CTU, use MOV to copy .ACC at shift and day end to separate registers, then RES.',
      ],
      answer: '3 independent CTU rungs from PART_MADE (batch, shift, day), each with their own RES triggered by NEXT_BATCH, SHIFT_END, DAY_END respectively. Multiple CTU instructions on the same source tag are valid and independent.',
      difficulty: 'hard',
    },
  ],

  examples: [
    {
      title: 'Parts-in vs. parts-out inventory tracking',
      problem: 'A parts bin has an IN conveyor (PART_IN sensor) and an OUT conveyor (PART_OUT sensor). Track bin inventory: count up on PART_IN, count down on PART_OUT. Alarm when inventory goes below 10 (INVENTORY_LOW) or above 200 (INVENTORY_HIGH).',
      solution: 'Rung 1 — Count in: [XIC(PART_IN)] → CTU(INVENTORY_CTR, PRE=200)\nRung 2 — Count out: [XIC(PART_OUT)] → CTD(INVENTORY_CTR, PRE=200)\n  Both work on the same counter tag: CTU adds 1 to .ACC and CTD subtracts 1.\n\nRung 3 — High alarm: [GRT(INVENTORY_CTR.ACC, 200)] → OTE(INVENTORY_HIGH)\nRung 4 — Low alarm: [LES(INVENTORY_CTR.ACC, 10)] → OTE(INVENTORY_LOW)\n  Comparison instructions on the count.\n\nRung 5 — Correct the count: [XIC(SET_COUNT)] [ONS] → MOV(COUNTED_BY_HAND, INVENTORY_CTR.ACC)\n  After a stocktake, the operator enters the real number and presses SET_COUNT. Don’t load a fixed number at every start-up: the count survives a power cut, and you would overwrite it.\n\nNote: a counter tag has one .PRE and one .DN bit, which the CTU and the CTD share. So give both the same preset, and use comparisons when you need two limits.',
    },
  ],

  quiz: [
    {
      id: 'plc0-008-quiz-1',
      type: 'choice',
      text: 'A part stops in front of the sensor for a minute. How many times does the CTU count it?',
      options: [
        'Once',
        'Once per scan',
        'Once per second',
        'Not at all',
      ],
      answer: 'Once',
      hints: ['What does a CTU compare the rung with?'],
      explanation: 'A CTU counts when its rung changes from false to true. While the part stands there the rung stays true, and nothing changes.',
      reviewSection: 'intuition',
    },
    {
      id: 'plc0-008-quiz-2',
      type: 'choice',
      text: 'Rung 1: XIC(PART) CTU(C1,10). Rung 2: XIC(C1.DN) OTE(FULL). The operator’s reset rung is XIC(RESET) OTU(FULL). Why does FULL not stay off?',
      options: [
        'C1.DN is still 1, so rung 2 turns FULL on again in the next scan',
        'OTU does not work on an OTE tag',
        'The reset button is too slow',
        'A counter cannot be reset',
      ],
      answer: 'C1.DN is still 1, so rung 2 turns FULL on again in the next scan',
      hints: ['Which tag does rung 2 look at?'],
      explanation: 'The cause has to be removed, not the result. RES(C1) sets the count to 0 and .DN with it, and FULL follows.',
      reviewSection: 'intuition',
    },
    {
      id: 'plc0-008-quiz-3',
      type: 'choice',
      text: 'A CTU has a preset of 100 and counts part 130. What are .ACC and .DN?',
      options: [
        '.ACC is 130 and .DN is 1',
        '.ACC is 100 and .DN is 1',
        '.ACC is 30 and .DN is 0',
        '.ACC is 130 and .DN is 0',
      ],
      answer: '.ACC is 130 and .DN is 1',
      hints: ['What does the preset control?'],
      explanation: 'The preset does not stop the counter or start it again. It only says from which count on .DN is 1.',
      reviewSection: 'intuition',
    },
    {
      id: 'plc0-008-quiz-4',
      type: 'choice',
      text: 'An old PLC counts in INT tags, up to 32,767. A line makes 200 parts a minute. How long until the count overflows?',
      options: [
        'A little under 3 hours',
        'About a day',
        'About a week',
        'It never does',
      ],
      answer: 'A little under 3 hours',
      hints: ['Divide the largest INT by the parts per minute.'],
      explanation: '32,767 ÷ 200 is about 164 minutes. The next count is −32,768. Use a DINT, reset in time, or cascade two counters.',
      reviewSection: 'math',
    },
  ],
};
