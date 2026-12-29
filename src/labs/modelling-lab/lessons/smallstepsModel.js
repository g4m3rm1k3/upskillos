// The "Model it" half of lesson 6. The learner's program is in stepsProgram.js.
import { BIG_CODE, EXACT_CODE, MOMENT_CODE, SETTLE_CODE } from './stepsProgram.js'

export const modelSteps = [
  {
    id: 'settling', part: 'model', title: 'Watch the limit', words: [], problems: ['trick', 'mathexp'], code: SETTLE_CODE,
    read: `
On paper you did two steps, and four. Python can do a million. So let's see with our own eyes what was claimed on the last pages:

1. What's left of the gap settles on **0.3679**, when the steps get smaller.
2. That number is **1 ÷ e**.
3. The miss is cut in half when you take twice as many steps.
4. From two rough answers, you can guess the true one.

Don't just believe them. Each of them is something that you can check, and each could turn out to be wrong.

**How do you check number 3?** "Twice the steps, half the miss" is another way to say: the miss *times* the number of steps stays the same. You've used that before. When one thing doubles and the other is halved, the two multiplied don't change. That's how you found the rule for the metals in lesson 3.

So multiply each miss by its number of steps. If the claim is true, you get the same number every time. And if it's only true for *small* steps, you'll see that as well: the first few will be different, and then the numbers will settle.

**Where does Python keep e?** In a part of it called \`math\`. You load it at the top of your program, like the drawing library.`,
    worked: { ask: 'A method is off by 0.8 with 5 steps, 0.42 with 10, 0.205 with 20 and 0.1 with 40. Is the miss cut in half each time? Check it by multiplying.', steps: [
      '0.8 × 5 = 4. 0.42 × 10 = 4.2. 0.205 × 20 = 4.1. 0.1 × 40 = 4.',
      'It stays at about 4, although the steps went from 5 to 40.',
      'So the miss is about **4 ÷ the number of steps**, and twice the steps give half the miss.',
      'Now you can plan ahead. To be off by only 0.01, you need 4 ÷ 0.01 = 400 steps.',
    ] },
    again: `A friend says: "My shortcut is always half as long when I leave twice as early." You don't argue. You take a notebook, write down both numbers for a week, and multiply them each day. If the claim is right, it's the same number every day. It takes a week, and then nobody has to believe anybody.`,
  },
  {
    id: 'exact', part: 'model', title: 'The formula meets the tea', words: [], problems: ['rounding', 'middle'], code: EXACT_CODE,
    read: `
Back to the mug from lesson 5. Your steps of one minute fitted the six readings to within 0.2 degrees. Now you have the formula. It's what endlessly many steps would give, so it's *better* than your steps. Then it must fit the readings better too. Mustn't it?

Look and see. You'll find something odd, and it's one of the most useful things that can happen to a modeller.

**A sharper tool shows new faults.** As long as your steps were rough, you couldn't tell whether a miss of 0.2 degrees came from the steps, or from the thermometer, or from the numbers you put in. Take away one of them, and the others stand in the light.

**Where did the numbers come from?** The rate was 0.37 × 60 ÷ 1110 = 0.02. The 0.37 is what the mug loses for each degree of gap. In lesson 4, a heater of 22.4 W held it at a gap of 60 degrees. And 22.4 ÷ 60 isn't 0.37. It's 0.3733…, and somebody rounded it.

Under 1% doesn't sound like much. But wait until you see the misses.

**And if you have to take steps?** For most rules there is no formula, so good steps are worth a lot. The trouble with ours is that they use the gap from the *start* of the step. What about the gap from its **middle**? In the first half the real gap is bigger than that, and in the second it's smaller. The two mistakes nearly cancel.

To know the middle, you first take half a step, just to look. Then you go back, and take the whole step with what you saw.`,
    worked: { ask: 'A gap of 100 degrees loses 10% a minute. Take one step of 2 minutes, first the plain way, and then with the middle. The formula says 81.9.', steps: [
      'Plain: 2 minutes take 20% of 100, so 80 are left. Off by 1.9.',
      'Now with the middle. Half a step, to look: 10% of 100 goes, so in the middle the gap is 90.',
      'Go back to the start. The whole step takes 20% *of 90*, which is 18.',
      '100 − 18 = **82**. Off by only 0.1. That was one more small sum, and it\'s nearly 20 times better.',
    ] },
    again: `You clean your glasses, and suddenly you see how dusty the table is. The dust was there before. A better view doesn't make the world worse. It only stops hiding it. Whenever you improve one part of a model, look at the others again. Something that was good enough yesterday may now be the worst part of all.`,
  },
  {
    id: 'moment', part: 'model', title: 'Measure the speed of a moment', words: [], problems: ['quotient', 'sign'], code: MOMENT_CODE,
    read: `
You began with a rule: *at every moment, the tea cools at its rate times its gap*. From that came the steps, and from the steps came the formula. Now close the circle. Does the *formula* really obey the *rule*? At every moment, and not only at the start?

To find out, you need the speed at any moment. And you know how to get that:

> speed ≈ (temperature a little later − temperature now) ÷ the little time

(The sign ≈ means "is nearly".)

**Which way round?** Always *later minus earlier*. The tea gets colder, so the result is below 0. That's as it should be. The minus says "down". For a drink that warms up, it comes out above 0, with the very same line of Python.

**How little is little?** Try 10 minutes, then 1, then 0.1, and see where it settles. Don't put in 0, because 0 ÷ 0 says nothing. A thousandth of a minute will do.

**Then test the rule.** Take five moments, spread over 80 minutes. For each, work out the speed and the gap, and draw one against the other. If the rule holds at every moment, all the dots must lie on *one* straight line, which goes through 0. And its slope must be the rate, with a minus.

If only one of them were off that line, the formula would be wrong.

You'll end with something you can see: the line that only *touches* the curve at its start. It shows where the tea would go if it kept its first speed. Where it meets the room, you'll find an old friend.`,
    worked: { ask: 'A tank holds 40 litres. One minute later it holds 38.1, and 0.1 minutes later it held 39.8. How fast does it lose water at the start? Which of the two is the better answer?', steps: [
      'Over a minute: (38.1 − 40) ÷ 1 = −1.9 litres a minute.',
      'Over 0.1 minutes: (39.8 − 40) ÷ 0.1 = −0.2 ÷ 0.1 = −2 litres a minute.',
      'It gets slower as it empties, so the shorter time is closer to the start.',
      'So about **−2 litres a minute**. The minus says that it goes down.',
    ] },
    again: `A photo of a runner shows no speed. Everybody in it stands still. But take two photos, a hundredth of a second apart, and lay one over the other. Now you see how far the runner got. Divide by the hundredth, and you have the speed at that moment. Two photos an hour apart would only tell you where they went for lunch.`,
  },
  {
    id: 'toobig', part: 'model', title: 'When steps explode', words: [], problems: ['factor', 'swing'], code: BIG_CODE,
    read: `
Until now, a step that was too big made the answer *a bit* wrong. Halve the step, halve the miss. So you might think: if I'm in a hurry, I'll take big steps, and live with a rough answer.

Careful. There's a point where it goes from "rough" to "madness".

**Follow one step.** It takes away the share rate × size, and leaves 1 − rate × size. For our mug, the rate is 0.02:

| Step | Takes | Leaves |
|---|---|---|
| 20 minutes | 0.4 | 0.6 |
| 50 minutes | 1 | 0 |
| 80 minutes | 1.6 | −0.6 |
| 110 minutes | 2.2 | −1.2 |

- **0.6** is fine. The gap shrinks and stays on its side.
- **0** is the case we had: all gone in one step.
- **−0.6** means that the gap is on the *other side* of the room. The tea has jumped past it, and is now colder than the room. The next step throws it back. But each swing is smaller than the last, so in the end it does arrive.
- **−1.2** jumps past the room as well, and lands *further away* than it started. So the next jump is even bigger, and the next bigger still.

That last one never settles. It **explodes**. In a real program there's no warning. You get numbers, and they look as if they had been worked out with care.

**So there are two questions about a step, and not one.** Is it small enough to be *exact*? And, before that, is it small enough not to *explode*? For our cup, you need rate × size below 1 to stay sensible, and below 2 not to explode.

You'll meet this again when you simulate heat in a metal bar, and machines that shake. It's among the first things that a professional checks.`,
    worked: { ask: 'A small metal part has a rate of 0.5 a minute. You use steps of 1 minute, as for the tea. Is that all right? What about 3 minutes, and 5?', steps: [
      '1 minute: takes 0.5, leaves 0.5. It doesn\'t swing. But it\'s rough, since half of the gap goes in a single step.',
      '3 minutes: takes 1.5, leaves −0.5. It swings from side to side, and calms down.',
      '5 minutes: takes 2.5, leaves **−1.5**. It explodes.',
      'What was fine for a mug isn\'t fine for a small part. The faster a thing changes, the smaller the step has to be.',
    ] },
    again: `You steer a boat towards a lighthouse. It's a little to the left, so you turn left. If you turn too far, it's soon on your right, and you turn back. A sailor who overdoes it a bit goes in zigzags, but arrives. One who overdoes it more and more, each time by more than the last, ends up going in circles. Nothing is wrong with the lighthouse, and nothing is wrong with the boat.`,
  },
]

