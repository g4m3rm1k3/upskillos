export const meta = {
  title: 'useCalendar',
  description: 'Custom hook that owns all calendar CRUD — add, update, delete, toggle complete. Persists to localStorage, fires notification scheduling on every change.',
  concept: 'Custom Hook',
  conceptDetail: 'Hooks extract stateful logic out of components. CalendarPage just calls useCalendar() and gets ready-to-use actions back. The view layer has zero state management.',
}

import { localDay } from '../../utils/localDate'
import { plannedEvents } from '../compass/goalPlan'
import type { CompassStore } from '../compass/types'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useLocalStorage } from '../../hooks/useLocalStorage.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { useProgress } from '../../hooks/useProgress.js'
import { scheduleAll, cancelEvent, scheduleEvent } from './notifications'
import type { CalendarEvent, CalendarStore } from './types'
import { EVENT_COLORS } from './types'

const EMPTY: CalendarStore = { events: [] }
const NO_GOALS: Partial<CompassStore> = {}
/** A time as the calendar saves it, where the learner is: 2026-12-28T19:30:00. */
const localTime = (date: Date) => `${localDay(date)}T${date.toTimeString().slice(0, 8)}`

function uuid(): string {
  return `ev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function useCalendar() {
  const [store, setStore] = useLocalStorage<CalendarStore>('oc-calendar', EMPTY)
  const { pushNow } = (useAuth() ?? {}) as { pushNow?: () => void }
  const { progress } = useProgress() as unknown as { progress: Record<string, { completedAt?: number; quiz?: { correct: number; total: number; attemptedAt?: number }; completedCheckpoints?: string[] }> }

  // The study times of the learner's goals. They are worked out from the goals, not saved, so changing
  // or pausing a goal changes the calendar with it.
  const [goals] = useLocalStorage<Partial<CompassStore>>('oc-compass', NO_GOALS)
  const today = localDay()
  const goalEvents = useMemo((): CalendarEvent[] => plannedEvents(goals?.plans ?? [], today).map(e => {
    const start = `${e.day}T${e.time}:00`
    return { id: e.id, title: `🧭 ${e.title}`, description: 'From your goal in Compass.', start, end: localTime(new Date(new Date(start).getTime() + 30 * 60_000)), allDay: false, type: 'goal', notifications: [15, 0], goalRef: e.planId }
  }), [goals, today])

  // Schedule notifications for all future events whenever events change, and drop those that are gone
  const scheduledIds = useRef<string[]>([])
  useEffect(() => {
    const all = [...store.events, ...goalEvents]
    const ids = new Set(all.map(e => e.id))
    scheduledIds.current.filter(id => !ids.has(id)).forEach(cancelEvent)
    scheduledIds.current = [...ids]
    scheduleAll(all)
  }, [store.events, goalEvents])

  const addEvent = useCallback((ev: Omit<CalendarEvent, 'id'>): CalendarEvent => {
    const event: CalendarEvent = { ...ev, id: uuid() }
    setStore(prev => ({ ...prev, events: [...prev.events, event] }))
    scheduleEvent(event)
    pushNow?.()
    return event
  }, [setStore, pushNow])

  const updateEvent = useCallback((id: string, patch: Partial<Omit<CalendarEvent, 'id'>>) => {
    cancelEvent(id)
    setStore(prev => {
      const events = prev.events.map(e => e.id === id ? { ...e, ...patch } : e)
      const updated = events.find(e => e.id === id)
      if (updated) scheduleEvent(updated)
      return { ...prev, events }
    })
    pushNow?.()
  }, [setStore, pushNow])

  const deleteEvent = useCallback((id: string) => {
    cancelEvent(id)
    setStore(prev => ({ ...prev, events: prev.events.filter(e => e.id !== id) }))
    pushNow?.()
  }, [setStore, pushNow])

  const toggleComplete = useCallback((id: string) => {
    setStore(prev => ({
      ...prev,
      events: prev.events.map(e => e.id === id ? { ...e, completed: !e.completed } : e),
    }))
    pushNow?.()
  }, [setStore, pushNow])

  // Build read-only "progress" events from lesson completions
  const progressEvents = useMemo((): CalendarEvent[] => {
    const events: CalendarEvent[] = []
    for (const [lessonId, data] of Object.entries(progress)) {
      if (!data.quiz || data.quiz.total === 0) continue
      if (data.quiz.correct === 0) continue
      const pct = Math.round((data.quiz.correct / data.quiz.total) * 100)
      const label = lessonId.split('/').pop()?.replace(/-/g, ' ') ?? lessonId
      const day = localDay(new Date(data.completedAt ?? data.quiz.attemptedAt ?? Date.now()))
      events.push({
        id: `progress-${lessonId}`,
        title: `📚 ${label} — ${pct}%`,
        description: `Quiz: ${data.quiz.correct}/${data.quiz.total} correct`,
        start: day,
        end: day,
        allDay: true,
        type: 'study',
        color: EVENT_COLORS.study,
        notifications: [],
        completed: pct === 100,
        lessonRef: lessonId,
      })
    }
    return events
  }, [progress])

  return {
    events: store.events,
    progressEvents,
    goalEvents,
    addEvent,
    updateEvent,
    deleteEvent,
    toggleComplete,
  }
}
