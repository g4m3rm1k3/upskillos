import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { count, nearDay } from '../dates'
import type { Flashcard } from '../types'
import type { ReviewOutcome } from '../spacedRepetition'
import { localDay } from '../../../utils/localDate'
import { BUTTON, CARD, HEADING } from '../ui'
import CardMaker from './CardMaker'

const GRADES: { id: ReviewOutcome; label: string; hint: string }[] = [
  { id: 'again', label: 'Forgot', hint: 'Starts over: back tomorrow' },
  { id: 'hard', label: 'Hard', hint: 'Same wait as last time' },
  { id: 'good', label: 'Good', hint: 'A longer wait' },
  { id: 'easy', label: 'Easy', hint: 'A much longer wait' },
]

export default function FlashcardReview({ dueCards, cards, onReview, onAdd, onDelete }: {
  dueCards: Flashcard[]
  cards: Flashcard[]
  onReview: (id: string, outcome: ReviewOutcome) => void
  onAdd: (cards: { front: string; back: string }[]) => void
  onDelete: (id: string) => void
}) {
  const [shown, setShown] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  // Always the first due card: grading one moves its date, which takes it off this list.
  const card = dueCards[0]
  const revealed = card && shown === card.id
  const today = localDay()

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <section aria-label="Cards to answer" className={`${CARD} p-5`}>
        <h2 className={HEADING}>{card ? `${count(dueCards.length, 'card')} to answer` : 'Nothing to answer today'}</h2>
        {card ? (
          <>
            <p className="mt-4 text-lg font-semibold text-app-text">{card.front}</p>
            {revealed ? (
              <>
                <p className="mt-3 rounded-xl border border-app-line bg-app-bg p-4 text-app-text">{card.back}</p>
                <p className="mt-4 text-sm text-app-muted">How well did you remember it? That sets when it comes back.</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {GRADES.map(g => <button key={g.id} type="button" title={g.hint} onClick={() => { onReview(card.id, g.id); setShown(null) }} className={BUTTON.plain}>{g.label}</button>)}
                </div>
              </>
            ) : (
              <button type="button" onClick={() => setShown(card.id)} className={`${BUTTON.main} mt-4`}>Say your answer, then show it</button>
            )}
          </>
        ) : (
          <p className="mt-1 text-sm text-app-muted">{cards.length ? 'Each card comes back on its day, further apart each time you remember it.' : 'Write a question you want to still know next month. Compass asks it again after 3 days, then 7, 14, 30 and 60 as long as you remember it.'}</p>
        )}
      </section>

      <section aria-label="All cards" className={`${CARD} p-5`}>
        <div className="flex items-center gap-2">
          <h2 className={`${HEADING} flex-1`}>All cards ({cards.length})</h2>
          {!adding && <button type="button" onClick={() => setAdding(true)} className={BUTTON.plain}><Plus size={15} aria-hidden /> New card</button>}
        </div>
        {adding && <CardMaker onSave={made => { onAdd(made); setAdding(false) }} onCancel={() => setAdding(false)} />}
        <ul className="mt-2 divide-y divide-app-line">
          {cards.map(c => (
            <li key={c.id} className="flex items-center gap-3 py-2 text-sm">
              <span className="min-w-0 flex-1 text-app-text">{c.front}</span>
              <span className="text-xs text-app-muted">{dueCards.includes(c) ? 'to answer' : nearDay(localDay(new Date(c.dueDate)), today)}</span>
              <button type="button" onClick={() => onDelete(c.id)} aria-label={`Delete the card ${c.front}`} className={BUTTON.quiet}><Trash2 size={14} aria-hidden /></button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
