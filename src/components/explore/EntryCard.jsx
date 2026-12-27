import { GLASS_META } from '../../styles/courseColors.js'
import { KINDS } from '../../data/everything.js'

const kindName = Object.fromEntries(KINDS.map(k => [k.id, k.one]))

/** One thing to open: its picture in its own colour, its name, what it is, and a sentence on what it does. */
export default function EntryCard({ entry, isNew, note, onOpen }) {
  const meta = GLASS_META[entry.color] ?? GLASS_META.indigo
  const { Icon } = entry
  return (
    <button
      type="button"
      onClick={() => onOpen(entry)}
      className="flex items-start gap-3 p-3 rounded-xl text-left bg-app-sunk border border-app-line hover:border-app-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-app-accent transition-colors"
    >
      <span aria-hidden="true" className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center text-xl text-white bg-gradient-to-br ${meta.header}`}>
        {Icon ? <Icon className="w-5 h-5" /> : entry.emoji ?? <span className="text-sm font-bold">{entry.glyph}</span>}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-bold text-app-text">{entry.label}</span>
          {isNew && <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-app-accent text-app-on-accent">NEW</span>}
        </span>
        <span className="block text-[11px] font-semibold text-app-accent">{note ?? kindName[entry.kind]}</span>
        <span className="text-xs leading-relaxed text-app-muted mt-0.5 line-clamp-3">{entry.desc}</span>
      </span>
    </button>
  )
}
