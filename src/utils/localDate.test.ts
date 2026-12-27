import { describe, expect, it } from 'vitest'
import { dayBefore, daysBetween, localDay } from './localDate'

describe('localDay', () => {
  it('is the same day from the first minute to the last, whatever the time zone', () => {
    expect(localDay(new Date(2026, 11, 27, 0, 1))).toBe('2026-12-27')
    expect(localDay(new Date(2026, 11, 27, 23, 59))).toBe('2026-12-27')
    expect(localDay(new Date(2026, 0, 5, 12))).toBe('2026-01-05')
  })
  it('counts days across months and clock changes', () => {
    expect(daysBetween('2026-12-27', '2027-01-03')).toBe(7)
    expect(daysBetween('2026-03-07', '2026-03-09')).toBe(2)
    expect(dayBefore(new Date(2026, 2, 1, 0, 30))).toBe('2026-02-28')
  })
})
