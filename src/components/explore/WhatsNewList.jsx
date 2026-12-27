import { useEffect, useState } from 'react'
import { getEntry } from '../../data/everything.js'
import { NEWS, markNewsSeen, unseenNews } from '../../data/whatsNewSeen.js'
import EntryCard from './EntryCard.jsx'

const DAY = 86_400_000
const mondayOf = date => { const d = new Date(`${date}T00:00:00`); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime() }

function weekName(monday) {
  const now = new Date()
  const thisMonday = mondayOf(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`)
  const weeks = Math.round((thisMonday - monday) / (7 * DAY))
  if (weeks <= 0) return 'This week'
  if (weeks === 1) return 'Last week'
  return `Week of ${new Date(monday).toLocaleDateString([], { month: 'long', day: 'numeric' })}`
}

function byWeek(news) {
  const weeks = new Map()
  for (const n of news) {
    const monday = mondayOf(n.date)
    weeks.set(monday, [...(weeks.get(monday) ?? []), n])
  }
  return [...weeks].map(([monday, list]) => ({ monday, list }))
}

const WEEKS = byWeek(NEWS.filter(n => n.note || getEntry(n.key)))

function Note({ note }) {
  return (
    <div className="p-4 rounded-xl bg-app-accent-soft border border-app-line">
      <h4 className="text-sm font-bold text-app-text">{note.title}</h4>
      <ul className="mt-1.5 space-y-1 list-disc pl-4 text-xs leading-relaxed text-app-text">
        {note.items.map(item => <li key={item}>{item}</li>)}
      </ul>
      {note.discord && <a className="inline-block mt-2 text-xs font-bold text-app-accent underline" href={note.discord} target="_blank" rel="noopener noreferrer">Join the Discord community</a>}
    </div>
  )
}

/** What was added, newest week first. It comes from the generated feed; the notes in whatsNew.js add what a list can't say. */
export default function WhatsNewList({ onOpen }) {
  const [fresh] = useState(() => new Set(unseenNews().map(n => n.id)))
  useEffect(() => { markNewsSeen() }, [])
  return WEEKS.map(({ monday, list }) => (
    <section key={monday} className="mb-7">
      <h3 className="text-base font-bold text-app-text mb-2">{weekName(monday)}</h3>
      <div className="space-y-2">
        {list.filter(n => n.note).map(n => <Note key={n.id} note={n.note} />)}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {list.filter(n => !n.note).map(n => (
            <EntryCard key={n.id} entry={getEntry(n.key)} isNew={fresh.has(n.id)} onOpen={onOpen}
              note={n.lessons ? `${n.lessons} new lesson${n.lessons === 1 ? '' : 's'}` : undefined} />
          ))}
        </div>
      </div>
    </section>
  ))
}
