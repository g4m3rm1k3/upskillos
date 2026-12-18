import { lazy, Suspense, useEffect } from 'react'
import { useVideoPlayer } from '../../hooks/useVideoPlayer.js'

const VideoPlayerWindow = lazy(() => import('./VideoPlayerWindow.jsx'))

// On every page from the start, so it only listens. The window and its video lists load when opened.
export default function FloatingVideoPlayer() {
  const { isOpen, openPlayer, toggleMinimize } = useVideoPlayer()

  // Sent by the top bar's button and the V key.
  useEffect(() => {
    const onToggle = () => (isOpen ? toggleMinimize() : openPlayer())
    window.addEventListener('oc-toggle-video', onToggle)
    return () => window.removeEventListener('oc-toggle-video', onToggle)
  }, [isOpen, openPlayer, toggleMinimize])

  if (!isOpen) return null
  return <Suspense fallback={null}><VideoPlayerWindow /></Suspense>
}
