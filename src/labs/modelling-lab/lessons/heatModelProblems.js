// The problems of "Model it" in lesson 2.
import { choice, pick, round, show } from './problemKit.js'

const STEADY = [
  { name: 'rope', unit: 'g', by: 'm', one: [60, 45, 80] }, { name: 'cloth', unit: 'g', by: 'm', one: [150, 220] },
  { name: 'wire', unit: 'g', by: 'm', one: [12, 35] }, { name: 'paint', unit: 'ml', by: 'square metres', one: [90, 110] },
]
const SIGN = [
  { ask: 'A model predicts how long a drive takes. On ten trips, the real time was 4 to 6 minutes longer than predicted, every time. What is the best guess?', answer: 'The model leaves out something that always takes about 5 minutes', others: ['That is just wobble', 'The clock was read wrong ten times by chance', 'The model is useless and has to be thrown away'], steps: ['Wobble goes both ways. Here all ten misses are on one side.', 'They are also about equally big, so the cause is a steady one.', 'Finding a parking space, perhaps. Put that in, and the model is good again.'] },
  { ask: 'The misses of a model are 2, −3, 1, −1, 3 and −2. The measurements are known to wobble by about 3. What do they say?', answer: 'Nothing is wrong: they go both ways and are no bigger than the wobble', others: ['Something is missing, because no miss is zero', 'The model is always too high', 'The model is always too low'], steps: ['Three are above zero and three are below, with no order.', 'None is bigger than the wobble that we know about.', 'So there is no sign that the model leaves something out.'] },
  { ask: 'You heat water in a pan, and compare with energy = 4.2 × grams × degrees. The water always ends *colder* than predicted. Why?', answer: 'Some of the energy goes into the pan and the air', others: ['Some of the energy is destroyed', 'The water needs less than 4.2 J', 'The thermometer cools the water down to the room'], steps: ['Energy is never lost, so it went somewhere else.', 'The pan is heated too, and hot things give heat to the air.', 'So less than all of it is left for the water, and it ends colder.'] },
  { ask: 'You mix hot and cold water. The hotter the hot water was, the further *below* the prediction it settles. What fits that best?', answer: 'Something colder takes heat, and more of it the hotter the mixture gets', others: ['The readings wobble', 'Somebody always added too much hot water', 'Hot water has fewer particles than we thought'], steps: ['All the misses are on one side, so it isn\'t wobble.', 'They grow with the temperature. So the loss grows the more it is heated.', 'A cold mug does just that: the hotter the water in it, the more heat it takes. Too much hot water would push the result up, not down.'] },
]
const WHERE = [
  { ask: 'Your rule says that 250 g of water at 20 °C will be at 209 °C after 200,000 J. What will really happen?', answer: 'It reaches 100 °C, and the rest of the energy makes steam', others: ['It reaches 209 °C', 'It stops at 20 °C', 'It reaches 200 °C, because some heat is lost'], steps: ['The rule holds for liquid water, up to 100 °C.', 'There the water boils, and its temperature no longer rises.', 'The energy that is left over turns water into steam.'] },
  { ask: 'Your rule for water was tested from 5 to 40 degrees of warming, and with 250 to 1500 g. For which question do you trust it most?', answer: 'Warming 800 g by 25 degrees', others: ['Warming 800 g of oil by 25 degrees', 'Warming a grain of ice at −10 °C by 5 degrees', 'Warming a whole lake by 0.001 degrees'], steps: ['Look for the one inside the range that was tested: the same material, a similar amount, a similar warming.', '800 g lies between 250 and 1500, and 25 degrees between 5 and 40.', 'Oil is another material, ice isn\'t liquid, and the lake is far outside.'] },
  { ask: 'A kettle needs 10% longer than your model says, every time. What do you do?', answer: 'Look for what else takes energy, and add it to the model', others: ['Measure again and again, until it fits', 'Change the 4.2 to 4.6, since then it fits', 'Leave out the readings that don\'t fit'], steps: ['The misses all go one way, so something is missing.', 'Changing 4.2 would hide that. The number is right for water, and it would then be wrong everywhere else.', 'The kettle itself gets hot, and some heat goes into the air. Add those, and it fits for a *reason*.'] },
  { ask: 'Why was it a strong test when your rule went through the dots of the second experiment?', answer: 'The rule was made without looking at them', others: ['There were more dots than before', 'The dots were on a straight line', 'The second experiment used the same heater'], steps: ['A rule always fits the measurements it was made from, more or less.', 'These dots had no say in it.', 'So it could have failed, and it didn\'t. That is what makes a test worth something.'] },
]

