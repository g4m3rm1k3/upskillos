// The problems of "Model it" in lesson 5.
import { choice, pick, round, show } from './problemKit.js'

const INSIDE = [
  { ask: 'A list is `a = [80]`. Then this runs three times: `a.append(a[-1] - 2)`. What is in the list?', answer: '[80, 78, 76, 74]', others: ['[80, 78, 78, 78]', '[78, 76, 74]', '[80, 74]'], steps: ['`a[-1]` is always the *latest* value.', 'First it is 80, so 78 goes in. Now the latest is 78, so 76 goes in, and then 74.', 'The 80 is still there at the front, so there are four values.'] },
  { ask: 'Your loop appends `a[0] - 2` in place of `a[-1] - 2`. What goes wrong?', answer: 'Every round starts from the first value, so the same number comes each time', others: ['Python stops with an error', 'Nothing, 0 and −1 are the same', 'The list runs backwards'], steps: ['`a[0]` is the first value of the list, and that never changes.', 'So each round gives the same result.', 'To go on from the last result, you need `a[-1]`.'] },
  { ask: 'A list begins with the temperature at minute 0, and then gets one value for each minute. Which value belongs to minute 30?', answer: 'temps[30]', others: ['temps[29]', 'temps[31]', 'temps[-30]'], steps: ['Python counts from 0.', '`temps[0]` is minute 0, and `temps[1]` is minute 1.', 'So the number in the brackets is the minute: `temps[30]`.'] },
  { ask: 'Your model starts at 80 °C, and does 60 rounds of one minute. How many values are in the list?', answer: '61', others: ['60', '59', '120'], steps: ['The list has one value before the first round: the start.', 'Each round adds one.', '1 + 60 = 61.'] },
]
const FAIR = [
  { ask: 'Your model uses the loss of a mug measured with a *heater*, and then predicts how it *cools*. It fits six readings to 0.2 degrees. Why is that a strong test?', answer: 'None of the six readings was used to make the model', others: ['Six is a large number', 'A heater is more exact than a thermometer', 'It isn\'t, because the mug is the same'], steps: ['The two numbers of the model came from another experiment.', 'So the cooling could easily have come out quite different.', 'It didn\'t. The model said something new, and it was true.'] },
  { ask: 'The misses of a model are −0.1, 0.2, −0.1, 0.1 and −0.2. What do you say?', answer: 'They are small and go both ways, so that is wobble', others: ['The model is always too low', 'The model is wrong, because the misses aren\'t 0', 'The misses grow with time'], steps: ['Every thermometer is off by a little.', 'Some misses are above 0 and some below, in no order.', 'If something were missing in the model, they would lean to one side.'] },
  { ask: 'The misses of a model (measured minus predicted) are 0.1, 0.9, 1.8, 2.5 and 3.1. What do you suspect?', answer: 'The cup really cools more slowly than the model says', others: ['That is ordinary wobble', 'The cup really cools faster than the model says', 'The thermometer gets worse with time'], steps: ['Measured minus predicted is above 0: the real tea is warmer.', 'And it gets more with every reading.', 'So the model loses too much. Its rate is too big.'] },
  { ask: 'You made a model for hot tea. What is the hardest fair test for it?', answer: 'Something quite different, such as a drink from the fridge', others: ['The same tea at the same temperature', 'The readings you made it with', 'The same readings, written down again'], steps: ['A test is worth something if the model could fail it.', 'With the same tea it can hardly fail.', 'If it is also right about a cold drink, then the idea behind it is right.'] },
]
const MILK = [
  { ask: 'Why is the coffee warmer after ten minutes if the milk goes in *first*?', answer: 'It is less hot at once, so it loses less in those ten minutes', others: ['Milk makes heat', 'Cold milk gets warm in ten minutes by itself', 'The order can\'t make a difference'], steps: ['The milk takes the same heat out of the coffee, now or later.', 'But with the milk in it the coffee has a smaller gap to the room.', 'So less heat gets out while you wait.'] },
  { ask: 'You want to drink your coffee as *soon* as possible, and it is too hot. When do you add the cold milk?', answer: 'At the end, because hot coffee loses heat faster', others: ['At once, because then it is cooler from the start', 'It makes no difference', 'Half now and half later'], steps: ['You want to lose as much heat as possible.', 'The hotter it is, the more it loses each minute.', 'So let it stand as hot as it is, and add the milk just before you drink.'] },
  { ask: 'A model says that a cup needs 27 minutes to get to 55 °C. It counts in whole minutes. What do you know?', answer: 'It gets there between minute 26 and minute 27', others: ['It gets there at exactly 27 minutes', 'It gets there after minute 27', 'Nothing, because it isn\'t exact'], steps: ['The loop stopped at the first minute that was not above 55 °C any more.', 'At minute 26 it was still above.', 'So it passed 55 °C somewhere in that minute.'] },
  { ask: 'Why is a model useful for the question "milk now or later?"', answer: 'It can try both with exactly the same cup, and the kitchen can\'t', others: ['A model is always right', 'You can\'t measure milk', 'It saves you the coffee'], steps: ['In a kitchen the second coffee is never quite like the first.', 'A difference of a degree or two would be lost in that.', 'In the model everything but the milk is the same. So the difference is the milk.'] },
]
const FINER = [
  { ask: 'You make the step of your model smaller and smaller. The answers are 35.7, 36.9, 37.6, 37.9 and 38.0. What do you conclude?', answer: 'They settle down, a little above 38', others: ['They will grow for ever', 'The first one was the best', 'The model is broken, because the answers differ'], steps: ['Look at the differences: 1.2, 0.7, 0.3, 0.1.', 'They get smaller and smaller.', 'So the answers creep up to one number, not far above 38.'] },
  { ask: 'How can you find out whether your step is small enough?', answer: 'Halve it, and see if the answer hardly changes', others: ['Always use one minute', 'Make it as big as possible', 'Ask whether the answer is a round number'], steps: ['If the step is too big, a smaller one gives a different answer.', 'If the answer stays the same, the step no longer matters.', 'So try it. It costs only one more run.'] },
  { ask: 'Why do big steps make the tea too cold in our model?', answer: 'They use the gap from the start of the step, when it was biggest', others: ['Because fewer steps mean less heat', 'Because big steps take longer', 'They don\'t, they make it too hot'], steps: ['During a step, the model keeps the loss as it was at the beginning.', 'Really the loss gets smaller all the time.', 'So the model takes out too much, and more so when the step is long.'] },
  { ask: 'A step of 0.001 minutes gives nearly the same answer as one of 0.1. Why not always take 0.001?', answer: 'It takes 100 times as many rounds, and you win almost nothing', others: ['Because small steps are less exact', 'Because Python has no numbers that small', 'Because the tea would get too warm'], steps: ['The answer has already settled down.', 'But the computer has to do 100 times the work.', 'So take a step that\'s small enough, and no smaller.'] },
]

