// One copy of the Compass data for the whole app, and whether Monty's panel is open. The calendar is
// loaded here too, because its reminders are set by whoever has it open, and this is always open.
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { useCalendar } from '../calendar/useCalendar'
import { useCompass } from './useCompass'

interface MontyContextValue {
  compass: ReturnType<typeof useCompass>
  calendar: ReturnType<typeof useCalendar>
  montyOpen: boolean
  openMonty: () => void
  closeMonty: () => void
}

const MontyContext = createContext<MontyContextValue | null>(null)

export function MontyProvider({ children }: { children: ReactNode }) {
  const compass = useCompass()
  const calendar = useCalendar()
  const [montyOpen, setMontyOpen] = useState(false)
  const actions = useMemo(() => ({ openMonty: () => setMontyOpen(true), closeMonty: () => setMontyOpen(false) }), [])
  return <MontyContext.Provider value={{ compass, calendar, montyOpen, ...actions }}>{children}</MontyContext.Provider>
}

export function useMontyContext(): MontyContextValue {
  const ctx = useContext(MontyContext)
  if (!ctx) throw new Error('useMontyContext must be used within MontyProvider')
  return ctx
}
