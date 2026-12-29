// The problems of "Model it" in lesson 6.
import { choice, pick, round, show } from './problemKit.js'

const MATHEXP = [
  { ask: 'What does `math.exp(-1)` work out?', answer: 'e⁻¹, which is 0.368', others: ['e × −1, which is −2.718', '−1 × −1, which is 1', '10⁻¹, which is 0.1'], steps: ['`math.exp(x)` is e with exponent x.', 'The exponent is −1, so it is 1 ÷ e.', '1 ÷ 2.718 = 0.368.'] },
  { ask: 'What does `math.exp(0)` give?', answer: '1', others: ['0', '2.718', 'An error'], steps: ['It is e with exponent 0.', 'Any number with exponent 0 is 1.', 'So it gives 1.0.'] },
  { ask: 'Your program says "name \'math\' is not defined". What is missing?', answer: 'The line `import math`, at the top', others: ['The word `return`', 'A file called math', 'Brackets after `exp`'], steps: ['`exp` lives in a part of Python called `math`.', 'Python only loads it when you ask for it.', 'That is what `import math` does.'] },
  { ask: 'Which line gives the temperature after `t` minutes, for a room at 20 °C, a first gap of 50 degrees and a rate of 0.03?', answer: '20 + 50 * math.exp(-0.03 * t)', others: ['20 + 50 * math.exp(0.03 * t)', '70 * math.exp(-0.03 * t)', '20 + 50 * math.exp(-0.03) * t'], steps: ['It begins with the room, plus what is left of the gap.', 'The time belongs *inside* the exponent, with a minus, because the gap shrinks.', 'Without the minus it would grow. With `* t` outside, it wouldn\'t be exponential.'] },
]
const ROUNDING = [
  { ask: 'You replace steps of a minute by the exact formula. The misses were small and went both ways. Now they are all below 0. What do you think?', answer: 'A number that went in is a bit off, and the steps were hiding it', others: ['The formula is wrong', 'Steps are better than formulas', 'The thermometer has got worse'], steps: ['The formula does exactly what the rule says.', 'If all misses lean one way, something in the rule isn\'t right.', 'The steps were off in the other direction, and the two mistakes nearly cancelled out.'] },
  { ask: 'Two mistakes in a model cancel each other, so its answers are good. Why is that dangerous?', answer: 'In another situation they may add up', others: ['It isn\'t, the answers are good', 'Because the computer notices', 'Because it takes twice as long'], steps: ['They cancel for *this* cup and *this* time.', 'Change something, and one of them may grow while the other doesn\'t.', 'So it\'s better to find both than to be lucky.'] },
  { ask: 'Somebody measured 0.3733, wrote down 0.37, and you use it. When does that matter?', answer: 'When the rest of your model is more exact than that', others: ['Never, because it is under 1%', 'Always', 'Only if the number is negative'], steps: ['It is 1% off.', 'If your steps are off by 5%, nobody will notice.', 'But if everything else is exact, this 1% is the biggest mistake you have left.'] },
  { ask: 'The misses of a model are −0.2, −0.2, −0.3 and −0.2. What do you do first?', answer: 'Look for a cause that makes the model too warm', others: ['Nothing, they are small', 'Add 0.2 to every measurement', 'Leave out the −0.3'], steps: ['Wobble goes both ways, and this doesn\'t.', 'Measured minus predicted is below 0, so the model says too much each time.', 'Something has to make it too warm: a rate that is a little too small, for example.'] },
]
const MIDDLE = [
  { ask: 'Why is a step better if it uses the gap from its *middle*?', answer: 'The first half has a bigger gap and the second a smaller one, and that nearly evens out', others: ['Because the middle is always right', 'Because then there are fewer steps', 'Because the gap doesn\'t change in the middle'], steps: ['At the start of a step the gap is too big for the rest of it.', 'At the end it would be too small.', 'The middle is too small for the first half and too big for the second, so the two mistakes cancel.'] },
  { ask: 'Method A is off by 2.0, 1.0 and 0.5 when you halve the step. Method B by 0.4, 0.1 and 0.025. What happens to B when you halve the step once more?', answer: 'It is off by about 0.006', others: ['It is off by about 0.0125', 'It is off by 0', 'It is off by 0.25'], steps: ['From 0.4 to 0.1 and to 0.025: a quarter each time.', 'A quarter of 0.025 is about 0.006.', 'That is why B is so much better. Every halving helps twice as much.'] },
  { ask: 'The middle step needs twice as much work as the plain one. Is it worth it?', answer: 'Yes, because its miss shrinks much faster than the work grows', others: ['No, twice the work is twice the work', 'No, because the plain one is exact', 'Only if the room is cold'], steps: ['With twice the work, the plain way halves its miss.', 'In our cup, the middle step was off by 0.17 in place of 2.3.', 'That is 14 times better, for twice the work.'] },
  { ask: 'How do you find the temperature in the middle of a step, before you have made the step?', answer: 'Take half a plain step first, only to look', others: ['Guess it', 'Measure it', 'Take the average of start and room'], steps: ['You don\'t know the middle exactly.', 'But half a plain step gets you close to it.', 'Read the gap there, go back to the start, and take the whole step with it.'] },
]
const SIGN = [
  { ask: 'The speed of the tea comes out as −1.2 degrees a minute. What does the minus mean?', answer: 'It gets colder', others: ['There is a mistake', 'It is below zero', 'Time runs backwards'], steps: ['Speed is later minus earlier, divided by the time.', 'Later it is colder, so the difference is below 0.', 'The minus only says in which direction it goes: down.'] },
  { ask: 'For a drink from the fridge, in a warm room, the speed is…', answer: 'above 0, and gets smaller', others: ['above 0, and gets bigger', 'below 0, and gets smaller', '0, because it is cold'], steps: ['The drink gets warmer, so later minus earlier is above 0.', 'The gap to the room shrinks.', 'So it warms up more and more slowly.'] },
  { ask: 'You draw the speed of the tea against its gap, for many moments. All dots lie on a straight line through 0. What does that show?', answer: 'The speed is always the same share of the gap', others: ['The tea cools at the same speed all the time', 'The gap never changes', 'The formula is a straight line'], steps: ['A straight line through 0 means proportional.', 'Twice the gap, twice the speed.', 'That is exactly the rule we began with. The formula obeys it at every moment.'] },
  { ask: 'Why not simply use a time of 0 when you work out the speed at one moment?', answer: 'Then you divide 0 by 0, and that says nothing', others: ['Because Python can\'t count to 0', 'Because the speed would be 0', 'Because time is never 0'], steps: ['In no time, nothing changes: 0 degrees.', '0 ÷ 0 has no answer, and Python stops with an error.', 'So take a very short time, and look at what the answers head for.'] },
]
const SWING = [
  { ask: 'A model of a cooling cup gives 80, −16, 42, 7, 28, 15 °C, in a room at 20 °C. What is going on?', answer: 'The step is too big, so it jumps over the room each time', others: ['The cup is being heated and cooled', 'That is ordinary wobble', 'The room is changing its temperature'], steps: ['It goes above 20, below, above, below.', 'A cup can\'t do that by itself.', 'Each step takes away more than the whole gap, so it lands on the other side.'] },
  { ask: 'A step takes 2.2 times the gap away. What happens over many steps?', answer: 'The swings get bigger and bigger', others: ['It settles at the room', 'It settles at 2.2', 'The swings get smaller'], steps: ['Taking 2.2 times the gap leaves 1 − 2.2 = −1.2 of it.', 'So it is on the other side, and 1.2 times as far away.', 'Next time it\'s 1.2 times further still, and so on.'] },
  { ask: 'Your simulation of a bridge suddenly shows it swinging by 10 million metres. What do you check first?', answer: 'Whether the step size is too big', others: ['Whether the bridge is really that long', 'Whether the computer is fast enough', 'Whether a bridge can break'], steps: ['Numbers that explode are typical of steps that are too big.', 'So halve the step.', 'If the huge numbers disappear, they came from the steps, and not from the bridge.'] },
  { ask: 'In a cold shower you turn the tap far too much, then it\'s too hot, and you turn it far back. What does that have in common with our model?', answer: 'Each correction is bigger than what was needed', others: ['Water cools like tea', 'Both use an exponent', 'Nothing at all'], steps: ['You correct by more than the gap.', 'So you land on the other side, and correct too much again.', 'With smaller corrections, you would get there calmly.'] },
]

