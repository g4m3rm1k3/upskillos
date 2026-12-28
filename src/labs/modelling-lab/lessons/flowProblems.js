import { MODEL_KINDS } from './flowModelProblems.js'
import { choice, pick, round, show } from './problemKit.js'

// The problems of lesson 4. The same shape as lesson 1's.
const GAP = [
  { ask: 'Two equal cups of tea stand at 60 °C, one in a room at 20 °C and one outside at 0 °C, without wind. Which loses heat faster, and how much?', answer: 'The one outside, 1.5 times as fast', others: ['Both the same, because they are equally hot', 'The one in the room, 1.5 times as fast', 'The one outside, 20 times as fast'], steps: ['Not the temperature counts, but the gap.', 'In the room the gap is 40 degrees, and outside it is 60.', '60 ÷ 40 = 1.5, so the one outside loses 1.5 times as many watts.'] },
  { ask: 'A cup of tea has the same temperature as the room. What are its particles doing?', answer: 'They pass on energy, and get just as much back', others: ['They have stopped moving', 'They only take energy in', 'They pass on energy, and get none back'], steps: ['At room temperature the particles still move.', 'They still knock against those of the cup and the air, and the knocks go both ways.', 'Equally much goes and comes, so nothing changes on the whole.'] },
  { ask: 'You want your coffee as hot as possible in 10 minutes. When do you add the cold milk?', answer: 'Now, because the coffee then loses heat more slowly', others: ['In 10 minutes, because the milk would cool it down longer', 'It makes no difference at all', 'Now, because milk is a good insulator'], steps: ['Black coffee is hotter, so its gap to the room is bigger, and it loses more each second.', 'With the milk in it, the coffee is cooler at once, and then loses less.', 'Less is lost in those 10 minutes, so it ends up a bit hotter.'] },
  { ask: 'A freezer at −18 °C stands in a kitchen at 22 °C. The kitchen warms up to 32 °C. What happens to the heat that leaks in?', answer: 'It grows by a quarter, because the gap goes from 40 to 50 degrees', others: ['It stays the same, because the freezer is still at −18 °C', 'It doubles, because the kitchen is 10 degrees warmer', 'It gets smaller, because warm air holds heat better'], steps: ['The gap was 22 − (−18) = 40 degrees.', 'Now it is 32 − (−18) = 50 degrees.', '50 ÷ 40 = 1.25, so a quarter more leaks in.'] },
]
const AREA = [
  { ask: 'You cut a hot potato into eight pieces. Why does it cool faster now?', answer: 'There is more surface for the same amount of potato', others: ['There is less heat in it than before', 'The pieces have a smaller specific heat', 'The knife took most of the heat'], steps: ['The potato is the same: as many grams, as much energy.', 'But every cut makes two new surfaces, where heat can get out.', 'More surface means a bigger heat flow, so it cools faster.'] },
  { ask: 'Penguins stand close together in a storm. How does that keep them warm?', answer: 'Together they have less surface in the wind', others: ['They make more heat because they are many', 'Heat flows from the cold ones to the warm ones', 'Their specific heat gets bigger'], steps: ['Each one makes as much heat as before.', 'But where they touch, no cold air gets at them.', 'Less surface outside, so less heat is lost for each penguin.'] },
  { ask: 'A small cup and a big pot of the same shape are filled with water at 80 °C. Which cools faster, and why?', answer: 'The cup, because it has more surface for each gram', others: ['The pot, because it has more surface', 'Both the same, because the gap is the same', 'The cup, because its water is hotter'], steps: ['The pot does lose more watts, because it has more surface.', 'But it has far more grams to cool, and those grow faster than the surface does.', 'For each gram, the cup has more surface. So its temperature drops faster.'] },
  { ask: 'Why does an engine have thin metal ribs on its outside?', answer: 'They give it more surface, so more heat gets out into the air', others: ['They keep the heat inside the engine', 'They make the engine heavier, so it gets less hot', 'They stop the air from moving'], steps: ['The engine must get rid of heat.', 'Heat leaves through the surface.', 'Ribs add a lot of surface with little metal, so the heat flow gets bigger.'] },
]
const FEELS = [
  { ask: 'A metal door handle and the wooden door have been in the same room all day. The handle feels colder. Why?', answer: 'Metal takes the heat out of your hand faster', others: ['Metal is always colder than wood', 'Wood makes its own heat', 'Your hand gives off no heat to wood'], steps: ['After a day in one room, both have its temperature.', 'Your hand is warmer than both, so heat flows out of it.', 'Metal conducts it away at once, and you feel the loss.'] },
  { ask: 'In a sauna at 90 °C you can sit on wood, but a metal nail burns you. Why?', answer: 'The nail passes heat into your skin much faster', others: ['The nail is much hotter than the wood', 'Wood is always cool', 'The nail has more energy than the bench'], steps: ['Both are as hot as the sauna.', 'Now heat flows *into* you, because you are the colder one.', 'Metal brings up fresh heat quickly, and wood hardly does. So only the metal burns.'] },
  { ask: 'Why does a woollen jumper keep you warm?', answer: 'It holds still air, which hardly lets heat through', others: ['Wool makes heat', 'Wool is a good conductor', 'It keeps the cold from flowing in'], steps: ['You make the heat yourself.', 'Air that can\'t move is one of the worst conductors there is.', 'The wool holds it in place, so your heat gets out only slowly.'] },
  { ask: 'You put a thermometer into a woollen jumper that has been lying in a room at 20 °C. After an hour it says…', answer: '20 °C, because wool doesn\'t make heat', others: ['About 30 °C, because wool is warm', 'About 15 °C, because wool keeps heat out', '37 °C, like your body'], steps: ['The jumper has settled with the room.', 'Wool slows heat down, but nothing in it is hotter than the room.', 'With no gap there is no heat flow, so it stays at 20 °C.'] },
]
const WEAKEST = [
  { ask: 'A metal roof has a resistance of 0.001 and the air around it 0.2. You make the metal ten times thicker. What happens to the heat lost?', answer: 'Almost nothing, because the air holds the heat back, and not the metal', others: ['It drops to a tenth', 'It is ten times as much', 'It drops to a half'], steps: ['Before: 0.001 + 0.2 = 0.201.', 'After: 0.01 + 0.2 = 0.21.', 'That is less than 5% more resistance. The large one decides, and that\'s the air.'] },
  { ask: 'Heat goes through a brick wall and then through foam. Which carries more watts?', answer: 'Both the same, because the same heat passes one after the other', others: ['The brick, because it is a better conductor', 'The foam, because it is thinner', 'The brick, because it comes first'], steps: ['They are in a row, so what goes through the brick has to go through the foam.', 'If more came out of the brick than went into the foam, heat would pile up in between.', 'When all is steady, both carry the same. The *gap* across the foam is bigger.'] },
  { ask: 'Why is a window with two thin panes so much better than one with a single thick pane?', answer: 'The air between the panes has a large resistance', others: ['Two panes have more glass', 'Two panes let less light in', 'The second pane is warmer than the first'], steps: ['Glass conducts fairly well, so more glass hardly helps.', 'Air that can\'t move away is a very bad conductor.', 'So the layer of air in between does the work.'] },
  { ask: 'You want to keep a hot pipe from losing heat. The air has a resistance of 2, the steel wall 0.001. What helps the most?', answer: 'A layer of foam, with a resistance of 6', others: ['Steel that is twice as thick', 'Copper in place of the steel', 'Polishing the steel until it is thinner'], steps: ['Now it is 2.001 altogether, and nearly all of that is air.', 'Changing the metal changes only the 0.001.', 'Foam adds 6 in the same row: 8.001. The flow drops to a quarter.'] },
]
const WAYS = [
  { ask: 'You hold your hand *beside* a campfire, and it gets hot, although the hot air goes up. What brings the heat to you?', answer: 'Radiation', others: ['Convection', 'Conduction through the air', 'Steam'], steps: ['Hot air rises, so it doesn\'t come to the side.', 'Still air conducts very badly.', 'What is left is the glow of the fire, and that is radiation.'] },
  { ask: 'What is the main reason why a thin plastic lid keeps tea hot so well?', answer: 'It stops the steam, which carries off most of the heat', others: ['Plastic has a very large resistance', 'It makes the mug heavier', 'It reflects the cold air'], steps: ['In an open mug, steam takes more heat than all the rest.', 'A lid keeps it in, and the water drips back.', 'It needn\'t be thick for that. It only has to be there.'] },
  { ask: 'You step out of the shower, and suddenly feel cold, although the bathroom is warm. Why?', answer: 'Water evaporates from your skin and takes heat with it', others: ['Water is always colder than the air', 'The towel took your heat', 'Your skin is a better conductor when it is clean'], steps: ['Your skin is wet, and water leaves it as invisible steam.', 'Every gram takes about 2300 J with it.', 'Much of that comes out of your skin. When you are dry, it stops.'] },
  { ask: 'There is nothing between the two walls of a flask, not even air. Which way out does that close?', answer: 'Heat that would be carried or passed on by the air', others: ['Radiation', 'Steam', 'All of them'], steps: ['Without particles, nothing can pass the shaking on, and nothing can flow.', 'The glow needs no air, so it still gets across. That\'s what the mirror is for.', 'And the steam is held by the stopper.'] },
]

