// The problems of lesson 1. Each kind makes a fresh problem every time it's asked:
//   { ask, answer, unit?, tolerance? | choices, steps, slips? }
// `steps` is the full working, shown one at a time. `slips` are the wrong answers people usually
// arrive at, each with what probably went wrong.
const pick = (random, list) => list[Math.floor(random() * list.length)]
const range = (from, to, by = 1) => Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by)
export const round = (value, places = 2) => { const f = 10 ** places; return (Math.round((value + Number.EPSILON) * f) / f) || 0 }
const show = (value) => String(value).replace('-', '−')

function choice(random, { ask, answer, others, steps }) {
  const choices = [answer, ...others]
  for (let i = choices.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [choices[i], choices[j]] = [choices[j], choices[i]] }
  return { ask, answer, choices, steps }
}

const FEEL = [
  { ask: 'You swim in a cold lake and then step into a heated pool. The pool feels very hot. Your friend comes from a hot shower, and the same pool feels cool to them. What do you know about the pool?', answer: 'It is warmer than your skin and cooler than your friend\'s', others: ['It is hot, because it felt very hot to you', 'It has two temperatures, one for each of you', 'It changed between your turn and your friend\'s'], steps: ['Skin compares what it touches with itself.', 'Your skin was cold, so the pool is warmer than your skin. Your friend\'s was hot, so the pool is cooler than theirs.', 'That\'s all either of you can know. The pool itself has one temperature, and needs a thermometer.'] },
  { ask: 'A nurse has just carried ice packs, and then feels a patient\'s forehead. It seems very hot. Why is that a poor test for fever?', answer: 'The cold hand makes any normal forehead feel hot', others: ['Foreheads are always hotter than the rest of the body', 'Ice packs warm up the forehead', 'Hands can feel cold but not heat'], steps: ['The hand reports "warmer than me", not a temperature.', 'The hand was just cooled by the ice packs, so nearly everything is much warmer than it.', 'So a normal forehead would also seem very hot, and the test can\'t tell fever from no fever.'] },
  { ask: 'Two people check whether a bath is ready by dipping in a hand, and disagree. What would end the argument?', answer: 'Something that gives the same number whoever uses it', others: ['Asking a third person to dip in a hand', 'Each trying the other hand', 'Taking the middle of their two opinions'], steps: ['The two disagree because each compares the bath with their own hand.', 'A third hand is only a third comparison.', 'They need something that doesn\'t depend on the person: a thermometer.'] },
  { ask: 'You hold a cold drink in your left hand for a while. Then you put both hands on the same table top. What will you probably notice?', answer: 'The table feels warmer to the left hand', others: ['The table feels warmer to the right hand', 'The table feels the same to both hands', 'The table feels colder to the left hand'], steps: ['The left hand has been cooled, the right one hasn\'t.', 'Each hand compares the table with itself.', 'Compared with the colder left hand, the table is warmer.'] },
]

const MOTION = [
  { ask: 'You fill a small glass from a big jug of water that is at 12 °C. What is the temperature of the water in the glass, just after pouring?', answer: '12 °C, because its particles move as hard on average', others: ['Less than 12 °C, because there are fewer particles', 'More than 12 °C, because the motion is squeezed into less water', 'You can\'t say without knowing how big the glass is'], steps: ['Temperature goes with the average motion of the particles, not with how many there are.', 'The particles in the glass came from the jug and move the way they did there.', 'Same average, same temperature: 12 °C.'] },
  { ask: 'Two equal cups of water, both at 40 °C, are poured together into one bowl. What is the temperature, just after pouring?', answer: '40 °C', others: ['80 °C', '20 °C', 'Somewhere between 40 °C and 80 °C'], steps: ['Every particle in both cups moves, on average, equally hard.', 'Putting them together gives twice as many particles, with the same average.', 'So it\'s still 40 °C. Temperatures don\'t add up the way amounts do.'] },
  { ask: 'A metal block cools from 80 °C to 30 °C. What happened to its particles?', answer: 'They shake less hard than before, on average', others: ['Some of them left the block', 'They stopped moving', 'They all move at exactly the same speed now'], steps: ['Temperature tells how hard the particles move, on average.', 'A lower temperature means gentler motion.', 'They haven\'t stopped: 30 °C is still far from as cold as things can get. And they still don\'t all move equally.'] },
  { ask: 'A hot spoon and a cold cup have been touching for a long time and have settled. What are the particles doing where they touch?', answer: 'Still bumping, but neither side gains any more', others: ['They have stopped moving', 'The spoon\'s particles still give motion to the cup\'s', 'They have changed places'], steps: ['Settled means the same temperature, so both sides move equally hard on average.', 'The particles haven\'t stopped. They bump into each other as before.', 'But what one side gives, it gets back, so nothing changes overall.'] },
]

