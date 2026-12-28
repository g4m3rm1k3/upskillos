import { MODEL_KINDS } from './firstcoolingModelProblems.js'
import { choice, pick, round, show } from './problemKit.js'

// The problems of lesson 5. The same shape as lesson 1's.
const NEEDED = [
  { ask: 'You want to know how warm a cup will be in one minute. Which of these do you **not** need?', answer: 'How long it has been standing there', others: ['How warm it is now', 'How warm the room is', 'What one degree of it is worth in joules'], steps: ['The gap needs the temperature now and that of the room.', 'To turn joules into degrees, you need what one degree is worth.', 'How long it has stood there changes nothing. All of that is in the temperature it has now.'] },
  { ask: 'Two equal cups are both at 60 °C, in the same room. One was poured at 90 °C, and the other at 62 °C. Which is warmer in ten minutes?', answer: 'Neither, because both are at 60 °C now', others: ['The one that was at 90 °C', 'The one that was at 62 °C', 'It depends on when they were poured'], steps: ['The next minute depends only on what is true now.', 'Now both have the same gap, and they are equal cups.', 'So they lose the same in this minute, and in every one after it.'] },
  { ask: 'Tomorrow\'s number of fish in a pond comes out of today\'s number, the births and the deaths. What does that have in common with our cup?', answer: 'What comes next can be worked out from how things are now', others: ['Fish cool down as tea does', 'Both get smaller every day', 'You have to know how it all began'], steps: ['For the cup: now, and what goes in a minute.', 'For the pond: now, and what comes and goes in a day.', 'Both are models that look one step ahead, and then do it again.'] },
  { ask: 'In our model, we act as if the loss stays the same during one minute. Is that true?', answer: 'Not quite, but in one minute the gap hardly changes', others: ['Yes, it is exactly true', 'No, so the model is useless', 'Yes, because a watt never changes'], steps: ['As soon as the tea cools a little, the gap is a little smaller.', 'In one minute it goes from 60 to about 58 degrees.', 'So the mistake is small. In an hour in one piece it would be huge.'] },
]
const TABLE = [
  { ask: 'Somebody works out 80 → 78.2 → 76.4 → 74.6. Each time it drops by 1.8. What went wrong?', answer: 'They used the first gap in every round', others: ['They forgot the room', 'Nothing, the tea loses 1.8 every minute', 'They rounded too much'], steps: ['The first round is right: 60 degrees of gap give 1.8.', 'In the second the gap is only 58.2, so it should drop by less.', 'If every drop is the same, the gap was never worked out again.'] },
  { ask: 'Somebody works out 80 → 78.2 → 56.45. What went wrong in the second round?', answer: 'They wrote down the gap, and forgot to add the room', others: ['They did 20 rounds at once', 'They used the old gap', 'The tea really cools that fast'], steps: ['After two minutes the gap is 56.45 degrees.', 'But the gap is counted from the room.', '20 + 56.45 = 76.45 °C is the temperature of the tea.'] },
  { ask: 'In a table of a cooling cup, how does the column "drops by" change from minute to minute?', answer: 'It gets smaller and smaller', others: ['It stays the same', 'It gets bigger and bigger', 'It is halved every minute'], steps: ['The drop is a share of the gap.', 'The gap shrinks with every round.', 'So the drop shrinks too, a little each time.'] },
  { ask: 'You find a mistake in the 5th of 30 rounds. Which rounds do you have to do again?', answer: 'The 5th and all after it', others: ['Only the 5th', 'All 30', 'The 5th and the 6th'], steps: ['The rounds before it didn\'t use the wrong number.', 'But the result of the 5th went into the 6th, and that one went into the 7th.', 'So everything from the 5th on is wrong.'] },
]
const SHAREOF = [
  { ask: 'A cup loses 3% each minute. 3% of what?', answer: 'Of the gap between it and the room', others: ['Of its temperature in °C', 'Of the temperature it had at the start', 'Of the temperature of the room'], steps: ['What pushes the heat out is the gap.', 'With no gap, nothing goes, even though the cup is at 20 °C and not at 0.', 'So it must be a share of the gap.'] },
  { ask: 'You pour twice as much tea into a cup, and its surface hardly changes. What happens to its cooling rate?', answer: 'It is about halved', others: ['It is about doubled', 'It stays the same', 'It becomes zero'], steps: ['The loss for each degree of gap is about the same.', 'But one degree is now worth about twice as much.', 'You divide by that, so the rate is about half as big. More tea stays hot longer.'] },
  { ask: 'A small cup and a big pot have the same cooling rate. Both begin at 80 °C, in one room. What do you see?', answer: 'They have the same temperature at every moment', others: ['The small cup is cold first', 'The big pot is cold first', 'They lose the same number of joules'], steps: ['Each minute both lose the same share of the gap.', 'They begin with the same gap, so they keep the same gap all the way.', 'The pot does lose more joules. But each of its degrees is worth more, too.'] },
  { ask: 'You take the lid off a cup. What happens to its cooling rate?', answer: 'It gets bigger, because more watts leave for each degree of gap', others: ['It gets smaller, because the cup is colder', 'It stays the same, because the tea is the same', 'It gets bigger, because one degree is worth more now'], steps: ['The rate is watts for each degree × 60 ÷ what a degree is worth.', 'Without a lid more goes out, so the watts are up.', 'What a degree is worth hasn\'t changed. So the rate goes up.'] },
]
const NOTEMP = [
  { ask: 'Tea at 80 °C in a room at 20 °C has lost half of its gap. How warm is it?', answer: '50 °C', others: ['40 °C', '30 °C', '60 °C'], steps: ['The gap was 80 − 20 = 60 degrees.', 'Half of it is left: 30 degrees.', 'Add the room: 20 + 30 = 50 °C.'] },
  { ask: 'A cup loses 10% of its gap each minute. What part of the gap is left after two minutes?', answer: '81%', others: ['80%', '90%', '20%'], steps: ['After one minute 90% is left: 0.9.', 'The second minute takes 10% of *that*: 0.9 × 0.9 = 0.81.', '81% is left. It isn\'t 80, because the second 10% are taken from less.'] },
  { ask: 'What does 0.9⁵ mean?', answer: '0.9 × 0.9 × 0.9 × 0.9 × 0.9', others: ['0.9 × 5', '0.9 + 0.9 + 0.9 + 0.9 + 0.9', '5 × 5 × 0.9'], steps: ['The small number counts how many there are.', 'They are multiplied together, not added.', 'So it\'s five times 0.9, with × in between.'] },
  { ask: 'You multiply by 0.8 again and again. What happens to the number?', answer: 'It gets smaller and smaller, and never reaches 0', others: ['It gets smaller, and then goes below 0', 'It gets bigger and bigger', 'It is 0 after five rounds'], steps: ['Each time 80% of it is left, so it shrinks.', '80% of something is still something.', 'So it comes as close to 0 as you like, and never gets there.'] },
]
const NEVER = [
  { ask: 'The gap of a cup halves every 20 minutes. When is the cup at exactly the temperature of the room?', answer: 'Never, if you take the model at its word', others: ['After 40 minutes', 'After 20 minutes', 'After 200 minutes'], steps: ['After 20 minutes half is left, and after 40 a quarter.', 'Half of something is always something.', 'In real life, the rest soon gets so small that nobody can measure it.'] },
  { ask: 'A gap falls from 40 to 20 degrees in 15 minutes. How long does it take from 20 to 5?', answer: '30 minutes', others: ['15 minutes', '11 minutes', '45 minutes'], steps: ['The half-life is 15 minutes.', 'From 20 to 10 is one, and from 10 to 5 another.', 'Two half-lives: 30 minutes.'] },
  { ask: 'Coffee is at 35 °C, in a room at 20 °C. Its half-life is 25 minutes. How warm was it 25 minutes ago?', answer: '50 °C', others: ['70 °C', '60 °C', '45 °C'], steps: ['The gap is 35 − 20 = 15 degrees now.', 'One half-life ago it was twice as big: 30 degrees.', 'Add the room: 20 + 30 = 50 °C.'] },
  { ask: 'Two equal cups begin at 90 °C and at 50 °C. The room is at 20 °C. Which one takes longer to halve its gap?', answer: 'Both take equally long', others: ['The one at 90 °C, because it has more to lose', 'The one at 50 °C, because it cools more slowly', 'It can\'t be said'], steps: ['The hot one has more to lose, but it loses faster.', 'Both lose the same share each minute.', 'So half of the gap is gone after the same time.'] },
]
const ASSUME = [
  { ask: 'Your model treats a big thick stew as if all of it had one temperature. What will happen?', answer: 'The outside is colder and the middle hotter than the model says', others: ['The model is right, because a stew is mostly water', 'The whole stew is hotter than the model says', 'The whole stew is colder than the model says'], steps: ['Heat leaves only at the outside.', 'If nobody stirs, the middle gets rid of its heat slowly.', 'So one number can\'t describe it. The assumption "all of it has one temperature" fails.'] },
  { ask: 'You use the cup model for a hot bath in a small closed bathroom. Which assumption will probably fail?', answer: 'That the room stays at the same temperature', others: ['That the bath is made of water', 'That a minute has 60 seconds', 'That heat flows from hot to cold'], steps: ['A bath holds a lot of heat.', 'In a small room, that warms the air a good deal.', 'So the gap shrinks from both sides, and the bath cools more slowly than the model says.'] },
  { ask: 'Someone says: "Your model has four assumptions, so it is worthless." What is the best answer?', answer: 'Every model has some. What counts is whether they matter here', others: ['True, a good model has none', 'Then let\'s hide them', 'Four is fine, but five would be too many'], steps: ['The real world has far too many details for any model.', 'So something always has to be left out.', 'For a cup with a lid, those four hardly change the answer. For another case they might.'] },
  { ask: 'Your model fits a mug with a lid. You use it for the same mug without one, and the tea cools much faster than it says. Why?', answer: 'Without a lid it steams, and the model was made for a mug that doesn\'t', others: ['The thermometer is broken', 'The room must have got colder', 'Models only work once'], steps: ['The watts for each degree were measured with the lid on.', 'Without it, much more goes out, as steam.', 'So an assumption isn\'t true any more. The model needs a new number, or a new part.'] },
]
const high = (n) => String(n).replace(/\d/g, digit => '⁰¹²³⁴⁵⁶⁷⁸⁹'[digit])

