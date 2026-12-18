import { Link, useParams } from 'react-router-dom'
import { parseProse } from '../math/parseProse.jsx'
import { isAdvice, toSpiralItems } from './spiralItems.ts'

const TONES = {
  back: {
    heading: 'text-amber-600 dark:text-amber-400',
    card: 'border-amber-100 dark:border-amber-800/50',
    title: 'text-amber-700 dark:text-amber-300',
  },
  forward: {
    heading: 'text-emerald-600 dark:text-emerald-400',
    card: 'border-emerald-100 dark:border-emerald-800/50',
    title: 'text-emerald-700 dark:text-emerald-300',
  },
}

function SpiralColumn({ heading, items, tone }) {
  if (!items.length) return null
  const colors = TONES[tone]
  return (
    <div>
      <p className={`text-[10px] font-bold uppercase tracking-widest mb-3 ${colors.heading}`}>{heading}</p>
      <ul className="space-y-3">
        {items.map((item, i) => (
          <li key={i} className={`p-3 rounded-xl bg-white dark:bg-slate-900 border shadow-sm ${colors.card}`}>
            {item.title && (
              <p className={`text-xs font-bold ${colors.title}`}>
                {item.href ? <Link to={item.href} className="hover:underline">{item.title}</Link> : item.title}
              </p>
            )}
            {item.note && (
              <div className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{parseProse(item.note)}</div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** What a lesson builds on and what it leads to, from its `spiral` field. */
export default function SpiralLinks({ spiral }) {
  const courseId = useParams().chapterId?.replace(/-\d+$/, '')
  const back = toSpiralItems(spiral?.recoveryPoints, courseId)
  const forward = toSpiralItems(spiral?.futureLinks, courseId)
  if (!back.length && !forward.length) return null
  return (
    <section className="mt-12 mb-10 rounded-3xl border border-amber-200 dark:border-amber-900/40 bg-white dark:bg-slate-900 overflow-hidden shadow-premium">
      <h3 className="px-6 py-4 oc-header-gradient border-b border-amber-100 dark:border-amber-900/40 text-[10px] font-black uppercase tracking-[0.2em] text-amber-800 dark:text-amber-300">
        Where this lesson fits
      </h3>
      <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
        <SpiralColumn heading={isAdvice(back) ? 'If you get stuck' : 'Builds on'} items={back} tone="back" />
        <SpiralColumn heading="Leads to" items={forward} tone="forward" />
      </div>
    </section>
  )
}
