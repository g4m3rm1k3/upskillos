// @vitest-environment happy-dom
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

// The section's real dependencies need Firebase and the desktop; these stand-ins keep the
// test about what the board shows and what the Close button does.
const board = { open: [], closed: [] }
const ticketHook = { close: vi.fn(), canClose: false }

vi.mock('../../../hooks/useFeedbackBoard.js', () => ({ useFeedbackBoard: () => board }))
vi.mock('../../../hooks/useCloseTicket.js', () => ({ useCloseTicket: () => ticketHook }))
vi.mock('../../desktop/DesktopProvider.jsx', () => ({ useDesktop: () => ({ openWindow: vi.fn() }) }))
vi.mock('../../ui/ReportBugButton.jsx', () => ({ default: () => null }))
vi.mock('../../ui/SuggestionBoxButton.jsx', () => ({ default: () => null }))

const { SectionFeedback } = await import('./Feedback.jsx')

// Half a minute extra, so a computer clock set back during the run can't make "2h ago" into 1h.
const ago = (ms) => ({ toDate: () => new Date(Date.now() - ms - 30_000) })
const openBug = { id: 'b1', kind: 'bug', title: 'Quiz marks every answer wrong', description: 'd',
  status: 'open', displayName: 'Ada', createdAt: ago(2 * 3600e3) }
const closedIdea = { id: 's1', kind: 'suggestion', title: 'Dark mode', description: 'd',
  status: 'closed', displayName: 'Lin', createdAt: ago(5 * 86400e3),
  closedByName: 'Mike', closedByUid: 'owner', closedAt: ago(3 * 86400e3) }

beforeEach(() => {
  board.open = [openBug]
  board.closed = [closedIdea]
  ticketHook.canClose = false
  ticketHook.close = vi.fn().mockResolvedValue(undefined)
})
afterEach(cleanup)

describe('Feedback board', () => {
  it('shows who opened a ticket', () => {
    render(<SectionFeedback />)
    expect(screen.getByText(/Opened by Ada · 2h ago/)).toBeTruthy()
  })

  it('shows who closed a ticket and when', () => {
    render(<SectionFeedback />)
    fireEvent.click(screen.getByRole('button', { name: 'Closed' }))
    expect(screen.getByText(/Opened by Lin · 5d ago/)).toBeTruthy()
    expect(screen.getByText(/Closed by Mike · 3d ago/)).toBeTruthy()
  })

  it('hides the Close button from everyone but the owner', () => {
    render(<SectionFeedback />)
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull()
  })

  it('lets the owner close an open ticket', async () => {
    ticketHook.canClose = true
    render(<SectionFeedback />)
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(ticketHook.close).toHaveBeenCalledWith(openBug))
  })

  it('offers no Close button on a ticket that is already closed', () => {
    ticketHook.canClose = true
    render(<SectionFeedback />)
    fireEvent.click(screen.getByRole('button', { name: 'Closed' }))
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull()
  })

  it('says so when a close fails', async () => {
    ticketHook.canClose = true
    ticketHook.close = vi.fn().mockRejectedValue(new Error('Missing or insufficient permissions.'))
    render(<SectionFeedback />)
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(await screen.findByText('Missing or insufficient permissions.')).toBeTruthy()
  })
})
