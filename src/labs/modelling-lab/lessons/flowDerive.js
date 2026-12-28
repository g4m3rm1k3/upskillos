import { line } from './deriveKit.js'

export const DERIVE = {
  rate: { term: 'heatflow', intro: 'A cup with 200 g of water cools by 2 degrees in 60 seconds. Water costs 4.2 J for a gram and a degree.', lines: [
    line('What is one degree worth?', '×', [
      ['the grams of water', 200, 'All of it cools.'],
      ['the joules for one gram and one degree', 4.2, 'Cooling gives back what warming took.'],
    ], 840, 'J', 'Each degree it drops means 840 J have left.'),
    line('How much heat has left?', '×', [
      ['the degrees it dropped', 2, 'Read off the thermometer.'],
      ['the joules for each degree', 840, 'What you just found.'],
    ], 1680, 'J', '1680 J are in the room now.'),
    line('How much is that each second?', '÷', [
      ['the joules that left', 1680, 'All of them.'],
      ['the seconds it took', 60, 'Sharing them out over the seconds tells you how fast.'],
    ], 28, 'W', '28 J each second: a heat flow of 28 W.'),
  ] },
  gap: { term: 'gaprule', intro: 'A cup loses 30 W when it is 60 degrees hotter than the room. What does it lose at a gap of 40 degrees?', lines: [
    line('How many watts for one degree of gap?', '÷', [
      ['the watts it loses', 30, 'Measured at one gap.'],
      ['the gap, in degrees', 60, 'Every degree of gap pushes its share.'],
    ], 0.5, 'W', 'Half a watt for each degree of gap. That stays the same for this cup.'),
    line('And for the new gap?', '×', [
      ['the new gap, in degrees', 40, 'The tea is cooler now.'],
      ['the watts for each degree', 0.5, 'What you just found.'],
    ], 20, 'W', '20 W. It cools more slowly than before, only because it\'s less hot.'),
  ] },
  area: { term: 'arearule', intro: 'A closed can has 0.05 square metres of surface. It is 40 degrees hotter than the room, and the air is still.', lines: [
    line('How many watts for one degree of gap?', '×', [
      ['the watts for one square metre and one degree, in still air', 10, 'A rough number for quiet air.'],
      ['the area, in square metres', 0.05, 'The can has only a small part of a square metre.'],
    ], 0.5, 'W', 'Half a watt for each degree.'),
    line('And for the whole gap?', '×', [
      ['the watts for one degree', 0.5, 'What you just found.'],
      ['the gap, in degrees', 40, 'So many degrees are pushing.'],
    ], 20, 'W', 'The can loses 20 W.'),
  ] },
  wall: { term: 'conductivity', intro: 'A foam box has 0.5 square metres of wall, 0.02 m thick. The gap is 20 degrees, and foam has a conductivity of 0.04.', lines: [
    line('How much for one degree, if the wall were 1 m thick?', '×', [
      ['the conductivity of foam', 0.04, 'This is for one square metre.'],
      ['the area, in square metres', 0.5, 'The box has half of one.'],
    ], 0.02, 'W', 'Very little, because foam is a bad conductor.'),
    line('And for the whole gap?', '×', [
      ['the watts for one degree', 0.02, 'What you just found.'],
      ['the gap, in degrees', 20, 'So many degrees are pushing.'],
    ], 0.4, 'W', 'That would be a wall of 1 m.'),
    line('And for the real thickness?', '÷', [
      ['the watts through 1 m', 0.4, 'What you just found.'],
      ['the thickness, in metres', 0.02, 'A thin wall lets more through. Dividing by a small number gives a big one.'],
    ], 20, 'W', '20 W leak into the box.'),
  ] },
  row: { term: 'resistance', intro: 'To push 1 W through the foam takes 5 degrees, and 2 more to get it into the air. The gap is 35 degrees.', lines: [
    line('What does one watt need altogether?', '+', [
      ['the resistance of the foam', 5, 'The first hurdle.'],
      ['the resistance of the air', 2, 'The second hurdle, for the same watt.'],
    ], 7, 'degrees for each watt', 'In a row they add up, because the same heat has to pass both.'),
    line('How many watts can the gap push through?', '÷', [
      ['the gap, in degrees', 35, 'This is all the push there is.'],
      ['the degrees that each watt needs', 7, 'Dividing asks how many watts we can afford.'],
    ], 5, 'W', '5 W get through. Without the foam it would be 35 ÷ 2 = 17.5 W.'),
  ] },
  air: { term: 'steam', intro: 'An open mug loses 1 g of water each minute as steam, and each gram takes 2300 J with it.', lines: [
    line('How much is that each second?', '÷', [
      ['the joules that leave in a minute', 2300, 'One gram of steam carries them off.'],
      ['the seconds in a minute', 60, 'Watts count joules each second.'],
    ], 38.3, 'W', 'About 38 W, and it\'s only one gram.'),
    line('And with the outside of the mug, which loses 20 W?', '+', [
      ['the steam, in W', 38.3, 'Out through the top.'],
      ['the outside of the mug, in W', 20, 'Into the air and as invisible glow.'],
    ], 58.3, 'W', 'About 58 W in all, and two thirds of it is steam. That\'s the part a lid stops.'),
  ] },
}
