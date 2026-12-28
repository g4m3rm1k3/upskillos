// The words of lesson 5. The same shape as lesson 1's, and ids must differ from those of every lesson.
import { MODEL_GLOSSARY } from './firstcoolingModel.js'

export const GLOSSARY = [
  { id: 'oneminute', step: 'onestep', term: 'Now is enough', means: 'To know how warm the cup is in a minute, you need how warm it is now, the room, and two numbers about the cup. What happened before makes no difference.', example: 'Tea at 80 °C, a gap of 60 degrees: 30 W, so 1800 J in a minute, so 1.8 degrees. Then it is at 78.2 °C.', cards: [
    { id: 'drop', ask: 'A cup loses 600 J in a minute, and one degree of it is worth 300 J. How many degrees does it drop?', answer: 2, unit: 'degrees', tolerance: 0 },
  ] },
  { id: 'iteration', step: 'again', term: 'Iteration', means: 'Doing the same thing again and again, each time with the last result. What comes out of one round goes into the next.', example: '80 → 78.2 → 76.45 → 74.76, one round for each minute.', cards: [
    { id: 'word', ask: 'What do we call doing the same calculation again and again, each time with the last result?', accept: ['iteration', 'iterating', 'iterate'], answer: 'iteration' },
    { id: 'which', ask: 'In the second minute, which gap do you use: the one from the start, or the new one?', accept: ['new one', 'new', 'new gap'], answer: 'the new one' },
  ] },
  { id: 'coolingrate', step: 'share', term: 'Cooling rate', means: 'The share of its gap that a cup loses in a minute. It stays the same, although the degrees get fewer. Watts for each degree × 60 ÷ what one degree is worth.', example: '0.5 × 60 ÷ 1000 = 0.03, so 3% of the gap each minute.', cards: [
    { id: 'percent', ask: 'A cup loses 0.02 of its gap each minute. What percent is that?', answer: 2, unit: '%', tolerance: 0 },
    { id: 'of', ask: 'A cup loses 4% each minute. 4% of its temperature, or of its gap to the room?', accept: ['gap', 'its gap', 'gap to the room', 'its gap to the room', 'of its gap', 'of the gap'], answer: 'of its gap to the room' },
  ] },
  { id: 'exponent', step: 'keep', term: 'Exponent', means: 'The small number up high. It says how many times a number is multiplied together. If a cup keeps 0.97 of its gap each minute, it keeps 0.97¹⁰ in ten.', example: '2³ = 2 × 2 × 2 = 8. Any number with exponent 0 is 1.', cards: [
    { id: 'cube', ask: 'What is 3², the number 3 with exponent 2?', answer: 9, unit: '', tolerance: 0, slips: [{ value: 6, say: 'That is 3 × 2. The exponent says how many 3s you multiply: 3 × 3.' }] },
    { id: 'half', ask: 'What is 0.5 × 0.5?', answer: 0.25, unit: '', tolerance: 0 },
  ] },
  { id: 'halflife', step: 'halve', term: 'Half-life', means: 'The time in which half of the gap goes. It is always the same, whatever the gap is to begin with.', example: '60 → 30 → 15 → 7.5, each in 23 minutes.', cards: [
    { id: 'word', ask: 'What do we call the time in which half of something is gone, if it always loses the same share?', accept: ['half-life', 'half life', 'halflife'], answer: 'the half-life' },
    { id: 'three', ask: 'A gap of 80 degrees goes through three half-lives. How many degrees are left?', answer: 10, unit: 'degrees', tolerance: 0 },
  ] },
  { id: 'towardsroom', step: 'cold', term: 'Always towards the room', means: 'One rule for hot and for cold things. Each minute a share of the gap goes, and the thing moves towards the room, from above or from below.', example: 'A drink at 4 °C in a room at 20 °C, at 5% a minute: 16 × 0.05 = 0.8, so 4.8 °C.', cards: [
    { id: 'end', ask: 'A cold drink stands in a room at 22 °C for a whole day. What temperature does it end up at, in °C?', answer: 22, unit: '°C', tolerance: 0 },
  ] },
  { id: 'assumption', step: 'cold', term: 'Assumption', means: 'Something a model takes to be true without having checked it. Every model has some. Write them down, and ask where they could be wrong.', example: 'The room stays at 20 °C. Fine for a cup, and wrong for a hot bath in a small bathroom.', cards: [
    { id: 'word', ask: 'What do we call something that a model takes to be true without having checked it?', accept: ['assumption', 'assumptions'], answer: 'an assumption' },
  ] },
  ...MODEL_GLOSSARY,
]

/** The words that help with each kind of problem, linked from the problem set. */
export const HELP = {
  onestep: ['oneminute', 'heatcapacity'], needed: ['oneminute'], twosteps: ['iteration'], table: ['iteration', 'gaprule'], sharecalc: ['coolingrate', 'percent'], shareof: ['coolingrate'],
  remain: ['exponent', 'coolingrate'], notemp: ['exponent', 'coolingrate'], halves: ['halflife'], never: ['halflife'], warmup: ['towardsroom'], assume: ['assumption'],
  rounds: ['rangeonly', 'iteration'], inside: ['lastvalue', 'function'], fairtest: ['residual', 'prediction'], jump: ['doublestar', 'exponent'],
  ask: ['askmodel', 'while'], milk: ['askmodel', 'coolingrate'], toocoarse: ['stepsize'], finer: ['stepsize', 'pieces'],
}
