import { useCallback } from 'react'
import { useLocalStorage } from '../../hooks/useLocalStorage.js'

/** Counted as watched: the last few seconds are usually credits. */
const WATCHED_AT = 95

/** How much of each video the learner has watched. It never goes down, so rewinding loses nothing. */
export function useVideoProgress() {
  const [percentById, setPercentById] = useLocalStorage('open-calc-video-progress', {} as Record<string, number>)

  const record = useCallback((videoId: string, percent: number) => {
    // YouTube reports several times a second; only a new high is worth saving.
    if (percent <= (percentById[videoId] ?? 0)) return
    setPercentById((saved: Record<string, number>) => ({ ...saved, [videoId]: percent }))
  }, [percentById, setPercentById])

  const percentOf = (videoId: string): number => percentById[videoId] ?? 0
  return { record, percentOf, isWatched: (videoId: string) => percentOf(videoId) >= WATCHED_AT }
}
