import { useEffect, useState } from 'react'
import { CheckCircle, ChevronRight, ExternalLink, Lightbulb } from 'lucide-react'

const primary = 'flex w-fit items-center gap-1.5 rounded bg-app-accent px-4 py-1.5 text-sm font-semibold text-app-on-accent'

/** Text with `code` between backticks shown as code. */
function WithCode({ text }) {
  return text.split('`').map((part, i) => (i % 2
    ? <code key={i} className="rounded bg-app-sunk px-1 font-mono text-[0.9em] text-app-accent">{part}</code>
    : part))
}

function Challenge({ segment }) {
  const [showHint, setShowHint] = useState(false)
  useEffect(() => setShowHint(false), [segment])
  return (
    <div className="border-l-4 border-app-warn pl-3">
      <p><strong className="text-app-warn">Your turn. </strong><WithCode text={segment.text.replace(/^Challenge\.\s*/i, '')} /></p>
      {segment.hint && (
        <>
          <button type="button" aria-expanded={showHint} onClick={() => setShowHint(show => !show)} className="mt-2 flex items-center gap-1 text-xs font-semibold text-app-warn">
            <Lightbulb size={12} /> {showHint ? 'Hide hint' : 'Show hint'}
          </button>
          {showHint && <p className="mt-1 rounded bg-app-sunk p-2 text-sm"><WithCode text={segment.hint} /></p>}
        </>
      )}
    </div>
  )
}

function Intro({ player, title }) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <button type="button" onClick={player.start} className={primary}>{player.resuming ? 'Resume lesson' : 'Start lesson'}</button>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-app-muted">
          The lesson talks you through the code in {player.total} short steps. Press Next when you are ready for each one. You can edit and run the code at any point.
        </p>
      </div>
    </div>
  )
}

/** What the lesson says at this step, and what it asks the learner to do. */
export default function Narration({ player, title, onNext, nextTitle, onOpenCodeLens }) {
  const { phase, segment } = player
  return (
    <div aria-live="polite" className="max-h-[32%] min-h-16 shrink-0 overflow-y-auto border-b border-app-line px-5 py-3 text-[15px] leading-relaxed text-app-text">
      {phase === 'idle' && <Intro player={player} title={title} />}
      {phase === 'narration' && <p><WithCode text={segment.text ?? ''} /></p>}
      {phase === 'challenge' && <Challenge segment={segment} />}
      {phase === 'codelens' && (
        <div className="flex flex-col gap-3">
          <p><WithCode text={segment.text ?? ''} /></p>
          <button type="button" onClick={onOpenCodeLens} className={primary}><ExternalLink size={14} /> Open in CodeLens</button>
        </div>
      )}
      {phase === 'done' && (
        <div className="flex flex-col gap-3">
          <p className="flex items-center gap-2 font-semibold text-app-ok"><CheckCircle size={18} /> Lesson complete</p>
          {onNext && <button type="button" onClick={onNext} className={primary}>{nextTitle ? `Next: ${nextTitle}` : 'Next lesson'} <ChevronRight size={14} /></button>}
        </div>
      )}
    </div>
  )
}
