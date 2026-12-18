import { useCallback, useRef, useState } from 'react'
import { cleanForSpeech, useSpeech } from '../../utils/useSpeech.js'
import MarkdownProse from '../math/MarkdownProse.jsx'
import { parseProse } from '../math/parseProse.jsx'
import ReadAloudButton from './ReadAloudButton.jsx'
import { splitLeadIn } from './splitLeadIn.js'

function useReadAloud(text) {
  const { speak, stop } = useSpeech()
  const [isPlaying, setIsPlaying] = useState(false)
  const playing = useRef(false)

  const set = value => {
    playing.current = value
    setIsPlaying(value)
  }
  const toggle = useCallback(async () => {
    const wasPlaying = playing.current
    stop()
    set(!wasPlaying)
    if (wasPlaying) return
    await speak(cleanForSpeech(text))
    if (playing.current) set(false)
  }, [speak, stop, text])

  return { isPlaying, toggle }
}

/**
 * One paragraph of a lesson, with a button to hear it. A bold opening becomes its heading.
 * `compact` is for narrow layouts and side sections, where that heading is a small label.
 */
export default function ProseParagraph({ text, isFirst = false, compact = false }) {
  const { isPlaying, toggle } = useReadAloud(text)
  const { heading, body } = splitLeadIn(text) ?? { heading: null, body: text }
  const spacing = compact ? 'mb-4 last:mb-0' : heading ? 'mt-8 mb-4' : 'mb-6 last:mb-0'
  const divider = heading && !isFirst && !compact ? 'border-t border-app-line pt-8' : ''

  return (
    <div className={`group relative ${spacing} ${divider}`}>
      <ReadAloudButton isPlaying={isPlaying} onClick={toggle} />
      {heading && compact && (
        <p className="mb-2 text-[11px] font-black uppercase tracking-[0.14em] text-brand-600 dark:text-sky-400">{parseProse(heading)}</p>
      )}
      {heading && !compact && (
        <h3 className="mb-4 flex items-center gap-3 text-xl font-bold text-slate-900 dark:text-sky-400">
          <span className="inline-block h-6 w-2 rounded-full bg-brand-500 dark:bg-brand-400" />
          {parseProse(heading)}
        </h3>
      )}
      {body && <MarkdownProse text={body} breaks />}
    </div>
  )
}
