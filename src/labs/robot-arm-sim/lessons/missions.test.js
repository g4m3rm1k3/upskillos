import { spawnSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { reachesTarget } from '../kinematics.js'
import { runMatlabReal } from '../runCode.js'
import { MISSIONS } from './missions.js'

const python = ['python3', 'python'].find(name => spawnSync(name, ['--version']).status === 0)

function runPython(code) {
  const script = `from math import *\n${code}\nimport json as _json\nprint()\nprint(_json.dumps(list(joint_angles)))`
  const done = spawnSync(python, ['-'], { input: script, encoding: 'utf8', env: { ...process.env, PYTHONUTF8: '1' } })
  if (done.status !== 0) throw new Error(done.stderr)
  return JSON.parse(done.stdout.trim().split('\n').at(-1))
}

// One set of joint angles, in degrees, that finishes each mission.
const ANSWERS = [
  [45], [36.9], [60], [-10, 75], [85, 65], [0, 70], [-180, -120, 40], [-140, 120, -55], [35, 65], [-180, -70, -55],
  [70, -60], [-5, 95, 25], [0, -40, 40, 0, 30, 0], [45, -40, 40, 0, 30, 0], [34, 20, -10, 0, -90, 0],
  [0, -70, 90, 0, 20, 0], [90, -60, 80, 0, 10, 0], [45, -70, 70, 0, 40, 0], [30, -70, 90, 0, 0, 0],
]

describe.each(MISSIONS.map((mission, i) => [mission.id, mission, ANSWERS[i]]))('robot arm mission %i', (_id, mission, answer) => {
  it('can be finished without a collision', () => {
    expect(reachesTarget(mission, answer)).toBe(true)
  })

  it('is not finished by its starting programs', () => {
    const matlab = runMatlabReal(mission.matlabStarterCode, mission.numJoints)
    expect(matlab.error).toBeNull()
    expect(reachesTarget(mission, matlab.angles)).toBe(false)
    if (python) expect(reachesTarget(mission, runPython(mission.starterCode))).toBe(false)
  })
})

describe('the formulas the lessons teach', () => {
  const fill = (id, changes) => {
    let code = MISSIONS[id].starterCode
    for (const [from, to] of changes) {
      expect(code).toContain(from)
      code = code.replace(from, to)
    }
    return runPython(code)
  }
  const theta2 = 'atan2(sqrt(1 - D**2), D)'

  it.skipIf(!python)('finish missions 2, 8 and 9 when they replace the TODOs', () => {
    expect(reachesTarget(MISSIONS[2], fill(2, [['theta1 = 0', 'theta1 = degrees(atan2(target_y, target_x))']]))).toBe(true)
    expect(reachesTarget(MISSIONS[8], fill(8, [
      ['theta2 = 0', `theta2 = ${theta2}`],
      ['theta1 = 0', 'theta1 = atan2(target_y, target_x) - atan2(L2*sin(theta2), L1 + L2*cos(theta2))'],
    ]))).toBe(true)
    expect(reachesTarget(MISSIONS[9], fill(9, [
      ['wrist_x = target_x', 'wrist_x = target_x - L3*cos(psi)'],
      ['wrist_y = target_y', 'wrist_y = target_y - L3*sin(psi)'],
      ['theta3 = 0', 'theta3 = psi - theta1 - theta2'],
    ]))).toBe(true)
  })
})
