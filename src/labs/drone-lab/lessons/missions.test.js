import { spawnSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { buildFlight, PYTHON_SETUP, runMatlabDrone, simulate, validate } from '../flight.js'
import { LESSONS } from './missions.js'

const python = ['python3', 'python'].find(name => spawnSync(name, ['--version']).status === 0)

function runPython(program) {
  const script = `${PYTHON_SETUP}\n${program}\nprint(_json.dumps(drone._steps))`
  const done = spawnSync(python, ['-'], { input: script, encoding: 'utf8', env: { ...process.env, PYTHONUTF8: '1' } })
  return done.status === 0 ? { steps: JSON.parse(done.stdout), error: null } : { steps: [], error: done.stderr }
}

const RUNNERS = {
  js: code => { const { steps, syntaxError } = buildFlight(code); return { steps, error: syntaxError } },
  matlab: runMatlabDrone,
  ...(python && { python: runPython }),
}

/** The error the program stopped with, or the goals it missed. */
function fly({ mission }, language, code) {
  const { steps, error } = RUNNERS[language](code)
  if (error) return { error }
  const frames = simulate(steps, mission.startPos, mission.startTheta || 0)
  return { missed: validate(frames, mission).filter(goal => !goal.pass).map(goal => goal.label) }
}

describe.each(Object.keys(RUNNERS))('drone missions in %s', language => {
  it.each(LESSONS.map(lesson => [lesson.id, lesson]))('mission %i: the starting program runs but fails, and the answer passes', (_id, lesson) => {
    const start = fly(lesson, language, lesson.programs[language].starter)
    expect(start.error).toBeUndefined()
    expect(start.missed.length).toBeGreaterThan(0)
    expect(fly(lesson, language, lesson.programs[language].solution)).toEqual({ missed: [] })
  })
})

describe('MATLAB drone commands', () => {
  it('records every command in order, and nothing for a program with none', () => {
    const { steps } = runMatlabDrone('drone_hover();\ndrone_rotate_deg(180);\ndrone_wait(900);\ndrone_move(3, -4);')
    expect(steps).toEqual([
      { type: 'wait', frames: 60 }, { type: 'rotate', theta: Math.PI }, { type: 'wait', frames: 300 }, { type: 'move', dx: 3, dy: -4 },
    ])
    expect(runMatlabDrone('x = 1;').steps).toEqual([])
    expect(runMatlabDrone('drone_move(1, 2);').steps).toEqual([{ type: 'move', dx: 1, dy: 2 }])
  })

  it('says what went wrong', () => {
    expect(runMatlabDrone('drone_fly(1);').error).toContain('drone_fly')
  })
})
