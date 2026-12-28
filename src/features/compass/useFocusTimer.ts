// A focus timer that keeps going while you study: only the time it ends is saved, so it survives
// opening a lesson, and every place that shows it agrees. It stays on this device.
import { useEffect, useState } from 'react'
import { updateLocalStorageKey, useLocalStorage } from '../../hooks/useLocalStorage.js'
import { localDay } from '../../utils/localDate'
import { celebrate } from './montyNudge'
import type { CompassSettings } from './types'

type Phase = 'work' | 'break' | 'longBreak'
interface Timer { phase: Phase; endsAt: number | null; left: number | null; sessions: number; day: string }

const KEY = 'oc-focus-timer'
const IDLE: Timer = { phase: 'work', endsAt: null, left: null, sessions: 0, day: '' }
export const PHASE_NAMES: Record<Phase, string> = { work: 'Focus', break: 'Short break', longBreak: 'Long break' }

/** `watch` is set in the one place that is always open: it ends a phase and says so. */
export function useFocusTimer(settings: CompassSettings, watch = false) {
  const [saved] = useLocalStorage<Timer>(KEY, IDLE)
  const timer = { ...IDLE, ...saved, sessions: saved?.day === localDay() ? saved.sessions : 0 }
  const [now, setNow] = useState(() => Date.now())
  const length = { work: settings.pomodoroWork, break: settings.pomodoroBreak, longBreak: settings.pomodoroLongBreak }[timer.phase] * 60_000
  const running = timer.endsAt !== null
  const left = Math.max(0, running ? timer.endsAt! - now : timer.left ?? length)
  const save = (next: Partial<Timer>) => updateLocalStorageKey<Timer>(KEY, () => ({ ...timer, day: localDay(), ...next }), IDLE)

  useEffect(() => {
    if (!running) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [running, timer.endsAt])

  useEffect(() => {
    if (!watch || !running || left > 0) return
    const sessions = timer.sessions + (timer.phase === 'work' ? 1 : 0)
    const phase: Phase = timer.phase !== 'work' ? 'work' : sessions % 4 === 0 ? 'longBreak' : 'break'
    save({ phase, sessions, endsAt: null, left: null })
    celebrate(timer.phase === 'work' ? 'Focus time is up. Take a break, then start the next one when you are ready.' : 'Break is over. Ready for the next one?')
  })

  return {
    phase: timer.phase, running, left, length, sessions: timer.sessions,
    toggle: () => save(running ? { endsAt: null, left } : { endsAt: Date.now() + left, left: null }),
    reset: () => save({ ...IDLE, sessions: timer.sessions }),
  }
}
