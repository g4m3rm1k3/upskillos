import { line } from './deriveKit.js'

export const DERIVE = {
  onestep: { term: 'oneminute', intro: 'A cup of tea is at 80 °C, in a room at 20 °C. It loses 0.5 W for each degree of gap, and one degree of it is worth 1000 J.', lines: [
    line('How big is the gap?', '−', [
      ['the temperature of the tea now, in °C', 80, 'This is all we need to know about the tea.'],
      ['the temperature of the room, in °C', 20, 'Heat only flows because the two differ.'],
    ], 60, 'degrees', 'This is what pushes the heat out.'),
    line('How fast does heat leave?', '×', [
      ['the gap, in degrees', 60, 'Every degree pushes.'],
      ['the watts for each degree', 0.5, 'This belongs to the cup: its surface and its lid.'],
    ], 30, 'W', '30 J every second, for as long as the gap is 60 degrees.'),
    line('How much leaves in this minute?', '×', [
      ['the joules each second', 30, 'What you just found.'],
      ['the seconds in a minute', 60, 'We act as if the loss stayed the same for this one minute.'],
    ], 1800, 'J', 'So much heat goes into the room.'),
    line('How many degrees is that?', '÷', [
      ['the joules that left', 1800, 'What you just found.'],
      ['the joules that one degree is worth', 1000, 'This belongs to the cup too: how much tea there is, and the mug.'],
    ], 1.8, 'degrees', 'So far it drops.'),
    line('How warm is it then?', '−', [
      ['the temperature it had, in °C', 80, 'We began here.'],
      ['the degrees it dropped', 1.8, 'What you just found.'],
    ], 78.2, '°C', 'You\'ve looked one minute ahead.'),
  ] },
  again: { term: 'iteration', intro: 'The same cup, one minute later. It is at 78.2 °C now, in a room at 20 °C.', lines: [
    line('How big is the gap now?', '−', [
      ['the temperature it has now, in °C', 78.2, 'The result of the first minute is the start of the second.'],
      ['the temperature of the room, in °C', 20, 'The room hasn\'t changed.'],
    ], 58.2, 'degrees', 'A little less than the 60 from before.'),
    line('How fast does heat leave now?', '×', [
      ['the new gap, in degrees', 58.2, 'The new one, and not the old one.'],
      ['the watts for each degree', 0.5, 'It\'s still the same cup.'],
    ], 29.1, 'W', 'A little less than the 30 W from before.'),
    line('How much leaves in the second minute?', '×', [
      ['the joules each second', 29.1, 'What you just found.'],
      ['the seconds in a minute', 60, 'Again one minute.'],
    ], 1746, 'J', 'It was 1800 J in the first.'),
    line('How many degrees is that?', '÷', [
      ['the joules that left', 1746, 'What you just found.'],
      ['the joules that one degree is worth', 1000, 'There is as much tea as before.'],
    ], 1.746, 'degrees', 'Less than the 1.8 of the first minute. It cools more slowly already.'),
    line('How warm is it after two minutes?', '−', [
      ['the temperature at the start of this minute, in °C', 78.2, 'Not 80. That\'s gone.'],
      ['the degrees it dropped', 1.746, 'What you just found.'],
    ], 76.45, '°C', 'And this is the start of the third minute.'),
  ] },
  share: { term: 'coolingrate', intro: 'The cup loses 0.5 W for each degree of gap, and one degree of it is worth 1000 J.', lines: [
    line('How much does one degree of gap drive out in a minute?', '×', [
      ['the watts for each degree', 0.5, 'Joules each second, for one degree of gap.'],
      ['the seconds in a minute', 60, 'One round of our model is a minute.'],
    ], 30, 'J', 'For *one* degree of gap.'),
    line('How far does the tea drop for that?', '÷', [
      ['the joules for one degree of gap', 30, 'What you just found.'],
      ['the joules that one degree of tea is worth', 1000, 'It turns joules into degrees.'],
    ], 0.03, '', '3 out of every hundred: it loses 3% of its gap each minute.'),
    line('Try it on the first minute. How far does it drop?', '×', [
      ['the gap, in degrees', 60, 'From 80 °C down to the room.'],
      ['the share that goes in a minute', 0.03, 'What you just found.'],
    ], 1.8, 'degrees', 'The same 1.8 as with five sums, and now it took one.'),
  ] },
  keep: { term: 'exponent', intro: 'The tea begins with a gap of 60 degrees, and loses 0.03 of its gap each minute. The room is at 20 °C.', lines: [
    line('What share of the gap is kept?', '−', [
      ['all of it, as a number', 1, '100% is 1.'],
      ['the share that goes', 0.03, '3% is 0.03.'],
    ], 0.97, '', '97% stays, every minute.'),
    line('What gap is left after one minute?', '×', [
      ['the first gap, in degrees', 60, 'This is what we begin with.'],
      ['the share that is kept', 0.97, 'What you just found.'],
    ], 58.2, 'degrees', 'You had this number before, in a much longer way.'),
    line('And after two?', '×', [
      ['the gap after one minute', 58.2, 'What you just found.'],
      ['the share that is kept', 0.97, 'The same share again. So it\'s 60 × 0.97².'],
    ], 56.45, 'degrees', 'Every further minute is one more × 0.97.'),
    line('How warm is the tea?', '+', [
      ['the temperature of the room, in °C', 20, 'The gap is counted from here.'],
      ['the gap that is left', 56.45, 'What you just found.'],
    ], 76.45, '°C', 'The same as in the table. Two quite different ways of working, one answer.'),
  ] },
  halve: { term: 'halflife', intro: 'The gap is 60 degrees and halves every 23 minutes. The room is at 20 °C.', lines: [
    line('What gap is left after one half-life?', '÷', [
      ['the first gap, in degrees', 60, 'What we begin with.'],
      ['two, because half of it goes', 2, 'That\'s what a half-life means.'],
    ], 30, 'degrees', 'This took 23 minutes.'),
    line('And after another one?', '÷', [
      ['the gap that is left', 30, 'What you just found.'],
      ['two, because half of the *rest* goes', 2, 'Not the other 30! Then nothing would be left.'],
    ], 15, 'degrees', 'A quarter of the first gap.'),
    line('How much time has gone by?', '+', [
      ['the minutes of the first half-life', 23, 'From 60 to 30.'],
      ['the minutes of the second', 23, 'From 30 to 15. It takes just as long.'],
    ], 46, 'minutes', 'Two half-lives.'),
    line('How warm is the tea then?', '+', [
      ['the temperature of the room, in °C', 20, 'The gap is counted from here.'],
      ['the gap that is left', 15, 'What you found before.'],
    ], 35, '°C', 'You did that without a program.'),
  ] },
  cold: { term: 'towardsroom', intro: 'A drink at 4 °C stands in a room at 20 °C. Each minute it moves 0.05 of the gap towards the room.', lines: [
    line('How big is the gap?', '−', [
      ['the temperature of the room, in °C', 20, 'This time the room is the warmer one.'],
      ['the temperature of the drink, in °C', 4, 'Straight from the fridge.'],
    ], 16, 'degrees', 'So heat flows in.'),
    line('How far does it move in a minute?', '×', [
      ['the gap, in degrees', 16, 'What you just found.'],
      ['the share for one minute', 0.05, 'This is 5%.'],
    ], 0.8, 'degrees', 'Towards the room, as always.'),
    line('How warm is it then?', '+', [
      ['the temperature it had, in °C', 4, 'We began here.'],
      ['the degrees it moved', 0.8, 'It goes up, because the room is above it.'],
    ], 4.8, '°C', 'It\'s the same rule as for the tea, on the other side of the room.'),
  ] },
}
