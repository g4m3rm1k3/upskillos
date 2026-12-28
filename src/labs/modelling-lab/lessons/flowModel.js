// The "Model it" half of lesson 4. The learner's program is in flowProgram.js.
import { COOL_CODE, HOLD_CODE, WAYS_CODE, WRAP_CODE } from './flowProgram.js'

export const modelSteps = [
  {
    id: 'steady', part: 'model', title: 'Measure what leaves', words: ['list comprehension'], problems: ['hold', 'fitgap'], code: HOLD_CODE,
    read: `
You need the heat flow out of a hot can. You could let it cool and do the sums, as at the start of this lesson. But while it cools, the gap changes, and the flow changes with it. You'd be measuring something that doesn't hold still.

**There's a trick: don't let it cool.** Put a small heater inside, and turn it up until the temperature stops changing. Now think about the books.

- The heater puts in joules every second.
- The can loses joules every second.
- The temperature stays where it is, so nothing is piling up and nothing is running out.

So what goes in *must* be what goes out. The heater's watts are something you can simply read off, and they tell you the loss.

**The experiment.** Somebody took a closed can of water with 0.05 square metres of surface, and held it at five different temperatures in still air. They wrote down how much warmer than the room it was, and what the heater needed:

| Gap | Heater |
|---|---|
| 10 degrees | 5.1 W |
| 20 degrees | 9.8 W |
| 30 degrees | 15.3 W |
| 40 degrees | 19.9 W |
| 60 degrees | 30.3 W |

(The numbers are invented, with the wobble that real ones have.)

**What to look for.** We claimed that twice the gap gives twice the flow. If that's true, the watts for *each degree* must come out the same every time. And we claimed about 10 W for each square metre and degree. This can has 0.05 of a square metre, so you should find about half a watt.`,
    worked: { ask: 'A heater keeps a fish tank at 25 °C in a room at 20 °C. It needs 40 W. What will it need when the room cools to 15 °C?', steps: [
      'The tank stays at 25 °C, so what goes in is what goes out: it loses 40 W.',
      'The gap is 25 − 20 = 5 degrees, so each degree costs 40 ÷ 5 = 8 W.',
      'In the colder room the gap is 25 − 15 = 10 degrees.',
      '10 × 8 = **80 W**. The room is only 5 degrees colder, and the heater needs twice as much.',
    ] },
    again: `A bucket has a hole, and you'd like to know how fast it leaks. Catching the drops is a mess. So put the bucket under a tap, and turn the tap until the water neither rises nor falls. Now the tap gives exactly what the hole takes. Read the tap, and you know the leak, without ever touching it.`,
  },
  {
    id: 'wrap', part: 'model', title: 'Make a bent rule straight', words: [], problems: ['turnround', 'hidden'], code: WRAP_CODE,
    read: `
Now wrap the can in foam, and hold it 40 degrees warmer than the room each time. Without foam it needed about 20 W.

| Foam | Heater |
|---|---|
| 5 mm | 8.8 W |
| 10 mm | 5.8 W |
| 20 mm | 3.3 W |
| 40 mm | 1.8 W |

The first 5 mm save more than 11 W. Going from 20 to 40 mm saves only 1.5 W. The dots make a curve that falls quickly and then flattens out.

**The trouble with curves.** You can see at once whether dots lie on a *straight* line. You just hold a ruler against them. But a bent line? There are thousands of rules that bend roughly like this, and your eye can't tell them apart.

**So turn the numbers round until they should be straight.** You know that layers in a row add up, if you count them as resistance. Every millimetre of foam should add the same amount. So don't draw the watts. Draw this:

> resistance = gap ÷ watts

If the idea is right, that must be a straight line, with a starting value and a slope. And both of them *mean* something:

- **The slope** is what one more millimetre of foam adds.
- **The starting value** is what's there with *no foam at all*. That's the air around the can. Nobody measured it here, and yet it's hidden in the numbers.

When you've read off both, turn the rule back round, and you have your curve.

**And then check it.** You can find the resistance of the air in a second way, from the bare can in the last step. If two quite different experiments give the same number, it's hard to believe that it's only luck.`,
    worked: { ask: 'With 1 blanket, a box needs 10 W to stay 40 degrees warmer than the room. With 3 blankets it needs 5 W. How much resistance does each blanket add, and how much is there without any?', steps: [
      'One blanket: 40 ÷ 10 = 4 degrees for each watt.',
      'Three blankets: 40 ÷ 5 = 8 degrees for each watt.',
      'Two more blankets added 8 − 4 = 4, so each adds **2**.',
      'Without any: 4 − 2 = **2**. So the bare box would need 40 ÷ 2 = 20 W.',
    ] },
    again: `You drive to work with a different number of stops each day, and look at your *speed*. With more stops the average speed falls, but in a strange bent way. Then you look at the *time* instead. Now it's simple: every stop adds two minutes, and with no stops at all it takes twenty. Same trips, same numbers. But one way of writing them down hides the rule, and the other shows it.`,
  },
  {
    id: 'where', part: 'model', title: 'Where does it all go?', words: ['bar chart'], problems: ['share', 'tworoads'], code: WAYS_CODE,
    read: `
Back to the question at the top of this lesson. Why does a lid keep tea hot?

You could guess. But you now have a way to measure, so let's do that. Somebody held a mug of water at 80 °C in a room at 20 °C, three times:

| The mug | Heater |
|---|---|
| open | 60.5 W |
| with a lid | 22.4 W |
| with a lid, and foam around it | 9.1 W |

**Change one thing at a time.** Between the first line and the second, only the lid is new. So the *difference* is what the lid stops. Between the second and the third, only the foam is new. So that difference is what the foam stops. If somebody had put on the lid and the foam together, you'd know that both help, and not which of them did the work.

**Is it really the steam?** That's what we said: the lid stops the steam. But a difference between two heaters doesn't say *steam* anywhere. It only says "something that a lid stops". So find a second road to the same number.

Steam is water that leaves, and you can weigh that. They put the open mug on kitchen scales, and in 5 minutes it became 5.0 g lighter. Each gram takes 2300 J with it. If those grams carry off about as many watts as the lid saves, then the explanation holds.

This is worth doing whenever you can. **One road gives you a number. Two roads that meet give you a reason to believe it.**

At the end you'll draw the parts next to each other, as columns whose height is the number. That's called a **bar chart**. It's for things that have *names* and not numbers: "steam" isn't bigger or smaller than "sides", so there's no axis to put them on.`,
    worked: { ask: 'A bakery uses 500 kg of flour a week. In a week without cakes it uses 380 kg. It normally bakes 240 cakes, with 0.5 kg of flour in each. Do both ways agree?', steps: [
      'By the difference: 500 − 380 = 120 kg go into the cakes.',
      'By the cakes: 240 × 0.5 = 120 kg.',
      'Two different roads, the same number. So the cakes explain the whole difference.',
      'They take 120 ÷ 500 × 100 = **24%** of the flour.',
    ] },
    again: `A room is loud, and you want to know what makes the noise. Switch off the fan and listen. Then switch off the radio too, and listen again. Each time, what has *gone* belongs to the thing you switched off. Switch off both at once, and you only know that it's quiet. And if you want to be sure about the fan, carry it into another room and listen to it alone.`,
  },
  {
    id: 'speed', part: 'model', title: 'From watts to minutes', words: [], problems: ['pace', 'shrinking'], code: COOL_CODE,
    read: `
Now you know how many watts leave the mug. But nobody at the table asks for watts. They ask: *when can I drink it?*

For that you need two things, and you have both:

- **How fast heat leaves**, in joules each second. That's this lesson.
- **What one degree is worth**, in joules. That's the heat capacity, from lesson 3.

Divide one by the other, and you get how many degrees it loses each second. Times 60, and it's degrees each minute:

> degrees each minute = watts × 60 ÷ heat capacity

**Try it on two things.** Our mug with its water has a heat capacity of 1110 J a degree, and with a lid it loses 22.4 W. A small iron spoon at the same temperature loses only 2.4 W, about a tenth of that. So does the spoon stay hot longer? No! One degree of the spoon is worth only 13.5 J. It loses little, but it *has* almost nothing. It takes both numbers to know.

**How long from 80 to 60 °C?** The easy way is to say: it loses so many degrees a minute, so 20 degrees take so many minutes. That's quick, and it will be wrong. Before you read on, think about why.

You worked out the watts at 80 °C. But when the tea is at 70 °C, the gap is smaller, so it loses less. The first degrees go quickly, and the last ones slowly. **The rule changes while you're using it.**

What can you do when a number won't stay the same? Cut the way into pieces. In a short piece, it hardly changes, so there the easy way is nearly right. Do one piece, look at the new gap, work out the new watts, and do the next.`,
    worked: { ask: 'A pot loses 0.5 W for each degree of gap, and one degree of it is worth 600 J. It is 40 degrees warmer than the room. How long does it take to get 20 degrees cooler? Do it in one piece, and then in two.', steps: [
      'One piece: 40 × 0.5 = 20 W. It has to lose 20 × 600 = 12,000 J, and 12,000 ÷ 20 = 600 seconds, so 10 minutes.',
      'Two pieces. The first 10 degrees at 20 W: 6000 ÷ 20 = 300 seconds.',
      'Now the gap is only 30 degrees, so it loses 30 × 0.5 = 15 W. The next 10 degrees: 6000 ÷ 15 = 400 seconds.',
      'Together 700 seconds, or **11.7 minutes**. It takes longer than the easy way said, because the flow gets smaller on the way.',
    ] },
    again: `You walk home from the station, 4 km, and you know that you do the first kilometre in 10 minutes. So it takes 40? Only if you never get tired. If each kilometre takes a little longer than the last, you have to add up the kilometres one by one: 10, 11, 13, 15. And if you want to be more exact, ask every 100 metres how fast you are.`,
  },
]

