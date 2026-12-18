// Lessons write their worked examples in several shapes. This turns any of them into the
// one shape the example components draw. No React here.
//
//   question  what is asked, or '' when the example only shows something
//   code      { text, language } to show under the question, or null
//   steps     the worked steps, one at a time, or []
//   written   the explanation written out whole, when there are no steps
//   result    what the example ends on
//   notes     short remarks after the result

const asText = value => (Array.isArray(value) ? value.join('\n\n') : value ?? '')

const joined = (...parts) => parts.map(asText).filter(Boolean).join('\n\n')

function readStep(step) {
  if (typeof step === 'string') return { title: '', expression: '', text: step, checkpoint: '', prereq: '', hints: [] }
  return {
    title: step.strategyTitle ?? '',
    expression: step.expression ?? step.math ?? '',
    text: step.annotation ?? step.explanation ?? '',
    checkpoint: step.checkpoint ?? '',
    prereq: step.prereq ?? '',
    hints: step.hints?.length ? step.hints : [step.hint, step.strategy].filter(Boolean),
  }
}

function readVisualizations(example) {
  const main = example.visualizationId && {
    id: example.visualizationId,
    title: example.visualizationTitle,
    caption: example.visualizationCaption,
    props: example.params ?? {},
  }
  const all = [main, ...(example.visualizations ?? [])].filter(viz => viz?.id)
  const key = viz => `${viz.id}:${JSON.stringify(viz.props ?? {})}`
  return all.filter((viz, i) => all.findIndex(other => key(other) === key(viz)) === i)
}

export function readExample(example) {
  const steps = (example.steps ?? []).map(readStep)
  const stepped = steps.length > 0
  const stated = example.problem ?? example.statement ?? example.description
  return {
    title: example.title ?? '',
    question: asText(stated ?? (stepped ? example.prose : '')),
    code: example.code ? { text: example.code, language: example.language ?? '' } : null,
    steps,
    written: stepped ? '' : joined(example.solution, example.body, example.prose),
    result: joined(stepped && example.solution, example.answer, example.conclusion),
    notes: [...(example.annotations ?? []), example.watchFor].filter(Boolean),
    visualizations: readVisualizations(example),
  }
}

/** True when `text` is words or holds $…$ itself, so it must not be set as one formula. */
export function isSentence(text) {
  if (text.includes('$')) return true
  return !/[\\^_{}]/.test(text) && /[A-Za-z]{3,}[,:;]? +[A-Za-z]{2,}/.test(text)
}

/** True for a word or block of G-code such as "X25.4" or "G21 G90". */
export function isMachineCode(text) {
  return /^[A-Z]-?\d+(\.\d*)?( +[A-Z]-?\d+(\.\d*)?)*$/.test(text)
}
