// The words of lesson 3. The same shape as lesson 1's, and ids must differ from those of every lesson.
import { MODEL_GLOSSARY } from './materialsModel.js'

export const GLOSSARY = [
  { id: 'specificheat', step: 'same', term: 'Specific heat (c)', means: 'How many joules make one gram of a material one degree warmer. The bigger it is, the less the material warms from the same heat.', example: 'Water 4.2, oil 2.0, aluminium 0.9, china 0.9, glass 0.8, iron 0.45, copper 0.39, lead 0.13.', cards: [
    { id: 'word', ask: 'What do we call the joules that one gram of a material needs for one degree?', accept: ['specific heat', 'specific heat capacity', 'c'], answer: 'its specific heat' },
    { id: 'which', ask: 'The same heat goes into 1 kg of water and 1 kg of iron. Which gets warmer by more degrees?', accept: ['iron'], answer: 'the iron' },
  ] },
  { id: 'warmrule', step: 'rule', term: 'Warming anything', means: 'energy in joules = specific heat × grams × degrees. It holds as long as the thing doesn\'t melt or boil.', example: '800 g of iron by 150 degrees: 0.45 × 800 × 150 = 54,000 J.', cards: [
    { id: 'small', ask: 'A metal needs 0.5 J for a gram and a degree. How many joules warm 100 g of it by 2 degrees?', answer: 100, unit: 'J', tolerance: 0 },
    { id: 'price', ask: 'You go from water to iron in the rule *energy = specific heat × grams × degrees*. Which of the three numbers has to change?', accept: ['specific heat', 'c'], answer: 'the specific heat' },
  ] },
  { id: 'atom', step: 'why', term: 'Atom', means: 'The particle that a metal is made of. Atoms of different metals have different weights. In most solid metals every atom takes about the same heat for one degree, so a gram with few heavy atoms needs little.', example: 'A lead atom is 7.7 times as heavy as an aluminium atom, and a gram of lead needs about 7 times less heat.', cards: [
    { id: 'count', ask: 'Which has more atoms in one gram: a metal with light atoms, or one with heavy atoms?', accept: ['light', 'light atoms', 'one with light atoms', 'metal with light atoms', 'light one'], answer: 'the one with light atoms' },
    { id: 'half', ask: 'The atoms of metal B are twice as heavy as those of metal A. A needs 0.8 J for a gram and a degree. About how much should B need?', answer: 0.4, unit: 'J', tolerance: 0.01 },
  ] },
  { id: 'heatcapacity', step: 'capacity', term: 'Heat capacity', means: 'How many joules make a whole thing one degree warmer: its specific heat times its grams.', example: 'A 300 g china mug: 300 × 0.9 = 270 J for each degree.', cards: [
    { id: 'word', ask: 'What do we call the joules that a *whole thing* needs for one degree?', accept: ['heat capacity', 'capacity', 'thermal capacity'], answer: 'its heat capacity' },
    { id: 'broken', ask: 'A plate breaks into two equal halves. Which one is halved: its specific heat or its heat capacity?', accept: ['heat capacity', 'its heat capacity', 'capacity'], answer: 'its heat capacity' },
  ] },
  { id: 'addup', step: 'capacity', term: 'Warming together', means: 'Things that always have the same temperature behave like one thing. Add their heat capacities.', example: 'Water that costs 1050 J a degree, in a mug that costs 270 J: 1320 J a degree together.', cards: [
    { id: 'sum', ask: 'A pan needs 300 J for one degree, and the water in it 2000 J. How many joules does one degree cost for both?', answer: 2300, unit: 'J', tolerance: 0 },
  ] },
  { id: 'meeting', step: 'meet', term: 'Where two things settle', means: 'The extra of the hot one, in joules, is shared by both. Divide it by what one degree costs for both, and add that to the cold temperature.', example: 'A block worth 630 J a degree is 70 degrees hotter than water worth 1470 J: 44,100 ÷ 2100 = 21 degrees up.', cards: [
    { id: 'pulls', ask: 'Hot metal goes into cold water. The result is nearer to one of the two. Is that the one with more grams, or the one with the bigger heat capacity?', accept: ['bigger heat capacity', 'heat capacity', 'one with the bigger heat capacity', 'larger heat capacity'], answer: 'the one with the bigger heat capacity' },
  ] },
  { id: 'mixmethod', step: 'unknown', term: 'Measuring with water', means: 'Drop the hot thing into cold water. What the water got, the thing gave. Divide that by its grams and by the degrees it dropped.', example: 'The water got 10,080 J from 300 g that dropped 74 degrees: 10,080 ÷ 22,200 = 0.45 J.', cards: [
    { id: 'gave', ask: 'Hot metal goes into water in a foam cup, and the water gets 5000 J. How many joules did the metal give?', answer: 5000, unit: 'J', tolerance: 0 },
    { id: 'low', ask: 'The metal cools in the air on its way to the cup. Does your number for its specific heat come out too high or too low?', accept: ['too low', 'low', 'lower'], answer: 'too low' },
  ] },
  ...MODEL_GLOSSARY,
]

/** The words that help with each kind of problem, linked from the problem set. */
export const HELP = {
  compare: ['specificheat'], specific: ['specificheat', 'gramdegree'], needs: ['warmrule', 'change'], climb: ['warmrule', 'heatcapacity'],
  atoms: ['atom'], lighter: ['atom'], object: ['heatcapacity', 'specificheat'], together: ['addup', 'heatcapacity'], meet: ['meeting', 'addup'], nearer: ['meeting'],
  find: ['mixmethod', 'waterrule'], careful: ['mixmethod'], got: ['waterrule'], shift: ['mixmethod', 'average'], straight: ['slope', 'extrapolation'], bend: ['bending', 'extrapolation'],
  totalmiss: ['totalmiss', 'residual'], valley: ['parameter', 'totalmiss'], peratom: ['atomrule', 'atom'], breaks: ['atomrule', 'extrapolation'],
}