export const MODEL_KINDS = {
  rounds: { step: 'minutes', make: (random) => {
    const start = pick(random, [40, 60, 100]), by = pick(random, [3, 4, 5]), n = pick(random, [4, 5, 6]), answer = start - by * n
    return {
      ask: `What does this print?\n\n~~~python\na = [${start}]\nfor m in range(${n}):\n    a.append(a[-1] - ${by})\nprint(a[-1])\n~~~`, answer, unit: '', tolerance: 0,
      steps: [`\`range(${n})\` makes ${n} rounds.`, `Each round takes ${by} off the latest value: ${Array.from({ length: n + 1 }, (_, i) => start - by * i).join(' → ')}.`, `The last one is ${answer}.`],
      slips: [{ value: start - by, say: `That is after one round. \`range(${n})\` makes ${n}.` }, { value: start - by * (n - 1), say: `You did one round too few. \`range(${n})\` counts 0 to ${n - 1}, and that is ${n} rounds.` }, { value: start, say: 'That is the first value. `a[-1]` is the last.' }],
    }
  } },
  inside: { step: 'minutes', make: (random) => choice(random, pick(random, INSIDE)) },

  fairtest: { step: 'testcup', make: (random) => choice(random, pick(random, FAIR)) },
  jump: { step: 'testcup', make: (random) => {
    const [kept, n] = pick(random, [[0.5, 2], [0.5, 3], [0.9, 2], [0.8, 2], [0.5, 4]]), gap = pick(random, [40, 80]), room = pick(random, [10, 20]), all = round(kept ** n, 4), left = round(gap * all, 1), answer = round(room + left, 1)
    return {
      ask: `What does \`print(${room} + ${gap} * ${kept} ** ${n})\` print?`, answer, unit: '', tolerance: 0.01,
      steps: [`\`**\` comes first: ${Array(n).fill(kept).join(' × ')} = ${all}.`, `Then ${gap} × ${all} = ${left}.`, `Then ${room} + ${left} = ${answer}.`],
      slips: [{ value: round(room + gap * kept * n, 1), say: `\`**\` isn't \`*\`. It means ${kept}, ${n} times, multiplied together.` }, { value: round((room + gap) * all, 1), say: 'You added first. `**` comes first, then `*`, and `+` last.' }, { value: round(room + (gap * kept) ** n, 1), say: `Only the ${kept} is raised, and not the ${gap}. \`**\` comes before \`*\`.` }],
    }
  } },

  ask: { step: 'questions', make: (random) => {
    const gap = pick(random, [40, 64, 80]), room = pick(random, [10, 20]), rounds = pick(random, [2, 3]), goal = room + gap / 2 ** rounds + 1, answer = rounds
    return {
      ask: `A thing loses *half* of its gap each minute. It starts at **${room + gap} °C**, in a room at **${room} °C**. A \`while\` loop goes on as long as it is above **${goal} °C**. How many minutes does it count?`, answer, unit: 'minutes', tolerance: 0,
      steps: [`The gaps, minute by minute: ${Array.from({ length: rounds + 1 }, (_, i) => gap / 2 ** i).join(' → ')}.`, `So the temperatures are ${Array.from({ length: rounds + 1 }, (_, i) => room + gap / 2 ** i).join(' → ')} °C.`, `${room + gap / 2 ** rounds} is the first that isn't above ${goal}. So it counts ${answer}.`],
      slips: [{ value: rounds + 1, say: 'You counted the start too. The first round ends at minute 1.' }, { value: rounds - 1, say: 'It is still above the goal then, so the loop goes round once more.' }],
    }
  } },
  milk: { step: 'questions', make: (random) => choice(random, pick(random, MILK)) },

  toocoarse: { step: 'finer', make: (random) => {
    const per = pick(random, [2, 3, 5]), size = pick(random, [10, 20, 30, 40]), gap = pick(random, [20, 40, 60]), room = 20, share = round(per * size / 100, 2), drop = round(share * gap, 1), answer = round(room + gap - drop, 1)
    return {
      ask: `A cup loses **${per}%** of its gap each minute. It is at **${room + gap} °C**, in a room at **${room} °C**. Somebody takes **one single step of ${size} minutes**. What temperature does the model give?`, answer, unit: '°C', tolerance: 0.05,
      steps: [`In one step it loses ${size} × ${per}% = ${Math.round(share * 100)}% of the gap.`, `That is ${gap} × ${share} = ${drop} degrees.`, `${room + gap} − ${drop} = ${show(answer)} °C.${share > 1 ? ' That\'s colder than the room, which is nonsense. The step is far too big.' : share === 1 ? ' That\'s exactly the temperature of the room, and much too cold for a cup after so short a time.' : ''}`],
      slips: [{ value: room, say: 'It *should* not go below the room. But what does the model say, if you do the sum?' }, { value: round(room + gap - per * gap / 100, 1), say: `That is a step of one minute. This one has ${size}.` }].filter(slip => Math.abs(slip.value - answer) > 0.15),
    }
  } },
  finer: { step: 'finer', make: (random) => choice(random, pick(random, FINER)) },
}