export const MODEL_KINDS = {
  share: { step: 'measure', make: (random) => {
    const s = pick(random, STEADY), one = pick(random, s.one), a = pick(random, [2, 4, 5, 6]), b = a + pick(random, [3, 5, 9]), answer = one * b, area = s.by === 'square metres'
    return {
      ask: area ? `**${a} square metres** of wall take **${a * one} ml** of paint. How much do **${b} square metres** take?` : `**${a} m** of ${s.name} weigh **${a * one} g**. What do **${b} m** weigh?`, answer, unit: s.unit, tolerance: 0.5,
      steps: ['None needs none, and twice as much needs twice as much, so the two are proportional.', `For one: ${a * one} ÷ ${a} = ${one} ${s.unit}.`, `For ${b}: ${b} × ${one} = ${answer} ${s.unit}.`],
      slips: [{ value: one, say: 'That is for one. How much is it for all of them?' }, { value: a * one + (b - a), say: `You added ${b - a}. But every one of those costs ${one} ${s.unit}.` }],
    }
  } },

  mean: { step: 'measure', make: (random) => {
    const one = pick(random, [40, 60, 75, 90, 120]), off = pick(random, [[2, -3, 1], [-1, 4, -3], [3, -2, -1], [-4, 1, 3]]), up = pick(random, [-1, 0, 1, 2]), each = off.map(o => one + o + up), xs = pick(random, [[2, 4, 5], [2, 3, 6], [3, 5, 10]]), sum = each.reduce((a, b) => a + b), answer = sum / 3, es = xs.map((x, i) => x * each[i])
    return {
      ask: `A heater warms a block by **${xs[0]}, ${xs[1]} and ${xs[2]} degrees**. That takes **${es[0]}, ${es[1]} and ${es[2]} J**. No warming takes no energy. How many joules does one degree take? Let each reading answer, and take the average.`, answer, unit: 'J', tolerance: 0.1,
      steps: [`Each reading by itself: ${xs.map((x, i) => `${es[i]} ÷ ${x} = ${each[i]}`).join(', ')}.`, `Add them: ${each.join(' + ')} = ${sum}.`, `Divide by how many there are: ${sum} ÷ 3 = ${answer} J.`],
      slips: [{ value: sum, say: 'That is the sum of the three answers. Divide by how many there are.' }, { value: round(es.reduce((a, b) => a + b) / 3, 1), say: 'You averaged the joules. First turn each reading into joules for *one* degree.' }],
    }
  } },

  both: { step: 'amount', make: (random) => {
    const a = pick(random, [2, 3, 4, 5]), b = pick(random, [2, 3, 5].filter(v => v !== a)), kj = pick(random, [10, 20, 30, 50]), answer = kj * a * b, g = pick(random, [200, 300, 500]), d = pick(random, [5, 10, 15])
    return {
      ask: `Warming **${g} g** of something by **${d} degrees** takes **${kj} kJ**. How much does it take to warm **${g * a} g** of it by **${d * b} degrees**?`, answer, unit: 'kJ', tolerance: 0.1,
      steps: [`Change one thing first. ${g * a} ÷ ${g} = ${a} times as many grams: ${kj} × ${a} = ${kj * a} kJ.`, `Then the other. ${d * b} ÷ ${d} = ${b} times as many degrees: ${kj * a} × ${b} = ${answer} kJ.`],
      slips: [{ value: kj * (a + b), say: `You added ${a} and ${b}. First it takes ${a} times as much, and then ${b} times *that*.` }, { value: kj * a, say: 'You changed the grams. The degrees changed too.' }, { value: kj * b, say: 'You changed the degrees. The grams changed too.' }],
    }
  } },

  percent: { step: 'amount', make: (random) => {
    const whole = pick(random, [50, 200, 250, 400, 500, 2000]), answer = pick(random, [1, 2, 3, 4, 6, 8, 12]), part = round(whole * answer / 100, 1)
    return {
      ask: `You measure **${whole} J**, and your model misses it by **${part} J**. How big is the miss, in **percent** of what you measured?`, answer, unit: '%', tolerance: 0.05,
      steps: [`Divide the part by the whole: ${part} ÷ ${whole} = ${round(part / whole, 4)}.`, `Out of a hundred: ${round(part / whole, 4)} × 100 = ${answer}%.`],
      slips: [{ value: round(part / whole, 4), tolerance: 0.001, say: 'Nearly. Percent means "out of a hundred", so multiply by 100.' }, { value: round(whole / part, 2), tolerance: 0.05, say: 'You divided the whole by the part. Do it the other way round, and then × 100.' }],
    }
  } },

  missing: { step: 'mixing', make: (random) => {
    const [g, h, tc, th, ts] = pick(random, [[300, 200, 20, 80, 41], [400, 100, 15, 85, 27], [500, 300, 10, 70, 30], [200, 200, 20, 60, 38], [250, 150, 20, 90, 44]])
    const gd = h * (th - ts), cd = g * (ts - tc), gave = Math.round(gd * 4.2), took = Math.round(cd * 4.2), answer = gave - took
    return {
      ask: `In a mug, **${h} g** of water at **${th} °C** and **${g} g** at **${tc} °C** settle at **${ts} °C**. How many **joules** did the hot water give that the cold water didn't get? (4.2 J for a gram and a degree.)`, answer, unit: 'J', tolerance: 2,
      steps: [`The hot water dropped ${th} − ${ts} = ${th - ts} degrees: ${h} × ${th - ts} = ${show(gd)} gram-degrees.`, `The cold water climbed ${ts} − ${tc} = ${ts - tc} degrees: ${g} × ${ts - tc} = ${show(cd)} gram-degrees.`, `Not accounted for: ${show(gd)} − ${show(cd)} = ${show(gd - cd)} gram-degrees.`, `In joules: ${show(gd - cd)} × 4.2 = ${show(answer)} J. They went into the mug and the air.`],
      slips: [{ value: gd - cd, say: 'Those are gram-degrees. Each of them is 4.2 J.' }, { value: gave, say: 'That is all that the hot water gave. Take off what the cold water got.' }, { value: took, say: 'That is what the cold water got. How much more did the hot water give?' }, { value: -answer, say: 'The size is right. Take what was got away from what was *given*.' }],
    }
  } },

  sign: { step: 'mixing', make: (random) => choice(random, pick(random, SIGN)) },

  kettle: { step: 'use', make: (random) => {
    const watts = pick(random, [300, 600, 700, 1000, 1200, 2100]), g = pick(random, [250, 500, 1000, 2000]), [from, to] = pick(random, [[20, 50], [10, 70], [15, 75], [20, 80], [10, 100], [20, 40]]), joules = Math.round(g * (to - from) * 4.2), answer = round(joules / watts, 1)
    return {
      ask: `How many **seconds** does a **${watts} W** heater need to bring **${g} g** of water from **${from} °C** to **${to} °C**? (4.2 J for a gram and a degree. Nothing is lost.)`, answer, unit: 'seconds', tolerance: 1,
      steps: [`The climb: ${to} − ${from} = ${to - from} degrees.`, `${g} × ${to - from} = ${show(g * (to - from))} gram-degrees.`, `${show(g * (to - from))} × 4.2 = ${show(joules)} J.`, `${watts} of them arrive each second: ${show(joules)} ÷ ${watts} = ${answer} seconds.`],
      slips: [{ value: round(answer / 60, 2), tolerance: 0.02, say: 'That is in minutes. The question asks for seconds.' }, { value: round(g * to * 4.2 / watts, 1), tolerance: 1, say: `The water starts at ${from} °C, so it doesn't have to climb all of ${to} degrees.` }, { value: joules, say: 'That is how many joules it needs. How long does the heater take to deliver them?' }],
    }
  } },

  where: { step: 'use', make: (random) => choice(random, pick(random, WHERE)) },
}
