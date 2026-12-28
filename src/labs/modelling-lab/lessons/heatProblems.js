import { MODEL_KINDS } from './heatModelProblems.js'
import { choice, pick, range, round, show } from './problemKit.js'

// The problems of lesson 2. The same shape as lesson 1's. Water takes 4.2 J for a gram and a degree.
const WATER = 4.2
const TOTAL = [
  { ask: 'A full kettle and a cup poured from it are both at 90 °C. Which is true?', answer: 'Same temperature, and the kettle has more energy', others: ['Same temperature and the same energy', 'The kettle is hotter and has more energy', 'The cup has more energy, because it is smaller'], steps: ['Temperature goes with the average: each particle in the cup moves as hard as those in the kettle.', 'Energy is all of them together, and the kettle has many more particles.', 'So the temperature is the same, and the kettle has more energy.'] },
  { ask: 'A swimming pool is at 25 °C and a cup of tea at 80 °C. Which has more energy in its particles?', answer: 'The pool, because it has so many more particles', others: ['The tea, because it is hotter', 'They have the same, because both are water', 'You can\'t have energy without being hot'], steps: ['One particle of the tea has more than one particle of the pool.', 'But the pool has hundreds of thousands of times as many.', 'Added up, the pool has far more.'] },
  { ask: 'You pour half of the soup out of a hot pot. What happens to the soup that stays, at that moment?', answer: 'Its temperature stays the same, and its energy is halved', others: ['Its temperature is halved, and its energy stays the same', 'Both are halved', 'Both stay the same'], steps: ['Half of the particles are gone, so the total is halved.', 'Those that stay move as hard as before, so the average is unchanged.', 'Energy is the total, and temperature goes with the average.'] },
  { ask: 'Two pots hold the same amount of water. One is at 30 °C, the other at 60 °C. What do you know?', answer: 'The one at 60 °C has more energy', others: ['The one at 30 °C has more energy', 'Both have the same energy, because the amount is the same', 'Nothing, because you can\'t see energy'], steps: ['There are equally many particles in both.', 'At 60 °C each of them moves harder, on average.', 'Equally many, and each has more: so more energy in total.'] },
]
const ACCOUNT = [
  { ask: 'A car brakes and stops. It isn\'t moving any more. Where did the energy of its motion go?', answer: 'Into the brakes, tyres and air, which got warmer', others: ['It was used up, and is gone', 'It turned into cold', 'It is still in the car, waiting'], steps: ['Energy is never lost, so it must be somewhere.', 'Brakes work by rubbing, and rubbing makes things warm.', 'So it is in the particles of the brakes, the tyres and the air around them.'] },
  { ask: 'A ball is dropped, and bounces back only to half of the height. What happened to the other half of its energy?', answer: 'It is in the shaking particles of the ball, the floor and the air', others: ['The bounce destroyed it', 'The ball got lighter', 'It stayed at the top'], steps: ['Halfway up, the ball has only half the energy of being high.', 'The rest can\'t have vanished.', 'At the bounce it went into the particles, so ball and floor are very slightly warmer.'] },
  { ask: 'Somebody sells a machine that gives out more energy than goes in, forever. What do you say?', answer: 'It can\'t work, because energy is never made', others: ['It works if it has very little friction', 'It works if it is big enough', 'It works only with hot water'], steps: ['Energy only moves or changes its form.', 'So nothing can give more than it gets, plus what it had stored.', 'Then either it runs down, or something is feeding it.'] },
  { ask: 'Joule let a weight sink, and it turned a paddle in water. Why did the water get warmer?', answer: 'The energy the weight lost went into the particles of the water', others: ['The weight was hot', 'Stirring lets heat in from the air', 'The paddle made new energy'], steps: ['The weight sank, so it lost the energy of being high.', 'The paddle passed it on by pushing the water around.', 'In the end it is in the motion of the water\'s particles, and that means warmer.'] },
]
const FLOW = [
  { ask: 'A tiny spark at 1000 °C falls into a cold lake. The lake has far more energy. Which way does heat flow?', answer: 'From the spark to the lake, because the spark is hotter', others: ['From the lake to the spark, because the lake has more energy', 'No heat flows, because the spark is too small', 'Back and forth, until both have the same energy'], steps: ['Only the temperature decides the direction.', 'The spark is hotter, so its particles hit harder than the water\'s at the place where they touch.', 'So heat goes from the spark to the lake.'] },
  { ask: 'You hold a can from the fridge, and your hand feels cold. What is moving?', answer: 'Energy, from your hand into the can', others: ['Cold, from the can into your hand', 'Energy, from the can into your hand', 'Nothing, it only feels like that'], steps: ['Your hand is hotter than the can.', 'Heat flows from hot to cold, so out of your hand.', 'You notice that you are losing it. Cold itself isn\'t a thing that could move.'] },
  { ask: 'A metal block has been in a room at 20 °C all day. Is heat flowing between the block and the air?', answer: 'No, because both are at the same temperature', others: ['Yes, from the block to the air, because metal holds more', 'Yes, from the air to the block, because metal feels cold', 'That depends on the size of the block'], steps: ['After a whole day the block has settled, so it is at 20 °C as well.', 'Heat flows only when one is hotter than the other.', 'So nothing flows, however big the block is.'] },
  { ask: 'Which sentence uses the word *heat* as we do here?', answer: 'Heat flows from the stove into the pot', others: ['The bath contains a lot of heat', 'The heat today is 35 °C', 'Cold flows from the window into the room'], steps: ['Heat is energy *on the move*, from hot to cold.', 'What the bath contains is energy, and 35 °C is a temperature.', 'So only the sentence about the stove and the pot fits.'] },
]
const CLIMBS = [[15, 65], [20, 45], [10, 90], [18, 58], [25, 85], [12, 42], [20, 90], [15, 35]]