const TUBES = [[40, 240], [30, 180], [20, 270], [50, 300], [25, 125], [35, 335], [10, 190]]
const LIQUID = ['water in a bucket', 'milk in a pan', 'the air in a cellar', 'a cup of tea', 'a fish tank']
const tube = (random) => { const [ice, boil] = pick(random, TUBES); return { ice, boil, growth: boil - ice, per: (boil - ice) / 100 } }

export const KINDS = {
  feel: { step: 'feel', make: (random) => choice(random, pick(random, FEEL)) },

  settle: { step: 'settle', make: (random) => {
    const start = pick(random, range(16, 24)), end = pick(random, range(48, 88, 2)), gap = end - start
    const readings = [start, ...[0.5, 0.75, 0.88, 0.95].map(f => Math.round(start + gap * f)), end, end, end]
    const early = readings[2]
    return {
      ask: `A thermometer is put into ${pick(random, ['a pan of soup', 'a cup of coffee', 'a bath', 'a bowl of warm water'])}. Every 10 seconds it shows: **${readings.join(', ')}**. What is the temperature of the liquid?`,
      answer: end, unit: 'degrees', tolerance: 0,
      steps: ['A thermometer shows its own temperature. Look for the point where it has settled.', `The readings climb from ${start} and then stop changing. From there on they are ${end}, ${end}, ${end}.`, `It has settled, so the liquid is at ${end} degrees.`],
      slips: [{ value: early, say: 'That is a reading from the time when the thermometer was still warming up. Look for where the numbers stop changing.' }, { value: round(readings.reduce((a, b) => a + b) / readings.length, 1), say: 'You added up all the readings and shared them out equally. The early ones describe the thermometer on its way, not the liquid, so they shouldn\'t count.' }],
    }
  } },

  scaleRead: { step: 'scale', make: (random) => {
    const t = tube(random), degrees = pick(random, range(8, 92, 4)), length = round(t.ice + degrees * t.per, 1)
    return {
      ask: `A tube stands at **${t.ice} mm** in melting ice and **${t.boil} mm** in boiling water. In ${pick(random, LIQUID)} it stands at **${length} mm**. What is the temperature, in °C?`,
      answer: degrees, unit: '°C', tolerance: 0.1,
      steps: [`Growth from ice to boiling: ${t.boil} − ${t.ice} = ${t.growth} mm.`, `That is 100 degrees, so each degree is ${t.growth} ÷ 100 = ${t.per} mm.`, `Height above the ice mark now: ${length} − ${t.ice} = ${round(length - t.ice, 1)} mm.`, `How many degrees is that? ${round(length - t.ice, 1)} ÷ ${t.per} = ${degrees}. So it is ${degrees} °C.`],
      slips: [{ value: round(length / t.per, 1), say: `You divided the whole length. The first ${t.ice} mm were there already at 0 °C, so take them off first.` }, { value: round(length - t.ice, 1), say: 'That is the height above the ice mark, in millimetres. One more step: how many degrees is it?' }],
    }
  } },

  scaleLength: { step: 'scale', make: (random) => {
    const t = tube(random), degrees = pick(random, range(10, 90, 5)), length = round(t.ice + degrees * t.per, 2)
    return {
      ask: `A tube stands at **${t.ice} mm** in melting ice and **${t.boil} mm** in boiling water. Where will it stand at **${degrees} °C**, in mm?`,
      answer: length, unit: 'mm', tolerance: 0.1,
      steps: [`Growth from ice to boiling: ${t.boil} − ${t.ice} = ${t.growth} mm.`, `For each degree: ${t.growth} ÷ 100 = ${t.per} mm.`, `${degrees} degrees add ${degrees} × ${t.per} = ${round(degrees * t.per, 2)} mm.`, `On top of the ice mark: ${t.ice} + ${round(degrees * t.per, 2)} = ${length} mm.`],
      slips: [{ value: round(degrees * t.per, 2), say: `That is how much it grew since the ice mark. The column already had ${t.ice} mm at 0 °C.` }],
    }
  } },

  toF: { step: 'fahrenheit', make: (random) => {
    const c = pick(random, range(-30, 95, 5).filter(v => v !== 0 && v !== 25 && v !== -10)), size = Math.abs(c), steps = size * 1.8
    return {
      ask: `What is **${show(c)} °C** in Fahrenheit?`, answer: round(c * 1.8 + 32, 1), unit: '°F', tolerance: 0.1,
      steps: [`It is ${size} Celsius steps ${c < 0 ? 'below' : 'above'} melting ice.`, `Each one is 1.8 Fahrenheit steps: ${size} × 1.8 = ${round(steps, 1)}.`, `Ice is at 32 °F, so ${c < 0 ? `go down: 32 − ${round(steps, 1)}` : `go up: 32 + ${round(steps, 1)}`} = ${show(round(c * 1.8 + 32, 1))} °F.`],
      slips: [{ value: round(c * 1.8, 1), say: 'The step size is right. But Fahrenheit doesn\'t start at 0 for melting ice. What number does ice have there?' }, { value: round((c + 32) * 1.8, 1), say: 'You added 32 first. Change the size of the steps first, and then add ice\'s number, 32, which is already in Fahrenheit steps.' }, { value: round((c - 32) / 1.8, 1), say: 'You went the other way, from Fahrenheit to Celsius.' }],
    }
  } },

  toC: { step: 'fahrenheit', make: (random) => {
    const c = pick(random, range(5, 95, 5).filter(v => v !== 20 && v !== 25)), f = round(c * 1.8 + 32, 1)
    return {
      ask: `What is **${f} °F** in Celsius?`, answer: c, unit: '°C', tolerance: 0.1,
      steps: [`Go back to ice first: ${f} − 32 = ${round(f - 32, 1)} Fahrenheit steps above it.`, `Each Celsius step is 1.8 of those: ${round(f - 32, 1)} ÷ 1.8 = ${c}.`, `So it is ${c} °C.`],
      slips: [{ value: round(f / 1.8, 1), say: 'You divided before going back to ice. Take off the 32 first.' }, { value: round(f / 1.8 - 32, 1), say: 'Right steps, wrong order. The 32 was added last, so it comes off first.' }, { value: round(f - 32, 1), say: 'Those are Fahrenheit steps above ice. They still have to be turned into the bigger Celsius steps.' }, { value: round(f * 1.8 + 32, 1), say: 'You went the other way, from Celsius to Fahrenheit.' }],
    }
  } },

  difference: { step: 'difference', make: (random) => {
    const change = pick(random, range(5, 60, 5).filter(v => v !== 10 && v !== 25)), thing = pick(random, ['A room warms up by', 'A cup of coffee cools down by', 'An engine warms up by', 'The night is colder than the day by'])
    return {
      ask: `${thing} **${change} °C**. How many Fahrenheit degrees is that?`, answer: round(change * 1.8, 1), unit: 'Fahrenheit degrees', tolerance: 0.1,
      steps: ['Is it a temperature, or a change? It says "by", so it\'s a change.', 'For a change, it doesn\'t matter where counting starts, so there\'s no 32.', `Only the step size matters: ${change} × 1.8 = ${round(change * 1.8, 1)}.`],
      slips: [{ value: round(change * 1.8 + 32, 1), say: 'You converted it as if it were a temperature. This is a change, and the 32 only says where counting starts.' }],
    }
  } },

  motion: { step: 'motion', make: (random) => choice(random, pick(random, MOTION)) },

  gas: { step: 'zero', make: (random) => {
    const [ice, hot] = pick(random, [[100, 136.6], [50, 68.3], [150, 204.9], [80, 109.3], [200, 273.2], [120, 163.9]]), cold = pick(random, [20, 30, 40, 60, 80, 120])
    const per = round((hot - ice) / 100, 4), loss = round(cold * per, 2), answer = round(ice - loss, 2)
    return {
      ask: `A sealed bottle of gas has a pressure of **${ice} kPa** at 0 °C and **${hot} kPa** at 100 °C. What is its pressure at **−${cold} °C**? One decimal is enough.`, answer, unit: 'kPa', tolerance: 0.1,
      steps: [`Change over 100 degrees: ${hot} − ${ice} = ${round(hot - ice, 1)} kPa.`, `For each degree: ${round(hot - ice, 1)} ÷ 100 = ${per} kPa.`, `−${cold} °C is ${cold} degrees colder than 0 °C, so it loses ${cold} × ${per} = ${loss} kPa.`, `${ice} − ${loss} = ${answer} kPa.`],
      slips: [{ value: round(ice + loss, 2), say: 'You added the change. It gets colder, so the particles push less, and the pressure goes down.' }, { value: round(hot - loss, 2), say: `You started from the pressure at 100 °C. You counted ${cold} degrees down from 0 °C, so start from the pressure there.` }, { value: loss, say: 'That is how much pressure is lost. How much is left?' }],
    }
  } },

  toK: { step: 'kelvin', make: (random) => {
    const c = pick(random, [...range(-90, -10, 5), ...range(15, 95, 5)].filter(v => v !== -40 && v !== 20))
    return {
      ask: `What is **${show(c)} °C** in kelvin? (Use 273.)`, answer: c + 273, unit: 'K', tolerance: 0.2,
      steps: ['Melting ice is 273 steps above absolute zero.', c < 0 ? `This is ${-c} steps below ice.` : `This is another ${c} steps above ice.`, c < 0 ? `273 − ${-c} = ${c + 273} K.` : `273 + ${c} = ${c + 273} K.`],
      slips: [{ value: c - 273, say: 'You subtracted. Kelvin counts from further down, so the number must be bigger than the Celsius number.' }, { value: 273 + Math.abs(c), say: 'It is below zero in Celsius, so it lies below melting ice, which is at 273 K.' }],
    }
  } },

  fromK: { step: 'kelvin', make: (random) => {
    const k = pick(random, range(200, 390, 5).filter(v => v !== 250 && v !== 310)), c = k - 273
    return {
      ask: `What is **${k} K** in °C? (Use 273.)`, answer: c, unit: '°C', tolerance: 0.2,
      steps: ['Melting ice is at 273 K.', c < 0 ? `${k} is less than 273, so this is below ice, by 273 − ${k} = ${-c} steps.` : `${k} is more than 273, so this is above ice, by ${k} − 273 = ${c} steps.`, `So it is ${show(c)} °C.`],
      slips: [{ value: k + 273, say: 'You added. Celsius starts counting higher up, so its number must be smaller than the kelvin number.' }, { value: -c, say: c < 0 ? 'The size is right. But is it above or below melting ice?' : 'The size is right, but it is above melting ice, so it isn\'t below zero.' }],
    }
  } },

  ratio: { step: 'twice', make: (random) => {
    const [from, to] = pick(random, [[27, 327], [-73, 127], [27, 627], [127, 327], [-23, 227], [7, 147], [-73, 227], [127, 727]]), a = from + 273, b = to + 273, answer = round(b / a, 3)
    return {
      ask: `Air is heated from **${show(from)} °C** to **${to} °C**. How many times as large does the average energy of its particles become? (Use 273.)`, answer, unit: 'times', tolerance: 0.011,
      steps: ['"How many times" needs a scale where zero means none, so change to kelvin.', from < 0 ? `273 − ${-from} = ${a} K.` : `${from} + 273 = ${a} K.`, `${to} + 273 = ${b} K.`, `${b} ÷ ${a} = ${answer} times.`],
      slips: [{ value: round(to / from, 2), tolerance: 0.06, say: 'You divided the Celsius numbers. 0 °C doesn\'t mean "no motion", so that comparison means nothing. Which scale starts at the real bottom?' }, { value: to - from, say: 'That is how much hotter it got, in degrees. The question is how many *times*.' }, { value: round(a / b, 3), say: 'You divided the old one by the new one. It got hotter, so the answer must be more than 1.' }],
    }
  } },
}

