import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSpeech } from '../../../utils/useSpeech.js'
import {
  charactersToType, checkChallenge, clearPlace, emptyFiles, filesOf, loadPlace, newLines,
  partlyTyped, previewPage, runJavaScript, savePlace, sectionStart, tabFor, tabsFor,
} from './playerLogic.ts'

const NOTHING_RUN = { logs: [], error: null, page: null }
const CHARACTERS_PER_FRAME = 8

/** Everything a narrated lesson knows and can do. The components only draw what this returns. */
export function useLessonPlayer(lesson) {
  const { segments, language } = lesson
  const { speak, stop: stopSpeech } = useSpeech()
  const [saved] = useState(() => loadPlace(lesson.id, language))
  const [step, setStep] = useState(() => Math.min(saved?.segIdx ?? 0, segments.length - 1))
  const [furthest, setFurthest] = useState(saved?.segIdx ?? -1)
  const [phase, setPhase] = useState(() => ((saved?.segIdx ?? 0) >= segments.length ? 'done' : 'idle'))
  const [files, setFiles] = useState(() => {
    const hasSavedCode = saved && Object.values(saved.files).some(code => code.trim())
    return hasSavedCode ? saved.files : filesOf(segments[step], language) ?? emptyFiles(language)
  })
  const [tab, setTab] = useState(() => tabFor(segments[step], files, language))
  const [output, setOutput] = useState(NOTHING_RUN)
  const [check, setCheck] = useState(null)
  // While a step's new code is being "typed": the code before it, and how many characters are shown.
  const [typing, setTyping] = useState(null)
  // The lines the step added to each tab, marked once they have been typed. Counted from 1, as the editor does.
  const [fresh, setFresh] = useState({})
  const segment = segments[step]

  const filesRef = useRef(files)
  filesRef.current = files

  useEffect(() => {
    if (!typing) return undefined
    const longest = Math.max(...Object.keys(files).map(key => charactersToType(typing.before[key] ?? '', files[key])))
    if (typing.shown >= longest) { setTyping(null); return undefined }
    const frame = requestAnimationFrame(() => setTyping(now => now && { ...now, shown: now.shown + CHARACTERS_PER_FRAME }))
    return () => cancelAnimationFrame(frame)
  }, [typing, files])

  useEffect(() => stopSpeech, [stopSpeech])

  const shownFiles = useMemo(() => (typing
    ? Object.fromEntries(Object.entries(files).map(([key, code]) => [key, partlyTyped(typing.before[key] ?? '', code, typing.shown)]))
    : files), [files, typing])

  const run = useCallback((code, forSegment) => {
    const page = previewPage(code, language)
    const result = page === null
      ? runJavaScript(code.main)
      : { logs: ['[info] The page is running in the preview.'], error: null }
    setOutput({ ...result, page })
    setCheck(forSegment?.type === 'challenge' && forSegment.validate ? checkChallenge(forSegment, code, result) : null)
  }, [language])

  /** Puts a step on the screen. Checkpoints on the way there save the learner's place. */
  const goTo = useCallback(index => {
    stopSpeech()
    setTyping(null)
    setCheck(null)
    let next = index
    while (segments[next]?.type === 'checkpoint') {
      savePlace(lesson.id, { cpId: segments[next].id, segIdx: next, files: filesRef.current })
      next += 1
    }
    setFurthest(old => Math.max(old, next - 1))
    if (next >= segments.length) { setStep(segments.length - 1); setPhase('done'); return }

    const target = segments[next]
    const code = filesOf(target, language)
    setStep(next)
    setPhase(target.type)
    if (code) {
      const before = filesRef.current
      setFresh(Object.fromEntries(Object.keys(code).map(key => [key, newLines(before[key] ?? '', code[key]).map(line => line + 1)])))
      if (target.type === 'narration' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setTyping({ before, shown: 0 })
      }
      setFiles(code)
      setTab(tabFor(target, code, language))
    }
    if (target.type === 'narration' && code) run(code, target)
    else if (target.type !== 'narration') setOutput(NOTHING_RUN)
    if (target.text) speak(target.text)
  }, [segments, language, lesson.id, run, speak, stopSpeech])

  /** Shows a step without starting it: no voice, and its own code in the editor. */
  function rest(index) {
    stopSpeech()
    setTyping(null)
    setFresh({})
    const code = filesOf(segments[index], language) ?? emptyFiles(language)
    setStep(index)
    setFiles(code)
    setTab(tabFor(segments[index], code, language))
    setOutput(NOTHING_RUN)
    setCheck(null)
    setPhase('idle')
  }

  let previousStep = step - 1
  while (segments[previousStep]?.type === 'checkpoint') previousStep -= 1

  return {
    segment, step, phase, tab, setTab, output, check, language,
    total: segments.length,
    resuming: Boolean(saved),
    tabs: tabsFor(language),
    files: shownFiles,
    typing: Boolean(typing),
    freshLines: typing ? null : fresh[tab],
    checkpoints: lesson.checkpoints.map(checkpoint => ({
      ...checkpoint,
      reached: segments.slice(0, furthest + 1).some(passed => passed.id === checkpoint.id),
    })),
    start: () => goTo(step),
    next: () => (typing ? setTyping(null) : goTo(step + 1)),
    back: previousStep >= 0 ? () => goTo(previousStep) : null,
    stop: () => rest(step),
    run: () => run(files, segment),
    edit(code) {
      setTyping(null)
      setFresh({})
      setFiles(old => ({ ...old, [tab]: code }))
      setCheck(null)
    },
    jumpTo(checkpointId) {
      const index = sectionStart(segments, checkpointId)
      if (index >= 0) rest(index)
    },
    restart() {
      clearPlace(lesson.id)
      setFurthest(-1)
      rest(0)
    },
    /** Remembers the next step, for when the learner comes back from CodeLens. */
    savePlaceAfterThis: () => savePlace(lesson.id, { cpId: 'codelens', segIdx: step + 1, files }),
  }
}
