// A list whose entries open one at a time.

import { useState } from 'react'
import { Button, ItemButtons, TextArea } from './controls.jsx'
import Form from './Form.jsx'
import { moveBy, removeAt, replaceAt } from './lists.js'

function closedTitle(field, item, index) {
  const title = typeof item === 'string' ? item : field.title(item)
  return String(title || `${field.item} ${index + 1}`).slice(0, 90)
}

export default function ListField({ field, items, onChange }) {
  const [openIndex, setOpenIndex] = useState(items.length === 1 ? 0 : null)

  const add = () => {
    onChange([...items, structuredClone(field.blank)])
    setOpenIndex(items.length)
  }
  const move = (index, by) => {
    onChange(moveBy(items, index, by))
    if (openIndex === index) setOpenIndex(index + by)
  }
  const remove = index => {
    onChange(removeAt(items, index))
    setOpenIndex(null)
  }

  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="text-xs font-medium text-app-muted">{field.label}</legend>
      {items.map((item, index) => {
        const open = openIndex === index
        const change = next => onChange(replaceAt(items, index, next))
        return (
          <div key={index} className="rounded-lg border border-app-line bg-app-panel">
            <div className="flex items-center gap-1 pr-1">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenIndex(open ? null : index)}
                className="min-w-0 flex-1 truncate px-3 py-2 text-left text-sm text-app-text"
              >
                <span className="mr-2 text-app-muted">{open ? '▾' : '▸'}</span>
                {closedTitle(field, item, index)}
              </button>
              <ItemButtons name={field.item} index={index} count={items.length} onMove={by => move(index, by)} onRemove={() => remove(index)} />
            </div>
            {open && (
              <div className="border-t border-app-line p-3">
                {typeof item === 'string'
                  ? <TextArea aria-label={field.item} value={item} onChange={change} />
                  : <Form fields={field.fields} value={item} onChange={change} />}
              </div>
            )}
          </div>
        )
      })}
      <Button onClick={add}>+ Add {field.item}</Button>
    </fieldset>
  )
}