export const MODEL_GLOSSARY = [
  { id: 'mathmodule', step: 'settling', term: 'math.exp (Python)', means: 'import math loads a part of Python with more calculations. math.exp(x) is e with exponent x.', example: 'math.exp(-1) is 0.368, and math.exp(0) is 1.', cards: [
    { id: 'zero', ask: 'What does `math.exp(0)` give?', answer: 1, unit: '', tolerance: 0 },
  ] },
  { id: 'hiddenerror', step: 'exact', term: 'A sharper model shows new faults', means: 'Small mistakes hide behind bigger ones, or cancel each other. When you improve one part, look at the misses again.', example: 'With the exact formula all six misses were below 0. The cause: 0.3733 had been rounded to 0.37.', cards: [
    { id: 'lean', ask: 'Misses that come from wobble go both ways. If they all lean to one side, is that still wobble?', accept: ['no', 'nope', 'not wobble'], answer: 'no' },
  ] },
  { id: 'midpoint', step: 'exact', term: 'The middle step', means: 'Take half a step only to look, go back, and take the whole step with the value from the middle. Half the step then gives a quarter of the miss.', example: 'The tea after an hour, in steps of 10 minutes: off by 2.3 degrees the plain way, and by 0.17 with the middle.', cards: [
    { id: 'quarter', ask: 'With the middle step, a model is off by 0.4. You halve the step. By how much is it off now, about?', answer: 0.1, unit: '', tolerance: 0.001 },
  ] },
  { id: 'shorttime', step: 'moment', term: 'Speed at a moment', means: '(a little later − now) ÷ the little time. Below 0 means that it goes down. Make the time shorter until the answer settles.', example: '(79.88 − 80) ÷ 0.1 = −1.2 degrees a minute.', cards: [
    { id: 'minus', ask: 'A cup goes from 50 °C to 49.9 °C in 0.1 minutes. What is its speed, in degrees a minute? Mind the sign.', answer: -1, unit: 'degrees a minute', tolerance: 0.001, slips: [{ value: 1, say: 'The size is right. Later minus earlier is below 0, because it cools.' }] },
  ] },
  { id: 'unstable', step: 'toobig', term: 'Steps that explode', means: 'If a step takes more than the whole gap, the model jumps to the other side. If it takes more than twice the gap, each jump is bigger than the last.', example: 'At a rate of 0.02, a step of 110 minutes leaves 1 − 2.2 = −1.2 of the gap. It never settles.', cards: [
    { id: 'biggest', ask: 'A cup loses 0.1 of its gap each minute. From what step size on, in minutes, does the model jump past the room?', answer: 10, unit: 'minutes', tolerance: 0 },
  ] },
]
