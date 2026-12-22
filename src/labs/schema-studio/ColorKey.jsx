// The colour key: what the colours of keys, links and data types mean (colors.js).
import { KeyRound, Link2 } from 'lucide-react'
import { PK_COLOR, TYPE_FAMILIES } from './colors.js'

export default function ColorKey() {
  return (
    <div className="ss-colorkey" aria-label="Colour key">
      <span style={{ color: PK_COLOR }}><KeyRound size={11} /> primary key</span>
      <span className="ss-ck-fk"><Link2 size={11} /> foreign key (the colour of its line on the diagram)</span>
      <span className="ss-ck-sep">types:</span>
      {TYPE_FAMILIES.map(f => <span key={f.id}><i style={{ background: f.color }} />{f.label}</span>)}
    </div>
  )
}
