import { useEffect, useState } from 'react'
import { CheckCircle, ChevronRight, ExternalLink, Eye, Lightbulb, RotateCcw } from 'lucide-react'

const primary = 'flex w-fit items-center gap-1.5 rounded bg-app-accent px-4 py-1.5 text-sm font-semibold text-app-on-accent'

/** Text with `code` between backticks shown as code. */
function WithCode({ text }) {
  return text.split('`').map((part, i) => (i % 2
    ? <code key={i} className="rounded bg-app-sunk px-1 font-mono text-[0.9em] text-app-accent">{part}</code>
    : part))
}

/**
 * After a run that didn't pass, the recorded answer can be shown with why it works. It is shown, not put in the
 * editor: the learner types it in, which is how it is learnt.
 */
function Answer({ segment, failed }) {
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [segment])
  if (!segment.solution || (!failed && !open)) return null
  return (
    <div className="mt-2">
      <button type="button" aria-expanded={open} onClick={() => setOpen(show => !show)} className="flex items-center gap-1 text-xs font-semibold text-app-warn">
        <Eye size={12} /> {open ? 'Hide the answer' : 'Show the answer'}
      </button>
      {open && (
        <div className="mt-1 rounded bg-app-sunk p-2 text-sm">
          <pre className="max-h-64 overflow-auto whitespace-pre font-mono text-xs text-app-text">{segment.solution}</pre>
          {(segment.why || segment.hint) && <p className="mt-2"><strong>Why it works: </strong><WithCode text={segment.why ?? segment.hint} /></p>}
          <p className="mt-1 text-xs text-app-muted">Type it into the editor yourself and run it: reading an answer is not the same as being able to write it.</p>
        </div>
      )}
    </div>
  )
}

function Challenge({ segment, failed, passed, solved, onStartAgain }) {
  const [showHint, setShowHint] = useState(false)
  useEffect(() => setShowHint(false), [segment])
  return (
    <div className="border-l-4 border-app-warn pl-3">
      <p>{solved ? <strong className="text-app-ok">✓ Solved. </strong> : <strong className="text-app-warn">Your turn. </strong>}<WithCode text={segment.text.replace(/^Challenge\.\s*/i, '')} /></p>
      <div className="mt-2 flex flex-wrap gap-4">
        {segment.hint && (
          <button type="button" aria-expanded={showHint} onClick={() => setShowHint(show => !show)} className="flex items-center gap-1 text-xs font-semibold text-app-warn">
            <Lightbulb size={12} /> {showHint ? 'Hide hint' : 'Show hint'}
          </button>
        )}
        <button type="button" onClick={onStartAgain} title="Put this challenge's starting code back" className="flex items-center gap-1 text-xs font-semibold text-app-muted hover:text-app-text">
          <RotateCcw size={12} /> Start again
        </button>
      </div>
      {segment.hint && showHint && <p className="mt-1 rounded bg-app-sunk p-2 text-sm"><WithCode text={segment.hint} /></p>}
      <Answer segment={segment} failed={failed} />
      {passed && segment.why && <p className="mt-2 rounded bg-app-sunk p-2 text-sm"><strong>Why it works: </strong><WithCode text={segment.why} /></p>}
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
      {phase === 'challenge' && <Challenge segment={segment} failed={player.check?.passed === false} passed={player.check?.passed === true} solved={player.solved} onStartAgain={player.startAgain} />}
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
