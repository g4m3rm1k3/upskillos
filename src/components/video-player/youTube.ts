// What the player needs to know about YouTube addresses and messages. No React here.

const YOUTUBE_ORIGINS = ['https://www.youtube.com', 'https://www.youtube-nocookie.com']
const VIDEO_ID = /^[\w-]{6,}$/

export function youTubeId(address: string): string | null {
  let url: URL
  try { url = new URL(address) } catch { return null }
  const host = url.hostname.replace(/^(www|m|music)\./, '')
  const [first, second] = url.pathname.split('/').filter(Boolean)
  let id: string | null = null
  if (host === 'youtu.be') id = first
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = ['embed', 'shorts', 'live'].includes(first) ? second : url.searchParams.get('v')
  }
  return id && VIDEO_ID.test(id) ? id : null
}

/** The address to put in a frame, or null when the text isn't a web address that can be one. */
export function toEmbedUrl(address: string): string | null {
  const id = youTubeId(address.trim())
  if (id) return `https://www.youtube.com/embed/${id}`
  try {
    const url = new URL(address.trim())
    return url.protocol === 'https:' ? url.href : null
  } catch { return null }
}

/** Adds what YouTube needs before it will report how far the video has played. */
export function playerUrl(embedUrl: string, pageOrigin: string): string {
  if (!youTubeId(embedUrl)) return embedUrl
  const url = new URL(embedUrl)
  url.searchParams.set('enablejsapi', '1')
  url.searchParams.set('origin', pageOrigin)
  return url.href
}

/** A YouTube frame reports nothing until it is sent this. */
export const START_REPORTING = JSON.stringify({ event: 'listening', channel: 'widget' })

export type Playback = { currentTime?: number; duration?: number }

/** What a YouTube message says about playback, or null for any other message. */
export function playbackFromMessage(origin: string, data: unknown): Playback | null {
  if (!YOUTUBE_ORIGINS.includes(origin) || typeof data !== 'string') return null
  try {
    const { info } = JSON.parse(data)
    const playback: Playback = {}
    if (Number.isFinite(info?.currentTime)) playback.currentTime = info.currentTime
    if (info?.duration > 0) playback.duration = info.duration
    return Object.keys(playback).length > 0 ? playback : null
  } catch { return null }
}

/** Null until both numbers are known: YouTube sends the length once and the position repeatedly. */
export function percentWatched({ currentTime, duration }: Playback): number | null {
  if (currentTime === undefined || duration === undefined) return null
  return Math.min(100, Math.floor((currentTime / duration) * 100))
}
