// The problems of "Model it" in lesson 3.
import { choice, pick, round, show } from './problemKit.js'

const SHIFT = [
  { ask: 'Pieces of 100, 200 and 400 g of one metal give a specific heat of 0.39, 0.40 and 0.38. What does that tell you?', answer: 'The number belongs to the metal, and the readings wobble a little', others: ['Bigger pieces have a smaller specific heat', 'The method is useless, because the numbers differ', 'They are three different metals'], steps: ['They differ by very little, and in no order.', 'The size of the piece went up by 4 times, and the number stayed.', 'So it belongs to the material, and the small differences are wobble.'] },
  { ask: 'Pieces of 100, 200, 300 and 400 g give 0.30, 0.34, 0.37 and 0.39. The bigger the piece, the bigger the number. What do you suspect?', answer: 'Something steals heat, and it matters more for small pieces', others: ['That is ordinary wobble', 'Big pieces really have a bigger specific heat', 'The average, 0.35, must be right'], steps: ['The numbers climb in order, so this isn\'t wobble.', 'A gram doesn\'t know how big the piece is that it belongs to. So the cause is in the experiment.', 'Small pieces cool faster on the way, for example. That makes their number too low.'] },
  { ask: 'You have five readings for the specific heat, all between 0.89 and 0.91. Why take the average, and not the one you like best?', answer: 'In the average, errors up and errors down partly cancel out', others: ['The average is always exactly right', 'Because five is more than one', 'It makes no difference which one you take'], steps: ['Each reading is a little off, some too high and some too low.', 'Added together, those errors work against each other.', 'So the average is usually nearer to the truth than a single one. It is still not perfect.'] },
  { ask: 'A metal gives 0.45 J for a gram and a degree. What can you conclude?', answer: 'It could well be iron, but another check would help', others: ['It is certainly iron', 'It can\'t be iron, because the number isn\'t exact', 'It is water'], steps: ['Iron has 0.45, so it fits.', 'But other materials can have nearly the same number, as china and aluminium do.', 'A second test, such as a magnet or its weight for its size, makes it much surer.'] },
]
const BEND = [
  { ask: 'You stir hot water into a cup of cold water, more and more of it. What does the graph of the final temperature look like?', answer: 'It climbs, and flattens below the temperature of the hot water', others: ['It climbs in a straight line for ever', 'It climbs above the hot water, and then falls', 'It stays level, because water is water'], steps: ['Think of the ends. With no hot water it is cold.', 'With a huge amount it is nearly as hot as the hot water, and it can never be hotter.', 'So it climbs and flattens under that limit.'] },
  { ask: 'A straight rule and a bent rule both fit your five readings. How do you find out which is right?', answer: 'Measure where the two disagree the most', others: ['Take the straight one, because it is simpler', 'Measure the same five again', 'Take the average of both rules'], steps: ['Where they agree, a measurement can\'t tell them apart.', 'Further out they say different things.', 'So measure there, and let nature decide.'] },
  { ask: 'Your rule says that a metal from water at 100 °C will heat a cup to 130 °C. What do you say, before you measure anything?', answer: 'It is impossible, because heat only flows from hot to cold', others: ['It is possible with enough metal', 'It is possible, if the metal is lead', 'It is only off by 30%, so the rule is fairly good'], steps: ['The metal is at 100 °C at the most.', 'When the water gets to that, nothing flows any more.', 'So nothing above 100 °C can come out, and the rule must be wrong there.'] },
  { ask: 'Why does it take many points to draw a bent rule, when a straight one needs only two?', answer: 'Between two points of a straight line there is nothing new, but a bent one changes direction', others: ['Python can only draw straight rules with two points', 'Because bent rules are less exact', 'Because there are more measurements'], steps: ['Joining two points makes a straight piece.', 'A bend made of straight pieces looks smooth only if the pieces are short.', 'So you work it out at many places, close together.'] },
]
const VALLEY = [
  { ask: 'You draw the total miss for every setting of a number in your model. It falls, reaches a lowest point and climbs again. Which setting do you take?', answer: 'The one at the lowest point', others: ['The one where the line begins', 'The highest one, because it is the strongest', 'The one where the miss is exactly the average'], steps: ['Up the side is how *bad* each setting is.', 'So less is better.', 'The best setting is at the bottom of the valley.'] },
  { ask: 'With the best setting, your total miss is 0.3 and not 0. What does that mean?', answer: 'The readings wobble a little, so no setting can hit all of them', others: ['The setting must be wrong', 'You have to try more settings until it is 0', 'The model has nothing to do with the measurements'], steps: ['Each reading is a tiny bit off by itself.', 'A rule can\'t follow every wobble, and it shouldn\'t.', 'So a small rest is normal. What matters is how much smaller it is than with the other settings.'] },
  { ask: 'Two misses are −2 and +2. Somebody adds them and says: "Together 0. A perfect model!" What is wrong?', answer: 'They cancelled out. You have to add up their sizes', others: ['Nothing, 0 is perfect', 'They should be multiplied', 'The −2 should be left out'], steps: ['The model is off by 2 both times.', 'A miss below and a miss above don\'t make each other good.', 'Take the size of each: 2 + 2 = 4.'] },
  { ask: 'You turned a number in your model until it fitted best. Why is it good to find that number in a second way too?', answer: 'Because a number chosen to fit always fits a bit, even if the idea is wrong', others: ['Because the first way was too fast', 'Because two numbers are always better than one', 'It isn\'t good, it is a waste of time'], steps: ['With a number to turn, almost any model looks better.', 'So a good fit alone doesn\'t show that the number means anything.', 'If the kitchen scales give the same one, it does.'] },
]
const BREAKS = [
  { ask: 'Your rule for metals says 2.1 J for diamond, and 0.51 J is measured. What is the best thing to do?', answer: 'Say that the rule doesn\'t hold for diamond, and ask why', others: ['Throw the rule away, because it is wrong', 'Leave diamond out, and tell nobody', 'Measure diamond again until it says 2.1'], steps: ['The rule works for one metal after another, so it isn\'t worthless.', 'But it fails for diamond by four times. No wobble is that big.', 'So write down where it holds, and look for the reason. That is where something new is found.'] },
  { ask: 'Six metals agree with your rule. Which test tells you the most?', answer: 'Something quite different, to see if it still holds there', others: ['The same six metals again', 'One of the six, measured by somebody else', 'A piece of the same iron, twice as big'], steps: ['A test is worth something if the rule could fail it.', 'With the same metals it can hardly fail.', 'Something new and different can show you where the rule ends.'] },
  { ask: 'The rule was made from six metals and then predicted gold to within 1%. Why is that more convincing than the six?', answer: 'Gold had no say when the rule was made', others: ['Gold is more valuable than the others', 'Seven is more than six', 'Gold has a heavier atom'], steps: ['The rule took its number from the six, so it has to fit them roughly.', 'Gold came later, and the rule could have failed.', 'It didn\'t. That is a real test.'] },
  { ask: 'One thing doubles and the other is halved, every time. You multiply the two. What do you get?', answer: 'Always the same number', others: ['A number that doubles every time', 'A number that is halved every time', 'Always 1'], steps: ['Take 60 × 2 = 120.', 'Double one and halve the other: 120 × 1 = 120.', 'Twice as much of one makes up for half as much of the other.'] },
]

