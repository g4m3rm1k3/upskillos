import { useRef, useState } from 'react'

/**
 * The state of running one exercise. `attempt` names the exercise and its language, so an answer opens
 * only for the one the learner has tried, and a result that arrives after they moved on (Python takes a
 * while to start) is not shown on the wrong exercise.
 *
 * run(work) calls work(), which returns what runJs or runPython returns, and gives it back, or null if
 * the learner has moved on.
 */
export function useExerciseRun(attempt) {
  const [state, setState] = useState({ attempt, result: null, running: false })
  const [triedAt, setTriedAt] = useState({})
  const now = useRef(attempt)
  now.current = attempt
  const mine = state.attempt === attempt ? state : { result: null, running: false }

  async function run(work) {
    setState({ attempt, result: null, running: true })
    const result = await work()
    if (now.current !== attempt) return null
    setState({ attempt, result, running: false })
    if (!result.unfinished) setTriedAt(t => ({ ...t, [attempt]: true }))
    return result
  }
  return { result: mine.result, running: mine.running, tried: Boolean(triedAt[attempt]), run, clear: () => setState({ attempt, result: null, running: false }) }
}
