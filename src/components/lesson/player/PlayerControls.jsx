import { ChevronLeft, ChevronRight, Play, Square } from 'lucide-react'

const plain = 'flex items-center gap-1 rounded border border-app-line-strong bg-app-panel px-3 py-1 text-xs font-semibold text-app-text hover:bg-app-accent-soft disabled:opacity-40'
const primary = 'flex items-center gap-1 rounded bg-app-accent px-3 py-1 text-xs font-semibold text-app-on-accent'

export default function PlayerControls({ player }) {
  const { phase, step, total, check } = player
  const solved = phase !== 'challenge' || check?.passed || player.solved
  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-app-line bg-app-sunk px-4 py-2">
      <button type="button" onClick={player.back ?? undefined} disabled={!player.back} className={plain}><ChevronLeft size={14} /> Back</button>
      {phase === 'idle'
        ? <button type="button" onClick={player.start} className={primary}><Play size={12} /> Start</button>
        : phase !== 'done' && (
          <>
            <button type="button" onClick={player.next} className={solved ? primary : plain}>{solved ? 'Next' : 'Skip'} <ChevronRight size={14} /></button>
            <button type="button" onClick={player.stop} className={plain}><Square size={11} /> Stop</button>
          </>
        )}
      <span className="text-xs text-app-muted">Step {step + 1} of {total}</span>
      <button type="button" onClick={player.run} className={`${phase === 'challenge' && !solved ? primary : plain} ml-auto`}><Play size={12} /> Run</button>
    </div>
  )
}
