// The problems of "Model it". The rule is always the same, start + slope × something, but the thing
// it describes changes: seeing the same rule in a candle and a bottle is the point.
import { choice, pick, range, round, show } from './problemKit.js'

const THINGS = [
  { name: 'A candle', what: 'height', unit: 'mm', by: 'minute', starts: range(120, 260, 20), slopes: [-0.4, -0.5, -0.8], reads: 'is', later: (x) => `after ${x} minutes` },
  { name: 'A water tank', what: 'content', unit: 'litres', by: 'minute', starts: range(10, 60, 5), slopes: [0.6, 0.8, 1.5, 2.5], reads: 'holds', later: (x) => `after ${x} minutes` },
  { name: 'A sealed bottle', what: 'pressure', unit: 'kPa', by: 'degree', starts: range(80, 120, 5), slopes: [0.3, 0.35, 0.4], reads: 'has', later: (x) => `at ${x} °C` },
  { name: 'A jar of coins', what: 'content', unit: 'coins', by: 'week', starts: range(20, 90, 10), slopes: [3, 4, 6], reads: 'holds', later: (x) => `after ${x} weeks` },
  { name: 'A snow pile', what: 'depth', unit: 'cm', by: 'day', starts: range(150, 200, 10), slopes: [-1.5, -2, -2.5], reads: 'is', later: (x) => `after ${x} days` },
]
const XS = range(10, 60, 10)
function situation(random) {
  const thing = pick(random, THINGS), start = pick(random, thing.starts), slope = pick(random, thing.slopes)
  const at = (x) => round(start + slope * x, 1)
  return { ...thing, start, slope, at, rule: `${thing.what} = ${start} ${slope < 0 ? '−' : '+'} ${Math.abs(slope)} × ${thing.by}s` }
}

const AXES = [
  { ask: 'You leave a cup of tea on a table and read its temperature every 5 minutes. What goes along the bottom of your graph?', answer: 'The time, in minutes', others: ['The temperature, in °C', 'The number of the cup', 'It doesn\'t matter, as long as there are dots'], steps: ['What was chosen? You decided when to look: every 5 minutes.', 'What was read off? The temperature. The tea decided that.', 'The chosen one goes along the bottom: the time.'] },
  { ask: 'You hang different weights on a spring and measure how long the spring gets. What goes up the side of your graph?', answer: 'The length of the spring', others: ['The weight', 'The number of weights you own', 'The date'], steps: ['You chose the weights, so they go along the bottom.', 'The spring answered with its length.', 'What was read off goes up the side: the length.'] },
  { ask: 'A graph has a dot 40 to the right and 12 up. Along the bottom it says "speed in km per hour", up the side "distance to stop in metres". What does the dot say?', answer: 'At 40 km per hour, it took 12 metres to stop', others: ['At 12 km per hour, it took 40 metres to stop', 'It took 40 seconds to go 12 metres', 'The car stopped 12 times in 40 km'], steps: ['The first number is how far to the right: 40, and the bottom says km per hour.', 'The second is how far up: 12, and the side says metres to stop.', 'Together: at 40 km per hour, 12 metres to stop.'] },
  { ask: 'Two graphs show the same prices. In one, the side starts at 0. In the other it starts at 95, and the prices seem to shoot up. What happened?', answer: 'Starting at 95 makes a small change look big', others: ['The second graph used wrong prices', 'Prices rose more in the second graph', 'The first graph has the wrong units'], steps: ['The dots stand for the same numbers in both.', 'If the side starts at 95, the whole height of the picture shows only a small part of the numbers.', 'So a small rise fills the picture. Always look at where the side starts.'] },
]
const LIMITS = [
  { ask: 'A plant was measured every day for 3 weeks, and grew 2 cm a day. The model says it will be 7 metres tall after a year. What is the best thing to say?', answer: 'The model was only tested for 3 weeks, so we can\'t trust it for a year', others: ['The plant will be 7 metres tall', 'The slope must have been worked out wrong', 'Models can\'t be used for living things'], steps: ['Where was it measured? In the first 3 weeks.', 'A year is far outside of that, and plants stop growing.', 'The arithmetic may be fine. The model just knows nothing about that time.'] },
  { ask: 'A model of a car\'s fuel was made from trips between 20 and 300 km. Which question can it answer best?', answer: 'How much fuel does a trip of 150 km need?', others: ['How much fuel does a trip of 3000 km need?', 'How much fuel does a trip of 50 metres need?', 'How much fuel does another car need for 150 km?'], steps: ['The model stands on trips from 20 to 300 km, with this car.', '150 km is in the middle of that.', 'The others leave the measured range, or change the car.'] },
  { ask: 'Your model fits all 6 measurements it was made from. What should you do before you rely on it?', answer: 'Test it on a measurement it hasn\'t seen', others: ['Nothing, it fits', 'Leave out the measurement with the biggest miss', 'Write it with letters'], steps: ['It was made from those 6, so it had to fit them.', 'The question is whether it also works for something new.', 'So take a new measurement, and let the model speak first.'] },
  { ask: 'You plot the misses of a straight-line model. First they are all below zero, then all above, then all below again. What does that tell you?', answer: 'The real thing bends, so a straight line is the wrong shape', others: ['The model is fine, because the misses cancel out', 'The measurements were all read wrong', 'You need a bigger starting value'], steps: ['Wobble has no order: some above, some below, mixed up.', 'Here there is an order. The dots go under the line, then over it, then under it.', 'So the dots make a curve, and a straight line can\'t follow it.'] },
]

