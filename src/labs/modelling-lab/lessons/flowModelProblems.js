// The problems of "Model it" in lesson 4.
import { choice, pick, round, show } from './problemKit.js'

const HOLD = [
  { ask: 'A heater of 30 W is in a pot, and the temperature has not changed for an hour. What do you know?', answer: 'The pot loses 30 W', others: ['The pot loses nothing, because it doesn\'t cool', 'The heater has stopped working', 'The pot loses more than 30 W'], steps: ['The heater puts in 30 J every second.', 'If less were lost, the pot would get hotter. If more were lost, it would cool.', 'It does neither, so exactly 30 J leave every second.'] },
  { ask: 'A pot has a heater of 50 W, and its temperature is still climbing. How much does it lose at this moment?', answer: 'Less than 50 W', others: ['Exactly 50 W', 'More than 50 W', 'Nothing at all'], steps: ['50 J come in every second.', 'Some of them stay, because the pot is getting hotter.', 'So fewer than 50 leave.'] },
  { ask: 'Why hold a can at one temperature to measure its loss, and not just let it cool?', answer: 'While it cools the gap changes, and so does the loss', others: ['A cooling can loses no heat', 'A heater makes the loss smaller', 'Because thermometers only work when nothing changes'], steps: ['The loss depends on the gap to the room.', 'When the can cools, the gap shrinks, so you would measure a mix of many different losses.', 'Held steady, there is one gap and one loss.'] },
  { ask: 'A fridge at 5 °C stands in a warm kitchen, and its temperature stays the same. What does its motor have to do?', answer: 'Take out as much heat as leaks in', others: ['Nothing, because the temperature stays the same', 'Take out more heat than leaks in', 'Put cold into it'], steps: ['The kitchen is warmer, so heat leaks in all the time.', 'The temperature doesn\'t change, so nothing piles up.', 'What leaks in must therefore be taken out again.'] },
]
const HIDDEN = [
  { ask: 'You draw the resistance of a wrapped box against the number of blankets. It is a straight line, and it begins at 3 for no blankets. What is that 3?', answer: 'The resistance that is there without blankets, mostly the air', others: ['The resistance of one blanket', 'The mistake in the measurements', 'The heat flow without blankets'], steps: ['The starting value is what the rule gives for 0 blankets.', 'The box without blankets still loses heat only as fast as the air lets it.', 'So the 3 belongs to the air around the box.'] },
  { ask: 'Your dots bend, and you turn the numbers round so that they should lie on a straight line. They do. What have you won?', answer: 'You can see that the idea fits, and read off a slope and a starting value', others: ['The measurements are more exact now', 'You no longer need the measurements', 'Nothing, because a curve shows the same'], steps: ['The measurements are the same as before.', 'But the eye can judge a straight line, and not a bent one.', 'And the slope and the starting value each mean something, such as "for each mm" and "without foam".'] },
  { ask: 'You turn the numbers round so that they *should* be straight, if your idea is right. But the dots clearly bend. What now?', answer: 'The idea is wrong or something is missing in it', others: ['Draw a straight line through them anyway', 'Leave out the dots that don\'t fit', 'The measurements must all be wrong'], steps: ['You said beforehand what must happen if the idea is right.', 'It didn\'t happen.', 'So look at the idea again. Perhaps there is another way out for the heat.'] },
  { ask: 'Every mm of foam adds the same resistance. Why does the tenth mm still save far less heat than the first?', answer: 'Most of the heat is already held back, so there is little left to save', others: ['The tenth mm is worse foam', 'The foam gets warm and stops working', 'It doesn\'t. Each mm saves the same number of watts'], steps: ['The first mm might take the resistance from 2 to 2.5, which is a quarter more.', 'The tenth takes it from 6.5 to 7, which is only a little more.', 'The same step counts for less and less, and that is why the curve flattens.'] },
]
const ROADS = [
  { ask: 'An open pan needs 100 W to stay hot, and 45 W with a lid. The scales say that the open pan loses steam worth 54 W. What do you conclude?', answer: 'The steam explains nearly all of what the lid saves', others: ['The scales are wrong, because it should be 55', 'The lid saves 54 W and the steam another 55 W', 'Steam has nothing to do with it'], steps: ['The lid saves 100 − 45 = 55 W.', 'The steam carries off 54 W.', 'Two different ways of measuring give almost the same, so the lid works by stopping the steam.'] },
  { ask: 'Somebody puts a lid on a mug *and* wraps it in foam. It now loses 9 W in place of 60 W. "The foam is great!" What is wrong?', answer: 'Two things were changed, so you can\'t tell which one did it', others: ['Foam doesn\'t work on mugs', 'It should lose 0 W', 'Nothing, the foam saved 51 W'], steps: ['The lid and the foam are both new.', 'The 51 W are what the two save together.', 'To know what the foam does, measure once with only one of them.'] },
  { ask: 'You find the same number in two quite different ways. Why is that worth more than measuring twice in the same way?', answer: 'A mistake in one way would hardly be in the other too', others: ['Two numbers can be added up', 'The second way is always more exact', 'It isn\'t worth more'], steps: ['If your scales are wrong, they are wrong the second time too.', 'A heater knows nothing about scales.', 'So if both agree, it is unlikely that both are wrong by the same amount.'] },
  { ask: 'A lid saves 40 W, but the scales say that the steam is worth only 15 W. What do you do?', answer: 'Look for something else that the lid stops', others: ['Take the average, 27.5 W', 'Use the 40 W, because it is bigger', 'Say that the steam is worth 40 W after all'], steps: ['The two roads don\'t meet, so the steam can\'t be the whole story.', '25 W are missing. The lid also keeps warm air in, for example.', 'A gap like that is a clue. Don\'t hide it in an average.'] },
]
const SHRINKING = [
  { ask: 'Tea cools from 80 to 70 °C in 8 minutes, in a room at 20 °C. How long does it take from 70 to 60 °C?', answer: 'More than 8 minutes', others: ['Exactly 8 minutes', 'Less than 8 minutes', 'It stops cooling at 70 °C'], steps: ['The room is the same, but the tea is cooler, so the gap is smaller.', 'A smaller gap means that fewer joules leave each second.', 'Ten degrees are worth as much as before, so they take longer.'] },
  { ask: 'You work out how long a cup takes to cool, using only the loss at the start. How is your answer wrong?', answer: 'Too short, because the loss gets smaller on the way', others: ['Too long, because the loss gets bigger on the way', 'Not at all', 'Sometimes too short and sometimes too long'], steps: ['At the start the gap is biggest, and so is the loss.', 'You acted as if it stayed that big to the end.', 'Really it leaves more and more slowly, so it takes longer.'] },
  { ask: 'You cut the cooling into 4 pieces and get closer to the truth than with 1. What do you expect with 20?', answer: 'Closer still, because the loss hardly changes in a short piece', others: ['Worse, because 20 mistakes add up', 'The same as with 4', 'Exactly the right answer'], steps: ['In each piece you act as if the loss stayed the same.', 'The shorter the piece, the less it really changes.', 'So the mistake gets smaller, but it never quite goes away.'] },
  { ask: 'A small spoon loses 2 W and a big pot 100 W, both at 80 °C. Which is cold first?', answer: 'You can\'t tell without knowing how much heat a degree of each is worth', others: ['The pot, because it loses 50 times as much', 'The spoon, because it loses less', 'Both at the same time, because they are equally hot'], steps: ['Watts say how fast heat leaves.', 'How far the temperature drops depends on what each degree is worth.', 'So you need the heat capacities too. (With them, it would nearly always be the spoon.)'] },
]

