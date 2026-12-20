// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { createElement } from 'react'
import Diagram, { geometry } from './Diagram.jsx'
import { newColumn, newTable } from './model.js'

function star() {
  const hub = newTable('hub', 400, 200)
  const kids = ['a', 'b', 'c'].map((n, i) => {
    const t = newTable(n, 0, i * 200)
    t.columns.push(newColumn('hub_id', { type: 'INTEGER', notNull: true, fk: { table: 'hub', column: 'hub_id' } }))
    return t
  })
  return { tables: [hub, ...kids] }
}

describe('diagram geometry', () => {
  it('spreads lines that meet one row, and grows the row to fit them', () => {
    const d = star()
    const geo = geometry(d)
    const ys = geo.edges.map(e => e.p.y)
    expect(new Set(ys).size).toBe(3)
    expect(geo.cards[d.tables[0].id].rows[0].h).toBeGreaterThan(24)
    // Ordered by where the other end is: the top child's line arrives highest.
    expect([...ys].sort((x, y) => x - y)).toEqual(ys)
  })

  it('hops a line over another it crosses, and colours each line', () => {
    const left = newTable('left', 0, 0)
    const right = newTable('right', 700, 300)
    const down = newTable('down', 0, 400)
    const up = newTable('up', 700, -100)
    left.columns.push(newColumn('right_id', { fk: { table: 'right', column: 'right_id' } }))
    down.columns.push(newColumn('up_id', { fk: { table: 'up', column: 'up_id' } }))
    const { container } = render(createElement(Diagram, { design: { tables: [left, right, down, up] } }))
    const paths = [...container.querySelectorAll('.ss-edge-line')].map(p => p.getAttribute('d'))
    expect(paths.some(p => p.includes(' A '))).toBe(true)
    const colours = [...container.querySelectorAll('.ss-edge')].map(g => g.style.stroke)
    expect(new Set(colours).size).toBe(2)
  })
})