/** Reads what the learner typed: "−23", "23,5" and "68 °F" all work. Null if there's no number in it. */
export function readNumber(text) {
  const match = String(text).trim().replace(/[−–]/g, '-').replace(/(\d),(\d)/, '$1.$2').match(/^([-+]?\s*(?:\d+\.?\d*|\.\d+))\s*(?:°?\s*[a-zA-Z%°][a-zA-Z° ]*)?$/)
  return match ? Number(match[1].replace(/\s/g, '')) : null
}

const near = (a, b, tolerance) => Math.abs(a - b) <= tolerance + 1e-9

// "The Pressure." and "pressure" are the same answer.
const plain = (text) => String(text).toLowerCase().replace(/[.,!?'"°]/g, '').replace(/^\s*(the|a|an|it is|its)\s+(?=\S)/, (m, w) => (w === 'its' ? m : '')).replace(/\s+/g, ' ').trim()

/** { right, say? }: `say` explains a slip we recognise. */
export function mark(problem, given) {
  if (problem.choices) return { right: given === problem.answer }
  if (problem.accept) return { right: problem.accept.includes(plain(given)) }
  const value = readNumber(given)
  if (value === null) return { right: false, unread: true, say: 'Type your answer as a number, such as 12.5.' }
  if (near(value, problem.answer, problem.tolerance)) return { right: true }
  const slip = problem.slips?.find(s => near(value, s.value, s.tolerance ?? 0.1) && !near(s.value, problem.answer, problem.tolerance))
  return { right: false, say: slip?.say }
}
