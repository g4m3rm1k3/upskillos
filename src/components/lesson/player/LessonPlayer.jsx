import { useNavigate } from 'react-router-dom'
import CodePane from './CodePane.jsx'
import Narration from './Narration.jsx'
import OutputPanel from './OutputPanel.jsx'
import PlayerControls from './PlayerControls.jsx'
import PlayerHeader from './PlayerHeader.jsx'
import { makesPage } from './pageDocument.js'
import { useDragSize } from './useDragSize.js'
import { useLessonPlayer } from './useLessonPlayer.js'

/**
 * Plays a narrated lesson: it talks through code a step at a time and sets challenges.
 * A lesson whose `language` is html, react or web also gets a preview of its page.
 */
export default function LessonPlayer({ lesson, onBack, onNext, nextTitle, seriesLessons, onJumpToLesson }) {
  const player = useLessonPlayer(lesson)
  const navigate = useNavigate()
  const [width, handle] = useDragSize('x', '50%', 280)
  const hasPreview = makesPage(lesson.language)

  function openCodeLens() {
    player.savePlaceAfterThis()
    try {
      localStorage.setItem('codelens-handoff', JSON.stringify({ code: player.files.main, lang: 'javascript' }))
      sessionStorage.setItem('codelens_return_path', `#/learn/${lesson.series.id}/${lesson.id.replace(`${lesson.series.id}-`, '')}`)
      sessionStorage.setItem('codelens_return_label', lesson.title)
    } catch {
      // Storage is blocked: CodeLens opens without the code.
    }
    navigate('/codelens')
  }

  return (
    <div className="flex h-full flex-col overflow-hidden bg-app-bg font-sans text-app-text">
      <PlayerHeader lesson={lesson} player={player} onBack={onBack} seriesLessons={seriesLessons} onJumpToLesson={onJumpToLesson} />
      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 shrink-0 flex-col" style={{ width, maxWidth: '80%' }}>
          <PlayerControls player={player} />
          <Narration player={player} title={lesson.title} onNext={onNext} nextTitle={nextTitle} onOpenCodeLens={openCodeLens} />
          <CodePane player={player} onOpenCodeLens={hasPreview ? null : openCodeLens} />
        </div>
        <div {...handle} role="separator" aria-orientation="vertical" className="w-1.5 shrink-0 cursor-col-resize touch-none bg-app-line hover:bg-app-accent" />
        <OutputPanel output={player.output} check={player.check} expected={player.segment?.expectedOutput} hasPreview={hasPreview} onLog={player.addLog} />
      </div>
    </div>
  )
}
