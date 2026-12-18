// The state of a SQL notebook: one database that every cell shares, and what each cell shows.
// What runs in the database is in sqlCells.js; SQLNotebook.jsx draws the result.
import { useCallback, useEffect, useRef, useState } from 'react'
import { getSqlJs } from '../../utils/sqlite.js'
import { checkChallenge, hasOpenTransaction, openDatabase, readSchema, runSql } from './sqlCells.js'
import { useSolvedChallenges } from './useSolvedChallenges.js'

const startOf = (cells) => Object.fromEntries(cells.map((cell) => [cell.id, cell.sql ?? '']))

export function useSqlNotebook(cells) {
  const engine = useRef(null) // { SQL, db } once SQLite has loaded
  const [status, setStatus] = useState({ isReady: false, error: null })
  const [written, setWritten] = useState(() => startOf(cells))
  // The same text, for Run: Shift+Enter can come before React has drawn the last key typed.
  const latest = useRef(written)
  const [solutionsShown, setSolutionsShown] = useState({})
  // Per cell: what Run printed ({ results, error }) and what Check said ({ pass, message }).
  const [outputs, setOutputs] = useState({})
  const [verdicts, setVerdicts] = useState({})
  const [schema, setSchema] = useState([])
  const [isTransactionOpen, setIsTransactionOpen] = useState(false)
  const { isSolved, markSolved } = useSolvedChallenges()

  const look = () => {
    const { db } = engine.current
    setSchema(readSchema(db))
    setIsTransactionOpen(hasOpenTransaction(db))
  }

  const startAgain = useCallback((SQL) => {
    engine.current?.db.close()
    engine.current = null
    engine.current = { SQL, db: openDatabase(SQL, cells) }
    setOutputs({})
    setVerdicts({})
    look()
  }, [cells])

  useEffect(() => {
    let isGone = false
    getSqlJs()
      .then((SQL) => {
        if (isGone) return
        startAgain(SQL)
        setStatus({ isReady: true, error: null })
      })
      .catch((error) => !isGone && setStatus({ isReady: false, error: error.message }))
    return () => {
      isGone = true
      engine.current?.db.close()
      engine.current = null
    }
  }, [startAgain])

  const codeOf = (cell) => solutionsShown[cell.id] ? cell.solution : written[cell.id]

  const write = (code) => {
    latest.current = code
    setWritten(code)
  }

  const codeToRun = (cell) => solutionsShown[cell.id] ? cell.solution : latest.current[cell.id]

  const run = (cell) => {
    const output = runSql(engine.current.db, codeToRun(cell))
    setOutputs((all) => ({ ...all, [cell.id]: output }))
    look()
  }

  const check = (cell) => {
    const verdict = checkChallenge(engine.current.SQL, cells, cell, codeToRun(cell))
    setVerdicts((all) => ({ ...all, [cell.id]: verdict }))
    if (verdict.pass && !solutionsShown[cell.id]) markSolved(cell.id)
  }

  return {
    status, schema, isTransactionOpen, isSolved, codeOf, run, check,
    outputOf: (cell) => outputs[cell.id],
    verdictOf: (cell) => verdicts[cell.id],
    isSolutionShown: (cell) => Boolean(solutionsShown[cell.id]),
    edit: (cell, sql = '') => write({ ...latest.current, [cell.id]: sql }),
    toggleSolution: (cell) => {
      setSolutionsShown((shown) => ({ ...shown, [cell.id]: !shown[cell.id] }))
      setVerdicts(({ [cell.id]: _old, ...others }) => others)
    },
    /** Runs every example on a new database. Challenges are the learner's to run. */
    runAll: () => {
      startAgain(engine.current.SQL)
      cells.filter((cell) => !cell.setup && cell.type !== 'challenge').forEach(run)
    },
    reset: () => {
      write(startOf(cells))
      setSolutionsShown({})
      startAgain(engine.current.SQL)
    },
  }
}
