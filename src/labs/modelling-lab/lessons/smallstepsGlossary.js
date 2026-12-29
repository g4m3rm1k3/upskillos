// The words of lesson 6. The same shape as lesson 1's, and ids must differ from those of every lesson.
import { MODEL_GLOSSARY } from './smallstepsModel.js'

export const GLOSSARY = [
  { id: 'limit', step: 'shrink', term: 'Limit', means: 'The number that the answers come as close to as you like, when you go on and on. No single answer has to reach it.', example: 'With 10, 100 and 1000 steps, 0.349, 0.366 and 0.3677 of the gap is left. The limit is 0.3679.', cards: [
    { id: 'word', ask: 'What do we call the number that a row of answers comes as close to as you like?', accept: ['limit', 'their limit'], answer: 'the limit' },
    { id: 'half', ask: '0.9, 0.99, 0.999, 0.9999 and so on. What is the limit?', answer: 1, unit: '', tolerance: 0 },
  ] },
  { id: 'halvedmiss', step: 'halves', term: 'Half the step, half the miss', means: 'If each step uses the value from its start, then twice as many steps cut the miss in half. So from two answers you can guess the true one: go on by as much as it moved.', example: '10 steps say 0.3487, 20 say 0.3585. It moved by 0.0098, so guess 0.3683. The truth is 0.3679.', cards: [
    { id: 'half', ask: 'With 100 steps, a model is off by 0.8. By how much is it off with 200, about?', answer: 0.4, unit: '', tolerance: 0 },
  ] },
  { id: 'eulernumber', step: 'enumber', term: 'The number e', means: 'About 2.718. What 1 grows to if it grows by 100% of itself, in endlessly many small steps. If it shrinks in the same way, 1 ÷ e = 0.368 is left.', example: 'e⁻¹ = 0.368, and e⁻² = 0.368 × 0.368 = 0.135.', cards: [
    { id: 'value', ask: 'What is e, to one digit after the point?', answer: 2.7, unit: '', tolerance: 0.02 },
    { id: 'minus', ask: 'What is 2⁻¹, the number 2 with exponent −1?', answer: 0.5, unit: '', tolerance: 0, slips: [{ value: -2, say: 'A minus in the exponent doesn\'t make it negative. It means 1 ÷ 2.' }] },
    { id: 'zero', ask: 'What is e⁰, the number e with exponent 0?', answer: 1, unit: '', tolerance: 0 },
  ] },
  { id: 'exponential', step: 'formula', term: 'Exponential', means: 'The time stands in the exponent, so in equal times it is multiplied by the same number. For a cup: temperature = room + first gap × e^(−rate × time).', example: '80 °C, a room at 20 °C, 0.02 a minute, 25 minutes: 20 + 60 × e^(−0.5) = 56.4 °C.', cards: [
    { id: 'inside', ask: 'A cup has a rate of 0.03 a minute. What is rate × time after 20 minutes?', answer: 0.6, unit: '', tolerance: 0 },
    { id: 'word', ask: 'What do we call a rule that multiplies by the same number in equal times?', accept: ['exponential', 'exponential rule'], answer: 'exponential' },
  ] },
  { id: 'derivative', step: 'now', term: 'Derivative', means: 'How fast something changes at one moment. Take the change over a short time, divide by that time, and see what it settles on when the time gets shorter.', example: 'The tea drops 1.088, 1.188, 1.1988 degrees a minute, over 10, 1 and 0.1 minutes. It settles on 1.2.', cards: [
    { id: 'word', ask: 'What is the proper word for how fast something changes at one single moment?', accept: ['derivative'], answer: 'the derivative' },
    { id: 'speed', ask: 'A cup has a gap of 50 degrees and a rate of 0.02 a minute. How many degrees a minute does it cool, right now?', answer: 1, unit: 'degrees a minute', tolerance: 0 },
  ] },
  { id: 'diffeq', step: 'law', term: 'Differential equation', means: 'A rule that says how fast something changes, depending on how it is now. You get the future out of it by taking small steps, or sometimes with a formula.', example: 'At every moment, the tea cools at 0.02 × its gap.', cards: [
    { id: 'word', ask: 'What do we call a rule that says how fast a thing changes, depending on how it is now?', accept: ['differential equation'], answer: 'a differential equation' },
  ] },
  { id: 'timeconstant', step: 'law', term: 'Time constant', means: '1 ÷ rate. How long it would take if it kept its first speed. Really, 0.368 of the gap is still left after that time.', example: 'A rate of 0.02 a minute: 1 ÷ 0.02 = 50 minutes.', cards: [
    { id: 'from', ask: 'A cup has a rate of 0.04 a minute. What is its time constant, in minutes?', answer: 25, unit: 'minutes', tolerance: 0 },
  ] },
  ...MODEL_GLOSSARY,
]

/** The words that help with each kind of problem, linked from the problem set. */
export const HELP = {
  shrink: ['limit', 'exponent'], closer: ['limit'], halferror: ['halvedmiss'], enough: ['halvedmiss', 'stepsize'], morefifties: ['eulernumber'], whate: ['eulernumber', 'exponent'],
  formula: ['exponential', 'coolingrate'], total: ['exponential', 'eulernumber'], speednow: ['derivative', 'gaprule'], average: ['derivative'], constant: ['timeconstant'], readrule: ['diffeq', 'derivative'],
  trick: ['halvedmiss'], mathexp: ['mathmodule', 'eulernumber'], rounding: ['hiddenerror', 'onesided'], middle: ['midpoint', 'halvedmiss'],
  quotient: ['shorttime', 'derivative'], sign: ['shorttime', 'slope'], factor: ['unstable', 'stepsize'], swing: ['unstable'],
}
