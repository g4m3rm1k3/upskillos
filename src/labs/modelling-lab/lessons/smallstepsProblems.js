import { choice, pick, round } from './problemKit.js'
import { MODEL_KINDS } from './smallstepsModelProblems.js'

// The problems of lesson 6. The same shape as lesson 1's.
const CLOSER = [
  { ask: 'With 10, 100 and 1000 steps, the answers are 4.52, 4.95 and 4.995. What is probably the limit?', answer: '5', others: ['4.995', '4.52', 'There is none, because they keep growing'], steps: ['They grow by 0.43, and then by only 0.045.', 'The distance to 5 is 0.48, then 0.05, then 0.005: a tenth each time.', 'So they come as close to 5 as you like.'] },
  { ask: 'What does it mean that 0.3679 is the limit of what is left?', answer: 'With enough steps, you get as close to it as you want', others: ['With enough steps, you get past it', 'With 0.3679 steps, you are done', 'It is the biggest number that Python can work out'], steps: ['With more steps, the answers climb towards 0.3679.', 'Name any distance, however small, and there is a number of steps that gets you closer than that.', 'That is what "limit" means.'] },
  { ask: 'You use twice as many steps. Each one keeps more of the gap. Why doesn\'t the answer go up to 1?', answer: 'There are also twice as many steps to multiply', others: ['Because of rounding', 'It does, if you wait long enough', 'Because the gap can\'t get bigger'], steps: ['Each step takes only half as much.', 'But there are twice as many of them.', 'The two nearly balance, so the answer settles between 0 and 1.'] },
  { ask: '1 ÷ 10, 1 ÷ 100, 1 ÷ 1000 and so on. What is the limit?', answer: '0, although no number in the row is 0', others: ['There is none, because it never gets to 0', '1', '0.001'], steps: ['The numbers are 0.1, 0.01, 0.001.', 'They come as close to 0 as you like.', 'A limit doesn\'t have to be reached.'] },
]
const ENOUGH = [
  { ask: 'You want your model to be ten times as exact. It uses the value from the start of each step. What do you have to do?', answer: 'Take about ten times as many steps', others: ['Take about twice as many steps', 'Take ten times fewer steps', 'Take one more step'], steps: ['Twice the steps give half the miss.', 'So the miss goes down as the number of steps goes up.', 'For a tenth of the miss, take ten times the steps.'] },
  { ask: 'With 50 steps a model says 20.0, and with 100 it says 20.0 too (rounded to one digit). What do you conclude?', answer: '50 steps are enough for one digit after the point', others: ['The model is exactly right', 'You need at least 200 steps', 'The model doesn\'t work'], steps: ['Halving the step didn\'t change the answer that you can see.', 'So the step no longer matters for this many digits.', 'That doesn\'t prove that the *model* is right. Something else could still be missing in it.'] },
  { ask: 'A model says 30.0 with 10 steps, 34.0 with 20 and 36.0 with 40. What do you guess for the true answer?', answer: '38.0', others: ['36.0', '33.3', '44.0'], steps: ['It moved by 4, and then by 2: half as much.', 'So the miss is cut in half each time.', 'As much as it moved last is still to come: 36.0 + 2.0 = 38.0.'] },
  { ask: 'Why is each step of our model a little bit wrong?', answer: 'It acts as if the gap stayed as it was at the start of the step', others: ['Because computers round badly', 'Because the room changes', 'Because the rate is only a guess'], steps: ['During a step the gap shrinks.', 'But the model uses the old, bigger gap for the whole step.', 'So it takes a little too much away each time.'] },
]
const WHATE = [
  { ask: 'What is 3⁻²?', answer: '1 ÷ 9', others: ['−9', '−6', '9'], steps: ['The minus says: divide in place of multiply.', '3² = 9.', 'So 3⁻² = 1 ÷ 9, which is about 0.11. It isn\'t negative.'] },
  { ask: 'What is e⁻² × e⁻³?', answer: 'e⁻⁵', others: ['e⁶', 'e⁻⁶', 'e⁻¹'], steps: ['e⁻² divides by e twice, and e⁻³ three times.', 'Together you divide five times.', 'So the exponents add up: e⁻⁵.'] },
  { ask: 'A cup with 1% a minute stands for 100 minutes, and one with 4% a minute for 25. Which one keeps the bigger part of its gap?', answer: 'Both keep the same part', others: ['The one with 1%', 'The one with 4%', 'You need the temperatures to say that'], steps: ['100 × 1% = 100%, and 25 × 4% = 100%.', 'Only this product counts.', 'So both have e⁻¹ = 0.368 of their gap left.'] },
  { ask: 'A bank pays 100% a year. It could pay once a year, or a little every day. Which gives you more, and how much, from 1 coin?', answer: 'Every day, and it comes to about 2.71', others: ['Every day, and there is no end to it', 'Both give exactly 2', 'Once a year, because it is one big payment'], steps: ['With daily payments, you also earn on what was paid before.', 'So it is more than 2.', 'But it doesn\'t grow for ever. With more and more payments it settles on e, which is 2.718.'] },
]
const TOTAL = [
  { ask: 'In room + gap × e^(−rate × time), what comes out at time 0?', answer: 'room + gap, the temperature at the start', others: ['0', 'The room', 'e'], steps: ['The exponent is −rate × 0 = 0.', 'Anything with exponent 0 is 1, so e⁰ = 1.', 'All of the gap is still there: room + gap.'] },
  { ask: 'In room + gap × e^(−rate × time), what comes out after a very long time?', answer: 'The room', others: ['0', 'The gap', 'Something below the room'], steps: ['The exponent becomes a huge negative number.', 'That means dividing by e again and again, so what\'s left of the gap is nearly 0.', 'Only the room stays.'] },
  { ask: 'Which of these is exponential?', answer: 'Every hour, a tenth of what is left goes', others: ['Every hour, 10 litres go', 'Every hour, more litres go than in the hour before', 'It stays the same all the time'], steps: ['Exponential means: in equal times, multiplied by the same number.', 'If a tenth goes, 0.9 stays. So it\'s × 0.9 each hour.', 'With 10 litres each hour, you always *subtract* the same. That is a straight line.'] },
  { ask: 'The rate is given for a *minute*, and you want to know about 2 *hours*. What do you put in for the time?', answer: '120', others: ['2', '7200', '0.5'], steps: ['Rate × time only makes sense if both use the same unit.', 'The rate is a share for each minute, so count the minutes.', '2 hours are 2 × 60 = 120 minutes.'] },
]
const AVERAGE = [
  { ask: 'A car drives 100 km in 2 hours. The needle shows 90 km an hour at one moment. How can that be?', answer: '50 is the average, and 90 is the speed at that moment', others: ['The needle is broken', 'The car drove 180 km', 'Both numbers mean the same'], steps: ['100 ÷ 2 = 50 km an hour, over the whole trip.', 'But a car is sometimes slower and sometimes faster.', 'The needle shows how fast it is right then.'] },
  { ask: 'The tea cools from 80 to 69 °C in 10 minutes, so 1.1 degrees a minute. Was it cooling faster or slower than that at the very start?', answer: 'Faster', others: ['Slower', 'Exactly as fast', 'It wasn\'t cooling at the start'], steps: ['1.1 is the average over the 10 minutes.', 'The gap was biggest at the start, and then it shrank.', 'So at the start it was faster than the average, and at the end slower.'] },
  { ask: 'Over shorter and shorter times, you find speeds of 4.5, 4.95 and 4.995. What is the speed right at that moment?', answer: '5', others: ['0, because no time goes by', '4.995', '4.8, the average of the three'], steps: ['The change and the time both shrink to nothing.', 'But one divided by the other settles down.', 'The three numbers head for 5.'] },
  { ask: 'On a graph of temperature against time, where is the derivative the biggest in size?', answer: 'Where the curve is steepest', others: ['Where the curve is highest', 'Where the curve is flat', 'Where the curve ends'], steps: ['The derivative says how fast the temperature changes.', 'If it changes quickly, the curve falls a lot in a short time.', 'That is where it is steep.'] },
]
const READRULE = [
  { ask: '"At every moment, the tank loses 5% of what is in it, for each hour." What does this rule tell you directly?', answer: 'How fast it changes, if you know how full it is now', others: ['How full it is after 10 hours', 'When it is empty', 'How full it was at the start'], steps: ['It is a rule about change.', 'For any amount in the tank, it gives the speed at which it falls.', 'To find out how full it is later, you have to follow it, step by step or with a formula.'] },
  { ask: 'There is a formula for the cooling cup. Why do people still take small steps for most things?', answer: 'For most real rules, nobody can find a formula', others: ['Steps are more exact', 'Formulas are out of date', 'A formula only works for cold things'], steps: ['A formula is exact, and quick.', 'But if the room warms up, or somebody opens a window, the simple formula no longer holds.', 'Small steps still work, because they only need the rule for the next moment.'] },
  { ask: 'Which one is a differential equation, in words?', answer: 'The more mice there are, the faster their number grows', others: ['There are 200 mice', 'In May there were 50 mice, and in June 80', 'Mice weigh about 20 g'], steps: ['It has to say how *fast* something changes.', 'And it has to say it depending on how things are now.', 'Only one of the four does both.'] },
  { ask: 'Two cups have time constants of 20 and 60 minutes. Which is the better flask?', answer: 'The one with 60, because it needs three times as long to lose the same part', others: ['The one with 20, because the number is smaller', 'Both the same, because e is the same', 'It depends on how hot they are'], steps: ['After one time constant, 0.368 of the gap is left.', 'The first gets there in 20 minutes, and the second only in 60.', 'So the second keeps its heat longer.'] },
]
const E = { 0.1: 0.905, 0.2: 0.819, 0.4: 0.67, 0.5: 0.607, 0.6: 0.549, 1: 0.368, 1.5: 0.223, 2: 0.135 }

