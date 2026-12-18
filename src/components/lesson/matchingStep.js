// Picks one step of a lesson's examples, and the explanations to choose from. No React here.
import { orderOptions } from './presentQuestion.ts'

/** { step, answer, options, source }, or null when no example has three explained steps. */
export function matchingStep(lesson) {
  for (const example of lesson?.examples ?? []) {
    const steps = (example.steps ?? []).filter(({ expression, annotation } = {}) => expression && annotation)
    const explanations = [...new Set(steps.map(({ annotation }) => annotation))]
    if (explanations.length < 3) continue
    // The first step usually only restates the problem, so ask about the second.
    const { expression, annotation } = steps[1]
    const others = explanations.filter((text) => text !== annotation).slice(0, 2)
    return { step: expression, answer: annotation, options: orderOptions([annotation, ...others], expression), source: example.title }
  }
  return null
}
