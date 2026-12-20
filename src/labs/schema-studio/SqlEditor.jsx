// A SQL text box with syntax colours: a plain textarea (so typing, selection, undo and paste
// behave as usual) whose text is transparent, over a <pre> drawing the same text highlighted
// by Prism. Both use the same font, padding and wrapping, and scroll together.
import { useMemo, useRef } from 'react'
import Prism from '../../utils/prism.js'
import 'prismjs/components/prism-sql'

export default function SqlEditor({ value, onChange, placeholder, label, onKeyDown }) {
  const preRef = useRef(null)
  // A trailing newline needs one more line in the <pre>, or the last line of the textarea
  // sits below the end of the highlighted text while you type it.
  const html = useMemo(() => Prism.highlight(value, Prism.languages.sql, 'sql') + (value.endsWith('\n') || !value ? ' ' : ''), [value])
  const sync = e => {
    if (!preRef.current) return
    preRef.current.scrollTop = e.target.scrollTop
    preRef.current.scrollLeft = e.target.scrollLeft
  }
  return (
    <div className="ss-sqled">
      <pre ref={preRef} className="ss-sqled-layer" aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />
      <textarea className="ss-sqled-input" value={value} spellCheck={false} aria-label={label} placeholder={placeholder}
        onChange={e => onChange(e.target.value)} onScroll={sync}
        onKeyDown={e => {
          onKeyDown?.(e)
          if (e.defaultPrevented) return
          // Tab indents instead of leaving the box.
          if (e.key !== 'Tab' || e.shiftKey) return
          e.preventDefault()
          const t = e.target
          const { selectionStart: a, selectionEnd: b } = t
          onChange(`${value.slice(0, a)}  ${value.slice(b)}`)
          requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = a + 2 })
        }} />
    </div>
  )
}
