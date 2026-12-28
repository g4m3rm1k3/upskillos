// Lesson 3: Heating different things. The same shape as lesson 1 (see temperature.js).
import { DERIVE } from './materialsDerive.js'
import { GLOSSARY, HELP } from './materialsGlossary.js'
import { modelSteps } from './materialsModel.js'
import { KINDS } from './materialsProblems.js'

export const materials = {
  id: 'materials', file: 'metal.py', kinds: KINDS, glossary: GLOSSARY, help: HELP, derive: DERIVE,
  title: 'Heating different things',
  question: 'How much heat did the mug take?',
  before: 'You need lesson 2: energy in joules, and what it takes to warm water. Everything else is explained here. The test on lesson 2 is at the end of this lesson, under Practise.',
  steps: [
    {
      id: 'same', title: 'The same heat, different warming', words: ['specific heat'], problems: ['compare', 'specific'], figure: 'warming',
      read: `
Lesson 2 ended with a riddle. You mixed hot and cold water in a china mug, and about 4600 J never reached the cold water. The mug took them. But a mug isn't water, so the 4.2 doesn't apply to it. How much heat do *other* things need?

Let's try it. Take 1000 g of water, 1000 g of iron, and so on. Give each of them the same heat, 4200 J, and see how much warmer it gets:

| 1000 g of | gets warmer by |
|---|---|
| water | 1 degree |
| cooking oil | 2.1 degrees |
| aluminium | 4.7 degrees |
| iron | 9.3 degrees |
| copper | 10.8 degrees |
| lead | 32 degrees |

The same grams and the same joules, and yet lead climbs 32 times as far as water. So the material matters, and each one needs a number of its own.

You know what kind of number. For water you asked: how many joules for **one gram, one degree warmer**? Ask the same thing about iron. Say that 200 g of iron take 900 J to get 10 degrees warmer.

1. 200 g, 10 degrees each: 200 × 10 = 2000 gram-degrees.
2. Those cost 900 J together, so each costs 900 ÷ 2000 = **0.45 J**.

This number is called the **specific heat** of the material. ("Specific" means here: for one gram.) These are some that people have measured, in joules for one gram and one degree:

| Water | Oil | Aluminium | China | Glass | Iron | Copper | Lead |
|---|---|---|---|---|---|---|---|
| 4.2 | 2.0 | 0.9 | 0.9 | 0.8 | 0.45 | 0.39 | 0.13 |

**Big number, slow to warm.** A large specific heat means that a gram takes a lot of heat for each degree. So the same heat warms it *less*. Look at water: it has the biggest number, and it climbed the least.

**When is this true?** For things that stay solid, or stay liquid, at everyday temperatures. When something melts, heat goes in and the temperature stands still. That's for a later lesson.`,
      worked: { ask: '500 g of glass take 8000 J to get 20 degrees warmer. What is the specific heat of glass? And which gets hotter from the same heat, 500 g of glass or 500 g of water?', steps: [
        '500 g by 20 degrees: 500 × 20 = 10,000 gram-degrees.',
        'Each costs 8000 ÷ 10,000 = **0.8 J**.',
        'Water costs 4.2 J each, which is more. So the same heat pays for fewer degrees in water, and the **glass** gets hotter.',
      ] },
      again: `Think of shops where a degree is for sale. You have the same money, 4200, and want to buy degrees for a kilogram of something. In the water shop a degree costs 4200, so you get one. In the iron shop it costs 450, so you get more than nine. Specific heat is the *price*. Where the price is high, your money doesn't take you far.`,
    },
    {
      id: 'rule', title: 'One rule for everything', words: [], problems: ['needs', 'climb'],
      read: `
In lesson 2 the rule was *energy = 4.2 × grams × degrees*. Where did the 4.2 come from? It was the price for one gram and one degree of water. For something else, put in the price of *that*:

> **energy = specific heat × grams × degrees**

Nothing else changes, because the reasons haven't changed. Twice as many grams are twice as many particles, so twice the heat. Twice as many degrees are one climb after another, so twice the heat again.

**An iron pan** of 800 g goes from 20 °C to 170 °C.

1. The climb: 170 − 20 = 150 degrees.
2. The gram-degrees: 800 × 150 = 120,000.
3. Each costs 0.45 J, because it's iron: 120,000 × 0.45 = 54,000 J, or **54 kJ**.

The same grams of water would have needed more than 9 times as much. That's one reason why an empty pan on the stove is so quickly too hot. The other is that water would stop at 100 °C.

**Backwards.** 3600 J go into 400 g of aluminium. How much warmer does it get?

1. One degree for the whole piece costs 400 × 0.9 = 360 J.
2. How many of those can you pay for? 3600 ÷ 360 = **10 degrees**.

People write the specific heat with the letter **c**. When you see *c = 0.45*, read "it costs 0.45 J for one gram and one degree".`,
      worked: { ask: 'How much heat warms 600 g of copper from 25 °C to 75 °C? And how much warmer does the same copper get from 4680 J? (Copper: 0.39.)', steps: [
        'The climb: 75 − 25 = 50 degrees.',
        '600 × 50 = 30,000 gram-degrees.',
        '30,000 × 0.39 = 11,700 J, so **11.7 kJ**.',
        'Now backwards. One degree for the whole piece costs 600 × 0.39 = 234 J.',
        '4680 ÷ 234 = **20 degrees**.',
      ] },
      again: `You pay for a taxi by the kilometre and by the person: price × persons × kilometres. In another town the price is different, and everything else is the same. You don't have to learn a new way of working it out. You only have to ask: *what does it cost here?* Materials are towns, and the specific heat is the price on the door of the taxi.`,
    },
    {
      id: 'why', title: 'Why is lead so cheap?', words: ['atom'], problems: ['atoms', 'lighter'], figure: 'grams',
      read: `
Lead needs 0.13 J and aluminium 0.9 J. Why should that be? Is there a reason, or is it just how things are?

Go back to the particles. Heating something means making its particles move harder. The particles of a metal are called **atoms**. An atom of lead is a *heavy* thing, and an atom of aluminium is a light one. People have found out how heavy they are, compared with each other:

| | Aluminium | Iron | Copper | Lead |
|---|---|---|---|---|
| weight of one atom | 27 | 56 | 64 | 207 |

(The unit is about the weight of the lightest atom there is, hydrogen. So an iron atom is as heavy as 56 hydrogen atoms.)

Now take one gram of each. How many atoms are in it? If each atom is heavy, a gram has room for only a few. **Heavy atoms, few of them in a gram.**

Suppose that every atom wants *the same* amount of heat for one degree, whatever metal it belongs to. Then a gram with few atoms needs little heat. Let's test this idea with numbers.

1. How much heavier is a lead atom than an aluminium atom? 207 ÷ 27 = 7.7 times.
2. So a gram of lead has 7.7 times *fewer* atoms.
3. Then it should need 7.7 times less heat: 0.9 ÷ 7.7 = 0.12 J.

Measured: **0.13**. That's close, for a guess about things too small to see! So most of the difference is simply *counting*. A gram of lead isn't lazy or special. There are just not many atoms in it.

Two Frenchmen, Dulong and Petit, noticed this in 1819, when many people didn't believe in atoms at all.

**When is this true?** For most solid metals, near room temperature. Water isn't a metal, and its particles are each made of three atoms that are held together. They also pull strongly on their neighbours, and that takes heat too. So counting alone doesn't explain water's 4.2. At the end of this lesson you'll test the idea in Python, and find something for which it fails badly.`,
      worked: { ask: 'A copper atom weighs 64 and an aluminium atom 27. Aluminium needs 0.9 J for one gram and one degree. If every atom wants the same, what should copper need?', steps: [
        'How much heavier is a copper atom? 64 ÷ 27 = 2.37 times.',
        'So a gram of copper has 2.37 times fewer atoms.',
        'Then it needs 2.37 times less heat: 0.9 ÷ 2.37 = **0.38 J**.',
        'Measured: 0.39. The idea holds.',
      ] },
      again: `Two buses may each carry one tonne of passengers. In one of them are children, in the other sumo wrestlers. Everybody gets one ice cream. Which bus costs more? The one with the children, because there are many more of them in a tonne. The wrestlers don't dislike ice cream. There are just fewer of them. Heat is given out by the head and not by the weight, and lead is a bus full of wrestlers.`,
    },
    {
      id: 'capacity', title: 'The whole mug', words: ['heat capacity'], problems: ['object', 'together'],
      read: `
Usually you have a *thing* in front of you, and not a gram of something. A mug, a pan, an engine. Then it's handy to work out once what the whole thing costs for one degree.

The mug weighs 300 g, and china needs 0.9 J for a gram and a degree. So for *one* degree the whole mug needs 300 × 0.9 = **270 J**. That is the **heat capacity** of the mug: 270 J for each degree.

Don't mix up these two:

| | belongs to | for the mug |
|---|---|---|
| specific heat | a *material*, one gram of it | 0.9 J a degree |
| heat capacity | a *thing*, all of it | 270 J a degree |

Break the mug in half, and each half has a heat capacity of 135 J. The specific heat is still 0.9, because it's still china.

**Now solve the riddle.** In lesson 2 the mug went from 20 °C to 37.8 °C, together with the water. That's a climb of 37.8 − 20 = 17.8 degrees. Each costs 270 J: 17.8 × 270 = **4806 J**. You had found about 4600 J missing. The two differ by about 200 J. Is that bad? If you read a thermometer wrong by a tenth of a degree, then with 500 g of water you're off by 500 × 4.2 × 0.1 = 210 J. So it fits as well as anybody could measure. The mug did it.

**Things that warm together, add up.** Put 250 g of water in that mug. The water needs 250 × 4.2 = 1050 J for one degree. The mug needs 270 J for the same degree. If both climb together, one degree costs 1050 + 270 = **1320 J**.

So a mug full of water behaves like one thing with a heat capacity of 1320 J. That's a powerful trick: it doesn't matter how many parts there are, as long as they all have the same temperature. Add up what each one costs for a degree, and treat them as one.`,
      worked: { ask: 'A 1200 g iron pot holds 2000 g of water. How much heat brings both from 20 °C to 80 °C? (Iron: 0.45, water: 4.2.)', steps: [
        'The pot needs 1200 × 0.45 = 540 J for one degree.',
        'The water needs 2000 × 4.2 = 8400 J for one degree.',
        'Together: 540 + 8400 = 8940 J for one degree.',
        'The climb is 80 − 20 = 60 degrees: 8940 × 60 = 536,400 J, or **536.4 kJ**.',
      ] },
      again: `A family goes to the cinema. A ticket for a grown-up has its price, and one for a child has another. You *could* work out each person's costs for the whole month. It's easier to ask first: what does **one evening** cost for all of us? Add up the tickets once. Then for 17 evenings, multiply by 17. The heat capacity is what one evening costs for the whole family, and the degrees are the evenings.`,
    },
    {
      id: 'meet', title: 'Hot metal, cold water', words: [], problems: ['meet', 'nearer'], figure: 'meeting',
      read: `
You drop a hot piece of metal into cold water. Where does it settle? In lesson 2 you could share the extra out over the grams, because everything was water and every gram cost the same. Now the grams are no longer equal. **So share it out over the heat capacities instead.** The books balance as before: what the metal gives, the water gets.

A 700 g block of aluminium at 90 °C goes into 350 g of water at 20 °C.

1. What does one degree cost for each? The block: 700 × 0.9 = 630 J. The water: 350 × 4.2 = 1470 J.
2. Pretend that everything is at 20 °C. The block has 90 − 20 = 70 degrees on top of that.
3. That extra is 70 × 630 = 44,100 J.
4. It is shared by both. One degree for both costs 630 + 1470 = 2100 J.
5. So everybody goes up by 44,100 ÷ 2100 = 21 degrees.
6. It settles at 20 + 21 = **41 °C**.

**Check the books.** The block dropped 90 − 41 = 49 degrees and gave 49 × 630 = 30,870 J. The water climbed 21 degrees and got 21 × 1470 = 30,870 J. They match.

Look at what happened. There was *twice as much* aluminium as water, by weight. And still it settled much nearer to the water's side. It isn't the grams that pull the result towards themselves. It's the heat capacity.

You use this without knowing it. That's how a blacksmith cools a red-hot horseshoe in a bucket, and the bucket is hardly warm afterwards.

**What we assumed.** Nothing else takes part, so no cup and no air. And the water doesn't boil. If the metal is much hotter than 100 °C, some of the water turns to steam where they touch, and that takes heat too.`,
      worked: { ask: 'A 1000 g piece of iron at 80 °C goes into 500 g of water at 15 °C. Where does it settle?', steps: [
        'For one degree the iron costs 1000 × 0.45 = 450 J, and the water 500 × 4.2 = 2100 J.',
        'The iron is 80 − 15 = 65 degrees hotter.',
        'The extra: 65 × 450 = 29,250 J.',
        'One degree for both costs 450 + 2100 = 2550 J.',
        '29,250 ÷ 2550 = 11.5 degrees for everybody.',
        'It settles at 15 + 11.5 = **26.5 °C**.',
      ] },
      again: `A grown-up and a child balance on a see-saw. The grown-up has to sit close to the middle, so they move a little, while the child at the far end moves a lot. When hot metal meets cold water, the one with the bigger heat capacity hardly changes its temperature, and the one with the smaller changes a lot. Look at the numbers above: the water moved 21 degrees, and the metal 49. How much further did the metal move? 49 ÷ 21 = 2.33 times. And the water's heat capacity was 1470 ÷ 630 = 2.33 times as big.`,
    },
    {
      id: 'unknown', title: 'Measure what you can\'t pour', words: [], problems: ['find', 'careful'],
      read: `
Where do the numbers in the table come from? For water, you hung a heater in it and stirred. You can't stir a lump of iron. Here is the trick that people have used for more than 200 years: **let water do the measuring.** You know what water costs. So whatever the water got, you can count.

1. Hang the metal in boiling water for a while. Now you know its temperature without touching it: 100 °C.
2. Put cold water in a foam cup, and weigh it: 400 g, at 20 °C.
3. Lift the metal out, wipe it quickly, and drop it into the cup. Put the lid on and stir.
4. Read the temperature when it stops climbing.

Say the metal weighs 300 g, and it settles at 26 °C. Then the books say:

- The water climbed 26 − 20 = 6 degrees. One degree costs it 400 × 4.2 = 1680 J. So it got 6 × 1680 = **10,080 J**.
- All of that came from the metal, because nothing else was hot.
- The metal dropped 100 − 26 = 74 degrees. That's 300 × 74 = 22,200 gram-degrees.
- So each gram-degree of this metal is worth 10,080 ÷ 22,200 = **0.454 J**.

Look in the table: iron has 0.45. You've found out what it's made of with a cup, a scale and a thermometer.

**What could go wrong?** Always ask that, and ask *which way* it would push the answer.

- The metal cools in the air on its way to the cup. Then it gives the water less than we think, and our number comes out **too low**.
- Drops of boiling water cling to the metal. They give heat too, and we'd count it as the metal's. Our number comes out **too high**. So wipe it.
- Some heat goes into the cup and the air. Again the water gets less, so **too low**. That's why the cup is made of foam.`,
      worked: { ask: 'A 500 g block comes out of boiling water at 100 °C and goes into 300 g of water at 18 °C. It settles at 25 °C. What is its specific heat, and what metal could it be?', steps: [
        'The water climbed 25 − 18 = 7 degrees. One degree costs 300 × 4.2 = 1260 J.',
        'So the water got 7 × 1260 = 8820 J.',
        'The block dropped 100 − 25 = 75 degrees: 500 × 75 = 37,500 gram-degrees.',
        '8820 ÷ 37,500 = **0.235 J**.',
        'That\'s less than copper (0.39) and more than lead (0.13). It isn\'t in our table. Silver has 0.235.',
      ] },
      again: `You want to know what coins a friend has in a closed fist, and you may not look. But they drop them into *your* jar, and you know what was in the jar before. So count the jar again. Whatever is in it now and wasn't there before came out of the fist. The water is your jar. You can always count what's in it, so you never have to look into the metal at all.`,
    },
    ...modelSteps,
  ],
  done: `You began with a riddle, and you've solved it twice. The scales say that the mug needs 270 J for each degree. The four mixtures say 280 J, and they knew nothing about the scales. When two roads that have nothing to do with each other lead to the same place, you can trust the place.

You've also met two new kinds of rule. One bends, because the metal can never make the water hotter than itself. The other one has a gap in it that you filled by trying every number and keeping the best. That is what people mean when they say that a machine *learns*, and you'll do it properly in lesson 8.

And your last rule failed for diamond. Remember that. Some of the biggest discoveries began with a good rule and one thing that wouldn't obey it.

**The test on this lesson comes in lesson 4.** Until then, **Review** brings single questions back when they're due.

**Next, lesson 4:** you know how much heat a cup of tea has to give before it's cold. But not how *fast* it gives it. Why does a metal spoon cool so quickly, and why does a lid help?`,
}
