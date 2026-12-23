// Lessons: a Markdown file split at its "## " headings. A lesson may end with a try line,
// <!-- try: key=value key=value -->, which becomes a button that opens a worked example. The reader
// (LessonReader, parseLessons) is shared with the Statistics Workbench; Learn is the Quality Lab's.
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { ArrowLeft, ArrowRight, Play } from 'lucide-react'
import lessonText from './lessons.md?raw'
import { TEMPLATES } from './templates.js'

export function parseLessons(text) {
  return text.split(/^## /m).filter(s => s.trim()).map((s, i) => {
    const [title, ...rest] = s.split('\n')
    let tryIt = null
    const body = rest.join('\n').replace(/<!--\s*try:\s*(.*?)\s*-->/, (_, spec) => {
      tryIt = Object.fromEntries([...spec.matchAll(/(\w+)=(.*?)(?=\s+\w+=|$)/g)].map(m => [m[1], m[2].trim()]))
      return ''
    })
    return { n: i + 1, title: title.trim(), body: body.trim(), tryIt }
  })
}

export const LESSONS = parseLessons(lessonText)

/** A list of lessons beside the open one. describeTry(tryIt) says what its Try it button opens. */
export function LessonReader({ lessons, index, setIndex, onTry, describeTry }) {
  const lesson = lessons[index] ?? lessons[0]
  const t = lesson.tryIt
  return (
    <div className="ql-page ql-learn">
      <nav className="ql-lesson-list" aria-label="Lessons">
        <h3>Lessons</h3>
        <ol>
          {lessons.map((l, i) => (
            <li key={l.n}><button type="button" aria-current={i === index ? 'page' : undefined} onClick={() => setIndex(i)}><span>{l.n}</span>{l.title}</button></li>
          ))}
        </ol>
      </nav>
      <article className="ql-lesson">
        <p className="ql-eyebrow">Lesson {lesson.n} of {lessons.length}</p>
        <h2>{lesson.title}</h2>
        <div className="ql-prose"><ReactMarkdown remarkPlugins={[remarkGfm]}>{lesson.body}</ReactMarkdown></div>
        {t && (
          <div className="ql-try">
            <div>
              <b>Try it</b>
              <p>{describeTry(t)}</p>
            </div>
            <button type="button" className="ql-btn is-primary" onClick={() => onTry(t)}><Play size={15} /> Open it</button>
          </div>
        )}
        <div className="ql-lesson-nav">
          <button type="button" className="ql-btn" disabled={index === 0} onClick={() => setIndex(index - 1)}><ArrowLeft size={15} /> {lessons[index - 1]?.title ?? 'Previous'}</button>
          <button type="button" className="ql-btn" disabled={index >= lessons.length - 1} onClick={() => setIndex(index + 1)}>{lessons[index + 1]?.title ?? 'Next'} <ArrowRight size={15} /></button>
        </div>
      </article>
    </div>
  )
}

const VIEW_NAMES = { overview: 'the overview', chart: 'its chart', capability: 'its capability', setup: 'Setup', import: 'Import', entry: 'Enter' }
const describeQualityTry = t => (t.template === 'blank'
  ? 'Start a blank study and open Setup.'
  : `Open the ${TEMPLATES[t.template]?.label.toLowerCase()} example${t.char ? ` at ${t.char}` : ''}, on ${VIEW_NAMES[t.view] ?? t.view}. It opens as a copy, so change anything you like.`)

export default function Learn({ index, setIndex, onTry }) {
  return <LessonReader lessons={LESSONS} index={index} setIndex={setIndex} onTry={onTry} describeTry={describeQualityTry} />
}
