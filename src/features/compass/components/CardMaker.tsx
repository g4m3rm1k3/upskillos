// Writes flashcards. From a note, lines such as "X: Y" are offered as a start; every row can be edited
// and nothing is saved until the learner says so.
import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { suggestCardSplit } from '../cardSplit'
import { BUTTON, FIELD } from '../ui'

interface CardMakerProps {
  noteContent?: string
  noteId?: string
  onSave: (cards: { front: string; back: string; noteId?: string }[]) => void
  onCancel: () => void
}

export default function CardMaker({ noteContent = '', noteId, onSave, onCancel }: CardMakerProps) {
  const [cards, setCards] = useState(() => {
    const suggested = suggestCardSplit(noteContent)
    return suggested.length > 0 ? suggested : [{ front: '', back: '' }]
  })
  const update = (i: number, patch: Partial<{ front: string; back: string }>) => setCards(c => c.map((card, idx) => (idx === i ? { ...card, ...patch } : card)))
  const ready = cards.filter(c => c.front.trim() && c.back.trim())

  return (
    <form className="mt-3 space-y-2 border-t border-app-line pt-3" onSubmit={event => { event.preventDefault(); if (ready.length) onSave(ready.map(c => ({ ...c, noteId }))) }}>
      {cards.map((card, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2">
          <input value={card.front} onChange={e => update(i, { front: e.target.value })} aria-label={`Question ${i + 1}`} placeholder="Question" className={`${FIELD} min-w-40 flex-1`} />
          <input value={card.back} onChange={e => update(i, { back: e.target.value })} aria-label={`Answer ${i + 1}`} placeholder="Answer" className={`${FIELD} min-w-40 flex-1`} />
          <button type="button" onClick={() => setCards(c => c.filter((_, idx) => idx !== i))} aria-label={`Remove card ${i + 1}`} className={BUTTON.quiet}><Trash2 size={14} aria-hidden /></button>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setCards(c => [...c, { front: '', back: '' }])} className={BUTTON.quiet}><Plus size={14} aria-hidden /> Another card</button>
        <span className="flex-1" />
        <button type="button" onClick={onCancel} className={BUTTON.quiet}>Cancel</button>
        <button type="submit" disabled={!ready.length} className={BUTTON.main}>Save cards</button>
      </div>
    </form>
  )
}
