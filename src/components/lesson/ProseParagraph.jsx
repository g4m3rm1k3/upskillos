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

// A bold opening that asks the reader to stop and think is a prompt, not a topic: it gets a box.
const PROMPT = /^(before (reading|you read|going) on|pause|predict|stop and (think|predict)|try (it|this)|your turn|check yourself|quick check|think first|guess first)/i

/** The heading's words without the punctuation that joined them to the paragraph ("The leap." → "The leap"). */
const headingText = heading => heading.replace(/\s*[.:]$/, '')

/**
 * One paragraph of a lesson, with a button to hear it. A bold opening becomes its heading: larger
 * than the text and with space above it, so the page reads as sections rather than a run of equal
 * paragraphs. A prompt to predict or try something becomes a box instead.
 * `compact` is for narrow layouts and side sections, where that heading is a small label.
 */
export default function ProseParagraph({ text, isFirst = false, compact = false }) {
  const { isPlaying, toggle } = useReadAloud(text)
  const { heading, body } = splitLeadIn(text) ?? { heading: null, body: text }

  if (heading && !compact && PROMPT.test(heading)) {
    return (
      <div className="group relative !my-8 max-w-[55rem] rounded-xl border border-app-line border-l-4 border-l-app-accent bg-app-sunk px-6 py-5">
        <ReadAloudButton isPlaying={isPlaying} onClick={toggle} />
        <p className="mb-2 font-sans text-[12px] font-bold uppercase tracking-[0.14em] text-app-accent">{parseProse(headingText(heading))}</p>
        {body && <MarkdownProse text={body} breaks />}
      </div>
    )
  }

  const spacing = compact ? 'mb-4 last:mb-0' : heading ? (isFirst ? 'mb-5' : '!mt-14 mb-5') : 'mb-5 last:mb-0'

  return (
    <div className={`group relative ${spacing}`}>
      <ReadAloudButton isPlaying={isPlaying} onClick={toggle} />
      {heading && compact && (
        <p className="mb-2 text-[11px] font-black uppercase tracking-[0.14em] text-app-accent">{parseProse(headingText(heading))}</p>
      )}
      {heading && !compact && (
        <h3 className="mb-3 max-w-[72ch] font-[family-name:var(--reading-font)] text-[22px] font-bold leading-snug tracking-tight text-app-heading sm:text-[24px]">
          {parseProse(headingText(heading))}
        </h3>
      )}
      {body && <MarkdownProse text={body} breaks />}
    </div>
  )
}
