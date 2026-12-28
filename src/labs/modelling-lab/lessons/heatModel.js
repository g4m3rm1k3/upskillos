// The "Model it" half of lesson 2. The learner's program is in waterProgram.js.
import { AMOUNT_CODE, MIX_CODE, NEED_CODE, USE_CODE } from './waterProgram.js'

export const modelSteps = [
  {
    id: 'measure', part: 'model', title: 'Measure what water needs', words: ['proportional'], problems: ['share', 'mean'], code: NEED_CODE,
    read: `
I told you that water needs 4.2 J for each gram and each degree. Why should you believe that? You shouldn't have to. Let's measure it.

**The experiment.** A foam cup with a lid holds 500 g of water. Foam lets very little heat through. A small heater of 300 W hangs in the water, and somebody stirs all the time, so that the water is equally warm everywhere. We decide beforehand how far to warm it, and read off how long that takes. Every time, we begin again with fresh cold water.

| Warmed by | Time |
|---|---|
| 5 degrees | 36 s |
| 10 degrees | 69 s |
| 20 degrees | 142 s |
| 30 degrees | 211 s |
| 40 degrees | 278 s |

(The numbers are invented, with the wobble that real ones have.)

**What shape do we expect?** In lesson 1 the rule had two numbers, a starting value and a slope. This time we know one of them before we measure anything: *no warming takes no energy*. So the line has to begin at zero, and only the slope is left to find.

A rule like that has a name. Two things are **proportional** when they grow in step: twice as much of one means twice as much of the other, and none means none.

**Which readings should decide?** In lesson 1 you used the first and the last dot, and the three in between had no say. Here is a fairer way. Because the line begins at zero, *every* reading gives you the slope by itself: its energy divided by its degrees. So you get five answers. Each is a little off, some too high and some too low. In the **average**, these errors partly cancel out.

You'll write a new program for this. It starts empty again.`,
    worked: { ask: 'Three pieces of the same rope are 2 m, 4 m and 5 m long, and weigh 122 g, 236 g and 300 g. What does one metre weigh? And what will 9 m weigh?', steps: [
      'No rope weighs nothing, so weight and length are proportional. Each piece gives its own answer.',
      '122 ÷ 2 = 61, 236 ÷ 4 = 59, and 300 ÷ 5 = 60 g for each metre.',
      'The average: 61 + 59 + 60 = 180, and 180 ÷ 3 = **60 g** for each metre.',
      '9 m will weigh 9 × 60 = **540 g**.',
    ] },
    again: `You buy apples at a market without price signs. 2 kg cost 6.10, 4 kg cost 11.80, and 5 kg cost 15.00. No apples cost nothing, so there's one price for each kilogram, and every purchase tells you what it was: 3.05, 2.95 and 3.00. The seller rounds a bit, up or down. So you add the three up and divide by 3, and trust that more than any single one.`,
  },
  {
    id: 'amount', part: 'model', title: 'Change one more thing', words: ['percent'], problems: ['both', 'percent'], code: AMOUNT_CODE,
    read: `
Your rule works for 500 g. But nobody's kettle always holds exactly 500 g. A useful model has to take *two* numbers: how much water, and how many degrees.

**How do you find out what two things do?** Change one at a time. If you change both and the result changes, you can't tell which of them did it. The first experiment kept the grams the same and changed the degrees. So the second one keeps the degrees the same, always 20, and changes the grams:

| Water, warmed by 20 degrees | Time at 300 W |
|---|---|
| 250 g | 71 s |
| 500 g | 142 s |
| 750 g | 208 s |
| 1000 g | 283 s |
| 1500 g | 417 s |

**Build first, look later.** You could make another rule out of these numbers. But it's better to be bold. You know what 500 g need for one degree. If every gram needs the same, then one gram needs 500 times less. That gives you a rule for *any* amount, made from the first experiment alone.

Then the second experiment becomes a fair test, because the model has never seen it.

**When is a miss small?** With 1500 g, a miss of 1000 J is nothing. With 10 g, it would be terrible. So compare the miss with the whole. "**Percent**", written %, means "out of every hundred":

> percent = miss ÷ whole × 100

A miss of 3 J out of 200 J: 3 ÷ 200 × 100 = 1.5%. A miss of 3 J out of 6 J is 50%.`,
    worked: { ask: 'Painting takes 0.5 litres for a wall 2 m high and 3 m long. What would a wall 2 m high and 12 m long take? What about one that is 4 m high and 12 m long? You paint the last one, and it takes 4.2 litres. How big is the miss, in percent of what you measured?', steps: [
      'First change only the length: 12 ÷ 3 = 4 times as long, so 4 × 0.5 = **2 litres**.',
      'Then change only the height: 4 ÷ 2 = twice as high, so 2 × 2 = **4 litres**.',
      'The miss is measured minus predicted: 4.2 − 4 = 0.2 litres.',
      'Out of 4.2 litres: 0.2 ÷ 4.2 × 100 = **4.8%**.',
    ] },
    again: `You want to know how a cake depends on sugar and on oven time. If you change both at once and it burns, what have you learned? Nothing much. So bake one with more sugar and the same time, and then one with the same sugar and more time. It takes longer, and it's the only way to know what each of them does. Scientists live by this rule: change one thing, and hold the rest still.`,
  },
  {
    id: 'mixing', part: 'model', title: 'Predict a mixture', words: [], problems: ['missing', 'sign'], code: MIX_CODE,
    read: `
So far your model has predicted more of the same: warming water with a heater. Now for something it was never made for. You pour 200 g of water at 70 °C into 300 g at 20 °C. **Where will it settle?**

You worked that out by sharing. Here is another way, and it works even for problems that nobody can solve on paper. **Try every answer, and see which one fits.**

Suppose it settles at 30 °C. Then the hot water gives a lot, because it drops all the way to 30. The cold water gets only a little, because it climbs just 10 degrees. More is given than gets taken, and that can't be. So 30 is wrong.

Suppose it settles at 60 °C. Now the hot water gives little, and the cold water would need a lot. That can't be either.

Somewhere in between, *given* and *got* are the same. On a graph those are two lines, one falling and one climbing, and **the answer is where they cross**.

**Then comes the real test.** Somebody mixed real water, in a china mug, four times. Each time the mug held 300 g at 20 °C, and they poured in 200 g that was hotter and hotter:

| Hot water at | It settled at |
|---|---|
| 30 °C | 23.6 °C |
| 50 °C | 30.5 °C |
| 70 °C | 37.8 °C |
| 90 °C | 44.7 °C |

You'll compare these with your model. And here is something to watch for. In lesson 1 the misses had no order, some above zero and some below. That's wobble. **If they're all on one side, that isn't wobble.** Then something is going on that the model doesn't know about. Don't be disappointed when that happens. It's the best clue that you can get.`,
    worked: { ask: 'A model says that a tank should lose 40 litres a day, because that\'s what people take out. For five days it really loses 46, 45, 47, 45 and 46 litres. What do the misses tell you?', steps: [
      'Measured minus predicted: 6, 5, 7, 5 and 6 litres.',
      'All above zero, and all about equally big. Wobble would go both ways.',
      'So something regular is missing from the model. It takes about 6 litres a day.',
      'Water doesn\'t vanish, so look for where it goes. The tank probably leaks.',
    ] },
    again: `You weigh yourself on a scale every morning, and then on the one at the doctor's. If the doctor's shows sometimes a bit more and sometimes a bit less, that's chance. If it shows 2 kg more *every single time*, it isn't chance. There's a reason: your clothes, perhaps. Misses that all go the same way always have a reason, and when you find it, you know something new.`,
  },
  {
    id: 'use', part: 'model', title: 'Use it, and say where it stops', words: [], problems: ['kettle', 'where'], code: USE_CODE,
    read: `
Now your model goes to work.

**Combining models.** You have two rules. One says how much energy the water needs, and the other how fast the heater delivers it. Put one after the other, and you get a question that people really ask: *how long until the water boils?*

1. Energy needed: 4.2 × grams × degrees.
2. Seconds: that energy divided by the watts.

This is how big models are made: small ones, each tested, joined together. The weather forecast is made that way too.

**The bath, by your own model.** You can now answer the question of this lesson with numbers that you measured yourself.

**And where does it stop?** Ask your rule how hot 250 g of water at 20 °C gets from 200,000 J. It will say about 209 °C. But you know from lesson 1 what really happens. At 100 °C water boils, and it stays there. All further energy goes into making steam.

In lesson 1 your model only *warned* you about such a case. This time you know what happens instead, so the model can say it. Up to 100 °C it follows one rule, and beyond that another. Many good models are like that: made of pieces, and each piece has its own place.

So here is the label for this one:

> energy = 4.2 × grams × degrees, for liquid water between 0 and 100 °C, right to within about 2% in a cup that takes no heat. In a china mug it isn't, because the mug takes its share.

That last sentence is a hole in the model, and you found it yourself. Filling it is what lesson 3 is for.`,
    worked: { ask: 'How long does a 1000 W heater need to bring 500 g of water from 20 °C to 60 °C? In the kitchen it takes 100 seconds. Why?', steps: [
      'The climb: 60 − 20 = 40 degrees.',
      'Energy: 500 × 40 = 20,000 gram-degrees, and 20,000 × 4.2 = 84,000 J.',
      'Time: 84,000 ÷ 1000 = **84 seconds**.',
      'In 100 seconds the heater gave 100 × 1000 = 100,000 J. So 100,000 − 84,000 = 16,000 J didn\'t stay in the water. They went into the pot and the air.',
    ] },
    again: `A recipe is a model too: "20 minutes for each 500 g". It's fine for a chicken of 1 kg, and for one of 2 kg. For a single wing it's nonsense, and for an ox as well. A good cook knows the rule *and* knows where it stops, and what to do instead. That second part isn't a weakness of the rule. It's half of what you know.`,
  },
]

