// @vitest-environment happy-dom
// The guided sprints, clicked through the way a learner does, on the real SQLite engine.
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import DatabaseDesignLab, { useLabDatabase } from '../index.jsx'
import GuidedSprint from './GuidedSprint.jsx'
import { createTableSql, correctBuild } from './tableDesign.js'
import { getGuidedSprint } from '../curriculum/guided/index.js'

// GuidedSprint's saved state with every stage before `stageId` done, as a learner who got it
// right would have left it (tables built, SQL written), so a test can start mid-sprint.
function savedAt(sprint, stageId) {
  const index = sprint.stages.findIndex(s => s.id === stageId)
  const stages = {}
  sprint.stages.slice(0, index).forEach(s => {
    const applied = s.kind === 'build'
      ? s.tables.map(t => createTableSql(t.design, correctBuild(t.design), s.keys)).join('\n\n')
      : s.kind === 'sql' ? s.solution : null
    stages[s.id] = { done: true, applied }
  })
  return { current: index, reached: index, stages }
}

function Harness({ sprint, saved }) {
  const { db, schema } = useLabDatabase()
  const [state, setState] = useState(saved)
  return <GuidedSprint sprint={sprint} saved={state} onSave={setState} db={db} schema={schema} nextSprint={null} />
}

const stagePanel = label => screen.getByRole('region', { name: label })
const nextButton = () => screen.getByRole('button', { name: /^Next:/ })
const cardOf = (scope, text) => within(scope).getAllByText(text, { exact: false }).map(el => el.closest('.db-gcard')).find(Boolean)

