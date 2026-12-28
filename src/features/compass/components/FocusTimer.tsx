import { Pause, Play, RotateCcw } from 'lucide-react'
import { count } from '../dates'
import type { CompassSettings } from '../types'
import { BUTTON } from '../ui'
import { PHASE_NAMES, useFocusTimer } from '../useFocusTimer'

export default function FocusTimer({ settings }: { settings: CompassSettings }) {
  const { phase, running, left, length, sessions, toggle, reset } = useFocusTimer(settings)
  const seconds = Math.ceil(left / 1000)
  const time = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="text-xs text-app-muted">{PHASE_NAMES[phase]}{sessions > 0 && ` · ${count(sessions, 'session')} today`}</p>
        <p role="timer" aria-label={`${PHASE_NAMES[phase]}, ${time} left`} className="font-mono text-2xl font-bold tabular-nums text-app-text">{time}</p>
        <div className="mt-1 h-1 overflow-hidden rounded-full bg-app-sunk"><div className="h-full bg-app-accent" style={{ width: `${(1 - left / length) * 100}%` }} /></div>
      </div>
      <button type="button" onClick={toggle} className={BUTTON.plain}>
        {running ? <Pause size={14} aria-hidden /> : <Play size={14} aria-hidden />}{running ? 'Pause' : 'Start timer'}
      </button>
      <button type="button" onClick={reset} aria-label="Reset the timer" title="Reset the timer" className={BUTTON.quiet}><RotateCcw size={15} aria-hidden /></button>
    </div>
  )
}
