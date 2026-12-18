import { expect, it } from 'vitest';
import { EXERCISES } from './exercises.js';
import { runCheck } from './plc/checkProgram.js';

/** Each exercise's "Try this", played out. */
const STORIES = {
  'start-stop': [
    { set: { START_PB: 1 }, expect: { MOTOR_RUN: 1 } },
    { set: { START_PB: 0 }, expect: { MOTOR_RUN: 1, GREEN_LIGHT: 1, RED_LIGHT: 0 } },
    { set: { STOP_PB: 0 }, expect: { MOTOR_RUN: 0, RED_LIGHT: 1 } },
  ],
  'alarm-latch': [
    { pulse: 'FAULT_INPUT', expect: { ALARM_ACTIVE: 1, ALARM_HORN: 1, FAULT_LIVE: 0 } },
    { pulse: 'ACK_BUTTON', expect: { ALARM_ACTIVE: 0, ALARM_HORN: 0 } },
  ],
  'timer-sequence': [
    { pulse: 'CYCLE_START', expect: { STEP1_OUT: 1 } },
    { ms: 3500, expect: { STEP1_OUT: 0, STEP2_OUT: 1, STEP3_OUT: 0 } },
    { ms: 2000, expect: { STEP2_OUT: 0, STEP3_OUT: 1 } },
    { ms: 2000, expect: { STEP3_OUT: 0, CYCLE_ACTIVE: 0, 'TMR1.ACC': 0 } },
  ],
  'batch-counter': [
    { pulse: 'PART_SENSOR', times: 9, expect: { CONVEYOR_RUN: 1, 'PART_CTR.ACC': 9 } },
    { pulse: 'PART_SENSOR', expect: { CONVEYOR_RUN: 0, BATCH_COMPLETE: 1 } },
    { pulse: 'NEXT_BATCH', expect: { CONVEYOR_RUN: 1, BATCH_COMPLETE: 0, 'PART_CTR.ACC': 0, 'SHIFT_CTR.ACC': 10 } },
  ],
  'analog-threshold': [
    { set: { LEVEL: 25 }, expect: { FILL_VALVE: 1 } },
    { set: { LEVEL: 85 }, expect: { FILL_VALVE: 0, HIGH_ALARM: 0 } },
    { set: { LEVEL: 95 }, expect: { HIGH_ALARM: 1 } },
    { set: { LEVEL: 84 }, expect: { HIGH_ALARM: 0 } },
  ],
  'analog-scaling': [
    { set: { RAW_COUNT: 16384 }, expect: { PRESS_PSI: 100, PRESS_WARN: 0 } },
    { set: { RAW_COUNT: 26214 }, expect: { PRESS_PSI: 160, PRESS_WARN: 1, PRESS_ALARM: 0 } },
    { set: { RAW_COUNT: 29491 }, expect: { PRESS_PSI: 180, PRESS_ALARM: 1, SHUTDOWN: 0 } },
    { set: { RAW_COUNT: 32113 }, expect: { PRESS_PSI: 196, SHUTDOWN: 1 } },
  ],
  'conveyor-interlock': [
    { pulse: 'Z3_START', expect: { Z3_RUN: 0 } },
    { pulse: 'Z1_START', expect: { Z1_RUN: 1 } },
    { pulse: 'Z2_START', expect: { Z2_RUN: 1 } },
    { pulse: 'Z3_START', expect: { Z3_RUN: 1 } },
    { set: { Z2_STOP: 0 }, expect: { Z1_RUN: 1, Z2_RUN: 0, Z3_RUN: 0 } },
    { set: { ESTOP_OK: 0 }, expect: { Z1_RUN: 0 } },
  ],
  'pick-place': [
    { pulse: 'CYCLE_START', expect: { STEP: 1, EXTEND_ACT: 1 } },
    { set: { ADVANCE: 1 }, ms: 1000, expect: { STEP: 2, CLAMP_SOL: 1, CLAMP_HELD: 1, EXTEND_ACT: 0 } },
    { set: { ADVANCE: 0 }, expect: { STEP: 2 } },
    { pulse: 'ADVANCE', times: 4, expect: { STEP: 6, HOME_ACT: 1 } },
    { pulse: 'ADVANCE', expect: { STEP: 0, HOME_ACT: 0 } },
  ],
};

it.each(EXERCISES.map(exercise => [exercise.id, exercise]))('%s does what its text says', (id, { program, tags }) => {
  expect(runCheck(program, tags, { steps: STORIES[id] }).story.flatMap(step => step.wrong)).toEqual([]);
});
