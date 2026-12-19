// @vitest-environment happy-dom
import React from 'react' // eslint-disable-line no-unused-vars -- the test build uses the classic JSX transform
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { PRACTICES } from '../practices/index.js'
import { loadProgram } from '../programs.js'
import CppLab from '../viz/CppLab.jsx'
import CppPractice from '../viz/CppPractice.jsx'

vi.mock('@monaco-editor/react', () => ({
  default: ({ value, onChange, options }) => <textarea aria-label={options.ariaLabel} value={value} onChange={(event) => onChange(event.target.value)} />,
}))
const LESSONS = Object.values(import.meta.glob('../[0-9]*/*.js', { eager: true, import: 'default' }))
const PROGRAMS = Object.keys(import.meta.glob('../programs/*/*.{cpp,cmake}')).filter((path) => !path.includes('/headers/')).map((path) => path.replace(/^..\/programs\/|\.\w+$/g, ''))

let answer
beforeEach(() => { vi.stubGlobal('fetch', vi.fn(async () => { if (!answer) throw new TypeError('offline'); return { ok: true, json: async () => answer } })) })
afterEach(() => { cleanup(); vi.unstubAllGlobals() })
const press = (name) => fireEvent.click(screen.getByRole('button', { name }))
const sent = () => JSON.parse(fetch.mock.calls.at(-1)[1].body)

describe('the lessons', () => {
  const visualizations = LESSONS.flatMap(({ slug, intuition, rigor }) => [intuition, rigor].flatMap((section) => section?.visualizations ?? []).map((viz) => ({ slug, ...viz })))

  it('show every program once, and no program that does not exist', () => {
    expect(visualizations.filter(({ id }) => id === 'CppLab').map(({ props }) => props.program).sort()).toEqual([...PROGRAMS].sort())
  })

  it('each have their own practice', () => {
    const shown = visualizations.filter(({ id }) => id === 'CppPractice')
    expect(shown.every(({ slug, props }) => props.practice === slug)).toBe(true)
    expect(shown.map(({ slug }) => slug).sort()).toEqual(Object.keys(PRACTICES).sort())
  })
})

describe('a program', () => {
  it('runs what is in the editor', async () => {
    answer = { status: '0', program_output: 'Hi there\n' }
    render(<CppLab params={{ program: 'hello-world/hello-world' }} />)
    fireEvent.change(await screen.findByLabelText('Program'), { target: { value: 'int main() { /* mine */ }' } })
    press('Run')
    expect(await screen.findByText('Hi there')).toBeTruthy()
    expect(sent().code).toBe('int main() { /* mine */ }')
  })

  it('sends what the learner typed, and gives the test library along', async () => {
    answer = { status: '0', program_output: 'ok' }
    render(<CppLab params={{ program: 'input-with-cin/cin' }} />)
    fireEvent.change(await screen.findByLabelText(/What you type/), { target: { value: '31\n' } })
    press('Run')
    await screen.findByText('ok')
    expect(sent().stdin).toBe('31\n')
    expect(Object.keys((await loadProgram('unit-testing/gtest-basic')).headers)).toContain('gtest/gtest.h')
  })

  it('shows the recorded output when the compiler cannot be reached, but only for the unchanged program', async () => {
    answer = null
    render(<CppLab params={{ program: 'hello-world/hello-world' }} />)
    await screen.findByLabelText('Program')
    press('Run')
    expect(await screen.findByText(/when we ran it for you/)).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Output' }).textContent).toContain('Hello, World!')
    fireEvent.change(screen.getByLabelText('Program'), { target: { value: 'int main() {}' } })
    press('Run')
    expect(await screen.findByText(/was not run/)).toBeTruthy()
  })
})

describe('a practice', () => {
  const checks = PRACTICES.branching.checks.length

  it('shows which checks passed, and is solved when all did', async () => {
    answer = { status: '0', program_output: '@@check\t0\twrong\t12\t0\n' }
    render(<CppPractice params={{ practice: 'branching' }} />)
    press('Check')
    expect(await screen.findByText('Got 12, but it should be 0.')).toBeTruthy()
    answer = { status: '0', program_output: Array.from({ length: checks }, (_, i) => `@@check\t${i}\tright\t0\t0`).join('\n') }
    press('Check')
    await waitFor(() => expect(screen.getByText('✓ Solved')).toBeTruthy())
    expect(sent().code).toContain('#define main learnerMain')
  })

  it('says so when only a check does not compile', async () => {
    answer = { status: '1', compiler_error: "checks.cpp:60:5: error: no matching function for call to 'largest'" }
    render(<CppPractice params={{ practice: 'templates' }} />)
    press('Check')
    expect(await screen.findByText(/Your own code compiles/)).toBeTruthy()
  })
})
