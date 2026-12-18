// @vitest-environment happy-dom
// Clicks every line of every program in the Python tab: each must show its explanation
// without throwing. Takes minutes, so it is in the slow group.
import { expect, it } from 'vitest'
import { act, fireEvent, render } from '@testing-library/react'
import PythonTab from './PythonTab.jsx'
import { PROGRAMS } from './programs.js'
import { SOURCES } from './source.js'

const NEWLINE = String.fromCharCode(10)

it('explains every line of every file in the browser', () => {
  const done = new Set()
  for (const id of Object.keys(PROGRAMS)) {
    const { container, unmount } = render(<PythonTab request={{ program: id }} />)
    for (const tab of [...container.querySelectorAll('.qm-py-files button')]) {
      const file = tab.textContent
      if (done.has(file)) continue
      done.add(file)
      act(() => { fireEvent.click(tab) })
      const lines = [...container.querySelectorAll('.qm-py-line')]
      expect(lines.length).toBe(SOURCES[file].split(NEWLINE).length)
      for (const line of lines) act(() => { fireEvent.click(line) })
    }
    unmount()
  }
  expect([...done].sort()).toEqual(Object.keys(SOURCES).sort())
})
