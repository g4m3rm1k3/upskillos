// Days as a learner reads them. Everything in Compass is saved as YYYY-MM-DD.
import { daysBetween } from '../../utils/localDate'
import { isBig } from './goalPlan'

/** Weekdays in the order they are shown: Monday first. */
export const WEEK = [1, 2, 3, 4, 5, 6, 0]
export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const format = (day: string, options: Intl.DateTimeFormatOptions) => new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', options)

/** "today", "tomorrow", "Wednesday" within a week, and "14 March 2027" further away. */
export function nearDay(day: string, today: string): string {
  const away = daysBetween(today, day)
  if (away === 0) return 'today'
  if (away === 1) return 'tomorrow'
  if (away > 1 && away < 7) return format(day, { weekday: 'long' })
  return format(day, { day: 'numeric', month: 'long', year: 'numeric' })
}

export const fullDay = (day: string) => format(day, { weekday: 'long', day: 'numeric', month: 'long' })

/** "every day", "Monday to Friday", or "Monday, Wednesday and Friday". */
export function daysText(days: number[]): string {
  const sorted = WEEK.filter(d => days.includes(d))
  if (sorted.length === 7) return 'every day'
  if (sorted.join() === '1,2,3,4,5') return 'Monday to Friday'
  const names = sorted.map(d => DAY_NAMES[d])
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0] ?? 'no days yet'
}

export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** What is left, in the units it is counted in: a lab or project is several sittings. */
export const leftText = (left: number, steps: string[]) => (steps.length && steps.every(isBig) ? count(left, 'sitting') : steps.some(isBig) ? count(left, 'lesson or sitting', 'lessons and sittings') : count(left, 'lesson'))
