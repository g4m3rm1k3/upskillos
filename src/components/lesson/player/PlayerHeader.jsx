import { ChevronLeft, RotateCcw } from 'lucide-react'

function Checkpoints({ checkpoints, onJump }) {
  return (
    <nav aria-label="Checkpoints" className="flex min-w-0 flex-1 gap-3 overflow-x-auto">
      {checkpoints.map(({ id, label, reached }) => (
        <button
          key={id}
          type="button"
          onClick={() => onJump(id)}
          title={`Go to: ${label}${reached ? ' (reached)' : ''}`}
          className={`flex shrink-0 items-center gap-1.5 text-xs hover:text-app-text ${reached ? 'text-app-ok' : 'text-app-muted'}`}
        >
          <span aria-hidden="true" className={`h-2 w-2 rounded-full border ${reached ? 'border-app-ok bg-app-ok' : 'border-app-line-strong'}`} />
          {label}
        </button>
      ))}
    </nav>
  )
}

export default function PlayerHeader({ lesson, player, onBack, seriesLessons = [], onJumpToLesson }) {
  return (
    <header className="flex shrink-0 items-center gap-4 border-b border-app-line bg-app-sunk px-4 py-2">
      <button type="button" onClick={onBack} className="flex shrink-0 items-center gap-1 text-xs font-semibold text-app-muted hover:text-app-text">
        <ChevronLeft size={14} /> Labs
      </button>
      <label className="min-w-0 shrink-0 text-[11px] text-app-muted">
        {lesson.series.title}
        {seriesLessons.length > 1
          ? (
            <select
              value={seriesLessons.find(other => other.active)?.path}
              onChange={event => onJumpToLesson?.(event.target.value)}
              className="block w-52 truncate rounded border border-app-line-strong bg-app-panel px-1 py-0.5 text-sm font-semibold text-app-text"
            >
              {seriesLessons.map(other => <option key={other.id} value={other.path}>{other.done ? '✓ ' : ''}{other.title}</option>)}
            </select>
          )
          : <span className="block text-sm font-semibold text-app-text">{lesson.title}</span>}
      </label>
      <Checkpoints checkpoints={player.checkpoints} onJump={player.jumpTo} />
      {player.challenges.total > 0 && (
        <span className={`shrink-0 text-xs font-semibold ${player.challenges.solved === player.challenges.total ? 'text-app-ok' : 'text-app-muted'}`}>
          {player.challenges.solved === player.challenges.total && '✓ '}{player.challenges.solved} of {player.challenges.total} challenges solved
        </span>
      )}
      <button type="button" onClick={player.restart} title="Restart lesson" aria-label="Restart lesson" className="shrink-0 rounded p-1.5 text-app-muted hover:bg-app-accent-soft hover:text-app-text">
        <RotateCcw size={14} />
      </button>
    </header>
  )
}
