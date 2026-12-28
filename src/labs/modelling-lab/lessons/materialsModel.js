// The "Model it" half of lesson 3. The learner's program is in metalProgram.js.
import { ATOM_CODE, CURVE_CODE, METAL_CODE, MUG_CODE } from './metalProgram.js'

export const modelSteps = [
  {
    id: 'mystery', part: 'model', title: 'A mystery metal', words: [], problems: ['got', 'shift'], code: METAL_CODE,
    read: `
Here is a grey metal without a name. Let's find out what it is, in the way you've just learned.

**The experiment.** Somebody cut it into pieces of 100 to 500 g. Each one hung in boiling water, at 100 °C, for ten minutes. Then it was wiped and dropped into 400 g of water at 20 °C, in a foam cup with a lid. They stirred, and read the thermometer when it stopped climbing.

| Metal | Settled at |
|---|---|
| 100 g | 24.1 °C |
| 200 g | 27.7 °C |
| 300 g | 31.2 °C |
| 400 g | 34.0 °C |
| 500 g | 37.0 °C |

(The numbers are invented, with the wobble that real ones have.)

**Why five pieces, when one would do?** For two reasons.

- Each reading is a little off, and an average over five is better than any single one. You know that from lesson 2.
- It's also a *test of the idea*. We claim that the specific heat belongs to the material, and not to the size of the piece. If that's true, all five must give the same number. If the number grew with the piece, we'd have to think again.

**The plan.** For each piece: what did the water get? That's what the metal gave. Divide it by the metal's gram-degrees, and you have its specific heat.`,
    worked: { ask: 'Two pieces of another metal come out of water at 100 °C and go into 200 g of water at 20 °C. The one of 100 g settles at 23.6 °C, and the one of 200 g at 27.0 °C. What is the specific heat?', steps: [
      'One degree for the water costs 200 × 4.2 = 840 J.',
      'The first: the water got 3.6 × 840 = 3024 J. The metal dropped 76.4 degrees, so 100 × 76.4 = 7640 gram-degrees. 3024 ÷ 7640 = 0.396.',
      'The second: 7 × 840 = 5880 J. The metal dropped 73 degrees, so 200 × 73 = 14,600 gram-degrees. 5880 ÷ 14,600 = 0.403.',
      'They agree, although one piece is twice as big. The average is **0.40 J**, so it\'s probably copper.',
    ] },
    again: `You find foreign coins and want to know what one is worth. You buy apples with 100 coins, then with 200, then with 300, and each time you know the price of the apples. Every purchase tells you the worth of one coin. If they all agree, you've learned something about the *coin*. If they don't, then the shop gives a discount, or you've misunderstood how the money works. Five purchases tell you both things: the worth, and whether "the worth of one coin" makes sense at all.`,
  },
  {
    id: 'shape', part: 'model', title: 'A rule that bends', words: ['curve'], problems: ['straight', 'bend'], code: CURVE_CODE,
    read: `
All your rules so far were straight lines. This one isn't, and you can see why before you draw it.

**Think of the ends.** With no metal, the water stays at 20 °C. With a little metal, it gets a bit warmer. And with a *mountain* of hot metal? The water gets nearly as hot as the metal, but never hotter. Heat flows from hot to cold, and it stops when both are equal. So 100 °C is a limit, however much metal you use.

A straight line knows no limits. It goes on climbing for ever. So the true rule has to **bend**: steep at first, and then flatter and flatter below the limit. A line like that is called a **curve**.

**Where does the bend come from?** Look at the working of the sharing:

> it goes up by: extra ÷ (what one degree costs for water *and* metal)

More metal brings more extra, on top. But more metal also stands below, among those who share. When there's little metal, it hardly counts below, and twice the metal gives nearly twice the warming. When there's a lot, it matters more and more.

**Why does that matter?** From 100 to 500 g, a straight line would fit almost as well. If you only look at those dots, you can't tell which rule is right. But further out they part company. That's the danger with rules that are made only by looking: many of them fit where you measured, and they disagree where you didn't.

So thinking about *extremes* is a habit worth having. What happens at zero? What happens with a huge amount? It costs nothing, and it shows you at once what the shape must be.`,
    worked: { ask: 'A tank is filled from a pipe that comes from a lake 12 m up. In the first hour the water in the tank rises by 3 m. Somebody says: "So after 5 hours it stands at 15 m." What do you say?', steps: [
      'Think of the extreme. How high can it ever get? No higher than the lake: 12 m.',
      'So 15 m is impossible, and the straight rule must be wrong out there.',
      'As the tank fills, there is less height left to push the water in. So it rises more slowly.',
      'The true rule bends. It is steep at first, and then creeps up to 12 m.',
    ] },
    again: `A child grows 7 cm in a year. A straight rule says that at 40 it will be more than 3 metres tall. Nobody believes that, because everybody knows grown-ups. The rule isn't bad for next year. It's bad for ever. Whenever somebody continues a straight line into the far distance, ask: is there a ceiling? For the hot metal, the ceiling is its own temperature.`,
  },
  {
    id: 'mugfit', part: 'model', title: 'How big is the mug?', words: ['parameter'], problems: ['totalmiss', 'valley'], code: MUG_CODE,
    read: `
Time to fill the hole from lesson 2. All the mixtures came out too cold, because the mug took its share. Now you know how to put it in: it's one more thing that shares, with a heat capacity of its own. But *which* heat capacity?

**Suppose you couldn't weigh the mug.** You only have the four mixtures. Is that enough?

| Hot water at | It settled at |
|---|---|
| 30 °C | 23.6 °C |
| 50 °C | 30.5 °C |
| 70 °C | 37.8 °C |
| 90 °C | 44.7 °C |

Leave the number open. Give your model a place where any mug can go in. A number like that, which you can turn up and down until the model fits, is called a **parameter**.

Then it's like finding a radio station with a knob:

1. Turn the knob to some value, for example "no mug".
2. Let the model predict all four mixtures.
3. Add up how far it's off. That's *one* number for how bad this setting is.
4. Try the next setting. Keep the best one.

If you draw how bad it is for every setting, you get a **valley**. It's high on the left, where the mug is too small, and high on the right, where it's too big. The bottom is the best mug.

**Why add up the sizes?** One setting might miss by −3 and +3. Those add up to 0, as if it were perfect. So take the size of each first: 3 + 3 = 6.

**But be careful.** With a knob, you can make almost any model look better. That alone proves nothing. So afterwards you'll weigh the mug, and see whether the knob found something *real*.

This is called **fitting**, and it's how machines learn. They do nothing else, only with millions of knobs in place of one.`,
    worked: { ask: 'A shop charges a delivery fee that you don\'t know, and 2 for each bottle. You paid 9 for 2 bottles, 13 for 4 and 17 for 6. Try the fees 4, 5 and 6. Which fits best?', steps: [
      'Fee 4 predicts 8, 12 and 16. Off by 1, 1 and 1: total 3.',
      'Fee 5 predicts 9, 13 and 17. Off by 0, 0 and 0: total 0.',
      'Fee 6 predicts 10, 14 and 18. Off by 1, 1 and 1: total 3.',
      'The lowest is in the middle, so the fee is **5**. With real measurements the bottom of the valley isn\'t exactly 0, because they wobble.',
    ] },
    again: `You put on somebody else's glasses at the optician's. Is it better like this, or like this? The optician turns a wheel, and each time you say how blurred the letters are. Too weak is blurred, too strong is blurred, and in between is a setting where it's sharpest. They have never looked *into* your eye to find that number. They only turned the wheel, and asked how bad it was.`,
  },
  {
    id: 'atomrule', part: 'model', title: 'One rule for all metals', words: [], problems: ['peratom', 'breaks'], code: ATOM_CODE,
    read: `
You can now measure the specific heat of any metal. That fills a table, one line at a time. But science doesn't stop at tables. It asks: *why these numbers?* Can one rule give all of them?

You had an idea in "Why is lead so cheap?". **Every atom wants the same heat, whatever metal it's in.** From that it follows:

- If the atoms are twice as heavy, a gram has half as many of them.
- So a gram needs half the heat.

One thing doubles, and the other is halved. When that happens, the two *multiplied* always give the same number. (A trip of 120 km: at 60 km an hour it takes 2 hours, and at 120 km an hour 1 hour. 60 × 2 = 120, and 120 × 1 = 120.)

So here is a sharp test. Multiply the weight of the atom by the specific heat, for one metal after another. If the idea is right, the result is always the same.

If it is, you can turn it round, and *predict* the specific heat of a metal that you've never touched:

> specific heat = that number ÷ weight of the atom

**And then try to break it.** A rule that you made from six metals should work for a seventh. But what about something that's no metal at all? A good scientist doesn't look for more cases that fit. They look for the place where it fails, because that's where there is something to learn.`,
    worked: { ask: 'A zinc atom weighs 65, and zinc needs 0.39 J. A tin atom weighs 119. If every atom wants the same, what should tin need? Measured is 0.23.', steps: [
      'For zinc, multiply: 65 × 0.39 = 25.35.',
      'If the idea is right, tin gives the same: 119 × its specific heat = 25.35.',
      'So its specific heat is 25.35 ÷ 119 = **0.213 J**.',
      'Measured 0.23. The miss is 0.017 out of 0.23, about 7%. Not perfect, but we knew nothing about tin except the weight of its atom.',
    ] },
    again: `A caterer notices something odd. For one party a kilogram of guests eats a lot, and for another only a little. (They weigh the guests, not a common thing to do.) Then they work it out for each *guest*, and it's nearly always the same plate. The first was a children's party. So the caterer throws away the long table and keeps one number: a plate for each guest. Then comes a party where nobody eats at all, because they've all come from dinner. The rule fails, and that tells the caterer something new.`,
  },
]