export const KINDS = {
  onestep: { step: 'onestep', make: (random) => {
    const w = pick(random, [0.4, 0.5, 0.6, 2]), worth = pick(random, [600, 1000, 1200]), gap = pick(random, [30, 40, 50, 60]), room = pick(random, [15, 20]), now = room + gap, watts = round(w * gap, 1), joules = Math.round(watts * 60), drop = round(joules / worth), answer = round(now - drop)
    return {
      ask: `A pot is at **${now} °C**, in a room at **${room} °C**. It loses **${w} W** for each degree of gap, and one degree of it is worth **${worth} J**. How warm is it in **one minute**?`, answer, unit: '°C', tolerance: 0.06,
      steps: [`The gap: ${now} − ${room} = ${gap} degrees.`, `The loss: ${gap} × ${w} = ${watts} W.`, `In a minute: ${watts} × 60 = ${show(joules)} J.`, `In degrees: ${show(joules)} ÷ ${worth} = ${drop}.`, `${now} − ${drop} = ${answer} °C.`],
      slips: [{ value: drop, tolerance: 0.02, say: `That is how far it drops. It began at ${now} °C.` }, { value: round(now - w * now * 60 / worth), say: 'You multiplied by the temperature. What pushes the heat out is the *gap* to the room.' }, { value: round(now - watts / worth, 2), tolerance: 0.03, say: 'That is one second. A minute has 60.' }],
    }
  } },

  needed: { step: 'onestep', make: (random) => choice(random, pick(random, NEEDED)) },

  twosteps: { step: 'again', make: (random) => {
    const per = pick(random, [0.1, 0.2]), gap = pick(random, [20, 30, 40, 50, 60]), room = pick(random, [10, 20]), now = room + gap, first = round(gap * per, 1), then = round(now - first, 1), gap2 = round(gap - first, 1), second = round(gap2 * per, 2), answer = round(then - second, 2)
    return {
      ask: `A cup is at **${now} °C**, in a room at **${room} °C**. In a minute it drops by **${per}** degrees for each degree of gap. How warm is it after **two** minutes?`, answer, unit: '°C', tolerance: 0.06,
      steps: [`First minute: the gap is ${gap} degrees, so it drops by ${gap} × ${per} = ${first}, to ${then} °C.`, `Second minute: the gap is ${then} − ${room} = ${gap2} degrees, so it drops by ${gap2} × ${per} = ${second}.`, `${then} − ${second} = ${answer} °C.`],
      slips: [{ value: round(now - 2 * first, 2), say: 'You used the first gap for both minutes. In the second it is smaller.' }, { value: then, say: 'That is after one minute. Do another round, beginning from there.' }, { value: round(answer - room, 2), say: 'That is the gap. Add the room.' }],
    }
  } },

  table: { step: 'again', make: (random) => choice(random, pick(random, TABLE)) },

  sharecalc: { step: 'share', make: (random) => {
    const [w, worth] = pick(random, [[0.5, 1000], [0.4, 600], [0.3, 900], [2, 6000], [0.5, 600], [1, 1200], [0.6, 1800]]), joules = Math.round(w * 60), answer = round(joules / worth * 100, 1)
    return {
      ask: `A cup loses **${w} W** for each degree of gap, and one degree of it is worth **${worth} J**. What **percent** of its gap does it lose in a minute?`, answer, unit: '%', tolerance: 0.05,
      steps: [`One degree of gap drives out ${w} × 60 = ${joules} J in a minute.`, `In degrees: ${joules} ÷ ${worth} = ${round(joules / worth, 3)}.`, `Times 100: ${answer}%.`],
      slips: [{ value: round(joules / worth, 3), tolerance: 0.001, say: 'That is the share as a number. The question asks for percent, so multiply by 100.' }, { value: round(w / worth * 100, 3), tolerance: 0.005, say: 'That is for one second. A minute has 60.' }],
    }
  } },

  shareof: { step: 'share', make: (random) => choice(random, pick(random, SHAREOF)) },

  remain: { step: 'keep', make: (random) => {
    const kept = pick(random, [0.9, 0.8, 0.5]), n = pick(random, [2, 3]), gap = pick(random, [40, 50, 60, 100]), room = pick(random, [10, 20]), all = round(kept ** n, 3), left = round(gap * all, 2), answer = round(room + left, 2)
    return {
      ask: `A thing keeps **${Math.round(kept * 100)}%** of its gap each minute. It begins at **${room + gap} °C**, in a room at **${room} °C**. How warm is it after **${n} minutes**?`, answer, unit: '°C', tolerance: 0.06,
      steps: [`The first gap: ${room + gap} − ${room} = ${gap} degrees.`, `${kept}${high(n)} = ${Array(n).fill(kept).join(' × ')} = ${all}.`, `The gap that is left: ${gap} × ${all} = ${left} degrees.`, `Add the room: ${room} + ${left} = ${answer} °C.`],
      slips: [{ value: left, say: 'That is the gap that\'s left. Add the room.' }, { value: round((room + gap) * all, 2), say: 'You took the share of the temperature. It\'s a share of the *gap* to the room.' }, { value: round(room + gap * (1 - n * (1 - kept)), 2), say: 'You took the same number of degrees away each minute. Each time it is a share of what is *left*.' }, { value: round(room + gap * kept, 2), say: 'That is after one minute.' }],
    }
  } },

  notemp: { step: 'keep', make: (random) => choice(random, pick(random, NOTEMP)) },

  halves: { step: 'halve', make: (random) => {
    const half = pick(random, [10, 15, 20, 30]), n = pick(random, [2, 3]), gap = pick(random, [40, 80, 64]), room = pick(random, [10, 20]), left = gap / 2 ** n, answer = room + left
    return {
      ask: `The gap of a cup halves every **${half} minutes**. The cup is at **${room + gap} °C**, in a room at **${room} °C**. How warm is it after **${half * n} minutes**?`, answer, unit: '°C', tolerance: 0.05,
      steps: [`${half * n} ÷ ${half} = ${n} half-lives.`, `The gap: ${room + gap} − ${room} = ${gap} degrees.`, `Halve it ${n} times: ${Array.from({ length: n + 1 }, (_, i) => gap / 2 ** i).join(' → ')}.`, `Add the room: ${room} + ${left} = ${answer} °C.`],
      slips: [{ value: left, say: 'That is the gap that\'s left. Add the room.' }, { value: (room + gap) / 2 ** n, say: 'You halved the temperature. It is the gap to the room that halves.' }, { value: room + gap / 2, say: `That is after one half-life. In ${half * n} minutes there are ${n}.` }],
    }
  } },

  never: { step: 'halve', make: (random) => choice(random, pick(random, NEVER)) },

  warmup: { step: 'cold', make: (random) => {
    const now = pick(random, [2, 4, 5]), room = pick(random, [20, 22, 25]), per = pick(random, [5, 10, 20]), gap = room - now, up = round(gap * per / 100, 2), answer = round(now + up, 2)
    return {
      ask: `A drink is at **${now} °C**, in a room at **${room} °C**. Each minute it moves **${per}%** of the gap. How warm is it in **one minute**?`, answer, unit: '°C', tolerance: 0.04,
      steps: [`The gap: ${room} − ${now} = ${gap} degrees.`, `${per}% of that: ${gap} × ${per / 100} = ${up} degrees.`, `It goes up, towards the room: ${now} + ${up} = ${answer} °C.`],
      slips: [{ value: round(now - up, 2), say: 'It would get colder like that. The room is warmer, so heat flows *in*.' }, { value: up, tolerance: 0.02, say: `That is how far it climbs. It began at ${now} °C.` }, { value: round(now + room * per / 100, 2), say: 'You took a share of the room\'s temperature. It is a share of the *gap*.' }].filter(slip => Math.abs(slip.value - answer) > 0.15),
    }
  } },

  assume: { step: 'cold', make: (random) => choice(random, pick(random, ASSUME)) },

  ...MODEL_KINDS,
}
