import { useState } from 'react'
import { AlertTriangle, ArrowRight, BookOpen, CheckCircle2, Code2, Lightbulb, Sparkles, XCircle } from 'lucide-react'

export default function LessonView({ sprint, lesson, onContinue }) {
  const [answers, setAnswers] = useState({})

  if (!lesson) return null

  const warmups = lesson.warmups || []
  const answeredCorrect = warmups.filter((w) => {
    const idx = answers[w.id]
    return idx !== undefined && w.options[idx]?.correct
  }).length

  return (
    <div className="db-lesson-wrap">
      {/* Goal + Story Analogy */}
      <section className="db-lesson-hero">
        <div className="db-lesson-eyebrow">
          <BookOpen size={14} /> Step 1 · Learn the Concept (No Prior Experience Needed)
        </div>
        <h2>{sprint.title}</h2>
        <p className="db-lesson-goal">
          <strong>What you’ll learn: </strong>
          {lesson.goal}
        </p>

        {lesson.analogy && (
          <div className="db-analogy-card">
            <Lightbulb size={18} className="db-ico-pk" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>{lesson.analogy.title}</strong>
              <p>{lesson.analogy.body}</p>
            </div>
          </div>
        )}
      </section>

      {/* Teaching Sections + Before/After Visuals */}
      <div className="db-lesson-sections">
        {lesson.sections.map((sec, idx) => (
          <section key={idx} className="db-lesson-section">
            <h3>{sec.heading}</h3>
            <p>{sec.body}</p>
            {sec.comparison && (
              <div className="db-compare-grid">
                <div className="db-compare-box bad">
                  <div className="db-compare-head">
                    <XCircle size={14} /> {sec.comparison.badTitle}
                  </div>
                  <pre>{sec.comparison.badLines.join('\n')}</pre>
                </div>
                <div className="db-compare-box good">
                  <div className="db-compare-head">
                    <CheckCircle2 size={14} /> {sec.comparison.goodTitle}
                  </div>
                  <pre>{sec.comparison.goodLines.join('\n')}</pre>
                </div>
              </div>
            )}
          </section>
        ))}

        {/* Line-by-line SQL Decoder */}
        {lesson.sqlAnatomy && (
          <section className="db-lesson-section">
            <h3>
              <Code2 size={16} style={{ verticalAlign: -3, marginRight: 6 }} />
              SQL Decoded — Line by Line
            </h3>
            <p>{lesson.sqlAnatomy.intro}</p>
            <div className="db-anatomy-list">
              {lesson.sqlAnatomy.lines.map((item, idx) => (
                <div key={idx} className="db-anatomy-row">
                  <code>{item.code}</code>
                  <span>{item.meaning}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Watch out / Anti-pattern */}
        {sprint.lesson?.antiPattern && (
          <div className="db-antipattern">
            <AlertTriangle size={16} className="db-ico-warn" style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              <strong>Common beginner trap: </strong>
              {sprint.lesson.antiPattern}
            </span>
          </div>
        )}

        {/* Quick Warm-up Comprehension Checks */}
        {warmups.length > 0 && (
          <section className="db-lesson-section db-warmup-section">
            <div className="db-warmup-head">
              <h3>
                <Sparkles size={15} style={{ verticalAlign: -2, marginRight: 6 }} />
                Quick Check Before You Build ({answeredCorrect}/{warmups.length})
              </h3>
              <span className="db-muted">No penalty for guessing — try it to lock in the idea!</span>
            </div>

            <div className="db-warmup-list">
              {warmups.map((w) => {
                const picked = answers[w.id]
                return (
                  <div key={w.id} className="db-warmup-card">
                    <p className="db-warmup-q">{w.prompt}</p>
                    <div className="db-defense-options">
                      {w.options.map((opt, oi) => {
                        const isPicked = picked === oi
                        return (
                          <button
                            key={oi}
                            type="button"
                            className={`db-defense-opt ${isPicked ? (opt.correct ? 'correct' : 'wrong') : ''}`}
                            onClick={() => setAnswers((prev) => ({ ...prev, [w.id]: oi }))}
                          >
                            {opt.label}
                          </button>
                        )
                      })}
                    </div>
                    {picked !== undefined && (
                      <p
                        className={w.options[picked].correct ? 'db-text-ok' : 'db-text-err'}
                        style={{ margin: '8px 0 0' }}
                      >
                        {w.options[picked].explain}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        )}
      </div>

      {/* Clear Next-Step CTA */}
      <footer className="db-lesson-footer">
        <div>
          <strong>Ready to investigate {sprint.company}?</strong>
          <span className="db-muted" style={{ display: 'block' }}>
            Next you’ll inspect the business’s messy records and interview {sprint.stakeholder?.name}.
          </span>
        </div>
        <button type="button" className="db-btn-primary db-btn-lg" onClick={onContinue}>
          Start Step 2: Investigate <ArrowRight size={15} />
        </button>
      </footer>
    </div>
  )
}