export const MODEL_GLOSSARY = [
  { id: 'consistent', step: 'mystery', term: 'Does it stay the same?', means: 'If a number really belongs to a material, big and small pieces must give the same one. Measuring several tests the idea, and not only the number.', example: 'Pieces of 100 to 500 g all gave between 0.89 and 0.91 J, so the specific heat belongs to the metal.', cards: [
    { id: 'five', ask: 'A piece of 100 g gives a specific heat of 0.9. If the idea is right, what should a piece of 500 g of the same metal give?', answer: 0.9, unit: 'J', tolerance: 0.001 },
  ] },
  { id: 'range', step: 'shape', term: 'range (Python)', means: 'Counts for you: range(start, stop, step). It stops *before* the second number.', example: 'list(range(0, 31, 10)) is [0, 10, 20, 30].', cards: [
    { id: 'last', ask: 'What is the last number in `list(range(0, 50, 10))`?', answer: 40, unit: '', tolerance: 0 },
  ] },
  { id: 'bending', step: 'shape', term: 'Curve', means: 'A line that bends. To draw one, work out many points close together and join them. Think of the extremes to see what shape it must have.', example: 'The more hot metal, the warmer the water, but never warmer than the metal. So the curve flattens below 100 °C.', cards: [
    { id: 'limit', ask: 'Metal at 90 °C goes into cold water. You use more and more of it. What temperature can the water never pass, in °C?', answer: 90, unit: '°C', tolerance: 0 },
    { id: 'word', ask: 'What do we call a line that bends?', accept: ['curve', 'curved line'], answer: 'a curve' },
  ] },
  { id: 'parameter', step: 'mugfit', term: 'Parameter', means: 'A number in a model that you can turn up and down, until the model fits the measurements. Finding the best value is called fitting.', example: 'The heat capacity of the mug: 280 J a degree fitted the four mixtures best.', cards: [
    { id: 'word', ask: 'What do we call a number in a model that you turn up and down until it fits?', accept: ['parameter', 'model parameter'], answer: 'a parameter' },
    { id: 'fit', ask: 'What is it called when you look for the value that makes a model agree best with the measurements?', accept: ['fitting', 'fit', 'fitting the model', 'model fitting'], answer: 'fitting' },
  ] },
  { id: 'totalmiss', step: 'mugfit', term: 'Total miss', means: 'How bad a model is, in one number: add up the sizes of all its misses. The best setting is the one where this is smallest.', example: 'Misses of −3 and +3: the sizes add up to 6, and not to 0.', cards: [
    { id: 'sizes', ask: 'A model misses by 2, −1 and −3. What is the total miss, if you add up the sizes?', answer: 6, unit: '', tolerance: 0, slips: [{ value: -2, say: 'Those cancelled out. Take the size of each first, without its sign.' }] },
  ] },
  { id: 'atomrule', step: 'atomrule', term: 'Same heat for every atom', means: 'For most solid metals, the weight of an atom times the specific heat is about 25. So the specific heat is about 25 ÷ the weight of an atom.', example: 'Gold: 25.3 ÷ 197 = 0.128, and 0.129 was measured. Diamond breaks the rule badly.', cards: [
    { id: 'same', ask: 'When one thing doubles, the other is halved. What happens to the two multiplied: does it double, halve or stay the same?', accept: ['stay the same', 'stays the same', 'same', 'it stays the same', 'nothing'], answer: 'it stays the same' },
    { id: 'number', ask: 'The atoms of a metal weigh 50. About what specific heat do you expect, if weight × specific heat is 25?', answer: 0.5, unit: 'J', tolerance: 0.01 },
  ] },
]