export const MODEL_KINDS = {
  got: { step: 'mystery', make: (random) => {
    const w = pick(random, [200, 300, 400, 500, 1000]), tw = pick(random, [15, 18, 20]), up = pick(random, [3.5, 4.5, 6.5, 8, 12]), end = round(tw + up, 1), one = Math.round(w * 4.2), answer = Math.round(one * up)
    return {
      ask: `Hot metal drops into **${w} g** of water at **${tw} °C**, and it settles at **${end} °C**. How many **joules** did the metal give? (No heat went anywhere else. Water: 4.2.)`, answer, unit: 'J', tolerance: 2,
      steps: ['What the metal gave, the water got. So count it in the water.', `The water climbed ${end} − ${tw} = ${up} degrees.`, `One degree costs ${w} × 4.2 = ${one} J.`, `${up} × ${one} = ${show(answer)} J.`],
      slips: [{ value: Math.round(one * end), tolerance: 2, say: `The water was at ${tw} °C already. Only the climb counts.` }, { value: round(w * up, 1), say: 'Those are gram-degrees. Each costs 4.2 J for water.' }],
    }
  } },

  shift: { step: 'mystery', make: (random) => choice(random, pick(random, SHIFT)) },

  straight: { step: 'shape', make: (random) => {
    const start = pick(random, [15, 20]), rise = pick(random, [4, 5, 6]), times = pick(random, [25, 30, 40]), answer = start + rise * times
    return {
      ask: `**100 g** of metal from boiling water warm a cup of water from **${start} °C** to **${start + rise} °C**. Suppose somebody uses a *straight* rule. What does it say for **${show(times * 100)} g**?`, answer, unit: '°C', tolerance: 0.1,
      steps: [`100 g bring ${rise} degrees.`, `${show(times * 100)} g are ${times} times as much, so the straight rule says ${times} × ${rise} = ${rise * times} degrees more.`, `${start} + ${rise * times} = ${answer} °C. That's hotter than the metal ever was, so the straight rule can't be right.`],
      slips: [{ value: rise * times, say: `That is how much it goes up. The water starts at ${start} °C.` }, { value: 100, say: 'That is the limit in the real world. But what does the *straight rule* say? It knows no limit.' }],
    }
  } },

  bend: { step: 'shape', make: (random) => choice(random, pick(random, BEND)) },

  totalmiss: { step: 'mugfit', make: (random) => {
    const measured = pick(random, [[24, 31, 39], [12, 18, 27], [40, 52, 61], [5, 9, 16]]), off = pick(random, [[2, -1, 3], [-2, 4, -1], [1, 3, -3], [-3, -2, 4]]), predicted = measured.map((m, i) => m - off[i]), sizes = off.map(Math.abs), answer = sizes.reduce((a, b) => a + b)
    return {
      ask: `A model predicts **${predicted.join(', ')}**, and measured were **${measured.join(', ')}**. What is the total miss, if you add up the sizes?`, answer, unit: '', tolerance: 0,
      steps: [`Measured minus predicted: ${off.map(show).join(', ')}.`, `The sizes, without the sign: ${sizes.join(', ')}.`, `${sizes.join(' + ')} = ${answer}.`],
      slips: [{ value: off.reduce((a, b) => a + b), say: 'Misses above and below cancelled out. Take the size of each first, without its sign.' }, { value: round(answer / 3, 2), tolerance: 0.02, say: 'That is the average miss. The question asks for the total.' }],
    }
  } },

  valley: { step: 'mugfit', make: (random) => choice(random, pick(random, VALLEY)) },

  peratom: { step: 'atomrule', make: (random) => {
    const same = pick(random, [24, 25, 26]), answer = pick(random, [0.1, 0.2, 0.25, 0.4, 0.5]), weight = round(same / answer, 0)
    return {
      ask: `For metals, the weight of an atom times the specific heat is about **${same}**. The atoms of a certain metal weigh **${weight}**. What specific heat do you expect?`, answer, unit: 'J', tolerance: 0.006,
      steps: [`${weight} × the specific heat = ${same}.`, `So the specific heat is ${same} ÷ ${weight} = ${answer} J.`],
      slips: [{ value: same * weight, say: 'You multiplied. The two *already* multiplied give that number, so divide it by the weight.' }, { value: round(weight / same, 2), tolerance: 0.02, say: 'You divided the weight by the number. Do it the other way round.' }],
    }
  } },

  breaks: { step: 'atomrule', make: (random) => choice(random, pick(random, BREAKS)) },
}
