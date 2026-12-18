import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import BuilderHome from '../components/lesson-builder/BuilderHome.jsx'
import { Button } from '../components/lesson-builder/forms/controls.jsx'
import LessonOutline from '../components/lesson-builder/LessonOutline.jsx'
import LessonPreview from '../components/lesson-builder/LessonPreview.jsx'
import PartEditor from '../components/lesson-builder/PartEditor.jsx'
import SavePanel from '../components/lesson-builder/SavePanel.jsx'
import { afterSaving } from '../components/lesson-builder/saving/saveLesson'
import { useLessonBuilder } from '../components/lesson-builder/useLessonBuilder.js'

function TopBar({ state, undo, canUndo, showPreview, onTogglePreview, onSave }) {
  const lessonPath = `/chapter/${state.chapterId}/${state.lessonSlug}`
  return (
    <header className="flex shrink-0 flex-wrap items-center gap-3 border-b border-app-line bg-app-panel px-4 py-2">
      <Link to="/lesson-builder" className="text-sm text-app-accent">← Lesson Builder</Link>
      <span className="min-w-0 flex-1 truncate text-sm text-app-muted">
        <strong className="text-app-text">{state.meta.title || 'Untitled lesson'}</strong> in {state.chapterId}
      </span>
      {state.original && <Link to={lessonPath} className="text-sm text-app-accent">Open the lesson</Link>}
      <Button disabled={!canUndo} onClick={undo}>Undo</Button>
      <Button aria-pressed={showPreview} onClick={onTogglePreview}>{showPreview ? 'Hide preview' : 'Show preview'}</Button>
      <Button look="main" onClick={onSave}>Save…</Button>
    </header>
  )
}

function Builder({ chapterId, lessonSlug }) {
  const { state, error, dispatch, undo, canUndo, reopen } = useLessonBuilder(chapterId, lessonSlug)
  const [part, setPart] = useState('identity')
  const [showPreview, setShowPreview] = useState(true)
  const [saving, setSaving] = useState(false)

  if (error) return <p role="alert" className="p-8 text-app-error">{error} <Link to="/lesson-builder" className="underline">Back to the Lesson Builder</Link></p>
  if (!state) return <p className="p-8 text-app-muted">Opening the lesson…</p>

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-app-bg">
      <TopBar
        state={state} undo={undo} canUndo={canUndo} onSave={() => setSaving(true)}
        showPreview={showPreview} onTogglePreview={() => setShowPreview(!showPreview)}
      />
      <div className="flex min-h-0 flex-1">
        <div className="w-60 shrink-0 overflow-y-auto border-r border-app-line bg-app-panel">
          <LessonOutline sections={state.sections} selected={part} onSelect={setPart} dispatch={dispatch} />
        </div>
        <div className="min-w-0 flex-1 overflow-y-auto"><PartEditor part={part} state={state} dispatch={dispatch} /></div>
        {showPreview && (
          <div className="min-w-0 flex-1 overflow-y-auto border-l border-app-line"><LessonPreview state={state} /></div>
        )}
      </div>
      {saving && <SavePanel state={state} onSaved={() => reopen(afterSaving(state))} onClose={() => setSaving(false)} />}
    </div>
  )
}

export default function LessonBuilderPage() {
  const { chapterId, lessonSlug } = useParams()
  if (!chapterId || !lessonSlug) return <BuilderHome />
  return <Builder key={`${chapterId}/${lessonSlug}`} chapterId={chapterId} lessonSlug={lessonSlug} />
}
