// @vitest-environment happy-dom
import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { MACHINE_DEFINITIONS } from '../../../../engines/cnc/CNCEngine.js'
import { filesFor, firstMachine, useKeepProject } from './savedProjects.js'

const [mill, other] = ['fanuc_mill', Object.keys(MACHINE_DEFINITIONS).find(id => id !== 'fanuc_mill')]
const open = (machine, keepsWork = true) => filesFor(keepsWork, machine, MACHINE_DEFINITIONS[machine])
const keep = (machine, files, keepsWork = true) => renderHook(
  p => useKeepProject(keepsWork, p.machine, MACHINE_DEFINITIONS[p.machine], p.files), { initialProps: { machine, files } })

describe('the saved CNC project', () => {
  beforeEach(() => localStorage.clear())

  it('keeps each machine\'s files, and the machine', () => {
    const start = open(mill)
    const { rerender } = keep(mill, start)
    const mine = [{ ...start[0], content: 'G00 X1' }]
    rerender({ machine: mill, files: mine })
    // The machine changes first; the mill's files must not be saved as the other machine's.
    rerender({ machine: other, files: mine })
    expect(open(other)[0].content).not.toBe('G00 X1')
    rerender({ machine: other, files: [{ ...open(other)[0], content: 'G00 Z9' }] })
    expect(open(mill)[0].content).toBe('G00 X1')
    expect(open(other)[0].content).toBe('G00 Z9')
    expect(firstMachine(true, MACHINE_DEFINITIONS)).toBe(other)
  })

  it('forgets the draft when the first example is loaded again', () => {
    const start = open(mill)
    const { rerender } = keep(mill, start)
    rerender({ machine: mill, files: [{ ...start[0], content: 'G00 X1' }] })
    rerender({ machine: mill, files: open(mill, false) })
    expect(open(mill)[0].content).toBe(start[0].content)
    expect(JSON.parse(localStorage.getItem('lab-drafts:cnc-sim')).projects).toEqual({})
  })

  it('saves nothing in the CAD · CNC workspace', () => {
    const start = open(mill, false)
    keep(mill, start, false).rerender({ machine: other, files: [{ ...start[0], content: 'G00 X1' }] })
    expect(localStorage.length).toBe(0)
    expect(firstMachine(false, MACHINE_DEFINITIONS)).toBe('fanuc_mill')
  })
})
