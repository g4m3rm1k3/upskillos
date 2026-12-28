import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { ChevronDown } from 'lucide-react'

// Matches the shape of the tutorial content files in ../tutorials/*.js —
// compact reference cards (title/icon/source + a few prose sections), not
// full interactive lessons. Keep new tutorials in that same format.
interface TutorialSection {
  heading: string
  prose: string[]
}
interface TutorialData {
  title: string
  icon: string
  source: string
  sections: TutorialSection[]
}

export default function TutorialCard({ data }: { data: TutorialData }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="overflow-hidden rounded-2xl border border-app-line bg-app-panel shadow-sm">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left"
      >
        <span className="flex items-center gap-2 font-semibold text-app-text">
          <span className="text-lg">{data.icon}</span> {data.title}
        </span>
        <ChevronDown size={15} className={`text-app-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="space-y-3 px-4 pb-4">
          <p className="text-xs text-app-muted">{data.source}</p>
          {data.sections.map((s) => (
            <div key={s.heading}>
              <h4 className="mb-1 text-sm font-bold text-app-heading">{s.heading}</h4>
              {s.prose.map((p, i) => (
                <div key={i} className="mb-2 text-sm leading-relaxed text-app-text">
                  <ReactMarkdown>{p}</ReactMarkdown>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
