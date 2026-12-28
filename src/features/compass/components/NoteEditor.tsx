// Notes: write a thought down now, and decide later whether it is a goal, a card, or nothing.
import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { count } from '../dates'
import type { Note, NoteStatus } from '../types'
import type { useCompass } from '../useCompass'
import { BUTTON, CARD, FIELD } from '../ui'
import CardMaker from './CardMaker'

const TABS: { id: NoteStatus; label: string; empty: string }[] = [
  { id: 'inbox', label: 'New', empty: 'Nothing waiting. Write something above when it comes to you.' },
  { id: 'clarified', label: 'Became goals', empty: 'Notes you turn into a goal are kept here.' },
  { id: 'archived', label: 'Put away', empty: 'Notes you put away are kept here.' },
]

export function NoteBox({ categories = [], onAdd }: { categories?: string[]; onAdd: (note: { content: string; category?: string }) => void }) {
  const [draft, setDraft] = useState('')
  const [category, setCategory] = useState('')
  const save = () => {
    if (!draft.trim()) return
    onAdd({ content: draft.trim(), category: category.trim() || undefined })
    setDraft(''); setCategory('')
  }
  return (
    <form onSubmit={event => { event.preventDefault(); save() }} className="space-y-2">
      <textarea value={draft} onChange={event => setDraft(event.target.value)} rows={3} aria-label="New note" placeholder="Write it down before you forget it" className={`${FIELD} resize-y`}
        onKeyDown={event => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); save() } }} />
      <div className="flex flex-wrap gap-2">
        <input list="compass-note-topics" value={category} onChange={event => setCategory(event.target.value)} aria-label="Topic (optional)" placeholder="Topic (optional)" className={`${FIELD} min-w-40 flex-1`} />
        <datalist id="compass-note-topics">{categories.map(c => <option key={c} value={c} />)}</datalist>
        <button type="submit" disabled={!draft.trim()} className={BUTTON.main}>Save note</button>
      </div>
    </form>
  )
}

export default function NoteEditor({ compass, onMakeGoal }: { compass: ReturnType<typeof useCompass>; onMakeGoal: (note: Note) => void }) {
  const [tab, setTab] = useState<NoteStatus>('inbox')
  const shown = compass.notes.filter(n => n.status === tab)
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <section aria-label="Write a note" className={`${CARD} p-5`}><NoteBox categories={compass.noteCategories} onAdd={compass.addNote} /></section>
      <div role="group" aria-label="Which notes" className="flex flex-wrap gap-2">
        {TABS.map(t => (
          <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setTab(t.id)} className={`${BUTTON.quiet} px-3 ${tab === t.id ? 'bg-app-accent-soft text-app-accent' : ''}`}>
            {t.label} ({compass.notes.filter(n => n.status === t.id).length})
          </button>
        ))}
      </div>
      {!shown.length && <p className="text-sm text-app-muted">{TABS.find(t => t.id === tab)!.empty}</p>}
      <ul aria-label={count(shown.length, 'note')} className="space-y-3">{shown.map(note => <NoteRow key={note.id} note={note} compass={compass} onMakeGoal={onMakeGoal} />)}</ul>
    </div>
  )
}

function NoteRow({ note, compass, onMakeGoal }: { note: Note; compass: ReturnType<typeof useCompass>; onMakeGoal: (note: Note) => void }) {
  const [mode, setMode] = useState<'edit' | 'cards' | 'delete' | null>(null)
  const [content, setContent] = useState(note.content)
  return (
    <li className={`${CARD} p-4`}>
      {mode === 'edit' ? (
        <form className="space-y-2" onSubmit={event => { event.preventDefault(); if (content.trim()) { compass.updateNote(note.id, { content: content.trim() }); setMode(null) } }}>
          <textarea autoFocus value={content} onChange={event => setContent(event.target.value)} rows={4} aria-label="Edit the note" className={FIELD} />
          <button type="submit" className={BUTTON.main}>Save</button> <button type="button" onClick={() => { setContent(note.content); setMode(null) }} className={BUTTON.quiet}>Cancel</button>
        </form>
      ) : (
        <div className="prose prose-sm max-w-none text-app-text dark:prose-invert"><ReactMarkdown>{note.content}</ReactMarkdown></div>
      )}
      {note.category && <p className="mt-2 text-xs text-app-muted">{note.category}</p>}
      {mode === 'cards' && <CardMaker noteContent={note.content} noteId={note.id} onSave={cards => { compass.addFlashcards(cards); setMode(null) }} onCancel={() => setMode(null)} />}
      {mode === 'delete' && (
        <p className="mt-3 text-sm text-app-text">Delete this note? <button autoFocus type="button" onClick={() => setMode(null)} className={BUTTON.quiet}>Keep it</button> <button type="button" onClick={() => compass.deleteNote(note.id)} className={`${BUTTON.quiet} text-app-error`}>Delete</button></p>
      )}
      {!mode && (
        <div className="mt-3 flex flex-wrap gap-1 border-t border-app-line pt-2">
          {note.status !== 'clarified' && <button type="button" onClick={() => onMakeGoal(note)} className={`${BUTTON.quiet} text-app-accent`}>Make it a goal</button>}
          <button type="button" onClick={() => setMode('cards')} className={BUTTON.quiet}>Make cards</button>
          <button type="button" onClick={() => setMode('edit')} className={BUTTON.quiet}>Edit</button>
          {note.status === 'inbox' ? <button type="button" onClick={() => compass.updateNote(note.id, { status: 'archived' })} className={BUTTON.quiet}>Put away</button>
            : note.status === 'archived' && <button type="button" onClick={() => compass.updateNote(note.id, { status: 'inbox' })} className={BUTTON.quiet}>Bring back</button>}
          <button type="button" onClick={() => setMode('delete')} className={BUTTON.quiet}>Delete</button>
        </div>
      )}
    </li>
  )
}
