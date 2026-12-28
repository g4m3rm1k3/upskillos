// A file drawn as named fields. Click one to read what it is for. Fields are { part, name, bytes, says }.
import { useState } from 'react'

export default function FileFields({ fields, start = 0, children }) {
  const [at, setAt] = useState(start)
  const parts = [...new Set(fields.map(f => f.part))], picked = fields[Math.min(at, fields.length - 1)]
  return <>
    <div className="bb-row">{children}<span className="bb-quiet">{fields.reduce((sum, f) => sum + f.bytes.length, 0).toLocaleString('en')} bytes in all</span></div>
    <div className="bb-file">{parts.map(part => <section key={part}><h4>{part}</h4><div>{fields.map((f, i) => f.part === part && <button key={i} type="button" aria-pressed={f === picked} onClick={() => setAt(i)}><small>{f.name}</small><code>{f.bytes.slice(0, 28).join(' ')}{f.bytes.length > 28 ? ' …' : ''}</code></button>)}</div></section>)}</div>
    <p className="bb-say" role="status"><strong>{picked.part.replace(/\?$/, '')}, {picked.name}.</strong> {picked.says}</p>
  </>
}
