import { line } from './deriveKit.js'

export const DERIVE = {
  bath: { term: 'energy', intro: 'The bath and the cup are equally hot. How much more energy does the bath have?', lines: [
    line('How many cupfuls are there in the bath?', '÷', [
      ['the water in the bath, in g', 150000, 'This is all the water that has energy to add up.'],
      ['the water in the cup, in g', 200, 'Dividing asks how many cups fit into the bath.'],
    ], 750, 'cups', 'Every cupful is equally hot, so each has the same energy. The bath has 750 times as much as the cup.'),
  ] },
  joule: { term: 'joule', intro: 'Now Joule\'s own experiment, in round numbers. His weights were 26 kg together, they sank 1.6 m, and he let them sink 20 times. A kilogram is 10 apples.', lines: [
    line('How many apples are the weights worth?', '×', [
      ['the weights, in kg', 26, 'This is what sinks.'],
      ['the apples in one kilogram', 10, 'An apple is 100 g, so 10 of them make a kilogram.'],
    ], 260, 'apples', 'The weights are as heavy as 260 apples.'),
    line('How much energy does one fall give?', '×', [
      ['the apples', 260, 'Each of them comes down.'],
      ['how far they sink, in metres', 1.6, 'One apple, one metre is one joule. So count the metres for every apple.'],
    ], 416, 'J', 'One fall puts 416 J into the water.'),
    line('And 20 falls?', '×', [
      ['the energy of one fall, in J', 416, 'What you just found.'],
      ['the number of falls', 20, 'He wound the weights up again and again.'],
    ], 8320, 'J', '8320 J went into the water, and all it did was warm the 6 kg in his pot by about a third of a degree. That\'s why nobody had noticed before.'),
  ] },
  flow: { term: 'heat', intro: 'Tea gives off 900 J. A spoon gets 750 J of it. We check the books.', lines: [
    line('How much went somewhere else?', '−', [
      ['what the tea gave, in J', 900, 'This is all that left the tea. It can\'t vanish.'],
      ['what the spoon got, in J', 750, 'This part we can account for.'],
    ], 150, 'J', '150 J went into other things that are colder than the tea: the cup and the air.'),
  ] },
  watt: { term: 'watt', intro: 'A kettle of 2000 W runs for 3 minutes. How much energy is that? Then we go backwards with a small heater of 300 W.', lines: [
    line('How many seconds does it run?', '×', [
      ['the minutes', 3, 'This is the time on the clock.'],
      ['the seconds in one minute', 60, 'Watts count joules each second, so we need seconds.'],
    ], 180, 'seconds', 'It runs for 180 seconds.'),
    line('How many joules is that?', '×', [
      ['the seconds', 180, 'In each of these, some energy arrives.'],
      ['the watts', 2000, 'This is how many joules arrive in each second.'],
    ], 360000, 'J', '360,000 J have gone into the water.'),
    line('How many kilojoules?', '÷', [
      ['the joules', 360000, 'A clumsy number.'],
      ['the joules in one kilojoule', 1000, 'We count them in packs of a thousand.'],
    ], 360, 'kJ', '360 kJ. The same energy in a handier unit.'),
    line('Now backwards. How long does a 300 W heater need for 60,000 J?', '÷', [
      ['the joules we want', 60000, 'This is how much has to arrive.'],
      ['the watts of the small heater', 300, 'This many arrive each second. Dividing asks how many seconds it takes.'],
    ], 200, 'seconds', 'After 200 seconds all of it has arrived.'),
  ] },
  need: { term: 'waterrule', intro: '250 g of water has to go from 20 °C to 80 °C, for tea.', lines: [
    line('How far does it climb?', '−', [
      ['where it should end, in °C', 80, 'The top of the climb.'],
      ['where it starts, in °C', 20, 'It has these degrees already, so we don\'t pay for them.'],
    ], 60, 'degrees', 'Every gram climbs 60 degrees.'),
    line('How many gram-degrees is that?', '×', [
      ['the grams of water', 250, 'Each of these grams has to be warmed.'],
      ['the degrees each one climbs', 60, 'And each climbs one degree, this many times.'],
    ], 15000, 'gram-degrees', '15,000 times "one gram, one degree".'),
    line('What do they cost?', '×', [
      ['the gram-degrees', 15000, 'What we have to pay for.'],
      ['the joules for one gram and one degree', 4.2, 'The price of each, for water.'],
    ], 63000, 'J', '63,000 J for one big mug of tea.'),
    line('How many kilojoules?', '÷', [
      ['the joules', 63000, 'What you just found.'],
      ['the joules in one kilojoule', 1000, 'To count in thousands.'],
    ], 63, 'kJ', '63 kJ. Or 63,000 apples, each lifted by one metre.'),
  ] },
  give: { term: 'waterrule', intro: 'A cup of 200 g at 40 °C stands in a room at 15 °C.', lines: [
    line('How far can the water cool?', '−', [
      ['the water, in °C', 40, 'It starts here.'],
      ['the room, in °C', 15, 'Here it stops, because the room is no longer colder.'],
    ], 25, 'degrees', 'Each gram can drop 25 degrees.'),
    line('How many gram-degrees does the cup have to give?', '×', [
      ['the grams in the cup', 200, 'Each of these gives something.'],
      ['the degrees each one drops', 25, 'And this is how far it drops.'],
    ], 5000, 'gram-degrees', '5000 gram-degrees.'),
    line('How many joules is that?', '×', [
      ['the gram-degrees', 5000, 'What each side of the books counts.'],
      ['the joules for one gram and one degree', 4.2, 'Cooling gives back the same as warming takes.'],
    ], 21000, 'J', '21,000 J, or 21 kJ. That would warm the air of a small bathroom by about one degree, once.'),
  ] },
  mix: { term: 'settling', intro: '300 g of water at 20 °C, and we pour in 200 g at 70 °C.', lines: [
    line('How much hotter is the hot water?', '−', [
      ['the hot water, in °C', 70, 'This is the one that will give.'],
      ['the cold water, in °C', 20, 'We pretend that everything starts here.'],
    ], 50, 'degrees', 'Each hot gram has 50 degrees to spare.'),
    line('How much extra is that altogether?', '×', [
      ['the grams of hot water', 200, 'Only these have something to spare.'],
      ['the degrees each has to spare', 50, 'What you just found.'],
    ], 10000, 'gram-degrees', '10,000 gram-degrees, waiting to be shared.'),
    line('How many grams share it?', '+', [
      ['the cold water, in g', 300, 'It gets some of the extra.'],
      ['the hot water, in g', 200, 'It keeps some for itself.'],
    ], 500, 'g', 'In the end it\'s one lot of water, 500 g.'),
    line('How many degrees does everyone get?', '÷', [
      ['the extra, in gram-degrees', 10000, 'This is what we share out.'],
      ['the grams that share it', 500, 'All of the water, not only the cold part.'],
    ], 20, 'degrees', 'Everyone goes up by 20 degrees.'),
    line('Where does it settle?', '+', [
      ['the temperature we pretended to start from, in °C', 20, 'All of the water has at least this.'],
      ['the degrees everyone gets', 20, 'And this comes on top.'],
    ], 40, '°C', 'It settles at 40 °C. That\'s nearer to the cold water, because there was more of it.'),
  ] },
}
