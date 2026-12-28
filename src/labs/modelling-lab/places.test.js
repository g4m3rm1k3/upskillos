import { describe, expect, it } from 'vitest'
import { LESSONS } from './lessons/index.js'
import { clearPlaces, explainName, markPlaces, placeOf } from './places.js'
import { explainError, withExample } from './python.js'

const task = (id) => LESSONS.flatMap(lesson => lesson.steps).flatMap(step => step.code ?? []).find(t => t.id === id)
const lineNumber = (code, start) => code.split('\n').findIndex(line => line.startsWith(start))

describe('where the lines of a task go', () => {
  it('marks the places of the first task in an empty program', () => {
    expect(markPlaces('', task('data'))).toBe('# ▼ Step 1 goes here\n\n# ▼ Step 2 goes here\n')
    expect([0, 1, 2].map(i => placeOf(markPlaces('', task('data')), i))).toEqual([1, 3, 0])
  })

  it('puts the import first and the drawing last', () => {
    const lists = 'temperature = [10]\npressure = [93.6]'
    expect(markPlaces(lists, task('scatter'))).toBe(`# ▼ Step 1 goes here\n\n${lists}\n\n# ▼ Step 2 goes here\n\n# ▼ Step 3 goes here\n`)
  })

  it('follows a program that is in another order than ours', () => {
    const mine = 'import matplotlib.pyplot as plt\ntemperature = [\n  10, 25,\n]\npressure = [93.6, 98]\nslope = 0.3\nstart = 90\ndef rule(t):\n    return start + slope * t\nplt.scatter(temperature, pressure)\nplt.show()'
    const slope = markPlaces(mine, task('slope'))
    // The slope is above the start here, so what it's made from has to go above it.
    expect(lineNumber(slope, '# ▼ Step 2')).toBeLessThan(lineNumber(slope, 'slope ='))
    expect(slope).toContain('# ▼ Step 3: change the next line\nslope = 0.3')
    // Below what it uses, though it's above in ours.
    const late = markPlaces(`${mine}\nmisses = []`, task('worst'))
    expect(lineNumber(late, '# ▼ Step 1')).toBeGreaterThan(lineNumber(late, 'misses = []'))
  })

  it('takes its own comments out again, and nothing else', () => {
    const { program } = task('misses')
    expect(clearPlaces(markPlaces(program, task('worst')))).toBe(program)
    expect(clearPlaces('# my note\n\n\n\nx = 1')).toBe('# my note\n\n\n\nx = 1')
  })
})

describe('what Python means', () => {
  it('says which line to move, when a name is used too early', () => {
    const plain = explainName('slope', 1, 'print(slope)\nslope = 2', task('slope'))
    expect(plain).toContain('Line 1 needs `slope`')
    expect(plain).toContain('line 2')
  })

  it('says when a name comes from the example', () => {
    const error = explainError({ ename: 'NameError', traceback: 'File "<cell>", line 3, in <module>\nNameError: name \'minutes\' is not defined' }, 'x', task('misses'))
    expect(error.plain).toContain('belongs to an example')
    expect(explainName('minutes', 9, 'x = 1', { ...task('rule'), earlier: task('data').teach })).toContain('belongs to an example')
    expect(explainName('presure', 2, 'pressure = 1', task('misses'))).toContain('spelled')
  })

  it('points at lines that were copied from the example', () => {
    const no = { right: false, say: 'No.' }
    expect(withExample(no, 'minutes = [0]\nheight = [200]', task('data')).say).toContain('`minutes` and `height` from the example')
    expect(withExample(no, 'temperature = [10]', task('data'))).toBe(no)
  })
})
