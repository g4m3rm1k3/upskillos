import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLabSolved } from '../../../hooks/useLabProgress.js'
import { useSpeech } from '../../../utils/useSpeech.js'
import { checkPage } from './pageChecks.js'
import { buildPage, makesPage } from './pageDocument.js'
import {
  challengeKey, challengeKeys, charactersToType, checkChallenge, clearPlace, emptyFiles, filesOf, loadDrafts, loadPlace,
  newLines, partlyTyped, runJavaScript, saveDraft, savePlace, sectionStart, tabFor, tabsFor,
} from './playerLogic.ts'

const NOTHING_RUN = { logs: [], error: null, page: null }
const CHARACTERS_PER_FRAME = 8
// A page that logs on a timer would otherwise fill the panel for ever.
const MOST_LOGS = 200

/** Everything a narrated lesson knows and can do. The components only draw what this returns. */
export function useLessonPlayer(lesson) {
  const { segments, language } = lesson
  const { speak, stop: stopSpeech } = useSpeech()
  const { isSolved, markSolved } = useLabSolved(lesson.series.id)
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
  // Building and checking a page takes a moment: a result is dropped if the learner has moved on by then.
  const runNumber = useRef(0)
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

  /** Forgets the last run, and any check still going on. */
  const clearRun = useCallback(() => {
    runNumber.current += 1
    setOutput(NOTHING_RUN)
    setCheck(null)
  }, [])

  const judge = useCallback((forSegment, result) => {
    setCheck(result)
    const key = challengeKey(lesson, forSegment)
    if (key && result.passed) markSolved(key)
  }, [lesson, markSolved])

  const run = useCallback(async (code, forSegment) => {
    runNumber.current += 1
    const id = runNumber.current
    const isCurrent = () => id === runNumber.current
    const isChecked = challengeKey(lesson, forSegment) !== null
    if (!makesPage(language)) {
      const result = runJavaScript(code.main)
      setOutput({ ...result, page: null })
      if (isChecked) judge(forSegment, checkChallenge(forSegment, code, result))
      else setCheck(null)
      return
    }
    setCheck(isChecked ? { checking: true } : null)
    let page
    try {
      page = { id, html: await buildPage(code, language) }
    } catch (error) {
      if (!isCurrent()) return
      setOutput({ logs: [], error: error.message, page: null })
      if (isChecked) setCheck({ passed: false, detail: null })
      return
    }
    if (!isCurrent()) return
    setOutput({ logs: [], error: null, page })
    if (!isChecked) return
    const result = await checkPage(forSegment, code, language)
    if (isCurrent()) judge(forSegment, result)
  }, [language, lesson, judge])

  /** A line the preview's page printed. */
  const addLog = useCallback((id, level, line) => setOutput(now => {
    if (now.page?.id !== id || now.logs.length >= MOST_LOGS) return now
    return { ...now, logs: [...now.logs, level === 'log' ? line : `[${level}] ${line}`] }
  }), [])

  /** Puts a step on the screen. Checkpoints on the way there save the learner's place. */
  const goTo = useCallback(index => {
    stopSpeech()
    setTyping(null)
    clearRun()
    let next = index
    while (segments[next]?.type === 'checkpoint') {
      savePlace(lesson.id, { cpId: segments[next].id, segIdx: next, files: filesRef.current })
      next += 1
    }
    setFurthest(old => Math.max(old, next - 1))
    if (next >= segments.length) { setStep(segments.length - 1); setPhase('done'); return }

    const target = segments[next]
    const code = loadDrafts(lesson.series.id)[challengeKey(lesson, target)] ?? filesOf(target, language)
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
    if (target.text) speak(target.text)
  }, [segments, language, lesson, run, clearRun, speak, stopSpeech])

  /** Shows a step without starting it: no voice, and its own code in the editor. */
  function rest(index) {
    stopSpeech()
    setTyping(null)
    setFresh({})
    const code = filesOf(segments[index], language) ?? emptyFiles(language)
    setStep(index)
    setFiles(code)
    setTab(tabFor(segments[index], code, language))
    clearRun()
    setPhase('idle')
  }

  let previousStep = step - 1
  while (segments[previousStep]?.type === 'checkpoint') previousStep -= 1

  const key = challengeKey(lesson, segment)

  return {
    segment, step, phase, tab, setTab, output, check, language,
    total: segments.length,
    resuming: Boolean(saved),
    tabs: tabsFor(language),
    files: shownFiles,
    typing: Boolean(typing),
    freshLines: typing ? null : fresh[tab],
    solved: Boolean(key) && isSolved(key),
    challenges: { solved: challengeKeys(lesson).filter(isSolved).length, total: challengeKeys(lesson).length },
    checkpoints: lesson.checkpoints.map(checkpoint => ({
      ...checkpoint,
      reached: segments.slice(0, furthest + 1).some(passed => passed.id === checkpoint.id),
    })),
    start: () => goTo(step),
    next: () => (typing ? setTyping(null) : goTo(step + 1)),
    back: previousStep >= 0 ? () => goTo(previousStep) : null,
    stop: () => rest(step),
    run: () => run(files, segment),
    addLog,
    edit(code) {
      setTyping(null)
      setFresh({})
      const changed = { ...files, [tab]: code }
      setFiles(changed)
      setCheck(null)
      if (phase === 'challenge' && key) saveDraft(lesson.series.id, key, changed)
    },
    /** Puts a challenge's starting code back. */
    startAgain() {
      if (key) saveDraft(lesson.series.id, key, null)
      setFiles(filesOf(segment, language) ?? emptyFiles(language))
      clearRun()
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
