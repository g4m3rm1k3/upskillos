import { useEffect, useState } from 'react'
import { SEEN_EVENT, unseenNews } from '../../data/whatsNewSeen.js'
import { TOUR_SEEN_KEY } from '../../context/TourContext.jsx'

const count = () => {
  // On a first visit everything is new, so nothing is news.
  try { return localStorage.getItem(TOUR_SEEN_KEY) ? unseenNews().length : 0 } catch { return 0 }
}

/** How many things were added since this person last opened What's new. */
export function useUnseenNews() {
  const [unseen, setUnseen] = useState(count)
  useEffect(() => {
    const refresh = () => setUnseen(count())
    window.addEventListener(SEEN_EVENT, refresh)
    return () => window.removeEventListener(SEEN_EVENT, refresh)
  }, [])
  return unseen
}
