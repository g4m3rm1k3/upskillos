import { line } from './deriveKit.js'

export const DERIVE = {
  shrink: { term: 'limit', intro: 'A cup would lose all of its gap in one big step. Do it in 4 steps instead. "All of it" is the number 1.', lines: [
    line('What share does one step take?', '÷', [
      ['all of it, as a number', 1, 'This is what a single big step would take.'],
      ['the number of steps', 4, 'Each step is only a quarter as long.'],
    ], 0.25, '', 'A quarter of what is there.'),
    line('What share does one step keep?', '−', [
      ['all of it', 1, 'What was there before the step.'],
      ['the share that goes', 0.25, 'What you just found.'],
    ], 0.75, '', 'So multiply by 0.75 for each step.'),
    line('What is left after two steps?', '×', [
      ['what the first step keeps', 0.75, 'After one step.'],
      ['what the second step keeps', 0.75, 'It keeps the same share, of less.'],
    ], 0.5625, '', 'That\'s 0.75². Two more steps to go.'),
    line('And after four?', '×', [
      ['what two steps leave', 0.5625, 'What you just found.'],
      ['what two more steps leave', 0.5625, 'Four steps are two steps, twice.'],
    ], 0.316, '', 'The 0.316 from the table. With one step it was 0, and with endlessly many it\'s 0.3679.'),
  ] },
  halves: { term: 'halvedmiss', intro: 'With 10 steps the answer is 0.3487, and with 20 steps it is 0.3585. You don\'t know the true one.', lines: [
    line('How far did the answer move?', '−', [
      ['the answer with 20 steps', 0.3585, 'The better one.'],
      ['the answer with 10 steps', 0.3487, 'The rougher one.'],
    ], 0.0098, '', 'The miss was cut in half on the way. So this is one half of it.'),
    line('Go the other half too. Where do you arrive?', '+', [
      ['the answer with 20 steps', 0.3585, 'We go on from the better one.'],
      ['the distance it moved', 0.0098, 'As much is still to come.'],
    ], 0.3683, '', 'The truth is 0.3679. You\'re off by 0.0004, and with 20 steps alone it was 0.0094.'),
  ] },
  enumber: { term: 'eulernumber', intro: 'e is 2.718, and the gap is 60 degrees. In 50 minutes, the cup is divided by e once.', lines: [
    line('What part is left after 50 minutes?', '÷', [
      ['all of it, as a number', 1, 'This is e⁰, before anything has happened.'],
      ['the number e', 2.718, 'A minus in the exponent means: divide.'],
    ], 0.368, '', 'That\'s e⁻¹.'),
    line('And after 100 minutes?', '×', [
      ['what the first 50 minutes leave', 0.368, 'What you just found.'],
      ['what the next 50 minutes leave', 0.368, 'The same share, of less.'],
    ], 0.135, '', 'That\'s e⁻². The exponents add up: −1 and −1.'),
    line('How many degrees of gap is that?', '×', [
      ['the first gap, in degrees', 60, 'From 80 °C down to the room.'],
      ['the part that is left', 0.135, 'What you just found.'],
    ], 8.1, 'degrees', 'So after 100 minutes the tea is only 8 degrees above the room.'),
  ] },
  formula: { term: 'exponential', intro: 'Tea at 80 °C, a room at 20 °C, a rate of 0.02 a minute. We look 25 minutes ahead. The first gap is 60 degrees.', lines: [
    line('What goes into the exponent?', '×', [
      ['the cooling rate', 0.02, 'The share that goes in each minute.'],
      ['the time, in minutes', 25, 'Both have to use the same unit of time.'],
    ], 0.5, '', 'With a minus sign, because it shrinks: e^(−0.5) = 0.607.'),
    line('What gap is left?', '×', [
      ['the first gap, in degrees', 60, 'At time 0, all of it is there.'],
      ['e^(−0.5)', 0.607, 'Python worked this one out for us.'],
    ], 36.4, 'degrees', 'A bit more than half.'),
    line('How warm is the tea?', '+', [
      ['the temperature of the room, in °C', 20, 'The gap is counted from here.'],
      ['the gap that is left', 36.4, 'What you just found.'],
    ], 56.4, '°C', 'In one jump, and without any step at all.'),
  ] },
  now: { term: 'derivative', intro: 'The tea is at 80 °C. A tenth of a minute later, 0.1 minutes, it is at 79.88 °C. The first gap is 60 degrees, and the rate is 0.02.', lines: [
    line('How far did it drop?', '−', [
      ['the temperature before, in °C', 80, 'At the moment we ask about.'],
      ['the temperature a little later, in °C', 79.88, 'Only 6 seconds have gone by.'],
    ], 0.12, 'degrees', 'A tiny drop.'),
    line('How fast is that, for each minute?', '÷', [
      ['the degrees it dropped', 0.12, 'A tiny number.'],
      ['the time it took, in minutes', 0.1, 'Divided by another tiny number.'],
    ], 1.2, 'degrees a minute', 'And that isn\'t tiny at all.'),
    line('What does the rule say?', '×', [
      ['the gap, in degrees', 60, 'At that moment.'],
      ['the cooling rate', 0.02, 'The share for each minute.'],
    ], 1.2, 'degrees a minute', 'The same. (With more digits it was 1.1988, and it settles on 1.2 when the time gets shorter.)'),
  ] },
  law: { term: 'timeconstant', intro: 'The cooling rate is 0.02 a minute, the first gap is 60 degrees, and the room is at 20 °C. After one time constant, 0.368 of the gap is left.', lines: [
    line('How long is the time constant?', '÷', [
      ['all of the gap, as a number', 1, 'How long would it take to lose all of it, at the first speed?'],
      ['the share that goes in a minute', 0.02, 'At the first speed.'],
    ], 50, 'minutes', 'It doesn\'t depend on the gap.'),
    line('What gap is left after that?', '×', [
      ['the first gap, in degrees', 60, 'What we begin with.'],
      ['the part that is left after one time constant', 0.368, 'This is e⁻¹, for every cup there is.'],
    ], 22.1, 'degrees', 'Not 0, because it got slower on the way.'),
    line('How warm is the tea then?', '+', [
      ['the temperature of the room, in °C', 20, 'The gap is counted from here.'],
      ['the gap that is left', 22.1, 'What you just found.'],
    ], 42.1, '°C', 'After 50 minutes.'),
  ] },
}