export const MODEL_KINDS = {
  hold: { step: 'steady', make: (random) => choice(random, pick(random, HOLD)) },

  fitgap: { step: 'steady', make: (random) => {
    const answer = pick(random, [0.4, 0.5, 0.8, 1.2, 2]), off = pick(random, [[0.02, -0.01, -0.01], [-0.02, 0.01, 0.01], [0.01, 0.01, -0.02]]), gaps = [10, 20, 50], each = off.map(o => round(answer + o)), watts = each.map((e, i) => round(e * gaps[i], 1)), sum = round(each.reduce((a, b) => a + b), 2)
    return {
      ask: `A heater holds a pot steady. For a gap of **${gaps[0]} degrees** it needs **${watts[0]} W**, for **${gaps[1]} degrees** **${watts[1]} W**, and for **${gaps[2]} degrees** **${watts[2]} W**. How many watts is that for **one degree**? Take the average of all three.`, answer, unit: 'W', tolerance: 0.011,
      steps: [`One after the other: ${gaps.map((g, i) => `${watts[i]} ÷ ${g} = ${each[i]}`).join(', ')}.`, `The sum: ${each.join(' + ')} = ${sum}.`, `The average: ${sum} ÷ 3 = ${answer} W.`],
      slips: [{ value: sum, tolerance: 0.02, say: 'That is the sum of the three. Divide by 3 for the average.' }, { value: round(watts.reduce((a, b) => a + b) / 3, 1), tolerance: 0.1, say: 'You took the average of the watts. First divide each by its own gap.' }],
    }
  } },

  turnround: { step: 'wrap', make: (random) => {
    const air = pick(random, [1, 2, 4]), answer = pick(random, [2, 3, 6, 8]), sum = air + answer, watts = pick(random, [2, 4, 5]), gap = sum * watts
    return {
      ask: `A wrapped box needs **${watts} W** to stay **${gap} degrees** warmer than the room. The air alone has a resistance of **${air}** (degrees for each watt). What is the resistance of the **wrapping**?`, answer, unit: '', tolerance: 0.02,
      steps: [`All of it together: ${gap} ÷ ${watts} = ${sum} degrees for each watt.`, `In a row they add up, so take the air away: ${sum} − ${air} = ${answer}.`],
      slips: [{ value: sum, say: 'That is the wrapping *and* the air. Take the air away.' }, { value: round(watts / gap, 3), tolerance: 0.002, say: 'You divided the watts by the gap. Resistance is degrees for each watt, so divide the other way round.' }],
    }
  } },

  hidden: { step: 'wrap', make: (random) => choice(random, pick(random, HIDDEN)) },

  share: { step: 'where', make: (random) => {
    const [open, lid] = pick(random, [[60, 24], [80, 20], [50, 30], [120, 48], [40, 18]]), saved = open - lid, answer = Math.round(saved / open * 100)
    return {
      ask: `An open pot needs **${open} W** to stay hot, and **${lid} W** with a lid. What **percent** of the loss does the lid stop?`, answer, unit: '%', tolerance: 0.5,
      steps: [`The lid saves ${open} − ${lid} = ${saved} W.`, `Compared with the whole: ${saved} ÷ ${open} = ${round(saved / open)}.`, `Times 100: ${answer}%.`],
      slips: [{ value: Math.round(lid / open * 100), say: 'That is the part that still gets out. The question asks for the part that the lid stops.' }, { value: saved, say: 'Those are the watts it saves. What part of the whole loss is that?' }, { value: Math.round(saved / lid * 100), say: 'You compared with the loss *with* a lid. The whole is the loss without one.' }].filter(slip => Math.abs(slip.value - answer) > 0.6),
    }
  } },

  tworoads: { step: 'where', make: (random) => choice(random, pick(random, ROADS)) },

  pace: { step: 'speed', make: (random) => {
    const [watts, capacity] = pick(random, [[20, 600], [30, 900], [15, 600], [50, 2000], [40, 800], [6, 40], [12, 90]]), joules = watts * 60, answer = round(joules / capacity, 1)
    return {
      ask: `A thing loses **${watts} W**, and one degree of it is worth **${capacity} J**. How many **degrees** does it cool in one **minute**?`, answer, unit: 'degrees', tolerance: 0.05,
      steps: [`In one minute it loses ${watts} × 60 = ${show(joules)} J.`, `Each degree is worth ${capacity} J: ${show(joules)} ÷ ${capacity} = ${answer} degrees.`],
      slips: [{ value: round(watts / capacity, 3), tolerance: 0.004, say: 'That is for one second. A minute has 60.' }, { value: round(capacity / watts, 1), say: 'You divided the other way round. That gives the seconds for one degree.' }, { value: joules, say: 'Those are the joules it loses. How many degrees is that?' }],
    }
  } },

  shrinking: { step: 'speed', make: (random) => choice(random, pick(random, SHRINKING)) },
}
