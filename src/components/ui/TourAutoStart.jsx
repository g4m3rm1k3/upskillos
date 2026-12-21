import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useTour, TOUR_SEEN_KEY } from '../../context/TourContext.jsx'
import { useDesktop } from '../desktop/DesktopProvider.jsx'

// Starts the Delta-hosted tour on a visitor's first-ever visit. Delayed so
// the tour's anchor targets (Taskbar, top bar, home page) have mounted.
// It waits until the visitor is on the home page with no window open: a first
// visit through a link to a lab or lesson is someone with a task, and the
// tour's popup would cover the buttons they came to use.
export default function TourAutoStart() {
  const { startTour } = useTour()
  const { pathname } = useLocation()
  const desktop = useDesktop()
  const busy = pathname !== '/' || (desktop?.windows ?? []).some(w => w.state !== 'minimized')

  useEffect(() => {
    if (busy || localStorage.getItem(TOUR_SEEN_KEY)) return
    const t = setTimeout(startTour, 2000)
    return () => clearTimeout(t)
  }, [startTour, busy])

  return null
}