export const MODEL_GLOSSARY = [
  { id: 'proportional', step: 'measure', term: 'Proportional', means: 'Two things that grow in step: twice as much of one means twice as much of the other, and none means none. On a graph it\'s a straight line that begins at zero.', example: 'Rope: 3 m weigh 180 g, so 6 m weigh 360 g, and 0 m weigh nothing.', cards: [
    { id: 'word', ask: 'Twice the length weighs twice as much, and no length weighs nothing. What do we call two things like that?', accept: ['proportional', 'in proportion'], answer: 'proportional' },
    { id: 'start', ask: 'Two things are proportional. What is the starting value of the rule?', answer: 0, unit: '', tolerance: 0 },
  ] },
  { id: 'twoinputs', step: 'amount', term: 'One thing at a time', means: 'To find out what two things do, change one and keep the other the same. If both have an effect in step, multiply.', example: 'Twice the water, and three times the degrees: 2 × 3 = 6 times the energy.', cards: [
    { id: 'times', ask: 'You warm 4 times as much water by twice as many degrees. How many times as much energy does that take?', answer: 8, unit: 'times', tolerance: 0, slips: [{ value: 6, say: 'Don\'t add them. First it takes 4 times as much, and then twice *that*.' }] },
  ] },
  { id: 'percent', step: 'amount', term: 'Percent (%)', means: 'Out of every hundred. Divide the part by the whole, and multiply by 100.', example: 'A miss of 3 J out of 200 J: 3 ÷ 200 × 100 = 1.5%.', cards: [
    { id: 'part', ask: 'What percent of 50 is 5?', answer: 10, unit: '%', tolerance: 0 },
  ] },
  { id: 'while', step: 'mixing', term: 'while (Python)', means: 'A loop that goes on as long as something is true. Something inside it has to change, or it never ends.', example: 'while level < 10: level = level + 1 stops when level is 10.', cards: [
    { id: 'word', ask: 'Which Python word begins a loop that goes on *as long as* something is true?', accept: ['while'], answer: 'while' },
  ] },
  { id: 'onesided', step: 'mixing', term: 'Misses on one side', means: 'If all the misses are above zero, or all below, that isn\'t wobble. The model leaves something out.', example: 'Every mixture in the mug settled colder than predicted. The mug took some of the heat.', cards: [
    { id: 'mean', ask: 'All the misses of a model are below zero. Is that wobble, or is something missing from the model?', accept: ['something missing', 'missing', 'something is missing', 'something is missing from the model', 'something missing from the model'], answer: 'something is missing' },
  ] },
  { id: 'chain', step: 'use', term: 'Joining models', means: 'What comes out of one model goes into the next. That\'s how big models are built from small, tested ones.', example: 'Grams and degrees give the energy. Energy and watts give the time.', cards: [
    { id: 'time', ask: 'Your water needs 6000 J, and the heater has 200 W. How many seconds does it take?', answer: 30, unit: 'seconds', tolerance: 0 },
  ] },
]
