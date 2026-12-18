import { Check, Pin, PinOff, Video } from 'lucide-react'
import { youTubeId } from './youTube'

export default function VideoRow({ video, isCurrent, percent, isWatched, isPinned, onPlay, onTogglePin }) {
  const id = youTubeId(video.url)
  const pinLabel = isPinned ? 'Unpin this video' : 'Pin this video'
  return (
    <li className={`flex items-center rounded-lg ${isCurrent ? 'bg-app-accent-soft' : 'hover:bg-app-sunk'}`}>
      <button type="button" onClick={onPlay} aria-current={isCurrent || undefined} className="flex min-w-0 flex-1 items-center gap-2.5 p-2 text-left">
        <span className="relative flex h-10 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded bg-app-sunk text-app-muted">
          {id
            ? <img src={`https://img.youtube.com/vi/${id}/mqdefault.jpg`} alt="" loading="lazy" className="h-full w-full object-cover" />
            : <Video size={16} />}
          {percent > 0 && <span className="absolute bottom-0 left-0 h-1 bg-app-accent" style={{ width: `${percent}%` }} />}
        </span>
        <span className="min-w-0">
          <span className="line-clamp-2 text-xs font-medium leading-snug">{video.title}</span>
          <span className="flex items-center gap-1 text-[11px] text-app-muted">
            {isWatched && <><Check size={12} className="text-app-ok" /> Watched</>}
            {!isWatched && video.source !== 'unknown' && <span className="truncate">{video.source}</span>}
          </span>
        </span>
      </button>
      <button type="button" onClick={onTogglePin} title={pinLabel} aria-label={pinLabel}
        className={`flex-shrink-0 rounded p-2 hover:text-app-accent ${isPinned ? 'text-app-accent' : 'text-app-muted'}`}>
        {isPinned ? <PinOff size={14} /> : <Pin size={14} />}
      </button>
    </li>
  )
}
