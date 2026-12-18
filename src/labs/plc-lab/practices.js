/**
 * Programs for the learner to write. Each has the machine's tags, the rungs to start from, and checks
 * that run the learner's program against the machine: see runCheck in plc/checkProgram.js.
 *
 * A check is a story from power-up. Each step sets some inputs, lets the PLC run for `ms` (or exactly
 * `scans` scans), and says what the outputs should be then. `wrong` lists programs people write by
 * mistake: the test proves that the checks catch them.
 */

const BOOL = { type: 'BOOL' };
const on = (...names) => Object.fromEntries(names.map(name => [name, 1]));
const off = (...names) => Object.fromEntries(names.map(name => [name, 0]));

export const PRACTICES = {
  'first-rung': {
    title: 'Write your first rung',
    task: 'Rung 1 is written: while START_PB is on, PILOT_LIGHT is on. Write a second rung, so that FAN runs while FAN_SWITCH is on.',
    start: 'XIC(START_PB)OTE(PILOT_LIGHT);\n',
    tags: { START_PB: BOOL, FAN_SWITCH: BOOL, PILOT_LIGHT: BOOL, FAN: BOOL },
    inputs: ['START_PB', 'FAN_SWITCH'],
    outputs: ['PILOT_LIGHT', 'FAN'],
    checks: [
      {
        text: 'FAN_SWITCH runs the fan, and turning it off stops the fan',
        hint: 'Copy the shape of rung 1. XIC asks "is this tag on?" and OTE writes the answer to a tag. Only the two tag names change.',
        steps: [{ set: on('FAN_SWITCH'), expect: on('FAN') }, { set: off('FAN_SWITCH'), expect: off('FAN') }],
      },
      {
        text: 'START_PB still lights the pilot light, and nothing else',
        hint: 'Leave rung 1 as it was, and put your rung on a new line after its semicolon.',
        steps: [{ set: on('START_PB'), expect: { PILOT_LIGHT: 1, FAN: 0 } }, { set: off('START_PB'), expect: off('PILOT_LIGHT') }],
      },
    ],
    solution: 'XIC(START_PB)OTE(PILOT_LIGHT);\nXIC(FAN_SWITCH)OTE(FAN);',
    wrong: ['XIC(FAN_SWITCH)OTE(FAN);', 'XIC(START_PB)OTE(PILOT_LIGHT);\nXIC(START_PB)OTE(FAN);'],
  },

  'scan-order': {
    title: 'Put the rungs in order',
    task: 'LAMP should come on in the same scan as SENSOR. The logic here is right, but LAMP is two scans late. Pause the PLC, turn SENSOR on and press Run one scan a few times to see it. Then put the rungs in the right order.',
    start: 'XIC(STEP_B)OTE(LAMP);\nXIC(STEP_A)OTE(STEP_B);\nXIC(SENSOR)OTE(STEP_A);\n',
    tags: { SENSOR: BOOL, STEP_A: BOOL, STEP_B: BOOL, LAMP: BOOL },
    inputs: ['SENSOR'],
    outputs: ['STEP_A', 'STEP_B', 'LAMP'],
    checks: [
      {
        text: 'One scan after SENSOR turns on, LAMP is on',
        hint: 'A rung sees what the rungs above it have already written in this scan. So the rung that writes STEP_A has to come before the rung that reads it.',
        steps: [{ set: on('SENSOR'), scans: 1, expect: on('LAMP') }],
      },
      {
        text: 'STEP_A and STEP_B still follow SENSOR, on and off',
        hint: 'Keep all three rungs. Only their order has to change.',
        steps: [{ set: on('SENSOR'), scans: 1, expect: on('STEP_A', 'STEP_B') }, { set: off('SENSOR'), scans: 1, expect: off('STEP_A', 'STEP_B', 'LAMP') }],
      },
    ],
    solution: 'XIC(SENSOR)OTE(STEP_A);\nXIC(STEP_A)OTE(STEP_B);\nXIC(STEP_B)OTE(LAMP);',
    wrong: ['XIC(SENSOR)OTE(STEP_A);\nXIC(STEP_B)OTE(LAMP);\nXIC(STEP_A)OTE(STEP_B);', 'XIC(SENSOR)OTE(LAMP);'],
  },

  contacts: {
    title: 'A guarded fan',
    task: 'FAN runs while RUN_SWITCH is on, but only with the guard closed and no fault. GUARD_CLOSED is 1 when the guard is shut. FAULT is 1 when something is wrong. Write the rung for FAN, then a rung that lights READY_LIGHT whenever the guard is closed and there is no fault.',
    start: '// FAN\n\n// READY_LIGHT\n',
    tags: { RUN_SWITCH: BOOL, GUARD_CLOSED: BOOL, FAULT: BOOL, FAN: BOOL, READY_LIGHT: BOOL },
    inputs: ['RUN_SWITCH', 'GUARD_CLOSED', 'FAULT'],
    outputs: ['FAN', 'READY_LIGHT'],
    checks: [
      {
        text: 'The fan runs when the switch is on, the guard is closed and there is no fault',
        hint: 'Contacts in a row mean AND. Two of the tags must be 1 (XIC) and one must be 0 (XIO).',
        steps: [{ set: on('RUN_SWITCH', 'GUARD_CLOSED'), expect: on('FAN') }, { set: off('RUN_SWITCH'), expect: off('FAN') }],
      },
      {
        text: 'Opening the guard stops the fan',
        hint: 'GUARD_CLOSED is 1 in the safe state, so the rung needs to see a 1: that is XIC.',
        steps: [{ set: on('RUN_SWITCH', 'GUARD_CLOSED'), expect: on('FAN') }, { set: off('GUARD_CLOSED'), expect: off('FAN', 'READY_LIGHT') }],
      },
      {
        text: 'A fault stops the fan',
        hint: 'FAULT is 0 in the safe state. The contact that passes power while its tag is 0 is XIO.',
        steps: [{ set: on('RUN_SWITCH', 'GUARD_CLOSED'), expect: on('FAN') }, { set: on('FAULT'), expect: off('FAN', 'READY_LIGHT') }],
      },
      {
        text: 'The ready light does not need the switch',
        hint: 'It is the same rung as FAN without the contact for RUN_SWITCH.',
        steps: [{ set: on('GUARD_CLOSED'), expect: { READY_LIGHT: 1, FAN: 0 } }],
      },
    ],
    solution: 'XIC(RUN_SWITCH)XIC(GUARD_CLOSED)XIO(FAULT)OTE(FAN);\nXIC(GUARD_CLOSED)XIO(FAULT)OTE(READY_LIGHT);',
    wrong: [
      'XIC(RUN_SWITCH)XIO(GUARD_CLOSED)XIO(FAULT)OTE(FAN);\nXIO(GUARD_CLOSED)XIO(FAULT)OTE(READY_LIGHT);',
      'XIC(RUN_SWITCH)XIC(GUARD_CLOSED)OTE(FAN);\nXIC(GUARD_CLOSED)OTE(READY_LIGHT);',
    ],
  },

  'seal-in': {
    title: 'Start, stop and keep running',
    task: 'START_PB is a push button: it is 1 only while a finger is on it. MOTOR has to start when it is pressed, and keep running after it is released. The stop button is wired normally closed, so STOP_OK is 1 until someone presses Stop. Pressing Stop, even together with Start, stops the motor.',
    start: '// This runs the motor only while the button is held.\nXIC(START_PB)OTE(MOTOR);\n',
    tags: { START_PB: BOOL, STOP_OK: { type: 'BOOL', value: true }, MOTOR: BOOL },
    inputs: ['START_PB', 'STOP_OK'],
    outputs: ['MOTOR'],
    checks: [
      {
        text: 'The motor keeps running after Start is released',
        hint: 'Give the power a second way through: a branch with START_PB in one path and the motor’s own tag in the other. A branch is written [XIC(A),XIC(B)].',
        steps: [{ set: {}, expect: off('MOTOR') }, { set: on('START_PB'), expect: on('MOTOR') }, { set: off('START_PB'), ms: 500, expect: on('MOTOR') }],
      },
      {
        text: 'Pressing Stop stops it, and it stays stopped when Stop is released',
        hint: 'STOP_OK is 1 when running is allowed, so test it with XIC, in series after the branch.',
        steps: [{ set: on('START_PB'), expect: {} }, { set: off('START_PB'), expect: on('MOTOR') }, { set: off('STOP_OK'), expect: off('MOTOR') }, { set: on('STOP_OK'), expect: off('MOTOR') }],
      },
      {
        text: 'With both buttons pressed, the motor is off',
        hint: 'The stop contact must be outside the branch. Inside one path, the other path goes round it.',
        steps: [{ set: { START_PB: 1, STOP_OK: 0 }, expect: off('MOTOR') }],
      },
    ],
    solution: '[XIC(START_PB),XIC(MOTOR)]XIC(STOP_OK)OTE(MOTOR);',
    wrong: ['XIC(START_PB)OTE(MOTOR);', '[XIC(START_PB),XIC(MOTOR)XIC(STOP_OK)]OTE(MOTOR);', '[XIC(START_PB),XIC(MOTOR)]XIO(STOP_OK)OTE(MOTOR);', '[XIC(START_PB),XIC(MOTOR)]OTE(MOTOR);'],
  },

  'alarm-latch': {
    title: 'An alarm nobody can miss',
    task: 'A jam may last only a moment. ALARM must turn on when JAM does and stay on after the jam has gone, until the operator presses ACK. While the jam is still there, ACK must not clear the alarm. HORN sounds while ALARM is on.',
    start: 'XIC(JAM)OTE(ALARM);\nXIC(ALARM)OTE(HORN);\n',
    tags: { JAM: BOOL, ACK: BOOL, ALARM: BOOL, HORN: BOOL },
    inputs: ['JAM', 'ACK'],
    outputs: ['ALARM', 'HORN'],
    checks: [
      {
        text: 'The alarm stays on after the jam clears',
        hint: 'OTE turns its tag off again as soon as the rung is false. OTL only ever turns it on.',
        steps: [{ set: on('JAM'), expect: on('ALARM', 'HORN') }, { set: off('JAM'), ms: 500, expect: on('ALARM', 'HORN') }],
      },
      {
        text: 'ACK clears it once the jam has gone',
        hint: 'A latched tag needs an OTU of the same tag in another rung.',
        steps: [{ set: on('JAM'), expect: {} }, { set: off('JAM'), expect: on('ALARM') }, { set: on('ACK'), expect: off('ALARM', 'HORN') }, { set: off('ACK'), expect: off('ALARM') }],
      },
      {
        text: 'ACK does nothing while the jam is still there',
        hint: 'Either make the OTU rung ask that JAM is 0, or put the OTL rung below it, so that the latch has the last word in each scan.',
        steps: [{ set: on('JAM'), expect: on('ALARM') }, { set: on('ACK'), expect: on('ALARM', 'HORN') }],
      },
    ],
    solution: 'XIC(JAM)OTL(ALARM);\nXIC(ACK)XIO(JAM)OTU(ALARM);\nXIC(ALARM)OTE(HORN);',
    wrong: ['XIC(JAM)OTL(ALARM);\nXIC(ALARM)OTE(HORN);', 'XIC(JAM)OTL(ALARM);\nXIC(ACK)OTU(ALARM);\nXIC(ALARM)OTE(HORN);'],
  },

  'timed-fan': {
    title: 'Warn first, cool down after',
    task: 'While RUN is on, WARNING comes on at once and the MOTOR starts 2 seconds later. WARNING goes off when the motor starts. COOLING_FAN runs with the motor and for 3 more seconds after it stops. Use a TON on WARN_TMR and a TOF on COOL_TMR.',
    start: '// 2 seconds of warning\nXIC(RUN)TON(WARN_TMR,2000);\n\n// WARNING, MOTOR, then the cooling fan\n',
    tags: { RUN: BOOL, WARN_TMR: { type: 'TIMER', PRE: 2000 }, COOL_TMR: { type: 'TIMER', PRE: 3000 }, WARNING: BOOL, MOTOR: BOOL, COOLING_FAN: BOOL },
    inputs: ['RUN'],
    outputs: ['WARNING', 'MOTOR', 'COOLING_FAN'],
    checks: [
      {
        text: 'The warning comes first, then the motor',
        hint: 'WARN_TMR.TT is 1 while the timer is timing. WARN_TMR.DN is 1 once the 2 seconds are up.',
        steps: [{ set: on('RUN'), ms: 1000, expect: { WARNING: 1, MOTOR: 0 } }, { ms: 1500, expect: { WARNING: 0, MOTOR: 1 } }],
      },
      {
        text: 'Turning RUN off before the 2 seconds are up starts nothing',
        hint: 'A TON clears itself when its rung goes false, so the motor’s rung only has to look at the timer’s .DN bit.',
        steps: [{ set: on('RUN'), ms: 1000, expect: off('MOTOR') }, { set: off('RUN'), ms: 3000, expect: off('WARNING', 'MOTOR') }],
      },
      {
        text: 'The fan runs with the motor, and 3 seconds longer',
        hint: 'XIC(MOTOR)TOF(COOL_TMR,3000); turns COOL_TMR.DN on with the motor, and keeps it on for 3 seconds after. The fan follows .DN.',
        steps: [
          { set: on('RUN'), ms: 1000, expect: off('COOLING_FAN') },
          { ms: 1500, expect: on('MOTOR', 'COOLING_FAN') },
          { set: off('RUN'), ms: 2500, expect: { MOTOR: 0, COOLING_FAN: 1 } },
          { ms: 1000, expect: off('COOLING_FAN') },
        ],
      },
    ],
    solution: 'XIC(RUN)TON(WARN_TMR,2000);\nXIC(WARN_TMR.TT)OTE(WARNING);\nXIC(WARN_TMR.DN)OTE(MOTOR);\nXIC(MOTOR)TOF(COOL_TMR,3000);\nXIC(COOL_TMR.DN)OTE(COOLING_FAN);',
    wrong: [
      'XIC(RUN)TON(WARN_TMR,2000);\nXIC(RUN)OTE(WARNING);\nXIC(WARN_TMR.DN)OTE(MOTOR);\nXIC(MOTOR)TOF(COOL_TMR,3000);\nXIC(COOL_TMR.DN)OTE(COOLING_FAN);',
      'XIC(RUN)TON(WARN_TMR,2000);\nXIC(WARN_TMR.TT)OTE(WARNING);\nXIC(WARN_TMR.DN)OTE(MOTOR);\nXIC(MOTOR)TOF(COOL_TMR,3000);\nXIC(COOL_TMR.TT)OTE(COOLING_FAN);',
      'XIC(RUN)TON(WARN_TMR,2000);\nXIC(WARN_TMR.TT)OTE(WARNING);\nXIC(WARN_TMR.DN)OTE(MOTOR);\nXIC(MOTOR)OTE(COOLING_FAN);',
    ],
  },

  'batch-counter': {
    title: 'Count a box of five',
    task: 'PART_SENSOR turns on once for each part. Count the parts with a CTU on PART_CTR. When five have passed, BOX_FULL comes on and CONVEYOR stops. Until then CONVEYOR runs. Pressing NEW_BOX sets the count back to 0.',
    start: 'XIC(PART_SENSOR)CTU(PART_CTR,5);\n',
    tags: { PART_SENSOR: BOOL, NEW_BOX: BOOL, PART_CTR: { type: 'COUNTER', PRE: 5 }, BOX_FULL: BOOL, CONVEYOR: BOOL },
    inputs: ['PART_SENSOR', 'NEW_BOX'],
    outputs: ['BOX_FULL', 'CONVEYOR'],
    checks: [
      {
        text: 'The conveyor runs for the first four parts, and stops at the fifth',
        hint: 'PART_CTR.DN is 1 once the count reaches 5. BOX_FULL follows it, and CONVEYOR is the opposite: XIO.',
        steps: [
          { pulse: 'PART_SENSOR', times: 4, expect: { CONVEYOR: 1, BOX_FULL: 0 } },
          { pulse: 'PART_SENSOR', expect: { CONVEYOR: 0, BOX_FULL: 1 } },
        ],
      },
      {
        text: 'A part that stops in front of the sensor counts once',
        hint: 'A CTU counts when its rung changes from false to true, so it needs no help here. Leave the counting rung as it was.',
        steps: [{ set: on('PART_SENSOR'), ms: 2000, expect: { 'PART_CTR.ACC': 1 } }],
      },
      {
        text: 'NEW_BOX empties the count and starts the conveyor again',
        hint: 'RES(PART_CTR) sets .ACC to 0 and turns .DN off. Turning BOX_FULL off by hand would not last: the next scan sees .DN still on.',
        steps: [{ pulse: 'PART_SENSOR', times: 5, expect: on('BOX_FULL') }, { pulse: 'NEW_BOX', expect: { 'PART_CTR.ACC': 0, BOX_FULL: 0, CONVEYOR: 1 } }],
      },
    ],
    solution: 'XIC(PART_SENSOR)CTU(PART_CTR,5);\nXIC(PART_CTR.DN)OTE(BOX_FULL);\nXIO(PART_CTR.DN)OTE(CONVEYOR);\nXIC(NEW_BOX)RES(PART_CTR);',
    wrong: [
      'XIC(PART_SENSOR)CTU(PART_CTR,5);\nXIC(PART_CTR.DN)OTE(BOX_FULL);\nXIO(BOX_FULL)OTE(CONVEYOR);\nXIC(NEW_BOX)OTU(BOX_FULL);',
      'XIC(PART_SENSOR)CTU(PART_CTR,4);\nXIC(PART_CTR.DN)OTE(BOX_FULL);\nXIO(BOX_FULL)OTE(CONVEYOR);\nXIC(NEW_BOX)RES(PART_CTR);',
    ],
  },

  hysteresis: {
    title: 'A heater that does not chatter',
    task: 'Keep a tank between 60 and 80 degrees. Turn HEATER on when TEMP falls below 60, and off when it rises above 80. In between, the heater stays as it was. OVERHEAT lights at 95 or more. Click the number beside TEMP to change it.',
    start: '// With one limit, a TEMP that wobbles around 70 switches the heater on and off all the time.\nLES(TEMP,70)OTE(HEATER);\n',
    tags: { TEMP: { type: 'INT', value: 70 }, HEATER: BOOL, OVERHEAT: BOOL },
    inputs: ['TEMP'],
    outputs: ['HEATER', 'OVERHEAT'],
    checks: [
      {
        text: 'On below 60, off above 80',
        hint: 'Two limits need two rungs: one that latches HEATER on and one that unlatches it.',
        steps: [{ set: { TEMP: 59 }, expect: on('HEATER') }, { set: { TEMP: 81 }, expect: off('HEATER') }],
      },
      {
        text: 'While warming up, it stays on all the way from 60 to 80',
        hint: 'At 75 neither rung should be true, and the latch remembers that the heater was on.',
        steps: [{ set: { TEMP: 50 }, expect: on('HEATER') }, { set: { TEMP: 75 }, expect: on('HEATER') }, { set: { TEMP: 80 }, expect: on('HEATER') }],
      },
      {
        text: 'While cooling down, it stays off from 80 to 60',
        hint: 'Use LES(TEMP,60) for on and GRT(TEMP,80) for off. LEQ and GEQ would include the limits.',
        steps: [{ set: { TEMP: 85 }, expect: off('HEATER') }, { set: { TEMP: 65 }, expect: off('HEATER') }, { set: { TEMP: 60 }, expect: off('HEATER') }],
      },
      {
        text: 'OVERHEAT is on at 95, and off at 94',
        hint: '"95 or more" includes 95 itself, so it is GEQ. It should go off again by itself, so it is an OTE.',
        steps: [{ set: { TEMP: 95 }, expect: on('OVERHEAT') }, { set: { TEMP: 94 }, expect: off('OVERHEAT') }],
      },
    ],
    solution: 'LES(TEMP,60)OTL(HEATER);\nGRT(TEMP,80)OTU(HEATER);\nGEQ(TEMP,95)OTE(OVERHEAT);',
    wrong: [
      'LES(TEMP,70)OTE(HEATER);\nGEQ(TEMP,95)OTE(OVERHEAT);',
      'LEQ(TEMP,60)OTL(HEATER);\nGEQ(TEMP,80)OTU(HEATER);\nGEQ(TEMP,95)OTE(OVERHEAT);',
      'LES(TEMP,60)OTL(HEATER);\nGRT(TEMP,80)OTU(HEATER);\nGRT(TEMP,95)OTE(OVERHEAT);',
    ],
  },

  scaling: {
    title: 'From counts to PSI',
    task: 'A pressure sensor gives RAW from 0 (0 PSI) to 32767 (150 PSI). Work out PSI = RAW × 150 ÷ 32767. These are whole-number tags, so multiply first, then divide. BIG is a DINT, with room for the product. SMALL is an INT, which can hold no more than 32767. HIGH_PRESSURE lights at 120 PSI or more.',
    start: '// Dividing first loses everything after the decimal point.\nDIV(RAW,32767,SMALL);\nMUL(SMALL,150,PSI);\n',
    tags: { RAW: { type: 'INT', value: 16384 }, SMALL: { type: 'INT' }, BIG: { type: 'DINT' }, PSI: { type: 'INT' }, HIGH_PRESSURE: BOOL },
    inputs: ['RAW'],
    outputs: ['HIGH_PRESSURE'],
    checks: [
      {
        text: 'Half of the range is 75 PSI, and the top is 150 PSI',
        hint: 'MUL(RAW,150,BIG); gives up to 4,915,050, which fits a DINT. Then DIV(BIG,32767,PSI);',
        steps: [{ set: { RAW: 16384 }, expect: { PSI: 75 } }, { set: { RAW: 32767 }, expect: { PSI: 150 } }, { set: { RAW: 0 }, expect: { PSI: 0 } }],
      },
      {
        text: 'PSI is right one scan after RAW changes',
        hint: 'Put the MUL rung above the DIV rung. The other way round, DIV works with the product from the scan before.',
        steps: [{ set: { RAW: 32767 }, scans: 1, expect: { PSI: 150 } }],
      },
      {
        text: 'HIGH_PRESSURE is on at 120 PSI and off below',
        hint: 'Compare PSI with 120, using the comparison that includes 120.',
        steps: [{ set: { RAW: 26214 }, expect: { PSI: 120, HIGH_PRESSURE: 1 } }, { set: { RAW: 26000 }, expect: { PSI: 119, HIGH_PRESSURE: 0 } }],
      },
    ],
    solution: 'MUL(RAW,150,BIG);\nDIV(BIG,32767,PSI);\nGEQ(PSI,120)OTE(HIGH_PRESSURE);',
    wrong: [
      'DIV(RAW,32767,SMALL);\nMUL(SMALL,150,PSI);\nGEQ(PSI,120)OTE(HIGH_PRESSURE);',
      'MUL(RAW,150,SMALL);\nDIV(SMALL,32767,PSI);\nGEQ(PSI,120)OTE(HIGH_PRESSURE);',
      'DIV(BIG,32767,PSI);\nMUL(RAW,150,BIG);\nGEQ(PSI,120)OTE(HIGH_PRESSURE);',
      'MUL(RAW,150,BIG);\nDIV(BIG,32767,PSI);\nGRT(PSI,120)OTE(HIGH_PRESSURE);',
    ],
  },
};
