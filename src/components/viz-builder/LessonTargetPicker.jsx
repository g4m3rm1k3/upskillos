import { useState } from 'react'
import LessonSearch from '../lesson-builder/LessonSearch.jsx'
import { VIZ_TARGET_SECTIONS } from './insertVizIntoLesson.js'

export default function LessonTargetPicker({ onConfirm, onCancel }) {
  const [selected, setSelected] = useState(null)
  const [sectionType, setSectionType] = useState('intuition')

  return (
    <div className="space-y-3">
      <LessonSearch selected={selected} onSelect={setSelected} />

      {selected && (
        <div>
          <label className="text-[10px] font-bold uppercase tracking-widest text-app-muted block mb-1">
            Insert into which section?
          </label>
          <div className="flex gap-2">
            {VIZ_TARGET_SECTIONS.map(s => (
              <button
                key={s.type}
                onClick={() => setSectionType(s.type)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                  sectionType === s.type
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 pt-1">
        <button
          onClick={onCancel}
          className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
        >
          Cancel
        </button>
        <button
          disabled={!selected}
          onClick={() => selected && onConfirm(selected, sectionType)}
          className="px-4 py-2 text-xs font-bold rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed text-white"
        >
          Continue →
        </button>
      </div>
    </div>
  )
}
