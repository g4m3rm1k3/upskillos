// The lessons: lessons.md split at its "## " headings. A lesson may end with a try line,
// <!-- try: template=machined view=chart char=Slot width -->, which becomes a button that opens
// that example on that screen.
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { ArrowLeft, ArrowRight, Play } from 'lucide-react'
import lessonText from './lessons.md?raw'
import { TEMPLATES } from './templates.js'

export const LESSONS = lessonText.split(/^## /m).filter(s => s.trim()).map((s, i) => {
  const [title, ...rest] = s.split('\n')
  let body = rest.join('\n')
  let tryIt = null
  body = body.replace(/<!--\s*try:\s*(.*?)\s*-->/, (_, spec) => {
    tryIt = Object.fromEntries([...spec.matchAll(/(\w+)=(.*?)(?=\s+\w+=|$)/g)].map(m => [m[1], m[2].trim()]))
    return ''
  })
  return { n: i + 1, title: title.trim(), body: body.trim(), tryIt }
})

const VIEW_NAMES = { overview: 'the overview', chart: 'its chart', capability: 'its capability', setup: 'Setup', import: 'Import', entry: 'Enter' }

export default function Learn({ index, setIndex, onTry }) {
  const lesson = LESSONS[index] ?? LESSONS[0]
  const t = lesson.tryIt
  return (
    <div className="ql-page ql-learn">
      <nav className="ql-lesson-list" aria-label="Lessons">
        <h3>Lessons</h3>
        <ol>
          {LESSONS.map((l, i) => (
            <li key={l.n}><button type="button" aria-current={i === index ? 'page' : undefined} onClick={() => setIndex(i)}><span>{l.n}</span>{l.title}</button></li>
          ))}
        </ol>
      </nav>
      <article className="ql-lesson">
        <p className="ql-eyebrow">Lesson {lesson.n} of {LESSONS.length}</p>
        <h2>{lesson.title}</h2>
        <div className="ql-prose"><ReactMarkdown remarkPlugins={[remarkGfm]}>{lesson.body}</ReactMarkdown></div>
        {t && (
          <div className="ql-try">
            <div>
              <b>Try it</b>
              <p>{t.template === 'blank' ? 'Start a blank study and open Setup.' : `Open the ${TEMPLATES[t.template]?.label.toLowerCase()} example${t.char ? ` at ${t.char}` : ''}, on ${VIEW_NAMES[t.view] ?? t.view}.`} {t.template !== 'blank' && 'It opens as a copy, so change anything you like.'}</p>
            </div>
            <button type="button" className="ql-btn is-primary" onClick={() => onTry(t)}><Play size={15} /> Open it</button>
          </div>
        )}
        <div className="ql-lesson-nav">
          <button type="button" className="ql-btn" disabled={index === 0} onClick={() => setIndex(index - 1)}><ArrowLeft size={15} /> {LESSONS[index - 1]?.title ?? 'Previous'}</button>
          <button type="button" className="ql-btn" disabled={index >= LESSONS.length - 1} onClick={() => setIndex(index + 1)}>{LESSONS[index + 1]?.title ?? 'Next'} <ArrowRight size={15} /></button>
        </div>
      </article>
    </div>
  )
}
