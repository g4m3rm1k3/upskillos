// The words of lesson 1. `step` is where the word is taught; review.test.jsx checks that no entry
// or card uses a word from a later step. `cards` are the recall questions about it: you type the
// answer from memory, so `accept` lists the ways people write it.
import { MODEL_GLOSSARY } from './temperatureModel.js'

export const GLOSSARY = [
  { id: 'temperature', step: 'feel', term: 'Temperature', means: 'The number a thermometer gives for how hot or cold something is. It is the same whoever measures it.', example: 'Two people disagree about a bath. The thermometer doesn\'t.', cards: [
    { id: 'number', ask: 'What do we call the number that a thermometer gives?', accept: ['temperature'] },
    { id: 'skin', ask: 'Your skin doesn\'t tell you the temperature of water. What does it compare the water with?', accept: ['itself', 'skin', 'my skin', 'your skin', 'its own temperature', 'own temperature', 'your own skin', 'my own skin'], answer: 'itself (your own skin)' },
  ] },
  { id: 'settle', step: 'settle', term: 'Settled', means: 'Two things that touch have settled when they\'ve reached the same temperature and stopped changing.', example: 'A thermometer in soup reads 45, 58, 64, 66, 66, 66. From the first 66 on, it has settled.', cards: [
    { id: 'word', ask: 'Two things touched until they had the same temperature and stopped changing. What one word do we use for that?', accept: ['settled', 'settle', 'settling', 'they settled', 'they have settled'], answer: 'settled' },
    { id: 'own', ask: 'A thermometer only ever shows the temperature of one thing. Which thing?', accept: ['itself', 'its own', 'own', 'its own temperature', 'thermometer', 'thermometer itself'], answer: 'itself' },
  ] },
  { id: 'degree', step: 'settle', term: 'Degree', means: 'One step on a temperature scale. More degrees means hotter.', example: 'From 20 degrees to 23 degrees is three steps hotter.', cards: [] },
  { id: 'celsius', step: 'scale', term: 'Celsius (°C)', means: 'The scale with melting ice at 0 and boiling water at 100, at sea level, and 100 equal steps between them.', example: 'A comfortable room is about 20 °C.', cards: [
    { id: 'boil', ask: 'At what temperature in °C does pure water boil at sea level?', answer: 100, unit: '°C', tolerance: 0 },
    { id: 'name', ask: 'Which scale puts melting ice at 0 and boiling water at 100?', accept: ['celsius', 'c'], answer: 'Celsius' },
  ] },
  { id: 'icepoint', step: 'scale', term: 'Melting ice, the 0 mark', means: 'Ice and pure water that are well mixed and have settled are at 0 °C. Ice that floats in a warm drink doesn\'t keep the whole drink at 0.', example: 'Pack a cup with crushed ice, add a little water, stir and wait.', cards: [
    { id: 'mix', ask: 'Ice and water are at 0 °C when two things are true. One is that they have settled. What must you have done with them so that all of the water is near some ice?', accept: ['mixed', 'mix', 'stirred', 'stir', 'mixed them', 'stirred them', 'mixed them well', 'well mixed', 'mix them', 'stir them'], answer: 'mixed (stirred) them well' },
  ] },
  { id: 'fahrenheit', step: 'fahrenheit', term: 'Fahrenheit (°F)', means: 'A scale with melting ice at 32 and boiling water at 212, so 180 steps between them. One Celsius step is 180 ÷ 100 = 1.8 Fahrenheit steps.', example: '25 °C: 25 × 1.8 = 45 steps above ice, and 32 + 45 = 77 °F.', cards: [
    { id: 'ice', ask: 'What number does melting ice have on the Fahrenheit scale?', answer: 32, unit: '°F', tolerance: 0 },
    { id: 'boil', ask: 'What number does boiling water have on the Fahrenheit scale?', answer: 212, unit: '°F', tolerance: 0 },
    { id: 'step', ask: 'How many Fahrenheit steps make one Celsius step?', answer: 1.8, unit: 'steps', tolerance: 0 },
  ] },
  { id: 'change', step: 'difference', term: 'Change in temperature', means: 'How many steps lie between two temperatures. It doesn\'t matter where the scale starts counting, so converting a change has no 32 in it.', example: 'Warming by 10 °C is warming by 10 × 1.8 = 18 Fahrenheit degrees.', cards: [
    { id: 'drop', ask: 'You convert a *change* in temperature from Celsius to Fahrenheit. Which number, needed for an ordinary temperature, do you leave out?', answer: 32, unit: '', tolerance: 0 },
  ] },
  { id: 'particle', step: 'motion', term: 'Particle', means: 'One of the tiny pieces that everything is made of. Particles never stop moving: they fly about in a gas and shake in a solid.', example: 'The air in a room is particles flying about and hitting each other.', cards: [
    { id: 'word', ask: 'What do we call the tiny, always moving pieces that everything is made of?', accept: ['particles', 'particle'], answer: 'particles' },
  ] },
  { id: 'average', step: 'motion', term: 'Average', means: 'Add everything up, and divide by how many there are. Temperature goes with the average motion of the particles, not the total.', example: 'A cup poured from a bath has far fewer particles, but the same average motion. So it has the same temperature.', cards: [
    { id: 'which', ask: 'Does temperature go with the *total* motion of the particles or the *average* motion?', accept: ['average', 'average motion'], answer: 'average' },
  ] },
  { id: 'pressure', step: 'zero', term: 'Pressure', means: 'How hard something pushes on each patch of a surface. In a gas, the push comes from particles hitting the walls.', example: 'Cool a sealed bottle, and the particles hit the walls more gently. The pressure drops.', cards: [
    { id: 'cause', ask: 'A gas pushes on the walls of its bottle. What do we call how hard it pushes on each patch of wall?', accept: ['pressure'] },
  ] },
  { id: 'kpa', step: 'zero', term: 'kPa (kilopascal)', means: 'The unit we measure pressure in. The air around you has about 100 kPa.', example: 'A sealed bottle at 100 kPa pushes outward about as hard as the air outside pushes in.', cards: [
    { id: 'measures', ask: 'What do you measure in kPa?', accept: ['pressure', 'gas pressure', 'air pressure'], answer: 'pressure' },
    { id: 'air', ask: 'About how many kPa does the air around you have?', answer: 100, unit: 'kPa', tolerance: 5 },
  ] },
  { id: 'absolutezero', step: 'zero', term: 'Absolute zero', means: 'The coldest temperature there can be, where the motion of particles is as small as it can get. It is −273.15 °C, or about −273 °C.', example: 'The pressure lines of many different gases all point to it.', cards: [
    { id: 'name', ask: 'What is the coldest possible temperature called?', accept: ['absolute zero', 'absolute 0'], answer: 'absolute zero' },
    { id: 'number', ask: 'About how many °C is the coldest possible temperature?', answer: -273, unit: '°C', tolerance: 1, slips: [{ value: 273, say: 'The size is right. But is it above or below melting ice?' }] },
  ] },
  { id: 'kelvin', step: 'kelvin', term: 'Kelvin (K)', means: 'The scale that starts at absolute zero. Its steps are the same size as Celsius degrees, so K = °C + 273.', example: '20 °C is 293 K.', cards: [
    { id: 'name', ask: 'Which scale has its 0 at absolute zero?', accept: ['kelvin', 'k', 'kelvins'], answer: 'kelvin' },
    { id: 'add', ask: 'What do you add to a Celsius temperature to get kelvins? (The rounded number.)', answer: 273, unit: '', tolerance: 0.2 },
  ] },
  { id: 'twice', step: 'twice', term: '"Twice as hot"', means: '"How many times" only means something on a scale where zero means none. So change both temperatures to kelvin first, and then divide.', example: 'From 27 °C to 327 °C is 300 K to 600 K: twice.', cards: [
    { id: 'scale', ask: 'Someone asks how many *times* as hot something is. Which scale must you change to first?', accept: ['kelvin', 'k', 'kelvins', 'kelvin scale'], answer: 'kelvin' },
  ] },
  ...MODEL_GLOSSARY,
]

/** The words that help with each kind of problem, linked from the problem set. */
export const HELP = {
  feel: ['temperature'], settle: ['settle'], scaleRead: ['celsius', 'icepoint'], scaleLength: ['celsius', 'icepoint'],
  toF: ['fahrenheit'], toC: ['fahrenheit'], difference: ['change'], motion: ['particle', 'average'], gas: ['pressure', 'kpa'],
  toK: ['kelvin'], fromK: ['kelvin'], ratio: ['twice', 'kelvin'], axes: ['graph', 'axis'], slope: ['slope'], start: ['startingvalue', 'slope'],
  predict: ['prediction', 'model'], miss: ['residual'], backwards: ['model', 'slope'], limits: ['extrapolation', 'residual'],
}