export const KINDS = {
  total: { step: 'bath', make: (random) => choice(random, pick(random, TOTAL)) },

  times: { step: 'bath', make: (random) => {
    const small = pick(random, [150, 200, 250, 400, 500]), answer = pick(random, [4, 6, 8, 14, 15, 25, 40, 120]), large = small * answer
    const [a, b] = pick(random, [['A pot', 'a cup'], ['A bucket', 'a glass'], ['A tank', 'a bottle']])
    return {
      ask: `${a} holds **${show(large)} g** of water and ${b} holds **${small} g**. Both are at ${pick(random, [30, 50, 70])} °C. How many times as much energy is there in ${a.toLowerCase().replace('a ', 'the ')}?`,
      answer, unit: 'times', tolerance: 0,
      steps: ['They are equally hot, so only the amount counts.', `How often does the small one fit into the big one? ${show(large)} ÷ ${small} = ${answer} times.`],
      slips: [{ value: 1, say: 'Their *temperature* is the same. Energy is the total, and one of them has more water.' }, { value: large - small, say: 'That is how many grams more it holds. "How many times" asks you to divide.' }],
    }
  } },

  lift: { step: 'joule', make: (random) => {
    const kg = pick(random, [1, 2, 3, 5, 8, 12]), metres = pick(random, [2, 3, 4, 6, 15]), apples = kg * 10, answer = apples * metres
    return {
      ask: `You carry a **${kg} kg** ${pick(random, ['bag', 'box', 'bucket'])} up **${metres} m**. How much energy does it get? (An apple of 100 g, lifted by one metre, gets 1 J.)`, answer, unit: 'J', tolerance: 0.5,
      steps: [`A kilogram is 10 apples: ${kg} × 10 = ${apples} apples.`, `Each goes up ${metres} metres: ${apples} × ${metres} = ${answer} J.`],
      slips: [{ value: kg * metres, say: 'You counted the kilograms as apples. There are 10 apples in one kilogram.' }, { value: apples, say: 'That is the energy for one metre. How many metres is it?' }],
    }
  } },

  account: { step: 'joule', make: (random) => choice(random, pick(random, ACCOUNT)) },
  flow: { step: 'flow', make: (random) => choice(random, pick(random, FLOW)) },

  elsewhere: { step: 'flow', make: (random) => {
    const gave = pick(random, range(1200, 9000, 300)), answer = pick(random, [150, 250, 400, 650, 800]), got = gave - answer
    const [hot, cold, rest] = pick(random, [['A hot stone', 'the water in a bucket', 'the bucket and the air'], ['Hot soup', 'a spoon', 'the bowl and the air'], ['A hot iron', 'a shirt', 'the board and the air']])
    return {
      ask: `${hot} gives off **${gave} J**. Of that, ${cold} gets **${got} J**. How much went elsewhere?`, answer, unit: 'J', tolerance: 0.5,
      steps: ['Energy is never lost, so everything that was given must be somewhere.', `${gave} − ${got} = ${answer} J went into ${rest}.`],
      slips: [{ value: 0, say: 'Some of it is not accounted for. What was given and what was got aren\'t the same.' }, { value: gave + got, say: 'You added them. But what was got is a *part* of what was given.' }],
    }
  } },

  supply: { step: 'watt', make: (random) => {
    const watts = pick(random, [200, 300, 500, 800, 1000, 1500]), minutes = pick(random, [2, 5, 6, 10, 20]), seconds = minutes * 60, joules = watts * seconds, answer = joules / 1000
    return {
      ask: `A heater of **${watts} W** runs for **${minutes} minutes**. How much energy does it give, in **kJ**?`, answer, unit: 'kJ', tolerance: 0.05,
      steps: [`A watt is a joule each *second*, so ${minutes} × 60 = ${seconds} seconds.`, `${seconds} × ${watts} = ${show(joules)} J.`, `In thousands: ${show(joules)} ÷ 1000 = ${answer} kJ.`],
      slips: [{ value: joules, say: 'That is right in joules. The question asks for kilojoules.' }, { value: round(watts * minutes / 1000, 3), tolerance: 0.01, say: 'You multiplied by the minutes. A watt is a joule every *second*.' }, { value: watts * minutes, say: 'You multiplied by the minutes. A watt is a joule every *second*, and the answer should be in kJ.' }],
    }
  } },

  howlong: { step: 'watt', make: (random) => {
    const watts = pick(random, [200, 400, 500, 1000, 1500, 2000]), answer = pick(random, [30, 45, 90, 120, 150, 240]), joules = watts * answer, kj = joules / 1000
    return {
      ask: `You need **${kj} kJ**, and your heater has **${watts} W**. How many **seconds** does it have to run?`, answer, unit: 'seconds', tolerance: 0.5,
      steps: [`${kj} kJ is ${kj} × 1000 = ${show(joules)} J.`, `Every second brings ${watts} J, so ${show(joules)} ÷ ${watts} = ${answer} seconds.`],
      slips: [{ value: round(kj / watts, 4), tolerance: 0.002, say: 'Watts count joules, not kilojoules. Turn the kJ into J first.' }, { value: round(answer / 60, 2), tolerance: 0.02, say: 'That is in minutes. The question asks for seconds.' }],
    }
  } },

  need: { step: 'need', make: (random) => {
    const [from, to] = pick(random, CLIMBS), litres = pick(random, [0.5, 1, 1.5, 2, 3, 5]), g = litres * 1000, climb = to - from, gd = g * climb, joules = Math.round(gd * WATER), answer = joules / 1000
    return {
      ask: `How much energy does it take to warm **${litres} litre${litres === 1 ? '' : 's'}** of water from **${from} °C** to **${to} °C**, in **kJ**? (4.2 J for a gram and a degree.)`, answer, unit: 'kJ', tolerance: 0.6,
      steps: [`${litres} litre${litres === 1 ? ' is' : 's are'} ${litres} × 1000 = ${show(g)} g.`, `The climb is ${to} − ${from} = ${climb} degrees.`, `${show(g)} × ${climb} = ${show(gd)} gram-degrees.`, `Each costs 4.2 J: ${show(gd)} × 4.2 = ${show(joules)} J.`, `In thousands: ${show(joules)} ÷ 1000 = ${answer} kJ.`],
      slips: [{ value: round(g * to * WATER / 1000, 1), tolerance: 0.6, say: `You used ${to} degrees. The water is at ${from} °C already, so only the *change* costs anything.` }, { value: joules, say: 'That is right in joules. The question asks for kilojoules.' }, { value: gd, say: 'Those are the gram-degrees. Each of them costs 4.2 J.' }],
    }
  } },

  warmby: { step: 'need', make: (random) => {
    const g = pick(random, [200, 250, 400, 500, 1000, 2000]), answer = pick(random, [5, 8, 12, 15, 20, 30]), one = Math.round(g * WATER), joules = one * answer
    return {
      ask: `**${show(joules)} J** go into **${g} g** of water. By how many degrees does it get warmer? (4.2 J for a gram and a degree.)`, answer, unit: 'degrees', tolerance: 0.1,
      steps: [`One degree for all of the water costs ${g} × 4.2 = ${one} J.`, `${show(joules)} ÷ ${one} = ${answer} degrees.`],
      slips: [{ value: round(joules / g, 1), say: 'That is how many joules each gram gets. A gram needs 4.2 of them for one degree.' }, { value: round(joules / WATER, 0), tolerance: 1, say: 'Those are gram-degrees. Share them out over the grams.' }],
    }
  } },

  give: { step: 'give', make: (random) => {
    const [room, hot] = pick(random, CLIMBS), g = pick(random, [200, 300, 500, 1500, 2000, 4000]), drop = hot - room, gd = g * drop, joules = Math.round(gd * WATER), answer = joules / 1000
    return {
      ask: `${pick(random, ['A pot', 'A bottle', 'A bowl'])} with **${g} g** of water at **${hot} °C** stands in a room at **${room} °C** until it has settled. How much heat does the water give off, in **kJ**?`, answer, unit: 'kJ', tolerance: 0.6,
      steps: [`It cools down to the temperature of the room: ${hot} − ${room} = ${drop} degrees.`, `${g} × ${drop} = ${show(gd)} gram-degrees.`, `${show(gd)} × 4.2 = ${show(joules)} J.`, `In thousands: ${show(joules)} ÷ 1000 = ${answer} kJ.`],
      slips: [{ value: round(g * hot * WATER / 1000, 1), tolerance: 0.6, say: `You let it cool to 0 °C. It stops at ${room} °C, because then the room is no longer colder.` }, { value: joules, say: 'That is right in joules. The question asks for kilojoules.' }],
    }
  } },

  mix: { step: 'mix', make: (random) => {
    const [cold, hot, tc, up, spare] = pick(random, [[400, 100, 15, 10, 50], [300, 100, 10, 15, 60], [600, 200, 20, 15, 60], [200, 300, 10, 36, 60], [500, 300, 14, 24, 64], [100, 300, 20, 45, 60], [900, 100, 18, 7, 70]]), th = tc + spare, all = cold + hot, extra = hot * spare, answer = tc + up
    return {
      ask: `**${cold} g** of water at **${tc} °C** and **${hot} g** at **${th} °C** are mixed. Nothing else takes any heat. Where does it settle?`, answer, unit: '°C', tolerance: 0.1,
      steps: [`The hot water is ${th} − ${tc} = ${spare} degrees hotter.`, `The extra: ${hot} × ${spare} = ${show(extra)} gram-degrees.`, `It is shared by ${cold} + ${hot} = ${all} g: ${show(extra)} ÷ ${all} = ${up} degrees.`, `On top of the cold temperature: ${tc} + ${up} = ${answer} °C.`],
      slips: [{ value: (tc + th) / 2, say: 'That is the middle. It would be right for equal amounts, but these are not equal.' }, { value: up, say: `That is how much everyone goes up. They start from ${tc} °C.` }, { value: round(tc + extra / cold, 1), say: 'You shared the extra over the cold water only. The hot water keeps its share too, so all of the grams count.' }],
    }
  } },

  crossed: { step: 'mix', make: (random) => {
    const g = pick(random, [200, 300, 500, 1000]), tc = pick(random, [10, 15, 20]), up = pick(random, [5, 10, 15, 20, 30]), gd = g * up, joules = Math.round(gd * WATER)
    return {
      ask: `Hot water is poured into **${g} g** of water at **${tc} °C**, and it all settles at **${tc + up} °C**. How many **joules** did the cold water get?`, answer: joules, unit: 'J', tolerance: 1,
      steps: [`The cold water climbed ${tc + up} − ${tc} = ${up} degrees.`, `${g} × ${up} = ${show(gd)} gram-degrees.`, `${show(gd)} × 4.2 = ${show(joules)} J.`],
      slips: [{ value: Math.round(g * (tc + up) * WATER), say: `It was at ${tc} °C already. Only the climb counts.` }, { value: gd, say: 'Those are the gram-degrees. Each of them is 4.2 J.' }, { value: joules / 1000, say: 'That is right in kilojoules. The question asks for joules.' }],
    }
  } },

  ...MODEL_KINDS,
}
