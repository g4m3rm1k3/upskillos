// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { PagedViz } from './PagedViz.jsx'

afterEach(cleanup)
const pages = [() => <p>first page</p>, ({ C }) => <p>{typeof C.blue}</p>, () => <p>last page</p>]
const labels = ['One', 'Two', 'Three']
const press = name => fireEvent.click(screen.getByRole('button', { name }))

describe('PagedViz', () => {
  it('goes through its pages with Next and Back, and stops at each end', () => {
    render(<PagedViz pages={pages} />)
    expect(screen.getByRole('button', { name: '← Back' }).disabled).toBe(true)
    press('Next →')
    press('Next →')
    expect(screen.getByText('last page')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Next →' }).disabled).toBe(true)
    press('← Back')
    expect(screen.getByText('2 / 3')).toBeTruthy()
  })

  it('opens a page by its label, and gives it the colours to draw with', () => {
    render(<PagedViz pages={pages} labels={labels} />)
    press('Two')
    expect(screen.getByText('string')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Two' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('follows the step of the lesson, and the reader can still move on from there', () => {
    const { rerender } = render(<PagedViz pages={pages} step={0} />)
    rerender(<PagedViz pages={pages} step={1} />)
    expect(screen.getByText('2 / 3')).toBeTruthy()
    press('Next →')
    expect(screen.getByText('last page')).toBeTruthy()
    rerender(<PagedViz pages={pages} step={9} />)
    expect(screen.getByText('3 / 3')).toBeTruthy()
  })

  it('has no buttons when there is one page', () => {
    render(<PagedViz pages={pages.slice(0, 1)} labels={['One']} />)
    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })
})
