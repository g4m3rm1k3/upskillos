import { useEffect, useRef, useState } from 'react'
import type { GoalView } from './goalPlan'
import { findStep } from '../../paths/learningPaths.ts'
import { computeNudge, CELEBRATE_EVENT, type Nudge } from './montyNudge'
import { localDay } from '../../utils/localDate'

const POLL_INTERVAL_MS = 5 * 60 * 1000
const SNOOZE_MS = 30 * 60 * 1000
const SS_KEY = 'oc-nudge-dismissed'

function nudgeKey(n: Nudge): string {
  return `${localDay()}:${n.kind}:${n.planId}:${n.actionId ?? ''}` // by day: dismissing today's reminder leaves tomorrow's
}

function loadDismissed(): Set<string> {
  try {
    const raw = sessionStorage.getItem(SS_KEY)
    return new Set(raw ? JSON.parse(raw) : [])
  } catch {
    return new Set()
  }
}

function saveDismissed(keys: Set<string>) {
  try {
    sessionStorage.setItem(SS_KEY, JSON.stringify([...keys]))
  } catch {}
}

export function useMontyNudge(goals: GoalView[]) {
  const [nudge, setNudge] = useState<Nudge | null>(null)
  const [snoozedUntil, setSnoozedUntil] = useState(0)
  // sessionStorage-backed so "Got it" survives re-mounts but clears on tab close
  const [dismissed, setDismissed] = useState<Set<string>>(() => loadDismissed())
  // Ref keeps goals current without re-triggering the polling effect on every render
  const goalsRef = useRef(goals)
  useEffect(() => { goalsRef.current = goals }, [goals])

  useEffect(() => {
    const check = () => {
      if (Date.now() < snoozedUntil) return
      const next = computeNudge(goalsRef.current, id => findStep(id)?.title ?? 'your next lesson')
      if (!next || dismissed.has(nudgeKey(next))) {
        setNudge(null)
        return
      }
      setNudge(next)
    }
    check()
    const id = setInterval(check, POLL_INTERVAL_MS)
    return () => clearInterval(id)
  }, [snoozedUntil, dismissed]) // no `goals` — uses ref to avoid firing on every render

  // Real-time completion celebrations bypass the poll/dismissed/snooze
  // machinery entirely — each one is a fresh, one-off "this just happened"
  // event, not a re-surfaced reminder about standing state.
  useEffect(() => {
    const onCelebrate = (e: Event) => {
      const message = (e as CustomEvent<{ message: string }>).detail?.message
      if (!message) return
      setNudge({ kind: 'celebration', planId: `celebration-${Date.now()}`, message })
    }
    window.addEventListener(CELEBRATE_EVENT, onCelebrate)
    return () => window.removeEventListener(CELEBRATE_EVENT, onCelebrate)
  }, [])

  const dismiss = () => {
    if (!nudge) return
    const next = new Set(dismissed).add(nudgeKey(nudge))
    saveDismissed(next)
    setDismissed(next)
    setNudge(null)
  }

  const snooze = () => {
    setSnoozedUntil(Date.now() + SNOOZE_MS)
    setNudge(null)
  }

  return { nudge, dismiss, snooze }
}
