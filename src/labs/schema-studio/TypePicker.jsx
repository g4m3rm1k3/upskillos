// A column's data type: a list of the standard types, a size box for the ones that take one
// (VARCHAR(50), DECIMAL(10,2)), and "Other…" for anything else, typed by hand.
import { useState } from 'react'

export const BASE_TYPES = [
  { name: 'INTEGER', hint: 'whole number' },
  { name: 'BIGINT', hint: 'large whole number' },
  { name: 'SMALLINT', hint: 'small whole number' },
  { name: 'DECIMAL', size: '10,2', hint: 'exact number: digits, decimals' },
  { name: 'NUMERIC', hint: 'exact number' },
  { name: 'REAL', hint: 'floating point' },
  { name: 'VARCHAR', size: '50', hint: 'text up to a length' },
  { name: 'CHAR', size: '2', hint: 'text of a fixed length' },
  { name: 'TEXT', hint: 'text of any length' },
  { name: 'BOOLEAN', hint: 'true / false' },
  { name: 'DATE', hint: 'YYYY-MM-DD' },
  { name: 'TIME', hint: 'HH:MM:SS' },
  { name: 'DATETIME', hint: 'date and time' },
  { name: 'TIMESTAMP', hint: 'date and time' },
  { name: 'BLOB', hint: 'binary data' },
]

export function parseType(type) {
  const m = /^\s*([A-Za-z]+)\s*(?:\(\s*([^)]*)\))?\s*$/.exec(type || '')
  const base = m && BASE_TYPES.find(b => b.name === m[1].toUpperCase())
  return base ? { base, size: m[2] ?? '' } : null
}

export default function TypePicker({ value, onChange, label = 'Data type' }) {
  const parsed = parseType(value)
  const [custom, setCustom] = useState(!parsed && !!value)
  if (custom) {
    return (
      <span className="tp">
        <input className="ss-in tp-custom" value={value} aria-label={label} onChange={e => onChange(e.target.value.toUpperCase())} />
        <button type="button" className="ss-icon" title="Back to the list" aria-label="Back to the type list" onClick={() => { setCustom(false); if (!parseType(value)) onChange('TEXT') }}>▾</button>
      </span>
    )
  }
  const base = parsed?.base ?? BASE_TYPES[0]
  return (
    <span className="tp">
      <select className="ss-in tp-base" aria-label={label} value={base.name} title={base.hint}
        onChange={e => {
          if (e.target.value === '__other') { setCustom(true); return }
          const b = BASE_TYPES.find(x => x.name === e.target.value)
          onChange(b.size ? `${b.name}(${parsed?.base.size && parsed.size ? parsed.size : b.size})` : b.name)
        }}>
        {BASE_TYPES.map(b => <option key={b.name} value={b.name}>{b.name}</option>)}
        <option value="__other">Other…</option>
      </select>
      {base.size && (
        <input className="ss-in tp-size" aria-label={`${base.name} size`} value={parsed?.size ?? ''} title={base.hint}
          onChange={e => onChange(`${base.name}(${e.target.value.replace(/[^0-9,]/g, '')})`)} />
      )}
    </span>
  )
}
