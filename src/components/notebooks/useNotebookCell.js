// Everything a JavaScript notebook cell does: its code, running it, and judging a challenge.
// JSNotebook.jsx draws it.
import { useCallback, useEffect, useRef, useState } from 'react'
import { judgeChallenge, solutionOf } from './cellCode.js'
import { buildCellDocument } from './cellDocument.js'

// How long a run gets to print before a challenge is judged. It is judged again on later output.
const SETTLE_MS = 300

const startOf = (cell) => ({ html: cell.html ?? '', css: cell.css ?? '', js: cell.startCode ?? '' })

export function useNotebookCell(cell, cellIndex, dark) {
  const frame = useRef(null)
  const [written, setWritten] = useState(() => startOf(cell))
  const [isSolutionShown, setIsSolutionShown] = useState(false)
  const [logs, setLogs] = useState([])
  const [hasRun, setHasRun] = useState(false)
  const [isPreviewOpen, setIsPreviewOpen] = useState(Boolean(cell.showPreviewByDefault))
  const [isConsoleOpen, setIsConsoleOpen] = useState(false)
  // null until a challenge is judged, then { pass, message, checks }.
  const [result, setResult] = useState(null)
  // The printed lines, readable by a challenge's check after the run that printed them.
  const printed = useRef([])
  // Judges the challenge again when a run prints something after it was judged.
  const judgeAgain = useRef(null)

  const shown = isSolutionShown ? { ...written, ...solutionOf(cell) } : written

  useEffect(() => {
    const listen = ({ data }) => {
      if (data?.cellIndex !== cellIndex) return
      if (data.type === 'jsnb_checks') {
        setResult({ pass: data.checks.every(Boolean), message: null, checks: data.checks })
      }
      if (data.type === 'jsnb_console') {
        printed.current = [...printed.current, { level: data.level, msg: data.msg }]
        setLogs(printed.current)
        setIsConsoleOpen(true)
        judgeAgain.current?.()
      }
    }
    window.addEventListener('message', listen)
    return () => window.removeEventListener('message', listen)
  }, [cellIndex])

  const { html, css, js } = shown
  const run = useCallback(() => {
    printed.current = []
    judgeAgain.current = null
    setLogs([])
    setResult(null)
    setHasRun(true)
    if (html.trim() || css.trim()) setIsPreviewOpen(true)
    if (js.trim()) setIsConsoleOpen(true)
    if (frame.current) {
      frame.current.srcdoc = buildCellDocument({ html, css, js, cellIndex, dark, checks: cell.checks, plainPage: cell.plainPage })
    }
    if (cell.type === 'challenge' && cell.check) {
      const judge = () => {
        const judged = judgeChallenge(cell, js, printed.current, html)
        setResult(judged)
        judgeAgain.current = judged.pass ? null : judge
      }
      setTimeout(judge, SETTLE_MS)
    }
  }, [html, css, js, cell, cellIndex, dark])

  const reset = () => {
    judgeAgain.current = null
    setWritten(startOf(cell))
    setIsSolutionShown(false)
    setLogs([])
    setHasRun(false)
    setIsConsoleOpen(false)
    setResult(null)
    if (frame.current) frame.current.srcdoc = ''
  }

  return {
    frame, shown, logs, hasRun, result, isSolutionShown, isPreviewOpen, isConsoleOpen,
    edit: (part, value = '') => !isSolutionShown && setWritten((code) => ({ ...code, [part]: value })),
    run, reset,
    toggleSolution: () => setIsSolutionShown((is) => !is),
    togglePreview: () => setIsPreviewOpen((is) => !is),
    toggleConsole: () => setIsConsoleOpen((is) => !is),
  }
}
