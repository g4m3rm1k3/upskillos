/**
 * The calendar day where the learner is, as YYYY-MM-DD.
 *
 * `date.toISOString().split('T')[0]` gives the day in UTC: in New York it is already tomorrow from
 * 7 or 8 in the evening, so work ticked off then was saved under the wrong day.
 */
export function localDay(date: Date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** Whole days from one YYYY-MM-DD to another. Clock changes don't affect it. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)
}

/** The day before `date`, where the learner is. */
export function dayBefore(date: Date = new Date()): string {
  return localDay(new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1))
}
