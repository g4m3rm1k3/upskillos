import { useState } from 'react'
import { CompilerUnavailable } from '../../../engines/cpp/compileOnline.js'
import { runCpp } from '../../../engines/cpp/runCpp.js'
import { headersFor } from '../programs.js'

/** Runs a program online. `recorded` is what to show if the service is down: its output, if known. */
export function useCppRun() {
  const [result, setResult] = useState(null)
  const [isRunning, setIsRunning] = useState(false)

  const run = async (code, { stdin = '', recorded = null } = {}) => {
    setIsRunning(true)
    try {
      const outcome = await runCpp(code, { stdin, files: await headersFor(code) })
      setResult(outcome)
      return outcome
    } catch (error) {
      if (!(error instanceof CompilerUnavailable)) throw error
      setResult(recorded
        ? { printed: recorded, note: `${error.message} This is what the program printed when we ran it for you.` }
        : { note: `${error.message} Your code was not run. Try again in a moment.` })
      return null
    } finally {
      setIsRunning(false)
    }
  }

  return { result, isRunning, run, clear: () => setResult(null) }
}
