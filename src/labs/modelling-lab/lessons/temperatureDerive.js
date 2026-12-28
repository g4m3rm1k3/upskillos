import { MODEL_DERIVE } from './temperatureModel.js'

// "Now you do it": the calculation the learner has just read, built again one value at a time.
// A line is a single operation, never two at once:
//   goal    what this line is for
//   parts   the numbers to type, in order: [what to type, the number, why it's this one]
//   op      the sign between them
//   result  what comes out, and `because` says what it means
// `term` is the glossary entry that shows the finished working.
const line = (goal, op, parts, result, unit, because) => ({ goal, op, parts, result, unit, because })

export const DERIVE = {
  ...MODEL_DERIVE,
  scale: { term: 'celsius', intro: 'The column stands at 90 mm. We want the temperature.', lines: [
    line('How far does the column climb from ice to boiling?', '−', [
      ['the boiling mark, in mm', 240, 'This is the top of the climb.'],
      ['the ice mark, in mm', 40, 'This is the bottom. Taking it away leaves only the climb itself.'],
    ], 200, 'mm', 'The column grows 200 mm between ice and boiling water.'),
    line('How many mm is one degree?', '÷', [
      ['the whole climb, in mm', 200, 'This is what you just found. We\'re going to cut it into equal pieces.'],
      ['the number of degrees between ice and boiling', 100, 'People agreed on 100, so we cut the climb into 100 pieces.'],
    ], 2, 'mm', 'Every degree makes the column 2 mm longer.'),
    line('How far above the ice mark is the column now?', '−', [
      ['where the column stands now, in mm', 90, 'This is the reading we want to understand.'],
      ['the ice mark, in mm', 40, 'These 40 mm were there already at 0 °C, so they don\'t count.'],
    ], 50, 'mm', 'The column has grown 50 mm since the ice mark.'),
    line('How many degrees is that?', '÷', [
      ['how far it is above the ice mark, in mm', 50, 'This is the growth we have to explain.'],
      ['the mm in one degree', 2, 'Dividing by 2 asks how many 2 mm pieces fit into the 50 mm.'],
    ], 25, '°C', '25 pieces fit, so it\'s 25 degrees above melting ice: 25 °C.'),
  ] },
  fahrenheit: { term: 'fahrenheit', intro: 'We\'ll turn 25 °C into °F, and then go back.', lines: [
    line('How many Fahrenheit steps are there from ice to boiling?', '−', [
      ['the boiling point of water in °F', 212, 'The top of the climb on this scale.'],
      ['melting ice in °F', 32, 'The bottom. This scale doesn\'t start at 0 there.'],
    ], 180, 'steps', '180 Fahrenheit steps cover the whole climb.'),
    line('How many Fahrenheit steps go into one Celsius step?', '÷', [
      ['the Fahrenheit steps in the climb', 180, 'The same climb, counted in small steps.'],
      ['the Celsius steps in the same climb', 100, 'Counted in big steps. So we share the 180 small ones out over 100 big ones.'],
    ], 1.8, 'steps', 'Each Celsius step is as big as 1.8 Fahrenheit steps.'),
    line('How far above ice is 25 °C, in Fahrenheit steps?', '×', [
      ['the temperature in °C', 25, 'Celsius starts at ice, so this is 25 Celsius steps above ice.'],
      ['the Fahrenheit steps in one Celsius step', 1.8, 'Each of those 25 steps is worth 1.8.'],
    ], 45, 'steps', 'It is 45 Fahrenheit steps above ice.'),
    line('Which number on the Fahrenheit scale is that?', '+', [
      ['melting ice in °F', 32, 'We start at ice, and ice has this number.'],
      ['the steps above ice', 45, 'And we climb this many steps from there.'],
    ], 77, '°F', '25 °C is 77 °F.'),
    line('Now go back. How far above ice is 77 °F?', '−', [
      ['the temperature in °F', 77, 'This is where we are.'],
      ['melting ice in °F', 32, 'Adding this was the last thing we did, so it\'s the first thing we undo.'],
    ], 45, 'steps', '45 Fahrenheit steps above ice, as before.'),
    line('How many Celsius steps is that?', '÷', [
      ['the Fahrenheit steps above ice', 45, 'These are small steps.'],
      ['the Fahrenheit steps in one Celsius step', 1.8, 'We multiplied by this on the way there, so we divide on the way back.'],
    ], 25, '°C', 'Back at 25 °C, where you started.'),
  ] },
  difference: { term: 'change', intro: 'A pan warms from 20 °C to 30 °C. Watch what happens to the 32.', lines: [
    line('Turn 20 °C into Fahrenheit steps above ice.', '×', [
      ['the first temperature in °C', 20, 'The pan starts here.'],
      ['the Fahrenheit steps in one Celsius step', 1.8, 'This makes big steps into small ones.'],
    ], 36, 'steps', '36 steps above ice.'),
    line('Which number is that on the Fahrenheit scale?', '+', [
      ['the steps above ice', 36, 'What you just found.'],
      ['melting ice in °F', 32, 'Here comes the 32, the first time.'],
    ], 68, '°F', 'The pan starts at 68 °F.'),
    line('Turn 30 °C into Fahrenheit steps above ice.', '×', [
      ['the second temperature in °C', 30, 'The pan ends here.'],
      ['the Fahrenheit steps in one Celsius step', 1.8, 'The same step size as before.'],
    ], 54, 'steps', '54 steps above ice.'),
    line('Which number is that on the Fahrenheit scale?', '+', [
      ['the steps above ice', 54, 'What you just found.'],
      ['melting ice in °F', 32, 'And the 32 again. Now it\'s in both temperatures.'],
    ], 86, '°F', 'The pan ends at 86 °F.'),
    line('How much did the pan warm up?', '−', [
      ['the end, in °F', 86, 'There is a 32 inside this number.'],
      ['the start, in °F', 68, 'There is a 32 inside this one too, so subtracting takes it out again.'],
    ], 18, 'Fahrenheit degrees', 'The pan warmed by 18 Fahrenheit degrees.'),
    line('Now the short way, with only the size of the steps.', '×', [
      ['the change in °C', 10, 'From 20 to 30 is 10 Celsius steps.'],
      ['the Fahrenheit steps in one Celsius step', 1.8, 'No 32 this time, because it cancelled out anyway.'],
    ], 18, 'Fahrenheit degrees', 'The same 18. That\'s why a change needs no 32.'),
  ] },
  motion: { term: 'average', intro: 'Pretend a bath has only four particles, and each has a number for how hard it moves: 3, 5, 7 and 9. A cup takes out the 5 and the 7.', lines: [
    line('How much motion is in the bath altogether?', '+', [
      ['the first particle', 3, 'A slow one.'], ['the second particle', 5, 'A bit faster.'], ['the third particle', 7, 'Faster again.'], ['the fourth particle', 9, 'The fastest. That\'s all of them.'],
    ], 24, '', 'The bath\'s total is 24.'),
    line('What is the average in the bath?', '÷', [
      ['the bath\'s total', 24, 'All the motion there is.'], ['how many particles are in the bath', 4, 'We share it out equally over all four.'],
    ], 6, '', 'On average, a particle in the bath moves with 6.'),
    line('How much motion is in the cup altogether?', '+', [
      ['the first particle in the cup', 5, 'It came out of the bath and moves as it did there.'], ['the second particle in the cup', 7, 'So does this one.'],
    ], 12, '', 'The cup\'s total is 12, only half of the bath\'s.'),
    line('What is the average in the cup?', '÷', [
      ['the cup\'s total', 12, 'Less motion in total.'], ['how many particles are in the cup', 2, 'But it\'s shared by fewer particles.'],
    ], 6, '', 'The average is 6 again. Same average, same temperature.'),
  ] },
  zero: { term: 'absolutezero', intro: 'We\'ll use the two measurements of the bottle to find out how cold it could get.', lines: [
    line('How much pressure was lost by cooling from 100 °C to 0 °C?', '−', [
      ['the pressure at 100 °C, in kPa', 136.6, 'This is before cooling. The particles hit the walls hard.'],
      ['the pressure at 0 °C, in kPa', 100, 'This is what\'s left after cooling. Taking it away leaves what was lost.'],
    ], 36.6, 'kPa', 'Cooling by 100 degrees took away 36.6 kPa.'),
    line('How much is lost for each degree?', '÷', [
      ['what was lost, in kPa', 36.6, 'This is the loss over the whole way down.'],
      ['how many degrees it was cooled', 100, 'From 100 °C to 0 °C is 100 degrees, so we share the loss over 100.'],
    ], 0.366, 'kPa', 'Each degree of cooling takes away 0.366 kPa.'),
    line('How much more is lost on the way to −50 °C?', '×', [
      ['how many degrees below 0 °C that is', 50, 'We keep cooling, 50 degrees further.'],
      ['the loss for each degree, in kPa', 0.366, 'Each of those 50 degrees takes away this much.'],
    ], 18.3, 'kPa', 'Another 18.3 kPa is gone.'),
    line('How much pressure is left at −50 °C?', '−', [
      ['the pressure at 0 °C, in kPa', 100, 'We counted the 50 degrees down from 0 °C, so we start from the pressure there.'],
      ['the loss on the way to −50 °C, in kPa', 18.3, 'What you just found.'],
    ], 81.7, 'kPa', 'At −50 °C, 81.7 kPa is left.'),
    line('And after how many degrees is there nothing left?', '÷', [
      ['the pressure at 0 °C, in kPa', 100, 'This is all the pressure there is to lose.'],
      ['the loss for each degree, in kPa', 0.366, 'Dividing asks how many times we can take this away before nothing is left.'],
    ], 273.2, 'degrees', 'About 273 degrees below 0 °C the push runs out. That\'s absolute zero, and you just found it.'),
  ] },
  kelvin: { term: 'kelvin', intro: 'Absolute zero is 273 steps below melting ice. We\'ll use that in both directions.', lines: [
    line('A room is at 20 °C. How far is that above absolute zero?', '+', [
      ['the temperature in °C', 20, 'These are the steps above ice.'],
      ['the steps from absolute zero up to ice', 273, 'And these are the steps below ice. Together they reach all the way down.'],
    ], 293, 'K', 'The room is at 293 K.'),
    line('Your body is at 310 K. How far is that above ice?', '−', [
      ['the temperature in K', 310, 'Counted from absolute zero.'],
      ['the steps from absolute zero up to ice', 273, 'Celsius doesn\'t count these, so we take them off.'],
    ], 37, '°C', 'Your body is at 37 °C.'),
    line('Something cold is at 250 K. What is that in °C?', '−', [
      ['the temperature in K', 250, 'Counted from absolute zero. It\'s less than 273, so it doesn\'t reach up to ice.'],
      ['the steps from absolute zero up to ice', 273, 'More than we have, so we\'ll end up below zero.'],
    ], -23, '°C', '−23 °C, which is 23 steps colder than ice.'),
  ] },
  twice: { term: 'twice', intro: 'Is 40 °C twice as hot as 20 °C? We need a scale where zero means none, and that\'s kelvin.', lines: [
    line('What is 20 °C in kelvin?', '+', [
      ['the cooler temperature in °C', 20, 'The steps above ice.'], ['the steps from absolute zero up to ice', 273, 'The part Celsius leaves out.'],
    ], 293, 'K', 'The cooler one is at 293 K.'),
    line('What is 40 °C in kelvin?', '+', [
      ['the hotter temperature in °C', 40, 'The steps above ice.'], ['the steps from absolute zero up to ice', 273, 'The same missing part again.'],
    ], 313, 'K', 'The hotter one is at 313 K.'),
    line('How many times the cooler one is the hotter one?', '÷', [
      ['the hotter one, in K', 313, 'The one we\'re asking about.'], ['the cooler one, in K', 293, 'The one we compare it with, so we divide by it.'],
    ], 1.07, 'times', 'Only 1.07 times. So 40 °C is nowhere near twice as hot.'),
  ] },
}

/** "136.6 − 100 = 36.6 kPa" */
export const sentence = ({ parts, op, result, unit }) => `${parts.map(([, number]) => number).join(` ${op} `)} = ${result} ${unit}`.trim().replace('= -', '= −')
