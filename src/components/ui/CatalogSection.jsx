import { BookOpen, FlaskConical, Gamepad2, Route } from 'lucide-react'
import { GLASS_META } from '../../styles/courseColors.js'
import { typeLabels } from '../../data/catalogSections.js'

const typeIcons = { path: Route, course: BookOpen, lab: FlaskConical, game: Gamepad2 }

export default function CatalogSection({ section: { topic, types }, children }) {
  const meta = GLASS_META[topic.color] ?? GLASS_META.slate
  return (
    <section aria-label={topic.label} className={`relative min-w-0 rounded-3xl border-2 ${meta.border} bg-slate-50/85 dark:bg-slate-900/85 backdrop-blur-xl p-4 sm:p-6 shadow-lg`}>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className={`grid place-items-center size-10 rounded-xl text-xl font-black text-white shadow-sm bg-gradient-to-br ${meta.header}`}>{topic.icon}</span>
        <h3 className="text-2xl font-black tracking-tight text-app-text">{topic.label}</h3>
      </div>
      {Object.entries(types).map(([kind, items]) => {
        if (!items.length) return null
        const Icon = typeIcons[kind]
        return (
          <div key={kind} className="mt-8 [&:nth-child(2)]:mt-6">
            <h4 className="mb-4 flex items-center gap-3 text-xl font-extrabold tracking-tight text-app-text">
              <Icon aria-hidden size={23} strokeWidth={2.4} className={meta.text} />
              {typeLabels[kind]}
              <span aria-hidden className={`h-0.5 flex-1 rounded-full bg-gradient-to-r ${meta.header} opacity-40`} />
            </h4>
            {children(kind, items, meta)}
          </div>
        )
      })}
    </section>
  )
}
