import { useEffect, useRef } from 'react'
import { START_REPORTING, percentWatched, playbackFromMessage, playerUrl } from './youTube'

export default function VideoFrame({ video, onProgress }) {
  const frame = useRef(null)
  const playback = useRef({})

  useEffect(() => {
    const onMessage = event => {
      if (event.source !== frame.current?.contentWindow) return
      const news = playbackFromMessage(event.origin, event.data)
      if (!news) return
      playback.current = { ...playback.current, ...news }
      const percent = percentWatched(playback.current)
      if (percent !== null) onProgress(percent)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [onProgress])

  return (
    <iframe
      ref={frame}
      className="h-full w-full border-0"
      src={playerUrl(video.url, window.location.origin)}
      title={video.title}
      onLoad={() => frame.current.contentWindow.postMessage(START_REPORTING, '*')}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
    />
  )
}