export const KINDS = {
  rate: { step: 'rate', make: (random) => {
    const g = pick(random, [200, 300, 500, 1000]), d = pick(random, [2, 3, 4, 5]), minutes = pick(random, [1, 2, 5]), one = Math.round(g * 4.2), joules = one * d, seconds = minutes * 60, answer = round(joules / seconds, 1)
    return {
      ask: `**${g} g** of water cool by **${d} degrees** in **${minutes} minute${minutes === 1 ? '' : 's'}**. What is the heat flow, in **watts**? (Water: 4.2.)`, answer, unit: 'W', tolerance: 0.5,
      steps: [`One degree is worth ${g} × 4.2 = ${one} J.`, `It dropped ${d} degrees: ${d} × ${one} = ${show(joules)} J.`, `${minutes} × 60 = ${seconds} seconds.`, `${show(joules)} ÷ ${seconds} = ${answer} W.`],
      slips: [{ value: round(joules / minutes, 1), say: 'You divided by the minutes. A watt is a joule every *second*.' }, { value: joules, say: 'That is how much heat left. How much was it each second?' }, { value: round(one / seconds, 1), say: `That is for one degree. It dropped ${d}.` }],
    }
  } },

  left: { step: 'rate', make: (random) => {
    const watts = pick(random, [20, 30, 40, 60]), minutes = pick(random, [3, 5, 10, 15]), joules = watts * minutes * 60, answer = joules / 1000
    return {
      ask: `A pot loses **${watts} W** all the time. How many **kJ** has it lost after **${minutes} minutes**?`, answer, unit: 'kJ', tolerance: 0.05,
      steps: [`${minutes} × 60 = ${minutes * 60} seconds.`, `${watts} J each second: ${minutes * 60} × ${watts} = ${show(joules)} J.`, `In thousands: ${show(joules)} ÷ 1000 = ${answer} kJ.`],
      slips: [{ value: joules, say: 'That is right in joules. The question asks for kilojoules.' }, { value: watts * minutes, say: 'You multiplied by the minutes. A watt is a joule every *second*, and the answer should be in kJ.' }, { value: watts * minutes / 1000, tolerance: 0.01, say: 'You multiplied by the minutes. A watt is a joule every *second*.' }],
    }
  } },

  gapflow: { step: 'gap', make: (random) => {
    const room = pick(random, [15, 20, 22]), one = pick(random, [0.3, 0.5, 0.8, 1.5, 4]), [a, b] = pick(random, [[60, 40], [50, 30], [60, 20], [40, 25], [70, 45]]), first = round(one * a, 1), answer = round(one * b, 1)
    return {
      ask: `In a room at **${room} °C**, something loses **${first} W** while it is at **${room + a} °C**. How much does it lose at **${room + b} °C**?`, answer, unit: 'W', tolerance: 0.2,
      steps: [`The first gap is ${room + a} − ${room} = ${a} degrees, so one degree pushes ${first} ÷ ${a} = ${one} W.`, `The second gap is ${room + b} − ${room} = ${b} degrees.`, `${b} × ${one} = ${answer} W.`],
      slips: [{ value: round(first * (room + b) / (room + a), 1), tolerance: 0.2, say: 'You compared the temperatures. What pushes the heat is the *gap* to the room.' }, { value: first, say: 'It is cooler now, so the gap is smaller, and less gets out.' }],
    }
  } },

  gapchoice: { step: 'gap', make: (random) => choice(random, pick(random, GAP)) },

  areaflow: { step: 'area', make: (random) => {
    const area = pick(random, [0.03, 0.05, 0.1, 0.2, 1.5]), gap = pick(random, [20, 30, 40, 60]), one = round(10 * area, 2), answer = round(one * gap, 1)
    return {
      ask: `Something has **${area} square metres** of surface, and is **${gap} degrees** hotter than the still air. How much heat does it lose? (Still air: 10 W for a square metre and a degree.)`, answer, unit: 'W', tolerance: 0.2,
      steps: [`For one degree of gap: 10 × ${area} = ${one} W.`, `For ${gap} degrees: ${gap} × ${one} = ${answer} W.`],
      slips: [{ value: one, tolerance: 0.05, say: `That is for one degree of gap. There are ${gap}.` }, { value: 10 * gap, say: 'That is for a whole square metre.' }, { value: round(area * gap, 2), tolerance: 0.05, say: 'Each square metre and degree loses 10 W, and not 1.' }],
    }
  } },

  areachoice: { step: 'area', make: (random) => choice(random, pick(random, AREA)) },

  wallflow: { step: 'wall', make: (random) => {
    const [name, k, area, mm, gap] = pick(random, [['foam', 0.04, 0.5, 40, 30], ['foam', 0.04, 2, 50, 20], ['wood', 0.15, 0.2, 10, 20], ['wood', 0.15, 2, 30, 15], ['glass', 1, 0.5, 5, 3], ['steel', 50, 0.02, 10, 4], ['copper', 400, 0.01, 20, 2]]), m = mm / 1000, thick = round(k * area * gap, 3), answer = round(thick / m, 1)
    return {
      ask: `A wall of ${name} has **${area} square metres** and is **${mm} mm** thick. One side is **${gap} degrees** hotter than the other. How many watts flow through? (${name[0].toUpperCase()}${name.slice(1)}: ${k}.)`, answer, unit: 'W', tolerance: 0.5,
      steps: [`${mm} mm are ${m} m.`, `Conductivity × area × gap: ${k} × ${area} × ${gap} = ${thick}.`, `Divided by the thickness: ${thick} ÷ ${m} = ${answer} W.`],
      slips: [{ value: round(thick / mm, 4), tolerance: 0.002, say: 'You divided by millimetres. The conductivity is for *metres*.' }, { value: thick, tolerance: 0.02, say: 'That would be a wall 1 m thick. Divide by the real thickness.' }, { value: round(k * gap / m, 1), tolerance: 0.2, say: 'That is for a whole square metre. How big is this wall?' }],
    }
  } },

  feels: { step: 'wall', make: (random) => choice(random, pick(random, FEELS)) },

  rowflow: { step: 'row', make: (random) => {
    const [a, b] = pick(random, [[6, 2], [3, 1], [8, 2], [4, 1], [2, 2], [10, 5]]), sum = a + b, answer = pick(random, [3, 4, 5, 6, 8]), gap = sum * answer
    return {
      ask: `Heat has to go through a wrapping with a resistance of **${a}** and then into the air, with a resistance of **${b}** (degrees for each watt). The gap is **${gap} degrees**. How many watts get through?`, answer, unit: 'W', tolerance: 0.05,
      steps: [`In a row, resistances add up: ${a} + ${b} = ${sum} degrees for each watt.`, `${gap} ÷ ${sum} = ${answer} W.`],
      slips: [{ value: round(gap / a, 2), say: 'You counted only the wrapping. After that, the same heat still has to get into the air.' }, { value: round(gap / b, 2), say: 'You counted only the air. First the heat has to get through the wrapping.' }, { value: round(gap / a + gap / b, 2), say: 'You added two flows, as if the heat had two ways out side by side. Here it has to pass one after the other.' }, { value: gap * sum, say: 'You multiplied. A larger resistance lets *less* through, so divide by it.' }],
    }
  } },

  weakest: { step: 'row', make: (random) => choice(random, pick(random, WEAKEST)) },

  steamflow: { step: 'air', make: (random) => {
    const [g, minutes] = pick(random, [[3, 2], [6, 5], [12, 5], [9, 3], [24, 10], [3, 1]]), joules = g * 2300, seconds = minutes * 60, answer = round(joules / seconds, 1)
    return {
      ask: `A pot loses **${g} g** of water as steam in **${minutes} minute${minutes === 1 ? '' : 's'}**. How many **watts** does the steam carry off? (2300 J for each gram.)`, answer, unit: 'W', tolerance: 0.5,
      steps: [`${g} × 2300 = ${show(joules)} J.`, `${minutes} × 60 = ${seconds} seconds.`, `${show(joules)} ÷ ${seconds} = ${answer} W.`],
      slips: [{ value: round(joules / minutes, 1), say: 'You divided by the minutes. A watt is a joule every *second*.' }, { value: joules, say: 'That is how many joules went altogether. How many was it each second?' }],
    }
  } },

  ways: { step: 'air', make: (random) => choice(random, pick(random, WAYS)) },

  ...MODEL_KINDS,
}
