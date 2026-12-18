import { Square, Volume2 } from 'lucide-react'

/** Sits in the corner of a `group relative` passage, and appears when that is hovered or the button has focus. */
export default function ReadAloudButton({ isPlaying, onClick }) {
  const Icon = isPlaying ? Square : Volume2
  return (
    <button
      type="button"
      onClick={onClick}
      title={isPlaying ? 'Stop reading' : 'Read aloud'}
      className={`absolute top-0 right-0 z-10 flex items-center gap-1 rounded border bg-app-panel px-1.5 py-0.5 text-[11px] font-medium transition-all ${
        isPlaying
          ? 'border-app-accent text-app-accent'
          : 'border-app-line text-app-muted opacity-0 hover:text-app-text focus-visible:opacity-100 group-hover:opacity-100'
      }`}
    >
      <Icon className={`h-2.5 w-2.5 ${isPlaying ? 'fill-current' : ''}`} />
      {isPlaying ? 'Stop' : 'Read'}
    </button>
  )
}
