// The words of lesson 2. The same shape as lesson 1's, and ids must differ from those.
import { MODEL_GLOSSARY } from './heatModel.js'

export const GLOSSARY = [
  { id: 'energy', step: 'bath', term: 'Energy', means: 'What all the particles of something have together. It grows when they move harder, and when there are more of them. It is never made or lost: it only moves, or changes its form.', example: 'A bath and a cup at 40 °C have the same temperature, but the bath has far more energy.', cards: [
    { id: 'word', ask: 'A bath and a cup are equally hot. What does the bath have more of?', accept: ['energy'], answer: 'energy' },
    { id: 'which', ask: 'You pour half of the hot water away. Which one is halved: its temperature or its energy?', accept: ['energy', 'its energy'], answer: 'its energy' },
  ] },
  { id: 'joule', step: 'joule', term: 'Joule (J)', means: 'The unit of energy. One joule is about what it takes to lift a small apple, 100 g, by one metre.', example: '5 apples lifted 3 metres: 5 × 3 = 15 J.', cards: [
    { id: 'measures', ask: 'What do you measure in joules?', accept: ['energy', 'heat'], answer: 'energy' },
    { id: 'apple', ask: 'About how many joules does it take to lift a 100 g apple by 4 metres?', answer: 4, unit: 'J', tolerance: 0.1 },
  ] },
  { id: 'conserved', step: 'joule', term: 'The books balance', means: 'Energy is never made and never lost. If some seems to be missing, it went somewhere else.', example: 'A brick falls and lies still. Its energy is now in the shaking particles of the brick, the floor and the air.', cards: [
    { id: 'fall', ask: 'A stone falls and lies still. Its energy isn\'t gone. What has it turned into?', accept: ['warmth', 'heat', 'motion of particles', 'particle motion', 'shaking particles', 'thermal energy', 'energy of particles', 'energy of the particles'], answer: 'warmth (its particles, and those of the floor, shake harder)' },
  ] },
  { id: 'heat', step: 'flow', term: 'Heat', means: 'Energy that moves from a hotter thing to a colder one because one is hotter. It stops when both have the same temperature.', example: 'A red-hot needle gives energy to a bath, although the bath has far more of it.', cards: [
    { id: 'word', ask: 'What do we call energy while it moves from a hotter thing to a colder one?', accept: ['heat'], answer: 'heat' },
    { id: 'decides', ask: 'Heat flows between two things. What decides which way it goes: their energy or their temperature?', accept: ['temperature', 'their temperature', 'temperatures'], answer: 'their temperature' },
  ] },
  { id: 'watt', step: 'watt', term: 'Watt (W)', means: 'How fast energy comes: one joule every second. So joules = watts × seconds.', example: 'A 2000 W kettle puts 2000 J into the water every second.', cards: [
    { id: 'second', ask: 'A lamp has 60 W. How many joules does it use in one second?', answer: 60, unit: 'J', tolerance: 0 },
    { id: 'word', ask: 'Which unit means "one joule every second"?', accept: ['watt', 'watts', 'w'], answer: 'the watt' },
  ] },
  { id: 'kilojoule', step: 'watt', term: 'Kilojoule (kJ)', means: '1000 joules.', example: '63,000 J is 63 kJ.', cards: [
    { id: 'thousand', ask: 'How many joules are 5 kJ?', answer: 5000, unit: 'J', tolerance: 0 },
  ] },
  { id: 'gramdegree', step: 'need', term: 'Gram-degree', means: 'One gram, one degree warmer. Multiply the grams by the degrees to count them.', example: '250 g, warmed by 60 degrees: 250 × 60 = 15,000 gram-degrees.', cards: [
    { id: 'count', ask: 'You warm 100 g of water by 3 degrees. How many gram-degrees is that?', answer: 300, unit: '', tolerance: 0 },
  ] },
  { id: 'waterrule', step: 'need', term: 'Warming water', means: 'energy in joules = 4.2 × grams × degrees. The degrees are a change in temperature. It holds for liquid water, and cooling gives back the same amount.', example: '250 g by 60 degrees: 4.2 × 250 × 60 = 63,000 J.', cards: [
    { id: 'number', ask: 'How many joules does it take to make one gram of water one degree warmer?', answer: 4.2, unit: 'J', tolerance: 0.05 },
    { id: 'litre', ask: 'How many grams does a litre of water weigh?', answer: 1000, unit: 'g', tolerance: 0 },
  ] },
  { id: 'settling', step: 'mix', term: 'Where a mixture settles', means: 'What the hot part gives, the cold part gets. Share the extra of the hot part out over all of it, and add that to the cold temperature.', example: '300 g at 20 °C and 200 g at 70 °C: the extra is 200 × 50 = 10,000, over 500 g that is 20 degrees, so it settles at 40 °C.', cards: [
    { id: 'middle', ask: 'You mix 100 g of water at 10 °C with 100 g at 50 °C. Where does it settle?', answer: 30, unit: '°C', tolerance: 0 },
    { id: 'side', ask: 'You mix a lot of cold water with a little hot water. Does it settle nearer to the cold or to the hot temperature?', accept: ['cold', 'cold one', 'nearer to the cold', 'cold temperature', 'cold water'], answer: 'the cold one' },
  ] },
  { id: 'bathgives', step: 'give', term: 'How much can it give?', means: 'That depends on how far it may cool. It stops when it is as cold as what is around it.', example: 'A bath at 40 °C gives nothing to a room at 40 °C.', cards: [
    { id: 'stop', ask: 'Tea at 80 °C stands in a room at 22 °C. At what temperature does it stop giving off heat?', answer: 22, unit: '°C', tolerance: 0.5 },
  ] },
  ...MODEL_GLOSSARY,
]

/** The words that help with each kind of problem, linked from the problem set. */
export const HELP = {
  total: ['energy', 'temperature'], times: ['energy'], lift: ['joule'], account: ['conserved'], flow: ['heat'], elsewhere: ['conserved', 'heat'],
  supply: ['watt', 'kilojoule'], howlong: ['watt', 'kilojoule'], need: ['waterrule', 'gramdegree'], warmby: ['waterrule'], give: ['waterrule', 'bathgives'],
  mix: ['settling'], crossed: ['waterrule', 'heat'], share: ['proportional'], mean: ['average', 'proportional'], both: ['twoinputs'], percent: ['percent'],
  missing: ['waterrule', 'conserved'], sign: ['onesided', 'residual'], kettle: ['waterrule', 'watt'], where: ['extrapolation', 'waterrule'],
}