export const MODEL_KINDS = {
  trick: { step: 'settling', make: (random) => {
    const truth = pick(random, [12, 25, 40, 64]), miss = pick(random, [2, 3, 4, 6]), up = pick(random, [1, -1]), n = pick(random, [10, 20, 50]), a = truth - up * miss, b = truth - up * miss / 2, answer = truth
    return {
      ask: `A model says **${a}** with ${n} steps, and **${b}** with ${n * 2}. Its miss is cut in half when the steps are doubled. What is your best guess for the true answer?`, answer, unit: '', tolerance: 0.01,
      steps: [`It moved by ${b} − ${a} = ${show(round(b - a, 1))}.`, 'That was one half of the miss, so the same is still to come.', `${b} ${up > 0 ? '+' : '−'} ${miss / 2} = ${answer}.`],
      slips: [{ value: b, say: 'That is the better of the two. But it is still off by as much as it just moved.' }, { value: (a + b) / 2, say: 'The average lies between the two. The truth lies *further on*, in the direction it moved.' }],
    }
  } },
  mathexp: { step: 'settling', make: (random) => choice(random, pick(random, MATHEXP)) },
  rounding: { step: 'exact', make: (random) => choice(random, pick(random, ROUNDING)) },
  middle: { step: 'exact', make: (random) => choice(random, pick(random, MIDDLE)) },

  quotient: { step: 'moment', make: (random) => {
    const start = pick(random, [40, 60, 75]), speed = pick(random, [0.5, 0.8, 1.5, 2]), time = pick(random, [0.1, 0.2, 0.5]), change = round(speed * time, 2), later = round(start - change, 2), answer = -speed
    return {
      ask: `A cup is at **${start} °C**. After **${time} minutes** it is at **${later} °C**. What is its speed, in degrees a minute? (Later minus earlier, divided by the time.)`, answer, unit: 'degrees a minute', tolerance: 0.01,
      steps: [`Later minus earlier: ${later} − ${start} = −${change} degrees.`, `Divided by the time: −${change} ÷ ${time} = ${show(answer)} degrees a minute.`],
      slips: [{ value: speed, say: 'The size is right. But it gets colder, so later minus earlier is below 0.' }, { value: -change, tolerance: 0.004, say: `That is the change in ${time} minutes. How much is it for a whole minute?` }],
    }
  } },
  sign: { step: 'moment', make: (random) => choice(random, pick(random, SIGN)) },

  factor: { step: 'toobig', make: (random) => {
    const [per, size] = pick(random, [[2, 10], [2, 80], [5, 30], [5, 10], [1, 150], [4, 60], [2, 110]]), takes = round(per * size / 100), kept = round(1 - takes), gap = pick(random, [10, 20, 50]), answer = round(gap * kept, 1)
    return {
      ask: `A cup loses **${per}%** of its gap each minute, and the model takes steps of **${size} minutes**. The gap is **${gap} degrees**. What gap does the model have after **one step**?`, answer, unit: 'degrees', tolerance: 0.05,
      steps: [`One step takes ${size} × ${per}% = ${Math.round(takes * 100)}% of the gap, so ${takes} times the gap.`, `1 − ${takes} = ${show(kept)} of it stays.`, `${gap} × ${show(kept)} = ${show(answer)} degrees.${kept < -1 ? ' On the other side of the room, and further away than before. It explodes.' : kept < 0 ? ' It jumped over the room to the other side.' : ' It is still on the same side, so this step is fine.'}`],
      slips: [{ value: 0, say: 'A real cup would stop at the room. But the model does what the numbers say, even if it is nonsense.' }, { value: round(gap * takes, 1), say: 'That is what the step takes away. What is left?' }, { value: -answer, say: 'The size is right, but which side of the room is it on?' }].filter(slip => Math.abs(slip.value - answer) > 0.15),
    }
  } },
  swing: { step: 'toobig', make: (random) => choice(random, pick(random, SWING)) },
}
