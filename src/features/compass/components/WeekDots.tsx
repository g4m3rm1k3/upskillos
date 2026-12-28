import type { DayMark } from '../goalPlan'
import { DAY_NAMES } from '../dates'

const LOOK: Record<DayMark, { text: string; symbol: string; className: string }> = {
  kept: { text: 'done', symbol: '✓', className: 'border-app-ok bg-app-ok text-app-panel' },
  extra: { text: 'done, not planned', symbol: '✓', className: 'border-app-ok text-app-ok' },
  missed: { text: 'missed', symbol: '–', className: 'border-app-line-strong text-app-muted' },
  today: { text: 'planned today', symbol: '', className: 'border-2 border-app-accent' },
  planned: { text: 'planned', symbol: '', className: 'border-app-line-strong border-dashed' },
  rest: { text: 'nothing planned', symbol: '', className: 'border-app-line bg-app-sunk' },
}

/** This week, Monday to Sunday: what was planned and what was done. */
export default function WeekDots({ week }: { week: { day: string; mark: DayMark }[] }) {
  return (
    <ol aria-label="This week" className="flex gap-1.5">
      {week.map(({ day, mark }) => {
        const name = DAY_NAMES[new Date(`${day}T12:00:00`).getDay()]
        const look = LOOK[mark]
        return (
          <li key={day} title={`${name}: ${look.text}`} className="text-center">
            <span aria-hidden className="block text-[11px] text-app-muted">{name.slice(0, 2)}</span>
            <span role="img" aria-label={`${name}: ${look.text}`} className={`mt-0.5 flex h-6 w-6 items-center justify-center rounded-full border text-xs font-bold ${look.className}`}>{look.symbol}</span>
          </li>
        )
      })}
    </ol>
  )
}
