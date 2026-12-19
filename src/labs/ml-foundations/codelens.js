// "Open in CodeLens": the learner's program (toolbox + their code) with one print of the call
// in the Run box at the bottom, stepped line by line in the CodeLens lab, which reads
// `codelens-handoff` once and offers "Back to the ML Foundations lab" (codelens_return_path).
import { sendToCodeLens } from '../codelens/handoff.js'
export function traceProgram(code, call) {
  const body = code.replace(/\s+$/, '')
  return call?.trim() ? `${body}\n\n\nprint(${call.trim()})\n` : `${body}\n`
}

export function handOffToCodeLens(code, call, { storage, session } = {}) {
  sendToCodeLens(traceProgram(code, call), 'py',
    { path: '#/lab/ml-foundations', label: 'Back to the ML Foundations lab' }, { storage, session })
}
