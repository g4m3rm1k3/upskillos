// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, it } from 'vitest'
import { ProgressContext } from '../../context/ProgressContext.jsx'
import SelfChecks from './SelfChecks.jsx'

afterEach(cleanup)

const LESSON = {
  misconceptions: [{ claim: 'Heavy things fall faster.', reality: 'They fall together.' }],
  transferPrompts: ['Where else is there no air?'],
  mastery: { solveIndependently: 'Find the fall time.' },
}

function Page() {
  const [selfChecks, setSelfChecks] = useState({})
  const markSelfCheck = (_, id, result) => setSelfChecks({ ...selfChecks, [id]: result })
  return (
    <ProgressContext.Provider value={{ progress: { lesson: { selfChecks } }, markSelfCheck }}>
      <SelfChecks lesson={LESSON} progressKey="lesson" />
    </ProgressContext.Provider>
  )
}

const click = name => fireEvent.click(screen.getByRole('button', { name }))
const write = text => fireEvent.change(screen.getByRole('textbox'), { target: { value: text } })

it('shows the answer only after the learner has written one, and counts what they knew', () => {
  render(<Page />)
  expect(screen.getByText('Heavy things fall faster.')).toBeTruthy()
  expect(screen.queryByText('They fall together.')).toBeNull()
  expect(screen.getByRole('button', { name: 'Compare with the lesson' }).disabled).toBe(true)

  write('Gravity is the same for both.')
  click('Compare with the lesson')
  expect(screen.getByText('They fall together.')).toBeTruthy()
  click('Yes')
  expect(screen.getByText('1 of 2 done')).toBeTruthy()

  expect(screen.getByText('Where else is there no air?')).toBeTruthy()
  write('The Moon')
  click('Done')
  click('Not yet, come back to this')
  expect(screen.getByText('1 of 2 done')).toBeTruthy()
  expect(screen.getByRole('button', { name: '2. A new situation, come back to this' })).toBeTruthy()
})

it('shows the goals, and nothing at all for a lesson without any of this', () => {
  render(<Page />)
  expect(screen.getByText('Find the fall time.')).toBeTruthy()
  cleanup()
  const { container } = render(<ProgressContext.Provider value={{ progress: {} }}><SelfChecks lesson={{ title: 'T' }} progressKey="x" /></ProgressContext.Provider>)
  expect(container.innerHTML).toBe('')
})