function answerChoices(stage) {
  const panel = stagePanel(stage.label)
  if (stage.kind === 'classify') {
    for (const item of stage.items) {
      const label = stage.categories.find(c => c.id === item.correct).label
      fireEvent.click(within(cardOf(panel, item.text)).getByRole('button', { name: label }))
    }
  }
  if (stage.kind === 'choose') {
    for (const item of stage.items) {
      const right = item.options.find(o => o.correct).text
      fireEvent.click(within(panel).getByRole('button', { name: right }))
    }
  }
}

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('Database Design Lab, guided', () => {
  it('Sprint 1: from Maya’s words to a proven table, then on to Sprint 2', async () => {
    const s1 = getGuidedSprint('sprint-1')
    render(<DatabaseDesignLab />)
    expect(screen.getByText(s1.headline)).toBeTruthy()
    expect(screen.queryByText(/CREATE TABLE/)).toBeNull()

    for (const stage of s1.stages) {
      if (stage.kind === 'classify' || stage.kind === 'choose') {
        if (stage.id === 'sort') {
          // A wrong pick explains itself and keeps Next locked.
          const panel = stagePanel(stage.label)
          fireEvent.click(within(cardOf(panel, stage.items[5].text)).getByRole('button', { name: 'Data to store' }))
          expect(within(panel).getByText(stage.wrongHint)).toBeTruthy()
          expect(nextButton().disabled).toBe(true)
        }
        answerChoices(stage)
      }

      if (stage.kind === 'build') {
        const panel = stagePanel(stage.label)
        const row = name => within(panel).getAllByText(name).map(el => el.closest('.db-gcol-row')).find(Boolean)
        for (const name of ['customer_id', 'full_name', 'email', 'phone', 'city', 'portal_colour']) fireEvent.click(within(panel).getByRole('button', { name }))
        fireEvent.click(within(row('customer_id')).getByRole('button', { name: 'PK' }))
        fireEvent.click(within(row('full_name')).getByRole('button', { name: 'NOT NULL' }))
        fireEvent.click(within(row('email')).getByRole('button', { name: 'NOT NULL' }))
        fireEvent.click(within(row('email')).getByRole('button', { name: 'UNIQUE' }))
        fireEvent.click(within(row('phone')).getByRole('button', { name: 'NOT NULL' }))
        fireEvent.click(within(panel).getByRole('button', { name: /Check against the requirements/ }))
        expect(within(panel).getAllByRole('listitem').filter(li => li.closest('.db-gproblems'))).toHaveLength(2)
        fireEvent.click(within(row('portal_colour')).getByRole('button', { name: 'remove' }))
        fireEvent.click(within(row('phone')).getByRole('button', { name: 'NOT NULL' }))
        fireEvent.click(within(panel).getByRole('button', { name: /Check against the requirements/ }))
        fireEvent.click(within(panel).getByRole('button', { name: /Create it in the database/ }))
        await waitFor(() => expect(nextButton().disabled).toBe(false))
      }

      if (stage.kind === 'prove') {
        const panel = stagePanel(stage.label)
        for (const a of stage.attempts) {
          const card = cardOf(panel, a.label)
          await waitFor(() => expect(within(card).getByRole('button', { name: `I predict: ${a.expect}` })).toBeTruthy())
          fireEvent.click(within(card).getByRole('button', { name: `I predict: ${a.expect}` }))
          await waitFor(() => expect(within(card).getByRole('button', { name: 'Run it' }).disabled).toBe(false))
          fireEvent.click(within(card).getByRole('button', { name: 'Run it' }))
          await waitFor(() => expect(within(card).getByText(new RegExp(`The database ${a.expect} it`))).toBeTruthy())
        }
        expect(within(panel).getAllByText('Priya Patel').length).toBeGreaterThan(0)
      }

      const last = stage === s1.stages[s1.stages.length - 1]
      if (!last) fireEvent.click(nextButton())
    }

    const start = screen.getByRole('button', { name: /Start Sprint 2/ })
    expect(start.disabled).toBe(false)
    fireEvent.click(start)
    expect(screen.getByText(getGuidedSprint('sprint-2').headline)).toBeTruthy()
  })

  it('Sprint 2: the builder makes a foreign key, and the database then refuses a ghost order', async () => {
    const s2 = getGuidedSprint('sprint-2')
    render(<Harness sprint={s2} saved={savedAt(s2, 'build')} />)
    const panel = stagePanel('Build the table')
    const row = name => within(panel).getAllByText(name).map(el => el.closest('.db-gcol-row')).find(Boolean)
    for (const name of ['order_id', 'customer_id', 'order_date', 'status']) fireEvent.click(within(panel).getByRole('button', { name }))
    fireEvent.click(within(row('order_id')).getByRole('button', { name: 'PK' }))
    for (const name of ['customer_id', 'order_date', 'status']) fireEvent.click(within(row(name)).getByRole('button', { name: 'NOT NULL' }))
    fireEvent.click(within(panel).getByRole('button', { name: /Check against the requirements/ }))
    expect(within(panel).getByText(/Make it a foreign key to customers/)).toBeTruthy()
    fireEvent.change(within(row('customer_id')).getByRole('combobox'), { target: { value: 'customers' } })
    expect(within(panel).getByText(/customer_id INTEGER NOT NULL REFERENCES customers\(customer_id\)/)).toBeTruthy()
    fireEvent.click(within(panel).getByRole('button', { name: /Check against the requirements/ }))
    fireEvent.click(within(panel).getByRole('button', { name: /Create it in the database/ }))
    await waitFor(() => expect(nextButton().disabled).toBe(false))
  })

  it('Sprint 3: written SQL is graded by what it put in the database', async () => {
    const s3 = getGuidedSprint('sprint-3')
    const stage = s3.stages.find(s => s.id === 'load')
    render(<Harness sprint={s3} saved={savedAt(s3, 'load')} />)
    const panel = stagePanel(stage.label)
    fireEvent.click(within(panel).getByRole('button', { name: /Run and check/ }))
    await waitFor(() => expect(within(panel).getByText('The three products are in the catalogue.').closest('li').className).toContain('db-text-err'))
    expect(nextButton().disabled).toBe(true)

    fireEvent.change(within(panel).getByRole('textbox', { name: 'Your SQL' }), { target: { value: stage.solution } })
    fireEvent.click(within(panel).getByRole('button', { name: /Run and check/ }))
    await waitFor(() => expect(within(panel).getByText('Each order’s lines match the sheet.').closest('li').className).toContain('db-text-ok'))
    expect(nextButton().disabled).toBe(false)
  })

  it('Sprint 3: an SQL error is shown, not a crash', async () => {
    const s3 = getGuidedSprint('sprint-3')
    render(<Harness sprint={s3} saved={savedAt(s3, 'load')} />)
    const panel = stagePanel('Write the rows')
    fireEvent.change(within(panel).getByRole('textbox', { name: 'Your SQL' }), { target: { value: 'INSERT INTO nowhere VALUES (1);' } })
    fireEvent.click(within(panel).getByRole('button', { name: /Run and check/ }))
    await waitFor(() => expect(panel.querySelector('.db-gproblems .db-text-err')).toBeTruthy())
    expect(panel.querySelector('.db-gproblems').textContent).toMatch(/nowhere/)
    expect(nextButton().disabled).toBe(true)
  })

  it('Sprint 4: normalisation is worked out from the dependencies, and the split follows', async () => {
    const s4 = getGuidedSprint('sprint-4')
    const stage = s4.stages.find(s => s.id === 'normal-forms')
    render(<Harness sprint={s4} saved={savedAt(s4, 'normal-forms')} />)
    const panel = stagePanel(stage.label)
    // The worked example is filled in; the next problem is Harborline's own.
    expect(within(panel).getByText(/Split on each: Borrower, Book and Branch/)).toBeTruthy()
    fireEvent.click(within(panel).getByRole('tab', { name: /Harborline order lines/ }))
    const chip = name => within(panel).getAllByRole('button', { name }).find(b => b.classList.contains('db-gchip'))

    fireEvent.click(chip('order_id'))
    fireEvent.click(within(panel).getByRole('button', { name: 'Check the key' }))
    expect(within(panel).getByText(/doesn’t decide sku, product_name, supplier_name, supplier_country, quantity/)).toBeTruthy()
    fireEvent.click(chip('sku'))
    fireEvent.click(within(panel).getByRole('button', { name: 'Check the key' }))
    expect(within(panel).getByText(/A composite key/)).toBeTruthy()

    const answer = { order_date: ['order_id', 'part'], customer_email: ['order_id', 'part'], customer_city: ['customer_email', 'nonkey'],
      product_name: ['sku', 'part'], supplier_name: ['sku', 'part'], supplier_country: ['supplier_name', 'nonkey'], quantity: ['order_id,sku', 'whole'] }
    // A wrong verdict explains itself from the dependency.
    fireEvent.change(within(panel).getByRole('combobox', { name: 'customer_city is decided by' }), { target: { value: 'customer_email' } })
    fireEvent.click(within(within(panel).getByRole('group', { name: 'customer_city: which normal form' })).getByRole('button', { name: /Part of the key/ }))
    expect(within(panel).getByText(/customer_email isn’t in the key at all/)).toBeTruthy()
    for (const [col, [det, verdict]] of Object.entries(answer)) {
      fireEvent.change(within(panel).getByRole('combobox', { name: `${col} is decided by` }), { target: { value: det } })
      const label = { whole: /The whole key/, part: /Part of the key/, nonkey: /A non-key column/ }[verdict]
      fireEvent.click(within(within(panel).getByRole('group', { name: `${col}: which normal form` })).getByRole('button', { name: label }))
    }
    expect(within(panel).getByText(/suppliers\(supplier_name PK, supplier_country\)/)).toBeTruthy()
    expect(within(panel).getByText(/order_items\(order_id FK, sku FK, quantity\)/)).toBeTruthy()
    expect(within(panel).getByRole('button', { name: /Next problem: Course enrolment/ })).toBeTruthy()
  })

  it('Sprint 5: a prediction about what a view returns, checked against the real view', async () => {
    const s5 = getGuidedSprint('sprint-5')
    const stage = s5.stages.find(s => s.id === 'live')
    render(<Harness sprint={s5} saved={savedAt(s5, 'live')} />)
    const panel = stagePanel(stage.label)
    const a = stage.attempts[0]
    const right = a.options.find(o => o.id === a.answer).label
    await waitFor(() => expect(within(panel).getByRole('button', { name: right })).toBeTruthy())
    fireEvent.click(within(panel).getByRole('button', { name: right }))
    await waitFor(() => expect(within(panel).getByRole('button', { name: 'Run it' }).disabled).toBe(false))
    fireEvent.click(within(panel).getByRole('button', { name: 'Run it' }))
    await waitFor(() => expect(within(panel).getByText('112.5')).toBeTruthy())
  })

  it('Sprint 6: SQL injection works on glued text and fails as a parameter', async () => {
    const s6 = getGuidedSprint('sprint-6')
    render(<Harness sprint={s6} saved={savedAt(s6, 'injection')} />)
    const panel = stagePanel('SQL injection')
    const search = () => fireEvent.click(within(panel).getByRole('button', { name: /^Search$/ }))
    const shownRows = () => panel.querySelectorAll('.db-result-table tbody tr').length

    search()
    await waitFor(() => expect(shownRows()).toBe(1))
    fireEvent.click(within(panel).getByRole('button', { name: 'Type the attack' }))
    search()
    await waitFor(() => expect(shownRows()).toBe(4))
    fireEvent.click(within(panel).getByRole('tab', { name: /Send it as a parameter/ }))
    search()
    await waitFor(() => expect(shownRows()).toBe(0))
    expect(nextButton().disabled).toBe(false)
  })
})
