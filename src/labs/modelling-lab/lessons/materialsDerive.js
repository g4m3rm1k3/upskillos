import { line } from './deriveKit.js'

export const DERIVE = {
  same: { term: 'specificheat', intro: '200 g of iron take 900 J to get 10 degrees warmer. What does one gram cost for one degree?', lines: [
    line('How many gram-degrees is that?', '×', [
      ['the grams of iron', 200, 'Each of these grams was warmed.'],
      ['the degrees it got warmer', 10, 'And each climbed this far.'],
    ], 2000, 'gram-degrees', '2000 times "one gram, one degree".'),
    line('What does each of them cost?', '÷', [
      ['the joules that went in', 900, 'This paid for all of them.'],
      ['the gram-degrees', 2000, 'Dividing shares the joules out, so we get the price of one.'],
    ], 0.45, 'J', '0.45 J for one gram and one degree. That\'s the specific heat of iron. Water\'s is 4.2, more than nine times as much.'),
  ] },
  rule: { term: 'warmrule', intro: 'An iron pan of 800 g goes from 20 °C to 170 °C. Iron costs 0.45 J for a gram and a degree.', lines: [
    line('How far does it climb?', '−', [
      ['where it ends, in °C', 170, 'The top of the climb.'],
      ['where it starts, in °C', 20, 'These degrees it has already.'],
    ], 150, 'degrees', 'Every gram climbs 150 degrees.'),
    line('How many gram-degrees is that?', '×', [
      ['the grams of the pan', 800, 'All of the pan gets hot.'],
      ['the degrees each gram climbs', 150, 'What you just found.'],
    ], 120000, 'gram-degrees', 'Up to here it\'s the same as for water.'),
    line('What do they cost?', '×', [
      ['the gram-degrees', 120000, 'What we have to pay for.'],
      ['the joules for one gram and one degree of iron', 0.45, 'Here is the only difference: the price of iron, and not of water.'],
    ], 54000, 'J', '54,000 J, or 54 kJ. The same grams of water would cost more than 9 times as much.'),
  ] },
  why: { term: 'atom', intro: 'If every atom wants the same heat, what should a gram of lead need? Aluminium atoms weigh 27 and lead atoms 207. Aluminium needs 0.9 J.', lines: [
    line('How many times as heavy is a lead atom?', '÷', [
      ['the weight of a lead atom', 207, 'The heavy one.'],
      ['the weight of an aluminium atom', 27, 'Dividing asks how many of these are as heavy as one lead atom.'],
    ], 7.67, 'times', 'So a gram of lead has 7.67 times fewer atoms than a gram of aluminium.'),
    line('So what should a gram of lead need?', '÷', [
      ['what a gram of aluminium needs, in J', 0.9, 'This is for a gram with many atoms in it.'],
      ['how many times fewer atoms there are in lead', 7.67, 'Fewer atoms, each wanting the same: so this many times less heat.'],
    ], 0.117, 'J', 'About 0.12 J, and measured is 0.13. The guess about atoms is nearly right.'),
  ] },
  capacity: { term: 'heatcapacity', intro: 'The mug of lesson 2 weighs 300 g, and china costs 0.9 J for a gram and a degree. The mug went from 20 °C to 37.8 °C.', lines: [
    line('What does one degree cost for the whole mug?', '×', [
      ['the grams of the mug', 300, 'All of the china gets warm.'],
      ['the joules for one gram and one degree of china', 0.9, 'The price of the material.'],
    ], 270, 'J', '270 J for each degree. That\'s the heat capacity of the mug.'),
    line('How far did the mug climb?', '−', [
      ['where it ended, in °C', 37.8, 'As warm as the water in it.'],
      ['where it started, in °C', 20, 'As cold as the water that was in it before.'],
    ], 17.8, 'degrees', 'The mug climbed 17.8 degrees.'),
    line('How much heat did it take?', '×', [
      ['the degrees it climbed', 17.8, 'Each one has to be paid for.'],
      ['the joules for each degree', 270, 'The heat capacity you found.'],
    ], 4806, 'J', '4806 J. In lesson 2 about 4600 J were missing. Now you know who had them.'),
  ] },
  meet: { term: 'meeting', intro: 'A 700 g block of aluminium at 90 °C goes into 350 g of water at 20 °C. Aluminium costs 0.9 J, water 4.2 J.', lines: [
    line('What does one degree cost for the block?', '×', [
      ['the grams of aluminium', 700, 'The whole block.'],
      ['its joules for one gram and one degree', 0.9, 'The price of aluminium.'],
    ], 630, 'J', 'The heat capacity of the block is 630 J a degree.'),
    line('What does one degree cost for the water?', '×', [
      ['the grams of water', 350, 'Only half as many as the block has.'],
      ['its joules for one gram and one degree', 4.2, 'But each costs far more.'],
    ], 1470, 'J', '1470 J a degree. More than the block, although there\'s less of it.'),
    line('How much hotter is the block?', '−', [
      ['the block, in °C', 90, 'This one will give.'],
      ['the water, in °C', 20, 'We pretend that everything starts here.'],
    ], 70, 'degrees', 'The block has 70 degrees to spare.'),
    line('How many joules is that extra?', '×', [
      ['the degrees to spare', 70, 'What you just found.'],
      ['what one degree is worth in the block, in J', 630, 'The block gives this much for every degree.'],
    ], 44100, 'J', '44,100 J, waiting to be shared.'),
    line('What does one degree cost for both together?', '+', [
      ['the block, in J', 630, 'It keeps some of the extra for itself.'],
      ['the water, in J', 1470, 'And it gets the rest.'],
    ], 2100, 'J', 'In the end they climb together, as one thing.'),
    line('How many degrees does everybody get?', '÷', [
      ['the extra, in J', 44100, 'What we share out.'],
      ['what one degree costs for both, in J', 2100, 'Dividing asks how many degrees we can pay for.'],
    ], 21, 'degrees', 'Everybody goes up by 21 degrees.'),
    line('Where does it settle?', '+', [
      ['the temperature we pretended to start from, in °C', 20, 'Everybody has at least this.'],
      ['the degrees everybody gets', 21, 'And this on top.'],
    ], 41, '°C', '41 °C. Nearer to the water, because the water has the bigger heat capacity.'),
  ] },
  unknown: { term: 'mixmethod', intro: 'A 300 g piece of metal at 100 °C goes into 400 g of water at 20 °C, and settles at 26 °C. What metal is it?', lines: [
    line('How far did the water climb?', '−', [
      ['where it settled, in °C', 26, 'Read off the thermometer.'],
      ['where the water started, in °C', 20, 'Read off before.'],
    ], 6, 'degrees', 'The water climbed 6 degrees.'),
    line('What does one degree cost for this water?', '×', [
      ['the grams of water', 400, 'Weighed before.'],
      ['the joules for one gram and one degree of water', 4.2, 'You measured this yourself in lesson 2.'],
    ], 1680, 'J', '1680 J a degree.'),
    line('How much heat did the water get?', '×', [
      ['the degrees it climbed', 6, 'What you found first.'],
      ['the joules for each degree', 1680, 'What you just found.'],
    ], 10080, 'J', '10,080 J, and all of it came out of the metal.'),
    line('How far did the metal drop?', '−', [
      ['where it started, in °C', 100, 'It came out of boiling water.'],
      ['where it settled, in °C', 26, 'At the end it\'s as warm as the water.'],
    ], 74, 'degrees', 'The metal dropped 74 degrees.'),
    line('How many gram-degrees is that?', '×', [
      ['the grams of metal', 300, 'Weighed before.'],
      ['the degrees each dropped', 74, 'What you just found.'],
    ], 22200, 'gram-degrees', 'These paid for the water\'s climb.'),
    line('What was each of them worth?', '÷', [
      ['the heat it gave, in J', 10080, 'The same joules that the water got.'],
      ['the gram-degrees', 22200, 'Share the joules out over them.'],
    ], 0.454, 'J', 'About 0.45 J for one gram and one degree. That\'s iron.'),
  ] },
}