export const MODEL_KINDS = {
  axes: { step: 'graph', make: (random) => choice(random, pick(random, AXES)) },

  slope: { step: 'rule', make: (random) => {
    const s = situation(random), a = pick(random, XS.slice(0, 3)), b = a + pick(random, [20, 30]), ya = s.at(a), yb = s.at(b), dy = round(yb - ya, 1), dx = b - a, answer = round(dy / dx, 3)
    return {
      ask: `${s.name} ${s.reads} **${ya} ${s.unit}** ${s.later(a)} and **${yb} ${s.unit}** ${s.later(b)}. It changes evenly. What is the slope, in ${s.unit} for each ${s.by}?`,
      answer, unit: s.unit, tolerance: 0.006,
      steps: [`Change in ${s.unit}, last one minus first one: ${yb} − ${ya} = ${show(dy)}.`, `Change in ${s.by}s: ${b} − ${a} = ${dx}.`, `For one ${s.by}: ${show(dy)} ÷ ${dx} = ${show(answer)} ${s.unit}.`],
      slips: [{ value: -answer, tolerance: 0.006, say: answer < 0 ? 'The size is right. But it\'s getting smaller, so the slope is below zero.' : 'The size is right. But it\'s getting bigger, so the slope is above zero. Take the first one away from the last one.' }, { value: dy, tolerance: 0.05, say: `That is the whole change. How much is it for one ${s.by}?` }, { value: round(dx / dy, 3), tolerance: 0.006, say: `You divided the ${s.by}s by the ${s.unit}. We want ${s.unit} for each ${s.by}, so share out the ${s.unit}.` }, { value: round(yb / b, 3), tolerance: 0.006, say: 'You divided one reading by its own number. But it didn\'t start from 0. Use the *change* between the two readings.' }],
    }
  } },

  start: { step: 'rule', make: (random) => {
    const s = situation(random), x = pick(random, XS.slice(0, 5)), y = s.at(x), moved = round(s.slope * x, 1), down = s.slope < 0
    return {
      ask: `${s.name} ${s.reads} **${y} ${s.unit}** ${s.later(x)}. The slope is **${show(s.slope)} ${s.unit}** for each ${s.by}. What is the starting value?`,
      answer: s.start, unit: s.unit, tolerance: 0.1,
      steps: [`How much did ${x} ${s.by}s change it? ${x} × ${Math.abs(s.slope)} = ${Math.abs(moved)} ${s.unit}, ${down ? 'and it went down' : 'and it went up'}.`, down ? 'To get back to the start, put that back on.' : 'To get back to the start, take that off.', `${y} ${down ? '+' : '−'} ${Math.abs(moved)} = ${s.start} ${s.unit}.`],
      slips: [{ value: round(y + moved, 1), say: 'You went on in the same direction. We want to go *back* to the start.' }, { value: Math.abs(moved), say: `That is how much it changed in ${x} ${s.by}s. What was there before?` }],
    }
  } },

  predict: { step: 'check', make: (random) => {
    const s = situation(random), x = pick(random, XS), moved = round(Math.abs(s.slope) * x, 1), answer = s.at(x), down = s.slope < 0
    return {
      ask: `${s.name} follows this model: **${s.rule}**. What does it predict ${s.later(x)}?`, answer, unit: s.unit, tolerance: 0.1,
      steps: [`${x} ${s.by}s: ${x} × ${Math.abs(s.slope)} = ${moved} ${s.unit}.`, `${down ? 'Take that off' : 'Add that to'} the starting value: ${s.start} ${down ? '−' : '+'} ${moved} = ${answer} ${s.unit}.`],
      slips: [{ value: moved, say: 'That is only the change. Where did it start?' }, { value: round(s.start - s.slope * x, 1), say: down ? 'It gets smaller, so take the change off.' : 'It gets bigger, so add the change.' }, { value: round((s.start + s.slope) * x, 1), say: 'You combined the starting value and the slope first. Do the × first: only the slope counts for every step.' }],
    }
  } },

  miss: { step: 'check', make: (random) => {
    const s = situation(random), x = pick(random, XS), said = s.at(x), miss = pick(random, [-3, -2, -1.5, -0.5, 0.5, 1, 2, 2.5]), seen = round(said + miss, 1)
    return {
      ask: `A model predicts **${said} ${s.unit}** ${s.later(x)}. You measure **${seen} ${s.unit}**. What is the residual?`, answer: miss, unit: s.unit, tolerance: 0.01,
      steps: ['The residual is measured minus predicted.', `${seen} − ${said} = ${show(miss)} ${s.unit}.`],
      slips: [{ value: -miss, tolerance: 0.01, say: 'The size is right, but you took it the other way round. It\'s measured minus predicted.' }],
    }
  } },

  backwards: { step: 'limits', make: (random) => {
    const s = situation(random), x = pick(random, XS), y = s.at(x), moved = round(Math.abs(y - s.start), 1), down = s.slope < 0
    return {
      ask: `${s.name} follows this model: **${s.rule}**. Now it ${s.reads} **${y} ${s.unit}**. How many ${s.by}s is that?`, answer: x, unit: `${s.by}s`, tolerance: 0.15,
      steps: [`Undo the last thing first. Since the start it changed by ${down ? `${s.start} − ${y}` : `${y} − ${s.start}`} = ${moved} ${s.unit}.`, `Each ${s.by} ${down ? 'takes away' : 'adds'} ${Math.abs(s.slope)}, so ${moved} ÷ ${Math.abs(s.slope)} = ${x} ${s.by}s.`],
      slips: [{ value: round(y / Math.abs(s.slope), 1), say: `You divided everything by the slope. But ${s.start} ${s.unit} were there from the start, so take them out first.` }, { value: moved, say: `That is how much it changed, in ${s.unit}. How many ${s.by}s does that take?` }],
    }
  } },

  limits: { step: 'limits', make: (random) => choice(random, pick(random, LIMITS)) },
}