export const KINDS = {
  shrink: { step: 'shrink', make: (random) => {
    const n = pick(random, [2, 4, 5]), [per, time] = pick(random, [[1, 100], [2, 50], [5, 20], [4, 25]]), size = time / n, kept = round(1 - 1 / n), answer = round(kept ** n, 3)
    return {
      ask: `A cup loses **${per}%** of its gap each minute. We look **${time} minutes** ahead, in **${n} steps**. What part of the gap is left, as a number between 0 and 1?`, answer, unit: '', tolerance: 0.003,
      steps: [`One step is ${time} ÷ ${n} = ${size} minutes, so it takes ${size} × ${per}% = ${100 / n}%.`, `It keeps 1 − ${round(1 / n)} = ${kept}.`, `That happens ${n} times: ${Array(n).fill(kept).join(' × ')} = ${answer}.`],
      slips: [{ value: kept, tolerance: 0.002, say: `That is after one step. There are ${n}.` }, { value: 0, tolerance: 0.001, say: 'That is with one big step. Every further step takes its share of what is *left*.' }].filter(slip => Math.abs(slip.value - answer) > 0.02),
    }
  } },

  closer: { step: 'shrink', make: (random) => choice(random, pick(random, CLOSER)) },

  halferror: { step: 'halves', make: (random) => {
    const n = pick(random, [10, 20, 50]), times = pick(random, [2, 4, 8]), answer = pick(random, [0.1, 0.2, 0.3, 0.5]), miss = round(answer * times, 1)
    return {
      ask: `With **${n} steps**, a model is off by **${miss} degrees**. Each step uses the value from its start. By how much is it off with **${n * times} steps**, about?`, answer, unit: 'degrees', tolerance: 0.02,
      steps: [`${n * times} ÷ ${n} = ${times} times as many steps.`, 'Twice the steps give half the miss, so the miss is divided by the same number.', `${miss} ÷ ${times} = ${answer} degrees.`],
      slips: [{ value: miss * times, say: 'More steps make the miss *smaller*.' }, { value: round(miss / 2, 2), say: `That is for twice the steps. Here there are ${times} times as many.` }].filter(slip => Math.abs(slip.value - answer) > 0.04),
    }
  } },

  enough: { step: 'halves', make: (random) => choice(random, pick(random, ENOUGH)) },

  morefifties: { step: 'enumber', make: (random) => {
    const n = pick(random, [1, 2]), time = pick(random, [20, 25, 50, 100]), per = 100 / time, gap = pick(random, [40, 50, 60, 100]), left = n === 1 ? 0.368 : 0.135, answer = round(gap * left, 1)
    return {
      ask: `A cup loses its gap at a rate of **${per}%** a minute, all the time. The gap is **${gap} degrees**. How many degrees of gap are left after **${time * n} minutes**? (e⁻¹ = 0.368)`, answer, unit: 'degrees', tolerance: 0.15,
      steps: [`${time * n} × ${per}% = ${n * 100}%, so the exponent is −${n}.`, n === 1 ? 'e⁻¹ = 0.368 of the gap is left.' : 'e⁻² = 0.368 × 0.368 = 0.135 of the gap is left.', `${gap} × ${left} = ${answer} degrees.`],
      slips: [{ value: 0, say: 'That would be one single big step. It gets slower on the way, so something is left.' }, { value: round(gap * (n === 1 ? 0.135 : 0.368), 1), tolerance: 0.15, say: `The exponent isn't right. ${time * n} minutes at ${per}% make ${n * 100}%.` }, { value: round(gap * 0.736, 1), say: 'You added 0.368 twice. The second time it is 0.368 *of what is left*, so multiply.' }],
    }
  } },

  whate: { step: 'enumber', make: (random) => choice(random, pick(random, WHATE)) },

  formula: { step: 'formula', make: (random) => {
    const [rate, time] = pick(random, [[0.02, 25], [0.01, 50], [0.05, 10], [0.02, 10], [0.04, 25], [0.03, 50], [0.02, 100], [0.01, 60], [0.04, 10]]), x = round(rate * time, 2), kept = E[x], gap = pick(random, [40, 50, 60, 70]), room = pick(random, [15, 20]), left = round(gap * kept, 1), answer = round(room + left, 1)
    return {
      ask: `A cup is at **${room + gap} °C**, in a room at **${room} °C**. Its rate is **${rate}** a minute. How warm is it after **${time} minutes**?\n\n(e^(−0.2) = 0.819, e^(−0.4) = 0.67, e^(−0.5) = 0.607, e^(−0.6) = 0.549, e^(−1) = 0.368, e^(−1.5) = 0.223, e^(−2) = 0.135)`, answer, unit: '°C', tolerance: 0.15,
      steps: [`Rate × time: ${rate} × ${time} = ${x}.`, `The first gap: ${room + gap} − ${room} = ${gap} degrees.`, `What is left of it: ${gap} × ${kept} = ${left} degrees.`, `Add the room: ${room} + ${left} = ${answer} °C.`],
      slips: [{ value: left, tolerance: 0.15, say: 'That is the gap that\'s left. Add the room.' }, { value: round((room + gap) * kept, 1), tolerance: 0.15, say: 'You took the share of the temperature. It is a share of the *gap*.' }, { value: round(room + gap - left, 1), tolerance: 0.15, say: 'e^(…) says what is *left* of the gap, and not what has gone.' }].filter(slip => Math.abs(slip.value - answer) > 0.4),
    }
  } },

  total: { step: 'formula', make: (random) => choice(random, pick(random, TOTAL)) },

  speednow: { step: 'now', make: (random) => {
    const rate = pick(random, [0.01, 0.02, 0.05, 0.1]), gap = pick(random, [20, 30, 40, 50, 60]), room = pick(random, [15, 20]), answer = round(gap * rate)
    return {
      ask: `A cup is at **${room + gap} °C**, in a room at **${room} °C**. Its rate is **${rate}** a minute. How fast is it cooling **right now**, in degrees a minute?`, answer, unit: 'degrees a minute', tolerance: 0.01,
      steps: [`The gap at this moment: ${room + gap} − ${room} = ${gap} degrees.`, `Speed = rate × gap: ${rate} × ${gap} = ${answer} degrees a minute.`],
      slips: [{ value: round((room + gap) * rate), tolerance: 0.01, say: 'You multiplied by the temperature. It is the *gap* that counts.' }, { value: gap, say: 'That is the gap. How much of it goes in a minute, at this speed?' }],
    }
  } },

  average: { step: 'now', make: (random) => choice(random, pick(random, AVERAGE)) },

  constant: { step: 'law', make: (random) => {
    const [rate, constant] = pick(random, [[0.01, 100], [0.02, 50], [0.04, 25], [0.05, 20], [0.1, 10]]), gap = pick(random, [30, 50, 60, 80]), room = pick(random, [10, 20]), left = round(gap * 0.368, 1), answer = round(room + left, 1)
    return {
      ask: `A cup has a rate of **${rate}** a minute. It starts at **${room + gap} °C**, in a room at **${room} °C**. How warm is it after **one time constant**? (That is ${constant} minutes, and 0.368 of the gap is left.)`, answer, unit: '°C', tolerance: 0.15,
      steps: [`1 ÷ ${rate} = ${constant} minutes is the time constant.`, `The gap: ${room + gap} − ${room} = ${gap} degrees. Of that, ${gap} × 0.368 = ${left} are left.`, `Add the room: ${room} + ${left} = ${answer} °C.`],
      slips: [{ value: room, say: 'That would be so if it kept its first speed. It gets slower, so 0.368 of the gap is left.' }, { value: left, tolerance: 0.15, say: 'That is the gap that\'s left. Add the room.' }, { value: round((room + gap) * 0.368, 1), tolerance: 0.15, say: 'You took the share of the temperature. It is a share of the *gap*.' }],
    }
  } },

  readrule: { step: 'law', make: (random) => choice(random, pick(random, READRULE)) },

  ...MODEL_KINDS,
}
