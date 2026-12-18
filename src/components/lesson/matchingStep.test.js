import { describe, expect, it } from 'vitest'
import { matchingStep } from './matchingStep.js'

const step = (expression, annotation) => ({ expression, annotation })

describe('matchingStep', () => {
  it('asks about the second step, with two other explanations', () => {
    const steps = [step('a', 'Start'), step('b', 'Divide'), step('c', 'Add'), step('d', 'Check')]
    const question = matchingStep({ examples: [{ title: 'One', steps }] })
    expect(question).toMatchObject({ step: 'b', answer: 'Divide', source: 'One' })
    expect([...question.options].sort()).toEqual(['Add', 'Divide', 'Start'])
  })

  it('needs three different explanations', () => {
    const steps = [step('a', 'Same'), step('b', 'Same'), step('c', 'Same')]
    expect(matchingStep({ examples: [{ steps }] })).toBeNull()
    expect(matchingStep({})).toBeNull()
  })
})
