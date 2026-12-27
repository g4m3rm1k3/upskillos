import { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { CalendarDays } from 'lucide-react'

function getTodayEventCount() {
  try {
    const raw = localStorage.getItem('oc-calendar')
    if (!raw) return 0
    const store = JSON.parse(raw)
    const today = new Date()
    return (store.events ?? []).filter(ev => {
      const start = new Date(ev.start)
      return start.getFullYear() === today.getFullYear() &&
        start.getMonth() === today.getMonth() &&
        start.getDate() === today.getDate()
    }).length
  } catch {
    return 0
  }
}

export default function NavClock() {
  const [time, setTime] = useState(new Date())
  const [todayCount, setTodayCount] = useState(() => getTodayEventCount())
  const [hasNew, setHasNew] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  // Refresh badge when calendar data changes
  useEffect(() => {
    const refresh = () => setTodayCount(getTodayEventCount())
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [])

  // Pulse the badge whenever a notification fires
  useEffect(() => {
    const handler = () => {
      setHasNew(true)
      setTodayCount(getTodayEventCount())
    }
    window.addEventListener('oc-notification', handler)
    return () => window.removeEventListener('oc-notification', handler)
  }, [])

  const timeStr = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const dateStr = time.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })

  return (
    <button
      onClick={() => {
        // navigate() pushes a new history entry even for the current route —
        // clicking this while already on /calendar stacked a duplicate entry
        // per click, so "back" needed one press per click to actually leave.
        if (location.pathname !== '/calendar') navigate('/calendar')
        setHasNew(false)
      }}
      data-tour="calendar"
      aria-label={`Calendar. ${dateStr}, ${timeStr}`}
      data-hint="Calendar"
      data-hint-more="Plan study sessions and deadlines, with reminders."
      className="relative flex items-center gap-2 px-2 py-1 rounded-lg border border-app-line leading-none select-none cursor-pointer hover:bg-app-sunk hover:border-app-accent transition-colors"
    >
      <CalendarDays aria-hidden="true" className="w-4 h-4 flex-shrink-0 text-app-accent" />
      <span className="flex flex-col items-end">
      <span className="text-[12px] font-semibold tabular-nums text-slate-700 dark:text-slate-200">{timeStr}</span>
      <span className="text-[10px] text-app-muted mt-0.5">{dateStr}</span>
      </span>

      {/* Badge — shows count of today's events */}
      {todayCount > 0 && (
        <span
          className={`absolute -top-1 -right-1.5 min-w-[14px] h-[14px] rounded-full bg-red-500 text-white text-[9px] font-black flex items-center justify-center px-0.5 leading-none ${
            hasNew ? 'animate-pulse' : ''
          }`}
        >
          {todayCount}
        </span>
      )}
    </button>
  )
}