export const MODEL_GLOSSARY = [
  { id: 'holding', step: 'steady', term: 'Holding it steady', means: 'If a heater keeps a thing at the same temperature, what goes in is what goes out. So the watts of the heater tell you how fast heat is lost.', example: 'A heater of 19.9 W keeps a can 40 degrees warmer than the room, so the can loses 19.9 W.', cards: [
    { id: 'steady', ask: 'A heater of 25 W keeps a pot at exactly 60 °C. How many watts does the pot lose?', answer: 25, unit: 'W', tolerance: 0 },
  ] },
  { id: 'comprehension', step: 'steady', term: 'List comprehension (Python)', means: 'A list made in one line: [what to work out for name in list]. It does the same as an empty list, a loop and append.', example: '[2 * n for n in [1, 5, 7]] is [2, 10, 14].', cards: [
    { id: 'first', ask: 'What is the last number in `[n + 1 for n in [3, 4, 8]]`?', answer: 9, unit: '', tolerance: 0 },
  ] },
  { id: 'makestraight', step: 'wrap', term: 'Make it straight', means: 'If a rule bends, turn the numbers round until they should lie on a straight line. Then you can see whether they do, and read off a slope and a starting value that mean something.', example: 'Watts against foam bend. Gap ÷ watts against foam is straight: each mm adds 0.505, and the air alone is 2.02.', cards: [
    { id: 'turn', ask: 'A box needs 8 W to stay 40 degrees warmer than the room. What is its resistance, in degrees for each watt?', answer: 5, unit: '', tolerance: 0 },
    { id: 'why', ask: 'Which can your eye check better: whether dots lie on a straight line, or on a bent one?', accept: ['straight', 'straight line', 'straight one', 'on a straight line'], answer: 'a straight line' },
  ] },
  { id: 'barchart', step: 'where', term: 'Bar chart', means: 'Columns next to each other, whose heights are the numbers. For things that have names, and no order on an axis.', example: 'Steam 38 W, sides 13 W, the rest 9 W.', cards: [
    { id: 'word', ask: 'What do we call a picture with a column for each thing, as high as its number?', accept: ['bar chart', 'bar graph', 'barchart', 'column chart'], answer: 'a bar chart' },
  ] },
  { id: 'tworoads', step: 'where', term: 'Two roads to one number', means: 'Find an important number in two ways that have nothing to do with each other. If they agree, you can believe it.', example: 'The lid saves 38.1 W, and the lost grams of steam carry off 38.3 W.', cards: [
    { id: 'difference', ask: 'An open pot needs 90 W to stay hot, and 50 W with a lid. How many watts does the lid save?', answer: 40, unit: 'W', tolerance: 0 },
  ] },
  { id: 'pace', step: 'speed', term: 'How fast it cools', means: 'Degrees each minute = watts × 60 ÷ heat capacity. A thing cools quickly if it loses a lot, or if it holds little.', example: 'The mug: 22.4 × 60 ÷ 1110 = 1.2 degrees a minute. The spoon: 2.4 × 60 ÷ 13.5 = 10.7.', cards: [
    { id: 'one', ask: 'A cup loses 20 W, and one degree of it is worth 600 J. How many degrees does it lose each minute?', answer: 2, unit: 'degrees', tolerance: 0 },
  ] },
  { id: 'pieces', step: 'speed', term: 'Piece by piece', means: 'If a number changes on the way, cut the way into short pieces. In each piece, act as if it stayed the same, and then look again.', example: 'From 80 to 60 °C: 16.5 minutes in one piece, 19.1 in four, and 20.0 were measured.', cards: [
    { id: 'better', ask: 'Which comes closer to the truth when a number changes on the way: a few long pieces, or many short ones?', accept: ['many short ones', 'many short', 'short ones', 'many', 'many short pieces', 'short pieces'], answer: 'many short ones' },
  ] },
]
