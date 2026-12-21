// Everything a lesson says: the introduction, its sections, the quiz and related lessons.
// The lesson page puts this between its header and its footer; the Lesson Builder previews it.

import { useIsMobile } from '../../hooks/useIsMobile.js'
import MarkdownProse from '../math/MarkdownProse.jsx'
import VizFrame from '../viz/VizFrame.jsx'
import CrossRef from './CrossRef.jsx'
import { LessonKeyContext } from './LessonKeyContext.js'
import LessonQuizBlock from './LessonQuizBlock.jsx'
import MicroCycleLesson from './MicroCycleLesson.jsx'
import MobileLessonContent from './MobileLessonContent.jsx'
import SelfChecks from './SelfChecks.jsx'

// A notebook needs its cells to show anything: JSNotebook without them is an
// empty box and PythonNotebook falls back to unrelated demo cells. Hundreds of
// lessons name a notebook as the introduction preview without passing cells;
// their notebook already appears, with its cells, in the lesson body below.
const NOTEBOOK_IDS = new Set(['JSNotebook', 'ScienceNotebook', 'PythonNotebook', 'OpenMatNotebook', 'GcodeNotebook', 'PySideNotebook'])
function isEmptyNotebookPreview(hook) {
  return NOTEBOOK_IDS.has(hook.previewVisualizationId) && !Object.keys(hook.previewVisualizationProps ?? {}).length
}

export default function LessonContent({ lesson, progressKey }) {
  const isMobile = useIsMobile()
  return (
    <LessonKeyContext.Provider value={progressKey}>
      {Object.keys(lesson.hook ?? {}).length > 0 && (
        <section className="mb-16 max-lg:px-4">
          <div className="flex items-center gap-3 mb-6">
            <span className="text-[11px] font-black uppercase tracking-[0.2em] text-brand-600 dark:text-brand-400">
              Introduction
            </span>
            <div className="flex-1 h-px bg-brand-100 dark:bg-brand-900/40" />
          </div>
          {lesson.hook.question && (
            <div className="mb-8">
              <MarkdownProse
                text={lesson.hook.question}
                className="[&_p]:text-[20px] [&_p]:sm:text-[22px] [&_p]:font-[family-name:var(--reading-font)] [&_p]:font-medium [&_p]:leading-relaxed [&_p]:text-brand-900 [&_p]:dark:text-brand-100 italic border-l-4 border-brand-200 dark:border-brand-800 pl-6 my-6"
              />
            </div>
          )}
          <MarkdownProse text={lesson.hook.realWorldContext} />
          {lesson.hook.visualizations?.length > 0
            ? lesson.hook.visualizations.map((viz, index) => (
                <div
                  key={index}
                  className="mt-8 mb-4 overflow-hidden rounded-2xl border border-slate-200 shadow-sm dark:border-slate-800"
                >
                  <VizFrame
                    id={viz.id}
                    initialProps={viz.initialProps ?? viz.props ?? {}}
                    title={viz.title}
                  />
                </div>
              ))
            : lesson.hook.previewVisualizationId && !isEmptyNotebookPreview(lesson.hook) && (
                <div className="mt-8 mb-4 overflow-hidden rounded-2xl border border-slate-200 shadow-sm dark:border-slate-800">
                  <VizFrame
                    id={lesson.hook.previewVisualizationId}
                    initialProps={lesson.hook.previewVisualizationProps ?? {}}
                  />
                </div>
              )}
        </section>
      )}

      {lesson.tags?.length > 0 && (
        <div className="mb-8 flex flex-wrap gap-2">
          {lesson.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="space-y-12">
        {isMobile ? (
          <div>
            <MobileLessonContent lesson={lesson} />
          </div>
        ) : (
          <MicroCycleLesson lesson={lesson} />
        )}
      </div>

      <SelfChecks lesson={lesson} progressKey={progressKey} />

      {lesson.quiz?.length > 0 && (
        <LessonQuizBlock
          lessonId={progressKey}
          questions={lesson.quiz}
        />
      )}

      {lesson.crossRefs?.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Related Lessons
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {lesson.crossRefs.map((ref) => (
              <CrossRef key={ref.lessonSlug ?? ref.slug} {...ref} />
            ))}
          </div>
        </section>
      )}
    </LessonKeyContext.Provider>
  )
}
