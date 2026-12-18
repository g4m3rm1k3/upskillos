// The left column: the parts this lesson has, and the parts that can be added.

import { IconButton } from './forms/controls.jsx'
import { SECTION_TYPES, sectionInfo } from './state/sectionTypes'

export const FIXED_PARTS = [
  { id: 'identity', label: 'Title and details', icon: '🪪' },
  { id: 'hook', label: 'Opening', icon: '🪝' },
  { id: 'mentalModel', label: 'Mental model', icon: '🧩' },
]

function PartButton({ icon, label, selected, onClick }) {
  return (
    <button
      type="button"
      aria-current={selected}
      onClick={onClick}
      className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-app-text ${selected ? 'bg-app-accent-soft font-semibold' : 'hover:bg-app-sunk'}`}
    >
      <span aria-hidden>{icon}</span>
      <span className="truncate">{label}</span>
    </button>
  )
}

export default function LessonOutline({ sections, selected, onSelect, dispatch }) {
  const missing = SECTION_TYPES.filter(({ type }) => !sections.some(section => section.type === type))
  const add = type => {
    dispatch({ type: 'ADD_SECTION', sectionType: type })
    onSelect(type)
  }
  return (
    <nav aria-label="Parts of the lesson" className="space-y-6 p-3">
      <ul className="space-y-0.5">
        {FIXED_PARTS.map(({ id, label, icon }) => (
          <li key={id} className="flex"><PartButton icon={icon} label={label} selected={selected === id} onClick={() => onSelect(id)} /></li>
        ))}
        {sections.map(({ _id, type }) => {
          const { label, icon } = sectionInfo(type)
          return (
            <li key={_id} className="flex items-center">
              <PartButton icon={icon} label={label} selected={selected === type} onClick={() => onSelect(type)} />
              <IconButton label={`Remove ${label}`} danger onClick={() => dispatch({ type: 'REMOVE_SECTION', id: _id })}>✕</IconButton>
            </li>
          )
        })}
      </ul>
      {missing.length > 0 && (
        <div>
          <h2 className="px-3 pb-1 text-xs font-medium text-app-muted">Add a part</h2>
          <ul>
            {missing.map(({ type, label, icon, description }) => (
              <li key={type}>
                <button type="button" onClick={() => add(type)} className="w-full rounded-lg px-3 py-1.5 text-left hover:bg-app-sunk">
                  <span className="text-sm text-app-text"><span aria-hidden>{icon}</span> {label}</span>
                  <span className="block text-xs text-app-muted">{description}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </nav>
  )
}
